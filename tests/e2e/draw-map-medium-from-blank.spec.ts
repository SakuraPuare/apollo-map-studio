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
 * Geometry-only retrace of the remaining map_data maps. Road creation / lane→road
 * assignment is intentionally excluded: for these maps it is tens of thousands of
 * real drag operations and is covered separately by draw-map-small-from-blank.spec.ts.
 * Opt-in because each lane requires several real UI events + incremental derivation.
 *
 * Run one map:
 *   DRAW_EXTRA_MAPS=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> \
 *     pnpm exec playwright test tests/e2e/draw-map-medium-from-blank.spec.ts \
 *     --project=chromium -g "xh_2024_contest"
 */
const EXTRA_MAPS = [
  'borregas_ave',
  'apollo_virtual_map',
  'Junction_V1.0',
  'xh_2025_gs_contest',
  'xh_2024_contest',
  'xh_2025_contest',
  'Xh_2026_contest',
] as const;

const EXPORT_ARTIFACT_DIR = path.resolve(process.cwd(), '.tmp/draw-recipes/exported');
const SCREENSHOT_DIR = path.resolve(process.cwd(), '.tmp/draw-recipes/screenshots');
const FIXTURE_DIR = path.resolve(process.cwd(), 'tests/e2e/fixtures/draw-recipes/maps');
const GENERATED_DIR = path.resolve(process.cwd(), '.tmp/draw-recipes/maps');

function recipeExists(mapName: string): boolean {
  return (
    fs.existsSync(path.join(FIXTURE_DIR, `${mapName}.json`)) ||
    fs.existsSync(path.join(GENERATED_DIR, `${mapName}.json`))
  );
}

test.describe('draw medium maps from a blank workspace (geometry only)', () => {
  for (const mapName of EXTRA_MAPS) {
    test(`${mapName}: draws lanes/polygons/lines stroke by stroke, exports, and re-imports`, async ({
      ams,
      page,
    }) => {
      test.skip(
        process.env.DRAW_EXTRA_MAPS !== '1',
        'Set DRAW_EXTRA_MAPS=1 to run the medium/large geometry retrace suite',
      );
      test.skip(
        !recipeExists(mapName),
        `Run node scripts/build-draw-recipes.mjs --only ${mapName} to generate its recipe`,
      );
      test.setTimeout(30 * 60 * 1000);
      void ams;
      const recipe = loadMapRecipe(mapName);
      const startedAt = Date.now();
      await installBlankDrawInit(page);
      await openBlankWorkspace(page);
      await fitRecipe(page, recipe);

      await drawRecipeGeometry(page, recipe, {
        onProgress: (step, index, total) => {
          if (index === 1 || index === total || index % 50 === 0) {
            console.log(
              `[extra-retrace] ${mapName} ${step} ${index}/${total} (${((Date.now() - startedAt) / 1000).toFixed(1)}s)`,
            );
          }
        },
      });

      const expectedGeometryCount =
        drawableLaneCount(recipe) + recipe.polygons.length + recipe.lines.length;
      await expect
        .poll(
          async () => Number((await page.getByTestId('status-entity-count').textContent()) ?? 0),
          { timeout: 30_000 },
        )
        .toBeGreaterThanOrEqual(expectedGeometryCount);

      fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
      const screenshotPath = path.join(SCREENSHOT_DIR, `${mapName}-geometry.png`);
      await page.screenshot({ path: screenshotPath, fullPage: true });

      const exported = await exportMapText(page, recipe.projection);
      fs.mkdirSync(EXPORT_ARTIFACT_DIR, { recursive: true });
      fs.writeFileSync(path.join(EXPORT_ARTIFACT_DIR, `${mapName}-retraced.txt`), exported.text);

      const status = await reimportApolloText(page, `${mapName}-retraced.txt`, exported.text);
      expect(status).toContain(`lane=${drawableLaneCount(recipe)}`);
      console.log(
        `[extra-retrace] ${mapName}: done in ${((Date.now() - startedAt) / 1000).toFixed(1)}s, ` +
          `entities=${await page.getByTestId('status-entity-count').textContent()}, ` +
          `screenshot=${screenshotPath}, exported=${exported.size} bytes`,
      );
    });
  }
});
