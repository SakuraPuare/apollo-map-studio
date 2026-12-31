import type { MapEntity } from '@/types/entities';
import { reconcileLaneTopologyIncremental } from '@/core/geometry/laneTopology';
import { reconcileOverlaps, invalidateLaneCaches } from '@/core/elements/overlap';
import {
  reconcileRoadBoundaryById,
  reconcileRoadBoundariesForRoadIds,
} from '@/core/elements/roadBoundary';
import { classifyEntityChange } from '@/core/elements/topologyAffecting';

/** lane / junction 是唯一会进入拓扑派生索引的实体类型（决定 previous 快照过滤） */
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
   * - `undefined` (default): run only when a lane/junction geometry or topology
   *   reference actually changed (see `classifyEntityChange`)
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
  /** 仅几何/结构变化会进入下面三个 dirty 集，纯属性编辑保持为空. */
  topologyDirtyIds: Set<string>;
  overlapDirtyIds: Set<string>;
  roadMembershipDirtyRoadIds: Set<string>;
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
  const impact = classifyEntityChange(previous, next);
  if (impact.laneGeometry) meta.changedLaneGeometryIds.add(id);
  if (impact.topology) meta.topologyDirtyIds.add(id);
  if (impact.overlap) meta.overlapDirtyIds.add(id);
  if (impact.roadMembership) meta.roadMembershipDirtyRoadIds.add(id);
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

  // Extra ids only participate in incremental overlap reconciliation.
  for (const id of batch.extraDirtyIds ?? []) {
    dirtyIds.add(id);
    meta.overlapDirtyIds.add(id);
  }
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
    topologyDirtyIds: new Set<string>(),
    overlapDirtyIds: new Set<string>(),
    roadMembershipDirtyRoadIds: new Set<string>(),
  };
  const affectedRoadIds = new Set<string>(batch.affectedRoadIds ?? []);
  applyEntityChanges(base, entities, dirtyIds, batch, meta);
  return { entities, dirtyIds, meta, affectedRoadIds, topologyReconciled: false };
}

function applyTopologyStage(state: MutationState, batch: MapMutationBatch): void {
  const { topologyDirtyIds } = state.meta;
  const shouldReconcileTopology =
    batch.reconcileTopology === undefined ? topologyDirtyIds.size > 0 : batch.reconcileTopology;
  if (!shouldReconcileTopology) return;
  state.topologyReconciled = true;
  // Narrow scope: only structural/geometry dirty ids (plus their topology peers,
  // resolved inside collectAffectedLanes) participate — never attribute-only ids.
  const dirtyIds = topologyDirtyIds.size > 0 ? topologyDirtyIds : state.dirtyIds;
  const { changes } = reconcileLaneTopologyIncremental(state.entities, {
    dirtyIds,
    previousEntities: batch.previousEntities,
  });
  for (const [id, entity] of changes) {
    state.entities.set(id, entity);
    state.dirtyIds.add(id);
  }
}

function applyOverlapStage(state: MutationState): void {
  const { overlapDirtyIds } = state.meta;
  if (overlapDirtyIds.size === 0) return;
  applyIncrementalOverlapPatch(state.entities, overlapDirtyIds);
}

function collectRoadBoundaryTargets(state: MutationState): string[] {
  const roadIds = new Set<string>();
  for (const roadId of state.affectedRoadIds) {
    if (state.entities.has(roadId)) roadIds.add(roadId);
  }
  for (const roadId of state.meta.roadMembershipDirtyRoadIds) {
    if (state.entities.has(roadId)) roadIds.add(roadId);
  }
  for (const roadId of collectRoadIdsForLanes(state.entities, state.meta.changedLaneGeometryIds)) {
    roadIds.add(roadId);
  }
  return [...roadIds];
}

function applyRoadBoundaryStage(state: MutationState): void {
  const roadIds = collectRoadBoundaryTargets(state);
  if (roadIds.length > 0) reconcileRoadBoundariesForRoadIds(state.entities, roadIds);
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
 *
 * Each stage only consumes the ids whose changed fields actually feed it
 * (`classifyEntityChange`), so pure attribute edits (speed_limit / turn /
 * direction / boundaryType …) leave neighbours, overlaps and road boundaries
 * untouched while geometry / membership changes stay incremental.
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
