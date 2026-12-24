/**
 * Overlap pipeline — lane 通行走廊多边形构造 (Sprint 1, GAP-5).
 *
 * 底层逻辑：导入 Apollo lane 时优先使用 leftBoundary/rightBoundary 的原始
 * 多段线；编辑器新建 lane 没有边界曲线时，再从 lane.centralCurve +
 * leftSamples/rightSamples（half-width）拼出地面占用多边形，作为
 * region_overlap clipping 的 subject 多边形。
 *
 * 抓手：
 *   - 复用 apolloCompile/offsetPolyline 的 offsetPolylineDeg —— 已在仓库
 *     里跑了几个月，处理拐点 miter / bevel 都是稳态。
 *   - leftSamples/rightSamples 现状只取第一个采样点的 width（与 laneJunctions.ts
 *     现有口径对齐）；后续要变宽 lane 再升级到 per-segment 采样。
 *
 * 返回值是闭合环（首尾点重复一次），方便直接喂给 martinez-polygon-clipping。
 */
import type { GeoPoint } from '@/types/entities';
import type { LaneEntity, LaneSampleAssociation } from '@/types/apollo';
import {
  curvePoints,
  explicitLaneBoundaryEdges,
} from '@/core/geometry/apolloCompile/laneBoundaryGeometry';
import { offsetPolylineVariableDeg } from '@/core/geometry/apolloCompile/offsetPolyline';
import { DEFAULT_LANE_HALF_WIDTH } from '@/config/mapConstants';
import { haversineMeters } from '@/lib/geo';

function cumulativeS(points: readonly GeoPoint[]): number[] {
  const out = new Array<number>(points.length);
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    if (i > 0) total += haversineMeters(points[i - 1]!, points[i]!);
    out[i] = total;
  }
  return out;
}

/**
 * Sample half-width at every centerline vertex. Mirrors the lane derive
 * rule: exact per-point match when sample count == point count, otherwise
 * linear interpolation by cumulative s.
 */
function widthsAtPoints(
  samples: readonly LaneSampleAssociation[],
  sValues: readonly number[],
  fallback: number,
): number[] {
  if (samples.length === 0) return sValues.map(() => fallback);
  if (samples.length === 1) return sValues.map(() => samples[0]!.width);
  if (samples.length === sValues.length) return samples.map((sample) => sample.width);

  const sorted = samples.toSorted((a, b) => a.s - b.s);
  const first = sorted[0]!;
  const last = sorted[sorted.length - 1]!;
  const widths = new Array<number>(sValues.length);
  let cursor = 1;
  for (let i = 0; i < sValues.length; i++) {
    const s = sValues[i]!;
    if (s <= first.s) {
      widths[i] = first.width;
      continue;
    }
    if (s >= last.s) {
      widths[i] = last.width;
      continue;
    }
    while (cursor < sorted.length && s > sorted[cursor]!.s) cursor++;
    const prev = sorted[cursor - 1]!;
    const next = sorted[cursor]!;
    const span = next.s - prev.s;
    widths[i] =
      span <= 1e-9 ? next.width : prev.width + ((next.width - prev.width) * (s - prev.s)) / span;
  }
  return widths;
}

function hasCorridorArea(leftEdge: GeoPoint[], rightEdge: GeoPoint[]): boolean {
  if (leftEdge.length < 2 || rightEdge.length < 2) return false;
  if (leftEdge.length !== rightEdge.length) return true;
  for (let i = 0; i < leftEdge.length; i++) {
    const l = leftEdge[i]!;
    const r = rightEdge[i]!;
    if (l.x !== r.x || l.y !== r.y) return true;
  }
  return false;
}

function closeRing(leftEdge: GeoPoint[], rightEdge: GeoPoint[]): GeoPoint[] {
  if (leftEdge.length < 2 || rightEdge.length < 2) return [];
  const ring: GeoPoint[] = [];
  for (const p of leftEdge) ring.push({ x: p.x, y: p.y });
  for (let i = rightEdge.length - 1; i >= 0; i--) {
    const p = rightEdge[i]!;
    ring.push({ x: p.x, y: p.y });
  }
  const first = ring[0]!;
  ring.push({ x: first.x, y: first.y });
  return ring;
}

/**
 * 构造 lane 在地面投影的封闭走廊多边形.
 *
 * 算法：left boundary + right boundary.reverse() + close-ring；若没有
 * Apollo 原始边界，则 fallback 到 centerline + 逐点左右半宽 offset（支持
 * 变宽 lane，官方 xh 系列大量 lane 半宽随 s 变化）。
 *
 * centerline < 2 点 / 起始宽度 <= 0 → 返回 []（不是合法多边形）.
 */
export function laneCorridorPolygon(lane: LaneEntity): GeoPoint[] {
  const explicitEdges = explicitLaneBoundaryEdges(lane);
  if (explicitEdges) {
    const ring = closeRing(explicitEdges.left, explicitEdges.right);
    if (ring.length > 0) return ring;
  }

  const centerline = curvePoints(lane.centralCurve);
  if (centerline.length < 2) return [];

  const leftWidth0 = lane.leftSamples[0]?.width ?? DEFAULT_LANE_HALF_WIDTH;
  const rightWidth0 = lane.rightSamples[0]?.width ?? DEFAULT_LANE_HALF_WIDTH;
  if (leftWidth0 <= 0 || rightWidth0 <= 0) return [];

  const sValues = cumulativeS(centerline);
  const leftWidths = widthsAtPoints(lane.leftSamples, sValues, DEFAULT_LANE_HALF_WIDTH);
  const rightWidths = widthsAtPoints(lane.rightSamples, sValues, DEFAULT_LANE_HALF_WIDTH);
  const leftEdge = offsetPolylineVariableDeg(centerline, leftWidths, 'left');
  const rightEdge = offsetPolylineVariableDeg(centerline, rightWidths, 'right');
  if (!hasCorridorArea(leftEdge, rightEdge)) return [];
  return closeRing(leftEdge, rightEdge);
}
