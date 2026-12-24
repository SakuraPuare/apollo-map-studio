import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { isRecord } from '../detect';
import { validateApolloScenarioFile } from '../schema';

const NEW_SET = resolve(
  import.meta.dirname,
  '../../../../assets/scenario_sets/6a803b6888402142a8986548/scenarios',
);

function loadAsset(file: string): Record<string, unknown> {
  return JSON.parse(readFileSync(resolve(NEW_SET, file), 'utf-8')) as Record<string, unknown>;
}

function record(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) throw new Error('expected record');
  return value;
}

interface FixtureOptions {
  entities?: Array<{ name: string; id: number }>;
  privates?: string[];
  actors?: string[][];
  events?: unknown[];
  vertices?: unknown[] | null;
  start?: { x: number; y: number };
  end?: { x: number; y: number };
  waypoints?: Array<{ x: number; y: number }>;
}

function fixtureRaw(options: FixtureOptions = {}): Record<string, unknown> {
  const entities = options.entities ?? [
    { name: 'A', id: 1 },
    { name: 'B', id: 2 },
  ];
  const scenarioObjects = entities.map(({ name, id }) => ({
    name,
    id,
    entityObject: {
      vehicle: {
        vehicleCategory: 'car',
        boundingBox: { dimensions: { length: 4, width: 2, height: 1.5 } },
      },
    },
  }));
  const privates = (options.privates ?? entities.map((e) => e.name)).map((name) => ({
    entityRef: { entityRef: name },
    privateActions: [
      { teleportAction: { position: { worldPosition: { x: 0, y: 0, h: 0 } } } },
      ...(options.vertices === null
        ? []
        : [
            {
              routingAction: {
                followTrajectoryAction: {
                  trajectoryRef: {
                    trajectory: {
                      shape: {
                        polyline: {
                          vertices: options.vertices ?? [
                            { position: { worldPosition: { x: 0, y: 0, h: 0 } } },
                          ],
                        },
                      },
                    },
                  },
                },
              },
            },
          ]),
    ],
  }));
  const stories = (options.actors ?? entities.map((e) => [e.name])).map((actorNames, index) => ({
    acts: [
      {
        maneuverGroups: [
          {
            actors: { entityRefs: actorNames.map((name) => ({ entityRef: name })) },
            maneuvers: options.events && index === 0 ? [{ events: options.events }] : [{}],
          },
        ],
      },
    ],
  }));
  const start = options.start ?? { x: 0, y: 0 };
  const end = options.end ?? { x: 10, y: 0 };
  const waypoints = options.waypoints ?? [start, end];
  return {
    id: 'rules-fixture',
    mapId: 'map',
    tags: [],
    type: 'worldsim',
    scenario: {
      roadNetwork: { logicFile: { filepath: 'modules/map/data/test' } },
      entities: { scenarioObjects },
      storyboard: {
        init: { actions: { privates } },
        stories,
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
      autoCarInfo: {
        start: { ...start, heading: 0 },
        end: { ...end },
        routingRequest: { waypoint: waypoints.map((p) => ({ pose: { ...p } })) },
      },
    },
  };
}

function codes(raw: Record<string, unknown>): string[] {
  return validateApolloScenarioFile(raw).map((d) => d.code);
}

describe('OpenSCENARIO reference validation rules', () => {
  it('keeps clean contest scenarios diagnostic-free', () => {
    for (const file of [
      '6880ae2cc034210021ff892e.json',
      '6880ae2cc034210021ff892f.json',
      '69d520a3b58e96002b6da07b.json',
    ]) {
      expect(validateApolloScenarioFile(loadAsset(file))).toEqual([]);
    }
  });

  it('warns when routingRequest waypoint endpoints disagree with autoCarInfo start/end', () => {
    const raw = loadAsset('6880ae2cc034210021ff8930.json');
    const diagnostics = validateApolloScenarioFile(raw);
    const mismatch = diagnostics.find((d) => d.code === 'waypoint-end-mismatch');
    expect(mismatch).toMatchObject({
      severity: 'warning',
      path: '$.scenario.autoCarInfo.routingRequest.waypoint[1].pose',
    });
    expect(mismatch!.message).toContain('106.00 m');
    expect(diagnostics.some((d) => d.severity === 'error')).toBe(false);
  });

  it('warns on a mismatched first waypoint and on a custom start offset', () => {
    const raw = fixtureRaw({
      start: { x: 20, y: 20 },
      end: { x: 10, y: 0 },
      waypoints: [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
      ],
    });
    const diagnostics = validateApolloScenarioFile(raw);
    expect(diagnostics.map((d) => [d.code, d.path])).toEqual([
      ['waypoint-start-mismatch', '$.scenario.autoCarInfo.routingRequest.waypoint[0].pose'],
    ]);
  });

  it('tolerates sub-centimetre waypoint rounding noise', () => {
    const raw = fixtureRaw({
      start: { x: 423377.61, y: 4438035.97 },
      end: { x: 10, y: 0 },
      waypoints: [
        { x: 423377.6131, y: 4438035.9677 },
        { x: 10, y: 0 },
      ],
    });
    expect(codes(raw)).toEqual([]);
  });

  it('warns on dangling entityRefs after a raw rename without reference sync', () => {
    const raw = fixtureRaw();
    const scenario = record(raw.scenario);
    const objects = record(scenario.entities).scenarioObjects as Array<Record<string, unknown>>;
    objects[0]!.name = 'renamed';

    const diagnostics = validateApolloScenarioFile(raw);
    const dangling = diagnostics.filter((d) => d.code === 'dangling-entity-ref');
    expect(dangling.map((d) => d.path)).toEqual([
      '$.scenario.storyboard.init.actions.privates[0].entityRef.entityRef',
      '$.scenario.storyboard.stories[0].acts[0].maneuverGroups[0].actors.entityRefs[0].entityRef',
    ]);
    expect(dangling.every((d) => d.severity === 'warning')).toBe(true);
    expect(diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
  });

  it('flags dangling event references and accepts Ego as a special target', () => {
    const eventWith = (targetRef: string) => ({
      name: 'evt',
      actions: [
        {
          name: 'a',
          privateAction: {
            longitudinalAction: {
              speedAction: {
                speedActionDynamics: {
                  dynamicsDimension: 'rate',
                  dynamicsShape: 'linear',
                  value: 2,
                },
                speedActionTarget: {
                  relativeTargetSpeed: {
                    entityRef: { entityRef: targetRef },
                    speedTargetValueType: 'factor',
                    value: 0.5,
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
                byEntityCondition: {
                  triggeringEntities: {
                    triggeringEntitiesRule: 'any',
                    entityRefs: [{ entityRef: 'A' }],
                  },
                  entityCondition: {
                    relativeDistanceCondition: {
                      entityRef: { entityRef: targetRef },
                      rule: 'lessOrEqual',
                      value: 30,
                    },
                  },
                },
              },
            ],
          },
        ],
      },
    });

    const egoRaw = fixtureRaw({ events: [eventWith('Ego')] });
    expect(codes(egoRaw)).toEqual([]);

    const missingRaw = fixtureRaw({ events: [eventWith('ghost')] });
    const dangling = validateApolloScenarioFile(missingRaw).filter(
      (d) => d.code === 'dangling-entity-ref',
    );
    expect(dangling.map((d) => d.path)).toEqual([
      '$.scenario.storyboard.stories[0].acts[0].maneuverGroups[0].maneuvers[0].events[0].actions[0].privateAction.longitudinalAction.speedAction.speedActionTarget.relativeTargetSpeed.entityRef.entityRef',
      '$.scenario.storyboard.stories[0].acts[0].maneuverGroups[0].maneuvers[0].events[0].startTrigger.conditionGroups[0].conditions[0].byEntityCondition.entityCondition.relativeDistanceCondition.entityRef.entityRef',
    ]);
  });

  it('reports duplicate entity names as errors and duplicate ids as warnings', () => {
    const duplicateName = fixtureRaw({
      entities: [
        { name: 'A', id: 1 },
        { name: 'A', id: 2 },
      ],
      privates: ['A', 'A'],
      actors: [['A'], ['A']],
    });
    const nameDiagnostics = validateApolloScenarioFile(duplicateName);
    expect(nameDiagnostics).toEqual([
      expect.objectContaining({
        severity: 'error',
        code: 'duplicate-entity-name',
        path: '$.scenario.entities.scenarioObjects[1].name',
      }),
    ]);

    const duplicateId = fixtureRaw({
      entities: [
        { name: 'A', id: 1 },
        { name: 'B', id: 1 },
      ],
    });
    expect(validateApolloScenarioFile(duplicateId)).toEqual([
      expect.objectContaining({
        severity: 'warning',
        code: 'duplicate-entity-id',
        path: '$.scenario.entities.scenarioObjects[1].id',
      }),
    ]);
  });

  it('warns on an empty polyline vertices array', () => {
    const raw = fixtureRaw({ entities: [{ name: 'A', id: 1 }], vertices: [] });
    expect(validateApolloScenarioFile(raw)).toEqual([
      expect.objectContaining({
        severity: 'warning',
        code: 'empty-polyline-vertices',
        path: '$.scenario.storyboard.init.actions.privates[0].privateActions[1].routingAction.followTrajectoryAction.trajectoryRef.trajectory.shape.polyline.vertices',
      }),
    ]);
  });
});
