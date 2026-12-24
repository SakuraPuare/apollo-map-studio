import type {
  BoundaryEdge,
  Curve,
  LaneEntity,
  RoadBoundary,
  RoadEntity,
  RoadSection,
} from '@/types/apollo';
import type { GeoPoint, MapEntity } from '@/types/entities';
import { DEFAULT_LANE_HALF_WIDTH } from '@/config/mapConstants';
import { pointsToCurve } from '@/core/geometry/apolloCompile/conversions';
import { curvePoints } from '@/core/geometry/apolloCompile/laneBoundaryGeometry';
import { offsetPolylineVariableDeg } from '@/core/geometry/apolloCompile/offsetPolyline';

interface LaneDirection {
  x: number;
  y: number;
}

interface DirectionGroup {
  dirX: number;
  dirY: number;
  lanes: LaneEntity[];
}

function laneCenterline(lane: LaneEntity): GeoPoint[] {
  return curvePoints(lane.centralCurve);
}

function laneDirection(lane: LaneEntity): LaneDirection | null {
  const points = laneCenterline(lane);
  if (points.length < 2) return null;
  const first = points[0]!;
  const last = points[points.length - 1]!;
  const cosLat = Math.cos((((first.y + last.y) / 2) * Math.PI) / 180);
  const dx = (last.x - first.x) * cosLat;
  const dy = last.y - first.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-12) return null;
  return { x: dx / len, y: dy / len };
}

/**
 * Boundary curve for one lane side. Imported lanes carry authored boundary
 * curves (often 2-point straight lines, preserved verbatim); newly created
 * lanes fall back to offsetting the centerline by the lane width samples.
 */
function laneBoundaryCurve(lane: LaneEntity, side: 'left' | 'right'): Curve | null {
  const boundary = side === 'left' ? lane.leftBoundary : lane.rightBoundary;
  if (curvePoints(boundary.curve).length >= 2) return boundary.curve;

  const center = laneCenterline(lane);
  if (center.length < 2) return null;
  const samples = side === 'left' ? lane.leftSamples : lane.rightSamples;
  let widths: number[];
  if (samples.length === center.length) widths = samples.map((sample) => sample.width);
  else if (samples.length > 0) widths = center.map(() => samples[0]!.width);
  else widths = center.map(() => DEFAULT_LANE_HALF_WIDTH);
  return pointsToCurve(offsetPolylineVariableDeg(center, widths, side));
}

function groupByDirection(lanes: readonly LaneEntity[]): DirectionGroup[] {
  const groups: DirectionGroup[] = [];
  for (const lane of lanes) {
    const dir = laneDirection(lane);
    if (!dir) {
      if (groups.length > 0) groups[0]!.lanes.push(lane);
      else groups.push({ dirX: 0, dirY: 0, lanes: [lane] });
      continue;
    }
    const hit = groups.find(
      (group) =>
        (group.dirX !== 0 || group.dirY !== 0) && group.dirX * dir.x + group.dirY * dir.y > 0,
    );
    if (hit) {
      hit.lanes.push(lane);
      hit.dirX += dir.x;
      hit.dirY += dir.y;
    } else {
      groups.push({ dirX: dir.x, dirY: dir.y, lanes: [lane] });
    }
  }
  return groups;
}

function outerLanes(group: DirectionGroup): { left: LaneEntity; right: LaneEntity } | null {
  const withGeometry = group.lanes.filter((lane) => laneCenterline(lane).length >= 2);
  if (withGeometry.length === 0) {
    const fallback = group.lanes.find(
      (lane) =>
        laneBoundaryCurve(lane, 'left') !== null || laneBoundaryCurve(lane, 'right') !== null,
    );
    if (!fallback) return null;
    return { left: fallback, right: fallback };
  }
  if (withGeometry.length === 1) {
    const lane = withGeometry[0]!;
    return { left: lane, right: lane };
  }

  let dirX = group.dirX;
  let dirY = group.dirY;
  if (Math.hypot(dirX, dirY) < 1e-9) {
    const dir = laneDirection(withGeometry[0]!);
    dirX = dir?.x ?? 1;
    dirY = dir?.y ?? 0;
  }
  const dirLen = Math.hypot(dirX, dirY);
  dirX /= dirLen;
  dirY /= dirLen;
  // Left normal of the travel direction (+90° CCW).
  const leftX = -dirY;
  const leftY = dirX;

  let sumY = 0;
  let count = 0;
  for (const lane of withGeometry) {
    for (const point of laneCenterline(lane)) {
      sumY += point.y;
      count++;
    }
  }
  const cosLat = Math.cos(((count > 0 ? sumY / count : 0) * Math.PI) / 180);

  const centroids = withGeometry.map((lane) => {
    const points = laneCenterline(lane);
    let sx = 0;
    let sy = 0;
    for (const point of points) {
      sx += point.x * cosLat;
      sy += point.y;
    }
    return { lane, x: sx / points.length, y: sy / points.length };
  });
  let gx = 0;
  let gy = 0;
  for (const centroid of centroids) {
    gx += centroid.x;
    gy += centroid.y;
  }
  gx /= centroids.length;
  gy /= centroids.length;

  let left = centroids[0]!;
  let right = centroids[0]!;
  let maxLateral = -Infinity;
  let minLateral = Infinity;
  for (const centroid of centroids) {
    const lateral = (centroid.x - gx) * leftX + (centroid.y - gy) * leftY;
    if (lateral > maxLateral) {
      maxLateral = lateral;
      left = centroid;
    }
    if (lateral < minLateral) {
      minLateral = lateral;
      right = centroid;
    }
  }
  return { left: left.lane, right: right.lane };
}

/**
 * Official roads carry typed outer edges derived from member lanes: each
 * travel-direction group contributes a LEFT_BOUNDARY edge from its outermost
 * left lane's left boundary and a RIGHT_BOUNDARY edge from its outermost right
 * lane's right boundary. Mixed-direction sections therefore produce two edges
 * per direction (e.g. borregas_ave 4-edge roads).
 */
function buildRoadBoundaryEdges(lanes: readonly LaneEntity[]): BoundaryEdge[] | undefined {
  const edges: BoundaryEdge[] = [];
  for (const group of groupByDirection(lanes)) {
    const outer = outerLanes(group);
    if (!outer) continue;
    const leftCurve = laneBoundaryCurve(outer.left, 'left');
    const rightCurve = laneBoundaryCurve(outer.right, 'right');
    if (leftCurve) edges.push({ curve: leftCurve, type: 'LEFT_BOUNDARY' });
    if (rightCurve) edges.push({ curve: rightCurve, type: 'RIGHT_BOUNDARY' });
  }
  return edges.length > 0 ? edges : undefined;
}

function sameCurvePoints(a: Curve, b: Curve): boolean {
  if (a.segments.length !== b.segments.length) return false;
  for (let i = 0; i < a.segments.length; i++) {
    const left = a.segments[i]!.lineSegment.points;
    const right = b.segments[i]!.lineSegment.points;
    if (left.length !== right.length) return false;
    for (let j = 0; j < left.length; j++) {
      if (left[j]!.x !== right[j]!.x || left[j]!.y !== right[j]!.y) return false;
    }
  }
  return true;
}

function sameEdgeSet(existing: readonly BoundaryEdge[], derived: readonly BoundaryEdge[]): boolean {
  if (existing.length !== derived.length) return false;
  const used = new Array<boolean>(derived.length).fill(false);
  for (const edge of existing) {
    let matched = false;
    for (let i = 0; i < derived.length; i++) {
      if (used[i]) continue;
      const candidate = derived[i]!;
      if (candidate.type !== edge.type) continue;
      if (!sameCurvePoints(candidate.curve, edge.curve)) continue;
      used[i] = true;
      matched = true;
      break;
    }
    if (!matched) return false;
  }
  return true;
}

/** Equality is order-insensitive so an unchanged imported boundary is kept verbatim. */
function boundaryEquivalent(
  existing: RoadBoundary | undefined,
  derivedEdges: readonly BoundaryEdge[] | undefined,
): boolean {
  if (!existing && !derivedEdges) return true;
  if (!existing || !derivedEdges) return false;
  if (existing.holes.length > 0) return false;
  return sameEdgeSet(existing.outerPolygon.edges, derivedEdges);
}

function reconcileRoadBoundaryForRoad(
  road: RoadEntity,
  entities: ReadonlyMap<string, MapEntity>,
): RoadEntity {
  let changed = false;
  const sections: RoadSection[] = road.sections.map((section) => {
    const lanes: LaneEntity[] = [];
    for (const laneId of section.laneIds) {
      const entity = entities.get(laneId);
      if (entity?.entityType === 'lane') lanes.push(entity);
    }
    const derivedEdges = lanes.length > 0 ? buildRoadBoundaryEdges(lanes) : undefined;
    if (boundaryEquivalent(section.boundary, derivedEdges)) return section;
    changed = true;
    if (derivedEdges) {
      return {
        ...section,
        boundary: { outerPolygon: { edges: derivedEdges }, holes: [] },
      };
    }
    const { boundary: _old, ...rest } = section;
    void _old;
    return rest;
  });
  return changed ? { ...road, sections } : road;
}

export function findRoadIdsContainingLane(
  entities: ReadonlyMap<string, MapEntity>,
  laneId: string,
): string[] {
  const out: string[] = [];
  for (const entity of entities.values()) {
    if (entity.entityType !== 'road') continue;
    for (const section of entity.sections) {
      for (const id of section.laneIds) {
        if (id === laneId) {
          out.push(entity.id);
          break;
        }
      }
      if (out[out.length - 1] === entity.id) break;
    }
  }
  return out;
}

export function reconcileRoadBoundariesForLane(
  entities: Map<string, MapEntity>,
  laneId: string,
): void {
  for (const roadId of findRoadIdsContainingLane(entities, laneId)) {
    const road = entities.get(roadId);
    if (road?.entityType !== 'road') continue;
    const next = reconcileRoadBoundaryForRoad(road, entities);
    if (next !== road) entities.set(roadId, next);
  }
}

export function reconcileRoadBoundaryById(entities: Map<string, MapEntity>, roadId: string): void {
  const road = entities.get(roadId);
  if (road?.entityType !== 'road') return;
  const next = reconcileRoadBoundaryForRoad(road, entities);
  if (next !== road) entities.set(roadId, next);
}

export function reconcileRoadBoundariesForRoadIds(
  entities: Map<string, MapEntity>,
  roadIds: Iterable<string>,
): void {
  for (const roadId of roadIds) reconcileRoadBoundaryById(entities, roadId);
}
