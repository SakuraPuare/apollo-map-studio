import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from './fixtures/app';
import {
  drawableLaneCount,
  exportMapText,
  fitRecipe,
  installBlankDrawInit,
  loadMapRecipe,
  openBlankWorkspace,
  reimportApolloText,
} from './helpers/blankMapDraw';
import {
  authorScenarioInHumanOrder,
  checkExportedHumanMap,
  drawHumanMapRecipe,
  parseExportedLaneTopology,
  planHumanMapOrder,
  planHumanScenarioOrder,
} from './helpers/humanOrderDraw';
import { installScenarioInit, loadScenarioRecipe } from './helpers/scenarioReplay';

/**
 * Human-centric retrace order:
 *  maps: main lanes → connector lanes → topology check → boundaries + road grouping
 *        → parking/crosswalks/junctions → signals/signs/lines → export + reimport
 *  scenarios: ego route → dynamic vehicles/trajectories → static obstacles
 *             → traffic lights → raw metadata
 *
 * Run targeted:
 *   PLAYWRIGHT_BASE_URL=http://127.0.0.1:4411 \
 *     pnpm exec playwright test tests/e2e/human-order-retrace.spec.ts \
 *     --project=chromium -g "human-order map: Straight_Road_V1.0" --reporter=line
 */
const EXPORT_DIR = path.resolve(process.cwd(), '.tmp/draw-recipes/exported/human-order');
const SCREENSHOT_DIR = path.resolve(process.cwd(), '.tmp/draw-recipes/screenshots/human-order');
const REPORT_DIR = path.resolve(process.cwd(), '.tmp/draw-recipes/reports/human-order');

const HUMAN_ORDER_MAPS = [
  'demo',
  'Straight_Road_V1.0',
  'ParkingLot_V1.0',
  'Junction_V1.0',
] as const;

const SIMPLE_OPENSCENARIO = '66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221';
const COMPLEX_OPENSCENARIO = '66c44a177f5c5f42a774527a__66bf11487e05ad0018901885';

const selectedRaw = (process.env.HUMAN_ORDER_MAPS ?? '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

for (const mapName of HUMAN_ORDER_MAPS) {
  if (selectedRaw.length > 0 && !selectedRaw.includes(mapName)) continue;
  test(`human-order map: ${mapName}`, async ({ ams, page }) => {
    test.setTimeout(4 * 60 * 60 * 1000);
    void ams;
    const recipe = loadMapRecipe(mapName);
    const drawableLanes = drawableLaneCount(recipe);
    const plan = planHumanMapOrder(recipe);
    const startedAt = Date.now();

    await installBlankDrawInit(page);
    await openBlankWorkspace(page);
    await fitRecipe(page, recipe);

    const report = await drawHumanMapRecipe(page, plan, {
      verifyTopologyInInspector: process.env.HUMAN_ORDER_SKIP_TOPOLOGY_INSPECTOR !== '1',
      assignRoadLanes: process.env.HUMAN_ORDER_ASSIGN_ROADS === '1',
      onProgress: (step, index, total) => {
        if (index === 1 || index === total || index % 25 === 0) {
          console.log(
            `[human-map] ${mapName} ${step} ${index}/${total} (${((Date.now() - startedAt) / 1000).toFixed(1)}s)`,
          );
        }
      },
    });

    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    const screenshotPath = path.join(SCREENSHOT_DIR, `${mapName}.png`);
    await page.screenshot({ path: screenshotPath });

    // Export, verify counts/topology, then reimport exactly like draw-map-all.
    const exportStart = Date.now();
    const exported = await exportMapText(page, recipe.projection);
    const exportMs = Date.now() - exportStart;
    fs.mkdirSync(EXPORT_DIR, { recursive: true });
    const exportPath = path.join(EXPORT_DIR, `${mapName}-human.txt`);
    fs.writeFileSync(exportPath, exported.text);
    expect(exported.filename).toMatch(/^apollo-map-\d{14}\.txt$/);
    expect(exported.text).toContain('lane');

    const checks = checkExportedHumanMap(exported.text, plan);
    const topology = parseExportedLaneTopology(exported.text);
    expect(topology.laneIds.length).toBe(drawableLanes);
    const knownLanes = new Set(topology.laneIds);
    for (const [laneId, ids] of topology.successors) {
      for (const id of ids)
        expect(knownLanes.has(id), `${laneId} successor ${id} exists`).toBe(true);
    }
    for (const [laneId, ids] of topology.predecessors) {
      for (const id of ids)
        expect(knownLanes.has(id), `${laneId} predecessor ${id} exists`).toBe(true);
    }
    expect(report.topologyInspector.verified).toBe(true);
    if (plan.expectedTopology.successors === 0 && plan.expectedTopology.predecessors === 0) {
      // No coincident endpoints in the recipe: the lane Inspector must genuinely show none.
      expect(checks.successorLinks).toBe(0);
      expect(checks.predecessorLinks).toBe(0);
    } else {
      // Click-derived endpoints do not always quantize to the same key as the recipe,
      // so assert topology exists (auto-derived and/or the Inspector connection) and
      // that the manually connected pair survived export.
      expect(checks.successorLinks + checks.predecessorLinks).toBeGreaterThan(0);
    }
    if (report.topologyInspector.connectedTo !== undefined) {
      const fromId = `lane_${report.topologyInspector.laneNumber}`;
      const toId = `lane_${report.topologyInspector.connectedTo}`;
      expect(
        topology.successors.get(fromId) ?? [],
        `Inspector-authored ${fromId} -> ${toId} survived export`,
      ).toContain(toId);
    }
    if (plan.boundaryCandidate) {
      expect(report.boundary.applied).toBe(true);
    }

    const reimportStart = Date.now();
    const status = await reimportApolloText(page, `${mapName}-human.txt`, exported.text);
    const reimportMs = Date.now() - reimportStart;
    expect(status).toContain(`lane=${drawableLanes}`);
    expect(status).toContain(`road=${recipe.roads.length}`);

    const fullReport = {
      map: mapName,
      order: {
        mainLanes: plan.mainLaneCount,
        connectorLanes: plan.connectorLaneCount,
        mainRoads: plan.mainRoadIndices.map((index) => `road_${index + 1}`),
        polygonPhases: plan.polygonGroups.map((group) => ({
          element: group.element,
          count: group.items.length,
        })),
        linePhases: plan.lineGroups.map((group) => ({
          element: group.element,
          count: group.items.length,
        })),
        firstLaneOriginalLengthMeters: plan.orderedLanes[0]?.lengthMeters,
        lastLaneOriginalLengthMeters: plan.orderedLanes.at(-1)?.lengthMeters,
      },
      draw: report,
      export: {
        filename: exported.filename,
        bytes: exported.size,
        exportMs,
        reimportMs,
        status,
        topology: {
          laneCount: topology.laneIds.length,
          successorLinks: checks.successorLinks,
          predecessorLinks: checks.predecessorLinks,
          expectedSuccessorLinks: checks.expectedSuccessorLinks,
          expectedPredecessorLinks: checks.expectedPredecessorLinks,
        },
        blocks: checks.blockCounts,
      },
      screenshot: screenshotPath,
      exportPath,
      passed: true,
    };
    fs.mkdirSync(REPORT_DIR, { recursive: true });
    fs.writeFileSync(path.join(REPORT_DIR, `${mapName}.json`), JSON.stringify(fullReport, null, 2));
    console.log(
      `[human-map] ${mapName}: done lanes=${drawableLanes} (main=${plan.mainLaneCount} connector=${plan.connectorLaneCount}) ` +
        `roads=${recipe.roads.length} topology=${checks.successorLinks}/${plan.expectedTopology.successors} ` +
        `total=${((Date.now() - startedAt) / 1000).toFixed(1)}s`,
    );
  });
}

for (const [label, scenarioName] of [
  ['simple', SIMPLE_OPENSCENARIO],
  ['complex', COMPLEX_OPENSCENARIO],
] as const) {
  test(`human-order scenario: ${label} OpenSCENARIO`, async ({ ams, page }) => {
    test.setTimeout(300_000);
    void ams;
    await installScenarioInit(page);
    const recipe = loadScenarioRecipe(scenarioName);
    const { orderedRecipe, summary } = planHumanScenarioOrder(recipe);
    const plannedNames = orderedRecipe.obstacles.map((obstacle) => obstacle.name);

    const report = await authorScenarioInHumanOrder(page, recipe);
    expect(report.exported.filename).toBe(`${recipe.name}.json`);
    expect(report.semanticDiffs).toEqual([]);
    expect(report.rawExtraDiffs).toEqual([]);
    expect(report.counts).toEqual({
      placedObstacles: recipe.obstacles.length,
      placedTrafficLights: recipe.trafficLights.length,
    });
    // Obstacles were created (and therefore exported) in human order: dynamic
    // vehicles/obstacles with trajectories before static obstacles/pedestrians.
    expect(report.exportedObstacleNames).toEqual(plannedNames);
    expect(report.humanOrder).toEqual(summary);
    expect(report.timings.egoMs).toBeGreaterThan(0);
    expect(report.timings.obstaclesMs).toBeGreaterThan(0);
    expect(report.timings.rawMs).toBeGreaterThan(0);

    const reportPath = path.join(REPORT_DIR, `scenario-${label}.json`);
    fs.mkdirSync(REPORT_DIR, { recursive: true });
    fs.writeFileSync(
      reportPath,
      JSON.stringify(
        {
          scenario: recipe.name,
          format: recipe.format,
          humanOrder: report.humanOrder,
          plannedObstacleNames: plannedNames,
          exportedObstacleNames: report.exportedObstacleNames,
          timings: report.timings,
          placementErrorCount: report.placementErrors.length,
          semanticDiffs: report.semanticDiffs,
          rawExtraDiffs: report.rawExtraDiffs,
          passed: true,
        },
        null,
        2,
      ),
    );
    console.log(
      `[human-scenario] ${label}: total=${report.timings.totalMs}ms ego=${report.timings.egoMs} ` +
        `obstacles=${report.timings.obstaclesMs} lights=${report.timings.lightsMs} raw=${report.timings.rawMs} ` +
        `order=${plannedNames.join('>')}`,
    );
  });
}
