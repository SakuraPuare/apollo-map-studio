import { t } from '@/i18n';
import { detectScenarioFormat, isRecord } from '@/io/scenario/detect';
import type { ScenarioFormat } from '@/types/scenario';
import {
  defaultValueFor,
  resolveSchemaNode,
  type SchemaAnyNode,
  type SchemaNode,
  type SchemaOneOfNode,
  type SchemaRegistry,
} from '@/io/scenario/schema';

export const INPUT_CLASS =
  'w-full min-w-0 rounded border border-white/10 bg-zinc-800/50 px-1.5 py-0.5 text-[11px] text-zinc-200 focus:border-cyan-500/50 focus:outline-none';

export const SELECT_CLASS = `${INPUT_CLASS} text-[10px]`;

export const ANY_SCHEMA: SchemaAnyNode = { kind: 'any' };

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

export function unknownKeysFor(
  fields: Readonly<Record<string, SchemaNode>>,
  record: Record<string, unknown>,
): string[] {
  const out: string[] = [];
  for (const key of Object.keys(record)) {
    if (!(key in fields)) out.push(key);
  }
  return out;
}
