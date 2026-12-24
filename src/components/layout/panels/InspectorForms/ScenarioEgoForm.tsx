import { useState } from 'react';
import { useTranslation } from '@/i18n';
import { useMapStore } from '@/store/mapStore';
import { useScenarioStore } from '@/store/scenarioStore';
import { planEgoRoute } from '@/io/scenario/planEgoRoute';
import type { ScenarioEgo, WorldPoint } from '@/types/scenario';
import { Section, NumRow } from './scenarioFormRows';
import { WaypointEditor } from './scenarioPointEditors';

/** 主车（ego）属性表单。读写 scenarioStore（含 undo）。 */
export function ScenarioEgoForm({ ego }: { ego: ScenarioEgo }) {
  const { t } = useTranslation();
  const setEgoPoint = useScenarioStore((s) => s.setEgoPoint);
  const updateEgo = useScenarioStore((s) => s.updateEgo);
  const setEgoWaypoints = useScenarioStore((s) => s.setEgoWaypoints);
  const [planKind, setPlanKind] = useState<'lanes' | 'straight' | null>(null);

  const handlePlanRoute = () => {
    const plan = planEgoRoute(useMapStore.getState().entities, ego.start, ego.end);
    setEgoWaypoints(plan.waypoints);
    setPlanKind(plan.kind);
  };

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
        <button
          type="button"
          onClick={handlePlanRoute}
          className="mb-1 w-full rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-1 text-[11px] text-cyan-200 hover:bg-cyan-500/20"
        >
          {t('scenario.points.planRoute')}
        </button>
        {planKind && (
          <div role="status" className="mb-1 text-[10px] text-zinc-400">
            {planKind === 'lanes'
              ? t('scenario.points.routePlanned')
              : t('scenario.points.routeStraight')}
          </div>
        )}
        <WaypointEditor ego={ego} />
      </Section>
    </div>
  );
}
