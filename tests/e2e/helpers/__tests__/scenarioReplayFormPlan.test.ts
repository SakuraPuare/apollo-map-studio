import { describe, expect, it } from 'vitest';
import {
  planNextScenarioFormOp,
  scenarioJsonEqual,
  scenarioPathKey,
  type ScenarioFormOp,
  type ScenarioFormProbe,
} from '../scenarioReplay';

const noProbe: ScenarioFormProbe = {
  async hasAnyEditor() {
    return false;
  },
  async hasLeafControl() {
    return false;
  },
  async missingOneOfVariant() {
    return null;
  },
};

function probeWith(options: {
  anyPaths?: readonly string[];
  leafPaths?: readonly string[];
  oneOfVariants?: Record<string, { variants: readonly string[]; currentVariant: string | null }>;
}): ScenarioFormProbe {
  const anyPaths = new Set(options.anyPaths ?? []);
  const leafPaths = new Set(options.leafPaths ?? []);
  return {
    async hasAnyEditor(pathKey) {
      return anyPaths.has(pathKey);
    },
    async hasLeafControl(pathKey) {
      return leafPaths.has(pathKey);
    },
    async missingOneOfVariant(pathKey, expected, current) {
      const oneOf = options.oneOfVariants?.[pathKey];
      if (!oneOf) return null;
      const expectedVariant = oneOf.variants.find(
        (variant) => Object.hasOwn(expected, variant) && expected[variant] !== undefined,
      );
      if (!expectedVariant) return null;
      const currentVariant =
        current && typeof current === 'object' && !Array.isArray(current)
          ? oneOf.variants.find(
              (variant) =>
                Object.hasOwn(current, variant) &&
                (current as Record<string, unknown>)[variant] !== undefined,
            )
          : undefined;
      return expectedVariant === currentVariant ? null : expectedVariant;
    },
  };
}

function valueAt(target: unknown, path: readonly (string | number)[]): unknown {
  return path.reduce<unknown>((cursor, segment) => {
    if (typeof segment === 'number') {
      if (!Array.isArray(cursor)) throw new Error(`expected array at ${String(segment)}`);
      return cursor[segment];
    }
    if (!cursor || typeof cursor !== 'object' || Array.isArray(cursor)) {
      throw new Error(`expected object at ${segment}`);
    }
    return (cursor as Record<string, unknown>)[segment];
  }, target);
}

function containerAt(target: unknown, path: readonly (string | number)[]): unknown[] {
  const container = valueAt(target, path);
  if (!Array.isArray(container)) throw new Error(`expected array at ${scenarioPathKey(path)}`);
  return container;
}

function applyOp(target: unknown, op: ScenarioFormOp): void {
  if (op.kind === 'addArrayItem') {
    containerAt(target, op.path).push(null);
    return;
  }
  if (op.kind === 'removeArrayItem') {
    containerAt(target, op.path).splice(op.index, 1);
    return;
  }
  const parent = valueAt(target, op.path.slice(0, -1));
  const last = op.path[op.path.length - 1]!;
  if (op.kind === 'setLeaf') {
    if (typeof last === 'number') containerAt(target, op.path.slice(0, -1))[last] = op.value;
    else if (parent && typeof parent === 'object' && !Array.isArray(parent)) {
      (parent as Record<string, unknown>)[last] = op.value;
    }
  } else if (op.kind === 'addField') {
    if (parent && typeof parent === 'object' && !Array.isArray(parent)) {
      (parent as Record<string, unknown>)[last] = null;
    }
  } else if (op.kind === 'deleteField') {
    if (typeof last === 'number') containerAt(target, op.path.slice(0, -1)).splice(last, 1);
    else if (parent && typeof parent === 'object' && !Array.isArray(parent)) {
      delete (parent as Record<string, unknown>)[last];
    }
  } else if (op.kind === 'setOneOfVariant') {
    if (parent && typeof parent === 'object' && !Array.isArray(parent)) {
      (parent as Record<string, unknown>)[last] = { [op.variant]: {} };
    }
  }
}

describe('scenarioPathKey', () => {
  it('matches the form tree path selector format', () => {
    expect(scenarioPathKey([])).toBe('$');
    expect(scenarioPathKey(['scenario', 'agent', 0, 'startPosition', 'heading'])).toBe(
      'scenario.agent[0].startPosition.heading',
    );
    expect(scenarioPathKey(['tags', 2])).toBe('tags[2]');
    expect(scenarioPathKey([0, 'x'])).toBe('[0].x');
  });
});

describe('scenarioJsonEqual', () => {
  it('mirrors diff tolerance and detects presence, type, and array-order mismatches', () => {
    expect(
      scenarioJsonEqual({ b: 2, a: { y: 1, x: [1, 2] } }, { a: { x: [1, 2], y: 1 }, b: 2 }),
    ).toBe(true);
    expect(scenarioJsonEqual({ x: 1 }, { x: 1 + 1e-7 })).toBe(true);
    expect(scenarioJsonEqual({ x: 1 }, { x: 1 + 1e-5 })).toBe(false);
    expect(scenarioJsonEqual({ a: 1 }, { a: 1, c: 3 })).toBe(false);
    expect(scenarioJsonEqual({ a: undefined }, {})).toBe(false);
    expect(scenarioJsonEqual({ a: 0 }, { a: -0 })).toBe(true);
    expect(scenarioJsonEqual({ a: Number.NaN }, { a: Number.NaN })).toBe(true);
    expect(scenarioJsonEqual({ a: [1, 2] }, { a: [2, 1] })).toBe(false);
  });
});

describe('planNextScenarioFormOp', () => {
  it('returns null for equal subtrees and ignores object key order', async () => {
    await expect(
      planNextScenarioFormOp({ a: 1, b: { c: 2 } }, { b: { c: 2 }, a: 1 }, noProbe),
    ).resolves.toBeNull();
    await expect(planNextScenarioFormOp({ x: 1 }, { x: 1 + 1e-7 }, noProbe)).resolves.toBeNull();
  });

  it('sets a missing field through a mounted leaf control instead of adding it', async () => {
    const probe = probeWith({
      leafPaths: [
        'scenario.gradingConfigInfo.baseGradeConfigFile',
        'scenario.intelligentObstacleConfig.enabled',
        'id',
      ],
    });
    await expect(
      planNextScenarioFormOp(
        { scenario: { gradingConfigInfo: { baseGradeConfigFile: 'grading.conf' } } },
        { scenario: { gradingConfigInfo: {} } },
        probe,
      ),
    ).resolves.toEqual({
      kind: 'setLeaf',
      path: ['scenario', 'gradingConfigInfo', 'baseGradeConfigFile'],
      value: 'grading.conf',
    });
    await expect(
      planNextScenarioFormOp(
        { scenario: { intelligentObstacleConfig: { enabled: true } } },
        { scenario: { intelligentObstacleConfig: {} } },
        probe,
      ),
    ).resolves.toEqual({
      kind: 'setLeaf',
      path: ['scenario', 'intelligentObstacleConfig', 'enabled'],
      value: true,
    });
    await expect(planNextScenarioFormOp({ id: 'scenario-1' }, {}, probe)).resolves.toEqual({
      kind: 'setLeaf',
      path: ['id'],
      value: 'scenario-1',
    });
    await expect(planNextScenarioFormOp({ legacyExtra: { a: 1 } }, {}, noProbe)).resolves.toEqual({
      kind: 'addField',
      path: ['legacyExtra'],
    });
  });

  it('adds missing fields, deletes extra fields, and sets changed leaves', async () => {
    await expect(planNextScenarioFormOp({ id: 'x' }, {}, noProbe)).resolves.toEqual({
      kind: 'addField',
      path: ['id'],
    });
    await expect(
      planNextScenarioFormOp({ id: 'x' }, { id: 'x', extra: 1 }, noProbe),
    ).resolves.toEqual({ kind: 'deleteField', path: ['extra'] });
    await expect(planNextScenarioFormOp({ id: 'x' }, { id: 'y' }, noProbe)).resolves.toEqual({
      kind: 'setLeaf',
      path: ['id'],
      value: 'x',
    });
    await expect(
      planNextScenarioFormOp(
        { scenario: { mapDir: 'a', agent: [{ id: 1 }] } },
        { scenario: { mapDir: 'a', agent: [{ id: 2 }] } },
        noProbe,
      ),
    ).resolves.toEqual({ kind: 'setLeaf', path: ['scenario', 'agent', 0, 'id'], value: 1 });
  });

  it('grows and shrinks arrays from the end before comparing items', async () => {
    await expect(
      planNextScenarioFormOp({ tags: ['a', 'b'] }, { tags: ['a'] }, noProbe),
    ).resolves.toEqual({ kind: 'addArrayItem', path: ['tags'], value: 'b' });
    await expect(
      planNextScenarioFormOp({ tags: ['a'] }, { tags: ['a', 'b', 'c'] }, noProbe),
    ).resolves.toEqual({ kind: 'removeArrayItem', path: ['tags'], index: 2 });
    await expect(
      planNextScenarioFormOp({ tags: ['a', 'b'] }, { tags: ['a', 'c'] }, noProbe),
    ).resolves.toEqual({ kind: 'setLeaf', path: ['tags', 1], value: 'b' });
  });

  it('uses per-field JSON editors for schema any fields and unknown keys', async () => {
    const probe = probeWith({ anyPaths: ['routingRequest.header', 'legacyExtra'] });
    await expect(
      planNextScenarioFormOp(
        { routingRequest: { header: { version: 2 } } },
        { routingRequest: { header: null } },
        probe,
      ),
    ).resolves.toEqual({
      kind: 'setLeaf',
      path: ['routingRequest', 'header'],
      value: { version: 2 },
    });
    await expect(
      planNextScenarioFormOp({ legacyExtra: { a: 1 } }, { legacyExtra: null }, probe),
    ).resolves.toEqual({ kind: 'setLeaf', path: ['legacyExtra'], value: { a: 1 } });
  });

  it('switches oneOf variants through the selector before reconciling children', async () => {
    const probe = probeWith({
      oneOfVariants: {
        condition: {
          variants: ['logicalCondition', 'regionOverlapCondition'],
          currentVariant: 'logicalCondition',
        },
      },
    });
    await expect(
      planNextScenarioFormOp(
        { condition: { regionOverlapCondition: { requireFullyContain: true } } },
        { condition: { logicalCondition: {} } },
        probe,
      ),
    ).resolves.toEqual({
      kind: 'setOneOfVariant',
      path: ['condition'],
      variant: 'regionOverlapCondition',
    });

    const settled = probeWith({
      oneOfVariants: {
        condition: {
          variants: ['logicalCondition', 'regionOverlapCondition'],
          currentVariant: 'regionOverlapCondition',
        },
      },
    });
    await expect(
      planNextScenarioFormOp(
        { condition: { regionOverlapCondition: { requireFullyContain: true } } },
        { condition: { regionOverlapCondition: { useScore: false } } },
        settled,
      ),
    ).resolves.toEqual({
      kind: 'addField',
      path: ['condition', 'regionOverlapCondition', 'requireFullyContain'],
    });
  });

  it('converges to the expected JSON when every planned op is applied', async () => {
    const probe = probeWith({
      anyPaths: ['extraJson'],
      oneOfVariants: {
        'scenario.condition': {
          variants: ['logicalCondition', 'regionOverlapCondition'],
          currentVariant: 'logicalCondition',
        },
      },
    });
    const expected = {
      id: 'scenario-1',
      tags: ['a', 'b'],
      scenario: {
        agent: [{ id: 1, startPosition: { x: 1, y: 2 } }],
        condition: { regionOverlapCondition: { requireFullyContain: true } },
      },
      extraJson: { nested: [1, 2] },
    };
    const actual: Record<string, unknown> = {
      id: 'scenario-1',
      tags: ['a'],
      scenario: {
        agent: [{ id: 1, startPosition: { x: 1, y: 2, heading: 0 } }],
        condition: { logicalCondition: {} },
      },
      extraJson: null,
    };
    for (let step = 0; step < 100; step += 1) {
      const op = await planNextScenarioFormOp(expected, actual, probe);
      if (!op) break;
      applyOp(actual, op);
    }
    expect(actual).toEqual(expected);
  });
});
