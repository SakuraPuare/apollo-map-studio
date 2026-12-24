import { FaPlus, FaTrash } from 'react-icons/fa6';
import { curvePoints } from '@/core/geometry/primitives';
import { useTranslation } from '@/i18n';
import { useMapStore } from '@/store/mapStore';
import type { LaneEntity } from '@/types/apollo';
import type { GeoPoint, MapEntity } from '@/types/entities';
import {
  addGeometryPoint,
  applyGeometryPoints,
  getGeometryPointsView,
  pointSignature,
  removeGeometryPoint,
  type GeometryPointsView,
} from './geometryPointsModel';
import { Row, inputCls } from './scenarioFormRows';
import { useStableRowKeys } from './useStableRowKeys';

type PointAxis = 'x' | 'y';

interface GeometryPointInputProps {
  index: number;
  axis: PointAxis;
  value: number;
  testIdPrefix: string;
  onChange?: (index: number, axis: PointAxis, value: number) => void;
  readOnly?: boolean;
}

function GeometryPointInput({
  index,
  axis,
  value,
  testIdPrefix,
  onChange,
  readOnly = false,
}: GeometryPointInputProps) {
  const { t } = useTranslation();
  const label =
    axis === 'x'
      ? t('scenario.points.xAria', { index: index + 1 })
      : t('scenario.points.yAria', { index: index + 1 });
  return (
    <input
      type="number"
      step="any"
      readOnly={readOnly}
      data-testid={`${testIdPrefix}-point-${index}-${axis}`}
      aria-label={label}
      title={axis === 'x' ? t('scenario.points.xTitle') : t('scenario.points.yTitle')}
      value={Number.isFinite(value) ? value : 0}
      onChange={(event) => {
        if (readOnly || !onChange) return;
        const next = Number(event.target.value);
        if (Number.isFinite(next)) onChange(index, axis, next);
      }}
      className={inputCls}
    />
  );
}

function GeometryPointRow({
  index,
  point,
  testIdPrefix,
  canRemove,
  onChange,
  onRemove,
}: {
  index: number;
  point: GeoPoint;
  testIdPrefix: string;
  canRemove: boolean;
  onChange: (index: number, axis: PointAxis, value: number) => void;
  onRemove: (index: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <Row label={`#${index + 1}`}>
      <div className="flex min-w-0 items-center gap-1">
        <GeometryPointInput
          index={index}
          axis="x"
          value={point.x}
          testIdPrefix={testIdPrefix}
          onChange={onChange}
        />
        <GeometryPointInput
          index={index}
          axis="y"
          value={point.y}
          testIdPrefix={testIdPrefix}
          onChange={onChange}
        />
        <button
          type="button"
          data-testid={`${testIdPrefix}-remove-point-${index}`}
          aria-label={t('scenario.points.remove', { index: index + 1 })}
          disabled={!canRemove}
          onClick={() => onRemove(index)}
          className="shrink-0 rounded p-1 text-red-300/70 hover:bg-red-500/15 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-30"
        >
          <FaTrash className="size-2.5" />
        </button>
      </div>
    </Row>
  );
}

export interface GeometryPointsEditorProps {
  view: GeometryPointsView;
  testIdPrefix?: string;
  onChangePoint: (index: number, axis: PointAxis, value: number) => void;
  onAddPoint: () => void;
  onRemovePoint: (index: number) => void;
}

/** Collapsible numeric vertex list shared by lane / polygon / line forms. */
export function GeometryPointsEditor({
  view,
  testIdPrefix = 'map-geometry',
  onChangePoint,
  onAddPoint,
  onRemovePoint,
}: GeometryPointsEditorProps) {
  const { t } = useTranslation();
  const rows = useStableRowKeys(view.points, `${testIdPrefix}-points`, pointSignature);
  const canRemove = view.points.length > view.minPoints;
  return (
    <details
      data-testid={`${testIdPrefix}-points`}
      className="min-w-0 border-b border-white/[0.07] px-2 py-2 @min-[240px]:px-3"
    >
      <summary className="flex cursor-pointer select-none items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
        {t('panels.toolbox.metric.points')} ({view.points.length})
      </summary>
      <div className="mt-1 min-w-0">
        {rows.map(({ item: point, rowKey, index }) => (
          <GeometryPointRow
            key={rowKey}
            index={index}
            point={point}
            testIdPrefix={testIdPrefix}
            canRemove={canRemove}
            onChange={onChangePoint}
            onRemove={onRemovePoint}
          />
        ))}
        {view.points.length === 0 && (
          <div className="py-1 text-[10px] italic text-zinc-600">{t('common.none')}</div>
        )}
        <button
          type="button"
          data-testid={`${testIdPrefix}-add-point`}
          onClick={onAddPoint}
          className="mt-1 flex items-center gap-1 rounded bg-white/5 px-2 py-1 text-[11px] text-zinc-300 hover:bg-white/10"
        >
          <FaPlus className="size-2.5" />
          {t('scenario.points.addVertex')}
        </button>
      </div>
    </details>
  );
}

function BoundaryPointRows({
  points,
  testIdPrefix,
}: {
  points: readonly GeoPoint[];
  testIdPrefix: string;
}) {
  return (
    <>
      {points.map((point, index) => (
        <Row key={`${testIdPrefix}-${index}`} label={`#${index + 1}`}>
          <div className="flex min-w-0 items-center gap-1">
            <GeometryPointInput
              index={index}
              axis="x"
              value={point.x}
              testIdPrefix={testIdPrefix}
              readOnly
            />
            <GeometryPointInput
              index={index}
              axis="y"
              value={point.y}
              testIdPrefix={testIdPrefix}
              readOnly
            />
          </div>
        </Row>
      ))}
    </>
  );
}

/** Read-only numeric view of a lane's derived left/right boundary points. */
export function LaneBoundaryPointsSection({ lane }: { lane: LaneEntity }) {
  const { t } = useTranslation();
  const left = curvePoints(lane.leftBoundary.curve);
  const right = curvePoints(lane.rightBoundary.curve);
  return (
    <details
      data-testid="map-geometry-boundary-points"
      className="min-w-0 border-b border-white/[0.07] px-2 py-2 @min-[240px]:px-3"
    >
      <summary className="flex cursor-pointer select-none items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
        {t('inspector.section.boundaries')} ({left.length}/{right.length})
      </summary>
      <div className="mt-1 min-w-0">
        <div className="text-[10px] text-zinc-500">{t('inspector.lane.leftBoundary')}</div>
        <BoundaryPointRows points={left} testIdPrefix="map-geometry-boundary-left" />
        <div className="mt-1 text-[10px] text-zinc-500">{t('inspector.lane.rightBoundary')}</div>
        <BoundaryPointRows points={right} testIdPrefix="map-geometry-boundary-right" />
      </div>
    </details>
  );
}

function readLiveEntity(entity: MapEntity): MapEntity {
  return useMapStore.getState().entities.get(entity.id) ?? entity;
}

/**
 * Store-wired numeric geometry editor for one map entity. Reads the live
 * entity before every commit so consecutive edits to x/y cannot overwrite
 * each other with a stale prop snapshot.
 */
export function MapGeometryPointsEditor({ entity }: { entity: MapEntity }) {
  const updateEntity = useMapStore((s) => s.updateEntity);
  const view = getGeometryPointsView(entity);
  if (!view) return null;

  const commit = (live: MapEntity, nextPoints: GeoPoint[]) => {
    const next = applyGeometryPoints(live, nextPoints);
    if (next !== live) updateEntity(live.id, next);
  };

  const changePoint = (index: number, axis: PointAxis, value: number) => {
    const live = readLiveEntity(entity);
    const liveView = getGeometryPointsView(live);
    if (!liveView || index < 0 || index >= liveView.points.length) return;
    const current = liveView.points[index]!;
    if (current[axis] === value) return;
    const nextPoints = liveView.points.map((point, i) =>
      i === index ? { ...point, [axis]: value } : point,
    );
    commit(live, nextPoints);
  };

  const addPoint = () => {
    const live = readLiveEntity(entity);
    const liveView = getGeometryPointsView(live);
    if (!liveView) return;
    commit(live, addGeometryPoint(liveView));
  };

  const removePoint = (index: number) => {
    const live = readLiveEntity(entity);
    const liveView = getGeometryPointsView(live);
    if (!liveView) return;
    const nextPoints = removeGeometryPoint(liveView.points, index, liveView.minPoints);
    if (nextPoints) commit(live, nextPoints);
  };

  return (
    <>
      <GeometryPointsEditor
        view={view}
        onChangePoint={changePoint}
        onAddPoint={addPoint}
        onRemovePoint={removePoint}
      />
      {entity.entityType === 'lane' && <LaneBoundaryPointsSection lane={entity} />}
    </>
  );
}
