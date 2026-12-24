import { beforeEach, describe, expect, it } from 'vitest';
import { parseScenario } from '@/io/scenario/parse';
import { validateApolloScenarioFile } from '@/io/scenario/schema';
import { serializeScenario } from '@/io/scenario/serialize';
import type { ScenarioDoc } from '@/types/scenario';
import { useScenarioStore } from '../scenarioStore';

function at<T = unknown>(root: unknown, ...path: Array<string | number>): T {
  let cur: unknown = root;
  for (const seg of path) {
    if (typeof seg === 'number') cur = (cur as unknown[])[seg];
    else cur = (cur as Record<string, unknown>)[seg];
  }
  return cur as T;
}

function privateFor(name: string): Record<string, unknown> {
  return {
    entityRef: { entityRef: name },
    privateActions: [{ teleportAction: { position: { worldPosition: { x: 0, y: 0 } } } }],
  };
}

function osScenario(input: {
  objects: unknown[];
  privates?: unknown[];
  stories?: unknown[];
}): Record<string, unknown> {
  return {
    id: 'store-category-test',
    type: 'worldsim',
    mapId: 'map-1',
    tags: [],
    scenario: {
      roadNetwork: { logicFile: { filepath: 'modules/map/data/test' } },
      entities: { scenarioObjects: input.objects },
      storyboard: {
        init: { actions: { privates: input.privates ?? [] } },
        stories: input.stories ?? [],
        stopTrigger: {
          conditionGroups: [
            {
              conditions: [
                {
                  conditionEdge: 'none',
                  name: 'end',
                  byValueCondition: {
                    simulationTimeCondition: { rule: 'greaterOrEqual', value: 100 },
                  },
                },
              ],
            },
          ],
        },
      },
      autoCarInfo: { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } },
    },
  };
}

function seedFromRaw(raw: Record<string, unknown>): ScenarioDoc {
  const doc = parseScenario(raw);
  useScenarioStore.setState({
    current: { key: 'store-category-test', filename: 'scenario.json', doc, dirty: false },
    projString: null,
    selectedObstacleUid: doc.obstacles[0]?.uid ?? null,
    selectedTrafficLightUid: null,
    selectedKind: null,
    notice: null,
  });
  return doc;
}

function active(): ScenarioDoc {
  const doc = useScenarioStore.getState().current?.doc;
  if (!doc) throw new Error('expected active scenario');
  return doc;
}

function obstacleNamed(name: string) {
  const obstacle = active().obstacles.find((o) => o.name === name);
  if (!obstacle) throw new Error(`expected obstacle ${name}`);
  return obstacle;
}

beforeEach(() => {
  useScenarioStore.setState({
    current: null,
    projString: null,
    selectedObstacleUid: null,
    selectedTrafficLightUid: null,
    selectedKind: null,
    notice: null,
  });
  useScenarioStore.temporal.getState().clear();
});

describe('scenarioStore: obstacle kind/category normalization', () => {
  it('keeps categories consistent with kind across edits and raw writes', () => {
    seedFromRaw(
      osScenario({
        objects: [
          {
            name: 'truck1',
            id: 21,
            entityObject: {
              vehicle: {
                vehicleCategory: 'truck',
                mass: 12000,
                boundingBox: { dimensions: { length: 10, width: 2.5, height: 3.5 } },
              },
            },
          },
          {
            name: 'barrier1',
            id: 22,
            entityObject: {
              miscObject: {
                miscObjectCategory: 'barrier',
                boundingBox: { dimensions: { length: 3, width: 0.5, height: 1 } },
              },
            },
          },
          {
            name: 'cone1',
            id: 23,
            entityObject: {
              unknownUnmovableObject: {
                boundingBox: { dimensions: { length: 0.5, width: 0.5, height: 1 } },
              },
            },
          },
        ],
        privates: [privateFor('truck1'), privateFor('barrier1'), privateFor('cone1')],
      }),
    );
    const s = useScenarioStore.getState();

    // 编辑其他字段不丢类别
    s.updateObstacle(obstacleNamed('truck1').uid, {
      dimensions: { length: 11, width: 2.5, height: 3.5 },
    });
    expect(obstacleNamed('truck1')).toMatchObject({ kind: 'vehicle', category: 'truck' });
    expect(
      at(
        active().raw,
        'scenario',
        'entities',
        'scenarioObjects',
        0,
        'entityObject',
        'vehicle',
        'vehicleCategory',
      ),
    ).toBe('truck');

    // 改 category → vehicle 家族内保持 kind vehicle
    s.updateObstacle(obstacleNamed('truck1').uid, { category: 'bus' });
    expect(obstacleNamed('truck1')).toMatchObject({ kind: 'vehicle', category: 'bus' });

    // category=bicycle → kind 自动切 bicycle，保留 vehicle holder 其他字段
    s.updateObstacle(obstacleNamed('truck1').uid, { category: 'bicycle' });
    expect(obstacleNamed('truck1')).toMatchObject({ kind: 'bicycle', category: 'bicycle' });
    const vehicle = at<Record<string, unknown>>(
      active().raw,
      'scenario',
      'entities',
      'scenarioObjects',
      0,
      'entityObject',
      'vehicle',
    );
    expect(vehicle.vehicleCategory).toBe('bicycle');
    expect(vehicle.mass).toBe(12000);

    // 跨 holder 改 kind → category 重置为新 kind 合法默认值
    s.updateObstacle(obstacleNamed('truck1').uid, { kind: 'pedestrian' });
    expect(obstacleNamed('truck1')).toMatchObject({ kind: 'pedestrian', category: 'pedestrian' });
    expect(
      at(
        active().raw,
        'scenario',
        'entities',
        'scenarioObjects',
        0,
        'entityObject',
        'pedestrian',
        'pedestrianCategory',
      ),
    ).toBe('pedestrian');

    // pedestrian 合法子类保留；vehicle 类别会被收敛回 pedestrian
    s.updateObstacle(obstacleNamed('truck1').uid, { category: 'wheelchair' });
    expect(obstacleNamed('truck1').category).toBe('wheelchair');
    s.updateObstacle(obstacleNamed('truck1').uid, { category: 'car' });
    expect(obstacleNamed('truck1')).toMatchObject({
      kind: 'pedestrian',
      category: 'pedestrian',
    });

    // miscObject 类别编辑与非法值收敛
    s.updateObstacle(obstacleNamed('barrier1').uid, { category: 'tree' });
    expect(obstacleNamed('barrier1')).toMatchObject({ kind: 'miscObject', category: 'tree' });
    s.updateObstacle(obstacleNamed('barrier1').uid, { category: 'car' });
    expect(obstacleNamed('barrier1').category).toBe('none');

    // miscObject → staticObstacle 清空 category；staticObstacle → miscObject 给默认 none
    s.updateObstacle(obstacleNamed('barrier1').uid, { kind: 'staticObstacle' });
    expect(obstacleNamed('barrier1').kind).toBe('staticObstacle');
    expect(obstacleNamed('barrier1').category).toBeUndefined();
    expect(
      at(
        active().raw,
        'scenario',
        'entities',
        'scenarioObjects',
        1,
        'entityObject',
        'unknownUnmovableObject',
      ),
    ).toBeDefined();

    s.updateObstacle(obstacleNamed('cone1').uid, { kind: 'miscObject' });
    expect(obstacleNamed('cone1')).toMatchObject({ kind: 'miscObject', category: 'none' });
    expect(
      at(
        active().raw,
        'scenario',
        'entities',
        'scenarioObjects',
        2,
        'entityObject',
        'miscObject',
        'miscObjectCategory',
      ),
    ).toBe('none');

    const out = serializeScenario(active());
    expect(out).toEqual(active().raw);
    expect(validateApolloScenarioFile(out)).toEqual([]);
  });

  it('keeps triggeringEntities refs in sync when renaming an entity', () => {
    seedFromRaw(
      osScenario({
        objects: [
          {
            name: 'A',
            id: 1,
            entityObject: {
              unknownUnmovableObject: {
                boundingBox: { dimensions: { length: 1, width: 1, height: 1 } },
              },
            },
          },
          {
            name: 'B',
            id: 2,
            entityObject: {
              unknownUnmovableObject: {
                boundingBox: { dimensions: { length: 1, width: 1, height: 1 } },
              },
            },
          },
        ],
        privates: [privateFor('A'), privateFor('B')],
        stories: [
          {
            acts: [
              {
                maneuverGroups: [
                  {
                    actors: { entityRefs: [{ entityRef: 'A' }] },
                    maneuvers: [
                      {
                        events: [
                          {
                            name: 'event-1',
                            actions: [
                              {
                                name: 'action-1',
                                privateAction: {
                                  longitudinalAction: {
                                    speedAction: {
                                      speedActionDynamics: {
                                        dynamicsDimension: 'time',
                                        dynamicsShape: 'linear',
                                        value: 1,
                                      },
                                      speedActionTarget: { absoluteTargetSpeed: { value: 5 } },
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
                                      byEntityCondition: {
                                        triggeringEntities: {
                                          triggeringEntitiesRule: 'all',
                                          entityRefs: [{ entityRef: 'A' }, { entityRef: 'B' }],
                                        },
                                        entityCondition: {
                                          relativeDistanceCondition: {
                                            entityRef: { entityRef: 'B' },
                                            relativeDistanceType: 'euclidianDistance',
                                            rule: 'lessOrEqual',
                                            value: 10,
                                          },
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
      }),
    );

    useScenarioStore.getState().updateObstacle(obstacleNamed('A').uid, { name: 'A2' });
    const renamed = obstacleNamed('A2');
    expect(renamed.events).toHaveLength(1);
    expect(renamed.events[0]!.trigger).toMatchObject({
      targetRef: 'B',
      triggeringEntitiesRule: 'all',
      triggeringEntityRefs: ['A2', 'B'],
    });
    expect(
      at(
        active().raw,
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
        'startTrigger',
        'conditionGroups',
        0,
        'conditions',
        0,
        'byEntityCondition',
        'triggeringEntities',
      ),
    ).toEqual({
      triggeringEntitiesRule: 'all',
      entityRefs: [{ entityRef: 'A2' }, { entityRef: 'B' }],
    });
    expect(serializeScenario(active())).toEqual(active().raw);
    expect(validateApolloScenarioFile(active().raw)).toEqual([]);
  });
});
