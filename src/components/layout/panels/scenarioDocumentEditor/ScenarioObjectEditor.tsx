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
}: ScenarioContainerNodeProps<SchemaObjectNode>) {
  const { t } = useTranslation();
  const pathKey = formatPath(path);
  const fieldCount = Object.keys(node.fields).length;

  if (depth === 0) {
    return (
      <div data-testid={`scenario-object-${pathKey}`} className="space-y-1">
        <ScenarioFieldList
          fields={node.fields}
          value={value}
          path={path}
          depth={depth}
          handlers={handlers}
        />
      </div>
    );
  }

  return (
    <details
      open
      data-testid={`scenario-object-${pathKey}`}
      className="rounded border border-white/[0.07] bg-white/[0.02]"
    >
      <summary className="cursor-pointer select-none px-1.5 py-1 text-[10px] text-zinc-500">
        {t('scenario.editor.fieldCount', { count: fieldCount, path: pathKey })}
      </summary>
      <div className="border-t border-white/[0.07] p-1.5">
        <ScenarioFieldList
          fields={node.fields}
          value={value}
          path={path}
          depth={depth}
          handlers={handlers}
        />
      </div>
    </details>
  );
}
