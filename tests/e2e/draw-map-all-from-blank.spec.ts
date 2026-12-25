import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from './fixtures/app';
import {
  drawableLaneCount,
  drawRecipeGeometry,
  exportMapText,
  fitRecipe,
  installBlankDrawInit,
  loadMapRecipe,
  openBlankWorkspace,
  reimportApolloText,
} from './helpers/blankMapDraw';

/**
 * Generic real-UI retrace for any map recipe under .tmp/draw-recipes/maps.
 *
 * Agents / long-running runs:
 *   DRAW_RETRACE_MAP=<map name> PLAYWRIGHT_BASE_URL=http://127.0.0.1:4400 \
 *     pnpm exec playwright test tests/e2e/draw-map-all-from-blank.spec.ts \
 *     --project=chromium -g "<map name>" --reporter=line
 *
 * Optional switches:
 *   DRAW_ALL_MAPS=1        run every recipe without -g
 *   DRAW_MAP_SKIP_EXPORT=1 skip export/reimport (only draw geometry + count)
 *   DRAW_MAP_SKIP_REIMPORT=1 export only, skip reimport of large text
 *
 * Each map writes a report at .tmp/draw-recipes/reports/maps/<name>.json.
 */
const EXPORT_ARTIFACT_DIR = path.resolve(process.cwd(), '.tmp/draw-recipes/exported');
const SCREENSHOT_DIR = path.resolve(process.cwd(), '.tmp/draw-recipes/screenshots');
const REPORT_DIR = path.resolve(process.cwd(), '.tmp/draw-recipes/reports/maps');

const ALL_MAPS = [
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

const selectedRaw = (process.env.DRAW_RETRACE_MAP ?? '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);
const selected =
  selectedRaw.length > 0 ? selectedRaw : process.env.DRAW_ALL_MAPS === '1' ? [...ALL_MAPS] : [];

const SKIP_EXPORT = process.env.DRAW_MAP_SKIP_EXPORT === '1';
const SKIP_REIMPORT = process.env.DRAW_MAP_SKIP_REIMPORT === '1';

for (const mapName of ALL_MAPS) {
  if (!selected.includes(mapName)) continue;
  test(`${mapName}: draws 0.25m-downsampled geometry stroke by stroke from a blank workspace`, async ({
    ams,
    page,
  }) => {
    test.setTimeout(12 * 60 * 60 * 1000);
    void ams;
    const recipe = loadMapRecipe(mapName);
    const drawableLanes = drawableLaneCount(recipe);
    const entityTotal = drawableLanes + recipe.polygons.length + recipe.lines.length;
    const startedAt = Date.now();
    const timings: Record<string, number> = {};
    const report: Record<string, unknown> = {
      map: mapName,
      projection: recipe.projection,
      entityTotal,
      counts: {
        lanes: drawableLanes,
        degenerateLanes: recipe.lanes.length - drawableLanes,
        polygons: recipe.polygons.length,
        lines: recipe.lines.length,
        roads: recipe.roads.length,
      },
    };

    await installBlankDrawInit(page);
    await openBlankWorkspace(page);
    await fitRecipe(page, recipe);

    const drawStart = Date.now();
    await drawRecipeGeometry(page, recipe, {
      onProgress: (step, index, total) => {
        if (index === 1 || index === total || index % 25 === 0) {
          console.log(
            `[all-map] ${mapName} ${step} ${index}/${total} (${((Date.now() - startedAt) / 1000).toFixed(1)}s)`,
          );
        }
      },
    });
    timings.drawMs = Date.now() - drawStart;

    await expect
      .poll(
        async () => Number((await page.getByTestId('status-entity-count').textContent()) ?? 0),
        { timeout: 60_000 },
      )
      .toBeGreaterThanOrEqual(entityTotal);
    report.statusEntityCount = await page.getByTestId('status-entity-count').textContent();

    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    const screenshotPath = path.join(SCREENSHOT_DIR, `${mapName}-all.png`);
    await page.screenshot({ path: screenshotPath });
    report.screenshot = screenshotPath;

    if (!SKIP_EXPORT) {
      const exportStart = Date.now();
      const exported = await exportMapText(page, recipe.projection);
      timings.exportMs = Date.now() - exportStart;
      fs.mkdirSync(EXPORT_ARTIFACT_DIR, { recursive: true });
      const exportPath = path.join(EXPORT_ARTIFACT_DIR, `${mapName}-retraced.txt`);
      fs.writeFileSync(exportPath, exported.text);
      report.exportPath = exportPath;
      report.exportBytes = exported.size;
      expect(exported.filename).toMatch(/^apollo-map-\d{14}\.txt$/);
      expect(exported.text).toContain('lane');

      if (!SKIP_REIMPORT) {
        const reimportStart = Date.now();
        const status = await reimportApolloText(page, `${mapName}-retraced.txt`, exported.text);
        timings.reimportMs = Date.now() - reimportStart;
        report.reimportStatus = status;
        expect(status).toContain(`lane=${drawableLanes}`);
      }
    }

    timings.totalMs = Date.now() - startedAt;
    report.timings = timings;
    report.passed = true;
    fs.mkdirSync(REPORT_DIR, { recursive: true });
    fs.writeFileSync(path.join(REPORT_DIR, `${mapName}.json`), JSON.stringify(report, null, 2));
    console.log(
      `[all-map] ${mapName}: done entities=${report.statusEntityCount}/${entityTotal} ` +
        `total=${(timings.totalMs / 1000).toFixed(1)}s export=${report.exportBytes ?? 0}B`,
    );
  });
}
