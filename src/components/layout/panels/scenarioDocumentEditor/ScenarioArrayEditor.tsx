import { FaPlus, FaTrash } from 'react-icons/fa6';
import { useTranslation } from '@/i18n';
import type { SchemaArrayNode } from '@/io/scenario/schema';
import { formatPath, initialValueFor } from './model';
import { useScenarioNodeRenderer } from './nodeEditorContext';
import { useStableArrayKeys } from './useStableArrayKeys';
import type { ScenarioContainerNodeProps } from './types';

export function ScenarioArrayEditor({
  node,
  value,
  path,
  depth,
  handlers,
  showAll = false,
}: ScenarioContainerNodeProps<SchemaArrayNode>) {
  const { t } = useTranslation();
  const ScenarioNodeEditor = useScenarioNodeRenderer();
  const items = Array.isArray(value) ? value : [];
  const pathKey = formatPath(path);
  const keys = useStableArrayKeys(pathKey, items);

  return (
    <div data-testid={`scenario-array-${pathKey}`} className="space-y-1">
      {items.length === 0 && (
        <div className="text-[10px] text-zinc-600">{t('scenario.editor.emptyArray')}</div>
      )}
      {items.map((item, index) => {
        const itemPath = [...path, index];
        const itemKey = keys[index] ?? `${pathKey}-${index}`;
        return (
          <div
            key={itemKey}
            data-testid={`scenario-array-item-${pathKey}-${index}`}
            className="min-w-0 rounded border border-white/[0.07] bg-white/[0.02] p-1"
          >
            <div className="mb-0.5 flex items-center justify-between">
              <span className="text-[9px] text-zinc-600">#{index + 1}</span>
              <button
                type="button"
                aria-label={t('scenario.editor.removeItem', { index: index + 1 })}
                data-testid={`scenario-array-remove-${pathKey}-${index}`}
                onClick={() => handlers.onDeleteValue(itemPath)}
                className="rounded p-0.5 text-zinc-500 hover:bg-red-500/15 hover:text-red-300"
              >
                <FaTrash className="size-2.5" />
              </button>
            </div>
            <ScenarioNodeEditor
              node={node.items}
              value={item}
              path={itemPath}
              depth={depth + 1}
              handlers={handlers}
              showAll={showAll}
            />
          </div>
        );
      })}
      <button
        type="button"
        data-testid={`scenario-array-add-${pathKey}`}
        aria-label={t('scenario.editor.addItem', { path: pathKey })}
        onClick={() =>
          handlers.onSetValue(path, [...items, initialValueFor(node.items, handlers.registry)])
        }
        className="flex items-center gap-1 rounded bg-white/5 px-2 py-0.5 text-[10px] text-zinc-300 hover:bg-white/10"
      >
        <FaPlus className="size-2.5" />
        {t('scenario.editor.add')}
      </button>
    </div>
  );
}
