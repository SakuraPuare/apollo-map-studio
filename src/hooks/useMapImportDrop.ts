import { useCallback } from 'react';
import { importFile, isSupportedImportFileName } from '@/io/mapIO';
import type { ApolloMapImportInfo } from '@/types/apollo';
import { useFileDropImport } from './useFileDropImport';

/**
 * Prefer the first supported map file when several are dropped; fall back to
 * the first file so `importFile` can surface the unsupported-file error.
 */
export function selectDroppedImportFile(files: readonly File[]): File | null {
  return files.find((file) => isSupportedImportFileName(file.name)) ?? files[0] ?? null;
}

export function importDroppedFiles(files: readonly File[]): Promise<ApolloMapImportInfo | null> {
  const file = selectDroppedImportFile(files);
  return file ? importFile(file) : Promise.resolve(null);
}

/**
 * Wire file drops to the shared map IO import pipeline.
 *
 * Returns whether a file drag is currently over the window (used by the
 * drop overlay). The import pipeline, task progress, and error reporting are
 * owned by `@/application/mapIO`, so drag-drop and the menu/command palette
 * behave identically.
 */
export function useMapImportDrop(): boolean {
  const handleDrop = useCallback((files: File[]) => {
    void importDroppedFiles(files);
  }, []);

  return useFileDropImport(handleDrop);
}
