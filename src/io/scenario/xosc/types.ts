import type { RoadNetworkResolver } from '@/io/opendrive/resolver';

export type ParamMap = ReadonlyMap<string, string>;

export interface ScenarioDiagnostic {
  severity: 'error' | 'warning' | 'info';
  code: string;
  path?: string;
  message: string;
}

export interface XoscImportResult {
  document: Record<string, unknown>;
  diagnostics: ScenarioDiagnostic[];
  xoscVersion: string;
}

export interface CatalogLookupRequest {
  /** `catalogName` from the CatalogReference (after parameter substitution). */
  catalogName: string;
  /** `entryName` from the CatalogReference (after parameter substitution). */
  entryName: string;
  /** Catalog category hinted by the call site (e.g. `VehicleCatalog`, `RouteCatalog`). */
  catalogType?: string;
  /** Directory declared for this catalog category in `<CatalogLocations>`, when known. */
  directoryPath?: string;
  /** Every `<CatalogLocations>` category -> directory path declared by the scenario. */
  directories: Readonly<Record<string, string>>;
}

/** Return catalog XML text for a catalog reference, or undefined when unavailable. */
export type XoscCatalogResolver = (request: CatalogLookupRequest) => string | undefined;

export interface XoscImportOptions {
  resolver?: RoadNetworkResolver;
  projString?: string;
  filename?: string;
  /** Catalog XML documents keyed by the `catalogName` used in CatalogReferences. */
  catalogs?: Readonly<Record<string, string>>;
  /** Resolve catalog XML on demand (e.g. from disk or a bundled archive). */
  readCatalog?: XoscCatalogResolver;
}
