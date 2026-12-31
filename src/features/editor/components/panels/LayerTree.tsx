import {
  memo,
  useCallback,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from 'react';
import { Tree, type NodeApi, type TreeApi } from 'react-arborist';
import { FaPlus } from 'react-icons/fa6';
import { clsx } from 'clsx';
import { scrollAreaClassName } from '@/components/ui/scroll-area-classes';
import { getEntityLabel } from '@/core/entityRegistry';
import { useMapStore } from '@/stores/mapStore';
import { isEntityTypeLocked, useUIStore } from '@/stores/uiStore';
import { Node } from './LayerTree/Node';
import {
  createLayerTreeRoad,
  createLayerTreeRSU,
  layerTreeDisableDrag,
  layerTreeDisableDrop,
  moveLayerTreeEntity,
  selectLayerTreeNode,
  selectLayerTreeNodes,
} from './LayerTree/model';
import { buildLazyTree } from './LayerTree/treeBuilder';
import type { TreeNode } from './LayerTree/types';
import { useTranslation } from '@/i18n';

interface LayerTreeProps {
  onSelect?: (entityId: string | null) => void;
  selectedId?: string | null;
  selectedIds?: string[];
  onSelectMany?: (ids: string[], primaryId: string | null) => void;
}

export function LayerTree({ onSelect, selectedId, selectedIds, onSelectMany }: LayerTreeProps) {
  const { locale } = useTranslation();
  const entities = useMapStore((s) => s.entities);
  const reparentEntity = useMapStore((s) => s.reparentEntity);
  const addEntity = useMapStore((s) => s.addEntity);
  const layerStates = useUIStore((s) => s.layerStates);
  const treeRef = useRef<TreeApi<TreeNode>>(null);
  const [expandedIds, setExpandedIds] = useState<ReadonlySet<string>>(() => new Set());

  // buildLazyTree reads localized group/section labels; locale forces re-translation.
  // Only expanded nodes materialize children, so large maps don't rebuild every row.
  const treeData = useMemo(() => {
    // oxlint-disable-next-line typescript/no-meaningless-void-operator -- locale is the memo invalidation key for translated labels.
    void locale;
    return buildLazyTree(entities, expandedIds);
  }, [entities, expandedIds, locale]);

  const handleToggle = useCallback((id: string) => {
    const open = treeRef.current?.isOpen(id) ?? false;
    setExpandedIds((prev) => {
      if (open === prev.has(id)) return prev;
      const next = new Set(prev);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const createRoad = useCallback(() => {
    createLayerTreeRoad(entities, layerStates, addEntity, onSelect);
  }, [addEntity, entities, layerStates, onSelect]);

  const createRSU = useCallback(() => {
    createLayerTreeRSU(entities, layerStates, addEntity, onSelect);
  }, [addEntity, entities, layerStates, onSelect]);

  const handleSelect = useCallback(
    (nodes: NodeApi<TreeNode>[]) => {
      if (onSelectMany) {
        const primaryId = treeRef.current?.mostRecentNode?.data.entityId ?? selectedId ?? null;
        selectLayerTreeNodes(nodes, entities, primaryId, onSelect, onSelectMany);
      } else {
        selectLayerTreeNode(nodes, onSelect);
      }
    },
    [entities, onSelect, onSelectMany, selectedId],
  );

  const checkDisableDrop = useCallback(
    (args: { parentNode: NodeApi<TreeNode> | null; dragNodes: NodeApi<TreeNode>[] }) =>
      layerTreeDisableDrop(args, entities, layerStates),
    [entities, layerStates],
  );

  const handleMove = useCallback(
    (args: {
      dragIds: string[];
      dragNodes: NodeApi<TreeNode>[];
      parentId: string | null;
      parentNode: NodeApi<TreeNode> | null;
    }) => {
      moveLayerTreeEntity(args, entities, layerStates, reparentEntity);
    },
    [entities, layerStates, reparentEntity],
  );

  const handleDisableDrag = useCallback(
    (node: TreeNode) => layerTreeDisableDrag(node, layerStates),
    [layerStates],
  );

  return (
    <div className="h-full min-h-0 min-w-0 flex flex-col @container" data-testid="layer-tree">
      <LayerTreeActions
        roadLocked={isEntityTypeLocked(layerStates, 'road')}
        rsuLocked={isEntityTypeLocked(layerStates, 'rsu')}
        onCreateRoad={createRoad}
        onCreateRSU={createRSU}
      />
      {treeData.length === 0 ? (
        <LayerTreeEmpty />
      ) : (
        <LayerTreeView
          treeRef={treeRef}
          treeData={treeData}
          selectedId={selectedId}
          selectedCount={selectedIds?.length ?? 0}
          onSelect={handleSelect}
          onToggle={handleToggle}
          onMove={handleMove}
          disableDrag={handleDisableDrag}
          disableDrop={checkDisableDrop}
        />
      )}
    </div>
  );
}

const LayerTreeActions = memo(function LayerTreeActions({
  roadLocked,
  rsuLocked,
  onCreateRoad,
  onCreateRSU,
}: {
  roadLocked: boolean;
  rsuLocked: boolean;
  onCreateRoad: () => void;
  onCreateRSU: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex min-w-0 shrink-0 flex-wrap items-center gap-1 px-2 py-1 border-b border-zinc-800/60">
      <button
        type="button"
        disabled={roadLocked}
        onClick={onCreateRoad}
        className={createButtonClass(roadLocked)}
        title={roadLocked ? t('tree.roadLocked') : t('tree.createRoadTitle')}
      >
        <FaPlus className="size-2.5 shrink-0" />
        <span className="min-w-0 truncate">{getEntityLabel('road')}</span>
      </button>
      <button
        type="button"
        disabled={rsuLocked}
        onClick={onCreateRSU}
        className={createButtonClass(rsuLocked)}
        title={rsuLocked ? t('tree.rsuLocked') : t('tree.createRsuTitle')}
      >
        <FaPlus className="size-2.5 shrink-0" />
        <span className="min-w-0 truncate">{getEntityLabel('rsu')}</span>
      </button>
    </div>
  );
});

function createButtonClass(disabled: boolean) {
  return clsx(
    'flex min-w-0 max-w-full items-center gap-1 text-[11px] px-1.5 py-0.5 rounded',
    disabled
      ? 'cursor-not-allowed text-zinc-600'
      : 'text-zinc-300 hover:text-white hover:bg-white/5',
  );
}

const LayerTreeEmpty = memo(function LayerTreeEmpty() {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-center h-32 text-zinc-600 text-xs">
      {t('tree.empty')}
    </div>
  );
});

interface LayerTreeViewProps {
  treeRef: RefObject<TreeApi<TreeNode> | null>;
  treeData: TreeNode[];
  selectedId?: string | null;
  selectedCount?: number;
  onSelect: (nodes: NodeApi<TreeNode>[]) => void;
  onToggle: (id: string) => void;
  onMove: (args: {
    dragIds: string[];
    dragNodes: NodeApi<TreeNode>[];
    parentId: string | null;
    parentNode: NodeApi<TreeNode> | null;
  }) => void;
  disableDrag: (node: TreeNode) => boolean;
  disableDrop: (args: {
    parentNode: NodeApi<TreeNode> | null;
    dragNodes: NodeApi<TreeNode>[];
  }) => boolean;
}

const LayerTreeView = memo(function LayerTreeView({
  treeRef,
  treeData,
  selectedId,
  selectedCount = 0,
  onSelect,
  onToggle,
  onMove,
  disableDrag,
  disableDrop,
}: LayerTreeViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const treeHeight = useElementHeight(containerRef);

  return (
    <div ref={containerRef} className="min-h-0 min-w-0 flex-1">
      {treeHeight > 0 && (
        <Tree<TreeNode>
          ref={treeRef}
          data={treeData}
          className={scrollAreaClassName()}
          openByDefault={false}
          width="100%"
          height={treeHeight}
          indent={16}
          rowHeight={26}
          overscanCount={10}
          selection={selectedId && selectedCount <= 1 ? `entity:${selectedId}` : undefined}
          onSelect={onSelect}
          onToggle={onToggle}
          onMove={onMove}
          disableDrag={disableDrag}
          disableDrop={disableDrop}
        >
          {Node}
        </Tree>
      )}
    </div>
  );
});

function useElementHeight(ref: RefObject<HTMLElement | null>) {
  const heightRef = useRef(0);
  const getSnapshot = useCallback(() => heightRef.current, []);
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const element = ref.current;
      if (!element) return () => undefined;
      const update = () => {
        const next = element.clientHeight;
        if (next === heightRef.current) return;
        heightRef.current = next;
        onStoreChange();
      };
      update();
      const observer = new ResizeObserver(update);
      observer.observe(element);
      return () => observer.disconnect();
    },
    [ref],
  );
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
