import { t } from '@/i18n';
import { useApolloMapStore } from '@/store/apolloMapStore';
import { useMapStore } from '@/store/mapStore';
import { useOpenDriveStore } from '@/store/openDriveStore';
import { useProjDialogStore } from '@/store/projDialogStore';
import { useScenarioStore } from '@/store/scenarioStore';
import { useTaskProgressStore, type TaskProgressPatch } from '@/store/taskProgressStore';
import { pickFile, readFileAsBytes, downloadBlob } from '@/io/fileIO';
import { createOpenDriveResolver } from '@/io/opendrive/resolver';
import {
  openDriveImportClient,
  type OpenDriveImportPort,
  type OpenDriveImportResult,
} from '@/io/opendriveImport/client';
import {
  apolloIOBridge,
  setDefaultProjectionPrompt,
  type ApolloIOBridge,
  type ApolloImportWorkerResult,
} from '@/io/apolloIOBridge';
import type {
  ApolloExportBaseMapSource,
  ApolloExportVariant,
  ApolloIOProgress,
} from '@/io/apolloIOProtocol';
import { createBlankApolloMap } from '@/io/proto/blankApolloMap';
import { isApolloMapEntity } from '@/io/proto/entityBridge';
import { pickEditableHeaderPatch } from '@/io/proto/headerPatch';
import { suggestProjectionForExport } from '@/components/dialogs/projPickerModel';
import type { ApolloMapHeader, ApolloMapImportInfo } from '@/types/apollo';
import type { MapEntity } from '@/types/entities';

const TASK_IMPORT = 'apollo-import';
const TASK_EXPORT = 'apollo-export';
const NEW_MAP_FILENAME = 'apollo-map';
const IMPORT_FILE_ACCEPT =
  '.bin,.txt,.pb.txt,.xodr,application/octet-stream,text/plain,application/xml,text/xml';
const IMPORT_FILE_PATTERN = /\.(?:bin|pb\.txt|txt|xodr)$/i;

export function isSupportedImportFileName(fileName: string): boolean {
  return IMPORT_FILE_PATTERN.test(fileName);
}

// Application layer owns the dialog dependency: the IO bridge stays pure and
// only knows about the projection-prompt port. The worker passes its heuristic
// default (local ENU vs UTM scale) so the dialog can pre-select it.
setDefaultProjectionPrompt((suggestion) =>
  useProjDialogStore.getState().request({
    purpose: 'import',
    initialValue: suggestion?.projString ?? null,
    suggestionReason: suggestion?.reason ?? null,
  }),
);

type ApolloIOBridgeLike = Pick<
  ApolloIOBridge,
  'importBin' | 'importText' | 'exportBin' | 'exportText'
>;

export interface MapIODeps {
  bridge?: ApolloIOBridgeLike;
  openDriveImport?: OpenDriveImportPort;
}

export type { OpenDriveImportPort };

export interface MapIO {
  pickAndImportApollo(): Promise<ApolloMapImportInfo | null>;
  importFile(file: File): Promise<ApolloMapImportInfo | null>;
  exportApolloBin(): Promise<void>;
  exportApolloText(): Promise<void>;
  exportApolloRoutingText(): Promise<void>;
  exportApolloSimBin(): Promise<void>;
  exportApolloRoutingBin(): Promise<void>;
}

/**
 * Create a map import/export controller bound to a specific IO bridge. The
 * module-level exports below bind the default worker bridge; tests inject a
 * fake bridge directly through this factory instead of mutating module state.
 */
export function createMapIO(deps: MapIODeps = {}): MapIO {
  const bridge = deps.bridge ?? apolloIOBridge;
  const openDriveImport = deps.openDriveImport ?? openDriveImportClient;
  return {
    pickAndImportApollo: () => pickAndImportApolloWith(bridge, openDriveImport),
    importFile: (file) => importFileWith(bridge, openDriveImport, file),
    exportApolloBin: () => exportApolloBinWith(bridge),
    exportApolloText: () => exportApolloTextWith(bridge),
    exportApolloRoutingText: () => exportApolloTextWith(bridge, 'routing'),
    exportApolloSimBin: () => exportApolloVariantBinWith(bridge, 'sim'),
    exportApolloRoutingBin: () => exportApolloVariantBinWith(bridge, 'routing'),
  };
}

function reportProgress(taskId: string, progress: ApolloIOProgress): void {
  const patch: TaskProgressPatch = {
    label: progress.label,
    detail: progress.detail,
    progress: progress.progress,
  };
  if (progress.stage !== undefined) patch.stage = progress.stage;
  if (progress.processed !== undefined) patch.processed = progress.processed;
  if (progress.total !== undefined) patch.total = progress.total;
  if (progress.unit !== undefined) patch.unit = progress.unit;
  useTaskProgressStore.getState().updateTask(taskId, patch);
}

function beginTask(id: string, label: string, detail?: string, blocksEditing = false): void {
  useTaskProgressStore.getState().beginTask({
    id,
    label,
    detail,
    progress: 0,
    visibleAfterMs: 1000,
    ...(blocksEditing ? { blocksEditing: true } : {}),
  });
}

function endTask(id: string): void {
  useTaskProgressStore.getState().endTask(id);
}

async function importApolloBinFile(
  bridge: ApolloIOBridgeLike,
  file: File,
): Promise<ApolloImportWorkerResult> {
  const bytes = await readFileAsBytes(file);
  return bridge.importBin(file.name, bytes, (progress) => reportProgress(TASK_IMPORT, progress));
}

async function importApolloTextFile(
  bridge: ApolloIOBridgeLike,
  file: File,
): Promise<ApolloImportWorkerResult> {
  const bytes = await readFileAsBytes(file);
  return bridge.importText(file.name, bytes, (progress) => reportProgress(TASK_IMPORT, progress));
}

async function importApolloFileWith(
  bridge: ApolloIOBridgeLike,
  file: File,
): Promise<ApolloMapImportInfo | null> {
  beginTask(TASK_IMPORT, t('editor.mapIO.task.importApollo'), file.name, true);
  try {
    const isText = /\.(pb\.txt|txt)$/i.test(file.name);
    const result = isText
      ? await importApolloTextFile(bridge, file)
      : await importApolloBinFile(bridge, file);
    const info: ApolloMapImportInfo = { ...result.info, source: 'imported' };
    useApolloMapStore.getState().setImported(info, result.bounds, result.header);
    useMapStore.getState().replaceImportedEntities(result.entities);
    useOpenDriveStore.getState().clear();
    return info;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    useApolloMapStore.getState().setError(t('editor.mapIO.error.importFailed', { message: msg }));
    console.error('[mapIO] import failed', error);
    return null;
  } finally {
    endTask(TASK_IMPORT);
  }
}

/**
 * Route one dropped or selected file by suffix. Apollo files decode in a Web
 * Worker; OpenDRIVE is parsed/converted in the OpenDRIVE import worker and
 * replaces the current map.
 */
async function importFileWith(
  bridge: ApolloIOBridgeLike,
  openDriveImport: OpenDriveImportPort,
  file: File,
): Promise<ApolloMapImportInfo | null> {
  if (!isSupportedImportFileName(file.name)) {
    useApolloMapStore
      .getState()
      .setError(t('editor.mapIO.error.unsupportedFile', { filename: file.name }));
    return null;
  }
  if (/\.xodr$/i.test(file.name)) return importOpenDriveFile(file, openDriveImport);
  return importApolloFileWith(bridge, file);
}

/**
 * Open one file picker that accepts Apollo `.bin`/`.txt` maps and OpenDRIVE
 * `.xodr` maps. The picker is only a file source; `importFileWith` owns the
 * route so menu, command palette, and drag-drop share one pipeline.
 */
async function pickAndImportApolloWith(
  bridge: ApolloIOBridgeLike,
  openDriveImport: OpenDriveImportPort,
): Promise<ApolloMapImportInfo | null> {
  const file = await pickFile(IMPORT_FILE_ACCEPT);
  if (!file) return null;
  return importFileWith(bridge, openDriveImport, file);
}

function hasProjectionDiagnostic(result: OpenDriveImportResult): boolean {
  return result.diagnostics.some(
    (d) => d.code === 'invalid-projection' || d.code === 'projection-missing',
  );
}

async function importOpenDriveFile(
  file: File,
  openDriveImport: OpenDriveImportPort,
): Promise<ApolloMapImportInfo | null> {
  beginTask(TASK_IMPORT, t('editor.mapIO.task.importOpenDrive'), file.name, true);
  try {
    reportProgress(TASK_IMPORT, {
      label: t('editor.mapIO.task.importOpenDrive'),
      detail: file.name,
      progress: 0.2,
      stage: 'decode',
    });
    const text = await file.text();
    let result = await openDriveImport.importXml(text);
    const headerProj = result.document.header.geoReference?.trim();
    if (!headerProj || hasProjectionDiagnostic(result)) {
      const picked = await useProjDialogStore.getState().request();
      if (!picked) return null;
      result = await openDriveImport.importXml(text, picked);
    }
    reportProgress(TASK_IMPORT, {
      label: t('editor.mapIO.task.importOpenDrive'),
      detail: file.name,
      progress: 0.9,
      stage: 'apply',
      processed: result.entities.length,
      total: result.entities.length,
      unit: 'entities',
    });
    const mapStore = useMapStore.getState();
    mapStore.replaceImportedEntities([]);
    mapStore.batchImport(result.entities);
    useMapStore.temporal.getState().clear();

    useOpenDriveStore.getState().setLoaded({
      document: result.document,
      resolver: createOpenDriveResolver(result.document),
      filename: file.name,
      projString: result.projString,
      diagnostics: result.diagnostics,
    });
    const info: ApolloMapImportInfo = {
      source: 'opendrive',
      filename: file.name,
      counts: countEntitiesByType(result.entities),
      projString: result.projString,
      importedAt: Date.now(),
    };
    useApolloMapStore.getState().setImported(info, result.bounds ?? null, {
      projection: { proj: result.projString },
    });
    useScenarioStore.getState().setProjString(result.projString);
    return info;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    useApolloMapStore.getState().setError(t('editor.mapIO.error.importFailed', { message: msg }));
    console.error('[mapIO] import failed', error);
    return null;
  } finally {
    endTask(TASK_IMPORT);
  }
}

function suggestedFilename(originalName: string, ext: 'bin' | 'txt'): string {
  const base = originalName.replace(/\.(pb\.txt|bin|txt)$/i, '') || 'apollo-map';
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
  return `${base}-${stamp}.${ext}`;
}

interface ExportContext {
  info: ApolloMapImportInfo;
  entities: MapEntity[];
  baseMapSource: ApolloExportBaseMapSource;
  isCreatedMap: boolean;
  header: ApolloMapHeader | null;
}

function countEntitiesByType(entities: MapEntity[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const entity of entities) counts[entity.entityType] = (counts[entity.entityType] ?? 0) + 1;
  return counts;
}

async function currentExportContext(): Promise<ExportContext | null> {
  const { info, header } = useApolloMapStore.getState();
  const entities = Array.from(useMapStore.getState().entities.values());
  const exportableEntities = entities.filter(isApolloMapEntity);

  if (info) {
    return {
      info,
      entities: exportableEntities,
      baseMapSource: info.source === 'imported' ? 'cached' : 'blank',
      isCreatedMap: info.source !== 'imported',
      header: pickEditableHeaderPatch(header),
    };
  }

  if (exportableEntities.length === 0) {
    useApolloMapStore.getState().setError(t('editor.mapIO.error.nothingToExport'));
    return null;
  }

  const suggestion = suggestProjectionForExport(exportableEntities);
  const projString = await useProjDialogStore.getState().request({
    initialValue: suggestion.projString,
    suggestionReason: suggestion.reason,
  });
  if (!projString) return null;

  return {
    info: {
      source: 'created',
      filename: NEW_MAP_FILENAME,
      counts: countEntitiesByType(exportableEntities),
      projString,
      importedAt: Date.now(),
    },
    entities: exportableEntities,
    baseMapSource: 'blank',
    isCreatedMap: true,
    header: pickEditableHeaderPatch(header),
  };
}

function rememberCreatedExport(info: ApolloMapImportInfo): void {
  const header = createBlankApolloMap(info.projString).header as Record<string, unknown>;
  useApolloMapStore.getState().setImported(info, null, header);
}

function bytesToBlob(bytes: Uint8Array, type: string): Blob {
  // Blob copies the view's bytes synchronously, so the worker-owned Uint8Array
  // can be handed over directly (avoids an extra full-size allocation/copy).
  // TS types Uint8Array over ArrayBufferLike while BlobPart requires an
  // ArrayBuffer-backed view; the bridge receives transferred ArrayBuffer views.
  return new Blob([bytes as Uint8Array<ArrayBuffer>], { type });
}

/**
 * Export the current map as Apollo binary protobuf (`base_map.bin`). Export
 * projection, overlap recompute and protobuf encode are worker-side.
 */
async function exportApolloBinWith(bridge: ApolloIOBridgeLike): Promise<void> {
  await exportApolloVariantBinWith(bridge, 'base');
}

async function exportApolloVariantBinWith(
  bridge: ApolloIOBridgeLike,
  variant: ApolloExportVariant,
): Promise<void> {
  const ctx = await currentExportContext();
  if (!ctx) return;

  const labelKey =
    variant === 'sim'
      ? 'editor.mapIO.task.exportSim'
      : variant === 'routing'
        ? 'editor.mapIO.task.exportRouting'
        : 'editor.mapIO.task.exportApollo';
  beginTask(TASK_EXPORT, t(labelKey), ctx.info.filename, true);
  try {
    const baseOptions =
      variant === 'base'
        ? { baseMapSource: ctx.baseMapSource }
        : { baseMapSource: ctx.baseMapSource, variant };
    const options = ctx.header ? { ...baseOptions, header: ctx.header } : baseOptions;
    const bytes = await bridge.exportBin(
      ctx.entities,
      ctx.info.projString,
      (progress) => reportProgress(TASK_EXPORT, progress),
      options,
    );
    const blob = bytesToBlob(bytes, 'application/octet-stream');
    const filename =
      variant === 'sim'
        ? 'sim_map.bin'
        : variant === 'routing'
          ? 'routing_map.bin'
          : suggestedFilename(ctx.info.filename, 'bin');
    downloadBlob(blob, filename);
    if (variant === 'base' && ctx.isCreatedMap) rememberCreatedExport(ctx.info);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    useApolloMapStore.getState().setError(t('editor.mapIO.error.exportFailed', { message: msg }));
    console.error('[mapIO] export failed', error);
  } finally {
    endTask(TASK_EXPORT);
  }
}

/**
 * Export the current map as Apollo text protobuf (`base_map.txt`, or the
 * routing topology graph as `routing_map.txt`). Useful for human inspection;
 * heavy serialization still stays off the main thread.
 */
async function exportApolloTextWith(
  bridge: ApolloIOBridgeLike,
  variant: 'base' | 'routing' = 'base',
): Promise<void> {
  const ctx = await currentExportContext();
  if (!ctx) return;

  const isRouting = variant === 'routing';
  beginTask(
    TASK_EXPORT,
    t(isRouting ? 'editor.mapIO.task.exportRouting' : 'editor.mapIO.task.exportApollo'),
    ctx.info.filename,
    true,
  );
  try {
    const baseOptions = isRouting
      ? { baseMapSource: ctx.baseMapSource, variant }
      : { baseMapSource: ctx.baseMapSource };
    const bytes = await bridge.exportText(
      ctx.entities,
      ctx.info.projString,
      (progress) => reportProgress(TASK_EXPORT, progress),
      ctx.header ? { ...baseOptions, header: ctx.header } : baseOptions,
    );
    const blob = bytesToBlob(bytes, 'text/plain');
    downloadBlob(blob, isRouting ? 'routing_map.txt' : suggestedFilename(ctx.info.filename, 'txt'));
    if (!isRouting && ctx.isCreatedMap) rememberCreatedExport(ctx.info);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    useApolloMapStore.getState().setError(t('editor.mapIO.error.exportFailed', { message: msg }));
    console.error('[mapIO] export failed', error);
  } finally {
    endTask(TASK_EXPORT);
  }
}

const defaultMapIO = createMapIO();

export function pickAndImportApollo(): Promise<ApolloMapImportInfo | null> {
  return defaultMapIO.pickAndImportApollo();
}

export function importFile(file: File): Promise<ApolloMapImportInfo | null> {
  return defaultMapIO.importFile(file);
}

export function exportApolloBin(): Promise<void> {
  return defaultMapIO.exportApolloBin();
}

export function exportApolloText(): Promise<void> {
  return defaultMapIO.exportApolloText();
}

export function exportApolloRoutingText(): Promise<void> {
  return defaultMapIO.exportApolloRoutingText();
}

export function exportApolloSimBin(): Promise<void> {
  return defaultMapIO.exportApolloSimBin();
}

export function exportApolloRoutingBin(): Promise<void> {
  return defaultMapIO.exportApolloRoutingBin();
}
