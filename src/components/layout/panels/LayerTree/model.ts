import type { NodeApi } from 'react-arborist';
import { canReparent, type ParentTarget } from '@/lib/entityOps';
import { nextEntityId, nextSubId, SUB_PREFIX } from '@/lib/idGenerator';
import { isEntityTypeLocked, useUIStore, type LayerStates } from '@/store/uiStore';
import type { LaneEntity, RoadEntity, RSUEntity } from '@/types/apollo';
import type { MapEntity } from '@/types/entities';
import { getLayerTreeEntityIndex } from './treeBuilder';
import type { TreeNode } from './types';

export function createLayerTreeRoad(
  entities: ReadonlyMap<string, MapEntity>,
  layerStates: LayerStates,
  addEntity: (entity: MapEntity) => void,
  onSelect?: (entityId: string | null) => void,
) {
  if (isEntityTypeLocked(layerStates, 'road')) return;
  const road = makeRoad(entities);
  addEntity(road);
  onSelect?.(road.id);
}

export function createLayerTreeRSU(
  entities: ReadonlyMap<string, MapEntity>,
  layerStates: LayerStates,
  addEntity: (entity: MapEntity) => void,
  onSelect?: (entityId: string | null) => void,
) {
  if (isEntityTypeLocked(layerStates, 'rsu')) return;
  const rsu = makeRSU(entities);
  addEntity(rsu);
  onSelect?.(rsu.id);
}

export function selectLayerTreeNode(
  nodes: NodeApi<TreeNode>[],
  onSelect?: (entityId: string | null) => void,
) {
  const first = nodes[0]?.data;
  if (first?.kind === 'entity' && first.entityId) {
    onSelect?.(first.entityId);
  } else {
    onSelect?.(null);
  }
}

/**
 * Resolve a react-arborist selection (which may contain multiple entity rows
 * after Ctrl/Meta/Shift-click) into the editor FSM selection. Only one entity
 * type is kept: the type of `primaryId` (most recently clicked row) wins.
 */
export function selectLayerTreeNodes(
  nodes: NodeApi<TreeNode>[],
  entities: ReadonlyMap<string, MapEntity>,
  primaryId: string | null,
  onSelect?: (entityId: string | null) => void,
  onSelectMany?: (ids: string[], primaryId: string | null) => void,
) {
  const ids: string[] = [];
  for (const node of nodes) {
    if (node.data.kind === 'entity' && node.data.entityId) ids.push(node.data.entityId);
  }
  if (ids.length === 0) {
    onSelect?.(null);
    return;
  }
  if (ids.length === 1 || !onSelectMany) {
    onSelect?.(ids[0] ?? null);
    return;
  }
  const anchorId = primaryId && ids.includes(primaryId) ? primaryId : ids[0]!;
  const anchorType = entities.get(anchorId)?.entityType;
  const filtered = anchorType
    ? ids.filter((id) => entities.get(id)?.entityType === anchorType)
    : ids;
  if (filtered.length <= 1) {
    onSelect?.(filtered[0] ?? null);
    return;
  }
  const nextPrimary =
    primaryId && filtered.includes(primaryId) ? primaryId : filtered[filtered.length - 1]!;
  onSelectMany(filtered, nextPrimary);
}

export function layerTreeDisableDrag(node: TreeNode, layerStates: LayerStates): boolean {
  return node.kind !== 'entity' || isEntityTypeLocked(layerStates, node.entityType ?? '');
}

export interface LayerTreeMoveFailure {
  id: string;
  reason: string;
}

export interface LayerTreeMoveResult {
  /** Entity ids moved, in drag order. */
  moved: string[];
  /** Drag rows that never reached reparent (non-entity rows, unknown entities). */
  skipped: LayerTreeMoveFailure[];
  /** Entity reparents refused by layer locks or by `reparentEntity`. */
  rejected: LayerTreeMoveFailure[];
}

export function layerTreeDisableDrop(
  args: { parentNode: NodeApi<TreeNode> | null; dragNodes: NodeApi<TreeNode>[] },
  entities: ReadonlyMap<string, MapEntity>,
  layerStates: LayerStates,
): boolean {
  const target = args.parentNode?.data.parentTarget;
  if (!target) return true;
  return !args.dragNodes.some((node) => {
    const data = node.data;
    if (data.kind !== 'entity' || !data.entityId) return false;
    const child = entities.get(data.entityId);
    if (!child) return false;
    if (isReparentBlockedByLayerLocks(child, target, layerStates, entities)) return false;
    return canReparent(child, target, entities);
  });
}

export function moveLayerTreeEntity(
  args: {
    dragIds: string[];
    dragNodes: NodeApi<TreeNode>[];
    parentId: string | null;
    parentNode: NodeApi<TreeNode> | null;
  },
  entities: ReadonlyMap<string, MapEntity>,
  layerStates: LayerStates,
  reparentEntity: (childId: string, target: ParentTarget) => { rejected?: string },
): LayerTreeMoveResult {
  const result: LayerTreeMoveResult = { moved: [], skipped: [], rejected: [] };
  const target = args.parentNode?.data.parentTarget;
  if (!target) return result;

  const seen = new Set<string>();
  for (const node of args.dragNodes) {
    const data = node.data;
    const entityId = data.kind === 'entity' ? data.entityId : undefined;
    if (!entityId) {
      result.skipped.push({ id: data.id, reason: 'not an entity' });
      continue;
    }
    if (seen.has(entityId)) continue;
    seen.add(entityId);
    const child = entities.get(entityId);
    if (!child) {
      result.skipped.push({ id: entityId, reason: 'entity not found' });
      continue;
    }
    if (isReparentBlockedByLayerLocks(child, target, layerStates, entities)) {
      result.rejected.push({ id: entityId, reason: 'layer is locked' });
      continue;
    }
    // `reparentEntity` reads the live store, so moving several entities one by
    // one accumulates (e.g. multiple lanes into the same section) while each
    // call remains an atomic mutation + undo step.
    const outcome = reparentEntity(entityId, target);
    if (outcome.rejected) {
      result.rejected.push({ id: entityId, reason: outcome.rejected });
    } else {
      result.moved.push(entityId);
    }
  }

  const notice = formatLayerTreeMoveNotice(result);
  if (notice) useUIStore.getState().showStatusNotice(notice, { tone: 'warn' });
  return result;
}

export function formatLayerTreeMoveNotice(result: LayerTreeMoveResult): string | null {
  const failures = [...result.skipped, ...result.rejected];
  if (failures.length === 0) return null;
  const reasons = [...new Set(failures.map((failure) => failure.reason))].join('; ');
  const total = result.moved.length + failures.length;
  const prefix = result.moved.length > 0 ? `Moved ${result.moved.length} of ${total}; ` : '';
  return `${prefix}${failures.length} not moved: ${reasons}`;
}

function makeRoad(entities: ReadonlyMap<string, MapEntity>): RoadEntity {
  return {
    id: nextEntityId('road', entities),
    entityType: 'road',
    sections: [{ id: nextSubId(SUB_PREFIX.section, []), laneIds: [] }],
    junctionId: null,
    type: 'UNKNOWN_ROAD',
  };
}

function makeRSU(entities: ReadonlyMap<string, MapEntity>): RSUEntity {
  return {
    id: nextEntityId('rsu', entities),
    entityType: 'rsu',
    junctionId: null,
    overlapIds: [],
  };
}

function isReparentBlockedByLayerLocks(
  child: MapEntity,
  target: ParentTarget,
  layerStates: LayerStates,
  entities: ReadonlyMap<string, MapEntity>,
): boolean {
  if (isEntityTypeLocked(layerStates, child.entityType)) return true;
  if (targetLayerIsLocked(target, layerStates)) return true;
  if (child.entityType === 'lane') {
    return laneReparentTouchesLockedLayer(child, target, layerStates, entities);
  }
  return parentJunctionIsLocked(child, layerStates);
}

function targetLayerIsLocked(target: ParentTarget, layerStates: LayerStates): boolean {
  if (target.kind === 'junction') return isEntityTypeLocked(layerStates, 'junction');
  if (target.kind === 'road' || target.kind === 'roadSection') {
    return isEntityTypeLocked(layerStates, 'road');
  }
  return false;
}

function laneReparentTouchesLockedLayer(
  lane: LaneEntity,
  target: ParentTarget,
  layerStates: LayerStates,
  entities: ReadonlyMap<string, MapEntity>,
): boolean {
  if (laneTouchesLockedRoad(lane.id, target, layerStates, entities)) return true;
  return Boolean(lane.junctionId && isEntityTypeLocked(layerStates, 'junction'));
}

function laneTouchesLockedRoad(
  laneId: string,
  target: ParentTarget,
  layerStates: LayerStates,
  entities: ReadonlyMap<string, MapEntity>,
): boolean {
  if (!isEntityTypeLocked(layerStates, 'road')) return false;
  if (target.kind === 'road' || target.kind === 'roadSection') return true;
  return getLayerTreeEntityIndex(entities).laneSection.has(laneId);
}

function parentJunctionIsLocked(child: MapEntity, layerStates: LayerStates): boolean {
  if (!isEntityTypeLocked(layerStates, 'junction')) return false;
  if (child.entityType === 'road') return Boolean(child.junctionId);
  if (child.entityType === 'rsu') return Boolean(child.junctionId);
  return false;
}
