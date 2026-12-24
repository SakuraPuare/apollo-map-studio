import { curvePoints } from '@/core/geometry/primitives';
import type { MapEntity } from '@/types/entities';
import type { WorldPoint } from '@/types/scenario';
import type { LaneChangeGeometry, LaneNetwork, LanePath, LaneRoute } from './types';

const EPS = 1e-9;
const HEADING_PENALTY = 10;
const FAR_OFF_LANE = 8;

interface Projection {
  s: number;
  point: WorldPoint;
  distance: number;
  tangent: { x: number; y: number };
}
interface LaneMatch {
  path: LanePath;
  projection: Projection;
  score: number;
}
interface LegRoute {
  laneIds: string[];
  points: WorldPoint[];
}
interface QueueNode {
  id: string;
  cost: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function finitePoint(point: WorldPoint): boolean {
  return Number.isFinite(point.x) && Number.isFinite(point.y);
}

function finiteHeading(heading: number | undefined): number | undefined {
  return typeof heading === 'number' && Number.isFinite(heading) ? heading : undefined;
}

function normalizePoints(points: readonly WorldPoint[]): WorldPoint[] {
  const out: WorldPoint[] = [];
  for (const point of points) {
    if (!finitePoint(point)) continue;
    const last = out[out.length - 1];
    if (last && Math.hypot(last.x - point.x, last.y - point.y) <= EPS) continue;
    out.push({ x: point.x, y: point.y });
  }
  return out;
}

function cumulativeDistance(points: readonly WorldPoint[]): number[] {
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

function pointAt(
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

function headingAt(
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

function slicePolyline(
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

function appendPoints(target: WorldPoint[], source: readonly WorldPoint[]): void {
  for (const point of source) {
    const last = target[target.length - 1];
    if (last && Math.hypot(last.x - point.x, last.y - point.y) <= EPS) continue;
    target.push({ x: point.x, y: point.y });
  }
}

function projectOnPolyline(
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

function findNearestLane(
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
    if (best === null || score < best.score) best = { path, projection, score };
  }
  return best;
}

function pushHeap(heap: QueueNode[], node: QueueNode): void {
  heap.push(node);
  let index = heap.length - 1;
  while (index > 0) {
    const parent = (index - 1) >> 1;
    if (heap[parent]!.cost <= heap[index]!.cost) break;
    [heap[parent], heap[index]] = [heap[index]!, heap[parent]!];
    index = parent;
  }
}

function popHeap(heap: QueueNode[]): QueueNode | undefined {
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

function findLanePath(
  lanes: ReadonlyMap<string, LanePath>,
  startId: string,
  endId: string,
): string[] | null {
  if (startId === endId) return [startId];
  const dist = new Map<string, number>([[startId, 0]]);
  const prev = new Map<string, string>();
  const heap: QueueNode[] = [{ id: startId, cost: 0 }];
  while (heap.length > 0) {
    const node = popHeap(heap)!;
    if (node.cost > (dist.get(node.id) ?? Infinity) + EPS) continue;
    if (node.id === endId) break;
    const lane = lanes.get(node.id);
    if (!lane) continue;
    for (const nextId of lane.successorIds) {
      const next = lanes.get(nextId);
      if (!next) continue;
      const cost = node.cost + next.length;
      if (cost < (dist.get(nextId) ?? Infinity)) {
        dist.set(nextId, cost);
        prev.set(nextId, node.id);
        pushHeap(heap, { id: nextId, cost });
      }
    }
  }
  if (!dist.has(endId)) return null;
  const path: string[] = [];
  let at: string | undefined = endId;
  while (at !== undefined) {
    path.push(at);
    if (at === startId) break;
    at = prev.get(at);
  }
  if (path[path.length - 1] !== startId) return null;
  path.reverse();
  return path;
}

function routeLeg(net: LaneNetwork, from: WorldPoint, to: WorldPoint): LegRoute | null {
  if (!finitePoint(from) || !finitePoint(to)) return null;
  const start = findNearestLane(net.lanes, from, finiteHeading(from.h));
  if (!start) return null;
  const end = findNearestLane(net.lanes, to, finiteHeading(to.h));
  if (!end) return null;
  const pathIds = findLanePath(net.lanes, start.path.id, end.path.id);
  if (!pathIds) return null;
  if (pathIds.length === 1) {
    if (end.projection.s <= start.projection.s + EPS) return null;
    const points = slicePolyline(
      start.path.points,
      start.path.cumDist,
      start.projection.s,
      end.projection.s,
    );
    return points.length >= 2 ? { laneIds: [start.path.id], points } : null;
  }
  const points: WorldPoint[] = [];
  appendPoints(
    points,
    slicePolyline(start.path.points, start.path.cumDist, start.projection.s, start.path.length),
  );
  for (let i = 1; i < pathIds.length - 1; i += 1) {
    const lane = net.lanes.get(pathIds[i]!);
    if (!lane) return null;
    appendPoints(points, lane.points);
  }
  appendPoints(points, slicePolyline(end.path.points, end.path.cumDist, 0, end.projection.s));
  return points.length >= 2 ? { laneIds: pathIds, points } : null;
}

/** Build world-meter lane centerlines and topology from map entities. */
export function buildLaneNetwork(entities: ReadonlyMap<string, MapEntity>): LaneNetwork {
  const lanes = new Map<string, LanePath>();
  for (const entity of entities.values()) {
    if (entity.entityType !== 'lane') continue;
    const points = normalizePoints(curvePoints(entity.centralCurve));
    if (points.length < 2) continue;
    const cumDist = cumulativeDistance(points);
    const length = cumDist[cumDist.length - 1]!;
    if (!(length > 0)) continue;
    const speedLimit =
      entity.speedLimit !== undefined && Number.isFinite(entity.speedLimit)
        ? entity.speedLimit
        : undefined;
    lanes.set(entity.id, {
      id: entity.id,
      points,
      cumDist,
      length,
      speedLimit,
      successorIds: [...(entity.successorIds ?? [])],
      leftNeighborForwardIds: [...(entity.leftNeighborForwardIds ?? [])],
      rightNeighborForwardIds: [...(entity.rightNeighborForwardIds ?? [])],
      leftNeighborReverseIds: [...(entity.leftNeighborReverseIds ?? [])],
      rightNeighborReverseIds: [...(entity.rightNeighborReverseIds ?? [])],
    });
  }
  return { lanes };
}

/** Within tolerance: treated as the same routing target (not a zero-length leg). */
function sameTarget(a: WorldPoint, b: WorldPoint): boolean {
  return finitePoint(a) && finitePoint(b) && Math.hypot(a.x - b.x, a.y - b.y) <= 1e-3;
}

/**
 * Normalize start/waypoint/end into non-empty legs: Apollo routingRequest
 * waypoints commonly repeat the start/end pose (162/164 corpus scenarios),
 * which would otherwise create zero-length legs that fail routing.
 */
function routeTargets(start: WorldPoint, end: WorldPoint, waypoints: WorldPoint[]): WorldPoint[] {
  const middle = waypoints.filter((w) => !sameTarget(w, start) && !sameTarget(w, end));
  const out: WorldPoint[] = [];
  for (const point of [start, ...middle, end]) {
    if (out.length === 0 || !sameTarget(out[out.length - 1]!, point)) out.push(point);
  }
  return out;
}

/** Plan a continuous ego route through start → waypoints → end along lane successors. */
export function planEgoLaneRoute(
  net: LaneNetwork,
  start: WorldPoint,
  end: WorldPoint,
  waypoints: WorldPoint[],
): LaneRoute | null {
  if (net.lanes.size === 0) return null;
  const targets = routeTargets(start, end, waypoints);
  const points: WorldPoint[] = [];
  const laneIds: string[] = [];
  let speedLimit: number | undefined;
  for (let i = 0; i < targets.length - 1; i += 1) {
    if (sameTarget(targets[i]!, targets[i + 1]!)) continue;
    const leg = routeLeg(net, targets[i]!, targets[i + 1]!);
    if (!leg) return null;
    for (const id of leg.laneIds) {
      if (laneIds[laneIds.length - 1] !== id) laneIds.push(id);
      const limit = net.lanes.get(id)?.speedLimit;
      if (limit !== undefined && Number.isFinite(limit)) {
        speedLimit = speedLimit === undefined ? limit : Math.min(speedLimit, limit);
      }
    }
    appendPoints(points, leg.points);
  }
  if (points.length < 2) return null;
  const cumDist = cumulativeDistance(points);
  const length = cumDist[cumDist.length - 1]!;
  if (!(length > 0)) return null;
  return { laneIds, points, cumDist, length, speedLimit };
}

/** Sample a world-meter position (and lane-direction heading) along a planned route. */
export function sampleLaneRoute(
  route: LaneRoute,
  dist: number,
): { position: WorldPoint; laneId?: string } | null {
  if (route.points.length === 0 || !(route.length > 0)) return null;
  const d = Number.isFinite(dist) ? clamp(dist, 0, route.length) : 0;
  const point = pointAt(route.points, route.cumDist, d);
  if (!point) return null;
  const heading = headingAt(route.points, route.cumDist, d);
  return { position: heading === undefined ? point : { ...point, h: heading } };
}

function walkNeighborLanes(
  lanes: ReadonlyMap<string, LanePath>,
  start: LanePath,
  left: boolean,
  steps: number,
  reference: WorldPoint,
): LanePath | null {
  let current: LanePath | null = start;
  for (let step = 0; step < steps; step += 1) {
    if (!current) return null;
    const [forwardIds, reverseIds]: [string[], string[]] = left
      ? [current.leftNeighborForwardIds, current.leftNeighborReverseIds]
      : [current.rightNeighborForwardIds, current.rightNeighborReverseIds];
    const forward = forwardIds
      .map((id) => lanes.get(id))
      .filter((lane): lane is LanePath => lane !== undefined);
    const reverse = reverseIds
      .map((id) => lanes.get(id))
      .filter((lane): lane is LanePath => lane !== undefined);
    const candidates: LanePath[] = forward.length > 0 ? forward : reverse;
    if (candidates.length === 0) return null;
    let best: LanePath = candidates[0]!;
    let bestDistance = projectOnPolyline(best.points, best.cumDist, reference).distance;
    for (const candidate of candidates.slice(1)) {
      const distance = projectOnPolyline(candidate.points, candidate.cumDist, reference).distance;
      if (distance < bestDistance) {
        best = candidate;
        bestDistance = distance;
      }
    }
    current = best;
  }
  return current;
}

/** Map a relative lane-change action onto real neighbor lane centerlines. */
export function planLaneChangeToMapLane(
  net: LaneNetwork,
  basePath: WorldPoint[],
  relativeTargetLane: number,
): LaneChangeGeometry | null {
  if (!Number.isFinite(relativeTargetLane) || relativeTargetLane === 0) return null;
  const steps = Math.round(Math.abs(relativeTargetLane));
  if (steps < 1 || basePath.length === 0) return null;
  const first = basePath[0]!;
  if (!finitePoint(first)) return null;
  let heading = finiteHeading(first.h);
  if (heading === undefined && basePath.length > 1 && finitePoint(basePath[1]!)) {
    const next = basePath[1]!;
    const dx = next.x - first.x;
    const dy = next.y - first.y;
    if (dx * dx + dy * dy > EPS * EPS) heading = Math.atan2(dy, dx);
  }
  const start = findNearestLane(net.lanes, first, heading);
  if (!start) return null;
  const target = walkNeighborLanes(net.lanes, start.path, relativeTargetLane > 0, steps, first);
  if (!target) return null;
  const current = start.path;
  return {
    offsetAt(base: WorldPoint): { dx: number; dy: number } | null {
      if (!finitePoint(base)) return null;
      const projection = projectOnPolyline(current.points, current.cumDist, base);
      if (!Number.isFinite(projection.distance) || projection.distance > FAR_OFF_LANE) {
        return null;
      }
      const fraction = current.length > 0 ? clamp(projection.s / current.length, 0, 1) : 0;
      const targetPoint = pointAt(target.points, target.cumDist, fraction * target.length);
      if (!targetPoint) return null;
      return { dx: targetPoint.x - projection.point.x, dy: targetPoint.y - projection.point.y };
    },
  };
}
