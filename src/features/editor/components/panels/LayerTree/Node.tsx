import { memo, type MouseEvent } from 'react';
import type { NodeRendererProps } from 'react-arborist';
import { clsx } from 'clsx';
import { useMapStore } from '@/stores/mapStore';
import { useUIStore } from '@/stores/uiStore';
import { NodeActions } from './NodeActions';
import { NodeChevron } from './NodeChevron';
import { NodeChildCount } from './NodeChildCount';
import { NodeIcon } from './NodeIcon';
import { NodeLabel } from './NodeLabel';
import {
  deleteLayerTreeEntity,
  detachLayerTreeEntity,
  layerTreeNodePropsEqual,
  selectOrToggleLayerTreeNode,
  toggleLayerTreeGroupLocked,
  toggleLayerTreeGroupVisible,
} from './nodeModel';
import type { TreeNode } from './types';

function NodeComponent({ node, style, dragHandle }: NodeRendererProps<TreeNode>) {
  const data = node.data;

  const toggleLayerVisible = useUIStore((s) => s.toggleLayerVisible);
  const toggleLayerLocked = useUIStore((s) => s.toggleLayerLocked);
  const layerKey = data.entityType ?? '';
  const isVisible = useUIStore((s) => s.layerStates[layerKey]?.visible ?? true);
  const isLocked = useUIStore((s) => s.layerStates[layerKey]?.locked ?? false);
  const removeEntity = useMapStore((s) => s.removeEntity);
  const reparentEntity = useMapStore((s) => s.reparentEntity);

  const isGroup = data.kind === 'group';
  const isSection = data.kind === 'section';
  const isEntity = data.kind === 'entity';

  const selectOrToggle = () => {
    selectOrToggleLayerTreeNode(node);
  };

  const handleVisibilityToggle = (e: MouseEvent) => {
    e.stopPropagation();
    toggleLayerTreeGroupVisible(data, toggleLayerVisible);
  };

  const handleLockToggle = (e: MouseEvent) => {
    e.stopPropagation();
    toggleLayerTreeGroupLocked(data, toggleLayerLocked);
  };

  const handleDelete = (e: MouseEvent) => {
    e.stopPropagation();
    deleteLayerTreeEntity(data, isLocked, removeEntity);
  };

  const handleUnparent = (e: MouseEvent) => {
    e.stopPropagation();
    detachLayerTreeEntity(data, isLocked, reparentEntity);
  };

  return (
    <div
      ref={dragHandle}
      style={style}
      role="treeitem"
      tabIndex={0}
      data-testid={`layer-tree-node-${data.kind}-${data.entityType ?? data.id}`}
      data-entity-id={data.kind === 'entity' ? (data.entityId ?? undefined) : undefined}
      data-entity-type={data.entityType}
      onClick={selectOrToggle}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectOrToggle();
        }
      }}
      className={nodeRowClass({
        selected: node.isSelected && isEntity,
        dimmed: isGroup && !isVisible,
        willReceiveDrop: node.willReceiveDrop,
      })}
    >
      <NodeChevron isInternal={node.isInternal} isOpen={node.isOpen} />
      <NodeIcon data={data} />
      <NodeLabel data={data} isGroup={isGroup} isSection={isSection} isEntity={isEntity} />
      <NodeChildCount data={data} isCountable={isGroup || isSection} />
      <NodeActions
        kind={data.kind}
        isVisible={isVisible}
        isLocked={isLocked}
        onVisibilityToggle={handleVisibilityToggle}
        onLockToggle={handleLockToggle}
        onUnparent={handleUnparent}
        onDelete={handleDelete}
      />
    </div>
  );
}

export const Node = memo(NodeComponent, layerTreeNodePropsEqual);

function nodeRowClass({
  selected,
  dimmed,
  willReceiveDrop,
}: {
  selected: boolean;
  dimmed: boolean;
  willReceiveDrop: boolean;
}) {
  return clsx(
    'flex min-w-0 items-center gap-1 px-2 py-0.5 cursor-pointer select-none group',
    'hover:bg-surface-hover rounded',
    selected && 'bg-primary/15',
    dimmed && 'opacity-50',
    willReceiveDrop && 'bg-primary/10 ring-1 ring-primary/30',
  );
}
