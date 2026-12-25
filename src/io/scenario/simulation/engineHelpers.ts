import type { ScenarioDoc, ScenarioObstacle, TrajectoryVertex, WorldPoint } from '@/types/scenario';
import type { LaneNetwork, LanePath, WorldsimConfigs } from './types';
import type { EgoPathData, PathData, SimPose } from './engineTypes';

const EPS = 1e-9;
const HEADING_PENALTY = 10;
const MAX_LANE_CHAIN = 32;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Compensated (Kahan) arc-length addition to keep long integrations drift-free. */
export function kahanAdd(sum: number, comp: number, delta: number): { sum: number; comp: number } {
  const y = delta - comp;
  const next = sum + y;
  return { sum: next, comp: next - sum - y };
}

export function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

export function normalizeAngle(angle: number): number {
  const twoPi = Math.PI * 2;
  let wrapped = angle % twoPi;
  if (wrapped > Math.PI) wrapped -= twoPi;
  if (wrapped <= -Math.PI) wrapped += twoPi;
  return wrapped;
}

export function lerpAngle(a: number, b: number, frac: number): number {
  return normalizeAngle(a + normalizeAngle(b - a) * frac);
}

export function poseFromPoint(point: WorldPoint): SimPose {
  const h = finiteNumber(point.h);
  return h === undefined ? { x: point.x, y: point.y } : { x: point.x, y: point.y, h };
}

/** classic 段速度：两端 speed 均值（都缺则 null）。 */
export function segmentClassicSpeed(a: TrajectoryVertex, b: TrajectoryVertex): number | null {
  const sa = finiteNumber(a.speed);
  const sb = finiteNumber(b.speed);
  if (sa !== undefined && sb !== undefined) return Math.max((sa + sb) / 2, 0.1);
  if (sa !== undefined) return Math.max(sa, 0.1);
  if (sb !== undefined) return Math.max(sb, 0.1);
  return null;
}

export interface TrajectoryPathData extends PathData {
  /** Per-segment baseline speed when any vertex carries `speed` (classic) or `v` (OS). */
  segSpeeds: number[] | null;
}

function finiteVertices(vertices: readonly TrajectoryVertex[]): TrajectoryVertex[] {
  return vertices.filter((v) => Number.isFinite(v.x) && Number.isFinite(v.y));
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

function buildSegmentSpeeds(
  verts: readonly TrajectoryVertex[],
  initialSpeed: number,
): number[] | null {
  const classic = verts.some((v) => finiteNumber(v.speed) !== undefined);
  if (classic) {
    const out: number[] = [];
    for (let i = 1; i < verts.length; i += 1) {
      const speed = segmentClassicSpeed(verts[i - 1]!, verts[i]!) ?? Math.max(initialSpeed, 0.1);
      out.push(Math.max(speed, 0.1));
    }
    return out;
  }
  const hasV = verts.some((v) => finiteNumber(v.v) !== undefined);
  if (!hasV) return null;
  const base = finiteNumber(initialSpeed) ?? 0;
  const vertexSpeeds: number[] = [];
  let previous = base;
  for (let i = 0; i < verts.length; i += 1) {
    const v = finiteNumber(verts[i]!.v);
    if (v !== undefined) {
      previous = v;
      vertexSpeeds.push(v);
    } else if (i === 0) {
      vertexSpeeds.push(base);
      previous = base;
    } else {
      vertexSpeeds.push(previous);
    }
  }
  const out: number[] = [];
  for (let i = 1; i < vertexSpeeds.length; i += 1) {
    const avg = (vertexSpeeds[i - 1]! + vertexSpeeds[i]!) / 2;
    out.push(Math.max(avg, 0.1));
  }
  return out;
}

/** Build a trajectory polyline + per-segment baseline speeds for a doc obstacle. */
export function buildTrajectoryPath(ob: ScenarioObstacle): TrajectoryPathData | null {
  if (!ob.moving || ob.trajectory.length < 2) return null;
  const verts = finiteVertices(ob.trajectory);
  if (verts.length < 2) return null;
  const points: WorldPoint[] = verts.map((v) => poseFromPoint(v));
  const cumDist = cumulativeDistance(points);
  const length = cumDist[cumDist.length - 1]!;
  if (!(length > EPS)) return null;
  return { points, cumDist, length, segSpeeds: buildSegmentSpeeds(verts, ob.initialSpeed) };
}

/** Build a deduplicated polyline from arbitrary world points. */
export function makePath(rawPoints: readonly WorldPoint[]): PathData | null {
  const points: WorldPoint[] = [];
  for (const point of rawPoints) {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) continue;
    const last = points[points.length - 1];
    if (last && Math.hypot(last.x - point.x, last.y - point.y) <= EPS) continue;
    points.push(poseFromPoint(point));
  }
  if (points.length < 2) return null;
  const cumDist = cumulativeDistance(points);
  const length = cumDist[cumDist.length - 1]!;
  if (!(length > EPS)) return null;
  return { points, cumDist, length };
}

function segmentIndexForDistance(cumDist: readonly number[], s: number): number {
  let i = 0;
  const last = cumDist.length - 2;
  while (i < last && cumDist[i + 1]! <= s) i += 1;
  return i;
}

function segmentHeading(points: readonly WorldPoint[], index: number): number | undefined {
  const a = points[index];
  const b = points[index + 1];
  if (!a || !b) return undefined;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (dx * dx + dy * dy <= EPS * EPS) return undefined;
  return Math.atan2(dy, dx);
}

function firstHeading(points: readonly WorldPoint[]): number | undefined {
  for (let i = 0; i < points.length - 1; i += 1) {
    const h = segmentHeading(points, i);
    if (h !== undefined) return h;
  }
  return undefined;
}

function lastHeading(points: readonly WorldPoint[]): number | undefined {
  for (let i = points.length - 2; i >= 0; i -= 1) {
    const h = segmentHeading(points, i);
    if (h !== undefined) return h;
  }
  return undefined;
}

/** Sample a polyline at arc length `s`; heading at an exact vertex uses the next segment. */
export function samplePath(path: PathData, s: number): SimPose {
  const { points, cumDist, length } = path;
  if (points.length === 0) return { x: 0, y: 0 };
  const first = points[0]!;
  if (points.length === 1 || length <= EPS) return poseFromPoint(first);
  const d = clamp(Number.isFinite(s) ? s : 0, 0, length);
  if (d <= EPS) {
    const h = firstHeading(points);
    return h === undefined ? { x: first.x, y: first.y } : { x: first.x, y: first.y, h };
  }
  if (d >= length - EPS) {
    const last = points[points.length - 1]!;
    const h = lastHeading(points);
    return h === undefined ? { x: last.x, y: last.y } : { x: last.x, y: last.y, h };
  }
  const i = segmentIndexForDistance(cumDist, d);
  const a = points[i]!;
  const b = points[i + 1]!;
  const span = cumDist[i + 1]! - cumDist[i]!;
  const frac = span > EPS ? clamp((d - cumDist[i]!) / span, 0, 1) : 0;
  const h = segmentHeading(points, i);
  const pose: SimPose = { x: a.x + (b.x - a.x) * frac, y: a.y + (b.y - a.y) * frac };
  if (h !== undefined) pose.h = h;
  return pose;
}

/** Segment index whose speed applies at arc length `s` (next segment at exact vertices). */
export function segmentIndexAtDistance(cumDist: readonly number[], s: number): number {
  return segmentIndexForDistance(cumDist, s);
}

/** Build the analytic ego polyline start → waypoints → end. */
export function buildEgoPath(doc: ScenarioDoc): EgoPathData | null {
  if (!doc.ego.start && !doc.ego.end) return null;
  const raw: Array<WorldPoint | undefined> = [doc.ego.start, ...doc.ego.waypoints, doc.ego.end];
  const points: WorldPoint[] = [];
  for (const point of raw) {
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) continue;
    const prev = points[points.length - 1];
    // routingRequest commonly repeats start/end; avoid zero-length segments.
    if (prev && Math.hypot(prev.x - point.x, prev.y - point.y) <= 1e-3) continue;
    points.push(poseFromPoint(point));
  }
  if (points.length === 0) return null;
  if (points.length === 1) {
    return { points, cumDist: [0], length: 0, singlePose: poseFromPoint(points[0]!) };
  }
  const cumDist = cumulativeDistance(points);
  const length = cumDist[cumDist.length - 1]!;
  return { points, cumDist, length, singlePose: null };
}

/** Distance over which a uniform-path ego turns from start.heading to the path tangent. */
const EGO_TURN_IN_DISTANCE = 10;

function blendInitialHeading(path: EgoPathData, pose: SimPose, s: number): SimPose {
  if (pose.h === undefined) return pose;
  const startHeading = finiteNumber(path.points[0]?.h);
  if (startHeading === undefined || s >= EGO_TURN_IN_DISTANCE) return pose;
  const t = clamp(s / EGO_TURN_IN_DISTANCE, 0, 1);
  const weight = t * t * (3 - 2 * t);
  return { ...pose, h: lerpAngle(startHeading, pose.h, weight) };
}

export function sampleUniformEgo(
  path: EgoPathData | null,
  duration: number,
  t: number,
): SimPose | null {
  if (!path) return null;
  if (path.singlePose || path.points.length < 2 || path.length <= EPS) {
    return path.singlePose ?? poseFromPoint(path.points[0]!);
  }
  const frac = clamp(t / Math.max(duration, 1e-6), 0, 1);
  const s = path.length * frac;
  return blendInitialHeading(path, samplePath(path, s), s);
}

export function egoUniformDistance(path: EgoPathData | null, duration: number, t: number): number {
  if (!path || path.singlePose || path.length <= EPS) return 0;
  return path.length * clamp(t / Math.max(duration, 1e-6), 0, 1);
}

export function egoUniformForwardSpeed(
  path: EgoPathData | null,
  duration: number,
  t: number,
): number {
  if (!path || path.singlePose || path.length <= EPS) return 0;
  if (t < 0 || t >= duration) return 0;
  return path.length / Math.max(duration, 1e-6);
}

// ─── Intelligent lane following ──────────────────────────────────────────────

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
    if (best === null || score < best.score) {
      best = { path, projection, score };
    }
  }
  return best;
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
  const out: WorldPoint[] = [];
  const startPoint = samplePath({ points: [...points], cumDist: [...cumDist], length }, start);
  out.push(startPoint);
  if (end <= start + EPS) return out;
  for (let i = 0; i < points.length; i += 1) {
    const d = cumDist[i]!;
    if (d <= start + EPS || d >= end - EPS) continue;
    out.push(poseFromPoint(points[i]!));
  }
  const endPoint = samplePath({ points: [...points], cumDist: [...cumDist], length }, end);
  const last = out[out.length - 1]!;
  if (Math.hypot(last.x - endPoint.x, last.y - endPoint.y) > EPS) out.push(endPoint);
  return out;
}

function appendPoints(target: WorldPoint[], source: readonly WorldPoint[]): void {
  for (const point of source) {
    const last = target[target.length - 1];
    if (last && Math.hypot(last.x - point.x, last.y - point.y) <= EPS) continue;
    target.push({ x: point.x, y: point.y });
  }
}

function successorScore(
  lane: LanePath,
  reference: WorldPoint,
  heading: number | undefined,
): number {
  const first = lane.points[0]!;
  const second = lane.points[1]!;
  let score = Math.hypot(first.x - reference.x, first.y - reference.y);
  if (heading !== undefined) {
    const dx = second.x - first.x;
    const dy = second.y - first.y;
    const span = Math.hypot(dx, dy);
    if (span > EPS) {
      const dot = (dx / span) * Math.cos(heading) + (dy / span) * Math.sin(heading);
      score += (1 - dot) * HEADING_PENALTY;
    }
  }
  return score;
}

function chooseSuccessor(
  lanes: ReadonlyMap<string, LanePath>,
  current: LanePath,
  reference: WorldPoint,
  heading: number | undefined,
  visited: Set<string>,
): LanePath | null {
  let best: LanePath | null = null;
  let bestScore = Infinity;
  for (const id of current.successorIds) {
    if (visited.has(id)) continue;
    const lane = lanes.get(id);
    if (!lane || lane.points.length < 2) continue;
    const score = successorScore(lane, reference, heading);
    if (score < bestScore) {
      best = lane;
      bestScore = score;
    }
  }
  return best;
}

const intelligentPathCache = new WeakMap<LaneNetwork, WeakMap<ScenarioObstacle, PathData | null>>();

/**
 * A vehicle with a single-vertex trajectory is treated as an intelligent
 * lane-following agent only when it can actually move (initial speed or a
 * speed-changing event). Stationary barrier vehicles must keep their authored
 * pose instead of snapping onto the nearest lane centerline.
 */
export function isIntelligentCandidate(ob: ScenarioObstacle): boolean {
  if (ob.kind !== 'vehicle' || ob.trajectory.length >= 2) return false;
  if (ob.moving) return true;
  if ((finiteNumber(ob.initialSpeed) ?? 0) > 0) return true;
  return ob.events.some((event) => {
    const actions = event.actions && event.actions.length > 0 ? event.actions : [event.action];
    return actions.some((action) => {
      if (action.kind !== 'speed') return false;
      return action.relativeTargetSpeed
        ? action.relativeTargetSpeed.value > 0
        : (finiteNumber(action.targetSpeed) ?? 0) > 0;
    });
  });
}

/** Follow the nearest lane forward through successorIds (greedy start/heading). */
export function buildIntelligentLanePath(
  ob: ScenarioObstacle,
  lanes: LaneNetwork,
): PathData | null {
  let byObstacle = intelligentPathCache.get(lanes);
  if (!byObstacle) {
    byObstacle = new WeakMap();
    intelligentPathCache.set(lanes, byObstacle);
  }
  const cached = byObstacle.get(ob);
  if (cached !== undefined) return cached;

  const result = computeIntelligentLanePath(ob, lanes);
  byObstacle.set(ob, result);
  return result;
}

function computeIntelligentLanePath(ob: ScenarioObstacle, lanes: LaneNetwork): PathData | null {
  const reference =
    finiteNumber(ob.position.x) !== undefined && finiteNumber(ob.position.y) !== undefined
      ? ob.position
      : ob.trajectory[0];
  if (!reference) return null;
  const heading = finiteNumber(reference.h);
  const start = findNearestLane(lanes.lanes, reference, heading);
  if (!start) return null;

  const points: WorldPoint[] = [];
  appendPoints(
    points,
    slicePolyline(start.path.points, start.path.cumDist, start.projection.s, start.path.length),
  );
  const visited = new Set<string>([start.path.id]);
  let current: LanePath = start.path;
  for (let chain = 0; chain < MAX_LANE_CHAIN; chain += 1) {
    const last = points[points.length - 1];
    if (!last) break;
    const lastSegment = points.length >= 2 ? points[points.length - 2]! : undefined;
    const dirHeading = lastSegment
      ? Math.atan2(last.y - lastSegment.y, last.x - lastSegment.x)
      : heading;
    const next = chooseSuccessor(lanes.lanes, current, last, dirHeading, visited);
    if (!next) break;
    visited.add(next.id);
    appendPoints(points, next.points);
    current = next;
  }
  return makePath(points);
}

/** FNV-1a 32-bit deterministic unit value in [0, 1). */
export function hashUnitString(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) / 0x100000000;
}

export function desiredSpeedForIntelligent(ob: ScenarioObstacle, configs: WorldsimConfigs): number {
  const cfg = configs.intelligentObstacle;
  let min = finiteNumber(cfg?.cruiseSpeedMin) ?? 10;
  let max = finiteNumber(cfg?.cruiseSpeedMax) ?? 15;
  if (min > max) {
    const swap = min;
    min = max;
    max = swap;
  }
  return min + (max - min) * hashUnitString(ob.uid);
}

export function laneWidthOf(configs: WorldsimConfigs): number {
  return finiteNumber(configs.intelligentObstacle?.laneWidth) ?? 3.5;
}
