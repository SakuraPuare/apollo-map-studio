import { test } from './fixtures/app';
import {
  checkExactTarget,
  discoverExactTargetMaps,
  exactTargetPaths,
  runExactMapRetrace,
} from './helpers/exactMapRetrace';

/**
 * Exact-map retrace from a blank workspace through real UI only:
 *   1. fast real-UI drawing of the target recipe (draw.json), including
 *      clickable dummy fallbacks for degenerate lanes and rejected commits
 *   2. Toolbox → Entity attributes: bulk TSV for lanes, roads, overlaps,
 *      signals and other entity types (attributes.json)
 *   3. metadata form header/projection/bounds + editor metadata toggle
 *   4. File → Export Apollo Map (.txt) → saved to
 *      .tmp/retrace-exports/maps/<map>.txt, report in
 *      .tmp/retrace-reports/exact-maps/<map>.json
 *
 * Selection:
 *   EXACT_RETRACE_MAP=map1,map2        comma-separated map names
 *   EXACT_RETRACE_ALL=1                all canonical maps + discovered target dirs
 * Optional:
 *   EXACT_MAP_DRAW_ONLY=map1,map2      draw only, skip attributes/header/export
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
    test(`${mapName}: exact retrace from blank (pure UI draw + attributes + header + export)`, async ({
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
      const applied =
        report.attributesApplied.lanes +
        report.attributesApplied.signals +
        report.attributesApplied.roads +
        report.attributesApplied.overlaps +
        Object.values(report.attributesApplied.other).reduce((sum, n) => sum + n, 0);
      console.log(
        `[exact-map] ${mapName} completed: drawn=${report.drawn.total}/${report.expectedEntities} ` +
          `fallbacks=${report.fallbacks.length} retried=${report.retried.length} ` +
          `rejected=${report.skippedRejected.length} applied=${applied} ` +
          `export=${report.exportBytes}B ` +
          `(draw ${(report.timings.drawMs / 1000).toFixed(1)}s, ` +
          `attributes ${(report.timings.attributesMs / 1000).toFixed(1)}s, ` +
          `header ${(report.timings.headerMs / 1000).toFixed(1)}s, ` +
          `export ${(report.timings.exportMs / 1000).toFixed(1)}s) ` +
          `report=${paths.reportPath}`,
      );
    });
  }
}
