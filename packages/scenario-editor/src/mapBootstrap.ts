import { apolloIOBridge, setDefaultProjectionPrompt } from '@/io/apolloIOBridge';
import type { ApolloImportWorkerResult } from '@/io/apolloIOBridge';
import type { ApolloIOProgress } from '@/io/apolloIOProtocol';
import type { ApolloMapImportInfo } from '@/types/apollo';
import { useApolloMapStore } from '@/stores/apolloMapStore';
import { useMapStore } from '@/stores/mapStore';
import { useOpenDriveStore } from '@/stores/openDriveStore';
import { usePlaybackStore } from '@/stores/playbackStore';
import { useScenarioStore } from '@/stores/scenarioStore';
import { useSceneToolStore } from '@/stores/sceneToolStore';
import type { ScenarioEditorMap } from './public-api';
import { copyMapBytes, mapImportFilename } from './model';

/**
 * Reset all app stores owned by the embedded editor so a host navigation or
 * another map does not leak a previous scenario/map into the new session.
 */
export function resetEditorStores(): void {
  useApolloMapStore.getState().clear();
  useMapStore.getState().replaceImportedEntities([]);
  useOpenDriveStore.getState().clear();
  const scenario = useScenarioStore.getState();
  scenario.closeScenario();
  scenario.setProjString(null);
  useScenarioStore.temporal.getState().clear();
  usePlaybackStore.getState().reset(30);
  useSceneToolStore.getState().setTool('select');
  useSceneToolStore.getState().setView3D(false);
}

export interface DecodedMapResult extends ApolloImportWorkerResult {
  info: ApolloMapImportInfo;
}

/**
 * Decode base_map bytes through the Apollo IO worker without mutating stores.
 * The worker prompt is forced to the heuristic suggestion because no
 * projection picker dialog is mounted inside the embedded editor.
 */
export async function decodeMap(
  map: ScenarioEditorMap,
  onProgress?: (progress: ApolloIOProgress) => void,
): Promise<DecodedMapResult> {
  setDefaultProjectionPrompt(() => Promise.resolve(null));
  const bytes = copyMapBytes(map);
  const filename = mapImportFilename(map);
  const result =
    map.format === 'txt'
      ? await apolloIOBridge.importText(filename, bytes, onProgress)
      : await apolloIOBridge.importBin(filename, bytes, onProgress);
  return { ...result, info: { ...result.info, source: 'imported' } };
}

/** Apply a decoded map to the app stores (read-only map background). */
export function applyDecodedMap(result: DecodedMapResult): void {
  useApolloMapStore.getState().setImported(result.info, result.bounds, result.header);
  useMapStore.getState().replaceImportedEntities(result.entities);
  useOpenDriveStore.getState().clear();
  useScenarioStore.getState().setProjString(result.info.projString);
}
