/**
 * OverlapEntity inspector — editable participants/region overlaps + per-lane
 * is_merge override + regionOverlaps pin controls (GAP-5 Sprint 3).
 *
 * 用户在这里 toggle is_merge 时：
 *   1. 直接修改 entity.objects[i].laneOverlapInfo.isMerge
 *   2. 把 `objects.<i>.laneOverlapInfo.isMerge` 加进 _userOverrides
 *      → 后续 reconcile 不会覆盖这条手工值
 *
 * 钉住 region 多边形：
 *   1. `_userOverrides` 加上 `'regionOverlaps'`
 *   2. 后续 reconcile 不重新计算 region polygon —— 用户当前编辑的多边形保留
 *   3. 钉住时同时锁住所有 ObjectOverlapInfo 的 regionOverlapId 引用
 *      （由 reconcile.mergeOneObject 处理，UI 不需要管）
 */
import { FaPlus, FaTrash } from 'react-icons/fa6';
import { Section, Value } from '@/components/ui/form-fields';
import { useMapStore } from '@/stores/mapStore';
import type { OverlapEntity, ObjectOverlapInfo } from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import { laneIsMergeOverridePath } from '@/core/elements/overlap/overridePaths';
import {
  addOverlapObject,
  addRegionOverlap,
  addRegionPolygon,
  applyLaneMergeOverride,
  changeOverlapObjectType,
  describeObject,
  overlapObjectTypeOptions,
  pinRegionOverlaps,
  releaseLaneMergeOverride,
  releaseRegionOverlaps,
  removeOverlapObject,
  removeRegionOverlap,
  removeRegionPolygon,
  shortId,
  updateCrosswalkRegionId,
  updateLaneOverlapRegionId,
  updateLaneOverlapS,
  updateOverlapObjectId,
  updateRegionOverlapId,
  updateRegionPolygonPoints,
  type OverlapObjectType,
} from './overlapModel';
import { REGION_OVERLAPS_OVERRIDE_PATH } from './overlapOverrides';
import { EntityIdField } from './entityIdField';
import { DraftTextField } from './draftTextField';
import { GeometryPointsEditor } from './geometryPointsEditor';
import {
  addGeometryPoint,
  openPolygonPoints,
  removeGeometryPoint,
  type GeometryPointsView,
} from './geometryPointsModel';
import { Row, inputCls } from './scenarioFormRows';
import { useTranslation } from '@/i18n';

function readLiveOverlap(entity: OverlapEntity): OverlapEntity {
  const live = useMapStore.getState().entities.get(entity.id);
  return live?.entityType === 'overlap' ? live : entity;
}

type OverlapMutate = (mapper: (live: OverlapEntity) => OverlapEntity) => void;

export function OverlapForm({ entity }: { entity: OverlapEntity }) {
  const { t } = useTranslation();
  const updateEntity = useMapStore((s) => s.updateEntity);

  const mutate: OverlapMutate = (mapper) => {
    const live = readLiveOverlap(entity);
    const next = mapper(live);
    if (next !== live) updateEntity(live.id, next);
  };

  const overridePathFor = laneIsMergeOverridePath;
  const isPinned = (i: number) => (entity._userOverrides ?? []).includes(overridePathFor(i));

  const onMergeChange = (i: number, next: boolean) => {
    mutate((live) => applyLaneMergeOverride(live, i, next));
  };

  const onUnpin = (i: number) => {
    mutate((live) => releaseLaneMergeOverride(live, i));
  };

  const laneObjects: { o: Extract<ObjectOverlapInfo, { objectType: 'lane' }>; i: number }[] = [];
  for (let i = 0; i < entity.objects.length; i++) {
    const o = entity.objects[i]!;
    if (o.objectType === 'lane') laneObjects.push({ o, i });
  }
  return (
    <form className="min-w-0">
      <Section title={t('inspector.overlap.title')}>
        <Value label={t('common.id')} value={<EntityIdField entityId={entity.id} />} />
        <Value label={t('inspector.overlap.objects')} value={entity.objects.length || '—'} />
        <Value label={t('inspector.overlap.regions')} value={entity.regionOverlaps.length || '—'} />
      </Section>

      <ParticipantsSection entity={entity} mutate={mutate} />

      <LaneSemanticsSection
        laneObjects={laneObjects}
        isPinned={isPinned}
        onMergeChange={onMergeChange}
        onUnpin={onUnpin}
      />

      {entity.regionOverlaps.length > 0 && (
        <RegionOverlapsSection
          entity={entity}
          onPin={() => mutate(pinRegionOverlaps)}
          onUnpin={() => mutate(releaseRegionOverlaps)}
          mutate={mutate}
        />
      )}
    </form>
  );
}

function OverlapObjectRow({
  object,
  entityId,
  index,
  mutate,
}: {
  object: ObjectOverlapInfo;
  entityId: string;
  index: number;
  mutate: OverlapMutate;
}) {
  const { t } = useTranslation();
  return (
    <div
      data-testid={`overlap-object-${index}`}
      className="mb-1 min-w-0 rounded border border-border-subtle bg-surface/30 p-1.5"
    >
      <div className="flex min-w-0 items-center gap-1">
        <span className="w-5 shrink-0 text-[11px] text-fg-muted">#{index}</span>
        <select
          data-testid={`overlap-object-${index}-type`}
          value={object.objectType}
          onChange={(event) => {
            const nextType = event.target.value as OverlapObjectType;
            mutate((live) => changeOverlapObjectType(live, index, nextType));
          }}
          className="min-w-0 flex-1 rounded border border-border bg-surface-hover px-1 py-0.5 text-[10px] text-fg"
        >
          {overlapObjectTypeOptions.map((type) => (
            <option key={type} value={type} className="bg-surface">
              {type}
            </option>
          ))}
        </select>
        <button
          type="button"
          data-testid={`overlap-object-${index}-remove`}
          onClick={() => mutate((live) => removeOverlapObject(live, index))}
          aria-label={t('inspector.overlap.removeObject')}
          className="shrink-0 rounded p-1 text-danger/70 hover:bg-danger/15 hover:text-danger"
        >
          <FaTrash className="size-2.5" />
        </button>
      </div>
      <div className="mt-1 truncate text-[10px] text-fg-muted" title={describeObject(object)}>
        {describeObject(object)}
      </div>
      <Row label={t('inspector.overlap.objectId')}>
        <DraftTextField
          ariaLabel={t('inspector.overlap.objectId')}
          testId={`overlap-object-${index}-id`}
          syncKey={`${entityId}:${index}:object`}
          value={object.objectId}
          onCommit={(objectId) => mutate((live) => updateOverlapObjectId(live, index, objectId))}
        />
      </Row>
      {object.objectType === 'lane' && (
        <>
          <Row label={t('inspector.overlap.startS')}>
            <input
              type="number"
              step="any"
              aria-label={t('inspector.overlap.startS')}
              data-testid={`overlap-object-${index}-start-s`}
              value={object.laneOverlapInfo.startS ?? ''}
              onChange={(event) => {
                const raw = event.target.value.trim();
                const next = raw === '' ? undefined : Number(raw);
                if (raw !== '' && !Number.isFinite(next)) return;
                mutate((live) => updateLaneOverlapS(live, index, 'startS', next));
              }}
              className={inputCls}
            />
          </Row>
          <Row label={t('inspector.overlap.endS')}>
            <input
              type="number"
              step="any"
              aria-label={t('inspector.overlap.endS')}
              data-testid={`overlap-object-${index}-end-s`}
              value={object.laneOverlapInfo.endS ?? ''}
              onChange={(event) => {
                const raw = event.target.value.trim();
                const next = raw === '' ? undefined : Number(raw);
                if (raw !== '' && !Number.isFinite(next)) return;
                mutate((live) => updateLaneOverlapS(live, index, 'endS', next));
              }}
              className={inputCls}
            />
          </Row>
          <Row label={t('inspector.overlap.isMerge')}>
            <label className="flex items-center gap-1 text-[11px] text-fg">
              <input
                type="checkbox"
                data-testid={`overlap-object-${index}-is-merge`}
                checked={!!object.laneOverlapInfo.isMerge}
                onChange={(event) =>
                  mutate((live) => applyLaneMergeOverride(live, index, event.target.checked))
                }
              />
              <span>
                {object.laneOverlapInfo.isMerge
                  ? t('inspector.overlap.merge')
                  : t('inspector.overlap.noMerge')}
              </span>
            </label>
          </Row>
          <Row label={t('inspector.overlap.regionOverlapId')}>
            <DraftTextField
              ariaLabel={t('inspector.overlap.regionOverlapId')}
              testId={`overlap-object-${index}-region-overlap-id`}
              syncKey={`${entityId}:${index}:lane-region`}
              value={object.laneOverlapInfo.regionOverlapId ?? ''}
              onCommit={(raw) => mutate((live) => updateLaneOverlapRegionId(live, index, raw))}
            />
          </Row>
        </>
      )}
      {object.objectType === 'crosswalk' && (
        <Row label={t('inspector.overlap.regionOverlapId')}>
          <DraftTextField
            ariaLabel={t('inspector.overlap.regionOverlapId')}
            testId={`overlap-object-${index}-region-overlap-id`}
            syncKey={`${entityId}:${index}:crosswalk-region`}
            value={object.regionOverlapId ?? ''}
            onCommit={(raw) => mutate((live) => updateCrosswalkRegionId(live, index, raw))}
          />
        </Row>
      )}
    </div>
  );
}

function ParticipantsSection({ entity, mutate }: { entity: OverlapEntity; mutate: OverlapMutate }) {
  const { t } = useTranslation();
  return (
    <Section title={t('inspector.overlap.participants')}>
      {entity.objects.length === 0 && (
        <div className="py-1 text-[10px] text-fg-disabled italic">
          {t('inspector.overlap.noObjects')}
        </div>
      )}
      {entity.objects.map((o, i) => (
        <OverlapObjectRow key={i} object={o} entityId={entity.id} index={i} mutate={mutate} />
      ))}
      <button
        type="button"
        data-testid="overlap-add-object"
        onClick={() => mutate(addOverlapObject)}
        className="mt-1 flex items-center gap-1 rounded bg-surface-hover px-2 py-1 text-[10px] text-fg hover:bg-surface-active"
      >
        <FaPlus className="size-2.5" />
        {t('inspector.overlap.addObject')}
      </button>
    </Section>
  );
}

interface LaneSemanticsSectionProps {
  laneObjects: { o: Extract<ObjectOverlapInfo, { objectType: 'lane' }>; i: number }[];
  isPinned: (i: number) => boolean;
  onMergeChange: (i: number, next: boolean) => void;
  onUnpin: (i: number) => void;
}

function LaneSemanticsSection({
  laneObjects,
  isPinned,
  onMergeChange,
  onUnpin,
}: LaneSemanticsSectionProps) {
  const { t } = useTranslation();
  if (laneObjects.length < 2) return null;

  return (
    <Section title={t('inspector.overlap.laneSemantics')}>
      {laneObjects.map(({ o, i }) => (
        <div
          key={`merge-${o.objectId}`}
          className="flex items-center gap-2 py-1 @max-[220px]:flex-wrap"
        >
          <span className="min-w-0 w-20 shrink-0 text-[11px] text-fg-muted @min-[240px]:w-24">
            {t('inspector.overlap.laneMergeLabel', { index: i })}
          </span>
          <label className="flex items-center gap-1 text-[11px] text-fg cursor-pointer">
            <input
              type="checkbox"
              checked={!!o.laneOverlapInfo.isMerge}
              onChange={(e) => onMergeChange(i, e.target.checked)}
              className="cursor-pointer"
            />
            <span>
              {o.laneOverlapInfo.isMerge
                ? t('inspector.overlap.merge')
                : t('inspector.overlap.noMerge')}
            </span>
          </label>
          {isPinned(i) ? (
            <button
              type="button"
              onClick={() => onUnpin(i)}
              className="text-[10px] text-primary hover:text-danger px-1.5 py-0.5 rounded border border-primary/20 hover:border-danger/40"
              title={t('inspector.overlap.releasePinLaneTitle')}
            >
              {t('inspector.overlap.pinnedRelease')}
            </button>
          ) : (
            <span className="text-[10px] text-fg-disabled italic">
              {t('inspector.overlap.auto')}
            </span>
          )}
        </div>
      ))}
    </Section>
  );
}

function RegionPolygonEditor({
  regionIndex,
  polygonIndex,
  points,
  mutate,
}: {
  regionIndex: number;
  polygonIndex: number;
  points: readonly GeoPoint[];
  mutate: OverlapMutate;
}) {
  const { t } = useTranslation();
  const first = points[0];
  const last = points[points.length - 1];
  const closed =
    points.length > 1 &&
    first !== undefined &&
    last !== undefined &&
    first.x === last.x &&
    first.y === last.y;
  const distinct = openPolygonPoints(points);
  const view: GeometryPointsView = {
    kind: 'polygon',
    points: distinct,
    minPoints: 3,
    closed,
    curveCount: 0,
  };
  const prefix = `overlap-region-${regionIndex}-polygon-${polygonIndex}`;
  return (
    <div
      data-testid={prefix}
      className="mb-1 min-w-0 rounded border border-border-subtle bg-surface/30"
    >
      <div className="flex items-center gap-2 px-2 pt-1">
        <span className="min-w-0 flex-1 text-[10px] text-fg-muted">
          {t('inspector.overlap.polygonLabel', { index: polygonIndex + 1 })}
        </span>
        <button
          type="button"
          data-testid={`${prefix}-remove`}
          onClick={() => mutate((live) => removeRegionPolygon(live, regionIndex, polygonIndex))}
          aria-label={t('inspector.overlap.removePolygon')}
          className="shrink-0 rounded p-1 text-danger/70 hover:bg-danger/15 hover:text-danger"
        >
          <FaTrash className="size-2.5" />
        </button>
      </div>
      <GeometryPointsEditor
        view={view}
        testIdPrefix={prefix}
        defaultOpen
        onChangePoint={(pointIndex, axis, value) => {
          if (pointIndex < 0 || pointIndex >= distinct.length) return;
          if (distinct[pointIndex]![axis] === value) return;
          mutate((live) =>
            updateRegionPolygonPoints(
              live,
              regionIndex,
              polygonIndex,
              distinct.map((point, i) => (i === pointIndex ? { ...point, [axis]: value } : point)),
            ),
          );
        }}
        onAddPoint={() =>
          mutate((live) =>
            updateRegionPolygonPoints(live, regionIndex, polygonIndex, addGeometryPoint(view)),
          )
        }
        onRemovePoint={(pointIndex) => {
          const next = removeGeometryPoint(distinct, pointIndex, 3);
          if (next) {
            mutate((live) => updateRegionPolygonPoints(live, regionIndex, polygonIndex, next));
          }
        }}
      />
    </div>
  );
}

interface RegionOverlapsSectionProps {
  entity: OverlapEntity;
  onPin: () => void;
  onUnpin: () => void;
  mutate: OverlapMutate;
}

function RegionOverlapsSection({ entity, onPin, onUnpin, mutate }: RegionOverlapsSectionProps) {
  const { t } = useTranslation();
  const pinned = (entity._userOverrides ?? []).includes(REGION_OVERLAPS_OVERRIDE_PATH);

  return (
    <Section title={t('inspector.overlap.regionOverlaps')}>
      <div className="flex items-center gap-2 py-1 @max-[220px]:flex-wrap">
        <span className="min-w-0 w-20 shrink-0 text-[11px] text-fg-muted @min-[240px]:w-24">
          {t('inspector.overlap.geometry')}
        </span>
        {pinned ? (
          <>
            <span className="text-[11px] text-primary">{t('inspector.overlap.pinned')}</span>
            <button
              type="button"
              onClick={onUnpin}
              className="text-[10px] text-primary hover:text-danger px-1.5 py-0.5 rounded border border-primary/20 hover:border-danger/40"
              title={t('inspector.overlap.releasePinRegionTitle')}
            >
              {t('inspector.overlap.pinnedRelease')}
            </button>
          </>
        ) : (
          <>
            <span className="text-[11px] text-fg">{t('inspector.overlap.autoDerived')}</span>
            <button
              type="button"
              onClick={onPin}
              className="text-[10px] text-fg-secondary hover:text-primary px-1.5 py-0.5 rounded border border-border-strong hover:border-primary/40"
              title={t('inspector.overlap.pinRegionTitle')}
            >
              {t('inspector.overlap.pin')}
            </button>
          </>
        )}
      </div>

      {entity.regionOverlaps.map((r, i) => {
        const pointCount = r.polygons.reduce((acc, p) => acc + p.points.length, 0);
        return (
          <div
            key={`region-${i}`}
            data-testid={`overlap-region-${i}`}
            className="mb-1 min-w-0 rounded border border-border bg-surface/30 p-1.5"
          >
            <Value
              label={`#${i}`}
              value={t('inspector.overlap.ringSummary', {
                id: shortId(r.id),
                rings: r.polygons.length,
                points: pointCount,
              })}
            />
            <Row label={t('inspector.overlap.regionId')}>
              <div className="flex min-w-0 items-center gap-1">
                <DraftTextField
                  ariaLabel={t('inspector.overlap.regionId')}
                  testId={`overlap-region-${i}-id`}
                  syncKey={`${entity.id}:${i}:region`}
                  value={r.id}
                  onCommit={(nextId) => mutate((live) => updateRegionOverlapId(live, i, nextId))}
                />
                <button
                  type="button"
                  data-testid={`overlap-region-${i}-remove`}
                  onClick={() => mutate((live) => removeRegionOverlap(live, i))}
                  aria-label={t('inspector.overlap.removeRegion')}
                  className="shrink-0 rounded p-1 text-danger/70 hover:bg-danger/15 hover:text-danger"
                >
                  <FaTrash className="size-2.5" />
                </button>
              </div>
            </Row>
            {r.polygons.map((polygon, polygonIndex) => (
              <RegionPolygonEditor
                key={`${i}-${polygonIndex}`}
                regionIndex={i}
                polygonIndex={polygonIndex}
                points={polygon.points}
                mutate={mutate}
              />
            ))}
            <button
              type="button"
              data-testid={`overlap-region-${i}-add-polygon`}
              onClick={() => mutate((live) => addRegionPolygon(live, i))}
              className="mt-1 flex items-center gap-1 rounded bg-surface-hover px-2 py-1 text-[10px] text-fg hover:bg-surface-active"
            >
              <FaPlus className="size-2.5" />
              {t('inspector.overlap.addPolygon')}
            </button>
          </div>
        );
      })}
      <button
        type="button"
        data-testid="overlap-add-region"
        onClick={() => mutate(addRegionOverlap)}
        className="mt-1 flex items-center gap-1 rounded bg-surface-hover px-2 py-1 text-[10px] text-fg hover:bg-surface-active"
      >
        <FaPlus className="size-2.5" />
        {t('inspector.overlap.addRegion')}
      </button>
    </Section>
  );
}
