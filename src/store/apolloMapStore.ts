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

export interface ApolloMapHeaderBounds {
  left: number;
  bottom: number;
  right: number;
  top: number;
}

interface ApolloMapActions {
  setImported(
    info: ApolloMapImportInfo,
    bounds: ApolloMapBounds | null,
    header?: ApolloMapHeader | null,
  ): void;
  updateHeaderField(field: ApolloMapHeaderField, value: string): void;
  /** Switch the map CRS and keep the header projection/bounds in sync. */
  updateProjection(projString: string, bounds?: ApolloMapHeaderBounds | null): void;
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

  updateProjection(projString, bounds) {
    set((state) => {
      if (!state.info) return state;
      const header: Record<string, unknown> = { ...(state.header ?? {}) };
      const current =
        header.projection &&
        typeof header.projection === 'object' &&
        !Array.isArray(header.projection)
          ? (header.projection as Record<string, unknown>)
          : {};
      header.projection = { ...current, proj: projString };
      if (bounds) {
        header.left = bounds.left;
        header.bottom = bounds.bottom;
        header.right = bounds.right;
        header.top = bounds.top;
      }
      return { info: { ...state.info, projString }, header };
    });
  },

  clear() {
    set({ header: null, bounds: null, info: null, lastError: null });
  },

  setError(message) {
    set({ lastError: message });
  },
}));
