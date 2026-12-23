import type { CSSProperties } from 'react';
import type { NodeRendererProps } from 'react-arborist';
import type { TreeNode } from './types';

function sameStyle(prev: CSSProperties, next: CSSProperties): boolean {
  if (prev === next) return true;
  const prevKeys = Object.keys(prev) as (keyof CSSProperties)[];
  const nextKeys = Object.keys(next) as (keyof CSSProperties)[];
  if (prevKeys.length !== nextKeys.length) return false;
  return prevKeys.every((key) => prev[key] === next[key]);
}

// react-arborist keeps node state (selection, open, drop target) on the node
// object, so compare those fields explicitly instead of relying on identity.
export function layerTreeNodePropsEqual(
  prev: Readonly<NodeRendererProps<TreeNode>>,
  next: Readonly<NodeRendererProps<TreeNode>>,
): boolean {
  return (
    prev.node.data === next.node.data &&
    prev.node.isSelected === next.node.isSelected &&
    prev.node.isOpen === next.node.isOpen &&
    prev.node.isInternal === next.node.isInternal &&
    prev.node.willReceiveDrop === next.node.willReceiveDrop &&
    prev.dragHandle === next.dragHandle &&
    sameStyle(prev.style, next.style)
  );
}

type NodeControlApi = Pick<
  NodeRendererProps<TreeNode>['node'],
  'data' | 'isInternal' | 'select' | 'toggle'
>;

export function selectOrToggleLayerTreeNode(node: NodeControlApi) {
  if (node.data.kind === 'entity') {
    node.select();
    if (node.isInternal) node.toggle();
    return;
  }
  if (node.isInternal) node.toggle();
}

export function toggleLayerTreeGroupVisible(
  data: TreeNode,
  toggleLayerVisible: (type: string) => void,
) {
  if (data.kind === 'group' && data.entityType) toggleLayerVisible(data.entityType);
}

export function toggleLayerTreeGroupLocked(
  data: TreeNode,
  toggleLayerLocked: (type: string) => void,
) {
  if (data.kind === 'group' && data.entityType) toggleLayerLocked(data.entityType);
}

export function deleteLayerTreeEntity(
  data: TreeNode,
  isLocked: boolean,
  removeEntity: (entityId: string) => void,
) {
  if (isLocked) return;
  if (data.kind === 'entity' && data.entityId) removeEntity(data.entityId);
}

export function detachLayerTreeEntity(
  data: TreeNode,
  isLocked: boolean,
  reparentEntity: (entityId: string, target: { kind: 'none' }) => void,
) {
  if (isLocked) return;
  if (data.kind === 'entity' && data.entityId) reparentEntity(data.entityId, { kind: 'none' });
}
