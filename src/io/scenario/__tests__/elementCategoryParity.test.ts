import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { makeObstacle, obstacleDefaultDimensions } from '../factory';
import { classicTypeToKind, parseScenario } from '../parse';
import { validateApolloScenarioFile } from '../schema';
import { serializeScenario } from '../serialize';

const ASSETS = resolve(import.meta.dirname, '../../../../assets/scenario_sets');

function loadAsset(relativePath: string): Record<string, unknown> {
  const parsed: unknown = JSON.parse(readFileSync(resolve(ASSETS, relativePath), 'utf-8'));
  return parsed as Record<string, unknown>;
}

function at<T = unknown>(root: unknown, ...path: Array<string | number>): T {
  let cur: unknown = root;
  for (const seg of path) {
    if (typeof seg === 'number') cur = (cur as unknown[])[seg];
    else cur = (cur as Record<string, unknown>)[seg];
  }
  return cur as T;
}

function boundingBox(length: number, width: number, height: number): Record<string, unknown> {
  return { boundingBox: { dimensions: { length, width, height } } };
}

function vehicleEntity(category: string): Record<string, unknown> {
  return { vehicle: { vehicleCategory: category, ...boundingBox(4.5, 2, 1.5) } };
}

function pedestrianEntity(category: string): Record<string, unknown> {
  return { pedestrian: { pedestrianCategory: category, ...boundingBox(0.5, 0.5, 1.8) } };
}

function miscObjectEntity(category: string): Record<string, unknown> {
  return { miscObject: { miscObjectCategory: category, ...boundingBox(1, 1, 1) } };
}

function privateFor(name: string): Record<string, unknown> {
  return {
    entityRef: { entityRef: name },
    privateActions: [{ teleportAction: { position: { worldPosition: { x: 0, y: 0 } } } }],
  };
}

function osRaw(
  entries: Array<{ name: string; id: number; entityObject: Record<string, unknown> }>,
): Record<string, unknown> {
  return {
    id: 'element-category-parity',
    type: 'worldsim',
    mapId: 'map-1',
    tags: [],
    scenario: {
      roadNetwork: { logicFile: { filepath: 'modules/map/data/test' } },
      entities: { scenarioObjects: entries },
      storyboard: {
        init: { actions: { privates: entries.map((entry) => privateFor(entry.name)) } },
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
      autoCarInfo: { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } },
    },
  };
}

function classicAgent(id: number, type: string): Record<string, unknown> {
  return {
    id,
    width: 2,
    length: 4.5,
    height: 1.5,
    type,
    motiontype: 'STATIC',
    startPosition: { x: 0, y: 0, heading: 0, speed: 0 },
  };
}

function classicRaw(agents: Record<string, unknown>[]): Record<string, unknown> {
  return {
    id: 'classic-category-parity',
    type: 'worldsim',
    mapId: 'map-1',
    tags: [],
    scenario: {
      start: { x: 0, y: 0, heading: 0 },
      end: { x: 10, y: 0 },
      mapDir: 'modules/map/data/test',
      simulatorTime: 100,
      agent: agents,
    },
  };
}

function errorDiagnostics(raw: unknown) {
  return validateApolloScenarioFile(raw).filter((d) => d.severity === 'error');
}

describe('OS entity categories and kinds', () => {
  it.each([
    ['car', 'vehicle'],
    ['truck', 'vehicle'],
    ['van', 'vehicle'],
    ['unknow', 'vehicle'],
    ['bicycle', 'bicycle'],
    ['Bicycle', 'bicycle'],
  ])('vehicle %s → kind %s with literal category preserved', (category, kind) => {
    const raw = osRaw([{ name: 'veh-1', id: 101, entityObject: vehicleEntity(category) }]);
    const doc = parseScenario(raw);
    const obstacle = doc.obstacles[0]!;
    expect(obstacle.kind).toBe(kind);
    expect(obstacle.category).toBe(category);

    const out = serializeScenario(doc);
    expect(out).toEqual(raw);
    const reparsed = parseScenario(out).obstacles[0]!;
    expect(reparsed.kind).toBe(kind);
    expect(reparsed.category).toBe(category);
  });

  it.each(['animal', 'pedestrian', 'wheelchair'])(
    'pedestrian %s keeps its category and round-trips exactly',
    (category) => {
      const raw = osRaw([{ name: 'ped-1', id: 102, entityObject: pedestrianEntity(category) }]);
      const doc = parseScenario(raw);
      const obstacle = doc.obstacles[0]!;
      expect(obstacle.kind).toBe('pedestrian');
      expect(obstacle.category).toBe(category);
      expect(serializeScenario(doc)).toEqual(raw);
    },
  );

  it('unknownUnmovableObject maps to staticObstacle with no category and round-trips', () => {
    const raw = osRaw([
      {
        name: 'static-1',
        id: 103,
        entityObject: { unknownUnmovableObject: boundingBox(2, 1, 1.5) },
      },
    ]);
    const doc = parseScenario(raw);
    const obstacle = doc.obstacles[0]!;
    expect(obstacle.kind).toBe('staticObstacle');
    expect(obstacle.category).toBeUndefined();
    expect(obstacle.dimensions).toEqual({ length: 2, width: 1, height: 1.5 });

    const out = serializeScenario(doc);
    expect(out).toEqual(raw);
    expect(parseScenario(out).obstacles[0]!.category).toBeUndefined();
    expect(errorDiagnostics(out)).toEqual([]);
  });
});

describe('OS miscObject categories and authoring extensions', () => {
  it.each(['barrier', 'railing', 'trafficCone', 'parkingBarrier'])(
    'miscObject %s parses, round-trips exactly, and validates without errors',
    (category) => {
      const raw = osRaw([{ name: 'misc-1', id: 201, entityObject: miscObjectEntity(category) }]);
      const doc = parseScenario(raw);
      const obstacle = doc.obstacles[0]!;
      expect(obstacle.kind).toBe('miscObject');
      expect(obstacle.category).toBe(category);

      const out = serializeScenario(doc);
      expect(out).toEqual(raw);
      expect(errorDiagnostics(out)).toEqual([]);

      const reparsed = parseScenario(out).obstacles[0]!;
      expect(reparsed.kind).toBe('miscObject');
      expect(reparsed.category).toBe(category);
    },
  );

  it('edits category barrier → trafficCone and dimensions without collapsing to none', () => {
    const raw = osRaw([
      {
        name: 'misc-edit',
        id: 202,
        entityObject: {
          miscObject: { miscObjectCategory: 'barrier', ...boundingBox(3, 0.5, 1) },
        },
      },
    ]);
    const doc = parseScenario(raw);
    const obstacle = doc.obstacles[0]!;
    obstacle.category = 'trafficCone';
    obstacle.dimensions = { length: 0.4, width: 0.4, height: 0.7 };

    const out = serializeScenario(doc);
    expect(
      at(
        out,
        'scenario',
        'entities',
        'scenarioObjects',
        0,
        'entityObject',
        'miscObject',
        'miscObjectCategory',
      ),
    ).toBe('trafficCone');
    expect(
      at(
        out,
        'scenario',
        'entities',
        'scenarioObjects',
        0,
        'entityObject',
        'miscObject',
        'boundingBox',
        'dimensions',
      ),
    ).toEqual({ length: 0.4, width: 0.4, height: 0.7 });
    expect(errorDiagnostics(out)).toEqual([]);

    const reparsed = parseScenario(out).obstacles[0]!;
    expect(reparsed.kind).toBe('miscObject');
    expect(reparsed.category).toBe('trafficCone');
    expect(reparsed.dimensions).toEqual({ length: 0.4, width: 0.4, height: 0.7 });
  });

  it('new miscObject obstacle keeps trafficCone category and cone dimensions on serialize', () => {
    const raw = osRaw([
      {
        name: 'existing-static',
        id: 1,
        entityObject: { unknownUnmovableObject: boundingBox(1, 1, 1) },
      },
    ]);
    const doc = parseScenario(raw);
    doc.obstacles.push(makeObstacle('miscObject', { x: 3, y: 4, h: 0 }, 203, 'trafficCone'));
    const out = serializeScenario(doc);

    expect(at<unknown[]>(out, 'scenario', 'entities', 'scenarioObjects')).toHaveLength(2);
    expect(
      at(
        out,
        'scenario',
        'entities',
        'scenarioObjects',
        1,
        'entityObject',
        'miscObject',
        'miscObjectCategory',
      ),
    ).toBe('trafficCone');
    expect(
      at(
        out,
        'scenario',
        'entities',
        'scenarioObjects',
        1,
        'entityObject',
        'miscObject',
        'boundingBox',
        'dimensions',
      ),
    ).toEqual({ length: 0.4, width: 0.4, height: 0.7 });
    expect(errorDiagnostics(out)).toEqual([]);

    const reparsed = parseScenario(out).obstacles[1]!;
    expect(reparsed.kind).toBe('miscObject');
    expect(reparsed.category).toBe('trafficCone');
  });
});

describe('classic agent types', () => {
  it('maps all agent types to expected kinds and preserves raw literals (including BIG_TRUCK)', () => {
    const types = [
      'VEHICLE',
      'PEDESTRIAN',
      'BICYCLE',
      'UNKNOWN_UNMOVABLE',
      'UNKNOWN_MOVABLE',
      'BIG_TRUCK',
    ];
    const expectedKinds = [
      'vehicle',
      'pedestrian',
      'bicycle',
      'staticObstacle',
      'unknown',
      'vehicle',
    ];
    const raw = classicRaw(types.map((type, index) => classicAgent(500 + index, type)));
    const doc = parseScenario(raw);

    expect(doc.format).toBe('classic');
    expect(doc.obstacles.map((o) => o.kind)).toEqual(expectedKinds);

    const out = serializeScenario(doc);
    expect(out).toEqual(raw);
    expect(at<Record<string, unknown>[]>(out, 'scenario', 'agent').map((a) => a.type)).toEqual(
      types,
    );
    expect(parseScenario(out).obstacles.map((o) => o.kind)).toEqual(expectedKinds);
  });

  it('normalizes case/whitespace and maps BIG_TRUCK in classicTypeToKind', () => {
    expect(classicTypeToKind('big_truck')).toBe('vehicle');
    expect(classicTypeToKind('  VEHICLE ')).toBe('vehicle');
    expect(classicTypeToKind('Pedestrian')).toBe('pedestrian');
    expect(classicTypeToKind('unknown_movable')).toBe('unknown');
    expect(classicTypeToKind('SOMETHING_ELSE')).toBe('unknown');
  });

  it('new classic vehicle writes VEHICLE and kind switches rewrite unknown type', () => {
    const raw = classicRaw([classicAgent(601, 'ALIEN')]);
    const doc = parseScenario(raw);
    expect(doc.obstacles[0]!.kind).toBe('unknown');
    expect(serializeScenario(doc)).toEqual(raw);

    doc.obstacles.push(makeObstacle('vehicle', { x: 1, y: 2, h: 0 }, 602));
    doc.obstacles[0]!.kind = 'vehicle';
    const out = serializeScenario(doc);
    const agents = at<Record<string, unknown>[]>(out, 'scenario', 'agent');
    expect(agents[0]!.type).toBe('VEHICLE');
    expect(agents[1]!.type).toBe('VEHICLE');
    expect(parseScenario(out).obstacles.map((o) => o.kind)).toEqual(['vehicle', 'vehicle']);
  });
});

describe('makeObstacle category-aware defaults', () => {
  it('applies miscObject category-aware dims while keeping 3-arg defaults', () => {
    const cone = makeObstacle('miscObject', { x: 1, y: 2, h: 0.5 }, 42, 'trafficCone');
    expect(cone.kind).toBe('miscObject');
    expect(cone.category).toBe('trafficCone');
    expect(cone.dimensions).toEqual({ length: 0.4, width: 0.4, height: 0.7 });
    expect(cone.position).toEqual({ x: 1, y: 2, h: 0.5 });

    const barrier = makeObstacle('miscObject', { x: 0, y: 0 }, 43, 'barrier');
    expect(barrier.category).toBe('barrier');
    expect(barrier.dimensions).toEqual({ length: 3, width: 0.5, height: 1 });

    const parkingBarrier = makeObstacle('miscObject', { x: 0, y: 0 }, 44, 'parkingBarrier');
    expect(parkingBarrier.category).toBe('parkingBarrier');
    expect(parkingBarrier.dimensions).toEqual({ length: 3, width: 0.3, height: 1 });

    const plain = makeObstacle('miscObject', { x: 0, y: 0 }, 45);
    expect(plain.category).toBeUndefined();
    expect(plain.dimensions).toEqual({ length: 1, width: 1, height: 1 });

    expect(makeObstacle('vehicle', { x: 0, y: 0 }, 46).dimensions).toEqual({
      length: 4.5,
      width: 2,
      height: 1.5,
    });
    expect(obstacleDefaultDimensions('miscObject', 'parkingBarrier')).toEqual({
      length: 3,
      width: 0.3,
      height: 1,
    });
    expect(obstacleDefaultDimensions('miscObject', 'unknownCategory')).toEqual({
      length: 1,
      width: 1,
      height: 1,
    });
  });
});

describe('official assets representative round-trip', () => {
  it('classic asset with trafficFlow keeps literal agent types and full raw', () => {
    const raw = loadAsset('64d33ca5cc88d03284295d74/scenarios/64c8f5820dac19a843fd4c9c.json');
    expect(at(raw, 'scenario', 'trafficFlow')).toBe(true);
    const doc = parseScenario(raw);
    expect(doc.obstacles.map((o) => o.kind)).toEqual(['vehicle', 'vehicle']);
    expect(serializeScenario(doc)).toEqual(raw);
  });

  it('construction asset keeps 36 static obstacles + 2 vehicles exactly', () => {
    const raw = loadAsset('6a803b6888402142a8986548/scenarios/6a31693721269e001ddca12d.json');
    const doc = parseScenario(raw);
    expect(doc.obstacles).toHaveLength(38);
    const counts: Record<string, number> = {};
    for (const obstacle of doc.obstacles) {
      counts[obstacle.kind] = (counts[obstacle.kind] ?? 0) + 1;
    }
    expect(counts).toEqual({ staticObstacle: 36, vehicle: 2 });
    expect(serializeScenario(doc)).toEqual(raw);
  });
});
