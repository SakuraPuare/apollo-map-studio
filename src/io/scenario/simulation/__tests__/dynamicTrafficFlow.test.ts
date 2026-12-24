import { describe, expect, it } from 'vitest';
import type { ScenarioDoc, WorldPoint } from '@/types/scenario';
import { buildFlowSpawnPlans, pickFlowCruiseSpeed } from '../dynamicTrafficFlow';
import type { FlowSpawnPlan, LaneNetwork, LanePath, WorldsimConfigs } from '../types';

function baseDoc(egoStart: WorldPoint = { x: 0, y: 0 }): ScenarioDoc {
  return {
    format: 'openscenario',
    meta: { id: 's1', tags: [] },
    ego: { start: egoStart, end: { x: 0, y: 0 }, waypoints: [] },
    obstacles: [],
    trafficLights: [],
    raw: {},
  };
}

function makeLane(id: string, points: WorldPoint[]): LanePath {
  const cumDist: number[] = [0];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const cur = points[i];
    if (prev === undefined || cur === undefined) continue;
    total += Math.hypot(cur.x - prev.x, cur.y - prev.y);
    cumDist.push(total);
  }
  return {
    id,
    points,
    cumDist,
    length: total,
    successorIds: [],
    leftNeighborForwardIds: [],
    rightNeighborForwardIds: [],
    leftNeighborReverseIds: [],
    rightNeighborReverseIds: [],
  };
}

function makeNetwork(lanes: LanePath[]): LaneNetwork {
  return { lanes: new Map(lanes.map((lane) => [lane.id, lane])) };
}

const DEFAULT_DIMENSIONS = { length: 4.5, width: 2, height: 1.5 };

describe('buildFlowSpawnPlans: dynamicTrafficFlowConfig', () => {
  it('builds a plan from spawn point with end, waypoints and distance trigger', () => {
    const cfg: WorldsimConfigs = {
      trafficFlow: false,
      intelligentObstacle: { cruiseSpeedMin: 9, cruiseSpeedMax: 13 },
      dynamicTrafficFlow: {
        enabled: true,
        startId: 30000,
        idRange: 20000,
        spawnPoints: [
          {
            name: 'BatchRoute1',
            spawnX: 100,
            spawnY: 200,
            spawnHeading: 0,
            densityMode: 'DISTANCE_SPACING',
            spawnDistanceM: 45,
            spawnIntervalS: 5,
            maxVehicles: 10,
            routeWaypoints: [
              { x: 110, y: 200 },
              { x: 120, y: 200 },
            ],
            endX: 130,
            endY: 200,
            cruiseSpeedMin: 11,
            cruiseSpeedMax: 12,
          },
        ],
      },
    };

    const plans = buildFlowSpawnPlans(cfg, baseDoc());
    expect(plans).toHaveLength(1);
    expect(plans[0]).toEqual({
      index: 0,
      name: 'BatchRoute1',
      start: { x: 100, y: 200, h: 0 },
      route: [
        { x: 100, y: 200, h: 0 },
        { x: 110, y: 200 },
        { x: 120, y: 200 },
        { x: 130, y: 200 },
      ],
      cumDist: [0, 10, 20, 30],
      length: 30,
      maxVehicles: 10,
      trigger: { kind: 'distance', intervalM: 45 },
      cruiseSpeedMin: 11,
      cruiseSpeedMax: 12,
      dimensions: DEFAULT_DIMENSIONS,
    });
  });

  it('derives end from trajectoryLengthM along heading', () => {
    const cfg: WorldsimConfigs = {
      trafficFlow: false,
      dynamicTrafficFlow: {
        enabled: true,
        startId: 30000,
        idRange: 20000,
        spawnPoints: [{ spawnX: 0, spawnY: 0, spawnHeading: Math.PI / 2, trajectoryLengthM: 100 }],
      },
    };

    const plans = buildFlowSpawnPlans(cfg, baseDoc());
    expect(plans).toHaveLength(1);
    const plan = plans[0];
    expect(plan?.name).toBe('flow-0');
    expect(plan?.route).toHaveLength(2);
    expect(plan?.route[1]?.x).toBeCloseTo(0, 10);
    expect(plan?.route[1]?.y).toBeCloseTo(100, 10);
    expect(plan?.length).toBeCloseTo(100, 10);
    expect(plan?.trigger).toEqual({ kind: 'once' });
  });

  it('uses the last waypoint as end when no end/trajectoryLength is set', () => {
    const cfg: WorldsimConfigs = {
      trafficFlow: false,
      dynamicTrafficFlow: {
        enabled: true,
        startId: 30000,
        idRange: 20000,
        spawnPoints: [
          {
            spawnX: 0,
            spawnY: 0,
            spawnHeading: 0,
            routeWaypoints: [
              { x: 10, y: 0 },
              { x: 20, y: 0 },
            ],
          },
        ],
      },
    };

    const plans = buildFlowSpawnPlans(cfg, baseDoc());
    expect(plans[0]?.route).toEqual([
      { x: 0, y: 0, h: 0 },
      { x: 10, y: 0 },
      { x: 20, y: 0 },
    ]);
    expect(plans[0]?.length).toBe(20);
  });

  it('defaults to a 50m trajectory along heading', () => {
    const cfg: WorldsimConfigs = {
      trafficFlow: false,
      dynamicTrafficFlow: {
        enabled: true,
        startId: 30000,
        idRange: 20000,
        spawnPoints: [{ spawnX: 5, spawnY: 6, spawnHeading: 0 }],
      },
    };

    const plans = buildFlowSpawnPlans(cfg, baseDoc());
    expect(plans[0]?.route).toEqual([
      { x: 5, y: 6, h: 0 },
      { x: 55, y: 6 },
    ]);
    expect(plans[0]?.length).toBeCloseTo(50, 10);
  });

  it('dedupes consecutive near-equal points and skips degenerate routes', () => {
    const cfg: WorldsimConfigs = {
      trafficFlow: false,
      dynamicTrafficFlow: {
        enabled: true,
        startId: 30000,
        idRange: 20000,
        spawnPoints: [
          {
            spawnX: 0,
            spawnY: 0,
            spawnHeading: 0,
            routeWaypoints: [
              { x: 0, y: 0 },
              { x: 10, y: 0 },
              { x: 10, y: 0 },
            ],
            endX: 10,
            endY: 0,
          },
          { spawnX: 5, spawnY: 5, spawnHeading: 0, endX: 5, endY: 5 },
          { spawnX: 7, spawnY: 7, spawnHeading: 0, routeWaypoints: [{ x: 7, y: 7 }] },
        ],
      },
    };

    const plans = buildFlowSpawnPlans(cfg, baseDoc());
    expect(plans).toHaveLength(1);
    expect(plans[0]?.route).toEqual([
      { x: 0, y: 0, h: 0 },
      { x: 10, y: 0 },
    ]);
    expect(plans[0]?.cumDist).toEqual([0, 10]);
  });

  it('skips spawn points without finite coordinates while preserving source index', () => {
    const cfg: WorldsimConfigs = {
      trafficFlow: false,
      dynamicTrafficFlow: {
        enabled: true,
        startId: 30000,
        idRange: 20000,
        spawnPoints: [
          { spawnX: 1 },
          { spawnX: 0, spawnY: 0, spawnHeading: 0, name: 'ok' },
          { spawnY: 0, spawnHeading: 0 },
        ],
      },
    };

    const plans = buildFlowSpawnPlans(cfg, baseDoc());
    expect(plans).toHaveLength(1);
    expect(plans[0]?.index).toBe(1);
    expect(plans[0]?.name).toBe('ok');
  });

  it('names unnamed spawn points by their source index', () => {
    const cfg: WorldsimConfigs = {
      trafficFlow: false,
      dynamicTrafficFlow: {
        enabled: true,
        startId: 30000,
        idRange: 20000,
        spawnPoints: [{ spawnX: 1 }, { spawnX: 0, spawnY: 0, spawnHeading: 0 }],
      },
    };
    expect(buildFlowSpawnPlans(cfg, baseDoc())[0]?.name).toBe('flow-1');
  });

  it('resolves trigger variants', () => {
    const spawnPlan = (spawn: Record<string, unknown>): FlowSpawnPlan | undefined =>
      buildFlowSpawnPlans(
        {
          trafficFlow: false,
          dynamicTrafficFlow: {
            enabled: true,
            startId: 30000,
            idRange: 20000,
            spawnPoints: [{ spawnX: 0, spawnY: 0, spawnHeading: 0, ...spawn }],
          },
        },
        baseDoc(),
      )[0];

    expect(spawnPlan({ densityMode: 'DISTANCE_SPACING' })?.trigger).toEqual({
      kind: 'distance',
      intervalM: 45,
    });
    expect(spawnPlan({ densityMode: 'distance', spawnDistanceM: 0 })?.trigger).toEqual({
      kind: 'distance',
      intervalM: 45,
    });
    expect(spawnPlan({ spawnDistanceM: 10 })?.trigger).toEqual({
      kind: 'distance',
      intervalM: 10,
    });
    expect(spawnPlan({ densityMode: 'TIME_SPACING', spawnIntervalS: 2 })?.trigger).toEqual({
      kind: 'time',
      intervalS: 2,
    });
    expect(spawnPlan({})?.trigger).toEqual({ kind: 'once' });
  });

  it('resolves cruise speeds with fallbacks and swaps inverted ranges', () => {
    const planFor = (
      cfg: WorldsimConfigs,
      spawn: Record<string, unknown>,
    ): FlowSpawnPlan | undefined =>
      buildFlowSpawnPlans(
        {
          ...cfg,
          dynamicTrafficFlow: {
            enabled: true,
            startId: 30000,
            idRange: 20000,
            spawnPoints: [{ spawnX: 0, spawnY: 0, spawnHeading: 0, ...spawn }],
          },
        },
        baseDoc(),
      )[0];

    const ioc: WorldsimConfigs = {
      trafficFlow: false,
      intelligentObstacle: { cruiseSpeedMin: 9, cruiseSpeedMax: 13 },
    };
    expect(planFor(ioc, {})).toMatchObject({ cruiseSpeedMin: 9, cruiseSpeedMax: 13 });
    expect(planFor({ trafficFlow: false }, {})).toMatchObject({
      cruiseSpeedMin: 8,
      cruiseSpeedMax: 12,
    });
    expect(planFor(ioc, { cruiseSpeedMin: 20, cruiseSpeedMax: 5 })).toMatchObject({
      cruiseSpeedMin: 5,
      cruiseSpeedMax: 20,
    });
    expect(planFor(ioc, { cruiseSpeedMin: 20 })).toMatchObject({
      cruiseSpeedMin: 13,
      cruiseSpeedMax: 20,
    });
  });

  it('defaults and validates maxVehicles', () => {
    const planFor = (maxVehicles: unknown): FlowSpawnPlan | undefined =>
      buildFlowSpawnPlans(
        {
          trafficFlow: false,
          dynamicTrafficFlow: {
            enabled: true,
            startId: 30000,
            idRange: 20000,
            spawnPoints: [
              { spawnX: 0, spawnY: 0, spawnHeading: 0, maxVehicles: maxVehicles as number },
            ],
          },
        },
        baseDoc(),
      )[0];

    expect(planFor(undefined)?.maxVehicles).toBe(5);
    expect(planFor(0)?.maxVehicles).toBe(5);
    expect(planFor(-3)?.maxVehicles).toBe(5);
    expect(planFor(2.9)?.maxVehicles).toBe(2);
    expect(planFor(10)?.maxVehicles).toBe(10);
  });

  it('returns no plans when dynamic traffic flow is disabled or has no spawn points', () => {
    const disabled: WorldsimConfigs = {
      trafficFlow: true,
      dynamicTrafficFlow: {
        enabled: false,
        startId: 30000,
        idRange: 20000,
        spawnPoints: [{ spawnX: 0, spawnY: 0, spawnHeading: 0 }],
      },
    };
    const lanes = makeNetwork([
      makeLane('l1', [
        { x: 0, y: 0 },
        { x: 20, y: 0 },
      ]),
    ]);
    // dynamic flow disabled → falls through to trafficFlow lane plans.
    expect(buildFlowSpawnPlans(disabled, baseDoc(), lanes).map((p) => p.name)).toEqual([
      'traffic-l1',
    ]);

    const noSpawns: WorldsimConfigs = {
      trafficFlow: false,
      dynamicTrafficFlow: { enabled: true, startId: 30000, idRange: 20000, spawnPoints: [] },
    };
    expect(buildFlowSpawnPlans(noSpawns, baseDoc())).toEqual([]);
  });
});

describe('buildFlowSpawnPlans: trafficFlow background plans', () => {
  const cfg: WorldsimConfigs = { trafficFlow: true };

  it('picks up to 4 nearest long lanes sorted by distance then id', () => {
    const lanes = makeNetwork([
      makeLane('a', [
        { x: 5, y: 0 },
        { x: 15, y: 0 },
      ]),
      makeLane('b', [
        { x: 5, y: 1 },
        { x: 15, y: 1 },
      ]),
      makeLane('c', [
        { x: 1, y: 0 },
        { x: 1, y: 20 },
      ]),
      makeLane('d', [
        { x: 2, y: 0 },
        { x: 2, y: 5 },
      ]),
      makeLane('e', [
        { x: 3, y: 0 },
        { x: 3, y: 20 },
      ]),
      makeLane('f', [
        { x: 10, y: 0 },
        { x: 30, y: 0 },
      ]),
    ]);

    const plans = buildFlowSpawnPlans(cfg, baseDoc(), lanes);
    expect(plans.map((p) => p.name)).toEqual(['traffic-c', 'traffic-e', 'traffic-a', 'traffic-b']);
    expect(plans.map((p) => p.index)).toEqual([0, 1, 2, 3]);

    const laneC = plans[0];
    expect(laneC?.start).toEqual({ x: 1, y: 0, h: Math.PI / 2 });
    expect(laneC?.route).toEqual([
      { x: 1, y: 0 },
      { x: 1, y: 20 },
    ]);
    expect(laneC?.length).toBe(20);
    expect(laneC?.trigger).toEqual({ kind: 'time', intervalS: 5 });
    expect(laneC?.maxVehicles).toBe(2);
    expect(laneC?.cruiseSpeedMin).toBe(8);
    expect(laneC?.cruiseSpeedMax).toBe(12);
    expect(laneC?.dimensions).toEqual(DEFAULT_DIMENSIONS);
  });

  it('returns [] without lanes, with empty lanes, or when trafficFlow is false', () => {
    expect(buildFlowSpawnPlans(cfg, baseDoc())).toEqual([]);
    expect(buildFlowSpawnPlans(cfg, baseDoc(), { lanes: new Map() })).toEqual([]);
    expect(
      buildFlowSpawnPlans(
        { trafficFlow: false },
        baseDoc(),
        makeNetwork([
          makeLane('l1', [
            { x: 0, y: 0 },
            { x: 20, y: 0 },
          ]),
        ]),
      ),
    ).toEqual([]);
  });

  it('skips lanes shorter than 10m or with fewer than 2 points', () => {
    const lanes = makeNetwork([
      makeLane('short', [
        { x: 0, y: 0 },
        { x: 5, y: 0 },
      ]),
      makeLane('single', [{ x: 0, y: 0 }]),
      makeLane('long', [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
      ]),
    ]);
    const plans = buildFlowSpawnPlans(cfg, baseDoc(), lanes);
    expect(plans.map((p) => p.name)).toEqual(['traffic-long']);
  });
});

describe('pickFlowCruiseSpeed', () => {
  const basePlan: FlowSpawnPlan = {
    index: 0,
    name: 'p',
    start: { x: 0, y: 0, h: 0 },
    route: [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
    ],
    cumDist: [0, 10],
    length: 10,
    maxVehicles: 5,
    trigger: { kind: 'once' },
    cruiseSpeedMin: 8,
    cruiseSpeedMax: 12,
    dimensions: DEFAULT_DIMENSIONS,
  };

  it('is deterministic and stays within [min, max]', () => {
    for (const seq of [0, 1, 2, 7, 42]) {
      const a = pickFlowCruiseSpeed(basePlan, seq);
      const b = pickFlowCruiseSpeed(basePlan, seq);
      expect(a).toBe(b);
      expect(a).toBeGreaterThanOrEqual(8);
      expect(a).toBeLessThanOrEqual(12);
    }
  });

  it('varies with sequence and plan index', () => {
    const speeds = new Set<number>();
    for (let seq = 0; seq < 20; seq++) speeds.add(pickFlowCruiseSpeed(basePlan, seq));
    expect(speeds.size).toBeGreaterThan(1);

    const byIndex = new Set<number>();
    for (let index = 0; index < 10; index++) {
      byIndex.add(pickFlowCruiseSpeed({ ...basePlan, index }, 3));
    }
    expect(byIndex.size).toBeGreaterThan(1);
  });

  it('returns the fixed value when min equals max', () => {
    expect(pickFlowCruiseSpeed({ ...basePlan, cruiseSpeedMin: 10, cruiseSpeedMax: 10 }, 5)).toBe(
      10,
    );
  });
});
