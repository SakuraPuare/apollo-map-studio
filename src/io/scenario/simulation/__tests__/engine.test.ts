import { describe, expect, it } from 'vitest';
import type {
  ScenarioDoc,
  ScenarioEvent,
  ScenarioEventAction,
  ScenarioObstacle,
  ScenarioTrafficLight,
  ScenarioTrigger,
  WorldPoint,
} from '@/types/scenario';
import type { LaneNetwork, LanePath } from '../types';
import { sampleScenarioAt, scenarioDuration } from '../../scenarioSampler';

function baseDoc(partial: Partial<ScenarioDoc> = {}): ScenarioDoc {
  return {
    format: 'openscenario',
    meta: { id: 'engine', tags: [], simulatorTime: 20 },
    ego: { start: { x: 0, y: 0 }, end: { x: 0, y: 0 }, waypoints: [] },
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
    kind: 'vehicle',
    dimensions: { length: 4, width: 2, height: 1.5 },
    position: { x: 0, y: 0, h: 0 },
    initialSpeed: 10,
    moving: true,
    trajectory: [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ],
    triggerType: 'NA',
    events: [],
    ref: null,
    ...partial,
  };
}

function speedAction(
  partial: Partial<Extract<ScenarioEventAction, { kind: 'speed' }>> = {},
): ScenarioEventAction {
  return {
    kind: 'speed',
    targetSpeed: 10,
    dynamicsShape: 'linear',
    dynamicsDimension: 'time',
    dynamicsValue: 0,
    ...partial,
  };
}

function laneChangeAction(
  partial: Partial<Extract<ScenarioEventAction, { kind: 'laneChange' }>> = {},
): ScenarioEventAction {
  return {
    kind: 'laneChange',
    relativeTargetLane: 1,
    dynamicsDimension: 'time',
    dynamicsValue: 0,
    ...partial,
  };
}

function speedEvent(
  uid: string,
  trigger: ScenarioTrigger,
  action: Partial<Extract<ScenarioEventAction, { kind: 'speed' }>> = {},
): ScenarioEvent {
  return { uid, name: uid, trigger, action: speedAction(action), ref: null };
}

function eventWith(
  uid: string,
  trigger: ScenarioTrigger,
  action: ScenarioEventAction,
): ScenarioEvent {
  return { uid, name: uid, trigger, action, ref: null };
}

function trafficLight(partial: Partial<ScenarioTrafficLight> = {}): ScenarioTrafficLight {
  return {
    uid: 'tl1',
    signalId: 'Sig_1',
    location: { x: 0, y: 0 },
    triggerType: 'NA',
    initialColor: 'RED',
    stateGroup: [],
    ref: null,
    ...partial,
  };
}

function lanePath(id: string, points: WorldPoint[], overrides: Partial<LanePath> = {}): LanePath {
  const cumDist = [0];
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1]!;
    const b = points[i]!;
    cumDist.push(cumDist[i - 1]! + Math.hypot(b.x - a.x, b.y - a.y));
  }
  return {
    id,
    points,
    cumDist,
    length: cumDist[cumDist.length - 1]!,
    successorIds: [],
    leftNeighborForwardIds: [],
    rightNeighborForwardIds: [],
    leftNeighborReverseIds: [],
    rightNeighborReverseIds: [],
    ...overrides,
  };
}

function laneNetwork(...lanes: LanePath[]): LaneNetwork {
  return { lanes: new Map(lanes.map((lane) => [lane.id, lane])) };
}

function scenarioRaw(scenario: Record<string, unknown>): Record<string, unknown> {
  return { scenario };
}

describe('engine: OS vertex v profile and analytic fast path', () => {
  it('uses per-vertex v averages with missing-value fallback and keeps the initial heading', () => {
    const ob = obstacle({
      uid: 'v-profile',
      initialSpeed: 4,
      position: { x: 0, y: 0 },
      triggerType: 'TIME',
      triggerValue: 2,
      trajectory: [
        { x: 0, y: 0, h: 0.5 },
        { x: 100, y: 0, v: 10 },
      ],
    });
    const doc = baseDoc({
      meta: { id: 'v', tags: [] },
      obstacles: [ob],
    });

    // Leading missing v falls back to initialSpeed (4); segment average (4+10)/2 = 7 m/s.
    expect(sampleScenarioAt(doc, 1).obstacles[0]!.position).toEqual({ x: 0, y: 0, h: 0.5 });
    expect(sampleScenarioAt(doc, 12).obstacles[0]!.position.x).toBeCloseTo(70, 2);
    expect(sampleScenarioAt(doc, 12).obstacles[0]!.position.h).toBeCloseTo(0, 5);
    expect(scenarioDuration(doc)).toBe(17);
  });

  it('averages both endpoint v values when present', () => {
    const ob = obstacle({
      trajectory: [
        { x: 0, y: 0, v: 10 },
        { x: 100, y: 0, v: 20 },
      ],
    });
    const doc = baseDoc({ obstacles: [ob] });
    expect(sampleScenarioAt(doc, 2).obstacles[0]!.position.x).toBeCloseTo(30, 2);
  });

  it('prefers ob.position.h over the first trajectory vertex heading before start', () => {
    const ob = obstacle({
      position: { x: 99, y: 99, h: 1.25 },
      triggerType: 'TIME',
      triggerValue: 3,
      trajectory: [
        { x: 5, y: 6, h: 0.5 },
        { x: 105, y: 6 },
      ],
    });
    const doc = baseDoc({ obstacles: [ob] });
    expect(sampleScenarioAt(doc, 2).obstacles[0]!.position).toEqual({ x: 5, y: 6, h: 1.25 });
  });
});

describe('engine: base motion in the simulation path', () => {
  it('honors TIME start delay and the initial heading when a simulation feature forces the sim path', () => {
    const ob = obstacle({
      position: { x: 99, y: 99 },
      initialSpeed: 10,
      triggerType: 'TIME',
      triggerValue: 2,
      trajectory: [
        { x: 5, y: 5, h: 0.6 },
        { x: 105, y: 5 },
      ],
      events: [
        eventWith(
          'ev-lane',
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 5 },
          laneChangeAction({ relativeTargetLane: 1, dynamicsDimension: 'time', dynamicsValue: 1 }),
        ),
      ],
    });
    const doc = baseDoc({ obstacles: [ob] });

    expect(sampleScenarioAt(doc, 1).obstacles[0]!.position).toEqual({ x: 5, y: 5, h: 0.6 });
    expect(sampleScenarioAt(doc, 4).obstacles[0]!.position.x).toBeCloseTo(25, 2);
  });

  it('starts a DISTANCE-triggered obstacle when ego reaches the threshold', () => {
    const ob = obstacle({
      initialSpeed: 10,
      triggerType: 'DISTANCE',
      triggerValue: 20,
      trajectory: [
        { x: 0, y: 10 },
        { x: 100, y: 10 },
      ],
      events: [
        eventWith(
          'ev-lane',
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 9 },
          laneChangeAction({ dynamicsDimension: 'time', dynamicsValue: 0 }),
        ),
      ],
    });
    const doc = baseDoc({
      meta: { id: 'dist', tags: [], simulatorTime: 10 },
      ego: { start: { x: 0, y: 0 }, end: { x: 100, y: 0 }, waypoints: [] },
      obstacles: [ob],
    });

    expect(sampleScenarioAt(doc, 1).obstacles[0]!.position.x).toBe(0);
    expect(sampleScenarioAt(doc, 3).obstacles[0]!.position.x).toBeCloseTo(10, 2);
  });
});

describe('engine: speedAction dynamics and relativeTargetSpeed', () => {
  it('ramps speed linearly over time', () => {
    const ob = obstacle({
      trajectory: [
        { x: 0, y: 0 },
        { x: 1000, y: 0 },
      ],
      events: [
        speedEvent(
          'ev-time',
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 1 },
          { targetSpeed: 20, dynamicsDimension: 'time', dynamicsValue: 2 },
        ),
      ],
    });
    const doc = baseDoc({ obstacles: [ob] });

    expect(sampleScenarioAt(doc, 2).obstacles[0]!.position.x).toBeCloseTo(22.5, 2);
    expect(sampleScenarioAt(doc, 3).obstacles[0]!.position.x).toBeCloseTo(40, 2);
    expect(sampleScenarioAt(doc, 4).obstacles[0]!.position.x).toBeCloseTo(60, 2);
  });

  it('follows dv/ds for distance-based dynamics', () => {
    const ob = obstacle({
      trajectory: [
        { x: 0, y: 0 },
        { x: 1000, y: 0 },
      ],
      events: [
        speedEvent(
          'ev-distance',
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 1 },
          { targetSpeed: 20, dynamicsDimension: 'distance', dynamicsValue: 100 },
        ),
      ],
    });
    const doc = baseDoc({ obstacles: [ob] });

    expect(sampleScenarioAt(doc, 2).obstacles[0]!.position.x).toBeCloseTo(20.517, 2);
    expect(sampleScenarioAt(doc, 3).obstacles[0]!.position.x).toBeCloseTo(32.14, 2);
  });

  it('starts from standstill under distance dynamics via the 1 m/s² fallback', () => {
    const ob = obstacle({
      initialSpeed: 0,
      trajectory: [
        { x: 0, y: 0 },
        { x: 1000, y: 0 },
      ],
      events: [
        speedEvent(
          'ev-distance-zero',
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 1 },
          { targetSpeed: 5, dynamicsDimension: 'distance', dynamicsValue: 20 },
        ),
      ],
    });
    const doc = baseDoc({ obstacles: [ob] });

    expect(sampleScenarioAt(doc, 1).obstacles[0]!.position.x).toBeCloseTo(0, 5);
    expect(sampleScenarioAt(doc, 3).obstacles[0]!.position.x).toBeCloseTo(2, 1);
    expect(sampleScenarioAt(doc, 6).obstacles[0]!.position.x).toBeCloseTo(12.5, 1);
  });

  it('decelerates at a fixed rate and holds the target speed', () => {
    const ob = obstacle({
      trajectory: [
        { x: 0, y: 0 },
        { x: 1000, y: 0 },
      ],
      events: [
        speedEvent(
          'ev-rate',
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 1 },
          { targetSpeed: 0, dynamicsDimension: 'rate', dynamicsValue: 2 },
        ),
      ],
    });
    const doc = baseDoc({ obstacles: [ob] });

    expect(sampleScenarioAt(doc, 2).obstacles[0]!.position.x).toBeCloseTo(19, 2);
    expect(sampleScenarioAt(doc, 6).obstacles[0]!.position.x).toBeCloseTo(35, 2);
    expect(sampleScenarioAt(doc, 8).obstacles[0]!.position.x).toBeCloseTo(35, 2);
  });

  it('decelerates to zero over a distance-based profile', () => {
    const ob = obstacle({
      trajectory: [
        { x: 0, y: 0 },
        { x: 1000, y: 0 },
      ],
      events: [
        speedEvent(
          'ev-stop-distance',
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 1 },
          { targetSpeed: 0, dynamicsDimension: 'distance', dynamicsValue: 50 },
        ),
      ],
    });
    const doc = baseDoc({
      meta: { id: 'dist-stop', tags: [], simulatorTime: 60 },
      obstacles: [ob],
    });

    expect(sampleScenarioAt(doc, 2).obstacles[0]!.position.x).toBeCloseTo(19.0635, 2);
    expect(sampleScenarioAt(doc, 60).obstacles[0]!.position.x).toBeCloseTo(60, 1);
  });

  it('resolves relativeTargetSpeed factor and delta against the ego speed', () => {
    const ego = { start: { x: 0, y: 0 }, end: { x: 100, y: 0 }, waypoints: [] };
    const factorOb = obstacle({
      uid: 'factor',
      trajectory: [
        { x: 0, y: 0 },
        { x: 1000, y: 0 },
      ],
      events: [
        speedEvent(
          'ev-factor',
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 1 },
          { relativeTargetSpeed: { entityRef: 'ego', valueType: 'factor', value: 2 } },
        ),
      ],
    });
    const deltaOb = obstacle({
      uid: 'delta',
      trajectory: [
        { x: 0, y: 50 },
        { x: 1000, y: 50 },
      ],
      events: [
        speedEvent(
          'ev-delta',
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 1 },
          { relativeTargetSpeed: { entityRef: 'Ego', valueType: 'delta', value: -5 } },
        ),
      ],
    });
    const factorDoc = baseDoc({
      meta: { id: 'factor', tags: [], simulatorTime: 10 },
      ego,
      obstacles: [factorOb],
    });
    const deltaDoc = baseDoc({
      meta: { id: 'delta', tags: [], simulatorTime: 10 },
      ego,
      obstacles: [deltaOb],
    });

    // Ego uniform speed = 100 / 10 = 10 m/s.
    expect(sampleScenarioAt(factorDoc, 2).obstacles[0]!.position.x).toBeCloseTo(30, 2);
    expect(sampleScenarioAt(deltaDoc, 2).obstacles[0]!.position.x).toBeCloseTo(15, 2);
  });
});

describe('engine: laneChange preview', () => {
  it('shifts laterally by laneWidth * targetLane with a time ramp and sums completed shifts', () => {
    const ob = obstacle({
      events: [
        eventWith(
          'ev-lane-1',
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 1 },
          laneChangeAction({ relativeTargetLane: 1, dynamicsDimension: 'time', dynamicsValue: 2 }),
        ),
        eventWith(
          'ev-lane-2',
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 4 },
          laneChangeAction({ relativeTargetLane: -1, dynamicsDimension: 'time', dynamicsValue: 1 }),
        ),
      ],
    });
    const doc = baseDoc({ obstacles: [ob] });

    expect(sampleScenarioAt(doc, 1).obstacles[0]!.position.y).toBeCloseTo(0, 5);
    expect(sampleScenarioAt(doc, 2).obstacles[0]!.position.y).toBeCloseTo(1.75, 2);
    expect(sampleScenarioAt(doc, 3).obstacles[0]!.position.y).toBeCloseTo(3.5, 2);
    expect(sampleScenarioAt(doc, 4).obstacles[0]!.position.y).toBeCloseTo(3.5, 2);
    expect(sampleScenarioAt(doc, 4.5).obstacles[0]!.position.y).toBeCloseTo(1.75, 2);
    expect(sampleScenarioAt(doc, 5).obstacles[0]!.position.y).toBeCloseTo(0, 2);
  });

  it('advances a laneChange by distance travelled', () => {
    const ob = obstacle({
      events: [
        eventWith(
          'ev-lane-dist',
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 1 },
          laneChangeAction({
            relativeTargetLane: 1,
            dynamicsDimension: 'distance',
            dynamicsValue: 5,
          }),
        ),
      ],
    });
    const doc = baseDoc({ obstacles: [ob] });

    expect(sampleScenarioAt(doc, 1.25).obstacles[0]!.position.y).toBeCloseTo(1.75, 2);
    expect(sampleScenarioAt(doc, 1.5).obstacles[0]!.position.y).toBeCloseTo(3.5, 2);
    expect(sampleScenarioAt(doc, 2).obstacles[0]!.position.y).toBeCloseTo(3.5, 2);
  });

  it('uses map lane geometry when a lane network is supplied', () => {
    const lane0 = lanePath(
      'lane-0',
      [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
      ],
      { leftNeighborForwardIds: ['lane-1'] },
    );
    const lane1 = lanePath('lane-1', [
      { x: 0, y: 5 },
      { x: 100, y: 5 },
    ]);
    const lanes = laneNetwork(lane0, lane1);
    const ob = obstacle({
      events: [
        eventWith(
          'ev-lane-map',
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 1 },
          laneChangeAction({ relativeTargetLane: 1, dynamicsDimension: 'time', dynamicsValue: 2 }),
        ),
      ],
    });
    const doc = baseDoc({ obstacles: [ob] });

    expect(sampleScenarioAt(doc, 2, { lanes }).obstacles[0]!.position.y).toBeCloseTo(2.5, 1);
    expect(sampleScenarioAt(doc, 3, { lanes }).obstacles[0]!.position.y).toBeCloseTo(5, 1);
    expect(sampleScenarioAt(doc, 4, { lanes }).obstacles[0]!.position.y).toBeCloseTo(5, 1);
  });
});

describe('engine: ego IDM lane following', () => {
  const lane = lanePath(
    'lane-0',
    [
      { x: 0, y: 0 },
      { x: 200, y: 0 },
    ],
    { speedLimit: 12 },
  );

  it('accelerates toward the lane speed limit and stops at the route end', () => {
    const lanes = laneNetwork(lane);
    const doc = baseDoc({
      meta: { id: 'ego-idm', tags: [], simulatorTime: 30 },
      ego: { start: { x: 0, y: 0 }, end: { x: 200, y: 0 }, waypoints: [] },
    });

    const at1 = sampleScenarioAt(doc, 1, { lanes }).ego!.position.x;
    const at2 = sampleScenarioAt(doc, 2, { lanes }).ego!.position.x;
    expect(at1).toBeGreaterThan(0.5);
    expect(at1).toBeLessThan(4);
    expect(at2).toBeGreaterThan(at1);
    expect(sampleScenarioAt(doc, 30, { lanes }).ego!.position.x).toBeCloseTo(200, 1);
  });

  it('routes through waypoints along lanes when routingRequest repeats start/end', () => {
    const lanes = laneNetwork(
      lanePath(
        'A',
        [
          { x: 0, y: 0 },
          { x: 50, y: 0 },
        ],
        { successorIds: ['B'] },
      ),
      lanePath('B', [
        { x: 50, y: 0 },
        { x: 50, y: 50 },
      ]),
    );
    const start = { x: 5, y: 0 };
    const end = { x: 50, y: 30 };
    const doc = baseDoc({
      meta: { id: 'ego-waypoints', tags: [], simulatorTime: 20 },
      ego: {
        start,
        end,
        waypoints: [start, { x: 50, y: 20 }, end],
      },
    });

    const early = sampleScenarioAt(doc, 2, { lanes }).ego!.position;
    expect(early.x).toBeGreaterThan(5);
    expect(early.y).toBeCloseTo(0, 2);

    const later = sampleScenarioAt(doc, 10, { lanes }).ego!.position;
    expect(later.x).toBeCloseTo(50, 1);
    expect(later.y).toBeGreaterThan(10);
    expect(sampleScenarioAt(doc, 20, { lanes }).ego!.position.y).toBeCloseTo(30, 1);
  });

  it('slows behind a stopped leader in the same lane corridor', () => {
    const lanes = laneNetwork(lane);
    const leader = obstacle({
      uid: 'leader',
      moving: false,
      trajectory: [],
      initialSpeed: 0,
      position: { x: 30, y: 0, h: 0 },
    });
    const doc = baseDoc({
      meta: { id: 'ego-leader', tags: [], simulatorTime: 30 },
      ego: { start: { x: 0, y: 0 }, end: { x: 200, y: 0 }, waypoints: [] },
      obstacles: [leader],
    });

    const x = sampleScenarioAt(doc, 30, { lanes }).ego!.position.x;
    expect(x).toBeGreaterThan(20);
    expect(x).toBeLessThan(26);
  });

  it('honors startVelocity and startAcceleration on the first step', () => {
    const lanes = laneNetwork(lane);
    const doc = baseDoc({
      meta: { id: 'ego-start', tags: [], simulatorTime: 10 },
      ego: {
        start: { x: 0, y: 0 },
        end: { x: 200, y: 0 },
        waypoints: [],
        startVelocity: 5,
        startAcceleration: 2,
      },
    });

    const x = sampleScenarioAt(doc, 1, { lanes }).ego!.position.x;
    expect(x).toBeGreaterThan(5.5);
    expect(x).toBeLessThan(10);
  });

  it('defaults the desired speed to 10 m/s when the lane has no speedLimit', () => {
    const longLane = lanePath('long', [
      { x: 0, y: 0 },
      { x: 400, y: 0 },
    ]);
    const lanes = laneNetwork(longLane);
    const doc = baseDoc({
      meta: { id: 'ego-default-speed', tags: [], simulatorTime: 40 },
      ego: { start: { x: 0, y: 0 }, end: { x: 400, y: 0 }, waypoints: [] },
    });

    const x = sampleScenarioAt(doc, 40, { lanes }).ego!.position.x;
    expect(x).toBeGreaterThan(340);
    expect(x).toBeLessThan(395);
  });

  it('falls back to uniform ego motion when no lane context is supplied', () => {
    const ob = obstacle({
      moving: false,
      trajectory: [],
      initialSpeed: 0,
      events: [
        eventWith(
          'ev-lane',
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 1 },
          laneChangeAction({ dynamicsDimension: 'time', dynamicsValue: 0 }),
        ),
      ],
    });
    const doc = baseDoc({
      meta: { id: 'ego-uniform', tags: [], simulatorTime: 10 },
      ego: { start: { x: 0, y: 0 }, end: { x: 100, y: 0 }, waypoints: [] },
      obstacles: [ob],
    });

    expect(sampleScenarioAt(doc, 5).ego!.position.x).toBeCloseTo(50, 2);
  });
});

describe('engine: intelligent doc vehicle lane following', () => {
  const lanes = laneNetwork(
    lanePath('lane-0', [
      { x: 0, y: 0 },
      { x: 200, y: 0 },
    ]),
  );
  const raw = scenarioRaw({
    intelligentObstacleConfig: {
      enabled: true,
      cruiseSpeedMin: 8,
      cruiseSpeedMax: 8,
      maxAcceleration: 2,
      comfortDeceleration: 2,
      maxDeceleration: 5,
      laneWidth: 3.5,
    },
  });

  it('follows the lane with IDM when lanes are available', () => {
    const ob = obstacle({
      uid: 'intelligent',
      moving: true,
      initialSpeed: 0,
      position: { x: 0, y: 0, h: 0 },
      trajectory: [{ x: 0, y: 0 }],
    });
    const doc = baseDoc({
      meta: { id: 'intelligent', tags: [], simulatorTime: 40 },
      obstacles: [ob],
      raw,
    });

    const at10 = sampleScenarioAt(doc, 10, { lanes }).obstacles[0]!.position;
    expect(at10.x).toBeGreaterThan(45);
    expect(at10.x).toBeLessThan(80);
    expect(at10.y).toBeCloseTo(0, 2);
    expect(sampleScenarioAt(doc, 40, { lanes }).obstacles[0]!.position.x).toBeCloseTo(200, 1);
  });

  it('stays static without lanes', () => {
    const ob = obstacle({
      uid: 'intelligent',
      moving: true,
      initialSpeed: 0,
      position: { x: 0, y: 0, h: 0 },
      trajectory: [{ x: 0, y: 0 }],
    });
    const doc = baseDoc({
      meta: { id: 'intelligent-no-lanes', tags: [], simulatorTime: 10 },
      obstacles: [ob],
      raw,
    });

    expect(sampleScenarioAt(doc, 10).obstacles[0]!.position.x).toBe(0);
  });
});

describe('engine: dynamic traffic flow', () => {
  const timeFlowRaw = scenarioRaw({
    dynamicTrafficFlowConfig: {
      enabled: true,
      spawnPoints: [
        {
          spawnX: 0,
          spawnY: 10,
          spawnHeading: 0,
          spawnIntervalS: 1,
          maxVehicles: 2,
          trajectoryLengthM: 10,
          cruiseSpeedMin: 5,
          cruiseSpeedMax: 5,
        },
      ],
    },
  });

  it('spawns on time ticks, respects maxVehicles, despawns at route end and exposes virtual metadata', () => {
    const docStatic = obstacle({
      uid: 'doc-static',
      moving: false,
      trajectory: [],
      initialSpeed: 0,
      position: { x: 5, y: 5, h: 0 },
    });
    const doc = baseDoc({
      meta: { id: 'flow-time', tags: [], simulatorTime: 5 },
      obstacles: [docStatic],
      raw: timeFlowRaw,
    });

    const at0 = sampleScenarioAt(doc, 0).obstacles;
    expect(at0.map((p) => p.uid)).toEqual(['doc-static', 'flow:0:0']);
    expect(at0[0]).not.toHaveProperty('kind');
    expect(at0[0]).not.toHaveProperty('name');
    expect(at0[0]).not.toHaveProperty('dimensions');
    expect(at0[1]).toMatchObject({
      uid: 'flow:0:0',
      virtual: true,
      kind: 'vehicle',
      name: '30000',
      dimensions: { length: 4.5, width: 2, height: 1.5 },
      position: { x: 0, y: 10 },
    });

    const at1 = sampleScenarioAt(doc, 1).obstacles.filter((p) => p.virtual);
    expect(at1.map((p) => p.uid)).toEqual(['flow:0:0', 'flow:0:1']);
    expect(at1[0]!.position.x).toBeCloseTo(5, 2);
    expect(at1[1]!.position.x).toBeCloseTo(0, 2);

    // t=2: seq0 reaches the end and despawns; the tick is skipped while full.
    const at2 = sampleScenarioAt(doc, 2).obstacles.filter((p) => p.virtual);
    expect(at2.map((p) => p.uid)).toEqual(['flow:0:1']);
    expect(at2[0]!.position.x).toBeCloseTo(5, 2);

    // t=3: seq1 despawns and the next tick spawns seq2.
    const at3 = sampleScenarioAt(doc, 3).obstacles.filter((p) => p.virtual);
    expect(at3.map((p) => p.uid)).toEqual(['flow:0:2']);
    expect(at3[0]!.position.x).toBeCloseTo(0, 2);

    // t=4: seq3 spawns alongside seq2.
    const at4 = sampleScenarioAt(doc, 4).obstacles.filter((p) => p.virtual);
    expect(at4.map((p) => p.uid)).toEqual(['flow:0:2', 'flow:0:3']);
    expect(at4[0]!.position.x).toBeCloseTo(5, 2);
    expect(at4[1]!.position.x).toBeCloseTo(0, 2);

    // t=5: seq2 despawns; seq3 remains at x=5.
    const at5 = sampleScenarioAt(doc, 5).obstacles.filter((p) => p.virtual);
    expect(at5.map((p) => p.uid)).toEqual(['flow:0:3']);
    expect(at5[0]!.position.x).toBeCloseTo(5, 2);
  });

  it('spawns once for an interval-less spawn point', () => {
    const raw = scenarioRaw({
      dynamicTrafficFlowConfig: {
        enabled: true,
        startId: 40000,
        spawnPoints: [
          {
            spawnX: 0,
            spawnY: 0,
            spawnHeading: 0,
            maxVehicles: 3,
            trajectoryLengthM: 100,
            cruiseSpeedMin: 10,
            cruiseSpeedMax: 10,
          },
        ],
      },
    });
    const doc = baseDoc({
      meta: { id: 'flow-once', tags: [], simulatorTime: 5 },
      raw,
    });

    const at0 = sampleScenarioAt(doc, 0).obstacles.filter((p) => p.virtual);
    expect(at0.map((p) => p.uid)).toEqual(['flow:0:0']);
    expect(at0[0]!.name).toBe('40000');
    const at5 = sampleScenarioAt(doc, 5).obstacles.filter((p) => p.virtual);
    expect(at5.map((p) => p.uid)).toEqual(['flow:0:0']);
    expect(at5[0]!.position.x).toBeCloseTo(50, 2);
  });

  it('spawns on ego distance thresholds and only initially when ego is static', () => {
    const raw = scenarioRaw({
      dynamicTrafficFlowConfig: {
        enabled: true,
        spawnPoints: [
          {
            spawnX: 0,
            spawnY: 10,
            spawnHeading: 0,
            densityMode: 'distance',
            spawnDistanceM: 10,
            maxVehicles: 2,
            trajectoryLengthM: 5,
            cruiseSpeedMin: 10,
            cruiseSpeedMax: 10,
          },
        ],
      },
    });
    const movingDoc = baseDoc({
      meta: { id: 'flow-distance', tags: [], simulatorTime: 3 },
      // 30 m over 3 s => ego travels 10 m/s, crossing distance thresholds every second.
      ego: { start: { x: 0, y: 0 }, end: { x: 30, y: 0 }, waypoints: [] },
      raw,
    });

    expect(
      sampleScenarioAt(movingDoc, 0)
        .obstacles.filter((p) => p.virtual)
        .map((p) => p.uid),
    ).toEqual(['flow:0:0']);
    expect(sampleScenarioAt(movingDoc, 0.5).obstacles.filter((p) => p.virtual)).toEqual([]);
    expect(
      sampleScenarioAt(movingDoc, 1)
        .obstacles.filter((p) => p.virtual)
        .map((p) => p.uid),
    ).toEqual(['flow:0:1']);
    expect(
      sampleScenarioAt(movingDoc, 2)
        .obstacles.filter((p) => p.virtual)
        .map((p) => p.uid),
    ).toEqual(['flow:0:2']);
    expect(
      sampleScenarioAt(movingDoc, 3)
        .obstacles.filter((p) => p.virtual)
        .map((p) => p.uid),
    ).toEqual(['flow:0:3']);

    const staticDoc = baseDoc({
      meta: { id: 'flow-distance-static', tags: [], simulatorTime: 5 },
      ego: { start: { x: 0, y: 0 }, end: { x: 0, y: 0 }, waypoints: [] },
      raw: scenarioRaw({
        dynamicTrafficFlowConfig: {
          enabled: true,
          spawnPoints: [
            {
              spawnX: 0,
              spawnY: 10,
              spawnHeading: 0,
              densityMode: 'distance',
              spawnDistanceM: 10,
              maxVehicles: 3,
              trajectoryLengthM: 100,
              cruiseSpeedMin: 5,
              cruiseSpeedMax: 5,
            },
          ],
        },
      }),
    });
    const staticAt5 = sampleScenarioAt(staticDoc, 5).obstacles.filter((p) => p.virtual);
    expect(staticAt5.map((p) => p.uid)).toEqual(['flow:0:0']);
    expect(staticAt5[0]!.position.x).toBeCloseTo(25, 2);
  });

  it('creates background traffic from lanes when scenario.trafficFlow is enabled', () => {
    const lanes = laneNetwork(
      lanePath('lane-0', [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
      ]),
    );
    const doc = baseDoc({
      meta: { id: 'flow-background', tags: [], simulatorTime: 10 },
      ego: { start: { x: 0, y: 0 }, end: { x: 0, y: 0 }, waypoints: [] },
      raw: scenarioRaw({ trafficFlow: true }),
    });

    expect(sampleScenarioAt(doc, 0, { lanes }).obstacles.filter((p) => p.virtual).length).toBe(1);
    const at5 = sampleScenarioAt(doc, 5, { lanes }).obstacles.filter((p) => p.virtual);
    expect(at5.length).toBe(2);
    expect(at5.map((p) => p.name)).toEqual(['30000', '30001']);
    expect(at5[0]!.position.x).toBeGreaterThan(30);
    expect(at5[1]!.position.x).toBeCloseTo(0, 2);

    const noFlow = baseDoc({
      meta: { id: 'flow-background-off', tags: [], simulatorTime: 10 },
      ego: { start: { x: 0, y: 0 }, end: { x: 0, y: 0 }, waypoints: [] },
    });
    expect(sampleScenarioAt(noFlow, 5, { lanes }).obstacles.filter((p) => p.virtual)).toEqual([]);
  });
});

describe('engine: perception and detectDistance', () => {
  const perceptionRaw = scenarioRaw({
    realisticPerceptionConfig: {
      enabled: true,
      detectionRange: { enabled: true, rangeMin: 0, rangeMax: 50, fovAngle: 90 },
      idSwitch: { enabled: true, rate: 1, intervalMin: 1 },
    },
  });

  it('attaches detected:false and perceptionId plus an overlay on the analytic path', () => {
    const front = obstacle({
      uid: 'front',
      name: 'front',
      moving: false,
      trajectory: [],
      position: { x: 10, y: 0, h: 0 },
      initialSpeed: 0,
    });
    const behind = obstacle({
      uid: 'behind',
      name: 'behind',
      moving: false,
      trajectory: [],
      position: { x: -10, y: 0, h: 0 },
      initialSpeed: 0,
    });
    const side = obstacle({
      uid: 'side',
      name: 'side',
      moving: false,
      trajectory: [],
      position: { x: 10, y: 20, h: 0 },
      initialSpeed: 0,
    });
    const doc = baseDoc({
      meta: { id: 'perception', tags: [], simulatorTime: 10 },
      ego: { start: { x: 0, y: 0, h: 0 }, end: { x: 0, y: 0 }, waypoints: [] },
      obstacles: [front, behind, side],
      raw: perceptionRaw,
    });

    const posed = sampleScenarioAt(doc, 0);
    expect(posed.obstacles[0]!.detected).toBeUndefined();
    expect(posed.obstacles[0]!.perceptionId).toBe('front#0');
    expect(posed.obstacles[1]!.detected).toBe(false);
    expect(posed.obstacles[2]!.detected).toBe(false);
    expect(posed.perception).toMatchObject({
      enabled: true,
      egoPosition: { x: 0, y: 0 },
      egoHeading: 0,
      rangeMax: 50,
    });
    expect(posed.perception!.fovAngle).toBeCloseTo(Math.PI / 2, 6);
  });

  it('leaves poses unchanged when perception is disabled', () => {
    const front = obstacle({
      uid: 'front',
      name: 'front',
      moving: false,
      trajectory: [],
      position: { x: 10, y: 0, h: 0 },
      initialSpeed: 0,
    });
    const doc = baseDoc({
      meta: { id: 'perception-off', tags: [], simulatorTime: 10 },
      ego: { start: { x: 0, y: 0, h: 0 }, end: { x: 0, y: 0 }, waypoints: [] },
      obstacles: [front],
      raw: scenarioRaw({
        realisticPerceptionConfig: {
          enabled: false,
          detectionRange: { enabled: true, rangeMin: 0, rangeMax: 1, fovAngle: 1 },
        },
      }),
    });

    const posed = sampleScenarioAt(doc, 0);
    expect(posed.obstacles[0]!.detected).toBeUndefined();
    expect(posed.obstacles[0]!.perceptionId).toBeUndefined();
    expect(posed.perception).toBeUndefined();
  });

  it('applies perception on the simulation path as well', () => {
    const ob = obstacle({
      uid: 'mover',
      name: 'mover',
      initialSpeed: 10,
      trajectory: [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
      ],
      events: [
        speedEvent(
          'ev-ramp',
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 1 },
          { targetSpeed: 20, dynamicsDimension: 'time', dynamicsValue: 1 },
        ),
      ],
    });
    const doc = baseDoc({
      meta: { id: 'perception-sim', tags: [], simulatorTime: 10 },
      ego: { start: { x: 0, y: 0, h: 0 }, end: { x: 0, y: 0 }, waypoints: [] },
      obstacles: [ob],
      raw: scenarioRaw({
        realisticPerceptionConfig: {
          enabled: true,
          detectionRange: { enabled: true, rangeMin: 0, rangeMax: 5, fovAngle: 180 },
        },
      }),
    });

    expect(sampleScenarioAt(doc, 0).obstacles[0]!.detected).toBeUndefined();
    expect(sampleScenarioAt(doc, 1).obstacles[0]!.detected).toBe(false);
  });

  it('starts a DISTANCE traffic light when the IDM ego reaches its range', () => {
    const lanes = laneNetwork(
      lanePath(
        'lane-0',
        [
          { x: 0, y: 0 },
          { x: 100, y: 0 },
        ],
        { speedLimit: 10 },
      ),
    );
    const tl = trafficLight({
      uid: 'tl-sim',
      location: { x: 50, y: 0 },
      triggerType: 'DISTANCE',
      triggerValue: 5,
      initialColor: 'RED',
      stateGroup: [{ color: 'GREEN', keepTime: 20 }],
    });
    const doc = baseDoc({
      meta: { id: 'tl-sim', tags: [], simulatorTime: 20 },
      ego: { start: { x: 0, y: 0 }, end: { x: 100, y: 0 }, waypoints: [] },
      trafficLights: [tl],
    });

    expect(sampleScenarioAt(doc, 5, { lanes }).trafficLights[0]!.color).toBe('RED');
    expect(sampleScenarioAt(doc, 12, { lanes }).trafficLights[0]!.color).toBe('GREEN');
  });

  it('marks traffic lights beyond detectDistance as undetected', () => {
    const near = trafficLight({ uid: 'tl-near', location: { x: 10, y: 0 } });
    const far = trafficLight({ uid: 'tl-far', location: { x: 30, y: 0 } });
    const doc = baseDoc({
      meta: { id: 'detect-distance', tags: [], simulatorTime: 10 },
      ego: { start: { x: 0, y: 0, h: 0 }, end: { x: 0, y: 0 }, waypoints: [] },
      trafficLights: [near, far],
      raw: scenarioRaw({ detectDistance: 20 }),
    });

    const posed = sampleScenarioAt(doc, 0);
    expect(posed.trafficLights[0]).toMatchObject({ uid: 'tl-near', color: 'RED', blink: false });
    expect(posed.trafficLights[0]!.detected).toBeUndefined();
    expect(posed.trafficLights[1]!.detected).toBe(false);
  });
});
