import { useCallback } from 'react';
import { FaTrash } from 'react-icons/fa6';
import { useTranslation, type TranslationKey } from '@/i18n';
import { useScenarioStore } from '@/stores/scenarioStore';
import type { ObstacleKind, ScenarioObstacle, TriggerType, WorldPoint } from '@/types/scenario';
import {
  MISC_OBJECT_CATEGORY_VALUES,
  PEDESTRIAN_CATEGORY_VALUES,
  VEHICLE_CATEGORY_VALUES,
} from '@/io/scenario/schema/oscEntities';
import {
  Section,
  NumRow,
  SelectRow,
  ReadRow,
  TextRow,
  type SelectRowOption,
} from './scenarioFormRows';
import { TrajectoryEditor } from './scenarioPointEditors';
import { EventsEditor } from './scenarioEventsEditor';

const KIND_LABELS: Record<ObstacleKind, TranslationKey> = {
  vehicle: 'scenario.obstacleKind.vehicle',
  bicycle: 'scenario.obstacleKind.bicycle',
  pedestrian: 'scenario.obstacleKind.pedestrian',
  staticObstacle: 'scenario.obstacleKind.staticObstacle',
  miscObject: 'scenario.obstacleKind.miscObject',
  unknown: 'scenario.obstacleKind.unknown',
};
/** openscenario 可表达的 kind（miscObject 是独立 holder；unknown 无 OS holder，不给选）。 */
const OS_KINDS: readonly ObstacleKind[] = [
  'vehicle',
  'bicycle',
  'pedestrian',
  'staticObstacle',
  'miscObject',
];
/** classic agent.type 可表达的 kind（无 miscObject）。 */
const CLASSIC_KINDS: readonly ObstacleKind[] = [
  'vehicle',
  'bicycle',
  'pedestrian',
  'staticObstacle',
  'unknown',
];

/** 该 kind 在 OS 下的原始类别枚举（classic / staticObstacle / unknown 无类别）。 */
function categoryValuesFor(kind: ObstacleKind): readonly string[] {
  if (kind === 'vehicle' || kind === 'bicycle') return VEHICLE_CATEGORY_VALUES;
  if (kind === 'pedestrian') return PEDESTRIAN_CATEGORY_VALUES;
  if (kind === 'miscObject') return MISC_OBJECT_CATEGORY_VALUES;
  return [];
}

/** 无 category 时的展示默认值（与 serializer 的缺省一致；不写回 raw，除非用户改选）。 */
function defaultCategoryFor(kind: ObstacleKind): string | undefined {
  if (kind === 'vehicle') return 'car';
  if (kind === 'bicycle') return 'bicycle';
  if (kind === 'pedestrian') return 'pedestrian';
  if (kind === 'miscObject') return 'none';
  return undefined;
}
const OBSTACLE_TRIGGERS: ReadonlyArray<{ value: TriggerType; labelKey: TranslationKey }> = [
  { value: 'TIME', labelKey: 'scenario.triggerType.TIME' },
  { value: 'DISTANCE', labelKey: 'scenario.triggerType.DISTANCE' },
  { value: 'NA', labelKey: 'scenario.triggerType.NA' },
];

function currentObstacle(uid: string, fallback: ScenarioObstacle): ScenarioObstacle {
  return useScenarioStore.getState().current?.doc.obstacles.find((o) => o.uid === uid) ?? fallback;
}

/**
 * 场景障碍物属性表单。直接读写 scenarioStore（含 zundo undo），
 * 不走 react-hook-form —— 字段少且无校验需求，受控输入更直接。
 */
export function ScenarioObstacleForm({ obstacle }: { obstacle: ScenarioObstacle }) {
  const { t } = useTranslation();
  const updateObstacle = useScenarioStore((s) => s.updateObstacle);
  const updateObstaclePosition = useScenarioStore((s) => s.updateObstaclePosition);
  const removeObstacle = useScenarioStore((s) => s.removeObstacle);
  const format = useScenarioStore((s) => s.current?.doc.format);
  const isClassic = format === 'classic' || obstacle.ref?.kind === 'classic';

  const patchPos = useCallback(
    (key: keyof WorldPoint, value: number) => {
      const current = currentObstacle(obstacle.uid, obstacle);
      updateObstaclePosition(obstacle.uid, { ...current.position, [key]: value });
    },
    [obstacle, updateObstaclePosition],
  );

  const patchDim = useCallback(
    (key: 'length' | 'width' | 'height', value: number) => {
      const current = currentObstacle(obstacle.uid, obstacle);
      updateObstacle(obstacle.uid, {
        dimensions: { ...current.dimensions, [key]: value },
      });
    },
    [obstacle, updateObstacle],
  );

  const baseKinds = isClassic ? CLASSIC_KINDS : OS_KINDS;
  const kindValues = baseKinds.includes(obstacle.kind) ? baseKinds : [...baseKinds, obstacle.kind];
  const kindOptions: SelectRowOption[] = kindValues.map((value) => ({
    value,
    label: t(KIND_LABELS[value]),
  }));
  const categoryValues = isClassic ? [] : categoryValuesFor(obstacle.kind);
  const categoryOptions: SelectRowOption[] = categoryValues.map((value) => ({
    value,
    label: value,
  }));
  if (obstacle.category && !categoryValues.includes(obstacle.category)) {
    categoryOptions.push({ value: obstacle.category, label: obstacle.category });
  }
  const triggerOptions: SelectRowOption[] = OBSTACLE_TRIGGERS.map(({ value, labelKey }) => ({
    value,
    label: t(labelKey),
  }));

  return (
    <div className="min-w-0 text-xs text-zinc-300">
      <Section title={t('scenario.section.identity')}>
        {isClassic ? (
          <ReadRow label={t('common.name')} value={obstacle.name} />
        ) : (
          <TextRow
            label={t('common.name')}
            value={obstacle.name}
            onChange={(v) => updateObstacle(obstacle.uid, { name: v })}
          />
        )}
        <SelectRow
          label={t('common.type')}
          value={obstacle.kind}
          options={kindOptions}
          onChange={(v) => updateObstacle(obstacle.uid, { kind: v as ObstacleKind })}
        />
        {categoryOptions.length > 0 && (
          <SelectRow
            label={t('scenario.field.category')}
            value={obstacle.category ?? defaultCategoryFor(obstacle.kind) ?? ''}
            options={categoryOptions}
            onChange={(v) => updateObstacle(obstacle.uid, { category: v })}
          />
        )}
        <NumRow
          label={t('scenario.field.apolloId')}
          value={obstacle.apolloId}
          step={1}
          onChange={(v) => updateObstacle(obstacle.uid, { apolloId: Math.trunc(v) })}
        />
      </Section>

      <Section title={t('scenario.section.position')}>
        <NumRow
          label={t('scenario.field.x')}
          value={obstacle.position.x}
          onChange={(v) => patchPos('x', v)}
        />
        <NumRow
          label={t('scenario.field.y')}
          value={obstacle.position.y}
          onChange={(v) => patchPos('y', v)}
        />
        <NumRow
          label={t('scenario.field.heading')}
          value={obstacle.position.h ?? 0}
          step={0.01}
          onChange={(v) => patchPos('h', v)}
        />
      </Section>

      <Section title={t('scenario.section.dimensions')}>
        <NumRow
          label={t('scenario.field.length')}
          value={obstacle.dimensions.length}
          onChange={(v) => patchDim('length', v)}
        />
        <NumRow
          label={t('scenario.field.width')}
          value={obstacle.dimensions.width}
          onChange={(v) => patchDim('width', v)}
        />
        <NumRow
          label={t('scenario.field.height')}
          value={obstacle.dimensions.height}
          onChange={(v) => patchDim('height', v)}
        />
      </Section>

      <Section title={t('scenario.section.movement')}>
        <NumRow
          label={t('scenario.field.initialSpeed')}
          value={obstacle.initialSpeed}
          step={0.1}
          onChange={(v) => updateObstacle(obstacle.uid, { initialSpeed: v })}
        />
        <ReadRow
          label={t('scenario.field.moving')}
          value={obstacle.moving ? t('common.yes') : t('common.no')}
        />
      </Section>

      {isClassic && (
        <Section title={t('scenario.section.trigger')}>
          <SelectRow
            label={t('scenario.field.trigger')}
            value={obstacle.triggerType}
            options={triggerOptions}
            onChange={(v) => {
              const triggerType = v as TriggerType;
              updateObstacle(
                obstacle.uid,
                triggerType === 'NA' ? { triggerType, triggerValue: undefined } : { triggerType },
              );
            }}
          />
          {obstacle.triggerType !== 'NA' && (
            <NumRow
              label={t('scenario.field.triggerValue')}
              value={obstacle.triggerValue ?? 0}
              onChange={(v) => updateObstacle(obstacle.uid, { triggerValue: v })}
            />
          )}
        </Section>
      )}

      <Section title={t('scenario.section.trajectoryVertices')}>
        <TrajectoryEditor obstacle={obstacle} />
      </Section>

      {!isClassic && (
        <Section title={t('scenario.section.dynamicEvents')}>
          <EventsEditor obstacle={obstacle} />
        </Section>
      )}

      <button
        type="button"
        onClick={() => removeObstacle(obstacle.uid)}
        className="m-3 flex items-center gap-1.5 rounded bg-red-500/15 px-2 py-1 text-[11px] text-red-300 hover:bg-red-500/25"
      >
        <FaTrash className="size-3" />
        {t('scenario.obstacle.delete')}
      </button>
    </div>
  );
}
