/**
 * Apollo `sim_map_generator` equivalent.
 *
 * Mirrors modules/map/tools/sim_map_generator.cc:
 *   - clear lane left/right/left_road/right_road samples
 *   - downsample lane central_curve / left_boundary.curve / right_boundary.curve
 *     by angle (1 degree) then by distance (5 m, or 1 m for steep turns > 80°)
 *   - keep every other map field and header unchanged
 *
 * Coordinates are expected in the map's projected ENU meters (the same space
 * Apollo's generator operates in).
 */

interface RawPoint {
  x?: number;
  y?: number;
  z?: number;
}

interface RawCurveSegment {
  line_segment?: { point?: RawPoint[] };
  [key: string]: unknown;
}

interface RawCurve {
  segment?: RawCurveSegment[];
  [key: string]: unknown;
}

interface RawLaneBoundary {
  curve?: RawCurve;
  [key: string]: unknown;
}

interface RawLane {
  central_curve?: RawCurve;
  left_boundary?: RawLaneBoundary;
  right_boundary?: RawLaneBoundary;
  [key: string]: unknown;
}

const DEFAULT_ANGLE_THRESHOLD = 0;
const DEFAULT_DOWNSAMPLE_DISTANCE = 5;
const DEFAULT_STEEP_TURN_DOWNSAMPLE_DISTANCE = 1;
const STEEP_TURN_COS = Math.cos((80 * Math.PI) / 180);

export interface SimMapOptions {
  /** Angle threshold in radians; 0 keeps every point before distance sampling. */
  angleThreshold?: number;
  downsampleDistance?: number;
  steepTurnDownsampleDistance?: number;
}

function pathAngle(points: readonly RawPoint[], start: number, end: number): number {
  if (start >= points.length - 1 || end >= points.length - 1 || start >= end) return 0;
  const startPoint = points[start]!;
  const startNext = points[start + 1]!;
  const endPoint = points[end]!;
  const endNext = points[end + 1]!;
  const sx = (startNext.x ?? 0) - (startPoint.x ?? 0);
  const sy = (startNext.y ?? 0) - (startPoint.y ?? 0);
  const ex = (endNext.x ?? 0) - (endPoint.x ?? 0);
  const ey = (endNext.y ?? 0) - (endPoint.y ?? 0);
  const sn = Math.hypot(sx, sy);
  const en = Math.hypot(ex, ey);
  if (sn === 0 || en === 0) return 0;
  const angle = Math.acos((sx * ex + sy * ey) / (sn * en));
  return Number.isNaN(angle) ? 0 : angle;
}

function downsampleByAngle(points: readonly RawPoint[], threshold: number): number[] {
  if (points.length === 0) return [];
  const indices = [0];
  if (points.length > 1) {
    let start = 0;
    let end = 1;
    let accumulated = 0;
    while (end + 1 < points.length) {
      accumulated += Math.abs(pathAngle(points, start, end));
      if (accumulated > threshold) {
        indices.push(end);
        start = end;
        accumulated = 0;
      }
      end++;
    }
    indices.push(end);
  }
  return indices;
}

function isSteepTurn(points: readonly RawPoint[]): boolean {
  const first = points[0]!;
  const second = points[1]!;
  const beforeLast = points[points.length - 2]!;
  const last = points[points.length - 1]!;
  const sx = (second.x ?? 0) - (first.x ?? 0);
  const sy = (second.y ?? 0) - (first.y ?? 0);
  const ex = (last.x ?? 0) - (beforeLast.x ?? 0);
  const ey = (last.y ?? 0) - (beforeLast.y ?? 0);
  const sn = Math.hypot(sx, sy);
  const en = Math.hypot(ex, ey);
  const dot = sn > 0 && en > 0 ? (sx * ex + sy * ey) / (sn * en) : 1;
  return dot <= STEEP_TURN_COS;
}

function distanceIndices(points: readonly RawPoint[], rate: number): number[] {
  const indices = [0];
  let accumulated = 0;
  for (let pos = 1; pos < points.length - 1; pos++) {
    const prev = points[pos - 1]!;
    const current = points[pos]!;
    accumulated += Math.hypot((current.x ?? 0) - (prev.x ?? 0), (current.y ?? 0) - (prev.y ?? 0));
    if (accumulated > rate) {
      indices.push(pos);
      accumulated = 0;
    }
  }
  indices.push(points.length - 1);
  return indices;
}

function downsampleByDistance(
  points: readonly RawPoint[],
  distance: number,
  steepDistance: number,
): number[] {
  if (points.length <= 4) return points.map((_point, index) => index);
  return distanceIndices(points, isSteepTurn(points) ? steepDistance : distance);
}

export function downsampleCurve(curve: RawCurve, options: SimMapOptions = {}): RawCurve {
  const segments = curve.segment;
  if (!Array.isArray(segments) || segments.length === 0) return curve;
  const first = segments[0];
  if (!first) return curve;
  const points = first.line_segment?.point;
  if (!Array.isArray(points) || points.length < 2) return curve;
  const angleThreshold = options.angleThreshold ?? DEFAULT_ANGLE_THRESHOLD;
  const angleIndices =
    angleThreshold > 0
      ? downsampleByAngle(points, angleThreshold)
      : points.map((_point, index) => index);
  const anglePoints = angleIndices.map((index) => points[index]!);
  const distanceIndices = downsampleByDistance(
    anglePoints,
    options.downsampleDistance ?? DEFAULT_DOWNSAMPLE_DISTANCE,
    options.steepTurnDownsampleDistance ?? DEFAULT_STEEP_TURN_DOWNSAMPLE_DISTANCE,
  );
  const downsampled = distanceIndices.map((index) => anglePoints[index]!);
  const nextFirst: RawCurveSegment = {
    ...first,
    line_segment: { ...(first.line_segment ?? {}), point: downsampled },
  };
  return {
    ...curve,
    segment: [nextFirst, ...segments.slice(1)],
  };
}

function downsampleBoundary(
  boundary: RawLaneBoundary | undefined,
  options: SimMapOptions,
): RawLaneBoundary | undefined {
  if (!boundary?.curve) return boundary;
  return { ...boundary, curve: downsampleCurve(boundary.curve, options) };
}

function downsampleLane(lane: RawLane, options: SimMapOptions): RawLane {
  const next: RawLane = { ...lane };
  delete next.left_sample;
  delete next.right_sample;
  delete next.left_road_sample;
  delete next.right_road_sample;
  if (lane.central_curve) next.central_curve = downsampleCurve(lane.central_curve, options);
  const left = downsampleBoundary(lane.left_boundary, options);
  if (left) next.left_boundary = left;
  const right = downsampleBoundary(lane.right_boundary, options);
  if (right) next.right_boundary = right;
  return next;
}

/** Build a sim_map from a projected (ENU) Apollo Map object. */
export function buildSimMap(
  enuMap: Record<string, unknown>,
  options: SimMapOptions = {},
): Record<string, unknown> {
  const lanes = enuMap.lane;
  if (!Array.isArray(lanes)) return enuMap;
  return {
    ...enuMap,
    lane: lanes.map((lane) => downsampleLane(lane as RawLane, options)),
  };
}
