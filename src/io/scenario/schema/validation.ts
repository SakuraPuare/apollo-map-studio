import { isRecord } from '../detect';
import type { SchemaDiagnostic, SchemaNode, SchemaRegistry, SchemaSeverity } from './types';

const ROOT_PATH = '$';

export function makeDiagnostic(
  severity: SchemaSeverity,
  code: string,
  path: string,
  message: string,
): SchemaDiagnostic {
  return { severity, code, path, message };
}

function resolveRef(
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

function childPath(path: string, key: string): string {
  return key === '' ? path : `${path}.${key}`;
}

function describeNode(node: SchemaNode): string {
  switch (node.kind) {
    case 'string':
      return 'string';
    case 'number':
      return node.integer ? 'integer' : 'number';
    case 'boolean':
      return 'boolean';
    case 'enum':
      return `one of [${node.values.join(', ')}]`;
    case 'array':
      return 'array';
    case 'object':
      return 'object';
    case 'oneOf':
      return 'object matching one of its variants';
    case 'ref':
      return `ref(${node.ref})`;
    case 'any':
      return 'any JSON value';
  }
  return 'unknown';
}

function describeValue(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

export function validateSchema(
  value: unknown,
  root: SchemaNode | string,
  registry: SchemaRegistry = {},
): SchemaDiagnostic[] {
  const out: SchemaDiagnostic[] = [];
  let node: SchemaNode | undefined;
  if (typeof root === 'string') {
    node = resolveRef(registry[root], registry);
    if (!node) {
      return [
        makeDiagnostic(
          'error',
          'ref-not-found',
          ROOT_PATH,
          `Unresolved schema reference "${root}"`,
        ),
      ];
    }
  } else {
    node = root;
  }
  validateNode(value, node, ROOT_PATH, value, registry, out);
  return out;
}

function validateNode(
  value: unknown,
  node: SchemaNode,
  path: string,
  root: unknown,
  registry: SchemaRegistry,
  out: SchemaDiagnostic[],
): void {
  if (node.kind === 'ref') {
    const resolved = resolveRef(node, registry);
    if (!resolved) {
      out.push(
        makeDiagnostic('error', 'ref-not-found', path, `Unresolved schema reference "${node.ref}"`),
      );
      return;
    }
    if (value === undefined) {
      if (node.required) {
        out.push(makeDiagnostic('error', 'missing-required', path, 'Required value is missing'));
      }
      return;
    }
    validateNode(value, resolved, path, root, registry, out);
    if (node.custom) {
      out.push(...node.custom(value, { path, root, registry }));
    }
    return;
  }

  if (value === undefined) {
    if (node.required) {
      out.push(makeDiagnostic('error', 'missing-required', path, 'Required value is missing'));
    }
    return;
  }

  let shouldRunCustom = true;
  switch (node.kind) {
    case 'any':
      break;
    case 'string':
      if (typeof value !== 'string') {
        out.push(typeMismatch(node, path, value));
        shouldRunCustom = false;
      }
      break;
    case 'number':
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        out.push(typeMismatch(node, path, value));
        shouldRunCustom = false;
      } else if (node.integer && !Number.isInteger(value)) {
        out.push(makeDiagnostic('error', 'type-mismatch', path, `Expected integer, got ${value}`));
        shouldRunCustom = false;
      }
      break;
    case 'boolean':
      if (typeof value !== 'boolean') {
        out.push(typeMismatch(node, path, value));
        shouldRunCustom = false;
      }
      break;
    case 'enum':
      if (typeof value !== 'string') {
        out.push(typeMismatch(node, path, value));
        shouldRunCustom = false;
      } else if (!node.values.includes(value)) {
        out.push(
          makeDiagnostic(
            'error',
            'enum-invalid',
            path,
            `Value ${JSON.stringify(value)} is not one of [${node.values.join(', ')}]`,
          ),
        );
      }
      break;
    case 'array':
      if (!Array.isArray(value)) {
        out.push(typeMismatch(node, path, value));
        shouldRunCustom = false;
      } else {
        if (node.minItems !== undefined && value.length < node.minItems) {
          out.push(
            makeDiagnostic(
              'error',
              'min-items',
              path,
              `Expected at least ${node.minItems} item(s), got ${value.length}`,
            ),
          );
        }
        value.forEach((item, index) => {
          validateNode(item, node.items, `${path}[${index}]`, root, registry, out);
        });
      }
      break;
    case 'object':
      validateObject(value, node, path, root, registry, out);
      break;
    case 'oneOf':
      validateOneOf(value, node, path, root, registry, out);
      break;
  }

  if (shouldRunCustom && node.custom) {
    out.push(...node.custom(value, { path, root, registry }));
  }
}

function validateObject(
  value: unknown,
  node: Extract<SchemaNode, { kind: 'object' }>,
  path: string,
  root: unknown,
  registry: SchemaRegistry,
  out: SchemaDiagnostic[],
): void {
  if (!isRecord(value)) {
    out.push(typeMismatch(node, path, value));
    return;
  }
  for (const key of Object.keys(value)) {
    if (!(key in node.fields)) {
      out.push(
        makeDiagnostic('warning', 'unknown-key', childPath(path, key), `Unknown field "${key}"`),
      );
    }
  }
  for (const [key, child] of Object.entries(node.fields)) {
    const childValue = key in value ? value[key] : undefined;
    validateNode(childValue, child, childPath(path, key), root, registry, out);
  }
}

function validateOneOf(
  value: unknown,
  node: Extract<SchemaNode, { kind: 'oneOf' }>,
  path: string,
  root: unknown,
  registry: SchemaRegistry,
  out: SchemaDiagnostic[],
): void {
  if (!isRecord(value)) {
    out.push(typeMismatch(node, path, value));
    return;
  }
  const baseFields = node.fields ?? {};
  for (const key of Object.keys(value)) {
    if (!(key in node.variants) && !(key in baseFields)) {
      out.push(
        makeDiagnostic('warning', 'unknown-key', childPath(path, key), `Unknown field "${key}"`),
      );
    }
  }
  for (const [key, child] of Object.entries(baseFields)) {
    const childValue = key in value ? value[key] : undefined;
    validateNode(childValue, child, childPath(path, key), root, registry, out);
  }
  const present = Object.keys(node.variants).filter(
    (key) => key in value && value[key] !== undefined,
  );
  if (present.length !== 1) {
    out.push(
      makeDiagnostic(
        'error',
        'oneof-exclusive',
        path,
        `Expected exactly one of [${Object.keys(node.variants).join(', ')}], found ${
          present.length === 0 ? 'none' : present.join(', ')
        }`,
      ),
    );
    return;
  }
  const chosenKey = present[0];
  if (chosenKey === undefined) return;
  const variant = node.variants[chosenKey];
  if (!variant) return;
  validateNode(value[chosenKey], variant, childPath(path, chosenKey), root, registry, out);
}

/** 解析 ref 链并返回目标节点（供 UI/测试导航使用）。 */
export function resolveSchemaNode(
  node: SchemaNode | undefined,
  registry: SchemaRegistry,
): SchemaNode | undefined {
  return resolveRef(node, registry);
}

function typeMismatch(node: SchemaNode, path: string, value: unknown): SchemaDiagnostic {
  return makeDiagnostic(
    'error',
    'type-mismatch',
    path,
    `Expected ${describeNode(node)}, got ${describeValue(value)}`,
  );
}
