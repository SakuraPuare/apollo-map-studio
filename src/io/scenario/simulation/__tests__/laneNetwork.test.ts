import { describe, expect, it } from 'vitest';
import type { JunctionEntity, LaneEntity } from '@/types/apollo';
import type { MapEntity } from '@/types/entities';
import type { WorldPoint } from '@/types/scenario';
import {
  buildLaneNetwork,
  planEgoLaneRoute,
  planLaneChangeToMapLane,
  sampleLaneRoute,
} from '../laneNetwork';

function makeLane(
  id: string,
  points: WorldPoint[],
  overrides: Partial<LaneEntity> = {},
): LaneEntity {
  return {
    id,
    entityType: 'lane',
    centralCurve: {
      segments: [{ lineSegment: { points: points.map((p) => ({ x: p.x, y: p.y })) } }],
    },
    leftBoundary: { curve: { segments: [] }, boundaryType: [] },
    rightBoundary: { curve: { segments: [] }, boundaryType: [] },
    type: 'CITY_DRIVING',
    turn: 'NO_TURN',
    direction: 'FORWARD',
    predecessorIds: [],
    successorIds: [],
    leftNeighborForwardIds: [],
    rightNeighborForwardIds: [],
    leftNeighborReverseIds: [],
    rightNeighborReverseIds: [],
    selfReverseLaneIds: [],
    junctionId: null,
    overlapIds: [],
    leftSamples: [],
    rightSamples: [],
    leftRoadSamples: [],
    rightRoadSamples: [],
    ...overrides,
  };
}

function makeMap(lanes: LaneEntity[], extra: MapEntity[] = []): Map<string, MapEntity> {
  const map = new Map<string, MapEntity>();
  for (const lane of lanes) map.set(lane.id, lane);
  for (const entity of extra) map.set(entity.id, entity);
  return map;
}

describe('buildLaneNetwork', () => {
  it('samples lane centerlines and copies topology metadata', () => {
    const lane = makeLane(
      'a',
      [
        { x: 0, y: 0 },
        { x: 3, y: 4 },
        { x: 6, y: 4 },
      ],
      {
        speedLimit: 12,
        successorIds: ['b'],
        leftNeighborForwardIds: ['l1'],
        rightNeighborForwardIds: ['r1'],
        leftNeighborReverseIds: ['l2'],
        rightNeighborReverseIds: ['r2'],
      },
    );
    const junction: JunctionEntity = {
      id: 'j',
      entityType: 'junction',
      polygon: { points: [] },
      overlapIds: [],
    };
    const network = buildLaneNetwork(makeMap([lane], [junction]));
    expect([...network.lanes.keys()]).toEqual(['a']);
    const path = network.lanes.get('a')!;
    expect(path.points).toEqual([
      { x: 0, y: 0 },
      { x: 3, y: 4 },
      { x: 6, y: 4 },
    ]);
    expect(path.cumDist[0]).toBe(0);
    expect(path.cumDist[1]).toBeCloseTo(5);
    expect(path.cumDist[2]).toBeCloseTo(8);
    expect(path.length).toBeCloseTo(8);
    expect(path.speedLimit).toBe(12);
    expect(path.successorIds).toEqual(['b']);
    expect(path.leftNeighborForwardIds).toEqual(['l1']);
    expect(path.rightNeighborForwardIds).toEqual(['r1']);
    expect(path.leftNeighborReverseIds).toEqual(['l2']);
    expect(path.rightNeighborReverseIds).toEqual(['r2']);
  });

  it('skips malformed lanes and copies topology arrays defensively', () => {
    const onePoint = makeLane('one', [{ x: 0, y: 0 }]);
    const nanPoint = makeLane('nan', [
      { x: Number.NaN, y: 0 },
      { x: 1, y: 1 },
    ]);
    const valid = makeLane(
      'valid',
      [
        { x: 0, y: 0 },
        { x: 5, y: 0 },
      ],
      { speedLimit: Number.NaN, successorIds: ['x'] },
    );
    const network = buildLaneNetwork(makeMap([onePoint, nanPoint, valid]));
    expect([...network.lanes.keys()]).toEqual(['valid']);
    const path = network.lanes.get('valid')!;
    expect(path.speedLimit).toBeUndefined();
    valid.successorIds.push('y');
    expect(path.successorIds).toEqual(['x']);
  });

  it('converts lon/lat entity curves into world meters when given a projection', () => {
    const lane = makeLane('lonlat_lane', [
      { x: 122.0, y: 37.0 },
      { x: 122.001, y: 37.0 },
    ]);
    const projection = {
      fromLonLat: ({ x, y }: { x: number; y: number }) => ({ x: x * 1000, y: y * 1000 }),
    };

    const network = buildLaneNetwork(makeMap([lane]), projection);
    const path = network.lanes.get('lonlat_lane')!;
    expect(path.points).toEqual([
      { x: 122000, y: 37000 },
      { x: 122001, y: 37000 },
    ]);
    expect(path.length).toBeCloseTo(1);
  });
});

describe('planEgoLaneRoute', () => {
  it('routes along successor chains and picks the connecting branch', () => {
    const network = buildLaneNetwork(
      makeMap([
        makeLane(
          'A',
          [
            { x: 0, y: 0 },
            { x: 10, y: 0 },
          ],
          {
            successorIds: ['dead', 'B'],
            speedLimit: 20,
          },
        ),
        makeLane('dead', [
          { x: 10, y: 0 },
          { x: 10, y: -10 },
        ]),
        makeLane(
          'B',
          [
            { x: 10, y: 0 },
            { x: 20, y: 0 },
          ],
          {
            successorIds: ['C'],
            speedLimit: 15,
          },
        ),
        makeLane(
          'C',
          [
            { x: 20, y: 0 },
            { x: 30, y: 0 },
          ],
          { speedLimit: 10 },
        ),
      ]),
    );
    const route = planEgoLaneRoute(network, { x: 2, y: 0 }, { x: 28, y: 0 }, []);
    expect(route).not.toBeNull();
    expect(route!.laneIds).toEqual(['A', 'B', 'C']);
    expect(route!.length).toBeCloseTo(26);
    expect(route!.speedLimit).toBe(10);
    expect(route!.points[0]).toEqual({ x: 2, y: 0 });
    expect(route!.points[route!.points.length - 1]).toEqual({ x: 28, y: 0 });
    expect(route!.points).toContainEqual({ x: 10, y: 0 });
    expect(route!.points).toContainEqual({ x: 20, y: 0 });
    for (let i = 1; i < route!.points.length; i += 1) {
      const prev = route!.points[i - 1]!;
      const cur = route!.points[i]!;
      expect(Math.hypot(cur.x - prev.x, cur.y - prev.y)).toBeGreaterThan(1e-6);
    }
    expect(route!.cumDist[route!.cumDist.length - 1]).toBeCloseTo(route!.length);
  });

  it('slices a route that starts and ends on the same lane', () => {
    const network = buildLaneNetwork(
      makeMap([
        makeLane('L', [
          { x: 0, y: 0 },
          { x: 10, y: 0 },
          { x: 20, y: 0 },
        ]),
      ]),
    );
    const route = planEgoLaneRoute(network, { x: 2, y: 0 }, { x: 12, y: 0 }, []);
    expect(route).not.toBeNull();
    expect(route!.laneIds).toEqual(['L']);
    expect(route!.points).toEqual([
      { x: 2, y: 0 },
      { x: 10, y: 0 },
      { x: 12, y: 0 },
    ]);
    expect(route!.length).toBeCloseTo(10);
    expect(route!.speedLimit).toBeUndefined();
  });

  it('routes through waypoint legs without duplicating joint points', () => {
    const network = buildLaneNetwork(
      makeMap([
        makeLane(
          'A',
          [
            { x: 0, y: 0 },
            { x: 10, y: 0 },
          ],
          {
            successorIds: ['B'],
            speedLimit: 18,
          },
        ),
        makeLane(
          'B',
          [
            { x: 10, y: 0 },
            { x: 10, y: 10 },
          ],
          {
            successorIds: ['C'],
            speedLimit: 14,
          },
        ),
        makeLane(
          'C',
          [
            { x: 10, y: 10 },
            { x: 20, y: 10 },
          ],
          { speedLimit: 16 },
        ),
      ]),
    );
    const route = planEgoLaneRoute(network, { x: 2, y: 0 }, { x: 18, y: 10 }, [{ x: 10, y: 5 }]);
    expect(route).not.toBeNull();
    expect(route!.laneIds).toEqual(['A', 'B', 'C']);
    expect(route!.points).toEqual([
      { x: 2, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 5 },
      { x: 10, y: 10 },
      { x: 18, y: 10 },
    ]);
    expect(route!.length).toBeCloseTo(26);
    expect(route!.speedLimit).toBe(14);
  });

  it('ignores routingRequest waypoints that repeat start/end (corpus pattern)', () => {
    const network = buildLaneNetwork(
      makeMap([
        makeLane(
          'A',
          [
            { x: 0, y: 0 },
            { x: 10, y: 0 },
          ],
          { successorIds: ['B'], speedLimit: 18 },
        ),
        makeLane(
          'B',
          [
            { x: 10, y: 0 },
            { x: 10, y: 10 },
          ],
          { successorIds: ['C'], speedLimit: 14 },
        ),
        makeLane(
          'C',
          [
            { x: 10, y: 10 },
            { x: 20, y: 10 },
          ],
          { speedLimit: 16 },
        ),
      ]),
    );
    const start = { x: 2, y: 0 };
    const end = { x: 18, y: 10 };
    const onlyStartEnd = planEgoLaneRoute(network, start, end, [start, end]);
    expect(onlyStartEnd).not.toBeNull();
    expect(onlyStartEnd!.laneIds).toEqual(['A', 'B', 'C']);
    expect(onlyStartEnd!.points).toEqual([
      { x: 2, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 18, y: 10 },
    ]);

    const withMiddle = planEgoLaneRoute(network, start, end, [start, { x: 10, y: 5 }, end]);
    expect(withMiddle).not.toBeNull();
    expect(withMiddle!.laneIds).toEqual(['A', 'B', 'C']);
    expect(withMiddle!.points).toContainEqual({ x: 10, y: 5 });
  });

  it('returns null when no lane path connects the targets', () => {
    const network = buildLaneNetwork(
      makeMap([
        makeLane('A', [
          { x: 0, y: 0 },
          { x: 10, y: 0 },
        ]),
        makeLane('B', [
          { x: 50, y: 0 },
          { x: 60, y: 0 },
        ]),
      ]),
    );
    expect(planEgoLaneRoute(network, { x: 2, y: 0 }, { x: 58, y: 0 }, [])).toBeNull();
    expect(planEgoLaneRoute(network, { x: 8, y: 0 }, { x: 2, y: 0 }, [])).toBeNull();
    expect(planEgoLaneRoute({ lanes: new Map() }, { x: 0, y: 0 }, { x: 1, y: 0 }, [])).toBeNull();
    expect(planEgoLaneRoute(network, { x: Number.NaN, y: 0 }, { x: 2, y: 0 }, [])).toBeNull();
  });

  it('prefers the lane aligned with the start heading', () => {
    const network = buildLaneNetwork(
      makeMap([
        makeLane('E', [
          { x: 0, y: 0 },
          { x: 20, y: 0 },
        ]),
        makeLane('W', [
          { x: 20, y: 5 },
          { x: 0, y: 5 },
        ]),
      ]),
    );
    const aligned = planEgoLaneRoute(network, { x: 0, y: 5, h: 0 }, { x: 20, y: 0 }, []);
    expect(aligned).not.toBeNull();
    expect(aligned!.laneIds).toEqual(['E']);
    expect(aligned!.length).toBeCloseTo(20);
    const opposite = planEgoLaneRoute(network, { x: 0, y: 5, h: Math.PI }, { x: 20, y: 0 }, []);
    expect(opposite).toBeNull();
  });

  it('uses an adjacent lane transition when the successor graph dead-ends', () => {
    const network = buildLaneNetwork(
      makeMap([
        makeLane(
          'A',
          [
            { x: 0, y: 0 },
            { x: 100, y: 0 },
          ],
          { successorIds: ['dead'], leftNeighborForwardIds: ['B'] },
        ),
        makeLane('dead', [
          { x: 100, y: 0 },
          { x: 100, y: -20 },
        ]),
        makeLane(
          'B',
          [
            { x: 0, y: 4 },
            { x: 100, y: 4 },
          ],
          { rightNeighborForwardIds: ['A'], successorIds: ['C'] },
        ),
        makeLane('C', [
          { x: 100, y: 4 },
          { x: 200, y: 4 },
        ]),
      ]),
    );
    const route = planEgoLaneRoute(network, { x: 10, y: 0, h: 0 }, { x: 180, y: 4 }, []);
    expect(route).not.toBeNull();
    expect(route!.laneIds).toEqual(['A', 'B', 'C']);
    expect(route!.length).toBeGreaterThan(170);
    expect(route!.length).toBeLessThan(190);
    // The transition happens at the lane end, not by restarting at B's start,
    // and is blended laterally over the last meters of lane A.
    for (const point of route!.points) expect(point.x).toBeGreaterThan(9.5);
    const rampPoints = route!.points.filter((point) => point.x >= 90 && point.x <= 100);
    expect(rampPoints.length).toBeGreaterThan(5);
    for (let i = 1; i < rampPoints.length; i += 1) {
      const prev = rampPoints[i - 1]!;
      const cur = rampPoints[i]!;
      expect(Math.hypot(cur.x - prev.x, cur.y - prev.y)).toBeLessThan(2);
    }
    for (const point of route!.points) {
      if (point.x < 90) expect(point.y).toBeCloseTo(0, 6);
    }
  });

  it('falls back to start→end when a waypoint makes the ordered chain unroutable', () => {
    const network = buildLaneNetwork(
      makeMap([
        makeLane(
          'A',
          [
            { x: 0, y: 0 },
            { x: 50, y: 0 },
          ],
          { successorIds: ['B'] },
        ),
        makeLane('B', [
          { x: 50, y: 0 },
          { x: 100, y: 0 },
        ]),
      ]),
    );
    const route = planEgoLaneRoute(network, { x: 5, y: 0 }, { x: 30, y: 0 }, [{ x: 80, y: 0 }]);
    expect(route).not.toBeNull();
    expect(route!.laneIds).toEqual(['A']);
    expect(route!.length).toBeCloseTo(25);
  });
});

describe('sampleLaneRoute', () => {
  it('interpolates position and heading along the route with clamping', () => {
    const network = buildLaneNetwork(
      makeMap([
        makeLane(
          'A',
          [
            { x: 0, y: 0 },
            { x: 10, y: 0 },
          ],
          { successorIds: ['B'] },
        ),
        makeLane('B', [
          { x: 10, y: 0 },
          { x: 10, y: 10 },
        ]),
      ]),
    );
    const route = planEgoLaneRoute(network, { x: 0, y: 0 }, { x: 10, y: 10 }, [])!;
    const start = sampleLaneRoute(route, 0)!;
    expect(start.position.x).toBeCloseTo(0);
    expect(start.position.y).toBeCloseTo(0);
    expect(start.position.h).toBeCloseTo(0);
    const midFirst = sampleLaneRoute(route, 5)!;
    expect(midFirst.position.x).toBeCloseTo(5);
    expect(midFirst.position.y).toBeCloseTo(0);
    expect(midFirst.position.h).toBeCloseTo(0);
    const midSecond = sampleLaneRoute(route, 15)!;
    expect(midSecond.position.x).toBeCloseTo(10);
    expect(midSecond.position.y).toBeCloseTo(5);
    expect(midSecond.position.h).toBeCloseTo(Math.PI / 2);
    expect(sampleLaneRoute(route, -10)!.position.x).toBeCloseTo(0);
    const clampedEnd = sampleLaneRoute(route, 100)!;
    expect(clampedEnd.position.x).toBeCloseTo(10);
    expect(clampedEnd.position.y).toBeCloseTo(10);
  });
});

describe('planLaneChangeToMapLane', () => {
  function parallelNetwork() {
    return buildLaneNetwork(
      makeMap([
        makeLane(
          'L0',
          [
            { x: 0, y: 0 },
            { x: 20, y: 0 },
          ],
          {
            leftNeighborForwardIds: ['L1'],
          },
        ),
        makeLane(
          'L1',
          [
            { x: 0, y: 3.5 },
            { x: 20, y: 3.5 },
          ],
          {
            leftNeighborForwardIds: ['L2'],
            rightNeighborForwardIds: ['L0'],
          },
        ),
        makeLane(
          'L2',
          [
            { x: 0, y: 7 },
            { x: 20, y: 7 },
          ],
          {
            rightNeighborForwardIds: ['L1'],
          },
        ),
      ]),
    );
  }

  it('walks left and right neighbor lanes including multi-step changes', () => {
    const network = parallelNetwork();
    const left = planLaneChangeToMapLane(
      network,
      [
        { x: 2, y: 0 },
        { x: 18, y: 0 },
      ],
      1,
    );
    expect(left).not.toBeNull();
    expect(left!.offsetAt({ x: 5, y: 0 })).toEqual({ dx: 0, dy: 3.5 });
    expect(left!.offsetAt({ x: 10, y: 1 })).toEqual({ dx: 0, dy: 3.5 });

    const twoLeft = planLaneChangeToMapLane(
      network,
      [
        { x: 2, y: 0 },
        { x: 18, y: 0 },
      ],
      2,
    );
    expect(twoLeft!.offsetAt({ x: 5, y: 0 })).toEqual({ dx: 0, dy: 7 });

    const right = planLaneChangeToMapLane(
      network,
      [
        { x: 2, y: 3.5 },
        { x: 18, y: 3.5 },
      ],
      -1,
    );
    expect(right).not.toBeNull();
    expect(right!.offsetAt({ x: 5, y: 3.5 })).toEqual({ dx: 0, dy: -3.5 });
  });

  it('returns null for zero target, missing neighbors and far-off bases', () => {
    const network = parallelNetwork();
    expect(
      planLaneChangeToMapLane(
        network,
        [
          { x: 2, y: 0 },
          { x: 18, y: 0 },
        ],
        0,
      ),
    ).toBeNull();
    expect(
      planLaneChangeToMapLane(
        network,
        [
          { x: 2, y: 7 },
          { x: 18, y: 7 },
        ],
        1,
      ),
    ).toBeNull();
    expect(
      planLaneChangeToMapLane(
        network,
        [
          { x: 2, y: 0 },
          { x: 18, y: 0 },
        ],
        -1,
      ),
    ).toBeNull();
    const left = planLaneChangeToMapLane(
      network,
      [
        { x: 2, y: 0 },
        { x: 18, y: 0 },
      ],
      1,
    )!;
    expect(left.offsetAt({ x: 5, y: 9 })).toBeNull();
    expect(left.offsetAt({ x: Number.NaN, y: 0 })).toBeNull();
  });

  it('falls back to reverse neighbors when forward neighbors are absent', () => {
    const network = buildLaneNetwork(
      makeMap([
        makeLane(
          'R0',
          [
            { x: 0, y: 0 },
            { x: 20, y: 0 },
          ],
          {
            leftNeighborReverseIds: ['R1'],
          },
        ),
        makeLane('R1', [
          { x: 0, y: 3.5 },
          { x: 20, y: 3.5 },
        ]),
      ]),
    );
    const geom = planLaneChangeToMapLane(
      network,
      [
        { x: 2, y: 0 },
        { x: 18, y: 0 },
      ],
      1,
    );
    expect(geom).not.toBeNull();
    expect(geom!.offsetAt({ x: 5, y: 0 })).toEqual({ dx: 0, dy: 3.5 });
  });

  it('maps the same longitudinal fraction onto a differently sized target lane', () => {
    const network = buildLaneNetwork(
      makeMap([
        makeLane(
          'C0',
          [
            { x: 0, y: 0 },
            { x: 20, y: 0 },
          ],
          {
            leftNeighborForwardIds: ['T0'],
          },
        ),
        makeLane('T0', [
          { x: 0, y: 3.5 },
          { x: 40, y: 3.5 },
        ]),
      ]),
    );
    const geom = planLaneChangeToMapLane(
      network,
      [
        { x: 2, y: 0 },
        { x: 18, y: 0 },
      ],
      1,
    )!;
    const offset = geom.offsetAt({ x: 5, y: 0 });
    expect(offset).not.toBeNull();
    expect(offset!.dx).toBeCloseTo(5);
    expect(offset!.dy).toBeCloseTo(3.5);
  });

  it('prefers the lane aligned with the base path direction', () => {
    const network = buildLaneNetwork(
      makeMap([
        makeLane(
          'E',
          [
            { x: 0, y: 0 },
            { x: 20, y: 0 },
          ],
          {
            leftNeighborForwardIds: ['N'],
          },
        ),
        makeLane('N', [
          { x: 0, y: 3.5 },
          { x: 20, y: 3.5 },
        ]),
        makeLane(
          'W',
          [
            { x: 20, y: 1 },
            { x: 0, y: 1 },
          ],
          {
            leftNeighborForwardIds: ['T'],
          },
        ),
        makeLane('T', [
          { x: 20, y: 5 },
          { x: 0, y: 5 },
        ]),
      ]),
    );
    const geom = planLaneChangeToMapLane(
      network,
      [
        { x: 5, y: 0 },
        { x: 2, y: 0 },
      ],
      1,
    );
    expect(geom).not.toBeNull();
    const offset = geom!.offsetAt({ x: 5, y: 0 });
    expect(offset).not.toBeNull();
    expect(offset!.dx).toBeCloseTo(0);
    expect(offset!.dy).toBeCloseTo(4);
  });
});
