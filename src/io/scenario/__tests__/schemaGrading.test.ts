import { describe, it, expect } from 'vitest';
import {
  createDefaultDocument,
  defaultValueFor,
  getNodeAtPath,
  resolveSchemaNode,
  setAtPath,
  validateApolloScenarioFile,
  GRADING_CONDITION,
  GRADING_CONDITION_TYPE_KEYS,
  GRADING_CONFIG_CATALOG,
  GRADING_METRIC_PRESETS,
  GRADING_SCHEMA_REGISTRY,
  DEFAULT_GRADE_CONFIG_PATH,
} from '../schema';

function docWithCondition(condition: unknown): Record<string, unknown> {
  const doc = createDefaultDocument('openscenario');
  setAtPath(doc, 'scenario.gradingConfigInfo.gradeConfig', {
    metric: [
      {
        name: 'TestMetric',
        condition,
        isCritical: true,
        requireAllTimePass: true,
      },
    ],
  });
  return doc;
}

describe('grading condition schema', () => {
  it('exposes all 39 grading_condition.proto oneof variants', () => {
    expect(GRADING_CONDITION_TYPE_KEYS).toHaveLength(39);
    expect(new Set(GRADING_CONDITION_TYPE_KEYS).size).toBe(39);
    expect(Object.keys(GRADING_CONDITION.variants)).toEqual([...GRADING_CONDITION_TYPE_KEYS]);
    for (const key of GRADING_CONDITION_TYPE_KEYS) {
      expect(GRADING_CONDITION.variants[key]).toBeDefined();
    }
    expect(GRADING_CONDITION.fields?.gradePlanning).toBeDefined();
  });

  it('uses camelCase JSON keys with proto snake_case metadata', () => {
    const logical = GRADING_CONDITION.variants.logicalCondition;
    expect(logical).toMatchObject({
      kind: 'ref',
      ref: 'LogicalCondition',
      protoName: 'logical_condition',
    });
    const logicalNode = resolveSchemaNode(logical, GRADING_SCHEMA_REGISTRY);
    expect(logicalNode?.kind).toBe('object');
    if (!logicalNode || logicalNode.kind !== 'object') throw new Error('expected object');
    expect(logicalNode.fields.operatorType?.protoName).toBe('operator_type');
    expect(logicalNode.fields.subCondition?.protoName).toBe('sub_condition');

    const region = GRADING_CONDITION.variants.regionOverlapCondition;
    const regionNode = resolveSchemaNode(region, GRADING_SCHEMA_REGISTRY);
    if (!regionNode || regionNode.kind !== 'object') throw new Error('expected object');
    expect(regionNode.fields.regionCornerXy?.protoName).toBe('region_corner_xy');
    expect(regionNode.fields.requireFullyContain?.protoName).toBe('require_fully_contain');
  });

  it('carries proto defaults on condition fields', () => {
    const speedRef = getNodeAtPath(GRADING_CONDITION, 'speedCondition', GRADING_SCHEMA_REGISTRY);
    const speedNode = resolveSchemaNode(speedRef ?? undefined, GRADING_SCHEMA_REGISTRY);
    if (!speedNode || speedNode.kind !== 'object')
      throw new Error('expected SpeedCondition object');
    expect(defaultValueFor(speedNode.fields.minSpeed!, GRADING_SCHEMA_REGISTRY)).toBe(-0.5);
    expect(defaultValueFor(speedNode.fields.maxSpeed!, GRADING_SCHEMA_REGISTRY)).toBe(1000);
    expect(defaultValueFor(speedNode.fields.useScore!, GRADING_SCHEMA_REGISTRY)).toBe(false);
    expect(defaultValueFor(speedNode.fields.name!, GRADING_SCHEMA_REGISTRY)).toBe('speed');

    const defaults = defaultValueFor(speedNode, GRADING_SCHEMA_REGISTRY);
    expect(defaults).toMatchObject({
      name: 'speed',
      minSpeed: -0.5,
      maxSpeed: 1000,
      useScore: false,
      singleDeduction: 5,
      deductionUnit: 1,
    });
  });

  it('validates recursive logical conditions', () => {
    const valid = docWithCondition({
      logicalCondition: {
        operatorType: 'AND',
        subCondition: [
          { speedCondition: { minSpeed: 0, maxSpeed: 10 } },
          {
            checkpointCondition: {
              checkpoint: [
                {
                  regionOverlapCondition: {
                    regionCornerXy: [0, 0, 1, 0, 1, 1],
                    requireFullyContain: true,
                  },
                },
              ],
            },
          },
        ],
      },
    });
    expect(validateApolloScenarioFile(valid)).toEqual([]);
  });

  it('reports deep errors inside recursive logical/checkpoint conditions', () => {
    const invalid = docWithCondition({
      logicalCondition: {
        operatorType: 'AND',
        subCondition: [
          { speedCondition: { minSpeed: 'fast' } },
          {
            checkpointCondition: {
              checkpoint: [
                {
                  logicalCondition: {
                    operatorType: 'OR',
                    subCondition: [{ accelerationCondition: { maxAcceleration: 'fast' } }],
                  },
                },
              ],
            },
          },
        ],
      },
    });
    const diagnostics = validateApolloScenarioFile(invalid);
    expect(diagnostics).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'type-mismatch',
          path: '$.scenario.gradingConfigInfo.gradeConfig.metric[0].condition.logicalCondition.subCondition[0].speedCondition.minSpeed',
        }),
        expect.objectContaining({
          code: 'type-mismatch',
          path: '$.scenario.gradingConfigInfo.gradeConfig.metric[0].condition.logicalCondition.subCondition[1].checkpointCondition.checkpoint[0].logicalCondition.subCondition[0].accelerationCondition.maxAcceleration',
        }),
      ]),
    );
  });

  it('rejects a grading condition node with more than one variant key', () => {
    const invalid = docWithCondition({
      speedCondition: { minSpeed: 0 },
      onRoadCondition: {},
    });
    const diagnostics = validateApolloScenarioFile(invalid);
    expect(diagnostics).toEqual([
      expect.objectContaining({
        code: 'oneof-exclusive',
        path: '$.scenario.gradingConfigInfo.gradeConfig.metric[0].condition',
      }),
    ]);
  });

  it('validates gradePlanning alongside a condition variant', () => {
    const valid = docWithCondition({
      gradePlanning: { duration: -1, updateObstacles: true },
      crosswalkYieldCondition: { useScore: true },
    });
    expect(validateApolloScenarioFile(valid)).toEqual([]);

    const invalid = docWithCondition({
      gradePlanning: { duration: 'all' },
      crosswalkYieldCondition: {},
    });
    expect(validateApolloScenarioFile(invalid).map((d) => d.code)).toEqual(['type-mismatch']);
  });
});

describe('grading defaults catalog', () => {
  it('contains base and contest configs with known metric presets', () => {
    expect(GRADING_CONFIG_CATALOG.length).toBe(23);
    expect(GRADING_CONFIG_CATALOG[0]?.path).toBe(DEFAULT_GRADE_CONFIG_PATH);
    const paths = GRADING_CONFIG_CATALOG.map((entry) => entry.path);
    expect(new Set(paths).size).toBe(paths.length);

    const conditionKeys = new Set(Object.keys(GRADING_CONDITION.variants));
    for (const [name, preset] of Object.entries(GRADING_METRIC_PRESETS)) {
      expect(conditionKeys.has(preset.conditionKey), `${name} → ${preset.conditionKey}`).toBe(true);
      for (const alt of preset.alternativeConditionKeys ?? []) {
        expect(conditionKeys.has(alt), `${name} alt → ${alt}`).toBe(true);
      }
    }

    for (const entry of GRADING_CONFIG_CATALOG) {
      for (const name of entry.metricNames) {
        if (entry.metricOverrides?.[name]) {
          expect(conditionKeys.has(entry.metricOverrides[name].conditionKey)).toBe(true);
        } else {
          expect(GRADING_METRIC_PRESETS[name], `${entry.path} metric ${name}`).toBeDefined();
        }
      }
      for (const name of entry.templateMetricNames ?? []) {
        expect(GRADING_METRIC_PRESETS[name], `${entry.path} template ${name}`).toBeDefined();
      }
    }
  });

  it('captures the contest wrapper defaults', () => {
    const entry = GRADING_CONFIG_CATALOG.find((item) =>
      item.path.endsWith('grading_metrics_limited_time_parking.conf'),
    );
    expect(entry).toMatchObject({
      kind: 'contest',
      useScore: true,
      useTime: true,
      computeTimeMetricName: 'ContestMetric',
      computeTimeAsFirstTrue: false,
    });
    expect(entry?.metricNames).toContain('ContestMetric');
    expect(entry?.metricOverrides?.ContestMetric?.conditionKey).toBe('limitedTimeParkingCondition');
  });
});
