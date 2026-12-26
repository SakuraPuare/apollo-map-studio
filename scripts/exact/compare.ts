/**
 * Strict deep comparison for decoded Apollo map protobuf object trees.
 *
 * `compareProtoTrees` is the low-level order-sensitive tree comparator.
 * `compareExactMapTrees` is the exact-map contract: entities are matched by
 * `entityType + id` (order-insensitive), every non-geometry field must match
 * strictly, and geometry is reported as a numeric deviation in meters while
 * geometry missing on either side fails the map.
 */
import {
  compareEntityGeometry,
  createGeometryAccumulator,
  finishGeometryComparison,
  stripEntityGeometry,
  type GeometryDiff,
} from './geometry';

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

/** Exact-map defaults are deliberately stricter than `compareProtoTrees`'s. */
const DEFAULT_EXACT_MAP_ABS_EPSILON = 1e-6;
const DEFAULT_EXACT_MAP_REL_EPSILON = 1e-12;

function assertToleranceOptions(absEpsilon: number, relEpsilon: number): void {
  if (!Number.isFinite(absEpsilon) || absEpsilon < 0) {
    throw new Error(`absEpsilon must be a finite non-negative number, got ${absEpsilon}`);
  }
  if (!Number.isFinite(relEpsilon) || relEpsilon < 0) {
    throw new Error(`relEpsilon must be a finite non-negative number, got ${relEpsilon}`);
  }
}

const ENTITY_TYPE_BY_FIELD: Record<string, string> = {
  crosswalk: 'crosswalk',
  junction: 'junction',
  lane: 'lane',
  stop_sign: 'stopSign',
  signal: 'signal',
  yield: 'yieldSign',
  overlap: 'overlap',
  clear_area: 'clearArea',
  speed_bump: 'speedBump',
  road: 'road',
  parking_space: 'parkingSpace',
  pnc_junction: 'pncJunction',
  rsu: 'rsu',
  ad_area: 'area',
  barrier_gate: 'barrierGate',
};
const ENTITY_BUCKETS = Object.entries(ENTITY_TYPE_BY_FIELD);

export interface ExactMapCompareOptions {
  /** Absolute tolerance for non-geometry numbers (default 1e-6). */
  absEpsilon?: number;
  /** Relative tolerance for non-geometry numbers (default 1e-12). */
  relEpsilon?: number;
  /** Cap for stored non-geometry/entity-set diffs (default 50). */
  maxDiffs?: number;
  /** Cap for stored geometry deviations (default = maxDiffs). */
  maxGeometryDiffs?: number;
}

export interface ExactMapCompareResult {
  /** nonGeometryDiffs === 0 && entitySetEqual && geometryMissing === 0. */
  exact: boolean;
  /** nonGeometryDiffs === 0 && entitySetEqual. */
  nonGeometryEqual: boolean;
  /** Field-level non-geometry diffs on matched entities/header/top-level. */
  nonGeometryDiffs: number;
  entitySetEqual: boolean;
  /** Missing/extra entity IDs, duplicates, and id-less entries. */
  entitySetDiffs: number;
  geometryMissing: number;
  geometryMaxDeltaMeters: number;
  geometryMeanDeltaMeters: number;
  /** Geometry feature-pair comparisons performed. */
  geometryComparisons: number;
  /** Point-to-polyline / scalar measurements folded into the mean. */
  geometryPointComparisons: number;
  geometryDiffs: GeometryDiff[];
  geometryTruncated: boolean;
  /** All non-geometry + entity-set diffs, capped at maxDiffs. */
  diffs: CompareDiff[];
  diffCount: number;
  truncated: boolean;
  /** Largest absolute delta among non-geometry numeric leaves. */
  maxDelta: number;
  numericComparisons: number;
  leafComparisons: number;
  entityCounts: { expected: number; actual: number; matched: number };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function entityIdOf(raw: unknown): string | null {
  const record = asRecord(raw);
  const id = record ? asRecord(record.id) : null;
  return id && typeof id.id === 'string' ? id.id : null;
}

function extractTopLevel(map: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(map)) {
    if (Object.hasOwn(ENTITY_TYPE_BY_FIELD, key)) continue;
    out[key] = map[key];
  }
  return out;
}

function indexEntities(
  rawEntries: unknown[],
  entityType: string,
  pushEntitySetDiff: (diff: CompareDiff) => void,
): Map<string, unknown> {
  const byId = new Map<string, unknown>();
  rawEntries.forEach((raw, index) => {
    const id = entityIdOf(raw);
    if (id === null) {
      pushEntitySetDiff({
        path: `${entityType}[#${index}]`,
        kind: 'value',
        expected: `${entityType} entity id`,
        actual: describeValue(raw),
      });
      return;
    }
    if (byId.has(id)) {
      pushEntitySetDiff({
        path: `${entityType}[${id}]`,
        kind: 'length',
        expected: 'unique id',
        actual: 'duplicate id',
      });
      return;
    }
    byId.set(id, raw);
  });
  return byId;
}

/**
 * Exact-map comparison matching the user contract: match entities by
 * `entityType + id` (order-insensitive), compare ALL non-geometry fields
 * strictly (tiny numeric tolerance), and report geometry as a numeric
 * deviation in meters. Geometry present on only one side counts as missing
 * and fails the map.
 */
export function compareExactMapTrees(
  expected: Record<string, unknown>,
  actual: Record<string, unknown>,
  options: ExactMapCompareOptions = {},
): ExactMapCompareResult {
  const absEpsilon = options.absEpsilon ?? DEFAULT_EXACT_MAP_ABS_EPSILON;
  const relEpsilon = options.relEpsilon ?? DEFAULT_EXACT_MAP_REL_EPSILON;
  const maxDiffs = Math.max(0, options.maxDiffs ?? DEFAULT_MAX_DIFFS);
  const maxGeometryDiffs = Math.max(0, options.maxGeometryDiffs ?? maxDiffs);
  assertToleranceOptions(absEpsilon, relEpsilon);

  const diffs: CompareDiff[] = [];
  let nonGeometryDiffs = 0;
  let entitySetDiffs = 0;
  let maxDelta = 0;
  let numericComparisons = 0;
  let leafComparisons = 0;
  let matched = 0;
  let expectedCount = 0;
  let actualCount = 0;
  const geometryAcc = createGeometryAccumulator(maxGeometryDiffs);

  const pushDiff = (diff: CompareDiff): void => {
    if (diffs.length < maxDiffs) diffs.push(diff);
  };
  const pushEntitySetDiff = (diff: CompareDiff): void => {
    entitySetDiffs += 1;
    pushDiff(diff);
  };
  const mergeTreeResult = (result: CompareResult, prefix: string): void => {
    nonGeometryDiffs += result.diffCount;
    if (result.maxDelta > maxDelta) maxDelta = result.maxDelta;
    numericComparisons += result.numericComparisons;
    leafComparisons += result.leafComparisons;
    for (const diff of result.diffs) {
      pushDiff(prefix ? { ...diff, path: diff.path ? `${prefix}.${diff.path}` : prefix } : diff);
    }
  };
  mergeTreeResult(
    compareProtoTreesUnchecked(
      extractTopLevel(expected),
      extractTopLevel(actual),
      absEpsilon,
      relEpsilon,
      maxDiffs,
    ),
    '',
  );

  for (const [field, entityType] of ENTITY_BUCKETS) {
    const expectedValue = expected[field];
    const actualValue = actual[field];
    const expectedRaw = Array.isArray(expectedValue) ? expectedValue : [];
    const actualRaw = Array.isArray(actualValue) ? actualValue : [];
    if (expectedValue !== undefined && !Array.isArray(expectedValue)) {
      pushEntitySetDiff({
        path: entityType,
        kind: 'type',
        expected: 'array',
        actual: describeValue(expectedValue),
      });
    }
    if (actualValue !== undefined && !Array.isArray(actualValue)) {
      pushEntitySetDiff({
        path: entityType,
        kind: 'type',
        expected: describeValue(actualValue),
        actual: 'array',
      });
    }

    const expectedById = indexEntities(expectedRaw, entityType, pushEntitySetDiff);
    const actualById = indexEntities(actualRaw, entityType, pushEntitySetDiff);
    expectedCount += expectedById.size;
    actualCount += actualById.size;

    for (const [id, expectedEntity] of expectedById) {
      if (!actualById.has(id)) {
        entitySetDiffs += 1;
        pushDiff({
          path: `${entityType}[${id}]`,
          kind: 'missing',
          expected: describeValue(expectedEntity),
          actual: '<missing>',
        });
        compareEntityGeometry(entityType, id, expectedEntity, undefined, geometryAcc);
        continue;
      }
      const actualEntity = actualById.get(id);
      matched += 1;
      const strippedExpected = stripEntityGeometry(entityType, expectedEntity);
      const strippedActual = stripEntityGeometry(entityType, actualEntity);
      mergeTreeResult(
        compareProtoTreesUnchecked(
          strippedExpected,
          strippedActual,
          absEpsilon,
          relEpsilon,
          maxDiffs,
        ),
        `${entityType}[${id}]`,
      );
      compareEntityGeometry(entityType, id, expectedEntity, actualEntity, geometryAcc);
    }
    for (const [id, actualEntity] of actualById) {
      if (expectedById.has(id)) continue;
      entitySetDiffs += 1;
      pushDiff({
        path: `${entityType}[${id}]`,
        kind: 'extra',
        expected: '<missing>',
        actual: describeValue(actualEntity),
      });
      compareEntityGeometry(entityType, id, undefined, actualEntity, geometryAcc);
    }
  }

  const geometry = finishGeometryComparison(geometryAcc);
  const diffCount = nonGeometryDiffs + entitySetDiffs;
  const entitySetEqual = entitySetDiffs === 0;
  const nonGeometryEqual = nonGeometryDiffs === 0 && entitySetEqual;
  return {
    exact: nonGeometryDiffs === 0 && entitySetEqual && geometry.missing === 0,
    nonGeometryEqual,
    nonGeometryDiffs,
    entitySetEqual,
    entitySetDiffs,
    geometryMissing: geometry.missing,
    geometryMaxDeltaMeters: geometry.maxDeltaMeters,
    geometryMeanDeltaMeters: geometry.meanDeltaMeters,
    geometryComparisons: geometry.comparisons,
    geometryPointComparisons: geometry.pointComparisons,
    geometryDiffs: geometry.diffs,
    geometryTruncated: geometry.truncated,
    diffs,
    diffCount,
    truncated: diffCount > diffs.length,
    maxDelta,
    numericComparisons,
    leafComparisons,
    entityCounts: { expected: expectedCount, actual: actualCount, matched },
  };
}

export function compareProtoTrees(
  expected: unknown,
  actual: unknown,
  options: CompareOptions = {},
): CompareResult {
  const absEpsilon = options.absEpsilon ?? DEFAULT_ABS_EPSILON;
  const relEpsilon = options.relEpsilon ?? DEFAULT_REL_EPSILON;
  const maxDiffs = Math.max(0, options.maxDiffs ?? DEFAULT_MAX_DIFFS);
  assertToleranceOptions(absEpsilon, relEpsilon);
  return compareProtoTreesUnchecked(expected, actual, absEpsilon, relEpsilon, maxDiffs);
}

function compareProtoTreesUnchecked(
  expected: unknown,
  actual: unknown,
  absEpsilon: number,
  relEpsilon: number,
  maxDiffs: number,
): CompareResult {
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
