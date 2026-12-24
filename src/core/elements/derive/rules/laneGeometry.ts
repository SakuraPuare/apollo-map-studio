import type { Curve, LaneEntity, LaneSampleAssociation } from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import { DEFAULT_LANE_HALF_WIDTH } from '@/config/mapConstants';
import { curvePoints } from '@/core/geometry/apolloCompile/laneBoundaryGeometry';
import { offsetPolylineVariableDeg } from '@/core/geometry/apolloCompile/offsetPolyline';
import { pointsToCurve } from '@/core/geometry/apolloCompile/conversions';
import { DEG_TO_M } from '@/core/geometry/apolloCompile/projection';
import { haversineMeters, polylineLengthMeters } from '@/lib/geo';

/** Max perpendicular deviation (m) from the chord still treated as straight. */
const STRAIGHT_TOLERANCE_M = 0.05;
/** Min lateral distance (m) from the centerline to trust mirror detection. */
const MIN_LATERAL_SIGN_M = 0.05;
/** Max lateral distance (m) from the centerline; beyond this a boundary is stale, not mirrored. */
const MAX_LATERAL_SIGN_M = 20;

function cumulativeS(points: readonly GeoPoint[]): number[] {
  const out: number[] = new Array(points.length);
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    if (i > 0) total += haversineMeters(points[i - 1]!, points[i]!);
    out[i] = total;
  }
  return out;
}

function sortedSamples(
  samples: readonly LaneSampleAssociation[],
): readonly LaneSampleAssociation[] {
  return samples.length > 1 ? samples.toSorted((a, b) => a.s - b.s) : samples;
}

function widthsAtPoints(
  samples: readonly LaneSampleAssociation[],
  sValues: readonly number[],
  fallback: number,
): number[] {
  if (samples.length === 0) return sValues.map(() => fallback);
  if (samples.length === 1) return sValues.map(() => samples[0]!.width);
  // Same point count: keep the per-point width profile attached to vertices
  // (s is rewritten to the new geometry downstream).
  if (samples.length === sValues.length) return samples.map((sample) => sample.width);

  const sorted = sortedSamples(samples);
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

function scaleBoundaryTypes(
  entries: LaneEntity['leftBoundary']['boundaryType'],
  oldLength: number | undefined,
  newLength: number,
): LaneEntity['leftBoundary']['boundaryType'] {
  if (entries.length === 0 || oldLength === undefined || oldLength <= 1e-9) return entries;
  if (Math.abs(oldLength - newLength) <= 1e-9) return entries;
  const ratio = newLength / oldLength;
  let changed = false;
  const scaled = entries.map((entry) => {
    if (entry.s === undefined) return entry;
    const nextS = Math.max(0, Math.min(newLength, entry.s * ratio));
    if (nextS === entry.s) return entry;
    changed = true;
    return { ...entry, s: nextS };
  });
  return changed ? scaled : entries;
}

function samplesFromWidths(
  sValues: readonly number[],
  widths: readonly number[],
): LaneSampleAssociation[] {
  return sValues.map((s, index) => ({ s, width: widths[index] ?? DEFAULT_LANE_HALF_WIDTH }));
}

function roadSamples(
  existing: readonly LaneSampleAssociation[],
  sValues: readonly number[],
  fallbackWidth: number,
): LaneSampleAssociation[] {
  if (existing.length === 0) return [];
  return samplesFromWidths(sValues, widthsAtPoints(existing, sValues, fallbackWidth));
}

function samePoints(a: readonly GeoPoint[], b: readonly GeoPoint[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const left = a[i]!;
    const right = b[i]!;
    if (left.x !== right.x || left.y !== right.y || left.z !== right.z) return false;
  }
  return true;
}

function sameCurve(a: Curve, b: Curve): boolean {
  if (a.segments.length !== b.segments.length) return false;
  for (let i = 0; i < a.segments.length; i++) {
    const left = a.segments[i]!;
    const right = b.segments[i]!;
    if (!samePoints(left.lineSegment.points, right.lineSegment.points)) return false;
    if (
      left.s !== right.s ||
      left.heading !== right.heading ||
      left.length !== right.length ||
      left.startPosition?.x !== right.startPosition?.x ||
      left.startPosition?.y !== right.startPosition?.y
    ) {
      return false;
    }
  }
  return true;
}

function sameSamples(a: readonly LaneSampleAssociation[], b: readonly LaneSampleAssociation[]) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i]!.s !== b[i]!.s || a[i]!.width !== b[i]!.width) return false;
  }
  return true;
}

/** Signed lateral offset (m, +left / -right of travel direction) of a point. */
function signedSideOfCenterline(point: GeoPoint, centerPoints: readonly GeoPoint[]): number | null {
  if (centerPoints.length < 2) return null;
  const cosLat = Math.cos((point.y * Math.PI) / 180);
  let bestIndex = 0;
  let bestDistSq = Infinity;
  for (let i = 0; i < centerPoints.length; i++) {
    const c = centerPoints[i]!;
    const dx = (point.x - c.x) * cosLat * DEG_TO_M;
    const dy = (point.y - c.y) * DEG_TO_M;
    const distSq = dx * dx + dy * dy;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestIndex = i;
    }
  }
  const a = centerPoints[Math.max(0, bestIndex - 1)]!;
  const b = centerPoints[Math.min(centerPoints.length - 1, bestIndex + 1)]!;
  const tx = (b.x - a.x) * cosLat * DEG_TO_M;
  const ty = (b.y - a.y) * DEG_TO_M;
  const len = Math.hypot(tx, ty);
  if (len < 1e-9) return null;
  const c = centerPoints[bestIndex]!;
  const dx = (point.x - c.x) * cosLat * DEG_TO_M;
  const dy = (point.y - c.y) * DEG_TO_M;
  return (tx / len) * dy - (ty / len) * dx;
}

function sideOfBoundaryCurve(
  curve: Curve,
  centerPoints: readonly GeoPoint[],
): 'left' | 'right' | null {
  const points = curvePoints(curve);
  if (points.length < 2) return null;
  const probe = points[Math.floor(points.length / 2)]!;
  const side = signedSideOfCenterline(probe, centerPoints);
  if (side === null || Math.abs(side) < MIN_LATERAL_SIGN_M || Math.abs(side) > MAX_LATERAL_SIGN_M) {
    return null;
  }
  return side > 0 ? 'left' : 'right';
}

/**
 * Imported maps occasionally store a lane's LEFT boundary on the geometric
 * right of its centerline (mirrored lane). Re-deriving by geometric side
 * would flip the boundary to the opposite side; remember the authored side
 * so offsets stay mirrored.
 */
function isMirroredLane(lane: LaneEntity, centerPoints: readonly GeoPoint[]): boolean {
  const leftSide = sideOfBoundaryCurve(lane.leftBoundary.curve, centerPoints);
  if (leftSide !== null) return leftSide === 'right';
  const rightSide = sideOfBoundaryCurve(lane.rightBoundary.curve, centerPoints);
  if (rightSide !== null) return rightSide === 'left';
  return false;
}

function isTwoPointCurve(curve: Curve): boolean {
  return curve.segments.length === 1 && curve.segments[0]!.lineSegment.points.length === 2;
}

function isStraightPolyline(points: readonly GeoPoint[]): boolean {
  if (points.length <= 2) return true;
  const first = points[0]!;
  const last = points[points.length - 1]!;
  const cosLat = Math.cos(((first.y + last.y) / 2) * (Math.PI / 180));
  const dx = (last.x - first.x) * cosLat * DEG_TO_M;
  const dy = (last.y - first.y) * DEG_TO_M;
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return false;
  const ux = dx / len;
  const uy = dy / len;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i]!;
    const px = (p.x - first.x) * cosLat * DEG_TO_M;
    const py = (p.y - first.y) * DEG_TO_M;
    if (Math.abs(ux * py - uy * px) > STRAIGHT_TOLERANCE_M) return false;
  }
  return true;
}

function collapseTwoPointBoundary(
  points: GeoPoint[],
  existingCurve: Curve,
  straightCenterline: boolean,
): GeoPoint[] {
  if (!straightCenterline || points.length <= 2 || !isTwoPointCurve(existingCurve)) return points;
  return [points[0]!, points[points.length - 1]!];
}

export function deriveLaneBoundaryGeometry(lane: LaneEntity): LaneEntity {
  const centerPoints = curvePoints(lane.centralCurve);
  if (centerPoints.length < 2) return lane;

  const sValues = cumulativeS(centerPoints);
  const newLength = sValues[sValues.length - 1] ?? 0;
  const leftWidths = widthsAtPoints(lane.leftSamples, sValues, DEFAULT_LANE_HALF_WIDTH);
  const rightWidths = widthsAtPoints(lane.rightSamples, sValues, DEFAULT_LANE_HALF_WIDTH);

  const mirrored = isMirroredLane(lane, centerPoints);
  const straight = isStraightPolyline(centerPoints);
  const leftRaw = offsetPolylineVariableDeg(centerPoints, leftWidths, mirrored ? 'right' : 'left');
  const rightRaw = offsetPolylineVariableDeg(
    centerPoints,
    rightWidths,
    mirrored ? 'left' : 'right',
  );
  const leftPoints = collapseTwoPointBoundary(leftRaw, lane.leftBoundary.curve, straight);
  const rightPoints = collapseTwoPointBoundary(rightRaw, lane.rightBoundary.curve, straight);

  const leftBoundary = {
    ...lane.leftBoundary,
    curve: pointsToCurve(leftPoints),
    length: polylineLengthMeters(leftPoints),
    boundaryType: scaleBoundaryTypes(lane.leftBoundary.boundaryType, lane.length, newLength),
  };
  const rightBoundary = {
    ...lane.rightBoundary,
    curve: pointsToCurve(rightPoints),
    length: polylineLengthMeters(rightPoints),
    boundaryType: scaleBoundaryTypes(lane.rightBoundary.boundaryType, lane.length, newLength),
  };

  const leftSamples = samplesFromWidths(sValues, leftWidths);
  const rightSamples = samplesFromWidths(sValues, rightWidths);
  const leftRoadSamples = roadSamples(
    lane.leftRoadSamples,
    sValues,
    leftWidths[0] ?? DEFAULT_LANE_HALF_WIDTH,
  );
  const rightRoadSamples = roadSamples(
    lane.rightRoadSamples,
    sValues,
    rightWidths[0] ?? DEFAULT_LANE_HALF_WIDTH,
  );
  if (
    sameCurve(lane.leftBoundary.curve, leftBoundary.curve) &&
    lane.leftBoundary.length === leftBoundary.length &&
    lane.leftBoundary.boundaryType === leftBoundary.boundaryType &&
    sameCurve(lane.rightBoundary.curve, rightBoundary.curve) &&
    lane.rightBoundary.length === rightBoundary.length &&
    lane.rightBoundary.boundaryType === rightBoundary.boundaryType &&
    sameSamples(lane.leftSamples, leftSamples) &&
    sameSamples(lane.rightSamples, rightSamples) &&
    sameSamples(lane.leftRoadSamples, leftRoadSamples) &&
    sameSamples(lane.rightRoadSamples, rightRoadSamples)
  ) {
    return lane;
  }
  return {
    ...lane,
    leftBoundary,
    rightBoundary,
    leftSamples,
    rightSamples,
    leftRoadSamples,
    rightRoadSamples,
  };
}
