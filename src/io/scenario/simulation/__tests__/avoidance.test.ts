import { describe, expect, it } from 'vitest';
import type { LaneEntity } from '@/types/apollo';
import type { MapEntity } from '@/types/entities';
import type { ScenarioDoc, ScenarioObstacle, WorldPoint } from '@/types/scenario';
import { sampleScenarioAt } from '../../scenarioSampler';
import { buildLaneNetwork, planEgoLaneRoute } from '../laneNetwork';
import { EGO_FOOTPRINT, planObstacleAvoidanceRoute } from '../laneAvoidance';
import { isIntelligentCandidate } from '../engineHelpers';
import type { LaneNetwork, LaneObstacle } from '../types';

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

function corridor(): LaneNetwork {
  const map = new Map<string, MapEntity>();
  const lanes = [
    makeLane(
      'L0',
      [
        { x: 0, y: 0 },
        { x: 200, y: 0 },
      ],
      { leftNeighborForwardIds: ['L1'] },
    ),
    makeLane(
      'L1',
      [
        { x: 0, y: 4 },
        { x: 200, y: 4 },
      ],
      { rightNeighborForwardIds: ['L0'], leftNeighborForwardIds: ['L2'] },
    ),
    makeLane(
      'L2',
      [
        { x: 0, y: 8 },
        { x: 200, y: 8 },
      ],
      { rightNeighborForwardIds: ['L1'] },
    ),
  ];
  for (const lane of lanes) map.set(lane.id, lane);
  return buildLaneNetwork(map);
}

function boxHits(x: number, y: number, h: number, obstacle: LaneObstacle, margin = 0): boolean {
  const dx = obstacle.x - x;
  const dy = obstacle.y - y;
  const cos = Math.cos(h);
  const sin = Math.sin(h);
  const longitudinal = dx * cos + dy * sin;
  const lateral = -dx * sin + dy * cos;
  const dh = obstacle.h - h;
  const dc = Math.abs(Math.cos(dh));
  const ds = Math.abs(Math.sin(dh));
  const obstacleLong = (obstacle.length / 2) * dc + (obstacle.width / 2) * ds;
  const obstacleLat = (obstacle.length / 2) * ds + (obstacle.width / 2) * dc;
  return (
    Math.abs(longitudinal) < EGO_FOOTPRINT.length / 2 + obstacleLong + margin &&
    Math.abs(lateral) < EGO_FOOTPRINT.width / 2 + obstacleLat + margin
  );
}

function routeHitsObstacle(
  route: { points: WorldPoint[]; cumDist: number[]; length: number },
  obstacle: LaneObstacle,
): boolean {
  for (let s = 0; s <= route.length; s += 0.25) {
    let i = 0;
    while (i < route.cumDist.length - 2 && route.cumDist[i + 1]! <= s) i += 1;
    const a = route.points[i]!;
    const b = route.points[i + 1]!;
    const span = route.cumDist[i + 1]! - route.cumDist[i]!;
    const f = span > 0 ? (s - route.cumDist[i]!) / span : 0;
    const x = a.x + (b.x - a.x) * f;
    const y = a.y + (b.y - a.y) * f;
    const h = Math.atan2(b.y - a.y, b.x - a.x);
    if (boxHits(x, y, h, obstacle)) return true;
  }
  return false;
}

function baseDoc(partial: Partial<ScenarioDoc> = {}): ScenarioDoc {
  return {
    format: 'openscenario',
    meta: { id: 'avoidance', tags: [], simulatorTime: 10 },
    ego: { start: { x: 0, y: 0 }, end: { x: 100, y: 0 }, waypoints: [] },
    obstacles: [],
    trafficLights: [],
    raw: {},
    ...partial,
  };
}

function obstacle(partial: Partial<ScenarioObstacle> = {}): ScenarioObstacle {
  return {
    uid: 'ob1',
    name: 'npc',
    apolloId: 1,
    kind: 'staticObstacle',
    dimensions: { length: 1.5, width: 1.5, height: 2 },
    position: { x: 100, y: 0, h: 0 },
    initialSpeed: 0,
    moving: false,
    trajectory: [{ x: 100, y: 0, h: 0 }],
    triggerType: 'NA',
    events: [],
    ref: null,
    ...partial,
  };
}

describe('planObstacleAvoidanceRoute', () => {
  it('returns null when the base route is already clear', () => {
    const net = corridor();
    const base = planEgoLaneRoute(net, { x: 0, y: 0 }, { x: 200, y: 0 }, [])!;
    const obstacle: LaneObstacle = { x: 100, y: 20, h: 0, length: 1.5, width: 1.5 };
    expect(planObstacleAvoidanceRoute(net, base, [obstacle])).toBeNull();
  });

  it('detours into an adjacent lane around a blocking obstacle', () => {
    const net = corridor();
    const base = planEgoLaneRoute(net, { x: 0, y: 0 }, { x: 200, y: 0 }, [])!;
    const obstacle: LaneObstacle = { x: 100, y: 0, h: 0, length: 1.5, width: 1.5 };
    const route = planObstacleAvoidanceRoute(net, base, [obstacle]);
    expect(route).not.toBeNull();
    expect(route!.laneIds.some((id) => id !== 'L0')).toBe(true);
    expect(route!.length).toBeGreaterThan(200);
    expect(routeHitsObstacle(route!, obstacle)).toBe(false);
    const last = route!.points[route!.points.length - 1]!;
    expect(last.x).toBeCloseTo(200, 1);
    expect(last.y).toBeCloseTo(0, 1);
  });

  it('returns null when every lane in the corridor is blocked', () => {
    const net = corridor();
    const base = planEgoLaneRoute(net, { x: 0, y: 0 }, { x: 200, y: 0 }, [])!;
    const wall: LaneObstacle = { x: 100, y: 4, h: 0, length: 1, width: 20 };
    expect(planObstacleAvoidanceRoute(net, base, [wall])).toBeNull();
  });
});

describe('stationary vehicle barriers', () => {
  const net = corridor();
  const raw = {
    scenario: {
      intelligentObstacleConfig: {
        enabled: true,
        cruiseSpeedMin: 10,
        cruiseSpeedMax: 10,
        laneWidth: 3.5,
      },
    },
  };

  it('does not treat a stationary single-vertex vehicle as an intelligent lane follower', () => {
    const barrier = obstacle({
      uid: 'barrier',
      kind: 'vehicle',
      dimensions: { length: 0.2, width: 3, height: 1 },
      position: { x: 50, y: 1.5, h: 0 },
      moving: false,
      initialSpeed: 0,
      trajectory: [{ x: 50, y: 1.5, h: 0 }],
    });
    expect(isIntelligentCandidate(barrier)).toBe(false);

    const doc = baseDoc({
      meta: { id: 'barrier', tags: [], simulatorTime: 10 },
      ego: { start: { x: 0, y: 0 }, end: { x: 200, y: 0 }, waypoints: [] },
      obstacles: [barrier],
      raw,
    });
    for (const t of [0, 5]) {
      const pose = sampleScenarioAt(doc, t, { lanes: net }).obstacles[0]!.position;
      expect(pose.x).toBeCloseTo(50, 6);
      expect(pose.y).toBeCloseTo(1.5, 6);
    }
  });

  it('still treats a moving single-vertex vehicle as an intelligent candidate', () => {
    const moving = obstacle({
      kind: 'vehicle',
      moving: true,
      initialSpeed: 0,
      position: { x: 0, y: 0, h: 0 },
      trajectory: [{ x: 0, y: 0, h: 0 }],
    });
    expect(isIntelligentCandidate(moving)).toBe(true);
    const withSpeed = obstacle({
      kind: 'vehicle',
      moving: false,
      initialSpeed: 5,
      position: { x: 0, y: 0, h: 0 },
      trajectory: [{ x: 0, y: 0, h: 0 }],
    });
    expect(isIntelligentCandidate(withSpeed)).toBe(true);
  });
});

describe('uniform ego initial heading', () => {
  const angledEgo = {
    start: { x: 0, y: 0, h: Math.PI / 2 },
    end: { x: 100, y: 0 },
    waypoints: [],
  };

  it('preserves start.heading at t=0 and turns toward the path tangent', () => {
    const doc = baseDoc({
      meta: { id: 'analytic-heading', tags: [], simulatorTime: 10 },
      ego: angledEgo,
    });
    expect(sampleScenarioAt(doc, 0).ego!.position.h).toBeCloseTo(Math.PI / 2, 5);
    expect(sampleScenarioAt(doc, 5).ego!.position.h).toBeCloseTo(0, 5);
  });

  it('applies the same heading blend on the simulation fallback path', () => {
    const triggerObstacle = obstacle({
      uid: 'trigger',
      position: { x: 500, y: 500, h: 0 },
      events: [
        {
          uid: 'ev',
          name: 'ev',
          trigger: {
            kind: 'relativeDistance',
            rule: 'lessOrEqual',
            value: 1,
            targetRef: 'Ego',
          },
          action: {
            kind: 'speed',
            targetSpeed: 0,
            dynamicsShape: 'linear',
            dynamicsDimension: 'time',
            dynamicsValue: 0,
          },
          ref: null,
        },
      ],
    });
    const doc = baseDoc({
      meta: { id: 'sim-heading', tags: [], simulatorTime: 10 },
      ego: angledEgo,
      obstacles: [triggerObstacle],
    });
    expect(sampleScenarioAt(doc, 0).ego!.position.h).toBeCloseTo(Math.PI / 2, 5);
    expect(sampleScenarioAt(doc, 5).ego!.position.h).toBeCloseTo(0, 5);
  });
});
