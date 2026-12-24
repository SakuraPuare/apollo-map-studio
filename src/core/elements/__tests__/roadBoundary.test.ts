import { describe, expect, it } from 'vitest';
import type { Curve, LaneEntity, RoadEntity } from '@/types/apollo';
import type { GeoPoint, MapEntity } from '@/types/entities';
import { curvePoints } from '@/core/geometry/apolloCompile/laneBoundaryGeometry';
import { pointsToCurve } from '@/core/geometry/apolloCompile/conversions';
import { reconcileRoadBoundaryById, reconcileRoadBoundariesForLane } from '../roadBoundary';

const DEG_LAT = 1 / 111320;
const COS_LAT = Math.cos((39.9 * Math.PI) / 180);
const DEG_LNG = 1 / (111320 * COS_LAT);

/** Local ENU meters relative to (116.4, 39.9). */
function P(east: number, north: number): GeoPoint {
  return { x: 116.4 + east * DEG_LNG, y: 39.9 + north * DEG_LAT };
}

function line(points: GeoPoint[]): Curve {
  return {
    segments: [
      {
        lineSegment: { points },
        s: 0,
        startPosition: points[0] ?? { x: 0, y: 0 },
        heading: 0,
        length: 0,
      },
    ],
  };
}

function makeLane(
  id: string,
  start: GeoPoint,
  end: GeoPoint,
  overrides: Partial<LaneEntity> = {},
): LaneEntity {
  return {
    id,
    entityType: 'lane',
    centralCurve: line([start, end]),
    leftBoundary: {
      curve: { segments: [] },
      length: 0,
      boundaryType: [{ s: 0, types: ['SOLID_WHITE'] }],
    },
    rightBoundary: {
      curve: { segments: [] },
      length: 0,
      boundaryType: [{ s: 0, types: ['SOLID_WHITE'] }],
    },
    length: 50,
    type: 'CITY_DRIVING',
    turn: 'NO_TURN',
    direction: 'FORWARD',
    speedLimit: 10,
    predecessorIds: [],
    successorIds: [],
    leftNeighborForwardIds: [],
    rightNeighborForwardIds: [],
    leftNeighborReverseIds: [],
    rightNeighborReverseIds: [],
    selfReverseLaneIds: [],
    junctionId: null,
    overlapIds: [],
    leftSamples: [{ s: 0, width: 1.75 }],
    rightSamples: [{ s: 0, width: 1.75 }],
    leftRoadSamples: [],
    rightRoadSamples: [],
    ...overrides,
  };
}

function boundaryOf(points: GeoPoint[]) {
  return {
    curve: line(points),
    length: 40,
    virtual: true,
    boundaryType: [{ s: 0, types: ['SOLID_WHITE' as const] }],
  };
}

function makeRoad(id: string, laneIds: string[], overrides: Partial<RoadEntity> = {}): RoadEntity {
  return {
    id,
    entityType: 'road',
    sections: [{ id: 'section_1', laneIds }],
    junctionId: null,
    type: 'UNKNOWN_ROAD',
    ...overrides,
  };
}

function mapOf(...entities: MapEntity[]): Map<string, MapEntity> {
  return new Map(entities.map((entity) => [entity.id, entity]));
}

function edgePoints(road: RoadEntity, index: number): GeoPoint[] {
  return (
    road.sections[0]?.boundary?.outerPolygon.edges[index]?.curve.segments[0]?.lineSegment.points ??
    []
  );
}

describe('road boundary reconciliation', () => {
  it('emits LEFT_BOUNDARY + RIGHT_BOUNDARY from the outermost lanes, preserving 2-point edges', () => {
    const north = makeLane('lane_n', P(0, 5), P(40, 5), {
      leftBoundary: boundaryOf([P(0, 6.75), P(40, 6.75)]),
      rightBoundary: { curve: { segments: [] }, length: 0, boundaryType: [] },
    });
    const south = makeLane('lane_s', P(0, 0), P(40, 0), {
      leftBoundary: { curve: { segments: [] }, length: 0, boundaryType: [] },
      rightBoundary: boundaryOf([P(0, -1.75), P(40, -1.75)]),
    });
    const road = makeRoad('road_1', ['lane_n', 'lane_s']);
    const entities = mapOf(north, south, road);

    reconcileRoadBoundaryById(entities, 'road_1');

    const next = entities.get('road_1') as RoadEntity;
    const edges = next.sections[0]!.boundary!.outerPolygon.edges;
    expect(edges.map((edge) => edge.type)).toEqual(['LEFT_BOUNDARY', 'RIGHT_BOUNDARY']);
    expect(edgePoints(next, 0)).toEqual([P(0, 6.75), P(40, 6.75)]);
    expect(edgePoints(next, 1)).toEqual([P(0, -1.75), P(40, -1.75)]);
  });

  it('preserves an unchanged imported boundary verbatim (order, holes, curve metadata)', () => {
    const north = makeLane('lane_n', P(0, 5), P(40, 5), {
      leftBoundary: boundaryOf([P(0, 6.75), P(40, 6.75)]),
    });
    const south = makeLane('lane_s', P(0, 0), P(40, 0), {
      rightBoundary: boundaryOf([P(0, -1.75), P(40, -1.75)]),
    });
    const importedBoundary = {
      outerPolygon: {
        edges: [
          { type: 'RIGHT_BOUNDARY' as const, curve: line([P(0, -1.75), P(40, -1.75)]) },
          { type: 'LEFT_BOUNDARY' as const, curve: line([P(0, 6.75), P(40, 6.75)]) },
        ],
      },
      holes: [],
    };
    const road = makeRoad('road_imported', ['lane_n', 'lane_s'], {
      sections: [
        {
          id: 'section_1',
          laneIds: ['lane_n', 'lane_s'],
          boundary: importedBoundary,
        },
      ],
    });
    const entities = mapOf(north, south, road);

    reconcileRoadBoundaryById(entities, 'road_imported');

    const next = entities.get('road_imported') as RoadEntity;
    expect(next).toBe(road);
    expect(next.sections[0]!.boundary).toBe(importedBoundary);
  });

  it('rebuilds typed edges from updated lane boundaries after a lane geometry edit', () => {
    const lane = makeLane('lane_1', P(0, 0), P(40, 0), {
      leftBoundary: boundaryOf([P(0, 1.75), P(40, 1.75)]),
      rightBoundary: boundaryOf([P(0, -1.75), P(40, -1.75)]),
    });
    const road = makeRoad('road_1', ['lane_1']);
    const entities = mapOf(lane, road);

    reconcileRoadBoundariesForLane(entities, 'lane_1');
    const first = entities.get('road_1') as RoadEntity;
    expect(first.sections[0]!.boundary!.outerPolygon.edges.map((edge) => edge.type)).toEqual([
      'LEFT_BOUNDARY',
      'RIGHT_BOUNDARY',
    ]);

    const movedLane = makeLane('lane_1', P(0, 0), P(60, 0), {
      leftBoundary: boundaryOf([P(0, 1.75), P(60, 1.75)]),
      rightBoundary: boundaryOf([P(0, -1.75), P(60, -1.75)]),
    });
    entities.set('lane_1', movedLane);
    reconcileRoadBoundariesForLane(entities, 'lane_1');

    const next = entities.get('road_1') as RoadEntity;
    expect(next.sections[0]!.boundary!.outerPolygon.edges.map((edge) => edge.type)).toEqual([
      'LEFT_BOUNDARY',
      'RIGHT_BOUNDARY',
    ]);
    expect(edgePoints(next, 0)).toEqual([P(0, 1.75), P(60, 1.75)]);
    expect(edgePoints(next, 1)).toEqual([P(0, -1.75), P(60, -1.75)]);
  });

  it('emits one LEFT/RIGHT pair per travel direction for mixed-direction sections', () => {
    const forwardNorth = makeLane('f_n', P(0, 10), P(40, 10), {
      leftBoundary: boundaryOf([P(0, 11.75), P(40, 11.75)]),
      rightBoundary: boundaryOf([P(0, 8.25), P(40, 8.25)]),
    });
    const forwardSouth = makeLane('f_s', P(0, 5), P(40, 5), {
      leftBoundary: boundaryOf([P(0, 6.75), P(40, 6.75)]),
      rightBoundary: boundaryOf([P(0, 3.25), P(40, 3.25)]),
    });
    // Heading -x: left is -y, right is +y.
    const reverseNorth = makeLane('r_n', P(40, 0), P(0, 0), {
      leftBoundary: boundaryOf([P(40, -1.75), P(0, -1.75)]),
      rightBoundary: boundaryOf([P(40, 1.75), P(0, 1.75)]),
    });
    const reverseSouth = makeLane('r_s', P(40, -5), P(0, -5), {
      leftBoundary: boundaryOf([P(40, -6.75), P(0, -6.75)]),
      rightBoundary: boundaryOf([P(40, -3.25), P(0, -3.25)]),
    });
    const road = makeRoad('road_mixed', ['f_n', 'f_s', 'r_n', 'r_s']);
    const entities = mapOf(forwardNorth, forwardSouth, reverseNorth, reverseSouth, road);

    reconcileRoadBoundaryById(entities, 'road_mixed');

    const next = entities.get('road_mixed') as RoadEntity;
    const edges = next.sections[0]!.boundary!.outerPolygon.edges;
    expect(edges).toHaveLength(4);
    expect(edges.map((edge) => edge.type)).toEqual([
      'LEFT_BOUNDARY',
      'RIGHT_BOUNDARY',
      'LEFT_BOUNDARY',
      'RIGHT_BOUNDARY',
    ]);
    // Forward group: leftmost = y=10 lane's left boundary, rightmost = y=5 lane's right boundary.
    expect(edgePoints(next, 0)).toEqual([P(0, 11.75), P(40, 11.75)]);
    expect(edgePoints(next, 1)).toEqual([P(0, 3.25), P(40, 3.25)]);
    // Reverse group: leftmost = y=-5 lane's left boundary, rightmost = y=0 lane's right boundary.
    expect(edgePoints(next, 2)).toEqual([P(40, -6.75), P(0, -6.75)]);
    expect(edgePoints(next, 3)).toEqual([P(40, 1.75), P(0, 1.75)]);
  });

  it('synthesizes left/right edges from centerline samples when lane boundaries are empty', () => {
    const lane = makeLane('lane_bare', P(0, 0), P(40, 0));
    const road = makeRoad('road_bare', ['lane_bare']);
    const entities = mapOf(lane, road);

    reconcileRoadBoundaryById(entities, 'road_bare');

    const next = entities.get('road_bare') as RoadEntity;
    const edges = next.sections[0]!.boundary!.outerPolygon.edges;
    expect(edges.map((edge) => edge.type)).toEqual(['LEFT_BOUNDARY', 'RIGHT_BOUNDARY']);
    expect(edgePoints(next, 0)).toHaveLength(2);
    expect(edgePoints(next, 1)).toHaveLength(2);
    const leftY = edgePoints(next, 0)[0]!.y;
    const rightY = edgePoints(next, 1)[0]!.y;
    expect(leftY).toBeGreaterThan(P(0, 0).y);
    expect(rightY).toBeLessThan(P(0, 0).y);
    expect(edges[0]!.curve).toEqual(pointsToCurve(edgePoints(next, 0)));
  });

  it('removes the boundary when a section has no member lanes', () => {
    const road = makeRoad('road_empty', [], {
      sections: [
        {
          id: 'section_1',
          laneIds: [],
          boundary: {
            outerPolygon: {
              edges: [{ type: 'LEFT_BOUNDARY', curve: line([P(0, 0), P(1, 0)]) }],
            },
            holes: [],
          },
        },
      ],
    });
    const entities = mapOf(road);

    reconcileRoadBoundaryById(entities, 'road_empty');

    const next = entities.get('road_empty') as RoadEntity;
    expect(next.sections[0]!.boundary).toBeUndefined();
    expect(curvePoints(line([P(0, 0), P(1, 0)]))).toHaveLength(2);
  });
});
