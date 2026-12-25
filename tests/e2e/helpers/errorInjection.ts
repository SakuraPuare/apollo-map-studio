import fs from 'node:fs';
import path from 'node:path';
import { expect, type Locator, type Page } from '@playwright/test';
// Playwright transpiles tests without the app's `@` alias; relative src imports are required here.
// eslint-disable-next-line no-restricted-imports
import { makeProjection } from '../../../src/io/proto/projection';
import {
  exportMapText,
  fitRecipe,
  openBlankWorkspace,
  openLayersPanel,
  projectRecipePoint,
  reimportApolloText,
  toClickablePoints,
  type ExportedMapText,
  type LngLatTuple,
  type MapDrawRecipe,
  type RecipeLane,
  type RecipeLine,
  type RecipePolygon,
  type ScreenPoint,
} from './blankMapDraw';
import {
  diffScenarioRawExtras,
  diffScenarioSemantics,
  exportScenarioDocument,
  fitScenarioBounds,
  openBlankScenarioWorkspace,
  type ExportedScenario,
  type ScenarioDrawRecipe,
  type ScenarioRecipeObstacle,
} from './scenarioReplay';

// ─── error catalog & recorder ─────────────────────────────────────────────

export type ErrorDomain = 'map' | 'scenario';

export type ErrorCategory =
  | 'wrong-tool'
  | 'wrong-kind'
  | 'misclick-offset'
  | 'double-click'
  | 'click-outside'
  | 'panel-edge'
  | 'wrong-option'
  | 'wrong-value'
  | 'delete-undo'
  | 'wrong-topology'
  | 'cancel-dialog'
  | 'wrong-event';

export type RecoveryMethod =
  'undo' | 'escape' | 'delete-redraw' | 'inspector-fix' | 'rerun-tool' | 'delete' | 'none';

export type DetectionChannel = 'visual' | 'status' | 'inspector' | 'export';

export interface InjectedErrorRecord {
  id: string;
  domain: ErrorDomain;
  suite: string;
  stage: string;
  operation: string;
  category: ErrorCategory;
  description: string;
  injection: string;
  observedEffect: string;
  detectedBy: DetectionChannel;
  recoveryMethod: RecoveryMethod;
  recoveryAttempts: number;
  undoDepth: number;
  recoveryMs: number;
  recovered: boolean;
  verificationDetail: string;
  silentFailure: boolean;
  uiFeedback: string;
  uxGap?: string;
}

export interface ErrorCaseSpec<T> {
  id: string;
  domain: ErrorDomain;
  stage: string;
  operation: string;
  category: ErrorCategory;
  description: string;
  injection: string;
  inject: () => Promise<T>;
  observe: (observed: T) => Promise<string> | string;
  recover: (
    observed: T,
  ) => Promise<{ method: RecoveryMethod; undoDepth: number; attempts?: number }>;
  verify: () => Promise<boolean | { ok: boolean; detail?: string }>;
  detectedBy?: DetectionChannel;
  uxGap?: string;
  /** Force silent/non-silent instead of deriving from status-notice presence. */
  silent?: boolean;
}

export interface ErrorSuiteResult {
  suite: string;
  domain: ErrorDomain;
  target: string;
  /** Intended entity count in the completed slice (for errors-per-entity). */
  entities: number;
  /** Intended operations in the flow (for errors-per-operation). */
  operations: number;
  errors: InjectedErrorRecord[];
  finalVerification: {
    ok: boolean;
    details: string[];
    metrics: Record<string, number | string | boolean>;
  };
  durationMs: number;
}

export interface SuiteSummary {
  suite: string;
  domain: ErrorDomain;
  target: string;
  entities: number;
  operations: number;
  errors: number;
  recovered: number;
  recoverySuccessRate: number;
  errorsPerEntity: number;
  errorsPerOperation: number;
  meanRecoveryMs: number;
  maxRecoveryMs: number;
  maxUndoDepth: number;
  silentFailures: number;
  finalVerificationOk: boolean;
}

export interface ErrorFrequencySummary {
  totalErrors: number;
  recovered: number;
  recoverySuccessRate: number;
  silentFailures: number;
  silentFailureRate: number;
  totalUndoDepth: number;
  maxUndoDepth: number;
  meanRecoveryMs: number;
  medianRecoveryMs: number;
  byCategory: Record<string, { errors: number; recovered: number }>;
  byMethod: Record<string, number>;
  byStage: Record<string, { errors: number; recovered: number }>;
  byOperation: Record<string, { errors: number; recovered: number }>;
  undoDepthHistogram: Record<string, number>;
  bySuite: SuiteSummary[];
  allFinalVerificationsOk: boolean;
}

export const ERROR_REPORT_DIR = path.resolve(process.cwd(), '.tmp/error-frequency');
export const ERROR_REPORT_JSON = path.join(ERROR_REPORT_DIR, 'results.json');

function round(value: number, digits = 4): number {
  return Number(value.toFixed(digits));
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1]! + sorted[mid]!) / 2 : sorted[mid]!;
}

/** Read error/notice pills currently shown in the status bar (base build has none). */
export async function readUiNotices(page: Page): Promise<string> {
  const notices: string[] = [];
  for (const testId of ['status-notice', 'status-last-error']) {
    const locator = page.getByTestId(testId);
    const count = await locator.count().catch(() => 0);
    if (count === 0) continue;
    const text = (
      (await locator
        .first()
        .textContent()
        .catch(() => null)) ?? ''
    ).trim();
    if (text) notices.push(`${testId}: ${text}`);
  }
  return notices.join(' | ');
}

/** Human-like undo shortcut (Control+Z is bound on all platforms in this app). */
export async function pressUndo(page: Page, times = 1): Promise<void> {
  for (let index = 0; index < times; index += 1) {
    await page.keyboard.press('Control+Z');
    await page.waitForTimeout(70);
  }
}

export async function pressRedo(page: Page, times = 1): Promise<void> {
  for (let index = 0; index < times; index += 1) {
    await page.keyboard.press('Control+Shift+Z');
    await page.waitForTimeout(70);
  }
}

export class ErrorInjectionRecorder {
  readonly records: InjectedErrorRecord[] = [];

  constructor(
    readonly page: Page,
    readonly suite: string,
  ) {}

  async run<T>(spec: ErrorCaseSpec<T>): Promise<T> {
    const observed = await spec.inject();
    const observedEffect = await spec.observe(observed);
    const recoverStartedAt = Date.now();
    const recovery = await spec.recover(observed);
    let recovered = false;
    let verificationDetail = '';
    try {
      const result = await spec.verify();
      if (typeof result === 'boolean') {
        recovered = result;
      } else {
        recovered = result.ok;
        verificationDetail = result.detail ?? '';
      }
    } catch (error) {
      verificationDetail = error instanceof Error ? error.message : String(error);
    }
    const recoveryMs = Date.now() - recoverStartedAt;
    const uiFeedback = await readUiNotices(this.page);
    const record: InjectedErrorRecord = {
      id: spec.id,
      domain: spec.domain,
      suite: this.suite,
      stage: spec.stage,
      operation: spec.operation,
      category: spec.category,
      description: spec.description,
      injection: spec.injection,
      observedEffect,
      detectedBy: spec.detectedBy ?? 'visual',
      recoveryMethod: recovery.method,
      recoveryAttempts: recovery.attempts ?? 1,
      undoDepth: recovery.undoDepth,
      recoveryMs,
      recovered,
      verificationDetail,
      silentFailure: spec.silent ?? uiFeedback.length === 0,
      uiFeedback,
      ...(spec.uxGap ? { uxGap: spec.uxGap } : {}),
    };
    this.records.push(record);
    const outcome = recovered ? 'RECOVERED' : 'FAILED';
    const detail = verificationDetail ? ` | verify: ${verificationDetail}` : '';
    console.log(
      `[error-recovery] ${record.id} ${record.category} (${record.operation}) -> ` +
        `${outcome} via ${record.recoveryMethod} depth=${record.undoDepth} ${recoveryMs}ms | ` +
        `${observedEffect}${detail}`,
    );
    return observed;
  }
}

export function summarizeErrorSuites(suites: ErrorSuiteResult[]): ErrorFrequencySummary {
  const errors = suites.flatMap((suite) => suite.errors);
  const recovered = errors.filter((entry) => entry.recovered).length;
  const recoveryDurations = errors.map((entry) => entry.recoveryMs);
  const byCategory: Record<string, { errors: number; recovered: number }> = {};
  const byStage: Record<string, { errors: number; recovered: number }> = {};
  const byOperation: Record<string, { errors: number; recovered: number }> = {};
  const byMethod: Record<string, number> = {};
  const undoDepthHistogram: Record<string, number> = {};
  for (const entry of errors) {
    const bump = (bucket: Record<string, { errors: number; recovered: number }>, key: string) => {
      const current = bucket[key] ?? { errors: 0, recovered: 0 };
      current.errors += 1;
      if (entry.recovered) current.recovered += 1;
      bucket[key] = current;
    };
    bump(byCategory, entry.category);
    bump(byStage, entry.stage);
    bump(byOperation, entry.operation);
    byMethod[entry.recoveryMethod] = (byMethod[entry.recoveryMethod] ?? 0) + 1;
    const depthKey = String(entry.undoDepth);
    undoDepthHistogram[depthKey] = (undoDepthHistogram[depthKey] ?? 0) + 1;
  }
  const bySuite: SuiteSummary[] = suites.map((suite) => {
    const suiteErrors = suite.errors;
    const suiteRecovered = suiteErrors.filter((entry) => entry.recovered).length;
    const durations = suiteErrors.map((entry) => entry.recoveryMs);
    return {
      suite: suite.suite,
      domain: suite.domain,
      target: suite.target,
      entities: suite.entities,
      operations: suite.operations,
      errors: suiteErrors.length,
      recovered: suiteRecovered,
      recoverySuccessRate:
        suiteErrors.length === 0 ? 1 : round(suiteRecovered / suiteErrors.length),
      errorsPerEntity: suite.entities === 0 ? 0 : round(suiteErrors.length / suite.entities),
      errorsPerOperation: suite.operations === 0 ? 0 : round(suiteErrors.length / suite.operations),
      meanRecoveryMs:
        suiteErrors.length === 0
          ? 0
          : round(durations.reduce((a, b) => a + b, 0) / suiteErrors.length, 1),
      maxRecoveryMs: durations.length === 0 ? 0 : Math.max(...durations),
      maxUndoDepth:
        suiteErrors.length === 0 ? 0 : Math.max(...suiteErrors.map((entry) => entry.undoDepth)),
      silentFailures: suiteErrors.filter((entry) => entry.silentFailure).length,
      finalVerificationOk: suite.finalVerification.ok,
    };
  });
  return {
    totalErrors: errors.length,
    recovered,
    recoverySuccessRate: errors.length === 0 ? 1 : round(recovered / errors.length),
    silentFailures: errors.filter((entry) => entry.silentFailure).length,
    silentFailureRate:
      errors.length === 0
        ? 0
        : round(errors.filter((entry) => entry.silentFailure).length / errors.length),
    totalUndoDepth: errors.reduce((sum, entry) => sum + entry.undoDepth, 0),
    maxUndoDepth: errors.length === 0 ? 0 : Math.max(...errors.map((entry) => entry.undoDepth)),
    meanRecoveryMs:
      recoveryDurations.length === 0
        ? 0
        : round(recoveryDurations.reduce((a, b) => a + b, 0) / recoveryDurations.length, 1),
    medianRecoveryMs: round(median(recoveryDurations), 1),
    byCategory,
    byMethod,
    byStage,
    byOperation,
    undoDepthHistogram,
    bySuite,
    allFinalVerificationsOk: suites.every((suite) => suite.finalVerification.ok),
  };
}

export function writeErrorFrequencyResults(
  suites: ErrorSuiteResult[],
  extra: Record<string, unknown> = {},
): { jsonPath: string; summary: ErrorFrequencySummary } {
  const summary = summarizeErrorSuites(suites);
  const payload = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    suites,
    summary,
    ...extra,
  };
  fs.mkdirSync(ERROR_REPORT_DIR, { recursive: true });
  fs.writeFileSync(ERROR_REPORT_JSON, `${JSON.stringify(payload, null, 2)}\n`);
  return { jsonPath: ERROR_REPORT_JSON, summary };
}

export function formatSummaryTable(summary: ErrorFrequencySummary): string {
  const lines = [
    `errors=${summary.totalErrors} recovered=${summary.recovered}/${summary.totalErrors} ` +
      `rate=${(summary.recoverySuccessRate * 100).toFixed(1)}% ` +
      `silent=${summary.silentFailures} medianRecovery=${summary.medianRecoveryMs}ms ` +
      `maxUndoDepth=${summary.maxUndoDepth}`,
    'suite | kind | entities | ops | errors | err/entity | err/op | recovered | rate | meanMs | silent',
  ];
  for (const row of summary.bySuite) {
    lines.push(
      `${row.suite} | ${row.domain} | ${row.entities} | ${row.operations} | ${row.errors} | ` +
        `${row.errorsPerEntity} | ${row.errorsPerOperation} | ${row.recovered}/${row.errors} | ` +
        `${(row.recoverySuccessRate * 100).toFixed(1)}% | ${row.meanRecoveryMs} | ${row.silentFailures}`,
    );
  }
  return lines.join('\n');
}

// ─── status / generic helpers ─────────────────────────────────────────────

export function mapInspector(page: Page): Locator {
  return page.getByTestId('inspector-panel');
}

export function mapWorkspaceInspector(page: Page): Locator {
  return page.getByTestId('workspace-panel-inspector');
}

export async function statusEntityCount(page: Page): Promise<number> {
  return Number(((await page.getByTestId('status-entity-count').textContent()) ?? '0').trim());
}

export async function waitForEntityCount(
  page: Page,
  expected: number,
  options: { exact?: boolean } = {},
): Promise<void> {
  const exact = options.exact ?? true;
  await expect
    .poll(
      async () => {
        const count = await statusEntityCount(page);
        return exact ? count === expected : count >= expected;
      },
      { timeout: 15_000 },
    )
    .toBe(true);
}

export async function waitForEditorMode(page: Page, mode: string): Promise<void> {
  await expect(page.getByTestId('status-editor-mode')).toHaveText(mode);
}

export async function clearMapSelection(page: Page): Promise<void> {
  if ((await page.getByTestId('inspector-entity-id').count()) > 0) {
    await page.keyboard.press('Escape');
  }
  await page.waitForTimeout(60);
}

// ─── map drawing primitives ───────────────────────────────────────────────

export async function startElementTool(
  page: Page,
  element: string,
  tool: string,
  expectedMode: string,
): Promise<void> {
  await page.getByTestId(`element-${element}`).click();
  await page.getByTestId(`draw-tool-${element}-${tool}`).click();
  await expect(page.getByTestId('status-editor-mode')).toHaveText(expectedMode);
}

export async function setLaneWidthOption(page: Page, meters: number): Promise<void> {
  const select = page.getByTestId('lane-width-select');
  await expect(select).toBeVisible();
  await select.selectOption(meters.toFixed(2));
  await expect(select).toHaveValue(meters.toFixed(2));
}

export async function startLaneDraw(page: Page, widthMeters?: number): Promise<void> {
  await page.getByTestId('element-lane').click();
  await page.getByTestId('lane-option-controls').waitFor({ state: 'visible' });
  if (widthMeters !== undefined) await setLaneWidthOption(page, widthMeters);
  await page.getByTestId('draw-tool-lane-drawBezier').click();
  await expect(page.getByTestId('status-editor-mode')).toHaveText('Draw: Bezier');
}

export async function clickMapPoints(page: Page, points: readonly ScreenPoint[]): Promise<void> {
  let previous: ScreenPoint | null = null;
  for (const point of points) {
    if (previous && Math.hypot(point.x - previous.x, point.y - previous.y) < 5) {
      // Stay outside the browser double-click window and input dedup window.
      await page.waitForTimeout(650);
    }
    await page.mouse.click(point.x, point.y);
    previous = point;
  }
}

async function projectPointsDirect(
  page: Page,
  points: readonly LngLatTuple[],
): Promise<ScreenPoint[]> {
  const out: ScreenPoint[] = [];
  for (const point of points) out.push(await projectRecipePoint(page, point));
  return out;
}

export interface DrawLaneOptions {
  widthMeters?: number;
  /** Deterministic anchor offset in screen pixels (applied after projection). */
  offset?: { index: number; dx: number; dy: number };
  commit?: 'enter' | 'double-click-second';
  /** Frame entity first (default true, mirrors the retrace helper). */
  frame?: boolean;
}

export async function drawLaneWithOptions(
  page: Page,
  lane: RecipeLane,
  options: DrawLaneOptions = {},
): Promise<{ screenPoints: ScreenPoint[]; appliedOffset: ScreenPoint | null }> {
  await startLaneDraw(page, options.widthMeters);
  const screenPoints =
    options.frame === false
      ? await projectPointsDirect(page, lane.points)
      : await toClickablePoints(page, lane.points);
  let appliedOffset: ScreenPoint | null = null;
  if (options.offset) {
    const target = screenPoints[options.offset.index];
    if (!target) throw new Error(`anchor index ${options.offset.index} out of range`);
    const shifted = { x: target.x + options.offset.dx, y: target.y + options.offset.dy };
    screenPoints[options.offset.index] = shifted;
    appliedOffset = shifted;
  }
  if (options.commit === 'double-click-second') {
    await page.mouse.click(screenPoints[0]!.x, screenPoints[0]!.y);
    await page.mouse.dblclick(screenPoints[1]!.x, screenPoints[1]!.y);
  } else {
    await clickMapPoints(page, screenPoints);
    await page.keyboard.press('Enter');
  }
  await expect(page.getByTestId('status-editor-mode')).toHaveText('Idle');
  return { screenPoints, appliedOffset };
}

export interface DrawPolygonOptions {
  offset?: { index: number; dx: number; dy: number };
  /** Frame entity first (default false so offsets map to visible meters). */
  frame?: boolean;
}

export async function drawPolygonWithOptions(
  page: Page,
  polygon: RecipePolygon,
  options: DrawPolygonOptions = {},
): Promise<{ screenPoints: ScreenPoint[]; appliedOffset: ScreenPoint | null }> {
  await startElementTool(page, polygon.element, 'drawPolygon', 'Draw: Polygon');
  const screenPoints = options.frame
    ? await toClickablePoints(page, polygon.points)
    : await projectPointsDirect(page, polygon.points);
  let appliedOffset: ScreenPoint | null = null;
  if (options.offset) {
    const target = screenPoints[options.offset.index];
    if (!target) throw new Error(`vertex index ${options.offset.index} out of range`);
    const shifted = { x: target.x + options.offset.dx, y: target.y + options.offset.dy };
    screenPoints[options.offset.index] = shifted;
    appliedOffset = shifted;
  }
  await clickMapPoints(page, screenPoints);
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('status-editor-mode')).toHaveText('Idle');
  return { screenPoints, appliedOffset };
}

export interface DrawLineOptions {
  offset?: { index: number; dx: number; dy: number };
  frame?: boolean;
}

export async function drawLineWithOptions(
  page: Page,
  line: RecipeLine,
  options: DrawLineOptions = {},
): Promise<{ screenPoints: ScreenPoint[]; appliedOffset: ScreenPoint | null }> {
  await startElementTool(page, line.element, 'drawPolyline', 'Draw: Polyline');
  const screenPoints =
    options.frame === false
      ? await projectPointsDirect(page, line.points)
      : await toClickablePoints(page, line.points);
  let appliedOffset: ScreenPoint | null = null;
  if (options.offset) {
    const target = screenPoints[options.offset.index];
    if (!target) throw new Error(`line point index ${options.offset.index} out of range`);
    const shifted = { x: target.x + options.offset.dx, y: target.y + options.offset.dy };
    screenPoints[options.offset.index] = shifted;
    appliedOffset = shifted;
  }
  await clickMapPoints(page, screenPoints);
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('status-editor-mode')).toHaveText('Idle');
  return { screenPoints, appliedOffset };
}

// ─── map LayerTree / Inspector helpers ────────────────────────────────────

function layerTreeRow(inner: Locator): Locator {
  return inner.locator('xpath=ancestor-or-self::*[@role="treeitem" and @aria-level][1]');
}

export async function expandMapLayerGroup(page: Page, entityType: string): Promise<void> {
  const tree = await openLayersPanel(page);
  const group = tree.getByTestId(`layer-tree-node-group-${entityType}`);
  await expect(group).toBeVisible();
  const row = layerTreeRow(group);
  if ((await row.getAttribute('aria-expanded')) !== 'true') {
    await group.click();
    await expect(row).toHaveAttribute('aria-expanded', 'true');
  }
}

export async function selectMapEntityInTree(
  page: Page,
  entityType: string,
  entityId: string,
): Promise<void> {
  await expandMapLayerGroup(page, entityType);
  const tree = await openLayersPanel(page);
  const node = tree.locator(`[data-entity-id="${entityId}"]`);
  await expect(node).toBeVisible();
  await node.click();
  await expect(page.getByTestId('inspector-entity-id')).toHaveAttribute('title', entityId);
}

export async function selectFirstMapEntityOfType(page: Page, entityType: string): Promise<string> {
  await expandMapLayerGroup(page, entityType);
  const tree = await openLayersPanel(page);
  const node = tree.locator(`[data-entity-type="${entityType}"][data-entity-id]`).first();
  await expect(node).toBeVisible();
  await node.click();
  const id = await page.getByTestId('inspector-entity-id').getAttribute('title');
  if (!id) throw new Error(`selected ${entityType} has no inspector entity id`);
  return id;
}

export async function readSelectedMapEntityId(page: Page): Promise<string | null> {
  const title = page.getByTestId('inspector-entity-id');
  if ((await title.count()) === 0) return null;
  return title.getAttribute('title');
}

export async function deleteMapEntityInTree(
  page: Page,
  entityType: string,
  entityId: string,
): Promise<void> {
  await selectMapEntityInTree(page, entityType, entityId);
  const tree = await openLayersPanel(page);
  const node = tree.locator(`[data-entity-id="${entityId}"]`);
  await node.hover();
  await node.getByRole('button', { name: 'Delete entity' }).click();
  await expect(tree.locator(`[data-entity-id="${entityId}"]`)).toHaveCount(0);
}

export interface InspectorGeometrySummary {
  count: number;
  first: { x: number; y: number } | null;
  last: { x: number; y: number } | null;
  all: Array<{ x: number; y: number }>;
}

/**
 * Read the numeric point editor from the Inspector for the selected entity.
 * Map entities store lng/lat, so values are returned as GeoPoint (lng, lat).
 */
export async function readInspectorGeometryPoints(page: Page): Promise<InspectorGeometrySummary> {
  const panel = mapInspector(page);
  const details = panel.getByTestId('map-geometry-points');
  await expect(details).toBeVisible();
  const open = await details.evaluate((element) => (element as HTMLDetailsElement).open);
  if (!open) await details.locator('summary').click();
  const xInputs = details.locator('[data-testid^="map-geometry-point-"][data-testid$="-x"]');
  const count = await xInputs.count();
  if (count === 0) return { count: 0, first: null, last: null, all: [] };
  const readAt = async (index: number): Promise<{ x: number; y: number }> => {
    const x = Number(await details.getByTestId(`map-geometry-point-${index}-x`).inputValue());
    const y = Number(await details.getByTestId(`map-geometry-point-${index}-y`).inputValue());
    return { x, y };
  };
  const first = await readAt(0);
  const last = count === 1 ? first : await readAt(count - 1);
  const all: Array<{ x: number; y: number }> = [];
  if (count <= 24) {
    for (let index = 0; index < count; index += 1) all.push(await readAt(index));
  } else {
    all.push(first, last);
  }
  return { count, first, last, all };
}

export async function readLaneWidthFields(page: Page): Promise<{ left: number; right: number }> {
  const panel = mapInspector(page);
  const left = Number(await panel.locator('input[name="leftWidth"]').inputValue());
  const right = Number(await panel.locator('input[name="rightWidth"]').inputValue());
  return { left, right };
}

export async function setLaneWidthFields(page: Page, halfWidth: number): Promise<void> {
  const panel = mapInspector(page);
  for (const name of ['leftWidth', 'rightWidth']) {
    const input = panel.locator(`input[name="${name}"]`);
    await expect(input).toBeVisible();
    await input.fill(String(halfWidth));
    await input.press('Enter').catch(() => undefined);
    await input.evaluate((element) => (element as HTMLElement).blur());
    await expect.poll(async () => Number(await input.inputValue())).toBeCloseTo(halfWidth, 3);
  }
}

function laneClickCandidates(lane: RecipeLane): LngLatTuple[] {
  const first = lane.points[0]!;
  const last = lane.points[lane.points.length - 1]!;
  const interpolate = (t: number): LngLatTuple => [
    first[0] + (last[0] - first[0]) * t,
    first[1] + (last[1] - first[1]) * t,
  ];
  return [0.5, 0.28, 0.72].flatMap((t) => [interpolate(t)]);
}

const CONNECT_CLICK_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [0, -3],
  [0, 3],
  [-4, 0],
  [4, 0],
];

/**
 * Zoom in on the recipe center before picking lanes for Connect Lanes. Adjacent
 * recipe lanes are only ~13 px apart at full-map fit, which makes hit-testing
 * ambiguous; at zoom 19.3 the separation is ~32 px while the whole sample
 * slice (lanes 1-3 plus parking spaces) stays inside the map viewport.
 */
interface EvalMapJumpHandle {
  jumpTo: (options: { center: [number, number]; zoom: number }) => void;
}

export async function prepareMapConnectView(page: Page, recipe: MapDrawRecipe): Promise<void> {
  await fitRecipe(page, recipe);
  await page.evaluate((bounds) => {
    const map = window.__amsE2E?.map;
    if (!map) throw new Error('E2E map bridge is not attached');
    // The harness bridge type only exposes fitBounds; real MapLibre maps also implement jumpTo.
    const evalMap = map as unknown as EvalMapJumpHandle;
    const [[minLon, minLat], [maxLon, maxLat]] = bounds;
    evalMap.jumpTo({
      center: [(minLon + maxLon) / 2, (minLat + maxLat) / 2],
      zoom: 19.3,
    });
  }, recipe.bounds);
  await page.waitForTimeout(180);
}

/** Pick the source lane in Connect Lanes mode, cancelling/retrying on a wrong hit. */
export async function clickLaneUntilSelected(
  page: Page,
  lane: RecipeLane,
  expectedLaneId: string,
): Promise<void> {
  const connectButton = page.getByTestId('action-connectLanes');
  let lastBody = '';
  retry: for (let round = 0; round < 3; round += 1) {
    if ((await connectButton.getAttribute('aria-pressed')) !== 'true') {
      await connectButton.click();
      await expect(connectButton).toHaveAttribute('aria-pressed', 'true');
    }
    for (const candidate of laneClickCandidates(lane)) {
      const screen = await projectRecipePoint(page, candidate);
      for (const [dx, dy] of CONNECT_CLICK_OFFSETS) {
        await page.mouse.click(screen.x + dx, screen.y + dy);
        // Stay outside the browser double-click window when retrying nearby points.
        await page.waitForTimeout(520);
        const title = page.getByTestId('inspector-entity-id');
        const id = (await title.count()) > 0 ? await title.getAttribute('title') : null;
        if (
          id === expectedLaneId &&
          (await connectButton.getAttribute('aria-pressed')) === 'true'
        ) {
          return;
        }
        if (id) {
          // Wrong lane became the pending source: cancel connect mode and retry from scratch.
          lastBody = `selected ${id}`;
          await page.keyboard.press('Escape');
          await expect(connectButton).toHaveAttribute('aria-pressed', 'false');
          await page.waitForTimeout(120);
          continue retry;
        }
      }
    }
  }
  throw new Error(`could not select ${expectedLaneId} as connect source (${lastBody})`);
}

/** Click the target lane; retries until Connect Lanes exits (connection made). */
export async function clickLaneForConnect(
  page: Page,
  lane: RecipeLane,
  connectButton: Locator,
): Promise<void> {
  for (const candidate of laneClickCandidates(lane)) {
    const screen = await projectRecipePoint(page, candidate);
    for (const [dx, dy] of CONNECT_CLICK_OFFSETS) {
      await page.mouse.click(screen.x + dx, screen.y + dy);
      await page.waitForTimeout(520);
      if ((await connectButton.getAttribute('aria-pressed')) === 'false') return;
    }
  }
  throw new Error('connect-lane target click did not complete a connection');
}

export async function openConnectLanes(page: Page): Promise<Locator> {
  const button = page.getByTestId('action-connectLanes');
  if ((await button.getAttribute('aria-pressed')) !== 'true') await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  return button;
}

/** Refit the full recipe camera (used before topology/edge interactions). */
export async function refitMapRecipe(page: Page, recipe: MapDrawRecipe): Promise<void> {
  await fitRecipe(page, recipe);
  await page.waitForTimeout(120);
}

// ─── map export parsing & verification ────────────────────────────────────

interface BlockSlice {
  start: number;
  end: number;
  body: string;
}

function matchBalanced(text: string, openIndex: number): number {
  let depth = 0;
  let inString = false;
  for (let index = openIndex; index < text.length; index += 1) {
    const char = text[index]!;
    if (inString) {
      if (char === '\\') {
        index += 1;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }
    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (depth === 0) return index + 1;
    }
  }
  return -1;
}

function findLineStartBlock(text: string, keyword: string, fromIndex = 0): BlockSlice | null {
  const pattern = new RegExp(`^${keyword} \\{`, 'gm');
  pattern.lastIndex = fromIndex;
  const match = pattern.exec(text);
  if (!match) return null;
  const open = text.indexOf('{', match.index);
  const end = matchBalanced(text, open);
  if (end < 0) return null;
  return { start: match.index, end, body: text.slice(match.index, end) };
}

function findAllLineStartBlocks(text: string, keyword: string): BlockSlice[] {
  const blocks: BlockSlice[] = [];
  let position = 0;
  for (;;) {
    const block = findLineStartBlock(text, keyword, position);
    if (!block) break;
    blocks.push(block);
    position = block.end;
  }
  return blocks;
}

function findIndentedBlock(body: string, keyword: string): BlockSlice | null {
  const pattern = new RegExp(`(?:^|\\n)[ \\t]*${keyword} \\{`);
  const match = pattern.exec(body);
  if (!match) return null;
  const open = body.indexOf('{', match.index);
  const end = matchBalanced(body, open);
  if (end < 0) return null;
  return { start: match.index, end, body: body.slice(match.index, end) };
}

function parsePoints(blockBody: string): Array<[number, number]> {
  const points: Array<[number, number]> = [];
  const pattern = /point \{\s*x: ([-\d.eE+]+)\s*y: ([-\d.eE+]+)\s*\}/g;
  for (const match of blockBody.matchAll(pattern)) {
    points.push([Number(match[1]), Number(match[2])]);
  }
  return points;
}

function parseFirstId(blockBody: string): string | null {
  const match = /id\s*\{\s*id:\s*"([^"]+)"/.exec(blockBody);
  return match ? match[1]! : null;
}

function parseIdList(blockBody: string, field: string): string[] {
  const pattern = new RegExp(`${field}\\s*\\{\\s*id:\\s*"([^"]+)"`, 'g');
  return Array.from(blockBody.matchAll(pattern), (match) => match[1]!);
}

function parseWidths(blockBody: string, field: 'left_sample' | 'right_sample'): number[] {
  const pattern = new RegExp(`${field}\\s*\\{[^}]*?width:\\s*([-\\d.eE+]+)`, 'g');
  return Array.from(blockBody.matchAll(pattern), (match) => Number(match[1]));
}

export interface ParsedLaneExport {
  id: string;
  centralPoints: Array<[number, number]>;
  leftWidths: number[];
  rightWidths: number[];
  successors: string[];
  predecessors: string[];
  direction?: string;
  type?: string;
  speedLimit?: number;
}

export interface ParsedPolygonExport {
  id: string;
  points: Array<[number, number]>;
}

export interface ParsedStopSignExport {
  id: string;
  points: Array<[number, number]>;
}

export interface ParsedRoadExport {
  id: string;
  sections: Array<{ id: string | null; laneIds: string[] }>;
}

export interface ParsedMapExport {
  proj: string | null;
  lanes: ParsedLaneExport[];
  parkingSpaces: ParsedPolygonExport[];
  crosswalks: ParsedPolygonExport[];
  stopSigns: ParsedStopSignExport[];
  roads: ParsedRoadExport[];
  counts: {
    lanes: number;
    roads: number;
    parkingSpaces: number;
    crosswalks: number;
    stopSigns: number;
  };
}

export function parseMapTextExport(text: string): ParsedMapExport {
  const projMatch = /projection\s*\{[^}]*?proj:\s*"([^"]+)"/.exec(text);
  const lanes: ParsedLaneExport[] = findAllLineStartBlocks(text, 'lane').map((block) => {
    const central = findIndentedBlock(block.body, 'central_curve');
    const direction = /^\s*direction:\s*(\w+)/m.exec(block.body)?.[1];
    const type = /^\s*type:\s*(\w+)/m.exec(block.body)?.[1];
    const speedLimit = /^\s*speed_limit:\s*([-\d.eE+]+)/m.exec(block.body)?.[1];
    return {
      id: parseFirstId(block.body) ?? '',
      centralPoints: central ? parsePoints(central.body) : [],
      leftWidths: parseWidths(block.body, 'left_sample'),
      rightWidths: parseWidths(block.body, 'right_sample'),
      successors: parseIdList(block.body, 'successor_id'),
      predecessors: parseIdList(block.body, 'predecessor_id'),
      ...(direction ? { direction } : {}),
      ...(type ? { type } : {}),
      ...(speedLimit !== undefined ? { speedLimit: Number(speedLimit) } : {}),
    };
  });
  const parkingSpaces: ParsedPolygonExport[] = findAllLineStartBlocks(text, 'parking_space').map(
    (block) => {
      const polygon = findIndentedBlock(block.body, 'polygon');
      return {
        id: parseFirstId(block.body) ?? '',
        points: polygon ? parsePoints(polygon.body) : [],
      };
    },
  );
  const crosswalks: ParsedPolygonExport[] = findAllLineStartBlocks(text, 'crosswalk').map(
    (block) => {
      const polygon = findIndentedBlock(block.body, 'polygon');
      return {
        id: parseFirstId(block.body) ?? '',
        points: polygon ? parsePoints(polygon.body) : [],
      };
    },
  );
  const stopSigns: ParsedStopSignExport[] = findAllLineStartBlocks(text, 'stop_sign').map(
    (block) => ({
      id: parseFirstId(block.body) ?? '',
      points: parsePoints(block.body),
    }),
  );
  const roads: ParsedRoadExport[] = findAllLineStartBlocks(text, 'road').map((block) => {
    const sections: Array<{ id: string | null; laneIds: string[] }> = [];
    let position = 0;
    for (;;) {
      const inner = block.body.slice(position);
      const section = findIndentedBlock(inner, 'section');
      if (!section) break;
      sections.push({
        id: parseFirstId(section.body),
        laneIds: parseIdList(section.body, 'lane_id'),
      });
      position += section.end;
    }
    return { id: parseFirstId(block.body) ?? '', sections };
  });
  return {
    proj: projMatch ? projMatch[1]! : null,
    lanes,
    parkingSpaces,
    crosswalks,
    stopSigns,
    roads,
    counts: {
      lanes: lanes.length,
      roads: roads.length,
      parkingSpaces: parkingSpaces.length,
      crosswalks: crosswalks.length,
      stopSigns: stopSigns.length,
    },
  };
}

export function projectLngLatToWorld(
  projString: string,
  points: readonly LngLatTuple[],
): Array<[number, number]> {
  const projection = makeProjection(projString);
  return points.map(([lon, lat]) => {
    const world = projection.fromLonLat({ x: lon, y: lat });
    return [world.x, world.y];
  });
}

export function distanceMetersBetweenLngLat(
  projString: string,
  a: LngLatTuple,
  b: LngLatTuple,
): number {
  const [pa, pb] = projectLngLatToWorld(projString, [a, b]);
  return Math.hypot(pa![0] - pb![0], pa![1] - pb![1]);
}

export function maxGeometryErrorMeters(
  projString: string,
  actualLngLat: readonly { x: number; y: number }[],
  expectedLngLat: readonly LngLatTuple[],
): number {
  const actual = projectLngLatToWorld(
    projString,
    actualLngLat.map((point) => [point.x, point.y] as LngLatTuple),
  );
  const expected = projectLngLatToWorld(projString, expectedLngLat);
  return symmetricNearestDistance(actual, expected);
}

export function maxEndpointErrorMeters(
  actualLngLat: readonly { x: number; y: number }[],
  expectedLngLat: readonly LngLatTuple[],
  projString: string,
): number {
  if (actualLngLat.length === 0 || expectedLngLat.length === 0) return Infinity;
  const first = actualLngLat[0]!;
  const last = actualLngLat[actualLngLat.length - 1]!;
  const firstError = distanceMetersBetweenLngLat(
    projString,
    [first.x, first.y],
    expectedLngLat[0]!,
  );
  const lastError = distanceMetersBetweenLngLat(
    projString,
    [last.x, last.y],
    expectedLngLat[expectedLngLat.length - 1]!,
  );
  return Math.max(firstError, lastError);
}

function nearestDistance(point: [number, number], candidates: readonly [number, number][]): number {
  let best = Infinity;
  for (const candidate of candidates) {
    const distance = Math.hypot(point[0] - candidate[0], point[1] - candidate[1]);
    if (distance < best) best = distance;
  }
  return best;
}

function symmetricNearestDistance(
  actual: readonly [number, number][],
  expected: readonly [number, number][],
): number {
  if (actual.length === 0 || expected.length === 0) return Infinity;
  let worst = 0;
  for (const point of expected) worst = Math.max(worst, nearestDistance(point, actual));
  for (const point of actual) worst = Math.max(worst, nearestDistance(point, expected));
  return worst;
}

function matchPointSets(
  expectedSets: ReadonlyArray<Array<[number, number]>>,
  actualSets: ReadonlyArray<Array<[number, number]>>,
): { maxError: number; unmatched: number[] } {
  let maxError = 0;
  const unmatched: number[] = [];
  const used = new Set<number>();
  for (let index = 0; index < expectedSets.length; index += 1) {
    const expected = expectedSets[index]!;
    let best = Infinity;
    let bestActual = -1;
    for (let candidate = 0; candidate < actualSets.length; candidate += 1) {
      if (used.has(candidate)) continue;
      const error = symmetricNearestDistance(actualSets[candidate]!, expected);
      if (error < best) {
        best = error;
        bestActual = candidate;
      }
    }
    if (bestActual < 0) {
      unmatched.push(index);
      continue;
    }
    used.add(bestActual);
    maxError = Math.max(maxError, best);
  }
  return { maxError, unmatched };
}

export interface MapSliceExpectation {
  /** Recipe lane indices in draw order; exported ids are lane_1..lane_N. */
  laneIndices: number[];
  /** Recipe polygon indices in draw order (matched by nearest geometry). */
  polygonIndices?: Array<{ element: 'parkingSpace' | 'crosswalk'; recipeIndex: number }>;
  /** Recipe line indices in draw order (matched by nearest geometry). */
  lineIndices?: Array<{ element: 'stopSign'; recipeIndex: number }>;
  /** Drawn-lane topology links (1-based drawn lane numbers). */
  topology?: Array<{ fromLane: number; toLane: number }>;
  roadAssignments?: Array<{ roadNumber: number; laneNumbers: number[] }>;
  toleranceMeters?: number;
  widthToleranceMeters?: number;
}

export interface MapExportVerification {
  exported: ExportedMapText;
  reimportStatus: string;
  parsed: ParsedMapExport;
  ok: boolean;
  details: string[];
  metrics: Record<string, number | string | boolean>;
}

export async function verifyMapExportAgainstRecipe(
  page: Page,
  recipe: MapDrawRecipe,
  expectation: MapSliceExpectation,
  options: {
    exportName?: string;
    existing?: { exported: ExportedMapText; reimportStatus: string };
  } = {},
): Promise<MapExportVerification> {
  const exported = options.existing?.exported ?? (await exportMapText(page, recipe.projection));
  const reimportStatus =
    options.existing?.reimportStatus ??
    (await reimportApolloText(
      page,
      options.exportName ?? `${recipe.name}-error-recovery.txt`,
      exported.text,
    ));
  const parsed = parseMapTextExport(exported.text);
  const details: string[] = [];
  const tolerance = expectation.toleranceMeters ?? 0.75;
  const widthTolerance = expectation.widthToleranceMeters ?? 0.06;
  const metrics: Record<string, number | string | boolean> = {};

  // lane counts + geometry + width + direction/type
  if (parsed.counts.lanes !== expectation.laneIndices.length) {
    details.push(
      `lane count expected ${expectation.laneIndices.length}, got ${parsed.counts.lanes}`,
    );
  }
  let maxLaneEndpointError = 0;
  let maxLaneWidthError = 0;
  for (let drawnIndex = 0; drawnIndex < expectation.laneIndices.length; drawnIndex += 1) {
    const recipeLaneIndex = expectation.laneIndices[drawnIndex]!;
    const recipeLane = recipe.lanes[recipeLaneIndex]!;
    const laneId = `lane_${drawnIndex + 1}`;
    const actual = parsed.lanes.find((lane) => lane.id === laneId);
    if (!actual) {
      details.push(`missing exported ${laneId}`);
      continue;
    }
    const expectedWorld = projectLngLatToWorld(recipe.projection, recipeLane.points);
    // Connect Lanes snaps the source lane's forward end onto the target lane's start.
    const outgoingLink = (expectation.topology ?? []).find(
      (link) => link.fromLane === drawnIndex + 1,
    );
    if (outgoingLink) {
      const targetRecipeIndex = expectation.laneIndices[outgoingLink.toLane - 1];
      const targetLane =
        targetRecipeIndex === undefined ? undefined : recipe.lanes[targetRecipeIndex];
      if (targetLane) {
        expectedWorld[expectedWorld.length - 1] = projectLngLatToWorld(recipe.projection, [
          targetLane.points[0]!,
        ])[0]!;
      }
    }
    const actualFirst = actual.centralPoints[0];
    const actualLast = actual.centralPoints[actual.centralPoints.length - 1];
    if (!actualFirst || !actualLast) {
      details.push(`${laneId}: no central_curve points exported`);
    } else {
      const firstError = Math.hypot(
        actualFirst[0] - expectedWorld[0]![0],
        actualFirst[1] - expectedWorld[0]![1],
      );
      const lastError = Math.hypot(
        actualLast[0] - expectedWorld[expectedWorld.length - 1]![0],
        actualLast[1] - expectedWorld[expectedWorld.length - 1]![1],
      );
      const error = Math.max(firstError, lastError);
      maxLaneEndpointError = Math.max(maxLaneEndpointError, error);
      if (error > tolerance) {
        details.push(`${laneId}: endpoint error ${error.toFixed(3)} m > ${tolerance} m`);
      }
    }
    const expectedHalfWidth = recipeLane.widthMeters / 2;
    const widths = [...actual.leftWidths, ...actual.rightWidths];
    if (widths.length === 0) {
      details.push(`${laneId}: no left/right sample widths exported`);
    } else {
      const worstWidthError = Math.max(
        ...widths.map((width) => Math.abs(width - expectedHalfWidth)),
      );
      maxLaneWidthError = Math.max(maxLaneWidthError, worstWidthError);
      if (worstWidthError > widthTolerance) {
        details.push(
          `${laneId}: half-width error ${worstWidthError.toFixed(3)} m > ${widthTolerance} m`,
        );
      }
    }
    if (recipeLane.direction && actual.direction !== recipeLane.direction) {
      details.push(
        `${laneId}: direction expected ${recipeLane.direction}, got ${actual.direction ?? 'missing'}`,
      );
    }
    if (recipeLane.laneType && actual.type !== recipeLane.laneType) {
      details.push(
        `${laneId}: type expected ${recipeLane.laneType}, got ${actual.type ?? 'missing'}`,
      );
    }
  }
  metrics.maxLaneEndpointErrorMeters = round(maxLaneEndpointError, 3);
  metrics.maxLaneHalfWidthErrorMeters = round(maxLaneWidthError, 3);

  // topology
  for (const link of expectation.topology ?? []) {
    const sourceId = `lane_${link.fromLane}`;
    const targetId = `lane_${link.toLane}`;
    const source = parsed.lanes.find((lane) => lane.id === sourceId);
    const target = parsed.lanes.find((lane) => lane.id === targetId);
    if (!source?.successors.includes(targetId)) {
      details.push(
        `${sourceId}: expected successor ${targetId}, got [${source?.successors.join(',') ?? ''}]`,
      );
    }
    if (!target?.predecessors.includes(sourceId)) {
      details.push(
        `${targetId}: expected predecessor ${sourceId}, got [${target?.predecessors.join(',') ?? ''}]`,
      );
    }
  }

  // road assignments
  if (parsed.counts.roads !== (expectation.roadAssignments?.length ?? 0)) {
    details.push(
      `road count expected ${expectation.roadAssignments?.length ?? 0}, got ${parsed.counts.roads}`,
    );
  }
  for (const assignment of expectation.roadAssignments ?? []) {
    const roadId = `road_${assignment.roadNumber}`;
    const road = parsed.roads.find((entry) => entry.id === roadId);
    if (!road) {
      details.push(`missing exported ${roadId}`);
      continue;
    }
    const laneIds = road.sections.flatMap((section) => section.laneIds);
    for (const laneNumber of assignment.laneNumbers) {
      const laneId = `lane_${laneNumber}`;
      if (!laneIds.includes(laneId)) {
        details.push(`${roadId}: expected lane ${laneId}, got [${laneIds.join(',')}]`);
      }
    }
  }

  // polygons
  const polygonExpectations = expectation.polygonIndices ?? [];
  for (const element of ['parkingSpace', 'crosswalk'] as const) {
    const expectedForElement = polygonExpectations.filter((entry) => entry.element === element);
    const actualSets =
      element === 'parkingSpace'
        ? parsed.parkingSpaces.map((entry) => entry.points)
        : parsed.crosswalks.map((entry) => entry.points);
    if (actualSets.length !== expectedForElement.length) {
      details.push(
        `${element} count expected ${expectedForElement.length}, got ${actualSets.length}`,
      );
    }
    const expectedSets = expectedForElement.map((entry) =>
      projectLngLatToWorld(recipe.projection, recipe.polygons[entry.recipeIndex]!.points),
    );
    const matched = matchPointSets(expectedSets, actualSets);
    metrics[`max${element[0]!.toUpperCase()}${element.slice(1)}VertexErrorMeters`] = round(
      matched.maxError,
      3,
    );
    if (matched.unmatched.length > 0 || matched.maxError > tolerance) {
      details.push(
        `${element}: geometry max error ${matched.maxError.toFixed(3)} m ` +
          `(tolerance ${tolerance} m, unmatched ${matched.unmatched.length})`,
      );
    }
  }

  // lines (stop signs)
  const lineExpectations = expectation.lineIndices ?? [];
  const expectedStopSigns = lineExpectations
    .filter((entry) => entry.element === 'stopSign')
    .map((entry) =>
      projectLngLatToWorld(recipe.projection, recipe.lines[entry.recipeIndex]!.points),
    );
  if (parsed.counts.stopSigns !== expectedStopSigns.length) {
    details.push(
      `stopSign count expected ${expectedStopSigns.length}, got ${parsed.counts.stopSigns}`,
    );
  }
  const stopSignMatch = matchPointSets(
    expectedStopSigns,
    parsed.stopSigns.map((entry) => entry.points),
  );
  metrics.maxStopSignPointErrorMeters = round(stopSignMatch.maxError, 3);
  if (stopSignMatch.unmatched.length > 0 || stopSignMatch.maxError > tolerance) {
    details.push(
      `stopSign: geometry max error ${stopSignMatch.maxError.toFixed(3)} m ` +
        `(tolerance ${tolerance} m, unmatched ${stopSignMatch.unmatched.length})`,
    );
  }

  // reimport status counts
  const laneStatus = /lane=(\d+)/.exec(reimportStatus)?.[1];
  const roadStatus = /road=(\d+)/.exec(reimportStatus)?.[1];
  if (laneStatus !== undefined && Number(laneStatus) !== expectation.laneIndices.length) {
    details.push(`reimport status lane=${laneStatus}, expected ${expectation.laneIndices.length}`);
  }
  if (
    roadStatus !== undefined &&
    Number(roadStatus) !== (expectation.roadAssignments?.length ?? 0)
  ) {
    details.push(
      `reimport status road=${roadStatus}, expected ${expectation.roadAssignments?.length ?? 0}`,
    );
  }
  metrics.reimportStatus = reimportStatus.trim();
  metrics.parsedCounts = JSON.stringify(parsed.counts);

  return {
    exported,
    reimportStatus,
    parsed,
    ok: details.length === 0,
    details,
    metrics,
  };
}

// ─── scenario UI helpers ──────────────────────────────────────────────────

export async function ensureScenariosPanel(page: Page): Promise<Locator> {
  const summary = page.getByTestId('scenario-summary');
  if (!(await summary.isVisible().catch(() => false))) {
    await page.getByTestId('activity-scenarios').click();
  }
  await expect(summary).toBeVisible();
  return summary;
}

export async function readScenarioSummaryCounts(
  page: Page,
): Promise<{ obstacles: number; trafficLights: number }> {
  const summary = await ensureScenariosPanel(page);
  const text = (await summary.textContent()) ?? '';
  return {
    obstacles: Number(/Obstacles (\d+)/.exec(text)?.[1] ?? '-1'),
    trafficLights: Number(/Traffic lights (\d+)/.exec(text)?.[1] ?? '-1'),
  };
}

export async function scenarioSection(root: Locator, title: string): Promise<Locator> {
  const heading = root.getByText(title, { exact: true });
  await expect(heading).toBeVisible();
  return heading.locator('xpath=..');
}

function numberTolerance(value: number): number {
  return Math.max(1e-4, Math.abs(value) * 1e-9);
}

export async function fillScenarioNumber(
  root: Locator,
  label: string,
  value: number,
): Promise<void> {
  const input = root.getByLabel(label, { exact: true });
  await expect(input, `${label} input`).toBeVisible();
  await expect(input, `${label} input editable`).toBeEditable();
  await input.fill(String(value));
  await input.press('Enter').catch(() => undefined);
  await input.evaluate((element) => (element as HTMLElement).blur());
  await expect
    .poll(
      async () => {
        const actual = Number(await input.inputValue());
        return Math.abs(actual - value) <= numberTolerance(value);
      },
      { message: `${label} should equal ${value}` },
    )
    .toBe(true);
}

export async function readScenarioNumber(root: Locator, label: string): Promise<number> {
  const input = root.getByLabel(label, { exact: true });
  await expect(input, `${label} input`).toBeVisible();
  return Number(await input.inputValue());
}

export async function fillScenarioText(root: Locator, label: string, value: string): Promise<void> {
  const input = root.getByLabel(label, { exact: true });
  await expect(input, `${label} input`).toBeVisible();
  await input.fill(value);
  await expect(input).toHaveValue(value);
}

export async function selectScenarioField(
  root: Locator,
  label: string,
  value: string,
): Promise<void> {
  const select = root.getByLabel(label, { exact: true });
  await expect(select, `${label} select`).toBeVisible();
  await select.selectOption(value);
  await expect(select).toHaveValue(value);
}

export async function selectSceneTool(page: Page, tool: string): Promise<void> {
  const button = page.getByTestId(`scene-tool-${tool}`);
  await expect(button).toBeVisible();
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
}

export interface ScreenOffset {
  dx: number;
  dy: number;
}

/** Offset a projected screen point toward the canvas center (safe: stays inside map). */
export async function offsetTowardCenter(
  page: Page,
  lonLat: LngLatTuple,
  pixels: number,
  perpendicularRadians = 0,
): Promise<{ base: ScreenPoint; offset: ScreenPoint; d: ScreenOffset }> {
  const base = await projectRecipePoint(page, lonLat);
  const box = await page.getByTestId('maplibre-canvas').first().boundingBox();
  if (!box) throw new Error('maplibre canvas has no bounding box');
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const angle = Math.atan2(cy - base.y, cx - base.x) + perpendicularRadians;
  const dx = Math.cos(angle) * pixels;
  const dy = Math.sin(angle) * pixels;
  return { base, offset: { x: base.x + dx, y: base.y + dy }, d: { dx, dy } };
}

export async function clickScenarioWorldPoint(
  page: Page,
  lonLat: LngLatTuple,
  offset?: ScreenOffset,
): Promise<ScreenPoint> {
  const screen = await projectRecipePoint(page, lonLat);
  const point = offset ? { x: screen.x + offset.dx, y: screen.y + offset.dy } : screen;
  const hit = await page.evaluate(({ x, y }) => {
    const element = document.elementFromPoint(x, y);
    return element ? `${element.tagName}.${element.className}` : null;
  }, point);
  if (!hit || !hit.startsWith('CANVAS.')) {
    throw new Error(
      `Scenario point (${point.x.toFixed(1)}, ${point.y.toFixed(1)}) hit ${hit ?? 'nothing'} instead of the map canvas.`,
    );
  }
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  await page.mouse.up();
  return point;
}

export async function clickScenarioScreenPoint(page: Page, point: ScreenPoint): Promise<void> {
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  await page.mouse.up();
}

export async function beginNewScenarioDialog(
  page: Page,
  format: 'openscenario' | 'classic',
): Promise<void> {
  await page.getByTestId('menu-file').click();
  await page.getByTestId('menuitem-newScenario').click();
  const dialog = page.getByTestId('new-scenario-dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByTestId(`new-scenario-format-${format}`).check();
  await dialog.getByTestId('new-scenario-create').click();
  await expect(dialog).toBeHidden();
}

export async function chooseScenarioProjection(page: Page, projString: string): Promise<void> {
  const dialog = page.getByRole('dialog', { name: /Choose Coordinate System/ });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Custom PROJ' }).click();
  const input = dialog.locator('#custom-proj');
  await input.fill(projString);
  await expect(dialog.getByTestId('projection-resolved-value')).not.toContainText('—');
  await dialog.getByRole('button', { name: 'Use this projection' }).click();
  await expect(dialog).toBeHidden();
}

/**
 * Open a blank scenario workspace. With cancelProjectionFirst, the first
 * New Scenario attempt cancels the projection picker and is then re-run.
 */
export async function finishScenarioWorkspaceOpen(
  page: Page,
  recipe: ScenarioDrawRecipe,
): Promise<void> {
  await expect(page.getByTestId('status-app-mode')).toHaveText('Scene');
  await expect(page.getByTestId('scenario-title')).toHaveText(`untitled-${recipe.format}.json`);
  const summary = await ensureScenariosPanel(page);
  await expect(summary).toContainText(/Obstacles 0(?!\d)/);
  await expect(summary).toContainText(/Traffic lights 0(?!\d)/);
}

export async function openScenarioWorkspaceForEval(
  page: Page,
  recipe: ScenarioDrawRecipe,
  options: { cancelProjectionFirst?: boolean } = {},
): Promise<{ projectionDialogCancelled: boolean }> {
  if (!options.cancelProjectionFirst) {
    await openBlankScenarioWorkspace(page, recipe);
    return { projectionDialogCancelled: false };
  }
  await openBlankWorkspace(page);
  await beginNewScenarioDialog(page, recipe.format);
  const dialog = page.getByRole('dialog', { name: /Choose Coordinate System/ });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByTestId('status-app-mode')).toHaveText('Drawing');
  await expect(page.getByTestId('scenario-summary')).toHaveCount(0);
  await beginNewScenarioDialog(page, recipe.format);
  await chooseScenarioProjection(page, recipe.projection);
  await finishScenarioWorkspaceOpen(page, recipe);
  return { projectionDialogCancelled: true };
}

export interface ScenarioAuthorContext {
  page: Page;
  recipe: ScenarioDrawRecipe;
  panel: Locator;
  summary: Locator;
}

export async function prepareScenarioAuthoring(
  page: Page,
  recipe: ScenarioDrawRecipe,
): Promise<ScenarioAuthorContext> {
  await fitScenarioBounds(page, recipe.bounds);
  return {
    page,
    recipe,
    panel: mapWorkspaceInspector(page),
    summary: await ensureScenariosPanel(page),
  };
}

export async function fillEgoStart(
  ctx: ScenarioAuthorContext,
  options: { inspectorFix?: boolean } = {},
): Promise<{ placedErrorMeters: number }> {
  const { page, recipe, panel } = ctx;
  const start = recipe.ego.start!;
  await fitScenarioBounds(page, recipe.bounds);
  await selectSceneTool(page, 'setEgoStart');
  await clickScenarioWorldPoint(page, start.lonLat);
  const section = await scenarioSection(panel, 'Start (world meters)');
  const placedX = await readScenarioNumber(section, 'X');
  const placedY = await readScenarioNumber(section, 'Y');
  const errorMeters = Math.hypot(placedX - start.x, placedY - start.y);
  if (options.inspectorFix !== false) {
    await fillScenarioNumber(section, 'X', start.x);
    await fillScenarioNumber(section, 'Y', start.y);
    if (start.h !== undefined) await fillScenarioNumber(section, 'Heading (rad)', start.h);
    if (start.z !== undefined) await fillScenarioNumber(section, 'Z', start.z);
  }
  return { placedErrorMeters: errorMeters };
}

export async function fillEgoEnd(ctx: ScenarioAuthorContext): Promise<void> {
  const { page, recipe, panel } = ctx;
  const end = recipe.ego.end;
  if (!end) return;
  await fitScenarioBounds(page, recipe.bounds);
  await selectSceneTool(page, 'setEgoEnd');
  await clickScenarioWorldPoint(page, end.lonLat);
  const section = await scenarioSection(panel, 'End (world meters)');
  await fillScenarioNumber(section, 'X', end.x);
  await fillScenarioNumber(section, 'Y', end.y);
  if (end.h !== undefined) await fillScenarioNumber(section, 'End heading (rad)', end.h);
  if (end.z !== undefined) await fillScenarioNumber(section, 'End Z', end.z);
}

export async function fillEgoWaypoint(
  ctx: ScenarioAuthorContext,
  index: number,
  options: { skipX?: boolean } = {},
): Promise<{ placedX: number; placedY: number; expectedX: number; expectedY: number }> {
  const { page, recipe, panel } = ctx;
  const waypoint = recipe.ego.waypoints[index]!;
  await fitScenarioBounds(page, recipe.bounds);
  await selectSceneTool(page, 'addWaypoint');
  await clickScenarioWorldPoint(page, waypoint.lonLat);
  const rowNumber = index + 1;
  const placedX = await readScenarioNumber(panel, `Point ${rowNumber} X`);
  const placedY = await readScenarioNumber(panel, `Point ${rowNumber} Y`);
  if (!options.skipX) await fillScenarioNumber(panel, `Point ${rowNumber} X`, waypoint.x);
  await fillScenarioNumber(panel, `Point ${rowNumber} Y`, waypoint.y);
  if (waypoint.h !== undefined) {
    await fillScenarioNumber(panel, `Point ${rowNumber} heading`, waypoint.h);
  }
  if (waypoint.z !== undefined) {
    await fillScenarioNumber(panel, `Point ${rowNumber} Z`, waypoint.z);
  }
  return { placedX, placedY, expectedX: waypoint.x, expectedY: waypoint.y };
}

export async function fillEgoParkingAndMovement(ctx: ScenarioAuthorContext): Promise<void> {
  const { recipe, panel } = ctx;
  const ego = recipe.ego;
  if (ego.parkingPoint) {
    const parking = await scenarioSection(panel, 'Parking point');
    await parking.getByRole('button', { name: 'Add parking point' }).click();
    await fillScenarioNumber(parking, 'Parking point X', ego.parkingPoint.x);
    await fillScenarioNumber(parking, 'Parking point Y', ego.parkingPoint.y);
    if (ego.parkingPoint.h !== undefined) {
      await fillScenarioNumber(parking, 'Parking point heading (rad)', ego.parkingPoint.h);
    }
    if (ego.parkingPoint.z !== undefined) {
      await fillScenarioNumber(parking, 'Parking point Z', ego.parkingPoint.z);
    }
  }
  const movement = await scenarioSection(panel, 'Movement');
  if (ego.startVelocity !== undefined) {
    await fillScenarioNumber(movement, 'Initial speed (m/s)', ego.startVelocity);
  }
  if (ego.startAcceleration !== undefined) {
    await fillScenarioNumber(movement, 'Initial acceleration', ego.startAcceleration);
  }
}

export function obstacleTool(obstacle: Pick<ScenarioRecipeObstacle, 'kind'>): string {
  switch (obstacle.kind) {
    case 'vehicle':
      return 'placeVehicle';
    case 'bicycle':
      return 'placeBicycle';
    case 'pedestrian':
      return 'placePedestrian';
    case 'staticObstacle':
    case 'miscObject':
    case 'unknown':
      return 'placeStatic';
    default:
      return 'placeStatic';
  }
}

/** Fill obstacle Inspector fields to the recipe values (assumes entity is selected). */
export async function fillObstacleCommonFields(
  page: Page,
  recipe: ScenarioDrawRecipe,
  obstacle: ScenarioRecipeObstacle,
): Promise<void> {
  const panel = mapWorkspaceInspector(page);
  if (recipe.format === 'openscenario') {
    await fillScenarioText(panel, 'Name', obstacle.name);
  }
  await selectScenarioField(panel, 'Type', obstacle.kind);
  if (recipe.format === 'openscenario' && obstacle.category !== undefined) {
    await selectScenarioField(panel, 'Category', obstacle.category);
  }
  await fillScenarioNumber(panel, 'Apollo ID', obstacle.apolloId);
  await fillScenarioNumber(panel, 'X', obstacle.position.x);
  await fillScenarioNumber(panel, 'Y', obstacle.position.y);
  if (obstacle.position.h !== undefined) {
    await fillScenarioNumber(panel, 'Heading (rad)', obstacle.position.h);
  }
  await fillScenarioNumber(panel, 'Length', obstacle.dimensions.length);
  await fillScenarioNumber(panel, 'Width', obstacle.dimensions.width);
  await fillScenarioNumber(panel, 'Height', obstacle.dimensions.height);
  await fillScenarioNumber(panel, 'Initial speed (m/s)', obstacle.initialSpeed);
  if (recipe.format === 'classic') {
    await selectScenarioField(panel, 'Trigger', obstacle.triggerType);
    if (obstacle.triggerType !== 'NA' && obstacle.triggerValue !== undefined) {
      await fillScenarioNumber(panel, 'Trigger value', obstacle.triggerValue);
    }
  }
}

export async function addTrajectoryVertex(page: Page): Promise<void> {
  const panel = mapWorkspaceInspector(page);
  const section = await scenarioSection(panel, 'Trajectory vertices (world meters)');
  await section.getByRole('button', { name: 'Add vertex', exact: true }).click();
}

export async function fillTrajectoryVertex(
  page: Page,
  recipe: ScenarioDrawRecipe,
  obstacle: ScenarioRecipeObstacle,
  index = 0,
): Promise<void> {
  const panel = mapWorkspaceInspector(page);
  const vertex = obstacle.trajectory[index];
  if (!vertex) return;
  const number = index + 1;
  await fillScenarioNumber(panel, `Point ${number} X`, vertex.x);
  await fillScenarioNumber(panel, `Point ${number} Y`, vertex.y);
  if (vertex.h !== undefined) {
    await fillScenarioNumber(panel, `Point ${number} heading`, vertex.h);
  }
  if (recipe.format === 'openscenario') {
    if (vertex.v !== undefined) {
      await fillScenarioNumber(panel, `Point ${number} velocity v`, vertex.v);
    }
  } else if (vertex.speed !== undefined) {
    await fillScenarioNumber(panel, `Point ${number} speed`, vertex.speed);
  }
}

export async function authorTrajectoryFromRecipe(
  page: Page,
  recipe: ScenarioDrawRecipe,
  obstacle: ScenarioRecipeObstacle,
): Promise<void> {
  if (obstacle.trajectory.length === 0) return;
  if (obstacle.trajectory.length > 1) {
    throw new Error(
      `authorTrajectoryFromRecipe only handles single-vertex recipes (got ${obstacle.trajectory.length}); use the retrace helper for multi-vertex trajectories.`,
    );
  }
  await addTrajectoryVertex(page);
  await fillTrajectoryVertex(page, recipe, obstacle, 0);
}

export interface ScenarioExportVerification {
  exported: ExportedScenario;
  semanticDiffs: string[];
  rawExtraDiffs: string[];
  summary: { obstacles: number; trafficLights: number };
  ok: boolean;
  details: string[];
}

export async function verifyScenarioExportAgainstRecipe(
  page: Page,
  recipe: ScenarioDrawRecipe,
): Promise<ScenarioExportVerification> {
  const summary = await readScenarioSummaryCounts(page);
  const exported = await exportScenarioDocument(page, recipe.name);
  const parsed: unknown = JSON.parse(exported.text);
  const semanticDiffs = diffScenarioSemantics(recipe, parsed);
  const rawExtraDiffs = diffScenarioRawExtras(recipe, parsed);
  const details: string[] = [];
  if (semanticDiffs.length > 0) details.push(...semanticDiffs.map((diff) => `semantic: ${diff}`));
  if (rawExtraDiffs.length > 0) details.push(...rawExtraDiffs.map((diff) => `raw: ${diff}`));
  if (summary.obstacles !== recipe.obstacles.length) {
    details.push(`obstacle count expected ${recipe.obstacles.length}, got ${summary.obstacles}`);
  }
  if (summary.trafficLights !== recipe.trafficLights.length) {
    details.push(
      `traffic light count expected ${recipe.trafficLights.length}, got ${summary.trafficLights}`,
    );
  }
  return {
    exported,
    semanticDiffs,
    rawExtraDiffs,
    summary,
    ok: details.length === 0,
    details,
  };
}
