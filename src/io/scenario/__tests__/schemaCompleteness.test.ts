import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { APOLLO_SCENARIO_SCHEMA, validateApolloScenarioFile } from '../schema';

const CORPUS_ROOT = resolve(import.meta.dirname, '../../../../assets/scenario_sets');

function collectScenarioFiles(root: string): string[] {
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

describe('Apollo scenario top-level schema shape', () => {
  it('keys OS proto fields by camelCase and keeps protoName metadata', () => {
    expect(APOLLO_SCENARIO_SCHEMA.fields.roadNetwork).toMatchObject({
      kind: 'ref',
      ref: 'RoadNetwork',
      protoName: 'road_network',
    });
    expect(APOLLO_SCENARIO_SCHEMA.fields.autoCarInfo).toMatchObject({
      kind: 'ref',
      ref: 'AutoCarInfo',
      protoName: 'auto_car_info',
    });
    expect(APOLLO_SCENARIO_SCHEMA.fields.gradingConfigInfo?.protoName).toBe('grading_config_info');
    expect(APOLLO_SCENARIO_SCHEMA.fields.detectDistance?.protoName).toBe('detect_distance');
    expect(APOLLO_SCENARIO_SCHEMA.fields.trafficFlow?.protoName).toBe('traffic_flow');
  });

  it('models classic and corpus extension fields', () => {
    expect(APOLLO_SCENARIO_SCHEMA.fields.mapDir?.kind).toBe('string');
    expect(APOLLO_SCENARIO_SCHEMA.fields.agent?.kind).toBe('array');
    expect(APOLLO_SCENARIO_SCHEMA.fields.trafficLights?.kind).toBe('array');
    expect(APOLLO_SCENARIO_SCHEMA.fields.gradeConfig).toMatchObject({
      kind: 'ref',
      ref: 'GradingConfig',
    });
    for (const key of [
      'intelligentObstacleConfig',
      'realisticPerceptionConfig',
      'dynamicTrafficFlowConfig',
    ]) {
      expect(APOLLO_SCENARIO_SCHEMA.fields[key]?.kind, key).toBe('object');
    }
  });
});

const hasCorpus = existsSync(CORPUS_ROOT);
const describeIfCorpus = hasCorpus ? describe : describe.skip;

describeIfCorpus('full corpus schema completeness (assets/scenario_sets)', () => {
  const files = hasCorpus ? collectScenarioFiles(CORPUS_ROOT) : [];

  it('collects all 380 scenario JSON files', () => {
    expect(files).toHaveLength(380);
  });

  it('produces no unknown-key warnings or errors for any corpus scenario', () => {
    const unknownKeys: string[] = [];
    const errors: string[] = [];
    let parsed = 0;

    for (const file of files) {
      const rel = file.replace(CORPUS_ROOT, '');
      const doc: unknown = JSON.parse(readFileSync(file, 'utf-8'));
      parsed += 1;
      for (const diagnostic of validateApolloScenarioFile(doc)) {
        const line = `${rel}: ${diagnostic.code} ${diagnostic.path} — ${diagnostic.message}`;
        if (diagnostic.code === 'unknown-key') unknownKeys.push(line);
        else if (diagnostic.severity === 'error') errors.push(line);
      }
    }

    expect(parsed).toBe(380);
    if (unknownKeys.length > 0) {
      throw new Error(
        `${unknownKeys.length} unknown-key diagnostics:\n${unknownKeys.slice(0, 20).join('\n')}`,
      );
    }
    if (errors.length > 0) {
      throw new Error(`${errors.length} error diagnostics:\n${errors.slice(0, 20).join('\n')}`);
    }
    expect(unknownKeys).toEqual([]);
    expect(errors).toEqual([]);
  });
});
