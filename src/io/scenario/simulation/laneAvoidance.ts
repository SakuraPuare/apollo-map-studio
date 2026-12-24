import type { WorldPoint } from '@/types/scenario';
import type { LaneNetwork, LaneObstacle, LanePath, LaneRoute } from './types';
import { laneHeadingAt, projectOnLane, sampleLaneRoute, walkNeighborLanes } from './laneNetwork';

/** Default ego footprint in world meters (matches Apollo's standard car). */
export const EGO_FOOTPRINT = { length: 4.5, width: 2 } as const;
export const EGO_HALF_LENGTH = EGO_FOOTPRINT.length / 2;
export const EGO_HALF_WIDTH = EGO_FOOTPRINT.width / 2;

const STEP = 1;
const MAX_LANE_OFFSET_STEPS = 2;
const LANE_CHANGE_LENGTH = 8;
const LANE_CHANGE_PENALTY = 6;
const MAX_LATERAL_OFFSET = 10;
const MIN_ALIGNMENT = 0.5;
const SAMPLE_STEP = 1;
const OBSTACLE_MARGIN = 0.1;

interface Cell {
  valid: boolean;
  laneId: string;
  point: WorldPoint;
  heading: number;
}

interface HeapNode {
  state: number;
  cost: number;
}

function smoothstep(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

function projectOnRoute(route: LaneRoute, target: WorldPoint): number {
  let best = 0;
  let bestDistance = Infinity;
  for (let i = 0; i < route.points.length - 1; i += 1) {
    const a = route.points[i]!;
    const b = route.points[i + 1]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const span2 = dx * dx + dy * dy;
    if (span2 <= 1e-12) continue;
    const t = Math.min(1, Math.max(0, ((target.x - a.x) * dx + (target.y - a.y) * dy) / span2));
    const px = a.x + dx * t;
    const py = a.y + dy * t;
    const distance = Math.hypot(px - target.x, py - target.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = route.cumDist[i]! + t * (route.cumDist[i + 1]! - route.cumDist[i]!);
    }
  }
  return best;
}

/**
 * Ego-oriented box vs obstacle box overlap (conservative: treats the obstacle
 * as its bounding box in the ego frame).
 */
function boxOverlaps(
  x: number,
  y: number,
  h: number,
  halfLength: number,
  halfWidth: number,
  obstacle: LaneObstacle,
  margin: number,
): boolean {
  const dx = obstacle.x - x;
  const dy = obstacle.y - y;
  const cos = Math.cos(h);
  const sin = Math.sin(h);
  const longitudinal = dx * cos + dy * sin;
  const lateral = -dx * sin + dy * cos;
  const dh = obstacle.h - h;
  const dc = Math.abs(Math.cos(dh));
  const ds = Math.abs(Math.sin(dh));
  const obstacleLong = (obstacle.length / 2) * dc + (obstacle.width / 2) * ds;
  const obstacleLat = (obstacle.length / 2) * ds + (obstacle.width / 2) * dc;
  return (
    Math.abs(longitudinal) < halfLength + obstacleLong + margin &&
    Math.abs(lateral) < halfWidth + obstacleLat + margin
  );
}

function createClearanceChecker(
  obstacles: readonly LaneObstacle[],
  margin: number,
): (x: number, y: number, h: number) => boolean {
  let maxObstacleHalf = 0;
  for (const obstacle of obstacles) {
    maxObstacleHalf = Math.max(maxObstacleHalf, Math.hypot(obstacle.length, obstacle.width) / 2);
  }
  const quickRadius = Math.hypot(EGO_HALF_LENGTH, EGO_HALF_WIDTH) + maxObstacleHalf + margin + 0.5;
  const quickRadius2 = quickRadius * quickRadius;
  return (x: number, y: number, h: number): boolean => {
    for (const obstacle of obstacles) {
      const dx = obstacle.x - x;
      const dy = obstacle.y - y;
      if (dx * dx + dy * dy > quickRadius2) continue;
      if (boxOverlaps(x, y, h, EGO_HALF_LENGTH, EGO_HALF_WIDTH, obstacle, margin)) {
        return false;
      }
    }
    return true;
  };
}

function isRouteBlocked(
  route: LaneRoute,
  isClear: (x: number, y: number, h: number) => boolean,
): boolean {
  const steps = Math.max(2, Math.ceil(route.length / 0.5));
  for (let i = 0; i <= steps; i += 1) {
    const s = route.length * (i / steps);
    const sample = sampleLaneRoute(route, s);
    if (!sample) continue;
    const heading = sample.position.h ?? 0;
    if (!isClear(sample.position.x, sample.position.y, heading)) return true;
  }
  return false;
}

function pushHeap(heap: HeapNode[], node: HeapNode): void {
  heap.push(node);
  let index = heap.length - 1;
  while (index > 0) {
    const parent = (index - 1) >> 1;
    if (heap[parent]!.cost <= heap[index]!.cost) break;
    [heap[parent], heap[index]] = [heap[index]!, heap[parent]!];
    index = parent;
  }
}

function popHeap(heap: HeapNode[]): HeapNode | undefined {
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

function appendPoint(target: WorldPoint[], point: WorldPoint): void {
  const last = target[target.length - 1];
  if (last && Math.hypot(last.x - point.x, last.y - point.y) <= 1e-9) return;
  target.push({ x: point.x, y: point.y });
}

interface SearchResult {
  points: WorldPoint[];
  laneIds: string[];
}

function searchAvoidanceRoute(
  net: LaneNetwork,
  baseRoute: LaneRoute,
  obstacles: readonly LaneObstacle[],
  maxSteps: number,
  margin: number,
): SearchResult | null {
  const length = baseRoute.length;
  const sGrid: number[] = [];
  for (let s = 0; s < length - 1e-6; s += STEP) sGrid.push(s);
  sGrid.push(length);
  const lastIndex = sGrid.length - 1;

  const routeLanes: Array<{ lane: LanePath; index: number; sStart: number; sEnd: number }> = [];
  const seenLaneIds = new Set<string>();
  for (let index = 0; index < baseRoute.laneIds.length; index += 1) {
    const id = baseRoute.laneIds[index]!;
    if (seenLaneIds.has(id)) continue;
    seenLaneIds.add(id);
    const lane = net.lanes.get(id);
    if (!lane || lane.points.length < 2) continue;
    const sFirst = projectOnRoute(baseRoute, lane.points[0]!);
    const sLast = projectOnRoute(baseRoute, lane.points[lane.points.length - 1]!);
    routeLanes.push({
      lane,
      index,
      sStart: Math.min(sFirst, sLast),
      sEnd: Math.max(sFirst, sLast),
    });
  }
  if (routeLanes.length === 0) return null;
  const routeTransitions = new Set<string>();
  for (let i = 0; i < baseRoute.laneIds.length - 1; i += 1) {
    routeTransitions.add(`${baseRoute.laneIds[i]}->${baseRoute.laneIds[i + 1]}`);
  }

  const isClear = createClearanceChecker(obstacles, margin);
  const spineCache = new Map<number, LanePath | null>();
  const spineForSample = (s: number, point: WorldPoint, heading: number): LanePath | null => {
    const key = Math.round(s * 1000);
    const cached = spineCache.get(key);
    if (cached !== undefined) return cached;
    let best: { lane: LanePath; score: number } | null = null;
    for (const range of routeLanes) {
      if (s < range.sStart - 15 || s > range.sEnd + 15) continue;
      const projection = projectOnLane(range.lane, point);
      if (projection.distance > MAX_LATERAL_OFFSET) continue;
      const laneHeading = laneHeadingAt(range.lane, projection.s);
      const alignment = laneHeading === undefined ? 0 : Math.cos(laneHeading - heading);
      // Distance dominates; at shared lane endpoints prefer the later lane in
      // route order (the lane being entered).
      const score = projection.distance * 10 + (1 - alignment) * 0.5 - range.index * 0.001;
      if (!best || score < best.score) best = { lane: range.lane, score };
    }
    const lane = best?.lane ?? null;
    spineCache.set(key, lane);
    return lane;
  };

  const cellCache = new Map<number, Cell>();
  const invalidCell: Cell = { valid: false, laneId: '', point: { x: 0, y: 0 }, heading: 0 };
  const cellAt = (s: number, k: number): Cell => {
    const key = Math.round(s * 1000) * (2 * maxSteps + 1) + (k + maxSteps);
    const cached = cellCache.get(key);
    if (cached) return cached;
    const sample = sampleLaneRoute(baseRoute, s);
    if (!sample) return invalidCell;
    const point = sample.position;
    const heading = sample.position.h ?? 0;
    const spine = spineForSample(s, point, heading);
    let cell: Cell;
    if (!spine) {
      cell = invalidCell;
    } else if (k === 0) {
      cell = { valid: true, laneId: spine.id, point, heading };
    } else {
      const lane = walkNeighborLanes(net.lanes, spine, k > 0, Math.abs(k), point);
      if (!lane) {
        cell = invalidCell;
      } else {
        const projection = projectOnLane(lane, point);
        const laneHeading = laneHeadingAt(lane, projection.s);
        const aligned =
          laneHeading === undefined || Math.cos(laneHeading - heading) >= MIN_ALIGNMENT;
        cell =
          projection.distance <= MAX_LATERAL_OFFSET && aligned
            ? { valid: true, laneId: lane.id, point: projection.point, heading }
            : invalidCell;
      }
    }
    cellCache.set(key, cell);
    return cell;
  };

  const startCell = cellAt(0, 0);
  const goalCell = cellAt(length, 0);
  if (!startCell.valid || !goalCell.valid) return null;

  const forwardEdge = (from: Cell, to: Cell): WorldPoint[] | null => {
    if (!from.valid || !to.valid) return null;
    if (from.laneId !== to.laneId) {
      const fromLane = net.lanes.get(from.laneId);
      const routeTransition = routeTransitions.has(`${from.laneId}->${to.laneId}`);
      if (!routeTransition && (!fromLane || !fromLane.successorIds.includes(to.laneId))) {
        return null;
      }
    }
    const distance = Math.hypot(to.point.x - from.point.x, to.point.y - from.point.y);
    if (distance <= 1e-6) return [{ x: to.point.x, y: to.point.y }];
    const heading = Math.atan2(to.point.y - from.point.y, to.point.x - from.point.x);
    const steps = Math.max(1, Math.ceil(distance / SAMPLE_STEP));
    for (let step = 0; step <= steps; step += 1) {
      const t = step / steps;
      const x = from.point.x + (to.point.x - from.point.x) * t;
      const y = from.point.y + (to.point.y - from.point.y) * t;
      if (!isClear(x, y, heading)) return null;
    }
    return [{ x: to.point.x, y: to.point.y }];
  };

  const laneChangeEdge = (
    i: number,
    k: number,
    delta: number,
  ): { j: number; points: WorldPoint[] } | null => {
    const targetK = k + delta;
    if (Math.abs(targetK) > maxSteps) return null;
    const s0 = sGrid[i]!;
    const targetS = s0 + LANE_CHANGE_LENGTH;
    if (targetS > length + 1e-6) return null;
    let j = i + 1;
    while (j < sGrid.length && sGrid[j]! < targetS - 1e-6) j += 1;
    if (j >= sGrid.length) return null;
    const s1 = sGrid[j]!;
    if (s1 - s0 < LANE_CHANGE_LENGTH - 1e-6) return null;
    const steps = Math.max(2, Math.ceil((s1 - s0) / SAMPLE_STEP));
    const points: WorldPoint[] = [];
    let previous: WorldPoint | null = null;
    for (let step = 0; step <= steps; step += 1) {
      const t = step / steps;
      const s = s0 + (s1 - s0) * t;
      const from = cellAt(s, k);
      const to = cellAt(s, targetK);
      if (!from.valid || !to.valid) return null;
      const w = smoothstep(t);
      const point = {
        x: from.point.x + (to.point.x - from.point.x) * w,
        y: from.point.y + (to.point.y - from.point.y) * w,
      };
      const heading =
        previous && Math.hypot(point.x - previous.x, point.y - previous.y) > 1e-6
          ? Math.atan2(point.y - previous.y, point.x - previous.x)
          : from.heading;
      if (!isClear(point.x, point.y, heading)) return null;
      if (step > 0) points.push(point);
      previous = point;
    }
    return { j, points };
  };

  const width = 2 * maxSteps + 1;
  const total = sGrid.length * width;
  const dist = new Float64Array(total).fill(Infinity);
  const prevState = new Int32Array(total).fill(-1);
  const prevPoints: Array<WorldPoint[] | null> = new Array(total).fill(null);
  const startState = maxSteps;
  const goalState = lastIndex * width + maxSteps;
  dist[startState] = 0;
  const heap: HeapNode[] = [{ state: startState, cost: length }];
  const heuristic = (i: number): number => length - sGrid[i]!;

  while (heap.length > 0) {
    const node = popHeap(heap)!;
    const state = node.state;
    const i = Math.floor(state / width);
    const k = (state % width) - maxSteps;
    const currentCost = dist[state]!;
    if (node.cost > currentCost + heuristic(i) + 1e-9) continue;
    if (state === goalState) break;

    if (i < lastIndex) {
      const from = cellAt(sGrid[i]!, k);
      const to = cellAt(sGrid[i + 1]!, k);
      const edge = forwardEdge(from, to);
      if (edge) {
        const nextState = (i + 1) * width + (k + maxSteps);
        const nextCost = currentCost + (sGrid[i + 1]! - sGrid[i]!);
        if (nextCost < dist[nextState]! - 1e-9) {
          dist[nextState] = nextCost;
          prevState[nextState] = state;
          prevPoints[nextState] = edge;
          pushHeap(heap, { state: nextState, cost: nextCost + heuristic(i + 1) });
        }
      }
    }

    for (const direction of [1, -1] as const) {
      for (let step = 1; step <= maxSteps; step += 1) {
        const delta = direction * step;
        const edge = laneChangeEdge(i, k, delta);
        if (!edge) continue;
        const nextState = edge.j * width + (k + delta + maxSteps);
        const nextCost =
          currentCost + (sGrid[edge.j]! - sGrid[i]!) + LANE_CHANGE_PENALTY * Math.abs(delta);
        if (nextCost < dist[nextState]! - 1e-9) {
          dist[nextState] = nextCost;
          prevState[nextState] = state;
          prevPoints[nextState] = edge.points;
          pushHeap(heap, { state: nextState, cost: nextCost + heuristic(edge.j) });
        }
      }
    }
  }

  if (!(dist[goalState]! < Infinity)) return null;

  const states: number[] = [];
  let at = goalState;
  while (at !== -1) {
    states.push(at);
    if (at === startState) break;
    at = prevState[at]!;
  }
  if (states[states.length - 1] !== startState) return null;
  states.reverse();

  const points: WorldPoint[] = [];
  const laneIds: string[] = [];
  appendPoint(points, startCell.point);
  for (const state of states) {
    const i = Math.floor(state / width);
    const k = (state % width) - maxSteps;
    const cell = cellAt(sGrid[i]!, k);
    if (cell.valid) {
      if (laneIds[laneIds.length - 1] !== cell.laneId) laneIds.push(cell.laneId);
    }
    const edge = prevPoints[state];
    if (edge) for (const point of edge) appendPoint(points, point);
  }
  if (points.length < 2) return null;
  return { points, laneIds };
}

/**
 * Plan a lane-following route that avoids stationary obstacles blocking the
 * base route. Returns null when the base route is already clear or when no
 * obstacle-free lane path exists (callers keep the base route).
 */
export function planObstacleAvoidanceRoute(
  net: LaneNetwork,
  baseRoute: LaneRoute,
  obstacles: readonly LaneObstacle[],
  options: { maxLaneOffsetSteps?: number; obstacleMargin?: number } = {},
): LaneRoute | null {
  if (obstacles.length === 0 || baseRoute.points.length < 2) return null;
  if (!(baseRoute.length > 0) || net.lanes.size === 0) return null;
  const margin = options.obstacleMargin ?? OBSTACLE_MARGIN;
  const isClear = createClearanceChecker(obstacles, margin);
  if (!isRouteBlocked(baseRoute, isClear)) return null;

  const maxSteps = options.maxLaneOffsetSteps ?? MAX_LANE_OFFSET_STEPS;
  const result = searchAvoidanceRoute(net, baseRoute, obstacles, maxSteps, margin);
  if (!result) return null;

  const cumDist = [0];
  for (let i = 1; i < result.points.length; i += 1) {
    const a = result.points[i - 1]!;
    const b = result.points[i]!;
    cumDist.push(cumDist[i - 1]! + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const length = cumDist[cumDist.length - 1]!;
  if (!(length > 0)) return null;
  let speedLimit: number | undefined;
  for (const id of result.laneIds) {
    const limit = net.lanes.get(id)?.speedLimit;
    if (limit !== undefined && Number.isFinite(limit)) {
      speedLimit = speedLimit === undefined ? limit : Math.min(speedLimit, limit);
    }
  }
  return {
    laneIds: result.laneIds,
    points: result.points,
    cumDist,
    length,
    speedLimit,
  };
}
