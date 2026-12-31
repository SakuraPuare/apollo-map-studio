import { useMemo } from 'react';
import { FaChevronRight, FaPlus, FaTrash } from 'react-icons/fa6';
import { useTranslation } from '@/i18n';
import { isRecord } from '@/io/scenario/detect';
import type { SchemaObjectNode } from '@/io/scenario/schema';
import { ScenarioFieldList } from './ScenarioFieldList';
import { ScenarioNodeEditor } from './ScenarioNodeEditor';
import { SCENARIO_BLOCK_DEPTH, ScenarioBlockSection } from './ScenarioBlockSection';
import {
  defaultDynamicTrafficFlowConfig,
  defaultIntelligentObstacleConfig,
  defaultRealisticPerceptionConfig,
  defaultSpawnPoint,
} from './extensionDefaults';
import { formatPath, resolveObjectNode } from './model';
import { ScenarioNodeRendererContext } from './nodeEditorContext';
import { useStableArrayKeys } from './useStableArrayKeys';
import type { ScenarioEditorHandlers, ScenarioPath } from './types';

const INTELLIGENT_PATH: ScenarioPath = ['scenario', 'intelligentObstacleConfig'];
const PERCEPTION_PATH: ScenarioPath = ['scenario', 'realisticPerceptionConfig'];
const TRAFFIC_FLOW_PATH: ScenarioPath = ['scenario', 'dynamicTrafficFlowConfig'];
const SPAWN_POINTS_PATH: ScenarioPath = [...TRAFFIC_FLOW_PATH, 'spawnPoints'];
const SPAWN_POINTS_KEY = formatPath(SPAWN_POINTS_PATH);

interface ScenarioExtensionSectionsProps {
  handlers: ScenarioEditorHandlers;
  raw: Record<string, unknown>;
  scenarioNode: SchemaObjectNode;
}

function scenarioRecord(raw: Record<string, unknown>): Record<string, unknown> {
  return isRecord(raw.scenario) ? raw.scenario : {};
}

export function ScenarioExtensionSections({
  handlers,
  raw,
  scenarioNode,
}: ScenarioExtensionSectionsProps) {
  const scenario = scenarioRecord(raw);
  return (
    <ScenarioNodeRendererContext.Provider value={ScenarioNodeEditor}>
      <>
        <ScenarioBlockSection
          blockKey="intelligentObstacleConfig"
          path={INTELLIGENT_PATH}
          node={scenarioNode.fields.intelligentObstacleConfig}
          value={scenario.intelligentObstacleConfig}
          handlers={handlers}
          initialValue={defaultIntelligentObstacleConfig}
        >
          {({ resolved, record, showAll }) => (
            <ScenarioFieldList
              fields={resolved?.fields ?? {}}
              value={record}
              path={INTELLIGENT_PATH}
              depth={SCENARIO_BLOCK_DEPTH}
              handlers={handlers}
              showAll={showAll}
            />
          )}
        </ScenarioBlockSection>

        <ScenarioBlockSection
          blockKey="realisticPerceptionConfig"
          path={PERCEPTION_PATH}
          node={scenarioNode.fields.realisticPerceptionConfig}
          value={scenario.realisticPerceptionConfig}
          handlers={handlers}
          initialValue={defaultRealisticPerceptionConfig}
        >
          {({ resolved, record, showAll }) => (
            <ScenarioFieldList
              fields={resolved?.fields ?? {}}
              value={record}
              path={PERCEPTION_PATH}
              depth={SCENARIO_BLOCK_DEPTH}
              handlers={handlers}
              showAll={showAll}
            />
          )}
        </ScenarioBlockSection>

        <ScenarioTrafficFlowSection handlers={handlers} raw={raw} scenarioNode={scenarioNode} />
      </>
    </ScenarioNodeRendererContext.Provider>
  );
}

function ScenarioTrafficFlowSection({
  handlers,
  raw,
  scenarioNode,
}: ScenarioExtensionSectionsProps) {
  const scenario = scenarioRecord(raw);
  const blockHandlers = useMemo<ScenarioEditorHandlers>(
    () => ({
      ...handlers,
      hiddenPaths: [...(handlers.hiddenPaths ?? []), SPAWN_POINTS_KEY],
    }),
    [handlers],
  );
  return (
    <ScenarioBlockSection
      blockKey="dynamicTrafficFlowConfig"
      path={TRAFFIC_FLOW_PATH}
      node={scenarioNode.fields.dynamicTrafficFlowConfig}
      value={scenario.dynamicTrafficFlowConfig}
      handlers={blockHandlers}
      initialValue={defaultDynamicTrafficFlowConfig}
    >
      {({ resolved, record, showAll }) => (
        <div className="space-y-1">
          <ScenarioFieldList
            fields={resolved?.fields ?? {}}
            value={record}
            path={TRAFFIC_FLOW_PATH}
            depth={SCENARIO_BLOCK_DEPTH}
            handlers={blockHandlers}
            showAll={showAll}
          />
          <SpawnPointsEditor
            blockNode={resolved}
            record={record}
            showAll={showAll}
            handlers={blockHandlers}
          />
        </div>
      )}
    </ScenarioBlockSection>
  );
}

interface SpawnPointsEditorProps {
  blockNode: SchemaObjectNode | null;
  record: Record<string, unknown>;
  showAll: boolean;
  handlers: ScenarioEditorHandlers;
}

function SpawnPointsEditor({ blockNode, record, showAll, handlers }: SpawnPointsEditorProps) {
  const { t } = useTranslation();
  const points = Array.isArray(record.spawnPoints) ? record.spawnPoints : [];
  const keys = useStableArrayKeys(SPAWN_POINTS_KEY, points);
  const spawnNode = blockNode?.fields.spawnPoints;
  const itemObject = resolveObjectNode(
    spawnNode?.kind === 'array' ? spawnNode.items : undefined,
    handlers.registry,
  );
  const query = handlers.searchQuery.trim();
  const sectionOpen =
    query !== '' ||
    showAll ||
    handlers.defaultExpandDepth === undefined ||
    handlers.defaultExpandDepth >= SCENARIO_BLOCK_DEPTH;

  const addPoint = () => {
    handlers.onSetValue(SPAWN_POINTS_PATH, [...points, defaultSpawnPoint(points.length + 1)]);
  };

  return (
    <div data-testid="scenario-spawn-points" className="space-y-1">
      <div className="text-[10px] uppercase tracking-wider text-fg-muted">spawnPoints</div>
      {points.length === 0 && (
        <div className="text-[10px] text-fg-disabled">{t('scenario.editor.emptyArray')}</div>
      )}
      {points.map((point, index) => (
        <SpawnPointItem
          key={keys[index] ?? `${SPAWN_POINTS_KEY}-${index}`}
          point={point}
          index={index}
          itemObject={itemObject}
          open={sectionOpen}
          showAll={showAll}
          handlers={handlers}
        />
      ))}
      <button
        type="button"
        data-testid={`scenario-array-add-${SPAWN_POINTS_KEY}`}
        aria-label={t('scenario.editor.addItem', { path: SPAWN_POINTS_KEY })}
        onClick={addPoint}
        className="flex items-center gap-1 rounded bg-surface-hover px-2 py-0.5 text-[10px] text-fg hover:bg-surface-active"
      >
        <FaPlus className="size-2.5" aria-hidden="true" />
        {t('scenario.editor.add')} spawnPoint
      </button>
    </div>
  );
}

interface SpawnPointItemProps {
  point: unknown;
  index: number;
  itemObject: SchemaObjectNode | null;
  open: boolean;
  showAll: boolean;
  handlers: ScenarioEditorHandlers;
}

function SpawnPointItem({
  point,
  index,
  itemObject,
  open,
  showAll,
  handlers,
}: SpawnPointItemProps) {
  const { t } = useTranslation();
  const pointRecord = isRecord(point) ? point : {};
  const name =
    typeof pointRecord.name === 'string' && pointRecord.name.trim() !== ''
      ? pointRecord.name
      : `#${index + 1}`;
  const itemPath = [...SPAWN_POINTS_PATH, index];
  return (
    <details
      open={open}
      data-testid={`scenario-spawn-point-${index}`}
      className="group rounded border border-border-subtle bg-surface-hover"
    >
      <summary className="flex cursor-pointer select-none items-center gap-1 px-1.5 py-1 text-[10px] text-fg-secondary">
        <FaChevronRight
          className="size-2.5 shrink-0 transition-transform group-open:rotate-90"
          aria-hidden="true"
        />
        <span className="min-w-0 flex-1 truncate">{name}</span>
        <button
          type="button"
          aria-label={t('scenario.editor.removeItem', { index: index + 1 })}
          data-testid={`scenario-array-remove-${SPAWN_POINTS_KEY}-${index}`}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            handlers.onDeleteValue(itemPath);
          }}
          className="rounded p-0.5 text-fg-muted hover:bg-danger/15 hover:text-danger"
        >
          <FaTrash className="size-2.5" aria-hidden="true" />
        </button>
      </summary>
      <div className="border-t border-border-subtle p-1.5">
        {itemObject ? (
          <ScenarioFieldList
            fields={itemObject.fields}
            value={pointRecord}
            path={itemPath}
            depth={SCENARIO_BLOCK_DEPTH + 2}
            handlers={handlers}
            showAll={showAll}
          />
        ) : (
          <div className="text-[10px] text-danger">{t('scenario.editor.unresolvedNode')}</div>
        )}
      </div>
    </details>
  );
}
