import type * as maplibregl from 'maplibre-gl';
import { formatNumber, t } from '@/i18n';
import type { GeoJSONFeatureId } from 'maplibre-gl';
import { useMapStore } from '@/store/mapStore';
import { useSettingsStore, type SettingsState } from '@/store/settingsStore';
import { useTaskProgressStore } from '@/store/taskProgressStore';
import { useUIStore } from '@/store/uiStore';
import { filterVisibleEntities } from '@/lib/layerState';
import type { SpatialWorkerBridge } from '@/core/workers/spatialBridge';
import type { EntityFeatureGroup, SerializedEntity } from '@/core/workers/protocol';
import {
  DEFAULT_COLD_FEATURE_STYLE,
  type ColdFeatureStyle,
} from '@/core/geometry/apolloCompile/featureStyle';
import {
  bucketNeedsPromotedFeatureIds,
  featureId,
  setColdSourceData,
  updateColdSourceChunk,
  withPromotedFeatureId,
} from './coldLayerSource';

type EntitySnapshot = Map<string, SerializedEntity>;

export interface EntityDiff {
  added: SerializedEntity[];
  updated: SerializedEntity[];
  removed: string[];
}

const SOURCE_UPDATE_CHUNK_SIZE = 4_000;
const FULL_SYNC_ENTITY_CHANGE_THRESHOLD = 5_000;
const COLD_RENDER_SETTING_KEYS: readonly (keyof SettingsState)[] = [
  'laneFillOpacity',
  'laneEdgeLineWidth',
  'laneEdgeLineOpacity',
  'laneCenterLineWidth',
  'laneCenterLineOpacity',
];

export function groupsToFeatureMap(groups: EntityFeatureGroup[]): Map<string, GeoJSON.Feature[]> {
  const out = new Map<string, GeoJSON.Feature[]>();
  for (const group of groups) out.set(group.id, group.features);
  return out;
}

export async function rebuildColdSourceFromCache(
  src: maplibregl.GeoJSONSource,
  cache: Map<string, GeoJSON.Feature[]>,
) {
  await setColdSourceData(src, []);
  let chunk: GeoJSON.Feature[] = [];
  for (const bucket of cache.values()) {
    if (bucketNeedsPromotedFeatureIds(bucket)) {
      for (const feature of bucket) {
        chunk.push(withPromotedFeatureId(feature));
        if (chunk.length >= SOURCE_UPDATE_CHUNK_SIZE) {
          await updateColdSourceChunk(src, { add: chunk });
          chunk = [];
        }
      }
    } else {
      for (let i = 0; i < bucket.length; i++) {
        chunk.push(bucket[i]!);
        if (chunk.length >= SOURCE_UPDATE_CHUNK_SIZE) {
          await updateColdSourceChunk(src, { add: chunk });
          chunk = [];
        }
      }
    }
  }
  if (chunk.length > 0) await updateColdSourceChunk(src, { add: chunk });
}

export async function applyColdDeltaToSource(
  src: maplibregl.GeoJSONSource,
  previousFeatures: GeoJSON.Feature[],
  changed: EntityFeatureGroup[],
) {
  const remove: GeoJSONFeatureId[] = [];
  for (const f of previousFeatures) {
    const id = featureId(f);
    if (id != null) remove.push(id);
  }
  if (remove.length > 0) await updateColdSourceChunk(src, { remove });

  let add: GeoJSON.Feature[] = [];
  for (const group of changed) {
    for (const feature of group.features) {
      add.push(withPromotedFeatureId(feature));
      if (add.length >= SOURCE_UPDATE_CHUNK_SIZE) {
        await updateColdSourceChunk(src, { add });
        add = [];
      }
    }
  }
  if (add.length > 0) await updateColdSourceChunk(src, { add });
}

export function diffEntities(prev: EntitySnapshot, next: EntitySnapshot): EntityDiff {
  if (prev === next) return { added: [], updated: [], removed: [] };
  if (prev.size === 0) return { added: [...next.values()], updated: [], removed: [] };
  if (next.size === 0) return { added: [], updated: [], removed: [...prev.keys()] };

  const added: SerializedEntity[] = [];
  const updated: SerializedEntity[] = [];
  const removed: string[] = [];

  for (const [id, entity] of next) {
    const previousEntity = prev.get(id);
    if (!previousEntity) {
      added.push(entity);
      continue;
    }
    if (previousEntity !== entity) {
      updated.push(entity);
    }
  }

  for (const id of prev.keys()) {
    if (!next.has(id)) {
      removed.push(id);
    }
  }

  return { added, updated, removed };
}

export function hasEntityChanges(diff: EntityDiff) {
  return diff.added.length > 0 || diff.updated.length > 0 || diff.removed.length > 0;
}

export function hasColdRenderSettingsChanged(state: SettingsState, prevState: SettingsState) {
  return COLD_RENDER_SETTING_KEYS.some((key) => state[key] !== prevState[key]);
}

function currentColdFeatureStyle(): ColdFeatureStyle | undefined {
  const state = useSettingsStore.getState();
  const style: ColdFeatureStyle = {
    laneFillOpacity: state.laneFillOpacity,
    laneEdgeLineWidth: state.laneEdgeLineWidth,
    laneEdgeLineOpacity: state.laneEdgeLineOpacity,
    laneCenterLineWidth: state.laneCenterLineWidth,
    laneCenterLineOpacity: state.laneCenterLineOpacity,
  };
  const defaults = DEFAULT_COLD_FEATURE_STYLE;
  return style.laneFillOpacity === defaults.laneFillOpacity &&
    style.laneEdgeLineWidth === defaults.laneEdgeLineWidth &&
    style.laneEdgeLineOpacity === defaults.laneEdgeLineOpacity &&
    style.laneCenterLineWidth === defaults.laneCenterLineWidth &&
    style.laneCenterLineOpacity === defaults.laneCenterLineOpacity
    ? undefined
    : style;
}

function diffSize(diff: EntityDiff) {
  return diff.added.length + diff.updated.length + diff.removed.length;
}

export interface ColdLayerRefs {
  prevEntitiesRef: React.MutableRefObject<EntitySnapshot | null>;
  syncFrameRef: React.MutableRefObject<number | null>;
  syncVersionRef: React.MutableRefObject<number>;
  entityFeatureCacheRef: React.MutableRefObject<Map<string, GeoJSON.Feature[]>>;
}

export interface ColdLayerSyncContext {
  map: maplibregl.Map;
  bridge: SpatialWorkerBridge;
  mapLoadedRef: React.RefObject<boolean>;
  refs: ColdLayerRefs;
  isCancelled: () => boolean;
}

interface ColdLayerSubscriptions {
  unsubscribeStore: () => void;
  unsubscribeUI: () => void;
  unsubscribeSettings: () => void;
}

export async function syncAllColdFeatures(
  context: ColdLayerSyncContext,
  src: maplibregl.GeoJSONSource,
  entities: Map<string, SerializedEntity>,
  requestVersion: number,
) {
  const renderTaskId = 'cold-layer-sync';
  if (entities.size > 0) {
    useTaskProgressStore.getState().beginTask({
      id: renderTaskId,
      label: t('editor.coldSync.rendering'),
      detail: t('editor.coldSync.entityCount', { count: formatNumber(entities.size) }),
      progress: null,
      visibleAfterMs: 1000,
    });
  }
  try {
    const style = currentColdFeatureStyle();
    // The await must precede the cancellation/version guards below — they
    // exist to detect staleness that occurs *during* the worker round-trip.
    // Deferring the await past them would defeat the race protection.
    // react-doctor-disable-next-line react-doctor/async-defer-await
    const result = await context.bridge.send({
      type: 'SYNC',
      entities: [...entities.values()],
      ...(style ? { style } : {}),
    });
    if (context.isCancelled() || requestVersion !== context.refs.syncVersionRef.current) return;
    if (result.type !== 'COLD_READY') return;
    context.refs.entityFeatureCacheRef.current = groupsToFeatureMap(result.groups);
    await rebuildColdSourceFromCache(src, context.refs.entityFeatureCacheRef.current);
  } catch {
    /* Worker unavailable - cold layer stays stale */
  } finally {
    useTaskProgressStore.getState().endTask(renderTaskId);
  }
}

export async function applyIncrementalColdSync(
  context: ColdLayerSyncContext,
  src: maplibregl.GeoJSONSource,
  diff: EntityDiff,
  requestVersion: number,
) {
  try {
    const style = currentColdFeatureStyle();
    // Await must precede the staleness guard below (see syncAllColdFeatures).
    // react-doctor-disable-next-line react-doctor/async-defer-await
    const result = await context.bridge.send({
      type: 'INCREMENTAL',
      added: diff.added,
      updated: diff.updated,
      removed: diff.removed,
      ...(style ? { style } : {}),
    });
    if (context.isCancelled() || requestVersion !== context.refs.syncVersionRef.current) return;
    if (result.type === 'COLD_DELTA') await applyColdDeltaResult(context, src, result);
    else if (result.type === 'COLD_READY') await applyColdReadyResult(context, src, result);
  } catch {
    /* Worker unavailable - cold layer stays stale */
  }
}

export async function applyColdDeltaResult(
  context: ColdLayerSyncContext,
  src: maplibregl.GeoJSONSource,
  result: Extract<Awaited<ReturnType<SpatialWorkerBridge['send']>>, { type: 'COLD_DELTA' }>,
) {
  const cache = context.refs.entityFeatureCacheRef.current;
  const previousFeatures: GeoJSON.Feature[] = [];
  for (const id of result.removed) {
    previousFeatures.push(...(cache.get(id) ?? []));
    cache.delete(id);
  }
  for (const group of result.changed) {
    previousFeatures.push(...(cache.get(group.id) ?? []));
    cache.set(group.id, group.features);
  }
  await applyColdDeltaToSource(src, previousFeatures, result.changed);
}

export async function applyColdReadyResult(
  context: ColdLayerSyncContext,
  src: maplibregl.GeoJSONSource,
  result: Extract<Awaited<ReturnType<SpatialWorkerBridge['send']>>, { type: 'COLD_READY' }>,
) {
  context.refs.entityFeatureCacheRef.current = groupsToFeatureMap(result.groups);
  await rebuildColdSourceFromCache(src, context.refs.entityFeatureCacheRef.current);
}

export function syncColdLayer(context: ColdLayerSyncContext) {
  const { map, refs, mapLoadedRef } = context;
  refs.syncFrameRef.current = null;
  if (!mapLoadedRef.current) return;

  const src = map.getSource('cold') as maplibregl.GeoJSONSource | undefined;
  if (!src) return;

  const entities = filterVisibleEntities(
    useMapStore.getState().entities,
    useUIStore.getState().layerStates,
  );
  const previousSnapshot = refs.prevEntitiesRef.current;
  const requestVersion = ++refs.syncVersionRef.current;

  if (!previousSnapshot) {
    refs.prevEntitiesRef.current = entities;
    void syncAllColdFeatures(context, src, entities, requestVersion);
    return;
  }

  const diff = diffEntities(previousSnapshot, entities);
  refs.prevEntitiesRef.current = entities;
  if (!hasEntityChanges(diff)) return;

  if (diffSize(diff) > FULL_SYNC_ENTITY_CHANGE_THRESHOLD) {
    void syncAllColdFeatures(context, src, entities, requestVersion);
    return;
  }

  void applyIncrementalColdSync(context, src, diff, requestVersion);
}

export function cancelScheduledSync(syncFrameRef: React.MutableRefObject<number | null>) {
  if (syncFrameRef.current === null) return;
  cancelAnimationFrame(syncFrameRef.current);
  syncFrameRef.current = null;
}

export function unsubscribeColdLayer(subscriptions: ColdLayerSubscriptions) {
  subscriptions.unsubscribeStore();
  subscriptions.unsubscribeUI();
  subscriptions.unsubscribeSettings();
}

export interface ColdLayerSetupInput {
  map: maplibregl.Map;
  mapLoadedRef: React.RefObject<boolean>;
  bridge: SpatialWorkerBridge;
  refs: ColdLayerRefs;
}

export function setupColdLayerSync({
  map,
  mapLoadedRef,
  bridge,
  refs,
}: ColdLayerSetupInput): (() => void) | void {
  let cancelled = false;

  const context: ColdLayerSyncContext = {
    map,
    bridge,
    mapLoadedRef,
    refs,
    isCancelled: () => cancelled,
  };

  const scheduleSync = () => {
    if (refs.syncFrameRef.current !== null) return;
    refs.syncFrameRef.current = requestAnimationFrame(() => syncColdLayer(context));
  };

  const unsubscribeStore = useMapStore.subscribe((state, prevState) => {
    if (state.entities !== prevState.entities) {
      scheduleSync();
    }
  });
  const unsubscribeUI = useUIStore.subscribe((state, prevState) => {
    if (state.layerStates !== prevState.layerStates) {
      scheduleSync();
    }
  });
  const unsubscribeSettings = useSettingsStore.subscribe((state, prevState) => {
    if (!hasColdRenderSettingsChanged(state, prevState)) return;
    refs.prevEntitiesRef.current = null;
    refs.entityFeatureCacheRef.current = new Map();
    scheduleSync();
  });
  const subscriptions: ColdLayerSubscriptions = {
    unsubscribeStore,
    unsubscribeUI,
    unsubscribeSettings,
  };

  const onLoad = () => {
    scheduleSync();
  };

  const cleanup = () => {
    cancelled = true;
    unsubscribeColdLayer(subscriptions);
    cancelScheduledSync(refs.syncFrameRef);
  };

  if (mapLoadedRef.current) {
    onLoad();
    return cleanup;
  }

  map.once('load', onLoad);
  return () => {
    cleanup();
    map.off('load', onLoad);
  };
}
