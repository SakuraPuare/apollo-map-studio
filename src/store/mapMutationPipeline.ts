import type { MapEntity } from '@/types/entities';
import { reconcileLaneTopologyIncremental } from '@/core/geometry/laneTopology';
import { reconcileOverlaps, invalidateLaneCaches } from '@/core/elements/overlap';
import {
  reconcileRoadBoundaryById,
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

function collectRoadIdsForLanes(
  entities: ReadonlyMap<string, MapEntity>,
  laneIds: ReadonlySet<string>,
): Set<string> {
  const roadIds = new Set<string>();
  if (laneIds.size === 0) return roadIds;
  for (const entity of entities.values()) {
    if (entity.entityType !== 'road') continue;
    for (const section of entity.sections) {
      if (section.laneIds.some((laneId) => laneIds.has(laneId))) {
        roadIds.add(entity.id);
        break;
      }
    }
  }
  return roadIds;
}

function applyRoadBoundaryReconcile(
  entities: Map<string, MapEntity>,
  meta: MutationMetadata,
  affectedRoadIds: Set<string>,
): void {
  const roadIds = new Set(affectedRoadIds);
  for (const roadId of collectRoadIdsForLanes(entities, meta.changedLaneGeometryIds)) {
    roadIds.add(roadId);
  }
  if (roadIds.size > 0) reconcileRoadBoundariesForRoadIds(entities, roadIds);
}

interface MutationState {
  entities: Map<string, MapEntity>;
  dirtyIds: Set<string>;
  meta: MutationMetadata;
  affectedRoadIds: Set<string>;
  topologyReconciled: boolean;
}

function createMutationState(
  base: ReadonlyMap<string, MapEntity>,
  batch: MapMutationBatch,
): MutationState {
  const entities = new Map(base);
  const dirtyIds = new Set<string>();
  const meta: MutationMetadata = {
    changedLaneIds: new Set<string>(),
    changedLaneGeometryIds: new Set<string>(),
    topologyDirty: false,
  };
  const affectedRoadIds = new Set<string>(batch.affectedRoadIds ?? []);
  applyEntityChanges(base, entities, dirtyIds, batch, meta);
  return { entities, dirtyIds, meta, affectedRoadIds, topologyReconciled: false };
}

function applyTopologyStage(state: MutationState, batch: MapMutationBatch): void {
  const shouldReconcileTopology =
    batch.reconcileTopology === undefined ? state.meta.topologyDirty : batch.reconcileTopology;
  if (!shouldReconcileTopology) return;
  state.topologyReconciled = true;
  const { changes } = reconcileLaneTopologyIncremental(state.entities, {
    dirtyIds: state.dirtyIds,
    previousEntities: batch.previousEntities,
  });
  for (const [id, entity] of changes) {
    state.entities.set(id, entity);
    state.dirtyIds.add(id);
  }
}

function applyOverlapStage(state: MutationState): void {
  applyIncrementalOverlapPatch(state.entities, state.dirtyIds);
}

function applyRoadBoundaryStage(state: MutationState): void {
  applyRoadBoundaryReconcile(state.entities, state.meta, state.affectedRoadIds);
}

function collectRoadBoundaryTargets(state: MutationState): string[] {
  const roadIds = new Set(state.affectedRoadIds);
  for (const roadId of collectRoadIdsForLanes(state.entities, state.meta.changedLaneGeometryIds)) {
    roadIds.add(roadId);
  }
  return [...roadIds];
}

async function applyRoadBoundaryStageAsync(
  state: MutationState,
  yieldFn: () => Promise<void>,
  report: (fraction: number) => void,
): Promise<void> {
  const roadIds = collectRoadBoundaryTargets(state);
  if (roadIds.length === 0) return;
  let sliceStart = performance.now();
  for (let i = 0; i < roadIds.length; i++) {
    reconcileRoadBoundaryById(state.entities, roadIds[i]!);
    if (performance.now() - sliceStart < 8) continue;
    report(0.78 + 0.18 * ((i + 1) / roadIds.length));
    await yieldFn();
    sliceStart = performance.now();
  }
  report(0.96);
}

function finishMutation(state: MutationState): MapMutationResult {
  const { entities, meta, affectedRoadIds } = state;
  if (meta.changedLaneIds.size > 0) invalidateLaneCaches(meta.changedLaneIds);
  return {
    entities,
    dirtyIds: state.dirtyIds,
    changedLaneIds: meta.changedLaneIds,
    changedLaneGeometryIds: meta.changedLaneGeometryIds,
    affectedRoadIds,
    topologyReconciled: state.topologyReconciled,
  };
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
  const state = createMutationState(base, batch);
  applyTopologyStage(state, batch);
  applyOverlapStage(state);
  applyRoadBoundaryStage(state);
  return finishMutation(state);
}

export interface AsyncMapMutationOptions {
  onProgress?: (fraction: number) => void;
  yieldFn?: () => Promise<void>;
}

function defaultYieldToMain(): Promise<void> {
  // Normal-priority yield so rendering (progress overlay, ETA) can paint.
  return new Promise<void>((resolve) => setTimeout(resolve, 0));
}

export async function applyMapMutationAsync(
  base: ReadonlyMap<string, MapEntity>,
  batch: MapMutationBatch,
  options: AsyncMapMutationOptions = {},
): Promise<MapMutationResult> {
  const yieldFn = options.yieldFn ?? defaultYieldToMain;
  const report = options.onProgress ?? (() => undefined);
  const state = createMutationState(base, batch);
  report(0.02);
  await yieldFn();

  applyTopologyStage(state, batch);
  report(0.4);
  await yieldFn();

  applyOverlapStage(state);
  report(0.78);
  await yieldFn();

  await applyRoadBoundaryStageAsync(state, yieldFn, report);
  report(0.96);
  await yieldFn();

  const result = finishMutation(state);
  report(1);
  return result;
}
