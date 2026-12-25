import { describe, expect, it } from 'vitest';

import { compareProtoTrees } from '../exact/compare';

describe('compareProtoTrees', () => {
  it('reports identical decoded maps as equal', () => {
    const map = {
      header: { version: new Uint8Array([1, 2, 3]), projection: { proj: '+proj=utm' } },
      lane: [
        {
          id: { id: 'lane_1' },
          central_curve: {
            segment: [
              {
                line_segment: {
                  point: [
                    { x: 10, y: 20 },
                    { x: 11, y: 21 },
                  ],
                },
              },
            ],
          },
        },
      ],
      road: [{ id: { id: 'road_1' }, sections: [{ lane_ids: [{ id: 'lane_1' }] }] }],
    };
    const result = compareProtoTrees(map, structuredClone(map));
    expect(result.equal).toBe(true);
    expect(result.diffCount).toBe(0);
    expect(result.diffs).toEqual([]);
    expect(result.maxDelta).toBe(0);
    expect(result.numericComparisons).toBeGreaterThan(0);
  });

  it('accepts numeric deltas within absolute tolerance and reports maxDelta', () => {
    const expected = { header: { left: 1 }, point: { x: 500000.123456 } };
    const actual = { header: { left: 1.000005 }, point: { x: 500000.123456 } };
    const within = compareProtoTrees(expected, actual);
    expect(within.equal).toBe(true);
    expect(within.diffCount).toBe(0);
    expect(within.maxDelta).toBeCloseTo(0.000005, 9);

    const outside = compareProtoTrees(expected, { ...actual, header: { left: 1.00002 } });
    expect(outside.equal).toBe(false);
    expect(outside.diffCount).toBe(1);
    expect(outside.diffs[0]).toMatchObject({
      path: 'header.left',
      kind: 'value',
      expected: '1',
      actual: '1.00002',
    });
    expect(outside.diffs[0]!.delta).toBeCloseTo(0.00002, 9);
  });

  it('applies relative tolerance and allows overriding both epsilons', () => {
    const expected = { x: 1_000_000_000 };
    const actual = { x: 1_000_000_000.0005 };
    expect(compareProtoTrees(expected, actual).equal).toBe(true);
    expect(compareProtoTrees(expected, actual, { relEpsilon: 0 }).equal).toBe(false);
    expect(compareProtoTrees({ x: 1 }, { x: 1.000005 }, { absEpsilon: 0 }).equal).toBe(false);
    expect(compareProtoTrees({ x: 1 }, { x: 1.000005 }, { absEpsilon: 1e-4 }).equal).toBe(true);
  });

  it('reports nested path and type mismatches', () => {
    const expected = {
      lane: [
        {
          central_curve: {
            segment: [{ line_segment: { point: [{ x: 1, y: 2 }] } }],
          },
        },
      ],
    };
    const actual = {
      lane: [
        {
          central_curve: {
            segment: [{ line_segment: { point: [{ x: '1', y: 2 }] } }],
          },
        },
      ],
    };
    const result = compareProtoTrees(expected, actual);
    expect(result.equal).toBe(false);
    expect(result.diffCount).toBe(1);
    expect(result.diffs[0]).toMatchObject({
      path: 'lane[0].central_curve.segment[0].line_segment.point[0].x',
      kind: 'type',
      expected: '1',
      actual: '"1"',
    });
  });

  it('treats an extra editor_meta block as a diff (and a missing one too)', () => {
    const target = {
      header: { projection: { proj: '+proj=utm' } },
      lane: [{ id: { id: 'lane_1' } }],
    };
    const withEditorMeta = {
      ...target,
      editor_meta: { version: '1', source: 'blank-retrace' },
    };
    const extra = compareProtoTrees(target, withEditorMeta);
    expect(extra.equal).toBe(false);
    expect(extra.diffCount).toBe(1);
    expect(extra.diffs[0]).toMatchObject({
      path: 'editor_meta',
      kind: 'extra',
      expected: '<missing>',
      actual: 'object(keys=2)',
    });

    const missing = compareProtoTrees(withEditorMeta, target);
    expect(missing.equal).toBe(false);
    expect(missing.diffs[0]).toMatchObject({
      path: 'editor_meta',
      kind: 'missing',
      expected: 'object(keys=2)',
      actual: '<missing>',
    });
  });

  it('reports array length and order differences', () => {
    const expected = { lane: [{ id: { id: 'a' } }, { id: { id: 'b' } }] };
    const reordered = { lane: [{ id: { id: 'b' } }, { id: { id: 'a' } }] };
    const order = compareProtoTrees(expected, reordered);
    expect(order.equal).toBe(false);
    expect(order.diffs.map((diff) => diff.path)).toEqual(['lane[0].id.id', 'lane[1].id.id']);

    const longer = { lane: [...expected.lane, { id: { id: 'c' } }] };
    const length = compareProtoTrees(expected, longer);
    expect(length.equal).toBe(false);
    expect(length.diffCount).toBe(1);
    expect(length.diffs[0]).toMatchObject({
      path: 'lane',
      kind: 'length',
      expected: 'array(len=2)',
      actual: 'array(len=3)',
    });
  });

  it('compares bytes fields strictly and reports the first differing byte', () => {
    const expected = { header: { version: new Uint8Array([3, 10, 17]) } };
    expect(
      compareProtoTrees(expected, { header: { version: new Uint8Array([3, 10, 17]) } }).equal,
    ).toBe(true);

    const different = compareProtoTrees(expected, {
      header: { version: new Uint8Array([3, 11, 17]) },
    });
    expect(different.equal).toBe(false);
    expect(different.diffs[0]).toMatchObject({
      path: 'header.version',
      kind: 'bytes',
      expected: 'bytes(len=3, firstDiff@1: 10)',
      actual: 'bytes(len=3, firstDiff@1: 11)',
    });

    const shorter = compareProtoTrees(expected, {
      header: { version: new Uint8Array([3, 10]) },
    });
    expect(shorter.diffs[0]).toMatchObject({
      path: 'header.version',
      kind: 'bytes',
      expected: 'bytes(len=3)',
      actual: 'bytes(len=2)',
    });
  });

  it('reports missing keys and caps stored path diffs', () => {
    const missing = compareProtoTrees({ header: { left: 1 } }, {});
    expect(missing.equal).toBe(false);
    expect(missing.diffs[0]).toMatchObject({
      path: 'header',
      kind: 'missing',
      expected: 'object(keys=1)',
      actual: '<missing>',
    });

    const expected = { lane: Array.from({ length: 10 }, (_, index) => ({ x: index })) };
    const actual = { lane: Array.from({ length: 10 }, (_, index) => ({ x: index + 1 })) };
    const capped = compareProtoTrees(expected, actual, { maxDiffs: 3 });
    expect(capped.equal).toBe(false);
    expect(capped.diffCount).toBe(10);
    expect(capped.diffs).toHaveLength(3);
    expect(capped.truncated).toBe(true);
    expect(capped.diffs.map((diff) => diff.path)).toEqual(['lane[0].x', 'lane[1].x', 'lane[2].x']);
  });
});
