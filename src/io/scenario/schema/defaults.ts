import { isRecord } from '../detect';
import type { SchemaNode, SchemaRegistry } from './types';

function resolve(node: SchemaNode | undefined, registry: SchemaRegistry): SchemaNode | undefined {
  let current = node;
  const seen = new Set<string>();
  while (current?.kind === 'ref') {
    if (seen.has(current.ref)) return undefined;
    seen.add(current.ref);
    current = registry[current.ref];
  }
  return current;
}

function primitiveDefault(
  node: Extract<SchemaNode, { kind: 'string' | 'number' | 'boolean' | 'enum' }>,
  required: boolean,
): unknown {
  if (!required) return undefined;
  switch (node.kind) {
    case 'string':
      return '';
    case 'number':
      return 0;
    case 'boolean':
      return false;
    case 'enum':
      return node.values[0] ?? '';
  }
  return undefined;
}

function defaultFor(
  node: SchemaNode,
  registry: SchemaRegistry,
  depth: number,
  forceRequired: boolean,
): unknown {
  if (depth > 64) return undefined;
  const resolved = resolve(node, registry);
  if (!resolved) return undefined;
  const required = forceRequired || node.required === true || resolved.required === true;
  if (resolved.default !== undefined) return structuredClone(resolved.default);

  switch (resolved.kind) {
    case 'ref':
      return undefined;
    case 'any':
      return undefined;
    case 'string':
    case 'number':
    case 'boolean':
    case 'enum':
      return primitiveDefault(resolved, required);
    case 'array':
      return required ? [] : undefined;
    case 'object': {
      const out: Record<string, unknown> = {};
      let hasKeys = false;
      for (const [key, child] of Object.entries(resolved.fields)) {
        const value = defaultFor(child, registry, depth + 1, false);
        if (value !== undefined) {
          out[key] = value;
          hasKeys = true;
        }
      }
      if (hasKeys || required) return out;
      return undefined;
    }
    case 'oneOf': {
      const base = resolved.fields
        ? defaultFor({ kind: 'object', fields: resolved.fields }, registry, depth + 1, false)
        : undefined;
      const out: Record<string, unknown> = isRecord(base) ? { ...base } : {};
      if (resolved.defaultVariant) {
        const variant = resolved.variants[resolved.defaultVariant];
        if (variant) {
          const value = defaultFor(variant, registry, depth + 1, true);
          if (value !== undefined) {
            out[resolved.defaultVariant] = value;
            return out;
          }
        }
      }
      if (Object.keys(out).length > 0) return out;
      return undefined;
    }
  }
  return undefined;
}

/**
 * 为节点生成“可编辑骨架”默认值：
 * - 显式 `default` 优先（深拷贝）；
 * - required 的基本类型给出零值/首枚举；
 * - object 递归收集有默认值的字段（含 required 子对象）；
 * - oneOf 仅当声明了 `defaultVariant` 时展开该分支。
 */
export function defaultValueFor(node: SchemaNode, registry: SchemaRegistry = {}): unknown {
  return defaultFor(node, registry, 0, false);
}
