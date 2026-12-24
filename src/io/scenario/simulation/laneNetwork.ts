import { curvePoints } from '@/core/geometry/primitives';
import type { MapEntity } from '@/types/entities';
import type { WorldPoint } from '@/types/scenario';
import type { LaneChangeGeometry, LaneNetwork, LanePath, LaneRoute } from './types';

const EPS = 1e-9;
const HEADING_PENALTY = 10;
const FAR_OFF_LANE = 8;
/** Extra routing cost (meters) for a lane-change edge, to prefer fewer lane changes. */
const LANE_CHANGE_PENALTY = 12;
/** Max lateral jump when connecting a lane end to a neighboring lane. */
const MAX_LANE_CHANGE_JUMP = 12;
/** Minimum heading alignment (cosine) between adjacent lanes for a lane-change edge. */
const NEIGHBOR_MIN_ALIGNMENT = 0.5;

export interface Projection {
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
type LaneEdgeKind = 'successor' | 'left' | 'right';
type PathEdgeKind = 'start' | LaneEdgeKind;
interface LanePathResult {
  laneIds: string[];
  /** `edgeKinds[i]` describes how `laneIds[i]` is entered (`start` for the first lane). */
  edgeKinds: PathEdgeKind[];
}
interface LaneEdge {
  id: string;
  kind: LaneEdgeKind;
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

function outgoingLaneEdges(lane: LanePath, lanes: ReadonlyMap<string, LanePath>): LaneEdge[] {
  const out: LaneEdge[] = [];
  const endPoint = lane.points[lane.points.length - 1];
  if (!endPoint) return out;
  const endHeading = headingAt(lane.points, lane.cumDist, lane.length);
  for (const nextId of lane.successorIds) {
    const next = lanes.get(nextId);
    if (!next) continue;
    out.push({ id: nextId, kind: 'successor', cost: next.length });
  }
  // Lane-change edges: an adjacent lane in the same direction is reachable
  // from this lane's end (Apollo's routing graph emits left/right edges for
  // dotted boundaries; preview also allows them as a last-resort connection
  // so U-turn / intersection scenarios whose successor graph dead-ends still
  // route through the neighboring lane).
  const neighborGroups: Array<[LaneEdgeKind, string[]]> = [
    ['left', lane.leftNeighborForwardIds],
    ['right', lane.rightNeighborForwardIds],
  ];
  for (const [kind, ids] of neighborGroups) {
    for (const nextId of ids) {
      if (nextId === lane.id) continue;
      const next = lanes.get(nextId);
      if (!next) continue;
      const proj = projectOnPolyline(next.points, next.cumDist, endPoint);
      if (proj.distance > MAX_LANE_CHANGE_JUMP) continue;
      const nextHeading = headingAt(next.points, next.cumDist, proj.s);
      if (
        endHeading !== undefined &&
        nextHeading !== undefined &&
        Math.cos(nextHeading - endHeading) < NEIGHBOR_MIN_ALIGNMENT
      ) {
        continue;
      }
      const remaining = Math.max(next.length - proj.s, 0);
      out.push({ id: nextId, kind, cost: remaining + LANE_CHANGE_PENALTY });
    }
  }
  return out;
}

function findLanePath(
  lanes: ReadonlyMap<string, LanePath>,
  startId: string,
  endId: string,
): LanePathResult | null {
  if (startId === endId) return { laneIds: [startId], edgeKinds: ['start'] };
  const dist = new Map<string, number>([[startId, 0]]);
  const prev = new Map<string, { id: string; kind: PathEdgeKind }>();
  const heap: QueueNode[] = [{ id: startId, cost: 0 }];
  while (heap.length > 0) {
    const node = popHeap(heap)!;
    if (node.cost > (dist.get(node.id) ?? Infinity) + EPS) continue;
    if (node.id === endId) break;
    const lane = lanes.get(node.id);
    if (!lane) continue;
    for (const edge of outgoingLaneEdges(lane, lanes)) {
      const cost = node.cost + edge.cost;
      if (cost < (dist.get(edge.id) ?? Infinity) - EPS) {
        dist.set(edge.id, cost);
        prev.set(edge.id, { id: node.id, kind: edge.kind });
        pushHeap(heap, { id: edge.id, cost });
      }
    }
  }
  if (!dist.has(endId)) return null;
  const laneIds: string[] = [];
  const edgeKinds: PathEdgeKind[] = [];
  let at: string | undefined = endId;
  while (at !== undefined) {
    laneIds.push(at);
    if (at === startId) {
      edgeKinds.push('start');
      break;
    }
    const link = prev.get(at);
    if (!link) return null;
    edgeKinds.push(link.kind);
    at = link.id;
  }
  if (laneIds[laneIds.length - 1] !== startId) return null;
  laneIds.reverse();
  edgeKinds.reverse();
  return { laneIds, edgeKinds };
}

/** Length (meters) over which a lane change is blended laterally. */
const LANE_CHANGE_BLEND_LENGTH = 8;

function smoothstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

/**
 * Append a lateral transition from `fromLane` (currently at `fromS`) onto
 * `toLane`, ramping over the last `LANE_CHANGE_BLEND_LENGTH` meters of the
 * source lane. Returns the arc-length on `toLane` where the transition ends
 * (the projection of the source lane end), or null when the lanes are too far
 * apart to connect.
 */
function appendLaneChangeRamp(
  points: WorldPoint[],
  fromLane: LanePath,
  fromS: number,
  toLane: LanePath,
): number | null {
  const rampStart = Math.max(fromS, fromLane.length - LANE_CHANGE_BLEND_LENGTH);
  appendPoints(points, slicePolyline(fromLane.points, fromLane.cumDist, fromS, rampStart));
  const endPoint = pointAt(fromLane.points, fromLane.cumDist, fromLane.length);
  if (!endPoint) return null;
  const targetProj = projectOnPolyline(toLane.points, toLane.cumDist, endPoint);
  if (targetProj.distance > MAX_LANE_CHANGE_JUMP) return null;
  const span = fromLane.length - rampStart;
  const steps = Math.max(2, Math.ceil(span / 0.5));
  for (let step = 1; step <= steps; step += 1) {
    const t = step / steps;
    const source = pointAt(fromLane.points, fromLane.cumDist, rampStart + span * t);
    if (!source) return null;
    const target = projectOnPolyline(toLane.points, toLane.cumDist, source).point;
    const w = smoothstep(t);
    appendPoints(points, [
      { x: source.x + (target.x - source.x) * w, y: source.y + (target.y - source.y) * w },
    ]);
  }
  return targetProj.s;
}

function routeLeg(net: LaneNetwork, from: WorldPoint, to: WorldPoint): LegRoute | null {
  if (!finitePoint(from) || !finitePoint(to)) return null;
  const start = findNearestLane(net.lanes, from, finiteHeading(from.h));
  if (!start) return null;
  const end = findNearestLane(net.lanes, to, finiteHeading(to.h));
  if (!end) return null;
  const path = findLanePath(net.lanes, start.path.id, end.path.id);
  if (!path) return null;
  const { laneIds, edgeKinds } = path;
  if (laneIds.length === 1) {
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
  const lastIdx = laneIds.length - 1;
  let currentLane = net.lanes.get(laneIds[0]!);
  if (!currentLane) return null;
  let currentS = start.projection.s;
  let laneIdx = 0;
  while (laneIdx < lastIdx) {
    const nextIdx = laneIdx + 1;
    const kind = edgeKinds[nextIdx]!;
    if (kind === 'successor') {
      appendPoints(
        points,
        slicePolyline(currentLane.points, currentLane.cumDist, currentS, currentLane.length),
      );
      const nextLane = net.lanes.get(laneIds[nextIdx]!);
      if (!nextLane) return null;
      currentLane = nextLane;
      currentS = 0;
      laneIdx = nextIdx;
      continue;
    }
    // Collapse consecutive lane-change edges into one blended transition so
    // crossing two adjacent lanes over a short segment does not jump sideways
    // at a single point.
    let runEnd = nextIdx;
    while (runEnd < lastIdx && edgeKinds[runEnd + 1] !== 'successor') runEnd += 1;
    const targetLane = net.lanes.get(laneIds[runEnd]!);
    if (!targetLane) return null;
    const entryS = appendLaneChangeRamp(points, currentLane, currentS, targetLane);
    if (entryS === null) return null;
    currentLane = targetLane;
    currentS = entryS;
    laneIdx = runEnd;
  }
  if (end.projection.s <= currentS + EPS) return null;
  appendPoints(
    points,
    slicePolyline(currentLane.points, currentLane.cumDist, currentS, end.projection.s),
  );
  return points.length >= 2 ? { laneIds, points } : null;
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

function buildLaneRouteThroughTargets(net: LaneNetwork, targets: WorldPoint[]): LaneRoute | null {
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

/**
 * Plan a continuous ego route through start → waypoints → end along the lane
 * graph (successors plus adjacent-lane transitions). When a routingRequest
 * waypoint makes the ordered chain unroutable (e.g. a stale/inconsistent
 * waypoint past the destination), retry without that waypoint and finally
 * without middle waypoints so the ego still follows real lanes.
 */
export function planEgoLaneRoute(
  net: LaneNetwork,
  start: WorldPoint,
  end: WorldPoint,
  waypoints: WorldPoint[],
): LaneRoute | null {
  if (net.lanes.size === 0) return null;
  const targets = routeTargets(start, end, waypoints);
  const full = buildLaneRouteThroughTargets(net, targets);
  if (full) return full;
  if (targets.length > 2) {
    for (let i = 1; i < targets.length - 1; i += 1) {
      const reduced = targets.filter((_, index) => index !== i);
      const route = buildLaneRouteThroughTargets(net, reduced);
      if (route) return route;
    }
    const direct = buildLaneRouteThroughTargets(net, [targets[0]!, targets[targets.length - 1]!]);
    if (direct) return direct;
  }
  return null;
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

export function walkNeighborLanes(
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

export function lanePointAt(lane: LanePath, s: number): WorldPoint | null {
  return pointAt(lane.points, lane.cumDist, s);
}

export function laneHeadingAt(lane: LanePath, s: number): number | undefined {
  return headingAt(lane.points, lane.cumDist, s);
}

export function projectOnLane(lane: LanePath, target: WorldPoint): Projection {
  return projectOnPolyline(lane.points, lane.cumDist, target);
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
