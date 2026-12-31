import type * as maplibregl from 'maplibre-gl';
import { formatNumber, t } from '@/i18n';
import type { GeoJSONFeatureId } from 'maplibre-gl';
import { useMapStore } from '@/stores/mapStore';
import { useSettingsStore, type SettingsState } from '@/stores/settingsStore';
import { useTaskProgressStore } from '@/stores/taskProgressStore';
import { useUIStore } from '@/stores/uiStore';
import { filterVisibleEntities } from '@/features/map/lib/layerState';
import type { SpatialWorkerBridge } from '@/core/workers/spatialBridge';
import type { EntityFeatureGroup, SerializedEntity } from '@/core/workers/protocol';
import { isColdSyncEntity } from '@/core/geometry/compile';
import {
  DEFAULT_COLD_FEATURE_STYLE,
  type ColdFeatureStyle,
} from '@/core/geometry/apolloCompile/featureStyle';
import {
  featureId,
  isColdRenderableFeature,
  setColdSourceData,
  updateColdSource,
} from './coldLayerSource';

type EntitySnapshot = Map<string, SerializedEntity>;

export interface EntityDiff {
  added: SerializedEntity[];
  updated: SerializedEntity[];
  removed: string[];
}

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

export interface ColdSourceUploadProgress {
  processed: number;
  total: number;
}

export async function rebuildColdSourceFromCache(
  src: maplibregl.GeoJSONSource,
  cache: Map<string, GeoJSON.Feature[]>,
  onProgress?: (progress: ColdSourceUploadProgress) => void,
) {
  const features: GeoJSON.Feature[] = [];
  for (const bucket of cache.values()) {
    for (let i = 0; i < bucket.length; i++) {
      const feature = bucket[i]!;
      if (isColdRenderableFeature(feature)) features.push(feature);
    }
  }
  const total = features.length;
  onProgress?.({ processed: 0, total });
  await setColdSourceData(src, features);
  onProgress?.({ processed: total, total });
}

export async function applyColdDeltaToSource(
  src: maplibregl.GeoJSONSource,
  previousFeatures: GeoJSON.Feature[],
  changed: EntityFeatureGroup[],
) {
  const remove: GeoJSONFeatureId[] = [];
  for (const f of previousFeatures) {
    if (!isColdRenderableFeature(f)) continue;
    const id = featureId(f);
    if (id != null) remove.push(id);
  }
  const add: GeoJSON.Feature[] = [];
  for (const group of changed) {
    for (const feature of group.features) {
      if (isColdRenderableFeature(feature)) add.push(feature);
    }
  }
  if (remove.length === 0 && add.length === 0) return;
  await updateColdSource(src, {
    ...(remove.length > 0 ? { remove } : {}),
    ...(add.length > 0 ? { add } : {}),
  });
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
  const totalEntities = entities.size;
  if (totalEntities > 0) {
    useTaskProgressStore.getState().beginTask({
      id: renderTaskId,
      label: t('editor.coldSync.rendering'),
      detail: t('editor.coldSync.entityCount', { count: formatNumber(totalEntities) }),
      progress: 0,
      stage: 'render',
      processed: 0,
      total: totalEntities,
      unit: 'entities',
      visibleAfterMs: 1000,
      blocksEditing: true,
    });
  }
  const reportRender = (
    progress: number,
    processed: number,
    total: number,
    unit: 'entities' | 'features' = 'entities',
  ) => {
    if (totalEntities === 0) return;
    useTaskProgressStore.getState().updateTask(renderTaskId, {
      progress: Math.min(0.99, Math.max(0, progress)),
      stage: 'render',
      processed: Math.max(0, Math.min(processed, total)),
      total,
      unit,
    });
  };
  try {
    const style = currentColdFeatureStyle();
    const request = {
      type: 'SYNC' as const,
      entities: [...entities.values()],
      ...(style ? { style } : {}),
    };
    const onSyncProgress = (update: {
      phase: 'send' | 'compile' | 'stitch';
      processed: number;
      total: number;
    }) => {
      const ratio = update.total > 0 ? update.processed / update.total : 1;
      const total = update.total || totalEntities;
      if (update.phase === 'send') {
        reportRender(0.05 * ratio, update.processed, total);
      } else if (update.phase === 'compile') {
        reportRender(0.05 + 0.55 * ratio, update.processed, total);
      } else {
        reportRender(0.6 + 0.2 * ratio, update.processed, total);
      }
    };
    // The await must precede the cancellation/version guards below — they
    // exist to detect staleness that occurs *during* the worker round-trip.
    // Deferring the await past them would defeat the race protection.
    // react-doctor-disable-next-line react-doctor/async-defer-await
    const result =
      typeof context.bridge.sendWithProgress === 'function'
        ? await context.bridge.sendWithProgress(request, onSyncProgress)
        : await context.bridge.send(request);
    if (context.isCancelled() || requestVersion !== context.refs.syncVersionRef.current) return;
    if (result.type !== 'COLD_READY') return;
    context.refs.entityFeatureCacheRef.current = groupsToFeatureMap(result.groups);
    await rebuildColdSourceFromCache(src, context.refs.entityFeatureCacheRef.current, (upload) => {
      const ratio = upload.total > 0 ? upload.processed / upload.total : 1;
      reportRender(0.8 + 0.2 * ratio, upload.processed, upload.total, 'features');
    });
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
    isColdSyncEntity,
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
