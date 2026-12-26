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
  type ApolloExportOptions,
  type ApolloIOBridge,
  type ApolloImportWorkerResult,
} from '@/io/apolloIOBridge';
import type {
  ApolloExportBaseMapSource,
  ApolloExportVariant,
  ApolloIOProgress,
} from '@/io/apolloIOProtocol';
import { readHeaderProjString } from '@/io/proto/adapter';
import { isApolloMapEntity } from '@/io/proto/entityBridge';
import { pickEditableHeaderPatch } from '@/io/proto/headerPatch';
import { assertEditable } from '@/lib/editable-guard';
import { resetLaneTopologyCache } from '@/core/geometry/laneTopology';
import { clearLaneArcLengthCache } from '@/core/elements/overlap/computeLaneS';
import { suggestProjectionForExport } from '@/components/dialogs/projPickerModel';
import type { ApolloMapHeader, ApolloMapImportInfo } from '@/types/apollo';
import type { MapEntity } from '@/types/entities';

const TASK_IMPORT = 'apollo-import';
const TASK_EXPORT = 'apollo-export';
const TASK_MERGE = 'apollo-merge';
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

export interface MergeMapFilesResult {
  /** Entities newly added to the current map store by this merge. */
  merged: number;
  /** Total entities in the map store after the merge. */
  entities: number;
  /** Number of input files processed. */
  files: number;
  /** Identical duplicate entities skipped without touching the store. */
  skipped: number;
}

export interface MapIO {
  pickAndImportApollo(): Promise<ApolloMapImportInfo | null>;
  importFile(file: File): Promise<ApolloMapImportInfo | null>;
  mergeMapFiles(files: File[]): Promise<MergeMapFilesResult>;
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
    mergeMapFiles: (files) => mergeMapFilesWith(bridge, files),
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

async function importApolloMergeFile(
  bridge: ApolloIOBridgeLike,
  file: File,
): Promise<ApolloImportWorkerResult> {
  const bytes = await readFileAsBytes(file);
  const isText = /\.(pb\.txt|txt)$/i.test(file.name);
  const progress = (update: ApolloIOProgress) => reportProgress(TASK_MERGE, update);
  return isText
    ? bridge.importText(file.name, bytes, progress)
    : bridge.importBin(file.name, bytes, progress);
}

/**
 * Merge Apollo map files into the current map store: each file is decoded by
 * the worker bridge exactly like an import, then its entities are appended
 * (ids/geometry preserved) without touching the map header, bounds or the
 * current import context. Headers/bounds/editor metadata of merged files are
 * ignored; conflicting duplicate ids abort the merge before any store write.
 */
async function mergeMapFilesWith(
  bridge: ApolloIOBridgeLike,
  files: File[],
): Promise<MergeMapFilesResult> {
  beginTask(TASK_MERGE, t('editor.mapIO.task.importApollo'), `${files.length} file(s)`);
  try {
    if (files.length === 0) throw new Error('No map files provided to merge.');
    const incoming = new Map<string, MapEntity>();
    const ordered: MapEntity[] = [];
    let skipped = 0;

    for (let index = 0; index < files.length; index += 1) {
      const file = files[index]!;
      if (!/\.(?:bin|pb\.txt|txt)$/i.test(file.name)) {
        throw new Error(t('editor.mapIO.error.unsupportedFile', { filename: file.name }));
      }
      reportProgress(TASK_MERGE, {
        label: t('editor.mapIO.task.importApollo'),
        detail: file.name,
        progress: index / files.length,
      });
      const result = await importApolloMergeFile(bridge, file);
      for (const entity of result.entities) {
        const previous = incoming.get(entity.id);
        if (previous) {
          if (JSON.stringify(previous) === JSON.stringify(entity)) {
            skipped += 1;
            continue;
          }
          throw new Error(`Duplicate entity id "${entity.id}" in ${file.name}.`);
        }
        incoming.set(entity.id, entity);
        ordered.push(entity);
      }
    }

    if (!assertEditable('mergeMapFiles')) {
      throw new Error('Editing is disabled in read-only mode.');
    }
    const current = useMapStore.getState().entities;
    const next = new Map(current);
    let merged = 0;
    for (const entity of ordered) {
      const existing = current.get(entity.id);
      if (existing) {
        if (JSON.stringify(existing) === JSON.stringify(entity)) {
          skipped += 1;
          continue;
        }
        throw new Error(`Duplicate entity id "${entity.id}" already exists in the current map.`);
      }
      next.set(entity.id, entity);
      merged += 1;
    }

    if (merged > 0) {
      useMapStore.getState().replaceImportedEntityMap(next);
      resetLaneTopologyCache();
      clearLaneArcLengthCache();
    }
    const total = useMapStore.getState().entities.size;
    reportProgress(TASK_MERGE, {
      label: t('editor.mapIO.task.importApollo'),
      detail: `${files.length} file(s)`,
      progress: 1,
      processed: total,
      total,
      unit: 'entities',
    });
    return { merged, entities: total, files: files.length, skipped };
  } catch (error) {
    console.error('[mapIO] merge failed', error);
    throw error instanceof Error ? error : new Error(String(error));
  } finally {
    endTask(TASK_MERGE);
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
  includeEditorMeta: boolean;
}

function exportOptionsFor(
  ctx: ExportContext,
  variant: 'base' | 'sim' | 'routing',
): ApolloExportOptions {
  const options: ApolloExportOptions = { baseMapSource: ctx.baseMapSource };
  if (variant !== 'base') options.variant = variant;
  if (ctx.header) options.header = ctx.header;
  if (!ctx.includeEditorMeta) options.includeEditorMeta = false;
  return options;
}

function countEntitiesByType(entities: MapEntity[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const entity of entities) counts[entity.entityType] = (counts[entity.entityType] ?? 0) + 1;
  return counts;
}

async function currentExportContext(): Promise<ExportContext | null> {
  const { info, header, includeEditorMeta } = useApolloMapStore.getState();
  const entities = Array.from(useMapStore.getState().entities.values());
  const exportableEntities = entities.filter(isApolloMapEntity);
  const declaredProjection = readHeaderProjString({ header: header ?? undefined })?.trim() || null;

  if (info) {
    const imported = info.source === 'imported';
    // Imported maps keep projection/bounds owned by the import pipeline.
    // Created/OpenDRIVE maps export from a blank base and honor the metadata
    // form's header projection, so coordinate projection and Header.projection
    // must come from the same edited header value.
    const projString = !imported && declaredProjection ? declaredProjection : info.projString;
    return {
      info: projString === info.projString ? info : { ...info, projString },
      entities: exportableEntities,
      baseMapSource: imported ? 'cached' : 'blank',
      isCreatedMap: !imported,
      header: pickEditableHeaderPatch(header, {
        includeProjectionAndBounds: !imported,
      }),
      includeEditorMeta,
    };
  }

  if (exportableEntities.length === 0) {
    useApolloMapStore.getState().setError(t('editor.mapIO.error.nothingToExport'));
    return null;
  }

  // A blank map whose metadata form already declares a projection exports with
  // that CRS directly; otherwise prompt for one (used only to convert
  // coordinates — the blank export must not invent a header projection).
  let projString = declaredProjection;
  if (!projString) {
    const suggestion = suggestProjectionForExport(exportableEntities);
    projString = await useProjDialogStore.getState().request({
      initialValue: suggestion.projString,
      suggestionReason: suggestion.reason,
    });
    if (!projString) return null;
  }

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
    includeEditorMeta,
  };
}

function rememberCreatedExport(info: ApolloMapImportInfo): void {
  // Persist the created-map context without fabricating a header: a headerless
  // blank export deliberately omitted projection/bounds, so remembering must
  // not invent them after the fact.
  const existingHeader = useApolloMapStore.getState().header;
  useApolloMapStore.getState().setImported(info, null, existingHeader);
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
    const options = exportOptionsFor(ctx, variant);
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
    const bytes = await bridge.exportText(
      ctx.entities,
      ctx.info.projString,
      (progress) => reportProgress(TASK_EXPORT, progress),
      exportOptionsFor(ctx, isRouting ? 'routing' : 'base'),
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

export function mergeMapFiles(files: File[]): Promise<MergeMapFilesResult> {
  return defaultMapIO.mergeMapFiles(files);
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
