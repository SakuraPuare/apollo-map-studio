import { isRecord } from '../detect';
import type { SchemaNode, SchemaPath, SchemaPathSegment, SchemaRegistry } from './types';

function parsePath(path: SchemaPath): SchemaPathSegment[] {
  if (typeof path !== 'string') return [...path];
  const trimmed = path.trim();
  if (trimmed === '' || trimmed === '$') return [];
  const source = trimmed.startsWith('$') ? trimmed.slice(1) : trimmed;
  const segments: SchemaPathSegment[] = [];
  const token = /([^.[\]]+)|\[(\d*)\]/g;
  let match: RegExpExecArray | null;
  while ((match = token.exec(source)) !== null) {
    const name = match[1];
    const index = match[2];
    if (name !== undefined && name !== '') {
      segments.push(name);
    } else if (index !== undefined) {
      segments.push(index === '' ? '[]' : Number(index));
    }
  }
  return segments;
}

function resolveRef(
  node: SchemaNode | undefined,
  registry: SchemaRegistry,
): SchemaNode | undefined {
  let current: SchemaNode | undefined = node;
  const seen = new Set<string>();
  while (current?.kind === 'ref') {
    if (seen.has(current.ref)) return undefined;
    seen.add(current.ref);
    current = registry[current.ref];
  }
  return current;
}

/** 按路径查找 schema 节点（穿越 ref/object/oneOf/array；数组用整数下标或 `[]`）。 */
export function getNodeAtPath(
  root: SchemaNode | string,
  path: SchemaPath,
  registry: SchemaRegistry = {},
): SchemaNode | null {
  const start = typeof root === 'string' ? registry[root] : root;
  if (!start) return null;
  let current: SchemaNode | undefined = start;
  for (const segment of parsePath(path)) {
    const node = resolveRef(current, registry);
    if (!node) return null;
    let next: SchemaNode | undefined;
    if (typeof segment === 'number' || segment === '[]') {
      if (node.kind === 'array') next = node.items;
    } else if (node.kind === 'object') {
      next = node.fields[segment];
    } else if (node.kind === 'oneOf') {
      next = node.variants[segment] ?? node.fields?.[segment];
    }
    if (!next) return null;
    current = next;
  }
  return current ?? null;
}

/** 读取 JSON 值上的路径（数组只接受数字下标）。 */
export function getValueAtPath(value: unknown, path: SchemaPath): unknown {
  let current: unknown = value;
  for (const segment of parsePath(path)) {
    if (typeof segment === 'number') {
      if (!Array.isArray(current) || segment < 0 || segment >= current.length) return undefined;
      current = current[segment];
    } else {
      if (!isRecord(current) || !(segment in current)) return undefined;
      current = current[segment];
    }
  }
  return current;
}

function setOnContainer(
  container: unknown,
  segment: SchemaPathSegment,
  value: unknown,
  create: boolean,
): boolean {
  if (typeof segment === 'number') {
    if (!Array.isArray(container)) return false;
    if (segment >= 0 && segment < container.length) {
      container[segment] = value;
      return true;
    }
    if (create && segment === container.length) {
      container.push(value);
      return true;
    }
    return false;
  }
  if (!isRecord(container)) return false;
  if (!create && !(segment in container)) return false;
  container[segment] = value;
  return true;
}

/** 原地写入 `target` 上 `path` 处的值；返回是否成功。 */
export function setAtPath(target: unknown, path: SchemaPath, value: unknown): boolean {
  const segments = parsePath(path);
  if (segments.length === 0) return false;
  const last = segments[segments.length - 1];
  if (last === undefined) return false;
  let parent: unknown = target;
  for (let i = 0; i < segments.length - 1; i += 1) {
    const segment = segments[i];
    if (segment === undefined || segment === '[]') return false;
    if (typeof segment === 'number') {
      if (!Array.isArray(parent)) return false;
      parent = parent[segment];
    } else {
      if (!isRecord(parent)) return false;
      parent = parent[segment];
    }
  }
  if (last === '[]') return false;
  return setOnContainer(parent, last, value, true);
}

/** 原地删除 `target` 上 `path` 处的键/数组元素；返回是否成功。 */
export function unsetAtPath(target: unknown, path: SchemaPath): boolean {
  const segments = parsePath(path);
  if (segments.length === 0) return false;
  const last = segments[segments.length - 1];
  if (last === undefined || last === '[]') return false;
  let parent: unknown = target;
  for (let i = 0; i < segments.length - 1; i += 1) {
    const segment = segments[i];
    if (segment === undefined || segment === '[]') return false;
    if (typeof segment === 'number') {
      if (!Array.isArray(parent)) return false;
      parent = parent[segment];
    } else {
      if (!isRecord(parent)) return false;
      parent = parent[segment];
    }
  }
  if (typeof last === 'number') {
    if (!Array.isArray(parent) || last < 0 || last >= parent.length) return false;
    parent.splice(last, 1);
    return true;
  }
  if (!isRecord(parent) || !(last in parent)) return false;
  delete parent[last];
  return true;
}
