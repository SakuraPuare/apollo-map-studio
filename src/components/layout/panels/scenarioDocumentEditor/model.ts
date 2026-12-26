import { t } from '@/i18n';
import { detectScenarioFormat, isRecord } from '@/io/scenario/detect';
import type { ScenarioFormat } from '@/types/scenario';
import {
  defaultValueFor,
  resolveSchemaNode,
  type SchemaAnyNode,
  type SchemaNode,
  type SchemaObjectNode,
  type SchemaOneOfNode,
  type SchemaRegistry,
} from '@/io/scenario/schema';

export const INPUT_CLASS =
  'w-full min-w-0 rounded border border-white/10 bg-zinc-800/50 px-1.5 py-0.5 text-[11px] text-zinc-200 focus:border-cyan-500/50 focus:outline-none';

export const SELECT_CLASS = `${INPUT_CLASS} text-[10px]`;

export const ANY_SCHEMA: SchemaAnyNode = { kind: 'any' };

/**
 * 属性表单默认展开到扩展块/一级子对象，更深的数组项保持折叠（可用搜索强制展开）。
 * @public
 */
export const DEFAULT_SCENARIO_EXPAND_DEPTH = 3;

export type ScenarioPropertiesExpandMode = 'default' | 'expanded' | 'collapsed';

export function resolveScenarioExpandDepth(mode: ScenarioPropertiesExpandMode): number {
  if (mode === 'expanded') return Number.MAX_SAFE_INTEGER;
  if (mode === 'collapsed') return -1;
  return DEFAULT_SCENARIO_EXPAND_DEPTH;
}

export function formatPath(path: readonly (string | number)[]): string {
  if (path.length === 0) return '$';
  let out = '';
  for (const segment of path) {
    if (typeof segment === 'number') {
      out += `[${segment}]`;
    } else {
      out += out === '' ? segment : `.${segment}`;
    }
  }
  return out;
}

export function fieldIsRequired(node: SchemaNode, registry: SchemaRegistry): boolean {
  if (node.required === true) return true;
  return resolveSchemaNode(node, registry)?.required === true;
}

export function fieldProtoName(node: SchemaNode, registry: SchemaRegistry): string | undefined {
  return node.protoName ?? resolveSchemaNode(node, registry)?.protoName;
}

export function fieldTooltip(node: SchemaNode, registry: SchemaRegistry): string | undefined {
  const resolved = resolveSchemaNode(node, registry);
  const parts: string[] = [];
  const description = node.description ?? resolved?.description;
  if (description) parts.push(description);
  const protoName = node.protoName ?? resolved?.protoName;
  if (protoName) parts.push(`proto: ${protoName}`);
  return parts.length > 0 ? parts.join(' · ') : undefined;
}

export function nodeNeedsInitialization(node: SchemaNode, registry: SchemaRegistry): boolean {
  const resolved = resolveSchemaNode(node, registry);
  if (!resolved) return false;
  return resolved.kind === 'object' || resolved.kind === 'oneOf' || resolved.kind === 'array';
}

/** Starter value for a newly added field/item; prefers schema defaults, falls back to kind zero values. */
export function initialValueFor(node: SchemaNode, registry: SchemaRegistry): unknown {
  const resolved = resolveSchemaNode(node, registry);
  if (!resolved) return null;
  if (resolved.kind === 'oneOf') {
    const variantKey = resolved.defaultVariant ?? Object.keys(resolved.variants)[0];
    if (variantKey !== undefined) {
      const variant = resolved.variants[variantKey];
      if (variant) return { [variantKey]: initialValueFor(variant, registry) };
    }
    return {};
  }
  const preset = defaultValueFor(node, registry);
  if (preset !== undefined) return preset;
  switch (resolved.kind) {
    case 'string':
      return '';
    case 'number':
      return 0;
    case 'boolean':
      return false;
    case 'enum':
      return resolved.values[0] ?? '';
    case 'array':
      return [];
    case 'object':
      return {};
    case 'any':
      return null;
    case 'ref':
      return null;
  }
}

export function parseNumberInput(text: string, integer: boolean): number | null {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return null;
  if (integer && !Number.isInteger(parsed)) return null;
  return parsed;
}

export type JsonParseResult = { ok: true; value: unknown } | { ok: false; error: string };

export function parseJsonInput(text: string): JsonParseResult {
  try {
    const parsed: unknown = JSON.parse(text);
    return { ok: true, value: parsed };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : t('scenario.editor.invalidJsonFallback'),
    };
  }
}

export type RawScenarioDraftResult =
  | { ok: true; raw: Record<string, unknown>; format: ScenarioFormat }
  | { ok: false; errorKey: 'invalidJson' | 'mustBeObject' | 'unrecognized'; detail?: string };

/** 解析整份 JSON 草稿并检测场景格式；与组件解耦以便单测覆盖边界。 */
export function parseRawScenarioDraft(text: string): RawScenarioDraftResult {
  const parsed = parseJsonInput(text);
  if (!parsed.ok) return { ok: false, errorKey: 'invalidJson', detail: parsed.error };
  if (!isRecord(parsed.value)) return { ok: false, errorKey: 'mustBeObject' };
  const format = detectScenarioFormat(parsed.value);
  if (!format) return { ok: false, errorKey: 'unrecognized' };
  return { ok: true, raw: parsed.value, format };
}

export function stringifyJsonValue(value: unknown): string {
  if (value === undefined) return 'null';
  try {
    return JSON.stringify(value, null, 2) ?? 'null';
  } catch {
    return String(value);
  }
}

export function findVariantKey(node: SchemaOneOfNode, value: unknown): string | null {
  if (!isRecord(value)) return null;
  for (const key of Object.keys(node.variants)) {
    if (key in value && value[key] !== undefined) return key;
  }
  return null;
}

export function oneOfValueForVariant(
  node: SchemaOneOfNode,
  variant: string,
  registry: SchemaRegistry,
  currentValue?: unknown,
): Record<string, unknown> {
  const variantNode = node.variants[variant];
  const next: Record<string, unknown> = {};
  if (node.fields && isRecord(currentValue)) {
    for (const key of Object.keys(node.fields)) {
      if (currentValue[key] !== undefined) next[key] = currentValue[key];
    }
  }
  next[variant] = variantNode ? initialValueFor(variantNode, registry) : null;
  return next;
}

const RESERVED_FIELD_KEYS: Record<string, boolean> = {
  ['__proto__']: true,
  constructor: true,
  prototype: true,
  toString: true,
  hasOwnProperty: true,
};

/**
 * Keys that shadow prototype members cannot be safely created as raw JSON fields.
 * @public
 */
export function isReservedFieldKey(key: string): boolean {
  return Object.hasOwn(RESERVED_FIELD_KEYS, key) || key in Object.prototype;
}

/** Validate a raw unknown-field key and return the trimmed key, or null when it must be rejected. */
export function normalizeUnknownFieldKey(
  fields: Readonly<Record<string, SchemaNode>>,
  record: Record<string, unknown>,
  rawKey: string,
): string | null {
  const key = rawKey.trim();
  if (key === '' || isReservedFieldKey(key)) return null;
  if (Object.hasOwn(fields, key) || Object.hasOwn(record, key)) return null;
  return key;
}

export function unknownKeysFor(
  fields: Readonly<Record<string, SchemaNode>>,
  record: Record<string, unknown>,
): string[] {
  const out: string[] = [];
  for (const key of Object.keys(record)) {
    if (!Object.hasOwn(fields, key)) out.push(key);
  }
  return out;
}

/** 搜索匹配：按格式化的字段路径（如 `scenario.autoCarInfo.start.x`）与叶子值匹配子树。 */
export function subtreeContainsQuery(value: unknown, pathKey: string, query: string): boolean {
  if (typeof value === 'string') return value.toLowerCase().includes(query);
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value).toLowerCase().includes(query);
  }
  if (Array.isArray(value)) {
    return value.some((item, index) => {
      const itemPath = `${pathKey}[${index}]`;
      return itemPath.toLowerCase().includes(query) || subtreeContainsQuery(item, itemPath, query);
    });
  }
  if (isRecord(value)) {
    return Object.keys(value).some((key) => {
      const childPath = `${pathKey}.${key}`;
      return (
        childPath.toLowerCase().includes(query) ||
        subtreeContainsQuery(value[key], childPath, query)
      );
    });
  }
  return false;
}

/** 独立区块的可见性判据：路径/key 命中或子树值命中（query 为空视为全部可见）。 */
export function matchesFieldQuery(value: unknown, pathKey: string, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (needle === '') return true;
  return pathKey.toLowerCase().includes(needle) || subtreeContainsQuery(value, pathKey, needle);
}

/** schema 字段名（含嵌套对象/数组项/oneOf 变体）是否命中搜索词。 */
export function schemaContainsQuery(
  node: SchemaNode,
  query: string,
  registry: SchemaRegistry,
): boolean {
  const needle = query.trim().toLowerCase();
  if (needle === '') return true;
  return schemaNodeContains(node, needle, registry, new Set(), 0);
}

function schemaNodeContains(
  node: SchemaNode,
  needle: string,
  registry: SchemaRegistry,
  seenRefs: Set<string>,
  depth: number,
): boolean {
  if (depth > 12) return false;
  if (node.kind === 'ref') {
    if (seenRefs.has(node.ref)) return false;
    const target = registry[node.ref];
    if (!target) return false;
    const nextSeen = new Set(seenRefs);
    nextSeen.add(node.ref);
    return schemaNodeContains(target, needle, registry, nextSeen, depth + 1);
  }
  if (node.kind === 'object') {
    return Object.entries(node.fields).some(
      ([key, child]) =>
        key.toLowerCase().includes(needle) ||
        schemaNodeContains(child, needle, registry, seenRefs, depth + 1),
    );
  }
  if (node.kind === 'array') {
    return schemaNodeContains(node.items, needle, registry, seenRefs, depth + 1);
  }
  if (node.kind === 'oneOf') {
    const variantsMatch = Object.entries(node.variants).some(
      ([key, child]) =>
        key.toLowerCase().includes(needle) ||
        schemaNodeContains(child, needle, registry, seenRefs, depth + 1),
    );
    if (variantsMatch) return true;
    if (!node.fields) return false;
    return Object.entries(node.fields).some(
      ([key, child]) =>
        key.toLowerCase().includes(needle) ||
        schemaNodeContains(child, needle, registry, seenRefs, depth + 1),
    );
  }
  return false;
}

export function resolveObjectNode(
  node: SchemaNode | undefined,
  registry: SchemaRegistry,
): SchemaObjectNode | null {
  if (!node) return null;
  const resolved = resolveSchemaNode(node, registry);
  return resolved?.kind === 'object' ? resolved : null;
}
