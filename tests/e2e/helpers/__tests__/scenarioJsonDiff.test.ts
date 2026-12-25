import { describe, expect, it } from 'vitest';
import { diffScenarioJson, normalizeJsonValue } from '../scenarioJsonDiff';

describe('diffScenarioJson', () => {
  it('ignores object key order and formatting', () => {
    const expected = { b: 2, a: { y: 1, x: [1, 2, 3] } };
    const actual = { a: { x: [1, 2, 3], y: 1 }, b: 2 };
    expect(diffScenarioJson(expected, actual)).toEqual([]);
  });

  it('reports type mismatches with nested paths', () => {
    const expected = { scenario: { agent: [{ id: 1, type: 'VEHICLE' }] } };
    const actual = { scenario: { agent: [{ id: '1', type: 'VEHICLE' }] } };
    expect(diffScenarioJson(expected, actual)).toEqual(['scenario.agent[0].id']);
  });

  it('reports missing and extra object keys as presence mismatches', () => {
    expect(diffScenarioJson({ a: 1, b: 2 }, { a: 1 })).toEqual(['b']);
    expect(diffScenarioJson({ a: 1 }, { a: 1, c: 3 })).toEqual(['c']);
    expect(diffScenarioJson({ a: { b: 1 } }, { a: {} })).toEqual(['a.b']);
  });

  it('reports null vs object and boolean mismatches', () => {
    expect(diffScenarioJson({ a: null }, { a: {} })).toEqual(['a']);
    expect(diffScenarioJson({ a: true }, { a: false })).toEqual(['a']);
    expect(diffScenarioJson({ a: 'x' }, { a: 'y' })).toEqual(['a']);
  });

  it('treats arrays as ordered and reports length mismatches', () => {
    expect(diffScenarioJson({ items: [1, 2] }, { items: [2, 1] })).toEqual([
      'items[0]',
      'items[1]',
    ]);
    expect(diffScenarioJson({ items: [1, 2] }, { items: [1] })).toEqual(['items.length']);
    expect(diffScenarioJson([1, 2, 3], [1, 9])).toEqual(['length', '[1]']);
  });

  it('uses absolute epsilon by default', () => {
    expect(diffScenarioJson({ x: 1 }, { x: 1 + 1e-7 })).toEqual([]);
    expect(diffScenarioJson({ x: 1 }, { x: 1 + 1e-5 })).toEqual(['x']);
    expect(diffScenarioJson({ x: 1 }, { x: 1 + 1e-6 })).toEqual([]);
  });

  it('scales relative epsilon by max(|expected|, |actual|)', () => {
    const options = { absEpsilon: 0, relEpsilon: 1e-3 };
    expect(diffScenarioJson({ x: 1000 }, { x: 1000.5 }, options)).toEqual([]);
    expect(diffScenarioJson({ x: 1000 }, { x: 1002 }, options)).toEqual(['x']);
    expect(diffScenarioJson({ x: -1000 }, { x: -1000.5 }, options)).toEqual([]);
    expect(
      diffScenarioJson({ x: 1000 }, { x: 1000.5 }, { absEpsilon: 0.1, relEpsilon: 0 }),
    ).toEqual(['x']);
  });

  it('handles non-finite numbers and negative zero', () => {
    expect(diffScenarioJson({ x: Infinity }, { x: Infinity })).toEqual([]);
    expect(diffScenarioJson({ x: Infinity }, { x: 1e308 })).toEqual(['x']);
    expect(diffScenarioJson({ x: 0 }, { x: -0 })).toEqual([]);
    expect(diffScenarioJson({ x: Number.NaN }, { x: Number.NaN })).toEqual([]);
    expect(diffScenarioJson({ x: Number.NaN }, { x: 0 })).toEqual(['x']);
  });

  it('normalizes undefined-valued object properties away', () => {
    expect(normalizeJsonValue({ a: 1, b: undefined })).toEqual({ a: 1 });
  });
});
