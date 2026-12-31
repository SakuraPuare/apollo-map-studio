/**
 * Overlap pipeline — lane 累计弧长缓存与投影.
 *
 * 输入是 lane.centralCurve 拼接出的 GeoPoint[] 折线；输出是
 * (segmentIndex, t∈[0,1]) → s（米，从折线起点起的累计弧长）。
 *
 * 缓存：
 *   `Map<laneId, { curve, centerline, prefix, totalLength }>`。`curve` 是
 *   lane.centralCurve 的对象引用 —— 即使 lane 被浅拷贝出新的 entity 对象，
 *   只要 centralCurve 未变就命中；centralCurve 被替换（引用变化）时自动失效。
 *   cache 同时保存 flatten 后的 centerline，避免同一 lane 在配对扫描中反复
 *   拼接 segments。
 */
import type { GeoPoint } from '@/types/entities';
import type { Curve, LaneEntity } from '@/types/apollo';
import { haversineMeters } from '@/utils/geo';
import { curveToPolyline } from './geometryAdapters';

export interface LaneArcTrack {
  /** 累计弧长，prefix[i] = 从 centerline[0] 到 centerline[i] 的累计米数；prefix[0]=0 */
  prefix: number[];
  centerline: GeoPoint[];
  totalLength: number;
}

interface CacheEntry extends LaneArcTrack {
  /** 用于 invalidation：lane.centralCurve 对象引用变了就重算 */
  curve: Curve;
}

const cache = new Map<string, CacheEntry>();

function buildPrefix(points: GeoPoint[]): { prefix: number[]; total: number } {
  const prefix = Array.from({ length: points.length }, () => 0);
  prefix[0] = 0;
  let acc = 0;
  for (let i = 1; i < points.length; i++) {
    acc += haversineMeters(points[i - 1]!, points[i]!);
    prefix[i] = acc;
  }
  return { prefix, total: acc };
}

/** 取 lane 的缓存弧长数据；返回的 centerline/prefix 在 centralCurve 引用不变期间稳定复用。 */
export function getLaneArcTrack(lane: LaneEntity): LaneArcTrack | null {
  const curve = lane.centralCurve;
  const cached = cache.get(lane.id);
  if (cached && cached.curve === curve) {
    return cached.centerline.length >= 2 ? cached : null;
  }
  const centerline = curveToPolyline(curve);
  if (centerline.length < 2) {
    cache.delete(lane.id);
    return null;
  }
  const { prefix, total } = buildPrefix(centerline);
  const entry: CacheEntry = { curve, centerline, prefix, totalLength: total };
  cache.set(lane.id, entry);
  return entry;
}

/** 在已缓存的 track 上把 (segIdx, t) 投影到累计弧长 s（米）。越界自动钳到 [0, total]。 */
export function projectTrackParam(track: LaneArcTrack, segmentIndex: number, t: number): number {
  const { centerline, prefix, totalLength } = track;
  if (segmentIndex < 0) return 0;
  if (segmentIndex >= centerline.length - 1) return totalLength;
  const segLen = prefix[segmentIndex + 1]! - prefix[segmentIndex]!;
  const clampedT = Math.max(0, Math.min(1, t));
  return prefix[segmentIndex]! + clampedT * segLen;
}

/** lane 总长（米） */
export function laneArcLength(lane: LaneEntity): number {
  return getLaneArcTrack(lane)?.totalLength ?? 0;
}

/** 把 (segIdx, t) 投影到累计弧长 s（米）。越界自动钳到 [0, total]。 */
export function projectSegmentParam(lane: LaneEntity, segmentIndex: number, t: number): number {
  const track = getLaneArcTrack(lane);
  if (!track) return 0;
  return projectTrackParam(track, segmentIndex, t);
}

/** 缓存失效（lane 删除时调用） */
export function invalidateLaneArcLength(laneId: string): void {
  cache.delete(laneId);
}

/** 全量清空（测试用） */
export function clearLaneArcLengthCache(): void {
  cache.clear();
}
