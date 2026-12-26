import type { SchemaNode, SchemaRegistry } from './types';

/** Follow schema `ref` chains until a concrete node; cyclic refs resolve to undefined. */
export function resolveSchemaRef(
  node: SchemaNode | undefined,
  registry: SchemaRegistry,
): SchemaNode | undefined {
  let current = node;
  const seen = new Set<string>();
  while (current?.kind === 'ref') {
    if (seen.has(current.ref)) return undefined;
    seen.add(current.ref);
    current = registry[current.ref];
  }
  return current;
}
