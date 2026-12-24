import { laneIsMergeOverridePath } from '@/core/elements/overlap/overridePaths';
import type { OverlapEntity, ObjectOverlapInfo } from '@/types/apollo';
import { t } from '@/i18n';
import { clearOverride, REGION_OVERLAPS_OVERRIDE_PATH, withOverride } from './overlapOverrides';

export function shortId(id: string): string {
  return id.length > 18 ? `${id.slice(0, 8)}…${id.slice(-6)}` : id;
}

export function describeObject(o: ObjectOverlapInfo): string {
  if (o.objectType === 'lane') {
    const { startS, endS } = o.laneOverlapInfo;
    const range =
      startS === undefined || endS === undefined
        ? 's=—'
        : `s=${startS.toFixed(1)}~${endS.toFixed(1)}m`;
    return t('inspector.overlap.laneParticipant', { id: shortId(o.objectId), range });
  }
  return `${o.objectType} ${shortId(o.objectId)}`;
}

export function applyLaneMergeOverride(
  entity: OverlapEntity,
  objectIndex: number,
  isMerge: boolean,
): OverlapEntity {
  const target = entity.objects[objectIndex];
  if (!target || target.objectType !== 'lane') return entity;

  const objects: ObjectOverlapInfo[] = entity.objects.map((o, i) => {
    if (i !== objectIndex || o.objectType !== 'lane') return o;
    return {
      ...o,
      laneOverlapInfo: { ...o.laneOverlapInfo, isMerge },
    };
  });
  return withOverride({ ...entity, objects }, laneIsMergeOverridePath(objectIndex));
}

export function releaseLaneMergeOverride(
  entity: OverlapEntity,
  objectIndex: number,
): OverlapEntity {
  return clearOverride(entity, laneIsMergeOverridePath(objectIndex));
}

export function pinRegionOverlaps(entity: OverlapEntity): OverlapEntity {
  return withOverride(entity, REGION_OVERLAPS_OVERRIDE_PATH);
}

export function releaseRegionOverlaps(entity: OverlapEntity): OverlapEntity {
  return clearOverride(entity, REGION_OVERLAPS_OVERRIDE_PATH);
}
