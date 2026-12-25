export interface ScenarioJsonDiffOptions {
  /** Absolute numeric tolerance (default 1e-6). */
  absEpsilon?: number;
  /** Relative numeric tolerance scaled by max(|expected|, |actual|) (default 1e-12). */
  relEpsilon?: number;
}

const DEFAULT_ABS_EPSILON = 1e-6;
const DEFAULT_REL_EPSILON = 1e-12;

function numberClose(
  expected: number,
  actual: number,
  absEpsilon: number,
  relEpsilon: number,
): boolean {
  if (Number.isNaN(expected) || Number.isNaN(actual)) {
    return Number.isNaN(expected) && Number.isNaN(actual);
  }
  if (expected === actual) return true;
  if (!Number.isFinite(expected) || !Number.isFinite(actual)) return false;
  const tolerance = Math.max(
    absEpsilon,
    relEpsilon * Math.max(Math.abs(expected), Math.abs(actual)),
  );
  return Math.abs(expected - actual) <= tolerance;
}

/**
 * Recursive deep comparison of two JSON values.
 *
 * Returns the path of every mismatch (type/presence/array-length/object-key/numeric).
 * Object key order and formatting are ignored; array order is significant.
 * Numbers are considered equal when
 * `|expected - actual| <= max(absEpsilon, relEpsilon * max(|expected|, |actual|))`.
 */
export function diffScenarioJson(
  expected: unknown,
  actual: unknown,
  options: ScenarioJsonDiffOptions = {},
): string[] {
  const absEpsilon = options.absEpsilon ?? DEFAULT_ABS_EPSILON;
  const relEpsilon = options.relEpsilon ?? DEFAULT_REL_EPSILON;
  const diffs: string[] = [];
  walk(expected, actual, '', diffs, absEpsilon, relEpsilon);
  return diffs;
}

function walk(
  expected: unknown,
  actual: unknown,
  base: string,
  diffs: string[],
  absEpsilon: number,
  relEpsilon: number,
): void {
  if (typeof expected === 'number' && typeof actual === 'number') {
    if (!numberClose(expected, actual, absEpsilon, relEpsilon)) diffs.push(base);
    return;
  }
  if (typeof expected !== typeof actual) {
    diffs.push(base);
    return;
  }
  if (expected === null || actual === null) {
    if (expected !== actual) diffs.push(base);
    return;
  }
  if (typeof expected !== 'object') {
    if (!Object.is(expected, actual) && expected !== actual) diffs.push(base);
    return;
  }
  if (Array.isArray(expected) || Array.isArray(actual)) {
    if (!Array.isArray(expected) || !Array.isArray(actual)) {
      diffs.push(base);
      return;
    }
    if (expected.length !== actual.length) {
      diffs.push(base ? `${base}.length` : 'length');
    }
    const count = Math.min(expected.length, actual.length);
    for (let index = 0; index < count; index += 1) {
      walk(expected[index], actual[index], `${base}[${index}]`, diffs, absEpsilon, relEpsilon);
    }
    return;
  }

  const expectedRecord = expected as Record<string, unknown>;
  const actualRecord = actual as Record<string, unknown>;
  const keys = Array.from(
    new Set([...Object.keys(expectedRecord), ...Object.keys(actualRecord)]),
  ).sort();
  for (const key of keys) {
    const path = base ? `${base}.${key}` : key;
    const expectedHas = Object.prototype.hasOwnProperty.call(expectedRecord, key);
    const actualHas = Object.prototype.hasOwnProperty.call(actualRecord, key);
    if (!expectedHas || !actualHas) {
      diffs.push(path);
      continue;
    }
    walk(expectedRecord[key], actualRecord[key], path, diffs, absEpsilon, relEpsilon);
  }
}

/** JSON-normalize a value (drops object properties whose value is `undefined`). */
export function normalizeJsonValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
