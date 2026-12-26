import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from './fixtures/app';
import type { Locator, Page } from '@playwright/test';
import {
  parseFormattedInt,
  readBlobTextToFile,
  selectTargetMapMetas,
  type FixtureMapMeta,
  type TargetBuildReport,
} from './helpers/exactMapTargets';
import { readMockState, setRealFilePicker } from './helpers/mocks';
import { chooseProjection } from './helpers/blankMapDraw';

/**
 * Build the canonical 0.25 m-downsampled target map for each selected fixture
 * through the real Toolbox UI:
 *   import original base_map.bin/txt -> Toolbox tolerance 0.25 -> Apply simplification
 *   -> File > Export Apollo Map (.txt).
 *
 * Artifacts:
 *   .tmp/retrace-targets/<map>/base_map.txt
 *   .tmp/retrace-targets/<map>/target-report.json
 *
 * Usage:
 *   BUILD_RETRACE_TARGET_MAP=demo,borregas_ave PLAYWRIGHT_BASE_URL=http://127.0.0.1:4400 \
 *     pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium
 *   BUILD_RETRACE_TARGET_ALL=1 ... (all 16 fixture maps)
 */
const TARGET_ROOT = path.resolve(process.cwd(), '.tmp/retrace-targets');
const LONG_TIMEOUT_MS = 10 * 60_000;
const TOOLBOX_RESULT_PATTERN =
  /^(?:Updated [\d,]+ entities, points [\d,]+ → [\d,]+|No road or lane points to simplify|Tool execution failed|Map changed|Editing temporarily unavailable)$/;

const SELECTED_MAPS = selectTargetMapMetas();

if (SELECTED_MAPS.length === 0) {
  test.skip('target generation is opt-in', () => {
    expect(SELECTED_MAPS.length).toBeGreaterThan(0);
  });
} else {
  for (const meta of SELECTED_MAPS) {
    test(`${meta.name}: build 0.25m target via Toolbox simplify and export`, async ({
      ams,
      page,
    }) => {
      test.setTimeout(2 * 60 * 60 * 1000);
      await buildTarget(page, meta, ams);
    });
  }
}

interface AppLike {
  gotoWorkspace(): Promise<void>;
  waitForMapReady(): Promise<Locator>;
}

async function buildTarget(page: Page, meta: FixtureMapMeta, ams: AppLike): Promise<void> {
  const startedAt = Date.now();
  const sourcePath = path.resolve(process.cwd(), meta.sourceFile);
  if (!fs.existsSync(sourcePath)) {
    throw new Error(`Source map file not found: ${sourcePath}`);
  }
  const sourceName = path.basename(sourcePath);

  await ams.gotoWorkspace();
  await ams.waitForMapReady();

  // 1. Import the original map through a REAL file chooser (no byte transfer
  //    through setNextPickerFiles; large .bin fixtures are read from disk).
  const importStart = Date.now();
  await setRealFilePicker(page, true);
  const chooserPromise = page.waitForEvent('filechooser', { timeout: 60_000 });
  await page.getByTestId('menu-file').click();
  await page.getByTestId('menuitem-importApollo').click();
  const chooser = await chooserPromise;
  await chooser.setFiles(sourcePath);
  await setRealFilePicker(page, false);

  // Headerless maps (e.g. Curve_Road_V1.0) ask for a CRS on import.
  const projectionDialog = page.getByRole('dialog', { name: /Choose Coordinate System/ });
  const importOutcome = await Promise.race([
    page
      .getByTestId('status-apollo-map')
      .getByTestId('status-apollo-filename')
      .waitFor({ state: 'visible', timeout: 30_000 })
      .then(() => 'imported' as const),
    projectionDialog
      .waitFor({ state: 'visible', timeout: 30_000 })
      .then(() => 'projection' as const),
  ]);
  if (importOutcome === 'projection') {
    await chooseProjection(page, meta.projection);
  }

  const importedStatus = page.getByTestId('status-apollo-map');
  await expect(importedStatus.getByTestId('status-apollo-filename')).toHaveText(sourceName, {
    timeout: LONG_TIMEOUT_MS,
  });
  await expect(importedStatus).toContainText(
    `lane=${meta.counts.lane ?? 0} road=${meta.counts.road ?? 0}`,
    { timeout: LONG_TIMEOUT_MS },
  );
  const importMs = Date.now() - importStart;
  console.log(`[target] ${meta.name}: imported ${sourceName} in ${importMs}ms`);

  // 2. Open Toolbox via View menu.
  await page.getByTestId('menu-view').click();
  const toolboxAction = page.locator('[data-action-id="view:toolbox"]');
  await expect(toolboxAction).toBeVisible();
  await toolboxAction.click();
  const toolbox = page.getByTestId('workspace-panel-toolbox');
  await expect(toolbox).toBeVisible();

  // 3. Ensure tolerance is 0.25 (default) and run Apply simplification.
  const toleranceInput = toolbox.locator('input[type="number"][aria-label="Tolerance (m)"]');
  await expect(toleranceInput).toBeVisible();
  if ((await toleranceInput.inputValue()) !== '0.25') {
    await toleranceInput.fill('0.25');
    await expect(toleranceInput).toHaveValue('0.25');
  }

  await expect
    .poll(async () => (await readToolboxMetric(toolbox, 'Points')) ?? 0, { timeout: 60_000 })
    .toBeGreaterThan(0);
  const toolboxPointsBefore = await readToolboxMetric(toolbox, 'Points');
  const applyButton = toolbox.getByRole('button', { name: 'Apply simplification', exact: true });
  await expect(applyButton).toBeEnabled({ timeout: 60_000 });

  const simplifyStart = Date.now();
  await applyButton.click();
  // Busy state flips the button to "Processing..."; wait for the final result
  // strip and for the button label to return to "Apply simplification".
  const resultDetail = toolbox.getByText(TOOLBOX_RESULT_PATTERN).first();
  await expect(resultDetail).toBeVisible({ timeout: LONG_TIMEOUT_MS });
  await expect(applyButton).toBeVisible({ timeout: LONG_TIMEOUT_MS });
  const resultText = ((await resultDetail.textContent()) ?? '').trim();
  if (
    resultText.startsWith('Tool execution failed') ||
    resultText === 'Map changed' ||
    resultText === 'Editing temporarily unavailable'
  ) {
    throw new Error(`Toolbox simplification failed for ${meta.name}: ${resultText}`);
  }
  const toolboxPointsAfter = await readToolboxMetric(toolbox, 'Points');
  const simplifyMs = Date.now() - simplifyStart;

  let updatedEntities: number | null;
  let pointsBefore: number | null;
  let pointsAfter: number | null;
  const updatedMatch = /^Updated ([\d,]+) entities, points ([\d,]+) → ([\d,]+)$/.exec(resultText);
  if (updatedMatch) {
    updatedEntities = parseFormattedInt(updatedMatch[1]);
    pointsBefore = parseFormattedInt(updatedMatch[2]);
    pointsAfter = parseFormattedInt(updatedMatch[3]);
  } else {
    // "No road or lane points to simplify": no points were removed.
    updatedEntities = 0;
    pointsBefore = toolboxPointsBefore;
    pointsAfter = toolboxPointsAfter;
  }
  console.log(
    `[target] ${meta.name}: simplified ${updatedEntities ?? 0} entities, points ${pointsBefore} -> ${pointsAfter} in ${simplifyMs}ms`,
  );

  // 4. Export the imported map as Apollo text. Imported maps carry a cached
  //    projection/header, so no projection dialog appears.
  const downloadsBefore = (await readMockState(page)).downloads.length;
  const exportStart = Date.now();
  await page.getByTestId('menu-file').click();
  await page.getByTestId('menuitem-exportApolloText').click();
  await expect
    .poll(async () => (await readMockState(page)).downloads.length, {
      timeout: LONG_TIMEOUT_MS,
      intervals: [250, 500, 1000, 2000],
    })
    .toBe(downloadsBefore + 1);
  const state = await readMockState(page);
  const download = state.downloads.at(-1);
  if (!download) throw new Error('Export did not record a download');
  if (!download.filename.endsWith('.txt')) {
    throw new Error(`Unexpected export filename: ${download.filename}`);
  }

  const targetDir = path.join(TARGET_ROOT, meta.name);
  const targetFile = path.join(targetDir, 'base_map.txt');
  const tmpTargetFile = path.join(targetDir, 'base_map.txt.tmp');
  const written = await readBlobTextToFile(page, download.href, tmpTargetFile);
  if (written.bytes !== written.blobSize) {
    throw new Error(
      `Short write for ${targetFile}: wrote ${written.bytes} of ${written.blobSize} bytes`,
    );
  }
  fs.renameSync(tmpTargetFile, targetFile);
  // A regenerated target invalidates derived recipe/meta files; build-recipes
  // must be rerun so draw.json always matches the new base_map.txt.
  fs.rmSync(path.join(targetDir, 'draw.json'), { force: true });
  fs.rmSync(path.join(targetDir, 'attributes.json'), { force: true });
  fs.rmSync(path.join(targetDir, 'target-meta.json'), { force: true });
  const exportMs = Date.now() - exportStart;

  const report: TargetBuildReport = {
    map: meta.name,
    sourceFile: meta.sourceFile,
    originalCounts: meta.counts,
    targetCounts: written.blocks.counts,
    targetTopLevelBlocks: written.blocks,
    pointsBefore,
    pointsAfter,
    updatedEntities,
    resultText,
    toolboxPointsBefore,
    toolboxPointsAfter,
    exportFilename: download.filename,
    bytes: written.bytes,
    timings: {
      importMs,
      simplifyMs,
      exportMs,
      totalMs: Date.now() - startedAt,
    },
  };
  fs.writeFileSync(path.join(targetDir, 'target-report.json'), JSON.stringify(report, null, 2));

  const targetCountsKey = JSON.stringify(
    Object.entries(report.targetCounts).sort(([a], [b]) => a.localeCompare(b)),
  );
  const originalCountsKey = JSON.stringify(
    Object.entries(meta.counts).sort(([a], [b]) => a.localeCompare(b)),
  );
  const countsMatch = targetCountsKey === originalCountsKey;
  const countsSuffix = countsMatch
    ? ''
    : ` (counts differ: original=${JSON.stringify(meta.counts)})`;
  console.log(
    `[target] ${meta.name}: import=${importMs}ms simplify=${simplifyMs}ms export=${exportMs}ms points ${pointsBefore} -> ${pointsAfter} bytes=${written.bytes} lanes=${report.targetCounts.lane ?? 0} roads=${report.targetCounts.road ?? 0}${countsSuffix}`,
  );
  expect(written.blocks.hasHeader, 'exported target must contain a header block').toBe(true);
}

async function readToolboxMetric(toolbox: Locator, label: string): Promise<number | null> {
  const labelNode = toolbox.getByText(label, { exact: true }).first();
  const valueNode = labelNode.locator('xpath=following-sibling::div[1]');
  const text = await valueNode.textContent();
  return parseFormattedInt(text ?? undefined);
}
