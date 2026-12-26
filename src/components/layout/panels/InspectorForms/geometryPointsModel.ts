/**
 * Pure geometry-points model backing the numeric coordinate editor in map
 * entity Inspector forms.
 *
 * Three editable shapes:
 *   - `lane`    — centralCurve vertices (open polyline, min 2 points)
 *   - `polygon` — junction/pncJunction/crosswalk/clearArea/area closed rings
 *                 and parkingSpace open rings (min 3 distinct vertices)
 *   - `line`    — stopSign/yieldSign/speedBump/barrierGate first-curve points
 *                 (stop_line / position, min 2 points)
 *
 * Closed polygon rings are edited as distinct vertices (`openPolygonRing`)
 * and written back through `closePolygonRing` so the official closure
 * convention survives every numeric edit. Writes go through
 * `setAllEditPoints` (the same choke point canvas drags use) so lane
 * boundary/sample derivation runs before the store mutation pipeline
 * reconciles topology, overlaps and road boundaries.
 */
import { isPolygonClosedElement } from '@/core/elementDescriptors';
import { closePolygonRing, openPolygonRing, type LngLat } from '@/core/geometry/interpolate';
import { curvePoints } from '@/core/geometry/primitives';
import { pointsToCurve, polylineStartHeading } from '@/core/geometry/apolloCompile/conversions';
import { applyDerive, markUserOverride } from '@/core/elements/derive';
import { deriveLaneBoundaryGeometry } from '@/core/elements/derive/rules/laneGeometry';
import { DEFAULT_LANE_HALF_WIDTH } from '@/config/mapConstants';
import { polylineLengthMeters } from '@/lib/geo';
import { setAllEditPoints } from '@/lib/entityOps/edit';
import type {
  ApolloPolygon,
  Curve,
  CurveSegment,
  LaneEntity,
  LaneSampleAssociation,
} from '@/types/apollo';
import type { GeoPoint, MapEntity } from '@/types/entities';

/** @public */
export type GeometryPointsKind = 'lane' | 'polygon' | 'line';

export interface GeometryPointsView {
  kind: GeometryPointsKind;
  /** Editable vertices. Closed polygon rings expose distinct vertices only. */
  points: GeoPoint[];
  minPoints: number;
  /** True when the stored polygon ring repeats the first point at the end. */
  closed: boolean;
  /** Number of curves backing a line element (0 when none exist yet). */
  curveCount: number;
}

type PolygonEntity = Extract<
  MapEntity,
  {
    entityType:
      | 'junction'
      | 'pncJunction'
      | 'parkingSpace'
      | 'crosswalk'
      | 'clearArea'
      | 'area'
      | 'parkingLot'
      | 'speedControl';
  }
>;

type LineEntity = Extract<
  MapEntity,
  { entityType: 'stopSign' | 'yieldSign' | 'speedBump' | 'barrierGate' }
>;

const POLYGON_TYPES: Record<string, true> = {
  junction: true,
  pncJunction: true,
  parkingSpace: true,
  crosswalk: true,
  clearArea: true,
  area: true,
  parkingLot: true,
  speedControl: true,
};

/** Parking lot / speed control have no drawable descriptor; preserve authored ring closure. */
function polygonIsClosed(entity: PolygonEntity): boolean {
  if (entity.entityType === 'parkingLot' || entity.entityType === 'speedControl') {
    const points = entity.polygon.points;
    if (points.length < 2) return false;
    const first = points[0]!;
    const last = points[points.length - 1]!;
    return first.x === last.x && first.y === last.y;
  }
  return isPolygonClosedElement(entity.entityType);
}

const LINE_TYPES: Record<string, true> = {
  stopSign: true,
  yieldSign: true,
  speedBump: true,
  barrierGate: true,
};

function isPolygonEntity(entity: MapEntity): entity is PolygonEntity {
  return POLYGON_TYPES[entity.entityType] === true;
}

function isLineEntity(entity: MapEntity): entity is LineEntity {
  return LINE_TYPES[entity.entityType] === true;
}

function samePoints(a: readonly GeoPoint[], b: readonly GeoPoint[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const left = a[i]!;
    const right = b[i]!;
    if (left.x !== right.x || left.y !== right.y || (left.z ?? 0) !== (right.z ?? 0)) {
      return false;
    }
  }
  return true;
}

function toLngLat(point: GeoPoint): LngLat {
  return [point.x, point.y];
}

function fromLngLat(coord: LngLat, source: GeoPoint | undefined): GeoPoint {
  const [x, y] = coord;
  return source?.z !== undefined ? { x, y, z: source.z } : { x, y };
}

/** Distinct vertices of a polygon ring (closing duplicate removed). */
export function openPolygonPoints(points: readonly GeoPoint[]): GeoPoint[] {
  const ring = openPolygonRing(points.map(toLngLat));
  return ring.map((coord, index) => fromLngLat(coord, points[index]));
}

/** Polygon ring in the official closure convention (first point repeated last). */
export function closePolygonPoints(points: readonly GeoPoint[]): GeoPoint[] {
  const ring = closePolygonRing(points.map(toLngLat));
  return ring.map((coord, index) => fromLngLat(coord, points[index] ?? points[0]));
}

function lineCurves(entity: LineEntity): Curve[] {
  if (entity.entityType === 'speedBump') return entity.position;
  return entity.stopLines;
}

function firstCurvePoints(curves: readonly Curve[]): GeoPoint[] {
  const first = curves[0];
  if (!first || first.segments.length === 0) return [];
  return curvePoints(first);
}

export function pointSignature(point: GeoPoint): string {
  return [point.x, point.y, point.z ?? ''].join('|');
}

export type LaneSide = 'left' | 'right';

export type LaneSampleKey = 'leftSamples' | 'rightSamples' | 'leftRoadSamples' | 'rightRoadSamples';

const LANE_SAMPLE_KEYS: readonly LaneSampleKey[] = [
  'leftSamples',
  'rightSamples',
  'leftRoadSamples',
  'rightRoadSamples',
];

function sameSamples(
  a: readonly LaneSampleAssociation[],
  b: readonly LaneSampleAssociation[],
): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i]!.s !== b[i]!.s || a[i]!.width !== b[i]!.width) return false;
  }
  return true;
}

/** Editable vertices of a lane's authored left/right boundary curve. */
export function getLaneBoundaryPointsView(lane: LaneEntity, side: LaneSide): GeometryPointsView {
  const boundary = side === 'left' ? lane.leftBoundary : lane.rightBoundary;
  return {
    kind: 'line',
    points: curvePoints(boundary.curve),
    minPoints: 2,
    closed: false,
    curveCount: boundary.curve.segments.length,
  };
}

/**
 * Write a lane boundary curve from numeric vertices. The curve is rebuilt
 * with Apollo segment metadata and both `leftBoundary.curve` and
 * `leftBoundary.length` are pinned in `_userOverrides` so derive no longer
 * replaces the authored boundary on subsequent geometry edits.
 */
export function applyLaneBoundaryPoints(
  lane: LaneEntity,
  side: LaneSide,
  points: readonly GeoPoint[],
): LaneEntity {
  const boundaryKey = side === 'left' ? 'leftBoundary' : 'rightBoundary';
  const boundary = lane[boundaryKey];
  if (samePoints(curvePoints(boundary.curve), points)) return lane;
  const nextBoundary = {
    ...boundary,
    curve: pointsToCurve([...points]),
    length: polylineLengthMeters(points),
  };
  let next: LaneEntity = { ...lane, [boundaryKey]: nextBoundary };
  next = markUserOverride(next, `${boundaryKey}.curve`);
  next = markUserOverride(next, `${boundaryKey}.length`);
  return next;
}

/** Copy of one lane sample list (s + width rows). */
export function getLaneSamples(lane: LaneEntity, key: LaneSampleKey): LaneSampleAssociation[] {
  return lane[key].map((sample) => ({ s: sample.s, width: sample.width }));
}

/**
 * Replace one lane sample list. Pins the sample key in `_userOverrides` so
 * the boundary-geometry derive rule leaves the authored profile alone.
 */
export function applyLaneSamples(
  lane: LaneEntity,
  key: LaneSampleKey,
  samples: readonly LaneSampleAssociation[],
): LaneEntity {
  if (!LANE_SAMPLE_KEYS.includes(key)) return lane;
  if (sameSamples(lane[key], samples)) return lane;
  const next: LaneEntity = {
    ...lane,
    [key]: samples.map((sample) => ({ s: sample.s, width: sample.width })),
  };
  return markUserOverride(next, key);
}

/** Append a sample one step past the last one (width copied). */
export function addLaneSample(
  samples: readonly LaneSampleAssociation[],
  defaultWidth = DEFAULT_LANE_HALF_WIDTH,
): LaneSampleAssociation[] {
  const last = samples[samples.length - 1];
  if (!last) return [{ s: 0, width: defaultWidth }];
  const prev = samples[samples.length - 2];
  const gap = prev ? last.s - prev.s : 1;
  return [...samples, { s: last.s + (gap > 0 ? gap : 1), width: last.width }];
}

/** Remove one sample row (an empty list is valid — derive falls back to default). */
export function removeLaneSample(
  samples: readonly LaneSampleAssociation[],
  index: number,
): LaneSampleAssociation[] | null {
  if (index < 0 || index >= samples.length) return null;
  return samples.filter((_, i) => i !== index);
}

/**
 * Editable vertices for an entity, or `null` when the entity type has no
 * numeric point editor (signal stop lines stay in the signal form).
 */
export function getGeometryPointsView(entity: MapEntity): GeometryPointsView | null {
  if (entity.entityType === 'lane') {
    return {
      kind: 'lane',
      points: curvePoints(entity.centralCurve),
      minPoints: 2,
      closed: false,
      curveCount: entity.centralCurve.segments.length,
    };
  }
  if (isPolygonEntity(entity)) {
    return {
      kind: 'polygon',
      points: openPolygonPoints(entity.polygon.points),
      minPoints: 3,
      closed: polygonIsClosed(entity),
      curveCount: 0,
    };
  }
  if (isLineEntity(entity)) {
    const curves = lineCurves(entity);
    const points = firstCurvePoints(curves);
    if (entity.entityType === 'barrierGate' && points.length === 0) {
      return {
        kind: 'line',
        points: [...entity.polygon.points],
        minPoints: 2,
        closed: false,
        curveCount: curves.length,
      };
    }
    return { kind: 'line', points, minPoints: 2, closed: false, curveCount: curves.length };
  }
  return null;
}

function applyLinePoints(entity: LineEntity, points: readonly GeoPoint[]): MapEntity {
  const curves = lineCurves(entity);
  const hasCurve = curves.length > 0 && firstCurvePoints(curves).length > 0;
  if (!hasCurve) {
    if (entity.entityType === 'barrierGate') {
      if (samePoints(entity.polygon.points, points)) return entity;
      return { ...entity, polygon: { points: [...points] } };
    }
    const curve = pointsToCurve([...points]);
    return entity.entityType === 'speedBump'
      ? { ...entity, position: [curve] }
      : { ...entity, stopLines: [curve] };
  }
  if (samePoints(firstCurvePoints(curves), points)) return entity;
  return setAllEditPoints(entity, [...points]);
}

/**
 * Write edited vertices back to the entity. Lane/polyline curves rebuild
 * Apollo segment metadata (`startPosition`/`heading`/`length`) and re-derive
 * lane boundaries/samples; polygon rings are re-closed per element convention.
 */
export function applyGeometryPoints(entity: MapEntity, points: readonly GeoPoint[]): MapEntity {
  if (entity.entityType === 'lane') {
    if (samePoints(curvePoints(entity.centralCurve), points)) return entity;
    return applyLaneCenterlinePoints(entity, points);
  }
  if (isPolygonEntity(entity)) {
    const closed = polygonIsClosed(entity);
    const ring = closed ? closePolygonPoints(points) : openPolygonPoints(points);
    if (samePoints(entity.polygon.points, ring)) return entity;
    return { ...entity, polygon: { points: ring } satisfies ApolloPolygon };
  }
  if (isLineEntity(entity)) return applyLinePoints(entity, points);
  return entity;
}

/**
 * Rebuild a lane's centralCurve with Apollo segment metadata. When the user
 * authored boundary curves or width samples (those override paths are pinned),
 * the pre-derive inside `setAllEditPoints` would clobber them, so this bypasses
 * that shortcut and lets `applyDerive` honor the rule-level override gate.
 */
function applyLaneCenterlinePoints(lane: LaneEntity, points: readonly GeoPoint[]): LaneEntity {
  const firstSegment = lane.centralCurve.segments[0];
  const length = polylineLengthMeters(points);
  const segment: CurveSegment = {
    ...firstSegment,
    s: firstSegment?.s ?? 0,
    ...(points[0] !== undefined ? { startPosition: points[0] } : {}),
    heading: polylineStartHeading(points),
    length,
    lineSegment: { points: [...points] },
  };
  const next: LaneEntity = { ...lane, centralCurve: { segments: [segment] }, length };
  const overrides = lane._userOverrides ?? [];
  const boundaryPinned =
    overrides.includes('leftBoundary.curve') ||
    overrides.includes('leftBoundary.length') ||
    overrides.includes('rightBoundary.curve') ||
    overrides.includes('rightBoundary.length') ||
    overrides.includes('leftSamples') ||
    overrides.includes('rightSamples') ||
    overrides.includes('leftRoadSamples') ||
    overrides.includes('rightRoadSamples');
  const prepared = boundaryPinned ? next : deriveLaneBoundaryGeometry(next);
  return applyDerive(prepared, { cause: 'editGeometry', prev: lane });
}

/**
 * Append a vertex at the end. Polygons insert at the midpoint of the closing
 * edge so the shape stays valid; lines extend the last segment by its own
 * length (scale-invariant for both lng/lat and local-ENU coordinates).
 */
export function addGeometryPoint(view: Pick<GeometryPointsView, 'kind' | 'points'>): GeoPoint[] {
  const { points, kind } = view;
  const last = points[points.length - 1];
  if (!last) return [{ x: 0, y: 0 }];
  const first = points[0]!;
  if (kind === 'polygon') {
    if (points.length >= 2) {
      return [...points, { x: (last.x + first.x) / 2, y: (last.y + first.y) / 2 }];
    }
    return [...points, { x: last.x + 1, y: last.y }];
  }
  const prev = points[points.length - 2];
  if (prev) {
    const dx = last.x - prev.x;
    const dy = last.y - prev.y;
    if (dx !== 0 || dy !== 0) return [...points, { x: last.x + dx, y: last.y + dy }];
  }
  return [...points, { x: last.x + 1, y: last.y }];
}

/** Remove one vertex, refusing to go below the element's minimum point count. */
export function removeGeometryPoint(
  points: readonly GeoPoint[],
  index: number,
  minPoints: number,
): GeoPoint[] | null {
  if (index < 0 || index >= points.length) return null;
  if (points.length <= minPoints) return null;
  return points.filter((_, i) => i !== index);
}

/** Rebuild one curve in a curve list from edited numeric vertices. */
export function replaceCurvePoints(
  curves: readonly Curve[],
  index: number,
  points: readonly GeoPoint[],
): Curve[] | null {
  const current = curves[index];
  if (!current || index < 0) return null;
  if (samePoints(curvePoints(current), points)) return null;
  return curves.map((curve, i) => (i === index ? pointsToCurve([...points]) : curve));
}

/** Append a default straight 2-point curve continuing the last curve's direction. */
export function appendDefaultCurve(curves: readonly Curve[]): Curve[] {
  const last = curves[curves.length - 1];
  const points = last ? curvePoints(last) : [];
  const anchor = points[points.length - 1] ?? { x: 0, y: 0 };
  const prev = points.length > 1 ? points[points.length - 2] : undefined;
  let ux = 1;
  let uy = 0;
  if (prev) {
    const dx = anchor.x - prev.x;
    const dy = anchor.y - prev.y;
    const len = Math.hypot(dx, dy);
    if (len > 0) {
      ux = dx / len;
      uy = dy / len;
    }
  }
  const step = 1;
  const start = { x: anchor.x + ux * step, y: anchor.y + uy * step };
  const end = { x: start.x + ux * step, y: start.y + uy * step };
  return [...curves, pointsToCurve([start, end])];
}

/** Remove one curve from a curve list (returns null for an out-of-range index). */
export function removeCurveAt(curves: readonly Curve[], index: number): Curve[] | null {
  if (index < 0 || index >= curves.length) return null;
  return curves.filter((_, i) => i !== index);
}
