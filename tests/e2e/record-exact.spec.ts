import fs from 'node:fs';
import path from 'node:path';
import type { Page, TestInfo } from '@playwright/test';
import { expect, test } from './fixtures/app';
import { checkExactTarget, EXACT_MAP_NAMES, runExactMapRetrace } from './helpers/exactMapRetrace';
import {
  authorScenarioFromRecipe,
  installScenarioInit,
  loadScenarioManifest,
  loadScenarioRecipe,
  type ScenarioReplayReport,
} from './helpers/scenarioReplay';

/**
 * Exact retrace recording: one WebM per map (real-UI draw + bulk entity
 * attributes + metadata form + exact export) and per scenario (author from
 * blank via real UI + exact diff checks).
 *
 * Opt-in (so regular E2E runs never record):
 *   RECORD_EXACT=1
 *   RECORD_EXACT_MAPS=all|map1,map2|none        (default when unset: all)
 *   RECORD_EXACT_SCENARIOS=all|id1,id2|none     (default when unset: all)
 *   RECORD_EXACT_OUT=<dir>                      (default .tmp/retrace-videos-raw)
 *   RECORD_EXACT_RESUME=1                       skip operations whose WebM already exists
 *
 * Output:
 *   <out>/<op>/<op>.webm
 *   <out>/<op>/<op>.json   metadata (kind/name/map/scenario/durationMs/status/export/diff/error)
 *
 * Operations are independent (distinct files, no shared mutable state) and the
 * file opts into parallel test execution so `--workers N` records concurrently.
 * Normally invoked through scripts/record-exact-videos.mjs.
 */
const RECORD_ENABLED = process.env.RECORD_EXACT === '1';
const VIDEO_OUT_ROOT = path.resolve(
  process.cwd(),
  process.env.RECORD_EXACT_OUT?.trim() || '.tmp/retrace-videos-raw',
);
const RESUME = process.env.RECORD_EXACT_RESUME === '1';
const VIDEO_WIDTH = 960;
const VIDEO_HEIGHT = 600;
const MAP_TIMEOUT_MS = 24 * 60 * 60 * 1000;
const SCENARIO_TIMEOUT_MS = 60 * 60 * 1000;

interface ExactOperation {
  name: string;
  kind: 'map' | 'scenario';
  title: string;
  mapName?: string;
  scenarioName?: string;
  timeoutMs: number;
}

class ExactRecordingSession {
  readonly startedAt = Date.now();
  readonly steps: string[] = [];
  readonly result: Record<string, unknown> = {};
  recipeSummary: Record<string, unknown> | null = null;
  exportInfo: Record<string, unknown> | null = null;
  diffInfo: Record<string, unknown> | null = null;
  errorMessage: string | null = null;

  constructor(readonly operation: ExactOperation) {}

  step(label: string): void {
    this.steps.push(label);
  }

  set(key: string, value: unknown): void {
    this.result[key] = value;
  }
}

const sessions = new WeakMap<Page, ExactRecordingSession>();

function beginRecording(page: Page, operation: ExactOperation): ExactRecordingSession {
  const session = new ExactRecordingSession(operation);
  sessions.set(page, session);
  return session;
}

let cachedScenarioNames: string[] | null = null;

function scenarioRecipeNames(): string[] {
  if (!cachedScenarioNames) {
    cachedScenarioNames = loadScenarioManifest().map((entry) => entry.name);
  }
  return cachedScenarioNames;
}

function splitTokens(raw: string | undefined): string[] | null {
  if (raw === undefined) return null;
  return raw
    .split(',')
    .map((token) => token.trim())
    .filter(Boolean);
}

function selectMapNames(raw: string | undefined): string[] {
  const tokens = splitTokens(raw);
  if (tokens === null || tokens.length === 0) return [];
  if (tokens.some((token) => token.toLowerCase() === 'none')) return [];
  if (tokens.some((token) => token.toLowerCase() === 'all')) return [...EXACT_MAP_NAMES];
  const selected: string[] = [];
  const unknown: string[] = [];
  for (const token of tokens) {
    const name = token.startsWith('map-') ? token.slice(4) : token;
    if ((EXACT_MAP_NAMES as readonly string[]).includes(name) || checkExactTarget(name).available) {
      selected.push(name);
    } else {
      unknown.push(token);
    }
  }
  if (unknown.length > 0) {
    throw new Error(`Unknown RECORD_EXACT_MAPS token(s): ${unknown.join(', ')}`);
  }
  return [...new Set(selected)];
}

function selectScenarioNames(raw: string | undefined): string[] {
  const tokens = splitTokens(raw);
  if (tokens === null || tokens.length === 0) return [];
  if (tokens.some((token) => token.toLowerCase() === 'none')) return [];
  const all = scenarioRecipeNames();
  if (tokens.some((token) => token.toLowerCase() === 'all')) return [...all];
  const known = new Set(all);
  const selected: string[] = [];
  const unknown: string[] = [];
  for (const token of tokens) {
    const name = token.startsWith('scenario-') ? token.slice(9) : token;
    if (known.has(name)) selected.push(name);
    else unknown.push(token);
  }
  if (unknown.length > 0) {
    throw new Error(
      `Unknown RECORD_EXACT_SCENARIOS token(s): ${unknown.join(', ')} (manifest has ${all.length} recipes)`,
    );
  }
  return [...new Set(selected)];
}

function buildOperations(): ExactOperation[] {
  if (!RECORD_ENABLED) return [];
  const mapsRaw = process.env.RECORD_EXACT_MAPS;
  const scenariosRaw = process.env.RECORD_EXACT_SCENARIOS;
  // If neither selection env is given, default to everything (the wrapper always
  // sets both explicitly). Setting only one env leaves the other empty.
  const bothUnset = mapsRaw === undefined && scenariosRaw === undefined;
  const maps = selectMapNames(bothUnset ? 'all' : mapsRaw);
  const scenarios = selectScenarioNames(bothUnset ? 'all' : scenariosRaw);
  const operations: ExactOperation[] = [
    ...maps.map((mapName) => ({
      name: `map-${mapName}`,
      kind: 'map' as const,
      title: `${mapName} exact retrace from blank`,
      mapName,
      timeoutMs: MAP_TIMEOUT_MS,
    })),
    ...scenarios.map((scenarioName) => ({
      name: `scenario-${scenarioName}`,
      kind: 'scenario' as const,
      title: `${scenarioName} scenario authoring from blank via real UI`,
      scenarioName,
      timeoutMs: SCENARIO_TIMEOUT_MS,
    })),
  ];
  if (operations.length === 0) {
    throw new Error(
      'No operations selected: set RECORD_EXACT_MAPS and/or RECORD_EXACT_SCENARIOS to "all" or a comma list.',
    );
  }
  return operations;
}

function collectScenarioDiffs(report: ScenarioReplayReport): Record<string, string[]> {
  const diffs: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(report as unknown as Record<string, unknown>)) {
    if (!/diff/i.test(key) || !Array.isArray(value)) continue;
    diffs[key] = value.map((entry) => (typeof entry === 'string' ? entry : JSON.stringify(entry)));
  }
  if (!diffs.semanticDiffs) diffs.semanticDiffs = [];
  if (!diffs.rawExtraDiffs) diffs.rawExtraDiffs = [];
  return diffs;
}

async function persistRecording(
  page: Page,
  state: ExactRecordingSession,
  testInfo: TestInfo,
): Promise<void> {
  const operation = state.operation;
  const dir = path.join(VIDEO_OUT_ROOT, operation.name);
  try {
    await page
      .context()
      .close()
      .catch(() => undefined);
    if (testInfo.status === 'skipped') return;
    const video = page.video();
    if (!video) {
      console.error(`[record-exact] no video track for ${operation.name}`);
      return;
    }
    fs.mkdirSync(dir, { recursive: true });
    const videoPath = path.join(dir, `${operation.name}.webm`);
    await video.saveAs(videoPath);
    const stat = fs.statSync(videoPath);
    const status = state.errorMessage
      ? 'failed'
      : testInfo.status === 'passed'
        ? 'completed'
        : (testInfo.status ?? 'completed');
    const meta = {
      name: operation.name,
      kind: operation.kind,
      title: operation.title,
      map: operation.mapName ?? null,
      scenario: operation.scenarioName ?? null,
      status,
      durationMs: Date.now() - state.startedAt,
      steps: state.steps,
      recipe: state.recipeSummary,
      export: state.exportInfo,
      diff: state.diffInfo,
      result: state.result,
      error: state.errorMessage,
      video: {
        file: `${operation.name}/${operation.name}.webm`,
        bytes: stat.size,
        width: VIDEO_WIDTH,
        height: VIDEO_HEIGHT,
        contentType: 'video/webm',
      },
      recordedAt: new Date(state.startedAt).toISOString(),
      baseURL: process.env.PLAYWRIGHT_BASE_URL ?? null,
    };
    fs.writeFileSync(
      path.join(dir, `${operation.name}.json`),
      `${JSON.stringify(meta, null, 2)}\n`,
    );
  } catch (error) {
    console.error(`[record-exact] failed to persist video for ${operation.name}:`, error);
  }
}

const recordedTest = test.extend<{ exactVideoRecorder: boolean }>({
  exactVideoRecorder: [
    async ({ page, ams }, use, testInfo) => {
      void ams;
      try {
        await use(true);
      } finally {
        const state = sessions.get(page);
        if (state) await persistRecording(page, state, testInfo);
      }
    },
    { auto: true },
  ],
});

recordedTest.describe.configure({ mode: 'parallel' });

recordedTest.use({
  video: { mode: 'on', size: { width: VIDEO_WIDTH, height: VIDEO_HEIGHT } },
});

recordedTest.skip(
  !RECORD_ENABLED,
  'Set RECORD_EXACT=1 (or run node scripts/record-exact-videos.mjs) to record exact retrace videos.',
);

const selectedOperations = buildOperations();

if (selectedOperations.length === 0) {
  recordedTest('record-exact: disabled', async () => {
    void 0;
  });
} else {
  for (const operation of selectedOperations) {
    const webmPath = path.join(VIDEO_OUT_ROOT, operation.name, `${operation.name}.webm`);
    if (RESUME && fs.existsSync(webmPath)) {
      recordedTest.skip(
        `${operation.name}: ${operation.title} (resume: video exists)`,
        async () => {
          void 0;
        },
      );
      continue;
    }

    recordedTest(`${operation.name}: ${operation.title}`, async ({ ams, page }, testInfo) => {
      void ams;
      testInfo.setTimeout(operation.timeoutMs);
      const rec = beginRecording(page, operation);
      try {
        if (operation.kind === 'map') {
          const mapName = operation.mapName!;
          const availability = checkExactTarget(mapName);
          if (!availability.available) {
            recordedTest.skip(true, availability.message);
            return;
          }
          rec.step('prepare recording view (collapse sidebar)');
          const report = await runExactMapRetrace(page, mapName, {
            saveScreenshot: false,
            onProgress: (message) => rec.step(message),
          });
          rec.recipeSummary = {
            lanes: report.targetCounts.lane ?? report.drawable.lanes,
            drawableLanes: report.drawable.lanes,
            degenerateLanes: report.drawable.degenerateLanes,
            roads: report.mapInfo.roads,
            polygons: report.drawable.polygons,
            lines: report.drawable.lines,
            projection: report.mapInfo.projection,
            counts: report.targetCounts,
          };
          rec.exportInfo = report.export;
          rec.diffInfo = null;
          Object.assign(rec.result, {
            passed: report.passed,
            drawn: report.drawn,
            drawable: report.drawable,
            targetCounts: report.targetCounts,
            degenerateLanes: report.drawable.degenerateLanes,
            skippedDegenerate: report.skippedDegenerate,
            fallbacks: report.fallbacks.length,
            retried: report.retried.length,
            skippedUnsupported: report.skippedUnsupported.length,
            skippedRejected: report.skippedRejected,
            timings: report.timings,
            entityCount: report.entityCount,
            statusText: report.statusText,
            statusFilename: report.statusFilename,
            screenshot: report.screenshot,
            exportPath: report.exportPath,
            exportBytes: report.exportBytes,
          });
          rec.step(
            `exact export saved: ${report.exportPath ?? 'none'} (${report.exportBytes} bytes)`,
          );
          rec.step(
            `verified: drawn=${report.drawn.total}/${report.expectedEntities}, ` +
              `entities=${report.entityCount.afterDraw}, fallbacks=${report.fallbacks.length}`,
          );
          expect(report.passed).toBe(true);
        } else {
          const scenarioName = operation.scenarioName!;
          const recipe = loadScenarioRecipe(scenarioName);
          rec.step('install blank scenario init');
          await installScenarioInit(page);
          rec.step('prepare recording view (collapse sidebar)');
          rec.step(
            `author scenario from blank via real UI (${recipe.format}, custom PROJ ${recipe.projection})`,
          );
          const report = await authorScenarioFromRecipe(page, recipe, {
            saveExported: true,
            saveScreenshot: false,
          });
          rec.recipeSummary = {
            format: recipe.format,
            map: recipe.map.name ?? recipe.map.declared,
            projection: recipe.projection,
            obstacles: recipe.obstacles.length,
            trafficLights: recipe.trafficLights.length,
            events: recipe.obstacles.reduce((sum, obstacle) => sum + obstacle.events.length, 0),
            trajectoryVertices: recipe.obstacles.reduce(
              (sum, obstacle) => sum + obstacle.trajectory.length,
              0,
            ),
            waypoints: recipe.ego.waypoints.length,
            counts: recipe.counts,
          };
          const diffs = collectScenarioDiffs(report);
          const diffCount = Object.values(diffs).reduce((sum, list) => sum + list.length, 0);
          const exportInfo = {
            filename: report.exported.filename,
            bytes: report.exported.size,
          };
          const placementErrors = report.placementErrors.length;
          const maxPlacementError = Math.max(
            0,
            ...report.placementErrors.map((entry) => entry.errorMeters),
          );
          rec.exportInfo = exportInfo;
          rec.diffInfo = {
            counts: Object.fromEntries(
              Object.entries(diffs).map(([key, list]) => [key, list.length]),
            ),
            details: diffs,
          };
          rec.step(
            `export scenario JSON (${exportInfo.filename}, ${exportInfo.bytes} bytes); ` +
              `diffs=${diffCount}`,
          );
          rec.step(
            `verify semantics (${Object.entries(diffs)
              .map(([key, list]) => `${key}=${list.length}`)
              .join(', ')})`,
          );
          Object.assign(rec.result, {
            counts: report.counts,
            timings: report.timings,
            placementErrors,
            maxPlacementErrorMeters: maxPlacementError,
            exported: exportInfo,
          });
          for (const [key, list] of Object.entries(diffs)) {
            expect(list, `expected no ${key}`).toEqual([]);
          }
        }
        await page.waitForTimeout(300);
      } catch (error) {
        rec.errorMessage = error instanceof Error ? error.message : String(error);
        throw error;
      }
    });
  }
}
