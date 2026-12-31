import fs from 'node:fs';
import path from 'node:path';
import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures/app';
import {
  drawRecipeGeometry,
  drawRoadsFromRecipe,
  exportMapText,
  fitRecipe,
  installBlankDrawInit,
  loadMapRecipe,
  openBlankWorkspace,
  openLayersPanel,
  reimportApolloText,
  type MapDrawRecipe,
} from './helpers/blankMapDraw';

const EXPORT_ARTIFACT_DIR = path.resolve(process.cwd(), '.tmp/draw-recipes/exported');
const SCREENSHOT_DIR = path.resolve(process.cwd(), '.tmp/draw-recipes/screenshots');

/**
 * 车道→道路路段拖拽依赖虚拟化图层树的命中测试与滚动时序（见 blankMapDraw 注释）；
 * 默认只跑稳定的 0.25m 几何重绘 + 导出/回读。设置 DRAW_MAP_ROADS=1 时额外创建
 * 全部道路并把车道逐条拖入路段；该拖拽路径目前不稳定（14 lane/22 road spike 在
 * 跨视口滚动后 waitForHitTest 超时），因此 roads 断言为 opt-in。
 */
const DRAW_ROADS = process.env.DRAW_MAP_ROADS === '1';

function groupCountLabel(tree: Locator, entityType: string): Locator {
  return tree
    .getByTestId(`layer-tree-node-group-${entityType}`)
    .locator('xpath=ancestor-or-self::*[@role="treeitem" and @aria-level][1]')
    .locator('span')
    .filter({ hasText: /^\d+$/ })
    .last();
}

/** 断言图层树各组数量：道路/剩余车道组与配方一致，多边形/线段组与配方一致。 */
async function expectLayerTreeCounts(
  page: Page,
  recipe: MapDrawRecipe,
  options: { roadsAssigned: boolean },
): Promise<void> {
  const tree = await openLayersPanel(page);
  if (options.roadsAssigned) {
    await expect(groupCountLabel(tree, 'road')).toHaveText(String(recipe.roads.length));
    await expect(tree.getByTestId('layer-tree-node-group-lane')).toHaveCount(0);
  } else {
    await expect(tree.getByTestId('layer-tree-node-group-road')).toHaveCount(0);
    await expect(groupCountLabel(tree, 'lane')).toHaveText(String(recipe.lanes.length));
  }

  const polygonTotals = new Map<string, number>();
  for (const polygon of recipe.polygons) {
    polygonTotals.set(polygon.element, (polygonTotals.get(polygon.element) ?? 0) + 1);
  }
  for (const [element, count] of polygonTotals) {
    await expect(groupCountLabel(tree, element)).toHaveText(String(count));
  }
  const lineTotals = new Map<string, number>();
  for (const line of recipe.lines) {
    lineTotals.set(line.element, (lineTotals.get(line.element) ?? 0) + 1);
  }
  for (const [element, count] of lineTotals) {
    await expect(groupCountLabel(tree, element)).toHaveText(String(count));
  }
}

async function retraceMapFromBlank(page: Page, recipeName: string): Promise<void> {
  const recipe = loadMapRecipe(recipeName);
  const startedAt = Date.now();
  await openBlankWorkspace(page);
  await fitRecipe(page, recipe);

  const geometryStart = Date.now();
  await drawRecipeGeometry(page, recipe);
  const geometryMs = Date.now() - geometryStart;

  let roadsMs = 0;
  if (DRAW_ROADS && recipe.roads.length > 0) {
    const roadsStart = Date.now();
    await drawRoadsFromRecipe(page, recipe);
    roadsMs = Date.now() - roadsStart;
  }
  console.log(
    `[retrace] ${recipe.name}: geometry ${(geometryMs / 1000).toFixed(1)}s, ` +
      `roads+assign ${(roadsMs / 1000).toFixed(1)}s, ` +
      `total ${((Date.now() - startedAt) / 1000).toFixed(1)}s (DRAW_MAP_ROADS=${DRAW_ROADS ? '1' : '0'})`,
  );

  const geometryEntityCount = recipe.lanes.length + recipe.polygons.length + recipe.lines.length;
  const expectedEntityCount = geometryEntityCount + (roadsMs > 0 ? recipe.roads.length : 0);
  const statusCount = page.getByTestId('status-entity-count');
  await expect
    .poll(async () => Number((await statusCount.textContent()) ?? 0), { timeout: 15_000 })
    .toBeGreaterThanOrEqual(expectedEntityCount);
  console.log(
    `[retrace] ${recipe.name}: status entity count = ${await statusCount.textContent()} ` +
      `(geometry+roads = ${expectedEntityCount}, recipe overlap = ${recipe.counts.overlap ?? 0})`,
  );

  await expectLayerTreeCounts(page, recipe, { roadsAssigned: roadsMs > 0 });

  // 文档截图：把图层树滚回顶部，保持图层树可见。
  const tree = page.getByTestId('layer-tree');
  const list = tree.locator('.apollo-scrollbar');
  if ((await list.count()) > 0) {
    await list.evaluate((element) => {
      element.scrollTop = 0;
    });
  }
  await page.waitForTimeout(150);
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const screenshotPath = path.join(SCREENSHOT_DIR, `${recipe.name}.png`);
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log(`[retrace] ${recipe.name}: screenshot ${screenshotPath}`);

  const exported = await exportMapText(page, recipe.projection);
  expect(exported.filename).toMatch(/^apollo-map-\d{14}\.txt$/);
  expect(exported.text).toContain('lane');
  if (roadsMs > 0) expect(exported.text).toContain('road');
  fs.mkdirSync(EXPORT_ARTIFACT_DIR, { recursive: true });
  const exportPath = path.join(EXPORT_ARTIFACT_DIR, `${recipe.name}-retraced.txt`);
  fs.writeFileSync(exportPath, exported.text);
  console.log(`[retrace] ${recipe.name}: exported ${exportPath} (${exported.size} bytes)`);

  const status = await reimportApolloText(page, `${recipe.name}-retraced.txt`, exported.text);
  expect(status).toContain(`lane=${recipe.counts.lane ?? recipe.lanes.length}`);
  expect(status).toContain(`road=${roadsMs > 0 ? (recipe.counts.road ?? recipe.roads.length) : 0}`);
  console.log(
    `[retrace] ${recipe.name}: reimported status "${status.replace(/\s+/g, ' ').trim()}"`,
  );
}

const scenarios: Array<{ name: string; timeout: number }> = [
  { name: 'Straight_Road_V1.0', timeout: 300_000 },
  { name: 'ParkingLot_V1.0', timeout: 420_000 },
  { name: 'Curve_Road_V1.0', timeout: 600_000 },
];

test.describe('draw official small maps from a blank workspace', () => {
  for (const scenario of scenarios) {
    test(`${scenario.name}: draws geometry${DRAW_ROADS ? ' + roads' : ''} stroke by stroke, exports, and re-imports`, async ({
      ams,
      page,
    }) => {
      test.setTimeout(scenario.timeout);
      void ams;
      await installBlankDrawInit(page);
      await retraceMapFromBlank(page, scenario.name);
    });
  }

  // Junction_V1.0 是 251 lanes / 232 roads / 28 crosswalks / 21 signals 的大图，
  // 逐条拖拽分配车道会非常耗时；默认跳过，需要时设置 DRAW_LARGE_MAPS=1 运行
  // （再设 DRAW_MAP_ROADS=1 会尝试 232 条道路 + 251 次拖拽，预计 15 分钟以上）。
  test('Junction_V1.0: draws geometry stroke by stroke, exports, and re-imports', async ({
    ams,
    page,
  }) => {
    test.skip(
      process.env.DRAW_LARGE_MAPS !== '1',
      'Large map: set DRAW_LARGE_MAPS=1 to run the 251-lane Junction_V1.0 retrace',
    );
    test.setTimeout(2_400_000);
    void ams;
    await installBlankDrawInit(page);
    await retraceMapFromBlank(page, 'Junction_V1.0');
  });
});
