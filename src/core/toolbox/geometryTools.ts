import { applyDerive, hasDeriveRules } from '@/core/elements/derive';
import { DEG_TO_M, projectPoint } from '@/core/geometry/apolloCompile/projection';
import { polylineLengthMeters } from '@/utils/geo';
import type { BoundaryPolygon, Curve, CurveSegment, LaneEntity, RoadEntity } from '@/types/apollo';
import type { GeoPoint, MapEntity } from '@/types/entities';

/** @public */
export interface SimplifyGeometryOptions {
  toleranceMeters: number;
}

/** @public */
export interface GeometryToolProgress {
  processed: number;
  total: number;
}

/** @public */
export interface CooperativeGeometryOptions {
  onProgress?: (progress: GeometryToolProgress) => void;
}

export interface GeometryToolStats {
  entityCount: number;
  curveCount: number;
  pointCount: number;
}

export interface GeometryToolResult {
  changes: Map<string, MapEntity>;
  before: GeometryToolStats;
  after: GeometryToolStats;
}

const SLICE_BUDGET_MS = 8;

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

async function yieldToMain(): Promise<void> {
  // Let rendering and timer callbacks run between slices. `scheduler.yield`
  // continuations can outrun paint in tight loops, leaving the progress
  // overlay invisible until the whole operation finishes.
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
}

async function runCooperativeEntityWork(
  entities: ReadonlyMap<string, MapEntity>,
  options: CooperativeGeometryOptions,
  countEntity: (entity: MapEntity) => boolean,
  work: (entity: MapEntity, changes: Map<string, MapEntity>) => void,
): Promise<Map<string, MapEntity>> {
  let total = 0;
  for (const entity of entities.values()) {
    if (countEntity(entity)) total++;
  }
  const changes = new Map<string, MapEntity>();
  options.onProgress?.({ processed: 0, total });

  let processed = 0;
  let sliceStart = nowMs();
  for (const entity of entities.values()) {
    if (!countEntity(entity)) continue;
    work(entity, changes);
    processed++;
    if (nowMs() - sliceStart >= SLICE_BUDGET_MS) {
      options.onProgress?.({ processed, total });
      await yieldToMain();
      sliceStart = nowMs();
    }
  }
  options.onProgress?.({ processed: total, total });
  return changes;
}

interface CurveSimplifyResult {
  curve: Curve;
  beforePoints: number;
  afterPoints: number;
  changed: boolean;
}

interface SegmentSimplifyResult {
  segment: CurveSegment;
  pointCount: number;
  lengthMeters: number;
  changed: boolean;
}

function isSimplifiableEntity(entity: MapEntity): boolean {
  return entity.entityType === 'lane' || entity.entityType === 'road';
}

export function simplifyRoadGeometry(
  entities: ReadonlyMap<string, MapEntity>,
  options: SimplifyGeometryOptions,
): GeometryToolResult {
  const toleranceMeters = Math.max(0, options.toleranceMeters);
  const before = collectGeometryStats(entities);
  const changes = new Map<string, MapEntity>();

  if (toleranceMeters <= 0) {
    return { changes, before, after: before };
  }

  for (const entity of entities.values()) {
    if (!isSimplifiableEntity(entity)) continue;
    const next = simplifyEntityGeometry(entity, toleranceMeters);
    if (next !== entity) changes.set(entity.id, next);
  }

  return { changes, before, after: statsAfterChanges(before, entities, changes) };
}

export async function simplifyRoadGeometryAsync(
  entities: ReadonlyMap<string, MapEntity>,
  options: SimplifyGeometryOptions & CooperativeGeometryOptions,
): Promise<GeometryToolResult> {
  const toleranceMeters = Math.max(0, options.toleranceMeters);
  const before = collectGeometryStats(entities);
  if (toleranceMeters <= 0) {
    options.onProgress?.({ processed: before.entityCount, total: before.entityCount });
    return { changes: new Map(), before, after: before };
  }

  const changes = await runCooperativeEntityWork(
    entities,
    options,
    isSimplifiableEntity,
    (entity, out) => {
      const next = simplifyEntityGeometry(entity, toleranceMeters);
      if (next !== entity) out.set(entity.id, next);
    },
  );
  return { changes, before, after: statsAfterChanges(before, entities, changes) };
}

export function rederiveEditableGeometry(
  entities: ReadonlyMap<string, MapEntity>,
): GeometryToolResult {
  const before = collectGeometryStats(entities);
  const changes = new Map<string, MapEntity>();

  for (const entity of entities.values()) {
    if (!hasDeriveRules(entity.entityType)) continue;
    const next = rederiveEntity(entity);
    if (next !== entity) changes.set(entity.id, next);
  }

  return { changes, before, after: statsAfterChanges(before, entities, changes) };
}

export async function rederiveEditableGeometryAsync(
  entities: ReadonlyMap<string, MapEntity>,
  options: CooperativeGeometryOptions = {},
): Promise<GeometryToolResult> {
  const before = collectGeometryStats(entities);
  const changes = await runCooperativeEntityWork(
    entities,
    options,
    (entity) => hasDeriveRules(entity.entityType),
    (entity, out) => {
      const next = rederiveEntity(entity);
      if (next !== entity) out.set(entity.id, next);
    },
  );
  return { changes, before, after: statsAfterChanges(before, entities, changes) };
}

export function collectGeometryStats(entities: ReadonlyMap<string, MapEntity>): GeometryToolStats {
  const stats: GeometryToolStats = { entityCount: 0, curveCount: 0, pointCount: 0 };
  for (const entity of entities.values()) {
    addEntityStats(stats, entity);
  }
  return stats;
}

function statsAfterChanges(
  before: GeometryToolStats,
  entities: ReadonlyMap<string, MapEntity>,
  changes: ReadonlyMap<string, MapEntity>,
): GeometryToolStats {
  const stats = { ...before };
  for (const [id, next] of changes) {
    const previous = entities.get(id);
    if (previous) addEntityStats(stats, previous, -1);
    addEntityStats(stats, next, 1);
  }
  return stats;
}

function addEntityStats(stats: GeometryToolStats, entity: MapEntity, sign = 1): void {
  if (entity.entityType === 'lane') {
    stats.entityCount += sign;
    stats.curveCount += 3 * sign;
    stats.pointCount +=
      sign *
      (countCurvePoints(entity.centralCurve) +
        countCurvePoints(entity.leftBoundary.curve) +
        countCurvePoints(entity.rightBoundary.curve));
    return;
  }

  if (entity.entityType === 'road') {
    stats.entityCount += sign;
    stats.curveCount += sign * countRoadCurves(entity);
    stats.pointCount += sign * countRoadPoints(entity);
    return;
  }
}

function countRoadCurves(road: RoadEntity): number {
  let count = 0;
  for (const section of road.sections) {
    if (!section.boundary) continue;
    count += section.boundary.outerPolygon.edges.length;
    for (const hole of section.boundary.holes) count += hole.edges.length;
  }
  return count;
}

function countRoadPoints(road: RoadEntity): number {
  let count = 0;
  for (const section of road.sections) {
    if (!section.boundary) continue;
    count += countBoundaryPolygonPoints(section.boundary.outerPolygon);
    for (const hole of section.boundary.holes) count += countBoundaryPolygonPoints(hole);
  }
  return count;
}

function countBoundaryPolygonPoints(polygon: BoundaryPolygon): number {
  let count = 0;
  for (const edge of polygon.edges) count += countCurvePoints(edge.curve);
  return count;
}

function countCurvePoints(curve: Curve): number {
  return curve.segments.reduce((sum, segment) => sum + segment.lineSegment.points.length, 0);
}

function simplifyEntityGeometry(entity: MapEntity, toleranceMeters: number): MapEntity {
  if (entity.entityType === 'lane') {
    return simplifyLane(entity, toleranceMeters);
  }
  if (entity.entityType === 'road') {
    return simplifyRoad(entity, toleranceMeters);
  }
  return entity;
}

function simplifyLane(lane: LaneEntity, toleranceMeters: number): LaneEntity {
  const central = simplifyCurve(lane.centralCurve, toleranceMeters);
  const left = simplifyCurve(lane.leftBoundary.curve, toleranceMeters);
  const right = simplifyCurve(lane.rightBoundary.curve, toleranceMeters);
  if (!central.changed && !left.changed && !right.changed) return lane;

  // Downsampling only reduces point counts: keep the authored samples,
  // boundaries, and topology untouched instead of re-deriving them.
  return {
    ...lane,
    centralCurve: central.curve,
    leftBoundary: left.changed ? { ...lane.leftBoundary, curve: left.curve } : lane.leftBoundary,
    rightBoundary: right.changed
      ? { ...lane.rightBoundary, curve: right.curve }
      : lane.rightBoundary,
  };
}

function simplifyRoad(road: RoadEntity, toleranceMeters: number): RoadEntity {
  let changed = false;
  const sections = road.sections.map((section) => {
    if (!section.boundary) return section;
    const outer = simplifyBoundaryPolygon(section.boundary.outerPolygon, toleranceMeters);
    const holes = section.boundary.holes.map((hole) =>
      simplifyBoundaryPolygon(hole, toleranceMeters),
    );
    const sectionChanged = outer.changed || holes.some((hole) => hole.changed);
    if (!sectionChanged) return section;
    changed = true;
    return {
      ...section,
      boundary: {
        ...section.boundary,
        outerPolygon: outer.polygon,
        holes: holes.map((hole) => hole.polygon),
      },
    };
  });

  return changed ? { ...road, sections } : road;
}

function simplifyBoundaryPolygon(
  polygon: BoundaryPolygon,
  toleranceMeters: number,
): { polygon: BoundaryPolygon; changed: boolean } {
  let changed = false;
  const edges = polygon.edges.map((edge) => {
    const simplified = simplifyCurve(edge.curve, toleranceMeters);
    if (!simplified.changed) return edge;
    changed = true;
    return { ...edge, curve: simplified.curve };
  });
  return changed ? { polygon: { edges }, changed: true } : { polygon, changed: false };
}

function simplifyCurve(curve: Curve, toleranceMeters: number): CurveSimplifyResult {
  let curveChanged = false;
  let beforePoints = 0;
  let afterPoints = 0;
  let cumulativeS = 0;

  const segments = curve.segments.map((segment) => {
    const result = simplifySegment(segment, toleranceMeters, cumulativeS, curveChanged);
    beforePoints += segment.lineSegment.points.length;
    afterPoints += result.pointCount;
    curveChanged ||= result.changed;
    cumulativeS += result.lengthMeters;
    return result.segment;
  });

  return {
    curve: curveChanged ? { segments } : curve,
    beforePoints,
    afterPoints,
    changed: curveChanged,
  };
}

function simplifySegment(
  segment: CurveSegment,
  toleranceMeters: number,
  cumulativeS: number,
  previousSegmentChanged: boolean,
): SegmentSimplifyResult {
  const originalPoints = segment.lineSegment.points;
  const simplifiedPoints = simplifyPoints(originalPoints, toleranceMeters);
  const lengthMeters = polylineLengthMeters(simplifiedPoints);
  const pointsChanged = simplifiedPoints !== originalPoints;

  if (!pointsChanged) {
    return segmentWithMaybeUpdatedS(segment, cumulativeS, previousSegmentChanged, lengthMeters);
  }

  return {
    segment: segmentWithSimplifiedPoints(segment, simplifiedPoints, cumulativeS, lengthMeters),
    pointCount: simplifiedPoints.length,
    lengthMeters,
    changed: true,
  };
}

function segmentWithMaybeUpdatedS(
  segment: CurveSegment,
  cumulativeS: number,
  previousSegmentChanged: boolean,
  lengthMeters: number,
): SegmentSimplifyResult {
  const shouldUpdateS =
    previousSegmentChanged && segment.s !== undefined && segment.s !== cumulativeS;
  return {
    segment: shouldUpdateS ? { ...segment, s: cumulativeS } : segment,
    pointCount: segment.lineSegment.points.length,
    lengthMeters,
    changed: shouldUpdateS,
  };
}

function segmentWithSimplifiedPoints(
  segment: CurveSegment,
  points: GeoPoint[],
  cumulativeS: number,
  lengthMeters: number,
): CurveSegment {
  const next: CurveSegment = { ...segment, lineSegment: { points } };
  if (segment.startPosition !== undefined) next.startPosition = points[0] ?? segment.startPosition;
  if (segment.length !== undefined) next.length = lengthMeters;
  if (segment.heading !== undefined) next.heading = headingFromPoints(points, segment.heading);
  if (segment.s !== undefined) next.s = cumulativeS;
  return next;
}

function simplifyPoints(points: readonly GeoPoint[], toleranceMeters: number): GeoPoint[] {
  if (points.length <= 2 || toleranceMeters <= 0) return points as GeoPoint[];

  const cosLat = Math.cos((averageLat(points) * Math.PI) / 180);
  const xs = new Float64Array(points.length);
  const ys = new Float64Array(points.length);
  for (let i = 0; i < points.length; i++) {
    const point = points[i]!;
    xs[i] = point.x * cosLat * DEG_TO_M;
    ys[i] = point.y * DEG_TO_M;
  }
  const keep = rdpKeep(xs, ys, toleranceMeters);
  let hasDropped = false;
  for (let i = 0; i < keep.length; i++) {
    if (!keep[i]) {
      hasDropped = true;
      break;
    }
  }
  if (!hasDropped) return points as GeoPoint[];

  const simplified: GeoPoint[] = [];
  for (let i = 0; i < points.length; i++) {
    if (keep[i]) simplified.push(points[i]!);
  }
  return simplified;
}

function rdpKeep(xs: Float64Array, ys: Float64Array, toleranceMeters: number): Uint8Array {
  const keep = new Uint8Array(xs.length);
  if (xs.length === 0) return keep;
  keep[0] = 1;
  keep[xs.length - 1] = 1;
  const stack: Array<[number, number]> = [[0, xs.length - 1]];
  const toleranceSq = toleranceMeters * toleranceMeters;

  while (stack.length > 0) {
    const [start, end] = stack.pop()!;
    if (end - start <= 1) continue;

    let furthestIndex = -1;
    let furthestDistSq = toleranceSq;
    for (let i = start + 1; i < end; i++) {
      const distSq = pointToSegmentDistSq(xs, ys, i, start, end);
      if (distSq > furthestDistSq) {
        furthestDistSq = distSq;
        furthestIndex = i;
      }
    }

    if (furthestIndex >= 0) {
      keep[furthestIndex] = 1;
      stack.push([start, furthestIndex], [furthestIndex, end]);
    }
  }

  return keep;
}

function pointToSegmentDistSq(
  xs: Float64Array,
  ys: Float64Array,
  index: number,
  start: number,
  end: number,
): number {
  const px = xs[index]!;
  const py = ys[index]!;
  const ax = xs[start]!;
  const ay = ys[start]!;
  const bx = xs[end]!;
  const by = ys[end]!;
  const dx = bx - ax;
  const dy = by - ay;
  if (dx === 0 && dy === 0) {
    const ex = px - ax;
    const ey = py - ay;
    return ex * ex + ey * ey;
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  const ex = px - cx;
  const ey = py - cy;
  return ex * ex + ey * ey;
}

function averageLat(points: readonly GeoPoint[]): number {
  if (points.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < points.length; i++) sum += points[i]!.y;
  return sum / points.length;
}

function headingFromPoints(points: readonly GeoPoint[], fallback: number): number {
  if (points.length < 2) return fallback;
  const first = points[0]!;
  const last = points[points.length - 1]!;
  if (first.x === last.x && first.y === last.y) return fallback;
  const cosLat = Math.cos(((first.y + last.y) / 2) * (Math.PI / 180));
  const start = projectPoint(first, cosLat);
  const end = projectPoint(last, cosLat);
  return Math.atan2(end.y - start.y, end.x - start.x);
}

function rederiveEntity(entity: MapEntity): MapEntity {
  return applyDerive(entity, { cause: 'editGeometry', prev: entity });
}
