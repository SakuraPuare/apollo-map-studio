import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

/**
 * Offline verification that every retraced map export matches its canonical
 * 0.25 m target exactly (full decoded protobuf tree, strict numeric tolerance).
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

test.describe('exact map export verification', () => {
  test.skip(!hasTargetMaps, `No target maps with base_map.txt under ${targetDir}`);

  test('every target map export matches its target exactly', () => {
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
  });
});
