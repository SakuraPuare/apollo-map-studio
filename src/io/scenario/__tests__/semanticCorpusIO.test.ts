import { describe, expect, it } from 'vitest';
import type { Projection } from '@/io/proto/projection';
import { parseScenario } from '../parse';
import { serializeScenario } from '../serialize';
import { reprojectScenarioDoc } from '../reprojectScenario';
import { makeBlankScenario, makeObstacle, makeTrafficLight, nextApolloId } from '../factory';
import { validateApolloScenarioFile } from '../schema';
import { isRecord } from '../detect';

function identityProjection(name: string, dx = 0): Projection {
  return {
    projString: name,
    toLonLat: (p) => ({ x: p.x, y: p.y }),
    toLonLatInto: () => {},
    fromLonLat: (p) => ({ x: p.x + dx, y: p.y }),
  };
}

function at(value: unknown, ...keys: Array<string | number>): unknown {
  let cur = value;
  for (const key of keys) {
    if (typeof key === 'number') cur = Array.isArray(cur) ? cur[key] : undefined;
    else cur = isRecord(cur) ? cur[key] : undefined;
  }
  return cur;
}

function trajectoryWorldPositions(out: unknown): unknown[] {
  const vertices = at(
    out,
    'scenario',
    'storyboard',
    'init',
    'actions',
    'privates',
    0,
    'privateActions',
    1,
    'routingAction',
    'followTrajectoryAction',
    'trajectoryRef',
    'trajectory',
    'shape',
    'polyline',
    'vertices',
  );
  expect(Array.isArray(vertices)).toBe(true);
  return (vertices as unknown[]).map((v) => at(v, 'position', 'worldPosition'));
}

function blockingDiagnostics(out: unknown) {
  return validateApolloScenarioFile(out).filter(
    (d) => d.severity === 'error' || d.code === 'unknown-key',
  );
}

function classicRaw(extra: Record<string, unknown> = {}) {
  return {
    id: 'classic-semantic-io',
    mapId: 'map',
    tags: [],
    scenario: {
      start: { x: 0, y: 0, heading: 0 },
      end: { x: 100, y: 0 },
      mapDir: 'modules/map/data/classic',
      agent: [],
      ...extra,
    },
  };
}

describe('classic ego waypoints', () => {
  it('parses routingRequest waypoints and preserves extra keys on round-trip and edits', () => {
    const raw = classicRaw({
      routingRequest: {
        waypoint: [
          { id: 'lane-a', s: 12, pose: { x: 1, y: 2, h: 0.5, z: 3, custom: 'keep' }, tag: 1 },
          { id: 'lane-b', s: 34, pose: { x: 4, y: 5 } },
        ],
      },
    });
    const doc = parseScenario(raw);
    expect(doc.format).toBe('classic');
    expect(doc.ego.waypoints).toMatchObject([
      { x: 1, y: 2, h: 0.5, z: 3 },
      { x: 4, y: 5 },
    ]);
    expect(serializeScenario(doc)).toEqual(raw);

    doc.ego.waypoints[0] = { x: 11, y: 12, h: 0.7, z: 3 };
    const out = serializeScenario(doc);
    expect(at(out, 'scenario', 'routingRequest', 'waypoint', 0)).toMatchObject({
      id: 'lane-a',
      s: 12,
      tag: 1,
      pose: { x: 11, y: 12, h: 0.7, z: 3, custom: 'keep' },
    });
  });

  it('grows, shrinks, and creates routingRequest without creating it for empty waypoints', () => {
    const noRr = parseScenario(classicRaw());
    expect(at(serializeScenario(noRr), 'scenario', 'routingRequest')).toBeUndefined();

    noRr.ego.waypoints = [{ x: 7, y: 8 }];
    expect(at(serializeScenario(noRr), 'scenario', 'routingRequest')).toEqual({
      waypoint: [{ pose: { x: 7, y: 8 } }],
    });

    const doc = parseScenario({
      ...classicRaw({
        routingRequest: {
          waypoint: [
            { id: 'a', s: 1, pose: { x: 1, y: 2 } },
            { id: 'b', s: 2, pose: { x: 3, y: 4 } },
          ],
        },
      }),
    });
    doc.ego.waypoints = [
      { x: 9, y: 10 },
      { x: 11, y: 12 },
      { x: 13, y: 14 },
    ];
    expect(at(serializeScenario(doc), 'scenario', 'routingRequest', 'waypoint')).toEqual([
      { id: 'a', s: 1, pose: { x: 9, y: 10 } },
      { id: 'b', s: 2, pose: { x: 11, y: 12 } },
      { pose: { x: 13, y: 14 } },
    ]);

    doc.ego.waypoints = [{ x: 21, y: 22 }];
    expect(at(serializeScenario(doc), 'scenario', 'routingRequest', 'waypoint')).toEqual([
      { id: 'a', s: 1, pose: { x: 21, y: 22 } },
    ]);
  });

  it('reprojects classic routingRequest waypoint poses', () => {
    const doc = parseScenario(
      classicRaw({
        routingRequest: {
          waypoint: [
            { id: 'a', s: 1, pose: { x: 10, y: 20, z: 5, h: 0.3 } },
            { id: 'b', s: 2, pose: { x: 30, y: 40 } },
          ],
        },
      }),
    );
    reprojectScenarioDoc(doc, identityProjection('from'), identityProjection('to', 100));
    expect(doc.ego.waypoints.map((p) => [p.x, p.y])).toEqual([
      [110, 20],
      [130, 40],
    ]);
    expect(at(serializeScenario(doc), 'scenario', 'routingRequest', 'waypoint')).toEqual([
      { id: 'a', s: 1, pose: { x: 110, y: 20, z: 5, h: 0.3 } },
      { id: 'b', s: 2, pose: { x: 130, y: 40 } },
    ]);
  });
});

describe('openscenario trajectory z/h/v', () => {
  function trajectoryFixture() {
    return {
      id: 'traj-fixture',
      scenario: {
        roadNetwork: { logicFile: { filepath: 'm' } },
        entities: {
          scenarioObjects: [
            {
              name: 'NPC',
              id: 1,
              entityObject: {
                vehicle: {
                  vehicleCategory: 'car',
                  boundingBox: { dimensions: { length: 4, width: 2, height: 1.5 } },
                },
              },
            },
          ],
        },
        storyboard: {
          init: {
            actions: {
              privates: [
                {
                  entityRef: { entityRef: 'NPC' },
                  privateActions: [
                    {
                      teleportAction: { position: { worldPosition: { x: 1, y: 2, z: 5 } } },
                    },
                    {
                      routingAction: {
                        followTrajectoryAction: {
                          trajectoryRef: {
                            trajectory: {
                              shape: {
                                polyline: {
                                  vertices: [
                                    {
                                      position: {
                                        worldPosition: { x: 1, y: 2, z: 5, h: 0.1, v: 3 },
                                      },
                                    },
                                    { position: { worldPosition: { x: 4, y: 5, h: 0.2, v: 4 } } },
                                  ],
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  ],
                },
              ],
            },
          },
          stories: [],
        },
        autoCarInfo: { start: { x: 0, y: 0 }, end: { x: 0, y: 0 } },
      },
    };
  }

  it('parses z/h/v from vertices and preserves raw optional vertex fields on same-count edits', () => {
    const doc = parseScenario(trajectoryFixture());
    expect(doc.obstacles[0]!.trajectory).toMatchObject([
      { x: 1, y: 2, z: 5, h: 0.1, v: 3 },
      { x: 4, y: 5, h: 0.2, v: 4 },
    ]);
    expect(doc.obstacles[0]!.position).toMatchObject({ x: 1, y: 2, z: 5 });

    doc.obstacles[0]!.trajectory = [
      { x: 11, y: 12 },
      { x: 14, y: 15, h: 0.9 },
    ];
    expect(trajectoryWorldPositions(serializeScenario(doc))).toEqual([
      { x: 11, y: 12, z: 5, h: 0.1, v: 3 },
      { x: 14, y: 15, h: 0.9, v: 4 },
    ]);
  });

  it('keeps model z/h/v when vertex count changes and preserves raw v on whole-trajectory replacement', () => {
    const doc = parseScenario(trajectoryFixture());
    doc.obstacles[0]!.trajectory = [
      { x: 1, y: 2, z: 8, h: 0.4, v: 7 },
      { x: 2, y: 3, v: 9 },
      { x: 3, y: 4 },
    ];
    expect(trajectoryWorldPositions(serializeScenario(doc))).toEqual([
      { x: 1, y: 2, z: 8, h: 0.4, v: 7 },
      { x: 2, y: 3, v: 9 },
      { x: 3, y: 4 },
    ]);

    // Newly drawn trajectories carry only x/y; overlapping raw vertices keep their v/z.
    doc.obstacles[0]!.trajectory = [
      { x: 21, y: 22 },
      { x: 23, y: 24 },
      { x: 25, y: 26 },
    ];
    const replaced = trajectoryWorldPositions(serializeScenario(doc));
    expect(replaced[0]).toMatchObject({ x: 21, y: 22, z: 5, v: 3 });
    expect(replaced[1]).toMatchObject({ x: 23, y: 24, v: 4 });
    expect(replaced[2]).toEqual({ x: 25, y: 26 });
  });
});

describe('classic trackedPoint heading', () => {
  it('parses and serializes trackedPoint heading on same-count edits and rebuilds', () => {
    const raw = classicRaw({
      agent: [
        {
          id: 3,
          type: 'VEHICLE',
          width: 2,
          length: 4,
          height: 1.5,
          motiontype: 'TRACKED',
          startPosition: { x: 0, y: 0, speed: 2 },
          trackedPoint: [
            { x: 1, y: 2, heading: 0.5, speed: 2 },
            { x: 3, y: 4 },
          ],
        },
      ],
    });
    const doc = parseScenario(raw);
    expect(doc.obstacles[0]!.trajectory).toMatchObject([
      { x: 1, y: 2, h: 0.5, speed: 2 },
      { x: 3, y: 4 },
    ]);
    expect(serializeScenario(doc)).toEqual(raw);

    doc.obstacles[0]!.trajectory[0] = { x: 10, y: 20 };
    const sameCount = serializeScenario(doc);
    expect(at(sameCount, 'scenario', 'agent', 0, 'trackedPoint', 0)).toEqual({
      x: 10,
      y: 20,
      heading: 0.5,
      speed: 2,
    });

    doc.obstacles[0]!.trajectory = [
      { x: 1, y: 2, h: 0.6, speed: 3 },
      { x: 3, y: 4, h: 0.7 },
      { x: 5, y: 6 },
    ];
    const rebuilt = serializeScenario(doc);
    expect(at(rebuilt, 'scenario', 'agent', 0, 'trackedPoint')).toEqual([
      { x: 1, y: 2, heading: 0.6, speed: 3 },
      { x: 3, y: 4, heading: 0.7 },
      { x: 5, y: 6 },
    ]);
    expect(blockingDiagnostics(rebuilt)).toEqual([]);
  });
});

describe('traffic light location z and initial keepTime', () => {
  it('parses and patches z + keepTime on existing traffic lights', () => {
    const raw = {
      id: 'tl-io',
      scenario: {
        roadNetwork: {
          logicFile: { filepath: 'm' },
          trafficLights: [
            {
              id: 'TL_1',
              location: { x: 1, y: 2, z: 3 },
              triggerType: 'DISTANCE',
              triggerValue: 10,
              initialState: { color: 'GREEN', blink: false, keepTime: 7 },
              stateGroup: [{ color: 'GREEN', keepTime: 20 }],
            },
          ],
        },
        entities: { scenarioObjects: [] },
        storyboard: { init: { actions: { privates: [] } }, stories: [] },
        autoCarInfo: { start: { x: 0, y: 0 }, end: { x: 0, y: 0 } },
      },
    };
    const doc = parseScenario(raw);
    const tl = doc.trafficLights[0]!;
    expect(tl.location.z).toBe(3);
    expect(tl.initialKeepTime).toBe(7);
    expect(serializeScenario(doc)).toEqual(raw);

    tl.location = { x: 5, y: 6, z: 8 };
    tl.initialKeepTime = 9;
    tl.initialColor = 'RED';
    const out = serializeScenario(doc);
    expect(at(out, 'scenario', 'roadNetwork', 'trafficLights', 0, 'location')).toEqual({
      x: 5,
      y: 6,
      z: 8,
    });
    expect(at(out, 'scenario', 'roadNetwork', 'trafficLights', 0, 'initialState')).toMatchObject({
      color: 'RED',
      keepTime: 9,
    });

    // Serialization is always based on doc.raw; clearing model z preserves the raw value.
    tl.location = { x: 7, y: 8 };
    expect(
      at(serializeScenario(doc), 'scenario', 'roadNetwork', 'trafficLights', 0, 'location'),
    ).toEqual({ x: 7, y: 8, z: 3 });
  });

  it('builds z + initialKeepTime for newly appended traffic lights', () => {
    const doc = makeBlankScenario('openscenario', { mapDir: 'm' });
    const tl = makeTrafficLight({ x: 10, y: 20, z: 4 }, 'TL_NEW');
    tl.initialKeepTime = 12;
    doc.trafficLights.push(tl);
    expect(at(serializeScenario(doc), 'scenario', 'roadNetwork', 'trafficLights', 0)).toMatchObject(
      {
        id: 'TL_NEW',
        location: { x: 10, y: 20, z: 4 },
        initialState: { color: 'GREEN', keepTime: 12 },
      },
    );
  });
});

describe('openscenario multi-action events', () => {
  it('prunes a removed second action when the model collapses to one action', () => {
    const speedAction = (value: number) => ({
      longitudinalAction: {
        speedAction: {
          speedActionDynamics: { dynamicsDimension: 'time', dynamicsShape: 'linear', value: 1 },
          speedActionTarget: { absoluteTargetSpeed: { value } },
        },
      },
    });
    const doc = parseScenario({
      id: 'event-action-shrink',
      scenario: {
        entities: {
          scenarioObjects: [
            {
              name: 'NPC',
              id: 1,
              entityObject: {
                vehicle: {
                  vehicleCategory: 'car',
                  boundingBox: { dimensions: { length: 4, width: 2, height: 1.5 } },
                },
              },
            },
          ],
        },
        storyboard: {
          init: { actions: { privates: [] } },
          stories: [
            {
              acts: [
                {
                  maneuverGroups: [
                    {
                      actors: { entityRefs: [{ entityRef: 'NPC' }] },
                      maneuvers: [
                        {
                          events: [
                            {
                              name: 'two-actions',
                              actions: [
                                { name: 'a1', privateAction: speedAction(5) },
                                { name: 'a2', privateAction: speedAction(8) },
                              ],
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        autoCarInfo: { start: { x: 0, y: 0 }, end: { x: 0, y: 0 } },
      },
    });
    const event = doc.obstacles[0]!.events[0]!;
    expect(event.actions).toHaveLength(2);

    event.action = event.actions![0]!;
    delete event.actions;
    const out = serializeScenario(doc);
    expect(
      at(
        out,
        'scenario',
        'storyboard',
        'stories',
        0,
        'acts',
        0,
        'maneuverGroups',
        0,
        'maneuvers',
        0,
        'events',
        0,
        'actions',
      ),
    ).toHaveLength(1);
  });
});

describe('classic agent schema validity', () => {
  it('serializes newly placed and edited classic agents without errors or unknown-key warnings', () => {
    const doc = makeBlankScenario('classic', { mapDir: 'modules/map/data/classic' });
    expect(doc.raw.scenario).toMatchObject({ deselectDefaultMetric: ['Checkpoint'] });
    expect(validateApolloScenarioFile(serializeScenario(doc))).toEqual([]);

    const ob = makeObstacle('unknown', { x: 3, y: 4, h: 0.5 }, nextApolloId(doc));
    ob.initialSpeed = 2;
    ob.moving = true;
    ob.trajectory = [
      { x: 3, y: 4, speed: 2 },
      { x: 8, y: 9, speed: 3 },
    ];
    ob.triggerType = 'NA';
    doc.obstacles.push(ob);

    const out = serializeScenario(doc);
    const agent = at(out, 'scenario', 'agent', 0);
    expect(agent).toMatchObject({
      id: 1,
      type: 'UNKNOWN_MOVABLE',
      motiontype: 'TRACKED',
      startPosition: { x: 3, y: 4, heading: 0.5, speed: 2 },
      trackedPoint: [
        { x: 3, y: 4, speed: 2 },
        { x: 8, y: 9, speed: 3 },
      ],
    });
    expect(at(agent, 'triggerType')).toBeUndefined();
    expect(at(agent, 'startVelocity')).toBeUndefined();
    expect(blockingDiagnostics(out)).toEqual([]);

    ob.triggerType = 'TIME';
    ob.triggerValue = 5;
    const enabled = serializeScenario(doc);
    expect(at(enabled, 'scenario', 'agent', 0, 'triggerType')).toBe('TIME');
    expect(at(enabled, 'scenario', 'agent', 0, 'startDistance')).toBe(5);
    expect(blockingDiagnostics(enabled)).toEqual([]);

    ob.triggerType = 'NA';
    delete ob.triggerValue;
    const disabled = serializeScenario(doc);
    expect(at(disabled, 'scenario', 'agent', 0, 'triggerType')).toBeUndefined();
    expect(at(disabled, 'scenario', 'agent', 0, 'startDistance')).toBeUndefined();
    expect(blockingDiagnostics(disabled)).toEqual([]);
  });
});
