import type {
  SchemaAnyNode,
  SchemaArrayNode,
  SchemaBooleanNode,
  SchemaEnumNode,
  SchemaNode,
  SchemaNumberNode,
  SchemaObjectNode,
  SchemaOneOfNode,
  SchemaRefNode,
  SchemaStringNode,
} from './types';

/** 可覆盖的字段元数据；结构性字段（kind/fields/variants/items/values/ref）不可由 meta 覆盖。 */
type Meta<T extends SchemaNode> = Partial<
  Omit<T, 'kind' | 'fields' | 'variants' | 'items' | 'values' | 'ref'>
>;

export function str(meta: Meta<SchemaStringNode> = {}): SchemaStringNode {
  return { ...meta, kind: 'string' };
}

export function num(meta: Meta<SchemaNumberNode> = {}): SchemaNumberNode {
  return { ...meta, kind: 'number' };
}

export function int(meta: Meta<SchemaNumberNode> = {}): SchemaNumberNode {
  return { ...meta, kind: 'number', integer: true };
}

export function bool(meta: Meta<SchemaBooleanNode> = {}): SchemaBooleanNode {
  return { ...meta, kind: 'boolean' };
}

export function enumOf(values: readonly string[], meta: Meta<SchemaEnumNode> = {}): SchemaEnumNode {
  return { ...meta, kind: 'enum', values };
}

export function anyNode(meta: Meta<SchemaAnyNode> = {}): SchemaAnyNode {
  return { ...meta, kind: 'any' };
}

export function arr(items: SchemaNode, meta: Meta<SchemaArrayNode> = {}): SchemaArrayNode {
  return { ...meta, kind: 'array', items };
}

export function refNode(ref: string, meta: Meta<SchemaRefNode> = {}): SchemaRefNode {
  return { ...meta, kind: 'ref', ref };
}

export function obj(
  fields: Readonly<Record<string, SchemaNode>>,
  meta: Meta<SchemaObjectNode> = {},
): SchemaObjectNode {
  return { ...meta, kind: 'object', fields };
}

/** proto snake_case → JSON lowerCamelCase（protobuf JSON 默认规则）。 */
export function camelCase(snake: string): string {
  return snake.replace(/_([a-z0-9])/g, (_match, char: string) => char.toUpperCase());
}

/** 把以 proto snake_case 命名的字段表转成 camelCase JSON 字段表，并写入 protoName 元数据。 */
export function protoFields(
  fields: Readonly<Record<string, SchemaNode>>,
): Record<string, SchemaNode> {
  const out: Record<string, SchemaNode> = {};
  for (const [key, node] of Object.entries(fields)) {
    out[camelCase(key)] = node.protoName === undefined ? { ...node, protoName: key } : node;
  }
  return out;
}

export function protoObject(
  protoNamedFields: Readonly<Record<string, SchemaNode>>,
  meta: Meta<SchemaObjectNode> = {},
): SchemaObjectNode {
  return { ...meta, kind: 'object', fields: protoFields(protoNamedFields) };
}

type ProtoOneOfMeta = Meta<SchemaOneOfNode> & {
  fields?: Readonly<Record<string, SchemaNode>>;
};

export function protoOneOf(
  protoNamedVariants: Readonly<Record<string, SchemaNode>>,
  meta: ProtoOneOfMeta = {},
): SchemaOneOfNode {
  const { fields, ...rest } = meta;
  const base: SchemaOneOfNode = {
    ...rest,
    kind: 'oneOf',
    variants: protoFields(protoNamedVariants),
  };
  if (fields) base.fields = protoFields(fields);
  return base;
}
