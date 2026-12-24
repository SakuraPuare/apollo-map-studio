import { useTranslation } from '@/i18n';
import { useScenarioStore } from '@/store/scenarioStore';
import type { ScenarioEgo, WorldPoint } from '@/types/scenario';
import { Section, NumRow } from './scenarioFormRows';
import { WaypointEditor } from './scenarioPointEditors';

/** 主车（ego）属性表单。读写 scenarioStore（含 undo）。 */
export function ScenarioEgoForm({ ego }: { ego: ScenarioEgo }) {
  const { t } = useTranslation();
  const setEgoPoint = useScenarioStore((s) => s.setEgoPoint);
  const updateEgo = useScenarioStore((s) => s.updateEgo);

  const patchStart = (key: keyof WorldPoint, value: number) =>
    setEgoPoint('start', { ...ego.start, [key]: value });
  const patchEnd = (key: keyof WorldPoint, value: number) =>
    setEgoPoint('end', { ...ego.end, [key]: value });

  return (
    <div className="text-xs text-zinc-300">
      <Section title={t('scenario.section.start')}>
        <NumRow
          label={t('scenario.field.x')}
          value={ego.start.x}
          onChange={(v) => patchStart('x', v)}
        />
        <NumRow
          label={t('scenario.field.y')}
          value={ego.start.y}
          onChange={(v) => patchStart('y', v)}
        />
        <NumRow
          label={t('scenario.field.heading')}
          value={ego.start.h ?? 0}
          step={0.01}
          onChange={(v) => patchStart('h', v)}
        />
      </Section>

      <Section title={t('scenario.section.end')}>
        <NumRow
          label={t('scenario.field.x')}
          value={ego.end.x}
          onChange={(v) => patchEnd('x', v)}
        />
        <NumRow
          label={t('scenario.field.y')}
          value={ego.end.y}
          onChange={(v) => patchEnd('y', v)}
        />
      </Section>

      <Section title={t('scenario.section.movement')}>
        <NumRow
          label={t('scenario.field.initialSpeed')}
          value={ego.startVelocity ?? 0}
          step={0.1}
          onChange={(v) => updateEgo({ startVelocity: v })}
        />
        <NumRow
          label={t('scenario.field.initialAcceleration')}
          value={ego.startAcceleration ?? 0}
          step={0.1}
          onChange={(v) => updateEgo({ startAcceleration: v })}
        />
      </Section>

      <Section title={t('scenario.section.waypoints')}>
        <WaypointEditor ego={ego} />
      </Section>
    </div>
  );
}
