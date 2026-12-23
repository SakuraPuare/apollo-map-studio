import { create } from 'zustand';

import type { ApolloMapBounds, ApolloMapHeader, ApolloMapImportInfo } from '@/types/apollo';

/**
 * Stores import metadata for Apollo HD maps plus the WGS84 bounds and a
 * shallow copy of `Map.header`. The raw proto tree stays in the IO worker;
 * main-thread state only keeps the data needed by the UI and export flow.
 *
 * This store is intentionally separate from `mapStore` (which holds editor
 * MapEntity records) so import context does not get mixed into undo history.
 */

interface ApolloMapState {
  /** Lightweight clone of Map.header for metadata UI. */
  header: ApolloMapHeader | null;
  /** WGS84 bounds precomputed during import, used for viewport fit. */
  bounds: ApolloMapBounds | null;
  /** Diagnostic info for the most recent import. */
  info: ApolloMapImportInfo | null;
  /** Last error from import/export, surfaced to the UI. */
  lastError: string | null;
}

export type ApolloMapHeaderField =
  'version' | 'date' | 'district' | 'generation' | 'rev_major' | 'rev_minor' | 'vendor';

interface ApolloMapActions {
  setImported(
    info: ApolloMapImportInfo,
    bounds: ApolloMapBounds | null,
    header?: ApolloMapHeader | null,
  ): void;
  updateHeaderField(field: ApolloMapHeaderField, value: string): void;
  clear(): void;
  setError(message: string | null): void;
}

export const useApolloMapStore = create<ApolloMapState & ApolloMapActions>((set) => ({
  header: null,
  bounds: null,
  info: null,
  lastError: null,

  setImported(info, bounds, header = null) {
    set({ header, info, bounds, lastError: null });
  },

  updateHeaderField(field, value) {
    set((state) => {
      const next: Record<string, unknown> = { ...(state.header ?? {}) };
      if (value.trim() === '') delete next[field];
      else next[field] = value;
      return { header: next };
    });
  },

  clear() {
    set({ header: null, bounds: null, info: null, lastError: null });
  },

  setError(message) {
    set({ lastError: message });
  },
}));
