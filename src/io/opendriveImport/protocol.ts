import type { OpenDriveConversionDiagnostic } from '@/io/opendrive/toApollo';
import type { OpenDriveDocument } from '@/io/opendrive/types';
import type { ApolloMapBounds } from '@/types/apollo';
import type { MapEntity } from '@/types/entities';

/** Structured-cloneable result produced by parsing + converting one `.xodr` file. */
export interface OpenDriveImportResult {
  document: OpenDriveDocument;
  entities: MapEntity[];
  bounds?: ApolloMapBounds;
  projString: string;
  diagnostics: OpenDriveConversionDiagnostic[];
}

export interface OpenDriveImportRequest {
  type: 'IMPORT_XODR';
  requestId: string;
  text: string;
  /** Optional fallback PROJ string when the XODR header has no geoReference. */
  projString?: string;
}

export interface OpenDriveImportSuccessResponse {
  type: 'IMPORT_RESULT';
  requestId: string;
  result: OpenDriveImportResult;
}

export interface OpenDriveImportErrorResponse {
  type: 'ERROR';
  requestId: string;
  message: string;
  stack?: string;
}

export type OpenDriveImportResponse = OpenDriveImportSuccessResponse | OpenDriveImportErrorResponse;

export interface OpenDriveImportWorkerPort {
  onmessage: ((event: MessageEvent<OpenDriveImportResponse>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  postMessage(request: OpenDriveImportRequest): void;
  terminate(): void;
}
