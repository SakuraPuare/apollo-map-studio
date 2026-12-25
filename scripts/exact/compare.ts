/**
 * Strict deep comparison for decoded Apollo map protobuf object trees.
 *
 * Everything is compared: header (including bytes fields), every repeated
 * bucket (length + order), editor_meta presence, and scalar values. Numbers are
 * the only values with a tolerance, because text-proto decimals round-trip
 * through projection math.
 */

export const DEFAULT_ABS_EPSILON = 1e-5;
export const DEFAULT_REL_EPSILON = 1e-12;
export const DEFAULT_MAX_DIFFS = 50;

export interface CompareOptions {
  absEpsilon?: number;
  relEpsilon?: number;
  maxDiffs?: number;
}

export type CompareDiffKind = 'type' | 'value' | 'missing' | 'extra' | 'length' | 'bytes';

export interface CompareDiff {
  /** Dot/bracket path into the decoded map object, e.g. `lane[0].central_curve.segment[0].line_segment.point[1].x`. */
  path: string;
  kind: CompareDiffKind;
  expected: string;
  actual: string;
  /** Absolute numeric delta for `kind: 'value'` number mismatches. */
  delta?: number;
}

export interface CompareResult {
  equal: boolean;
  diffCount: number;
  /** First `maxDiffs` differences, in traversal order. */
  diffs: CompareDiff[];
  truncated: boolean;
  /** Largest absolute numeric delta observed across all numeric leaf comparisons. */
  maxDelta: number;
  numericComparisons: number;
  leafComparisons: number;
}

function childKey(path: string, key: string): string {
  return path ? `${path}.${key}` : key;
}

function childIndex(path: string, index: number): string {
  return `${path}[${index}]`;
}

function previewString(value: string): string {
  const limit = 120;
  if (value.length <= limit) return JSON.stringify(value);
  return `${JSON.stringify(value.slice(0, limit))}…(len=${value.length})`;
}

/** Compact, deterministic value description for diff entries. */
export function describeValue(value: unknown): string {
  if (value === undefined) return 'undefined';
  if (value === null) return 'null';
  if (typeof value === 'number') return Number.isNaN(value) ? 'NaN' : String(value);
  if (typeof value === 'string') return previewString(value);
  if (typeof value === 'boolean') return String(value);
  if (value instanceof Uint8Array) return `bytes(len=${value.length})`;
  if (Array.isArray(value)) return `array(len=${value.length})`;
  if (typeof value === 'object') return `object(keys=${Object.keys(value).length})`;
  return typeof value;
}

export function compareProtoTrees(
  expected: unknown,
  actual: unknown,
  options: CompareOptions = {},
): CompareResult {
  const absEpsilon = options.absEpsilon ?? DEFAULT_ABS_EPSILON;
  const relEpsilon = options.relEpsilon ?? DEFAULT_REL_EPSILON;
  const maxDiffs = Math.max(0, options.maxDiffs ?? DEFAULT_MAX_DIFFS);
  if (!Number.isFinite(absEpsilon) || absEpsilon < 0) {
    throw new Error(`absEpsilon must be a finite non-negative number, got ${absEpsilon}`);
  }
  if (!Number.isFinite(relEpsilon) || relEpsilon < 0) {
    throw new Error(`relEpsilon must be a finite non-negative number, got ${relEpsilon}`);
  }

  const diffs: CompareDiff[] = [];
  let diffCount = 0;
  let truncated = false;
  let maxDelta = 0;
  let numericComparisons = 0;
  let leafComparisons = 0;

  const record = (diff: CompareDiff): void => {
    diffCount += 1;
    if (diffs.length < maxDiffs) diffs.push(diff);
    else truncated = true;
  };

  const walk = (a: unknown, b: unknown, path: string): void => {
    if (typeof a === 'number' && typeof b === 'number') {
      numericComparisons += 1;
      leafComparisons += 1;
      if (Number.isNaN(a) || Number.isNaN(b)) {
        if (Number.isNaN(a) && Number.isNaN(b)) return;
        record({ path, kind: 'value', expected: describeValue(a), actual: describeValue(b) });
        return;
      }
      if (!Number.isFinite(a) || !Number.isFinite(b)) {
        if (a === b) return;
        record({ path, kind: 'value', expected: describeValue(a), actual: describeValue(b) });
        return;
      }
      const delta = Math.abs(a - b);
      if (delta > maxDelta) maxDelta = delta;
      if (delta === 0) return;
      const limit = absEpsilon + relEpsilon * Math.max(Math.abs(a), Math.abs(b));
      if (delta <= limit) return;
      record({ path, kind: 'value', expected: String(a), actual: String(b), delta });
      return;
    }

    if (a === null || b === null) {
      leafComparisons += 1;
      if (a === b) return;
      record({ path, kind: 'type', expected: describeValue(a), actual: describeValue(b) });
      return;
    }

    if (a instanceof Uint8Array || b instanceof Uint8Array) {
      leafComparisons += 1;
      if (!(a instanceof Uint8Array) || !(b instanceof Uint8Array)) {
        record({ path, kind: 'type', expected: describeValue(a), actual: describeValue(b) });
        return;
      }
      if (a.length !== b.length) {
        record({
          path,
          kind: 'bytes',
          expected: `bytes(len=${a.length})`,
          actual: `bytes(len=${b.length})`,
        });
        return;
      }
      let firstDiff = -1;
      for (let i = 0; i < a.length; i += 1) {
        if (a[i] !== b[i]) {
          firstDiff = i;
          break;
        }
      }
      if (firstDiff >= 0) {
        record({
          path,
          kind: 'bytes',
          expected: `bytes(len=${a.length}, firstDiff@${firstDiff}: ${a[firstDiff]})`,
          actual: `bytes(len=${b.length}, firstDiff@${firstDiff}: ${b[firstDiff]})`,
        });
      }
      return;
    }

    if (Array.isArray(a) || Array.isArray(b)) {
      leafComparisons += 1;
      if (!Array.isArray(a) || !Array.isArray(b)) {
        record({ path, kind: 'type', expected: describeValue(a), actual: describeValue(b) });
        return;
      }
      if (a.length !== b.length) {
        record({
          path,
          kind: 'length',
          expected: `array(len=${a.length})`,
          actual: `array(len=${b.length})`,
        });
      }
      const common = Math.min(a.length, b.length);
      for (let i = 0; i < common; i += 1) walk(a[i], b[i], childIndex(path, i));
      return;
    }

    if (typeof a === 'object' && typeof b === 'object') {
      const aObj = a as Record<string, unknown>;
      const bObj = b as Record<string, unknown>;
      const aKeys = Object.keys(aObj);
      const bKeys = Object.keys(bObj);
      const aKeySet = new Set(aKeys);
      const bKeySet = new Set(bKeys);
      for (const key of aKeys) {
        if (!bKeySet.has(key)) {
          record({
            path: childKey(path, key),
            kind: 'missing',
            expected: describeValue(aObj[key]),
            actual: '<missing>',
          });
        }
      }
      for (const key of bKeys) {
        if (!aKeySet.has(key)) {
          record({
            path: childKey(path, key),
            kind: 'extra',
            expected: '<missing>',
            actual: describeValue(bObj[key]),
          });
        }
      }
      for (const key of aKeys) {
        if (bKeySet.has(key)) walk(aObj[key], bObj[key], childKey(path, key));
      }
      return;
    }

    leafComparisons += 1;
    if (typeof a !== typeof b) {
      record({ path, kind: 'type', expected: describeValue(a), actual: describeValue(b) });
      return;
    }
    if (a !== b) {
      record({ path, kind: 'value', expected: describeValue(a), actual: describeValue(b) });
    }
  };

  walk(expected, actual, '');
  return {
    equal: diffCount === 0,
    diffCount,
    diffs,
    truncated,
    maxDelta,
    numericComparisons,
    leafComparisons,
  };
}
