import { useState } from 'react';
import { FaPlus, FaTrash } from 'react-icons/fa6';
import { curvePoints } from '@/core/geometry/primitives';
import { useTranslation, type TranslationKey } from '@/i18n';
import { polylineLengthMeters } from '@/utils/geo';
import { useMapStore } from '@/stores/mapStore';
import type { Curve, LaneEntity, LaneSampleAssociation } from '@/types/apollo';
import type { GeoPoint, MapEntity } from '@/types/entities';
import {
  addGeometryPoint,
  addLaneSample,
  applyGeometryPoints,
  applyLaneBoundaryPoints,
  applyLaneSamples,
  getGeometryPointsView,
  getLaneBoundaryPointsView,
  getLaneSamples,
  pointSignature,
  removeGeometryPoint,
  removeLaneSample,
  type GeometryPointsView,
  type LaneSampleKey,
  type LaneSide,
} from './geometryPointsModel';
import { DraftTextField } from './draftTextField';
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
          className="shrink-0 rounded p-1 text-danger/70 hover:bg-danger/15 hover:text-danger disabled:cursor-not-allowed disabled:opacity-30"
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
  label?: string;
  defaultOpen?: boolean;
  onChangePoint: (index: number, axis: PointAxis, value: number) => void;
  onAddPoint: () => void;
  onRemovePoint: (index: number) => void;
}

/** Collapsible numeric vertex list shared by lane / polygon / line forms. */
export function GeometryPointsEditor({
  view,
  testIdPrefix = 'map-geometry',
  label,
  defaultOpen = false,
  onChangePoint,
  onAddPoint,
  onRemovePoint,
}: GeometryPointsEditorProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(defaultOpen);
  const rows = useStableRowKeys(view.points, `${testIdPrefix}-points`, pointSignature);
  const canRemove = view.points.length > view.minPoints;
  const summaryLabel = label ?? t('panels.toolbox.metric.points');
  return (
    <details
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      data-testid={`${testIdPrefix}-points`}
      className="min-w-0 border-b border-border-subtle px-2 py-2 @min-[240px]:px-3"
    >
      <summary className="flex cursor-pointer select-none items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-fg-muted">
        {summaryLabel} ({view.points.length})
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
          <div className="py-1 text-[10px] italic text-fg-disabled">{t('common.none')}</div>
        )}
        <button
          type="button"
          data-testid={`${testIdPrefix}-add-point`}
          onClick={onAddPoint}
          className="mt-1 flex items-center gap-1 rounded bg-surface-hover px-2 py-1 text-[11px] text-fg hover:bg-surface-active"
        >
          <FaPlus className="size-2.5" />
          {t('scenario.points.addVertex')}
        </button>
      </div>
    </details>
  );
}

export interface CurveListEditorProps {
  curves: readonly Curve[];
  testIdPrefix: string;
  label: string;
  defaultOpen?: boolean;
  onChangeCurvePoints: (curveIndex: number, points: GeoPoint[]) => void;
  onAddCurve: () => void;
  onRemoveCurve: (curveIndex: number) => void;
}

/** Numeric vertex editor for a list of curves (stop lines / speed-bump position). */
export function CurveListEditor({
  curves,
  testIdPrefix,
  label,
  defaultOpen = true,
  onChangeCurvePoints,
  onAddCurve,
  onRemoveCurve,
}: CurveListEditorProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(defaultOpen);
  return (
    <details
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      data-testid={`${testIdPrefix}-list`}
      className="min-w-0 border-b border-border-subtle px-2 py-2 @min-[240px]:px-3"
    >
      <summary className="flex cursor-pointer select-none items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-fg-muted">
        {label} ({curves.length})
      </summary>
      <div className="mt-1 min-w-0">
        {curves.length === 0 && (
          <div className="py-1 text-[10px] italic text-fg-disabled">{t('common.none')}</div>
        )}
        {curves.map((curve, curveIndex) => {
          const points = curvePoints(curve);
          const view: GeometryPointsView = {
            kind: 'line',
            points,
            minPoints: 2,
            closed: false,
            curveCount: curve.segments.length,
          };
          const length = polylineLengthMeters(points);
          return (
            <div
              key={`${testIdPrefix}-curve-${curveIndex}`}
              data-testid={`${testIdPrefix}-curve-${curveIndex}`}
              className="mb-1 min-w-0 rounded border border-border-subtle bg-surface/30"
            >
              <div className="flex items-center gap-2 px-2 pt-1">
                <span className="min-w-0 flex-1 text-[11px] text-fg-secondary tabular-nums">
                  #{curveIndex} · {points.length} · {length.toFixed(1)} m
                </span>
                <button
                  type="button"
                  data-testid={`${testIdPrefix}-remove-curve-${curveIndex}`}
                  onClick={() => onRemoveCurve(curveIndex)}
                  className="shrink-0 text-[10px] text-fg-secondary hover:text-danger"
                >
                  {t('common.remove')}
                </button>
              </div>
              <GeometryPointsEditor
                view={view}
                testIdPrefix={`${testIdPrefix}-${curveIndex}`}
                defaultOpen={defaultOpen}
                onChangePoint={(pointIndex, axis, value) => {
                  if (pointIndex < 0 || pointIndex >= points.length) return;
                  const current = points[pointIndex]!;
                  if (current[axis] === value) return;
                  onChangeCurvePoints(
                    curveIndex,
                    points.map((point, i) =>
                      i === pointIndex ? { ...point, [axis]: value } : point,
                    ),
                  );
                }}
                onAddPoint={() => onChangeCurvePoints(curveIndex, addGeometryPoint(view))}
                onRemovePoint={(pointIndex) => {
                  const next = removeGeometryPoint(points, pointIndex, 2);
                  if (next) onChangeCurvePoints(curveIndex, next);
                }}
              />
            </div>
          );
        })}
        <button
          type="button"
          data-testid={`${testIdPrefix}-add-curve`}
          onClick={onAddCurve}
          className="mt-1 flex items-center gap-1 rounded bg-surface-hover px-2 py-1 text-[11px] text-fg hover:bg-surface-active"
        >
          <FaPlus className="size-2.5" />
          {t('common.add')}
        </button>
      </div>
    </details>
  );
}

function readLiveEntity(entity: MapEntity): MapEntity {
  return useMapStore.getState().entities.get(entity.id) ?? entity;
}

function parseOverlapIdList(raw: string): string[] {
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const token of raw.split(/[\s,]+/)) {
    const id = token.trim();
    if (id === '' || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
  }
  return ids;
}

/**
 * Editable comma/whitespace separated overlapIds list for entities whose
 * overlap references are otherwise only summarized. Commits parsed ids on
 * blur/Enter so typing does not clone the map per keystroke.
 */
export function OverlapIdsField({ entity }: { entity: MapEntity }) {
  const { t } = useTranslation();
  const updateEntity = useMapStore((s) => s.updateEntity);
  const rawOverlapIds = 'overlapIds' in entity ? entity.overlapIds : undefined;
  const overlapIds = Array.isArray(rawOverlapIds)
    ? rawOverlapIds.filter((id): id is string => typeof id === 'string')
    : [];

  return (
    <Row label={t('common.overlaps')}>
      <DraftTextField
        value={overlapIds.join(', ')}
        syncKey={entity.id}
        testId="map-overlap-ids"
        ariaLabel={t('common.overlaps')}
        onCommit={(raw) => {
          const nextIds = parseOverlapIdList(raw);
          if (
            nextIds.length === overlapIds.length &&
            nextIds.every((id, index) => id === overlapIds[index])
          ) {
            return;
          }
          const live = readLiveEntity(entity);
          if (!('overlapIds' in live)) return;
          // Spreading a MapEntity union that has overlapIds keeps the entity type
          // intact except for this known list field; the narrowed property is typed.
          const next: MapEntity = { ...live, overlapIds: nextIds };
          updateEntity(live.id, next);
        }}
      />
    </Row>
  );
}

function readLiveLane(lane: LaneEntity): LaneEntity {
  const live = readLiveEntity(lane);
  return live.entityType === 'lane' ? live : lane;
}

function LaneBoundarySideEditor({ lane, side }: { lane: LaneEntity; side: LaneSide }) {
  const { t } = useTranslation();
  const updateEntity = useMapStore((s) => s.updateEntity);
  const view = getLaneBoundaryPointsView(lane, side);
  const label = t(side === 'left' ? 'inspector.lane.leftBoundary' : 'inspector.lane.rightBoundary');

  const commit = (live: LaneEntity, nextPoints: GeoPoint[]) => {
    const next = applyLaneBoundaryPoints(live, side, nextPoints);
    if (next !== live) updateEntity(live.id, next);
  };

  const changePoint = (index: number, axis: PointAxis, value: number) => {
    const live = readLiveLane(lane);
    const liveView = getLaneBoundaryPointsView(live, side);
    if (index < 0 || index >= liveView.points.length) return;
    const current = liveView.points[index]!;
    if (current[axis] === value) return;
    commit(
      live,
      liveView.points.map((point, i) => (i === index ? { ...point, [axis]: value } : point)),
    );
  };

  const addPoint = () => {
    const live = readLiveLane(lane);
    const liveView = getLaneBoundaryPointsView(live, side);
    commit(live, addGeometryPoint(liveView));
  };

  const removePoint = (index: number) => {
    const live = readLiveLane(lane);
    const liveView = getLaneBoundaryPointsView(live, side);
    const nextPoints = removeGeometryPoint(liveView.points, index, liveView.minPoints);
    if (nextPoints) commit(live, nextPoints);
  };

  return (
    <GeometryPointsEditor
      view={view}
      testIdPrefix={`lane-boundary-${side}`}
      label={label}
      defaultOpen
      onChangePoint={changePoint}
      onAddPoint={addPoint}
      onRemovePoint={removePoint}
    />
  );
}

interface LaneSampleSectionConfig {
  key: LaneSampleKey;
  labelKey: TranslationKey;
  testId: string;
}

const LANE_SAMPLE_SECTIONS: readonly LaneSampleSectionConfig[] = [
  { key: 'leftSamples', labelKey: 'inspector.lane.leftSamples', testId: 'lane-samples-left' },
  { key: 'rightSamples', labelKey: 'inspector.lane.rightSamples', testId: 'lane-samples-right' },
  {
    key: 'leftRoadSamples',
    labelKey: 'inspector.lane.leftRoadSamples',
    testId: 'lane-samples-left-road',
  },
  {
    key: 'rightRoadSamples',
    labelKey: 'inspector.lane.rightRoadSamples',
    testId: 'lane-samples-right-road',
  },
];

function SampleNumberInput({
  index,
  field,
  value,
  testIdPrefix,
  onChange,
}: {
  index: number;
  field: 's' | 'width';
  value: number;
  testIdPrefix: string;
  onChange: (index: number, field: 's' | 'width', value: number) => void;
}) {
  const { t } = useTranslation();
  const label =
    field === 's'
      ? t('inspector.lane.sampleS', { index: index + 1 })
      : t('inspector.lane.sampleWidth', { index: index + 1 });
  return (
    <input
      type="number"
      step="any"
      data-testid={`${testIdPrefix}-${field}-${index}`}
      aria-label={label}
      value={Number.isFinite(value) ? value : 0}
      onChange={(event) => {
        const next = Number(event.target.value);
        if (Number.isFinite(next)) onChange(index, field, next);
      }}
      className={inputCls}
    />
  );
}

function LaneSampleSection({
  lane,
  config,
}: {
  lane: LaneEntity;
  config: LaneSampleSectionConfig;
}) {
  const { t } = useTranslation();
  const updateEntity = useMapStore((s) => s.updateEntity);
  const [open, setOpen] = useState(true);
  const samples = getLaneSamples(lane, config.key);
  const rows = useStableRowKeys(samples, config.testId, (sample) => `${sample.s}|${sample.width}`);

  const commit = (live: LaneEntity, nextSamples: LaneSampleAssociation[]) => {
    const next = applyLaneSamples(live, config.key, nextSamples);
    if (next !== live) updateEntity(live.id, next);
  };

  const changeSample = (index: number, field: 's' | 'width', value: number) => {
    const live = readLiveLane(lane);
    const liveSamples = getLaneSamples(live, config.key);
    const current = liveSamples[index];
    if (!current || current[field] === value) return;
    commit(
      live,
      liveSamples.map((sample, i) => (i === index ? { ...sample, [field]: value } : sample)),
    );
  };

  const addSample = () => {
    const live = readLiveLane(lane);
    commit(live, addLaneSample(getLaneSamples(live, config.key)));
  };

  const removeSample = (index: number) => {
    const live = readLiveLane(lane);
    const next = removeLaneSample(getLaneSamples(live, config.key), index);
    if (next) commit(live, next);
  };

  return (
    <details
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      data-testid={config.testId}
      className="min-w-0 border-b border-border-subtle px-2 py-2 @min-[240px]:px-3"
    >
      <summary className="flex cursor-pointer select-none items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-fg-muted">
        {t(config.labelKey)} ({samples.length})
      </summary>
      <div className="mt-1 min-w-0">
        {rows.map(({ item: sample, rowKey, index }) => (
          <Row key={rowKey} label={`#${index + 1}`}>
            <div className="flex min-w-0 items-center gap-1">
              <SampleNumberInput
                index={index}
                field="s"
                value={sample.s}
                testIdPrefix={config.testId}
                onChange={changeSample}
              />
              <SampleNumberInput
                index={index}
                field="width"
                value={sample.width}
                testIdPrefix={config.testId}
                onChange={changeSample}
              />
              <button
                type="button"
                data-testid={`${config.testId}-remove-${index}`}
                aria-label={t('inspector.lane.removeSample', { index: index + 1 })}
                onClick={() => removeSample(index)}
                className="shrink-0 rounded p-1 text-danger/70 hover:bg-danger/15 hover:text-danger"
              >
                <FaTrash className="size-2.5" />
              </button>
            </div>
          </Row>
        ))}
        {samples.length === 0 && (
          <div className="py-1 text-[10px] italic text-fg-disabled">{t('common.none')}</div>
        )}
        <button
          type="button"
          data-testid={`${config.testId}-add`}
          onClick={addSample}
          className="mt-1 flex items-center gap-1 rounded bg-surface-hover px-2 py-1 text-[11px] text-fg hover:bg-surface-active"
        >
          <FaPlus className="size-2.5" />
          {t('inspector.lane.addSample')}
        </button>
      </div>
    </details>
  );
}

function LaneSamplesEditor({ lane }: { lane: LaneEntity }) {
  return (
    <>
      {LANE_SAMPLE_SECTIONS.map((config) => (
        <LaneSampleSection key={config.key} lane={lane} config={config} />
      ))}
    </>
  );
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
      {entity.entityType === 'lane' && (
        <>
          <LaneBoundarySideEditor lane={entity} side="left" />
          <LaneBoundarySideEditor lane={entity} side="right" />
          <LaneSamplesEditor lane={entity} />
        </>
      )}
    </>
  );
}
