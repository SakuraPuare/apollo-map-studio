import type { ObjectOverlapInfo, OverlapEntity, RegionOverlapInfo } from '@/types/apollo';
import { REGION_OVERLAPS_OVERRIDE_PATH, parseLaneIsMergeOverride } from './overridePaths';

export function isRegionOverlapsPinned(e: OverlapEntity): boolean {
  const overrides = e._userOverrides;
  if (!overrides || overrides.length === 0) return false;
  return overrides.includes(REGION_OVERLAPS_OVERRIDE_PATH);
}

export function regionOverlapsEqual(
  a: readonly RegionOverlapInfo[],
  b: readonly RegionOverlapInfo[],
): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const x = a[i]!;
    const y = b[i]!;
    if (x.id !== y.id) return false;
    if (x.polygons.length !== y.polygons.length) return false;
    for (let j = 0; j < x.polygons.length; j++) {
      const px = x.polygons[j]!.points;
      const py = y.polygons[j]!.points;
      if (px.length !== py.length) return false;
      for (let k = 0; k < px.length; k++) {
        if (px[k]!.x !== py[k]!.x || px[k]!.y !== py[k]!.y) return false;
      }
    }
  }
  return true;
}

export function objectsExactlyEqual(a: ObjectOverlapInfo[], b: ObjectOverlapInfo[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const x = a[i]!;
    const y = b[i]!;
    if (x.objectType !== y.objectType) return false;
    if (x.objectId !== y.objectId) return false;
    if (x.objectType === 'lane' && y.objectType === 'lane') {
      const li = x.laneOverlapInfo;
      const lj = y.laneOverlapInfo;
      if (li.startS !== lj.startS) return false;
      if (li.endS !== lj.endS) return false;
      if ((li.isMerge ?? false) !== (lj.isMerge ?? false)) return false;
      if ((li.regionOverlapId ?? '') !== (lj.regionOverlapId ?? '')) return false;
    }
  }
  return true;
}

/**
 * 把派生出的 objects 与 existing._userOverrides 合并：
 *   - `objects.<i>.laneOverlapInfo.isMerge` 路径在 overrides 里 → 保留旧值
 *   - `regionOverlaps` 路径在 overrides 里 → 同时把所有 ObjectOverlapInfo 的
 *     regionOverlapId 也保留（保证 lane/crosswalk 一侧的引用与钉住的 region
 *     id 一致），由 mergeRegionOverlapIds 处理。
 * 其它字段（startS/endS）跟随几何派生。
 */
export function mergeWithOverrides(
  existing: OverlapEntity,
  derivedObjects: ObjectOverlapInfo[],
): ObjectOverlapInfo[] {
  const overrides = existing._userOverrides;
  if (!overrides || overrides.length === 0) return derivedObjects;
  const overrideSet = new Set(overrides);
  const regionPinned = overrideSet.has(REGION_OVERLAPS_OVERRIDE_PATH);
  // 把 isMerge 钉位 set 提前折叠成 indices —— 否则每个 object 都做一次正则解析
  const isMergePinnedIndices = new Set<number>();
  for (const path of overrides) {
    const idx = parseLaneIsMergeOverride(path);
    if (idx !== null) isMergePinnedIndices.add(idx);
  }
  return derivedObjects.map((newObj, i) =>
    mergeOneObject(newObj, i, existing, isMergePinnedIndices.has(i), regionPinned),
  );
}

/**
 * 单条 ObjectOverlapInfo 的 override 合并。拆出独立函数让每个 union 分支能
 * 各自做窄化（直接在 union 类型上 spread laneOverlapInfo 会触发 TS2322）.
 */
function mergeOneObject(
  newObj: ObjectOverlapInfo,
  i: number,
  existing: OverlapEntity,
  isMergePinned: boolean,
  regionPinned: boolean,
): ObjectOverlapInfo {
  if (newObj.objectType === 'lane') {
    let lane = newObj;
    if (isMergePinned) {
      const oldObj = existing.objects[i];
      if (oldObj?.objectType === 'lane') {
        lane = {
          ...lane,
          laneOverlapInfo: {
            ...lane.laneOverlapInfo,
            isMerge: oldObj.laneOverlapInfo.isMerge,
          },
        };
      }
    }
    if (regionPinned) {
      const oldObj = existing.objects[i];
      if (oldObj?.objectType === 'lane' && oldObj.objectId === lane.objectId) {
        lane = {
          ...lane,
          laneOverlapInfo: {
            ...lane.laneOverlapInfo,
            regionOverlapId: oldObj.laneOverlapInfo.regionOverlapId,
          },
        };
      }
    }
    return lane;
  }

  if (newObj.objectType === 'crosswalk' && regionPinned) {
    const oldObj = existing.objects[i];
    if (oldObj?.objectType === 'crosswalk' && oldObj.objectId === newObj.objectId) {
      const next: typeof newObj = { ...newObj };
      if (oldObj.regionOverlapId !== undefined) {
        next.regionOverlapId = oldObj.regionOverlapId;
      } else {
        delete next.regionOverlapId;
      }
      return next;
    }
  }

  return newObj;
}
