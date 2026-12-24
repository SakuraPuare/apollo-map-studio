import type {
  BoundaryPolygon,
  LaneEntity,
  RoadBoundary,
  RoadEntity,
  RoadSection,
} from '@/types/apollo';
import type { GeoPoint, MapEntity } from '@/types/entities';
import { pointsToCurve } from '@/core/geometry/apolloCompile/conversions';
import { unionPolygonGeometry } from '@/core/geometry/polygonGeometry';
import { laneCorridorPolygon } from './overlap/laneCorridor';

function toGeoPoints(ring: GeoJSON.Position[]): GeoPoint[] {
  if (ring.length < 4) return [];
  const open = ring.slice(0, -1).map((position) => ({
    x: Number(position[0]),
    y: Number(position[1]),
  }));
  return open.filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
}

function ringArea(ring: GeoJSON.Position[]): number {
  let area = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i]!;
    const b = ring[j]!;
    area += Number(a[0]) * Number(b[1]) - Number(b[0]) * Number(a[1]);
  }
  return Math.abs(area / 2);
}

function boundaryPolygonFromRing(ring: GeoJSON.Position[]): BoundaryPolygon | null {
  const points = toGeoPoints(ring);
  if (points.length < 3) return null;
  return {
    edges: [{ curve: pointsToCurve(points), type: 'NORMAL' }],
  };
}

function largestPolygon(
  geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon,
): GeoJSON.Position[][] | null {
  if (geometry.type === 'Polygon') return geometry.coordinates;
  let best: GeoJSON.Position[][] | null = null;
  let bestArea = -1;
  for (const polygon of geometry.coordinates) {
    const outer = polygon[0];
    if (!outer) continue;
    const area = ringArea(outer);
    if (area > bestArea) {
      bestArea = area;
      best = polygon;
    }
  }
  return best;
}

function buildRoadBoundaryFromLanes(lanes: readonly LaneEntity[]): RoadBoundary | undefined {
  const corridors: GeoPoint[][] = [];
  for (const lane of lanes) {
    const corridor = laneCorridorPolygon(lane);
    if (corridor.length >= 3) corridors.push(corridor);
  }
  if (corridors.length === 0) return undefined;
  const rings = corridors.map((corridor) => corridor.map((p) => [p.x, p.y] as [number, number]));
  const union = unionPolygonGeometry(rings);
  if (!union) return undefined;
  const polygon = largestPolygon(union);
  const outerRing = polygon?.[0];
  if (!outerRing) return undefined;
  const outerPolygon = boundaryPolygonFromRing(outerRing);
  if (!outerPolygon) return undefined;
  const holes: BoundaryPolygon[] = [];
  for (const holeRing of polygon.slice(1)) {
    const hole = boundaryPolygonFromRing(holeRing);
    if (hole) holes.push(hole);
  }
  return { outerPolygon, holes };
}

function boundaryPoints(boundary: BoundaryPolygon | undefined): number[] {
  if (!boundary) return [];
  const out: number[] = [];
  for (const edge of boundary.edges) {
    out.push(edge.type.charCodeAt(0));
    for (const segment of edge.curve.segments) {
      for (const point of segment.lineSegment.points) {
        out.push(point.x, point.y);
      }
    }
  }
  return out;
}

function boundaryEqual(a: RoadBoundary | undefined, b: RoadBoundary | undefined): boolean {
  if (!a || !b) return a === b;
  const aOuter = boundaryPoints(a.outerPolygon);
  const bOuter = boundaryPoints(b.outerPolygon);
  if (aOuter.length !== bOuter.length) return false;
  for (let i = 0; i < aOuter.length; i++) if (aOuter[i] !== bOuter[i]) return false;
  if (a.holes.length !== b.holes.length) return false;
  for (let i = 0; i < a.holes.length; i++) {
    const ah = boundaryPoints(a.holes[i]);
    const bh = boundaryPoints(b.holes[i]);
    if (ah.length !== bh.length) return false;
    for (let j = 0; j < ah.length; j++) if (ah[j] !== bh[j]) return false;
  }
  return true;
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
    const boundary = lanes.length > 0 ? buildRoadBoundaryFromLanes(lanes) : undefined;
    if (boundaryEqual(section.boundary, boundary)) return section;
    changed = true;
    if (boundary) return { ...section, boundary };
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
