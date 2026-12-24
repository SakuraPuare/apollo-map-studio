import { useState } from 'react';
import { useTranslation } from '@/i18n';
import { useMapStore } from '@/store/mapStore';
import { useScenarioStore } from '@/store/scenarioStore';
import { planEgoRoute } from '@/io/scenario/planEgoRoute';
import type { ScenarioEgo, WorldPoint } from '@/types/scenario';
import { Section, NumRow, OptionalNumRow } from './scenarioFormRows';
import { WaypointEditor } from './scenarioPointEditors';

/** 主车（ego）属性表单。读写 scenarioStore（含 undo）。 */
export function ScenarioEgoForm({ ego }: { ego: ScenarioEgo }) {
  const { t } = useTranslation();
  const setEgoPoint = useScenarioStore((s) => s.setEgoPoint);
  const updateEgo = useScenarioStore((s) => s.updateEgo);
  const setEgoWaypoints = useScenarioStore((s) => s.setEgoWaypoints);
  const [planKind, setPlanKind] = useState<'lanes' | 'straight' | null>(null);

  const liveEgo = () => useScenarioStore.getState().current?.doc.ego ?? ego;

  const handlePlanRoute = () => {
    const live = liveEgo();
    const plan = planEgoRoute(
      useMapStore.getState().entities,
      live.start,
      live.end,
      live.waypoints,
    );
    const nodes =
      plan.kind === 'lanes'
        ? [
            { x: live.start.x, y: live.start.y },
            ...plan.waypoints.filter(
              (p) =>
                Math.hypot(p.x - live.start.x, p.y - live.start.y) > 1e-3 &&
                Math.hypot(p.x - live.end.x, p.y - live.end.y) > 1e-3,
            ),
            { x: live.end.x, y: live.end.y },
          ]
        : [];
    setEgoWaypoints(nodes);
    setPlanKind(plan.kind);
  };
  const patchPoint = (role: 'start' | 'end', key: keyof WorldPoint, value: number | undefined) => {
    const current = liveEgo();
    const next: WorldPoint = { ...(role === 'start' ? current.start : current.end) };
    if (value === undefined) {
      Reflect.deleteProperty(next, key);
    } else {
      Reflect.set(next, key, value);
    }
    setEgoPoint(role, next);
  };
  const patchStart = (key: keyof WorldPoint, value: number | undefined) =>
    patchPoint('start', key, value);
  const patchEnd = (key: keyof WorldPoint, value: number | undefined) =>
    patchPoint('end', key, value);

  const updateParkingPoint = (key: 'x' | 'y' | 'z' | 'h', value: number | undefined) => {
    const current = liveEgo();
    const next: WorldPoint = {
      ...(current.parkingPoint ?? { x: current.end.x, y: current.end.y }),
    };
    if (value === undefined) Reflect.deleteProperty(next, key);
    else next[key] = value;
    updateEgo({ parkingPoint: next });
  };

  return (
    <div className="min-w-0 text-xs text-zinc-300">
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
        <OptionalNumRow
          label={t('scenario.field.z')}
          value={ego.start.z}
          onChange={(v) => patchStart('z', v)}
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
        <NumRow
          label={t('scenario.field.endHeading')}
          value={ego.end.h ?? 0}
          step={0.01}
          onChange={(v) => patchEnd('h', v)}
        />
        <OptionalNumRow
          label={t('scenario.field.endZ')}
          value={ego.end.z}
          onChange={(v) => patchEnd('z', v)}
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

      <Section title={t('scenario.section.parking')}>
        {ego.parkingPoint ? (
          <>
            <NumRow
              label={t('scenario.field.parkingX')}
              value={ego.parkingPoint.x}
              onChange={(v) => updateParkingPoint('x', v)}
            />
            <NumRow
              label={t('scenario.field.parkingY')}
              value={ego.parkingPoint.y}
              onChange={(v) => updateParkingPoint('y', v)}
            />
            <OptionalNumRow
              label={t('scenario.field.parkingHeading')}
              value={ego.parkingPoint.h}
              step={0.01}
              onChange={(v) => updateParkingPoint('h', v)}
            />
            <OptionalNumRow
              label={t('scenario.field.parkingZ')}
              value={ego.parkingPoint.z}
              onChange={(v) => updateParkingPoint('z', v)}
            />
            <button
              type="button"
              aria-label={t('scenario.points.removeParkingPoint')}
              onClick={() => updateEgo({ parkingPoint: undefined })}
              className="mt-1 rounded bg-red-500/15 px-2 py-1 text-[11px] text-red-300 hover:bg-red-500/25"
            >
              {t('scenario.points.removeParkingPoint')}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => updateEgo({ parkingPoint: { x: ego.end.x, y: ego.end.y } })}
            className="flex items-center gap-1 rounded bg-white/5 px-2 py-1 text-[11px] text-zinc-300 hover:bg-white/10"
          >
            {t('scenario.points.addParkingPoint')}
          </button>
        )}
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
