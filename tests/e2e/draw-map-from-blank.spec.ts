import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from './fixtures/app';
import {
  drawRecipeGeometry,
  exportMapText,
  fitRecipe,
  installBlankDrawInit,
  loadMapRecipe,
  openBlankWorkspace,
  reimportApolloText,
} from './helpers/blankMapDraw';

const EXPORT_ARTIFACT_DIR = path.resolve(process.cwd(), '.tmp/draw-recipes/exported');

test.describe('draw official maps from a blank workspace', () => {
  test('demo: draws its lane and stop sign stroke by stroke, exports, and re-imports', async ({
    ams,
    page,
  }) => {
    test.setTimeout(180_000);
    void ams;
    await installBlankDrawInit(page);
    const recipe = loadMapRecipe('demo');
    await openBlankWorkspace(page);
    await fitRecipe(page, recipe);

    await drawRecipeGeometry(page, recipe);
    await expect(page.getByTestId('status-entity-count')).not.toHaveText('0');

    const exported = await exportMapText(page, recipe.projection);
    expect(exported.filename).toMatch(/^apollo-map-\d{14}\.txt$/);
    expect(exported.text).toContain('lane');
    expect(exported.text).toContain('stop_sign');
    expect(exported.text).toContain(
      recipe.projection.replace('+datum=WGS84 ', '').split(' ')[1] ?? '+proj=utm',
    );

    fs.mkdirSync(EXPORT_ARTIFACT_DIR, { recursive: true });
    fs.writeFileSync(path.join(EXPORT_ARTIFACT_DIR, 'demo-retraced.txt'), exported.text);

    const status = await reimportApolloText(page, 'demo-retraced.txt', exported.text);
    expect(status).toContain('lane=1');
    expect(status).toContain('road=0');
  });
});
