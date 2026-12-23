import type { DiagnosticCollector, XmlNode } from './diagnostics';
import { attrRaw, childNodeList, toBool, toNumber } from './diagnostics';

export type ParamMap = ReadonlyMap<string, string>;

export interface ParameterScopeResult {
  declarations: Record<string, unknown>[];
  params: ParamMap;
}

/** Replace `$name` and `${name}` tokens with parameter values; unknown names stay intact + warn. */
export function substituteString(
  raw: string,
  params: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): string {
  if (!raw.includes('$')) return raw;
  const withBraces = raw.replace(/\$\{([^}]+)\}/g, (match, expression: string) => {
    const name = expression.trim();
    const value = params.get(name);
    if (value !== undefined) return value;
    diagnostics.warn('UNKNOWN_PARAMETER', path, `Unknown parameter "${name}" in "${raw}"`);
    return match;
  });
  return withBraces.replace(/\$([A-Za-z_][A-Za-z0-9_]*)/g, (match, name: string) => {
    const value = params.get(name);
    if (value !== undefined) return value;
    diagnostics.warn('UNKNOWN_PARAMETER', path, `Unknown parameter "${name}" in "${raw}"`);
    return match;
  });
}

/** Read ParameterDeclarations on an element, resolve them in order, and return JSON + merged scope. */
export function readParameterDeclarations(
  owner: XmlNode,
  parent: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): ParameterScopeResult {
  const declarations: Record<string, unknown>[] = [];
  let current: ParamMap = parent;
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
      const value = substituteString(rawValue, current, declPath, diagnostics);
      current = new Map(current).set(name, value);
      const parameterType = attrRaw(decl, 'parameterType');
      const entry: Record<string, unknown> = { name, value };
      if (parameterType) entry.parameterType = parameterType;
      declarations.push(entry);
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
