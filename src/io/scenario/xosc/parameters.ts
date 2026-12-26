import type { DiagnosticCollector, XmlNode } from './diagnostics';
import { attrRaw, childNodeList, toBool, toNumber } from './diagnostics';
import { evaluateParameterExpression } from './expressions';
import type { ParamMap } from './types';

export type { ParamMap } from './types';

export interface ParameterScopeResult {
  declarations: Record<string, unknown>[];
  params: ParamMap;
}

/**
 * Replace `$name` and `${expression}` tokens with parameter values. Expressions support
 * arithmetic, parentheses, `$param` references, constants (`pi`, `e`), functions and string
 * concatenation with `+`; unresolvable tokens stay intact and emit a diagnostic.
 */
export function substituteString(
  raw: string,
  params: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): string {
  if (!raw.includes('$')) return raw;
  return raw.replace(
    /\$\{([^}]*)\}|\$([A-Za-z_][A-Za-z0-9_]*)/g,
    (match, expression: string | undefined, name: string | undefined) => {
      if (name !== undefined) {
        const value = params.get(name);
        if (value !== undefined) return value;
        diagnostics.warn('UNKNOWN_PARAMETER', path, `Unknown parameter "${name}" in "${raw}"`);
        return match;
      }
      const result = evaluateParameterExpression(expression ?? '', params);
      if (result.ok) return result.value;
      if (result.kind === 'unknown') {
        diagnostics.warn(
          'UNKNOWN_PARAMETER',
          path,
          `Unknown parameter "${result.name}" in "${raw}"`,
        );
      } else {
        diagnostics.warn(
          'INVALID_EXPRESSION',
          path,
          `Cannot evaluate "${match}": ${result.message}`,
        );
      }
      return match;
    },
  );
}

/**
 * Read ParameterDeclarations on an element, resolve them in order, and return JSON + merged
 * scope. `overrides` (e.g. CatalogReference ParameterAssignments) take precedence over the
 * element's declared defaults.
 */
export function readParameterDeclarations(
  owner: XmlNode,
  parent: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
  overrides?: ParamMap,
): ParameterScopeResult {
  const declarations: Record<string, unknown>[] = [];
  let current: ParamMap = parent;
  const declared = new Set<string>();
  for (const container of childNodeList(owner, 'ParameterDeclarations')) {
    for (const decl of childNodeList(container, 'ParameterDeclaration')) {
      const name = attrRaw(decl, 'name');
      const rawValue = attrRaw(decl, 'value') ?? '';
      if (!name) {
        diagnostics.warn(
          'INVALID_PARAMETER',
          `${path}/ParameterDeclarations/ParameterDeclaration`,
          'ParameterDeclaration is missing a name',
        );
        continue;
      }
      const declPath = `${path}/ParameterDeclarations/ParameterDeclaration[${name}]`;
      let value = substituteString(rawValue, current, declPath, diagnostics);
      const override = overrides?.get(name);
      if (override !== undefined) value = override;
      current = new Map(current).set(name, value);
      declared.add(name);
      const rawType = attrRaw(decl, 'parameterType');
      const parameterType =
        rawType === 'integer' ? 'int' : rawType === 'float' ? 'double' : (rawType ?? 'string');
      const entry: Record<string, unknown> = { name, value, parameterType };
      const constraintGroups = childNodeList(decl, 'ValueConstraintGroup').map((group, index) => ({
        constraints: childNodeList(group, 'ValueConstraint').map((constraint, constraintIndex) => {
          const constraintPath = `${declPath}/ValueConstraintGroup[${index}]/ValueConstraint[${constraintIndex}]`;
          return {
            rule: attrRaw(constraint, 'rule') ?? 'equalTo',
            value: paramAttr(constraint, 'value', current, constraintPath, diagnostics) ?? '',
          };
        }),
      }));
      const nonEmptyGroups = constraintGroups.filter((group) => group.constraints.length > 0);
      if (nonEmptyGroups.length > 0) entry.constraintGroups = nonEmptyGroups;
      declarations.push(entry);
    }
  }
  if (overrides) {
    for (const [name, value] of overrides) {
      if (!declared.has(name)) current = new Map(current).set(name, value);
    }
  }
  return { declarations, params: current };
}

export function collectParams(
  owner: XmlNode,
  parent: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): ParamMap {
  return readParameterDeclarations(owner, parent, path, diagnostics).params;
}

export function paramAttr(
  node: XmlNode,
  name: string,
  params: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): string | undefined {
  const raw = attrRaw(node, name);
  if (raw === undefined) return undefined;
  return substituteString(raw, params, `${path}/@${name}`, diagnostics);
}

export function paramAttrNumber(
  node: XmlNode,
  name: string,
  params: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): number | undefined {
  const raw = attrRaw(node, name);
  if (raw === undefined) return undefined;
  const substituted = substituteString(raw, params, `${path}/@${name}`, diagnostics);
  const parsed = toNumber(substituted);
  if (parsed === undefined) {
    diagnostics.warn(
      'INVALID_NUMBER',
      `${path}/@${name}`,
      `Attribute "${name}" value "${raw}" is not numeric`,
    );
  }
  return parsed;
}

export function paramAttrBool(
  node: XmlNode,
  name: string,
  params: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): boolean | undefined {
  const raw = attrRaw(node, name);
  if (raw === undefined) return undefined;
  const substituted = substituteString(raw, params, `${path}/@${name}`, diagnostics);
  return toBool(substituted);
}
