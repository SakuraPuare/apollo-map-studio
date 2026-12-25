import { type Locator, type Page } from '@playwright/test';
import { expect, test } from './fixtures/app';
import { selectors } from './helpers/selectors';

type Point = { x: number; y: number };
type CanvasTarget = Point & { xRatio: number; yRatio: number };
type SceneTool = 'select' | 'placeVehicle' | 'placeTrafficLight';

const SCENARIO_FILENAME = 'scene-selection-e2e.json';
const BASE_URL =
  process.env.PLAYWRIGHT_BASE_URL ??
  `http://127.0.0.1:${
    process.env.PLAYWRIGHT_PREVIEW_PORT ??
    process.env.PLAYWRIGHT_DEV_SERVER_PORT ??
    process.env.E2E_PORT ??
    4173
  }`;

test.use({
  baseURL: BASE_URL,
  viewport: { width: 1280, height: 800 },
  launchOptions: {
    args: [
      '--headless=new',
      '--disable-dev-shm-usage',
      '--ignore-gpu-blocklist',
      '--enable-webgl',
      '--use-gl=egl',
    ],
  },
});

test.describe('scene selection', () => {
  test('blank click and Escape clear scene selection while panning keeps it', async ({
    ams,
    page,
  }) => {
    await ams.gotoWorkspace();
    await ams.switchMode('scene');
    await ams.expectStatusField('app-mode', 'Scene');

    const canvas = await CanvasClickHelper.create(page);
    await loadBlankScenario(ams);
    await canvas.waitForScenarioFit();

    await selectSceneTool(page, 'placeVehicle');
    const vehiclePoint = await canvas.clickRatio(0.5, 0.55);
    await expectSceneSelection(page, 'vehicle');

    await canvas.clickRatio(0.15, 0.2);
    await expectNoSceneSelection(page);

    await clickSceneObjectNear(page, canvas, vehiclePoint, 'vehicle');
    await expectSceneSelection(page, 'vehicle');

    const panStart = await canvas.pointForRatio(0.5, 0.72);
    await canvas.drag(panStart, { x: panStart.x + 80, y: panStart.y });
    await canvas.waitForScenarioRender();
    await expectSceneSelection(page, 'vehicle');

    await pressEscapeOnBody(page);
    await expectNoSceneSelection(page);

    await selectVehicleRow(page);
    await expectSceneSelection(page, 'vehicle');

    await selectSceneTool(page, 'placeVehicle');
    await canvas.clickRatio(0.3, 0.35);
    await expectSceneSelection(page, 'vehicle');
    const sidebar = page.locator(selectors.workspace.panel('sidebar'));
    await expect(sidebar.locator('[aria-current="true"]')).toContainText('2 · vehicle');
    await expect(sidebar).toContainText('Obstacles 2');

    await pressEscapeOnBody(page);
    await expectNoSceneSelection(page);
  });

  test('traffic light selection clears on blank click and Escape', async ({ ams, page }) => {
    await ams.gotoWorkspace();
    await ams.switchMode('scene');
    await ams.expectStatusField('app-mode', 'Scene');

    const canvas = await CanvasClickHelper.create(page);
    await loadBlankScenario(ams);
    await canvas.waitForScenarioFit();

    await selectSceneTool(page, 'placeTrafficLight');
    const lightPoint = await canvas.clickRatio(0.5, 0.4);
    await expectSceneSelection(page, 'Signal ID');

    await canvas.clickRatio(0.15, 0.2);
    await expectNoSceneSelection(page);

    await clickSceneObjectNear(page, canvas, lightPoint, 'Signal ID');
    await expectSceneSelection(page, 'Signal ID');

    await pressEscapeOnBody(page);
    await expectNoSceneSelection(page);
  });
});

async function loadBlankScenario(ams: {
  page: Page;
  setNextPickerFiles(files: Array<{ name: string; mimeType: string; text: string }>): Promise<void>;
}) {
  await ams.setNextPickerFiles([
    {
      name: SCENARIO_FILENAME,
      mimeType: 'application/json',
      text: JSON.stringify(blankOpenScenario()),
    },
  ]);

  await ams.page.locator(selectors.menu.root('File')).click();
  await ams.page.locator(selectors.menu.item('openScenario')).click();
  await resolveProjectionIfRequested(ams.page);
  await expect(ams.page.getByText(/^Loaded /).first()).toBeVisible();
  await expect(ams.page.getByTestId('scenario-title')).toHaveText(SCENARIO_FILENAME);
}

async function resolveProjectionIfRequested(page: Page) {
  const loaded = page.getByText(/^Loaded /).first();
  const dialog = page.getByRole('dialog', { name: /Choose Coordinate System/ });
  const result = await Promise.race([
    loaded.waitFor({ state: 'visible', timeout: 15_000 }).then(() => 'loaded' as const),
    dialog.waitFor({ state: 'visible', timeout: 15_000 }).then(() => 'dialog' as const),
  ]);
  if (result !== 'dialog') return;

  const useProjection = dialog.getByRole('button', { name: /Use this projection/ });
  await expect(useProjection).toBeEnabled({ timeout: 10_000 });
  await useProjection.click();
  await expect(dialog).toBeHidden({ timeout: 10_000 });
}

function blankOpenScenario() {
  return {
    id: 'scene-selection-e2e',
    type: 'worldsim',
    mapId: 'scene-selection-map',
    tags: [],
    scenario: {
      roadNetwork: {
        logicFile: { filepath: 'maps/scene-selection' },
        trafficLights: [],
      },
      entities: { scenarioObjects: [] },
      storyboard: {
        init: { actions: { privates: [] } },
        stories: [],
        stopTrigger: {
          conditionGroups: [
            {
              conditions: [
                {
                  conditionEdge: 'none',
                  name: 'end',
                  byValueCondition: {
                    simulationTimeCondition: { rule: 'greaterOrEqual', value: 60 },
                  },
                },
              ],
            },
          ],
        },
      },
      autoCarInfo: {
        start: { x: 440000, y: 4410000, heading: 0 },
        end: { x: 440080, y: 4410040 },
        routingRequest: { waypoint: [] },
        startVelocity: 0,
        startAcceleration: 0,
      },
      gradingConfigInfo: {
        baseGradeConfigFile: 'grading_system/conf/grading_metrics_default.conf',
      },
    },
  };
}

async function selectSceneTool(page: Page, tool: SceneTool) {
  const button = page.locator(selectors.toolbar.sceneTool(tool));
  await expect(button).toBeVisible({ timeout: 15_000 });
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('scenario-title')).toHaveText(SCENARIO_FILENAME);
}

async function ensureScenarioBrowserOpen(page: Page) {
  await page.locator(selectors.activity.button('scenarios')).click();
  const sidebar = page.locator(selectors.workspace.panel('sidebar'));
  await expect(sidebar).toBeVisible();
  await expect(sidebar.getByTestId('scenario-title')).toHaveText(SCENARIO_FILENAME);
}

async function expectSceneSelection(page: Page, text: string) {
  await waitForInspectorText(page, text);
  await ensureScenarioBrowserOpen(page);
  await expect(
    page.locator(selectors.workspace.panel('sidebar')).locator('[aria-current="true"]'),
  ).toHaveCount(1);
}

async function expectNoSceneSelection(page: Page) {
  await ensureScenarioBrowserOpen(page);
  const inspector = page.locator(selectors.workspace.panel('inspector'));
  await expect(inspector).toContainText('Select an obstacle / traffic light / ego vehicle');
  await expect(
    page.locator(selectors.workspace.panel('sidebar')).locator('[aria-current="true"]'),
  ).toHaveCount(0);
}

async function selectVehicleRow(page: Page) {
  const row = page
    .locator(selectors.workspace.panel('sidebar'))
    .getByRole('button', { name: /1 · vehicle/ });
  await expect(row).toBeVisible();
  await row.click();
}

async function pressEscapeOnBody(page: Page) {
  await page.evaluate(() => {
    const active = document.activeElement;
    if (active instanceof HTMLElement) active.blur();
  });
  await page.keyboard.press('Escape');
}

async function clickSceneObjectNear(
  page: Page,
  canvas: CanvasClickHelper,
  base: Point,
  expectedInspectorText: string,
) {
  const offsets: Point[] = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: -3, y: 0 },
    { x: 0, y: 3 },
    { x: 0, y: -3 },
    { x: 6, y: 0 },
    { x: -6, y: 0 },
    { x: 0, y: 6 },
    { x: 0, y: -6 },
  ];

  for (const offset of offsets) {
    await canvas.click({ x: base.x + offset.x, y: base.y + offset.y });
    try {
      await waitForInspectorText(page, expectedInspectorText, 600);
      return;
    } catch {
      // Blank click cleared selection; keep scanning for the entity.
    }
  }

  throw new Error(`Could not select scene object with Inspector text: ${expectedInspectorText}`);
}

async function waitForInspectorText(page: Page, text: string, timeout = 10_000) {
  const expected = text.toLowerCase().replace(/\s+/g, '');
  await expect
    .poll(
      async () =>
        (
          await page
            .locator(selectors.workspace.panel('inspector'))
            .innerText()
            .catch(() => '')
        )
          .toLowerCase()
          .replace(/\s+/g, ''),
      { timeout },
    )
    .toContain(expected);
}

class CanvasClickHelper {
  private constructor(
    private readonly page: Page,
    private readonly canvas: Locator,
  ) {}

  static async create(page: Page): Promise<CanvasClickHelper> {
    await expect(page.locator(selectors.workspace.panel('map'))).toBeVisible({ timeout: 15_000 });
    const canvas = page.locator(selectors.map.host).locator('canvas.maplibregl-canvas').first();
    await expect(canvas).toBeVisible({ timeout: 30_000 });
    await page.waitForFunction(
      (selector) => {
        const node = document.querySelector<HTMLCanvasElement>(selector);
        if (!node || node.dataset.mapReady !== 'true') return false;
        const rect = node.getBoundingClientRect();
        return rect.width > 300 && rect.height > 300 && node.width > 0 && node.height > 0;
      },
      `${selectors.map.host} canvas.maplibregl-canvas`,
      { timeout: 30_000 },
    );
    return new CanvasClickHelper(page, canvas);
  }

  async clickRatio(xRatio: number, yRatio: number): Promise<CanvasTarget> {
    const point = await this.pointForRatio(xRatio, yRatio);
    await this.click(point);
    return { ...point, xRatio, yRatio };
  }

  async click(point: Point): Promise<void> {
    await this.expectPointInsideCanvas(point);
    await this.page.mouse.click(point.x, point.y);
  }

  async pointForRatio(xRatio: number, yRatio: number): Promise<Point> {
    const box = await this.canvas.boundingBox();
    if (!box) throw new Error('Map canvas did not have a bounding box');
    return {
      x: box.x + box.width * xRatio,
      y: box.y + box.height * yRatio,
    };
  }

  async drag(from: Point, to: Point): Promise<void> {
    await this.expectPointInsideCanvas(from);
    await this.expectPointInsideCanvas(to);
    await this.page.mouse.move(from.x, from.y);
    await this.page.mouse.down();
    await this.page.mouse.move(to.x, to.y, { steps: 8 });
    await this.page.mouse.up();
  }

  async waitForScenarioRender(): Promise<void> {
    await waitForAnimationFrames(this.page, 3);
  }

  /**
   * Scenario load triggers a 600ms fitBounds animation. Poll canvas
   * screenshots until the rendered map stops changing instead of sleeping
   * for a fixed duration.
   */
  async waitForScenarioFit(): Promise<void> {
    let previous = await this.canvas.screenshot();
    let stableChecks = 0;
    for (let attempt = 0; attempt < 60; attempt += 1) {
      await waitForAnimationFrames(this.page, 4);
      const current = await this.canvas.screenshot();
      if (current.equals(previous)) {
        stableChecks += 1;
        if (stableChecks >= 2) return;
      } else {
        stableChecks = 0;
      }
      previous = current;
    }
    throw new Error('Scenario map did not settle after fit');
  }

  private async expectPointInsideCanvas(point: Point): Promise<void> {
    const box = await this.canvas.boundingBox();
    if (!box) throw new Error('Map canvas did not have a bounding box');
    expect(point.x).toBeGreaterThanOrEqual(box.x);
    expect(point.x).toBeLessThanOrEqual(box.x + box.width);
    expect(point.y).toBeGreaterThanOrEqual(box.y);
    expect(point.y).toBeLessThanOrEqual(box.y + box.height);
  }
}

async function waitForAnimationFrames(page: Page, count: number): Promise<void> {
  await page.evaluate(
    (frames) =>
      new Promise<void>((resolve) => {
        const tick = (remaining: number) => {
          if (remaining <= 0) {
            resolve();
            return;
          }
          requestAnimationFrame(() => tick(remaining - 1));
        };
        tick(frames);
      }),
    count,
  );
}
