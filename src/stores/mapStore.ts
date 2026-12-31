import { create, type StoreApi } from 'zustand';
import { temporal } from 'zundo';
import type { MapEntity } from '@/types/entities';
import { assertEditable } from '@/stores/editableGuard';
import {
  reparent,
  cascadeDeleteRefsFull,
  type ParentTarget,
  type ReparentResult,
} from '@/core/entityOps';
import { reconcileLaneTopology, resetLaneTopologyCache } from '@/core/geometry/laneTopology';
import { LANE_TOPOLOGY_OVERRIDE_PATH } from '@/core/geometry/laneTopologyDerive';
import { reconcileOverlaps, resetSharedSpatialIndex } from '@/core/elements/overlap';
import { OverlapWorkerBridge, type OverlapProgress } from '@/core/workers/overlapBridge';
import { clearLaneArcLengthCache } from '@/core/elements/overlap/computeLaneS';
import { renameEntityId, type RenameEntityResult } from '@/core/elements/renameEntityId';
import { applyAttributeRows } from '@/core/elements/attributes/apply';
import { parseAttributesTsv } from '@/core/elements/attributes/parser';
import type { MapAttributesType } from '@/core/elements/attributes/spec';
import { readHistoryLimit } from './settingsStore';
import {
  applyMapMutation,
  applyMapMutationAsync,
  topologyAffectingType,
} from './mapMutationPipeline';

interface BulkAttributesApplySuccess {
  ok: true;
  applied: number;
}

interface BulkAttributesApplyFailure {
  ok: false;
  error: string;
}

export type BulkAttributesApplyResult = BulkAttributesApplySuccess | BulkAttributesApplyFailure;

interface MapState {
  entities: Map<string, MapEntity>;
}

interface MapActions {
  addEntity: (entity: MapEntity) => void;
  /** 批量新增（单次 zundo 事务 + 一次增量拓扑/overlap 重算）。 */
  addEntities: (entities: Iterable<MapEntity>) => void;
  updateEntity: (id: string, entity: MapEntity) => void;
  /**
   * Batch update existing entities in a single store transaction. Intended for
   * toolbox-style operations that touch many lanes/roads at once.
   */
  updateEntities: (changes: Iterable<readonly [string, MapEntity]>) => number;
  /**
   * Cooperative batch update for toolbox operations: yields between
   * reconciliation stages and reports progress. Returns `'stale'` when the map
   * changed while the operation was awaiting, or `'blocked'` when read-only.
   */
  applyEntitiesAsync: (
    changes: Iterable<readonly [string, MapEntity]>,
    options?: { onProgress?: (fraction: number) => void; preserveDerived?: boolean },
  ) => Promise<number | 'stale' | 'blocked'>;
  removeEntity: (id: string) => void;
  /**
   * Atomically rename an entity id: move its map key and rewrite every id
   * reference across the map (lane topology/road sections/overlap
   * participants/PNC passages/junction bindings). Pure identity change — no
   * topology/overlap/road-boundary derive runs. Invalid or colliding ids are
   * rejected and leave the map untouched.
   */
  renameEntity: (id: string, newId: string) => RenameEntityResult;
  /**
   * Move a child entity under a new parent by updating the appropriate
   * foreign-key field(s). Returns the reparent result (rejected message
   * or empty changes) so callers can surface UX feedback.
   */
  reparentEntity: (childId: string, target: ParentTarget) => ReparentResult;
  /**
   * Apply a bulk non-geometry attribute TSV paste to the current map as one
   * atomic, undoable mutation: updates attributes in place, cascades id
   * renames/references, and creates/replaces roads and overlaps while
   * preserving existing geometry. Parse or validation failures leave the map
   * untouched.
   */
  applyBulkAttributes: (type: MapAttributesType, tsv: string) => BulkAttributesApplyResult;
  /**
   * 批量导入：一次性写入所有实体 → 一次拓扑重算 → 一次 full overlap reconcile，
   * 全部收口到单个 zundo 事务，避免逐实体 addEntity 把 history 打爆 + 每步
   * incremental reconcile 的累积漂移。导入路径专用。
   */
  batchImport: (entities: MapEntity[]) => void;
  replaceImportedEntities: (entities: MapEntity[]) => void;
  replaceImportedEntityMap: (entities: Map<string, MapEntity>) => void;
  /**
   * Full overlap recompute via Web Worker —— 主线程不被阻塞。
   * 用法：导入完成 / 用户手动 "Recompute overlaps" / 导出前。
   * Returns stats for telemetry; resolves after patch applied.
   */
  recomputeOverlapsAsync: (options?: {
    timeoutMs?: number;
    onProgress?: (progress: OverlapProgress) => void;
  }) => Promise<{
    pairsTested: number;
    pairsMatched: number;
    overlapsCreated: number;
    overlapsRemoved: number;
    durationMs: number;
  } | null>;
}

type MapStore = MapState & MapActions;
type MapSet = StoreApi<MapStore>['setState'];
type MapGet = StoreApi<MapStore>['getState'];

function applyFullImport(
  base: ReadonlyMap<string, MapEntity>,
  entities: MapEntity[],
): Map<string, MapEntity> {
  const next = new Map(base);
  for (const e of entities) next.set(e.id, e);
  const { changes: topoChanges } = reconcileLaneTopology(next);
  for (const [cid, c] of topoChanges) next.set(cid, c);
  const patch = reconcileOverlaps(next, { mode: 'full' });
  for (const oid of patch.removedOverlapIds) next.delete(oid);
  for (const [oid, e] of patch.changes) next.set(oid, e);
  return next;
}

interface PreparedEntityBatch {
  upserts: Map<string, MapEntity>;
  previousEntities: Map<string, MapEntity>;
  changedCount: number;
}

function prepareEntityBatch(
  current: ReadonlyMap<string, MapEntity>,
  changes: Iterable<readonly [string, MapEntity]>,
): PreparedEntityBatch {
  const upserts = new Map<string, MapEntity>();
  const previousEntities = new Map<string, MapEntity>();
  let changedCount = 0;

  for (const [id, entity] of changes) {
    const previous = current.get(id);
    if (!previous || previous === entity) continue;
    upserts.set(id, entity);
    changedCount++;
    if (topologyAffectingType(previous.entityType) || topologyAffectingType(entity.entityType)) {
      previousEntities.set(id, previous);
    }
  }
  return { upserts, previousEntities, changedCount };
}

function updateEntitiesBatch(
  set: MapSet,
  get: MapGet,
  changes: Iterable<readonly [string, MapEntity]>,
): number {
  if (!assertEditable('updateEntities')) return 0;
  const current = get().entities;
  const { upserts, previousEntities, changedCount } = prepareEntityBatch(current, changes);
  if (changedCount === 0) return 0;
  const { entities } = applyMapMutation(current, {
    upserts,
    previousEntities,
  });
  set({ entities });
  return changedCount;
}

function createEntityActions(
  set: MapSet,
  get: MapGet,
): Pick<
  MapActions,
  | 'addEntity'
  | 'addEntities'
  | 'removeEntity'
  | 'renameEntity'
  | 'updateEntities'
  | 'applyEntitiesAsync'
  | 'updateEntity'
> {
  return {
    addEntities(entities) {
      if (!assertEditable('addEntities')) return;
      const upserts: [string, MapEntity][] = [];
      for (const entity of entities) upserts.push([entity.id, entity]);
      if (upserts.length === 0) return;
      const { entities: next } = applyMapMutation(get().entities, { upserts });
      set({ entities: next });
    },

    addEntity(entity) {
      if (!assertEditable('addEntity')) return;
      const { entities } = applyMapMutation(get().entities, {
        upserts: [[entity.id, entity]],
      });
      set({ entities });
    },

    updateEntity(id, entity) {
      if (!assertEditable('updateEntity')) return;
      const current = get().entities;
      const previous = current.get(id);
      if (!previous) return;
      const previousEntities = previous !== entity ? new Map([[id, previous]]) : undefined;
      const { entities } = applyMapMutation(current, {
        upserts: [[id, entity]],
        previousEntities,
      });
      set({ entities });
    },

    updateEntities(changes) {
      return updateEntitiesBatch(set, get, changes);
    },

    async applyEntitiesAsync(changes, options) {
      if (!assertEditable('updateEntities')) return 'blocked';
      const current = get().entities;
      const { upserts, previousEntities, changedCount } = prepareEntityBatch(current, changes);
      if (changedCount === 0) {
        options?.onProgress?.(1);
        return 0;
      }
      if (options?.preserveDerived) {
        const next = new Map(current);
        for (const [id, entity] of upserts) next.set(id, entity);
        set({ entities: next });
        options?.onProgress?.(1);
        resetSharedSpatialIndex();
        clearLaneArcLengthCache();
        resetLaneTopologyCache();
        return changedCount;
      }
      const mutation = await applyMapMutationAsync(
        current,
        { upserts, previousEntities },
        { onProgress: options?.onProgress },
      );
      if (get().entities !== current) {
        resetSharedSpatialIndex();
        clearLaneArcLengthCache();
        resetLaneTopologyCache();
        return 'stale';
      }
      set({ entities: mutation.entities });
      return changedCount;
    },

    removeEntity(id) {
      if (!assertEditable('removeEntity')) return;
      const all = get().entities;
      if (!all.has(id)) return;
      const removed = all.get(id);
      const { changes: cleanups, cascadeRemoved } = cascadeDeleteRefsFull(new Set([id]), all);

      const removals = new Set<string>([id, ...cascadeRemoved]);
      const removedIsTopologyAffecting = !!removed && topologyAffectingType(removed.entityType);
      const { entities } = applyMapMutation(all, {
        upserts: cleanups,
        removals,
        previousEntities: removedIsTopologyAffecting ? new Map([[id, removed]]) : undefined,
      });
      set({ entities });
    },

    renameEntity(id, newId) {
      if (!assertEditable('renameEntity')) {
        return {
          ok: false,
          oldId: id,
          newId: newId.trim(),
          changed: false,
          rejected: 'editing is disabled in read-only mode',
        };
      }
      const outcome = renameEntityId(get().entities, id, newId);
      if (!outcome.ok) {
        return {
          ok: false,
          oldId: outcome.oldId,
          newId: outcome.newId,
          changed: false,
          rejected: outcome.rejected,
        };
      }
      if (!outcome.changed) {
        return {
          ok: true,
          oldId: outcome.oldId,
          newId: outcome.newId,
          changed: false,
        };
      }
      // Identity-only mutation: write the renamed map directly (no derive),
      // then drop id-keyed caches so they cannot poison later derives.
      set({ entities: outcome.entities });
      resetSharedSpatialIndex();
      resetLaneTopologyCache();
      clearLaneArcLengthCache();
      return {
        ok: true,
        oldId: outcome.oldId,
        newId: outcome.newId,
        changed: true,
      };
    },
  };
}

/**
 * Imported lanes carry authored topology (official contest maps have
 * `junction_id: null` everywhere and intentionally one-sided neighbor arrays).
 * Pin it for the session so geometry edits / full reconcile cannot rewrite it.
 */
function pinImportedLaneTopology(entity: MapEntity): MapEntity {
  if (entity.entityType !== 'lane') return entity;
  const overrides = entity._userOverrides ?? [];
  if (overrides.includes(LANE_TOPOLOGY_OVERRIDE_PATH)) return entity;
  return { ...entity, _userOverrides: [...overrides, LANE_TOPOLOGY_OVERRIDE_PATH] };
}

function createImportActions(
  set: MapSet,
  get: MapGet,
): Pick<MapActions, 'batchImport' | 'replaceImportedEntities' | 'replaceImportedEntityMap'> {
  return {
    batchImport(entities) {
      if (entities.length === 0) return;
      set({ entities: applyFullImport(get().entities, entities) });
    },

    replaceImportedEntities(entities) {
      const next = new Map<string, MapEntity>();
      for (const e of entities) next.set(e.id, pinImportedLaneTopology(e));
      get().replaceImportedEntityMap(next);
    },

    replaceImportedEntityMap(entities) {
      const temporal = useMapStore.temporal.getState();
      temporal.pause();
      try {
        set({ entities });
        temporal.clear();
      } finally {
        temporal.resume();
      }
      resetSharedSpatialIndex();
    },
  };
}

function createAttributesActions(
  set: MapSet,
  get: MapGet,
): Pick<MapActions, 'applyBulkAttributes'> {
  return {
    applyBulkAttributes(type, tsv) {
      if (!assertEditable('applyBulkAttributes')) {
        return { ok: false, error: 'editing is disabled in read-only mode' };
      }
      const parsed = parseAttributesTsv(type, tsv);
      if (!parsed.ok) return parsed;
      const result = applyAttributeRows(get().entities, parsed.rows);
      if (!result.ok) return result;
      // Attribute-only + identity/creation mutation: write directly (no derive),
      // then drop id-keyed caches so they cannot poison later derives.
      set({ entities: result.entities });
      resetSharedSpatialIndex();
      resetLaneTopologyCache();
      clearLaneArcLengthCache();
      return { ok: true, applied: result.applied };
    },
  };
}

function createReparentAction(set: MapSet, get: MapGet): Pick<MapActions, 'reparentEntity'> {
  return {
    reparentEntity(childId, target) {
      if (!assertEditable('reparentEntity')) {
        return { changes: new Map(), rejected: 'editing is disabled in read-only mode' };
      }
      const child = get().entities.get(childId);
      if (!child) return { changes: new Map(), rejected: `entity ${childId} not found` };
      const result = reparent(child, target, get().entities);
      if (result.rejected || result.changes.size === 0) return result;
      // Parentage-only mutation: lane topology (official neighbor arrays) must
      // stay untouched; the pipeline still derives overlaps (junctionId /
      // sameJunction) and road boundaries for roads whose lane membership moved.
      const { entities } = applyMapMutation(get().entities, {
        upserts: result.changes,
        reconcileTopology: false,
      });
      set({ entities });
      return result;
    },
  };
}

function createWorkerActions(set: MapSet, get: MapGet): Pick<MapActions, 'recomputeOverlapsAsync'> {
  return {
    async recomputeOverlapsAsync(options) {
      if (!assertEditable('recomputeOverlapsAsync')) return null;
      const entities = get().entities;
      if (entities.size === 0) return null;
      const bridge = new OverlapWorkerBridge();
      const request = options?.onProgress
        ? bridge.reconcileFull(entities, options.timeoutMs, options.onProgress)
        : options?.timeoutMs !== undefined
          ? bridge.reconcileFull(entities, options.timeoutMs)
          : bridge.reconcileFull(entities);
      return request
        .then((patch) => {
          if (get().entities !== entities) return null;
          const next = new Map(entities);
          for (const id of patch.removedOverlapIds) next.delete(id);
          for (const [id, e] of patch.changes) next.set(id, e);
          set({ entities: next });
          resetSharedSpatialIndex();
          return patch.stats;
        })
        .finally(() => {
          bridge.dispose();
        });
    },
  };
}

function createMapActions(set: MapSet, get: MapGet): MapActions {
  return {
    ...createEntityActions(set, get),
    ...createImportActions(set, get),
    ...createReparentAction(set, get),
    ...createAttributesActions(set, get),
    ...createWorkerActions(set, get),
  };
}

export const useMapStore = create<MapStore>()(
  temporal(
    (set, get) => ({
      entities: new Map(),
      ...createMapActions(set, get),
    }),
    {
      partialize: (state) => ({ entities: state.entities }),
      limit: readHistoryLimit(),
    },
  ),
);

type TemporalHistoryOp = (steps?: number) => void;

function withSpatialIndexReset(op: TemporalHistoryOp): TemporalHistoryOp {
  return (steps) => {
    const before = useMapStore.getState().entities;
    op(steps);
    if (useMapStore.getState().entities !== before) resetSharedSpatialIndex();
  };
}

const temporalState = useMapStore.temporal.getState();
useMapStore.temporal.setState({
  undo: withSpatialIndexReset(temporalState.undo),
  redo: withSpatialIndexReset(temporalState.redo),
});
