import { useTranslation } from '@/i18n';
import type { SchemaObjectNode } from '@/io/scenario/schema';
import { ScenarioFieldList } from './ScenarioFieldList';
import { formatPath } from './model';
import type { ScenarioContainerNodeProps } from './types';

export function ScenarioObjectEditor({
  node,
  value,
  path,
  depth,
  handlers,
  showAll = false,
}: ScenarioContainerNodeProps<SchemaObjectNode>) {
  const { t } = useTranslation();
  const pathKey = formatPath(path);
  const fieldCount = Object.keys(node.fields).length;
  const searching = handlers.searchQuery.trim() !== '';
  const defaultOpen =
    searching ||
    showAll ||
    handlers.defaultExpandDepth === undefined ||
    depth <= handlers.defaultExpandDepth;

  if (depth === 0) {
    return (
      <div data-testid={`scenario-object-${pathKey}`} className="space-y-1">
        <ScenarioFieldList
          fields={node.fields}
          value={value}
          path={path}
          depth={depth}
          handlers={handlers}
          showAll={showAll}
        />
      </div>
    );
  }

  return (
    <details
      open={defaultOpen}
      data-testid={`scenario-object-${pathKey}`}
      className="rounded border border-border-subtle bg-surface-hover"
    >
      <summary className="flex cursor-pointer select-none items-center px-1.5 py-1 text-[10px] text-fg-muted">
        <span className="min-w-0 truncate">
          {t('scenario.editor.fieldCount', { count: fieldCount, path: pathKey })}
        </span>
      </summary>
      <div className="border-t border-border-subtle p-1.5">
        <ScenarioFieldList
          fields={node.fields}
          value={value}
          path={path}
          depth={depth}
          handlers={handlers}
          showAll={showAll}
        />
      </div>
    </details>
  );
}
