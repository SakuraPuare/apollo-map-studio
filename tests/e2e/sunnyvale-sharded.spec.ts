import fs from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures/app';
import {
  drawGeometryFast,
  fitRecipe,
  installBlankDrawInit,
  openBlankWorkspace,
  prepareRecordingView,
  type FastDrawResult,
} from './helpers/blankMapDraw';
import {
  applyAttributesBatch,
  applyHeaderViaUi,
  buildLaneTsv,
  buildOtherTsv,
  buildOverlapTsv,
  buildRoadTsv,
  buildSignalTsv,
  closeAttributesDialog,
  EXACT_REPORT_DIR,
  exactTargetPaths,
  exportCreatedMapText,
  loadExactTarget,
  loadExactTargetFromDir,
  openToolboxAttributesDialog,
  readEntityCount,
  type AttributesBatchResult,
  type ExactTarget,
  type ExactTargetAttributesOther,
  type HeaderAction,
} from './helpers/exactMapRetrace';

/**
 * Parallel pure-UI sunnyvale retrace:
 *   - one parallel shard test per contiguous shard produced by
 *     `node scripts/prepare-sunnyvale-shards.mjs`: blank workspace → real-UI
 *     draw of the shard geometry → Toolbox bulk attributes for lanes/signals/
 *     other types (no roads/overlaps) → export Apollo text to
 *     `.tmp/retrace-shards/sunnyvale/shard-<i>/export.txt` (+ report.json).
 *   - one final test: blank workspace → Toolbox → Merge map files dialog with
 *     all shard exports → apply full target roads + overlaps through the bulk
 *     attributes sheet → full target header via Map Metadata → export to
 *     `.tmp/retrace-exports/maps/sunnyvale.txt`.
 *
 * Merging shard exports is a real UI operation; every shard export was drawn
 * through the UI. No target snapshot/import is involved.
 *
 * Opt-in (so regular E2E runs never start the long sharded run):
 *   SUNNYVALE_SHARDS=1
 *   SUNNYVALE_PHASE=all|shards|final   (default all; run shards, then final)
 *   SUNNYVALE_SHARD_VIDEO=1            record per-shard/final WebM videos
 *   SUNNYVALE_WAIT_SHARDS_MS=<ms>      how long final waits for shard files
 *
 * Example:
 *   node scripts/prepare-sunnyvale-shards.mjs --shards 8
 *   SUNNYVALE_SHARDS=1 SUNNYVALE_PHASE=shards PLAYWRIGHT_BASE_URL=http://127.0.0.1:4500 \
 *     pnpm exec playwright test tests/e2e/sunnyvale-sharded.spec.ts --workers 8
 *   SUNNYVALE_SHARDS=1 SUNNYVALE_PHASE=final PLAYWRIGHT_BASE_URL=http://127.0.0.1:4500 \
 *     pnpm exec playwright test tests/e2e/sunnyvale-sharded.spec.ts --workers 1
 */
const SHARDED_ENABLED = process.env.SUNNYVALE_SHARDS === '1';
const PHASE = (process.env.SUNNYVALE_PHASE ?? 'all').trim().toLowerCase();
const RECORD_VIDEO = process.env.SUNNYVALE_SHARD_VIDEO === '1' || process.env.E2E_RECORD === '1';
const SHARD_MAP = process.env.SUNNYVALE_SHARD_MAP?.trim() || 'sunnyvale';
const SHARD_ROOT = path.resolve(process.cwd(), '.tmp/retrace-shards', SHARD_MAP);
const VIDEO_OUT_ROOT = path.resolve(
  process.cwd(),
  process.env.SUNNYVALE_VIDEO_OUT?.trim() || '.tmp/retrace-videos-raw',
);
const WAIT_SHARDS_MS = Number(process.env.SUNNYVALE_WAIT_SHARDS_MS ?? 20 * 60 * 1000);

interface ShardManifestEntry {
  index: number;
  name: string;
  dir: string;
  ranges: {
    lanes: [number, number];
    polygons: [number, number];
    lines: [number, number];
    signals: [number, number];
  };
  counts: {
    lanes: number;
    polygons: number;
    lines: number;
    signals: number;
    other: number;
    otherByType: Record<string, number>;
    drawnEntities: number;
  };
}

interface ShardManifest {
  map: string;
  shardCount: number;
  targetDir: string;
  totals: {
    lanes: number;
    polygons: number;
    lines: number;
    signals: number;
    other: number;
    roads: number;
    overlaps: number;
    drawnEntities: number;
    finalEntities: number;
  };
  shards: ShardManifestEntry[];
}

interface ShardReport {
  shard: string;
  index: number;
  passed: boolean;
  error: string | null;
  generatedAt: string;
  counts: ShardManifestEntry['counts'];
  drawn: FastDrawResult['drawn'];
  drawable: {
    lanes: number;
    polygons: number;
    lines: number;
    total: number;
    degenerateLanes: number;
  };
  fallbacks: FastDrawResult['fallbacks'];
  retried: FastDrawResult['retried'];
  skippedRejected: FastDrawResult['skipped']['rejected'];
  attributesApplied: {
    lanes: number;
    signals: number;
    other: Record<string, number>;
    batches: AttributesBatchResult[];
  };
  header: { actions: HeaderAction[]; includeEditorMeta: boolean };
  entityCount: { afterDraw: number; afterAttributes: number };
  timings: {
    drawMs: number;
    attributesMs: number;
    headerMs: number;
    exportMs: number;
    totalMs: number;
  };
  export: { path: string | null; filename: string | null; bytes: number };
}

function readShardManifest(): ShardManifest | null {
  const manifestPath = path.join(SHARD_ROOT, 'manifest.json');
  if (!fs.existsSync(manifestPath)) return null;
  return JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as ShardManifest;
}

function resolveShardDir(entry: ShardManifestEntry): string {
  return path.resolve(process.cwd(), entry.dir);
}

const manifest = SHARDED_ENABLED ? readShardManifest() : null;

function readJsonFile(filePath: string): Record<string, unknown> | null {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function recordValue(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

async function saveShardVideo(
  page: Page,
  title: string,
  startedAt: number,
  testStatus: string | undefined,
): Promise<void> {
  const match = /^(shard-(\d+)|final):/.exec(title);
  const label = match?.[1] ?? 'video';
  const shardIndex = match?.[2] !== undefined ? Number(match[2]) : null;
  const isFinal = shardIndex === null;
  const mapName = isFinal ? SHARD_MAP : `${SHARD_MAP}-s${shardIndex}`;
  const operationName = `map-${mapName}`;
  const dir = path.join(VIDEO_OUT_ROOT, operationName);
  try {
    await page
      .context()
      .close()
      .catch(() => undefined);
    const video = page.video();
    if (!video) {
      console.error(`[sunnyvale-sharded] no video track for ${operationName}`);
      return;
    }
    fs.mkdirSync(dir, { recursive: true });
    const videoPath = path.join(dir, `${operationName}.webm`);
    await video.saveAs(videoPath);
    const stat = fs.statSync(videoPath);
    const reportPath = isFinal
      ? path.join(EXACT_REPORT_DIR, `${SHARD_MAP}-sharded.json`)
      : path.join(SHARD_ROOT, label, 'report.json');
    const report = readJsonFile(reportPath);
    const passed = report ? report.passed !== false : testStatus === 'passed';
    const reportExport = recordValue(report?.export);
    const reportTimings = recordValue(report?.timings);
    const reportCounts = recordValue(report?.counts);
    const shardCount = manifest?.shardCount ?? manifest?.shards.length ?? 0;
    const steps: string[] = [];
    if (isFinal) {
      const merge = recordValue(report?.merge);
      const attributes = recordValue(report?.attributes);
      const entityCount = recordValue(report?.entityCount);
      if (merge) {
        steps.push(
          `merged ${merge.merged}/${merge.total} entities from ${merge.files} UI shard exports (${String(merge.ms)}ms)`,
        );
      }
      if (attributes) {
        steps.push(
          `applied attributes: signals=${attributes.signalRows}, roads=${attributes.roadRows}, overlaps=${attributes.overlapRows}`,
        );
      }
      if (entityCount) {
        steps.push(`final entity count=${entityCount.final}`);
      }
      if (reportExport) {
        steps.push(`exported ${reportExport.filename} (${reportExport.bytes} bytes)`);
      }
    } else if (report) {
      const drawn = recordValue(report.drawn);
      if (drawn) {
        steps.push(`drew ${drawn.total} entities for shard-${shardIndex}`);
      }
      if (reportTimings) {
        steps.push(
          `timings draw=${reportTimings.drawMs}ms attributes=${reportTimings.attributesMs}ms header=${reportTimings.headerMs}ms export=${reportTimings.exportMs}ms`,
        );
      }
      if (reportExport) {
        steps.push(`exported shard file (${reportExport.bytes} bytes)`);
      }
    }
    const recipe = isFinal
      ? undefined
      : reportCounts
        ? {
            lanes: reportCounts.lanes,
            drawableLanes: reportCounts.lanes,
            polygons: reportCounts.polygons,
            lines: reportCounts.lines,
            signals: reportCounts.signals,
            other: reportCounts.other,
            counts: reportCounts,
          }
        : undefined;
    const meta: Record<string, unknown> = {
      name: operationName,
      kind: 'map',
      title: isFinal
        ? `${SHARD_MAP} final merge of ${shardCount} UI shards — real UI retrace`
        : `${SHARD_MAP} shard-${shardIndex} — real UI retrace`,
      map: mapName,
      scenario: null,
      status: passed ? 'completed' : 'failed',
      durationMs: Math.max(1, Date.now() - startedAt),
      steps,
      recipe,
      export: reportExport ?? null,
      diff: null,
      exactness: {
        exact: passed,
        note: isFinal
          ? 'full target export verified via sunnyvale verification report'
          : `parallel shard of ${SHARD_MAP}; full target export verified via map-${SHARD_MAP}`,
      },
      result: report ?? { passed },
      error: report?.error ?? null,
      video: {
        file: `${operationName}/${operationName}.webm`,
        bytes: stat.size,
        width: 960,
        height: 600,
        contentType: 'video/webm',
      },
      recordedAt: new Date(startedAt).toISOString(),
      baseURL: process.env.PLAYWRIGHT_BASE_URL ?? null,
    };
    fs.writeFileSync(path.join(dir, `${operationName}.json`), `${JSON.stringify(meta, null, 2)}\n`);
    console.log(`[sunnyvale-sharded] saved video ${videoPath}`);
  } catch (error) {
    console.error(`[sunnyvale-sharded] failed to save video for ${operationName}:`, error);
  }
}

async function waitForEditingUnlocked(page: Page, timeoutMs = 20 * 60 * 1000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const blocked = await page.evaluate(() => {
      const overlay = document.querySelector<HTMLElement>('[data-testid="task-progress-overlay"]');
      if (overlay && overlay.getClientRects().length > 0) return true;
      return Array.from(document.querySelectorAll('div')).some((element) =>
        (element.textContent ?? '').includes('editing is temporarily locked'),
      );
    });
    if (!blocked) return;
    if (Date.now() > deadline) throw new Error('timed out waiting for editing lock to clear');
    await page.waitForTimeout(250);
  }
}

/**
 * Apply one bulk-attributes batch, waiting out the background cold-layer sync
 * lock. Large id renames (or road batches) exceed the full-sync threshold and
 * start a blocking cold-layer render task; applying the next batch while that
 * task runs is rejected as read-only, so wait/retry until editing is unlocked.
 */
async function applyBatchWhenUnlocked(
  page: Page,
  type: string,
  tsv: string,
  rows: number,
  options: { fillTimeoutMs?: number; applyTimeoutMs?: number } = {},
): Promise<AttributesBatchResult> {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    await waitForEditingUnlocked(page);
    try {
      const result = await applyAttributesBatch(page, type, tsv, rows, options);
      await page.waitForTimeout(1200);
      await waitForEditingUnlocked(page);
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (
        !/editing is disabled in read-only mode|editing is temporarily unavailable/i.test(message)
      ) {
        throw error;
      }
      await page.waitForTimeout(1500);
      await waitForEditingUnlocked(page);
    }
  }
  throw new Error(`attributes apply for type "${type}" stayed locked by background tasks`);
}

const shardTest = test.extend<{ shardVideoRecorder: boolean }>({
  shardVideoRecorder: [
    async ({ page }, use, testInfo) => {
      const startedAt = Date.now();
      try {
        await use(true);
      } finally {
        if (RECORD_VIDEO) await saveShardVideo(page, testInfo.title, startedAt, testInfo.status);
      }
    },
    { auto: true },
  ],
});

shardTest.describe.configure({ mode: 'parallel' });
shardTest.use({
  video: RECORD_VIDEO ? { mode: 'on', size: { width: 960, height: 600 } } : 'off',
});

async function applyShardAttributes(
  page: Page,
  target: ExactTarget,
  log: (message: string) => void,
): Promise<ShardReport['attributesApplied']> {
  const { recipe, attributes } = target;
  const applied: ShardReport['attributesApplied'] = {
    lanes: 0,
    signals: 0,
    other: {},
    batches: [],
  };
  const targetIds = new Set<string>();
  for (const lane of attributes.lanes) targetIds.add(lane.id);
  for (const signal of attributes.signals) targetIds.add(signal.id);
  for (const row of attributes.other) targetIds.add(row.id);
  const tempIdFor = (entityType: string, index: number): string => {
    const base = `__ams_tmp_${entityType}_${index + 1}`;
    return targetIds.has(base) ? `${base}_tmp` : base;
  };

  // Phase A: rename drawn entities to collision-free temporary ids with
  // reference fields cleared, mirroring the single-map retrace flow.
  const tempBatches: Array<{ type: string; tsv: string; rows: number; label: string }> = [];
  if (attributes.lanes.length > 0) {
    if (attributes.lanes.length !== recipe.lanes.length) {
      throw new Error(
        `lane attribute rows ${attributes.lanes.length} != drawn lanes ${recipe.lanes.length}`,
      );
    }
    const tempLanes = attributes.lanes.map((lane, index) => ({
      ...lane,
      id: tempIdFor('lane', index),
      junctionId: null,
      predecessorIds: [],
      successorIds: [],
      leftNeighborForwardIds: [],
      rightNeighborForwardIds: [],
      leftNeighborReverseIds: [],
      rightNeighborReverseIds: [],
      selfReverseLaneIds: [],
      overlapIds: [],
    }));
    tempBatches.push({
      type: 'lane',
      tsv: buildLaneTsv(tempLanes),
      rows: tempLanes.length,
      label: 'lane (temp rename)',
    });
  }
  const drawnSignals = recipe.lines.filter((line) => line.element === 'signal').length;
  if (attributes.signals.length > 0) {
    if (attributes.signals.length !== drawnSignals) {
      throw new Error(
        `signal attribute rows ${attributes.signals.length} != drawn signals ${drawnSignals}`,
      );
    }
    const tempSignals = attributes.signals.map((signal, index) => ({
      ...signal,
      id: tempIdFor('signal', index),
      overlapIds: [],
    }));
    tempBatches.push({
      type: 'signal',
      tsv: buildSignalTsv(tempSignals),
      rows: tempSignals.length,
      label: 'signal (temp rename)',
    });
  }
  const drawnByType: Record<string, number> = {};
  for (const polygon of recipe.polygons) {
    drawnByType[polygon.element] = (drawnByType[polygon.element] ?? 0) + 1;
  }
  for (const line of recipe.lines) {
    drawnByType[line.element] = (drawnByType[line.element] ?? 0) + 1;
  }
  const otherGroups = new Map<string, ExactTargetAttributesOther[]>();
  for (const row of attributes.other) {
    const bucket = otherGroups.get(row.entityType);
    if (bucket) bucket.push(row);
    else otherGroups.set(row.entityType, [row]);
  }
  const otherApplyGroups: Array<{ entityType: string; rows: ExactTargetAttributesOther[] }> = [];
  for (const [entityType, rows] of otherGroups) {
    const drawnCount = drawnByType[entityType] ?? 0;
    if (drawnCount === 0 && entityType !== 'rsu') {
      throw new Error(`shard has ${entityType} attribute rows but no drawn geometry`);
    }
    if (entityType !== 'rsu' && rows.length !== drawnCount) {
      throw new Error(`${entityType} attribute rows ${rows.length} != drawn ${drawnCount}`);
    }
    otherApplyGroups.push({ entityType, rows });
    if (entityType === 'rsu') continue;
    const tempRows = rows.map((row, index) => {
      const tempRow: ExactTargetAttributesOther = {
        ...row,
        id: tempIdFor(entityType, index),
        overlapIds: [],
      };
      delete tempRow.junctionId;
      return tempRow;
    });
    tempBatches.push({
      type: entityType,
      tsv: buildOtherTsv(entityType, tempRows),
      rows: tempRows.length,
      label: `${entityType} (temp rename)`,
    });
  }
  for (const batch of tempBatches) {
    const result = await applyBatchWhenUnlocked(page, batch.type, batch.tsv, batch.rows);
    applied.batches.push({ ...result, type: batch.label });
  }
  if (tempBatches.length > 0) {
    log(`renamed drawn entities to temp ids (${tempBatches.length} batch(es))`);
  }

  // Phase B: apply the shard's final target rows (lanes/signals/other only).
  if (attributes.lanes.length > 0) {
    log(`apply attributes lane rows=${attributes.lanes.length}`);
    const result = await applyBatchWhenUnlocked(
      page,
      'lane',
      buildLaneTsv(attributes.lanes),
      attributes.lanes.length,
    );
    applied.lanes = result.applied;
    applied.batches.push(result);
  }
  if (attributes.signals.length > 0) {
    log(`apply attributes signal rows=${attributes.signals.length}`);
    const result = await applyBatchWhenUnlocked(
      page,
      'signal',
      buildSignalTsv(attributes.signals),
      attributes.signals.length,
    );
    applied.signals = result.applied;
    applied.batches.push(result);
  }
  for (const { entityType, rows } of otherApplyGroups) {
    log(`apply attributes ${entityType} rows=${rows.length}`);
    const result = await applyBatchWhenUnlocked(
      page,
      entityType,
      buildOtherTsv(entityType, rows),
      rows.length,
    );
    applied.other[entityType] = result.applied;
    applied.batches.push(result);
  }
  return applied;
}

async function runShard(
  page: Page,
  entry: ShardManifestEntry,
  mapName: string,
): Promise<ShardReport> {
  const startedAt = Date.now();
  const shardDir = resolveShardDir(entry);
  const target = loadExactTargetFromDir(`${mapName}/${entry.name}`, shardDir);
  const { recipe, attributes, drawable } = target;
  const expectedEntities = recipe.lanes.length + recipe.polygons.length + recipe.lines.length;
  const timings = { drawMs: 0, attributesMs: 0, headerMs: 0, exportMs: 0, totalMs: 0 };
  const entityCount = { afterDraw: 0, afterAttributes: 0 };
  let drawResult: FastDrawResult | null = null;
  let attributesApplied: ShardReport['attributesApplied'] = {
    lanes: 0,
    signals: 0,
    other: {},
    batches: [],
  };
  let headerOutcome: { actions: HeaderAction[]; includeEditorMeta: boolean } = {
    actions: [],
    includeEditorMeta: true,
  };
  let exportRecord: ShardReport['export'] = { path: null, filename: null, bytes: 0 };
  let failure: Error | null = null;
  const log = (message: string): void => {
    console.log(`[sunnyvale-shard ${entry.name}] ${message}`);
  };

  try {
    await installBlankDrawInit(page);
    await openBlankWorkspace(page);
    await prepareRecordingView(page);
    await fitRecipe(page, recipe);
    log(
      `start lanes=${recipe.lanes.length} polygons=${recipe.polygons.length} ` +
        `lines=${recipe.lines.length} signals=${attributes.signals.length} other=${attributes.other.length}`,
    );

    const drawStartedAt = Date.now();
    const milestoneEvery = expectedEntities <= 20 ? 1 : Math.ceil(expectedEntities / 12);
    drawResult = await drawGeometryFast(page, recipe, {
      recordingView: true,
      fallbackDegenerateLanes: true,
      fallbackOnReject: true,
      onProgress: (progress) => {
        if (
          progress.processed === 1 ||
          progress.processed === progress.total ||
          progress.processed % milestoneEvery === 0
        ) {
          log(
            `draw ${progress.kind} ${progress.processed}/${progress.total} ` +
              `(${(progress.elapsedMs / 1000).toFixed(1)}s)`,
          );
        }
      },
    });
    timings.drawMs = Date.now() - drawStartedAt;
    entityCount.afterDraw = await readEntityCount(page);
    if (entityCount.afterDraw < drawResult.drawn.total) {
      throw new Error(
        `status entity count ${entityCount.afterDraw} < drawn ${drawResult.drawn.total} ` +
          `(rejected=${drawResult.skipped.rejected.length}, unsupported=${drawResult.skipped.unsupported.length})`,
      );
    }
    if (drawResult.drawn.total !== expectedEntities) {
      throw new Error(
        `drew ${drawResult.drawn.total}/${expectedEntities} entities ` +
          `(rejected=${JSON.stringify(drawResult.skipped.rejected.slice(0, 5))}, ` +
          `unsupported=${JSON.stringify(drawResult.skipped.unsupported.slice(0, 5))})`,
      );
    }
    log(
      `drawn ${drawResult.drawn.total}/${expectedEntities} in ` +
        `${(timings.drawMs / 1000).toFixed(1)}s; status count=${entityCount.afterDraw} ` +
        `(derived overlaps=${entityCount.afterDraw - drawResult.drawn.total})`,
    );

    const attributesStartedAt = Date.now();
    await openToolboxAttributesDialog(page);
    attributesApplied = await applyShardAttributes(page, target, log);
    await closeAttributesDialog(page);
    timings.attributesMs = Date.now() - attributesStartedAt;
    entityCount.afterAttributes = await readEntityCount(page);
    const createdRsu =
      drawnByTypeCount(target, 'rsu') === 0
        ? attributes.other.filter((row) => row.entityType === 'rsu').length
        : 0;
    const minimumAfterAttributes = drawResult.drawn.total + createdRsu;
    if (entityCount.afterAttributes < minimumAfterAttributes) {
      throw new Error(
        `entity count after attributes ${entityCount.afterAttributes} < minimum ${minimumAfterAttributes}`,
      );
    }
    log(
      `attributes applied in ${(timings.attributesMs / 1000).toFixed(1)}s; ` +
        `entities=${entityCount.afterAttributes}`,
    );

    const headerStartedAt = Date.now();
    headerOutcome = await applyHeaderViaUi(page, { projection: { proj: recipe.projection } });
    timings.headerMs = Date.now() - headerStartedAt;
    log(
      `shard projection header applied + editor_meta off in ` +
        `${(timings.headerMs / 1000).toFixed(1)}s ` +
        `(includeEditorMeta=${headerOutcome.includeEditorMeta})`,
    );

    const exportStartedAt = Date.now();
    const exported = await exportCreatedMapText(page, recipe.projection);
    timings.exportMs = Date.now() - exportStartedAt;
    const bytes = Buffer.byteLength(exported.text, 'utf8');
    if (bytes === 0) throw new Error('exported shard map text is empty');
    const exportPath = path.join(shardDir, 'export.txt');
    fs.writeFileSync(exportPath, exported.text);
    exportRecord = { path: exportPath, filename: exported.filename, bytes };
    log(
      `exported ${exported.filename} (${bytes} bytes) in ${(timings.exportMs / 1000).toFixed(1)}s ` +
        `-> ${exportPath}`,
    );
  } catch (error) {
    failure = error instanceof Error ? error : new Error(String(error));
    log(`failed: ${failure.message}`);
  } finally {
    timings.totalMs = Date.now() - startedAt;
    const report: ShardReport = {
      shard: entry.name,
      index: entry.index,
      passed: failure === null,
      error: failure?.message ?? null,
      generatedAt: new Date().toISOString(),
      counts: entry.counts,
      drawn: drawResult?.drawn ?? { lanes: 0, polygons: 0, lines: 0, total: 0 },
      drawable: {
        lanes: drawable.lanes,
        polygons: drawable.polygons,
        lines: drawable.lines,
        total: drawable.total,
        degenerateLanes: drawable.degenerateLanes,
      },
      fallbacks: drawResult?.fallbacks ?? [],
      retried: drawResult?.retried ?? [],
      skippedRejected: drawResult?.skipped.rejected ?? [],
      attributesApplied,
      header: headerOutcome,
      entityCount,
      timings,
      export: exportRecord,
    };
    fs.mkdirSync(shardDir, { recursive: true });
    fs.writeFileSync(path.join(shardDir, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
    log(
      `${failure ? 'FAILED' : 'done'} in ${(timings.totalMs / 1000).toFixed(1)}s ` +
        `(draw ${(timings.drawMs / 1000).toFixed(1)}s, attributes ${(timings.attributesMs / 1000).toFixed(1)}s, ` +
        `header ${(timings.headerMs / 1000).toFixed(1)}s, export ${(timings.exportMs / 1000).toFixed(1)}s) ` +
        `exported=${exportRecord.bytes}B`,
    );
  }
  if (failure) throw failure;
  return {
    shard: entry.name,
    index: entry.index,
    passed: true,
    error: null,
    generatedAt: new Date().toISOString(),
    counts: entry.counts,
    drawn: drawResult!.drawn,
    drawable: {
      lanes: drawable.lanes,
      polygons: drawable.polygons,
      lines: drawable.lines,
      total: drawable.total,
      degenerateLanes: drawable.degenerateLanes,
    },
    fallbacks: drawResult!.fallbacks,
    retried: drawResult!.retried,
    skippedRejected: drawResult!.skipped.rejected,
    attributesApplied,
    header: headerOutcome,
    entityCount,
    timings,
    export: exportRecord,
  };
}

function drawnByTypeCount(target: ExactTarget, entityType: string): number {
  let count = 0;
  for (const polygon of target.recipe.polygons) {
    if (polygon.element === entityType) count += 1;
  }
  for (const line of target.recipe.lines) {
    if (line.element === entityType) count += 1;
  }
  return count;
}

async function closeMapEditorPanel(page: Page): Promise<void> {
  if ((await page.getByTestId('maplibre-canvas').count()) === 0) return;
  await page.getByTestId('menu-view').click();
  const action = page.locator('button[data-action-id="view:mapEditor"]');
  await expect(action).toBeVisible();
  await action.click();
  await expect(page.getByTestId('maplibre-canvas')).toHaveCount(0, { timeout: 15_000 });
}

async function openToolboxMergeDialog(page: Page): Promise<void> {
  const mergeButton = page.getByTestId('toolbox-map-merge');
  if (!(await mergeButton.isVisible().catch(() => false))) {
    await page.getByTestId('menu-view').click();
    const toolboxAction = page.locator('button[data-action-id="view:toolbox"]');
    await expect(toolboxAction).toBeVisible();
    await toolboxAction.click();
    const opened = await mergeButton
      .waitFor({ state: 'visible', timeout: 15_000 })
      .then(() => true)
      .catch(() => false);
    if (!opened) {
      await page.getByTestId('menu-view').click();
      await page.locator('button[data-action-id="view:toolbox"]').click();
    }
  }
  await expect(mergeButton).toBeVisible({ timeout: 30_000 });
  await expect(mergeButton).toBeEnabled();
  await mergeButton.click();
  await expect(page.getByTestId('map-merge-dialog')).toBeVisible({ timeout: 15_000 });
}

async function waitForMergeResult(page: Page): Promise<string> {
  const deadline = Date.now() + 20 * 60 * 1000;
  for (;;) {
    const errorLocator = page.getByTestId('map-merge-error');
    if (await errorLocator.isVisible().catch(() => false)) {
      const errorText = (await errorLocator.textContent().catch(() => ''))?.trim() ?? '';
      if (errorText) throw new Error(`map merge failed: ${errorText}`);
    }
    const statusLocator = page.getByTestId('map-merge-status');
    const statusText = (await statusLocator.isVisible().catch(() => false))
      ? ((await statusLocator.textContent().catch(() => ''))?.trim() ?? '')
      : '';
    if (statusText && !statusText.startsWith('Merging')) return statusText;
    if (Date.now() > deadline) {
      throw new Error(`timed out waiting for merge (last status: ${statusText})`);
    }
    await page.waitForTimeout(200);
  }
}

async function waitForShardReports(entries: ShardManifestEntry[]): Promise<ShardReport[]> {
  const deadline = Date.now() + WAIT_SHARDS_MS;
  for (;;) {
    const reports: ShardReport[] = [];
    let missing = 0;
    for (const entry of entries) {
      const dir = resolveShardDir(entry);
      const exportPath = path.join(dir, 'export.txt');
      const reportPath = path.join(dir, 'report.json');
      if (!fs.existsSync(exportPath) || !fs.existsSync(reportPath)) {
        missing += 1;
        continue;
      }
      const report = JSON.parse(fs.readFileSync(reportPath, 'utf8')) as ShardReport;
      if (!report.passed) {
        throw new Error(`Shard ${entry.name} failed: ${report.error ?? 'unknown error'}`);
      }
      reports.push(report);
    }
    if (missing === 0) return reports;
    if (Date.now() > deadline) {
      throw new Error(
        `Missing export/report for ${missing} shard(s) after ${Math.round(WAIT_SHARDS_MS / 1000)}s; ` +
          'run the shard tests first (SUNNYVALE_PHASE=shards).',
      );
    }
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 2000);
    });
  }
}

if (!SHARDED_ENABLED) {
  shardTest('sunnyvale sharded (disabled)', async () => {
    test.skip(
      true,
      'Set SUNNYVALE_SHARDS=1 and run node scripts/prepare-sunnyvale-shards.mjs first.',
    );
  });
} else if (!manifest) {
  shardTest('sunnyvale sharded (missing shards)', async () => {
    test.skip(
      true,
      'Missing .tmp/retrace-shards/sunnyvale/manifest.json; run node scripts/prepare-sunnyvale-shards.mjs.',
    );
  });
} else {
  if (PHASE === 'all' || PHASE === 'shards') {
    for (const entry of manifest.shards) {
      shardTest(
        `shard-${entry.index}: draw shard via real UI + attributes + export`,
        async ({ ams, page }) => {
          test.setTimeout(4 * 60 * 60 * 1000);
          void ams;
          const report = await runShard(page, entry, manifest.map);
          expect(report.passed).toBe(true);
          expect(report.drawn.total).toBe(entry.counts.drawnEntities);
          expect(report.export.bytes).toBeGreaterThan(0);
        },
      );
    }
  }

  if (PHASE === 'all' || PHASE === 'final') {
    shardTest(
      'final: merge shard exports via UI + roads/overlaps + header + export',
      async ({ ams, page }) => {
        test.setTimeout(4 * 60 * 60 * 1000);
        void ams;
        const startedAt = Date.now();
        const log = (message: string): void => {
          console.log(`[sunnyvale-final] ${message}`);
        };
        const shardReports = await waitForShardReports(manifest.shards);
        const shardExports = manifest.shards.map((entry) =>
          path.join(resolveShardDir(entry), 'export.txt'),
        );
        const expectedMerged = shardReports.reduce(
          (sum, report) => sum + report.entityCount.afterAttributes,
          0,
        );
        const target = loadExactTarget(manifest.map);
        const expectedFinal =
          target.attributes.lanes.length +
          target.attributes.signals.length +
          target.attributes.other.length +
          target.attributes.roads.length +
          target.attributes.overlaps.length;
        log(
          `shards ready=${shardReports.length} expectedMerged=${expectedMerged} ` +
            `expectedFinal=${expectedFinal} (roads=${target.attributes.roads.length}, ` +
            `overlaps=${target.attributes.overlaps.length})`,
        );

        await installBlankDrawInit(page);
        await openBlankWorkspace(page);
        await prepareRecordingView(page);
        if (expectedMerged > 15_000) {
          // 30k+ dense lane features exceed the renderer heap cage if the cold
          // MapLibre layer syncs them; the merge/attribute/export path is
          // data-only, so close the map panel for this huge final merge.
          await closeMapEditorPanel(page);
          log('closed map editor panel for memory-bounded final merge');
        }

        await openToolboxMergeDialog(page);
        await page.getByTestId('map-merge-files').setInputFiles(shardExports);
        await expect(page.getByTestId('map-merge-file-list')).toContainText(
          `${shardExports.length} file(s) selected`,
        );
        const mergeStartedAt = Date.now();
        await page.getByTestId('map-merge-apply').click();
        const mergeStatus = await waitForMergeResult(page);
        const mergeMs = Date.now() - mergeStartedAt;
        const mergeMatch = /Merged (\d+) entities from (\d+) file\(s\) · (\d+) total/.exec(
          mergeStatus,
        );
        if (!mergeMatch) throw new Error(`unexpected merge status: ${mergeStatus}`);
        const mergedCount = Number(mergeMatch[1]);
        const mergedFiles = Number(mergeMatch[2]);
        const totalAfterMerge = Number(mergeMatch[3]);
        log(`merge: ${mergeStatus} in ${(mergeMs / 1000).toFixed(1)}s`);
        if (mergedCount !== expectedMerged) {
          throw new Error(`merged ${mergedCount} entities != expected ${expectedMerged}`);
        }
        if (mergedFiles !== shardExports.length) {
          throw new Error(`merged ${mergedFiles} files != ${shardExports.length}`);
        }
        if (totalAfterMerge !== expectedMerged) {
          throw new Error(`merged total ${totalAfterMerge} != expected ${expectedMerged}`);
        }
        await expect
          .poll(async () => readEntityCount(page), { timeout: 30_000 })
          .toBe(expectedMerged);
        await page.getByTestId('map-merge-cancel').click();
        await expect(page.getByTestId('map-merge-dialog')).toBeHidden({ timeout: 10_000 });
        await waitForEditingUnlocked(page);

        const attributesStartedAt = Date.now();
        await openToolboxAttributesDialog(page);
        let signalApplied = 0;
        if (target.attributes.signals.length > 0) {
          const signalResult = await applyBatchWhenUnlocked(
            page,
            'signal',
            buildSignalTsv(target.attributes.signals),
            target.attributes.signals.length,
            { fillTimeoutMs: 300_000, applyTimeoutMs: 900_000 },
          );
          signalApplied = signalResult.applied;
          log(`applied signal rows=${signalApplied} (including stopLines)`);
        }
        let roadApplied = 0;
        if (target.attributes.roads.length > 0) {
          const roadResult = await applyBatchWhenUnlocked(
            page,
            'road',
            buildRoadTsv(target.attributes.roads),
            target.attributes.roads.length,
            { fillTimeoutMs: 300_000, applyTimeoutMs: 900_000 },
          );
          roadApplied = roadResult.applied;
          log(`applied road rows=${roadApplied}`);
        }
        let overlapApplied = 0;
        if (target.attributes.overlaps.length > 0) {
          const overlapResult = await applyBatchWhenUnlocked(
            page,
            'overlap',
            buildOverlapTsv(target.attributes.overlaps),
            target.attributes.overlaps.length,
            { fillTimeoutMs: 300_000, applyTimeoutMs: 900_000 },
          );
          overlapApplied = overlapResult.applied;
          log(`applied overlap rows=${overlapApplied}`);
        }
        await closeAttributesDialog(page);
        const attributesMs = Date.now() - attributesStartedAt;
        const finalEntityCount = await readEntityCount(page);
        if (finalEntityCount !== expectedFinal) {
          throw new Error(
            `final entity count ${finalEntityCount} != expected ${expectedFinal} ` +
              `(roads=${roadApplied}, overlaps=${overlapApplied})`,
          );
        }
        log(
          `roads+overlaps applied in ${(attributesMs / 1000).toFixed(1)}s; entities=${finalEntityCount}`,
        );

        const headerStartedAt = Date.now();
        const headerOutcome = await applyHeaderViaUi(page, target.attributes.header);
        const headerMs = Date.now() - headerStartedAt;
        if (headerOutcome.includeEditorMeta !== false) {
          throw new Error('expected includeEditorMeta to be unchecked before export');
        }
        log(
          `header applied in ${(headerMs / 1000).toFixed(1)}s ` +
            `(fields=${headerOutcome.actions.length}, includeEditorMeta=${headerOutcome.includeEditorMeta})`,
        );

        const exportStartedAt = Date.now();
        const exported = await exportCreatedMapText(page, target.recipe.projection);
        const exportMs = Date.now() - exportStartedAt;
        const bytes = Buffer.byteLength(exported.text, 'utf8');
        if (bytes === 0) throw new Error('exported merged map text is empty');
        const paths = exactTargetPaths(manifest.map);
        fs.mkdirSync(path.dirname(paths.exportPath), { recursive: true });
        fs.writeFileSync(paths.exportPath, exported.text);
        const reportPath = path.join(EXACT_REPORT_DIR, `${manifest.map}-sharded.json`);
        const report = {
          map: manifest.map,
          passed: true,
          generatedAt: new Date().toISOString(),
          shards: shardReports.map((report) => ({
            shard: report.shard,
            passed: report.passed,
            entityCount: report.entityCount,
            timings: report.timings,
            export: report.export,
          })),
          merge: {
            status: mergeStatus,
            merged: mergedCount,
            files: mergedFiles,
            total: totalAfterMerge,
            ms: mergeMs,
          },
          attributes: {
            signalRows: signalApplied,
            roadRows: roadApplied,
            overlapRows: overlapApplied,
            ms: attributesMs,
          },
          header: {
            actions: headerOutcome.actions,
            includeEditorMeta: headerOutcome.includeEditorMeta,
          },
          entityCount: {
            expectedMerged,
            afterMerge: expectedMerged,
            expectedFinal,
            final: finalEntityCount,
          },
          export: {
            path: paths.exportPath,
            filename: exported.filename,
            bytes,
          },
          timings: {
            mergeMs,
            attributesMs,
            headerMs,
            exportMs,
            totalMs: Date.now() - startedAt,
          },
        };
        fs.mkdirSync(path.dirname(reportPath), { recursive: true });
        fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
        log(
          `exported ${exported.filename} (${bytes} bytes) in ${(exportMs / 1000).toFixed(1)}s ` +
            `-> ${paths.exportPath}; report=${reportPath}; total=${((Date.now() - startedAt) / 1000).toFixed(1)}s`,
        );
      },
    );
  }
}
