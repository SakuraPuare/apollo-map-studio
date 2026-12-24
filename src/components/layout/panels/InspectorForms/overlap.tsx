/**
 * OverlapEntity inspector — read-only summary + per-lane is_merge override
 * + regionOverlaps 钉位按钮（GAP-5 Sprint 3）.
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
import { Section, Value } from '@/components/ui/form-fields';
import { useMapStore } from '@/store/mapStore';
import type { OverlapEntity, ObjectOverlapInfo } from '@/types/apollo';
import { laneIsMergeOverridePath } from '@/core/elements/overlap/overridePaths';
import {
  applyLaneMergeOverride,
  describeObject,
  pinRegionOverlaps,
  releaseLaneMergeOverride,
  releaseRegionOverlaps,
  shortId,
} from './overlapModel';
import { REGION_OVERLAPS_OVERRIDE_PATH } from './overlapOverrides';
import { useTranslation } from '@/i18n';

export function OverlapForm({ entity }: { entity: OverlapEntity }) {
  const { t } = useTranslation();
  const updateEntity = useMapStore((s) => s.updateEntity);

  const overridePathFor = laneIsMergeOverridePath;
  const isPinned = (i: number) => (entity._userOverrides ?? []).includes(overridePathFor(i));

  const onMergeChange = (i: number, next: boolean) => {
    updateEntity(entity.id, applyLaneMergeOverride(entity, i, next));
  };

  const onUnpin = (i: number) => {
    updateEntity(entity.id, releaseLaneMergeOverride(entity, i));
  };

  const laneObjects: { o: Extract<ObjectOverlapInfo, { objectType: 'lane' }>; i: number }[] = [];
  for (let i = 0; i < entity.objects.length; i++) {
    const o = entity.objects[i]!;
    if (o.objectType === 'lane') laneObjects.push({ o, i });
  }
  return (
    <form className="min-w-0">
      <Section title={t('inspector.overlap.title')}>
        <Value label={t('common.id')} value={entity.id} />
        <Value label={t('inspector.overlap.objects')} value={entity.objects.length || '—'} />
        <Value label={t('inspector.overlap.regions')} value={entity.regionOverlaps.length || '—'} />
      </Section>

      <ParticipantsSection objects={entity.objects} />

      <LaneSemanticsSection
        laneObjects={laneObjects}
        isPinned={isPinned}
        onMergeChange={onMergeChange}
        onUnpin={onUnpin}
      />

      {entity.regionOverlaps.length > 0 && (
        <RegionOverlapsSection
          entity={entity}
          onPin={() => updateEntity(entity.id, pinRegionOverlaps(entity))}
          onUnpin={() => updateEntity(entity.id, releaseRegionOverlaps(entity))}
        />
      )}
    </form>
  );
}

function ParticipantsSection({ objects }: { objects: ObjectOverlapInfo[] }) {
  const { t } = useTranslation();
  return (
    <Section title={t('inspector.overlap.participants')}>
      {objects.length === 0 && (
        <div className="text-[10px] text-zinc-600 italic py-1">
          {t('inspector.overlap.noObjects')}
        </div>
      )}
      {objects.map((o, i) => (
        <Value key={`${o.objectType}:${o.objectId}`} label={`#${i}`} value={describeObject(o)} />
      ))}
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
          <span className="min-w-0 w-20 shrink-0 text-[11px] text-zinc-500 @min-[240px]:w-24">
            {t('inspector.overlap.laneMergeLabel', { index: i })}
          </span>
          <label className="flex items-center gap-1 text-[11px] text-zinc-300 cursor-pointer">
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
              className="text-[10px] text-cyan-300 hover:text-red-400 px-1.5 py-0.5 rounded border border-cyan-500/20 hover:border-red-400/40"
              title={t('inspector.overlap.releasePinLaneTitle')}
            >
              {t('inspector.overlap.pinnedRelease')}
            </button>
          ) : (
            <span className="text-[10px] text-zinc-600 italic">{t('inspector.overlap.auto')}</span>
          )}
        </div>
      ))}
    </Section>
  );
}

interface RegionOverlapsSectionProps {
  entity: OverlapEntity;
  onPin: () => void;
  onUnpin: () => void;
}

function RegionOverlapsSection({ entity, onPin, onUnpin }: RegionOverlapsSectionProps) {
  const { t } = useTranslation();
  const pinned = (entity._userOverrides ?? []).includes(REGION_OVERLAPS_OVERRIDE_PATH);

  return (
    <Section title={t('inspector.overlap.regionOverlaps')}>
      <div className="flex items-center gap-2 py-1 @max-[220px]:flex-wrap">
        <span className="min-w-0 w-20 shrink-0 text-[11px] text-zinc-500 @min-[240px]:w-24">
          {t('inspector.overlap.geometry')}
        </span>
        {pinned ? (
          <>
            <span className="text-[11px] text-cyan-300">{t('inspector.overlap.pinned')}</span>
            <button
              type="button"
              onClick={onUnpin}
              className="text-[10px] text-cyan-300 hover:text-red-400 px-1.5 py-0.5 rounded border border-cyan-500/20 hover:border-red-400/40"
              title={t('inspector.overlap.releasePinRegionTitle')}
            >
              {t('inspector.overlap.pinnedRelease')}
            </button>
          </>
        ) : (
          <>
            <span className="text-[11px] text-zinc-300">{t('inspector.overlap.autoDerived')}</span>
            <button
              type="button"
              onClick={onPin}
              className="text-[10px] text-zinc-400 hover:text-cyan-300 px-1.5 py-0.5 rounded border border-zinc-700 hover:border-cyan-500/40"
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
          <Value
            key={`region-${r.id}`}
            label={`#${i}`}
            value={t('inspector.overlap.ringSummary', {
              id: shortId(r.id),
              rings: r.polygons.length,
              points: pointCount,
            })}
          />
        );
      })}
    </Section>
  );
}
