import { useMemo } from 'react';
import { FaPlus, FaTrash } from 'react-icons/fa6';
import { useTranslation } from '@/i18n';
import { isRecord } from '@/io/scenario/detect';
import {
  findGradingConfigEntry,
  GRADING_CONFIG_PATHS,
  GRADING_METRIC_PRESETS,
  type SchemaObjectNode,
} from '@/io/scenario/schema';
import { ScenarioFieldList } from './ScenarioFieldList';
import { ScenarioNodeEditor } from './ScenarioNodeEditor';
import { SCENARIO_BLOCK_DEPTH, ScenarioBlockSection } from './ScenarioBlockSection';
import { GRADING_QUICK_DESELECT_METRIC, defaultGradingConfigInfo } from './extensionDefaults';
import { formatPath, INPUT_CLASS, SELECT_CLASS } from './model';
import { ScenarioNodeRendererContext } from './nodeEditorContext';
import { useStableArrayKeys } from './useStableArrayKeys';
import type { ScenarioEditorHandlers, ScenarioPath } from './types';

const GRADING_PATH: ScenarioPath = ['scenario', 'gradingConfigInfo'];
const BASE_CONFIG_PATH: ScenarioPath = [...GRADING_PATH, 'baseGradeConfigFile'];
const DESELECT_PATH: ScenarioPath = [...GRADING_PATH, 'deselectDefaultMetric'];
const BASE_CONFIG_KEY = formatPath(BASE_CONFIG_PATH);
const DESELECT_KEY = formatPath(DESELECT_PATH);
const GRADING_BASE_CONFIG_LIST_ID = 'scenario-grading-base-config-options';
const METRIC_NAMES = Object.keys(GRADING_METRIC_PRESETS).sort((a, b) => a.localeCompare(b));

interface ScenarioGradingSectionProps {
  handlers: ScenarioEditorHandlers;
  raw: Record<string, unknown>;
  scenarioNode: SchemaObjectNode;
}

/** OpenSCENARIO gradingConfigInfo 专用区块：基础配置 + 默认指标排除列表 + 其余 schema 字段。 */
export function ScenarioGradingSection({
  handlers,
  raw,
  scenarioNode,
}: ScenarioGradingSectionProps) {
  const scenario = isRecord(raw.scenario) ? raw.scenario : {};
  const sectionHandlers = useMemo<ScenarioEditorHandlers>(
    () => ({
      ...handlers,
      hiddenPaths: [...(handlers.hiddenPaths ?? []), BASE_CONFIG_KEY, DESELECT_KEY],
    }),
    [handlers],
  );
  return (
    <ScenarioNodeRendererContext.Provider value={ScenarioNodeEditor}>
      <ScenarioBlockSection
        blockKey="gradingConfigInfo"
        path={GRADING_PATH}
        node={scenarioNode.fields.gradingConfigInfo}
        value={scenario.gradingConfigInfo}
        handlers={handlers}
        initialValue={defaultGradingConfigInfo}
      >
        {({ resolved, record, showAll }) => (
          <div className="space-y-1">
            <GradingBaseConfigInput value={record.baseGradeConfigFile} handlers={handlers} />
            <GradingMetricList
              value={record.deselectDefaultMetric}
              baseConfigPath={record.baseGradeConfigFile}
              handlers={handlers}
            />
            <ScenarioFieldList
              fields={resolved?.fields ?? {}}
              value={record}
              path={GRADING_PATH}
              depth={SCENARIO_BLOCK_DEPTH}
              handlers={sectionHandlers}
              showAll={showAll}
            />
          </div>
        )}
      </ScenarioBlockSection>
    </ScenarioNodeRendererContext.Provider>
  );
}

function GradingBaseConfigInput({
  value,
  handlers,
}: {
  value: unknown;
  handlers: ScenarioEditorHandlers;
}) {
  const text =
    typeof value === 'string' ? value : value === undefined || value === null ? '' : String(value);
  return (
    <label data-testid={`scenario-field-${BASE_CONFIG_KEY}`} className="block rounded px-1 py-0.5">
      <span className="block text-[11px] text-fg-secondary">baseGradeConfigFile</span>
      <input
        type="text"
        list={GRADING_BASE_CONFIG_LIST_ID}
        data-testid={`scenario-input-${BASE_CONFIG_KEY}`}
        aria-label={BASE_CONFIG_KEY}
        value={text}
        onChange={(event) => handlers.onSetValue(BASE_CONFIG_PATH, event.target.value)}
        className={INPUT_CLASS}
      />
      <datalist id={GRADING_BASE_CONFIG_LIST_ID}>
        {GRADING_CONFIG_PATHS.map((configPath) => (
          <option key={configPath} value={configPath} />
        ))}
        {text !== '' && !GRADING_CONFIG_PATHS.includes(text) && <option value={text} />}
      </datalist>
    </label>
  );
}

function GradingMetricList({
  value,
  baseConfigPath,
  handlers,
}: {
  value: unknown;
  baseConfigPath: unknown;
  handlers: ScenarioEditorHandlers;
}) {
  const { t } = useTranslation();
  const items = Array.isArray(value) ? value : [];
  const keys = useStableArrayKeys(DESELECT_KEY, items);
  const metrics = items.map((item) => (typeof item === 'string' ? item : String(item ?? '')));
  const catalogEntry =
    typeof baseConfigPath === 'string' && baseConfigPath !== ''
      ? findGradingConfigEntry(baseConfigPath)
      : undefined;
  const catalogNames = catalogEntry
    ? new Set([...catalogEntry.metricNames, ...(catalogEntry.templateMetricNames ?? [])])
    : null;
  const candidates = catalogNames
    ? METRIC_NAMES.filter((name) => catalogNames.has(name))
    : METRIC_NAMES;
  const available = candidates.filter((name) => !metrics.includes(name));
  const hasCheckpoint = metrics.includes(GRADING_QUICK_DESELECT_METRIC);
  const appendMetric = (metric: string) => handlers.onSetValue(DESELECT_PATH, [...metrics, metric]);

  return (
    <div data-testid={`scenario-field-${DESELECT_KEY}`} className="rounded px-1 py-0.5">
      <span className="block text-[11px] text-fg-secondary">deselectDefaultMetric</span>
      <div data-testid="scenario-grading-deselect-list" className="space-y-1">
        {items.length === 0 && (
          <div className="text-[10px] text-fg-disabled">{t('scenario.editor.emptyArray')}</div>
        )}
        {items.map((_, index) => (
          <GradingMetricRow
            key={keys[index] ?? `${DESELECT_KEY}-${index}`}
            index={index}
            value={metrics[index] ?? ''}
            handlers={handlers}
          />
        ))}
      </div>
      <GradingMetricAddControls
        available={available}
        showCheckpoint={!hasCheckpoint}
        onAdd={appendMetric}
      />
    </div>
  );
}

function GradingMetricRow({
  index,
  value,
  handlers,
}: {
  index: number;
  value: string;
  handlers: ScenarioEditorHandlers;
}) {
  const { t } = useTranslation();
  const itemPath = [...DESELECT_PATH, index];
  const itemPathKey = formatPath(itemPath);
  return (
    <div className="flex items-center gap-1">
      <input
        type="text"
        data-testid={`scenario-input-${itemPathKey}`}
        aria-label={itemPathKey}
        value={value}
        onChange={(event) => handlers.onSetValue(itemPath, event.target.value)}
        className={INPUT_CLASS}
      />
      <button
        type="button"
        aria-label={t('scenario.editor.removeItem', { index: index + 1 })}
        data-testid={`scenario-array-remove-${DESELECT_KEY}-${index}`}
        onClick={() => handlers.onDeleteValue(itemPath)}
        className="rounded p-0.5 text-fg-muted hover:bg-danger/15 hover:text-danger"
      >
        <FaTrash className="size-2.5" aria-hidden="true" />
      </button>
    </div>
  );
}

function GradingMetricAddControls({
  available,
  showCheckpoint,
  onAdd,
}: {
  available: readonly string[];
  showCheckpoint: boolean;
  onAdd: (metric: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="mt-1 flex flex-wrap items-center gap-1">
      <select
        data-testid="scenario-grading-deselect-add"
        aria-label={t('scenario.editor.addItem', { path: DESELECT_KEY })}
        value=""
        onChange={(event) => {
          const metric = event.target.value;
          if (metric !== '') onAdd(metric);
        }}
        className={SELECT_CLASS}
      >
        <option value="">{t('scenario.editor.add')}…</option>
        {available.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
      {showCheckpoint && (
        <button
          type="button"
          data-testid="scenario-grading-add-checkpoint"
          onClick={() => onAdd(GRADING_QUICK_DESELECT_METRIC)}
          className="flex items-center gap-1 rounded bg-surface-hover px-2 py-0.5 text-[10px] text-fg hover:bg-surface-active"
        >
          <FaPlus className="size-2.5" aria-hidden="true" />
          {t('scenario.editor.add')} {GRADING_QUICK_DESELECT_METRIC}
        </button>
      )}
    </div>
  );
}
