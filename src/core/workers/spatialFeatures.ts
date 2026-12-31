import { applyLaneJunctions } from '@/core/geometry/laneJunctions';
import type { MapEntity } from '@/types/entities';
import type { EntityFeatureGroup } from './protocol';
import type { SpatialState } from './spatialState';

function featureKey(feature: GeoJSON.Feature, fallbackIndex: number): string | number {
  return feature.id ?? `${feature.properties?.id ?? 'feature'}:feature:${fallbackIndex}`;
}

function withUniqueFeatureIds(features: GeoJSON.Feature[]): GeoJSON.Feature[] {
  const seen = new Set<string | number>();
  let rewritten = false;
  const out: GeoJSON.Feature[] = [];
  for (let index = 0; index < features.length; index++) {
    const feature = features[index]!;
    const base = featureKey(feature, index);
    let id = base;
    let suffix = 1;
    while (seen.has(id)) {
      id = `${base}:${suffix++}`;
    }
    seen.add(id);
    if (feature.id === id) {
      out.push(feature);
    } else {
      rewritten = true;
      out.push({ ...feature, id });
    }
  }
  return rewritten ? out : features;
}

/**
 * Group features by `properties.id` for the delta encoding path.
 * Features without a string id are bucketed into `__unkeyed` so they still
 * make it to the main thread. When `includeIds` is provided, features for
 * non-included entities (e.g. neighbor stitching helpers) are skipped before
 * bucketing and ID deduplication.
 */
export function groupFeaturesByEntity(
  features: GeoJSON.Feature[],
  includeIds?: ReadonlySet<string>,
): EntityFeatureGroup[] {
  const buckets = new Map<string, GeoJSON.Feature[]>();
  for (const f of features) {
    const id = typeof f.properties?.id === 'string' ? (f.properties.id as string) : '__unkeyed';
    if (includeIds && !includeIds.has(id)) continue;
    let bucket = buckets.get(id);
    if (!bucket) {
      bucket = [];
      buckets.set(id, bucket);
    }
    bucket.push(f);
  }
  return Array.from(buckets, ([id, fts]) => ({ id, features: withUniqueFeatureIds(fts) }));
}

export function featureGroupsForState(
  state: SpatialState,
  excludeId?: string | null,
): EntityFeatureGroup[] {
  const groups: EntityFeatureGroup[] = [];
  for (const [id, features] of state.featureCache) {
    if (id === excludeId) continue;
    const decoration = state.decorationCache.get(id);
    if (decoration?.length) {
      groups.push({ id, features: withUniqueFeatureIds([...features, ...decoration]) });
    } else if (features.length > 0) {
      groups.push({ id, features: withUniqueFeatureIds(features) });
    }
  }
  return groups;
}

/**
 * Build the full worker-side cold feature collection from cached entity features.
 * Used by SYNC: every lane is stitched and re-decorated, and all decorations are
 * cached for later incremental responses.
 */
export function buildFeatureCollection(
  state: SpatialState,
  excludeId?: string | null,
  onProgress?: (fraction: number) => void,
): GeoJSON.FeatureCollection {
  const inputFeatures = collectEntityFeatures(state, state.featureCache.keys(), excludeId);

  if (state.laneCount < 1) {
    state.decorationCache.clear();
    onProgress?.(1);
    return { type: 'FeatureCollection', features: inputFeatures };
  }

  const stitched = applyLaneJunctions(
    inputFeatures,
    state.entityMap.values(),
    excludeId,
    null,
    onProgress,
  );
  state.decorationCache.clear();
  cacheDecorations(state, stitched, null);

  return { type: 'FeatureCollection', features: stitched };
}

/**
 * Build groups for the affected entities of an INCREMENTAL request.
 *
 * Only affected ids (delta ids + lane junction dependents) are collected,
 * stitched and decorated. Neighbors of affected lanes are pulled in as stitching
 * helpers so an affected lane's far junction is reconstructed with the same
 * geometry as a full rebuild; helper groups are not emitted. Unaffected cached
 * features and decorations are left untouched.
 */
export function buildIncrementalFeatureGroups(
  state: SpatialState,
  affectedIds: Set<string>,
  excludeId?: string | null,
): EntityFeatureGroup[] {
  if (affectedIds.size === 0) return [];

  const affectedLaneIds = new Set<string>();
  for (const id of affectedIds) {
    if (id === excludeId) continue;
    const entity = state.entityMap.get(id);
    if (entity?.entityType === 'lane') affectedLaneIds.add(id);
  }

  if (affectedLaneIds.size === 0 || state.laneCount < 1) {
    return groupFeaturesByEntity(collectEntityFeatures(state, affectedIds, excludeId));
  }

  const stitchLaneIds = new Set(affectedLaneIds);
  for (const id of affectedLaneIds) {
    for (const dependent of state.junctionGraph.getDependents(id)) {
      stitchLaneIds.add(dependent);
    }
  }

  const featureIds = new Set(affectedIds);
  const laneEntities: MapEntity[] = [];
  for (const id of stitchLaneIds) {
    if (id === excludeId) continue;
    featureIds.add(id);
    const entity = state.entityMap.get(id);
    if (entity?.entityType === 'lane') laneEntities.push(entity);
  }

  const inputFeatures = collectEntityFeatures(state, featureIds, excludeId);
  const stitched = applyLaneJunctions(inputFeatures, laneEntities, excludeId, affectedLaneIds);

  resetDecorationCache(state, affectedLaneIds);
  cacheDecorations(state, stitched, affectedLaneIds);

  return groupFeaturesByEntity(stitched, affectedIds);
}

/**
 * Group a stitched feature collection into per-entity groups, preserving cached
 * entity order and omitting entities that render no features.
 */
export function featureGroupsFromFeatures(
  state: SpatialState,
  features: GeoJSON.Feature[],
  excludeId?: string | null,
): EntityFeatureGroup[] {
  const grouped = new Map<string, EntityFeatureGroup>();
  for (const group of groupFeaturesByEntity(features)) {
    if (group.id !== excludeId && group.features.length > 0) grouped.set(group.id, group);
  }

  const groups: EntityFeatureGroup[] = [];
  for (const id of state.featureCache.keys()) {
    if (id === excludeId) continue;
    const group = grouped.get(id);
    if (group) {
      groups.push(group);
      grouped.delete(id);
    }
  }
  for (const group of grouped.values()) {
    if (group.features.length > 0) groups.push(group);
  }
  return groups;
}

function collectEntityFeatures(
  state: SpatialState,
  ids: Iterable<string>,
  excludeId?: string | null,
): GeoJSON.Feature[] {
  const features: GeoJSON.Feature[] = [];
  for (const id of ids) {
    if (id === excludeId) continue;
    const cached = state.featureCache.get(id);
    if (cached) features.push(...cached);
  }
  return features;
}

function resetDecorationCache(state: SpatialState, affectedLaneIds: Set<string>): void {
  for (const id of affectedLaneIds) state.decorationCache.delete(id);
}

function cacheDecorations(
  state: SpatialState,
  features: GeoJSON.Feature[],
  affectedLaneIds: Set<string> | null,
): void {
  for (const feature of features) {
    if (feature.properties?.role !== 'laneBoundaryDecor') continue;
    const id = feature.properties?.id;
    if (typeof id !== 'string') continue;
    if (affectedLaneIds && !affectedLaneIds.has(id)) continue;
    pushDecoration(state, id, feature);
  }
}

function pushDecoration(state: SpatialState, id: string, feature: GeoJSON.Feature): void {
  let bucket = state.decorationCache.get(id);
  if (!bucket) {
    bucket = [];
    state.decorationCache.set(id, bucket);
  }
  bucket.push(feature);
}
