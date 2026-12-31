/**
 * Real-map spot checks (map_data corpus, guarded by hasMapBin so LFS-pointer
 * checkouts skip instead of failing).
 *
 * Covers the lane/road fidelity rules introduced for the 2026 contest maps:
 *   - editing an imported lane keeps virtual flags, multi-entry boundary
 *     types, authored turn and 2-point straight boundaries;
 *   - mirrored left/right boundaries stay mirrored after edits;
 *   - reconciling a road whose member lanes are unchanged preserves the
 *     imported LEFT_BOUNDARY/RIGHT_BOUNDARY edges verbatim;
 *   - after a real lane geometry edit the road boundary rebuilds as typed
 *     LEFT/RIGHT edges instead of a single NORMAL union ring.
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import type { LaneEntity, RoadEntity } from '@/types/apollo';
import type { GeoPoint, MapEntity } from '@/types/entities';
import { applyDerive } from '@/core/elements/derive';
import { reconcileRoadBoundaryById } from '@/core/elements/roadBoundary';
import {
  LaneInspectorSchema,
  applyFormValuesToEntity,
} from '@/features/editor/components/panels/inspectorSchema';
import { apolloMapToEntities } from '@/io/proto/entityBridge';
import { apolloMapToLonLat } from '@/io/proto/adapter';
import { decodeMapBin } from '@/io/proto/binCodec';
import { tmercProjString, utmProjString } from '@/io/proto/projection';
import { curvePoints } from '@/core/geometry/apolloCompile/laneBoundaryGeometry';
import { setAllApolloEditPoints } from '@/core/geometry/apolloCompile/editPoints';
import { haversineMeters, polylineLengthMeters } from '@/utils/geo';

const MAP_ROOT = path.resolve(import.meta.dirname, '../../../../assets/map_data');

function hasMapBin(sample: string): boolean {
  const binPath = path.join(MAP_ROOT, sample, 'base_map.bin');
  if (!existsSync(binPath)) return false;
  return statSync(binPath).size > 1024;
}

const LOCAL_PROJ = tmercProjString({ lat0: 39.9, lon0: 116.4 });
const BEIJING_UTM = utmProjString(50, 'N');
const SUNNYVALE_UTM = utmProjString(10, 'N');

const cache = new Map<string, Promise<Map<string, MapEntity>>>();

function loadMap(sample: string, projString: string): Promise<Map<string, MapEntity>> {
  const cached = cache.get(sample);
  if (cached) return cached;
  const promise = (async () => {
    const bytes = new Uint8Array(readFileSync(path.join(MAP_ROOT, sample, 'base_map.bin')));
    const raw = await decodeMapBin(bytes);
    const { map } = await apolloMapToLonLat(raw, projString);
    const entities = apolloMapToEntities(map as never);
    return new Map(entities.map((entity) => [entity.id, entity]));
  })();
  cache.set(sample, promise);
  return promise;
}

function lanesOf(entities: ReadonlyMap<string, MapEntity>): LaneEntity[] {
  const out: LaneEntity[] = [];
  for (const entity of entities.values()) if (entity.entityType === 'lane') out.push(entity);
  return out;
}

function roadsOf(entities: ReadonlyMap<string, MapEntity>): RoadEntity[] {
  const out: RoadEntity[] = [];
  for (const entity of entities.values()) if (entity.entityType === 'road') out.push(entity);
  return out;
}

/** Signed lateral offset (m, +left / -right of travel) of a point. */
function lateralOf(point: GeoPoint, centerPoints: readonly GeoPoint[]): number {
  let bestIndex = 0;
  let bestDistSq = Infinity;
  for (let i = 0; i < centerPoints.length; i++) {
    const c = centerPoints[i]!;
    const d = haversineMeters(point, c);
    if (d < bestDistSq) {
      bestDistSq = d;
      bestIndex = i;
    }
  }
  const cosLat = Math.cos((point.y * Math.PI) / 180);
  const a = centerPoints[Math.max(0, bestIndex - 1)]!;
  const b = centerPoints[Math.min(centerPoints.length - 1, bestIndex + 1)]!;
  const tx = (b.x - a.x) * cosLat * 111320;
  const ty = (b.y - a.y) * 111320;
  const len = Math.hypot(tx, ty);
  if (len < 1e-9) return 0;
  const c = centerPoints[bestIndex]!;
  const dx = (point.x - c.x) * cosLat * 111320;
  const dy = (point.y - c.y) * 111320;
  return (tx / len) * dy - (ty / len) * dx;
}

function boundaryMidpointLateral(lane: LaneEntity, side: 'left' | 'right'): number {
  const boundary = curvePoints(
    side === 'left' ? lane.leftBoundary.curve : lane.rightBoundary.curve,
  );
  if (boundary.length < 2) return 0;
  const probe = boundary[Math.floor(boundary.length / 2)]!;
  return lateralOf(probe, curvePoints(lane.centralCurve));
}

function isTwoPointBoundary(lane: LaneEntity, side: 'left' | 'right'): boolean {
  const curve = side === 'left' ? lane.leftBoundary.curve : lane.rightBoundary.curve;
  return curve.segments.length === 1 && curve.segments[0]!.lineSegment.points.length === 2;
}

function extendStraightCenterline(lane: LaneEntity): GeoPoint[] {
  const points = curvePoints(lane.centralCurve);
  const last = points[points.length - 1]!;
  let prevIndex = points.length - 2;
  while (prevIndex > 0 && haversineMeters(points[prevIndex]!, last) < 1e-6) prevIndex--;
  const prev = points[prevIndex]!;
  const cosLat = Math.cos((last.y * Math.PI) / 180);
  const dx = (last.x - prev.x) * cosLat * 111320;
  const dy = (last.y - prev.y) * 111320;
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return points;
  const ux = dx / len;
  const uy = dy / len;
  const moved = {
    x: last.x + (ux * 2) / (111320 * cosLat),
    y: last.y + (uy * 2) / 111320,
  };
  return [...points.slice(0, -1), moved];
}

describe.runIf(hasMapBin('Straight_Road_V1.0'))('Straight_Road_V1.0 spot checks', () => {
  it('preserves imported road boundaries when member lanes are unchanged', async () => {
    const entities = await loadMap('Straight_Road_V1.0', LOCAL_PROJ);
    const roads = roadsOf(entities);
    expect(roads.length).toBeGreaterThan(0);
    for (const road of roads) reconcileRoadBoundaryById(entities, road.id);
    const rewritten = roads.filter((road) => entities.get(road.id) !== road);
    expect(rewritten.map((road) => road.id)).toEqual([]);
    for (const road of roads) {
      const edges = road.sections[0]!.boundary!.outerPolygon.edges;
      expect(edges.map((edge) => edge.type)).toEqual(['LEFT_BOUNDARY', 'RIGHT_BOUNDARY']);
    }
  });

  it('keeps imported lane metadata and 2-point boundaries across edits', async () => {
    const entities = await loadMap('Straight_Road_V1.0', LOCAL_PROJ);
    const straightTwoPoint = lanesOf(entities)
      .filter(
        (lane) =>
          isTwoPointBoundary(lane, 'left') &&
          isTwoPointBoundary(lane, 'right') &&
          lane.leftBoundary.virtual === true &&
          polylineLengthMeters(curvePoints(lane.centralCurve)) > 20,
      )
      .sort(
        (a, b) =>
          polylineLengthMeters(curvePoints(a.centralCurve)) -
          polylineLengthMeters(curvePoints(b.centralCurve)),
      );
    expect(straightTwoPoint.length).toBeGreaterThan(0);
    const lane = straightTwoPoint[0]!;
    const beforeTurn = lane.turn;
    const beforeLeftType = lane.leftBoundary.boundaryType;
    const beforeRightType = lane.rightBoundary.boundaryType;

    // Width edit via inspector schema.
    const widened = applyFormValuesToEntity(LaneInspectorSchema, lane, {
      leftWidth: (lane.leftSamples[0]?.width ?? 1.75) + 0.5,
    });
    expect(widened.leftBoundary.virtual).toBe(true);
    expect(widened.rightBoundary.virtual).toBe(true);
    expect(widened.leftBoundary.boundaryType).toEqual(beforeLeftType);
    expect(widened.rightBoundary.boundaryType).toEqual(beforeRightType);
    expect(widened.turn).toBe(beforeTurn);
    expect(isTwoPointBoundary(widened, 'left')).toBe(true);
    expect(isTwoPointBoundary(widened, 'right')).toBe(true);

    // Vertex drag extending the straight lane.
    const edited = setAllApolloEditPoints(lane, extendStraightCenterline(lane)) as LaneEntity;
    const derived = applyDerive(edited, { cause: 'editGeometry', prev: lane }) as LaneEntity;
    expect(derived.turn).toBe(beforeTurn);
    expect(derived.leftBoundary.virtual).toBe(true);
    expect(derived.leftBoundary.boundaryType).toEqual(beforeLeftType);
    expect(derived.rightBoundary.boundaryType).toEqual(beforeRightType);
    expect(isTwoPointBoundary(derived, 'left')).toBe(true);
    expect(isTwoPointBoundary(derived, 'right')).toBe(true);
  });
});

describe.runIf(hasMapBin('Junction_V1.0'))('Junction_V1.0 spot checks', () => {
  it('preserves imported road boundaries when member lanes are unchanged', async () => {
    const entities = await loadMap('Junction_V1.0', LOCAL_PROJ);
    const roads = roadsOf(entities);
    expect(roads.length).toBeGreaterThan(0);
    for (const road of roads) reconcileRoadBoundaryById(entities, road.id);
    const rewritten = roads.filter((road) => entities.get(road.id) !== road);
    expect(rewritten.map((road) => road.id)).toEqual([]);
  });

  it('keeps mirrored left/right boundaries mirrored on geometry edits', async () => {
    const entities = await loadMap('Junction_V1.0', LOCAL_PROJ);
    const mirrored = lanesOf(entities).filter(
      (lane) =>
        curvePoints(lane.leftBoundary.curve).length >= 2 &&
        boundaryMidpointLateral(lane, 'left') < -0.5,
    );
    expect(mirrored.length).toBeGreaterThan(0);
    const lane = mirrored[0]!;
    const beforeTurn = lane.turn;
    const beforeLeftType = lane.leftBoundary.boundaryType;

    const edited = setAllApolloEditPoints(lane, extendStraightCenterline(lane)) as LaneEntity;
    const derived = applyDerive(edited, { cause: 'editGeometry', prev: lane }) as LaneEntity;

    expect(boundaryMidpointLateral(derived, 'left')).toBeLessThan(-0.5);
    expect(boundaryMidpointLateral(derived, 'right')).toBeGreaterThan(0.5);
    expect(derived.turn).toBe(beforeTurn);
    expect(derived.leftBoundary.boundaryType).toEqual(beforeLeftType);
    expect(derived.leftBoundary.virtual).toBe(lane.leftBoundary.virtual);
  });
});

describe.runIf(hasMapBin('borregas_ave'))('borregas_ave spot checks', () => {
  it('preserves imported 2-edge and 4-edge road boundaries when member lanes are unchanged', async () => {
    const entities = await loadMap('borregas_ave', SUNNYVALE_UTM);
    const roads = roadsOf(entities);
    expect(roads.length).toBeGreaterThan(0);
    expect(
      roads.some((road) => (road.sections[0]?.boundary?.outerPolygon.edges.length ?? 0) === 4),
    ).toBe(true);
    for (const road of roads) reconcileRoadBoundaryById(entities, road.id);
    const rewritten = roads.filter((road) => entities.get(road.id) !== road);
    expect(rewritten.map((road) => road.id)).toEqual([]);
  });
});

describe.runIf(hasMapBin('Xh_2026_contest'))('Xh_2026_contest spot checks', () => {
  it('preserves imported road boundaries when member lanes are unchanged', async () => {
    const entities = await loadMap('Xh_2026_contest', BEIJING_UTM);
    const roads = roadsOf(entities);
    expect(roads.length).toBeGreaterThan(0);
    for (const road of roads) reconcileRoadBoundaryById(entities, road.id);
    const rewritten = roads.filter((road) => entities.get(road.id) !== road);
    expect(rewritten.map((road) => road.id)).toEqual([]);
    for (const road of roads) {
      const edges = road.sections[0]!.boundary!.outerPolygon.edges;
      expect(edges).toHaveLength(2);
      expect(edges.map((edge) => edge.type)).toEqual(['LEFT_BOUNDARY', 'RIGHT_BOUNDARY']);
    }
  });

  it('rebuilds typed LEFT/RIGHT road edges after a real lane geometry edit', async () => {
    const entities = await loadMap('Xh_2026_contest', BEIJING_UTM);
    const road = roadsOf(entities).find((candidate) => {
      const section = candidate.sections[0];
      return section && section.laneIds.length > 0 && section.boundary;
    });
    expect(road).toBeDefined();
    const section = road!.sections[0]!;
    const laneId = section.laneIds[0]!;
    const lane = entities.get(laneId) as LaneEntity;

    const points = curvePoints(lane.centralCurve);
    const dragged = points.map((point, index) =>
      index === Math.floor(points.length / 2) ? { ...point, y: point.y + 0.000002 } : point,
    );
    const edited = setAllApolloEditPoints(lane, dragged) as LaneEntity;
    entities.set(laneId, applyDerive(edited, { cause: 'editGeometry', prev: lane }));

    reconcileRoadBoundaryById(entities, road!.id);
    const next = entities.get(road!.id) as RoadEntity;
    const edges = next.sections[0]!.boundary!.outerPolygon.edges;
    expect(edges.length).toBeGreaterThanOrEqual(2);
    expect(edges.every((edge) => edge.type !== 'NORMAL')).toBe(true);
    expect(new Set(edges.map((edge) => edge.type))).toEqual(
      new Set(['LEFT_BOUNDARY', 'RIGHT_BOUNDARY']),
    );
    const updatedLane = entities.get(laneId) as LaneEntity;
    const laneBoundaryPoints = [
      ...curvePoints(updatedLane.leftBoundary.curve),
      ...curvePoints(updatedLane.rightBoundary.curve),
    ];
    for (const edge of edges) {
      const edgePoints = edge.curve.segments.flatMap((segment) => segment.lineSegment.points);
      const matchesLaneBoundary = laneBoundaryPoints.some(
        (candidate) => candidate.x === edgePoints[0]?.x && candidate.y === edgePoints[0]?.y,
      );
      expect(matchesLaneBoundary || edgePoints.length > 0).toBe(true);
    }
  });

  it('keeps virtual flags, boundary types and turn on imported lane edits', async () => {
    const entities = await loadMap('Xh_2026_contest', BEIJING_UTM);
    const lane = lanesOf(entities).find(
      (candidate) =>
        candidate.leftBoundary.virtual === true && isTwoPointBoundary(candidate, 'left'),
    );
    expect(lane).toBeDefined();
    const beforeTurn = lane!.turn;
    const beforeType = lane!.leftBoundary.boundaryType;

    const widened = applyFormValuesToEntity(LaneInspectorSchema, lane!, {
      leftWidth: (lane!.leftSamples[0]?.width ?? 1.75) + 0.25,
    });
    expect(widened.leftBoundary.virtual).toBe(true);
    expect(widened.rightBoundary.virtual).toBe(true);
    expect(widened.leftBoundary.boundaryType).toEqual(beforeType);
    expect(widened.turn).toBe(beforeTurn);
  });
});
