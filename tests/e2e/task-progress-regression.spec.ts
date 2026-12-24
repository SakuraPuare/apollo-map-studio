import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test as base, expect } from '@playwright/test';
import { test as appTest } from './fixtures/app';
import { installDefaultE2EInit, setNextPickerFiles } from './helpers/mocks';
import { waitForMapLibreCanvas } from './helpers/mapLibre';
import { selectors } from './helpers/selectors';

const ROOT = process.cwd();
const PROJECTION_UTM50 = '+proj=utm +zone=50 +ellps=WGS84 +datum=WGS84 +units=m +no_defs';
const MINIMAL_TEXT_MAP = `header {
  projection {
    proj: "${PROJECTION_UTM50}"
  }
}
`;

appTest.describe('real map import progress', () => {
  appTest(
    'imports ParkingLot_V1.0 without hitting the React nested-update limit',
    async ({ ams }) => {
      base.setTimeout(120_000);
      await ams.gotoWorkspace();
      await ams.waitForMapReady();

      const content = readFileSync(path.join(ROOT, 'assets/map_data/ParkingLot_V1.0/base_map.bin'));
      await ams.setNextPickerFiles([
        {
          name: 'base_map.bin',
          mimeType: 'application/octet-stream',
          bytes: Array.from(content),
        },
      ]);
      await ams.openMenu('File');
      await ams.clickMenuItem('importApollo');

      const dialog = ams.page.getByRole('dialog', { name: /Choose Coordinate System/ });
      await expect(dialog).toBeVisible();
      await dialog.getByRole('button', { name: 'Use this projection' }).click();

      await expect(ams.page.getByTestId('status-apollo-filename')).toHaveText('base_map.bin', {
        timeout: 30_000,
      });
      await expect(ams.page.getByTestId('status-apollo-map')).toContainText('lane=41 road=41');
      await expect(ams.statusField('entity-count')).toHaveText('198');
      await expect(ams.page.getByTestId('status-last-error')).toHaveCount(0);
    },
  );

  appTest(
    'loads a real scenario over a large map without hitting the React nested-update limit',
    async ({ ams }) => {
      base.setTimeout(150_000);
      await ams.gotoWorkspace();
      await ams.waitForMapReady();

      const mapContent = readFileSync(
        path.join(ROOT, 'assets/map_data/Xh_2026_contest/base_map.bin'),
      );
      await ams.setNextPickerFiles([
        {
          name: 'base_map.bin',
          mimeType: 'application/octet-stream',
          bytes: Array.from(mapContent),
        },
      ]);
      await ams.openMenu('File');
      await ams.clickMenuItem('importApollo');
      const dialog = ams.page.getByRole('dialog', { name: /Choose Coordinate System/ });
      await expect(dialog).toBeVisible();
      await dialog.getByRole('button', { name: 'Use this projection' }).click();
      await expect(ams.page.getByTestId('status-apollo-filename')).toHaveText('base_map.bin', {
        timeout: 60_000,
      });

      await ams.switchMode('scene');
      await ams.openActivityPanel('scenarios');
      const scenarioText = readFileSync(
        path.join(
          ROOT,
          'assets/scenario_sets/6a803b6888402142a8986548/scenarios/67d9397854cb7770116083c3.json',
        ),
        'utf8',
      );
      await ams.setNextPickerFiles([
        {
          name: '67d9397854cb7770116083c3.json',
          mimeType: 'application/json',
          text: scenarioText,
        },
      ]);
      await ams.openMenu('File');
      await ams.clickMenuItem('openScenario');

      const browser = ams.page.locator(selectors.workspace.panel('sidebar'));
      await expect(browser.getByText('Loaded 67d9397854cb7770116083c3.json')).toBeVisible({
        timeout: 60_000,
      });
    },
  );
});

base.describe('Apollo map error notice', () => {
  base('surfaces import failures and clears them on dismiss or next import', async ({ page }) => {
    await installDefaultE2EInit(page);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator(selectors.workspace.layout)).toBeVisible();
    await expect(page.locator(selectors.status.bar)).toBeVisible();
    await waitForMapLibreCanvas(page);

    await setNextPickerFiles(page, [
      {
        name: 'broken.pb.txt',
        mimeType: 'text/plain',
        text: 'header { projection { proj: "unterminated',
      },
    ]);
    await page.locator(selectors.menu.root('File')).click();
    await page.locator(selectors.menu.item('importApollo')).click();

    const notice = page.getByTestId('status-last-error');
    await expect(notice).toBeVisible({ timeout: 15_000 });
    await expect(notice).toContainText('Import failed');
    await page.getByTestId('status-last-error-dismiss').click();
    await expect(notice).toHaveCount(0);

    await setNextPickerFiles(page, [
      {
        name: 'broken2.pb.txt',
        mimeType: 'text/plain',
        text: 'header { projection { proj: "unterminated',
      },
    ]);
    await page.locator(selectors.menu.root('File')).click();
    await page.locator(selectors.menu.item('importApollo')).click();
    await expect(notice).toBeVisible({ timeout: 15_000 });

    await setNextPickerFiles(page, [
      { name: 'valid-text-map.txt', mimeType: 'text/plain', text: MINIMAL_TEXT_MAP },
    ]);
    await page.locator(selectors.menu.root('File')).click();
    await page.locator(selectors.menu.item('importApollo')).click();
    await expect(page.getByTestId('status-apollo-filename')).toHaveText('valid-text-map.txt', {
      timeout: 30_000,
    });
    await expect(notice).toHaveCount(0);
  });
});
