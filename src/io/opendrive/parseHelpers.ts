/** Internal helpers for tolerant fast-xml-parser output access. */

import { isRecord } from '@/io/scenario/detect';

export type XmlRecord = Record<string, unknown>;

export { isRecord };

export function asRecord(value: unknown): XmlRecord {
  return isRecord(value) ? value : {};
}

/** fast-xml-parser yields "" for empty elements; keep only record-shaped entries. */
export function toRecordArray(value: unknown): XmlRecord[] {
  if (value === undefined || value === null) return [];
  const items = Array.isArray(value) ? value : [value];
  return items.filter((item): item is XmlRecord => isRecord(item));
}

function attrValue(node: unknown, key: string): unknown {
  if (!isRecord(node)) return undefined;
  return node[`@_${key}`];
}

/** All XML attributes on a node (without fast-xml-parser's `@_` prefix), values preserved as strings. */
export function attributesOf(node: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!isRecord(node)) return out;
  for (const [key, value] of Object.entries(node)) {
    if (!key.startsWith('@_')) continue;
    if (value === undefined || value === null) continue;
    out[key.slice(2)] = String(value);
  }
  return out;
}

export function attrString(node: unknown, key: string, fallback = ''): string {
  const value = attrValue(node, key);
  if (value === undefined || value === null) return fallback;
  return String(value).trim();
}

export function attrNumber(node: unknown, key: string, fallback = 0): number {
  const value = attrValue(node, key);
  return toNumber(value, fallback);
}

export function attrOptionalNumber(node: unknown, key: string): number | undefined {
  const value = attrValue(node, key);
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function attrOptionalString(node: unknown, key: string): string | undefined {
  const value = attrValue(node, key);
  if (value === undefined || value === null) return undefined;
  const text = String(value).trim();
  return text === '' ? undefined : text;
}

export function attrBoolean(node: unknown, key: string): boolean | undefined {
  const value = attrValue(node, key);
  if (value === undefined || value === null) return undefined;
  const text = String(value).trim().toLowerCase();
  if (text === 'true' || text === '1' || text === 'yes' || text === 'on') return true;
  if (text === 'false' || text === '0' || text === 'no' || text === 'off') return false;
  return undefined;
}

export function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : fallback;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed === '') return fallback;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

/** Text content of a leaf element (handles string and {#text} shapes). */
export function textOf(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number') return String(value);
  if (isRecord(value)) {
    const text = value['#text'];
    if (typeof text === 'string') return text.trim();
    if (typeof text === 'number') return String(text);
  }
  return '';
}
