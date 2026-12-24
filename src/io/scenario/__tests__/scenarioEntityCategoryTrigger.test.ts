import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { makeObstacle } from '../factory';
import { parseScenario } from '../parse';
import { validateApolloScenarioFile } from '../schema';
import { serializeScenario } from '../serialize';

const NEW_CCF_SET = resolve(
  import.meta.dirname,
  '../../../../assets/scenario_sets/6a803b6888402142a8986548/scenarios',
);

function loadAsset(file: string): Record<string, unknown> {
  return JSON.parse(readFileSync(resolve(NEW_CCF_SET, file), 'utf-8')) as Record<string, unknown>;
}

function at<T = unknown>(root: unknown, ...path: Array<string | number>): T {
  let cur: unknown = root;
  for (const seg of path) {
    if (typeof seg === 'number') cur = (cur as unknown[])[seg];
    else cur = (cur as Record<string, unknown>)[seg];
  }
  return cur as T;
}

function rec(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('expected record');
  }
  return value as Record<string, unknown>;
}

function osScenario(input: {
  objects: unknown[];
  privates?: unknown[];
  stories?: unknown[];
}): Record<string, unknown> {
  return {
    id: 'category-trigger-test',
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

function scenarioObject(name: string, id: number, entityObject: unknown): Record<string, unknown> {
  return { name, id, entityObject };
}

function staticObject(name: string, id: number): Record<string, unknown> {
  return scenarioObject(name, id, {
    unknownUnmovableObject: {
      boundingBox: { dimensions: { length: 2, width: 1, height: 1.5 } },
    },
  });
}

function privateFor(name: string, x = 0, y = 0): Record<string, unknown> {
  return {
    entityRef: { entityRef: name },
    privateActions: [{ teleportAction: { position: { worldPosition: { x, y } } } }],
  };
}

function maneuverGroup(actor: string, events: unknown[] = []): Record<string, unknown> {
  return {
    actors: { entityRefs: [{ entityRef: actor }] },
    maneuvers: events.length > 0 ? [{ events }] : [{}],
  };
}

function rawSpeedEvent(condition: Record<string, unknown>): Record<string, unknown> {
  return {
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
    startTrigger: { conditionGroups: [{ conditions: [condition] }] },
  };
}

function relativeCondition(
  input: {
    withTriggering?: boolean;
    triggerRule?: string;
    refs?: string[];
    value?: number;
    edge?: string;
    name?: string;
    delay?: number;
  } = {},
): Record<string, unknown> {
  return {
    conditionEdge: input.edge ?? 'none',
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.delay !== undefined ? { delay: input.delay } : {}),
    byEntityCondition: {
      ...(input.withTriggering === false
        ? {}
        : {
            triggeringEntities: {
              triggeringEntitiesRule: input.triggerRule ?? 'any',
              entityRefs: (input.refs ?? ['A']).map((ref) => ({ entityRef: ref })),
            },
          }),
      entityCondition: {
        relativeDistanceCondition: {
          entityRef: { entityRef: 'Ego' },
          relativeDistanceType: 'euclidianDistance',
          rule: 'lessOrEqual',
          value: input.value ?? 10,
        },
      },
    },
  };
}

const CONDITION_PATH = [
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
] as const;

describe('scenario entity kind/category fidelity', () => {
  it('parses the 2026CCF fixture kinds/categories and round-trips exactly', () => {
    const raw = loadAsset('68807f68acb664b1d65609c2.json');
    const doc = parseScenario(raw);
    expect(doc.obstacles).toHaveLength(16);

    const vehicle = doc.obstacles.find((o) => o.name === '1924')!;
    expect(vehicle.kind).toBe('vehicle');
    expect(vehicle.category).toBe('car');

    const pedestrian = doc.obstacles.find((o) => o.name === '8550')!;
    expect(pedestrian.kind).toBe('pedestrian');
    expect(pedestrian.category).toBe('pedestrian');
    expect(pedestrian.dimensions).toEqual({ length: 5, width: 2.5, height: 1.8 });

    const statics = doc.obstacles.filter((o) => o.kind === 'staticObstacle');
    expect(statics.map((o) => o.name).sort()).toEqual(['3252', '6549']);
    expect(statics.every((o) => o.category === undefined)).toBe(true);

    expect(serializeScenario(doc)).toEqual(raw);
  });

  it('keeps unknownUnmovableObject statics and vehicle cars lossless across corpus fixtures', () => {
    const uturn = loadAsset('69d520a3b58e96002b6da07b.json');
    const uturnDoc = parseScenario(uturn);
    expect(uturnDoc.obstacles.map((o) => o.kind)).toEqual([
      'staticObstacle',
      'staticObstacle',
      'staticObstacle',
    ]);
    expect(uturnDoc.obstacles.every((o) => o.category === undefined)).toBe(true);
    expect(serializeScenario(uturnDoc)).toEqual(uturn);

    const construction = loadAsset('6a31693721269e001ddca12d.json');
    const constructionDoc = parseScenario(construction);
    const vehicles = constructionDoc.obstacles.filter((o) => o.kind === 'vehicle');
    expect(vehicles).toHaveLength(2);
    expect(vehicles.every((o) => o.category === 'car')).toBe(true);
    expect(constructionDoc.obstacles.filter((o) => o.kind === 'staticObstacle')).toHaveLength(36);
    expect(serializeScenario(constructionDoc)).toEqual(construction);
  });

  it('models OS miscObject as its own kind with real dims/category instead of collapsing to unknown', () => {
    const raw = osScenario({
      objects: [
        scenarioObject('barrier1', 11, {
          miscObject: {
            miscObjectCategory: 'barrier',
            mass: 50,
            boundingBox: { dimensions: { length: 3, width: 0.5, height: 1 } },
          },
        }),
      ],
      privates: [privateFor('barrier1', 10, 20)],
    });
    const doc = parseScenario(raw);
    const ob = doc.obstacles[0]!;
    expect(ob.kind).toBe('miscObject');
    expect(ob.category).toBe('barrier');
    expect(ob.dimensions).toEqual({ length: 3, width: 0.5, height: 1 });
    expect(serializeScenario(doc)).toEqual(raw);

    ob.dimensions = { length: 4, width: 1, height: 1.2 };
    ob.category = 'railing';
    ob.position = { x: 11, y: 21 };
    const out = serializeScenario(doc);
    const eo = at<Record<string, unknown>>(
      out,
      'scenario',
      'entities',
      'scenarioObjects',
      0,
      'entityObject',
    );
    const misc = rec(eo.miscObject);
    expect(misc.miscObjectCategory).toBe('railing');
    expect(misc.mass).toBe(50);
    expect(rec(misc.boundingBox).dimensions).toEqual({ length: 4, width: 1, height: 1.2 });
    expect(eo.unknownUnmovableObject).toBeUndefined();

    const reparsed = parseScenario(out).obstacles[0]!;
    expect(reparsed).toMatchObject({
      kind: 'miscObject',
      category: 'railing',
      dimensions: { length: 4, width: 1, height: 1.2 },
      position: { x: 11, y: 21 },
    });
    expect(validateApolloScenarioFile(out)).toEqual([]);
  });

  it('preserves vehicle categories beyond car/bicycle and keeps holder extras across vehicle↔bicycle', () => {
    const raw = osScenario({
      objects: [
        scenarioObject('truck1', 21, {
          vehicle: {
            vehicleCategory: 'truck',
            mass: 12000,
            properties: { properties: [{ name: 'p', value: 'v' }] },
            boundingBox: { dimensions: { length: 10, width: 2.5, height: 3.5 } },
          },
        }),
      ],
      privates: [privateFor('truck1', 5, 6)],
    });
    const doc = parseScenario(raw);
    const ob = doc.obstacles[0]!;
    expect(ob.kind).toBe('vehicle');
    expect(ob.category).toBe('truck');
    expect(serializeScenario(doc)).toEqual(raw);

    // 编辑尺寸/位置不丢 truck 类别与 mass/properties
    ob.dimensions = { length: 11, width: 2.5, height: 3.5 };
    ob.position = { x: 6, y: 7 };
    let out = serializeScenario(doc);
    let vehicle = at<Record<string, unknown>>(
      out,
      'scenario',
      'entities',
      'scenarioObjects',
      0,
      'entityObject',
      'vehicle',
    );
    expect(vehicle.vehicleCategory).toBe('truck');
    expect(vehicle.mass).toBe(12000);
    expect(vehicle.properties).toEqual({ properties: [{ name: 'p', value: 'v' }] });

    // vehicle → bicycle：就地改 vehicleCategory，保留 holder 其余字段
    ob.kind = 'bicycle';
    ob.category = 'bicycle';
    out = serializeScenario(doc);
    vehicle = at<Record<string, unknown>>(
      out,
      'scenario',
      'entities',
      'scenarioObjects',
      0,
      'entityObject',
      'vehicle',
    );
    expect(vehicle.vehicleCategory).toBe('bicycle');
    expect(vehicle.mass).toBe(12000);
    expect(vehicle.properties).toBeDefined();
    expect(parseScenario(out).obstacles[0]!.kind).toBe('bicycle');

    // 改回 vehicle + van
    ob.kind = 'vehicle';
    ob.category = 'van';
    out = serializeScenario(doc);
    vehicle = at<Record<string, unknown>>(
      out,
      'scenario',
      'entities',
      'scenarioObjects',
      0,
      'entityObject',
      'vehicle',
    );
    expect(vehicle.vehicleCategory).toBe('van');
    const reparsed = parseScenario(out).obstacles[0]!;
    expect(reparsed.kind).toBe('vehicle');
    expect(reparsed.category).toBe('van');
  });

  it('does not collapse an OS unknown entityObject into staticObstacle on edit or append', () => {
    const raw = osScenario({
      objects: [{ name: 'mystery', id: 31, entityObject: {} }],
      privates: [privateFor('mystery', 1, 2)],
    });
    const doc = parseScenario(raw);
    const ob = doc.obstacles[0]!;
    expect(ob.kind).toBe('unknown');
    ob.position = { x: 3, y: 4 };
    ob.dimensions = { length: 2, width: 2, height: 2 };
    const out = serializeScenario(doc);
    expect(at(out, 'scenario', 'entities', 'scenarioObjects', 0, 'entityObject')).toEqual({});
    expect(parseScenario(out).obstacles[0]!.kind).toBe('unknown');

    const fresh = parseScenario(osScenario({ objects: [], privates: [] }));
    fresh.obstacles.push(makeObstacle('unknown', { x: 1, y: 1 }, 9));
    const out2 = serializeScenario(fresh);
    const eo2 = at<Record<string, unknown>>(
      out2,
      'scenario',
      'entities',
      'scenarioObjects',
      0,
      'entityObject',
    );
    expect(Object.keys(eo2)).toEqual(['miscObject']);
    expect(parseScenario(out2).obstacles[0]!.kind).toBe('miscObject');
  });
});

describe('scenario trigger metadata and triggeringEntities', () => {
  it('parses condition name/edge/delay and triggeringEntities rule/refs, edits them, and round-trips', () => {
    const raw = osScenario({
      objects: [staticObject('A', 1), staticObject('B', 2)],
      privates: [privateFor('A'), privateFor('B')],
      stories: [
        {
          acts: [
            {
              maneuverGroups: [
                maneuverGroup('A', [
                  rawSpeedEvent(
                    relativeCondition({
                      triggerRule: 'all',
                      refs: ['A', 'Ego'],
                      edge: 'rising',
                      name: 'reach',
                      delay: 0.5,
                      value: 10,
                    }),
                  ),
                ]),
              ],
            },
          ],
        },
      ],
    });

    const doc = parseScenario(raw);
    const ev = doc.obstacles[0]!.events[0]!;
    expect(ev.trigger).toEqual({
      kind: 'relativeDistance',
      rule: 'lessOrEqual',
      value: 10,
      targetRef: 'Ego',
      relativeDistanceType: 'euclidianDistance',
      conditionName: 'reach',
      conditionEdge: 'rising',
      delay: 0.5,
      triggeringEntitiesRule: 'all',
      triggeringEntityRefs: ['A', 'Ego'],
    });
    // 未编辑：逐值无损
    expect(serializeScenario(doc)).toEqual(raw);

    ev.trigger = {
      ...ev.trigger!,
      value: 25,
      conditionName: '',
      delay: 1.25,
      triggeringEntitiesRule: 'any',
      triggeringEntityRefs: ['B'],
    };
    const out = serializeScenario(doc);
    const cond = rec(at(out, ...CONDITION_PATH));
    expect(cond.name).toBeUndefined();
    expect(cond.conditionEdge).toBe('rising');
    expect(cond.delay).toBe(1.25);
    const byEntity = rec(cond.byEntityCondition);
    expect(byEntity.triggeringEntities).toEqual({
      triggeringEntitiesRule: 'any',
      entityRefs: [{ entityRef: 'B' }],
    });
    expect(rec(rec(byEntity.entityCondition).relativeDistanceCondition).value).toBe(25);

    const reparsed = parseScenario(out).obstacles[0]!.events[0]!;
    expect(reparsed.trigger).toMatchObject({
      value: 25,
      conditionEdge: 'rising',
      delay: 1.25,
      triggeringEntitiesRule: 'any',
      triggeringEntityRefs: ['B'],
    });
    expect(reparsed.trigger?.conditionName).toBeUndefined();
    expect(validateApolloScenarioFile(out)).toEqual([]);
  });

  it('defaults absent triggeringEntities to any + actor without writing the key back, and adds it on divergence', () => {
    const raw = osScenario({
      objects: [staticObject('A', 1)],
      privates: [privateFor('A')],
      stories: [
        {
          acts: [
            {
              maneuverGroups: [
                maneuverGroup('A', [rawSpeedEvent(relativeCondition({ withTriggering: false }))]),
              ],
            },
          ],
        },
      ],
    });
    const doc = parseScenario(raw);
    const trig = doc.obstacles[0]!.events[0]!.trigger!;
    expect(trig.triggeringEntitiesRule).toBe('any');
    expect(trig.triggeringEntityRefs).toEqual(['A']);
    expect(trig.conditionEdge).toBe('none');
    expect(trig.conditionName).toBeUndefined();
    expect(trig.delay).toBeUndefined();
    expect(serializeScenario(doc)).toEqual(raw);

    trig.triggeringEntitiesRule = 'all';
    const out = serializeScenario(doc);
    expect(rec(rec(at(out, ...CONDITION_PATH)).byEntityCondition).triggeringEntities).toEqual({
      triggeringEntitiesRule: 'all',
      entityRefs: [{ entityRef: 'A' }],
    });
    expect(parseScenario(out).obstacles[0]!.events[0]!.trigger).toMatchObject({
      triggeringEntitiesRule: 'all',
      triggeringEntityRefs: ['A'],
    });
    expect(validateApolloScenarioFile(out)).toEqual([]);
  });

  it('builds new events with explicit triggeringEntities and condition metadata', () => {
    const fresh = parseScenario(
      osScenario({
        objects: [staticObject('A', 1), staticObject('B', 2)],
        privates: [privateFor('A'), privateFor('B')],
      }),
    );
    fresh.obstacles[0]!.events.push({
      uid: 'new-ev',
      name: 'new-event',
      ref: null,
      trigger: {
        kind: 'relativeDistance',
        rule: 'lessOrEqual',
        value: 15,
        targetRef: 'Ego',
        relativeDistanceType: 'euclidianDistance',
        conditionEdge: 'falling',
        conditionName: 'near',
        delay: 2,
        triggeringEntitiesRule: 'all',
        triggeringEntityRefs: ['A', 'B', 'Ego'],
      },
      action: {
        kind: 'speed',
        targetSpeed: 4,
        dynamicsShape: 'linear',
        dynamicsDimension: 'time',
        dynamicsValue: 1,
      },
    });
    const out = serializeScenario(fresh);
    const cond = rec(at(out, ...CONDITION_PATH));
    expect(cond).toMatchObject({
      conditionEdge: 'falling',
      name: 'near',
      delay: 2,
      byEntityCondition: {
        triggeringEntities: {
          triggeringEntitiesRule: 'all',
          entityRefs: [{ entityRef: 'A' }, { entityRef: 'B' }, { entityRef: 'Ego' }],
        },
      },
    });
    expect(validateApolloScenarioFile(out)).toEqual([]);

    const reparsed = parseScenario(out).obstacles[0]!.events[0]!;
    expect(reparsed.trigger).toMatchObject({
      conditionEdge: 'falling',
      conditionName: 'near',
      delay: 2,
      triggeringEntitiesRule: 'all',
      triggeringEntityRefs: ['A', 'B', 'Ego'],
    });
  });
});
