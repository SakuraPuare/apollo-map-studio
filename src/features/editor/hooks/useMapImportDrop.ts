import { useCallback } from 'react';
import { importFile, isSupportedImportFileName } from '@/io/mapIO';
import { isSupportedScenarioFileName } from '@/io/scenario/scenarioFileIO';
import { formatScenarioLoadMessage, loadScenarioFromFile } from '@/application/scenarioController';
import { useScenarioStore } from '@/stores/scenarioStore';
import { t } from '@/i18n';
import type { ApolloMapImportInfo } from '@/types/apollo';
import { useFileDropImport } from '@/hooks/useFileDropImport';

/**
 * Prefer the first supported map file when several are dropped; otherwise the
 * first supported scenario file; otherwise the first file so `importFile` can
 * surface the unsupported-file error.
 */
export function selectDroppedImportFile(files: readonly File[]): File | null {
  return (
    files.find((file) => isSupportedImportFileName(file.name)) ??
    files.find((file) => isSupportedScenarioFileName(file.name)) ??
    files[0] ??
    null
  );
}

export async function importDroppedFiles(
  files: readonly File[],
): Promise<ApolloMapImportInfo | null> {
  const file = selectDroppedImportFile(files);
  if (!file) return null;
  if (isSupportedScenarioFileName(file.name)) {
    const result = await loadScenarioFromFile(file);
    if (result) useScenarioStore.getState().setNotice(formatScenarioLoadMessage(result, t));
    return null;
  }
  return importFile(file);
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
