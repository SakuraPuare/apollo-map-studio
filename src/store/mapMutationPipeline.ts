import type { MapEntity } from '@/types/entities';
import { reconcileLaneTopologyIncremental } from '@/core/geometry/laneTopology';
import { reconcileOverlaps, invalidateLaneCaches } from '@/core/elements/overlap';
import {
  reconcileRoadBoundariesForLane,
  reconcileRoadBoundariesForRoadIds,
} from '@/core/elements/roadBoundary';

/** lane / junction 几何变化才需要触发拓扑重算（pred/succ/junctionId） */
export function topologyAffectingType(t: MapEntity['entityType']): boolean {
  return t === 'lane' || t === 'junction';
}

export interface MapMutationBatch {
  /** Entities to write into the cloned map. */
  upserts?: Iterable<readonly [string, MapEntity]>;
  /** Entity ids to delete from the cloned map. */
  removals?: Iterable<string>;
  /** Extra ids that should participate in incremental overlap reconciliation. */
  extraDirtyIds?: Iterable<string>;
  /** Previous entity snapshots passed to incremental lane topology. */
  previousEntities?: ReadonlyMap<string, MapEntity>;
  /** Roads whose boundaries must be recomputed explicitly (e.g. reparent/removal). */
  affectedRoadIds?: Iterable<string>;
  /**
   * Topology reconcile trigger:
   * - `undefined` (default): run when a changed entity is lane/junction
   * - `true`: always run
   * - `false`: never run (e.g. reparent changes parentage without geometry)
   */
  reconcileTopology?: boolean;
}

export interface MapMutationResult {
  entities: Map<string, MapEntity>;
  dirtyIds: Set<string>;
  changedLaneIds: Set<string>;
  changedLaneGeometryIds: Set<string>;
  affectedRoadIds: Set<string>;
  topologyReconciled: boolean;
}

interface MutationMetadata {
  changedLaneIds: Set<string>;
  changedLaneGeometryIds: Set<string>;
  topologyDirty: boolean;
}

function recordMutationMetadata(
  id: string,
  previous: MapEntity | undefined,
  next: MapEntity | undefined,
  meta: MutationMetadata,
): void {
  if (previous?.entityType === 'lane' || next?.entityType === 'lane') {
    meta.changedLaneIds.add(id);
  }
  if (
    previous?.entityType === 'lane' &&
    next?.entityType === 'lane' &&
    previous.centralCurve !== next.centralCurve
  ) {
    meta.changedLaneGeometryIds.add(id);
  }
  if (
    (previous && topologyAffectingType(previous.entityType)) ||
    (next && topologyAffectingType(next.entityType))
  ) {
    meta.topologyDirty = true;
  }
}

function applyEntityChanges(
  base: ReadonlyMap<string, MapEntity>,
  entities: Map<string, MapEntity>,
  dirtyIds: Set<string>,
  batch: MapMutationBatch,
  meta: MutationMetadata,
): void {
  for (const [id, entity] of batch.upserts ?? []) {
    const previous = base.get(id);
    entities.set(id, entity);
    dirtyIds.add(id);
    recordMutationMetadata(id, previous, entity, meta);
  }

  for (const id of batch.removals ?? []) {
    const previous = base.get(id);
    entities.delete(id);
    dirtyIds.add(id);
    recordMutationMetadata(id, previous, undefined, meta);
  }

  for (const id of batch.extraDirtyIds ?? []) dirtyIds.add(id);
}

function applyIncrementalOverlapPatch(
  entities: Map<string, MapEntity>,
  dirtyIds: Set<string>,
): void {
  if (dirtyIds.size === 0) return;
  const patch = reconcileOverlaps(entities, { mode: 'incremental', dirtyIds });
  for (const id of patch.removedOverlapIds) entities.delete(id);
  for (const [id, entity] of patch.changes) entities.set(id, entity);
}

function applyRoadBoundaryReconcile(
  entities: Map<string, MapEntity>,
  meta: MutationMetadata,
  affectedRoadIds: Set<string>,
): void {
  for (const laneId of meta.changedLaneGeometryIds) {
    reconcileRoadBoundariesForLane(entities, laneId);
  }
  if (affectedRoadIds.size > 0) {
    reconcileRoadBoundariesForRoadIds(entities, affectedRoadIds);
  }
}

/**
 * Apply an entity mutation batch to a cloned map and run the derived
 * reconciliation pipeline in the canonical order:
 * topology → overlaps → road boundaries → lane cache invalidation.
 */
export function applyMapMutation(
  base: ReadonlyMap<string, MapEntity>,
  batch: MapMutationBatch,
): MapMutationResult {
  const entities = new Map(base);
  const dirtyIds = new Set<string>();
  const meta: MutationMetadata = {
    changedLaneIds: new Set<string>(),
    changedLaneGeometryIds: new Set<string>(),
    topologyDirty: false,
  };
  const affectedRoadIds = new Set<string>(batch.affectedRoadIds ?? []);

  applyEntityChanges(base, entities, dirtyIds, batch, meta);

  const shouldReconcileTopology =
    batch.reconcileTopology === undefined ? meta.topologyDirty : batch.reconcileTopology;
  let topologyReconciled = false;
  if (shouldReconcileTopology) {
    topologyReconciled = true;
    const { changes } = reconcileLaneTopologyIncremental(entities, {
      dirtyIds,
      previousEntities: batch.previousEntities,
    });
    for (const [id, entity] of changes) {
      entities.set(id, entity);
      dirtyIds.add(id);
    }
  }

  applyIncrementalOverlapPatch(entities, dirtyIds);
  applyRoadBoundaryReconcile(entities, meta, affectedRoadIds);

  if (meta.changedLaneIds.size > 0) invalidateLaneCaches(meta.changedLaneIds);

  return {
    entities,
    dirtyIds,
    changedLaneIds: meta.changedLaneIds,
    changedLaneGeometryIds: meta.changedLaneGeometryIds,
    affectedRoadIds,
    topologyReconciled,
  };
}
