import { expect, type Locator, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
// Playwright transpiles tests without the app's `@` alias; relative src imports are required here.
// eslint-disable-next-line no-restricted-imports
import { parseScenario } from '../../../src/io/scenario/parse';
// eslint-disable-next-line no-restricted-imports
import { serializeScenario } from '../../../src/io/scenario/serialize';
// eslint-disable-next-line no-restricted-imports
import type {
  Dimensions,
  ObstacleKind,
  ScenarioDoc,
  ScenarioEgo,
  ScenarioEventAction,
  ScenarioFormat,
  ScenarioMeta,
  ScenarioObstacle,
  ScenarioTrafficLight,
  ScenarioTrigger,
  TrafficLightColor,
  TrafficLightState,
  TrajectoryVertex,
  TriggerType,
  WorldPoint,
} from '../../../src/types/scenario';
import {
  installBlankDrawInit,
  openBlankWorkspace,
  projectRecipePoint,
  type LngLatTuple,
} from './blankMapDraw';
import { readMockState } from './mocks';
import { diffScenarioJson } from './scenarioJsonDiff';

export { diffScenarioJson, type ScenarioJsonDiffOptions } from './scenarioJsonDiff';

// ─── recipe shape (mirrors scripts/draw-recipes/extract-scenarios.ts) ───────

export interface ScenarioRecipePoint extends WorldPoint {
  speed?: number;
  lonLat: LngLatTuple;
}

export interface ScenarioRecipeEvent {
  name: string;
  trigger: ScenarioTrigger | null;
  action: ScenarioEventAction;
  actions?: ScenarioEventAction[];
}

export interface ScenarioRecipeObstacle {
  name: string;
  apolloId: number;
  kind: ObstacleKind;
  category?: string;
  dimensions: Dimensions;
  position: ScenarioRecipePoint;
  initialSpeed: number;
  moving: boolean;
  trajectory: ScenarioRecipePoint[];
  triggerType: TriggerType;
  triggerValue?: number;
  events: ScenarioRecipeEvent[];
}

export interface ScenarioRecipeTrafficLight {
  signalId: string;
  location: ScenarioRecipePoint;
  triggerType: TriggerType;
  triggerValue?: number;
  initialColor: TrafficLightColor;
  initialBlink?: boolean;
  initialKeepTime?: number;
  stateGroup: TrafficLightState[];
}

export interface ScenarioRecipeEgo {
  start?: ScenarioRecipePoint;
  end?: ScenarioRecipePoint;
  waypoints: ScenarioRecipePoint[];
  startVelocity?: number;
  startAcceleration?: number;
  parkingPoint?: ScenarioRecipePoint;
}

export interface ScenarioDrawRecipe {
  schemaVersion: 1;
  name: string;
  source: { path: string; set: string; scenarioId: string; file: string };
  format: ScenarioFormat;
  map: {
    declared: string | null;
    name: string | null;
    projection: string;
    projectionSource: 'manifest' | 'typo-fix' | 'fallback';
  };
  projection: string;
  bounds: [[number, number], [number, number]];
  meta: ScenarioMeta;
  ego: ScenarioRecipeEgo;
  obstacles: ScenarioRecipeObstacle[];
  trafficLights: ScenarioRecipeTrafficLight[];
  rawExtras: { top: Record<string, unknown>; scenario: Record<string, unknown> };
  counts: {
    obstacles: number;
    trafficLights: number;
    events: number;
    trajectoryVertices: number;
    waypoints: number;
  };
  notes: string[];
}

export interface ScenarioRecipeManifestEntry {
  name: string;
  set: string;
  scenarioId: string;
  file: string;
  sourcePath: string;
  format: ScenarioFormat;
  mapDir: string | null;
  mapName: string | null;
  projection: string;
  projectionSource: ScenarioDrawRecipe['map']['projectionSource'];
  counts: ScenarioDrawRecipe['counts'];
  bytes: number;
  notes: string[];
}

// ─── artifacts / loading ──────────────────────────────────────────────────

const FIXTURE_SCENARIO_DIR = path.resolve(
  import.meta.dirname,
  '../fixtures/draw-recipes/scenarios',
);
const GENERATED_SCENARIO_DIR = path.resolve(process.cwd(), '.tmp/draw-recipes/scenarios');
export const EXPORTED_SCENARIO_DIR = path.resolve(
  process.cwd(),
  '.tmp/draw-recipes/exported/scenarios',
);
export const SCENARIO_SCREENSHOT_DIR = path.resolve(
  process.cwd(),
  '.tmp/draw-recipes/screenshots/scenarios',
);

export function loadScenarioRecipe(name: string): ScenarioDrawRecipe {
  const candidates = [
    path.join(FIXTURE_SCENARIO_DIR, `${name}.json`),
    path.join(GENERATED_SCENARIO_DIR, `${name}.json`),
  ];
  const found = candidates.find((candidate) => fs.existsSync(candidate));
  if (!found) {
    throw new Error(
      `Scenario draw recipe "${name}" not found. Run "node scripts/build-scenario-recipes.mjs" or commit tests/e2e/fixtures/draw-recipes/scenarios/${name}.json.`,
    );
  }
  const parsed: unknown = JSON.parse(fs.readFileSync(found, 'utf8'));
  if (!isScenarioDrawRecipe(parsed)) {
    throw new Error(`Invalid scenario draw recipe: ${found}`);
  }
  return parsed;
}

export function loadScenarioManifest(): ScenarioRecipeManifestEntry[] {
  const candidates = [
    path.join(GENERATED_SCENARIO_DIR, 'manifest.json'),
    path.join(FIXTURE_SCENARIO_DIR, 'manifest.json'),
  ];
  const manifestPath = candidates.find((candidate) => fs.existsSync(candidate));
  if (!manifestPath) {
    throw new Error(
      `Scenario recipe manifest not found. Run "node scripts/build-scenario-recipes.mjs" or commit tests/e2e/fixtures/draw-recipes/scenarios/manifest.json.`,
    );
  }
  return JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as ScenarioRecipeManifestEntry[];
}

function isScenarioDrawRecipe(value: unknown): value is ScenarioDrawRecipe {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return (
    record.schemaVersion === 1 &&
    typeof record.name === 'string' &&
    typeof record.projection === 'string' &&
    Array.isArray(record.bounds) &&
    Array.isArray(record.obstacles) &&
    Array.isArray(record.trafficLights) &&
    typeof record.ego === 'object' &&
    record.ego !== null
  );
}

// ─── small DOM / inspector utilities ──────────────────────────────────────

function inspector(page: Page): Locator {
  return page.getByTestId('workspace-panel-inspector');
}

async function formSection(panel: Locator, title: string): Promise<Locator> {
  const heading = panel.getByText(title, { exact: true });
  await expect(heading).toBeVisible();
  return heading.locator('xpath=..');
}

async function fillTextInput(input: Locator, value: string, label: string): Promise<void> {
  await expect(input, `${label} input`).toBeVisible();
  await input.fill(value);
  await expect(input, `${label} value`).toHaveValue(value);
}

interface FillNumberOptions {
  /** Force an input event when the displayed number already equals the target. */
  forceWhenEqual?: boolean;
}

async function fillNumberInput(
  input: Locator,
  value: number,
  label: string,
  options: FillNumberOptions = {},
): Promise<void> {
  await expect(input, `${label} input`).toBeVisible();
  await expect(input, `${label} input editable`).toBeEditable();
  const forceWhenEqual = options.forceWhenEqual ?? true;
  const currentText = await input.inputValue();
  if (forceWhenEqual && currentText !== '' && Number(currentText) === value) {
    // Some UI number fields display a fallback (e.g. 0 for an absent heading / trigger
    // value). The model only records the value when React sees a change event, so nudge
    // the input away and back before settling on the exact recipe value.
    await input.fill(String(value + 1));
  }
  await input.fill(String(value));
  await expect
    .poll(async () => Number(await input.inputValue()), {
      message: `${label} should equal ${value}`,
    })
    .toBeCloseTo(value, 4);
}

async function selectValue(select: Locator, value: string, label: string): Promise<void> {
  await expect(select, `${label} select`).toBeVisible();
  await select.selectOption(value);
  await expect(select, `${label} select value`).toHaveValue(value);
}

async function setOptionalCheckbox(
  box: Locator,
  desired: boolean | undefined,
  label: string,
): Promise<void> {
  await expect(box, `${label} checkbox`).toBeVisible();
  if (desired === undefined) return;
  const checked = await box.isChecked();
  if (desired) {
    if (!checked) await box.click();
  } else if (checked) {
    await box.click();
  } else {
    // An unchecked optional checkbox defaults to "unset"; toggling on and off records
    // an explicit `false`, matching source scenarios that carry `blink: false`.
    await box.click();
    await expect(box, `${label} checkbox toggled on`).toBeChecked();
    await box.click();
  }
  await expect(box, `${label} checkbox value`).toBeChecked({ checked: desired });
}

function obstacleSummaryPattern(count: number): RegExp {
  return new RegExp(`Obstacles ${count}(?!\\d)`);
}

function trafficLightSummaryPattern(count: number): RegExp {
  return new RegExp(`Traffic lights ${count}(?!\\d)`);
}

async function ensureScenariosPanel(page: Page): Promise<Locator> {
  const summary = page.getByTestId('scenario-summary');
  if (!(await summary.isVisible().catch(() => false))) {
    await page.getByTestId('activity-scenarios').click();
  }
  await expect(summary).toBeVisible();
  return summary;
}

async function selectSceneTool(page: Page, tool: string): Promise<void> {
  const button = page.getByTestId(`scene-tool-${tool}`);
  await expect(button).toBeVisible();
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
}

async function clickScenarioPoint(
  page: Page,
  lonLat: LngLatTuple,
): Promise<{ x: number; y: number }> {
  const screen = await projectRecipePoint(page, lonLat);
  const hit = await page.evaluate(({ x, y }) => {
    const element = document.elementFromPoint(x, y);
    return element ? `${element.tagName}.${element.className}` : null;
  }, screen);
  if (!hit || !hit.startsWith('CANVAS.')) {
    throw new Error(
      `Scenario point ${JSON.stringify(lonLat)} projects to ${screen.x.toFixed(1)},${screen.y.toFixed(1)} but hit ${hit ?? 'nothing'} instead of the map canvas; refit the camera first.`,
    );
  }
  await page.mouse.move(screen.x, screen.y);
  await page.mouse.down();
  await page.mouse.up();
  return screen;
}

async function chooseCustomProjection(page: Page, projString: string): Promise<void> {
  const dialog = page.getByRole('dialog', { name: /Choose Coordinate System/ });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Custom PROJ' }).click();
  const input = dialog.locator('#custom-proj');
  await input.fill(projString);
  await expect(dialog.getByTestId('projection-resolved-value')).not.toContainText('—');
  await dialog.getByRole('button', { name: 'Use this projection' }).click();
  await expect(dialog).toBeHidden();
}

// ─── page setup / scenario creation ───────────────────────────────────────

/** Install blank-workspace settings (snap/grid off) before the first navigation. */
export async function installScenarioInit(page: Page): Promise<void> {
  await installBlankDrawInit(page);
}

/**
 * Open a blank Drawing workspace and create a new scenario of the recipe's format
 * through File → New Scenario, choosing the recipe projection in the Custom PROJ dialog.
 */
export async function openBlankScenarioWorkspace(
  page: Page,
  recipe: ScenarioDrawRecipe,
): Promise<void> {
  await openBlankWorkspace(page);
  await page.getByTestId('menu-file').click();
  await page.getByTestId('menuitem-newScenario').click();
  const dialog = page.getByTestId('new-scenario-dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByTestId(`new-scenario-format-${recipe.format}`).check();
  await dialog.getByTestId('new-scenario-create').click();
  await expect(dialog).toBeHidden();

  const projDialog = page.getByRole('dialog', { name: /Choose Coordinate System/ });
  const summary = page.getByTestId('scenario-summary');
  const first = await Promise.race([
    projDialog.waitFor({ state: 'visible', timeout: 15_000 }).then(() => 'dialog' as const),
    summary.waitFor({ state: 'visible', timeout: 15_000 }).then(() => 'summary' as const),
  ]);
  if (first === 'dialog') {
    await chooseCustomProjection(page, recipe.projection);
  }
  await expect(page.getByTestId('status-app-mode')).toHaveText('Scene');
  await expect(page.getByTestId('scenario-title')).toHaveText(`untitled-${recipe.format}.json`);
  await ensureScenariosPanel(page);
  await expect(summary).toContainText(obstacleSummaryPattern(0));
  await expect(summary).toContainText(trafficLightSummaryPattern(0));
}

export async function fitScenarioBounds(
  page: Page,
  bounds: [[number, number], [number, number]],
): Promise<void> {
  await page.evaluate((nextBounds) => {
    const map = window.__amsE2E?.map as unknown as
      | {
          fitBounds: (
            value: [[number, number], [number, number]],
            options?: { padding?: number; animate?: boolean; maxZoom?: number },
          ) => void;
          stop?: () => void;
        }
      | undefined;
    if (!map) throw new Error('E2E map bridge is not attached');
    // useScenarioLayer fits the active scenario once when its first bounds appear;
    // stop any in-flight animation before applying the recipe camera.
    map.stop?.();
    map.fitBounds(nextBounds, { padding: 40, animate: false, maxZoom: 19 });
  }, bounds);
  await page.waitForTimeout(120);
}

// ─── ego authoring ────────────────────────────────────────────────────────

export interface PlacementErrorRecord {
  label: string;
  errorMeters: number;
  /** True when the exact recipe X/Y was subsequently written through Inspector fields. */
  refined: boolean;
}

async function authorEgo(
  page: Page,
  recipe: ScenarioDrawRecipe,
  placementErrors: PlacementErrorRecord[],
): Promise<void> {
  const panel = inspector(page);
  const ego = recipe.ego;
  await fitScenarioBounds(page, recipe.bounds);

  if (ego.start) {
    await selectSceneTool(page, 'setEgoStart');
    await clickScenarioPoint(page, ego.start.lonLat);
    const section = await formSection(panel, 'Start (world meters)');
    const xInput = section.getByLabel('X', { exact: true });
    await expect(xInput).toBeVisible();
    const placedX = Number(await xInput.inputValue());
    const placedY = Number(await section.getByLabel('Y', { exact: true }).inputValue());
    placementErrors.push({
      label: 'ego.start',
      errorMeters: Math.hypot(placedX - ego.start.x, placedY - ego.start.y),
      refined: true,
    });
    await fillNumberInput(xInput, ego.start.x, 'ego start X');
    await fillNumberInput(section.getByLabel('Y', { exact: true }), ego.start.y, 'ego start Y');
    if (ego.start.h !== undefined) {
      await fillNumberInput(
        section.getByLabel('Heading (rad)', { exact: true }),
        ego.start.h,
        'ego start heading',
      );
    }
    if (ego.start.z !== undefined) {
      await fillNumberInput(section.getByLabel('Z', { exact: true }), ego.start.z, 'ego start Z');
    }
  }

  if (ego.end) {
    // Authoring ego.start triggers useScenarioLayer's one-shot scenario fit (centered on
    // the single start point at maxZoom); refit the whole recipe before placing the end.
    await fitScenarioBounds(page, recipe.bounds);
    await selectSceneTool(page, 'setEgoEnd');
    await clickScenarioPoint(page, ego.end.lonLat);
    const section = await formSection(panel, 'End (world meters)');
    const xInput = section.getByLabel('X', { exact: true });
    await expect(xInput).toBeVisible();
    const placedX = Number(await xInput.inputValue());
    const placedY = Number(await section.getByLabel('Y', { exact: true }).inputValue());
    placementErrors.push({
      label: 'ego.end',
      errorMeters: Math.hypot(placedX - ego.end.x, placedY - ego.end.y),
      refined: true,
    });
    await fillNumberInput(xInput, ego.end.x, 'ego end X');
    await fillNumberInput(section.getByLabel('Y', { exact: true }), ego.end.y, 'ego end Y');
    if (ego.end.h !== undefined) {
      await fillNumberInput(
        section.getByLabel('End heading (rad)', { exact: true }),
        ego.end.h,
        'ego end heading',
      );
    }
    if (ego.end.z !== undefined) {
      await fillNumberInput(section.getByLabel('End Z', { exact: true }), ego.end.z, 'ego end Z');
    }
  }

  for (let index = 0; index < ego.waypoints.length; index += 1) {
    const wp = ego.waypoints[index]!;
    await fitScenarioBounds(page, recipe.bounds);
    await selectSceneTool(page, 'addWaypoint');
    await clickScenarioPoint(page, wp.lonLat);
    const rowNumber = index + 1;
    const xInput = panel.getByLabel(`Point ${rowNumber} X`, { exact: true });
    await expect(xInput).toBeVisible();
    const placedX = Number(await xInput.inputValue());
    const placedY = Number(
      await panel.getByLabel(`Point ${rowNumber} Y`, { exact: true }).inputValue(),
    );
    placementErrors.push({
      label: `ego.waypoint[${index}]`,
      errorMeters: Math.hypot(placedX - wp.x, placedY - wp.y),
      refined: true,
    });
    await fillNumberInput(xInput, wp.x, `ego waypoint ${rowNumber} X`);
    await fillNumberInput(
      panel.getByLabel(`Point ${rowNumber} Y`, { exact: true }),
      wp.y,
      `ego waypoint ${rowNumber} Y`,
    );
    if (wp.h !== undefined) {
      await fillNumberInput(
        panel.getByLabel(`Point ${rowNumber} heading`, { exact: true }),
        wp.h,
        `ego waypoint ${rowNumber} heading`,
      );
    }
    if (wp.z !== undefined) {
      await fillNumberInput(
        panel.getByLabel(`Point ${rowNumber} Z`, { exact: true }),
        wp.z,
        `ego waypoint ${rowNumber} Z`,
      );
    }
  }

  if (ego.parkingPoint) {
    const parkingSection = await formSection(panel, 'Parking point');
    await parkingSection.getByRole('button', { name: 'Add parking point' }).click();
    await fillNumberInput(
      parkingSection.getByLabel('Parking point X', { exact: true }),
      ego.parkingPoint.x,
      'parking point X',
    );
    await fillNumberInput(
      parkingSection.getByLabel('Parking point Y', { exact: true }),
      ego.parkingPoint.y,
      'parking point Y',
    );
    if (ego.parkingPoint.h !== undefined) {
      await fillNumberInput(
        parkingSection.getByLabel('Parking point heading (rad)', { exact: true }),
        ego.parkingPoint.h,
        'parking point heading',
      );
    }
    if (ego.parkingPoint.z !== undefined) {
      await fillNumberInput(
        parkingSection.getByLabel('Parking point Z', { exact: true }),
        ego.parkingPoint.z,
        'parking point Z',
      );
    }
  }

  const movement = await formSection(panel, 'Movement');
  if (ego.startVelocity !== undefined) {
    await fillNumberInput(
      movement.getByLabel('Initial speed (m/s)', { exact: true }),
      ego.startVelocity,
      'ego start velocity',
    );
  }
  if (ego.startAcceleration !== undefined) {
    await fillNumberInput(
      movement.getByLabel('Initial acceleration', { exact: true }),
      ego.startAcceleration,
      'ego start acceleration',
    );
  }
}

// ─── obstacle authoring ───────────────────────────────────────────────────

const OBSTACLE_TOOL_BY_KIND: Record<ObstacleKind, string> = {
  vehicle: 'placeVehicle',
  bicycle: 'placeBicycle',
  pedestrian: 'placePedestrian',
  staticObstacle: 'placeStatic',
  miscObject: 'placeStatic',
  unknown: 'placeStatic',
};

async function authorTrajectory(
  page: Page,
  recipe: ScenarioDrawRecipe,
  obstacle: ScenarioRecipeObstacle,
): Promise<void> {
  if (obstacle.trajectory.length === 0) return;
  const panel = inspector(page);

  if (obstacle.trajectory.length === 1) {
    const trajectorySection = await formSection(panel, 'Trajectory vertices (world meters)');
    await trajectorySection.getByRole('button', { name: 'Add vertex' }).click();
    await expect(panel.getByLabel('Point 1 X', { exact: true })).toBeVisible();
    await fillTrajectoryVertices(page, recipe, obstacle);
    return;
  }

  await fitScenarioBounds(page, recipe.bounds);
  await selectSceneTool(page, 'drawTrajectory');
  let previous: { x: number; y: number } | null = null;
  for (const vertex of obstacle.trajectory) {
    const screen = await projectRecipePoint(page, vertex.lonLat);
    if (previous && Math.hypot(screen.x - previous.x, screen.y - previous.y) < 8) {
      // Browser double-click window is ~500 ms and MapLibre commits the draft
      // trajectory on dblclick; pause past both the browser and app dedup windows.
      await page.waitForTimeout(650);
    }
    await page.mouse.move(screen.x, screen.y);
    await page.mouse.down();
    await page.mouse.up();
    previous = screen;
  }
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('scene-tool-drawTrajectory')).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  const expectedPoints = obstacle.trajectory.length;
  const lastPointX = panel.getByLabel(`Point ${expectedPoints} X`, { exact: true });
  if (!(await lastPointX.isVisible().catch(() => false))) {
    // A close-pair dblclick can commit the draft early with fewer vertices; top up
    // the remaining vertices through the Inspector "Add vertex" button.
    for (let attempt = 0; attempt < expectedPoints; attempt += 1) {
      if (await lastPointX.isVisible().catch(() => false)) break;
      const section = await formSection(panel, 'Trajectory vertices (world meters)');
      await section.getByRole('button', { name: 'Add vertex' }).click();
    }
  }
  await expect(lastPointX).toBeVisible();
  await expect(panel.getByLabel(`Point ${expectedPoints + 1} X`, { exact: true })).toHaveCount(0);

  // drawTrajectory commits `position = trajectory[0]`; restore the recipe teleport pose.
  // Editing the obstacle position shifts/rotates existing vertices, after which each
  // vertex is written to its exact recipe coordinates below.
  await fillNumberInput(panel.getByLabel('X', { exact: true }), obstacle.position.x, 'obstacle X');
  await fillNumberInput(panel.getByLabel('Y', { exact: true }), obstacle.position.y, 'obstacle Y');
  if (obstacle.position.h !== undefined) {
    await fillNumberInput(
      panel.getByLabel('Heading (rad)', { exact: true }),
      obstacle.position.h,
      'obstacle heading',
    );
  }
  await fillTrajectoryVertices(page, recipe, obstacle);
}

async function fillTrajectoryVertices(
  page: Page,
  recipe: ScenarioDrawRecipe,
  obstacle: ScenarioRecipeObstacle,
): Promise<void> {
  const panel = inspector(page);
  for (let index = 0; index < obstacle.trajectory.length; index += 1) {
    const vertex = obstacle.trajectory[index]!;
    const number = index + 1;
    await fillNumberInput(
      panel.getByLabel(`Point ${number} X`, { exact: true }),
      vertex.x,
      `trajectory point ${number} X`,
    );
    await fillNumberInput(
      panel.getByLabel(`Point ${number} Y`, { exact: true }),
      vertex.y,
      `trajectory point ${number} Y`,
    );
    if (vertex.h !== undefined) {
      await fillNumberInput(
        panel.getByLabel(`Point ${number} heading`, { exact: true }),
        vertex.h,
        `trajectory point ${number} heading`,
      );
    }
    if (recipe.format === 'openscenario') {
      if (vertex.v !== undefined) {
        await fillNumberInput(
          panel.getByLabel(`Point ${number} velocity v`, { exact: true }),
          vertex.v,
          `trajectory point ${number} velocity v`,
        );
      }
    } else if (vertex.speed !== undefined) {
      await fillNumberInput(
        panel.getByLabel(`Point ${number} speed`, { exact: true }),
        vertex.speed,
        `trajectory point ${number} speed`,
      );
    }
    if (vertex.z !== undefined) {
      throw new Error(
        `Trajectory vertex z (obstacle ${obstacle.name} point ${number}) is not editable in the Inspector; use the raw editor.`,
      );
    }
  }
}

async function adjustTriggeringEntities(
  card: Locator,
  actorName: string,
  trigger: NonNullable<ScenarioTrigger>,
): Promise<void> {
  if (trigger.kind === 'simulationTime') return;
  const rule = trigger.triggeringEntitiesRule ?? 'any';
  await selectValue(
    card.getByLabel('Triggering entities rule', { exact: true }),
    rule,
    'triggering entities rule',
  );
  const desired = trigger.triggeringEntityRefs ?? [actorName];
  const boxes = card.locator('input[type="checkbox"][aria-label^="Triggering entity "]');
  const count = await boxes.count();
  const current: Record<string, boolean> = {};
  for (let index = 0; index < count; index += 1) {
    const box = boxes.nth(index);
    const aria = await box.getAttribute('aria-label');
    if (!aria) continue;
    const name = aria.replace(/^Triggering entity /, '');
    current[name] = await box.isChecked();
  }
  for (const name of desired) {
    if (current[name] === false) {
      await card.getByLabel(`Triggering entity ${name}`, { exact: true }).click();
      current[name] = true;
    }
  }
  for (const [name, checked] of Object.entries(current)) {
    if (checked && !desired.includes(name)) {
      await card.getByLabel(`Triggering entity ${name}`, { exact: true }).click();
      current[name] = false;
    }
  }
}

async function fillEventAction(
  actionDiv: Locator,
  action: ScenarioEventAction,
  index: number,
): Promise<void> {
  const number = index + 1;
  await selectValue(
    actionDiv.getByLabel('Action type', { exact: true }),
    action.kind,
    `event action ${number} type`,
  );
  if (action.kind === 'speed') {
    const relative = action.relativeTargetSpeed;
    await selectValue(
      actionDiv.getByLabel('Target speed mode', { exact: true }),
      relative ? 'relative' : 'absolute',
      `event action ${number} target speed mode`,
    );
    if (relative) {
      await expect(actionDiv.getByLabel('Reference entity', { exact: true })).toBeVisible();
      await selectValue(
        actionDiv.getByLabel('Reference entity', { exact: true }),
        relative.entityRef,
        `event action ${number} reference entity`,
      );
      await selectValue(
        actionDiv.getByLabel('Value type', { exact: true }),
        relative.valueType,
        `event action ${number} value type`,
      );
      await fillNumberInput(
        actionDiv.getByLabel('Relative target speed', { exact: true }),
        relative.value,
        `event action ${number} relative target speed`,
      );
    } else {
      await fillNumberInput(
        actionDiv.getByLabel('Target speed', { exact: true }),
        action.targetSpeed,
        `event action ${number} target speed`,
      );
    }
    await selectValue(
      actionDiv.getByLabel('Dynamics shape', { exact: true }),
      action.dynamicsShape ?? 'linear',
      `event action ${number} dynamics shape`,
    );
    await selectValue(
      actionDiv.getByLabel('Dynamics dimension', { exact: true }),
      action.dynamicsDimension,
      `event action ${number} dynamics dimension`,
    );
    await fillNumberInput(
      actionDiv.getByLabel('Dynamics value', { exact: true }),
      action.dynamicsValue,
      `event action ${number} dynamics value`,
    );
    return;
  }

  await selectValue(
    actionDiv.getByLabel('Target entity', { exact: true }),
    action.targetRef ?? '',
    `event action ${number} target entity`,
  );
  await fillNumberInput(
    actionDiv.getByLabel('Relative target lane', { exact: true }),
    action.relativeTargetLane,
    `event action ${number} relative target lane`,
  );
  await selectValue(
    actionDiv.getByLabel('Dynamics dimension', { exact: true }),
    action.dynamicsDimension,
    `event action ${number} dynamics dimension`,
  );
  await fillNumberInput(
    actionDiv.getByLabel('Dynamics value', { exact: true }),
    action.dynamicsValue,
    `event action ${number} dynamics value`,
  );
}

async function authorEvents(page: Page, obstacle: ScenarioRecipeObstacle): Promise<void> {
  if (obstacle.events.length === 0) return;
  const panel = inspector(page);
  const section = await formSection(panel, 'Dynamic events');
  const addEvent = section.getByRole('button', { name: 'Add event', exact: true });
  for (let index = 0; index < obstacle.events.length; index += 1) {
    await addEvent.click();
  }
  const cards = section
    .locator(':scope > div')
    .filter({ has: page.getByLabel('Event name', { exact: true }) });
  await expect(cards).toHaveCount(obstacle.events.length);

  for (let index = 0; index < obstacle.events.length; index += 1) {
    const ev = obstacle.events[index]!;
    const card = cards.nth(index);
    await fillTextInput(
      card.getByLabel('Event name', { exact: true }),
      ev.name,
      `event ${index + 1} name`,
    );

    const trigger = ev.trigger;
    if (trigger) {
      await selectValue(
        card.getByLabel('Trigger type', { exact: true }),
        trigger.kind,
        `event ${index + 1} trigger type`,
      );
      await expect(card.getByLabel('Trigger rule', { exact: true })).toBeVisible();
      await selectValue(
        card.getByLabel('Trigger rule', { exact: true }),
        trigger.rule,
        `event ${index + 1} trigger rule`,
      );
      await fillNumberInput(
        card.getByLabel('Trigger value', { exact: true }),
        trigger.value,
        `event ${index + 1} trigger value`,
      );
      if (trigger.kind === 'distance') {
        await expect(card.getByLabel('Trigger position X', { exact: true })).toBeVisible();
        const position = trigger.position ?? { x: 0, y: 0 };
        await fillNumberInput(
          card.getByLabel('Trigger position X', { exact: true }),
          position.x,
          `event ${index + 1} trigger position X`,
        );
        await fillNumberInput(
          card.getByLabel('Trigger position Y', { exact: true }),
          position.y,
          `event ${index + 1} trigger position Y`,
        );
      }
      if (trigger.kind === 'relativeDistance') {
        await expect(card.getByLabel('Trigger target entity', { exact: true })).toBeVisible();
        await selectValue(
          card.getByLabel('Trigger target entity', { exact: true }),
          trigger.targetRef ?? '',
          `event ${index + 1} trigger target entity`,
        );
      }
      if (trigger.conditionName !== undefined) {
        await fillTextInput(
          card.getByLabel('Condition name', { exact: true }),
          trigger.conditionName,
          `event ${index + 1} condition name`,
        );
      }
      await selectValue(
        card.getByLabel('Condition edge', { exact: true }),
        trigger.conditionEdge ?? 'none',
        `event ${index + 1} condition edge`,
      );
      if (trigger.delay !== undefined) {
        await fillNumberInput(
          card.getByLabel('Condition delay (s)', { exact: true }),
          trigger.delay,
          `event ${index + 1} condition delay`,
        );
      }
      await adjustTriggeringEntities(card, obstacle.name, trigger);
      if (trigger.kind === 'distance' || trigger.kind === 'relativeDistance') {
        await expect(card.getByLabel('Relative distance type', { exact: true })).toBeVisible();
        await selectValue(
          card.getByLabel('Relative distance type', { exact: true }),
          trigger.relativeDistanceType ?? '',
          `event ${index + 1} relative distance type`,
        );
      }
    }

    const actions = ev.actions && ev.actions.length > 0 ? ev.actions : [ev.action];
    const addAction = card.getByRole('button', { name: 'Add action', exact: true });
    let actionCount = await card.getByLabel('Action type', { exact: true }).count();
    while (actionCount < actions.length) {
      await addAction.click();
      actionCount += 1;
      await expect(card.getByLabel('Action type', { exact: true })).toHaveCount(actionCount);
    }
    const actionDivs = card.locator(':scope > div').filter({
      has: page.getByLabel('Action type', { exact: true }),
    });
    await expect(actionDivs).toHaveCount(actions.length);
    for (let actionIndex = 0; actionIndex < actions.length; actionIndex += 1) {
      await fillEventAction(actionDivs.nth(actionIndex), actions[actionIndex]!, actionIndex);
    }
  }
}

async function authorObstacle(
  page: Page,
  recipe: ScenarioDrawRecipe,
  obstacle: ScenarioRecipeObstacle,
  index: number,
  placementErrors: PlacementErrorRecord[],
): Promise<void> {
  const panel = inspector(page);
  const summary = page.getByTestId('scenario-summary');
  await fitScenarioBounds(page, recipe.bounds);
  await selectSceneTool(page, OBSTACLE_TOOL_BY_KIND[obstacle.kind]);
  await clickScenarioPoint(page, obstacle.position.lonLat);
  await expect(summary).toContainText(obstacleSummaryPattern(index + 1));
  const idInput = panel.getByLabel('Apollo ID', { exact: true });
  await expect(idInput).toBeVisible();

  const placedX = Number(await panel.getByLabel('X', { exact: true }).inputValue());
  const placedY = Number(await panel.getByLabel('Y', { exact: true }).inputValue());
  placementErrors.push({
    label: `obstacle[${index}] ${obstacle.name}`,
    errorMeters: Math.hypot(placedX - obstacle.position.x, placedY - obstacle.position.y),
    refined: true,
  });

  if (recipe.format === 'openscenario') {
    await fillTextInput(
      panel.getByLabel('Name', { exact: true }),
      obstacle.name,
      `obstacle ${obstacle.name} name`,
    );
  }
  await selectValue(
    panel.getByLabel('Type', { exact: true }),
    obstacle.kind,
    `obstacle ${obstacle.name} type`,
  );
  if (recipe.format === 'openscenario' && obstacle.category !== undefined) {
    const categorySelect = panel.getByLabel('Category', { exact: true });
    await expect(categorySelect).toBeVisible();
    await selectValue(categorySelect, obstacle.category, `obstacle ${obstacle.name} category`);
  }
  await fillNumberInput(idInput, obstacle.apolloId, 'apollo ID', { forceWhenEqual: false });

  await fillNumberInput(panel.getByLabel('X', { exact: true }), obstacle.position.x, 'obstacle X');
  await fillNumberInput(panel.getByLabel('Y', { exact: true }), obstacle.position.y, 'obstacle Y');
  if (obstacle.position.h !== undefined) {
    await fillNumberInput(
      panel.getByLabel('Heading (rad)', { exact: true }),
      obstacle.position.h,
      'obstacle heading',
    );
  }
  await fillNumberInput(
    panel.getByLabel('Length', { exact: true }),
    obstacle.dimensions.length,
    'obstacle length',
  );
  await fillNumberInput(
    panel.getByLabel('Width', { exact: true }),
    obstacle.dimensions.width,
    'obstacle width',
  );
  await fillNumberInput(
    panel.getByLabel('Height', { exact: true }),
    obstacle.dimensions.height,
    'obstacle height',
  );
  await fillNumberInput(
    panel.getByLabel('Initial speed (m/s)', { exact: true }),
    obstacle.initialSpeed,
    'obstacle initial speed',
  );

  if (recipe.format === 'classic') {
    await selectValue(
      panel.getByLabel('Trigger', { exact: true }),
      obstacle.triggerType,
      `obstacle ${obstacle.name} trigger`,
    );
    if (obstacle.triggerType !== 'NA' && obstacle.triggerValue !== undefined) {
      await fillNumberInput(
        panel.getByLabel('Trigger value', { exact: true }),
        obstacle.triggerValue,
        'obstacle trigger value',
      );
    }
  }

  await authorTrajectory(page, recipe, obstacle);
  if (recipe.format === 'openscenario') {
    await authorEvents(page, obstacle);
  }
}

// ─── traffic light authoring ──────────────────────────────────────────────

async function authorTrafficLight(
  page: Page,
  recipe: ScenarioDrawRecipe,
  light: ScenarioRecipeTrafficLight,
  index: number,
  placementErrors: PlacementErrorRecord[],
): Promise<void> {
  const panel = inspector(page);
  const summary = page.getByTestId('scenario-summary');
  await fitScenarioBounds(page, recipe.bounds);
  await selectSceneTool(page, 'placeTrafficLight');
  await clickScenarioPoint(page, light.location.lonLat);
  await expect(summary).toContainText(trafficLightSummaryPattern(index + 1));
  const signalInput = panel.getByLabel('Signal ID', { exact: true });
  await expect(signalInput).toBeVisible();

  const placedX = Number(await panel.getByLabel('X', { exact: true }).inputValue());
  const placedY = Number(await panel.getByLabel('Y', { exact: true }).inputValue());
  placementErrors.push({
    label: `trafficLight[${index}] ${light.signalId}`,
    errorMeters: Math.hypot(placedX - light.location.x, placedY - light.location.y),
    refined: true,
  });

  await fillTextInput(signalInput, light.signalId, 'traffic light signal ID');
  await fillNumberInput(panel.getByLabel('X', { exact: true }), light.location.x, 'light X');
  await fillNumberInput(panel.getByLabel('Y', { exact: true }), light.location.y, 'light Y');
  if (light.location.z !== undefined) {
    await fillNumberInput(panel.getByLabel('Z', { exact: true }), light.location.z, 'light Z');
  }
  await selectValue(panel.getByLabel('Color', { exact: true }), light.initialColor, 'light color');
  await setOptionalCheckbox(
    panel.getByLabel('Initial blink', { exact: true }),
    light.initialBlink,
    'light initial blink',
  );
  if (light.initialKeepTime !== undefined) {
    await fillNumberInput(
      panel.getByLabel('Initial keep time (s)', { exact: true }),
      light.initialKeepTime,
      'light initial keep time',
    );
  }
  await selectValue(
    panel.getByLabel('Trigger', { exact: true }),
    light.triggerType,
    'light trigger',
  );
  if (light.triggerType !== 'NA' && light.triggerValue !== undefined) {
    await fillNumberInput(
      panel.getByLabel('Trigger value', { exact: true }),
      light.triggerValue,
      'light trigger value',
    );
  }

  const phaseColorPattern = /^Phase \d+ color$/;
  let phaseCount = await panel.getByLabel(phaseColorPattern).count();
  while (phaseCount > light.stateGroup.length) {
    await panel.getByRole('button', { name: `Remove phase ${phaseCount}`, exact: true }).click();
    phaseCount -= 1;
  }
  while (phaseCount < light.stateGroup.length) {
    await panel.getByRole('button', { name: 'Add phase', exact: true }).click();
    phaseCount += 1;
  }
  await expect(panel.getByLabel(phaseColorPattern)).toHaveCount(light.stateGroup.length);

  for (let phase = 0; phase < light.stateGroup.length; phase += 1) {
    const state = light.stateGroup[phase]!;
    const number = phase + 1;
    await selectValue(
      panel.getByLabel(`Phase ${number} color`, { exact: true }),
      state.color,
      `phase ${number} color`,
    );
    if (state.keepTime !== undefined) {
      await fillNumberInput(
        panel.getByLabel(`Phase ${number} keep seconds`, { exact: true }),
        state.keepTime,
        `phase ${number} keep seconds`,
      );
    }
    await setOptionalCheckbox(
      panel.getByLabel(`Phase ${number} blink`, { exact: true }),
      state.blink,
      `phase ${number} blink`,
    );
  }
}

// ─── raw JSON editor: exact source-template merge ──────────────────────────

const TOP_LEVEL_META_KEYS: Record<string, true> = {
  id: true,
  mapId: true,
  type: true,
  tags: true,
  descriptionEn: true,
  authorName: true,
};

type RawRecord = Record<string, unknown>;

function asRecord(value: unknown): RawRecord | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as RawRecord) : null;
}

const scenarioSourceRawCache = new Map<string, RawRecord>();

/** Load (and cache) the original source scenario JSON referenced by `recipe.source.path`. */
export function loadScenarioSourceRaw(recipe: ScenarioDrawRecipe): RawRecord {
  const candidates = [
    path.resolve(process.cwd(), recipe.source.path),
    path.resolve(import.meta.dirname, '../../..', recipe.source.path),
  ];
  const found = candidates.find((candidate) => fs.existsSync(candidate));
  if (!found) {
    throw new Error(
      `Scenario source JSON not found for recipe "${recipe.name}" (${recipe.source.path}); tried ${candidates.join(', ')}`,
    );
  }
  let cached = scenarioSourceRawCache.get(found);
  if (!cached) {
    const parsed: unknown = JSON.parse(fs.readFileSync(found, 'utf8'));
    const record = asRecord(parsed);
    if (!record) throw new Error(`Scenario source JSON is not an object: ${found}`);
    cached = record;
    scenarioSourceRawCache.set(found, cached);
  }
  return structuredClone(cached);
}

function resolveObstacleOrder(recipe: ScenarioDrawRecipe, sourceDoc: ScenarioDoc): number[] {
  if (recipe.obstacles.length > sourceDoc.obstacles.length) {
    throw new Error(
      `Recipe "${recipe.name}" has ${recipe.obstacles.length} obstacle(s) but source only has ${sourceDoc.obstacles.length}`,
    );
  }
  if (recipe.obstacles.length === sourceDoc.obstacles.length) {
    const identity = recipe.obstacles.every((obstacle, index) => {
      const source = sourceDoc.obstacles[index];
      return source?.name === obstacle.name && source?.apolloId === obstacle.apolloId;
    });
    if (identity) return recipe.obstacles.map((_, index) => index);
  }
  const used = new Set<number>();
  const order: number[] = [];
  for (const obstacle of recipe.obstacles) {
    let index = sourceDoc.obstacles.findIndex(
      (source, candidate) =>
        !used.has(candidate) &&
        source.name === obstacle.name &&
        source.apolloId === obstacle.apolloId,
    );
    if (index < 0) {
      index = sourceDoc.obstacles.findIndex(
        (source, candidate) => !used.has(candidate) && source.name === obstacle.name,
      );
    }
    if (index < 0) {
      index = sourceDoc.obstacles.findIndex(
        (source, candidate) => !used.has(candidate) && source.apolloId === obstacle.apolloId,
      );
    }
    if (index < 0) return recipe.obstacles.map((_, position) => position);
    used.add(index);
    order.push(index);
  }
  return order;
}

function resolveTrafficLightOrder(recipe: ScenarioDrawRecipe, sourceDoc: ScenarioDoc): number[] {
  if (recipe.trafficLights.length > sourceDoc.trafficLights.length) {
    throw new Error(
      `Recipe "${recipe.name}" has ${recipe.trafficLights.length} traffic light(s) but source only has ${sourceDoc.trafficLights.length}`,
    );
  }
  if (recipe.trafficLights.length === sourceDoc.trafficLights.length) {
    const identity = recipe.trafficLights.every(
      (light, index) => sourceDoc.trafficLights[index]?.signalId === light.signalId,
    );
    if (identity) return recipe.trafficLights.map((_, index) => index);
  }
  const used = new Set<number>();
  const order: number[] = [];
  for (const light of recipe.trafficLights) {
    let index = sourceDoc.trafficLights.findIndex(
      (source, candidate) => !used.has(candidate) && source.signalId === light.signalId,
    );
    if (index < 0) {
      index = sourceDoc.trafficLights.findIndex((_, candidate) => !used.has(candidate));
    }
    if (index < 0) return recipe.trafficLights.map((_, position) => position);
    used.add(index);
    order.push(index);
  }
  return order;
}

function sourceObstacleRawIndex(
  obstacle: ScenarioObstacle,
  format: ScenarioFormat,
): number | undefined {
  if (format === 'classic') {
    return obstacle.ref?.kind === 'classic' ? obstacle.ref.agentIndex : undefined;
  }
  return obstacle.ref?.kind === 'openscenario' ? obstacle.ref.objIndex : undefined;
}

function reorderSourceRawForRecipe(
  sourceRaw: RawRecord,
  sourceDoc: ScenarioDoc,
  recipe: ScenarioDrawRecipe,
  obstacleOrder: number[],
  lightOrder: number[],
): RawRecord {
  const fullObstacles = recipe.obstacles.length === sourceDoc.obstacles.length;
  const fullLights = recipe.trafficLights.length === sourceDoc.trafficLights.length;
  const obstaclesIdentity = fullObstacles && obstacleOrder.every((value, index) => value === index);
  const lightsIdentity = fullLights && lightOrder.every((value, index) => value === index);
  if (obstaclesIdentity && lightsIdentity) return structuredClone(sourceRaw);

  const next = structuredClone(sourceRaw);
  const scenario = asRecord(next.scenario);
  if (!scenario) throw new Error('Scenario source raw has no scenario object');

  if (recipe.format === 'classic') {
    const agents = Array.isArray(scenario.agent) ? scenario.agent : null;
    if (agents) {
      const rawIndices = obstacleOrder.map((sourceIndex) => {
        const sourceObstacle = sourceDoc.obstacles[sourceIndex];
        const rawIndex = sourceObstacle
          ? sourceObstacleRawIndex(sourceObstacle, 'classic')
          : undefined;
        if (rawIndex === undefined || rawIndex < 0 || !agents[rawIndex]) {
          throw new Error(
            `Could not locate classic source agent for obstacle order index ${sourceIndex}`,
          );
        }
        return rawIndex;
      });
      const matched = new Set(rawIndices);
      const reordered = rawIndices.map((rawIndex) => agents[rawIndex]);
      if (fullObstacles) {
        agents.forEach((agent, index) => {
          if (!matched.has(index)) reordered.push(agent);
        });
      }
      scenario.agent = reordered;
    } else if (obstacleOrder.length > 0) {
      throw new Error('Classic source has no scenario.agent array');
    }
    const lights = Array.isArray(scenario.trafficLights) ? scenario.trafficLights : null;
    if (lights) {
      const matched = new Set(lightOrder);
      const reordered = lightOrder.map((index) => lights[index]);
      if (fullLights) {
        lights.forEach((light, index) => {
          if (!matched.has(index)) reordered.push(light);
        });
      }
      scenario.trafficLights = reordered;
    } else if (lightOrder.length > 0) {
      throw new Error('Classic source has no scenario.trafficLights array');
    }
  } else {
    const entities = asRecord(scenario.entities);
    const objects =
      entities && Array.isArray(entities.scenarioObjects) ? entities.scenarioObjects : null;
    if (objects) {
      const rawIndices = obstacleOrder.map((sourceIndex) => {
        const sourceObstacle = sourceDoc.obstacles[sourceIndex];
        const rawIndex = sourceObstacle
          ? sourceObstacleRawIndex(sourceObstacle, 'openscenario')
          : undefined;
        if (rawIndex === undefined || rawIndex < 0 || !objects[rawIndex]) {
          throw new Error(
            `Could not locate openscenario source scenarioObject for obstacle order index ${sourceIndex}`,
          );
        }
        return rawIndex;
      });
      const matched = new Set(rawIndices);
      const reordered = rawIndices.map((rawIndex) => objects[rawIndex]);
      if (fullObstacles) {
        objects.forEach((object, index) => {
          if (!matched.has(index)) reordered.push(object);
        });
      }
      if (entities) entities.scenarioObjects = reordered;
    } else if (obstacleOrder.length > 0) {
      throw new Error('OpenSCENARIO source has no scenario.entities.scenarioObjects array');
    }

    const storyboard = asRecord(scenario.storyboard);
    const init = storyboard ? asRecord(storyboard.init) : null;
    const actions = init ? asRecord(init.actions) : null;
    const privates = actions && Array.isArray(actions.privates) ? actions.privates : null;
    if (privates) {
      const matched = new Set<number>();
      const reordered: unknown[] = [];
      for (const sourceIndex of obstacleOrder) {
        const sourceObstacle = sourceDoc.obstacles[sourceIndex];
        const rawIndex =
          sourceObstacle?.ref?.kind === 'openscenario'
            ? sourceObstacle.ref.privateIndex
            : undefined;
        if (rawIndex === undefined) continue;
        if (rawIndex < 0 || !privates[rawIndex]) {
          throw new Error(
            `Could not locate openscenario private for obstacle order index ${sourceIndex}`,
          );
        }
        if (matched.has(rawIndex)) continue;
        matched.add(rawIndex);
        reordered.push(privates[rawIndex]);
      }
      if (fullObstacles) {
        privates.forEach((priv, index) => {
          if (!matched.has(index)) reordered.push(priv);
        });
      }
      if (actions) actions.privates = reordered;
    } else if (
      obstacleOrder.some((sourceIndex) => {
        const sourceObstacle = sourceDoc.obstacles[sourceIndex];
        return sourceObstacle?.ref?.kind === 'openscenario'
          ? sourceObstacle.ref.privateIndex !== undefined
          : false;
      })
    ) {
      throw new Error('OpenSCENARIO source has no storyboard.init.actions.privates array');
    }

    const roadNetwork = asRecord(scenario.roadNetwork);
    const lights =
      roadNetwork && Array.isArray(roadNetwork.trafficLights) ? roadNetwork.trafficLights : null;
    if (lights) {
      const matched = new Set(lightOrder);
      const reordered = lightOrder.map((index) => lights[index]);
      if (fullLights) {
        lights.forEach((light, index) => {
          if (!matched.has(index)) reordered.push(light);
        });
      }
      if (roadNetwork) roadNetwork.trafficLights = reordered;
    } else if (lightOrder.length > 0) {
      throw new Error('OpenSCENARIO source has no roadNetwork.trafficLights array');
    }
  }
  return next;
}

function buildSourceTemplateForRecipe(recipe: ScenarioDrawRecipe): {
  expectedRaw: RawRecord;
  expectedDoc: ScenarioDoc;
} {
  const sourceRaw = loadScenarioSourceRaw(recipe);
  const sourceDoc = parseScenario(sourceRaw);
  if (sourceDoc.format !== recipe.format) {
    throw new Error(
      `Recipe "${recipe.name}" format ${recipe.format} does not match source format ${sourceDoc.format}`,
    );
  }
  const obstacleOrder = resolveObstacleOrder(recipe, sourceDoc);
  const lightOrder = resolveTrafficLightOrder(recipe, sourceDoc);
  const expectedRaw = reorderSourceRawForRecipe(
    sourceRaw,
    sourceDoc,
    recipe,
    obstacleOrder,
    lightOrder,
  );
  const expectedDoc = parseScenario(expectedRaw);
  expectedDoc.obstacles.forEach((obstacle, index) => {
    const target = recipe.obstacles[index];
    if (!target || obstacle.name !== target.name || obstacle.apolloId !== target.apolloId) {
      throw new Error(`Could not align recipe obstacles with source JSON for "${recipe.name}"`);
    }
  });
  expectedDoc.trafficLights.forEach((light, index) => {
    const target = recipe.trafficLights[index];
    if (!target || light.signalId !== target.signalId) {
      throw new Error(
        `Could not align recipe traffic lights with source JSON for "${recipe.name}"`,
      );
    }
  });
  return { expectedRaw, expectedDoc };
}

const MODELED_OMIT_KEYS: Record<string, true> = { uid: true, ref: true };

/** UI-authored modeled fields only; metadata is applied by the raw patch step from recipe.meta. */
function modeledScenarioView(doc: ScenarioDoc): unknown {
  const modeled = {
    format: doc.format,
    ego: doc.ego,
    obstacles: doc.obstacles,
    trafficLights: doc.trafficLights,
  };
  return JSON.parse(
    JSON.stringify(modeled, (key, nested) =>
      Object.hasOwn(MODELED_OMIT_KEYS, key) ? undefined : nested,
    ),
  ) as unknown;
}

function dropDefaultHeading(point: WorldPoint | undefined, expected: WorldPoint | undefined): void {
  if (!point || !expected) return;
  // New obstacles/traffic points default to heading 0; source files may omit the key.
  if (expected.h === undefined && point.h === 0) delete point.h;
}

/**
 * Normalize the known "model vs form" representational gaps between a UI-authored
 * document and its source:
 *  - place tool defaults obstacle heading to 0 where source omits heading,
 *  - blank OpenSCENARIO skeleton defaults ego.startVelocity to 0 where source omits it,
 *  - classic TRACKED single trackedPoint parses as moving=false until a second vertex exists,
 *  - triggerType NA hides triggerValue in the form (source still carries the value).
 * Any other authored value mismatch is left intact and reported by the caller.
 */
function normalizeUiDocAgainstSource(uiDoc: ScenarioDoc, expectedDoc: ScenarioDoc): void {
  if (expectedDoc.ego.startVelocity === undefined && uiDoc.ego.startVelocity === 0) {
    delete uiDoc.ego.startVelocity;
  }
  if (expectedDoc.ego.startAcceleration === undefined && uiDoc.ego.startAcceleration === 0) {
    delete uiDoc.ego.startAcceleration;
  }
  dropDefaultHeading(uiDoc.ego.start, expectedDoc.ego.start);
  dropDefaultHeading(uiDoc.ego.end, expectedDoc.ego.end);
  dropDefaultHeading(uiDoc.ego.parkingPoint, expectedDoc.ego.parkingPoint);
  uiDoc.ego.waypoints.forEach((waypoint, index) => {
    dropDefaultHeading(waypoint, expectedDoc.ego.waypoints[index]);
  });

  uiDoc.obstacles.forEach((obstacle, index) => {
    const expected = expectedDoc.obstacles[index];
    if (!expected) return;
    dropDefaultHeading(obstacle.position, expected.position);
    if (
      uiDoc.format === 'classic' &&
      expected.moving &&
      !obstacle.moving &&
      expected.trajectory.length <= 1 &&
      obstacle.trajectory.length <= 1
    ) {
      obstacle.moving = true;
    }
    if (
      expected.triggerType === 'NA' &&
      expected.triggerValue !== undefined &&
      obstacle.triggerValue === undefined
    ) {
      obstacle.triggerValue = expected.triggerValue;
    }
  });

  uiDoc.trafficLights.forEach((light, index) => {
    const expected = expectedDoc.trafficLights[index];
    if (!expected) return;
    if (
      expected.triggerType === 'NA' &&
      expected.triggerValue !== undefined &&
      light.triggerValue === undefined
    ) {
      light.triggerValue = expected.triggerValue;
    }
  });
}

function buildMergedScenarioDoc(
  uiDoc: ScenarioDoc,
  expectedDoc: ScenarioDoc,
  templateRaw: RawRecord,
  recipe: ScenarioDrawRecipe,
): ScenarioDoc {
  const obstacles = uiDoc.obstacles.map((obstacle, index) => {
    const expected = expectedDoc.obstacles[index];
    const events = obstacle.events.map((event, eventIndex) => {
      const expectedEvent = expected?.events[eventIndex];
      return {
        ...event,
        uid: expectedEvent?.uid ?? event.uid,
        ref: expectedEvent?.ref ?? null,
      };
    });
    return {
      ...obstacle,
      uid: expected?.uid ?? obstacle.uid,
      ref: expected?.ref ?? null,
      events,
    };
  });
  const trafficLights = uiDoc.trafficLights.map((light, index) => {
    const expected = expectedDoc.trafficLights[index];
    return {
      ...light,
      uid: expected?.uid ?? light.uid,
      ref: expected?.ref ?? null,
    };
  });
  return {
    format: expectedDoc.format,
    raw: templateRaw,
    meta: recipe.meta,
    ego: uiDoc.ego,
    obstacles,
    trafficLights,
  };
}

function applyTopLevelMetaAndRawExtras(next: RawRecord, recipe: ScenarioDrawRecipe): void {
  const meta = recipe.meta;
  if ('id' in next || meta.id) next.id = meta.id;
  if ('mapId' in next) next.mapId = meta.mapId ?? '';
  else if (meta.mapId !== undefined) next.mapId = meta.mapId;
  if ('type' in next) next.type = meta.type ?? 'worldsim';
  else if (meta.type !== undefined) next.type = meta.type;
  if ('tags' in next) next.tags = [...meta.tags];
  else if (meta.tags.length > 0) next.tags = [...meta.tags];
  if (meta.descriptionEn !== undefined) next.descriptionEn = meta.descriptionEn;
  if (meta.authorName !== undefined) next.authorName = meta.authorName;

  for (const [key, value] of Object.entries(recipe.rawExtras.top)) {
    if (Object.hasOwn(TOP_LEVEL_META_KEYS, key)) continue;
    next[key] = structuredClone(value);
  }
  const scenario = asRecord(next.scenario);
  if (!scenario) throw new Error('Scenario raw document has no scenario object');
  for (const [key, value] of Object.entries(recipe.rawExtras.scenario)) {
    scenario[key] = structuredClone(value);
  }
}

export interface ExactRawPatch {
  patched: RawRecord;
  expectedRaw: RawRecord;
  authoredModelDiffs: string[];
  mergeDiffs: string[];
}

export function buildScenarioRawPatch(raw: RawRecord, recipe: ScenarioDrawRecipe): ExactRawPatch {
  const { expectedRaw, expectedDoc } = buildSourceTemplateForRecipe(recipe);
  const uiDoc = parseScenario(raw);
  if (uiDoc.format !== expectedDoc.format) {
    throw new Error(
      `Authored scenario format ${uiDoc.format} does not match source format ${expectedDoc.format}`,
    );
  }
  normalizeUiDocAgainstSource(uiDoc, expectedDoc);

  const authoredModelDiffs = diffScenarioJson(
    modeledScenarioView(expectedDoc),
    modeledScenarioView(uiDoc),
  );

  const templateRaw = structuredClone(expectedRaw);
  const mergedDoc = buildMergedScenarioDoc(uiDoc, expectedDoc, templateRaw, recipe);
  const patched = serializeScenario(mergedDoc);
  applyTopLevelMetaAndRawExtras(patched, recipe);
  const mergeDiffs = diffScenarioJson(expectedRaw, patched);
  return { patched, expectedRaw, authoredModelDiffs, mergeDiffs };
}

async function readRawEditorJson(page: Page): Promise<RawRecord> {
  const rawInput = page.getByTestId('scenario-raw-input').locator('.cm-content');
  await expect(rawInput).toBeVisible();
  await rawInput.click();
  await page.keyboard.press('Control+A');
  await page.keyboard.press('Control+C');
  await page.waitForTimeout(50);
  const clipboardText = await page.evaluate(async () => {
    try {
      return await navigator.clipboard.readText();
    } catch {
      return '';
    }
  });
  if (clipboardText.trim().startsWith('{')) {
    return JSON.parse(clipboardText) as RawRecord;
  }
  // Fallback for environments without clipboard access: CodeMirror renders the whole
  // document in `.cm-line` elements when it fits the viewport.
  const domText = await rawInput.evaluate((el) =>
    Array.from(el.querySelectorAll('.cm-line'))
      .map((line) => line.textContent ?? '')
      .join('\n'),
  );
  try {
    return JSON.parse(domText) as RawRecord;
  } catch (error) {
    throw new Error(
      `Could not read the current raw JSON document (clipboard unavailable, DOM text not parseable): ${String(error)}`,
      { cause: error },
    );
  }
}

export interface ScenarioRawPatchReport {
  expectedRaw: Record<string, unknown>;
  authoredModelDiffs: string[];
  mergeDiffs: string[];
}

export async function patchScenarioViaRawEditor(
  page: Page,
  recipe: ScenarioDrawRecipe,
): Promise<ScenarioRawPatchReport> {
  await ensureScenariosPanel(page);
  const properties = page.getByTestId('scenario-properties');
  await expect(properties).toBeVisible();
  if (
    !(await properties
      .getByTestId('scenario-raw-editor')
      .isVisible()
      .catch(() => false))
  ) {
    await properties.getByRole('button', { name: 'JSON', exact: true }).click();
  }
  await expect(properties.getByTestId('scenario-raw-editor')).toBeVisible();
  await page
    .context()
    .grantPermissions(['clipboard-read', 'clipboard-write'])
    .catch(() => {});

  const raw = await readRawEditorJson(page);
  const patch = buildScenarioRawPatch(raw, recipe);
  if (patch.authoredModelDiffs.length > 0) {
    throw new Error(
      `UI-authored modeled values differ from source for "${recipe.name}":\n${patch.authoredModelDiffs.slice(0, 30).join('\n')}`,
    );
  }
  if (patch.mergeDiffs.length > 0) {
    throw new Error(
      `Merging authored values into the source template differs from source for "${recipe.name}":\n${patch.mergeDiffs.slice(0, 30).join('\n')}`,
    );
  }
  const text = JSON.stringify(patch.patched, null, 2);
  const rawInput = properties.getByTestId('scenario-raw-input').locator('.cm-content');
  const apply = properties.getByTestId('scenario-raw-apply');
  // Large documents (e.g. 24-obstacle scenarios) make CodeMirror's locator.fill slow;
  // paste via clipboard is both human-like and near-instant, with fill as fallback.
  const pasted = await page.evaluate(async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      return false;
    }
  }, text);
  if (pasted) {
    const modifier = process.platform === 'darwin' ? 'Meta' : 'Control';
    await rawInput.click();
    await page.keyboard.press(`${modifier}+A`);
    await page.keyboard.press(`${modifier}+V`);
    await page
      .waitForFunction(
        () => {
          const button = document.querySelector<HTMLButtonElement>(
            '[data-testid="scenario-raw-apply"]',
          );
          return Boolean(button && !button.disabled);
        },
        undefined,
        { timeout: 5_000 },
      )
      .catch(() => undefined);
  }
  if (!(await apply.isEnabled().catch(() => false))) {
    await rawInput.fill(text);
  }
  await expect(apply).toBeEnabled();
  await apply.click();
  await expect(properties.getByTestId('scenario-raw-error')).toHaveCount(0);
  await expect(apply).toBeDisabled();
  await properties.getByRole('button', { name: 'Form', exact: true }).click();
  await expect(properties.getByTestId('scenario-properties-form')).toBeVisible();
  return {
    expectedRaw: patch.expectedRaw,
    authoredModelDiffs: patch.authoredModelDiffs,
    mergeDiffs: patch.mergeDiffs,
  };
}

// ─── export ───────────────────────────────────────────────────────────────

export interface ExportedScenario {
  filename: string;
  text: string;
  size: number;
  href: string;
}

export async function exportScenarioDocument(
  page: Page,
  exportName: string,
): Promise<ExportedScenario> {
  const before = (await readMockState(page)).downloads.length;
  page.once('dialog', (dialog) => {
    void dialog.accept(exportName);
  });
  await page.getByTestId('menu-file').click();
  await page.getByTestId('menuitem-exportScenario').click();
  await expect
    .poll(async () => (await readMockState(page)).downloads.length, { timeout: 30_000 })
    .toBe(before + 1);
  const state = await readMockState(page);
  const download = state.downloads.at(-1);
  if (!download) throw new Error('Scenario export did not record a download');
  await expect
    .poll(
      () =>
        page.evaluate((href) => {
          const blob = window.__amsE2E.blobByUrl?.get(href);
          return Boolean(blob && blob.size > 0);
        }, download.href),
      { timeout: 20_000 },
    )
    .toBe(true);
  const text = await page.evaluate(async (href) => {
    const blob = window.__amsE2E.blobByUrl?.get(href);
    if (!blob) throw new Error(`missing blob for ${href}`);
    return blob.text();
  }, download.href);
  return { filename: download.filename, text, size: download.size, href: download.href };
}

// ─── semantic comparison ──────────────────────────────────────────────────

export interface SemanticDiffOptions {
  positionTolerance?: number;
  headingTolerance?: number;
  scalarTolerance?: number;
  dimensionTolerance?: number;
}

const DEFAULT_DIFF_TOLERANCE: Required<SemanticDiffOptions> = {
  positionTolerance: 1e-3,
  headingTolerance: 1e-3,
  scalarTolerance: 1e-3,
  dimensionTolerance: 1e-6,
};

function closeEnough(actual: number, expected: number, tolerance: number): boolean {
  return Math.abs(actual - expected) <= tolerance;
}

function show(value: unknown): string {
  if (typeof value === 'number') return String(Number(value.toPrecision(12)));
  return JSON.stringify(value);
}

function diffNumber(
  diffs: string[],
  path: string,
  expected: number,
  actual: number,
  tolerance: number,
): void {
  if (!closeEnough(actual, expected, tolerance)) {
    diffs.push(`${path}: expected ${show(expected)}, got ${show(actual)}`);
  }
}

function diffOptionalNumber(
  diffs: string[],
  path: string,
  expected: number | undefined,
  actual: number | undefined,
  tolerance: number,
): void {
  const hasExpected = typeof expected === 'number';
  const hasActual = typeof actual === 'number';
  if (!hasExpected && !hasActual) return;
  if (hasExpected !== hasActual) {
    diffs.push(`${path}: expected ${show(expected)}, got ${show(actual)}`);
    return;
  }
  diffNumber(diffs, path, expected as number, actual as number, tolerance);
}

function diffOptionalString(
  diffs: string[],
  path: string,
  expected: string | undefined,
  actual: string | undefined,
): void {
  if ((expected ?? null) !== (actual ?? null)) {
    diffs.push(`${path}: expected ${show(expected)}, got ${show(actual)}`);
  }
}

function diffPoint(
  diffs: string[],
  path: string,
  expected: { x: number; y: number; z?: number; h?: number; v?: number } | undefined,
  actual: { x: number; y: number; z?: number; h?: number; v?: number } | undefined,
  tolerance: Required<SemanticDiffOptions>,
): void {
  if (!expected || !actual) {
    if (Boolean(expected) !== Boolean(actual)) {
      diffs.push(
        `${path}: expected ${expected ? 'point' : 'absent'}, got ${actual ? 'point' : 'absent'}`,
      );
    }
    return;
  }
  diffNumber(diffs, `${path}.x`, expected.x, actual.x, tolerance.positionTolerance);
  diffNumber(diffs, `${path}.y`, expected.y, actual.y, tolerance.positionTolerance);
  diffOptionalNumber(diffs, `${path}.z`, expected.z, actual.z, tolerance.positionTolerance);
  diffOptionalNumber(diffs, `${path}.h`, expected.h, actual.h, tolerance.headingTolerance);
  diffOptionalNumber(diffs, `${path}.v`, expected.v, actual.v, tolerance.scalarTolerance);
}

function diffDimensions(
  diffs: string[],
  path: string,
  expected: Dimensions,
  actual: Dimensions,
  tolerance: number,
): void {
  diffNumber(diffs, `${path}.length`, expected.length, actual.length, tolerance);
  diffNumber(diffs, `${path}.width`, expected.width, actual.width, tolerance);
  diffNumber(diffs, `${path}.height`, expected.height, actual.height, tolerance);
}

function diffEventAction(
  diffs: string[],
  path: string,
  expected: ScenarioEventAction,
  actual: ScenarioEventAction,
  tolerance: Required<SemanticDiffOptions>,
): void {
  if (expected.kind !== actual.kind) {
    diffs.push(`${path}.kind: expected ${show(expected.kind)}, got ${show(actual.kind)}`);
    return;
  }
  if (expected.kind === 'speed' && actual.kind === 'speed') {
    diffNumber(
      diffs,
      `${path}.targetSpeed`,
      expected.targetSpeed,
      actual.targetSpeed,
      tolerance.scalarTolerance,
    );
    const expRel = expected.relativeTargetSpeed;
    const actRel = actual.relativeTargetSpeed;
    if (Boolean(expRel) !== Boolean(actRel)) {
      diffs.push(`${path}.relativeTargetSpeed: expected ${show(expRel)}, got ${show(actRel)}`);
    } else if (expRel && actRel) {
      diffOptionalString(
        diffs,
        `${path}.relativeTargetSpeed.entityRef`,
        expRel.entityRef,
        actRel.entityRef,
      );
      diffOptionalString(
        diffs,
        `${path}.relativeTargetSpeed.valueType`,
        expRel.valueType,
        actRel.valueType,
      );
      diffNumber(
        diffs,
        `${path}.relativeTargetSpeed.value`,
        expRel.value,
        actRel.value,
        tolerance.scalarTolerance,
      );
    }
    diffOptionalString(
      diffs,
      `${path}.dynamicsShape`,
      expected.dynamicsShape,
      actual.dynamicsShape,
    );
    diffOptionalString(
      diffs,
      `${path}.dynamicsDimension`,
      expected.dynamicsDimension,
      actual.dynamicsDimension,
    );
    diffNumber(
      diffs,
      `${path}.dynamicsValue`,
      expected.dynamicsValue,
      actual.dynamicsValue,
      tolerance.scalarTolerance,
    );
  } else if (expected.kind === 'laneChange' && actual.kind === 'laneChange') {
    diffNumber(
      diffs,
      `${path}.relativeTargetLane`,
      expected.relativeTargetLane,
      actual.relativeTargetLane,
      tolerance.scalarTolerance,
    );
    diffOptionalString(diffs, `${path}.targetRef`, expected.targetRef, actual.targetRef);
    diffOptionalString(
      diffs,
      `${path}.dynamicsDimension`,
      expected.dynamicsDimension,
      actual.dynamicsDimension,
    );
    diffNumber(
      diffs,
      `${path}.dynamicsValue`,
      expected.dynamicsValue,
      actual.dynamicsValue,
      tolerance.scalarTolerance,
    );
  }
}

function diffTrigger(
  diffs: string[],
  path: string,
  expected: ScenarioTrigger | null,
  actual: ScenarioTrigger | null,
  tolerance: Required<SemanticDiffOptions>,
): void {
  if (!expected || !actual) {
    if (Boolean(expected) !== Boolean(actual)) {
      diffs.push(`${path}: expected ${show(expected)}, got ${show(actual)}`);
    }
    return;
  }
  diffOptionalString(diffs, `${path}.kind`, expected.kind, actual.kind);
  diffOptionalString(diffs, `${path}.rule`, expected.rule, actual.rule);
  diffNumber(diffs, `${path}.value`, expected.value, actual.value, tolerance.scalarTolerance);
  diffPoint(diffs, `${path}.position`, expected.position, actual.position, tolerance);
  diffOptionalString(diffs, `${path}.targetRef`, expected.targetRef, actual.targetRef);
  diffOptionalString(
    diffs,
    `${path}.relativeDistanceType`,
    expected.relativeDistanceType,
    actual.relativeDistanceType,
  );
  diffOptionalString(diffs, `${path}.conditionName`, expected.conditionName, actual.conditionName);
  diffOptionalString(diffs, `${path}.conditionEdge`, expected.conditionEdge, actual.conditionEdge);
  diffOptionalNumber(
    diffs,
    `${path}.delay`,
    expected.delay,
    actual.delay,
    tolerance.scalarTolerance,
  );
  diffOptionalString(
    diffs,
    `${path}.triggeringEntitiesRule`,
    expected.triggeringEntitiesRule,
    actual.triggeringEntitiesRule,
  );
  const expRefs = expected.triggeringEntityRefs;
  const actRefs = actual.triggeringEntityRefs;
  if (JSON.stringify(expRefs ?? null) !== JSON.stringify(actRefs ?? null)) {
    diffs.push(`${path}.triggeringEntityRefs: expected ${show(expRefs)}, got ${show(actRefs)}`);
  }
}

function diffEvents(
  diffs: string[],
  path: string,
  expected: ScenarioRecipeEvent[],
  actual: ScenarioObstacle['events'],
  tolerance: Required<SemanticDiffOptions>,
): void {
  if (expected.length !== actual.length) {
    diffs.push(`${path}.length: expected ${expected.length}, got ${actual.length}`);
  }
  const count = Math.min(expected.length, actual.length);
  for (let index = 0; index < count; index += 1) {
    const exp = expected[index]!;
    const act = actual[index]!;
    const base = `${path}[${index}]`;
    diffOptionalString(diffs, `${base}.name`, exp.name, act.name);
    diffTrigger(diffs, `${base}.trigger`, exp.trigger, act.trigger, tolerance);
    const expActions = exp.actions && exp.actions.length > 0 ? exp.actions : [exp.action];
    const actActions = act.actions && act.actions.length > 0 ? act.actions : [act.action];
    if (expActions.length !== actActions.length) {
      diffs.push(`${base}.actions.length: expected ${expActions.length}, got ${actActions.length}`);
    }
    const actionCount = Math.min(expActions.length, actActions.length);
    for (let actionIndex = 0; actionIndex < actionCount; actionIndex += 1) {
      diffEventAction(
        diffs,
        `${base}.actions[${actionIndex}]`,
        expActions[actionIndex]!,
        actActions[actionIndex]!,
        tolerance,
      );
    }
  }
}

function diffMeta(
  diffs: string[],
  expected: ScenarioMeta,
  actual: ScenarioMeta,
  tolerance: Required<SemanticDiffOptions>,
): void {
  for (const key of ['id', 'mapId', 'mapDir', 'type', 'descriptionEn', 'authorName'] as const) {
    diffOptionalString(diffs, `meta.${key}`, expected[key], actual[key]);
  }
  if (JSON.stringify(expected.tags) !== JSON.stringify(actual.tags)) {
    diffs.push(`meta.tags: expected ${show(expected.tags)}, got ${show(actual.tags)}`);
  }
  diffOptionalNumber(
    diffs,
    'meta.simulatorTime',
    expected.simulatorTime,
    actual.simulatorTime,
    tolerance.scalarTolerance,
  );
}

function diffEgo(
  diffs: string[],
  expected: ScenarioRecipeEgo,
  actual: ScenarioEgo,
  tolerance: Required<SemanticDiffOptions>,
): void {
  diffPoint(diffs, 'ego.start', expected.start, actual.start, tolerance);
  diffPoint(diffs, 'ego.end', expected.end, actual.end, tolerance);
  if (expected.waypoints.length !== actual.waypoints.length) {
    diffs.push(
      `ego.waypoints.length: expected ${expected.waypoints.length}, got ${actual.waypoints.length}`,
    );
  }
  const waypointCount = Math.min(expected.waypoints.length, actual.waypoints.length);
  for (let index = 0; index < waypointCount; index += 1) {
    diffPoint(
      diffs,
      `ego.waypoints[${index}]`,
      expected.waypoints[index],
      actual.waypoints[index],
      tolerance,
    );
  }
  diffPoint(diffs, 'ego.parkingPoint', expected.parkingPoint, actual.parkingPoint, tolerance);
  // Blank OpenSCENARIO skeletons default startVelocity to 0; treat absent as 0 m/s.
  diffNumber(
    diffs,
    'ego.startVelocity',
    expected.startVelocity ?? 0,
    actual.startVelocity ?? 0,
    tolerance.scalarTolerance,
  );
  diffNumber(
    diffs,
    'ego.startAcceleration',
    expected.startAcceleration ?? 0,
    actual.startAcceleration ?? 0,
    tolerance.scalarTolerance,
  );
}

function diffObstacles(
  diffs: string[],
  expected: ScenarioRecipeObstacle[],
  actual: ScenarioObstacle[],
  tolerance: Required<SemanticDiffOptions>,
): void {
  if (expected.length !== actual.length) {
    diffs.push(`obstacles.length: expected ${expected.length}, got ${actual.length}`);
  }
  const count = Math.min(expected.length, actual.length);
  for (let index = 0; index < count; index += 1) {
    const exp = expected[index]!;
    const act = actual[index]!;
    const base = `obstacles[${index}]`;
    diffOptionalString(diffs, `${base}.name`, exp.name, act.name);
    if (exp.apolloId !== act.apolloId) {
      diffs.push(`${base}.apolloId: expected ${exp.apolloId}, got ${act.apolloId}`);
    }
    diffOptionalString(diffs, `${base}.kind`, exp.kind, act.kind);
    diffOptionalString(diffs, `${base}.category`, exp.category, act.category);
    diffDimensions(
      diffs,
      `${base}.dimensions`,
      exp.dimensions,
      act.dimensions,
      tolerance.dimensionTolerance,
    );
    diffPoint(diffs, `${base}.position`, exp.position, act.position, tolerance);
    diffNumber(
      diffs,
      `${base}.initialSpeed`,
      exp.initialSpeed,
      act.initialSpeed,
      tolerance.scalarTolerance,
    );
    if (exp.moving !== act.moving) {
      diffs.push(`${base}.moving: expected ${exp.moving}, got ${act.moving}`);
    }
    diffOptionalString(diffs, `${base}.triggerType`, exp.triggerType, act.triggerType);
    diffOptionalNumber(
      diffs,
      `${base}.triggerValue`,
      exp.triggerValue,
      act.triggerValue,
      tolerance.scalarTolerance,
    );
    if (exp.trajectory.length !== act.trajectory.length) {
      diffs.push(
        `${base}.trajectory.length: expected ${exp.trajectory.length}, got ${act.trajectory.length}`,
      );
    }
    const vertexCount = Math.min(exp.trajectory.length, act.trajectory.length);
    for (let vertexIndex = 0; vertexIndex < vertexCount; vertexIndex += 1) {
      const expVertex = exp.trajectory[vertexIndex]!;
      const actVertex = act.trajectory[vertexIndex]! as TrajectoryVertex;
      diffPoint(diffs, `${base}.trajectory[${vertexIndex}]`, expVertex, actVertex, tolerance);
      diffOptionalNumber(
        diffs,
        `${base}.trajectory[${vertexIndex}].speed`,
        expVertex.speed,
        actVertex.speed,
        tolerance.scalarTolerance,
      );
    }
    diffEvents(diffs, `${base}.events`, exp.events, act.events, tolerance);
  }
}

function diffTrafficLights(
  diffs: string[],
  expected: ScenarioRecipeTrafficLight[],
  actual: ScenarioTrafficLight[],
  tolerance: Required<SemanticDiffOptions>,
): void {
  if (expected.length !== actual.length) {
    diffs.push(`trafficLights.length: expected ${expected.length}, got ${actual.length}`);
  }
  const count = Math.min(expected.length, actual.length);
  for (let index = 0; index < count; index += 1) {
    const exp = expected[index]!;
    const act = actual[index]!;
    const base = `trafficLights[${index}]`;
    diffOptionalString(diffs, `${base}.signalId`, exp.signalId, act.signalId);
    diffPoint(diffs, `${base}.location`, exp.location, act.location, tolerance);
    diffOptionalString(diffs, `${base}.triggerType`, exp.triggerType, act.triggerType);
    diffOptionalNumber(
      diffs,
      `${base}.triggerValue`,
      exp.triggerValue,
      act.triggerValue,
      tolerance.scalarTolerance,
    );
    diffOptionalString(diffs, `${base}.initialColor`, exp.initialColor, act.initialColor);
    if ((exp.initialBlink ?? null) !== (act.initialBlink ?? null)) {
      diffs.push(
        `${base}.initialBlink: expected ${show(exp.initialBlink)}, got ${show(act.initialBlink)}`,
      );
    }
    diffOptionalNumber(
      diffs,
      `${base}.initialKeepTime`,
      exp.initialKeepTime,
      act.initialKeepTime,
      tolerance.scalarTolerance,
    );
    if (exp.stateGroup.length !== act.stateGroup.length) {
      diffs.push(
        `${base}.stateGroup.length: expected ${exp.stateGroup.length}, got ${act.stateGroup.length}`,
      );
    }
    const stateCount = Math.min(exp.stateGroup.length, act.stateGroup.length);
    for (let stateIndex = 0; stateIndex < stateCount; stateIndex += 1) {
      const expState = exp.stateGroup[stateIndex]!;
      const actState = act.stateGroup[stateIndex]!;
      const stateBase = `${base}.stateGroup[${stateIndex}]`;
      diffOptionalString(diffs, `${stateBase}.color`, expState.color, actState.color);
      diffOptionalNumber(
        diffs,
        `${stateBase}.keepTime`,
        expState.keepTime,
        actState.keepTime,
        tolerance.scalarTolerance,
      );
      if ((expState.blink ?? null) !== (actState.blink ?? null)) {
        diffs.push(
          `${stateBase}.blink: expected ${show(expState.blink)}, got ${show(actState.blink)}`,
        );
      }
    }
  }
}

/** Compare the parsed semantics of an exported scenario against the recipe. */
export function diffScenarioSemantics(
  recipe: ScenarioDrawRecipe,
  exportedRaw: unknown,
  options: SemanticDiffOptions = {},
): string[] {
  const tolerance: Required<SemanticDiffOptions> = {
    ...DEFAULT_DIFF_TOLERANCE,
    ...options,
  };
  const actual: ScenarioDoc = parseScenario(exportedRaw);
  const diffs: string[] = [];
  if (recipe.format !== actual.format) {
    diffs.push(`format: expected ${recipe.format}, got ${actual.format}`);
  }
  diffMeta(diffs, recipe.meta, actual.meta, tolerance);
  diffEgo(diffs, recipe.ego, actual.ego, tolerance);
  diffObstacles(diffs, recipe.obstacles, actual.obstacles, tolerance);
  diffTrafficLights(diffs, recipe.trafficLights, actual.trafficLights, tolerance);
  return diffs;
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map((item) => stableJson(item)).join(',')}]`;
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableJson(record[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

/** Verify top-level and scenario-level raw-only extras were restored in the export. */
export function diffScenarioRawExtras(recipe: ScenarioDrawRecipe, exportedRaw: unknown): string[] {
  const diffs: string[] = [];
  const raw = asRecord(exportedRaw);
  if (!raw) return ['exported raw is not an object'];
  const scenario = asRecord(raw.scenario);
  for (const [key, expected] of Object.entries(recipe.rawExtras.top)) {
    if (stableJson(raw[key]) !== stableJson(expected)) {
      diffs.push(`raw.${key}: expected ${stableJson(expected)}, got ${stableJson(raw[key])}`);
    }
  }
  for (const [key, expected] of Object.entries(recipe.rawExtras.scenario)) {
    if (stableJson(scenario?.[key]) !== stableJson(expected)) {
      diffs.push(
        `raw.scenario.${key}: expected ${stableJson(expected)}, got ${stableJson(scenario?.[key])}`,
      );
    }
  }
  return diffs;
}

// ─── end-to-end orchestration ─────────────────────────────────────────────

export interface ScenarioReplayReport {
  recipe: ScenarioDrawRecipe;
  exported: ExportedScenario;
  semanticDiffs: string[];
  rawExtraDiffs: string[];
  /** Exact JSON deep-diff paths between the source template (pruned/reordered to the recipe) and the export. */
  jsonDiffs: string[];
  /** UI-authored modeled value diffs against the source before merging (tight tolerance). */
  authoredModelDiffs: string[];
  /** Diffs between the source template + authored merge and the expected source template. */
  mergeDiffs: string[];
  placementErrors: PlacementErrorRecord[];
  timings: {
    createMs: number;
    egoMs: number;
    obstaclesMs: number;
    lightsMs: number;
    rawMs: number;
    exportMs: number;
    totalMs: number;
  };
  counts: { placedObstacles: number; placedTrafficLights: number };
}

export interface AuthorScenarioOptions {
  /** Prompt value for the export dialog (defaults to the recipe name). */
  exportName?: string;
  /** Save exported JSON under .tmp/draw-recipes/exported/scenarios/ (default true). */
  saveExported?: boolean;
  /** Save a viewport screenshot under .tmp/draw-recipes/screenshots/scenarios/ (default true). */
  saveScreenshot?: boolean;
}

/**
 * Author a full scenario from a blank workspace using only real UI interactions
 * (File → New Scenario, scene tools on the map, Inspector forms, raw JSON editor,
 * File → Export Scenario), then verify normalized semantics against the recipe.
 */
export async function authorScenarioFromRecipe(
  page: Page,
  recipe: ScenarioDrawRecipe,
  options: AuthorScenarioOptions = {},
): Promise<ScenarioReplayReport> {
  const started = Date.now();
  const placementErrors: PlacementErrorRecord[] = [];
  const exportName = options.exportName ?? recipe.name;

  const createStarted = Date.now();
  await openBlankScenarioWorkspace(page, recipe);
  await fitScenarioBounds(page, recipe.bounds);
  const createMs = Date.now() - createStarted;

  const egoStarted = Date.now();
  await authorEgo(page, recipe, placementErrors);
  const egoMs = Date.now() - egoStarted;

  const obstaclesStarted = Date.now();
  for (let index = 0; index < recipe.obstacles.length; index += 1) {
    await authorObstacle(page, recipe, recipe.obstacles[index]!, index, placementErrors);
  }
  const obstaclesMs = Date.now() - obstaclesStarted;

  const lightsStarted = Date.now();
  for (let index = 0; index < recipe.trafficLights.length; index += 1) {
    await authorTrafficLight(page, recipe, recipe.trafficLights[index]!, index, placementErrors);
  }
  const lightsMs = Date.now() - lightsStarted;

  const summary = await ensureScenariosPanel(page);
  await expect(summary).toContainText(obstacleSummaryPattern(recipe.obstacles.length));
  await expect(summary).toContainText(trafficLightSummaryPattern(recipe.trafficLights.length));

  const rawStarted = Date.now();
  const rawPatch = await patchScenarioViaRawEditor(page, recipe);
  const rawMs = Date.now() - rawStarted;

  if (options.saveScreenshot !== false) {
    fs.mkdirSync(SCENARIO_SCREENSHOT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(SCENARIO_SCREENSHOT_DIR, `${recipe.name}.png`) });
  }

  const exportStarted = Date.now();
  const exported = await exportScenarioDocument(page, exportName);
  const exportMs = Date.now() - exportStarted;

  if (options.saveExported !== false) {
    fs.mkdirSync(EXPORTED_SCENARIO_DIR, { recursive: true });
    fs.writeFileSync(path.join(EXPORTED_SCENARIO_DIR, `${recipe.name}.json`), exported.text);
  }

  const exportedRaw: unknown = JSON.parse(exported.text);
  const semanticDiffs = diffScenarioSemantics(recipe, exportedRaw);
  const rawExtraDiffs = diffScenarioRawExtras(recipe, exportedRaw);
  const jsonDiffs = diffScenarioJson(rawPatch.expectedRaw, exportedRaw);
  const totalMs = Date.now() - started;
  const report: ScenarioReplayReport = {
    recipe,
    exported,
    semanticDiffs,
    rawExtraDiffs,
    jsonDiffs,
    authoredModelDiffs: rawPatch.authoredModelDiffs,
    mergeDiffs: rawPatch.mergeDiffs,
    placementErrors,
    timings: { createMs, egoMs, obstaclesMs, lightsMs, rawMs, exportMs, totalMs },
    counts: {
      placedObstacles: recipe.obstacles.length,
      placedTrafficLights: recipe.trafficLights.length,
    },
  };
  console.log(
    `[scenario-replay] ${recipe.name}: total=${totalMs}ms create=${createMs} ego=${egoMs} obstacles=${obstaclesMs} lights=${lightsMs} raw=${rawMs} export=${exportMs} diffs=${semanticDiffs.length} rawExtraDiffs=${rawExtraDiffs.length} jsonDiffs=${jsonDiffs.length} authoredModelDiffs=${rawPatch.authoredModelDiffs.length} mergeDiffs=${rawPatch.mergeDiffs.length} maxPlacementErr=${Math.max(0, ...placementErrors.map((e) => e.errorMeters)).toFixed(3)}m`,
  );
  expect(
    report.authoredModelDiffs,
    `UI-authored modeled values differ from source for ${recipe.name}:\n${report.authoredModelDiffs.slice(0, 30).join('\n')}`,
  ).toEqual([]);
  expect(
    report.mergeDiffs,
    `Source-template merge differs from source for ${recipe.name}:\n${report.mergeDiffs.slice(0, 30).join('\n')}`,
  ).toEqual([]);
  expect(
    report.jsonDiffs,
    `Exported JSON differs from source for ${recipe.name}:\n${report.jsonDiffs.slice(0, 30).join('\n')}`,
  ).toEqual([]);
  return report;
}
