import type {
  LaneHeightRecord,
  LaneSection,
  OpenDriveLane,
  OpenDriveRoad,
  PlanViewGeometry,
  RoadLocation,
  RoadPose,
} from './types';

const EPSILON = 1e-9;

// 8-point Gauss-Legendre quadrature nodes/weights on [-1, 1].
const GAUSS_NODES = [
  -0.9602898564975363, -0.7966664774136267, -0.525532409916329, -0.1834346424956498,
  0.1834346424956498, 0.525532409916329, 0.7966664774136267, 0.9602898564975363,
] as const;
const GAUSS_WEIGHTS = [
  0.1012285362903763, 0.2223810344533745, 0.3137066458778873, 0.362683783378362, 0.362683783378362,
  0.3137066458778873, 0.2223810344533745, 0.1012285362903763,
] as const;

function integrateGauss(f: (t: number) => number, a: number, b: number): number {
  const half = (b - a) / 2;
  if (Math.abs(half) <= EPSILON) return 0;
  const mid = (a + b) / 2;
  let sum = 0;
  for (let i = 0; i < GAUSS_NODES.length; i += 1) {
    sum += GAUSS_WEIGHTS[i]! * f(mid + half * GAUSS_NODES[i]!);
  }
  return half * sum;
}

export function normalizeAngle(angle: number): number {
  if (!Number.isFinite(angle)) return 0;
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

function evalCubic(rec: { a: number; b: number; c: number; d: number }, ds: number): number {
  return rec.a + rec.b * ds + rec.c * ds * ds + rec.d * ds * ds * ds;
}

function pickAtOrBefore<T>(records: T[], s: number, sOf: (rec: T) => number): T | null {
  let chosen: T | null = null;
  for (const rec of records) {
    if (sOf(rec) <= s + EPSILON) chosen = rec;
  }
  return chosen ?? records[0] ?? null;
}

function pickGeometry(road: OpenDriveRoad, s: number): PlanViewGeometry | null {
  const geometries = road.planView;
  if (geometries.length === 0) return null;
  let chosen: PlanViewGeometry | null = null;
  for (const geometry of geometries) {
    if (geometry.s <= s + EPSILON) chosen = geometry;
    else break;
  }
  return chosen ?? geometries[0] ?? null;
}

interface LocalPoint {
  u: number;
  v: number;
  dh: number;
}

function arcLocal(ds: number, curvature: number): LocalPoint {
  if (Math.abs(curvature) < 1e-12) return { u: ds, v: 0, dh: 0 };
  const angle = curvature * ds;
  return {
    u: Math.sin(angle) / curvature,
    v: (1 - Math.cos(angle)) / curvature,
    dh: angle,
  };
}

function spiralLocal(ds: number, length: number, curvStart: number, curvEnd: number): LocalPoint {
  if (length <= EPSILON) return arcLocal(ds, curvStart);
  const theta = (t: number) => curvStart * t + ((curvEnd - curvStart) * t * t) / (2 * length);
  if (ds <= EPSILON) return { u: 0, v: 0, dh: 0 };
  // Subdivide so each quadrature panel spans at most π/4 of curvature angle,
  // keeping the 8-point Gauss rule accurate for long or high-curvature spirals.
  const maxCurvature = Math.max(Math.abs(curvStart), Math.abs(curvEnd));
  const panels = Math.min(4096, Math.max(1, Math.ceil((maxCurvature * ds) / (Math.PI / 4))));
  let u = 0;
  let v = 0;
  for (let i = 0; i < panels; i += 1) {
    const a = (ds * i) / panels;
    const b = (ds * (i + 1)) / panels;
    u += integrateGauss((t) => Math.cos(theta(t)), a, b);
    v += integrateGauss((t) => Math.sin(theta(t)), a, b);
  }
  return { u, v, dh: theta(ds) };
}

function poly3Gradient(b: number, c: number, d: number, u: number): number {
  return b + 2 * c * u + 3 * d * u * u;
}

function poly3ArcLength(b: number, c: number, d: number, u: number): number {
  if (u <= 0) return 0;
  return integrateGauss((t) => Math.hypot(1, poly3Gradient(b, c, d, t)), 0, u);
}

/**
 * OpenDRIVE poly3 `u` is not arc length. Solve ∫₀ᵘ √(1 + (dv/du)²) du = s
 * by bisection; because the integrand is ≥ 1 the root always lies in [0, s].
 */
function solvePoly3ArcLength(b: number, c: number, d: number, ds: number): number {
  if (ds <= EPSILON) return 0;
  let lo = 0;
  let hi = ds;
  for (let i = 0; i < 48; i += 1) {
    const mid = (lo + hi) / 2;
    const value = poly3ArcLength(b, c, d, mid);
    if (Math.abs(value - ds) <= 1e-11) return mid;
    if (value < ds) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function poly3Local(ds: number, geom: PlanViewGeometry): LocalPoint {
  const a = geom.a ?? 0;
  const b = geom.b ?? 0;
  const c = geom.c ?? 0;
  const d = geom.d ?? 0;
  const u = solvePoly3ArcLength(b, c, d, ds);
  const v = a + b * u + c * u * u + d * u * u * u;
  return { u, v, dh: Math.atan(poly3Gradient(b, c, d, u)) };
}

function paramPoly3Local(ds: number, geom: PlanViewGeometry): LocalPoint {
  const length = geom.length;
  let p = ds;
  if (geom.pRange !== 'arcLength') p = length > EPSILON ? ds / length : 0;
  const p2 = p * p;
  const p3 = p2 * p;
  const u = (geom.aU ?? 0) + (geom.bU ?? 0) * p + (geom.cU ?? 0) * p2 + (geom.dU ?? 0) * p3;
  const v = (geom.aV ?? 0) + (geom.bV ?? 0) * p + (geom.cV ?? 0) * p2 + (geom.dV ?? 0) * p3;
  const du = (geom.bU ?? 0) + 2 * (geom.cU ?? 0) * p + 3 * (geom.dU ?? 0) * p2;
  const dv = (geom.bV ?? 0) + 2 * (geom.cV ?? 0) * p + 3 * (geom.dV ?? 0) * p2;
  return { u, v, dh: du === 0 && dv === 0 ? 0 : Math.atan2(dv, du) };
}

/** Evaluate one planView geometry at ds measured from its start. */
export function evaluateGeometryLocal(geom: PlanViewGeometry, ds: number): LocalPoint {
  if (geom.kind === 'line') return { u: ds, v: 0, dh: 0 };
  const clamped = Math.min(Math.max(ds, 0), Math.max(geom.length, 0));
  if (geom.kind === 'arc') {
    const curvature = geom.curvature ?? (geom.radius ? 1 / geom.radius : 0);
    return arcLocal(clamped, curvature);
  }
  if (geom.kind === 'spiral') {
    return spiralLocal(clamped, geom.length, geom.curvStart ?? 0, geom.curvEnd ?? 0);
  }
  if (geom.kind === 'poly3') return poly3Local(clamped, geom);
  return paramPoly3Local(clamped, geom);
}

export function elevationAt(road: OpenDriveRoad, s: number): number | undefined {
  const rec = pickAtOrBefore(road.elevation, s, (r) => r.s);
  if (!rec) return undefined;
  return evalCubic(rec, Math.max(s - rec.s, 0));
}

/** Superelevation (roll angle in radians) at road coordinate s; undefined when no profile exists. */
export function superelevationAt(road: OpenDriveRoad, s: number): number | undefined {
  const rec = pickAtOrBefore(road.superelevation, s, (r) => r.s);
  if (!rec) return undefined;
  return evalCubic(rec, Math.max(s - rec.s, 0));
}

export interface LaneHeightBounds {
  inner: number;
  outer: number;
}

/** Linearly interpolated lane `<height>` offset (inner/outer edge) at road coordinate s. */
export function laneHeightRangeAt(lane: OpenDriveLane, s: number): LaneHeightBounds | undefined {
  const heights: LaneHeightRecord[] | undefined = lane.height;
  if (!heights || heights.length === 0) return undefined;
  const localS = s - (lane.sectionS ?? 0);
  const first = heights[0]!;
  if (localS <= first.sOffset) return { inner: first.inner, outer: first.outer };
  for (let i = 1; i < heights.length; i += 1) {
    const prev = heights[i - 1]!;
    const next = heights[i]!;
    if (localS <= next.sOffset) {
      const span = next.sOffset - prev.sOffset;
      if (span <= EPSILON) return { inner: next.inner, outer: next.outer };
      const t = (localS - prev.sOffset) / span;
      return {
        inner: prev.inner + (next.inner - prev.inner) * t,
        outer: prev.outer + (next.outer - prev.outer) * t,
      };
    }
  }
  const last = heights[heights.length - 1]!;
  return { inner: last.inner, outer: last.outer };
}

/** Effective road length (falls back to the planView extent when length is unset). */
export function effectiveRoadLength(road: OpenDriveRoad): number {
  if (road.length > 0) return road.length;
  let end = 0;
  for (const geom of road.planView) end = Math.max(end, geom.s + geom.length);
  return end;
}

export function evaluateRoadPose(road: OpenDriveRoad, s: number): RoadPose {
  const geom = pickGeometry(road, s);
  if (!geom) {
    const z = elevationAt(road, s);
    return z === undefined ? { x: 0, y: 0, h: 0 } : { x: 0, y: 0, z, h: 0 };
  }
  const local = evaluateGeometryLocal(geom, s - geom.s);
  const cosH = Math.cos(geom.hdg);
  const sinH = Math.sin(geom.hdg);
  const pose: RoadPose = {
    x: geom.x + local.u * cosH - local.v * sinH,
    y: geom.y + local.u * sinH + local.v * cosH,
    h: normalizeAngle(geom.hdg + local.dh),
  };
  const z = elevationAt(road, s);
  if (z !== undefined) pose.z = z;
  return pose;
}

/** Lateral shift of all lanes from the reference line (laneOffset polynomials). */
export function laneOffsetAt(road: OpenDriveRoad, s: number): number {
  const rec = pickAtOrBefore(road.laneOffsets, s, (r) => r.sOffset);
  if (!rec) return 0;
  return evalCubic(rec, Math.max(s - rec.sOffset, 0));
}

export function laneWidthAt(lane: OpenDriveLane, s: number): number {
  const localS = s - (lane.sectionS ?? 0);
  const rec = pickAtOrBefore(lane.width, localS, (r) => r.sOffset);
  if (!rec) return 0;
  return evalCubic(rec, Math.max(localS - rec.sOffset, 0));
}

export function findLaneSection(road: OpenDriveRoad, s: number): LaneSection | null {
  const section = pickAtOrBefore(road.laneSections, s, (sec) => sec.s);
  return section;
}

export interface LaneBounds {
  innerT: number;
  outerT: number;
}

function borderAt(lane: OpenDriveLane, sectionS: number, s: number): number | null {
  const localS = s - sectionS;
  const rec = pickAtOrBefore(lane.border, localS, (r) => r.sOffset);
  if (!rec) return null;
  return evalCubic(rec, Math.max(localS - rec.sOffset, 0));
}

/** Inner/outer lateral bounds (t) of a lane at s. */
export function laneBoundsAt(road: OpenDriveRoad, laneId: number, s: number): LaneBounds | null {
  const section = findLaneSection(road, s);
  if (!section) return null;
  const base = laneOffsetAt(road, s);
  if (laneId === 0) {
    return section.center ? { innerT: base, outerT: base } : null;
  }
  const side = laneId > 0 ? section.left : section.right;
  const lanes = side
    .filter((lane) => lane.id !== 0)
    .sort((a, b) => Math.abs(a.id) - Math.abs(b.id));
  let innerT = base;
  for (const lane of lanes) {
    const sign = lane.id > 0 ? 1 : -1;
    const border = borderAt(lane, section.s, s);
    const outerT =
      border !== null ? base + border : innerT + sign * Math.max(laneWidthAt(lane, s), 0);
    if (lane.id === laneId) return { innerT, outerT };
    innerT = outerT;
  }
  return null;
}

export function laneCenterOffset(road: OpenDriveRoad, laneId: number, s: number): number | null {
  const bounds = laneBoundsAt(road, laneId, s);
  if (!bounds) return null;
  return (bounds.innerT + bounds.outerT) / 2;
}

export function roadPointToWorld(road: OpenDriveRoad, s: number, t: number): RoadPose {
  const pose = evaluateRoadPose(road, s);
  const sinH = Math.sin(pose.h);
  const cosH = Math.cos(pose.h);
  const roll = superelevationAt(road, s);
  const cosRoll = roll === undefined ? 1 : Math.cos(roll);
  const lateral = t * cosRoll;
  const result: RoadPose = {
    x: pose.x - sinH * lateral,
    y: pose.y + cosH * lateral,
    h: pose.h,
  };
  const z = roll === undefined ? pose.z : (pose.z ?? 0) + t * Math.sin(roll);
  if (z !== undefined) result.z = z;
  return result;
}

export function laneCenterPose(
  road: OpenDriveRoad,
  laneId: number,
  s: number,
  offset = 0,
): RoadPose | null {
  const center = laneCenterOffset(road, laneId, s);
  if (center === null) return null;
  return roadPointToWorld(road, s, center + offset);
}

export interface LaneBoundaryPoses {
  innerT: number;
  outerT: number;
  inner: RoadPose;
  outer: RoadPose;
}

export function laneBoundaries(
  road: OpenDriveRoad,
  laneId: number,
  s: number,
): LaneBoundaryPoses | null {
  const bounds = laneBoundsAt(road, laneId, s);
  if (!bounds) return null;
  return {
    innerT: bounds.innerT,
    outerT: bounds.outerT,
    inner: roadPointToWorld(road, s, bounds.innerT),
    outer: roadPointToWorld(road, s, bounds.outerT),
  };
}

export interface RoadProjection {
  location: RoadLocation;
  distance: number;
}

function distanceSquaredAt(road: OpenDriveRoad, s: number, x: number, y: number): number {
  const pose = evaluateRoadPose(road, s);
  const dx = pose.x - x;
  const dy = pose.y - y;
  return dx * dx + dy * dy;
}

/** Nearest point on the road reference line: sampling + golden-section refinement. */
export function projectPointOntoRoad(road: OpenDriveRoad, x: number, y: number): RoadProjection {
  const length = effectiveRoadLength(road);
  if (length <= EPSILON) {
    const pose = evaluateRoadPose(road, 0);
    const heading = pose.h;
    const t = -(x - pose.x) * Math.sin(heading) + (y - pose.y) * Math.cos(heading);
    return {
      location: { roadId: road.id, s: 0, t, heading },
      distance: Math.hypot(pose.x - x, pose.y - y),
    };
  }

  const sampleCount = Math.min(1025, Math.max(33, Math.ceil(length / 0.5) + 1));
  let bestS = 0;
  let bestD2 = Infinity;
  for (let i = 0; i < sampleCount; i += 1) {
    const s = (length * i) / (sampleCount - 1);
    const d2 = distanceSquaredAt(road, s, x, y);
    if (d2 < bestD2) {
      bestD2 = d2;
      bestS = s;
    }
  }

  const step = length / (sampleCount - 1);
  let lo = Math.max(0, bestS - step);
  let hi = Math.min(length, bestS + step);
  const invPhi = (Math.sqrt(5) - 1) / 2;
  let c = hi - invPhi * (hi - lo);
  let d = lo + invPhi * (hi - lo);
  let fc = distanceSquaredAt(road, c, x, y);
  let fd = distanceSquaredAt(road, d, x, y);
  for (let i = 0; i < 48; i += 1) {
    if (fc < fd) {
      hi = d;
      d = c;
      fd = fc;
      c = hi - invPhi * (hi - lo);
      fc = distanceSquaredAt(road, c, x, y);
    } else {
      lo = c;
      c = d;
      fc = fd;
      d = lo + invPhi * (hi - lo);
      fd = distanceSquaredAt(road, d, x, y);
    }
  }

  const s = (lo + hi) / 2;
  const pose = evaluateRoadPose(road, s);
  const heading = pose.h;
  const dx = x - pose.x;
  const dy = y - pose.y;
  const t = -dx * Math.sin(heading) + dy * Math.cos(heading);
  return {
    location: { roadId: road.id, s, t, heading },
    distance: Math.hypot(dx, dy),
  };
}

export function worldToRoad(road: OpenDriveRoad, x: number, y: number): RoadLocation {
  return projectPointOntoRoad(road, x, y).location;
}

export interface NearestLane {
  laneId: number;
  centerT: number;
}

export function findNearestLane(road: OpenDriveRoad, s: number, t: number): NearestLane | null {
  const section = findLaneSection(road, s);
  if (!section) return null;
  const candidates = [...section.left, ...section.right];
  if (candidates.length === 0) {
    if (!section.center) return null;
    return { laneId: 0, centerT: laneOffsetAt(road, s) };
  }
  let best: NearestLane | null = null;
  let bestScore = Infinity;
  for (const lane of candidates) {
    const bounds = laneBoundsAt(road, lane.id, s);
    if (!bounds) continue;
    const lo = Math.min(bounds.innerT, bounds.outerT);
    const hi = Math.max(bounds.innerT, bounds.outerT);
    const gap = t < lo ? lo - t : t > hi ? t - hi : 0;
    const centerT = (bounds.innerT + bounds.outerT) / 2;
    const score = gap + Math.abs(t - centerT) * 1e-6;
    if (score < bestScore) {
      bestScore = score;
      best = { laneId: lane.id, centerT };
    }
  }
  return best;
}
