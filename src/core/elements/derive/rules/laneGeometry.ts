import type { LaneEntity, LaneSampleAssociation } from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import { DEFAULT_LANE_HALF_WIDTH } from '@/config/mapConstants';
import { curvePoints } from '@/core/geometry/apolloCompile/laneBoundaryGeometry';
import { offsetPolylineVariableDeg } from '@/core/geometry/apolloCompile/offsetPolyline';
import { pointsToCurve } from '@/core/geometry/apolloCompile/conversions';
import { haversineMeters, polylineLengthMeters } from '@/lib/geo';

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

function widthAtSortedSamples(
  sorted: readonly LaneSampleAssociation[],
  s: number,
  fallback: number,
): number {
  if (sorted.length === 0) return fallback;
  const first = sorted[0]!;
  const last = sorted[sorted.length - 1]!;
  if (s <= first.s) return first.width;
  if (s >= last.s) return last.width;
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1]!;
    const next = sorted[i]!;
    if (s <= next.s) {
      const span = next.s - prev.s;
      if (span <= 1e-9) return next.width;
      const t = (s - prev.s) / span;
      return prev.width + (next.width - prev.width) * t;
    }
  }
  return last.width;
}

function widthsAtPoints(
  samples: readonly LaneSampleAssociation[],
  sValues: readonly number[],
  fallback: number,
): number[] {
  if (samples.length === 0) return sValues.map(() => fallback);
  if (samples.length === 1) return sValues.map(() => samples[0]!.width);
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
  return entries.map((entry) => ({
    ...entry,
    ...(entry.s !== undefined ? { s: Math.max(0, Math.min(newLength, entry.s * ratio)) } : {}),
  }));
}

function samplesFromWidths(sValues: readonly number[], widths: readonly number[]) {
  return sValues.map((s, index) => ({ s, width: widths[index] ?? DEFAULT_LANE_HALF_WIDTH }));
}

function roadSamples(
  existing: readonly LaneSampleAssociation[],
  sValues: readonly number[],
  fallbackWidth: number,
): LaneSampleAssociation[] {
  if (existing.length === 0) return [];
  const width = widthAtSortedSamples(sortedSamples(existing), 0, fallbackWidth);
  return samplesFromWidths(
    sValues,
    sValues.map(() => width),
  );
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

function sameCurve(a: LaneEntity['leftBoundary']['curve'], b: LaneEntity['leftBoundary']['curve']) {
  if (a.segments.length !== b.segments.length) return false;
  for (let i = 0; i < a.segments.length; i++) {
    if (!samePoints(a.segments[i]!.lineSegment.points, b.segments[i]!.lineSegment.points)) {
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

export function deriveLaneBoundaryGeometry(lane: LaneEntity): LaneEntity {
  const centerPoints = curvePoints(lane.centralCurve);
  if (centerPoints.length < 2) return lane;

  const sValues = cumulativeS(centerPoints);
  const newLength = sValues[sValues.length - 1] ?? 0;
  const leftWidths = widthsAtPoints(lane.leftSamples, sValues, DEFAULT_LANE_HALF_WIDTH);
  const rightWidths = widthsAtPoints(lane.rightSamples, sValues, DEFAULT_LANE_HALF_WIDTH);
  const leftPoints = offsetPolylineVariableDeg(centerPoints, leftWidths, 'left');
  const rightPoints = offsetPolylineVariableDeg(centerPoints, rightWidths, 'right');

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
