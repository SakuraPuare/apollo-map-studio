import { useTranslation } from '@/i18n';
import { isRecord } from '@/io/scenario/detect';
import type { SchemaNode } from '@/io/scenario/schema';
import { ScenarioAnyEditor } from './ScenarioAnyEditor';
import { ScenarioFieldRow } from './ScenarioFieldRow';
import { ScenarioNodeEditor } from './ScenarioNodeEditor';
import {
  ANY_SCHEMA,
  fieldIsRequired,
  fieldProtoName,
  fieldTooltip,
  formatPath,
  initialValueFor,
  nodeNeedsInitialization,
  SELECT_CLASS,
  unknownKeysFor,
} from './model';
import type { ScenarioEditorHandlers, ScenarioPath } from './types';

interface ScenarioFieldListProps {
  fields: Readonly<Record<string, SchemaNode>>;
  value: unknown;
  path: ScenarioPath;
  depth: number;
  handlers: ScenarioEditorHandlers;
  includeUnknown?: boolean;
  showAll?: boolean;
}

interface RenderedField {
  key: string;
  node: SchemaNode;
  required: boolean;
  present: boolean;
}

/** 搜索匹配：按格式化的字段路径（如 `scenario.autoCarInfo.start.x`）与叶子值匹配子树。 */
function subtreeContainsQuery(value: unknown, pathKey: string, query: string): boolean {
  if (typeof value === 'string') return value.toLowerCase().includes(query);
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value).toLowerCase().includes(query);
  }
  if (Array.isArray(value)) {
    return value.some((item, index) => {
      const itemPath = `${pathKey}[${index}]`;
      return itemPath.toLowerCase().includes(query) || subtreeContainsQuery(item, itemPath, query);
    });
  }
  if (isRecord(value)) {
    return Object.keys(value).some((key) => {
      const childPath = `${pathKey}.${key}`;
      return (
        childPath.toLowerCase().includes(query) ||
        subtreeContainsQuery(value[key], childPath, query)
      );
    });
  }
  return false;
}

export function ScenarioFieldList({
  fields,
  value,
  path,
  depth,
  handlers,
  includeUnknown = true,
  showAll = false,
}: ScenarioFieldListProps) {
  const { t } = useTranslation();
  const record = isRecord(value) ? value : {};
  const pathKey = formatPath(path);
  const query = handlers.searchQuery.trim().toLowerCase();
  const hiddenPaths = new Set(handlers.hiddenPaths ?? []);
  const rendered: RenderedField[] = [];
  const missingOptional: string[] = [];

  const matchesQuery = (key: string, fieldPathKey: string, fieldValue: unknown): boolean => {
    if (query === '' || showAll) return true;
    if (key.toLowerCase().includes(query) || fieldPathKey.toLowerCase().includes(query)) {
      return true;
    }
    return subtreeContainsQuery(fieldValue, fieldPathKey, query);
  };

  for (const [key, node] of Object.entries(fields)) {
    const required = fieldIsRequired(node, handlers.registry);
    const present = key in record && record[key] !== undefined;
    const fieldPathKey = formatPath([...path, key]);
    if (hiddenPaths.has(fieldPathKey)) continue;
    if (!matchesQuery(key, fieldPathKey, record[key])) continue;
    if (present || required) {
      rendered.push({ key, node, required, present });
    } else {
      missingOptional.push(key);
    }
  }

  const unknownKeys = includeUnknown
    ? unknownKeysFor(fields, record).filter((key) =>
        matchesQuery(key, formatPath([...path, key]), record[key]),
      )
    : [];

  return (
    <div className="space-y-1">
      {rendered.map(({ key, node, required, present }) => {
        const fieldPath = [...path, key];
        const fieldPathKey = formatPath(fieldPath);
        const initialize = !present && required && nodeNeedsInitialization(node, handlers.registry);
        const ownMatch =
          query !== '' &&
          !showAll &&
          (key.toLowerCase().includes(query) || fieldPathKey.toLowerCase().includes(query));
        return (
          <ScenarioFieldRow
            key={key}
            label={key}
            path={fieldPath}
            required={required}
            tooltip={fieldTooltip(node, handlers.registry)}
            protoName={fieldProtoName(node, handlers.registry)}
            onRemove={present && !required ? () => handlers.onDeleteValue(fieldPath) : undefined}
          >
            {initialize ? (
              <button
                type="button"
                data-testid={`scenario-init-${fieldPathKey}`}
                onClick={() =>
                  handlers.onSetValue(fieldPath, initialValueFor(node, handlers.registry))
                }
                className="rounded bg-cyan-600/70 px-2 py-0.5 text-[10px] text-white hover:bg-cyan-600"
              >
                {t('scenario.editor.initialize', { field: key })}
              </button>
            ) : (
              <ScenarioNodeEditor
                node={node}
                value={record[key]}
                path={fieldPath}
                depth={depth + 1}
                handlers={handlers}
                showAll={showAll || ownMatch}
              />
            )}
          </ScenarioFieldRow>
        );
      })}

      {query === '' && missingOptional.length > 0 && (
        <select
          aria-label={t('scenario.editor.addFieldAria', { path: pathKey })}
          data-testid={`scenario-add-field-${pathKey}`}
          value=""
          onChange={(event) => {
            const key = event.target.value;
            if (key === '') return;
            const fieldNode = fields[key];
            if (!fieldNode) return;
            handlers.onSetValue([...path, key], initialValueFor(fieldNode, handlers.registry));
          }}
          className={SELECT_CLASS}
        >
          <option value="">{t('scenario.editor.addFieldPlaceholder')}</option>
          {missingOptional.map((key) => (
            <option key={key} value={key}>
              {key}
            </option>
          ))}
        </select>
      )}

      {unknownKeys.length > 0 && (
        <div className="mt-1 space-y-1 border-t border-white/[0.07] pt-1">
          <div className="text-[10px] uppercase tracking-wider text-zinc-600">
            {t('scenario.editor.unrecognizedFields')}
          </div>
          {unknownKeys.map((key) => {
            const fieldPath = [...path, key];
            return (
              <ScenarioFieldRow
                key={key}
                label={t('scenario.editor.unrecognizedFieldLabel', { field: key })}
                path={fieldPath}
                required={false}
                tooltip={t('scenario.editor.unrecognizedFieldTooltip')}
                onRemove={() => handlers.onDeleteValue(fieldPath)}
              >
                <ScenarioAnyEditor
                  node={ANY_SCHEMA}
                  value={record[key]}
                  path={fieldPath}
                  handlers={handlers}
                />
              </ScenarioFieldRow>
            );
          })}
        </div>
      )}

      {query !== '' && depth === 0 && rendered.length === 0 && unknownKeys.length === 0 && (
        <div className="py-2 text-center text-[10px] text-zinc-600">
          {t('scenario.editor.noMatches')}
        </div>
      )}
    </div>
  );
}
