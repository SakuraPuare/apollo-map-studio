import { DEFAULT_LANE_HALF_WIDTH } from '@/config/mapConstants';
import { isPolygonClosedElement, type MapElementType } from '@/core/elementDescriptors';
import { deriveLaneBoundaryGeometry } from '@/core/elements/derive/rules/laneGeometry';
import { closePolygonRing, openPolygonRing, type LngLat } from '@/core/geometry/interpolate';
import { pointsToCoords } from '@/core/geometry/coords';
import { polylineLengthMeters } from '@/lib/geo';
import type { ApolloEntity, Curve, CurveSegment } from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import { curvePoints, explicitLaneBoundaryEdges } from './laneBoundaryGeometry';
import { pointsToCurve, polylineStartHeading } from './conversions';
import { offsetPolylineDeg } from './offsetPolyline';
import { syncTemplateDerivedSignalGeometry } from './signalTemplate';

const POLYGON_EDIT_TYPES = new Set([
  'junction',
  'pncJunction',
  'parkingSpace',
  'crosswalk',
  'clearArea',
  'area',
  'parkingLot',
]);

const AREA_HIT_TYPES = new Set([...POLYGON_EDIT_TYPES, 'lane']);

/**
 * Polygon edit points expose distinct ring vertices: reads drop the repeated
 * closing point and writes apply the official closure convention per
 * `isPolygonClosedElement` (closed rings re-append the first point,
 * parkingSpace stays open). Preserves vertex z.
 */
function polygonRingPoints(points: readonly GeoPoint[], closed: boolean): GeoPoint[] {
  const coords = points.map((point) => [point.x, point.y] as LngLat);
  const ring = closed ? closePolygonRing(coords) : openPolygonRing(coords);
  return ring.map(([x, y], index) => {
    const source = points[index] ?? points[0];
    return source?.z !== undefined ? { x, y, z: source.z } : { x, y };
  });
}

function translatePoint(point: GeoPoint, dx: number, dy: number): GeoPoint {
  return {
    x: point.x + dx,
    y: point.y + dy,
    ...(point.z !== undefined ? { z: point.z } : {}),
  };
}

function translateCurve(curve: Curve, dx: number, dy: number): Curve {
  return {
    segments: curve.segments.map((segment) => {
      const points = segment.lineSegment.points.map((point) => translatePoint(point, dx, dy));
      const startPosition = segment.startPosition ??
        segment.lineSegment.points[0] ?? { x: 0, y: 0 };
      return {
        ...segment,
        startPosition: translatePoint(startPosition, dx, dy),
        lineSegment: { points },
      };
    }),
  };
}

function firstCurvePoints(curves: readonly Curve[] | undefined): GeoPoint[] | null {
  const first = curves?.[0];
  if (!first || first.segments.length === 0) return null;
  // Flatten every segment so multi-segment imported stop lines round-trip
  // through edit handles instead of silently exposing only segment 0.
  return curvePoints(first);
}

function withFirstCurvePoints(curves: Curve[], points: GeoPoint[]): Curve[] | null {
  const first = curves[0];
  if (!first || first.segments.length === 0) return null;
  // Rebuild the edited curve with real Apollo segment metadata (`s`,
  // `start_position`, `heading`, `length`) and drop stale trailing segments —
  // they would resurface as duplicate geometry on the next read.
  return [pointsToCurve(points), ...curves.slice(1)];
}

function samePointList(a: readonly GeoPoint[], b: readonly GeoPoint[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const left = a[i]!;
    const right = b[i]!;
    if (left.x !== right.x || left.y !== right.y || (left.z ?? 0) !== (right.z ?? 0)) return false;
  }
  return true;
}

function signalStopLineCurvePoints(curves: readonly Curve[]): GeoPoint[][] {
  return curves.map((curve) => curvePoints(curve));
}

function signalHasStopLinePoints(curves: readonly Curve[]): boolean {
  return curves.some((curve) =>
    curve.segments.some((segment) => segment.lineSegment.points.length > 0),
  );
}

/** Signal edit points: every stop-line curve flattened across its segments,
 *  falling back to the boundary polygon when no stop-line geometry exists.
 *  Exposing all curves lets the single map handle set edit any stop line. */
function getSignalEditPoints(entity: Extract<ApolloEntity, { entityType: 'signal' }>): GeoPoint[] {
  if (!signalHasStopLinePoints(entity.stopLines)) return entity.boundary.points;
  return signalStopLineCurvePoints(entity.stopLines).flat();
}

/**
 * Write edited flat points back to a signal's stop-line curves. Points are
 * distributed by the current per-curve point counts so an edit to one curve
 * leaves the others untouched. Curves whose points did not change keep their
 * original object (and multi-segment metadata); edited curves are rebuilt via
 * `pointsToCurve`. When the point count does not match any curve layout
 * (e.g. a hand-drawn bezier re-sample or a new point count), the edit targets
 * the first curve and later curves are preserved.
 */
function withSignalStopLinePoints(stopLines: Curve[], points: GeoPoint[]): Curve[] | null {
  if (stopLines.length === 0) return null;
  const lists = signalStopLineCurvePoints(stopLines);
  const firstCount = lists[0]?.length ?? 0;
  const total = lists.reduce((sum, list) => sum + list.length, 0);
  if (stopLines.length > 1 && total > firstCount && points.length === total) {
    let offset = 0;
    return stopLines.map((curve, i) => {
      const oldPoints = lists[i]!;
      const slice = points.slice(offset, offset + oldPoints.length);
      offset += oldPoints.length;
      return samePointList(oldPoints, slice) ? curve : pointsToCurve(slice);
    });
  }
  return [pointsToCurve(points), ...stopLines.slice(1)];
}

function moveSignalEntity(
  entity: Extract<ApolloEntity, { entityType: 'signal' }>,
  dx: number,
  dy: number,
): ApolloEntity {
  if (!signalHasStopLinePoints(entity.stopLines)) {
    if (entity.boundary.points.length === 0) return entity;
    return {
      ...entity,
      boundary: {
        points: entity.boundary.points.map((point) => translatePoint(point, dx, dy)),
      },
    };
  }
  const next = {
    ...entity,
    stopLines: entity.stopLines.map((curve) => translateCurve(curve, dx, dy)),
  };
  const synced = syncTemplateDerivedSignalGeometry(entity, next);
  // A template-derived boundary is regenerated at the translated stop line.
  if (synced.boundary !== next.boundary) return synced;
  // Custom/imported boundary moves rigidly with its stop lines.
  return {
    ...synced,
    boundary: {
      points: entity.boundary.points.map((point) => translatePoint(point, dx, dy)),
    },
    subsignals: entity.subsignals.map((sub) =>
      sub.location ? { ...sub, location: translatePoint(sub.location, dx, dy) } : sub,
    ),
  };
}

function hasPolygonPoints(
  entity: ApolloEntity,
): entity is ApolloEntity & { polygon: { points: GeoPoint[] } } {
  return (
    POLYGON_EDIT_TYPES.has(entity.entityType) &&
    'polygon' in entity &&
    Array.isArray(entity.polygon?.points)
  );
}

function getPolygonEditPoints(entity: ApolloEntity): GeoPoint[] | null {
  return hasPolygonPoints(entity) ? polygonRingPoints(entity.polygon.points, false) : null;
}

function setPolygonEditPoints(entity: ApolloEntity, points: GeoPoint[]): ApolloEntity | null {
  return hasPolygonPoints(entity)
    ? ({
        ...entity,
        polygon: {
          points: polygonRingPoints(
            points,
            isPolygonClosedElement(entity.entityType as MapElementType),
          ),
        },
      } as ApolloEntity)
    : null;
}

function getRoadEditPoints(entity: Extract<ApolloEntity, { entityType: 'road' }>): GeoPoint[] {
  return (
    entity.sections[0]?.boundary?.outerPolygon.edges[0]?.curve.segments[0]?.lineSegment.points ?? []
  );
}

function getFallbackLinePoints(entity: ApolloEntity): GeoPoint[] | null {
  if (entity.entityType === 'speedBump') return firstCurvePoints(entity.position) ?? [];
  if (entity.entityType === 'road') return getRoadEditPoints(entity);

  switch (entity.entityType) {
    case 'barrierGate':
      return firstCurvePoints(entity.stopLines) ?? entity.polygon.points;
    case 'signal':
      return getSignalEditPoints(entity);
    case 'stopSign':
    case 'yieldSign':
      return firstCurvePoints(entity.stopLines) ?? [];
    default:
      return null;
  }
}

export function getApolloEditPoints(entity: ApolloEntity): GeoPoint[] {
  const polygon = getPolygonEditPoints(entity);
  if (polygon) return polygon;
  if (entity.entityType === 'lane') return curvePoints(entity.centralCurve);
  return getFallbackLinePoints(entity) ?? [];
}

function setLaneEditPoints(
  entity: Extract<ApolloEntity, { entityType: 'lane' }>,
  points: GeoPoint[],
) {
  // Edit points are the flattened centerline across every curve segment, so
  // writing back replaces the whole curve with one edited segment. Keeping
  // later segments would leave stale points that the next read would surface
  // again (and duplicate the edited ones).
  const firstSegment = entity.centralCurve.segments[0];
  const length = polylineLengthMeters(points);
  const segment: CurveSegment = {
    ...firstSegment,
    s: firstSegment?.s ?? 0,
    ...(points[0] !== undefined ? { startPosition: points[0] } : {}),
    heading: polylineStartHeading(points),
    length,
    lineSegment: { points },
  };
  // Re-derive boundaries from the existing ones as hints (mirrored side,
  // 2-point straight edges, virtual flag, per-s boundary types) before the
  // editGeometry derive pass runs again idempotently.
  const derived = deriveLaneBoundaryGeometry({
    ...entity,
    centralCurve: { segments: [segment] },
  });
  return { ...derived, length };
}

function setRoadEditPoints(
  entity: Extract<ApolloEntity, { entityType: 'road' }>,
  points: GeoPoint[],
) {
  const sections = [...entity.sections];
  const sec0 = sections[0];
  if (!sec0?.boundary) return entity;
  const outer = sec0.boundary.outerPolygon;
  const edges = [...outer.edges];
  const edge0 = edges[0];
  if (!edge0) return entity;
  const segs = [...edge0.curve.segments];
  segs[0] = { ...segs[0]!, lineSegment: { points } };
  edges[0] = { ...edge0, curve: { segments: segs } };
  sections[0] = {
    ...sec0,
    boundary: { ...sec0.boundary, outerPolygon: { ...outer, edges } },
  };
  return { ...entity, sections };
}

export function setAllApolloEditPoints(entity: ApolloEntity, points: GeoPoint[]): ApolloEntity {
  const polygon = setPolygonEditPoints(entity, points);
  if (polygon) return polygon;

  switch (entity.entityType) {
    case 'barrierGate': {
      const stopLines = withFirstCurvePoints(entity.stopLines, points);
      if (stopLines) return { ...entity, stopLines };
      return { ...entity, polygon: { points } } as typeof entity;
    }
    case 'signal': {
      if (!signalHasStopLinePoints(entity.stopLines)) {
        return { ...entity, boundary: { points } } as typeof entity;
      }
      const stopLines = withSignalStopLinePoints(entity.stopLines, points);
      if (!stopLines) return { ...entity, boundary: { points } } as typeof entity;
      const next = { ...entity, stopLines };
      return syncTemplateDerivedSignalGeometry(entity, next) as typeof entity;
    }
    case 'lane':
      return setLaneEditPoints(entity, points);
    case 'stopSign':
    case 'yieldSign': {
      const stopLines = withFirstCurvePoints(entity.stopLines, points);
      return stopLines ? { ...entity, stopLines } : entity;
    }
    case 'speedBump': {
      const position = withFirstCurvePoints(entity.position, points);
      return position ? { ...entity, position } : entity;
    }
    case 'road':
      return setRoadEditPoints(entity, points);
    default:
      return entity;
  }
}

export function setApolloEditPoint(
  entity: ApolloEntity,
  index: number,
  point: GeoPoint,
): ApolloEntity {
  const pts = [...getApolloEditPoints(entity)];
  if (index < 0 || index >= pts.length) return entity;
  pts[index] = point;
  return setAllApolloEditPoints(entity, pts);
}

export function moveApolloEntity(entity: ApolloEntity, dx: number, dy: number): ApolloEntity {
  if (entity.entityType === 'signal') return moveSignalEntity(entity, dx, dy);
  const pts = getApolloEditPoints(entity);
  if (pts.length === 0) return entity;
  if (entity.entityType === 'lane') {
    return {
      ...entity,
      centralCurve: translateCurve(entity.centralCurve, dx, dy),
      leftBoundary: {
        ...entity.leftBoundary,
        curve: translateCurve(entity.leftBoundary.curve, dx, dy),
      },
      rightBoundary: {
        ...entity.rightBoundary,
        curve: translateCurve(entity.rightBoundary.curve, dx, dy),
      },
    };
  }
  return setAllApolloEditPoints(
    entity,
    pts.map((p) => translatePoint(p, dx, dy)),
  );
}

function deleteSignalStopLineVertex(
  entity: Extract<ApolloEntity, { entityType: 'signal' }>,
  index: number,
): ApolloEntity | null {
  const lists = signalStopLineCurvePoints(entity.stopLines);
  let start = 0;
  for (let curveIndex = 0; curveIndex < lists.length; curveIndex++) {
    const curvePts = lists[curveIndex]!;
    const end = start + curvePts.length;
    if (index >= start && index < end) {
      // Each stop-line curve needs at least 2 points.
      if (curvePts.length <= 2) return null;
      const localIndex = index - start;
      const remaining = curvePts.filter((_, i) => i !== localIndex);
      const stopLines = entity.stopLines.map((curve, i) =>
        i === curveIndex ? pointsToCurve(remaining) : curve,
      );
      return syncTemplateDerivedSignalGeometry(entity, { ...entity, stopLines });
    }
    start = end;
  }
  return entity;
}

export function deleteApolloVertex(entity: ApolloEntity, index: number): ApolloEntity | null {
  if (entity.entityType === 'signal' && signalHasStopLinePoints(entity.stopLines)) {
    return deleteSignalStopLineVertex(entity, index);
  }
  const pts = getApolloEditPoints(entity);
  // lane 的 editPoints 是中心线（折线），最小 2 点；其他面元素的 editPoints 是
  // 多边形环，最小 3 点。用 isApolloPolygonEditPoints 而非 isApolloAreaEntity——
  // 后者把 lane 也算 area（hitTest 需要），但删点要看的是 editPoints 本身的拓扑。
  const min = isApolloPolygonEditPoints(entity) ? 3 : 2;
  if (pts.length <= min) return null;
  return setAllApolloEditPoints(
    entity,
    pts.filter((_, i) => i !== index),
  );
}

export function apolloEntityCoords(entity: ApolloEntity): LngLat[] {
  const pts = getApolloEditPoints(entity);
  if (pts.length === 0) return [];
  if (entity.entityType === 'lane') {
    const explicitEdges = explicitLaneBoundaryEdges(entity);
    if (explicitEdges) {
      return [...explicitEdges.left, ...[...explicitEdges.right].reverse()].map(
        (point) => [point.x, point.y] as LngLat,
      );
    }
    const leftW = entity.leftSamples[0]?.width ?? DEFAULT_LANE_HALF_WIDTH;
    const rightW = entity.rightSamples[0]?.width ?? DEFAULT_LANE_HALF_WIDTH;
    const left = offsetPolylineDeg(pts, leftW, 'left');
    const right = offsetPolylineDeg(pts, rightW, 'right');
    // Keep lane hit-test rings non-self-intersecting; compileApolloFeatures
    // builds the same left + reversed-right polygon.
    return [...left, ...[...right].reverse()].map((point) => [point.x, point.y] as LngLat);
  }
  return pointsToCoords(pts);
}

export function isApolloAreaEntity(entity: { entityType: string }): boolean {
  return AREA_HIT_TYPES.has(entity.entityType);
}

/**
 * Whether this entity's `getApolloEditPoints` output is a polygon ring
 * (true) or an open polyline (false). Polygon edit points are the distinct
 * ring vertices; writes re-close the ring per `isPolygonClosedElement`
 * (parkingSpace stays open).
 *
 * Distinct from `isApolloAreaEntity`:
 *   - lane is "area" (hitTest treats fill interior as a hit) but its editPoints
 *     are the central curve — a polyline. Using `isApolloAreaEntity` for hot
 *     layer rendering would close the central curve into a polygon.
 *   - signal/stopSign/yieldSign/barrierGate/speedBump edit on stop_line /
 *     position curves — polyline.
 */
export function isApolloPolygonEditPoints(entity: { entityType: string }): boolean {
  return POLYGON_EDIT_TYPES.has(entity.entityType);
}
