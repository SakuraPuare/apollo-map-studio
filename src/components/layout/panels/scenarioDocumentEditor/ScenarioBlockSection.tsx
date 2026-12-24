import type { ReactNode } from 'react';
import { FaChevronRight, FaPlus, FaTrash } from 'react-icons/fa6';
import { useTranslation } from '@/i18n';
import { isRecord } from '@/io/scenario/detect';
import {
  resolveSchemaNode,
  type SchemaNode,
  type SchemaObjectNode,
  type SchemaRegistry,
} from '@/io/scenario/schema';
import { ScenarioNodeEditor } from './ScenarioNodeEditor';
import { formatPath, matchesFieldQuery, schemaContainsQuery } from './model';
import type { ScenarioEditorHandlers, ScenarioPath } from './types';

/** 场景主体对象在通用 schema 树中的深度（file=0 → scenario=1 → block=2）。 */
export const SCENARIO_BLOCK_DEPTH = 2;

export interface ScenarioBlockRenderContext {
  resolved: SchemaObjectNode | null;
  record: Record<string, unknown>;
  showAll: boolean;
}

interface ScenarioBlockSectionProps {
  blockKey: string;
  path: ScenarioPath;
  node: SchemaNode | undefined;
  value: unknown;
  handlers: ScenarioEditorHandlers;
  initialValue: () => unknown;
  depth?: number;
  children: (context: ScenarioBlockRenderContext) => ReactNode;
}

interface BlockSearchInput {
  query: string;
  present: boolean;
  value: unknown;
  pathKey: string;
  node: SchemaNode | undefined;
  registry: SchemaRegistry;
}

function blockMatchesSearch({
  query,
  present,
  value,
  pathKey,
  node,
  registry,
}: BlockSearchInput): boolean {
  if (matchesFieldQuery(value, pathKey, query)) return true;
  if (!present || query === '' || node === undefined) return false;
  return schemaContainsQuery(node, query, registry);
}

/**
 * 扩展块/评分配置的独立可折叠区块：
 * - 缺失时提供一键添加（用 initialValue 写入默认骨架）；
 * - 存在时可移除，并把值交给 schema 驱动的子编辑控件；
 * - 搜索时按 key / 路径 / 值 / schema 字段名命中并整块展开。
 */
export function ScenarioBlockSection({
  blockKey,
  path,
  node,
  value,
  handlers,
  initialValue,
  depth = SCENARIO_BLOCK_DEPTH,
  children,
}: ScenarioBlockSectionProps) {
  const { t } = useTranslation();
  const pathKey = formatPath(path);
  const query = handlers.searchQuery.trim();
  const present = value !== undefined;
  if (
    !blockMatchesSearch({
      query,
      present,
      value,
      pathKey,
      node,
      registry: handlers.registry,
    })
  ) {
    return null;
  }

  if (!present) {
    return (
      <BlockAddRow
        blockKey={blockKey}
        pathKey={pathKey}
        onAdd={() => handlers.onSetValue(path, initialValue())}
      />
    );
  }

  const resolvedNode = node ? resolveSchemaNode(node, handlers.registry) : undefined;
  const resolved = resolvedNode?.kind === 'object' ? resolvedNode : null;
  const record = isRecord(value) ? value : {};
  const showAll = query !== '';
  const defaultOpen =
    showAll || handlers.defaultExpandDepth === undefined || depth <= handlers.defaultExpandDepth;

  return (
    <BlockDetails
      blockKey={blockKey}
      pathKey={pathKey}
      defaultOpen={defaultOpen}
      onRemove={() => handlers.onDeleteValue(path)}
    >
      {resolved ? (
        children({ resolved, record, showAll })
      ) : node ? (
        <ScenarioNodeEditor
          node={node}
          value={value}
          path={path}
          depth={depth}
          handlers={handlers}
          showAll={showAll}
        />
      ) : (
        <div className="text-[10px] text-red-300">{t('scenario.editor.unresolvedNode')}</div>
      )}
    </BlockDetails>
  );
}

function BlockDetails({
  blockKey,
  pathKey,
  defaultOpen,
  onRemove,
  children,
}: {
  blockKey: string;
  pathKey: string;
  defaultOpen: boolean;
  onRemove: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <details
      open={defaultOpen}
      data-testid={`scenario-section-${pathKey}`}
      className="group rounded border border-white/[0.07] bg-white/[0.02]"
    >
      <summary className="flex cursor-pointer select-none items-center gap-1 px-1.5 py-1 text-[10px] uppercase tracking-wider text-zinc-500">
        <FaChevronRight
          className="size-2.5 shrink-0 transition-transform group-open:rotate-90"
          aria-hidden="true"
        />
        <span className="min-w-0 flex-1 truncate">{blockKey}</span>
        <button
          type="button"
          aria-label={t('scenario.editor.remove', { field: blockKey })}
          data-testid={`scenario-remove-${pathKey}`}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onRemove();
          }}
          className="rounded p-0.5 text-zinc-500 hover:bg-red-500/15 hover:text-red-300"
        >
          <FaTrash className="size-2.5" aria-hidden="true" />
        </button>
      </summary>
      <div className="border-t border-white/[0.07] p-1.5">{children}</div>
    </details>
  );
}

function BlockAddRow({
  blockKey,
  pathKey,
  onAdd,
}: {
  blockKey: string;
  pathKey: string;
  onAdd: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div
      data-testid={`scenario-section-${pathKey}`}
      className="rounded border border-dashed border-white/[0.07] px-1.5 py-1"
    >
      <div className="flex items-center gap-1">
        <span className="min-w-0 flex-1 truncate text-[10px] uppercase tracking-wider text-zinc-500">
          {blockKey}
        </span>
        <button
          type="button"
          data-testid={`scenario-block-add-${pathKey}`}
          onClick={onAdd}
          className="flex shrink-0 items-center gap-1 rounded bg-white/5 px-2 py-0.5 text-[10px] text-zinc-300 hover:bg-white/10"
        >
          <FaPlus className="size-2.5" aria-hidden="true" />
          {t('scenario.editor.add')} {blockKey}
        </button>
      </div>
    </div>
  );
}
