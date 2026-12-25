import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from './fixtures/app';
import {
  authorScenarioFromRecipe,
  EXPORTED_SCENARIO_DIR,
  loadScenarioManifest,
  loadScenarioRecipe,
  SCENARIO_SCREENSHOT_DIR,
  installScenarioInit,
} from './helpers/scenarioReplay';

/**
 * Representative scenarios covering the three authoring regimes:
 *  (a) classic Apollo JSON (agent/trackedPoint/trafficLights), including the corpus typo
 *      `apollo_virutal_map` → `apollo_virtual_map` and a 3 km workspace extent where map
 *      clicks are refined through Inspector X/Y fields;
 *  (b) simple OpenSCENARIO (ego start/end/waypoints/parking/velocity/acceleration plus
 *      vehicle + static obstacles with single-vertex trajectories), on a local tmerc map;
 *  (c) complex OpenSCENARIO with a multi-vertex trajectory, a dynamic speed event and
 *      four traffic lights (TIME triggers, initialState blink/keepTime 0, one phase group).
 *
 * Each test starts from a blank Drawing workspace, creates the scenario through
 * File → New Scenario, picks the Custom PROJ, authors every entity via real canvas
 * tools + Inspector forms, patches metadata/raw-only extras through the JSON editor,
 * exports the scenario through File → Export Scenario, and compares parsed semantics
 * (and raw-only extras) with the recipe.
 */
const CLASSIC_SCENARIO = '665f4cd8d151dbe34bb51fc9__643e932deebb29325678d3ca';
const SIMPLE_OPENSCENARIO = '66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221';
const COMPLEX_OPENSCENARIO = '66c44a177f5c5f42a774527a__66bf11487e05ad0018901885';

function assertArtifactsSaved(recipeName: string): void {
  const exportedPath = path.join(EXPORTED_SCENARIO_DIR, `${recipeName}.json`);
  const screenshotPath = path.join(SCENARIO_SCREENSHOT_DIR, `${recipeName}.png`);
  expect(fs.existsSync(exportedPath), `expected exported JSON at ${exportedPath}`).toBe(true);
  expect(fs.existsSync(screenshotPath), `expected screenshot at ${screenshotPath}`).toBe(true);
}

test.describe('reproduce scenarios from a blank workspace via real UI', () => {
  test('classic: redraws the 16-obstacle tracked/static pedestrian scenario and its traffic light', async ({
    ams,
    page,
  }) => {
    test.setTimeout(300_000);
    void ams;
    await installScenarioInit(page);
    const recipe = loadScenarioRecipe(CLASSIC_SCENARIO);

    const report = await authorScenarioFromRecipe(page, recipe);

    expect(report.exported.filename).toBe(`${recipe.name}.json`);
    expect(report.counts).toEqual({ placedObstacles: 16, placedTrafficLights: 1 });
    // 2 ego endpoints + 16 obstacles + 1 traffic light; each raw map-pixel placement is
    // refined through Inspector fields (the 3 km classic workspace makes the raw click
    // coarser than 0.25 m).
    expect(report.placementErrors.length).toBe(2 + 16 + 1);
    expect(report.placementErrors.every((entry) => entry.refined)).toBe(true);
    expect(report.semanticDiffs).toEqual([]);
    expect(report.rawExtraDiffs).toEqual([]);
    expect(report.jsonDiffs).toEqual([]);
    expect(report.authoredModelDiffs).toEqual([]);
    assertArtifactsSaved(recipe.name);
  });

  test('simple OpenSCENARIO: redraws ego route/parking plus vehicle and static obstacles', async ({
    ams,
    page,
  }) => {
    test.setTimeout(240_000);
    void ams;
    await installScenarioInit(page);
    const recipe = loadScenarioRecipe(SIMPLE_OPENSCENARIO);

    const report = await authorScenarioFromRecipe(page, recipe);

    expect(report.exported.filename).toBe(`${recipe.name}.json`);
    expect(report.counts).toEqual({ placedObstacles: 3, placedTrafficLights: 0 });
    // 2 ego endpoints + 2 waypoints + 3 obstacles.
    expect(report.placementErrors.length).toBe(2 + 2 + 3);
    // Local ParkingLot_V1.0 fits at maxZoom 19: raw canvas clicks should be sub-0.25 m.
    const maxClickError = Math.max(...report.placementErrors.map((entry) => entry.errorMeters));
    expect(maxClickError).toBeLessThanOrEqual(0.25);
    expect(report.semanticDiffs).toEqual([]);
    expect(report.rawExtraDiffs).toEqual([]);
    expect(report.jsonDiffs).toEqual([]);
    expect(report.authoredModelDiffs).toEqual([]);
    assertArtifactsSaved(recipe.name);
  });

  test('complex OpenSCENARIO: redraws a trajectory, a dynamic event, and four traffic lights', async ({
    ams,
    page,
  }) => {
    test.setTimeout(300_000);
    void ams;
    await installScenarioInit(page);
    const recipe = loadScenarioRecipe(COMPLEX_OPENSCENARIO);

    const report = await authorScenarioFromRecipe(page, recipe);

    expect(report.exported.filename).toBe(`${recipe.name}.json`);
    expect(report.counts).toEqual({ placedObstacles: 1, placedTrafficLights: 4 });
    // 2 ego endpoints + 1 obstacle + 4 traffic lights (trajectory vertices are stroked on
    // the canvas, then each vertex is refined through the Inspector trajectory editor).
    expect(report.placementErrors.length).toBe(2 + 1 + 4);
    expect(report.placementErrors.every((entry) => entry.refined)).toBe(true);
    expect(report.semanticDiffs).toEqual([]);
    expect(report.rawExtraDiffs).toEqual([]);
    expect(report.jsonDiffs).toEqual([]);
    expect(report.authoredModelDiffs).toEqual([]);
    assertArtifactsSaved(recipe.name);
  });

  test('corpus sweep: reproduces every generated scenario recipe from blank (opt-in)', async ({
    ams,
    page,
  }) => {
    test.skip(
      process.env.DRAW_ALL_SCENARIOS !== '1',
      'Set DRAW_ALL_SCENARIOS=1 to run the full 380-scenario corpus sweep.',
    );
    test.setTimeout(6 * 60 * 60 * 1000);
    void ams;
    await installScenarioInit(page);
    const manifest = loadScenarioManifest();
    const only = (process.env.DRAW_SCENARIO_ONLY ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    let entries = only.length
      ? manifest.filter((entry) => only.some((needle) => entry.name.includes(needle)))
      : manifest;
    const shard = process.env.DRAW_SCENARIO_SHARD;
    if (shard) {
      const [rawIndex, rawTotal] = shard.split('/').map(Number);
      if (
        typeof rawIndex === 'number' &&
        typeof rawTotal === 'number' &&
        rawIndex >= 1 &&
        rawTotal >= 1
      ) {
        entries = entries.filter((_, index) => index % rawTotal === rawIndex - 1);
      }
    }
    const failures: string[] = [];
    const resume = process.env.DRAW_SCENARIO_RESUME === '1';
    let completed = 0;
    let skipped = 0;
    for (const entry of entries) {
      const exportedPath = path.join(EXPORTED_SCENARIO_DIR, `${entry.name}.json`);
      if (resume && fs.existsSync(exportedPath)) {
        skipped += 1;
        continue;
      }
      const recipe = loadScenarioRecipe(entry.name);
      try {
        const report = await authorScenarioFromRecipe(page, recipe, {
          saveExported: true,
          saveScreenshot: process.env.DRAW_SCENARIO_SCREENSHOTS === '1',
        });
        completed += 1;
        if (
          report.jsonDiffs.length > 0 ||
          report.authoredModelDiffs.length > 0 ||
          report.mergeDiffs.length > 0 ||
          report.semanticDiffs.length > 0 ||
          report.rawExtraDiffs.length > 0
        ) {
          failures.push(
            `${entry.name}\n  json: ${report.jsonDiffs.join('; ')}\n  authored: ${report.authoredModelDiffs.join('; ')}\n  merge: ${report.mergeDiffs.join('; ')}\n  semantic: ${report.semanticDiffs.join('; ')}\n  raw: ${report.rawExtraDiffs.join('; ')}`,
          );
        }
      } catch (error) {
        failures.push(
          `${entry.name}\n  error: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
    console.log(
      `[scenario-sweep] completed ${completed}/${entries.length}; skipped=${skipped}; failures=${failures.length}`,
    );
    expect(failures, `Scenario sweep failures:\n${failures.slice(0, 25).join('\n')}`).toEqual([]);
  });
});
