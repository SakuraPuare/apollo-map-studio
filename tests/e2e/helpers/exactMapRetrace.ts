import { expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import {
  chooseProjection,
  drawGeometryFast,
  exportMapText,
  fitRecipe,
  installBlankDrawInit,
  openBlankWorkspace,
  summarizeFastDrawable,
  type FastDrawResult,
  type FastDrawableSummary,
  type LineElement,
  type LngLatTuple,
  type MapDrawRecipe,
  type PolygonElement,
  type RecipeLane,
  type RecipeLine,
  type RecipePolygon,
} from './blankMapDraw';
import { readMockState } from './mocks';

/**
 * Exact-map retrace pipeline: draw a downsampled but structurally representative
 * map from a blank workspace using real UI input, then apply the exact target
 * snapshot through Toolbox → Map snapshot, and export Apollo text with no
 * projection dialog (the imported target already carries its header/projection).
 *
 * Artifacts:
 *   .tmp/retrace-targets/<map>/draw.json      input recipe (owned by target builder)
 *   .tmp/retrace-targets/<map>/base_map.txt   exact target snapshot
 *   .tmp/retrace-exports/maps/<map>.txt       exported Apollo text after snapshot
 *   .tmp/retrace-exports/screenshots/<map>.png
 *   .tmp/retrace-reports/exact-maps/<map>.json
 */

export const EXACT_MAP_NAMES = [
  'demo',
  'Straight_Road_V1.0',
  'ParkingLot_V1.0',
  'Curve_Road_V1.0',
  'Junction_V1.0',
  'borregas_ave',
  'xh_2025_gs_contest',
  'apollo_virtual_map',
  'xh_2024_contest',
  'xh_2025_contest',
  'Xh_2026_contest',
  'san_mateo',
  'sunnyvale_loop',
  'sunnyvale_big_loop',
  'sunnyvale_with_two_offices',
  'sunnyvale',
] as const;

export const TARGET_ROOT = path.resolve(process.cwd(), '.tmp/retrace-targets');
export const EXACT_EXPORT_MAP_DIR = path.resolve(process.cwd(), '.tmp/retrace-exports/maps');
export const EXACT_SCREENSHOT_DIR = path.resolve(process.cwd(), '.tmp/retrace-exports/screenshots');
export const EXACT_REPORT_DIR = path.resolve(process.cwd(), '.tmp/retrace-reports/exact-maps');

export interface ExactTargetPaths {
  dir: string;
  drawPath: string;
  baseMapPath: string;
  targetFilename: string;
  exportPath: string;
  screenshotPath: string;
  reportPath: string;
}

export function exactTargetPaths(mapName: string): ExactTargetPaths {
  const dir = path.join(TARGET_ROOT, mapName);
  const baseMapPath = path.join(dir, 'base_map.txt');
  return {
    dir,
    drawPath: path.join(dir, 'draw.json'),
    baseMapPath,
    targetFilename: path.basename(baseMapPath),
    exportPath: path.join(EXACT_EXPORT_MAP_DIR, `${mapName}.txt`),
    screenshotPath: path.join(EXACT_SCREENSHOT_DIR, `${mapName}.png`),
    reportPath: path.join(EXACT_REPORT_DIR, `${mapName}.json`),
  };
}

export interface ExactTargetAvailability {
  available: boolean;
  missing: string[];
  message: string;
}

export function checkExactTarget(mapName: string): ExactTargetAvailability {
  const paths = exactTargetPaths(mapName);
  const missing: string[] = [];
  if (!fs.existsSync(paths.drawPath)) missing.push(paths.drawPath);
  if (!fs.existsSync(paths.baseMapPath)) missing.push(paths.baseMapPath);
  return {
    available: missing.length === 0,
    missing,
    message:
      missing.length === 0
        ? ''
        : `Missing exact-map target file(s) for "${mapName}": ${missing.join(', ')}`,
  };
}

/**
 * Canonical 16 map names first, then any extra target dirs / manifest entries.
 * Used by EXACT_RETRACE_ALL=1 and recording defaults so added targets are picked up.
 */
export function discoverExactTargetMaps(): string[] {
  const names: string[] = [...EXACT_MAP_NAMES];
  const seen = new Set(names);
  const add = (value: unknown): void => {
    if (typeof value !== 'string') return;
    const name = value.trim();
    if (!name || seen.has(name)) return;
    seen.add(name);
    names.push(name);
  };

  const manifestPath = path.join(TARGET_ROOT, 'manifest.json');
  if (fs.existsSync(manifestPath)) {
    try {
      const parsed: unknown = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      if (Array.isArray(parsed)) {
        for (const entry of parsed) {
          if (typeof entry === 'string') add(entry);
          else if (entry && typeof entry === 'object') {
            const record = entry as Record<string, unknown>;
            add(record.name ?? record.map);
          }
        }
      } else if (parsed && typeof parsed === 'object') {
        const record = parsed as Record<string, unknown>;
        const list = Array.isArray(record.maps)
          ? record.maps
          : Array.isArray(record.entries)
            ? record.entries
            : null;
        if (list) {
          for (const entry of list) {
            if (typeof entry === 'string') add(entry);
            else if (entry && typeof entry === 'object') {
              const item = entry as Record<string, unknown>;
              add(item.name ?? item.map);
            }
          }
        }
      }
    } catch {
      // Ignore malformed optional manifest; directory scan still discovers targets.
    }
  }

  if (fs.existsSync(TARGET_ROOT)) {
    for (const dirent of fs.readdirSync(TARGET_ROOT, { withFileTypes: true })) {
      if (!dirent.isDirectory()) continue;
      if (fs.existsSync(path.join(TARGET_ROOT, dirent.name, 'draw.json'))) {
        add(dirent.name);
      }
    }
  }
  return names;
}

export interface ExactTarget {
  mapName: string;
  paths: ExactTargetPaths;
  recipe: MapDrawRecipe;
  raw: Record<string, unknown>;
  counts: Record<string, number>;
  roadCount: number;
  drawable: FastDrawableSummary;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function parsePoint(value: unknown): LngLatTuple | null {
  if (Array.isArray(value) && value.length >= 2) {
    const lon = Number(value[0]);
    const lat = Number(value[1]);
    if (Number.isFinite(lon) && Number.isFinite(lat)) return [lon, lat];
    return null;
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const lon = Number(record.lon ?? record.x);
    const lat = Number(record.lat ?? record.y);
    if (Number.isFinite(lon) && Number.isFinite(lat)) return [lon, lat];
  }
  return null;
}

function parsePoints(value: unknown): LngLatTuple[] {
  if (!Array.isArray(value)) return [];
  const points: LngLatTuple[] = [];
  for (const entry of value) {
    const point = parsePoint(entry);
    if (point) points.push(point);
  }
  return points;
}

function parseBounds(value: unknown): [[number, number], [number, number]] | null {
  if (!Array.isArray(value) || value.length < 2) return null;
  const first = parsePoint(value[0]);
  const second = parsePoint(value[1]);
  if (!first || !second) return null;
  return [first, second];
}

function parseCounts(value: unknown): Record<string, number> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const counts: Record<string, number> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    const numeric = Number(entry);
    if (Number.isFinite(numeric)) counts[key] = numeric;
  }
  return Object.keys(counts).length > 0 ? counts : null;
}

function deriveBounds(
  recipe: Pick<MapDrawRecipe, 'lanes' | 'polygons' | 'lines'>,
): [[number, number], [number, number]] {
  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;
  const visit = (points: readonly LngLatTuple[]): void => {
    for (const [lon, lat] of points) {
      if (lon < minLon) minLon = lon;
      if (lon > maxLon) maxLon = lon;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
  };
  for (const lane of recipe.lanes) visit(lane.points);
  for (const polygon of recipe.polygons) visit(polygon.points);
  for (const line of recipe.lines) visit(line.points);
  if (!Number.isFinite(minLon))
    return [
      [0, 0],
      [0.0001, 0.0001],
    ];
  const padLon = Math.max((maxLon - minLon) * 0.15, 0.00002);
  const padLat = Math.max((maxLat - minLat) * 0.15, 0.00002);
  return [
    [minLon - padLon, minLat - padLat],
    [maxLon + padLon, maxLat + padLat],
  ];
}

function deriveCounts(
  recipe: Pick<MapDrawRecipe, 'lanes' | 'polygons' | 'lines'>,
): Record<string, number> {
  const counts: Record<string, number> = {};
  const add = (key: string): void => {
    counts[key] = (counts[key] ?? 0) + 1;
  };
  for (const lane of recipe.lanes) {
    if (!lane.degenerate) add('lane');
  }
  for (const polygon of recipe.polygons) add(polygon.element);
  for (const line of recipe.lines) add(line.element);
  return counts;
}

export function loadExactTarget(mapName: string): ExactTarget {
  const availability = checkExactTarget(mapName);
  if (!availability.available) throw new Error(availability.message);
  const paths = exactTargetPaths(mapName);
  const raw = asRecord(JSON.parse(fs.readFileSync(paths.drawPath, 'utf8')));

  const lanes: RecipeLane[] = (Array.isArray(raw.lanes) ? raw.lanes : []).map((entry) => {
    const lane = asRecord(entry);
    const width = typeof lane.widthMeters === 'number' ? lane.widthMeters : 3.5;
    return {
      points: parsePoints(lane.points),
      widthMeters: width,
      sourceWidthMeters:
        typeof lane.sourceWidthMeters === 'number' ? lane.sourceWidthMeters : width,
      direction: typeof lane.direction === 'string' ? lane.direction : 'oneWay',
      laneType: typeof lane.laneType === 'string' ? lane.laneType : 'CITY_DRIVING',
      turn: typeof lane.turn === 'string' ? lane.turn : 'NO_TURN',
      speedLimit: typeof lane.speedLimit === 'number' ? lane.speedLimit : undefined,
      roadIndex: typeof lane.roadIndex === 'number' ? lane.roadIndex : null,
      degenerate: Boolean(lane.degenerate),
    };
  });

  const polygons: RecipePolygon[] = (Array.isArray(raw.polygons) ? raw.polygons : []).map(
    (entry) => {
      const polygon = asRecord(entry);
      return {
        element: String(polygon.element ?? '') as PolygonElement,
        points: parsePoints(polygon.points),
      };
    },
  );

  const lines: RecipeLine[] = (Array.isArray(raw.lines) ? raw.lines : []).map((entry) => {
    const line = asRecord(entry);
    return {
      element: String(line.element ?? '') as LineElement,
      points: parsePoints(line.points),
    };
  });

  const counts = parseCounts(raw.counts) ?? deriveCounts({ lanes, polygons, lines });
  const bounds = parseBounds(raw.bounds) ?? deriveBounds({ lanes, polygons, lines });
  const stats = asRecord(raw.stats);
  const normalizedStats: Record<string, number> = {};
  for (const [key, value] of Object.entries(stats)) {
    const numeric = Number(value);
    if (Number.isFinite(numeric)) normalizedStats[key] = numeric;
  }

  const recipe: MapDrawRecipe = {
    schemaVersion: 1,
    name: typeof raw.name === 'string' ? raw.name : mapName,
    sourceFile: typeof raw.sourceFile === 'string' ? raw.sourceFile : paths.targetFilename,
    format: 'txt',
    projection: typeof raw.projection === 'string' ? raw.projection : '',
    toleranceMeters: typeof raw.toleranceMeters === 'number' ? raw.toleranceMeters : 0.25,
    bounds,
    counts,
    lanes,
    roads: [],
    polygons,
    lines,
    stats: normalizedStats,
  };

  return {
    mapName,
    paths,
    recipe,
    raw,
    counts,
    roadCount: Array.isArray(raw.roads) ? raw.roads.length : 0,
    drawable: summarizeFastDrawable(recipe),
  };
}

async function readEntityCount(page: Page): Promise<number> {
  const text = (await page.getByTestId('status-entity-count').textContent()) ?? '';
  const value = Number(text.trim());
  return Number.isFinite(value) ? value : 0;
}

interface SnapshotPollState {
  present: boolean;
  open: boolean;
  error: string;
  busy: boolean;
  projectionDialog: boolean;
}

async function readSnapshotState(page: Page): Promise<SnapshotPollState> {
  return page.evaluate(() => {
    const dialog = document.querySelector<HTMLDialogElement>('[data-testid="map-snapshot-dialog"]');
    const errorEl = document.querySelector('[data-testid="map-snapshot-error"]');
    const applyEl = document.querySelector<HTMLButtonElement>('[data-testid="map-snapshot-apply"]');
    // Headerless snapshots open the native <dialog> projection picker, which
    // has no explicit role attribute (only the implicit dialog role).
    const projectionDialog = Array.from(
      document.querySelectorAll<HTMLElement>('dialog[open], [role="dialog"]'),
    ).some((el) => el !== dialog && /Choose Coordinate System/.test(el.textContent ?? ''));
    return {
      present: Boolean(dialog),
      open: Boolean(dialog?.open),
      error: errorEl?.textContent?.trim() ?? '',
      busy: Boolean(applyEl?.disabled),
      projectionDialog,
    };
  });
}

async function openToolboxSnapshotDialog(page: Page): Promise<void> {
  const snapshotButton = page.getByTestId('toolbox-map-snapshot');
  const openViaViewMenu = async (): Promise<void> => {
    await page.getByTestId('menu-view').click();
    const action = page.locator('[data-action-id="view:toolbox"]');
    await expect(action).toBeVisible();
    await action.click();
  };
  if (!(await snapshotButton.isVisible().catch(() => false))) {
    await openViaViewMenu();
    const opened = await snapshotButton
      .waitFor({ state: 'visible', timeout: 15_000 })
      .then(() => true)
      .catch(() => false);
    if (!opened) {
      // The toolbox view existed but was hidden in an inactive tab; the first
      // action toggled it off, so toggle it back and wait for the lazy panel.
      await openViaViewMenu();
    }
  }
  await expect(snapshotButton).toBeVisible({ timeout: 30_000 });
  await snapshotButton.click();
  await expect(page.getByTestId('map-snapshot-dialog')).toBeVisible({ timeout: 15_000 });
}

async function handleSnapshotProjectionDialog(page: Page, projection: string): Promise<void> {
  const dialog = page.getByRole('dialog', { name: /Choose Coordinate System/ });
  await expect(dialog).toBeVisible();
  if (projection) {
    await chooseProjection(page, projection);
    return;
  }
  const useButton = dialog.getByRole('button', { name: 'Use this projection' });
  await expect(useButton).toBeEnabled();
  await useButton.click();
  await expect(dialog).toBeHidden();
}

/**
 * Upload the target base_map.txt into Toolbox → Map snapshot, apply it, and wait
 * until the dialog closes and the status bar shows the imported filename.
 * Returns the map entity count after import.
 */
async function applyMapSnapshot(
  page: Page,
  baseMapPath: string,
  targetFilename: string,
  projection: string,
): Promise<number> {
  await openToolboxSnapshotDialog(page);
  const dialog = page.getByTestId('map-snapshot-dialog');
  const fileInput = page.getByTestId('map-snapshot-file');
  await fileInput.setInputFiles(baseMapPath);
  // The dialog echoes the chosen filename; wait for that before clicking apply.
  await expect(dialog).toContainText(path.basename(baseMapPath), { timeout: 15_000 });
  const apply = page.getByTestId('map-snapshot-apply');
  await expect(apply).toBeEnabled();
  await apply.click();

  const deadline = Date.now() + 300_000;
  let handledProjection = false;
  for (;;) {
    const state = await readSnapshotState(page);
    if (state.error && !state.busy) {
      throw new Error(`map snapshot apply failed: ${state.error}`);
    }
    if (state.projectionDialog) {
      if (!handledProjection) {
        handledProjection = true;
        await handleSnapshotProjectionDialog(page, projection);
        continue;
      }
    } else if (!state.present || !state.open) {
      break;
    }
    if (Date.now() > deadline) {
      throw new Error(
        `timed out waiting for map snapshot dialog to close (last state: ${JSON.stringify(state)})`,
      );
    }
    await page.waitForTimeout(100);
  }

  await expect(page.getByTestId('map-snapshot-dialog')).toBeHidden({ timeout: 15_000 });
  await expect(page.getByTestId('status-apollo-filename')).toHaveText(targetFilename, {
    timeout: 60_000,
  });
  return readEntityCount(page);
}

interface WaitForDownloadOptions {
  before: number;
  timeoutMs?: number;
  detectProjectionDialog?: boolean;
}

async function waitForDownloadedText(
  page: Page,
  options: WaitForDownloadOptions,
): Promise<{ filename: string; text: string; size: number }> {
  const deadline = Date.now() + (options.timeoutMs ?? 300_000);
  let projectionDialogSeen = false;
  for (;;) {
    const state = await page.evaluate(() => ({
      downloads: window.__amsE2E.state.downloads.length,
      projectionDialog: Array.from(document.querySelectorAll('[role="dialog"]')).some((el) =>
        /Choose Coordinate System/.test(el.textContent ?? ''),
      ),
    }));
    if (options.detectProjectionDialog && state.projectionDialog) {
      projectionDialogSeen = true;
      break;
    }
    if (state.downloads > options.before) break;
    if (Date.now() > deadline) {
      throw new Error(
        `timed out waiting for an export download (before=${options.before}, projectionDialog=${state.projectionDialog})`,
      );
    }
    await page.waitForTimeout(100);
  }
  if (projectionDialogSeen) {
    throw new Error(
      'projection dialog appeared during export; expected an imported map with a stored projection',
    );
  }

  const state = await readMockState(page);
  const download = state.downloads.at(-1);
  if (!download) throw new Error('export did not record a download');

  const blobDeadline = Date.now() + 30_000;
  for (;;) {
    const ready = await page.evaluate((href) => {
      const blob = window.__amsE2E.blobByUrl?.get(href);
      return Boolean(blob && blob.size > 0);
    }, download.href);
    if (ready) break;
    if (Date.now() > blobDeadline) {
      throw new Error(`export blob for ${download.href} was not registered`);
    }
    await page.waitForTimeout(50);
  }
  const text = await page.evaluate(async (href) => {
    const blob = window.__amsE2E.blobByUrl?.get(href);
    if (!blob) throw new Error(`missing blob for ${href}`);
    return blob.text();
  }, download.href);
  return { filename: download.filename, text, size: download.size };
}

/**
 * File → Export Apollo Map (.txt) for an imported map: the imported header
 * carries the projection, so no Choose Coordinate System dialog should appear.
 */
export async function exportImportedMapText(
  page: Page,
): Promise<{ filename: string; text: string; size: number }> {
  const before = (await readMockState(page)).downloads.length;
  await page.getByTestId('menu-file').click();
  await page.getByTestId('menuitem-exportApolloText').click();
  return waitForDownloadedText(page, { before, detectProjectionDialog: true });
}

/** Export created-map text; skipSnapshot debugging path (projection dialog expected). */
async function exportCreatedMapText(
  page: Page,
  projection: string,
): Promise<{ filename: string; text: string; size: number }> {
  if (projection) return exportMapText(page, projection);
  const before = (await readMockState(page)).downloads.length;
  await page.getByTestId('menu-file').click();
  await page.getByTestId('menuitem-exportApolloText').click();
  const dialog = page.getByRole('dialog', { name: /Choose Coordinate System/ });
  await expect(dialog).toBeVisible();
  const useButton = dialog.getByRole('button', { name: 'Use this projection' });
  await expect(useButton).toBeEnabled();
  await useButton.click();
  await expect(dialog).toBeHidden();
  return waitForDownloadedText(page, { before });
}

export interface ExactMapRetraceOptions {
  saveScreenshot?: boolean;
  skipSnapshot?: boolean;
  writeReport?: boolean;
  onProgress?: (message: string) => void;
}

export interface ExactMapRetraceReport {
  map: string;
  passed: boolean;
  error: string | null;
  generatedAt: string;
  target: {
    dir: string;
    draw: string;
    baseMap: string;
    targetFilename: string;
  };
  mapInfo: {
    projection: string;
    bounds: [[number, number], [number, number]];
    roads: number;
  };
  targetCounts: Record<string, number>;
  drawable: {
    lanes: number;
    polygons: number;
    lines: number;
    total: number;
    degenerateLanes: number;
  };
  drawn: { lanes: number; polygons: number; lines: number; total: number };
  skippedDegenerate: number;
  skippedUnsupported: FastDrawResult['skipped']['unsupported'];
  skippedRejected: FastDrawResult['skipped']['rejected'];
  draw: FastDrawResult | null;
  timings: {
    drawMs: number;
    snapshotMs: number;
    exportMs: number;
    totalMs: number;
    msPerEntity: number | null;
    entitiesPerSecond: number | null;
  };
  entityCount: {
    initial: number;
    afterDraw: number;
    afterSnapshot: number | null;
  };
  snapshot: {
    applied: boolean;
    skipped: boolean;
    targetFilename: string;
  };
  export: {
    path: string | null;
    filename: string | null;
    bytes: number;
  };
  exportBytes: number;
  exportPath: string | null;
  screenshot: string | null;
  statusText: string | null;
  statusFilename: string | null;
}

/**
 * Full exact-map retrace for one map:
 *   blank workspace → fast real-UI geometry draw → Toolbox map snapshot →
 *   File → Export Apollo text (no projection dialog) → write export + report.
 */
export async function runExactMapRetrace(
  page: Page,
  mapName: string,
  options: ExactMapRetraceOptions = {},
): Promise<ExactMapRetraceReport> {
  const startedAt = Date.now();
  const target = loadExactTarget(mapName);
  const { paths, recipe, drawable } = target;
  const skipSnapshot = options.skipSnapshot ?? process.env.DRAW_MAP_SKIP_SNAPSHOT === '1';
  const drawOnlyMaps = (process.env.EXACT_MAP_DRAW_ONLY ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);
  const drawOnly = drawOnlyMaps.includes(mapName);
  const saveScreenshot = options.saveScreenshot !== false;
  const writeReport = options.writeReport !== false;

  const log = (message: string): void => {
    console.log(`[exact-map] ${mapName} ${message}`);
    options.onProgress?.(message);
  };

  const timings = { drawMs: 0, snapshotMs: 0, exportMs: 0, totalMs: 0 };
  const entityCount = { initial: 0, afterDraw: 0, afterSnapshot: null as number | null };
  let drawResult: FastDrawResult | null = null;
  let snapshotApplied = false;
  let exportRecord: { path: string; filename: string; bytes: number } | null = null;
  let statusFilename: string | null = null;
  let statusText: string | null = null;
  let screenshotPath: string | null = null;
  let failure: Error | null = null;
  let finalReport: ExactMapRetraceReport | undefined;

  log(
    `start target=${paths.drawPath} drawable=${drawable.total} ` +
      `(lanes=${drawable.lanes} polygons=${drawable.polygons} lines=${drawable.lines} ` +
      `degenerate=${drawable.degenerateLanes} unsupported=${drawable.unsupported.length})`,
  );

  try {
    await installBlankDrawInit(page);
    await openBlankWorkspace(page);
    entityCount.initial = await readEntityCount(page);
    if (entityCount.initial !== 0) {
      throw new Error(`expected a blank workspace with 0 entities, got ${entityCount.initial}`);
    }
    await fitRecipe(page, recipe);
    log('blank workspace ready; drawing');

    const drawStartedAt = Date.now();
    const milestoneEvery = drawable.total <= 20 ? 1 : Math.ceil(drawable.total / 12);
    drawResult = await drawGeometryFast(page, recipe, {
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
    log(
      `drawn ${drawResult.drawn.total}/${drawable.total} entities; status count=${entityCount.afterDraw} ` +
        `in ${(timings.drawMs / 1000).toFixed(1)}s ` +
        `(${drawResult.timings.msPerEntity.toFixed(1)}ms/entity, ` +
        `${drawResult.timings.entitiesPerSecond.toFixed(1)}/s)`,
    );

    if (!skipSnapshot && !drawOnly) {
      const snapshotStartedAt = Date.now();
      log(`apply snapshot ${paths.baseMapPath}`);
      entityCount.afterSnapshot = await applyMapSnapshot(
        page,
        paths.baseMapPath,
        paths.targetFilename,
        recipe.projection,
      );
      timings.snapshotMs = Date.now() - snapshotStartedAt;
      snapshotApplied = true;
      statusFilename =
        (await page.getByTestId('status-apollo-filename').textContent())?.trim() ?? null;
      statusText = ((await page.getByTestId('status-apollo-map').textContent()) ?? '')
        .replace(/\s+/g, ' ')
        .trim();
      log(
        `snapshot applied in ${(timings.snapshotMs / 1000).toFixed(1)}s; ` +
          `status="${statusText}" entities=${entityCount.afterSnapshot}`,
      );
      if (drawable.total > 0 && entityCount.afterSnapshot < drawable.total) {
        throw new Error(
          `snapshot restored entity count ${entityCount.afterSnapshot} < drawable target ${drawable.total}`,
        );
      }
    } else {
      log(
        drawOnly
          ? 'snapshot skipped (draw-only shard)'
          : 'snapshot skipped (DRAW_MAP_SKIP_SNAPSHOT=1)',
      );
    }

    if (!drawOnly) {
      if (saveScreenshot) {
        fs.mkdirSync(path.dirname(paths.screenshotPath), { recursive: true });
        screenshotPath = paths.screenshotPath;
        await page.screenshot({ path: screenshotPath });
        log(`screenshot ${screenshotPath}`);
      }

      const exportStartedAt = Date.now();
      log('export Apollo map text');
      const exported = skipSnapshot
        ? await exportCreatedMapText(page, recipe.projection)
        : await exportImportedMapText(page);
      timings.exportMs = Date.now() - exportStartedAt;
      const bytes = Buffer.byteLength(exported.text, 'utf8');
      if (bytes === 0) throw new Error('exported Apollo map text is empty');
      fs.mkdirSync(path.dirname(paths.exportPath), { recursive: true });
      fs.writeFileSync(paths.exportPath, exported.text);
      exportRecord = { path: paths.exportPath, filename: exported.filename, bytes };
      log(
        `exported ${exported.filename} (${bytes} bytes) in ` +
          `${(timings.exportMs / 1000).toFixed(1)}s -> ${paths.exportPath}`,
      );
    } else {
      log('draw-only shard complete (snapshot/export skipped)');
    }
  } catch (error) {
    failure = error instanceof Error ? error : new Error(String(error));
    log(`failed: ${failure.message}`);
    throw failure;
  } finally {
    timings.totalMs = Date.now() - startedAt;
    const report: ExactMapRetraceReport = {
      map: mapName,
      passed: failure === null,
      error: failure?.message ?? null,
      generatedAt: new Date().toISOString(),
      target: {
        dir: paths.dir,
        draw: paths.drawPath,
        baseMap: paths.baseMapPath,
        targetFilename: paths.targetFilename,
      },
      mapInfo: {
        projection: recipe.projection,
        bounds: recipe.bounds,
        roads: target.roadCount,
      },
      targetCounts: target.counts,
      drawable: {
        lanes: drawable.lanes,
        polygons: drawable.polygons,
        lines: drawable.lines,
        total: drawable.total,
        degenerateLanes: drawable.degenerateLanes,
      },
      drawn: drawResult?.drawn ?? { lanes: 0, polygons: 0, lines: 0, total: 0 },
      skippedDegenerate: drawable.degenerateLanes,
      skippedUnsupported: drawResult?.skipped.unsupported ?? drawable.unsupported,
      skippedRejected: drawResult?.skipped.rejected ?? [],
      draw: drawResult,
      timings: {
        ...timings,
        msPerEntity: drawResult?.timings.msPerEntity ?? null,
        entitiesPerSecond: drawResult?.timings.entitiesPerSecond ?? null,
      },
      entityCount,
      snapshot: {
        applied: snapshotApplied,
        skipped: skipSnapshot,
        targetFilename: paths.targetFilename,
      },
      export: {
        path: exportRecord?.path ?? null,
        filename: exportRecord?.filename ?? null,
        bytes: exportRecord?.bytes ?? 0,
      },
      exportBytes: exportRecord?.bytes ?? 0,
      exportPath: exportRecord?.path ?? null,
      screenshot: screenshotPath,
      statusText,
      statusFilename,
    };
    finalReport = report;
    if (writeReport) {
      fs.mkdirSync(path.dirname(paths.reportPath), { recursive: true });
      fs.writeFileSync(paths.reportPath, `${JSON.stringify(report, null, 2)}\n`);
    }
    log(
      `${failure ? 'FAILED' : 'done'} in ${(timings.totalMs / 1000).toFixed(1)}s ` +
        `(draw ${(timings.drawMs / 1000).toFixed(1)}s, snapshot ${(timings.snapshotMs / 1000).toFixed(1)}s, ` +
        `export ${(timings.exportMs / 1000).toFixed(1)}s) exported=${exportRecord?.bytes ?? 0}B ` +
        `report=${writeReport ? paths.reportPath : 'not-written'}`,
    );
  }

  if (!finalReport) throw new Error(`exact map retrace for "${mapName}" did not produce a report`);
  return finalReport;
}
