import { expect, type Locator, type Page } from '@playwright/test';
import { test } from './fixtures/app';
import {
  authorTrajectoryFromRecipe,
  beginNewScenarioDialog,
  chooseScenarioProjection,
  clearMapSelection,
  clickLaneForConnect,
  clickLaneUntilSelected,
  clickScenarioScreenPoint,
  clickScenarioWorldPoint,
  drawLaneWithOptions,
  drawLineWithOptions,
  drawPolygonWithOptions,
  ErrorInjectionRecorder,
  expandMapLayerGroup,
  fillEgoEnd,
  fillEgoParkingAndMovement,
  fillEgoStart,
  fillEgoWaypoint,
  fillObstacleCommonFields,
  fillScenarioNumber,
  finishScenarioWorkspaceOpen,
  formatSummaryTable,
  mapInspector,
  maxEndpointErrorMeters,
  maxGeometryErrorMeters,
  obstacleTool,
  offsetTowardCenter,
  openConnectLanes,
  openScenarioWorkspaceForEval,
  prepareMapConnectView,
  prepareScenarioAuthoring,
  pressUndo,
  readInspectorGeometryPoints,
  readLaneWidthFields,
  readScenarioNumber,
  readScenarioSummaryCounts,
  refitMapRecipe,
  scenarioSection,
  selectFirstMapEntityOfType,
  selectMapEntityInTree,
  selectScenarioField,
  selectSceneTool,
  setLaneWidthFields,
  startElementTool,
  statusEntityCount,
  verifyMapExportAgainstRecipe,
  verifyScenarioExportAgainstRecipe,
  waitForEntityCount,
  writeErrorFrequencyResults,
  type ErrorSuiteResult,
  type InjectedErrorRecord,
  type ScenarioAuthorContext,
} from './helpers/errorInjection';
import {
  exportMapText,
  fitRecipe,
  installBlankDrawInit,
  loadMapRecipe,
  openBlankWorkspace,
  openLayersPanel,
  projectRecipePoint,
  reimportApolloText,
  type ExportedMapText,
} from './helpers/blankMapDraw';
import { readMockState } from './helpers/mocks';
import {
  fitScenarioBounds,
  installScenarioInit,
  loadScenarioRecipe,
  patchScenarioViaForm,
  type ScenarioRecipeObstacle,
} from './helpers/scenarioReplay';

const completedSuites: ErrorSuiteResult[] = [];

const SIMPLE_OPENSCENARIO = '66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221';
const CLASSIC_SCENARIO = '665f4cd8d151dbe34bb51fc9__6477374fc3480dbe79552358';

function failedRecords(records: InjectedErrorRecord[]): InjectedErrorRecord[] {
  return records.filter((entry) => !entry.recovered);
}

function describeFailures(records: InjectedErrorRecord[]): string {
  return records
    .map(
      (entry) =>
        `${entry.id} (${entry.category} via ${entry.recoveryMethod}): ${entry.verificationDetail}`,
    )
    .join('\n');
}

async function expectObstacleCount(summary: Locator, count: number): Promise<void> {
  await expect
    .poll(
      async () => Number(/Obstacles (\d+)/.exec((await summary.textContent()) ?? '')?.[1] ?? -1),
      { timeout: 10_000 },
    )
    .toBe(count);
}

async function expectTrafficLightCount(summary: Locator, count: number): Promise<void> {
  await expect
    .poll(
      async () =>
        Number(/Traffic lights (\d+)/.exec((await summary.textContent()) ?? '')?.[1] ?? -1),
      { timeout: 10_000 },
    )
    .toBe(count);
}

/** Press Ctrl+Z until a scenario predicate holds; returns the undo depth used. */
async function undoScenarioUntil(
  page: Page,
  predicate: () => Promise<boolean>,
  maxSteps = 4,
): Promise<number> {
  for (let step = 1; step <= maxSteps; step += 1) {
    await pressUndo(page);
    await page.waitForTimeout(120);
    if (await predicate()) return step;
  }
  return maxSteps;
}

function topologyValue(page: Page, label: string): Locator {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return mapInspector(page)
    .locator('span', { hasText: new RegExp(`^${escaped}$`) })
    .locator('xpath=following-sibling::span[1]');
}

async function directChildAttached(
  page: Page,
  sectionTestId: string,
  childId: string,
): Promise<boolean> {
  return page.evaluate(
    ({ sectionTestId, childId }) => {
      const root = document.querySelector('[data-testid="layer-tree"]');
      if (!root) return false;
      const inner = root.querySelector(`[data-testid="${sectionTestId}"]`);
      const parentRow = inner?.closest('[role="treeitem"][aria-level]');
      if (!parentRow) return false;
      const rows = Array.from(root.querySelectorAll<HTMLElement>('[role="treeitem"][aria-level]'));
      const parentIndex = rows.indexOf(parentRow as HTMLElement);
      if (parentIndex < 0) return false;
      const parentLevel = Number(parentRow.getAttribute('aria-level'));
      for (let index = parentIndex + 1; index < rows.length; index += 1) {
        const row = rows[index]!;
        const level = Number(row.getAttribute('aria-level'));
        if (level <= parentLevel) return false;
        const entity = row.querySelector<HTMLElement>('[data-entity-id]');
        if (level === parentLevel + 1 && entity?.getAttribute('data-entity-id') === childId) {
          return true;
        }
      }
      return false;
    },
    { sectionTestId, childId },
  );
}

/** Drag a lane row onto road_1/section_1 in the LayerTree (small-tree variant). */
async function dragLaneIntoRoadSection(page: Page, laneId: string, roadId: string): Promise<void> {
  const tree = await openLayersPanel(page);
  await expandMapLayerGroup(page, 'lane');
  await expandMapLayerGroup(page, 'road');
  const roadNode = tree.locator(`[data-entity-id="${roadId}"]`);
  await expect(roadNode).toBeVisible();
  const roadRow = roadNode.locator(
    'xpath=ancestor-or-self::*[@role="treeitem" and @aria-level][1]',
  );
  if ((await roadRow.getAttribute('aria-expanded')) !== 'true') {
    await roadNode.click();
    await expect(roadRow).toHaveAttribute('aria-expanded', 'true');
  }
  const sectionTestId = `layer-tree-node-section-section:${roadId}:section_1`;
  const sectionInner = tree.getByTestId(sectionTestId);
  await expect(sectionInner).toBeVisible();
  const source = tree.locator(`[data-entity-id="${laneId}"]`);
  await expect(source).toBeVisible();
  const sourceRow = source.locator(
    'xpath=ancestor-or-self::*[@role="treeitem" and @aria-level][1]',
  );
  const targetRow = sectionInner.locator(
    'xpath=ancestor-or-self::*[@role="treeitem" and @aria-level][1]',
  );

  for (const sourceX of [18, 56, 84, 32]) {
    for (const targetX of [40, 56, 84, 32]) {
      const sourceBox = await sourceRow.boundingBox();
      const targetBox = await targetRow.boundingBox();
      if (!sourceBox || !targetBox) throw new Error('LayerTree drag endpoints are not visible');
      const sx = sourceBox.x + Math.min(Math.max(sourceX, 8), sourceBox.width - 8);
      const sy = sourceBox.y + sourceBox.height / 2;
      const ex = targetBox.x + Math.min(Math.max(targetX, 8), targetBox.width - 8);
      const ey = targetBox.y + targetBox.height * 0.52;
      await page.mouse.move(sx, sy);
      await page.mouse.down({ button: 'left' });
      try {
        await page.mouse.move(sx + 8, sy, { steps: 4 });
        await page.mouse.move((sx + ex) / 2, (sy + ey) / 2, { steps: 8 });
        await page.mouse.move(ex, ey, { steps: 16 });
        await page.waitForTimeout(180);
        await page.mouse.move(ex + 1, ey, { steps: 2 });
        await page.waitForTimeout(180);
        await page.mouse.up({ button: 'left' });
      } catch (error) {
        await page.mouse.up({ button: 'left' }).catch(() => undefined);
        throw error;
      }
      await page.waitForTimeout(160);
      const sectionRow = sectionInner.locator(
        'xpath=ancestor-or-self::*[@role="treeitem" and @aria-level][1]',
      );
      if ((await sectionRow.getAttribute('aria-expanded')) !== 'true') {
        await sectionInner.click().catch(() => undefined);
        await page.waitForTimeout(140);
      }
      if (await directChildAttached(page, sectionTestId, laneId)) return;
    }
  }
  throw new Error(`could not drag ${laneId} into ${roadId}`);
}

// ─── map: demo ────────────────────────────────────────────────────────────

test('map demo: injects and recovers from human errors across lanes, signs and export', async ({
  ams,
  page,
}) => {
  test.setTimeout(240_000);
  void ams;
  const suiteName = 'map-demo';
  const startedAt = Date.now();
  const recorder = new ErrorInjectionRecorder(page, suiteName);
  const recipe = loadMapRecipe('demo');
  const lane = recipe.lanes[0]!;
  const line = recipe.lines[0]!;
  const toleranceMeters = 0.6;

  await installBlankDrawInit(page);
  await openBlankWorkspace(page);
  await fitRecipe(page, recipe);
  await openLayersPanel(page);
  await refitMapRecipe(page, recipe);
  await expect(page.getByTestId('status-editor-mode')).toHaveText('Idle');

  // E1: wrong element tool (stop sign polyline instead of lane bezier)
  await recorder.run({
    id: 'map-demo-01',
    domain: 'map',
    stage: 'main-lanes',
    operation: 'lane',
    category: 'wrong-tool',
    description: 'Selected the Stop Sign tool instead of the Lane tool and placed one anchor.',
    injection: 'element-stopSign → drawPolyline, click one canvas point, then Esc.',
    async inject() {
      await startElementTool(page, 'stopSign', 'drawPolyline', 'Draw: Polyline');
      const point = await projectRecipePoint(page, lane.points[0]!);
      await page.mouse.click(point.x, point.y);
      await expect(page.getByTestId('status-editor-mode')).toHaveText('Draw: Polyline');
      return point;
    },
    async observe() {
      const mode = (await page.getByTestId('status-editor-mode').textContent())?.trim();
      return `editor mode=${mode}; entity count=${await statusEntityCount(page)}`;
    },
    async recover() {
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('status-editor-mode')).toHaveText('Idle');
      return { method: 'escape', undoDepth: 0 };
    },
    async verify() {
      const count = await statusEntityCount(page);
      return { ok: count === 0, detail: `entity count=${count}` };
    },
    detectedBy: 'status',
    uxGap:
      'All element tools look and behave alike; selecting the wrong element silently enters a valid drawing mode with no task-aware hint.',
  });

  // E2: click outside canvas (Inspector) while a draw tool is active
  await recorder.run({
    id: 'map-demo-02',
    domain: 'map',
    stage: 'main-lanes',
    operation: 'lane',
    category: 'click-outside',
    description: 'Clicked the Inspector panel while the Lane Bezier tool was active.',
    injection: 'Lane → Bezier, click Inspector panel center, then Esc to cancel the draft.',
    async inject() {
      await page.getByTestId('element-lane').click();
      await page.getByTestId('lane-option-controls').waitFor({ state: 'visible' });
      await page.getByTestId('draw-tool-lane-drawBezier').click();
      await expect(page.getByTestId('status-editor-mode')).toHaveText('Draw: Bezier');
      const box = await mapInspector(page).boundingBox();
      if (!box) throw new Error('Inspector panel has no bounding box');
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      return box;
    },
    async observe() {
      const mode = (await page.getByTestId('status-editor-mode').textContent())?.trim();
      return `editor mode=${mode} after outside click; entities=${await statusEntityCount(page)}`;
    },
    async recover() {
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('status-editor-mode')).toHaveText('Idle');
      return { method: 'escape', undoDepth: 0 };
    },
    async verify() {
      const count = await statusEntityCount(page);
      return { ok: count === 0, detail: `entity count=${count}` };
    },
    detectedBy: 'status',
    uxGap:
      'The draft stays armed after clicking outside the canvas; only Esc/Enter leaves it, and there is no "draft cancelled" notice.',
  });

  // E3: accidental double-click commits the lane early (2 anchors instead of 8)
  await recorder.run({
    id: 'map-demo-03',
    domain: 'map',
    stage: 'main-lanes',
    operation: 'lane',
    category: 'double-click',
    description:
      'Accidental double-click on the second anchor committed the lane after only two anchors.',
    injection: 'Lane → Bezier, click anchor 1, double-click anchor 2 → early commit; Ctrl+Z.',
    async inject() {
      await drawLaneWithOptions(page, lane, {
        widthMeters: lane.widthMeters,
        commit: 'double-click-second',
      });
      await waitForEntityCount(page, 1);
      return 2;
    },
    async observe() {
      return `entity count=${await statusEntityCount(page)}; lane committed after 2 of ${lane.points.length} anchors`;
    },
    async recover() {
      await pressUndo(page);
      await expect.poll(async () => statusEntityCount(page)).toBe(0);
      return { method: 'undo', undoDepth: 1 };
    },
    async verify() {
      const count = await statusEntityCount(page);
      return { ok: count === 0, detail: `entity count=${count}` };
    },
    detectedBy: 'visual',
    uxGap:
      'Any bezier with ≥2 anchors commits on double-click with no confirmation or minimum-anchor warning; undo is the only recovery.',
  });

  // E4: anchor misclick (24 px offset) then undo + redraw
  let offsetErrorBefore = 0;
  await recorder.run({
    id: 'map-demo-04',
    domain: 'map',
    stage: 'main-lanes',
    operation: 'lane',
    category: 'misclick-offset',
    description:
      'Placed one lane anchor 24 px off the intended position while drawing the main lane.',
    injection:
      'Lane → Bezier with anchor #7 offset (+24, 0) px, Enter; inspect then Undo + redraw.',
    async inject() {
      await drawLaneWithOptions(page, lane, {
        widthMeters: lane.widthMeters,
        offset: { index: 7, dx: 24, dy: 0 },
      });
      await waitForEntityCount(page, 1);
      await selectMapEntityInTree(page, 'lane', 'lane_1');
      const geometry = await readInspectorGeometryPoints(page);
      const endpoints = [geometry.first!, geometry.last!];
      offsetErrorBefore = maxEndpointErrorMeters(endpoints, lane.points, recipe.projection);
      return geometry;
    },
    async observe() {
      return `endpoint error after click=${offsetErrorBefore.toFixed(2)} m (tolerance ${toleranceMeters} m)`;
    },
    async recover() {
      await pressUndo(page);
      await expect.poll(async () => statusEntityCount(page)).toBe(0);
      await clearMapSelection(page);
      await drawLaneWithOptions(page, lane, { widthMeters: lane.widthMeters });
      await waitForEntityCount(page, 1);
      return { method: 'delete-redraw', undoDepth: 1 };
    },
    async verify() {
      await selectMapEntityInTree(page, 'lane', 'lane_1');
      const geometry = await readInspectorGeometryPoints(page);
      const error = maxEndpointErrorMeters(
        [geometry.first!, geometry.last!],
        lane.points,
        recipe.projection,
      );
      return {
        ok: error <= toleranceMeters,
        detail: `redrawn endpoint error=${error.toFixed(2)} m (tol ${toleranceMeters})`,
      };
    },
    detectedBy: 'inspector',
    uxGap:
      'A 24 px anchor slip is accepted silently; the mismatch is only visible in the Inspector coordinates or after export.',
  });

  // E5: wrong lane width option (3.75 m instead of 3.50 m) then Inspector width correction
  let wrongWidthFields = { left: 0, right: 0 };
  await recorder.run({
    id: 'map-demo-05',
    domain: 'map',
    stage: 'main-lanes',
    operation: 'lane',
    category: 'wrong-option',
    description:
      'Picked a 3.75 m lane width instead of the recipe 3.50 m while redrawing the lane.',
    injection:
      'Undo correct lane, select 3.75 m width preset, redraw, then set Left/Right Width to 1.75 m.',
    async inject() {
      await pressUndo(page);
      await expect.poll(async () => statusEntityCount(page)).toBe(0);
      await clearMapSelection(page);
      await drawLaneWithOptions(page, lane, { widthMeters: 3.75 });
      await waitForEntityCount(page, 1);
      await selectMapEntityInTree(page, 'lane', 'lane_1');
      wrongWidthFields = await readLaneWidthFields(page);
      return wrongWidthFields;
    },
    async observe({ left, right }: { left: number; right: number }) {
      return `Inspector Left/Right Width=${left.toFixed(3)}/${right.toFixed(3)} m (intended ${(lane.widthMeters / 2).toFixed(3)} m)`;
    },
    async recover() {
      await setLaneWidthFields(page, lane.widthMeters / 2);
      return { method: 'inspector-fix', undoDepth: 0 };
    },
    async verify() {
      const fields = await readLaneWidthFields(page);
      const expected = lane.widthMeters / 2;
      const ok =
        Math.abs(fields.left - expected) <= 0.005 && Math.abs(fields.right - expected) <= 0.005;
      return {
        ok,
        detail: `Left/Right Width=${fields.left.toFixed(3)}/${fields.right.toFixed(3)} m`,
      };
    },
    detectedBy: 'inspector',
    uxGap:
      'Lane width is a toolbar preset that silently persists across drawings; no warning that it differs from the previous/expected width.',
  });

  // E6: accidentally delete the correct lane, then undo
  let laneGeometryBeforeDelete: Array<{ x: number; y: number }> = [];
  await recorder.run({
    id: 'map-demo-06',
    domain: 'map',
    stage: 'main-lanes',
    operation: 'lane',
    category: 'delete-undo',
    description: 'Selected the correct lane in the LayerTree and pressed Delete by mistake.',
    injection: 'Select lane_1 in LayerTree → Delete key; then Ctrl+Z.',
    async inject() {
      await clearMapSelection(page);
      await selectMapEntityInTree(page, 'lane', 'lane_1');
      const geometry = await readInspectorGeometryPoints(page);
      laneGeometryBeforeDelete = [geometry.first!, geometry.last!];
      await page.keyboard.press('Delete');
      await expect.poll(async () => statusEntityCount(page)).toBe(0);
      return geometry;
    },
    async observe() {
      return `lane deleted; entity count=${await statusEntityCount(page)}`;
    },
    async recover() {
      await pressUndo(page);
      await expect.poll(async () => statusEntityCount(page)).toBe(1);
      return { method: 'undo', undoDepth: 1 };
    },
    async verify() {
      await clearMapSelection(page);
      await selectMapEntityInTree(page, 'lane', 'lane_1');
      const geometry = await readInspectorGeometryPoints(page);
      const error = maxEndpointErrorMeters(
        [geometry.first!, geometry.last!],
        [
          [laneGeometryBeforeDelete[0]!.x, laneGeometryBeforeDelete[0]!.y],
          [laneGeometryBeforeDelete[1]!.x, laneGeometryBeforeDelete[1]!.y],
        ],
        recipe.projection,
      );
      const widths = await readLaneWidthFields(page);
      const ok = error <= 1e-3 && Math.abs(widths.left - lane.widthMeters / 2) <= 0.005;
      return {
        ok,
        detail: `restored geometry delta=${error.toFixed(4)} m, width=${widths.left.toFixed(3)}`,
      };
    },
    detectedBy: 'status',
    uxGap:
      'Delete removes the selected entity instantly (no confirmation); undo restores it but leaves the Inspector selection cleared.',
  });

  // E7: click near the map panel edge while a tool is active
  let edgeHitElement = '';
  await recorder.run({
    id: 'map-demo-07',
    domain: 'map',
    stage: 'small-elements',
    operation: 'stopSign',
    category: 'panel-edge',
    description:
      'Clicked 2 px inside the map canvas edge while the Stop Sign polyline tool was active.',
    injection: 'Stop Sign → drawPolyline, click 2 px from the canvas left edge; observe; Esc.',
    async inject() {
      await startElementTool(page, 'stopSign', 'drawPolyline', 'Draw: Polyline');
      const box = await page.getByTestId('maplibre-canvas').first().boundingBox();
      if (!box) throw new Error('maplibre canvas has no bounding box');
      const x = box.x + 2;
      const y = box.y + box.height / 2;
      edgeHitElement =
        (await page.evaluate(
          ({ px, py }) => {
            const element = document.elementFromPoint(px, py);
            return element
              ? `${element.tagName}.${String(element.className).slice(0, 24)}`
              : 'none';
          },
          { px: x, py: y },
        )) ?? 'none';
      await page.mouse.click(x, y);
      return { x, y };
    },
    async observe() {
      const mode = (await page.getByTestId('status-editor-mode').textContent())?.trim();
      return `edge click hit ${edgeHitElement}; mode=${mode}; entities=${await statusEntityCount(page)}`;
    },
    async recover() {
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('status-editor-mode')).toHaveText('Idle');
      return { method: 'escape', undoDepth: 0 };
    },
    async verify() {
      const count = await statusEntityCount(page);
      return { ok: count === 1, detail: `entity count=${count} (lane preserved)` };
    },
    detectedBy: 'status',
    uxGap:
      'Clicks near the canvas edge have no edge-snap or draggable-vertex feedback; an accidental edge click is indistinguishable from an intended anchor.',
  });

  // E8: stop sign point misclick (24 px) then undo + redraw
  await refitMapRecipe(page, recipe);
  let stopSignErrorBefore = 0;
  await recorder.run({
    id: 'map-demo-08',
    domain: 'map',
    stage: 'small-elements',
    operation: 'stopSign',
    category: 'misclick-offset',
    description: 'Placed the second stop-sign point 24 px below the intended stop line.',
    injection:
      'Stop Sign → drawPolyline with point #2 offset (+0, +24) px; inspect; Undo + redraw.',
    async inject() {
      const before = await statusEntityCount(page);
      await drawLineWithOptions(page, line, {
        frame: false,
        offset: { index: 1, dx: 0, dy: 24 },
      });
      await waitForEntityCount(page, before + 1, { exact: false });
      await selectFirstMapEntityOfType(page, 'stopSign');
      const geometry = await readInspectorGeometryPoints(page);
      stopSignErrorBefore = maxGeometryErrorMeters(
        recipe.projection,
        geometry.all.length > 0 ? geometry.all : [geometry.first!, geometry.last!],
        line.points,
      );
      return { before, geometry };
    },
    async observe() {
      return `stop line max vertex error=${stopSignErrorBefore.toFixed(2)} m (tolerance ${toleranceMeters} m)`;
    },
    async recover({ before }: { before: number }) {
      await pressUndo(page);
      await expect.poll(async () => statusEntityCount(page)).toBe(before);
      await clearMapSelection(page);
      await refitMapRecipe(page, recipe);
      await drawLineWithOptions(page, line, { frame: false });
      await waitForEntityCount(page, before + 1, { exact: false });
      return { method: 'delete-redraw', undoDepth: 1 };
    },
    async verify() {
      await clearMapSelection(page);
      await selectFirstMapEntityOfType(page, 'stopSign');
      const geometry = await readInspectorGeometryPoints(page);
      const error = maxGeometryErrorMeters(
        recipe.projection,
        geometry.all.length > 0 ? geometry.all : [geometry.first!, geometry.last!],
        line.points,
      );
      return {
        ok: error <= toleranceMeters,
        detail: `redrawn stop line max error=${error.toFixed(2)} m (tol ${toleranceMeters})`,
      };
    },
    detectedBy: 'visual',
    uxGap:
      'Short line elements (stop lines) have a small click target on the full-map view; offset clicks are accepted silently and only undo/redraw fixes them.',
  });

  // E9: cancel export projection dialog then redo export
  let recoveredExport: ExportedMapText | null = null;
  let recoveredReimportStatus = '';
  await recorder.run({
    id: 'map-demo-09',
    domain: 'map',
    stage: 'export',
    operation: 'export',
    category: 'cancel-dialog',
    description: 'Cancelled the Choose Coordinate System dialog on the first export attempt.',
    injection: 'File → Export Apollo Text → Cancel in projection dialog, then rerun export.',
    async inject() {
      const before = (await readMockState(page)).downloads.length;
      await page.getByTestId('menu-file').click();
      await page.getByTestId('menuitem-exportApolloText').click();
      const dialog = page.getByRole('dialog', { name: /Choose Coordinate System/ });
      await expect(dialog).toBeVisible();
      await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
      await expect(dialog).toBeHidden();
      const after = (await readMockState(page)).downloads.length;
      return { before, after };
    },
    async observe({ before, after }: { before: number; after: number }) {
      return `export cancelled; downloads ${before}→${after}`;
    },
    async recover() {
      recoveredExport = await exportMapText(page, recipe.projection);
      recoveredReimportStatus = await reimportApolloText(
        page,
        'demo-error-recovery.txt',
        recoveredExport.text,
      );
      return { method: 'rerun-tool', undoDepth: 0 };
    },
    async verify() {
      const ok =
        recoveredExport !== null &&
        recoveredReimportStatus.includes('lane=1') &&
        recoveredReimportStatus.includes('road=0');
      return {
        ok,
        detail: `exported bytes=${recoveredExport?.size ?? 0}, reimport="${recoveredReimportStatus.trim()}"`,
      };
    },
    detectedBy: 'status',
    uxGap:
      'Cancelling the projection dialog returns silently to the canvas with no notice that export did not run.',
  });

  const verification = await verifyMapExportAgainstRecipe(
    page,
    recipe,
    {
      laneIndices: [0],
      lineIndices: [{ element: 'stopSign', recipeIndex: 0 }],
      toleranceMeters,
    },
    recoveredExport
      ? { existing: { exported: recoveredExport, reimportStatus: recoveredReimportStatus } }
      : {},
  );

  const result: ErrorSuiteResult = {
    suite: suiteName,
    domain: 'map',
    target: recipe.name,
    entities: 2,
    operations: 9,
    errors: recorder.records,
    finalVerification: {
      ok: verification.ok,
      details: verification.details,
      metrics: verification.metrics,
    },
    durationMs: Date.now() - startedAt,
  };
  completedSuites.push(result);
  const { summary } = writeErrorFrequencyResults(completedSuites);
  console.log(`[error-recovery] ${suiteName} summary:\n${formatSummaryTable(summary)}`);

  expect(failedRecords(recorder.records), describeFailures(recorder.records)).toEqual([]);
  expect(verification.details, 'final exported/reimported map checks').toEqual([]);
  expect(verification.ok).toBe(true);
});

// ─── map: ParkingLot slice ────────────────────────────────────────────────

test('map ParkingLot slice: lanes, topology, road grouping, parking spaces and export recovery', async ({
  ams,
  page,
}) => {
  test.setTimeout(300_000);
  void ams;
  const suiteName = 'map-parkinglot-slice';
  const startedAt = Date.now();
  const recorder = new ErrorInjectionRecorder(page, suiteName);
  const recipe = loadMapRecipe('ParkingLot_V1.0');
  const lanes = recipe.lanes.slice(0, 3);
  const polygons = recipe.polygons.slice(0, 2);
  const toleranceMeters = 0.9;

  await installBlankDrawInit(page);
  await openBlankWorkspace(page);
  await fitRecipe(page, recipe);
  await openLayersPanel(page);
  await refitMapRecipe(page, recipe);
  await expect(page.getByTestId('status-editor-mode')).toHaveText('Idle');

  // E1: wrong element tool (crosswalk polygon instead of lane)
  await recorder.run({
    id: 'map-parking-01',
    domain: 'map',
    stage: 'main-lanes',
    operation: 'lane',
    category: 'wrong-tool',
    description:
      'Selected the Crosswalk polygon tool instead of the Lane tool and clicked one vertex.',
    injection: 'element-crosswalk → drawPolygon, click one canvas point, then Esc.',
    async inject() {
      await startElementTool(page, 'crosswalk', 'drawPolygon', 'Draw: Polygon');
      const point = await projectRecipePoint(page, polygons[0]!.points[0]!);
      await page.mouse.click(point.x, point.y);
      await expect(page.getByTestId('status-editor-mode')).toHaveText('Draw: Polygon');
      return point;
    },
    async observe() {
      return `mode=${(await page.getByTestId('status-editor-mode').textContent())?.trim()}, entities=${await statusEntityCount(page)}`;
    },
    async recover() {
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('status-editor-mode')).toHaveText('Idle');
      return { method: 'escape', undoDepth: 0 };
    },
    async verify() {
      const count = await statusEntityCount(page);
      return { ok: count === 0, detail: `entity count=${count}` };
    },
    detectedBy: 'status',
    uxGap:
      'An active polygon tool is only indicated by the toolbar button and edit-mode pill; no notice explains why nothing was committed on Esc.',
  });

  // E2: wrong lane width option (3.50 m instead of recipe 3.75 m)
  await recorder.run({
    id: 'map-parking-02',
    domain: 'map',
    stage: 'main-lanes',
    operation: 'lane',
    category: 'wrong-option',
    description: 'Drew lane_1 with the default 3.50 m width instead of the recipe 3.75 m.',
    injection:
      'Select 3.50 m preset, draw lane_1, then correct Left/Right Width to 1.875 m in Inspector.',
    async inject() {
      await refitMapRecipe(page, recipe);
      await drawLaneWithOptions(page, lanes[0]!, { widthMeters: 3.5 });
      await waitForEntityCount(page, 1);
      await selectMapEntityInTree(page, 'lane', 'lane_1');
      return readLaneWidthFields(page);
    },
    async observe({ left, right }: { left: number; right: number }) {
      return `lane_1 half widths=${left.toFixed(3)}/${right.toFixed(3)} m (intended 1.875 m)`;
    },
    async recover() {
      await setLaneWidthFields(page, lanes[0]!.widthMeters / 2);
      return { method: 'inspector-fix', undoDepth: 0 };
    },
    async verify() {
      const fields = await readLaneWidthFields(page);
      const ok =
        Math.abs(fields.left - lanes[0]!.widthMeters / 2) <= 0.005 &&
        Math.abs(fields.right - lanes[0]!.widthMeters / 2) <= 0.005;
      return { ok, detail: `half widths=${fields.left.toFixed(3)}/${fields.right.toFixed(3)} m` };
    },
    detectedBy: 'inspector',
    uxGap:
      'Toolbar width presets default to 3.50 m even when the source map lanes are 3.75 m; the mismatch is silent until export/review.',
  });

  // E3: lane_2 anchor misclick (24 px) then undo + redraw
  let lane2ErrorBefore = 0;
  await recorder.run({
    id: 'map-parking-03',
    domain: 'map',
    stage: 'main-lanes',
    operation: 'lane',
    category: 'misclick-offset',
    description: 'Placed lane_2 end anchor 24 px off the intended point.',
    injection: 'Lane → Bezier with anchor #2 offset (+24, 0) px; inspect; Undo + redraw.',
    async inject() {
      await clearMapSelection(page);
      const before = await statusEntityCount(page);
      await refitMapRecipe(page, recipe);
      await drawLaneWithOptions(page, lanes[1]!, {
        widthMeters: lanes[1]!.widthMeters,
        offset: { index: 1, dx: 24, dy: 0 },
      });
      await waitForEntityCount(page, before + 1, { exact: false });
      await selectMapEntityInTree(page, 'lane', 'lane_2');
      const geometry = await readInspectorGeometryPoints(page);
      lane2ErrorBefore = maxEndpointErrorMeters(
        [geometry.first!, geometry.last!],
        lanes[1]!.points,
        recipe.projection,
      );
      return { before };
    },
    async observe() {
      return `lane_2 endpoint error=${lane2ErrorBefore.toFixed(2)} m (tolerance ${toleranceMeters} m)`;
    },
    async recover({ before }: { before: number }) {
      await pressUndo(page);
      await expect.poll(async () => statusEntityCount(page)).toBe(before);
      await clearMapSelection(page);
      await refitMapRecipe(page, recipe);
      await drawLaneWithOptions(page, lanes[1]!, { widthMeters: lanes[1]!.widthMeters });
      await waitForEntityCount(page, before + 1, { exact: false });
      return { method: 'delete-redraw', undoDepth: 1 };
    },
    async verify() {
      await clearMapSelection(page);
      await selectMapEntityInTree(page, 'lane', 'lane_2');
      const geometry = await readInspectorGeometryPoints(page);
      const error = maxEndpointErrorMeters(
        [geometry.first!, geometry.last!],
        lanes[1]!.points,
        recipe.projection,
      );
      return { ok: error <= toleranceMeters, detail: `redrawn lane_2 error=${error.toFixed(2)} m` };
    },
    detectedBy: 'inspector',
    uxGap:
      'Lane endpoints have no snapping/ghost preview; a 24 px slip is only detectable through coordinates or export.',
  });

  // Draw lane_3 normally with the recipe width.
  await clearMapSelection(page);
  await refitMapRecipe(page, recipe);
  const beforeLane3 = await statusEntityCount(page);
  await drawLaneWithOptions(page, lanes[2]!, { widthMeters: lanes[2]!.widthMeters });
  await waitForEntityCount(page, beforeLane3 + 1, { exact: false });

  // E4: wrong source lane in Connect Lanes mode, cancelled with Esc, then rerun correctly
  await recorder.run({
    id: 'map-parking-04',
    domain: 'map',
    stage: 'topology',
    operation: 'topology',
    category: 'wrong-topology',
    description:
      'Clicked lane_3 as the Connect Lanes source instead of lane_1, then cancelled with Esc.',
    injection:
      'Connect Lanes → select lane_3 (wrong source) → Esc; reopen and connect lane_1→lane_2.',
    async inject() {
      await clearMapSelection(page);
      await prepareMapConnectView(page, recipe);
      await openConnectLanes(page);
      await clickLaneUntilSelected(page, lanes[2]!, 'lane_3');
      const successors = ((await topologyValue(page, 'Successors').textContent()) ?? '').trim();
      return successors;
    },
    async observe(successors: string) {
      return `pending Connect Lanes source=lane_3 (intended lane_1); lane_3 Successors=${successors}`;
    },
    async recover() {
      const connectButton = page.getByTestId('action-connectLanes');
      await page.keyboard.press('Escape');
      await expect(connectButton).toHaveAttribute('aria-pressed', 'false');
      await clearMapSelection(page);
      await prepareMapConnectView(page, recipe);
      await openConnectLanes(page);
      await clickLaneUntilSelected(page, lanes[0]!, 'lane_1');
      await clickLaneForConnect(page, lanes[1]!, connectButton);
      await expect(connectButton).toHaveAttribute('aria-pressed', 'false');
      return { method: 'rerun-tool', undoDepth: 0 };
    },
    async verify() {
      const successors = ((await topologyValue(page, 'Successors').textContent()) ?? '').trim();
      const ok = successors.includes('lane_2') && !successors.includes('lane_3');
      return { ok, detail: `lane_1 Successors=${successors}` };
    },
    detectedBy: 'inspector',
    uxGap:
      'Esc exits Connect Lanes entirely (dropping the pending pick) rather than only cancelling the pending source; the wrong first lane is only visible in the Inspector.',
  });

  // E5: accidental double-click on "+ Road" creates two roads, then undo
  await recorder.run({
    id: 'map-parking-05',
    domain: 'map',
    stage: 'road-grouping',
    operation: 'road',
    category: 'double-click',
    description: 'Double-clicked LayerTree "+ Road" and created road_1 and road_2.',
    injection: 'Two rapid clicks on LayerTree → Road; then Ctrl+Z once.',
    async inject() {
      await clearMapSelection(page);
      const tree = await openLayersPanel(page);
      const before = await statusEntityCount(page);
      const roadButton = tree.getByRole('button', { name: /^Road$/ });
      await roadButton.click();
      await roadButton.click();
      await page.waitForTimeout(180);
      await expandMapLayerGroup(page, 'road');
      const road2 = await tree.locator('[data-entity-id="road_2"]').count();
      const after = await statusEntityCount(page);
      return { before, after, road2 };
    },
    async observe({ before, after, road2 }: { before: number; after: number; road2: number }) {
      return `entity count ${before}→${after}; road_2 rows=${road2}`;
    },
    async recover() {
      await pressUndo(page);
      await clearMapSelection(page);
      return { method: 'undo', undoDepth: 1 };
    },
    async verify() {
      const tree = await openLayersPanel(page);
      await expandMapLayerGroup(page, 'road');
      const road1 = await tree.locator('[data-entity-id="road_1"]').count();
      const road2 = await tree.locator('[data-entity-id="road_2"]').count();
      return { ok: road1 === 1 && road2 === 0, detail: `road_1=${road1}, road_2=${road2}` };
    },
    detectedBy: 'visual',
    uxGap:
      'Road creation is a plain button with no single-flight guard; rapid clicks create orphan roads that only Undo removes.',
  });

  // Group lane_1 into road_1/section_1 (normal human drag, not an error).
  await dragLaneIntoRoadSection(page, 'lane_1', 'road_1');

  // E6: parking space vertex misclick (24 px) then undo + redraw
  let parkingErrorBefore = 0;
  await recorder.run({
    id: 'map-parking-06',
    domain: 'map',
    stage: 'parking-elements',
    operation: 'parkingSpace',
    category: 'misclick-offset',
    description: 'Placed the second vertex of parkingSpace_1 24 px off the intended corner.',
    injection:
      'Parking Space → drawPolygon with vertex #2 offset (+24, 0) px; inspect; Undo + redraw.',
    async inject() {
      await clearMapSelection(page);
      await refitMapRecipe(page, recipe);
      const before = await statusEntityCount(page);
      await drawPolygonWithOptions(page, polygons[0]!, {
        frame: false,
        offset: { index: 1, dx: 24, dy: 0 },
      });
      await waitForEntityCount(page, before + 1, { exact: false });
      const id = await selectFirstMapEntityOfType(page, 'parkingSpace');
      const geometry = await readInspectorGeometryPoints(page);
      parkingErrorBefore = maxGeometryErrorMeters(
        recipe.projection,
        geometry.all,
        polygons[0]!.points,
      );
      return { before, id };
    },
    async observe({ id }: { before: number; id: string }) {
      return `${id} max vertex error=${parkingErrorBefore.toFixed(2)} m (tolerance ${toleranceMeters} m)`;
    },
    async recover({ before }: { before: number; id: string }) {
      await pressUndo(page);
      await expect.poll(async () => statusEntityCount(page)).toBe(before);
      await clearMapSelection(page);
      await refitMapRecipe(page, recipe);
      await drawPolygonWithOptions(page, polygons[0]!, { frame: false });
      await waitForEntityCount(page, before + 1, { exact: false });
      return { method: 'delete-redraw', undoDepth: 1 };
    },
    async verify() {
      await clearMapSelection(page);
      await selectFirstMapEntityOfType(page, 'parkingSpace');
      const geometry = await readInspectorGeometryPoints(page);
      const error = maxGeometryErrorMeters(recipe.projection, geometry.all, polygons[0]!.points);
      return {
        ok: error <= toleranceMeters,
        detail: `redrawn parking space max error=${error.toFixed(2)} m (tol ${toleranceMeters})`,
      };
    },
    detectedBy: 'inspector',
    uxGap:
      'Small parking-space polygons on the map view have tiny corners; a 24 px slip places a corner in the neighbouring stall and is accepted silently.',
  });

  // E7: click near map panel edge while polygon tool is active
  await recorder.run({
    id: 'map-parking-07',
    domain: 'map',
    stage: 'parking-elements',
    operation: 'parkingSpace',
    category: 'panel-edge',
    description: 'Clicked 2 px inside the map canvas edge while the Parking Space tool was active.',
    injection: 'Parking Space → drawPolygon, click 2 px from the canvas right edge; observe; Esc.',
    async inject() {
      await refitMapRecipe(page, recipe);
      await startElementTool(page, 'parkingSpace', 'drawPolygon', 'Draw: Polygon');
      const box = await page.getByTestId('maplibre-canvas').first().boundingBox();
      if (!box) throw new Error('maplibre canvas has no bounding box');
      const x = box.x + box.width - 2;
      const y = box.y + box.height / 2;
      const hit = await page.evaluate(
        ({ px, py }) => {
          const element = document.elementFromPoint(px, py);
          return element ? `${element.tagName}.${String(element.className).slice(0, 24)}` : 'none';
        },
        { px: x, py: y },
      );
      await page.mouse.click(x, y);
      return { hit };
    },
    async observe({ hit }: { hit: string | null }) {
      return `edge click hit=${hit ?? 'none'}, entities=${await statusEntityCount(page)}`;
    },
    async recover() {
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('status-editor-mode')).toHaveText('Idle');
      return { method: 'escape', undoDepth: 0 };
    },
    async verify() {
      const tree = await openLayersPanel(page);
      const parkingCount = await tree
        .locator('[data-entity-type="parkingSpace"][data-entity-id]')
        .count();
      const ok = parkingCount === 1;
      return { ok, detail: `parkingSpace rows=${parkingCount}` };
    },
    detectedBy: 'status',
    uxGap:
      'Canvas-edge clicks while drawing can land under panel resize/gutter zones; no visual edge guard or draft outline in the empty canvas area.',
  });

  // Draw parkingSpace_2 normally, then E8: delete + undo parkingSpace_1.
  await clearMapSelection(page);
  await refitMapRecipe(page, recipe);
  const beforePark2 = await statusEntityCount(page);
  await drawPolygonWithOptions(page, polygons[1]!, { frame: false });
  await waitForEntityCount(page, beforePark2 + 1, { exact: false });

  let parkingBeforeDelete: Array<{ x: number; y: number }> = [];
  await recorder.run({
    id: 'map-parking-08',
    domain: 'map',
    stage: 'parking-elements',
    operation: 'parkingSpace',
    category: 'delete-undo',
    description: 'Deleted parkingSpace_1 with the Delete key by mistake and restored it with Undo.',
    injection: 'Select first parkingSpace row → Delete key; then Ctrl+Z.',
    async inject() {
      await clearMapSelection(page);
      await refitMapRecipe(page, recipe);
      await selectFirstMapEntityOfType(page, 'parkingSpace');
      const geometry = await readInspectorGeometryPoints(page);
      parkingBeforeDelete = geometry.all;
      const before = await statusEntityCount(page);
      await page.keyboard.press('Delete');
      await expect.poll(async () => statusEntityCount(page)).toBeLessThan(before);
      return { before, after: await statusEntityCount(page) };
    },
    async observe({ before, after }: { before: number; after: number }) {
      return `entity count ${before}→${after} after Delete`;
    },
    async recover({ before }: { before: number }) {
      await pressUndo(page);
      await expect.poll(async () => statusEntityCount(page)).toBe(before);
      return { method: 'undo', undoDepth: 1 };
    },
    async verify() {
      await clearMapSelection(page);
      await selectFirstMapEntityOfType(page, 'parkingSpace');
      const geometry = await readInspectorGeometryPoints(page);
      if (geometry.all.length !== parkingBeforeDelete.length) {
        return {
          ok: false,
          detail: `point count ${geometry.all.length} ≠ ${parkingBeforeDelete.length}`,
        };
      }
      let worst = 0;
      for (let index = 0; index < geometry.all.length; index += 1) {
        const current = geometry.all[index]!;
        const previous = parkingBeforeDelete[index]!;
        worst = Math.max(worst, Math.hypot(current.x - previous.x, current.y - previous.y));
      }
      return { ok: worst <= 1e-7, detail: `restored vertex delta=${worst.toExponential(2)}` };
    },
    detectedBy: 'status',
    uxGap:
      'Delete acts immediately on the selected parking space; undo restores the geometry but the user gets no confirmation that a related road/overlap view is unchanged.',
  });

  // E9: cancel export projection dialog then redo export
  let recoveredExport: ExportedMapText | null = null;
  let recoveredReimportStatus = '';
  await recorder.run({
    id: 'map-parking-09',
    domain: 'map',
    stage: 'export',
    operation: 'export',
    category: 'cancel-dialog',
    description: 'Cancelled the Choose Coordinate System dialog on the first export attempt.',
    injection: 'File → Export Apollo Text → Cancel, then rerun export.',
    async inject() {
      const before = (await readMockState(page)).downloads.length;
      await page.getByTestId('menu-file').click();
      await page.getByTestId('menuitem-exportApolloText').click();
      const dialog = page.getByRole('dialog', { name: /Choose Coordinate System/ });
      await expect(dialog).toBeVisible();
      await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
      await expect(dialog).toBeHidden();
      return { before, after: (await readMockState(page)).downloads.length };
    },
    async observe({ before, after }: { before: number; after: number }) {
      return `export cancelled; downloads ${before}→${after}`;
    },
    async recover() {
      recoveredExport = await exportMapText(page, recipe.projection);
      recoveredReimportStatus = await reimportApolloText(
        page,
        'parkinglot-error-recovery.txt',
        recoveredExport.text,
      );
      return { method: 'rerun-tool', undoDepth: 0 };
    },
    async verify() {
      const ok =
        recoveredExport !== null &&
        recoveredReimportStatus.includes('lane=3') &&
        recoveredReimportStatus.includes('road=1');
      return {
        ok,
        detail: `exported bytes=${recoveredExport?.size ?? 0}, reimport="${recoveredReimportStatus.trim()}"`,
      };
    },
    detectedBy: 'status',
    uxGap:
      'Export cancel gives no feedback; the user must notice no download happened and repeat File → Export.',
  });

  const verification = await verifyMapExportAgainstRecipe(
    page,
    recipe,
    {
      laneIndices: [0, 1, 2],
      polygonIndices: [
        { element: 'parkingSpace', recipeIndex: 0 },
        { element: 'parkingSpace', recipeIndex: 1 },
      ],
      topology: [{ fromLane: 1, toLane: 2 }],
      roadAssignments: [{ roadNumber: 1, laneNumbers: [1] }],
      toleranceMeters,
    },
    recoveredExport
      ? { existing: { exported: recoveredExport, reimportStatus: recoveredReimportStatus } }
      : {},
  );

  const result: ErrorSuiteResult = {
    suite: suiteName,
    domain: 'map',
    target: `${recipe.name} (lanes 1–3, parking spaces 1–2, road_1)`,
    entities: 6,
    operations: 12,
    errors: recorder.records,
    finalVerification: {
      ok: verification.ok,
      details: verification.details,
      metrics: verification.metrics,
    },
    durationMs: Date.now() - startedAt,
  };
  completedSuites.push(result);
  const { summary } = writeErrorFrequencyResults(completedSuites);
  console.log(`[error-recovery] ${suiteName} summary:\n${formatSummaryTable(summary)}`);

  expect(failedRecords(recorder.records), describeFailures(recorder.records)).toEqual([]);
  expect(verification.details, 'final exported/reimported ParkingLot slice checks').toEqual([]);
  expect(verification.ok).toBe(true);
});

// ─── scenario: simple OpenSCENARIO ────────────────────────────────────────

test('scenario OpenSCENARIO: injects and recovers from ego, obstacle, trajectory, event and export mistakes', async ({
  ams,
  page,
}) => {
  test.setTimeout(360_000);
  void ams;
  const suiteName = 'scenario-openscenario';
  const startedAt = Date.now();
  const recorder = new ErrorInjectionRecorder(page, suiteName);
  const recipe = loadScenarioRecipe(SIMPLE_OPENSCENARIO);
  const [obstacle0, obstacle1, obstacle2] = recipe.obstacles as [
    ScenarioRecipeObstacle,
    ScenarioRecipeObstacle,
    ScenarioRecipeObstacle,
  ];

  await installScenarioInit(page);
  await openBlankWorkspace(page);

  // E1: cancel projection dialog during scenario creation, then redo
  await recorder.run({
    id: 'scenario-01',
    domain: 'scenario',
    stage: 'create',
    operation: 'scenario',
    category: 'cancel-dialog',
    description:
      'Cancelled the projection picker during File → New Scenario, then re-ran creation.',
    injection:
      'File → New Scenario → OpenSCENARIO → Create → projection dialog → Cancel; then rerun.',
    async inject() {
      await beginNewScenarioDialog(page, recipe.format);
      const dialog = page.getByRole('dialog', { name: /Choose Coordinate System/ });
      await expect(dialog).toBeVisible();
      await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
      await expect(dialog).toBeHidden();
      return dialog;
    },
    async observe() {
      const mode = (await page.getByTestId('status-app-mode').textContent())?.trim();
      const summaries = await page.getByTestId('scenario-summary').count();
      return `app mode=${mode}, scenario summaries=${summaries} after cancel`;
    },
    async recover() {
      await beginNewScenarioDialog(page, recipe.format);
      await chooseScenarioProjection(page, recipe.projection);
      await finishScenarioWorkspaceOpen(page, recipe);
      return { method: 'rerun-tool', undoDepth: 0 };
    },
    async verify() {
      const mode = (await page.getByTestId('status-app-mode').textContent())?.trim();
      const title = (await page.getByTestId('scenario-title').textContent())?.trim();
      const counts = await readScenarioSummaryCounts(page);
      const ok =
        mode === 'Scene' &&
        title === `untitled-${recipe.format}.json` &&
        counts.obstacles === 0 &&
        counts.trafficLights === 0;
      return { ok, detail: `mode=${mode}, title=${title}, counts=${JSON.stringify(counts)}` };
    },
    detectedBy: 'status',
    uxGap:
      'Cancelling the scenario projection picker aborts New Scenario silently; the user has to notice the app stayed in Drawing mode.',
  });

  const ctx: ScenarioAuthorContext = await prepareScenarioAuthoring(page, recipe);
  const { panel, summary } = ctx;

  // E2: ego start misclick (22 px) then Inspector coordinate correction
  let egoStartError = 0;
  await recorder.run({
    id: 'scenario-02',
    domain: 'scenario',
    stage: 'ego',
    operation: 'ego',
    category: 'misclick-offset',
    description:
      'Placed ego start 22 px off the intended point, then corrected X/Y/H in the Inspector.',
    injection:
      'setEgoStart click 22 px toward canvas center from recipe start; correct X/Y/H via Inspector.',
    async inject() {
      const start = recipe.ego.start!;
      await fitScenarioBounds(page, recipe.bounds);
      await selectSceneTool(page, 'setEgoStart');
      const offset = await offsetTowardCenter(page, start.lonLat, 22);
      await clickScenarioWorldPoint(page, start.lonLat, offset.d);
      const section = await scenarioSection(panel, 'Start (world meters)');
      const placedX = await readScenarioNumber(section, 'X');
      const placedY = await readScenarioNumber(section, 'Y');
      egoStartError = Math.hypot(placedX - start.x, placedY - start.y);
      return { placedX, placedY };
    },
    async observe() {
      return `ego start placement error=${egoStartError.toFixed(2)} m`;
    },
    async recover() {
      const start = recipe.ego.start!;
      const section = await scenarioSection(panel, 'Start (world meters)');
      await fillScenarioNumber(section, 'X', start.x);
      await fillScenarioNumber(section, 'Y', start.y);
      if (start.h !== undefined) await fillScenarioNumber(section, 'Heading (rad)', start.h);
      if (start.z !== undefined) await fillScenarioNumber(section, 'Z', start.z);
      return { method: 'inspector-fix', undoDepth: 0 };
    },
    async verify() {
      const start = recipe.ego.start!;
      const section = await scenarioSection(panel, 'Start (world meters)');
      const x = await readScenarioNumber(section, 'X');
      const y = await readScenarioNumber(section, 'Y');
      const error = Math.hypot(x - start.x, y - start.y);
      return { ok: error <= 1e-3, detail: `ego start residual=${error.toExponential(2)} m` };
    },
    detectedBy: 'inspector',
    uxGap:
      'Ego start accepts any map click with no snap/ghost target; exact placement requires typing coordinates into the Inspector.',
  });

  await fillEgoEnd(ctx);

  // E3: wrong numeric value in waypoint X, corrected via Inspector
  let waypointWrongValue = 0;
  await recorder.run({
    id: 'scenario-03',
    domain: 'scenario',
    stage: 'ego',
    operation: 'waypoint',
    category: 'wrong-value',
    description:
      'Typed a wrong X value (+7.5 m) for ego waypoint 1 and corrected it in the Inspector.',
    injection:
      'Add waypoint 1, overwrite Point 1 X with recipe X + 7.5, then restore the recipe value.',
    async inject() {
      const waypoint = recipe.ego.waypoints[0]!;
      await fitScenarioBounds(page, recipe.bounds);
      await selectSceneTool(page, 'addWaypoint');
      await clickScenarioWorldPoint(page, waypoint.lonLat);
      const placed = await fillEgoWaypoint(ctx, 0, { skipX: true });
      await fillScenarioNumber(panel, 'Point 1 X', waypoint.x + 7.5);
      waypointWrongValue = await readScenarioNumber(panel, 'Point 1 X');
      return { waypoint, placed };
    },
    async observe({ waypoint }: { waypoint: { x: number } }) {
      return `Point 1 X=${waypointWrongValue.toFixed(3)} m (intended ${waypoint.x.toFixed(3)} m)`;
    },
    async recover() {
      const waypoint = recipe.ego.waypoints[0]!;
      await fillScenarioNumber(panel, 'Point 1 X', waypoint.x);
      return { method: 'inspector-fix', undoDepth: 0 };
    },
    async verify() {
      const waypoint = recipe.ego.waypoints[0]!;
      const x = await readScenarioNumber(panel, 'Point 1 X');
      const ok = Math.abs(x - waypoint.x) <= 1e-3;
      return { ok, detail: `Point 1 X=${x}` };
    },
    detectedBy: 'inspector',
    uxGap:
      'Numeric waypoint edits commit immediately with no range/plausibility warning; a mistyped value silently moves the route.',
  });

  await fillEgoWaypoint(ctx, 1);
  await fillEgoParkingAndMovement(ctx);

  // E4: wrong placement tool (pedestrian instead of vehicle) for obstacle 1127
  await recorder.run({
    id: 'scenario-04',
    domain: 'scenario',
    stage: 'obstacles',
    operation: 'vehicle',
    category: 'wrong-tool',
    description: 'Selected Place Pedestrian instead of Place Vehicle for obstacle 1127.',
    injection: 'scene-tool-placePedestrian click at 1127 position → wrong-kind entity; Ctrl+Z.',
    async inject() {
      await fitScenarioBounds(page, recipe.bounds);
      await selectSceneTool(page, 'placePedestrian');
      await clickScenarioWorldPoint(page, obstacle0.position.lonLat);
      await expectObstacleCount(summary, 1);
      const type = await panel.getByLabel('Type', { exact: true }).inputValue();
      return { type };
    },
    async observe({ type }: { type: string }) {
      return `obstacle created with Type=${type} (expected ${obstacle0.kind})`;
    },
    async recover() {
      const depth = await undoScenarioUntil(
        page,
        async () => (await readScenarioSummaryCounts(page)).obstacles === 0,
      );
      await expectObstacleCount(summary, 0);
      return { method: 'undo', undoDepth: depth };
    },
    async verify() {
      const counts = await readScenarioSummaryCounts(page);
      return { ok: counts.obstacles === 0, detail: `obstacles=${counts.obstacles}` };
    },
    detectedBy: 'inspector',
    uxGap:
      'Placement tools are unlabelled icon buttons differing only by avatar; picking the wrong one creates a valid wrong-kind entity without a warning.',
  });

  // E5: obstacle position misclick (24 px) then Inspector coordinate correction
  let obstacle0PlaceError = 0;
  await recorder.run({
    id: 'scenario-05',
    domain: 'scenario',
    stage: 'obstacles',
    operation: 'vehicle',
    category: 'misclick-offset',
    description:
      'Placed vehicle 1127 24 px off the intended position, then fixed X/Y/H in the Inspector.',
    injection: 'Place Vehicle click offset 24 px from 1127 position; correct X/Y/H via Inspector.',
    async inject() {
      await fitScenarioBounds(page, recipe.bounds);
      await selectSceneTool(page, obstacleTool(obstacle0));
      const offset = await offsetTowardCenter(page, obstacle0.position.lonLat, 24, 0.35);
      await clickScenarioWorldPoint(page, obstacle0.position.lonLat, offset.d);
      await expectObstacleCount(summary, 1);
      await expect(panel.getByLabel('Apollo ID', { exact: true })).toBeVisible();
      const x = await readScenarioNumber(panel, 'X');
      const y = await readScenarioNumber(panel, 'Y');
      obstacle0PlaceError = Math.hypot(x - obstacle0.position.x, y - obstacle0.position.y);
      return { x, y };
    },
    async observe() {
      return `1127 placement error=${obstacle0PlaceError.toFixed(2)} m`;
    },
    async recover() {
      await fillScenarioNumber(panel, 'X', obstacle0.position.x);
      await fillScenarioNumber(panel, 'Y', obstacle0.position.y);
      if (obstacle0.position.h !== undefined) {
        await fillScenarioNumber(panel, 'Heading (rad)', obstacle0.position.h);
      }
      return { method: 'inspector-fix', undoDepth: 0 };
    },
    async verify() {
      const x = await readScenarioNumber(panel, 'X');
      const y = await readScenarioNumber(panel, 'Y');
      const error = Math.hypot(x - obstacle0.position.x, y - obstacle0.position.y);
      return { ok: error <= 1e-3, detail: `1127 residual=${error.toExponential(2)} m` };
    },
    detectedBy: 'inspector',
    uxGap:
      'Obstacle placement accepts any click; the position is only accurate after typing X/Y in the Inspector.',
  });

  await fillObstacleCommonFields(page, recipe, obstacle0);

  // E6: wrong numeric dimension (Length 60 instead of 6)
  await recorder.run({
    id: 'scenario-06',
    domain: 'scenario',
    stage: 'obstacles',
    operation: 'vehicle',
    category: 'wrong-value',
    description:
      'Typed Length=60 instead of 6 for vehicle 1127, then corrected it in the Inspector.',
    injection: 'Inspector Length field overwritten with 60, then restored to 6.',
    async inject() {
      await fillScenarioNumber(panel, 'Length', 60);
      return readScenarioNumber(panel, 'Length');
    },
    async observe(value: number) {
      return `Length=${value} m (expected ${obstacle0.dimensions.length} m)`;
    },
    async recover() {
      await fillScenarioNumber(panel, 'Length', obstacle0.dimensions.length);
      return { method: 'inspector-fix', undoDepth: 0 };
    },
    async verify() {
      const value = await readScenarioNumber(panel, 'Length');
      return {
        ok: Math.abs(value - obstacle0.dimensions.length) <= 1e-4,
        detail: `Length=${value}`,
      };
    },
    detectedBy: 'inspector',
    uxGap: 'Dimension inputs accept implausible values (60 m car) without inline validation.',
  });

  await authorTrajectoryFromRecipe(page, recipe, obstacle0);

  // E7: accidentally add a dynamic event with wrong trigger/action, then delete it
  const eventCards = () =>
    scenarioSection(panel, 'Dynamic events').then((section) =>
      section
        .locator(':scope > div')
        .filter({ has: page.getByLabel('Event name', { exact: true }) }),
    );
  let wrongEventConfig = { trigger: '', action: '' };
  await recorder.run({
    id: 'scenario-07',
    domain: 'scenario',
    stage: 'events',
    operation: 'event',
    category: 'wrong-event',
    description:
      'Accidentally added a dynamic event to vehicle 1127 and set a Distance trigger with a Lane change action.',
    injection:
      'Dynamic events → Add event; Trigger type=Distance; Action type=Lane change; Delete event 1.',
    async inject() {
      const section = await scenarioSection(panel, 'Dynamic events');
      await section.getByRole('button', { name: 'Add event', exact: true }).click();
      const cards = await eventCards();
      await expect(cards).toHaveCount(1);
      const card = cards.first();
      await selectScenarioField(card, 'Trigger type', 'distance');
      await selectScenarioField(card, 'Action type', 'laneChange');
      wrongEventConfig = {
        trigger: await card.getByLabel('Trigger type', { exact: true }).inputValue(),
        action: await card.getByLabel('Action type', { exact: true }).inputValue(),
      };
      return wrongEventConfig;
    },
    async observe({ trigger, action }: { trigger: string; action: string }) {
      return `event created with trigger=${trigger}, action=${action} (recipe has 0 events)`;
    },
    async recover() {
      const section = await scenarioSection(panel, 'Dynamic events');
      await section.getByRole('button', { name: 'Delete event 1', exact: true }).click();
      return { method: 'delete', undoDepth: 0 };
    },
    async verify() {
      const cards = await eventCards();
      await expect(cards).toHaveCount(0);
      return { ok: true, detail: 'event card count=0' };
    },
    detectedBy: 'inspector',
    uxGap:
      'Add event immediately creates a valid default event; there is no cancel/dirty prompt, and wrong trigger/action combinations are accepted silently.',
  });

  // E8: add event then undo it
  await recorder.run({
    id: 'scenario-08',
    domain: 'scenario',
    stage: 'events',
    operation: 'event',
    category: 'wrong-event',
    description: 'Added an extra default event by mistake, then pressed Ctrl+Z.',
    injection: 'Dynamic events → Add event (default simulation-time event), then Ctrl+Z once.',
    async inject() {
      const section = await scenarioSection(panel, 'Dynamic events');
      await section.getByRole('button', { name: 'Add event', exact: true }).click();
      const cards = await eventCards();
      await expect(cards).toHaveCount(1);
      return 1;
    },
    async observe() {
      const cards = await eventCards();
      return `event cards=${await cards.count()} (recipe expects 0)`;
    },
    async recover() {
      // Ctrl+Z did not remove a freshly added event in this build; fall back to the trash button.
      const depth = await undoScenarioUntil(
        page,
        async () => (await (await eventCards()).count()) === 0,
        2,
      );
      if ((await (await eventCards()).count()) > 0) {
        const section = await scenarioSection(panel, 'Dynamic events');
        await section.getByRole('button', { name: 'Delete event 1', exact: true }).click();
      }
      return { method: 'delete', undoDepth: depth };
    },
    async verify() {
      const cards = await eventCards();
      await expect(cards).toHaveCount(0);
      return { ok: true, detail: 'event card count=0 after undo fallback + delete' };
    },
    detectedBy: 'visual',
    uxGap:
      'Ctrl+Z after Add event did not remove the new event (2 undo attempts); the icon-only trash button was required. Event edits also lack a cancel/dirty prompt.',
  });

  // E9: wrong placement tool (vehicle instead of static obstacle) for obstacle 3419
  await recorder.run({
    id: 'scenario-09',
    domain: 'scenario',
    stage: 'obstacles',
    operation: 'staticObstacle',
    category: 'wrong-kind',
    description:
      'Placed obstacle 3419 with Place Vehicle instead of Place Static, then undid and used the right tool.',
    injection:
      'scene-tool-placeVehicle click at 3419 position → vehicle entity; Ctrl+Z; Place Static.',
    async inject() {
      await fitScenarioBounds(page, recipe.bounds);
      await selectSceneTool(page, 'placeVehicle');
      await clickScenarioWorldPoint(page, obstacle1.position.lonLat);
      await expectObstacleCount(summary, 2);
      const type = await panel.getByLabel('Type', { exact: true }).inputValue();
      return { type };
    },
    async observe({ type }: { type: string }) {
      return `3419 created as Type=${type} (expected ${obstacle1.kind})`;
    },
    async recover() {
      const depth = await undoScenarioUntil(
        page,
        async () => (await readScenarioSummaryCounts(page)).obstacles === 1,
      );
      await expectObstacleCount(summary, 1);
      await fitScenarioBounds(page, recipe.bounds);
      await selectSceneTool(page, obstacleTool(obstacle1));
      await clickScenarioWorldPoint(page, obstacle1.position.lonLat);
      await expectObstacleCount(summary, 2);
      return { method: 'undo', undoDepth: depth };
    },
    async verify() {
      const type = await panel.getByLabel('Type', { exact: true }).inputValue();
      const counts = await readScenarioSummaryCounts(page);
      return {
        ok: type === obstacle1.kind && counts.obstacles === 2,
        detail: `Type=${type}, obstacles=${counts.obstacles}`,
      };
    },
    detectedBy: 'inspector',
    uxGap:
      'Vehicle and static cube tools both place at the click point; choosing the wrong tool produces a valid-looking obstacle of the wrong type until the Inspector is inspected.',
  });

  await fillObstacleCommonFields(page, recipe, obstacle1);
  await authorTrajectoryFromRecipe(page, recipe, obstacle1);

  // Place obstacle 3599 (vehicle) normally, fill fields, then inject trajectory double-click.
  await fitScenarioBounds(page, recipe.bounds);
  await selectSceneTool(page, obstacleTool(obstacle2));
  await clickScenarioWorldPoint(page, obstacle2.position.lonLat);
  await expectObstacleCount(summary, 3);
  await fillObstacleCommonFields(page, recipe, obstacle2);

  // E10: accidental double-click while stroking a trajectory for 3599 commits early
  await recorder.run({
    id: 'scenario-10',
    domain: 'scenario',
    stage: 'trajectories',
    operation: 'trajectory',
    category: 'double-click',
    description:
      'Accidentally double-clicked while stroking a trajectory for vehicle 3599, committing a 2-vertex trajectory.',
    injection:
      'scene-tool-drawTrajectory, click near 3599, then double-click a second point → early commit; Ctrl+Z.',
    async inject() {
      const vertex = obstacle2.trajectory[0]!;
      await fitScenarioBounds(page, recipe.bounds);
      await selectSceneTool(page, 'drawTrajectory');
      const p1 = await projectRecipePoint(page, vertex.lonLat);
      const offset = await offsetTowardCenter(page, vertex.lonLat, 42);
      const p2 = { x: p1.x + offset.d.dx, y: p1.y + offset.d.dy };
      await clickScenarioScreenPoint(page, p1);
      await page.mouse.click(p2.x, p2.y);
      await page.waitForTimeout(80);
      await page.mouse.dblclick(p2.x, p2.y);
      await expect(page.getByTestId('scene-tool-drawTrajectory')).toHaveAttribute(
        'aria-pressed',
        'false',
      );
      const point2Visible = await panel
        .getByLabel('Point 2 X', { exact: true })
        .isVisible()
        .catch(() => false);
      return { point2Visible };
    },
    async observe({ point2Visible }: { point2Visible: boolean }) {
      return `trajectory committed early; Point 2 row visible=${point2Visible} (expected 1-vertex recipe)`;
    },
    async recover() {
      const depth = await undoScenarioUntil(
        page,
        async () =>
          (await panel.getByLabel('Point 1 X', { exact: true }).count()) === 0 &&
          (await panel.getByLabel('Point 2 X', { exact: true }).count()) === 0,
      );
      return { method: 'undo', undoDepth: depth };
    },
    async verify() {
      const point1 = await panel.getByLabel('Point 1 X', { exact: true }).count();
      const point2 = await panel.getByLabel('Point 2 X', { exact: true }).count();
      const ok = point1 === 0 && point2 === 0;
      return { ok, detail: `Point 1 rows=${point1}, Point 2 rows=${point2}` };
    },
    detectedBy: 'inspector',
    uxGap:
      'Double-click commits the trajectory draft immediately (any 2 vertices) with no confirmation; the accidental trajectory is only visible as Moving=Yes / extra Point rows.',
  });

  await authorTrajectoryFromRecipe(page, recipe, obstacle2);

  // E11: accidental traffic light placement, then undo
  const [[minLon, minLat], [maxLon, maxLat]] = recipe.bounds;
  const emptyLonLat: [number, number] = [
    minLon + (maxLon - minLon) * 0.86,
    minLat + (maxLat - minLat) * 0.14,
  ];
  await recorder.run({
    id: 'scenario-11',
    domain: 'scenario',
    stage: 'traffic-lights',
    operation: 'trafficLight',
    category: 'wrong-tool',
    description: 'Selected Place Traffic Light by mistake and clicked the canvas.',
    injection: 'scene-tool-placeTrafficLight click at an empty point → traffic light; Ctrl+Z.',
    async inject() {
      await fitScenarioBounds(page, recipe.bounds);
      await selectSceneTool(page, 'placeTrafficLight');
      await clickScenarioWorldPoint(page, emptyLonLat);
      await expectTrafficLightCount(summary, 1);
      return 1;
    },
    async observe() {
      const counts = await readScenarioSummaryCounts(page);
      return `traffic lights=${counts.trafficLights} (recipe expects 0)`;
    },
    async recover() {
      const depth = await undoScenarioUntil(
        page,
        async () => (await readScenarioSummaryCounts(page)).trafficLights === 0,
      );
      await expectTrafficLightCount(summary, 0);
      return { method: 'undo', undoDepth: depth };
    },
    async verify() {
      const counts = await readScenarioSummaryCounts(page);
      return { ok: counts.trafficLights === 0, detail: `traffic lights=${counts.trafficLights}` };
    },
    detectedBy: 'status',
    uxGap:
      'Traffic-light creation is a single click with no confirmation; an accidental light joins the scenario until Undo.',
  });

  // Metadata / raw-only field form reconciliation (normal finalization step).
  await patchScenarioViaForm(page, recipe);
  const verification = await verifyScenarioExportAgainstRecipe(page, recipe);

  const result: ErrorSuiteResult = {
    suite: suiteName,
    domain: 'scenario',
    target: recipe.name,
    entities: recipe.obstacles.length + recipe.trafficLights.length + 1,
    operations: 11,
    errors: recorder.records,
    finalVerification: {
      ok: verification.ok,
      details: verification.details,
      metrics: {
        semanticDiffCount: verification.semanticDiffs.length,
        rawExtraDiffCount: verification.rawExtraDiffs.length,
        obstacles: verification.summary.obstacles,
        trafficLights: verification.summary.trafficLights,
        exportedBytes: verification.exported.size,
        wrongEventConfig: `${wrongEventConfig.trigger}/${wrongEventConfig.action}`,
      },
    },
    durationMs: Date.now() - startedAt,
  };
  completedSuites.push(result);
  const { summary: frequency } = writeErrorFrequencyResults(completedSuites);
  console.log(`[error-recovery] ${suiteName} summary:\n${formatSummaryTable(frequency)}`);

  expect(failedRecords(recorder.records), describeFailures(recorder.records)).toEqual([]);
  expect(verification.semanticDiffs, 'scenario semantic diffs').toEqual([]);
  expect(verification.rawExtraDiffs, 'scenario raw-extra diffs').toEqual([]);
  expect(verification.ok).toBe(true);
});

// ─── scenario: classic ────────────────────────────────────────────────────

test('scenario classic: injects and recovers from ego, obstacle and export mistakes', async ({
  ams,
  page,
}) => {
  test.setTimeout(240_000);
  void ams;
  const suiteName = 'scenario-classic';
  const startedAt = Date.now();
  const recorder = new ErrorInjectionRecorder(page, suiteName);
  const recipe = loadScenarioRecipe(CLASSIC_SCENARIO);
  const obstacle = recipe.obstacles[0]!;

  await installScenarioInit(page);
  await openScenarioWorkspaceForEval(page, recipe);
  const ctx = await prepareScenarioAuthoring(page, recipe);
  const { panel, summary } = ctx;

  await fillEgoStart(ctx);
  await fillEgoEnd(ctx);

  // E1: wrong placement tool (pedestrian instead of vehicle)
  await recorder.run({
    id: 'scenario-classic-01',
    domain: 'scenario',
    stage: 'obstacles',
    operation: 'vehicle',
    category: 'wrong-tool',
    description: 'Selected Place Pedestrian instead of Place Vehicle for the classic obstacle.',
    injection: 'scene-tool-placePedestrian click at obstacle position → pedestrian; Ctrl+Z.',
    async inject() {
      await fitScenarioBounds(page, recipe.bounds);
      await selectSceneTool(page, 'placePedestrian');
      await clickScenarioWorldPoint(page, obstacle.position.lonLat);
      await expectObstacleCount(summary, 1);
      return { type: await panel.getByLabel('Type', { exact: true }).inputValue() };
    },
    async observe({ type }: { type: string }) {
      return `obstacle Type=${type} (expected ${obstacle.kind})`;
    },
    async recover() {
      const depth = await undoScenarioUntil(
        page,
        async () => (await readScenarioSummaryCounts(page)).obstacles === 0,
      );
      await expectObstacleCount(summary, 0);
      return { method: 'undo', undoDepth: depth };
    },
    async verify() {
      const counts = await readScenarioSummaryCounts(page);
      return { ok: counts.obstacles === 0, detail: `obstacles=${counts.obstacles}` };
    },
    detectedBy: 'inspector',
    uxGap: 'Wrong placement tool creates a valid wrong-kind obstacle; only undo recovers.',
  });

  // E2: obstacle misclick position (22 px) then Inspector correction
  let classicPlaceError = 0;
  await recorder.run({
    id: 'scenario-classic-02',
    domain: 'scenario',
    stage: 'obstacles',
    operation: 'vehicle',
    category: 'misclick-offset',
    description:
      'Placed the classic obstacle 22 px off the intended position, then corrected X/Y/H in the Inspector.',
    injection: 'Place Vehicle offset 22 px from recipe position; correct X/Y/H via Inspector.',
    async inject() {
      await fitScenarioBounds(page, recipe.bounds);
      await selectSceneTool(page, obstacleTool(obstacle));
      const offset = await offsetTowardCenter(page, obstacle.position.lonLat, 22, 0.3);
      await clickScenarioWorldPoint(page, obstacle.position.lonLat, offset.d);
      await expectObstacleCount(summary, 1);
      await expect(panel.getByLabel('Apollo ID', { exact: true })).toBeVisible();
      const x = await readScenarioNumber(panel, 'X');
      const y = await readScenarioNumber(panel, 'Y');
      classicPlaceError = Math.hypot(x - obstacle.position.x, y - obstacle.position.y);
      return { x, y };
    },
    async observe() {
      return `classic obstacle placement error=${classicPlaceError.toFixed(2)} m`;
    },
    async recover() {
      await fillScenarioNumber(panel, 'X', obstacle.position.x);
      await fillScenarioNumber(panel, 'Y', obstacle.position.y);
      if (obstacle.position.h !== undefined) {
        await fillScenarioNumber(panel, 'Heading (rad)', obstacle.position.h);
      }
      return { method: 'inspector-fix', undoDepth: 0 };
    },
    async verify() {
      const x = await readScenarioNumber(panel, 'X');
      const y = await readScenarioNumber(panel, 'Y');
      const error = Math.hypot(x - obstacle.position.x, y - obstacle.position.y);
      return { ok: error <= 1e-2, detail: `residual=${error.toExponential(2)} m` };
    },
    detectedBy: 'inspector',
    uxGap:
      'Classic scenario coordinates span ~2.5 million meters; a 22 px click error is tens of meters and only fixable via Inspector typing.',
  });

  await fillObstacleCommonFields(page, recipe, obstacle);

  // E3: wrong dimension value then correct
  await recorder.run({
    id: 'scenario-classic-03',
    domain: 'scenario',
    stage: 'obstacles',
    operation: 'vehicle',
    category: 'wrong-value',
    description: 'Typed Width=20 instead of 2 for the classic obstacle, then corrected it.',
    injection: 'Inspector Width field overwritten with 20, then restored to 2.',
    async inject() {
      await fillScenarioNumber(panel, 'Width', 20);
      return readScenarioNumber(panel, 'Width');
    },
    async observe(value: number) {
      return `Width=${value} m (expected ${obstacle.dimensions.width} m)`;
    },
    async recover() {
      await fillScenarioNumber(panel, 'Width', obstacle.dimensions.width);
      return { method: 'inspector-fix', undoDepth: 0 };
    },
    async verify() {
      const value = await readScenarioNumber(panel, 'Width');
      return { ok: Math.abs(value - obstacle.dimensions.width) <= 1e-4, detail: `Width=${value}` };
    },
    detectedBy: 'inspector',
    uxGap: 'Dimension inputs accept arbitrary values without validation.',
  });

  await patchScenarioViaForm(page, recipe);
  const verification = await verifyScenarioExportAgainstRecipe(page, recipe);

  const result: ErrorSuiteResult = {
    suite: suiteName,
    domain: 'scenario',
    target: recipe.name,
    entities: recipe.obstacles.length + recipe.trafficLights.length + 1,
    operations: 6,
    errors: recorder.records,
    finalVerification: {
      ok: verification.ok,
      details: verification.details,
      metrics: {
        semanticDiffCount: verification.semanticDiffs.length,
        rawExtraDiffCount: verification.rawExtraDiffs.length,
        obstacles: verification.summary.obstacles,
        trafficLights: verification.summary.trafficLights,
        exportedBytes: verification.exported.size,
        classicPlaceErrorBeforeFixMeters: Number(classicPlaceError.toFixed(2)),
        obstacleId: obstacle.apolloId,
      },
    },
    durationMs: Date.now() - startedAt,
  };
  completedSuites.push(result);
  writeErrorFrequencyResults(completedSuites);

  expect(failedRecords(recorder.records), describeFailures(recorder.records)).toEqual([]);
  expect(verification.semanticDiffs, 'classic scenario semantic diffs').toEqual([]);
  expect(verification.rawExtraDiffs, 'classic scenario raw-extra diffs').toEqual([]);
  expect(verification.ok).toBe(true);
});

test.afterAll(() => {
  const { jsonPath, summary } = writeErrorFrequencyResults(completedSuites);
  console.log(`[error-recovery] results written to ${jsonPath}\n${formatSummaryTable(summary)}`);
});
