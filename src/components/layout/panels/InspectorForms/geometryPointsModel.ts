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
import { pointsToCurve } from '@/core/geometry/apolloCompile/conversions';
import { setAllEditPoints } from '@/lib/entityOps/edit';
import type { ApolloPolygon, Curve } from '@/types/apollo';
import type { GeoPoint, MapEntity } from '@/types/entities';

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
    entityType: 'junction' | 'pncJunction' | 'parkingSpace' | 'crosswalk' | 'clearArea' | 'area';
  }
>;

type LineEntity = Extract<
  MapEntity,
  { entityType: 'stopSign' | 'yieldSign' | 'speedBump' | 'barrierGate' }
>;

const POLYGON_TYPES = new Set<string>([
  'junction',
  'pncJunction',
  'parkingSpace',
  'crosswalk',
  'clearArea',
  'area',
]);

const LINE_TYPES = new Set<string>(['stopSign', 'yieldSign', 'speedBump', 'barrierGate']);

function isPolygonEntity(entity: MapEntity): entity is PolygonEntity {
  return POLYGON_TYPES.has(entity.entityType);
}

function isLineEntity(entity: MapEntity): entity is LineEntity {
  return LINE_TYPES.has(entity.entityType);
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
      closed: isPolygonClosedElement(entity.entityType),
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
    return setAllEditPoints(entity, [...points]);
  }
  if (isPolygonEntity(entity)) {
    const closed = isPolygonClosedElement(entity.entityType);
    const ring = closed ? closePolygonPoints(points) : openPolygonPoints(points);
    if (samePoints(entity.polygon.points, ring)) return entity;
    return { ...entity, polygon: { points: ring } satisfies ApolloPolygon };
  }
  if (isLineEntity(entity)) return applyLinePoints(entity, points);
  return entity;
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
