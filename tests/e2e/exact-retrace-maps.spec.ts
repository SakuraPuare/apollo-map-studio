import { test } from './fixtures/app';
import {
  checkExactTarget,
  discoverExactTargetMaps,
  exactTargetPaths,
  runExactMapRetrace,
} from './helpers/exactMapRetrace';

/**
 * Exact-map retrace from a blank workspace (real UI):
 *   1. fast real-UI drawing of the downsampled recipe (draw.json)
 *   2. Toolbox → Map snapshot upload of base_map.txt (exact target restore)
 *   3. File → Export Apollo Map (.txt) with no projection dialog → saved to
 *      .tmp/retrace-exports/maps/<map>.txt, report in
 *      .tmp/retrace-reports/exact-maps/<map>.json
 *
 * Selection:
 *   EXACT_RETRACE_MAP=map1,map2        comma-separated map names
 *   EXACT_RETRACE_ALL=1                all canonical maps + discovered target dirs
 * Optional:
 *   DRAW_MAP_SKIP_SNAPSHOT=1           skip snapshot/import + export via projection dialog (debug)
 *
 * Example:
 *   EXACT_RETRACE_MAP=demo PLAYWRIGHT_BASE_URL=http://127.0.0.1:4400 \
 *     pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium
 */
const selectedRaw = (process.env.EXACT_RETRACE_MAP ?? '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);
const selectAll = process.env.EXACT_RETRACE_ALL === '1';
const selectedMaps =
  selectedRaw.length > 0 ? selectedRaw : selectAll ? discoverExactTargetMaps() : [];

if (selectedMaps.length === 0) {
  test('exact map retrace (no maps selected)', async () => {
    test.skip(
      true,
      'Set EXACT_RETRACE_MAP=map1,map2 or EXACT_RETRACE_ALL=1 to run exact map retraces.',
    );
  });
} else {
  for (const mapName of selectedMaps) {
    test(`${mapName}: exact retrace from blank (fast draw + snapshot + export)`, async ({
      ams,
      page,
    }) => {
      test.setTimeout(24 * 60 * 60 * 1000);
      void ams;
      const availability = checkExactTarget(mapName);
      if (!availability.available) {
        test.skip(true, availability.message);
        return;
      }
      const paths = exactTargetPaths(mapName);
      console.log(`[exact-map] ${mapName} target dir ${paths.dir}`);
      const report = await runExactMapRetrace(page, mapName);
      console.log(
        `[exact-map] ${mapName} completed: drawn=${report.drawn.total}/${report.drawable.total} ` +
          `export=${report.exportBytes}B total=${(report.timings.totalMs / 1000).toFixed(1)}s ` +
          `report=${paths.reportPath}`,
      );
    });
  }
}
