import { describe, expect, it } from 'vitest';
import type { LaneEntity } from '@/types/apollo';
import type { MapEntity } from '@/types/entities';
import { planEgoRoute } from '../planEgoRoute';
import { scenarioDurationPath } from '../scenarioDurationPath';

function lane(id: string, points: Array<[number, number]>, successors: string[] = []): MapEntity {
  const laneEntity: LaneEntity = {
    id,
    entityType: 'lane',
    centralCurve: {
      segments: points.slice(1).map(([x, y], index) => {
        const [prevX, prevY] = points[index]!;
        return {
          s: 0,
          startPosition: { x: prevX, y: prevY, z: 0 },
          heading: 0,
          length: 0,
          lineSegment: {
            points: [
              { x: prevX, y: prevY, z: 0 },
              { x, y, z: 0 },
            ],
          },
        };
      }),
    },
    leftBoundary: { curve: { segments: [] }, length: 0, boundaryType: [] },
    rightBoundary: { curve: { segments: [] }, length: 0, boundaryType: [] },
    length: 0,
    type: 'CITY_DRIVING',
    turn: 'NO_TURN',
    direction: 'FORWARD',
    speedLimit: 13.89,
    predecessorIds: [],
    successorIds: successors,
    leftNeighborForwardIds: [],
    rightNeighborForwardIds: [],
    leftNeighborReverseIds: [],
    rightNeighborReverseIds: [],
    selfReverseLaneIds: [],
    junctionId: null,
    overlapIds: [],
    leftSamples: [{ s: 0, width: 1.5 }],
    rightSamples: [{ s: 0, width: 1.5 }],
    leftRoadSamples: [],
    rightRoadSamples: [],
  };
  return laneEntity;
}

function entityMap(list: MapEntity[]): Map<string, MapEntity> {
  return new Map(list.map((entity) => [entity.id, entity]));
}

describe('planEgoRoute', () => {
  it('follows lane successors from start to end and returns centerline waypoints', () => {
    const entities = entityMap([
      lane(
        'a',
        [
          [0, 0],
          [50, 0],
        ],
        ['b'],
      ),
      lane('b', [
        [50, 0],
        [50, 50],
        [100, 50],
      ]),
      lane('unrelated', [
        [200, 200],
        [220, 220],
      ]),
    ]);

    const plan = planEgoRoute(entities, { x: 0, y: 0 }, { x: 100, y: 50 });

    expect(plan.kind).toBe('lanes');
    expect(plan.laneIds).toEqual(['a', 'b']);
    expect(plan.waypoints[0]).toEqual({ x: 0, y: 0 });
    expect(plan.waypoints.at(-1)).toEqual({ x: 100, y: 50 });
    expect(plan.waypoints).toContainEqual({ x: 50, y: 0 });
  });

  it('routes lon/lat lane entities once the projection converts them to world meters', () => {
    const entities = entityMap([
      lane('lonlat', [
        [0, 0],
        [0.001, 0],
      ]),
    ]);
    const projection = {
      fromLonLat: ({ x, y }: { x: number; y: number }) => ({
        x: x * 100_000,
        y: y * 100_000,
      }),
    };

    const plan = planEgoRoute(entities, { x: 0, y: 0 }, { x: 100, y: 0 }, [], projection);

    expect(plan.kind).toBe('lanes');
    expect(plan.laneIds).toEqual(['lonlat']);
    expect(plan.waypoints.at(-1)).toEqual({ x: 100, y: 0 });
  });

  it('honors waypoint legs and ignores routingRequest start/end duplicates', () => {
    const entities = entityMap([
      lane(
        'a',
        [
          [0, 0],
          [50, 0],
        ],
        ['b'],
      ),
      lane('b', [
        [50, 0],
        [50, 50],
        [100, 50],
      ]),
    ]);

    const plan = planEgoRoute(entities, { x: 0, y: 0 }, { x: 100, y: 50 }, [
      { x: 0, y: 0 },
      { x: 50, y: 25 },
      { x: 100, y: 50 },
    ]);

    expect(plan.kind).toBe('lanes');
    expect(plan.laneIds).toEqual(['a', 'b']);
    expect(plan.waypoints).toContainEqual({ x: 50, y: 25 });
  });

  it('falls back to a straight line when no lane path connects start and end', () => {
    const entities = entityMap([
      lane(
        'a',
        [
          [0, 0],
          [50, 0],
        ],
        ['b'],
      ),
      lane('b', [
        [50, 0],
        [100, 0],
      ]),
      lane('c', [
        [500, 500],
        [600, 500],
      ]),
    ]);

    const plan = planEgoRoute(entities, { x: 0, y: 0 }, { x: 600, y: 500 });

    expect(plan).toEqual({ kind: 'straight', waypoints: [], laneIds: [] });
  });

  it('falls back to a straight line when the map has no lanes', () => {
    expect(planEgoRoute(new Map(), { x: 0, y: 0 }, { x: 10, y: 10 })).toEqual({
      kind: 'straight',
      waypoints: [],
      laneIds: [],
    });
  });
});

describe('scenarioDurationPath', () => {
  it('points at the OpenSCENARIO stopTrigger simulation time condition value', () => {
    const raw = {
      scenario: {
        storyboard: {
          stopTrigger: {
            conditionGroups: [
              {
                conditions: [
                  {
                    byValueCondition: {
                      simulationTimeCondition: { rule: 'greaterOrEqual', value: 60 },
                    },
                  },
                ],
              },
              { conditions: [] },
            ],
          },
        },
      },
    };

    expect(scenarioDurationPath(raw)).toEqual([
      'scenario',
      'storyboard',
      'stopTrigger',
      'conditionGroups',
      0,
      'conditions',
      0,
      'byValueCondition',
      'simulationTimeCondition',
      'value',
    ]);
  });

  it('falls back to classic scenario.simulatorTime', () => {
    expect(scenarioDurationPath({ scenario: { simulatorTime: 30 } })).toEqual([
      'scenario',
      'simulatorTime',
    ]);
  });
});
