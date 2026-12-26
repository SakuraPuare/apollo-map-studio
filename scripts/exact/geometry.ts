/**
 * Geometry deviation comparison for decoded Apollo map entities.
 *
 * The strict exact-map comparator treats every non-geometry field as an
 * equality contract, while geometry (curves, polygons, line points, lane
 * samples and curve metadata) is allowed to differ because UI authoring works
 * in quantized mouse coordinates. This module computes the numeric deviation
 * in meters between the target and export geometry and counts geometry that
 * is present on only one side as missing (a failure condition).
 *
 * Decoded Apollo text maps store projected coordinates (meters for the
 * projection in the header), so distances are Euclidean in those units.
 */

export type GeometryDiffKind =
  'curve' | 'polygon' | 'point' | 'curve-array' | 'scalar' | 'samples' | 'missing';

export interface GeometryDiff {
  /** Entity-scoped path, e.g. `lane[lane_1].central_curve`. */
  path: string;
  kind: GeometryDiffKind;
  maxDeltaMeters?: number;
  meanDeltaMeters?: number;
  expected?: string;
  actual?: string;
}

export interface GeometryComparisonResult {
  maxDeltaMeters: number;
  /** Mean over every point-to-polyline / scalar measurement (not per feature). */
  meanDeltaMeters: number;
  /** Feature-pair comparisons performed (curves, polygons, points, scalars, samples). */
  comparisons: number;
  /** Point-to-polyline / point-to-point / scalar distance measurements aggregated into the mean. */
  pointComparisons: number;
  missing: number;
  diffCount: number;
  diffs: GeometryDiff[];
  truncated: boolean;
}

export interface GeometryAccumulator {
  maxDelta: number;
  sumDelta: number;
  comparisons: number;
  pointComparisons: number;
  missing: number;
  diffCount: number;
  diffs: GeometryDiff[];
  maxDiffs: number;
  truncated: boolean;
}

type Raw = Record<string, unknown>;

interface RawPoint {
  x: number;
  y: number;
  z: number;
  hasZ: boolean;
}

const ENTITY_POLYGON_TYPES: Record<string, true> = {
  junction: true,
  pncJunction: true,
  parkingSpace: true,
  crosswalk: true,
  clearArea: true,
  area: true,
  barrierGate: true,
};

export function createGeometryAccumulator(maxDiffs: number): GeometryAccumulator {
  return {
    maxDelta: 0,
    sumDelta: 0,
    comparisons: 0,
    pointComparisons: 0,
    missing: 0,
    diffCount: 0,
    diffs: [],
    maxDiffs: Math.max(0, maxDiffs),
    truncated: false,
  };
}

export function finishGeometryComparison(acc: GeometryAccumulator): GeometryComparisonResult {
  return {
    maxDeltaMeters: acc.maxDelta,
    meanDeltaMeters: acc.pointComparisons > 0 ? acc.sumDelta / acc.pointComparisons : 0,
    comparisons: acc.comparisons,
    pointComparisons: acc.pointComparisons,
    missing: acc.missing,
    diffCount: acc.diffCount,
    diffs: acc.diffs,
    truncated: acc.truncated,
  };
}

function asRecord(value: unknown): Raw | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Raw) : null;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asNumber(value: unknown): number | undefined {
  return typeof value === 'number' ? value : undefined;
}

function rawPoint(value: unknown): RawPoint | null {
  const point = asRecord(value);
  if (!point) return null;
  const x = asNumber(point.x) ?? 0;
  const y = asNumber(point.y) ?? 0;
  const z = asNumber(point.z);
  return { x, y, z: z ?? 0, hasZ: z !== undefined };
}

interface ParsedSegment {
  raw: Raw;
  points: RawPoint[];
}

interface ParsedCurve {
  segments: ParsedSegment[];
  points: RawPoint[];
}

const EMPTY_CURVE: ParsedCurve = { segments: [], points: [] };

function segmentPoints(segment: Raw): RawPoint[] {
  const lineSegment = asRecord(segment.line_segment);
  const points: RawPoint[] = [];
  for (const raw of asArray(lineSegment?.point)) {
    const point = rawPoint(raw);
    if (point) points.push(point);
  }
  return points;
}

/**
 * Parse a raw curve once into flattened points plus per-segment points so
 * distance comparison, segment metadata and derived length share a single
 * point allocation.
 */
function parseCurve(rawCurve: unknown): ParsedCurve {
  const curve = asRecord(rawCurve);
  if (!curve) return EMPTY_CURVE;
  const segments: ParsedSegment[] = [];
  const points: RawPoint[] = [];
  for (const rawSegment of asArray(curve.segment)) {
    const raw = asRecord(rawSegment);
    if (!raw) continue;
    const segmentPt = segmentPoints(raw);
    segments.push({ raw, points: segmentPt });
    for (const point of segmentPt) points.push(point);
  }
  return segments.length === 0 ? EMPTY_CURVE : { segments, points };
}

function segmentHasPoints(segment: Raw): boolean {
  const lineSegment = asRecord(segment.line_segment);
  for (const raw of asArray(lineSegment?.point)) {
    if (asRecord(raw)) return true;
  }
  return false;
}

/** Non-allocating emptiness test for a raw curve. */
function curveHasPoints(rawCurve: unknown): boolean {
  const curve = asRecord(rawCurve);
  if (!curve) return false;
  for (const rawSegment of asArray(curve.segment)) {
    const segment = asRecord(rawSegment);
    if (segment && segmentHasPoints(segment)) return true;
  }
  return false;
}

function polylineLengthMeters(points: readonly RawPoint[]): number {
  let total = 0;
  for (let index = 1; index < points.length; index += 1) {
    const a = points[index - 1]!;
    const b = points[index]!;
    total += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  }
  return total;
}

function polygonPoints(rawPolygon: unknown): RawPoint[] {
  const polygon = asRecord(rawPolygon);
  if (!polygon) return [];
  const points: RawPoint[] = [];
  for (const raw of asArray(polygon.point)) {
    const point = rawPoint(raw);
    if (point) points.push(point);
  }
  return points;
}

function recordDiff(acc: GeometryAccumulator, diff: GeometryDiff): void {
  acc.diffCount += 1;
  if (acc.diffs.length < acc.maxDiffs) acc.diffs.push(diff);
  else acc.truncated = true;
}

function recordMissing(
  acc: GeometryAccumulator,
  path: string,
  expected: string,
  actual: string,
): void {
  acc.missing += 1;
  recordDiff(acc, { path, kind: 'missing', expected, actual });
}

interface PolylineSegment {
  a: RawPoint;
  b: RawPoint;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

interface PolylineGrid {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  cellWidth: number;
  cellHeight: number;
  cellsX: number;
  cellsY: number;
  cells: Map<number, number[]>;
  oversized: number[];
  visited: Uint32Array;
  queryStamp: number;
}

interface Polyline {
  points: readonly RawPoint[];
  segments: PolylineSegment[];
  grid: PolylineGrid | null;
}

const GRID_MIN_QUERIES = 32;
const GRID_MIN_SEGMENTS = 64;
const GRID_MAX_CELLS_PER_AXIS = 64;
const GRID_MAX_CELLS_PER_SEGMENT = 16;
/** Slack in the bbox prune test so a true nearest segment is never dropped. */
const BBOX_PRUNE_SLACK = 1 + 1e-12;

function pointToSegmentDistance(p: RawPoint, segment: PolylineSegment): number {
  const { a, b } = segment;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  let t = 0;
  if (lenSq > 0) {
    t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
  }
  const x = a.x + dx * t;
  const y = a.y + dy * t;
  const z = a.z + (b.z - a.z) * t;
  return Math.hypot(p.x - x, p.y - y, p.z - z);
}

function makeSegment(a: RawPoint, b: RawPoint): PolylineSegment {
  return {
    a,
    b,
    minX: a.x < b.x ? a.x : b.x,
    maxX: a.x > b.x ? a.x : b.x,
    minY: a.y < b.y ? a.y : b.y,
    maxY: a.y > b.y ? a.y : b.y,
    minZ: a.z < b.z ? a.z : b.z,
    maxZ: a.z > b.z ? a.z : b.z,
  };
}

function segmentBBoxLowerBoundSq(p: RawPoint, segment: PolylineSegment): number {
  const dx = p.x < segment.minX ? segment.minX - p.x : p.x > segment.maxX ? p.x - segment.maxX : 0;
  const dy = p.y < segment.minY ? segment.minY - p.y : p.y > segment.maxY ? p.y - segment.maxY : 0;
  const dz = p.z < segment.minZ ? segment.minZ - p.z : p.z > segment.maxZ ? p.z - segment.maxZ : 0;
  return dx * dx + dy * dy + dz * dz;
}

function cellIndexFor(value: number, min: number, cellSize: number, count: number): number {
  if (count <= 1) return 0;
  const index = Math.floor((value - min) / cellSize);
  if (!(index > 0)) return 0;
  if (index >= count) return count - 1;
  return index;
}

function buildPolylineGrid(segments: readonly PolylineSegment[]): PolylineGrid | null {
  if (segments.length < GRID_MIN_SEGMENTS) return null;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const segment of segments) {
    if (segment.minX < minX) minX = segment.minX;
    if (segment.maxX > maxX) maxX = segment.maxX;
    if (segment.minY < minY) minY = segment.minY;
    if (segment.maxY > maxY) maxY = segment.maxY;
  }
  if (
    !Number.isFinite(minX) ||
    !Number.isFinite(maxX) ||
    !Number.isFinite(minY) ||
    !Number.isFinite(maxY)
  ) {
    return null;
  }
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const axisCells = Math.max(
    1,
    Math.min(GRID_MAX_CELLS_PER_AXIS, Math.round(Math.sqrt(segments.length / 2))),
  );
  const cellsX = spanX > 0 ? axisCells : 1;
  const cellsY = spanY > 0 ? axisCells : 1;
  const cellWidth = spanX > 0 ? spanX / cellsX : 1;
  const cellHeight = spanY > 0 ? spanY / cellsY : 1;
  const cells = new Map<number, number[]>();
  const oversized: number[] = [];
  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index]!;
    const xLo = cellIndexFor(segment.minX, minX, cellWidth, cellsX);
    const xHi = cellIndexFor(segment.maxX, minX, cellWidth, cellsX);
    const yLo = cellIndexFor(segment.minY, minY, cellHeight, cellsY);
    const yHi = cellIndexFor(segment.maxY, minY, cellHeight, cellsY);
    if ((xHi - xLo + 1) * (yHi - yLo + 1) > GRID_MAX_CELLS_PER_SEGMENT) {
      oversized.push(index);
      continue;
    }
    for (let cy = yLo; cy <= yHi; cy += 1) {
      for (let cx = xLo; cx <= xHi; cx += 1) {
        const key = cy * cellsX + cx;
        const bucket = cells.get(key);
        if (bucket) bucket.push(index);
        else cells.set(key, [index]);
      }
    }
  }
  return {
    minX,
    maxX,
    minY,
    maxY,
    cellWidth,
    cellHeight,
    cellsX,
    cellsY,
    cells,
    oversized,
    visited: new Uint32Array(segments.length),
    queryStamp: 0,
  };
}

function intervalDistance(value: number, low: number, high: number): number {
  if (value < low) return low - value;
  if (value > high) return value - high;
  return 0;
}

/**
 * Lower bound on the distance from `p` to any segment in an unsearched cell.
 * Every unsearched cell lies in a strip outside the searched rectangle, and
 * ignoring the other axis only decreases the distance.
 */
function unsearchedLowerBound(
  p: RawPoint,
  grid: PolylineGrid,
  searchedXLo: number,
  searchedXHi: number,
  searchedYLo: number,
  searchedYHi: number,
): number {
  const { minX, minY, maxX, maxY, cellWidth, cellHeight, cellsX, cellsY } = grid;
  let lower = Infinity;
  if (searchedXLo > 0) {
    lower = Math.min(lower, intervalDistance(p.x, minX, minX + searchedXLo * cellWidth));
  }
  if (searchedXHi < cellsX - 1) {
    lower = Math.min(lower, intervalDistance(p.x, minX + (searchedXHi + 1) * cellWidth, maxX));
  }
  if (searchedYLo > 0) {
    lower = Math.min(lower, intervalDistance(p.y, minY, minY + searchedYLo * cellHeight));
  }
  if (searchedYHi < cellsY - 1) {
    lower = Math.min(lower, intervalDistance(p.y, minY + (searchedYHi + 1) * cellHeight, maxY));
  }
  return lower;
}

function nearestDistanceLinear(p: RawPoint, segments: readonly PolylineSegment[]): number {
  let best = Infinity;
  let bestSq = Infinity;
  for (const segment of segments) {
    if (bestSq < Infinity && segmentBBoxLowerBoundSq(p, segment) > bestSq * BBOX_PRUNE_SLACK) {
      continue;
    }
    const distance = pointToSegmentDistance(p, segment);
    if (distance < best) {
      best = distance;
      if (best === 0) return 0;
      bestSq = distance * distance;
    }
  }
  return best;
}

function nearestDistanceOnGrid(
  p: RawPoint,
  segments: readonly PolylineSegment[],
  grid: PolylineGrid,
): number {
  let best = Infinity;
  let bestSq = Infinity;
  for (const index of grid.oversized) {
    const segment = segments[index]!;
    if (bestSq < Infinity && segmentBBoxLowerBoundSq(p, segment) > bestSq * BBOX_PRUNE_SLACK) {
      continue;
    }
    const distance = pointToSegmentDistance(p, segment);
    if (distance < best) {
      best = distance;
      if (best === 0) return 0;
      bestSq = distance * distance;
    }
  }
  grid.queryStamp += 1;
  if (grid.queryStamp > 0xfffffffe) {
    grid.visited.fill(0);
    grid.queryStamp = 1;
  }
  const stamp = grid.queryStamp;
  const { cellsX, cellsY, cells, visited, cellWidth, cellHeight, minX, minY } = grid;
  const startX = cellIndexFor(p.x, minX, cellWidth, cellsX);
  const startY = cellIndexFor(p.y, minY, cellHeight, cellsY);
  const maxRing = Math.max(startX, cellsX - 1 - startX, startY, cellsY - 1 - startY);

  const considerCell = (cx: number, cy: number): boolean => {
    const bucket = cells.get(cy * cellsX + cx);
    if (!bucket) return false;
    for (const index of bucket) {
      if (visited[index] === stamp) continue;
      visited[index] = stamp;
      const segment = segments[index]!;
      if (bestSq < Infinity && segmentBBoxLowerBoundSq(p, segment) > bestSq * BBOX_PRUNE_SLACK) {
        continue;
      }
      const distance = pointToSegmentDistance(p, segment);
      if (distance < best) {
        best = distance;
        if (best === 0) return true;
        bestSq = distance * distance;
      }
    }
    return false;
  };

  for (let ring = 0; ring <= maxRing; ring += 1) {
    const xLo = Math.max(0, startX - ring);
    const xHi = Math.min(cellsX - 1, startX + ring);
    const yLo = Math.max(0, startY - ring);
    const yHi = Math.min(cellsY - 1, startY + ring);
    let foundZero = false;
    for (let cy = yLo; cy <= yHi && !foundZero; cy += 1) {
      const onHorizontalEdge = cy === yLo || cy === yHi;
      if (onHorizontalEdge || xLo === xHi) {
        for (let cx = xLo; cx <= xHi && !foundZero; cx += 1) {
          if (considerCell(cx, cy)) foundZero = true;
        }
      } else if (considerCell(xLo, cy) || considerCell(xHi, cy)) {
        foundZero = true;
      }
    }
    if (foundZero) return 0;
    if (ring === maxRing) break;
    if (unsearchedLowerBound(p, grid, xLo, xHi, yLo, yHi) >= best) break;
  }
  return best;
}

function buildPolyline(points: readonly RawPoint[], closed: boolean, queryCount: number): Polyline {
  const segments: PolylineSegment[] = [];
  const length = points.length;
  if (length >= 2) {
    const segmentCount = closed ? length : length - 1;
    for (let index = 0; index < segmentCount; index += 1) {
      segments.push(makeSegment(points[index]!, points[(index + 1) % length]!));
    }
  }
  const grid =
    queryCount >= GRID_MIN_QUERIES && segments.length >= GRID_MIN_SEGMENTS
      ? buildPolylineGrid(segments)
      : null;
  return { points, segments, grid };
}

function pointToPolylineDistance(p: RawPoint, polyline: Polyline): number {
  const length = polyline.points.length;
  if (length === 0) return Infinity;
  if (length === 1) {
    const only = polyline.points[0]!;
    return Math.hypot(p.x - only.x, p.y - only.y, p.z - only.z);
  }
  if (polyline.grid) return nearestDistanceOnGrid(p, polyline.segments, polyline.grid);
  return nearestDistanceLinear(p, polyline.segments);
}

function recordFeature(
  acc: GeometryAccumulator,
  path: string,
  kind: GeometryDiffKind,
  maxDelta: number,
  meanDelta: number,
  pointCount: number,
): void {
  if (!(maxDelta > 0)) return;
  recordDiff(acc, {
    path,
    kind,
    maxDeltaMeters: maxDelta,
    meanDeltaMeters: meanDelta,
    expected: `points=${pointCount}`,
  });
}

function pointSetsEqual(a: readonly RawPoint[], b: readonly RawPoint[]): boolean {
  if (a.length !== b.length) return false;
  for (let index = 0; index < a.length; index += 1) {
    const pa = a[index]!;
    const pb = b[index]!;
    if (pa.x !== pb.x || pa.y !== pb.y || pa.z !== pb.z) return false;
  }
  return true;
}

function comparePointSets(
  path: string,
  kind: GeometryDiffKind,
  expectedPoints: RawPoint[],
  actualPoints: RawPoint[],
  closed: boolean,
  acc: GeometryAccumulator,
): void {
  if (expectedPoints.length === 0 && actualPoints.length === 0) return;
  if (expectedPoints.length === 0 || actualPoints.length === 0) {
    recordMissing(acc, path, `points=${expectedPoints.length}`, `points=${actualPoints.length}`);
    return;
  }
  const pointCount = expectedPoints.length + actualPoints.length;
  if (pointSetsEqual(expectedPoints, actualPoints)) {
    acc.comparisons += 1;
    acc.pointComparisons += pointCount;
    return;
  }
  const expectedPolyline = buildPolyline(expectedPoints, closed, actualPoints.length);
  const actualPolyline = buildPolyline(actualPoints, closed, expectedPoints.length);

  let maxDelta = 0;
  let sumDelta = 0;
  let measurements = 0;
  for (const point of expectedPoints) {
    const delta = pointToPolylineDistance(point, actualPolyline);
    if (!Number.isFinite(delta)) continue;
    if (delta > maxDelta) maxDelta = delta;
    sumDelta += delta;
    measurements += 1;
  }
  for (const point of actualPoints) {
    const delta = pointToPolylineDistance(point, expectedPolyline);
    if (!Number.isFinite(delta)) continue;
    if (delta > maxDelta) maxDelta = delta;
    sumDelta += delta;
    measurements += 1;
  }
  if (measurements === 0) {
    recordMissing(acc, path, `points=${expectedPoints.length}`, `points=${actualPoints.length}`);
    return;
  }
  acc.comparisons += 1;
  acc.pointComparisons += measurements;
  acc.sumDelta += sumDelta;
  if (maxDelta > acc.maxDelta) acc.maxDelta = maxDelta;
  recordFeature(acc, path, kind, maxDelta, sumDelta / measurements, measurements);
}

function compareScalarGeometry(
  path: string,
  expected: number | undefined,
  actual: number | undefined,
  acc: GeometryAccumulator,
): void {
  // Optional scalar geometry metadata (length/s/heading) is a numeric
  // deviation only when both sides expose or derive a value; absence never
  // fails the map (core geometry absence is tracked via `geometryMissing`).
  if (expected === undefined || actual === undefined) return;
  if (Number.isNaN(expected) || Number.isNaN(actual)) {
    if (Number.isNaN(expected) && Number.isNaN(actual)) return;
    recordMissing(acc, path, String(expected), String(actual));
    return;
  }
  if (!Number.isFinite(expected) || !Number.isFinite(actual)) {
    if (expected === actual) return;
    recordMissing(acc, path, String(expected), String(actual));
    return;
  }
  const delta = Math.abs(expected - actual);
  acc.comparisons += 1;
  acc.pointComparisons += 1;
  acc.sumDelta += delta;
  if (delta > acc.maxDelta) acc.maxDelta = delta;
  if (delta > 0) {
    recordDiff(acc, { path, kind: 'scalar', maxDeltaMeters: delta, meanDeltaMeters: delta });
  }
}

function comparePointFeature(
  path: string,
  expected: unknown,
  actual: unknown,
  acc: GeometryAccumulator,
): void {
  const expectedPoint = rawPoint(expected);
  const actualPoint = rawPoint(actual);
  if (!expectedPoint && !actualPoint) return;
  if (!expectedPoint || !actualPoint) {
    recordMissing(
      acc,
      path,
      expectedPoint ? 'point' : '<missing>',
      actualPoint ? 'point' : '<missing>',
    );
    return;
  }
  comparePointSets(path, 'point', [expectedPoint], [actualPoint], false, acc);
}

interface EffectiveSegmentMeta {
  s?: number;
  heading?: number;
  length?: number;
  start?: RawPoint;
}

/**
 * Fill optional curve-segment metadata from the segment geometry when the
 * source omitted it, mirroring the editor's `pointsToCurve` synthesis
 * (`s` cumulative, `heading` start direction, `length` polyline length,
 * `start_position` first point). This keeps metadata differences as numeric
 * deviation even when one side (target vs UI-authored export) omits fields.
 */
function effectiveSegmentMeta(segments: readonly ParsedSegment[]): EffectiveSegmentMeta[] {
  let cumulative = 0;
  return segments.map(({ raw, points }) => {
    const length =
      asNumber(raw.length) ?? (points.length >= 2 ? polylineLengthMeters(points) : undefined);
    const heading =
      asNumber(raw.heading) ??
      (points.length >= 2
        ? Math.atan2(points[1]!.y - points[0]!.y, points[1]!.x - points[0]!.x)
        : undefined);
    const start = rawPoint(raw.start_position) ?? points[0];
    const s = asNumber(raw.s) ?? (length !== undefined ? cumulative : undefined);
    if (length !== undefined) cumulative = (s ?? cumulative) + length;
    return { s, heading, length, start };
  });
}

function compareSegmentMetadata(
  path: string,
  expectedSegments: readonly ParsedSegment[],
  actualSegments: readonly ParsedSegment[],
  acc: GeometryAccumulator,
): void {
  const expectedMeta = effectiveSegmentMeta(expectedSegments);
  const actualMeta = effectiveSegmentMeta(actualSegments);
  const common = Math.min(expectedMeta.length, actualMeta.length);
  for (let index = 0; index < common; index += 1) {
    const expected = expectedMeta[index]!;
    const actual = actualMeta[index]!;
    const segmentPath = `${path}.segment[${index}]`;
    compareScalarGeometry(`${segmentPath}.s`, expected.s, actual.s, acc);
    if (expected.start && actual.start) {
      comparePointSets(
        `${segmentPath}.start_position`,
        'point',
        [expected.start],
        [actual.start],
        false,
        acc,
      );
    }
    compareScalarGeometry(`${segmentPath}.heading`, expected.heading, actual.heading, acc);
    compareScalarGeometry(`${segmentPath}.length`, expected.length, actual.length, acc);
  }
}

function compareParsedCurve(
  path: string,
  expected: ParsedCurve,
  actual: ParsedCurve,
  acc: GeometryAccumulator,
): void {
  comparePointSets(path, 'curve', expected.points, actual.points, false, acc);
  if (expected.points.length === 0 || actual.points.length === 0) return;
  compareSegmentMetadata(path, expected.segments, actual.segments, acc);
}

function compareCurve(
  path: string,
  expectedCurve: unknown,
  actualCurve: unknown,
  acc: GeometryAccumulator,
) {
  compareParsedCurve(path, parseCurve(expectedCurve), parseCurve(actualCurve), acc);
}

function compareCurveArray(
  path: string,
  expectedValue: unknown,
  actualValue: unknown,
  acc: GeometryAccumulator,
): void {
  const expected = asArray(expectedValue);
  const actual = asArray(actualValue);
  if (expected.length === 0 && actual.length === 0) return;
  const max = Math.max(expected.length, actual.length);
  for (let index = 0; index < max; index += 1) {
    const curvePath = `${path}[${index}]`;
    if (index >= expected.length || index >= actual.length) {
      recordMissing(
        acc,
        curvePath,
        index < expected.length ? 'curve' : '<missing>',
        index < actual.length ? 'curve' : '<missing>',
      );
      continue;
    }
    compareCurve(curvePath, expected[index], actual[index], acc);
  }
}

function comparePolygon(
  path: string,
  expectedPolygon: unknown,
  actualPolygon: unknown,
  acc: GeometryAccumulator,
) {
  comparePointSets(
    path,
    'polygon',
    polygonPoints(expectedPolygon),
    polygonPoints(actualPolygon),
    true,
    acc,
  );
}

interface WidthSample {
  s: number;
  width: number;
}

function parseWidthSamples(value: unknown): WidthSample[] {
  const samples: WidthSample[] = [];
  for (const raw of asArray(value)) {
    const record = asRecord(raw);
    if (!record) continue;
    const s = asNumber(record.s);
    const width = asNumber(record.width);
    if (s === undefined || width === undefined) continue;
    samples.push({ s, width });
  }
  samples.sort((a, b) => a.s - b.s);
  return samples;
}

/**
 * Interpolate a sorted sample profile at sorted positions in one pass
 * (two-pointer walk) instead of a linear scan per position.
 */
function widthProfileAt(samples: readonly WidthSample[], positions: readonly number[]): number[] {
  const widths = new Array<number>(positions.length);
  if (samples.length === 0) {
    widths.fill(0);
    return widths;
  }
  const first = samples[0]!;
  const last = samples[samples.length - 1]!;
  let upper = 1;
  for (let index = 0; index < positions.length; index += 1) {
    const s = positions[index]!;
    if (s <= first.s) {
      widths[index] = first.width;
      continue;
    }
    if (s >= last.s) {
      widths[index] = last.width;
      continue;
    }
    while (upper < samples.length - 1 && s > samples[upper]!.s) upper += 1;
    const previous = samples[upper - 1]!;
    const current = samples[upper]!;
    const span = current.s - previous.s;
    if (span <= 0) {
      widths[index] = current.width;
      continue;
    }
    const t = (s - previous.s) / span;
    widths[index] = previous.width + (current.width - previous.width) * t;
  }
  return widths;
}

/**
 * Compare lane width-sample profiles as a function of `s` so arbitrary
 * sample counts (target dense samples vs UI single-sample lanes) yield a
 * numeric width deviation in meters instead of a missing-geometry failure.
 */
function compareSamples(
  path: string,
  expectedValue: unknown,
  actualValue: unknown,
  acc: GeometryAccumulator,
) {
  const expected = parseWidthSamples(expectedValue);
  const actual = parseWidthSamples(actualValue);
  if (expected.length === 0 && actual.length === 0) return;
  const positions = Array.from(
    new Set([...expected.map((sample) => sample.s), ...actual.map((sample) => sample.s)]),
  ).sort((a, b) => a - b);
  if (positions.length === 0) return;
  const expectedWidths = widthProfileAt(expected, positions);
  const actualWidths = widthProfileAt(actual, positions);
  let maxDelta = 0;
  let sumDelta = 0;
  let measurements = 0;
  for (let index = 0; index < positions.length; index += 1) {
    const delta = Math.abs(expectedWidths[index]! - actualWidths[index]!);
    if (!Number.isFinite(delta)) continue;
    if (delta > maxDelta) maxDelta = delta;
    sumDelta += delta;
    measurements += 1;
  }
  if (measurements === 0) return;
  acc.comparisons += 1;
  acc.pointComparisons += measurements;
  acc.sumDelta += sumDelta;
  if (maxDelta > acc.maxDelta) acc.maxDelta = maxDelta;
  if (maxDelta > 0) {
    recordDiff(acc, {
      path,
      kind: 'samples',
      maxDeltaMeters: maxDelta,
      meanDeltaMeters: sumDelta / measurements,
      expected: `samples=${expected.length}`,
      actual: `samples=${actual.length}`,
    });
  }
}

function boundaryPolygonCurves(rawPolygon: unknown): number {
  const polygon = asRecord(rawPolygon);
  if (!polygon) return 0;
  let count = 0;
  for (const rawEdge of asArray(polygon.edge)) {
    const edge = asRecord(rawEdge);
    if (edge && curveHasPoints(edge.curve)) count += 1;
  }
  return count;
}

function boundaryCurveCount(boundary: unknown): number {
  const record = asRecord(boundary);
  if (!record) return 0;
  let count = boundaryPolygonCurves(record.outer_polygon);
  for (const hole of asArray(record.hole)) count += boundaryPolygonCurves(hole);
  return count;
}

function compareBoundaryPolygon(
  path: string,
  expectedPolygon: unknown,
  actualPolygon: unknown,
  acc: GeometryAccumulator,
): void {
  const expectedEdges = asArray(asRecord(expectedPolygon)?.edge);
  const actualEdges = asArray(asRecord(actualPolygon)?.edge);
  if (expectedEdges.length === 0 && actualEdges.length === 0) return;
  const common = Math.min(expectedEdges.length, actualEdges.length);
  for (let index = 0; index < common; index += 1) {
    const expectedEdge = asRecord(expectedEdges[index]);
    const actualEdge = asRecord(actualEdges[index]);
    compareCurve(`${path}.edge[${index}].curve`, expectedEdge?.curve, actualEdge?.curve, acc);
  }
  for (let index = common; index < expectedEdges.length; index += 1) {
    if (curveHasPoints(asRecord(expectedEdges[index])?.curve)) {
      recordMissing(acc, `${path}.edge[${index}].curve`, 'curve', '<missing>');
    }
  }
  for (let index = common; index < actualEdges.length; index += 1) {
    if (curveHasPoints(asRecord(actualEdges[index])?.curve)) {
      recordMissing(acc, `${path}.edge[${index}].curve`, '<missing>', 'curve');
    }
  }
}

function compareRoadBoundary(
  path: string,
  expectedBoundary: unknown,
  actualBoundary: unknown,
  acc: GeometryAccumulator,
) {
  const expected = asRecord(expectedBoundary);
  const actual = asRecord(actualBoundary);
  if (!expected && !actual) return;
  compareBoundaryPolygon(path, expected?.outer_polygon, actual?.outer_polygon, acc);
  const expectedHoles = asArray(expected?.hole);
  const actualHoles = asArray(actual?.hole);
  const common = Math.min(expectedHoles.length, actualHoles.length);
  for (let index = 0; index < common; index += 1) {
    compareBoundaryPolygon(`${path}.hole[${index}]`, expectedHoles[index], actualHoles[index], acc);
  }
  for (let index = common; index < expectedHoles.length; index += 1) {
    const curves = boundaryPolygonCurves(expectedHoles[index]);
    if (curves > 0) {
      acc.missing += curves;
      recordDiff(acc, {
        path: `${path}.hole[${index}]`,
        kind: 'missing',
        expected: `curves=${curves}`,
        actual: '<missing>',
      });
    }
  }
  for (let index = common; index < actualHoles.length; index += 1) {
    const curves = boundaryPolygonCurves(actualHoles[index]);
    if (curves > 0) {
      acc.missing += curves;
      recordDiff(acc, {
        path: `${path}.hole[${index}]`,
        kind: 'missing',
        expected: '<missing>',
        actual: `curves=${curves}`,
      });
    }
  }
}

function compareRoadSections(
  path: string,
  expectedSectionsValue: unknown,
  actualSectionsValue: unknown,
  acc: GeometryAccumulator,
) {
  const expectedSections = asArray(expectedSectionsValue);
  const actualSections = asArray(actualSectionsValue);
  const common = Math.min(expectedSections.length, actualSections.length);
  for (let index = 0; index < common; index += 1) {
    const expectedSection = asRecord(expectedSections[index]);
    const actualSection = asRecord(actualSections[index]);
    compareRoadBoundary(
      `${path}.section[${index}].boundary`,
      expectedSection?.boundary,
      actualSection?.boundary,
      acc,
    );
  }
  for (let index = common; index < expectedSections.length; index += 1) {
    const curves = boundaryCurveCount(asRecord(expectedSections[index])?.boundary);
    if (curves > 0) {
      acc.missing += curves;
      recordDiff(acc, {
        path: `${path}.section[${index}].boundary`,
        kind: 'missing',
        expected: `curves=${curves}`,
        actual: '<missing>',
      });
    }
  }
  for (let index = common; index < actualSections.length; index += 1) {
    const curves = boundaryCurveCount(asRecord(actualSections[index])?.boundary);
    if (curves > 0) {
      acc.missing += curves;
      recordDiff(acc, {
        path: `${path}.section[${index}].boundary`,
        kind: 'missing',
        expected: '<missing>',
        actual: `curves=${curves}`,
      });
    }
  }
}

function compareRegionOverlaps(
  path: string,
  expectedValue: unknown,
  actualValue: unknown,
  acc: GeometryAccumulator,
) {
  const expected = asArray(expectedValue);
  const actual = asArray(actualValue);
  const common = Math.min(expected.length, actual.length);
  for (let index = 0; index < common; index += 1) {
    const expectedPolygons = asArray(asRecord(expected[index])?.polygon);
    const actualPolygons = asArray(asRecord(actual[index])?.polygon);
    const max = Math.max(expectedPolygons.length, actualPolygons.length);
    for (let polygonIndex = 0; polygonIndex < max; polygonIndex += 1) {
      const polygonPath = `${path}.region_overlap[${index}].polygon[${polygonIndex}]`;
      if (polygonIndex >= expectedPolygons.length || polygonIndex >= actualPolygons.length) {
        recordMissing(
          acc,
          polygonPath,
          polygonIndex < expectedPolygons.length ? 'polygon' : '<missing>',
          polygonIndex < actualPolygons.length ? 'polygon' : '<missing>',
        );
        continue;
      }
      comparePolygon(
        polygonPath,
        expectedPolygons[polygonIndex],
        actualPolygons[polygonIndex],
        acc,
      );
    }
  }
  for (let index = common; index < expected.length; index += 1) {
    const polygons = asArray(asRecord(expected[index])?.polygon);
    for (let polygonIndex = 0; polygonIndex < polygons.length; polygonIndex += 1) {
      recordMissing(
        acc,
        `${path}.region_overlap[${index}].polygon[${polygonIndex}]`,
        'polygon',
        '<missing>',
      );
    }
  }
  for (let index = common; index < actual.length; index += 1) {
    const polygons = asArray(asRecord(actual[index])?.polygon);
    for (let polygonIndex = 0; polygonIndex < polygons.length; polygonIndex += 1) {
      recordMissing(
        acc,
        `${path}.region_overlap[${index}].polygon[${polygonIndex}]`,
        '<missing>',
        'polygon',
      );
    }
  }
}

function compareSubsignalLocations(
  path: string,
  expectedValue: unknown,
  actualValue: unknown,
  acc: GeometryAccumulator,
) {
  const expected = asArray(expectedValue);
  const actual = asArray(actualValue);
  const common = Math.min(expected.length, actual.length);
  for (let index = 0; index < common; index += 1) {
    const expectedSub = asRecord(expected[index]);
    const actualSub = asRecord(actual[index]);
    comparePointFeature(
      `${path}.subsignal[${index}].location`,
      expectedSub?.location,
      actualSub?.location,
      acc,
    );
  }
  for (let index = common; index < expected.length; index += 1) {
    if (asRecord(asRecord(expected[index])?.location)) {
      recordMissing(acc, `${path}.subsignal[${index}].location`, 'point', '<missing>');
    }
  }
  for (let index = common; index < actual.length; index += 1) {
    if (asRecord(asRecord(actual[index])?.location)) {
      recordMissing(acc, `${path}.subsignal[${index}].location`, '<missing>', 'point');
    }
  }
}

function derivedLength(explicit: unknown, points: readonly RawPoint[]): number | undefined {
  const value = asNumber(explicit);
  if (value !== undefined) return value;
  return points.length >= 2 ? polylineLengthMeters(points) : undefined;
}

/**
 * Compare every geometry slot of a matched entity pair. Passing `undefined`
 * for one side is valid (missing/extra entity): each slot on the other side
 * counts as missing geometry.
 */
export function compareEntityGeometry(
  entityType: string,
  id: string,
  expectedValue: unknown,
  actualValue: unknown,
  acc: GeometryAccumulator,
): void {
  const expected = asRecord(expectedValue) ?? {};
  const actual = asRecord(actualValue) ?? {};
  const path = `${entityType}[${id}]`;

  if (entityType === 'lane') {
    const expectedCentral = parseCurve(expected.central_curve);
    const actualCentral = parseCurve(actual.central_curve);
    compareParsedCurve(`${path}.central_curve`, expectedCentral, actualCentral, acc);
    const expectedLeftBoundary = asRecord(expected.left_boundary);
    const actualLeftBoundary = asRecord(actual.left_boundary);
    const expectedLeftCurve = parseCurve(expectedLeftBoundary?.curve);
    const actualLeftCurve = parseCurve(actualLeftBoundary?.curve);
    compareParsedCurve(`${path}.left_boundary.curve`, expectedLeftCurve, actualLeftCurve, acc);
    const expectedRightBoundary = asRecord(expected.right_boundary);
    const actualRightBoundary = asRecord(actual.right_boundary);
    const expectedRightCurve = parseCurve(expectedRightBoundary?.curve);
    const actualRightCurve = parseCurve(actualRightBoundary?.curve);
    compareParsedCurve(`${path}.right_boundary.curve`, expectedRightCurve, actualRightCurve, acc);
    compareScalarGeometry(
      `${path}.length`,
      derivedLength(expected.length, expectedCentral.points),
      derivedLength(actual.length, actualCentral.points),
      acc,
    );
    compareScalarGeometry(
      `${path}.left_boundary.length`,
      derivedLength(expectedLeftBoundary?.length, expectedLeftCurve.points),
      derivedLength(actualLeftBoundary?.length, actualLeftCurve.points),
      acc,
    );
    compareScalarGeometry(
      `${path}.right_boundary.length`,
      derivedLength(expectedRightBoundary?.length, expectedRightCurve.points),
      derivedLength(actualRightBoundary?.length, actualRightCurve.points),
      acc,
    );
    compareSamples(`${path}.left_sample`, expected.left_sample, actual.left_sample, acc);
    compareSamples(`${path}.right_sample`, expected.right_sample, actual.right_sample, acc);
    compareSamples(
      `${path}.left_road_sample`,
      expected.left_road_sample,
      actual.left_road_sample,
      acc,
    );
    compareSamples(
      `${path}.right_road_sample`,
      expected.right_road_sample,
      actual.right_road_sample,
      acc,
    );
    return;
  }

  if (entityType === 'road') {
    compareRoadSections(path, expected.section, actual.section, acc);
    return;
  }

  if (entityType === 'overlap') {
    compareRegionOverlaps(path, expected.region_overlap, actual.region_overlap, acc);
    return;
  }

  if (entityType === 'signal') {
    comparePolygon(`${path}.boundary`, expected.boundary, actual.boundary, acc);
    compareCurveArray(`${path}.stop_line`, expected.stop_line, actual.stop_line, acc);
    compareSubsignalLocations(path, expected.subsignal, actual.subsignal, acc);
    return;
  }

  if (ENTITY_POLYGON_TYPES[entityType]) {
    comparePolygon(`${path}.polygon`, expected.polygon, actual.polygon, acc);
  }
  if (entityType === 'barrierGate' || entityType === 'stopSign' || entityType === 'yieldSign') {
    compareCurveArray(`${path}.stop_line`, expected.stop_line, actual.stop_line, acc);
  }
  if (entityType === 'speedBump') {
    compareCurveArray(`${path}.position`, expected.position, actual.position, acc);
  }
}

function copyWithoutKeys(record: Raw, omit: readonly string[]): Raw {
  const out: Raw = {};
  for (const key of Object.keys(record)) {
    if (omit.includes(key)) continue;
    out[key] = record[key];
  }
  return out;
}

function stripLaneBoundary(value: unknown): Raw | undefined {
  const record = asRecord(value);
  if (!record) return undefined;
  const out = copyWithoutKeys(record, ['curve', 'length']);
  return Object.keys(out).length > 0 ? out : undefined;
}

function stripBoundaryEdge(value: unknown): Raw | undefined {
  const record = asRecord(value);
  if (!record) return undefined;
  // Keep geometry-only edges as `{}` placeholders so array indices used by
  // `compareBoundaryPolygon` stay aligned with the unstripped entity.
  return copyWithoutKeys(record, ['curve']);
}

function stripBoundaryPolygon(value: unknown): Raw | undefined {
  const record = asRecord(value);
  if (!record) return undefined;
  const out: Raw = {};
  for (const key of Object.keys(record)) {
    if (key === 'edge') continue;
    out[key] = record[key];
  }
  if (Array.isArray(record.edge)) {
    const edges = record.edge
      .map(stripBoundaryEdge)
      .filter((edge): edge is Raw => edge !== undefined);
    if (edges.length > 0) out.edge = edges;
  } else if (record.edge !== undefined) {
    out.edge = record.edge;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function stripRoadBoundary(value: unknown): Raw | undefined {
  const record = asRecord(value);
  if (!record) return undefined;
  const out: Raw = {};
  for (const key of Object.keys(record)) {
    if (key === 'outer_polygon' || key === 'hole') continue;
    out[key] = record[key];
  }
  if (record.outer_polygon !== undefined) {
    const outer = stripBoundaryPolygon(record.outer_polygon);
    if (outer) out.outer_polygon = outer;
  }
  if (Array.isArray(record.hole)) {
    const holes = record.hole
      .map(stripBoundaryPolygon)
      .filter((hole): hole is Raw => hole !== undefined);
    if (holes.length > 0) out.hole = holes;
  } else if (record.hole !== undefined) {
    out.hole = record.hole;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function stripRoadSection(value: unknown): Raw | undefined {
  const record = asRecord(value);
  if (!record) return undefined;
  const out = copyWithoutKeys(record, ['boundary']);
  if (record.boundary !== undefined) {
    const boundary = stripRoadBoundary(record.boundary);
    if (boundary) out.boundary = boundary;
  }
  return out;
}

function stripRegionOverlap(value: unknown): Raw | undefined {
  const record = asRecord(value);
  if (!record) return undefined;
  return copyWithoutKeys(record, ['polygon']);
}

/**
 * Return a shallow view of a raw decoded entity with every geometry field
 * removed, so `compareProtoTrees` can enforce strict equality on the
 * remaining non-geometry fields. Untouched leaf values (curves, arrays,
 * nested records) are shared with the input, never cloned; the returned view
 * is read-only and must not be mutated. Geometry-only optional containers
 * collapse away (covered by `compareEntityGeometry` + `geometryMissing`),
 * while geometry-only array entries collapse to `{}` placeholders to keep
 * positional comparison aligned with the geometry comparators.
 */
export function stripEntityGeometry(entityType: string, value: unknown): Raw {
  const record = asRecord(value);
  if (!record) return {};
  if (entityType === 'lane') {
    const out = copyWithoutKeys(record, [
      'central_curve',
      'length',
      'left_sample',
      'right_sample',
      'left_road_sample',
      'right_road_sample',
      'left_boundary',
      'right_boundary',
    ]);
    for (const side of ['left_boundary', 'right_boundary'] as const) {
      if (record[side] === undefined) continue;
      const boundary = stripLaneBoundary(record[side]);
      if (boundary) out[side] = boundary;
    }
    return out;
  }
  if (entityType === 'road') {
    if (!Array.isArray(record.section)) return copyWithoutKeys(record, []);
    const out = copyWithoutKeys(record, ['section']);
    out.section = record.section
      .map(stripRoadSection)
      .filter((section): section is Raw => section !== undefined);
    return out;
  }
  if (entityType === 'overlap') {
    if (!Array.isArray(record.region_overlap)) return copyWithoutKeys(record, []);
    const out = copyWithoutKeys(record, ['region_overlap']);
    out.region_overlap = record.region_overlap
      .map(stripRegionOverlap)
      .filter((region): region is Raw => region !== undefined);
    return out;
  }
  if (entityType === 'signal') {
    const out = copyWithoutKeys(record, ['boundary', 'stop_line', 'subsignal']);
    if (Array.isArray(record.subsignal)) {
      out.subsignal = record.subsignal.map((item) => {
        const sub = asRecord(item);
        return sub ? copyWithoutKeys(sub, ['location']) : item;
      });
    } else if (record.subsignal !== undefined) {
      out.subsignal = record.subsignal;
    }
    return out;
  }
  const omit: string[] = [];
  if (ENTITY_POLYGON_TYPES[entityType]) omit.push('polygon');
  if (entityType === 'barrierGate' || entityType === 'stopSign' || entityType === 'yieldSign') {
    omit.push('stop_line');
  }
  if (entityType === 'speedBump') omit.push('position');
  return omit.length === 0 ? record : copyWithoutKeys(record, omit);
}
