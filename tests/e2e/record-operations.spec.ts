import fs from 'node:fs';
import path from 'node:path';
import type { Page, TestInfo } from '@playwright/test';
import { expect, test } from './fixtures/app';
import {
  drawLaneFromRecipe,
  drawPolygonFromRecipe,
  drawRecipeGeometry,
  drawableLaneCount,
  exportMapText,
  fitRecipe,
  installBlankDrawInit,
  loadMapRecipe,
  openBlankWorkspace,
  reimportApolloText,
  type MapDrawRecipe,
} from './helpers/blankMapDraw';
import {
  authorScenarioFromRecipe,
  installScenarioInit,
  loadScenarioManifest,
  loadScenarioRecipe,
  type ScenarioDrawRecipe,
} from './helpers/scenarioReplay';

/**
 * Record one WebM video per retrace operation (map retrace / scenario authoring / short clip).
 *
 * Normally invoked through scripts/record-retrace-videos.mjs, which sets RECORD_VIDEOS=1,
 * RECORD_VIDEO_NAMES (or RECORD_VIDEO_ALL=1), RECORD_VIDEO_OUT and PLAYWRIGHT_BASE_URL.
 * The spec is opt-in so the regular `pnpm test:e2e` run never records video:
 *
 *   RECORD_VIDEOS=1 RECORD_VIDEO_NAMES=map-demo \
 *     PLAYWRIGHT_BASE_URL=http://127.0.0.1:4400 \
 *     pnpm exec playwright test tests/e2e/record-operations.spec.ts --project=chromium
 *
 * Output:
 *   <RECORD_VIDEO_OUT>/<name>/<name>.webm   (default .tmp/retrace-videos)
 *   <RECORD_VIDEO_OUT>/<name>/<name>.json   per-operation metadata (merged into manifest.json)
 *
 * Environment switches:
 *   RECORD_VIDEOS=1               enable recording (required)
 *   RECORD_VIDEO_NAMES=a,b        comma-separated operation names, recipe names, or groups
 *                                 (maps / scenarios / clips / all); default = representative set
 *   RECORD_VIDEO_ALL=1            full mode: all 16 maps + all 380 scenarios + clips
 *   RECORD_VIDEO_NO_CLIPS=1       drop the short operation clips from default / all selection
 *   RECORD_VIDEO_OUT=<dir>        output root (default .tmp/retrace-videos)
 *   RECORD_VIDEO_PACE_MS=<n>      pacing between short-clip actions (default 400)
 */
const RECORD_ENABLED = process.env.RECORD_VIDEOS === '1';
const VIDEO_OUT_ROOT = path.resolve(
  process.cwd(),
  process.env.RECORD_VIDEO_OUT?.trim() || '.tmp/retrace-videos',
);
const CLIP_PACE_MS = Number(process.env.RECORD_VIDEO_PACE_MS ?? 400);

const CLASSIC_SCENARIO = '665f4cd8d151dbe34bb51fc9__643e932deebb29325678d3ca';
const SIMPLE_OPENSCENARIO = '66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221';
const COMPLEX_OPENSCENARIO = '66c44a177f5c5f42a774527a__66bf11487e05ad0018901885';

/** Same order as tests/e2e/draw-map-all-from-blank.spec.ts. */
const ALL_MAP_NAMES = [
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

const REPRESENTATIVE_MAP_NAMES = [
  'demo',
  'Straight_Road_V1.0',
  'ParkingLot_V1.0',
  'Curve_Road_V1.0',
  'Junction_V1.0',
] as const;

const REPRESENTATIVE_SCENARIO_NAMES = [
  CLASSIC_SCENARIO,
  SIMPLE_OPENSCENARIO,
  COMPLEX_OPENSCENARIO,
] as const;

interface Operation {
  name: string;
  kind: 'map' | 'scenario' | 'clip';
  title: string;
  mapName?: string;
  scenarioName?: string;
  timeoutMs: number;
  run: (page: Page, rec: RecordingSession) => Promise<void>;
}

class RecordingSession {
  readonly startedAt = Date.now();
  readonly steps: string[] = [];
  readonly result: Record<string, unknown> = {};
  recipeCounts: Record<string, unknown> | null = null;
  errorMessage: string | null = null;

  constructor(readonly operation: Operation) {}

  step(label: string): void {
    this.steps.push(label);
  }

  set(key: string, value: unknown): void {
    this.result[key] = value;
  }
}

const recordingStates = new WeakMap<Page, RecordingSession>();

function beginRecording(page: Page, operation: Operation): RecordingSession {
  const session = new RecordingSession(operation);
  recordingStates.set(page, session);
  return session;
}

function assertMapName(name: string): asserts name is (typeof ALL_MAP_NAMES)[number] {
  if (!(ALL_MAP_NAMES as readonly string[]).includes(name)) {
    throw new Error(`Unknown map "${name}"`);
  }
}

function mapTimeoutMs(mapName: string): number {
  switch (mapName) {
    case 'demo':
      return 180_000;
    case 'Straight_Road_V1.0':
      return 300_000;
    case 'ParkingLot_V1.0':
      return 420_000;
    case 'Curve_Road_V1.0':
      return 600_000;
    case 'Junction_V1.0':
      return 2_400_000;
    default:
      return 12 * 60 * 60 * 1000;
  }
}

function scenarioTimeoutMs(scenarioName: string): number {
  switch (scenarioName) {
    case CLASSIC_SCENARIO:
      return 300_000;
    case SIMPLE_OPENSCENARIO:
      return 240_000;
    case COMPLEX_OPENSCENARIO:
      return 300_000;
    default:
      return 600_000;
  }
}

let cachedScenarioNames: string[] | null = null;

function scenarioRecipeNames(): string[] {
  if (!cachedScenarioNames) {
    cachedScenarioNames = loadScenarioManifest().map((entry) => entry.name);
  }
  return cachedScenarioNames;
}

function mapRecipeSummary(recipe: MapDrawRecipe): Record<string, unknown> {
  return {
    lanes: recipe.lanes.length,
    drawableLanes: drawableLaneCount(recipe),
    roads: recipe.roads.length,
    polygons: recipe.polygons.length,
    lines: recipe.lines.length,
    projection: recipe.projection,
    counts: recipe.counts,
  };
}

function scenarioRecipeSummary(
  recipe: ScenarioDrawRecipe,
  sourceRecipe?: ScenarioDrawRecipe,
): Record<string, unknown> {
  const eventCount = recipe.obstacles.reduce((sum, obstacle) => sum + obstacle.events.length, 0);
  const trajectoryVertices = recipe.obstacles.reduce(
    (sum, obstacle) => sum + obstacle.trajectory.length,
    0,
  );
  const summary: Record<string, unknown> = {
    format: recipe.format,
    map: recipe.map.name ?? recipe.map.declared,
    projection: recipe.projection,
    obstacles: recipe.obstacles.length,
    trafficLights: recipe.trafficLights.length,
    events: eventCount,
    trajectoryVertices,
    waypoints: recipe.ego.waypoints.length,
    counts: recipe.counts,
  };
  if (sourceRecipe) {
    summary.trimmedFrom = {
      obstacles: sourceRecipe.obstacles.length,
      trafficLights: sourceRecipe.trafficLights.length,
      events: sourceRecipe.obstacles.reduce((sum, obstacle) => sum + obstacle.events.length, 0),
    };
  }
  return summary;
}

async function pause(page: Page, ms = CLIP_PACE_MS): Promise<void> {
  if (ms > 0) await page.waitForTimeout(ms);
}

// ─── map retrace ──────────────────────────────────────────────────────────

async function runMapRetrace(page: Page, rec: RecordingSession, mapName: string): Promise<void> {
  const recipe = loadMapRecipe(mapName);
  const drawableLanes = drawableLaneCount(recipe);
  const expectedEntityCount = drawableLanes + recipe.polygons.length + recipe.lines.length;
  rec.recipeCounts = mapRecipeSummary(recipe);

  await installBlankDrawInit(page);
  rec.step('install blank-workspace init (snap/grid off)');
  await openBlankWorkspace(page);
  rec.step('open blank Drawing workspace');
  await fitRecipe(page, recipe);
  rec.step(`fit recipe bounds (${recipe.name})`);

  const geometryTotals: Record<string, number> = {
    lane: recipe.lanes.length,
    polygon: recipe.polygons.length,
    line: recipe.lines.length,
  };
  const drawnByType: Record<string, number> = {};
  const drawStartedAt = Date.now();
  await drawRecipeGeometry(page, recipe, {
    onProgress: (stepName) => {
      const drawn = (drawnByType[stepName] ?? 0) + 1;
      drawnByType[stepName] = drawn;
      const typeTotal = geometryTotals[stepName] ?? drawn;
      const milestoneEvery = typeTotal <= 12 ? 1 : Math.ceil(typeTotal / 12);
      if (drawn === 1 || drawn === typeTotal || drawn % milestoneEvery === 0) {
        rec.step(`draw ${stepName} ${drawn}/${typeTotal}`);
      }
    },
  });
  rec.set('drawMs', Date.now() - drawStartedAt);

  await expect
    .poll(async () => Number((await page.getByTestId('status-entity-count').textContent()) ?? 0), {
      timeout: 60_000,
    })
    .toBeGreaterThanOrEqual(expectedEntityCount);
  const entityCount = Number((await page.getByTestId('status-entity-count').textContent()) ?? 0);
  rec.step(`verify status entity count (${entityCount} ≥ ${expectedEntityCount})`);
  rec.set('entityCount', entityCount);

  const exported = await exportMapText(page, recipe.projection);
  rec.step(`export Apollo map text (${exported.filename}, ${exported.size} bytes)`);
  expect(exported.filename).toMatch(/^apollo-map-\d{14}\.txt$/);
  expect(exported.text).toContain('lane');
  rec.set('exported', { filename: exported.filename, bytes: exported.size });

  const status = await reimportApolloText(page, `${recipe.name}-retraced.txt`, exported.text);
  const compactStatus = status.replace(/\s+/g, ' ').trim();
  rec.step(`reimport exported map text (${compactStatus})`);
  rec.set('reimportStatus', compactStatus);
  expect(status).toContain(`lane=${drawableLanes}`);
  expect(status).toContain('road=0');
}

// ─── scenario authoring ───────────────────────────────────────────────────

function trimScenarioRecipe(
  recipe: ScenarioDrawRecipe,
  keep: { obstacles?: number; trafficLights?: number },
): ScenarioDrawRecipe {
  const obstacles =
    keep.obstacles === undefined ? recipe.obstacles : recipe.obstacles.slice(0, keep.obstacles);
  const trafficLights =
    keep.trafficLights === undefined
      ? recipe.trafficLights
      : recipe.trafficLights.slice(0, keep.trafficLights);
  const events = obstacles.reduce((sum, obstacle) => sum + obstacle.events.length, 0);
  const trajectoryVertices = obstacles.reduce(
    (sum, obstacle) => sum + obstacle.trajectory.length,
    0,
  );
  return {
    ...recipe,
    obstacles,
    trafficLights,
    counts: {
      ...recipe.counts,
      obstacles: obstacles.length,
      trafficLights: trafficLights.length,
      events,
      trajectoryVertices,
    },
  };
}

async function runScenarioAuthoring(
  page: Page,
  rec: RecordingSession,
  scenarioName: string,
  transform?: (recipe: ScenarioDrawRecipe) => ScenarioDrawRecipe,
): Promise<void> {
  const sourceRecipe = loadScenarioRecipe(scenarioName);
  const recipe = transform ? transform(sourceRecipe) : sourceRecipe;
  const eventCount = recipe.obstacles.reduce((sum, obstacle) => sum + obstacle.events.length, 0);
  const trajectoryVertices = recipe.obstacles.reduce(
    (sum, obstacle) => sum + obstacle.trajectory.length,
    0,
  );
  rec.recipeCounts = scenarioRecipeSummary(recipe, transform ? sourceRecipe : undefined);

  await installScenarioInit(page);
  rec.step('install blank-workspace init (snap/grid off)');
  rec.step(
    `open blank Drawing workspace + File → New Scenario (${recipe.format}, custom PROJ ${recipe.projection})`,
  );
  const egoParts = ['start', 'end'];
  if (recipe.ego.waypoints.length > 0) egoParts.push(`${recipe.ego.waypoints.length} waypoint(s)`);
  if (recipe.ego.parkingPoint) egoParts.push('parking point');
  rec.step(`author ego (${egoParts.join(', ')})`);
  const trajectoryNote =
    trajectoryVertices > 0 ? ` (trajectories: ${trajectoryVertices} vertex/vertices)` : '';
  const eventNote = eventCount > 0 ? `, ${eventCount} dynamic event(s)` : '';
  rec.step(
    `place ${recipe.obstacles.length} obstacle(s) on canvas + Inspector${trajectoryNote}${eventNote}`,
  );
  if (recipe.trafficLights.length > 0) {
    rec.step(`place ${recipe.trafficLights.length} traffic light(s) + phase groups`);
  }
  rec.step('patch metadata + raw-only extras via scenario JSON editor');

  const report = await authorScenarioFromRecipe(page, recipe, {
    saveExported: false,
    saveScreenshot: false,
  });

  rec.step(`export scenario JSON (${report.exported.filename}, ${report.exported.size} bytes)`);
  rec.step(
    `verify semantics (${report.semanticDiffs.length} semantic diff(s), ${report.rawExtraDiffs.length} raw-extra diff(s))`,
  );
  const maxPlacementError = Math.max(
    0,
    ...report.placementErrors.map((entry) => entry.errorMeters),
  );
  Object.assign(rec.result, {
    counts: report.counts,
    timings: report.timings,
    placementErrors: report.placementErrors.length,
    maxPlacementErrorMeters: maxPlacementError,
    exported: { filename: report.exported.filename, bytes: report.exported.size },
    semanticDiffs: report.semanticDiffs,
    rawExtraDiffs: report.rawExtraDiffs,
  });
  expect(report.semanticDiffs).toEqual([]);
  expect(report.rawExtraDiffs).toEqual([]);
}

// ─── short operation clips ────────────────────────────────────────────────

async function clipDrawLane(page: Page, rec: RecordingSession): Promise<void> {
  const recipe = loadMapRecipe('demo');
  const lane = recipe.lanes.find((entry) => !entry.degenerate && entry.points.length >= 2);
  if (!lane) throw new Error('demo recipe has no drawable lane');
  rec.recipeCounts = {
    map: 'demo',
    ...mapRecipeSummary(recipe),
    preview: { lanePoints: lane.points.length, widthMeters: lane.widthMeters },
  };

  await installBlankDrawInit(page);
  rec.step('install blank-workspace init (snap/grid off)');
  await openBlankWorkspace(page);
  rec.step('open blank Drawing workspace');
  await pause(page);
  await fitRecipe(page, recipe);
  rec.step('fit demo recipe bounds');
  await pause(page);
  await drawLaneFromRecipe(page, lane, 0);
  rec.step(
    `select Lane tool (oneWay, width ${lane.widthMeters.toFixed(2)} m) + draw Bezier lane (${lane.points.length} anchors)`,
  );
  await pause(page, CLIP_PACE_MS * 2);
  const entityCount = Number((await page.getByTestId('status-entity-count').textContent()) ?? 0);
  expect(entityCount).toBeGreaterThanOrEqual(1);
  rec.step(`verify entity count (${entityCount})`);
  Object.assign(rec.result, { entityCount });
}

async function clipDrawPolygon(page: Page, rec: RecordingSession): Promise<void> {
  const recipe = loadMapRecipe('ParkingLot_V1.0');
  const polygon = recipe.polygons.find((entry) => entry.points.length >= 3);
  if (!polygon) throw new Error('ParkingLot_V1.0 recipe has no drawable polygon');
  rec.recipeCounts = {
    map: 'ParkingLot_V1.0',
    ...mapRecipeSummary(recipe),
    preview: { element: polygon.element, points: polygon.points.length },
  };

  await installBlankDrawInit(page);
  rec.step('install blank-workspace init (snap/grid off)');
  await openBlankWorkspace(page);
  rec.step('open blank Drawing workspace');
  await pause(page);
  await fitRecipe(page, recipe);
  rec.step('fit ParkingLot_V1.0 recipe bounds');
  await pause(page);
  await drawPolygonFromRecipe(page, polygon, 0);
  rec.step(
    `select ${polygon.element} polygon tool + click ${polygon.points.length} vertices + Enter`,
  );
  await pause(page, CLIP_PACE_MS * 2);
  const entityCount = Number((await page.getByTestId('status-entity-count').textContent()) ?? 0);
  expect(entityCount).toBeGreaterThanOrEqual(1);
  rec.step(`verify entity count (${entityCount})`);
  Object.assign(rec.result, { entityCount });
}

async function clipPlaceObstacle(page: Page, rec: RecordingSession): Promise<void> {
  await runScenarioAuthoring(page, rec, SIMPLE_OPENSCENARIO, (recipe) =>
    trimScenarioRecipe(recipe, { obstacles: 1 }),
  );
}

async function clipEditEvent(page: Page, rec: RecordingSession): Promise<void> {
  await runScenarioAuthoring(page, rec, COMPLEX_OPENSCENARIO, (recipe) =>
    trimScenarioRecipe(recipe, { trafficLights: 1 }),
  );
}

async function clipExportReimport(page: Page, rec: RecordingSession): Promise<void> {
  const recipe = loadMapRecipe('demo');
  const lane = recipe.lanes.find((entry) => !entry.degenerate && entry.points.length >= 2);
  if (!lane) throw new Error('demo recipe has no drawable lane');
  rec.recipeCounts = { map: 'demo', ...mapRecipeSummary(recipe) };

  await installBlankDrawInit(page);
  rec.step('install blank-workspace init (snap/grid off)');
  await openBlankWorkspace(page);
  rec.step('open blank Drawing workspace');
  await pause(page);
  await fitRecipe(page, recipe);
  rec.step('fit demo recipe bounds');
  await pause(page);
  await drawLaneFromRecipe(page, lane, 0);
  rec.step('draw one lane from the demo recipe');
  await pause(page);

  const exported = await exportMapText(page, recipe.projection);
  rec.step(
    `export Apollo map text via File → Export (${exported.filename}, ${exported.size} bytes)`,
  );
  expect(exported.filename).toMatch(/^apollo-map-\d{14}\.txt$/);
  expect(exported.text).toContain('lane');
  await pause(page);

  const status = await reimportApolloText(page, 'demo-clip-retraced.txt', exported.text);
  const compactStatus = status.replace(/\s+/g, ' ').trim();
  rec.step(`reimport exported text via File → Import (${compactStatus})`);
  expect(status).toContain('lane=1');
  expect(status).toContain('road=0');
  Object.assign(rec.result, {
    exported: { filename: exported.filename, bytes: exported.size },
    reimportStatus: compactStatus,
  });
}

// ─── operation registry ───────────────────────────────────────────────────

function makeMapOperation(mapName: string): Operation {
  assertMapName(mapName);
  return {
    name: `map-${mapName}`,
    kind: 'map',
    title: `${mapName} retrace from blank`,
    mapName,
    timeoutMs: mapTimeoutMs(mapName),
    run: (page, rec) => runMapRetrace(page, rec, mapName),
  };
}

function makeScenarioOperation(scenarioName: string): Operation {
  return {
    name: `scenario-${scenarioName}`,
    kind: 'scenario',
    title: `${scenarioName} author from blank via real UI`,
    scenarioName,
    timeoutMs: scenarioTimeoutMs(scenarioName),
    run: (page, rec) => runScenarioAuthoring(page, rec, scenarioName),
  };
}

function makeClipOperations(): Operation[] {
  return [
    {
      name: 'clip-draw-lane',
      kind: 'clip',
      title: 'short clip: draw one lane (demo recipe)',
      mapName: 'demo',
      timeoutMs: 120_000,
      run: clipDrawLane,
    },
    {
      name: 'clip-draw-polygon',
      kind: 'clip',
      title: 'short clip: draw one polygon (ParkingLot_V1.0 recipe)',
      mapName: 'ParkingLot_V1.0',
      timeoutMs: 120_000,
      run: clipDrawPolygon,
    },
    {
      name: 'clip-place-obstacle',
      kind: 'clip',
      title: 'short clip: place one obstacle (trimmed simple OpenSCENARIO)',
      scenarioName: SIMPLE_OPENSCENARIO,
      timeoutMs: 240_000,
      run: clipPlaceObstacle,
    },
    {
      name: 'clip-edit-event',
      kind: 'clip',
      title: 'short clip: edit a trajectory event + light (trimmed complex OpenSCENARIO)',
      scenarioName: COMPLEX_OPENSCENARIO,
      timeoutMs: 300_000,
      run: clipEditEvent,
    },
    {
      name: 'clip-export-reimport',
      kind: 'clip',
      title: 'short clip: export and re-import the drawn map',
      mapName: 'demo',
      timeoutMs: 180_000,
      run: clipExportReimport,
    },
  ];
}

function selectOperations(): Operation[] {
  const clips = makeClipOperations();
  const mapOps = ALL_MAP_NAMES.map(makeMapOperation);
  const representative: Operation[] = [
    ...REPRESENTATIVE_MAP_NAMES.map(makeMapOperation),
    ...REPRESENTATIVE_SCENARIO_NAMES.map(makeScenarioOperation),
    ...clips,
  ];
  if (!RECORD_ENABLED) return representative;

  const noClips = process.env.RECORD_VIDEO_NO_CLIPS === '1';
  if (process.env.RECORD_VIDEO_ALL === '1') {
    const scenarioOps = scenarioRecipeNames().map(makeScenarioOperation);
    return [...mapOps, ...scenarioOps, ...(noClips ? [] : clips)];
  }

  const tokens = (process.env.RECORD_VIDEO_NAMES ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  if (tokens.length === 0) {
    return noClips
      ? representative.filter((operation) => operation.kind !== 'clip')
      : representative;
  }

  const selected = new Map<string, Operation>();
  const unknown: string[] = [];
  const add = (operation: Operation): void => {
    selected.set(operation.name, operation);
  };
  const clipByName = new Map(clips.map((operation) => [operation.name, operation]));

  for (const token of tokens) {
    if (token === 'all') {
      mapOps.forEach(add);
      scenarioRecipeNames().map(makeScenarioOperation).forEach(add);
      clips.forEach(add);
    } else if (token === 'maps') {
      mapOps.forEach(add);
    } else if (token === 'scenarios') {
      scenarioRecipeNames().map(makeScenarioOperation).forEach(add);
    } else if (token === 'clips') {
      clips.forEach(add);
    } else if (clipByName.has(token)) {
      add(clipByName.get(token)!);
    } else if ((ALL_MAP_NAMES as readonly string[]).includes(token)) {
      add(makeMapOperation(token));
    } else if (
      token.startsWith('map-') &&
      (ALL_MAP_NAMES as readonly string[]).includes(token.slice(4))
    ) {
      add(makeMapOperation(token.slice(4)));
    } else if (scenarioRecipeNames().includes(token)) {
      add(makeScenarioOperation(token));
    } else if (token.startsWith('scenario-') && scenarioRecipeNames().includes(token.slice(9))) {
      add(makeScenarioOperation(token.slice(9)));
    } else {
      unknown.push(token);
    }
  }
  if (unknown.length > 0) {
    throw new Error(
      `Unknown RECORD_VIDEO_NAMES token(s): ${unknown.join(', ')}. ` +
        'Use map-<map>, scenario-<recipe>, clip-*, or maps/scenarios/clips/all.',
    );
  }
  return [...selected.values()];
}

// ─── video fixture ────────────────────────────────────────────────────────

async function persistRecording(
  page: Page,
  state: RecordingSession,
  testInfo: TestInfo,
): Promise<void> {
  const operation = state.operation;
  const dir = path.join(VIDEO_OUT_ROOT, operation.name);
  fs.mkdirSync(dir, { recursive: true });
  try {
    const context = page.context();
    await context.close().catch(() => {});
    const video = page.video();
    if (!video) {
      console.error(`[record-operations] no video track for ${operation.name}`);
      return;
    }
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
      format: (state.recipeCounts?.format as string | undefined) ?? null,
      status,
      durationMs: Date.now() - state.startedAt,
      steps: state.steps,
      recipe: state.recipeCounts,
      result: state.result,
      error: state.errorMessage,
      video: {
        file: `${operation.name}/${operation.name}.webm`,
        bytes: stat.size,
        width: 1280,
        height: 800,
        contentType: 'video/webm',
      },
      recordedAt: new Date(state.startedAt).toISOString(),
      baseURL: process.env.PLAYWRIGHT_BASE_URL ?? null,
    };
    fs.writeFileSync(path.join(dir, `${operation.name}.json`), JSON.stringify(meta, null, 2));
  } catch (error) {
    console.error(`[record-operations] failed to persist video for ${operation.name}:`, error);
  }
}

const recordedTest = test.extend<{ videoRecorder: boolean }>({
  videoRecorder: [
    async ({ page, ams }, use, testInfo) => {
      void ams;
      try {
        await use(true);
      } finally {
        const state = recordingStates.get(page);
        if (state) await persistRecording(page, state, testInfo);
      }
    },
    { auto: true },
  ],
});

recordedTest.use({
  video: { mode: 'on', size: { width: 1280, height: 800 } },
});

recordedTest.skip(
  !RECORD_ENABLED,
  'Set RECORD_VIDEOS=1 (or run node scripts/record-retrace-videos.mjs) to record operation videos.',
);

const selectedOperations = selectOperations();

for (const operation of selectedOperations) {
  recordedTest(`${operation.name}: ${operation.title}`, async ({ ams, page }, testInfo) => {
    void ams;
    testInfo.setTimeout(operation.timeoutMs);
    const rec = beginRecording(page, operation);
    try {
      await operation.run(page, rec);
      await page.waitForTimeout(400);
    } catch (error) {
      rec.errorMessage = error instanceof Error ? error.message : String(error);
      throw error;
    }
  });
}
