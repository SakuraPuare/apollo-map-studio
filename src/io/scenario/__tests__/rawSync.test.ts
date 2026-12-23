import { describe, it, expect } from 'vitest';
import { parseScenario } from '../parse';
import { serializeScenario } from '../serialize';
import { captureUidSnapshot, rederiveScenarioDoc, syncScenarioDoc } from '../rawSync';
import { getValueAtPath, setAtPath, unsetAtPath } from '../schema';

function scenarioObject(name: string, id: number) {
  return {
    name,
    id,
    entityObject: {
      vehicle: {
        vehicleCategory: 'car',
        boundingBox: { dimensions: { length: 4, width: 2, height: 1.5 } },
      },
    },
  };
}

function privateFor(name: string, x: number, y: number, speed: number) {
  return {
    entityRef: { entityRef: name },
    privateActions: [
      { teleportAction: { position: { worldPosition: { x, y, h: 0.5 } } } },
      {
        longitudinalAction: {
          speedAction: {
            speedActionDynamics: {
              dynamicsDimension: 'distance',
              dynamicsShape: 'linear',
              value: 0,
            },
            speedActionTarget: { absoluteTargetSpeed: { value: speed } },
          },
        },
      },
    ],
  };
}

/** 一个含多动作事件（speed + laneChange）的最小 openscenario 文件。 */
function multiActionRaw() {
  return {
    id: 'multi-action',
    type: 'worldsim',
    scenario: {
      entities: {
        scenarioObjects: [scenarioObject('NPC_A', 101), scenarioObject('NPC_B', 102)],
      },
      storyboard: {
        init: {
          actions: {
            privates: [privateFor('NPC_A', 1, 2, 3), privateFor('NPC_B', 5, 6, 0)],
          },
        },
        stories: [
          {
            acts: [
              {
                maneuverGroups: [
                  {
                    actors: { entityRefs: [{ entityRef: 'NPC_A' }] },
                    maneuvers: [
                      {
                        events: [
                          {
                            name: 'two-actions',
                            actions: [
                              {
                                name: 'speed-1',
                                privateAction: {
                                  longitudinalAction: {
                                    speedAction: {
                                      speedActionDynamics: {
                                        dynamicsDimension: 'time',
                                        dynamicsShape: 'linear',
                                        value: 2,
                                      },
                                      speedActionTarget: {
                                        absoluteTargetSpeed: { value: 5 },
                                      },
                                    },
                                  },
                                },
                              },
                              {
                                name: 'lane-1',
                                privateAction: {
                                  lateralAction: {
                                    laneChangeAction: {
                                      laneChangeActionDynamics: {
                                        dynamicsDimension: 'time',
                                        dynamicsShape: 'linear',
                                        value: 1,
                                      },
                                      laneChangeTarget: {
                                        relativeTargetLane: {
                                          entityRef: { entityRef: 'NPC_B' },
                                          value: -1,
                                        },
                                      },
                                    },
                                  },
                                },
                              },
                            ],
                            startTrigger: {
                              conditionGroups: [
                                {
                                  conditions: [
                                    {
                                      conditionEdge: 'none',
                                      byValueCondition: {
                                        simulationTimeCondition: {
                                          rule: 'greaterOrEqual',
                                          value: 3,
                                        },
                                      },
                                    },
                                  ],
                                },
                              ],
                            },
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
      autoCarInfo: {
        start: { x: 0, y: 0, heading: 0 },
        end: { x: 10, y: 0 },
        routingRequest: { waypoint: [] },
      },
    },
  };
}

describe('scenario raw sync: deterministic uids and multi-action events', () => {
  it('derives deterministic entity uids for the same raw', () => {
    const raw = multiActionRaw();
    const a = parseScenario(raw);
    const b = parseScenario(raw);
    expect(a.obstacles.map((o) => o.uid)).toEqual(b.obstacles.map((o) => o.uid));
    expect(a.obstacles[0]!.events.map((e) => e.uid)).toEqual(
      b.obstacles[0]!.events.map((e) => e.uid),
    );
    expect(new Set(a.obstacles.map((o) => o.uid)).size).toBe(2);
  });

  it('models multi-action events with action as first action and preserves raw exactly', () => {
    const raw = multiActionRaw();
    const doc = parseScenario(raw);
    const ev = doc.obstacles[0]!.events[0]!;
    expect(ev.action.kind).toBe('speed');
    expect(ev.actions?.map((a) => a.kind)).toEqual(['speed', 'laneChange']);
    expect(serializeScenario(doc)).toEqual(raw);
  });

  it('re-deriving after a raw rename preserves obstacle and event uids', () => {
    const raw = multiActionRaw();
    const doc = parseScenario(raw);
    const snapshot = captureUidSnapshot(doc);
    const obstacleUid = doc.obstacles[0]!.uid;
    const eventUid = doc.obstacles[0]!.events[0]!.uid;
    setAtPath(doc.raw, ['scenario', 'entities', 'scenarioObjects', 0, 'name'], 'Renamed');
    setAtPath(
      doc.raw,
      ['scenario', 'storyboard', 'init', 'actions', 'privates', 0, 'entityRef', 'entityRef'],
      'Renamed',
    );
    setAtPath(
      doc.raw,
      [
        'scenario',
        'storyboard',
        'stories',
        0,
        'acts',
        0,
        'maneuverGroups',
        0,
        'actors',
        'entityRefs',
        0,
        'entityRef',
      ],
      'Renamed',
    );
    rederiveScenarioDoc(doc, snapshot);
    expect(doc.obstacles[0]!.name).toBe('Renamed');
    expect(doc.obstacles[0]!.uid).toBe(obstacleUid);
    expect(doc.obstacles[0]!.events[0]!.uid).toBe(eventUid);
  });

  it('re-deriving after raw index shift keeps the surviving entity uid', () => {
    const raw = multiActionRaw();
    const doc = parseScenario(raw);
    const snapshot = captureUidSnapshot(doc);
    const secondUid = doc.obstacles[1]!.uid;
    unsetAtPath(doc.raw, ['scenario', 'entities', 'scenarioObjects', 0]);
    rederiveScenarioDoc(doc, snapshot);
    expect(doc.obstacles).toHaveLength(1);
    expect(doc.obstacles[0]!.name).toBe('NPC_B');
    expect(doc.obstacles[0]!.uid).toBe(secondUid);
  });

  it('semantic edit sync writes normalized edits into raw without dropping extensions', () => {
    const base = multiActionRaw();
    const raw = { ...base, scenario: { ...base.scenario, trafficFlow: { density: 0.5 } } };
    const doc = parseScenario(raw);
    doc.obstacles[0]!.position = { x: 9, y: 8, h: 0.25 };
    doc.obstacles[0]!.events[0]!.action = {
      kind: 'speed',
      targetSpeed: 12,
      dynamicsShape: 'linear',
      dynamicsDimension: 'time',
      dynamicsValue: 4,
    };
    const snapshot = captureUidSnapshot(doc);
    syncScenarioDoc(doc, snapshot);
    expect(getValueAtPath(doc.raw, ['scenario', 'trafficFlow'])).toEqual({ density: 0.5 });
    expect(doc.obstacles[0]!.position).toMatchObject({ x: 9, y: 8, h: 0.25 });
    expect(doc.obstacles[0]!.events[0]!.action).toMatchObject({ targetSpeed: 12 });
    const reparsed = parseScenario(doc.raw);
    expect(reparsed.obstacles[0]!.position).toMatchObject({ x: 9, y: 8, h: 0.25 });
    expect(reparsed.obstacles[0]!.events[0]!.action).toMatchObject({ targetSpeed: 12 });
  });
});
