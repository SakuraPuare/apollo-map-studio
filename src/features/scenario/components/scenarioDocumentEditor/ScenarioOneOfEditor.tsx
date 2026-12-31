import { createElement } from 'react';
import { useTranslation } from '@/i18n';
import { isRecord } from '@/io/scenario/detect';
import type { SchemaOneOfNode } from '@/io/scenario/schema';
import { ScenarioFieldList } from './ScenarioFieldList';
import { findVariantKey, formatPath, oneOfValueForVariant, SELECT_CLASS } from './model';
import { useScenarioNodeRenderer } from './nodeEditorContext';
import type { ScenarioContainerNodeProps } from './types';

export function ScenarioOneOfEditor({
  node,
  value,
  path,
  depth,
  handlers,
  showAll = false,
}: ScenarioContainerNodeProps<SchemaOneOfNode>) {
  const { t } = useTranslation();
  const ScenarioNodeEditor = useScenarioNodeRenderer();
  const pathKey = formatPath(path);
  const record = isRecord(value) ? value : {};
  const variantKey = findVariantKey(node, record);
  const variantKeys = Object.keys(node.variants);
  const variantNode = variantKey !== null ? node.variants[variantKey] : undefined;
  const variantValue = variantKey !== null ? record[variantKey] : undefined;
  const baseFieldCount = node.fields ? Object.keys(node.fields).length : 0;

  return (
    <div data-testid={`scenario-oneof-${pathKey}`} className="space-y-1">
      <select
        aria-label={t('scenario.editor.variantAria', { path: pathKey })}
        data-testid={`scenario-oneof-select-${pathKey}`}
        value={variantKey ?? ''}
        onChange={(event) => {
          const nextVariant = event.target.value;
          if (nextVariant === '') return;
          handlers.onSetValue(
            path,
            oneOfValueForVariant(node, nextVariant, handlers.registry, record),
          );
        }}
        className={SELECT_CLASS}
      >
        {variantKey === null && <option value="">{t('scenario.editor.chooseType')}</option>}
        {variantKeys.map((key) => (
          <option key={key} value={key}>
            {key}
          </option>
        ))}
      </select>

      {node.fields && baseFieldCount > 0 && (
        <div className="rounded border border-border-subtle p-1">
          <ScenarioFieldList
            fields={node.fields}
            value={value}
            path={path}
            depth={depth}
            handlers={handlers}
            includeUnknown={false}
            showAll={showAll}
          />
        </div>
      )}

      {variantNode && variantKey !== null ? (
        createElement(ScenarioNodeEditor, {
          node: variantNode,
          value: variantValue,
          path: [...path, variantKey],
          depth: depth + 1,
          handlers,
          showAll,
        })
      ) : (
        <div className="text-[10px] text-fg-disabled">{t('scenario.editor.selectVariant')}</div>
      )}
    </div>
  );
}
