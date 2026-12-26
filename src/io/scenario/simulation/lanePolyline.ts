import type { WorldPoint } from '@/types/scenario';
import type { LanePath } from './types';

const EPS = 1e-9;
const HEADING_PENALTY = 10;

export interface Projection {
  s: number;
  point: WorldPoint;
  distance: number;
  tangent: { x: number; y: number };
}

export interface LaneMatch {
  path: LanePath;
  projection: Projection;
  score: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function cumulativeDistance(points: readonly WorldPoint[]): number[] {
  const out = [0];
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1]!;
    const b = points[i]!;
    out.push(out[i - 1]! + Math.hypot(b.x - a.x, b.y - a.y));
  }
  return out;
}

function segmentIndex(cumDist: readonly number[], s: number): number {
  let lo = 0;
  let hi = cumDist.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (cumDist[mid]! <= s) lo = mid;
    else hi = mid;
  }
  return lo;
}

export function pointAt(
  points: readonly WorldPoint[],
  cumDist: readonly number[],
  s: number,
): WorldPoint | null {
  if (points.length === 0 || cumDist.length !== points.length) return null;
  const length = cumDist[cumDist.length - 1]!;
  const d = Number.isFinite(s) ? clamp(s, 0, length) : 0;
  const first = points[0]!;
  if (points.length === 1 || d <= 0) return { x: first.x, y: first.y };
  const last = points[points.length - 1]!;
  if (d >= length) return { x: last.x, y: last.y };
  const index = segmentIndex(cumDist, d);
  const a = points[index]!;
  const b = points[index + 1]!;
  const span = cumDist[index + 1]! - cumDist[index]!;
  const t = span > 0 ? (d - cumDist[index]!) / span : 0;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export function headingAt(
  points: readonly WorldPoint[],
  cumDist: readonly number[],
  s: number,
): number | undefined {
  if (points.length < 2) return undefined;
  const length = cumDist[cumDist.length - 1]!;
  const d = Number.isFinite(s) ? clamp(s, 0, length) : 0;
  const index = d >= length ? points.length - 2 : segmentIndex(cumDist, d);
  const a = points[index]!;
  const b = points[index + 1]!;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (dx * dx + dy * dy <= EPS * EPS) return undefined;
  return Math.atan2(dy, dx);
}

export function slicePolyline(
  points: readonly WorldPoint[],
  cumDist: readonly number[],
  sStart: number,
  sEnd: number,
): WorldPoint[] {
  const length = cumDist[cumDist.length - 1] ?? 0;
  const start = clamp(sStart, 0, length);
  const end = clamp(sEnd, 0, length);
  const startPoint = pointAt(points, cumDist, start);
  if (!startPoint) return [];
  if (end <= start + EPS) return [startPoint];
  const out: WorldPoint[] = [startPoint];
  for (let i = 0; i < points.length; i += 1) {
    const d = cumDist[i]!;
    if (d <= start + EPS || d >= end - EPS) continue;
    out.push({ x: points[i]!.x, y: points[i]!.y });
  }
  const endPoint = pointAt(points, cumDist, end);
  if (endPoint) {
    const last = out[out.length - 1]!;
    if (Math.hypot(last.x - endPoint.x, last.y - endPoint.y) > EPS) out.push(endPoint);
  }
  return out;
}

export function appendPoint(target: WorldPoint[], point: WorldPoint): void {
  const last = target[target.length - 1];
  if (last && Math.hypot(last.x - point.x, last.y - point.y) <= EPS) return;
  target.push({ x: point.x, y: point.y });
}

export function appendPoints(target: WorldPoint[], source: readonly WorldPoint[]): void {
  for (const point of source) appendPoint(target, point);
}

export function projectOnPolyline(
  points: readonly WorldPoint[],
  cumDist: readonly number[],
  target: WorldPoint,
): Projection {
  let best: Projection | null = null;
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i]!;
    const b = points[i + 1]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const span2 = dx * dx + dy * dy;
    if (span2 <= EPS * EPS) continue;
    const t = clamp(((target.x - a.x) * dx + (target.y - a.y) * dy) / span2, 0, 1);
    const px = a.x + dx * t;
    const py = a.y + dy * t;
    const distance = Math.hypot(px - target.x, py - target.y);
    if (best === null || distance < best.distance) {
      const span = Math.sqrt(span2);
      best = {
        s: cumDist[i]! + t * (cumDist[i + 1]! - cumDist[i]!),
        point: { x: px, y: py },
        distance,
        tangent: { x: dx / span, y: dy / span },
      };
    }
  }
  if (best) return best;
  const a = points[0]!;
  const b = points[points.length - 1]!;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const span = Math.hypot(dx, dy);
  return {
    s: 0,
    point: { x: a.x, y: a.y },
    distance: Math.hypot(a.x - target.x, a.y - target.y),
    tangent: span > EPS ? { x: dx / span, y: dy / span } : { x: 1, y: 0 },
  };
}

export function findNearestLane(
  lanes: ReadonlyMap<string, LanePath>,
  target: WorldPoint,
  heading?: number,
): LaneMatch | null {
  let best: LaneMatch | null = null;
  const cos = heading === undefined ? undefined : Math.cos(heading);
  const sin = heading === undefined ? undefined : Math.sin(heading);
  for (const path of lanes.values()) {
    const projection = projectOnPolyline(path.points, path.cumDist, target);
    let score = projection.distance;
    if (cos !== undefined && sin !== undefined) {
      const dot = projection.tangent.x * cos + projection.tangent.y * sin;
      score += (1 - dot) * HEADING_PENALTY;
    }
    if (best === null || score < best.score) {
      best = { path, projection, score };
    }
  }
  return best;
}

export function smoothstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

interface HeapNode {
  cost: number;
}

export function pushHeap<T extends HeapNode>(heap: T[], node: T): void {
  heap.push(node);
  let index = heap.length - 1;
  while (index > 0) {
    const parent = (index - 1) >> 1;
    if (heap[parent]!.cost <= heap[index]!.cost) break;
    [heap[parent], heap[index]] = [heap[index]!, heap[parent]!];
    index = parent;
  }
}

export function popHeap<T extends HeapNode>(heap: T[]): T | undefined {
  if (heap.length === 0) return undefined;
  const top = heap[0]!;
  const last = heap.pop()!;
  if (heap.length === 0) return top;
  heap[0] = last;
  let index = 0;
  for (;;) {
    const left = index * 2 + 1;
    const right = left + 1;
    let smallest = index;
    if (left < heap.length && heap[left]!.cost < heap[smallest]!.cost) smallest = left;
    if (right < heap.length && heap[right]!.cost < heap[smallest]!.cost) smallest = right;
    if (smallest === index) break;
    [heap[smallest], heap[index]] = [heap[index]!, heap[smallest]!];
    index = smallest;
  }
  return top;
}
