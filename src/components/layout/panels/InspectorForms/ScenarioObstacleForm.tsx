import { useCallback } from 'react';
import { FaTrash } from 'react-icons/fa6';
import { useTranslation, type TranslationKey } from '@/i18n';
import { useScenarioStore } from '@/store/scenarioStore';
import type { ObstacleKind, ScenarioObstacle, WorldPoint } from '@/types/scenario';
import { Section, NumRow, SelectRow, ReadRow, type SelectRowOption } from './scenarioFormRows';
import { TrajectoryEditor } from './scenarioPointEditors';
import { EventsEditor } from './scenarioEventsEditor';

const KIND_OPTIONS: ReadonlyArray<{ value: ObstacleKind; labelKey: TranslationKey }> = [
  { value: 'vehicle', labelKey: 'scenario.obstacleKind.vehicle' },
  { value: 'bicycle', labelKey: 'scenario.obstacleKind.bicycle' },
  { value: 'pedestrian', labelKey: 'scenario.obstacleKind.pedestrian' },
  { value: 'staticObstacle', labelKey: 'scenario.obstacleKind.staticObstacle' },
  { value: 'unknown', labelKey: 'scenario.obstacleKind.unknown' },
];

/**
 * 场景障碍物属性表单。直接读写 scenarioStore（含 zundo undo），
 * 不走 react-hook-form —— 字段少且无校验需求，受控输入更直接。
 */
export function ScenarioObstacleForm({ obstacle }: { obstacle: ScenarioObstacle }) {
  const { t } = useTranslation();
  const updateObstacle = useScenarioStore((s) => s.updateObstacle);
  const updateObstaclePosition = useScenarioStore((s) => s.updateObstaclePosition);
  const removeObstacle = useScenarioStore((s) => s.removeObstacle);

  const patchPos = useCallback(
    (key: keyof WorldPoint, value: number) => {
      updateObstaclePosition(obstacle.uid, { ...obstacle.position, [key]: value });
    },
    [obstacle.position, obstacle.uid, updateObstaclePosition],
  );

  const patchDim = useCallback(
    (key: 'length' | 'width' | 'height', value: number) => {
      updateObstacle(obstacle.uid, {
        dimensions: { ...obstacle.dimensions, [key]: value },
      });
    },
    [obstacle.dimensions, obstacle.uid, updateObstacle],
  );

  const kindOptions: SelectRowOption[] = KIND_OPTIONS.map(({ value, labelKey }) => ({
    value,
    label: t(labelKey),
  }));

  return (
    <div className="text-xs text-zinc-300">
      <Section title={t('scenario.section.identity')}>
        <ReadRow label={t('common.name')} value={obstacle.name} />
        <SelectRow
          label={t('common.type')}
          value={obstacle.kind}
          options={kindOptions}
          onChange={(v) => updateObstacle(obstacle.uid, { kind: v as ObstacleKind })}
        />
        <ReadRow label={t('scenario.field.apolloId')} value={obstacle.apolloId} />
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

      <Section title={t('scenario.section.trajectoryVertices')}>
        <TrajectoryEditor obstacle={obstacle} />
      </Section>

      <Section title={t('scenario.section.dynamicEvents')}>
        <EventsEditor obstacle={obstacle} />
      </Section>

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
