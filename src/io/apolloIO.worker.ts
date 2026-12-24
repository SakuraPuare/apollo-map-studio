/// <reference lib="webworker" />
/* eslint-disable max-lines, max-lines-per-function */
import { decodeMapBin, encodeMapBin } from './proto/binCodec';
import { decodeMapText, encodeMapText } from './proto/textCodec';
import {
  apolloMapFromLonLat,
  apolloMapToLonLat,
  entityCounts,
  readHeaderProjString,
} from './proto/adapter';
import { apolloMapToEntities, entitiesToApolloMap } from './proto/entityBridge';
import { computeApolloMapBounds } from './proto/apolloGeoJson';
import { createBlankApolloMap, setApolloMapBounds } from './proto/blankApolloMap';
import { sanitizeProjString } from './proto/projection';
import { buildSimMap } from './proto/simMap';
import { buildRoutingGraph, encodeRoutingGraphBin } from './proto/routingMap';
import { applyHeaderPatch } from './proto/headerPatch';
import {
  hydrateEntitySourcesFromEditorMeta,
  writeEntitySourcesToEditorMeta,
} from './proto/editorMeta';
import type { ApolloMapBounds, ApolloMapHeader, ApolloMapImportInfo } from '@/types/apollo';
import type { MapEntity } from '@/types/entities';
import type {
  ApolloExportBaseMapSource,
  ApolloExportFormat,
  ApolloExportVariant,
  ApolloIOProgress,
  ApolloIORequest,
  ApolloIOResponse,
  ApolloImportStats,
} from './apolloIOProtocol';

declare const self: DedicatedWorkerGlobalScope;

let cachedRawLonLatMap: Record<string, unknown> | null = null;
let cachedRawLonLatMapSource: ApolloExportBaseMapSource | null = null;
let cachedRawLonLatMapProjString: string | null = null;
const IMPORT_ENTITY_CHUNK_SIZE = 2_000;
const TEXT_DECODER = new TextDecoder();
const TEXT_ENCODER = new TextEncoder();

interface PendingExport {
  format: ApolloExportFormat;
  baseMapSource: ApolloExportBaseMapSource;
  variant: ApolloExportVariant;
  projString: string;
  header?: ApolloMapHeader | null;
  entities: MapEntity[];
  total: number;
}

const pendingExports = new Map<string, PendingExport>();
const pendingImportCaches = new Map<string, Record<string, unknown>>();
const activeImportRequests = new Set<string>();
const activeProjectionRequests = new Set<string>();
const activeExportRequests = new Set<string>();
const cancelledImportRequests = new Set<string>();
const cancelledProjectionRequests = new Set<string>();
const cancelledExportRequests = new Set<string>();

function post(msg: ApolloIOResponse) {
  self.postMessage(msg);
}

function postWithTransfer(msg: ApolloIOResponse, transfer: Transferable[]) {
  self.postMessage(msg, transfer);
}

function progress(requestId: string, update: ApolloIOProgress) {
  post({ type: 'PROGRESS', requestId, progress: update });
}

function elapsed(start: number): number {
  return Math.round((performance.now() - start) * 10) / 10;
}

function fail(requestId: string, error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  const stack = error instanceof Error ? error.stack : undefined;
  post({ type: 'ERROR', requestId, message, stack });
}

function projectionCancelledError(requestId: string): Error {
  return new Error(`Apollo IO projection request ${requestId} was cancelled.`);
}

function importCancelledError(requestId: string): Error {
  return new Error(`Apollo IO import request ${requestId} was cancelled.`);
}

function exportCancelledError(requestId: string): Error {
  return new Error(`Apollo IO export request ${requestId} was cancelled.`);
}

function throwIfImportCancelled(requestId: string): void {
  if (!cancelledImportRequests.has(requestId)) return;
  throw importCancelledError(requestId);
}

function throwIfProjectionCancelled(requestId: string): void {
  if (!cancelledProjectionRequests.delete(requestId)) return;
  throw projectionCancelledError(requestId);
}

function cancelImport(requestId: string): void {
  pendingImportCaches.delete(requestId);
  if (!activeImportRequests.has(requestId)) return;
  cancelledImportRequests.add(requestId);
  cancelProjection(requestId);
}

function ackImport(requestId: string): void {
  const lonLatMap = pendingImportCaches.get(requestId);
  if (!lonLatMap) return;
  pendingImportCaches.delete(requestId);
  cachedRawLonLatMap = lonLatMap;
  cachedRawLonLatMapSource = 'cached';
  cachedRawLonLatMapProjString = null;
}

function cancelProjection(requestId: string): void {
  if (activeProjectionRequests.has(requestId)) return;
  if (activeImportRequests.has(requestId)) cancelledProjectionRequests.add(requestId);
}

function throwIfExportCancelled(requestId: string): void {
  if (!cancelledExportRequests.has(requestId)) return;
  pendingExports.delete(requestId);
  cancelledExportRequests.delete(requestId);
  throw exportCancelledError(requestId);
}

function cancelExport(requestId: string): void {
  const hadPending = pendingExports.delete(requestId);
  if (hadPending || activeExportRequests.has(requestId)) cancelledExportRequests.add(requestId);
}

function clearStateAndCancelActiveWork(): void {
  cachedRawLonLatMap = null;
  cachedRawLonLatMapSource = null;
  cachedRawLonLatMapProjString = null;
  pendingImportCaches.clear();
  pendingExports.clear();
  cancelledImportRequests.clear();
  cancelledProjectionRequests.clear();
  cancelledExportRequests.clear();

  for (const requestId of activeImportRequests) {
    cancelledImportRequests.add(requestId);
    if (activeProjectionRequests.has(requestId)) cancelledProjectionRequests.add(requestId);
  }
  for (const requestId of activeExportRequests) cancelledExportRequests.add(requestId);
}

function postImportEntities(requestId: string, entities: MapEntity[]) {
  for (let offset = 0; offset < entities.length; offset += IMPORT_ENTITY_CHUNK_SIZE) {
    post({
      type: 'IMPORT_ENTITIES_CHUNK',
      requestId,
      entities: entities.slice(offset, offset + IMPORT_ENTITY_CHUNK_SIZE),
      offset,
      total: entities.length,
    });
  }
}

function extractHeader(map: Record<string, unknown>): ApolloMapHeader | null {
  const header = map.header;
  if (!header || typeof header !== 'object' || Array.isArray(header)) return null;
  // Do not structuredClone here: postMessage below already structured-clones
  // the response once. Returning the worker-owned object avoids a second copy;
  // the cached map keeps its own copy, and the main thread receives the clone.
  return header as ApolloMapHeader;
}

async function requestProjection(requestId: string): Promise<string> {
  throwIfProjectionCancelled(requestId);
  return new Promise((resolve, reject) => {
    activeProjectionRequests.add(requestId);
    const cleanup = () => {
      activeProjectionRequests.delete(requestId);
      cancelledProjectionRequests.delete(requestId);
      self.removeEventListener('message', onMessage);
    };
    const onMessage = (event: MessageEvent<ApolloIORequest>) => {
      const msg = event.data;
      if (msg.type === 'CLEAR') {
        cleanup();
        reject(projectionCancelledError(requestId));
        return;
      }
      if (msg.requestId !== requestId) return;
      if (
        msg.type !== 'RESOLVE_PROJECTION' &&
        msg.type !== 'CANCEL_PROJECTION' &&
        msg.type !== 'CANCEL_IMPORT'
      ) {
        return;
      }
      cleanup();
      if (msg.type === 'CANCEL_PROJECTION' || msg.type === 'CANCEL_IMPORT') {
        reject(projectionCancelledError(requestId));
        return;
      }
      resolve(msg.projString);
    };
    self.addEventListener('message', onMessage);
    if (cancelledProjectionRequests.has(requestId)) {
      cleanup();
      reject(projectionCancelledError(requestId));
      return;
    }
    post({ type: 'NEEDS_PROJECTION', requestId });
  });
}

function countDecodedEntities(map: Record<string, unknown>): number {
  let total = 0;
  for (const count of Object.values(entityCounts(map))) total += count;
  return total;
}

async function runImport(
  requestId: string,
  filename: string,
  totalBytes: number,
  decode: () => Promise<Record<string, unknown>>,
): Promise<void> {
  activeImportRequests.add(requestId);
  const totalStart = performance.now();
  try {
    throwIfImportCancelled(requestId);

    progress(requestId, {
      label: 'Importing Apollo map',
      detail: 'Decoding protobuf',
      progress: 0.1,
      stage: 'decode',
      processed: 0,
      total: totalBytes,
      unit: 'bytes',
    });
    const decodeStart = performance.now();
    const decodedEnu = await decode();
    throwIfImportCancelled(requestId);
    const decodeMs = elapsed(decodeStart);
    let totalEntities = countDecodedEntities(decodedEnu);

    let projString = readHeaderProjString(decodedEnu);
    if (!projString) {
      progress(requestId, {
        label: 'Importing Apollo map',
        detail: 'Waiting for projection',
        progress: 0.2,
        stage: 'project',
        processed: 0,
        total: totalEntities,
        unit: 'entities',
      });
      projString = await requestProjection(requestId);
    }
    throwIfImportCancelled(requestId);

    progress(requestId, {
      label: 'Importing Apollo map',
      detail: 'Projecting coordinates',
      progress: 0.3,
      stage: 'project',
      processed: 0,
      total: totalEntities,
      unit: 'entities',
    });
    const projectStart = performance.now();
    const { map: lonLatMap, projString: usedProj } = await apolloMapToLonLat(
      decodedEnu,
      projString,
      { inPlace: true },
    );
    throwIfImportCancelled(requestId);
    const projectMs = elapsed(projectStart);
    totalEntities = countDecodedEntities(lonLatMap);

    progress(requestId, {
      label: 'Importing Apollo map',
      detail: 'Building editable entities',
      progress: 0.58,
      stage: 'bridge',
      processed: 0,
      total: totalEntities,
      unit: 'entities',
    });
    const bridgeStart = performance.now();
    const bridgeProgress = (processed: number, total: number) => {
      progress(requestId, {
        label: 'Importing Apollo map',
        detail: `Bridging entities ${processed.toLocaleString()} / ${total.toLocaleString()}`,
        progress: 0.58 + 0.22 * (processed / Math.max(1, total)),
        stage: 'bridge',
        processed,
        total,
        unit: 'entities',
      });
    };
    const baseEntities = hydrateEntitySourcesFromEditorMeta(
      lonLatMap,
      apolloMapToEntities(lonLatMap as Parameters<typeof apolloMapToEntities>[0], bridgeProgress),
    );
    throwIfImportCancelled(requestId);
    const bounds = computeApolloMapBounds(
      lonLatMap as Parameters<typeof computeApolloMapBounds>[0],
    ) as ApolloMapBounds | null;
    const bridgeMs = elapsed(bridgeStart);

    const info: ApolloMapImportInfo = {
      source: 'imported',
      filename,
      counts: entityCounts(lonLatMap),
      projString: usedProj,
      importedAt: Date.now(),
    };
    const stats: ApolloImportStats = {
      decodeMs,
      projectMs,
      bridgeMs,
      topologyMs: 0,
      overlapMs: 0,
      totalMs: elapsed(totalStart),
    };

    progress(requestId, {
      label: 'Importing Apollo map',
      detail: 'Sending entities',
      progress: 0.9,
      stage: 'receive',
      processed: 0,
      total: baseEntities.length,
      unit: 'entities',
    });
    postImportEntities(requestId, baseEntities);
    throwIfImportCancelled(requestId);
    pendingImportCaches.set(requestId, lonLatMap);
    progress(requestId, {
      label: 'Importing Apollo map',
      detail: 'Applying result',
      progress: 0.98,
      stage: 'apply',
      processed: baseEntities.length,
      total: baseEntities.length,
      unit: 'entities',
    });
    try {
      post({
        type: 'IMPORT_RESULT',
        requestId,
        info,
        header: extractHeader(lonLatMap),
        bounds,
        stats,
      });
    } catch (error) {
      pendingImportCaches.delete(requestId);
      throw error;
    }
  } finally {
    activeImportRequests.delete(requestId);
    cancelledImportRequests.delete(requestId);
    cancelledProjectionRequests.delete(requestId);
  }
}

interface ExportJob {
  requestId: string;
  entities: MapEntity[];
  projString: string;
  format: ApolloExportFormat;
  baseMapSource: ApolloExportBaseMapSource;
  variant: ApolloExportVariant;
  header?: ApolloMapHeader | null;
}

function resolveBaseMap(
  baseMapSource: ApolloExportBaseMapSource,
  projString: string,
): { baseMap: Record<string, unknown>; shouldCacheBlankMap: boolean } {
  const shouldCacheBlankMap = baseMapSource === 'blank';
  if (!shouldCacheBlankMap) {
    return { baseMap: cachedRawLonLatMap!, shouldCacheBlankMap };
  }
  const canUseCachedBlankMap =
    cachedRawLonLatMap !== null &&
    cachedRawLonLatMapSource === 'blank' &&
    cachedRawLonLatMapProjString === projString;
  return {
    baseMap: canUseCachedBlankMap ? cachedRawLonLatMap! : createBlankApolloMap(projString),
    shouldCacheBlankMap,
  };
}

async function exportDerivedVariant(
  requestId: string,
  enuMap: Record<string, unknown>,
  format: ApolloExportFormat,
  variant: ApolloExportVariant,
): Promise<void> {
  if (variant === 'sim') {
    progress(requestId, {
      label: 'Exporting sim_map',
      detail: 'Downsampling lane curves',
      progress: 0.75,
    });
    const simMap = buildSimMap(enuMap);
    if (format === 'bin') {
      const bytes = await encodeMapBin(simMap);
      throwIfExportCancelled(requestId);
      postWithTransfer({ type: 'EXPORT_BIN_RESULT', requestId, bytes }, [bytes.buffer]);
    } else {
      const text = await encodeMapText(simMap);
      throwIfExportCancelled(requestId);
      const bytes = TEXT_ENCODER.encode(text);
      postWithTransfer({ type: 'EXPORT_TEXT_RESULT', requestId, bytes }, [bytes.buffer]);
    }
    return;
  }
  if (format !== 'bin') {
    throw new Error('routing_map text export is not supported; use binary export.');
  }
  progress(requestId, {
    label: 'Exporting routing_map',
    detail: 'Building topology graph',
    progress: 0.75,
  });
  const graph = buildRoutingGraph(enuMap);
  const bytes = await encodeRoutingGraphBin(graph);
  throwIfExportCancelled(requestId);
  postWithTransfer({ type: 'EXPORT_BIN_RESULT', requestId, bytes }, [bytes.buffer]);
}

interface BaseMapExportJob {
  requestId: string;
  enuMap: Record<string, unknown>;
  merged: Record<string, unknown>;
  format: ApolloExportFormat;
  shouldCacheBlankMap: boolean;
  projString: string;
}

async function exportBaseMap(job: BaseMapExportJob): Promise<void> {
  const { requestId, enuMap, merged, format, shouldCacheBlankMap, projString } = job;
  progress(requestId, {
    label: 'Exporting Apollo map',
    detail: format === 'bin' ? 'Encoding binary protobuf' : 'Encoding text protobuf',
    progress: 0.8,
  });
  if (format === 'bin') {
    const bytes = await encodeMapBin(enuMap);
    throwIfExportCancelled(requestId);
    if (shouldCacheBlankMap) {
      cachedRawLonLatMap = merged;
      cachedRawLonLatMapSource = 'blank';
      cachedRawLonLatMapProjString = projString;
    }
    postWithTransfer({ type: 'EXPORT_BIN_RESULT', requestId, bytes }, [bytes.buffer]);
    return;
  }
  const text = await encodeMapText(enuMap);
  throwIfExportCancelled(requestId);
  const bytes = TEXT_ENCODER.encode(text);
  if (shouldCacheBlankMap) {
    cachedRawLonLatMap = merged;
    cachedRawLonLatMapSource = 'blank';
    cachedRawLonLatMapProjString = projString;
  }
  postWithTransfer({ type: 'EXPORT_TEXT_RESULT', requestId, bytes }, [bytes.buffer]);
}

function writeExportedProjectionHeader(map: Record<string, unknown>, projString: string): void {
  const header =
    map.header && typeof map.header === 'object' && !Array.isArray(map.header)
      ? (map.header as Record<string, unknown>)
      : {};
  map.header = header;
  const existing =
    header.projection && typeof header.projection === 'object' && !Array.isArray(header.projection)
      ? (header.projection as Record<string, unknown>)
      : {};
  header.projection = { ...existing, proj: projString };
}

async function runExport(job: ExportJob): Promise<void> {
  const { requestId, entities, projString, format, baseMapSource, variant, header } = job;
  activeExportRequests.add(requestId);
  try {
    throwIfExportCancelled(requestId);
    if (!cachedRawLonLatMap && baseMapSource === 'cached') {
      throw new Error('No imported Apollo map is cached in the IO worker.');
    }

    throwIfExportCancelled(requestId);
    progress(requestId, {
      label: 'Exporting Apollo map',
      detail: 'Merging editor entities',
      progress: 0.35,
    });
    const { baseMap, shouldCacheBlankMap } = resolveBaseMap(baseMapSource, projString);
    const merged = entitiesToApolloMap(baseMap, entities);
    applyHeaderPatch(merged, header);
    writeEntitySourcesToEditorMeta(merged, entities);

    const previousProj = readHeaderProjString(merged);
    const projectionChanged =
      previousProj === null || sanitizeProjString(previousProj) !== projString;

    throwIfExportCancelled(requestId);
    progress(requestId, {
      label: 'Exporting Apollo map',
      detail: 'Projecting coordinates',
      progress: 0.55,
    });
    const { map: enuMap } = await apolloMapFromLonLat(merged, projString);
    throwIfExportCancelled(requestId);
    if (projectionChanged) {
      writeExportedProjectionHeader(enuMap, projString);
      const bounds = computeApolloMapBounds(
        enuMap as Parameters<typeof computeApolloMapBounds>[0],
      ) as ApolloMapBounds | null;
      setApolloMapBounds(enuMap, bounds);
    }
    if (shouldCacheBlankMap) {
      const bounds = computeApolloMapBounds(
        enuMap as Parameters<typeof computeApolloMapBounds>[0],
      ) as ApolloMapBounds | null;
      setApolloMapBounds(merged, bounds);
      setApolloMapBounds(enuMap, bounds);
    }
    if (variant !== 'base') {
      await exportDerivedVariant(requestId, enuMap, format, variant);
      return;
    }
    await exportBaseMap({
      requestId,
      enuMap,
      merged,
      format,
      shouldCacheBlankMap,
      projString,
    });
  } finally {
    activeExportRequests.delete(requestId);
    cancelledExportRequests.delete(requestId);
  }
}

interface BeginExportOptions {
  format: ApolloExportFormat;
  baseMapSource: ApolloExportBaseMapSource;
  variant: ApolloExportVariant;
  projString: string;
  header?: ApolloMapHeader | null;
  total: number;
}

function beginExport(requestId: string, options: BeginExportOptions) {
  throwIfExportCancelled(requestId);
  pendingExports.set(requestId, { ...options, entities: [] });
}

function addExportChunk(requestId: string, entities: MapEntity[], total: number): void {
  throwIfExportCancelled(requestId);
  const pending = pendingExports.get(requestId);
  if (!pending) throw new Error(`Unknown Apollo export request ${requestId}`);
  pending.entities.push(...entities);
  pending.total = total;
  progress(requestId, {
    label: 'Exporting Apollo map',
    detail: `Receiving entities ${pending.entities.length.toLocaleString()} / ${total.toLocaleString()}`,
    progress: 0.02 + 0.08 * (pending.entities.length / Math.max(1, total)),
  });
}

async function finishExport(requestId: string): Promise<void> {
  throwIfExportCancelled(requestId);
  const pending = pendingExports.get(requestId);
  if (!pending) throw new Error(`Unknown Apollo export request ${requestId}`);
  pendingExports.delete(requestId);
  if (pending.entities.length !== pending.total) {
    throw new Error(
      `Apollo export received ${pending.entities.length} entities; expected ${pending.total}.`,
    );
  }
  await runExport({
    requestId,
    entities: pending.entities,
    projString: pending.projString,
    format: pending.format,
    baseMapSource: pending.baseMapSource,
    variant: pending.variant,
    header: pending.header,
  });
  cancelledExportRequests.delete(requestId);
}

self.onmessage = (event: MessageEvent<ApolloIORequest>) => {
  const req = event.data;
  void (async () => {
    try {
      switch (req.type) {
        case 'IMPORT_BIN':
          await runImport(req.requestId, req.filename, req.bytes.byteLength, () =>
            decodeMapBin(req.bytes),
          );
          break;
        case 'IMPORT_TEXT':
          await runImport(req.requestId, req.filename, req.bytes.byteLength, () =>
            decodeMapText(TEXT_DECODER.decode(req.bytes)),
          );
          break;
        case 'ACK_IMPORT':
          ackImport(req.requestId);
          break;
        case 'CANCEL_IMPORT':
          cancelImport(req.requestId);
          break;
        case 'BEGIN_EXPORT':
          beginExport(req.requestId, {
            format: req.format,
            baseMapSource: req.baseMapSource ?? 'cached',
            variant: req.variant ?? 'base',
            projString: req.projString,
            header: req.header,
            total: req.total,
          });
          break;
        case 'EXPORT_ENTITIES_CHUNK':
          addExportChunk(req.requestId, req.entities, req.total);
          break;
        case 'FINISH_EXPORT':
          await finishExport(req.requestId);
          break;
        case 'CANCEL_EXPORT':
          cancelExport(req.requestId);
          break;
        case 'CLEAR':
          clearStateAndCancelActiveWork();
          post({ type: 'CLEARED', requestId: req.requestId });
          break;
        case 'RESOLVE_PROJECTION':
          break;
        case 'CANCEL_PROJECTION':
          cancelProjection(req.requestId);
          break;
      }
    } catch (error) {
      fail(req.requestId, error);
    }
  })();
};
