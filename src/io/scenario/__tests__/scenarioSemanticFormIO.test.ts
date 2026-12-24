import { describe, expect, it } from 'vitest';
import { makeProjection } from '@/io/proto/projection';
import type { ScenarioDoc, ScenarioObstacle } from '@/types/scenario';
import { makeBlankScenario, makeObstacle } from '../factory';
import { parseScenario } from '../parse';
import { reprojectScenarioDoc } from '../reprojectScenario';
import { serializeScenario } from '../serialize';
import { validateApolloScenarioFile } from '../schema';

function scenarioOf(raw: Record<string, unknown>): Record<string, unknown> {
  return asRecord(raw.scenario);
}

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('expected record');
  }
  return value as Record<string, unknown>;
}

function blockingDiagnostics(raw: Record<string, unknown>) {
  return validateApolloScenarioFile(raw).filter(
    (d) => d.severity === 'error' || d.code === 'unknown-key',
  );
}

function openObstacleRawWithTrajectory(vertices: unknown[]): Record<string, unknown> {
  const raw = makeBlankScenario('openscenario').raw;
  const scenario = scenarioOf(raw);
  scenario.entities = {
    scenarioObjects: [
      {
        name: 'NPC_1',
        id: 1,
        entityObject: {
          vehicle: {
            vehicleCategory: 'car',
            boundingBox: { dimensions: { length: 4.5, width: 2, height: 1.5 } },
          },
        },
      },
    ],
  };
  const storyboard = asRecord(scenario.storyboard);
  const init = asRecord(storyboard.init);
  const actions = asRecord(init.actions);
  actions.privates = [
    {
      entityRef: { entityRef: 'NPC_1' },
      privateActions: [
        { teleportAction: { position: { worldPosition: { x: 0, y: 0, h: 0 } } } },
        {
          longitudinalAction: {
            speedAction: {
              speedActionDynamics: {
                dynamicsDimension: 'distance',
                dynamicsShape: 'linear',
                value: 0,
              },
              speedActionTarget: { absoluteTargetSpeed: { value: 0 } },
            },
          },
        },
        {
          routingAction: {
            followTrajectoryAction: {
              trajectoryRef: {
                trajectory: { shape: { polyline: { vertices } } },
              },
            },
          },
        },
      ],
    },
  ];
  return raw;
}

function classicRawWithAgent(agent: Record<string, unknown>): Record<string, unknown> {
  const raw = makeBlankScenario('classic').raw;
  scenarioOf(raw).agent = [agent];
  return raw;
}

describe('ScenarioTrafficLight semantic fields (parse/serialize)', () => {
  it('parses and serializes location.z, initialKeepTime, initialBlink, and phase blink in OpenSCENARIO', () => {
    const raw = makeBlankScenario('openscenario').raw;
    const scenario = scenarioOf(raw);
    const rn = asRecord(scenario.roadNetwork);
    rn.trafficLights = [
      {
        id: 'Signal_1',
        location: { x: 10, y: 20, z: 3.5 },
        triggerType: 'DISTANCE',
        triggerValue: 40,
        initialState: { color: 'GREEN', keepTime: 5.5, blink: true },
        stateGroup: [
          { color: 'RED', keepTime: 12, blink: true },
          { color: 'YELLOW', blink: false },
        ],
      },
    ];

    const doc = parseScenario(raw);
    const light = doc.trafficLights[0]!;
    expect(light.location).toMatchObject({ x: 10, y: 20, z: 3.5 });
    expect(light.initialKeepTime).toBe(5.5);
    expect(light.initialBlink).toBe(true);
    expect(light.stateGroup[0]).toEqual({ color: 'RED', keepTime: 12, blink: true });
    expect(light.stateGroup[1]).toEqual({ color: 'YELLOW', blink: false });

    light.location = { ...light.location, z: 7.25 };
    light.initialKeepTime = 8;
    light.initialBlink = false;
    light.stateGroup[0] = { ...light.stateGroup[0]!, blink: false };
    light.stateGroup[1] = { ...light.stateGroup[1]!, keepTime: 2.5, blink: true };

    const out = serializeScenario(doc);
    const serializedLights = asRecord(scenarioOf(out).roadNetwork).trafficLights as Array<
      Record<string, unknown>
    >;
    const outLight = serializedLights[0]!;
    expect(outLight.location).toMatchObject({ x: 10, y: 20, z: 7.25 });
    expect(outLight.initialState).toMatchObject({ color: 'GREEN', keepTime: 8, blink: false });
    expect(outLight.stateGroup).toEqual([
      { color: 'RED', keepTime: 12, blink: false },
      { color: 'YELLOW', keepTime: 2.5, blink: true },
    ]);
    expect(blockingDiagnostics(out)).toEqual([]);
  });

  it('parses and serializes location.z, initialKeepTime, initialBlink, and phase blink in classic', () => {
    const raw = makeBlankScenario('classic').raw;
    scenarioOf(raw).trafficLights = [
      {
        id: 'ClassicSignal',
        location: { x: 1, y: 2, z: 3 },
        triggerType: 'TIME',
        triggerValue: 15,
        initialState: { color: 'RED', keepTime: 4, blink: true },
        stateGroup: [{ color: 'GREEN', keepTime: 9, blink: false }],
      },
    ];

    const doc = parseScenario(raw);
    const light = doc.trafficLights[0]!;
    expect(light.location).toMatchObject({ x: 1, y: 2, z: 3 });
    expect(light.initialKeepTime).toBe(4);
    expect(light.initialBlink).toBe(true);
    expect(light.stateGroup[0]).toEqual({ color: 'GREEN', keepTime: 9, blink: false });

    light.location = { ...light.location, z: 6 };
    light.initialKeepTime = 6.5;
    light.initialBlink = false;
    light.stateGroup[0] = { color: 'GREEN', keepTime: 11, blink: true };

    const out = serializeScenario(doc);
    const outLight = (scenarioOf(out).trafficLights as Array<Record<string, unknown>>)[0]!;
    expect(outLight.location).toMatchObject({ x: 1, y: 2, z: 6 });
    expect(outLight.initialState).toMatchObject({ color: 'RED', keepTime: 6.5, blink: false });
    expect(outLight.stateGroup).toEqual([{ color: 'GREEN', keepTime: 11, blink: true }]);
    expect(blockingDiagnostics(out)).toEqual([]);
  });
});

describe('TrajectoryVertex v/z/h and classic speed/h preservation', () => {
  it('preserves OpenSCENARIO vertex z/h/v through same-count edits, count growth, and count shrink', () => {
    const raw = openObstacleRawWithTrajectory([
      { position: { worldPosition: { x: 1, y: 2, z: 3, h: 0.4, v: 5 } } },
      { position: { worldPosition: { x: 4, y: 5, z: 6, h: 0.7, v: 8 } } },
    ]);
    const doc = parseScenario(raw);
    const obstacle = doc.obstacles[0]!;
    expect(obstacle.trajectory).toEqual([
      { x: 1, y: 2, z: 3, h: 0.4, v: 5 },
      { x: 4, y: 5, z: 6, h: 0.7, v: 8 },
    ]);

    obstacle.trajectory[1] = { ...obstacle.trajectory[1]!, x: 40, y: 50 };
    let vertices = trajectoryVertices(serializeScenario(doc));
    expect(vertices).toHaveLength(2);
    expect(asRecord(asRecord(asRecord(vertices[1]).position).worldPosition)).toMatchObject({
      x: 40,
      y: 50,
      z: 6,
      h: 0.7,
      v: 8,
    });

    // Model fields left undefined during a same-count position edit must not erase raw z/v.
    const sparseDoc = parseScenario(raw);
    sparseDoc.obstacles[0]!.trajectory[0] = { x: 11, y: 12 };
    vertices = trajectoryVertices(serializeScenario(sparseDoc));
    expect(asRecord(asRecord(asRecord(vertices[0]).position).worldPosition)).toMatchObject({
      x: 11,
      y: 12,
      z: 3,
      v: 5,
    });

    const grown = parseScenario(raw);
    grown.obstacles[0]!.trajectory[0] = { ...grown.obstacles[0]!.trajectory[0]!, x: 1.5 };
    grown.obstacles[0]!.trajectory.push({ x: 9, y: 10, z: 11, h: 1.2, v: 3 });
    vertices = trajectoryVertices(serializeScenario(grown));
    expect(vertices).toHaveLength(3);
    expect(asRecord(asRecord(asRecord(vertices[0]).position).worldPosition)).toMatchObject({
      z: 3,
      h: 0.4,
      v: 5,
    });
    expect(asRecord(asRecord(asRecord(vertices[2]).position).worldPosition)).toMatchObject({
      x: 9,
      y: 10,
      z: 11,
      h: 1.2,
      v: 3,
    });

    const shrunk = parseScenario(raw);
    shrunk.obstacles[0]!.trajectory = [{ x: 2, y: 3, z: 4, h: 0.1, v: 2 }];
    vertices = trajectoryVertices(serializeScenario(shrunk));
    expect(vertices).toHaveLength(1);
    expect(asRecord(asRecord(asRecord(vertices[0]).position).worldPosition)).toMatchObject({
      x: 2,
      y: 3,
      z: 4,
      h: 0.1,
      v: 2,
    });
  });

  it('preserves classic trackedPoint speed and heading through same-count edits and count changes', () => {
    const raw = classicRawWithAgent({
      id: 7,
      width: 2,
      length: 4.5,
      height: 1.5,
      type: 'VEHICLE',
      motiontype: 'TRACKED',
      startPosition: { x: 0, y: 0, heading: 0, speed: 0 },
      trackedPoint: [
        { x: 1, y: 2, heading: 0.4, speed: 5 },
        { x: 4, y: 5, speed: 8 },
      ],
    });
    const doc = parseScenario(raw);
    const obstacle = doc.obstacles[0]!;
    expect(obstacle.trajectory).toEqual([
      { x: 1, y: 2, h: 0.4, speed: 5 },
      { x: 4, y: 5, speed: 8 },
    ]);

    obstacle.trajectory[0] = { ...obstacle.trajectory[0]!, x: 1.5 };
    let tracked = trackedPoints(serializeScenario(doc));
    expect(tracked[0]).toMatchObject({ x: 1.5, y: 2, heading: 0.4, speed: 5 });

    const grown = parseScenario(raw);
    grown.obstacles[0]!.trajectory.push({ x: 9, y: 10, h: 1.2, speed: 3 });
    tracked = trackedPoints(serializeScenario(grown));
    expect(tracked).toHaveLength(3);
    expect(tracked[0]).toMatchObject({ x: 1, y: 2, heading: 0.4, speed: 5 });
    expect(tracked[2]).toMatchObject({ x: 9, y: 10, heading: 1.2, speed: 3 });

    const shrunk = parseScenario(raw);
    shrunk.obstacles[0]!.trajectory = [{ x: 2, y: 3, h: 0.1, speed: 2 }];
    tracked = trackedPoints(serializeScenario(shrunk));
    expect(tracked).toEqual([{ x: 2, y: 3, heading: 0.1, speed: 2 }]);
  });
});

function trajectoryVertices(raw: Record<string, unknown>): unknown[] {
  const storyboard = asRecord(scenarioOf(raw).storyboard);
  const init = asRecord(storyboard.init);
  const actions = asRecord(init.actions);
  const privates = actions.privates as Array<Record<string, unknown>>;
  const privateActions = privates[0]!.privateActions as Array<Record<string, unknown>>;
  const routing = privateActions.find((a) => a.routingAction)!.routingAction as Record<
    string,
    unknown
  >;
  const fta = asRecord(routing.followTrajectoryAction);
  const tr = asRecord(fta.trajectoryRef);
  const trajectory = asRecord(tr.trajectory);
  const shape = asRecord(trajectory.shape);
  const polyline = asRecord(shape.polyline);
  return polyline.vertices as unknown[];
}

function trackedPoints(raw: Record<string, unknown>): Array<Record<string, unknown>> {
  const agents = scenarioOf(raw).agent as Array<Record<string, unknown>>;
  return agents[0]!.trackedPoint as Array<Record<string, unknown>>;
}

describe('classic ego routingRequest.waypoint parse/serialize/reproject', () => {
  function classicWithWaypoints(): Record<string, unknown> {
    const raw = makeBlankScenario('classic').raw;
    scenarioOf(raw).routingRequest = {
      waypoint: [
        { id: 'lane_a', s: 12.5, pose: { x: 10, y: 20, z: 3 } },
        { pose: { x: 30, y: 40 } },
      ],
    };
    return raw;
  }

  it('parses waypoint poses and patches same-count edits while preserving raw lane extras', () => {
    const doc = parseScenario(classicWithWaypoints());
    expect(doc.format).toBe('classic');
    expect(doc.ego.waypoints).toHaveLength(2);
    expect(doc.ego.waypoints[0]).toMatchObject({ x: 10, y: 20, z: 3 });
    expect(doc.ego.waypoints[1]).toMatchObject({ x: 30, y: 40 });

    doc.ego.waypoints[0] = { ...doc.ego.waypoints[0]!, x: 11, y: 21 };
    let waypoints = classicWaypoints(serializeScenario(doc));
    expect(waypoints[0]).toMatchObject({
      id: 'lane_a',
      s: 12.5,
      pose: { x: 11, y: 21, z: 3 },
    });

    doc.ego.waypoints.push({ x: 50, y: 60 });
    waypoints = classicWaypoints(serializeScenario(doc));
    expect(waypoints).toHaveLength(3);
    expect(waypoints[2]).toEqual({ pose: { x: 50, y: 60 } });

    doc.ego.waypoints = [{ x: 11, y: 21 }];
    waypoints = classicWaypoints(serializeScenario(doc));
    expect(waypoints).toHaveLength(1);
    expect(waypoints[0]).toMatchObject({ id: 'lane_a', s: 12.5, pose: { x: 11, y: 21 } });
  });

  it('does not create routingRequest when the model has no waypoints and raw has none', () => {
    const raw = makeBlankScenario('classic').raw;
    const doc = parseScenario(raw);
    expect(doc.ego.waypoints).toEqual([]);
    const out = serializeScenario(doc);
    expect(scenarioOf(out)).not.toHaveProperty('routingRequest');
    expect(blockingDiagnostics(out)).toEqual([]);
  });

  it('reprojects classic waypoint poses while preserving lane extras and z', () => {
    const from = makeProjection('+proj=utm +zone=50 +datum=WGS84 +units=m +no_defs');
    const to = makeProjection('+proj=utm +zone=51 +datum=WGS84 +units=m +no_defs');
    const doc = parseScenario(classicWithWaypoints());
    const original = doc.ego.waypoints[0]!;
    const expected = to.fromLonLat(from.toLonLat({ x: original.x, y: original.y }));
    expect(Math.abs(expected.x - original.x)).toBeGreaterThan(1);

    expect(reprojectScenarioDoc(doc, from, to)).toBe(true);
    expect(doc.ego.waypoints[0]!.x).toBeCloseTo(expected.x, 4);
    expect(doc.ego.waypoints[0]!.y).toBeCloseTo(expected.y, 4);
    expect(doc.ego.waypoints[0]!.z).toBe(3);

    const waypoints = classicWaypoints(serializeScenario(doc));
    expect(waypoints[0]).toMatchObject({
      id: 'lane_a',
      s: 12.5,
      pose: { x: expected.x, y: expected.y, z: 3 },
    });
  });
});

function classicWaypoints(raw: Record<string, unknown>): Array<Record<string, unknown>> {
  const routing = asRecord(scenarioOf(raw).routingRequest);
  return routing.waypoint as Array<Record<string, unknown>>;
}

describe('classic new agent schema validity and blank defaults', () => {
  it('gives blank classic documents deselectDefaultMetric and schema-clean new agents', () => {
    const doc = makeBlankScenario('classic');
    expect(scenarioOf(doc.raw).deselectDefaultMetric).toEqual(['Checkpoint']);
    expect(blockingDiagnostics(doc.raw)).toEqual([]);

    const kinds = ['vehicle', 'pedestrian', 'staticObstacle', 'bicycle', 'unknown'] as const;
    doc.obstacles = kinds.map((kind, index) =>
      makeObstacle(kind, { x: 10 + index, y: 20 + index, h: 0.25 }, index + 1),
    );

    const out = serializeScenario(doc);
    expect(blockingDiagnostics(out)).toEqual([]);
    const agents = scenarioOf(out).agent as Array<Record<string, unknown>>;
    expect(agents).toHaveLength(kinds.length);
    for (const agent of agents) {
      expect(agent).not.toHaveProperty('startVelocity');
      expect(agent).not.toHaveProperty('triggerType');
    }
  });

  it('serializes classic TIME/DISTANCE triggers and removes triggerType when changed back to NA', () => {
    const doc: ScenarioDoc = makeBlankScenario('classic');
    doc.obstacles = [makeObstacle('vehicle', { x: 5, y: 6, h: 0 }, 1)];
    let raw = serializeScenario(doc);
    let parsed = parseScenario(raw);

    parsed.obstacles[0]!.triggerType = 'DISTANCE';
    parsed.obstacles[0]!.triggerValue = 25;
    raw = serializeScenario(parsed);
    let agent = (scenarioOf(raw).agent as Array<Record<string, unknown>>)[0]!;
    expect(agent.triggerType).toBe('DISTANCE');
    expect(agent.startDistance).toBe(25);
    expect(blockingDiagnostics(raw)).toEqual([]);

    parsed = parseScenario(raw);
    parsed.obstacles[0]!.triggerType = 'TIME';
    parsed.obstacles[0]!.triggerValue = 12;
    raw = serializeScenario(parsed);
    agent = (scenarioOf(raw).agent as Array<Record<string, unknown>>)[0]!;
    expect(agent.triggerType).toBe('TIME');
    expect(blockingDiagnostics(raw)).toEqual([]);

    parsed = parseScenario(raw);
    parsed.obstacles[0]!.triggerType = 'NA';
    delete parsed.obstacles[0]!.triggerValue;
    raw = serializeScenario(parsed);
    agent = (scenarioOf(raw).agent as Array<Record<string, unknown>>)[0]!;
    expect(agent).not.toHaveProperty('triggerType');
    expect(agent).not.toHaveProperty('startDistance');
    expect(blockingDiagnostics(raw)).toEqual([]);
  });
});

describe('new event authoring serializes to schema-clean OpenSCENARIO', () => {
  it('validates distance, relativeDistance, laneChange, and multi-action events', () => {
    const doc = makeBlankScenario('openscenario');
    const base = makeObstacle('vehicle', { x: 10, y: 20, h: 0.5 }, 1);
    const obstacle: ScenarioObstacle = {
      ...base,
      name: 'NPC_1',
      moving: true,
      trajectory: [
        { x: 10, y: 20, h: 0.5 },
        { x: 30, y: 20, h: 0 },
      ],
      events: [
        {
          uid: 'evt-distance',
          name: 'stop-at-distance',
          ref: null,
          trigger: {
            kind: 'distance',
            rule: 'lessOrEqual',
            value: 15,
            position: { x: 25, y: 20 },
            relativeDistanceType: 'euclidianDistance',
          },
          action: {
            kind: 'speed',
            targetSpeed: 0,
            dynamicsShape: 'linear',
            dynamicsDimension: 'time',
            dynamicsValue: 1,
          },
        },
        {
          uid: 'evt-relative',
          name: 'lane-change-relative',
          ref: null,
          trigger: {
            kind: 'relativeDistance',
            rule: 'lessOrEqual',
            value: 5,
            targetRef: 'Ego',
            relativeDistanceType: 'longitudinal',
          },
          action: {
            kind: 'laneChange',
            relativeTargetLane: 1,
            targetRef: 'Ego',
            dynamicsDimension: 'distance',
            dynamicsValue: 4,
          },
        },
        {
          uid: 'evt-multi',
          name: 'multi-action',
          ref: null,
          trigger: { kind: 'simulationTime', rule: 'greaterOrEqual', value: 3 },
          action: {
            kind: 'speed',
            targetSpeed: 2,
            dynamicsShape: 'linear',
            dynamicsDimension: 'time',
            dynamicsValue: 1,
          },
          actions: [
            {
              kind: 'speed',
              targetSpeed: 2,
              dynamicsShape: 'linear',
              dynamicsDimension: 'time',
              dynamicsValue: 1,
            },
            {
              kind: 'laneChange',
              relativeTargetLane: -1,
              targetRef: 'Ego',
              dynamicsDimension: 'distance',
              dynamicsValue: 3,
            },
          ],
        },
      ],
    };
    doc.obstacles = [obstacle];

    const out = serializeScenario(doc);
    expect(blockingDiagnostics(out)).toEqual([]);

    const events = openRawEvents(out);
    expect(events).toHaveLength(3);
    expect(events[0]!.name).toBe('stop-at-distance');
    expect(events[1]!.name).toBe('lane-change-relative');
    expect(events[2]!.name).toBe('multi-action');
    expect(Array.isArray(events[2]!.actions)).toBe(true);
    expect(events[2]!.actions).toHaveLength(2);
  });
});

function openRawEvents(raw: Record<string, unknown>): Array<Record<string, unknown>> {
  const storyboard = asRecord(scenarioOf(raw).storyboard);
  const stories = storyboard.stories as Array<Record<string, unknown>>;
  const acts = stories[0]!.acts as Array<Record<string, unknown>>;
  const maneuverGroups = acts[0]!.maneuverGroups as Array<Record<string, unknown>>;
  const maneuvers = maneuverGroups[0]!.maneuvers as Array<Record<string, unknown>>;
  return maneuvers[0]!.events as Array<Record<string, unknown>>;
}
