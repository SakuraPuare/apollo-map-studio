import type { DiagnosticCollector, XmlNode } from './diagnostics';
import {
  attrRaw,
  childNode,
  childNodeList,
  elementKeys,
  isXmlNode,
  parseXoscXml,
  toArray,
} from './diagnostics';
import type { ParamMap } from './parameters';
import { paramAttr, readParameterDeclarations, substituteString } from './parameters';
import type { XoscImportOptions } from './types';

export interface CatalogResolution {
  tag: string;
  node: XmlNode;
  catalogName: string;
  entryName: string;
  /** Parameters visible to the catalog entry (catalog-level declarations). */
  baseParams: ParamMap;
  /** ParameterAssignments from the CatalogReference (already resolved in caller scope). */
  overrides: ParamMap;
}

export interface CatalogResolveOptions {
  catalogType?: string;
  quiet?: boolean;
}

export interface CatalogContext {
  readonly directories: Readonly<Record<string, string>>;
  readonly hasSources: boolean;
  resolve(
    refNode: XmlNode,
    callerParams: ParamMap,
    path: string,
    diagnostics: DiagnosticCollector,
    options?: CatalogResolveOptions,
  ): CatalogResolution | null;
}

interface CatalogEntry {
  tag: string;
  node: XmlNode;
}

interface ParsedCatalog {
  name: string | undefined;
  params: ParamMap;
  entries: Map<string, CatalogEntry>;
}

/** Read `<CatalogLocations>` from the scenario root into a `catalogType -> directory` map. */
export function parseCatalogDirectories(
  root: XmlNode,
  params: ParamMap,
  diagnostics: DiagnosticCollector,
): Record<string, string> {
  const directories: Record<string, string> = {};
  const locations = childNode(root, 'CatalogLocations');
  if (!locations) return directories;
  const basePath = 'OpenSCENARIO/CatalogLocations';
  for (const key of elementKeys(locations)) {
    const location = childNode(locations, key);
    if (!location) continue;
    const directory = childNode(location, 'Directory');
    if (!directory) continue;
    const path = paramAttr(directory, 'path', params, `${basePath}/${key}/Directory`, diagnostics);
    if (path) directories[key] = path;
  }
  return directories;
}

function parseCatalogDocument(
  source: string,
  diagnostics: DiagnosticCollector,
): ParsedCatalog | null {
  const root = parseXoscXml(source, diagnostics);
  if (!root) return null;
  const catalogNode = childNode(root, 'Catalog');
  if (!catalogNode) {
    diagnostics.warn('INVALID_CATALOG', 'Catalog', 'Catalog document has no <Catalog> element');
    return null;
  }
  const name = attrRaw(catalogNode, 'name');
  const catalogPath = `Catalog[${name ?? '?'}]`;
  const params = readParameterDeclarations(
    catalogNode,
    new Map<string, string>(),
    catalogPath,
    diagnostics,
  ).params;
  const entries = new Map<string, CatalogEntry>();
  for (const key of elementKeys(catalogNode)) {
    if (key === 'ParameterDeclarations') continue;
    for (const item of toArray(catalogNode[key])) {
      if (!isXmlNode(item)) continue;
      const entryNode = item;
      const entryName = attrRaw(entryNode, 'name');
      if (entryName) entries.set(entryName, { tag: key, node: entryNode });
    }
  }
  return { name, params, entries };
}

function readAssignments(
  refNode: XmlNode,
  callerParams: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): ParamMap {
  const overrides = new Map<string, string>();
  for (const container of childNodeList(refNode, 'ParameterAssignments')) {
    for (const assignment of childNodeList(container, 'ParameterAssignment')) {
      const rawRef = attrRaw(assignment, 'parameterRef');
      if (!rawRef) {
        diagnostics.warn(
          'INVALID_CATALOG_REFERENCE',
          `${path}/ParameterAssignments`,
          'ParameterAssignment is missing parameterRef',
        );
        continue;
      }
      const name = rawRef.replace(/^\$/, '');
      const rawValue = attrRaw(assignment, 'value') ?? '';
      const value = substituteString(
        rawValue,
        callerParams,
        `${path}/ParameterAssignments/ParameterAssignment[${name}]`,
        diagnostics,
      );
      overrides.set(name, value);
    }
  }
  return overrides;
}

/**
 * Create a catalog resolver for one scenario import. Catalogs are supplied either as XML
 * text keyed by `catalogName` (`options.catalogs`) or on demand via `options.readCatalog`.
 */
export function createCatalogContext(
  options: XoscImportOptions,
  directories: Record<string, string>,
): CatalogContext {
  const cache = new Map<string, ParsedCatalog | null>();

  const lookupSource = (
    catalogName: string,
    entryName: string,
    catalogType: string | undefined,
  ): string | undefined => {
    const direct = options.catalogs?.[catalogName];
    if (direct !== undefined) return direct;
    if (!options.readCatalog) return undefined;
    const directoryPath =
      (catalogType ? directories[catalogType] : undefined) ?? directories[catalogName];
    return options.readCatalog({
      catalogName,
      entryName,
      catalogType,
      directoryPath,
      directories,
    });
  };

  return {
    directories,
    hasSources: options.catalogs !== undefined || options.readCatalog !== undefined,
    resolve(refNode, callerParams, path, diagnostics, optionsArg = {}) {
      const catalogName = paramAttr(refNode, 'catalogName', callerParams, path, diagnostics);
      const entryName = paramAttr(refNode, 'entryName', callerParams, path, diagnostics);
      if (!catalogName || !entryName) {
        diagnostics.warn(
          'INVALID_CATALOG_REFERENCE',
          path,
          'CatalogReference requires both catalogName and entryName',
        );
        return null;
      }
      let catalog = cache.get(catalogName);
      if (catalog === undefined) {
        const source = lookupSource(catalogName, entryName, optionsArg.catalogType);
        catalog = source === undefined ? null : parseCatalogDocument(source, diagnostics);
        cache.set(catalogName, catalog);
      }
      if (!catalog) {
        if (!optionsArg.quiet) {
          diagnostics.warn(
            'UNRESOLVED_CATALOG',
            path,
            `CatalogReference "${catalogName}::${entryName}" cannot be resolved (catalog "${catalogName}" is not available)`,
          );
        }
        return null;
      }
      const entry = catalog.entries.get(entryName);
      if (!entry) {
        if (!optionsArg.quiet) {
          diagnostics.warn(
            'UNRESOLVED_CATALOG',
            path,
            `Catalog "${catalogName}" has no entry "${entryName}"`,
          );
        }
        return null;
      }
      return {
        tag: entry.tag,
        node: entry.node,
        catalogName,
        entryName,
        baseParams: new Map([...catalog.params, ...callerParams]),
        overrides: readAssignments(refNode, callerParams, path, diagnostics),
      };
    },
  };
}
