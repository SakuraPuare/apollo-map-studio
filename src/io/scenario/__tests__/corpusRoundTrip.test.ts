import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { ScenarioDoc, ScenarioFormat } from '@/types/scenario';
import { detectScenarioFormat, isRecord } from '../detect';
import { parseScenario, tryParseScenario } from '../parse';
import { serializeScenario } from '../serialize';

/**
 * Curated corpus fixtures (逐字节复制自 assets/scenario_sets) + 全量语料回归。
 *
 * fixtures 索引（file → 原始相对路径 / 格式 / 覆盖点）：
 * - classic-full.json             → 64d33ca5cc88d03284295d74/scenarios/64c8f4120dac19a843fd4c99.json
 *                                   classic：agent(TRACKED PEDESTRIAN) + trafficLights + startVelocity/startAcceleration
 * - classic-minimal.json          → 654cf9f68a0729bc098dd52a/scenarios/650d80788a84fb8e29b711bc.json
 *                                   classic：仅 start/end/mapDir/simulatorTime，无 agent
 * - classic-grade-config.json     → 665f4cd8d151dbe34bb51fc9/scenarios/6477374fc3480dbe79552358.json
 *                                   classic：顶层 gradeConfig + routingRequest + agent
 * - os-minimal.json               → 66c44a177f5c5f42a774527a/scenarios/66bf11487e05ad0018901831.json
 *                                   openscenario：空 entities / 无 stories
 * - os-stories-lanechange.json    → 66c448eb7f5c5f38c0745279/scenarios/66ab02aaab7a8024c4c6fb15.json
 *                                   openscenario：storyboard stories + laneChangeAction + simTime 事件触发
 * - os-distance-condition.json    → 66c44a177f5c5f42a774527a/scenarios/66bf11487e05ad0018901839.json
 *                                   openscenario：event startTrigger distanceCondition
 * - os-relative-distance.json     → 66c448eb7f5c5f38c0745279/scenarios/66bf11487e05ad00189018ec.json
 *                                   openscenario：event startTrigger relativeDistanceCondition（target=Ego）
 * - os-traffic-lights.json        → 66c44a177f5c5f42a774527a/scenarios/66bf11487e05ad001890187f.json
 *                                   openscenario：roadNetwork.trafficLights[] + detectDistance
 * - os-extension-blocks.json      → 69d52dd10e41e17bc62fda1a/scenarios/69d520a3b58e96002b6da07c.json
 *                                   openscenario：trafficFlow / intelligentObstacleConfig /
 *                                   realisticPerceptionConfig / dynamicTrafficFlowConfig
 * - os-grading-config.json        → 66c44a177f5c5f42a774527a/scenarios/66bf11487e05ad00189018f4.json
 *                                   openscenario：gradingConfigInfo.gradeConfig + detach metric
 * - os-typo-vehicle-category.json → 66c44a177f5c5f42a774527a/scenarios/66bf11487e05ad0018901876.json
 *                                   openscenario：entityObject.vehicle.vehicleCategory = "unknow"（原始拼写）
 * - os-typo-map-dir.json          → 6899bd325f65e6046e51d837/scenarios/6899bab5007073bfcbc210ba.json
 *                                   openscenario：roadNetwork.logicFile.filepath = "…/apollo_virtual_map"
 */

const FIXTURE_DIR = resolve(import.meta.dirname, '../__fixtures__');
const CORPUS_ROOT = resolve(import.meta.dirname, '../../../../assets/scenario_sets');

interface FixtureEntry {
  file: string;
  /** 相对 assets/scenario_sets 的原始路径（逐字节复制的来源）。 */
  source: string;
  format: ScenarioFormat;
  notes: string;
}

const FIXTURES: readonly FixtureEntry[] = [
  {
    file: 'classic-full.json',
    source: '64d33ca5cc88d03284295d74/scenarios/64c8f4120dac19a843fd4c99.json',
    format: 'classic',
    notes: 'classic：agent(TRACKED PEDESTRIAN)+trafficLights+startVelocity/startAcceleration',
  },
  {
    file: 'classic-minimal.json',
    source: '654cf9f68a0729bc098dd52a/scenarios/650d80788a84fb8e29b711bc.json',
    format: 'classic',
    notes: 'classic：仅 start/end/mapDir/simulatorTime，无 agent',
  },
  {
    file: 'classic-grade-config.json',
    source: '665f4cd8d151dbe34bb51fc9/scenarios/6477374fc3480dbe79552358.json',
    format: 'classic',
    notes: 'classic：顶层 gradeConfig + routingRequest + agent',
  },
  {
    file: 'os-minimal.json',
    source: '66c44a177f5c5f42a774527a/scenarios/66bf11487e05ad0018901831.json',
    format: 'openscenario',
    notes: 'openscenario：空 entities / 无 stories',
  },
  {
    file: 'os-stories-lanechange.json',
    source: '66c448eb7f5c5f38c0745279/scenarios/66ab02aaab7a8024c4c6fb15.json',
    format: 'openscenario',
    notes: 'openscenario：storyboard stories + laneChangeAction + simTime 事件触发',
  },
  {
    file: 'os-distance-condition.json',
    source: '66c44a177f5c5f42a774527a/scenarios/66bf11487e05ad0018901839.json',
    format: 'openscenario',
    notes: 'openscenario：event startTrigger distanceCondition',
  },
  {
    file: 'os-relative-distance.json',
    source: '66c448eb7f5c5f38c0745279/scenarios/66bf11487e05ad00189018ec.json',
    format: 'openscenario',
    notes: 'openscenario：event startTrigger relativeDistanceCondition（target=Ego）',
  },
  {
    file: 'os-traffic-lights.json',
    source: '66c44a177f5c5f42a774527a/scenarios/66bf11487e05ad001890187f.json',
    format: 'openscenario',
    notes: 'openscenario：roadNetwork.trafficLights[] + detectDistance',
  },
  {
    file: 'os-extension-blocks.json',
    source: '69d52dd10e41e17bc62fda1a/scenarios/69d520a3b58e96002b6da07c.json',
    format: 'openscenario',
    notes:
      'openscenario：trafficFlow / intelligentObstacleConfig / realisticPerceptionConfig / dynamicTrafficFlowConfig',
  },
  {
    file: 'os-grading-config.json',
    source: '66c44a177f5c5f42a774527a/scenarios/66bf11487e05ad00189018f4.json',
    format: 'openscenario',
    notes: 'openscenario：gradingConfigInfo.gradeConfig + detach metric',
  },
  {
    file: 'os-typo-vehicle-category.json',
    source: '66c44a177f5c5f42a774527a/scenarios/66bf11487e05ad0018901876.json',
    format: 'openscenario',
    notes: 'openscenario：vehicleCategory = "unknow"（原始拼写）',
  },
  {
    file: 'os-typo-map-dir.json',
    source: '6899bd325f65e6046e51d837/scenarios/6899bab5007073bfcbc210ba.json',
    format: 'openscenario',
    notes: 'openscenario：logicFile.filepath = "…/apollo_virtual_map"（原始拼写）',
  },
];

/** Apollo-only / 未建模块：编辑已建模字段后必须逐字节保持原样。 */
const APOLLO_ONLY_KEYS = [
  'intelligentObstacleConfig',
  'realisticPerceptionConfig',
  'dynamicTrafficFlowConfig',
  'trafficFlow',
  'detectDistance',
  'gradingConfigInfo',
  'gradeConfig',
] as const;

/** 每个 Apollo-only 块至少有一个 fixture 显式覆盖（路径相对 scenario）。 */
const APOLLO_ONLY_BLOCKS: ReadonlyArray<{
  fixture: string;
  paths: readonly (readonly (string | number)[])[];
}> = [
  {
    fixture: 'os-extension-blocks.json',
    paths: [
      ['trafficFlow'],
      ['intelligentObstacleConfig'],
      ['realisticPerceptionConfig'],
      ['dynamicTrafficFlowConfig'],
    ],
  },
  { fixture: 'os-traffic-lights.json', paths: [['detectDistance']] },
  {
    fixture: 'os-grading-config.json',
    paths: [['gradingConfigInfo'], ['gradingConfigInfo', 'gradeConfig']],
  },
  { fixture: 'classic-grade-config.json', paths: [['gradeConfig']] },
];

const EDIT = {
  ego: { dx: 12.5, dy: -8.25 },
  obstacle: { dx: 3.5, dy: -0.75, dimensions: { length: 6.5, width: 2.25, height: 1.75 } },
  light: { dx: 4.25, dy: -1.5 },
} as const;

function readJsonObject(file: string): Record<string, unknown> {
  const parsed: unknown = JSON.parse(readFileSync(file, 'utf-8'));
  if (!isRecord(parsed)) throw new Error(`expected JSON object: ${file}`);
  return parsed;
}

function readFixture(file: string): Record<string, unknown> {
  return readJsonObject(join(FIXTURE_DIR, file));
}

function scenarioOf(doc: Record<string, unknown>): Record<string, unknown> {
  return isRecord(doc.scenario) ? doc.scenario : {};
}

function getAtPath(root: unknown, path: readonly (string | number)[]): unknown {
  let cur: unknown = root;
  for (const seg of path) {
    if (typeof seg === 'number') {
      if (!Array.isArray(cur)) return undefined;
      cur = cur[seg];
    } else {
      if (!isRecord(cur)) return undefined;
      cur = cur[seg];
    }
  }
  return cur;
}

/** 编辑已建模字段：ego 起点、首个障碍物位置/尺寸、首个红绿灯位置。 */
function applyModeledEdits(doc: ScenarioDoc): void {
  const start = doc.ego.start!;
  doc.ego.start = { ...start, x: start.x + EDIT.ego.dx, y: start.y + EDIT.ego.dy };
  if (doc.obstacles.length > 0) {
    const first = doc.obstacles[0]!;
    first.position = {
      ...first.position,
      x: first.position.x + EDIT.obstacle.dx,
      y: first.position.y + EDIT.obstacle.dy,
    };
    first.dimensions = { ...EDIT.obstacle.dimensions };
  }
  if (doc.trafficLights.length > 0) {
    const first = doc.trafficLights[0]!;
    first.location = {
      ...first.location,
      x: first.location.x + EDIT.light.dx,
      y: first.location.y + EDIT.light.dy,
    };
  }
}

function collectCorpusScenarioFiles(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      const st = statSync(full);
      if (st.isDirectory()) {
        walk(full);
      } else if (name.endsWith('.json') && name !== 'scenario_set.json' && st.size > 0) {
        out.push(full);
      }
    }
  };
  walk(root);
  return out.sort();
}

describe('scenario corpus fixtures: lossless parse -> serialize round-trip', () => {
  for (const entry of FIXTURES) {
    it(`${entry.file}: parse -> serialize deep-equals the original JSON`, () => {
      const original = readFixture(entry.file);
      expect(detectScenarioFormat(original)).toBe(entry.format);

      const doc = tryParseScenario(original);
      if (!doc) throw new Error(`tryParseScenario rejected ${entry.file}`);
      expect(doc.format).toBe(entry.format);

      expect(serializeScenario(doc)).toEqual(original);
    });
  }
});

describe('scenario corpus fixtures: modeled edits survive serialize -> reparse', () => {
  for (const entry of FIXTURES) {
    it(`${entry.file}: edits ego/obstacle/light and keeps raw structure`, () => {
      const original = readFixture(entry.file);
      const originalScenario = scenarioOf(original);

      const doc = parseScenario(original);
      const editedStart = {
        x: doc.ego.start!.x + EDIT.ego.dx,
        y: doc.ego.start!.y + EDIT.ego.dy,
      };
      const firstObstacle = doc.obstacles[0];
      const editedObstacle = firstObstacle
        ? {
            x: firstObstacle.position.x + EDIT.obstacle.dx,
            y: firstObstacle.position.y + EDIT.obstacle.dy,
          }
        : null;
      const firstLight = doc.trafficLights[0];
      const editedLight = firstLight
        ? {
            x: firstLight.location.x + EDIT.light.dx,
            y: firstLight.location.y + EDIT.light.dy,
          }
        : null;

      applyModeledEdits(doc);
      const serialized = serializeScenario(doc);
      const serializedScenario = scenarioOf(serialized);

      // 不增删 scenario 顶层键；Apollo-only / 未建模块原样保留。
      expect(Object.keys(serializedScenario).sort()).toEqual(Object.keys(originalScenario).sort());
      for (const key of APOLLO_ONLY_KEYS) {
        if (key in originalScenario) {
          expect(serializedScenario[key]).toEqual(originalScenario[key]);
        }
      }

      const reparsed = parseScenario(serialized);
      expect(reparsed.ego.start!.x).toBeCloseTo(editedStart.x, 6);
      expect(reparsed.ego.start!.y).toBeCloseTo(editedStart.y, 6);
      if (editedObstacle) {
        expect(reparsed.obstacles[0]!.position.x).toBeCloseTo(editedObstacle.x, 6);
        expect(reparsed.obstacles[0]!.position.y).toBeCloseTo(editedObstacle.y, 6);
        expect(reparsed.obstacles[0]!.dimensions).toEqual(EDIT.obstacle.dimensions);
      }
      if (editedLight) {
        expect(reparsed.trafficLights[0]!.location.x).toBeCloseTo(editedLight.x, 6);
        expect(reparsed.trafficLights[0]!.location.y).toBeCloseTo(editedLight.y, 6);
      }
    });
  }
});

describe('scenario corpus fixtures: Apollo-only extension blocks untouched by edits', () => {
  for (const group of APOLLO_ONLY_BLOCKS) {
    it(`${group.fixture}: ${group.paths.map((p) => p.join('.')).join(', ')} survive`, () => {
      const original = readFixture(group.fixture);
      const originalScenario = scenarioOf(original);
      for (const path of group.paths) {
        expect(getAtPath(originalScenario, path)).toBeDefined();
      }

      const doc = parseScenario(original);
      applyModeledEdits(doc);
      const serializedScenario = scenarioOf(serializeScenario(doc));

      for (const path of group.paths) {
        expect(getAtPath(serializedScenario, path)).toEqual(getAtPath(originalScenario, path));
      }
    });
  }
});

describe('scenario corpus fixtures: storyboard event edits survive reparse', () => {
  it('os-stories-lanechange: laneChange action + simTime trigger edits', () => {
    const doc = parseScenario(readFixture('os-stories-lanechange.json'));
    const ev = doc.obstacles[0]!.events[0]!;
    expect(ev.action.kind).toBe('laneChange');
    if (ev.action.kind === 'laneChange') {
      ev.action.relativeTargetLane = -1;
      ev.action.dynamicsDimension = 'time';
      ev.action.dynamicsValue = 2.5;
    }
    expect(ev.trigger?.kind).toBe('simulationTime');
    if (ev.trigger) ev.trigger.value = 6;

    const reparsed = parseScenario(serializeScenario(doc));
    const rev = reparsed.obstacles[0]!.events[0]!;
    expect(rev.action).toMatchObject({
      kind: 'laneChange',
      relativeTargetLane: -1,
      dynamicsDimension: 'time',
      dynamicsValue: 2.5,
    });
    expect(rev.trigger).toMatchObject({ kind: 'simulationTime', rule: 'greaterOrEqual', value: 6 });
  });

  it('os-distance-condition: speed action + distance trigger edits', () => {
    const doc = parseScenario(readFixture('os-distance-condition.json'));
    const ev = doc.obstacles[0]!.events[0]!;
    expect(ev.action.kind).toBe('speed');
    if (ev.action.kind === 'speed') {
      ev.action.targetSpeed = 3.5;
      ev.action.dynamicsValue = 1.25;
    }
    expect(ev.trigger?.kind).toBe('distance');
    if (ev.trigger && ev.trigger.kind === 'distance') {
      ev.trigger.value = 7.5;
      ev.trigger.rule = 'greaterOrEqual';
      ev.trigger.position = { x: 559900.5, y: 4157600.25 };
    }

    const reparsed = parseScenario(serializeScenario(doc));
    const rev = reparsed.obstacles[0]!.events[0]!;
    expect(rev.action).toMatchObject({
      kind: 'speed',
      targetSpeed: 3.5,
      dynamicsDimension: 'distance',
      dynamicsShape: 'linear',
      dynamicsValue: 1.25,
    });
    expect(rev.trigger).toMatchObject({
      kind: 'distance',
      rule: 'greaterOrEqual',
      value: 7.5,
      relativeDistanceType: 'euclidianDistance',
    });
    expect(rev.trigger?.position?.x).toBeCloseTo(559900.5, 6);
    expect(rev.trigger?.position?.y).toBeCloseTo(4157600.25, 6);
  });

  it('os-relative-distance: relativeDistance trigger target/rule/value edits', () => {
    const doc = parseScenario(readFixture('os-relative-distance.json'));
    const ev = doc.obstacles[0]!.events[0]!;
    expect(ev.trigger?.kind).toBe('relativeDistance');
    if (ev.trigger) {
      ev.trigger.value = 15.5;
      ev.trigger.rule = 'greaterOrEqual';
      ev.trigger.targetRef = '12547';
    }

    const reparsed = parseScenario(serializeScenario(doc));
    const rev = reparsed.obstacles[0]!.events[0]!;
    expect(rev.trigger).toMatchObject({
      kind: 'relativeDistance',
      rule: 'greaterOrEqual',
      value: 15.5,
      targetRef: '12547',
      relativeDistanceType: 'euclidianDistance',
    });
  });
});

describe('scenario corpus fixtures: corpus typo variants stay intact through edits', () => {
  it('os-typo-vehicle-category: "unknow" survives edit and parses as vehicle', () => {
    const original = readFixture('os-typo-vehicle-category.json');
    const categoryPath = [
      'scenario',
      'entities',
      'scenarioObjects',
      0,
      'entityObject',
      'vehicle',
      'vehicleCategory',
    ] as const;
    expect(getAtPath(original, categoryPath)).toBe('unknow');

    const doc = parseScenario(original);
    expect(doc.obstacles[0]!.kind).toBe('vehicle');
    applyModeledEdits(doc);
    const out = serializeScenario(doc);

    expect(getAtPath(out, categoryPath)).toBe('unknow');
    expect(parseScenario(out).obstacles[0]!.kind).toBe('vehicle');
  });

  it('os-typo-map-dir: "apollo_virtual_map" filepath survives edit', () => {
    const original = readFixture('os-typo-map-dir.json');
    const path = ['scenario', 'roadNetwork', 'logicFile', 'filepath'] as const;
    expect(getAtPath(original, path)).toBe('modules/map/data/apollo_virtual_map');

    const doc = parseScenario(original);
    expect(doc.meta.mapDir).toBe('modules/map/data/apollo_virtual_map');
    applyModeledEdits(doc);
    const out = serializeScenario(doc);

    expect(getAtPath(out, path)).toBe('modules/map/data/apollo_virtual_map');
  });
});

const hasCorpus = existsSync(CORPUS_ROOT);
const describeIfCorpus = hasCorpus ? describe : describe.skip;

describeIfCorpus('full Apollo scenario corpus (assets/scenario_sets)', () => {
  const files = hasCorpus ? collectCorpusScenarioFiles(CORPUS_ROOT) : [];

  it('collects all 380 scenario JSON files', () => {
    expect(files).toHaveLength(380);
  });

  it('parse -> serialize is lossless for every corpus scenario', () => {
    const failures: string[] = [];
    let parsed = 0;

    for (const file of files) {
      let original: unknown;
      try {
        original = JSON.parse(readFileSync(file, 'utf-8'));
      } catch {
        continue; // not valid JSON — skip
      }
      if (detectScenarioFormat(original) === null) continue;
      parsed++;

      try {
        const doc = tryParseScenario(original);
        if (!doc) throw new Error('tryParseScenario returned null');
        const out = serializeScenario(doc);
        expect(out).toEqual(original);
      } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        failures.push(`  ${file.replace(CORPUS_ROOT, '')}: ${reason.slice(0, 400)}`);
      }
    }

    if (failures.length > 0) {
      throw new Error(
        `${failures.length}/${parsed} corpus scenarios failed round-trip:\n${failures
          .slice(0, 10)
          .join('\n')}`,
      );
    }
    expect(parsed).toBe(380);
  });
});
