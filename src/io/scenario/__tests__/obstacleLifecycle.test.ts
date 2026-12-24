import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ScenarioDoc, ScenarioObstacle } from '@/types/scenario';
import { isRecord } from '../detect';
import { parseScenario } from '../parse';
import { serializeScenario } from '../serialize';
import { validateApolloScenarioFile } from '../schema';

const NEW_SET = resolve(
  import.meta.dirname,
  '../../../../assets/scenario_sets/6a803b6888402142a8986548/scenarios',
);
const ASSET_STATIC_1V = '6880ae2cc034210021ff892e.json';
const ASSET_NAMED_69D = '69d520a3b58e96002b6da07b.json';

function loadAsset(file: string): Record<string, unknown> {
  return JSON.parse(readFileSync(resolve(NEW_SET, file), 'utf-8')) as Record<string, unknown>;
}

function record(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) throw new Error('expected record');
  return value;
}

function scenarioOf(raw: Record<string, unknown>): Record<string, unknown> {
  return record(raw.scenario);
}

function privatesOf(raw: Record<string, unknown>): unknown[] {
  return record(record(record(scenarioOf(raw).storyboard).init).actions).privates as unknown[];
}

function privateActions(raw: Record<string, unknown>, privateIndex: number): unknown[] {
  return privatesOf(raw)[privateIndex]
    ? (record(privatesOf(raw)[privateIndex]).privateActions as unknown[])
    : [];
}

function maneuverGroups(raw: Record<string, unknown>): unknown[] {
  const stories = record(scenarioOf(raw).storyboard).stories as unknown[];
  const act = (record(stories[0]).acts as unknown[])[0];
  return (record(act).maneuverGroups as unknown[]) ?? [];
}

function obstacleNamed(doc: ScenarioDoc, name: string): ScenarioObstacle {
  const ob = doc.obstacles.find((candidate) => candidate.name === name);
  if (!ob) throw new Error(`missing obstacle ${name}`);
  return ob;
}

function vehicleObject() {
  return {
    vehicle: {
      vehicleCategory: 'car',
      boundingBox: { dimensions: { length: 4, width: 2, height: 1.5 } },
    },
  };
}

function minimalOpenScenario(): Record<string, unknown> {
  return {
    id: 'lifecycle-fixture',
    mapId: 'map',
    tags: [],
    type: 'worldsim',
    scenario: {
      roadNetwork: { logicFile: { filepath: 'modules/map/data/test' } },
      entities: { scenarioObjects: [] },
      storyboard: {
        init: { actions: { privates: [] } },
        stories: [],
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
      autoCarInfo: { start: { x: 0, y: 0, heading: 0 }, end: { x: 10, y: 0 } },
    },
  };
}

describe('obstacle trajectory lifecycle', () => {
  it('drops the routingAction when the last trajectory vertex is removed', () => {
    const doc = parseScenario(loadAsset(ASSET_STATIC_1V));
    const obstacle = doc.obstacles[0]!;
    const privateIndex = obstacle.ref!.privateIndex!;
    expect(obstacle.trajectory).toHaveLength(1);
    expect(
      privateActions(doc.raw, privateIndex).some((a) => isRecord(a) && 'routingAction' in a),
    ).toBe(true);

    obstacle.trajectory = [];
    obstacle.moving = false;
    const out = serializeScenario(doc);
    const actions = privateActions(out, privateIndex);
    expect(actions.some((a) => isRecord(a) && 'routingAction' in a)).toBe(false);
    expect(actions.some((a) => isRecord(a) && 'teleportAction' in a)).toBe(true);
    expect(actions.some((a) => isRecord(a) && 'longitudinalAction' in a)).toBe(true);

    const reparsed = parseScenario(out);
    expect(reparsed.obstacles[0]!.trajectory).toEqual([]);
    expect(reparsed.obstacles[0]!.position).toEqual(obstacle.position);
    expect(validateApolloScenarioFile(out).map((d) => d.code)).not.toContain(
      'empty-polyline-vertices',
    );
    expect(validateApolloScenarioFile(out)).toEqual([]);
  });

  it('re-creates a single routingAction after the trajectory is emptied and refilled', () => {
    const doc = parseScenario(loadAsset(ASSET_STATIC_1V));
    const obstacle = doc.obstacles[0]!;
    const privateIndex = obstacle.ref!.privateIndex!;

    obstacle.trajectory = [];
    const emptied = serializeScenario(doc);
    const refilled = parseScenario(emptied);
    const target = refilled.obstacles[0]!;
    target.trajectory = [
      { x: target.position.x + 5, y: target.position.y, h: target.position.h },
      { x: target.position.x + 10, y: target.position.y, h: target.position.h },
    ];
    const out = serializeScenario(refilled);

    const routing = privateActions(out, privateIndex).filter(
      (a) => isRecord(a) && 'routingAction' in a,
    );
    expect(routing).toHaveLength(1);
    expect(parseScenario(out).obstacles[0]!.trajectory).toEqual(target.trajectory);
  });
});

describe('obstacle deletion storyboard cleanup', () => {
  it('prunes maneuverGroup actors and drops emptied groups when deleting a name≠id entity', () => {
    const doc = parseScenario(loadAsset(ASSET_NAMED_69D));
    expect(doc.obstacles.map((o) => o.name)).toEqual(['1602', '6607', '7571']);
    expect(maneuverGroups(doc.raw)).toHaveLength(3);

    doc.obstacles = doc.obstacles.filter((o) => o.name !== '1602');
    const out = serializeScenario(doc);
    const groups = maneuverGroups(out);
    expect(groups).toHaveLength(2);
    const actors = groups.map((g) => {
      const refs = record(record(g).actors).entityRefs as Array<{ entityRef: string }>;
      return refs.map((r) => r.entityRef);
    });
    expect(actors).toEqual([['6607'], ['7571']]);
    expect(validateApolloScenarioFile(out)).toEqual([]);

    const reparsed = parseScenario(out);
    expect(reparsed.obstacles.map((o) => o.name)).toEqual(['6607', '7571']);
    expect(reparsed.obstacles[0]!.position).toEqual(doc.obstacles[0]!.position);
  });

  it('removes every empty maneuverGroup and the emptied array key once all actors are deleted', () => {
    const doc = parseScenario(loadAsset(ASSET_NAMED_69D));
    doc.obstacles = [];
    const out = serializeScenario(doc);

    const stories = record(scenarioOf(out).storyboard).stories as unknown[];
    const rawAct = (record(stories[0]).acts as unknown[])[0];
    expect(rawAct).toBeDefined();
    expect(record(rawAct)).not.toHaveProperty('maneuverGroups');
    expect(record(scenarioOf(out).entities)).toEqual({ scenarioObjects: [] });
    expect(privatesOf(out)).toEqual([]);
    expect(validateApolloScenarioFile(out)).toEqual([]);
    expect(parseScenario(out).obstacles).toEqual([]);
  });

  it('keeps a shared maneuverGroup actor list minus the removed entity', () => {
    const raw = minimalOpenScenario();
    const scenario = scenarioOf(raw);
    scenario.entities = {
      scenarioObjects: [
        { name: 'A', id: 1, entityObject: vehicleObject() },
        { name: 'B', id: 2, entityObject: vehicleObject() },
      ],
    };
    record(scenario.storyboard).stories = [
      {
        acts: [
          {
            maneuverGroups: [
              {
                actors: { entityRefs: [{ entityRef: 'A' }, { entityRef: 'B' }] },
                maneuvers: [{ events: [] }],
              },
            ],
          },
        ],
      },
    ];

    const doc = parseScenario(raw);
    doc.obstacles = doc.obstacles.filter((o) => o.name !== 'A');
    const out = serializeScenario(doc);
    const groups = maneuverGroups(out);
    expect(groups).toHaveLength(1);
    const refs = record(record(groups[0]).actors).entityRefs as Array<{ entityRef: string }>;
    expect(refs.map((r) => r.entityRef)).toEqual(['B']);
  });

  it('prunes events that target the deleted entity from surviving actors', () => {
    const doc = parseScenario(loadAsset(ASSET_NAMED_69D));
    const other = obstacleNamed(doc, '6607');

    // 6607 上的事件用 relativeDistance 与 relativeTargetSpeed 指向 1602。
    other.events.push({
      uid: 'ev-target-1602',
      name: 'follow-1602',
      trigger: {
        kind: 'relativeDistance',
        rule: 'lessOrEqual',
        value: 30,
        targetRef: '1602',
        relativeDistanceType: 'euclidianDistance',
      },
      action: {
        kind: 'speed',
        targetSpeed: 0,
        relativeTargetSpeed: { entityRef: '1602', valueType: 'factor', value: 0.5 },
        dynamicsShape: 'linear',
        dynamicsDimension: 'rate',
        dynamicsValue: 2,
      },
      ref: null,
    });
    const withEvent = serializeScenario(doc);
    expect(
      validateApolloScenarioFile(withEvent).filter((d) => d.code === 'dangling-entity-ref'),
    ).toEqual([]);
    expect(obstacleNamed(parseScenario(withEvent), '6607').events).toHaveLength(1);

    // 删除被引用的实体 1602：引用它的事件应被剪掉，6607 / 7571 的 maneuverGroup 保留。
    const reparsed = parseScenario(withEvent);
    reparsed.obstacles = reparsed.obstacles.filter((o) => o.name !== '1602');
    const out = serializeScenario(reparsed);
    expect(obstacleNamed(parseScenario(out), '6607').events).toEqual([]);
    expect(validateApolloScenarioFile(out)).toEqual([]);
    expect(maneuverGroups(out)).toHaveLength(2);
  });
});
