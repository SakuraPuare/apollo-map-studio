/**
 * Overlap pipeline — geometric intersection primitives.
 *
 * 量纲约定：
 *   输入坐标统一为 lng/lat 度数。所有"米空间"计算先经 cosLat 修正
 *   到等效 lng 度数，避免高纬度（lat 40°）东西向被算小 0.766 倍。
 *
 *   纯几何函数，无副作用；caller 决定缓存策略（spatialIndex / arc length cache）。
 */
import type { GeoPoint } from '@/types/entities';
import { METERS_PER_DEGREE } from '@/config/mapConstants';
import {
  pointInPolygon,
  segmentIntersectionParams,
  type SegmentIntersectionParams,
} from '@/core/geometry/primitives';
import type { BBox } from './types';

export { pointInPolygon };

const EPS = 1e-12;

function segmentParams(
  a1: GeoPoint,
  a2: GeoPoint,
  b1: GeoPoint,
  b2: GeoPoint,
  out: SegmentIntersectionParams,
): boolean {
  return segmentIntersectionParams(a1, a2, b1, b2, { detEpsilon: EPS, out });
}

/**
 * 折线 bbox。空数组返回 null —— 历史上的「零 bbox 退化」会在 (0,0) 凭空命中
 * 任何包含原点的查询，不能再当真值用。caller 自行 null-guard。
 */
export function bboxOfPoints(points: readonly GeoPoint[], pad = 0): BBox | null {
  if (points.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad };
}

/**
 * 多组 bbox 的并集（stopLines / speedBump.position 用）。空数组返回 null，
 * 同 bboxOfPoints 的契约。
 */
export function bboxUnion(boxes: readonly BBox[]): BBox | null {
  if (boxes.length === 0) return null;
  let { minX, minY, maxX, maxY } = boxes[0]!;
  for (let i = 1; i < boxes.length; i++) {
    const b = boxes[i]!;
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
  }
  return { minX, minY, maxX, maxY };
}

export function bboxOverlap(a: BBox, b: BBox): boolean {
  return a.minX <= b.maxX && a.maxX >= b.minX && a.minY <= b.maxY && a.maxY >= b.minY;
}

/** 线段相交（cross product 法），共线视为不相交 */
export function segmentsIntersect(
  a1: GeoPoint,
  a2: GeoPoint,
  b1: GeoPoint,
  b2: GeoPoint,
): GeoPoint | null {
  const params: SegmentIntersectionParams = { t: 0, u: 0 };
  if (!segmentParams(a1, a2, b1, b2, params)) return null;
  if (params.t < 0 || params.t > 1 || params.u < 0 || params.u > 1) return null;
  return {
    x: a1.x + params.t * (a2.x - a1.x),
    y: a1.y + params.t * (a2.y - a1.y),
  };
}

/** 折线与折线的相交命中（任一对线段交叉即返回 true） */
export function polylinesIntersect(a: readonly GeoPoint[], b: readonly GeoPoint[]): boolean {
  if (a.length < 2 || b.length < 2) return false;
  const params: SegmentIntersectionParams = { t: 0, u: 0 };
  for (let i = 0; i < a.length - 1; i++) {
    const a1 = a[i]!;
    const a2 = a[i + 1]!;
    for (let j = 0; j < b.length - 1; j++) {
      if (!segmentParams(a1, a2, b[j]!, b[j + 1]!, params)) continue;
      if (params.t < 0 || params.t > 1 || params.u < 0 || params.u > 1) continue;
      return true;
    }
  }
  return false;
}

/** 折线与多边形相交（穿过边或起/终点落入内部均算相交） */
export function polylineIntersectsPolygon(
  line: readonly GeoPoint[],
  polygon: readonly GeoPoint[],
): boolean {
  if (line.length < 2 || polygon.length < 3) return false;
  if (pointInPolygon(line[0]!, polygon)) return true;
  if (pointInPolygon(line[line.length - 1]!, polygon)) return true;
  const params: SegmentIntersectionParams = { t: 0, u: 0 };
  for (let i = 0; i < line.length - 1; i++) {
    const a1 = line[i]!;
    const a2 = line[i + 1]!;
    for (let j = 0, k = polygon.length - 1; j < polygon.length; k = j++) {
      if (!segmentParams(a1, a2, polygon[k]!, polygon[j]!, params)) continue;
      if (params.t < 0 || params.t > 1 || params.u < 0 || params.u > 1) continue;
      return true;
    }
  }
  return false;
}

/**
 * 折线穿越多边形的进出区间（按线段索引 + 比例 t）。
 * 用于计算 lane 在 junction/crosswalk 内的 start_s / end_s。
 *
 * 返回连续 [enter, exit] 对；若起点/终点在内部，对应端点为 null（caller 决定取边界）。
 */
export interface SegmentParam {
  segmentIndex: number;
  t: number;
}

export function polylinePolygonCrossings(
  line: readonly GeoPoint[],
  polygon: readonly GeoPoint[],
): SegmentParam[] {
  const out: SegmentParam[] = [];
  if (line.length < 2 || polygon.length < 3) return out;
  const params: SegmentIntersectionParams = { t: 0, u: 0 };
  for (let i = 0; i < line.length - 1; i++) {
    const a1 = line[i]!;
    const a2 = line[i + 1]!;
    for (let j = 0, k = polygon.length - 1; j < polygon.length; k = j++) {
      if (!segmentParams(a1, a2, polygon[k]!, polygon[j]!, params)) continue;
      if (params.t < 0 || params.t > 1 || params.u < 0 || params.u > 1) continue;
      out.push({ segmentIndex: i, t: params.t });
    }
  }
  out.sort((a, b) =>
    a.segmentIndex !== b.segmentIndex ? a.segmentIndex - b.segmentIndex : a.t - b.t,
  );
  return out;
}

/** 端点是否近似重合（米空间，cosLat 修正） */
export function endpointsCoincide(
  a: GeoPoint,
  b: GeoPoint,
  cosLat: number,
  toleranceM: number,
): boolean {
  const dx = (a.x - b.x) * METERS_PER_DEGREE * cosLat;
  const dy = (a.y - b.y) * METERS_PER_DEGREE;
  return dx * dx + dy * dy <= toleranceM * toleranceM;
}

/**
 * 折线 × 折线的全部相交点（按 a-side segmentIndex/t 上报）.
 *
 * pairTable 的 stopLine / polyline 分支与 lane×lane crossings 都消费这个函数；
 * 历史上 pairTable 里有一份私拷贝 ——已合并到这里，唯一真值源.
 */
export function polylinePolylineCrossings(
  a: readonly GeoPoint[],
  b: readonly GeoPoint[],
): SegmentParam[] {
  const out: SegmentParam[] = [];
  if (a.length < 2 || b.length < 2) return out;
  const params: SegmentIntersectionParams = { t: 0, u: 0 };
  for (let i = 0; i < a.length - 1; i++) {
    const a1 = a[i]!;
    const a2 = a[i + 1]!;
    for (let j = 0; j < b.length - 1; j++) {
      if (!segmentParams(a1, a2, b[j]!, b[j + 1]!, params)) continue;
      if (params.t < 0 || params.t > 1 || params.u < 0 || params.u > 1) continue;
      out.push({ segmentIndex: i, t: params.t });
    }
  }
  return out;
}

/** 折线 × 折线相交点，同时保留两侧的 segmentIndex/t（lane×lane 双向区间用） */
export interface PolylineCrossing {
  a: SegmentParam;
  b: SegmentParam;
}

export function polylinePolylineCrossingPairs(
  a: readonly GeoPoint[],
  b: readonly GeoPoint[],
): PolylineCrossing[] {
  const out: PolylineCrossing[] = [];
  if (a.length < 2 || b.length < 2) return out;
  const bSegments = b.length - 1;
  const bMinX = new Float64Array(bSegments);
  const bMaxX = new Float64Array(bSegments);
  const bMinY = new Float64Array(bSegments);
  const bMaxY = new Float64Array(bSegments);
  for (let j = 0; j < bSegments; j++) {
    const p = b[j]!;
    const q = b[j + 1]!;
    bMinX[j] = Math.min(p.x, q.x);
    bMaxX[j] = Math.max(p.x, q.x);
    bMinY[j] = Math.min(p.y, q.y);
    bMaxY[j] = Math.max(p.y, q.y);
  }

  const params: SegmentIntersectionParams = { t: 0, u: 0 };
  for (let i = 0; i < a.length - 1; i++) {
    const a1 = a[i]!;
    const a2 = a[i + 1]!;
    const aMinX = Math.min(a1.x, a2.x);
    const aMaxX = Math.max(a1.x, a2.x);
    const aMinY = Math.min(a1.y, a2.y);
    const aMaxY = Math.max(a1.y, a2.y);
    for (let j = 0; j < bSegments; j++) {
      if (aMaxX < bMinX[j]! || aMinX > bMaxX[j]! || aMaxY < bMinY[j]! || aMinY > bMaxY[j]!) {
        continue;
      }
      if (!segmentParams(a1, a2, b[j]!, b[j + 1]!, params)) continue;
      if (params.t < 0 || params.t > 1 || params.u < 0 || params.u > 1) continue;
      out.push({ a: { segmentIndex: i, t: params.t }, b: { segmentIndex: j, t: params.u } });
    }
  }
  return out;
}
