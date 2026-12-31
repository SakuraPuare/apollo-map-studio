import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type * as ReactModule from 'react';
import type { SerializedEntity } from '@/core/workers/protocol';
import {
  applyColdDeltaResult,
  applyColdDeltaToSource,
  applyColdReadyResult,
  applyIncrementalColdSync,
  cancelScheduledSync,
  diffEntities,
  groupsToFeatureMap,
  hasColdRenderSettingsChanged,
  hasEntityChanges,
  rebuildColdSourceFromCache,
  setupColdLayerSync,
  syncAllColdFeatures,
  syncColdLayer,
  unsubscribeColdLayer,
} from '../coldLayerSync';
import { filterVisibleEntities } from '@/features/map/lib/layerState';
import { useSettingsStore } from '@/stores/settingsStore';
import { useMapStore } from '@/stores/mapStore';
import { useUIStore } from '@/stores/uiStore';
import { useTaskProgressStore } from '@/stores/taskProgressStore';

function makeFeature(id: string, idx = 0): GeoJSON.Feature {
  return {
    type: 'Feature',
    id: `${id}:feature:${idx}`,
    properties: { id },
    geometry: { type: 'Point', coordinates: [idx, 0] },
  };
}

function makeEntity(id: string, entityType = 'polyline'): SerializedEntity {
  return { id, entityType, points: [] } as SerializedEntity;
}

class FakeGeoJSONSource {
  setDataCalls: unknown[][] = [];
  updateDataCalls: unknown[][] = [];

  setData(...args: unknown[]) {
    this.setDataCalls.push(args);
    return this;
  }

  updateData(...args: unknown[]) {
    this.updateDataCalls.push(args);
    return this;
  }
}

const initialUIState = useUIStore.getState();
const initialSettingsState = useSettingsStore.getState();

function refs() {
  return {
    prevEntitiesRef: { current: null as Map<string, SerializedEntity> | null },
    syncFrameRef: { current: null as number | null },
    syncVersionRef: { current: 0 },
    entityFeatureCacheRef: { current: new Map<string, GeoJSON.Feature[]>() },
  };
}

function context({
  source = new FakeGeoJSONSource(),
  bridgeSend = vi.fn(),
  mapLoaded = true,
  cancelled = false,
  coldRefs = refs(),
}: {
  source?: FakeGeoJSONSource;
  bridgeSend?: ReturnType<typeof vi.fn>;
  mapLoaded?: boolean;
  cancelled?: boolean;
  coldRefs?: ReturnType<typeof refs>;
} = {}) {
  const map = {
    getSource: vi.fn((id: string) => (id === 'cold' ? source : undefined)),
    once: vi.fn(),
    off: vi.fn(),
  };
  return {
    context: {
      map,
      bridge: { send: bridgeSend },
      mapLoadedRef: { current: mapLoaded },
      refs: coldRefs,
      isCancelled: () => cancelled,
    },
    map,
    source,
    bridgeSend,
    refs: coldRefs,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  useMapStore.setState({ entities: new Map() });
  useMapStore.temporal.getState().clear();
  useUIStore.setState(initialUIState, true);
  useSettingsStore.setState(initialSettingsState, true);
  useTaskProgressStore.setState({ activeTask: null });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  useMapStore.setState({ entities: new Map() });
  useMapStore.temporal.getState().clear();
  useUIStore.setState(initialUIState, true);
  useSettingsStore.setState(initialSettingsState, true);
  useTaskProgressStore.setState({ activeTask: null });
});

describe('groupsToFeatureMap', () => {
  it('converts worker feature groups into cache buckets', () => {
    const a = makeFeature('a');
    const b = makeFeature('b');

    const cache = groupsToFeatureMap([
      { id: 'a', features: [a] },
      { id: 'b', features: [b] },
    ]);

    expect([...cache.keys()]).toEqual(['a', 'b']);
    expect(cache.get('a')).toEqual([a]);
    expect(cache.get('b')).toEqual([b]);
  });

  it('last duplicate worker group wins, matching Map#set semantics', () => {
    const first = makeFeature('same', 1);
    const second = makeFeature('same', 2);

    const cache = groupsToFeatureMap([
      { id: 'same', features: [first] },
      { id: 'same', features: [second] },
    ]);

    expect(cache.get('same')).toEqual([second]);
  });
});

describe('cold source update helpers', () => {
  it('rebuildColdSourceFromCache replaces the source in one setData call', async () => {
    const source = new FakeGeoJSONSource();
    const features = Array.from({ length: 4001 }, (_, i) => ({
      type: 'Feature' as const,
      id: `feature-${i}`,
      properties: { id: 'entity-1' },
      geometry: { type: 'Point' as const, coordinates: [i, 0] },
    }));
    const cache = new Map<string, GeoJSON.Feature[]>([['entity-1', features]]);

    await rebuildColdSourceFromCache(source as never, cache);

    expect(source.setDataCalls).toEqual([[{ type: 'FeatureCollection', features }]]);
    expect(source.updateDataCalls).toEqual([]);
  });

  it('rebuildColdSourceFromCache reports feature progress', async () => {
    const source = new FakeGeoJSONSource();
    const features = Array.from({ length: 3 }, (_, i) => makeFeature('entity-1', i));
    const progress = vi.fn();

    await rebuildColdSourceFromCache(
      source as never,
      new Map<string, GeoJSON.Feature[]>([['entity-1', features]]),
      progress,
    );

    expect(progress.mock.calls).toEqual([
      [{ processed: 0, total: 3 }],
      [{ processed: 3, total: 3 }],
    ]);
  });

  it('rebuildColdSourceFromCache drops unpainted noStroke line features', async () => {
    const source = new FakeGeoJSONSource();
    const baseEdge: GeoJSON.Feature = {
      type: 'Feature',
      id: 'lane-1:laneEdgeLeft:noStroke:left',
      properties: { id: 'lane-1', noStroke: true },
      geometry: {
        type: 'LineString',
        coordinates: [
          [0, 0],
          [1, 1],
        ],
      },
    };
    const fill: GeoJSON.Feature = {
      type: 'Feature',
      id: 'lane-1:shape:noStroke',
      properties: { id: 'lane-1', noStroke: true },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 0],
          ],
        ],
      },
    };

    await rebuildColdSourceFromCache(source as never, new Map([['lane-1', [baseEdge, fill]]]));

    expect(source.setDataCalls).toEqual([[{ type: 'FeatureCollection', features: [fill] }]]);
  });

  it('applyColdDeltaToSource removes previous ids and adds changed features in one diff', async () => {
    const source = new FakeGeoJSONSource();
    const previous: GeoJSON.Feature[] = [
      {
        type: 'Feature',
        id: 'old-shape',
        properties: { id: 'entity-1' },
        geometry: { type: 'Point', coordinates: [0, 0] },
      },
      {
        type: 'Feature',
        properties: { id: 'entity-1' },
        geometry: { type: 'Point', coordinates: [1, 0] },
      },
    ];
    const next: GeoJSON.Feature = {
      type: 'Feature',
      id: 'new-shape',
      properties: { id: 'entity-1' },
      geometry: { type: 'Point', coordinates: [3, 0] },
    };

    await applyColdDeltaToSource(source as never, previous, [{ id: 'entity-1', features: [next] }]);

    expect(source.updateDataCalls).toEqual([[{ remove: ['old-shape'], add: [next] }]]);
  });

  it('applyColdDeltaToSource only adds when previous features have no removable ids', async () => {
    const source = new FakeGeoJSONSource();
    const previous: GeoJSON.Feature[] = [
      {
        type: 'Feature',
        properties: { id: 'entity-1' },
        geometry: { type: 'Point', coordinates: [0, 0] },
      },
    ];

    await applyColdDeltaToSource(source as never, previous, []);

    expect(source.updateDataCalls).toEqual([]);
  });

  it('applyColdDeltaToSource sends large changed feature adds in one diff', async () => {
    const source = new FakeGeoJSONSource();
    const features = Array.from({ length: 4001 }, (_, i) => ({
      type: 'Feature' as const,
      id: `next-${i}`,
      properties: { id: 'entity-1' },
      geometry: { type: 'Point' as const, coordinates: [i, 0] },
    }));

    await applyColdDeltaToSource(source as never, [], [{ id: 'entity-1', features }]);

    expect(source.updateDataCalls).toEqual([[{ add: features }]]);
  });
});

describe('cold layer sync internals', () => {
  it('syncAllColdFeatures sends all entities, caches groups, and rebuilds the source', async () => {
    const feature = makeFeature('lane-1');
    const entity = makeEntity('lane-1', 'lane');
    const {
      context: ctx,
      source,
      bridgeSend,
    } = context({
      bridgeSend: vi.fn().mockResolvedValue({
        type: 'COLD_READY',
        groups: [{ id: 'lane-1', features: [feature] }],
      }),
    });

    await syncAllColdFeatures(ctx as never, source as never, new Map([[entity.id, entity]]), 0);

    expect(bridgeSend).toHaveBeenCalledWith({ type: 'SYNC', entities: [entity] });
    expect(ctx.refs.entityFeatureCacheRef.current.get('lane-1')).toEqual([feature]);
    expect(source.setDataCalls).toEqual([[{ type: 'FeatureCollection', features: [feature] }]]);
    expect(source.updateDataCalls).toEqual([]);
    expect(useTaskProgressStore.getState().activeTask).toBeNull();
  });

  it('sends the non-default render style snapshot with sync requests', async () => {
    const feature = makeFeature('lane-1');
    const entity = makeEntity('lane-1', 'lane');
    useSettingsStore.setState({ laneFillOpacity: 0.33 });
    const {
      context: ctx,
      source,
      bridgeSend,
    } = context({
      bridgeSend: vi.fn().mockResolvedValue({
        type: 'COLD_READY',
        groups: [{ id: 'lane-1', features: [feature] }],
      }),
    });

    await syncAllColdFeatures(ctx as never, source as never, new Map([[entity.id, entity]]), 0);

    expect(bridgeSend).toHaveBeenCalledWith({
      type: 'SYNC',
      entities: [entity],
      style: expect.objectContaining({ laneFillOpacity: 0.33 }),
    });
  });

  it('syncAllColdFeatures ignores stale worker responses after version changes', async () => {
    const feature = makeFeature('lane-1');
    const { context: ctx, source } = context({
      bridgeSend: vi.fn().mockResolvedValue({
        type: 'COLD_READY',
        groups: [{ id: 'lane-1', features: [feature] }],
      }),
    });
    ctx.refs.syncVersionRef.current = 2;

    await syncAllColdFeatures(
      ctx as never,
      source as never,
      new Map([['lane-1', makeEntity('lane-1', 'lane')]]),
      1,
    );

    expect(ctx.refs.entityFeatureCacheRef.current.size).toBe(0);
    expect(source.setDataCalls).toEqual([]);
    expect(source.updateDataCalls).toEqual([]);
  });

  it('syncAllColdFeatures ignores cancelled, non-ready, and failed worker responses', async () => {
    const feature = makeFeature('lane-1');
    const cancelledCase = context({
      cancelled: true,
      bridgeSend: vi.fn().mockResolvedValue({
        type: 'COLD_READY',
        groups: [{ id: 'lane-1', features: [feature] }],
      }),
    });

    await syncAllColdFeatures(
      cancelledCase.context as never,
      cancelledCase.source as never,
      new Map([['lane-1', makeEntity('lane-1', 'lane')]]),
      0,
    );

    expect(cancelledCase.context.refs.entityFeatureCacheRef.current.size).toBe(0);
    expect(cancelledCase.source.setDataCalls).toEqual([]);

    const nonReadyCase = context({
      bridgeSend: vi.fn().mockResolvedValue({ type: 'COLD_DELTA', removed: [], changed: [] }),
    });
    await syncAllColdFeatures(
      nonReadyCase.context as never,
      nonReadyCase.source as never,
      new Map(),
      0,
    );
    expect(nonReadyCase.source.setDataCalls).toEqual([]);

    const failedCase = context({ bridgeSend: vi.fn().mockRejectedValue(new Error('offline')) });
    await syncAllColdFeatures(
      failedCase.context as never,
      failedCase.source as never,
      new Map([['lane-1', makeEntity('lane-1', 'lane')]]),
      0,
    );
    expect(failedCase.source.setDataCalls).toEqual([]);
    expect(useTaskProgressStore.getState().activeTask).toBeNull();
  });

  it('applyColdDeltaResult removes cached old features and adds changed groups', async () => {
    const previous = {
      type: 'Feature' as const,
      id: 'old-feature',
      properties: { id: 'lane-1' },
      geometry: { type: 'Point' as const, coordinates: [0, 0] },
    };
    const next = {
      type: 'Feature' as const,
      id: 'new-feature',
      properties: { id: 'lane-1' },
      geometry: { type: 'Point' as const, coordinates: [1, 0] },
    };
    const { context: ctx, source } = context();
    ctx.refs.entityFeatureCacheRef.current.set('lane-1', [previous]);

    await applyColdDeltaResult(ctx as never, source as never, {
      type: 'COLD_DELTA',
      requestId: 'delta-1',
      removed: ['removed-lane'],
      changed: [{ id: 'lane-1', features: [next] }],
    });

    expect(ctx.refs.entityFeatureCacheRef.current.get('lane-1')).toEqual([next]);
    expect(source.updateDataCalls).toEqual([[{ remove: ['old-feature'], add: [next] }]]);
  });

  it('applyColdReadyResult rebuilds the source from worker groups', async () => {
    const feature = {
      type: 'Feature' as const,
      id: 'ready-feature',
      properties: { id: 'lane-2' },
      geometry: { type: 'Point' as const, coordinates: [2, 0] },
    };
    const { context: ctx, source } = context();
    ctx.refs.entityFeatureCacheRef.current.set('stale-lane', [makeFeature('stale-lane')]);

    await applyColdReadyResult(ctx as never, source as never, {
      type: 'COLD_READY',
      requestId: 'ready-1',
      groups: [{ id: 'lane-2', features: [feature] }],
    });

    expect([...ctx.refs.entityFeatureCacheRef.current.keys()]).toEqual(['lane-2']);
    expect(source.setDataCalls).toEqual([[{ type: 'FeatureCollection', features: [feature] }]]);
    expect(source.updateDataCalls).toEqual([]);
  });

  it('applyIncrementalColdSync applies delta responses and ignores stale, unknown, or failed responses', async () => {
    const oldFeature = {
      type: 'Feature' as const,
      id: 'old-feature',
      properties: { id: 'lane-1' },
      geometry: { type: 'Point' as const, coordinates: [0, 0] },
    };
    const nextFeature = {
      type: 'Feature' as const,
      id: 'next-feature',
      properties: { id: 'lane-1' },
      geometry: { type: 'Point' as const, coordinates: [1, 0] },
    };
    const deltaCase = context({
      bridgeSend: vi.fn().mockResolvedValue({
        type: 'COLD_DELTA',
        removed: [],
        changed: [{ id: 'lane-1', features: [nextFeature] }],
      }),
    });
    deltaCase.context.refs.entityFeatureCacheRef.current.set('lane-1', [oldFeature]);

    await applyIncrementalColdSync(
      deltaCase.context as never,
      deltaCase.source as never,
      { added: [], updated: [makeEntity('lane-1', 'lane')], removed: [] },
      0,
    );

    expect(deltaCase.context.refs.entityFeatureCacheRef.current.get('lane-1')).toEqual([
      nextFeature,
    ]);
    expect(deltaCase.source.updateDataCalls).toEqual([
      [{ remove: ['old-feature'], add: [nextFeature] }],
    ]);

    const staleCase = context({
      bridgeSend: vi.fn().mockResolvedValue({
        type: 'COLD_DELTA',
        removed: [],
        changed: [{ id: 'lane-1', features: [nextFeature] }],
      }),
    });
    staleCase.context.refs.syncVersionRef.current = 2;
    await applyIncrementalColdSync(
      staleCase.context as never,
      staleCase.source as never,
      { added: [], updated: [], removed: ['lane-1'] },
      1,
    );
    expect(staleCase.source.updateDataCalls).toEqual([]);

    const unknownCase = context({ bridgeSend: vi.fn().mockResolvedValue({ type: 'NOOP' }) });
    await applyIncrementalColdSync(
      unknownCase.context as never,
      unknownCase.source as never,
      { added: [], updated: [], removed: [] },
      0,
    );
    expect(unknownCase.source.setDataCalls).toEqual([]);
    expect(unknownCase.source.updateDataCalls).toEqual([]);

    const failedCase = context({ bridgeSend: vi.fn().mockRejectedValue(new Error('offline')) });
    await applyIncrementalColdSync(
      failedCase.context as never,
      failedCase.source as never,
      { added: [], updated: [], removed: [] },
      0,
    );
    expect(failedCase.source.updateDataCalls).toEqual([]);
  });

  it('applyIncrementalColdSync ignores worker responses after cancellation', async () => {
    const feature = makeFeature('lane-1');
    const cancelledCase = context({
      cancelled: true,
      bridgeSend: vi.fn().mockResolvedValue({
        type: 'COLD_READY',
        groups: [{ id: 'lane-1', features: [feature] }],
      }),
    });

    await applyIncrementalColdSync(
      cancelledCase.context as never,
      cancelledCase.source as never,
      { added: [makeEntity('lane-1', 'lane')], updated: [], removed: [] },
      0,
    );

    expect(cancelledCase.context.refs.entityFeatureCacheRef.current.size).toBe(0);
    expect(cancelledCase.source.setDataCalls).toEqual([]);
    expect(cancelledCase.source.updateDataCalls).toEqual([]);
  });

  it('applyIncrementalColdSync handles COLD_READY fallback responses', async () => {
    const feature = makeFeature('lane-2');
    const {
      context: ctx,
      source,
      bridgeSend,
    } = context({
      bridgeSend: vi.fn().mockResolvedValue({
        type: 'COLD_READY',
        groups: [{ id: 'lane-2', features: [feature] }],
      }),
    });
    const added = makeEntity('lane-2', 'lane');

    await applyIncrementalColdSync(
      ctx as never,
      source as never,
      { added: [added], updated: [], removed: [] },
      0,
    );

    expect(bridgeSend).toHaveBeenCalledWith({
      type: 'INCREMENTAL',
      added: [added],
      updated: [],
      removed: [],
    });
    expect(ctx.refs.entityFeatureCacheRef.current.get('lane-2')).toEqual([feature]);
    expect(source.setDataCalls[0]).toEqual([{ type: 'FeatureCollection', features: [feature] }]);
    expect(source.updateDataCalls).toEqual([]);
  });

  it('syncColdLayer returns early when unloaded, source is missing, or entities are unchanged', async () => {
    const lane = makeEntity('lane-1', 'lane');

    const unloaded = context({ mapLoaded: false });
    useMapStore.setState({ entities: new Map([[lane.id, lane]]) });
    syncColdLayer(unloaded.context as never);
    await Promise.resolve();
    expect(unloaded.bridgeSend).not.toHaveBeenCalled();
    expect(unloaded.context.refs.syncFrameRef.current).toBeNull();

    const missingSource = context();
    missingSource.map.getSource.mockReturnValue(undefined);
    syncColdLayer(missingSource.context as never);
    await Promise.resolve();
    expect(missingSource.bridgeSend).not.toHaveBeenCalled();

    const unchanged = context({
      bridgeSend: vi.fn().mockResolvedValue({ type: 'COLD_READY', groups: [] }),
    });
    unchanged.context.refs.prevEntitiesRef.current = new Map([[lane.id, lane]]);
    useMapStore.setState({ entities: new Map([[lane.id, lane]]) });
    syncColdLayer(unchanged.context as never);
    await Promise.resolve();
    expect(unchanged.bridgeSend).not.toHaveBeenCalled();
  });

  it('syncColdLayer performs first full sync and later incremental sync', async () => {
    const lane1 = makeEntity('lane-1', 'lane');
    const lane2 = makeEntity('lane-2', 'lane');
    const { context: ctx, bridgeSend } = context({
      bridgeSend: vi
        .fn()
        .mockResolvedValueOnce({
          type: 'COLD_READY',
          groups: [{ id: 'lane-1', features: [makeFeature('lane-1')] }],
        })
        .mockResolvedValueOnce({
          type: 'COLD_DELTA',
          removed: [],
          changed: [{ id: 'lane-2', features: [makeFeature('lane-2')] }],
        }),
    });

    useMapStore.setState({ entities: new Map([[lane1.id, lane1]]) });
    syncColdLayer(ctx as never);
    await Promise.resolve();

    useMapStore.setState({
      entities: new Map([
        [lane1.id, lane1],
        [lane2.id, lane2],
      ]),
    });
    syncColdLayer(ctx as never);
    await Promise.resolve();

    expect(bridgeSend).toHaveBeenNthCalledWith(1, { type: 'SYNC', entities: [lane1] });
    expect(bridgeSend).toHaveBeenNthCalledWith(2, {
      type: 'INCREMENTAL',
      added: [lane2],
      updated: [],
      removed: [],
    });
  });

  it('syncColdLayer snapshot excludes hidden entity types', async () => {
    const lane = makeEntity('lane-1', 'lane');
    const signal = makeEntity('signal-1', 'signal');
    useMapStore.setState({
      entities: new Map([
        [lane.id, lane],
        [signal.id, signal],
      ]),
    });
    useUIStore.getState().setLayerVisible('lane', false);
    const { context: ctx, bridgeSend } = context({
      bridgeSend: vi.fn().mockResolvedValue({ type: 'COLD_READY', groups: [] }),
    });

    syncColdLayer(ctx as never);
    await Promise.resolve();

    expect(bridgeSend).toHaveBeenCalledWith({ type: 'SYNC', entities: [signal] });
    expect([...ctx.refs.prevEntitiesRef.current!.keys()]).toEqual([signal.id]);
  });

  it('syncColdLayer snapshot skips geometry-less records but keeps hit-test-only entities', async () => {
    const lane = makeEntity('lane-1', 'lane');
    const overlap = makeEntity('overlap-1', 'overlap');
    const parkingLot = makeEntity('parking-lot-1', 'parkingLot');
    useMapStore.setState({
      entities: new Map([
        [lane.id, lane],
        [overlap.id, overlap],
        [parkingLot.id, parkingLot],
      ]),
    });
    const { context: ctx, bridgeSend } = context({
      bridgeSend: vi.fn().mockResolvedValue({ type: 'COLD_READY', groups: [] }),
    });

    syncColdLayer(ctx as never);
    await Promise.resolve();

    expect(bridgeSend).toHaveBeenCalledWith({ type: 'SYNC', entities: [lane, parkingLot] });
    expect([...ctx.refs.prevEntitiesRef.current!.keys()]).toEqual([lane.id, parkingLot.id]);
  });

  it('syncColdLayer falls back to full sync when the diff is too large', async () => {
    const { context: ctx, bridgeSend } = context({
      bridgeSend: vi.fn().mockResolvedValue({ type: 'COLD_READY', groups: [] }),
    });
    const previous = new Map<string, SerializedEntity>();
    const next = new Map<string, SerializedEntity>();
    for (let i = 0; i < 5002; i++) {
      const entity = makeEntity(`lane-${i}`, 'lane');
      previous.set(entity.id, entity);
      next.set(entity.id, makeEntity(entity.id, 'lane'));
    }
    ctx.refs.prevEntitiesRef.current = previous;
    useMapStore.setState({ entities: next });

    syncColdLayer(ctx as never);
    await Promise.resolve();

    expect(bridgeSend).toHaveBeenCalledWith({
      type: 'SYNC',
      entities: [...next.values()],
    });
  });

  it('cleanup cancels in-flight full sync results before they update the source', async () => {
    const rafCallbacks: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    const lane = makeEntity('lane-1', 'lane');
    const readyFeature = makeFeature(lane.id);
    let resolveReady: (value: unknown) => void = () => {};
    const bridgeSend = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveReady = resolve;
        }),
    );
    const { map, source, refs: coldRefs } = context();
    useMapStore.setState({ entities: new Map([[lane.id, lane]]) });

    const cleanup = setupColdLayerSync({
      map: map as never,
      mapLoadedRef: { current: true },
      bridge: { send: bridgeSend } as never,
      refs: coldRefs as never,
    });

    rafCallbacks[0]!(0);
    expect(bridgeSend).toHaveBeenCalledWith({ type: 'SYNC', entities: [lane] });

    cleanup?.();
    resolveReady({
      type: 'COLD_READY',
      groups: [{ id: lane.id, features: [readyFeature] }],
    });
    await Promise.resolve();

    expect(coldRefs.entityFeatureCacheRef.current.size).toBe(0);
    expect(source.setDataCalls).toEqual([]);
    expect(source.updateDataCalls).toEqual([]);
  });

  it('cancelScheduledSync cancels only pending animation frames', () => {
    const cancel = vi.fn();
    vi.stubGlobal('cancelAnimationFrame', cancel);
    const syncFrameRef = { current: 42 };

    cancelScheduledSync(syncFrameRef);
    cancelScheduledSync(syncFrameRef);

    expect(cancel).toHaveBeenCalledTimes(1);
    expect(cancel).toHaveBeenCalledWith(42);
    expect(syncFrameRef.current).toBeNull();
  });

  it('unsubscribeColdLayer tears down all subscriptions', () => {
    const subscriptions = {
      unsubscribeStore: vi.fn(),
      unsubscribeUI: vi.fn(),
      unsubscribeSettings: vi.fn(),
    };

    unsubscribeColdLayer(subscriptions);

    expect(subscriptions.unsubscribeStore).toHaveBeenCalledTimes(1);
    expect(subscriptions.unsubscribeUI).toHaveBeenCalledTimes(1);
    expect(subscriptions.unsubscribeSettings).toHaveBeenCalledTimes(1);
  });

  it('setupColdLayerSync schedules loaded maps and cleans up', () => {
    const rafCallbacks: FrameRequestCallback[] = [];
    const cancel = vi.fn();
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.stubGlobal('cancelAnimationFrame', cancel);
    const lane = makeEntity('lane-1', 'lane');
    useMapStore.setState({ entities: new Map([[lane.id, lane]]) });
    const { map, refs: coldRefs } = context({ bridgeSend: vi.fn() });

    const cleanup = setupColdLayerSync({
      map: map as never,
      mapLoadedRef: { current: true },
      bridge: { send: vi.fn().mockResolvedValue({ type: 'COLD_READY', groups: [] }) } as never,
      refs: coldRefs as never,
    });

    expect(rafCallbacks).toHaveLength(1);
    expect(typeof cleanup).toBe('function');

    cleanup?.();

    expect(cancel).toHaveBeenCalledWith(1);
  });

  it('setupColdLayerSync waits for map load when the map is not loaded yet', () => {
    const { map, refs: coldRefs } = context({ mapLoaded: false });

    const cleanup = setupColdLayerSync({
      map: map as never,
      mapLoadedRef: { current: false },
      bridge: { send: vi.fn() } as never,
      refs: coldRefs as never,
    });

    expect(map.once).toHaveBeenCalledWith('load', expect.any(Function));

    cleanup?.();

    expect(map.off).toHaveBeenCalledWith('load', expect.any(Function));
  });

  it('setupColdLayerSync schedules sync after a deferred map load', () => {
    const rafCallbacks: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    const lane = makeEntity('lane-1', 'lane');
    useMapStore.setState({ entities: new Map([[lane.id, lane]]) });
    const { map, refs: coldRefs } = context();
    const mapLoadedRef = { current: false };

    const cleanup = setupColdLayerSync({
      map: map as never,
      mapLoadedRef,
      bridge: { send: vi.fn() } as never,
      refs: coldRefs as never,
    });

    expect(rafCallbacks).toHaveLength(0);

    mapLoadedRef.current = true;
    const onLoad = map.once.mock.calls[0]![1] as () => void;
    onLoad();

    expect(rafCallbacks).toHaveLength(1);

    cleanup?.();
  });

  it('setupColdLayerSync ignores subscription updates that do not affect cold layers', () => {
    const rafCallbacks: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    const { map, refs: coldRefs } = context();

    const cleanup = setupColdLayerSync({
      map: map as never,
      mapLoadedRef: { current: true },
      bridge: { send: vi.fn().mockResolvedValue({ type: 'COLD_READY', groups: [] }) } as never,
      refs: coldRefs as never,
    });

    rafCallbacks[0]!(0);
    useMapStore.setState({});
    useUIStore.getState().setCursorLngLat([1, 2]);
    useSettingsStore.setState({ snapRadius: useSettingsStore.getState().snapRadius + 1 });

    expect(rafCallbacks).toHaveLength(1);
    expect(coldRefs.prevEntitiesRef.current).not.toBeNull();

    cleanup?.();
  });

  it('setupColdLayerSync unsubscribes before cancelling pending frames', () => {
    const events: string[] = [];
    vi.stubGlobal(
      'requestAnimationFrame',
      vi.fn(() => 7),
    );
    vi.stubGlobal(
      'cancelAnimationFrame',
      vi.fn(() => {
        events.push('cancel');
      }),
    );
    vi.spyOn(useMapStore, 'subscribe').mockReturnValue(() => {
      events.push('store');
    });
    vi.spyOn(useUIStore, 'subscribe').mockReturnValue(() => {
      events.push('ui');
    });
    vi.spyOn(useSettingsStore, 'subscribe').mockReturnValue(() => {
      events.push('settings');
    });
    const { map, refs: coldRefs } = context();

    const cleanup = setupColdLayerSync({
      map: map as never,
      mapLoadedRef: { current: true },
      bridge: { send: vi.fn() } as never,
      refs: coldRefs as never,
    });

    cleanup?.();

    expect(events).toEqual(['store', 'ui', 'settings', 'cancel']);
  });

  it('setupColdLayerSync reacts to store, UI, and settings subscriptions', () => {
    const rafCallbacks: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    const lane = makeEntity('lane-1', 'lane');
    useMapStore.setState({ entities: new Map([[lane.id, lane]]) });
    const { map, refs: coldRefs } = context();

    const cleanup = setupColdLayerSync({
      map: map as never,
      mapLoadedRef: { current: true },
      bridge: { send: vi.fn().mockResolvedValue({ type: 'COLD_READY', groups: [] }) } as never,
      refs: coldRefs as never,
    });

    expect(rafCallbacks).toHaveLength(1);
    rafCallbacks[0]!(0);

    useMapStore.setState({ entities: new Map([[lane.id, lane]]) });
    expect(rafCallbacks).toHaveLength(2);
    rafCallbacks[1]!(1);

    useUIStore.getState().setLayerLocked('lane', true);
    expect(rafCallbacks).toHaveLength(3);
    rafCallbacks[2]!(2);

    coldRefs.prevEntitiesRef.current = new Map([[lane.id, lane]]);
    coldRefs.entityFeatureCacheRef.current.set(lane.id, [makeFeature(lane.id)]);
    useSettingsStore.setState({
      laneFillOpacity: useSettingsStore.getState().laneFillOpacity === 0.5 ? 0.51 : 0.5,
    });
    expect(coldRefs.prevEntitiesRef.current).toBeNull();
    expect(coldRefs.entityFeatureCacheRef.current.size).toBe(0);
    expect(rafCallbacks).toHaveLength(4);

    cleanup?.();
  });

  it('useColdLayer initializes refs, skips missing inputs, and wires setup when ready', async () => {
    vi.resetModules();
    let refCursor = 0;
    const refSlots: Array<{ current: unknown }> = [];
    const cleanups: Array<undefined | void | (() => void)> = [];
    const useRef = vi.fn((initialValue: unknown) => {
      const index = refCursor++;
      refSlots[index] ??= { current: initialValue };
      return refSlots[index];
    });
    const useEffect = vi.fn((effect: () => undefined | void | (() => void)) => {
      cleanups.push(effect());
    });
    vi.doMock('react', async () => ({
      ...(await vi.importActual<typeof ReactModule>('react')),
      useEffect,
      useRef,
    }));
    const { useColdLayer } = await import('../useColdLayer');
    const map = {
      getSource: vi.fn(),
      once: vi.fn(),
      off: vi.fn(),
    };
    const actor = { getSnapshot: vi.fn() };
    const bridge = { send: vi.fn() };

    refCursor = 0;
    useColdLayer(
      { current: null } as never,
      { current: true },
      actor as never,
      { current: bridge } as never,
    );
    expect(refSlots[3]!.current).toBeInstanceOf(Map);
    expect(cleanups.at(-1)).toBeUndefined();

    refCursor = 0;
    useColdLayer(
      { current: map } as never,
      { current: true },
      actor as never,
      { current: null } as never,
    );
    expect(cleanups.at(-1)).toBeUndefined();

    refCursor = 0;
    useColdLayer(
      { current: map } as never,
      { current: false },
      actor as never,
      { current: bridge } as never,
    );
    expect(map.once).toHaveBeenCalledWith('load', expect.any(Function));
    expect(cleanups.at(-1)).toEqual(expect.any(Function));

    (cleanups.at(-1) as () => void)();
    expect(map.off).toHaveBeenCalledWith('load', expect.any(Function));
    vi.doUnmock('react');
    vi.resetModules();
  });
});

describe('layer visibility helpers', () => {
  it('filters hidden entity types out of the cold sync snapshot', () => {
    const lane = makeEntity('lane-1', 'lane');
    const signal = makeEntity('signal-1', 'signal');
    const entities = new Map([
      [lane.id, lane],
      [signal.id, signal],
    ]);

    const visible = filterVisibleEntities(entities, {
      lane: { visible: false, locked: false },
      signal: { visible: true, locked: false },
    });

    expect([...visible.keys()]).toEqual(['signal-1']);
  });
});

describe('diffEntities', () => {
  it('all entities added when prev is empty', () => {
    const e1 = makeEntity('e1');
    const e2 = makeEntity('e2');
    const diff = diffEntities(
      new Map(),
      new Map([
        ['e1', e1],
        ['e2', e2],
      ]),
    );
    expect(diff.added).toEqual([e1, e2]);
    expect(diff.updated).toHaveLength(0);
    expect(diff.removed).toHaveLength(0);
  });

  it('all entities removed when next is empty', () => {
    const prev = new Map([['e1', makeEntity('e1')]]);
    const diff = diffEntities(prev, new Map());
    expect(diff.removed).toEqual(['e1']);
    expect(diff.added).toHaveLength(0);
    expect(diff.updated).toHaveLength(0);
  });

  it('detects updated entity when reference changes', () => {
    const e1v1 = makeEntity('e1');
    const e1v2 = makeEntity('e1');
    const prev = new Map([['e1', e1v1]]);
    const next = new Map([['e1', e1v2]]);
    const diff = diffEntities(prev, next);
    expect(diff.updated).toHaveLength(1);
    expect(diff.updated[0]).toBe(e1v2);
    expect(diff.added).toHaveLength(0);
    expect(diff.removed).toHaveLength(0);
  });

  it('unchanged reference is not marked updated (identity check)', () => {
    const e1 = makeEntity('e1');
    const prev = new Map([['e1', e1]]);
    const next = new Map([['e1', e1]]);
    const diff = diffEntities(prev, next);
    expect(diff.updated).toHaveLength(0);
    expect(diff.added).toHaveLength(0);
    expect(diff.removed).toHaveLength(0);
  });

  it('handles add + update + remove in one diff', () => {
    const eKeep = makeEntity('keep');
    const eUpdate = makeEntity('update');
    const eUpdateV2 = makeEntity('update');
    const eRemove = makeEntity('remove');
    const eAdd = makeEntity('add');

    const prev = new Map<string, SerializedEntity>([
      ['keep', eKeep],
      ['update', eUpdate],
      ['remove', eRemove],
    ]);
    const next = new Map<string, SerializedEntity>([
      ['keep', eKeep],
      ['update', eUpdateV2],
      ['add', eAdd],
    ]);

    const diff = diffEntities(prev, next);
    expect(diff.added).toEqual([eAdd]);
    expect(diff.updated).toEqual([eUpdateV2]);
    expect(diff.removed).toEqual(['remove']);
  });

  it('returns empty diff for identical maps without scanning', () => {
    const e1 = makeEntity('e1');
    const shared = new Map([['e1', e1]]);
    const diff = diffEntities(shared, shared);
    expect(diff).toEqual({ added: [], updated: [], removed: [] });
    expect(hasEntityChanges(diff)).toBe(false);
  });
});

describe('hasEntityChanges', () => {
  it('false for all-empty diff', () => {
    expect(hasEntityChanges({ added: [], updated: [], removed: [] })).toBe(false);
  });

  it('true when added is non-empty', () => {
    expect(hasEntityChanges({ added: [makeEntity('x')], updated: [], removed: [] })).toBe(true);
  });

  it('true when updated is non-empty', () => {
    expect(hasEntityChanges({ added: [], updated: [makeEntity('x')], removed: [] })).toBe(true);
  });

  it('true when removed is non-empty', () => {
    expect(hasEntityChanges({ added: [], updated: [], removed: ['x'] })).toBe(true);
  });
});

describe('hasColdRenderSettingsChanged', () => {
  it('detects lane render setting changes', () => {
    const state = useSettingsStore.getState();

    expect(hasColdRenderSettingsChanged({ ...state, laneFillOpacity: 0.12 }, state)).toBe(true);
    expect(
      hasColdRenderSettingsChanged(
        { ...state, laneEdgeLineWidth: state.laneEdgeLineWidth + 1 },
        state,
      ),
    ).toBe(true);
  });

  it('ignores settings that do not require cold feature rebuild', () => {
    const state = useSettingsStore.getState();

    expect(
      hasColdRenderSettingsChanged({ ...state, snapRadius: state.snapRadius + 1 }, state),
    ).toBe(false);
  });
});
