import type { Locator } from '@playwright/test';
import { expect, test } from './fixtures/app';
import { waitForMapLibreCanvas } from './helpers/mapLibre';
import { selectors } from './helpers/selectors';

const APOLLO_IMPORT_ACCEPT =
  '.bin,.txt,.pb.txt,.xodr,application/octet-stream,text/plain,application/xml,text/xml';
const PROJ_SUNNYVALE =
  '+proj=tmerc +lat_0=37.413082 +lon_0=-122.013332 +k=0.9999999996 +ellps=WGS84 +no_defs';
const MINIMAL_XODR = `<?xml version="1.0"?>
<OpenDRIVE>
  <header revMajor="1" revMinor="4">
    <geoReference><![CDATA[${PROJ_SUNNYVALE}]]></geoReference>
  </header>
  <road id="1" length="20" junction="-1" rule="RHT">
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="20"><line/></geometry>
    </planView>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left><lane id="1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane></left>
        <right><lane id="-1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane></right>
      </laneSection>
    </lanes>
  </road>
</OpenDRIVE>`;

test.describe('OpenDRIVE (.xodr) map import', () => {
  test('imports a .xodr map through the map picker and renders converted entities', async ({
    ams,
  }) => {
    await ams.gotoWorkspace();
    await waitForMapLibreCanvas(ams.page);

    await ams.setNextPickerFiles([
      { name: 'tiny-road.xodr', mimeType: 'application/xml', text: MINIMAL_XODR },
    ]);
    await ams.openMenu('File');
    await expect(ams.page.getByTestId('menuitem-importApollo')).toBeVisible();
    await ams.clickMenuItem('importApollo');

    await expect
      .poll(async () => (await ams.readMockState()).pickerRequests.at(-1), { timeout: 10_000 })
      .toEqual({
        accept: APOLLO_IMPORT_ACCEPT,
        multiple: false,
        names: ['tiny-road.xodr'],
      });
    await expect(ams.page.getByRole('dialog', { name: /Choose Coordinate System/ })).toHaveCount(0);

    const imported = ams.page.getByTestId('status-apollo-map');
    await expect(imported.getByTestId('status-apollo-filename')).toHaveText('tiny-road.xodr', {
      timeout: 30_000,
    });
    await expect(imported).toContainText('lane=2 road=1');
    await expect(imported).toHaveAttribute('title', /^PROJ: \+proj=/);
    await expect(ams.statusField('entity-count')).toHaveText('3');

    await ams.page.getByTestId('activity-outline').click();
    const panel = ams.page.locator(selectors.workspace.panel('sidebar'));
    await expect(panel.getByText('Road Network', { exact: true })).toBeVisible();
    await expectOutlineRowCount(panel, 'Lane', '2');
    await expectOutlineRowCount(panel, 'Road', '1');
  });
});

async function expectOutlineRowCount(panel: Locator, label: string, value: string): Promise<void> {
  const row = panel.locator(
    `xpath=.//div[./span[1][normalize-space(.)=${xpathString(label)}] and ./span[last()]]`,
  );
  await expect(row).toHaveCount(1);
  await expect(row.locator('xpath=./span[last()]')).toHaveText(value);
}

function xpathString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}
