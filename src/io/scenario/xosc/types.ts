import type { RoadNetworkResolver } from '@/io/opendrive/resolver';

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

export interface XoscImportOptions {
  resolver?: RoadNetworkResolver;
  projString?: string;
  filename?: string;
}
