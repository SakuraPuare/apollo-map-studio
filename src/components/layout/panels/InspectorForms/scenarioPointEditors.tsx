import { FaTrash, FaPlus } from 'react-icons/fa6';
import { useTranslation, type TranslateFn } from '@/i18n';
import { useScenarioStore } from '@/store/scenarioStore';
import type { ScenarioObstacle, ScenarioEgo, WorldPoint } from '@/types/scenario';
import { Row, inputCls } from './scenarioFormRows';
import { useStableRowKeys } from './useStableRowKeys';

/**
 * 顶点/航点的逐点编辑（X/Y 受控 + 增删）。轨迹与 ego 航点共用一套行 UI，
 * 各自绑定 scenarioStore 的对应 action（均走 zundo undo）。
 */

type EditablePoint = WorldPoint & { speed?: number };
type ExtraPointField = 'h' | 'v' | 'speed' | 'z';

function pointSignature(point: EditablePoint) {
  return [point.x, point.y, point.z ?? '', point.h ?? '', point.v ?? '', point.speed ?? ''].join(
    '|',
  );
}

function extraFieldMeta(
  field: ExtraPointField,
  index: number,
  t: TranslateFn,
): { aria: string; title: string } {
  if (field === 'h') {
    return {
      aria: t('scenario.points.headingAria', { index: index + 1 }),
      title: t('scenario.points.headingTitle'),
    };
  }
  if (field === 'v') {
    return {
      aria: t('scenario.points.vAria', { index: index + 1 }),
      title: t('scenario.points.vTitle'),
    };
  }
  if (field === 'z') {
    return {
      aria: t('scenario.points.zAria', { index: index + 1 }),
      title: t('scenario.points.zTitle'),
    };
  }
  return {
    aria: t('scenario.points.speedAria', { index: index + 1 }),
    title: t('scenario.points.speedTitle'),
  };
}

function PointRow({
  index,
  point,
  extraFields = [],
  onChange,
  onRemove,
}: {
  index: number;
  point: EditablePoint;
  extraFields?: readonly ExtraPointField[];
  onChange: (key: 'x' | 'y' | ExtraPointField, value: number | undefined) => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Row label={`#${index + 1}`}>
      <div className="flex min-w-0 flex-wrap items-center gap-1">
        <input
          type="number"
          aria-label={t('scenario.points.xAria', { index: index + 1 })}
          value={Number.isFinite(point.x) ? point.x : 0}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (Number.isFinite(v)) onChange('x', v);
          }}
          className={inputCls}
          title={t('scenario.points.xTitle')}
        />
        <input
          type="number"
          aria-label={t('scenario.points.yAria', { index: index + 1 })}
          value={Number.isFinite(point.y) ? point.y : 0}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (Number.isFinite(v)) onChange('y', v);
          }}
          className={inputCls}
          title={t('scenario.points.yTitle')}
        />
        {extraFields.map((field) => {
          const meta = extraFieldMeta(field, index, t);
          const current = point[field];
          return (
            <input
              key={field}
              type="number"
              aria-label={meta.aria}
              step={field === 'h' ? 0.01 : 0.1}
              value={typeof current === 'number' && Number.isFinite(current) ? current : ''}
              onChange={(e) => {
                if (e.target.value === '') {
                  onChange(field, undefined);
                  return;
                }
                const v = Number(e.target.value);
                if (Number.isFinite(v)) onChange(field, v);
              }}
              className={inputCls}
              title={meta.title}
            />
          );
        })}
        <button
          type="button"
          aria-label={t('scenario.points.remove', { index: index + 1 })}
          onClick={onRemove}
          className="shrink-0 rounded p-1 text-red-300/70 hover:bg-red-500/15 hover:text-red-200"
        >
          <FaTrash className="size-2.5" />
        </button>
      </div>
    </Row>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-1 flex items-center gap-1 rounded bg-white/5 px-2 py-1 text-[11px] text-zinc-300 hover:bg-white/10"
    >
      <FaPlus className="size-2.5" />
      {label}
    </button>
  );
}

/** 障碍物轨迹顶点编辑。新增点默认落在末点附近（+5,+5）。 */
export function TrajectoryEditor({ obstacle }: { obstacle: ScenarioObstacle }) {
  const { t } = useTranslation();
  const update = useScenarioStore((s) => s.updateTrajectoryVertex);
  const remove = useScenarioStore((s) => s.removeTrajectoryVertex);
  const add = useScenarioStore((s) => s.addTrajectoryVertex);
  const format = useScenarioStore((s) => s.current?.doc.format);
  const isClassic = obstacle.ref?.kind === 'classic' || format === 'classic';
  const last = obstacle.trajectory[obstacle.trajectory.length - 1];
  const trajectoryRows = useStableRowKeys(
    obstacle.trajectory,
    `${obstacle.uid}-trajectory`,
    pointSignature,
  );

  const fieldsFor = (point: EditablePoint): ExtraPointField[] => {
    const fields: ExtraPointField[] = isClassic ? ['h', 'speed'] : ['h', 'v'];
    for (const field of ['h', 'v', 'speed'] as const) {
      if (point[field] !== undefined && !fields.includes(field)) fields.push(field);
    }
    return fields;
  };

  const patchPoint = (
    index: number,
    point: EditablePoint,
    key: 'x' | 'y' | ExtraPointField,
    value: number | undefined,
  ) => {
    const live = useScenarioStore
      .getState()
      .current?.doc.obstacles.find((o) => o.uid === obstacle.uid)?.trajectory[index];
    const next: EditablePoint = { ...(live ?? point) };
    if (value === undefined) {
      Reflect.deleteProperty(next, key);
    } else {
      Reflect.set(next, key, value);
    }
    update(obstacle.uid, index, next);
  };

  return (
    <>
      {trajectoryRows.map(({ item: v, rowKey, index: i }) => (
        <PointRow
          key={rowKey}
          index={i}
          point={v}
          extraFields={fieldsFor(v)}
          onChange={(key, value) => patchPoint(i, v, key, value)}
          onRemove={() => remove(obstacle.uid, i)}
        />
      ))}
      <AddButton
        label={t('scenario.points.addVertex')}
        onClick={() =>
          add(obstacle.uid, {
            x: (last?.x ?? obstacle.position.x) + 5,
            y: (last?.y ?? obstacle.position.y) + 5,
          })
        }
      />
    </>
  );
}

/** ego 途经点编辑。 */
export function WaypointEditor({ ego }: { ego: ScenarioEgo }) {
  const { t } = useTranslation();
  const update = useScenarioStore((s) => s.updateEgoWaypoint);
  const remove = useScenarioStore((s) => s.removeEgoWaypoint);
  const add = useScenarioStore((s) => s.addEgoWaypoint);
  const last = ego.waypoints[ego.waypoints.length - 1];
  const waypointRows = useStableRowKeys(ego.waypoints, 'ego-waypoint', pointSignature);

  return (
    <>
      {waypointRows.map(({ item: w, rowKey, index: i }) => (
        <PointRow
          key={rowKey}
          index={i}
          point={w}
          extraFields={['h', 'z']}
          onChange={(key, value) => {
            const live = useScenarioStore.getState().current?.doc.ego.waypoints[i];
            const next: WorldPoint = { ...(live ?? w) };
            if (key !== 'speed' && key !== 'v') {
              if (value === undefined) Reflect.deleteProperty(next, key);
              else next[key] = value;
            }
            update(i, next);
          }}
          onRemove={() => remove(i)}
        />
      ))}
      <AddButton
        label={t('scenario.points.addWaypoint')}
        onClick={() =>
          add({ x: (last?.x ?? ego.start?.x ?? 0) + 5, y: (last?.y ?? ego.start?.y ?? 0) + 5 })
        }
      />
    </>
  );
}
