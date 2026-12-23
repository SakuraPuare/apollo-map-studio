import { XMLParser, XMLValidator } from 'fast-xml-parser';
import type { ScenarioDiagnostic } from './types';

export type XmlNode = Record<string, unknown>;

export function isXmlNode(value: unknown): value is XmlNode {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function asNode(value: unknown): XmlNode | undefined {
  return isXmlNode(value) ? value : undefined;
}

export function toArray(value: unknown): unknown[] {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

export function childNode(node: XmlNode, name: string): XmlNode | undefined {
  return asNode(node[name]);
}

export function childNodes(node: XmlNode, name: string): unknown[] {
  return toArray(node[name]);
}

export function childNodeList(node: XmlNode, name: string): XmlNode[] {
  return childNodes(node, name).filter(isXmlNode);
}

export function attrRaw(node: XmlNode, name: string): string | undefined {
  const value = node[`@_${name}`];
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  return undefined;
}

export function elementKeys(node: XmlNode): string[] {
  return Object.keys(node).filter((key) => !key.startsWith('@_') && key !== '#text');
}

export function toNumber(raw: string | undefined, fallback?: number): number | undefined {
  if (raw === undefined) return fallback;
  const trimmed = raw.trim();
  if (trimmed === '') return fallback;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function toBool(raw: string | undefined): boolean | undefined {
  if (raw === undefined) return undefined;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1') return true;
  if (normalized === 'false' || normalized === '0') return false;
  return undefined;
}

export class DiagnosticCollector {
  readonly items: ScenarioDiagnostic[] = [];

  add(severity: ScenarioDiagnostic['severity'], code: string, path: string, message: string): void {
    const exists = this.items.some(
      (item) =>
        item.severity === severity &&
        item.code === code &&
        item.path === path &&
        item.message === message,
    );
    if (exists) return;
    const diagnostic: ScenarioDiagnostic = { severity, code, message };
    if (path) diagnostic.path = path;
    this.items.push(diagnostic);
  }

  warn(code: string, path: string, message: string): void {
    this.add('warning', code, path, message);
  }

  info(code: string, path: string, message: string): void {
    this.add('info', code, path, message);
  }

  error(code: string, path: string, message: string): void {
    this.add('error', code, path, message);
  }
}

const XML_PARSER_OPTIONS = {
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  parseAttributeValue: false,
  parseTagValue: false,
  trimValues: true,
  allowBooleanAttributes: true,
  ignoreDeclaration: true,
  ignorePiTags: true,
  processEntities: true,
};

export function parseXoscXml(xml: string, diagnostics: DiagnosticCollector): XmlNode | null {
  try {
    const validation = XMLValidator.validate(xml);
    if (validation !== true) {
      const details = validation.err;
      diagnostics.error(
        'XML_VALIDATION_ERROR',
        '',
        `Malformed XML (line ${details.line}, col ${details.col}): ${details.msg}`,
      );
    }
    const parser = new XMLParser(XML_PARSER_OPTIONS);
    const parsed: unknown = parser.parse(xml);
    if (!isXmlNode(parsed)) {
      diagnostics.error('XML_PARSE_ERROR', '', 'XML document did not produce an object root');
      return null;
    }
    const root = childNode(parsed, 'OpenSCENARIO');
    if (!root) {
      diagnostics.error('MISSING_ROOT', '', 'XML root element <OpenSCENARIO> is missing');
      return null;
    }
    return root;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'failed to parse XML';
    diagnostics.error('XML_PARSE_ERROR', '', message);
    return null;
  }
}

export function warnUnknownChildren(
  node: XmlNode,
  known: readonly string[],
  path: string,
  diagnostics: DiagnosticCollector,
): void {
  for (const key of elementKeys(node)) {
    if (known.includes(key)) continue;
    diagnostics.warn('UNSUPPORTED_ELEMENT', `${path}/${key}`, `Unsupported element <${key}>`);
  }
}
