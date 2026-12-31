import { useState } from 'react';
import { useTranslation } from '@/i18n';
import { useMapStore } from '@/stores/mapStore';
import { useScenarioStore } from '@/stores/scenarioStore';
import { useSafeProjection } from '@/features/scenario/hooks/useSafeProjection';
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
  const projString = useScenarioStore((s) => s.projString);
  const proj = useSafeProjection(projString);
  const [planKind, setPlanKind] = useState<'lanes' | 'straight' | null>(null);

  const liveEgo = () => useScenarioStore.getState().current?.doc.ego ?? ego;

  const handlePlanRoute = () => {
    const live = liveEgo();
    const { start, end } = live;
    if (!start || !end) return;
    const plan = planEgoRoute(useMapStore.getState().entities, start, end, live.waypoints, proj);
    const nodes =
      plan.kind === 'lanes'
        ? [
            { x: start.x, y: start.y },
            ...plan.waypoints.filter(
              (p) =>
                Math.hypot(p.x - start.x, p.y - start.y) > 1e-3 &&
                Math.hypot(p.x - end.x, p.y - end.y) > 1e-3,
            ),
            { x: end.x, y: end.y },
          ]
        : [];
    setEgoWaypoints(nodes);
    setPlanKind(plan.kind);
  };
  const patchPoint = (role: 'start' | 'end', key: keyof WorldPoint, value: number | undefined) => {
    const current = liveEgo();
    const origin = (role === 'start' ? current.start : current.end) ?? { x: 0, y: 0 };
    const next: WorldPoint = { ...origin };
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
    const anchor = current.end ?? current.start ?? { x: 0, y: 0 };
    const next: WorldPoint = {
      ...(current.parkingPoint ?? { x: anchor.x, y: anchor.y }),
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
          value={ego.start?.x ?? 0}
          onChange={(v) => patchStart('x', v)}
        />
        <NumRow
          label={t('scenario.field.y')}
          value={ego.start?.y ?? 0}
          onChange={(v) => patchStart('y', v)}
        />
        <NumRow
          label={t('scenario.field.heading')}
          value={ego.start?.h ?? 0}
          step={0.01}
          onChange={(v) => patchStart('h', v)}
        />
        <OptionalNumRow
          label={t('scenario.field.z')}
          value={ego.start?.z}
          onChange={(v) => patchStart('z', v)}
        />
      </Section>

      <Section title={t('scenario.section.end')}>
        <NumRow
          label={t('scenario.field.x')}
          value={ego.end?.x ?? 0}
          onChange={(v) => patchEnd('x', v)}
        />
        <NumRow
          label={t('scenario.field.y')}
          value={ego.end?.y ?? 0}
          onChange={(v) => patchEnd('y', v)}
        />
        <NumRow
          label={t('scenario.field.endHeading')}
          value={ego.end?.h ?? 0}
          step={0.01}
          onChange={(v) => patchEnd('h', v)}
        />
        <OptionalNumRow
          label={t('scenario.field.endZ')}
          value={ego.end?.z}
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
            disabled={!ego.end && !ego.start}
            onClick={() => {
              const anchor = ego.end ?? ego.start;
              if (anchor) updateEgo({ parkingPoint: { x: anchor.x, y: anchor.y } });
            }}
            className="flex items-center gap-1 rounded bg-white/5 px-2 py-1 text-[11px] text-zinc-300 hover:bg-white/10"
          >
            {t('scenario.points.addParkingPoint')}
          </button>
        )}
      </Section>

      <Section title={t('scenario.section.waypoints')}>
        <button
          type="button"
          disabled={!ego.start || !ego.end}
          onClick={handlePlanRoute}
          className="mb-1 w-full rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-1 text-[11px] text-cyan-200 hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-40"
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
