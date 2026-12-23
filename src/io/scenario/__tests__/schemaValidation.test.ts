import { describe, it, expect } from 'vitest';
import {
  APOLLO_SCENARIO_REGISTRY,
  APOLLO_SCENARIO_SCHEMA,
  createDefaultDocument,
  defaultValueFor,
  getNodeAtPath,
  getValueAtPath,
  setAtPath,
  unsetAtPath,
  validateApolloScenarioFile,
  validateSchema,
  type SchemaNode,
  type SchemaRegistry,
} from '../schema';

describe('schema primitive validation', () => {
  it('reports missing required fields, wrong types, bad enums and unknown keys', () => {
    const node: SchemaNode = {
      kind: 'object',
      fields: {
        name: { kind: 'string', required: true },
        count: { kind: 'number', integer: true },
        mode: { kind: 'enum', values: ['a', 'b'] },
      },
    };
    const diagnostics = validateSchema({ count: 1.5, mode: 'c', extra: true }, node);
    expect(diagnostics.map((d) => [d.code, d.path, d.severity])).toEqual([
      ['unknown-key', '$.extra', 'warning'],
      ['missing-required', '$.name', 'error'],
      ['type-mismatch', '$.count', 'error'],
      ['enum-invalid', '$.mode', 'error'],
    ]);
  });

  it('enforces oneOf exactly-one-key semantics', () => {
    const node: SchemaNode = {
      kind: 'oneOf',
      variants: {
        a: { kind: 'string' },
        b: { kind: 'number' },
      },
    };
    expect(validateSchema({}, node).map((d) => d.code)).toEqual(['oneof-exclusive']);
    expect(validateSchema({ a: 'x', b: 1 }, node).map((d) => d.code)).toEqual(['oneof-exclusive']);
    expect(validateSchema({ a: 'x' }, node)).toEqual([]);
  });

  it('honours required on ref fields when the target node is not itself required', () => {
    const registry: SchemaRegistry = {
      Child: { kind: 'object', fields: { value: { kind: 'number', required: true } } },
      Root: {
        kind: 'object',
        fields: { child: { kind: 'ref', ref: 'Child', required: true } },
      },
    };
    expect(validateSchema({}, 'Root', registry)).toEqual([
      expect.objectContaining({ code: 'missing-required', path: '$.child' }),
    ]);
    expect(validateSchema({ child: { value: 1 } }, 'Root', registry)).toEqual([]);
  });

  it('reports unresolved refs as ref-not-found', () => {
    expect(validateSchema({}, 'Missing', {}).map((d) => d.code)).toEqual(['ref-not-found']);
  });
});

describe('schema defaults', () => {
  it('builds primitive and object skeletons from required/default metadata', () => {
    expect(defaultValueFor({ kind: 'number', required: true })).toBe(0);
    expect(defaultValueFor({ kind: 'string', required: true })).toBe('');
    expect(defaultValueFor({ kind: 'boolean', required: true })).toBe(false);
    expect(defaultValueFor({ kind: 'enum', values: ['a', 'b'], required: true })).toBe('a');
    expect(defaultValueFor({ kind: 'number', default: 7 })).toBe(7);

    const node: SchemaNode = {
      kind: 'object',
      fields: {
        a: { kind: 'string', required: true },
        b: { kind: 'number', default: 3 },
        c: { kind: 'array', items: { kind: 'string' } },
        d: { kind: 'object', fields: { e: { kind: 'boolean', default: true } } },
      },
    };
    expect(defaultValueFor(node)).toEqual({ a: '', b: 3, d: { e: true } });
  });

  it('expands a oneOf default variant', () => {
    const node: SchemaNode = {
      kind: 'oneOf',
      variants: {
        a: { kind: 'string' },
        b: { kind: 'object', fields: { x: { kind: 'number', required: true } } },
      },
      defaultVariant: 'b',
    };
    expect(defaultValueFor(node)).toEqual({ b: { x: 0 } });
  });

  it('createDefaultDocument yields schema-clean skeletons for both formats', () => {
    for (const format of ['openscenario', 'classic'] as const) {
      expect(validateApolloScenarioFile(createDefaultDocument(format))).toEqual([]);
    }
  });
});

describe('schema path helpers', () => {
  it('navigates schema nodes through refs, oneOf and arrays', () => {
    const node = getNodeAtPath(
      APOLLO_SCENARIO_SCHEMA,
      'entities.scenarioObjects[].entityObject.vehicle.boundingBox.dimensions.length',
      APOLLO_SCENARIO_REGISTRY,
    );
    expect(node).toMatchObject({ kind: 'number', protoName: 'length' });

    const nodeWithIndex = getNodeAtPath(
      APOLLO_SCENARIO_SCHEMA,
      'entities.scenarioObjects[0].entityObject.vehicle.boundingBox.dimensions.width',
      APOLLO_SCENARIO_REGISTRY,
    );
    expect(nodeWithIndex).toMatchObject({ kind: 'number', protoName: 'width' });

    expect(
      getNodeAtPath(APOLLO_SCENARIO_SCHEMA, 'storyboard.notAField', APOLLO_SCENARIO_REGISTRY),
    ).toBeNull();
  });

  it('reads, writes and deletes JSON values by path', () => {
    const value: Record<string, unknown> = {
      scenario: { entities: { scenarioObjects: [{ name: 'a', id: 1 }] } },
    };
    expect(getValueAtPath(value, 'scenario.entities.scenarioObjects[0].name')).toBe('a');
    expect(setAtPath(value, 'scenario.entities.scenarioObjects[0].name', 'b')).toBe(true);
    expect(getValueAtPath(value, 'scenario.entities.scenarioObjects[0].name')).toBe('b');

    expect(setAtPath(value, 'scenario.entities.scenarioObjects[1]', { name: 'c', id: 2 })).toBe(
      true,
    );
    expect(getValueAtPath(value, 'scenario.entities.scenarioObjects[1].name')).toBe('c');

    expect(unsetAtPath(value, 'scenario.entities.scenarioObjects[0]')).toBe(true);
    expect(getValueAtPath(value, 'scenario.entities.scenarioObjects[1]')).toBeUndefined();
    expect(getValueAtPath(value, 'scenario.entities.scenarioObjects[0].name')).toBe('c');

    expect(unsetAtPath(value, 'scenario.entities.scenarioObjects[0].name')).toBe(true);
    expect(getValueAtPath(value, 'scenario.entities.scenarioObjects[0].name')).toBeUndefined();

    expect(setAtPath(value, 'scenario.entities.scenarioObjects[5].name', 'x')).toBe(false);
    expect(unsetAtPath(value, 'scenario.entities.scenarioObjects[5].name')).toBe(false);
  });
});

describe('grading metric selection mutual exclusion', () => {
  it('rejects selectDefaultMetric together with deselectDefaultMetric', () => {
    const doc = createDefaultDocument('openscenario');
    setAtPath(doc, 'scenario.gradingConfigInfo.selectDefaultMetric', ['HardBrake']);
    setAtPath(doc, 'scenario.gradingConfigInfo.deselectDefaultMetric', ['Collision']);
    const diagnostics = validateApolloScenarioFile(doc);
    expect(diagnostics).toEqual([
      expect.objectContaining({
        code: 'metric-selection-conflict',
        path: '$.scenario.gradingConfigInfo',
        severity: 'error',
      }),
    ]);
  });

  it('rejects the same metric appearing in both lists', () => {
    const doc = createDefaultDocument('openscenario');
    setAtPath(doc, 'scenario.gradingConfigInfo.selectDefaultMetric', ['HardBrake']);
    setAtPath(doc, 'scenario.gradingConfigInfo.deselectDefaultMetric', ['HardBrake']);
    const codes = validateApolloScenarioFile(doc).map((d) => d.code);
    expect(codes).toContain('metric-selection-conflict');
    expect(codes).toContain('metric-selection-overlap');
  });

  it('allows only one of the two lists to be populated', () => {
    const doc = createDefaultDocument('openscenario');
    setAtPath(doc, 'scenario.gradingConfigInfo.deselectDefaultMetric', ['Checkpoint']);
    expect(validateApolloScenarioFile(doc)).toEqual([]);
    setAtPath(doc, 'scenario.gradingConfigInfo.selectDefaultMetric', ['HardBrake']);
    expect(validateApolloScenarioFile(doc).map((d) => d.code)).toContain(
      'metric-selection-conflict',
    );
  });

  it('applies the same rule to classic top-level scenario fields', () => {
    const doc = createDefaultDocument('classic');
    setAtPath(doc, 'scenario.selectDefaultMetric', ['HardBrake']);
    const diagnostics = validateApolloScenarioFile(doc);
    expect(diagnostics).toEqual([
      expect.objectContaining({ code: 'metric-selection-conflict', path: '$.scenario' }),
    ]);
  });
});
