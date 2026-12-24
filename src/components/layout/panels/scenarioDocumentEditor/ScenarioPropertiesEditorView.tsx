import { useMemo } from 'react';
import { FaChevronDown, FaChevronUp, FaMagnifyingGlass } from 'react-icons/fa6';
import { useTranslation } from '@/i18n';
import { isRecord } from '@/io/scenario/detect';
import { APOLLO_SCENARIO_FILE_SCHEMA, APOLLO_SCENARIO_REGISTRY } from '@/io/scenario/schema';
import { scenarioSchemaForFormat } from '@/io/scenario/schema/apolloScenario';
import type { ScenarioFormat } from '@/types/scenario';
import { ScenarioExtensionSections } from './ScenarioExtensionSections';
import { ScenarioGradingSection } from './ScenarioGradingSection';
import { ScenarioNodeEditor } from './ScenarioNodeEditor';
import { ScenarioValidationSection } from './ScenarioValidationSection';
import {
  formatPath,
  INPUT_CLASS,
  matchesFieldQuery,
  resolveScenarioExpandDepth,
  schemaContainsQuery,
  type ScenarioPropertiesExpandMode,
} from './model';
import type { ScenarioEditorHandlers, ScenarioPath } from './types';

const EXTENSION_KEYS = [
  'dynamicTrafficFlowConfig',
  'intelligentObstacleConfig',
  'realisticPerceptionConfig',
] as const;
const GRADING_PATH_KEY = formatPath(['scenario', 'gradingConfigInfo']);

export interface ScenarioPropertiesEditorViewProps {
  raw: Record<string, unknown>;
  format: ScenarioFormat;
  simulatorTime: number;
  searchQuery: string;
  expandMode: ScenarioPropertiesExpandMode;
  treeRevision: number;
  onSearchQueryChange: (query: string) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onSetDuration: (value: number) => void;
  onSetValue: (path: ScenarioPath, value: unknown) => void;
  onDeleteValue: (path: ScenarioPath) => void;
}

export function ScenarioPropertiesEditorView({
  raw,
  format,
  simulatorTime,
  searchQuery,
  expandMode,
  treeRevision,
  onSearchQueryChange,
  onExpandAll,
  onCollapseAll,
  onSetDuration,
  onSetValue,
  onDeleteValue,
}: ScenarioPropertiesEditorViewProps) {
  const scenarioNode = useMemo(() => scenarioSchemaForFormat(format), [format]);
  const registry = useMemo(
    () => ({ ...APOLLO_SCENARIO_REGISTRY, Scenario: scenarioNode }),
    [scenarioNode],
  );
  const defaultExpandDepth = resolveScenarioExpandDepth(expandMode);
  const hiddenPaths = useMemo<readonly string[]>(() => {
    const paths = EXTENSION_KEYS.map((key) => formatPath(['scenario', key]));
    if (format === 'openscenario') paths.push(GRADING_PATH_KEY);
    return paths;
  }, [format]);
  const hasVisibleSection = useMemo(
    () => sectionVisible(format, raw, scenarioNode, registry, searchQuery),
    [format, raw, registry, scenarioNode, searchQuery],
  );
  const handlers = useMemo<ScenarioEditorHandlers>(
    () => ({
      registry,
      onSetValue,
      onDeleteValue,
      searchQuery,
      defaultExpandDepth,
      hiddenPaths,
      suppressEmptySearchNotice: hasVisibleSection,
    }),
    [
      registry,
      onSetValue,
      onDeleteValue,
      searchQuery,
      defaultExpandDepth,
      hiddenPaths,
      hasVisibleSection,
    ],
  );

  return (
    <div
      data-testid="scenario-properties-form"
      className="max-w-[28rem] space-y-2 px-2 pb-2 text-xs text-zinc-300"
    >
      <ScenarioPropertiesToolbar
        searchQuery={searchQuery}
        onSearchQueryChange={onSearchQueryChange}
        onExpandAll={onExpandAll}
        onCollapseAll={onCollapseAll}
      />
      <ScenarioDurationInput simulatorTime={simulatorTime} onSetDuration={onSetDuration} />
      <div key={treeRevision} data-testid="scenario-properties-tree" className="space-y-2">
        <ScenarioNodeEditor
          node={APOLLO_SCENARIO_FILE_SCHEMA}
          value={raw}
          path={[]}
          depth={0}
          handlers={handlers}
        />
        <ScenarioExtensionSections handlers={handlers} raw={raw} scenarioNode={scenarioNode} />
        {format === 'openscenario' && (
          <ScenarioGradingSection handlers={handlers} raw={raw} scenarioNode={scenarioNode} />
        )}
      </div>
      <ScenarioValidationSection raw={raw} />
    </div>
  );
}

function sectionVisible(
  format: ScenarioFormat,
  raw: Record<string, unknown>,
  scenarioNode: ReturnType<typeof scenarioSchemaForFormat>,
  registry: ScenarioEditorHandlers['registry'],
  searchQuery: string,
): boolean {
  if (searchQuery.trim() === '') return false;
  const scenario = isRecord(raw.scenario) ? raw.scenario : {};
  const visible = (key: string, pathKey: string) => {
    const node = scenarioNode.fields[key];
    return (
      matchesFieldQuery(scenario[key], pathKey, searchQuery) ||
      (scenario[key] !== undefined &&
        node !== undefined &&
        schemaContainsQuery(node, searchQuery, registry))
    );
  };
  const extensionVisible = EXTENSION_KEYS.some((key) =>
    visible(key, formatPath(['scenario', key])),
  );
  const gradingVisible =
    format === 'openscenario' && visible('gradingConfigInfo', GRADING_PATH_KEY);
  return extensionVisible || gradingVisible;
}

function ScenarioPropertiesToolbar({
  searchQuery,
  onSearchQueryChange,
  onExpandAll,
  onCollapseAll,
}: {
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div data-testid="scenario-properties-toolbar" className="flex items-center gap-1.5 pt-1">
      <div className="relative min-w-0 flex-1">
        <FaMagnifyingGlass
          className="pointer-events-none absolute left-1.5 top-1/2 size-2.5 -translate-y-1/2 text-zinc-500"
          aria-hidden="true"
        />
        <input
          type="search"
          data-testid="scenario-properties-search"
          aria-label={t('scenario.editor.searchAria')}
          placeholder={t('scenario.editor.searchPlaceholder')}
          value={searchQuery}
          onChange={(event) => onSearchQueryChange(event.target.value)}
          className={`${INPUT_CLASS} pl-5`}
        />
      </div>
      <button
        type="button"
        data-testid="scenario-properties-expand-all"
        aria-label={t('scenario.editor.expandAll')}
        title={t('scenario.editor.expandAll')}
        onClick={onExpandAll}
        className="rounded border border-white/10 p-1 text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
      >
        <FaChevronDown className="size-2.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        data-testid="scenario-properties-collapse-all"
        aria-label={t('scenario.editor.collapseAll')}
        title={t('scenario.editor.collapseAll')}
        onClick={onCollapseAll}
        className="rounded border border-white/10 p-1 text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
      >
        <FaChevronUp className="size-2.5" aria-hidden="true" />
      </button>
    </div>
  );
}

function ScenarioDurationInput({
  simulatorTime,
  onSetDuration,
}: {
  simulatorTime: number;
  onSetDuration: (value: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <label className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
      <span className="w-20 shrink-0 @min-[240px]:w-24">{t('scenario.editor.duration')}</span>
      <input
        type="number"
        min={0}
        step={1}
        aria-label={t('scenario.editor.duration')}
        value={simulatorTime}
        onChange={(event) => {
          const value = Number(event.target.value);
          if (Number.isFinite(value) && value >= 0) onSetDuration(value);
        }}
        className="w-24 min-w-0 max-w-full rounded border border-white/10 bg-zinc-800/50 px-1.5 py-0.5 font-mono text-[11px] text-zinc-200 focus:border-cyan-500/50 focus:outline-none"
      />
    </label>
  );
}
