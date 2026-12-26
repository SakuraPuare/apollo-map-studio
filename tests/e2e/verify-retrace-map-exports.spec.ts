import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

/**
 * Offline verification that every retraced map export matches its canonical
 * 0.25 m target under the strict exact-map contract:
 *   - entities matched by entityType + id (order-insensitive)
 *   - every non-geometry field strictly equal (header, attributes, topology,
 *     road sections, overlaps, signals, simple entity fields)
 *   - geometry reported as numeric deviation in meters; geometry missing on
 *     either side fails the map
 * Thin wrapper around `scripts/exact-map-cli.mjs verify`.
 *
 * Usage:
 *   RETRACE_TARGET_DIR=.tmp/retrace-targets \
 *   RETRACE_MAP_EXPORT_DIR=.tmp/retrace-exports/maps \
 *     pnpm exec playwright test tests/e2e/verify-retrace-map-exports.spec.ts --project=chromium
 */
const targetDir = path.resolve(
  process.cwd(),
  process.env.RETRACE_TARGET_DIR ?? '.tmp/retrace-targets',
);
const exportDir = path.resolve(
  process.cwd(),
  process.env.RETRACE_MAP_EXPORT_DIR ?? '.tmp/retrace-exports/maps',
);
const reportPath = path.resolve(
  process.cwd(),
  process.env.RETRACE_MAP_REPORT ?? '.tmp/retrace-reports/map-exactness.json',
);
const hasTargetMaps =
  fs.existsSync(targetDir) &&
  fs
    .readdirSync(targetDir, { withFileTypes: true })
    .some(
      (entry) =>
        entry.isDirectory() && fs.existsSync(path.join(targetDir, entry.name, 'base_map.txt')),
    );

interface VerifyMapReport {
  map: string;
  exact: boolean;
  nonGeometryEqual: boolean;
  nonGeometryDiffs: number;
  entitySetEqual: boolean;
  entitySetDiffs: number;
  geometryMissing: number;
  geometryMaxDeltaMeters: number;
  geometryMeanDeltaMeters: number;
  geometryComparisons: number;
  error?: string;
}

interface VerifyReport {
  summary: {
    total: number;
    exact: number;
    failed: number;
    nonGeometryDiffs: number;
    entitySetDiffs: number;
    geometryMissing: number;
    maxGeometryDeltaMeters: number;
  };
  maps: VerifyMapReport[];
}

test.describe('exact map export verification', () => {
  test.skip(!hasTargetMaps, `No target maps with base_map.txt under ${targetDir}`);

  test('every target map export matches its target under the exact-map contract', () => {
    test.setTimeout(10 * 60_000);
    const result = spawnSync(
      process.execPath,
      [
        'scripts/exact-map-cli.mjs',
        'verify',
        '--target-dir',
        targetDir,
        '--export-dir',
        exportDir,
        '--report',
        reportPath,
      ],
      { cwd: process.cwd(), encoding: 'utf8', env: process.env },
    );
    if (result.stdout) process.stdout.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    expect(result.status, 'exact-map-cli verify must exit 0').toBe(0);

    expect(fs.existsSync(reportPath), `verify report must exist: ${reportPath}`).toBe(true);
    const report = JSON.parse(fs.readFileSync(reportPath, 'utf8')) as VerifyReport;
    expect(report.summary.total).toBeGreaterThan(0);
    expect(report.summary.failed).toBe(0);
    expect(report.summary.exact).toBe(report.summary.total);
    expect(report.summary.nonGeometryDiffs).toBe(0);
    expect(report.summary.entitySetDiffs).toBe(0);
    expect(report.summary.geometryMissing).toBe(0);
    expect(Number.isFinite(report.summary.maxGeometryDeltaMeters)).toBe(true);

    for (const map of report.maps) {
      expect(map.error, `${map.map} should not have an error`).toBeUndefined();
      expect(map.exact, `${map.map} exact`).toBe(true);
      expect(map.nonGeometryEqual, `${map.map} strict non-geometry equality`).toBe(true);
      expect(map.nonGeometryDiffs, `${map.map} non-geometry diffs`).toBe(0);
      expect(map.entitySetEqual, `${map.map} entity set equality`).toBe(true);
      expect(map.entitySetDiffs, `${map.map} entity set diffs`).toBe(0);
      expect(map.geometryMissing, `${map.map} missing geometry`).toBe(0);
      expect(Number.isFinite(map.geometryMaxDeltaMeters), `${map.map} geometry max delta`).toBe(
        true,
      );
      expect(Number.isFinite(map.geometryMeanDeltaMeters), `${map.map} geometry mean delta`).toBe(
        true,
      );
      expect(map.geometryComparisons, `${map.map} geometry comparisons`).toBeGreaterThan(0);
    }
  });
});
