import type { ApolloMapBounds, ApolloMapHeader, ApolloMapImportInfo } from '@/types/apollo';
import type { MapEntity } from '@/types/entities';
import type { ProgressDetails } from '@/types/progress';

export interface ApolloIOProgress extends ProgressDetails {
  label: string;
  detail?: string;
  progress: number | null;
}

export interface ApolloImportStats {
  decodeMs: number;
  projectMs: number;
  bridgeMs: number;
  topologyMs: number;
  overlapMs: number;
  totalMs: number;
}

export type ApolloExportFormat = 'bin' | 'txt';
export type ApolloExportBaseMapSource = 'cached' | 'blank';
export type ApolloExportVariant = 'base' | 'sim' | 'routing';

/** @public */
export type ApolloProjectionSuggestionReason = 'local-coordinates' | 'utm-default';

/**
 * Default projection inferred by the worker for a map whose Header has no
 * `projection.proj`: local-ENU for small coordinates, UTM 50N for UTM-scale
 * coordinates. The picker preselects it and the bridge uses it if the user
 * cancels the dialog.
 */
export interface ApolloProjectionSuggestion {
  projString: string;
  reason: ApolloProjectionSuggestionReason;
}

export type ApolloIORequest =
  | {
      type: 'IMPORT_BIN';
      requestId: string;
      filename: string;
      bytes: Uint8Array;
    }
  | {
      type: 'IMPORT_TEXT';
      requestId: string;
      filename: string;
      bytes: Uint8Array;
    }
  | { type: 'ACK_IMPORT'; requestId: string }
  | { type: 'CANCEL_IMPORT'; requestId: string }
  | { type: 'RESOLVE_PROJECTION'; requestId: string; projString: string }
  | { type: 'CANCEL_PROJECTION'; requestId: string }
  | {
      type: 'BEGIN_EXPORT';
      requestId: string;
      format: ApolloExportFormat;
      projString: string;
      total: number;
      baseMapSource?: ApolloExportBaseMapSource;
      variant?: ApolloExportVariant;
      header?: ApolloMapHeader | null;
      includeEditorMeta?: boolean;
    }
  | {
      type: 'EXPORT_ENTITIES_CHUNK';
      requestId: string;
      entities: MapEntity[];
      offset: number;
      total: number;
    }
  | { type: 'FINISH_EXPORT'; requestId: string }
  | { type: 'CANCEL_EXPORT'; requestId: string }
  | { type: 'CLEAR'; requestId: string };

export type ApolloIOResponse =
  | { type: 'PROGRESS'; requestId: string; progress: ApolloIOProgress }
  | {
      type: 'NEEDS_PROJECTION';
      requestId: string;
      suggestion?: ApolloProjectionSuggestion;
    }
  | {
      type: 'IMPORT_ENTITIES_CHUNK';
      requestId: string;
      entities: MapEntity[];
      offset: number;
      total: number;
    }
  | {
      type: 'IMPORT_RESULT';
      requestId: string;
      info: ApolloMapImportInfo;
      header: ApolloMapHeader | null;
      bounds: ApolloMapBounds | null;
      stats: ApolloImportStats;
    }
  | { type: 'EXPORT_BIN_RESULT'; requestId: string; bytes: Uint8Array }
  | { type: 'EXPORT_TEXT_RESULT'; requestId: string; bytes: Uint8Array }
  | { type: 'CLEARED'; requestId: string }
  | { type: 'ERROR'; requestId: string; message: string; stack?: string };
