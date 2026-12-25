import { expect, type Locator, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { readMockState } from './mocks';

export type LngLatTuple = [number, number];

export interface RecipeLane {
  points: LngLatTuple[];
  widthMeters: number;
  sourceWidthMeters: number;
  direction: string;
  laneType: string;
  turn: string;
  speedLimit?: number;
  roadIndex: number | null;
  /** Source lane shorter than 5 cm (below UI click/validation resolution). */
  degenerate?: boolean;
}

export interface RecipeRoad {
  sections: number[][];
  junctionId?: string;
}

export type PolygonElement =
  'junction' | 'pncJunction' | 'parkingSpace' | 'crosswalk' | 'clearArea' | 'area';

export type LineElement = 'signal' | 'stopSign' | 'yieldSign' | 'speedBump' | 'barrierGate';

export interface RecipePolygon {
  element: PolygonElement;
  points: LngLatTuple[];
}

export interface RecipeLine {
  element: LineElement;
  points: LngLatTuple[];
}

export interface MapDrawRecipe {
  schemaVersion: 1;
  name: string;
  sourceFile: string;
  format: 'bin' | 'txt';
  projection: string;
  toleranceMeters: number;
  bounds: [[number, number], [number, number]];
  counts: Record<string, number>;
  lanes: RecipeLane[];
  roads: RecipeRoad[];
  polygons: RecipePolygon[];
  lines: RecipeLine[];
  stats: Record<string, number>;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

const FIXTURE_MAP_DIR = path.resolve(import.meta.dirname, '../fixtures/draw-recipes/maps');
const GENERATED_MAP_DIR = path.resolve(process.cwd(), '.tmp/draw-recipes/maps');

/** 读取提交到仓库的绘图配方；缺失时回退到脚本生成的 .tmp 配方。 */
export function loadMapRecipe(name: string): MapDrawRecipe {
  const candidates = [
    path.join(FIXTURE_MAP_DIR, `${name}.json`),
    path.join(GENERATED_MAP_DIR, `${name}.json`),
  ];
  const found = candidates.find((candidate) => fs.existsSync(candidate));
  if (!found) {
    throw new Error(
      `Map draw recipe "${name}" not found. Run "node scripts/build-draw-recipes.mjs --only ${name}" or commit tests/e2e/fixtures/draw-recipes/maps/${name}.json.`,
    );
  }
  const parsed: unknown = JSON.parse(fs.readFileSync(found, 'utf8'));
  if (!isMapDrawRecipe(parsed)) throw new Error(`Invalid map draw recipe: ${found}`);
  return parsed;
}

function isMapDrawRecipe(value: unknown): value is MapDrawRecipe {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return (
    record.schemaVersion === 1 &&
    typeof record.name === 'string' &&
    typeof record.projection === 'string' &&
    Array.isArray(record.bounds) &&
    Array.isArray(record.lanes) &&
    Array.isArray(record.roads) &&
    Array.isArray(record.polygons) &&
    Array.isArray(record.lines)
  );
}

/** 每个测试启动前安装：清空本地设置并关闭吸附/网格，避免点击坐标被吸附改写。 */
export async function installBlankDrawInit(page: Page): Promise<void> {
  await page.addInitScript(() => {
    try {
      localStorage.setItem('apollo-map-studio:snapEnabled', 'false');
      localStorage.setItem('apollo-map-studio:gridEnabled', 'false');
      localStorage.setItem('apollo-map-studio:mapCenterLng', '0');
      localStorage.setItem('apollo-map-studio:mapCenterLat', '0');
      localStorage.setItem('apollo-map-studio:mapZoom', '16');
      localStorage.setItem('apollo-map-studio:laneHalfWidth', '1.75');
      localStorage.setItem('apollo-map-studio:laneSpeedLimit', String(60 / 3.6));
      localStorage.setItem('apollo-map-studio:laneBoundaryType', 'DOTTED_WHITE');
    } catch {
      // localStorage unavailable: app still starts with defaults.
    }
  });
}

/**
 * 打开空白工作区并等待 MapLibre + E2E 地图桥接就绪。
 * 若面板布局竞态导致 canvas 尺寸长时间停在 1x1，则重载一次（真实产品修复
 * 在 useMapLibreInit 的 ResizeObserver；这里保留兜底以便诊断）。
 */
export async function openBlankWorkspace(page: Page): Promise<Locator> {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      await expect(page.getByTestId('workspace-layout')).toBeVisible({ timeout: 60_000 });
      await expect(page.getByTestId('status-app-mode')).toHaveText('Drawing', { timeout: 30_000 });
      await expect(page.getByTestId('status-entity-count')).toHaveText('0', { timeout: 30_000 });
      await page.waitForFunction(
        () => {
          const canvas = document.querySelector<HTMLCanvasElement>(
            '[data-testid="maplibre-canvas"]',
          );
          const map = window.__amsE2E?.map;
          return Boolean(
            canvas &&
            map &&
            canvas.dataset.mapReady === 'true' &&
            canvas.width > 100 &&
            canvas.height > 100,
          );
        },
        undefined,
        { timeout: 60_000 },
      );
      return page.getByTestId('maplibre-canvas').first();
    } catch (error) {
      if (attempt === 1) throw error;
      await page.reload({ waitUntil: 'domcontentloaded' });
    }
  }
  throw new Error('blank workspace did not become ready');
}

export async function fitRecipe(page: Page, recipe: MapDrawRecipe): Promise<void> {
  await page.evaluate((bounds) => {
    const map = window.__amsE2E?.map;
    if (!map) throw new Error('E2E map bridge is not attached');
    map.fitBounds(bounds, { padding: 40, animate: false, maxZoom: 19 });
  }, recipe.bounds);
  await page.waitForTimeout(120);
}

export async function projectRecipePoint(page: Page, point: LngLatTuple): Promise<ScreenPoint> {
  const [screen] = await projectRecipePoints(page, [point]);
  return screen!;
}

/** 一次 IPC 批量投影整条折线的全部坐标，避免逐点往返。 */
async function projectRecipePoints(
  page: Page,
  points: readonly LngLatTuple[],
): Promise<ScreenPoint[]> {
  if (points.length === 0) return [];
  const box = await page.getByTestId('maplibre-canvas').first().boundingBox();
  if (!box) throw new Error('maplibre canvas has no bounding box');
  const projected = await page.evaluate((lngLats) => {
    const map = window.__amsE2E?.map;
    if (!map) throw new Error('E2E map bridge is not attached');
    return lngLats.map((lngLat) => {
      const p = map.project(lngLat);
      return { x: p.x, y: p.y };
    });
  }, points as LngLatTuple[]);
  return projected.map((p) => ({ x: box.x + p.x, y: box.y + p.y }));
}

/**
 * 把视野对准单个实体的包围盒：大地图上一条 5 m 的车道在全图缩放下只有
 * 2–3 像素，必须像真人绘制那样先放大到该实体附近，才能逐锚点精确点击。
 */
async function frameEntityPoints(page: Page, points: readonly LngLatTuple[]): Promise<void> {
  if (points.length === 0) return;
  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;
  for (const [lon, lat] of points) {
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  const padLon = Math.max((maxLon - minLon) * 0.15, 0.00002);
  const padLat = Math.max((maxLat - minLat) * 0.15, 0.00002);
  const bounds: [[number, number], [number, number]] = [
    [minLon - padLon, minLat - padLat],
    [maxLon + padLon, maxLat + padLat],
  ];
  await page.evaluate((b) => {
    const map = window.__amsE2E?.map;
    if (!map) throw new Error('E2E map bridge is not attached');
    map.fitBounds(b, { padding: 70, animate: false, maxZoom: 22 });
  }, bounds);
  await page.waitForTimeout(80);
}

function entityNeedsFraming(projected: readonly ScreenPoint[], box: ScreenRect): boolean {
  if (projected.length === 0) return false;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of projected) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const marginX = Math.min(120, box.width * 0.15);
  const marginY = Math.min(100, box.height * 0.15);
  const outside =
    minX < box.x + marginX ||
    maxX > box.x + box.width - marginX ||
    minY < box.y + marginY ||
    maxY > box.y + box.height - marginY;
  const span = Math.max(maxX - minX, maxY - minY);
  return outside || span < 140 || span > 700;
}

interface ScreenRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * 把配方坐标转换成屏幕点击点，去掉屏幕距离过近的点。
 * 0.25 m 抽稀在小比例尺视图上可能落进同一个像素；同一像素重复点击会被
 * 输入层当作双击/重复点，因此在屏幕空间做最后一步去重。
 * 对大地图上的短实体自动先放大（frameEntityPoints），保证锚点间距足够点击。
 */
export async function toClickablePoints(
  page: Page,
  points: readonly LngLatTuple[],
  _minPixelDistance = 0,
): Promise<ScreenPoint[]> {
  if (points.length === 0) return [];
  const box = await page.getByTestId('maplibre-canvas').first().boundingBox();
  if (!box) throw new Error('maplibre canvas has no bounding box');
  let projected = await projectRecipePoints(page, points);
  if (entityNeedsFraming(projected, box)) {
    await frameEntityPoints(page, points);
    projected = await projectRecipePoints(page, points);
  }
  // 保留所有锚点（含 2.4 mm 的退化车道）：相邻点落在同一像素时由
  // clickScreenPoints 用 >500 ms 间隔避免被 app 的 4 px / 350 ms 去重吞掉。
  return projected;
}

async function clickScreenPoints(page: Page, points: readonly ScreenPoint[]): Promise<void> {
  let previous: ScreenPoint | null = null;
  for (const point of points) {
    if (previous && Math.hypot(point.x - previous.x, point.y - previous.y) < 5) {
      // app 输入层把 4 px / 350 ms 内的两次点击当双击去重；浏览器 dblclick
      // 窗口约 500 ms，因此近距离点之间等 600 ms 再点，保证两个锚点都落盘。
      await page.waitForTimeout(600);
    }
    await page.mouse.click(point.x, point.y);
    previous = point;
  }
}

async function selectElementTool(
  page: Page,
  element: string,
  tool: string,
  expectedMode: string,
): Promise<void> {
  await page.getByTestId(`element-${element}`).click();
  await page.getByTestId(`draw-tool-${element}-${tool}`).click();
  await expect(page.getByTestId('status-editor-mode')).toHaveText(expectedMode);
}

/** 跨车道缓存当前下拉值，避免每条车道 3 次读 DOM 往返。 */
interface LaneDrawOptionCache {
  direction?: string;
  count?: string;
  width?: string;
}

async function setLaneDrawOptions(
  page: Page,
  lane: RecipeLane,
  cache?: LaneDrawOptionCache,
): Promise<void> {
  const direction = page.getByTestId('lane-direction-select');
  const currentDirection = cache?.direction ?? (await direction.inputValue());
  if (currentDirection !== 'oneWay') await direction.selectOption('oneWay');
  if (cache) cache.direction = 'oneWay';
  const count = page.getByTestId('lane-count-select');
  const currentCount = cache?.count ?? (await count.inputValue());
  if (currentCount !== '1') await count.selectOption('1');
  if (cache) cache.count = '1';
  const width = page.getByTestId('lane-width-select');
  const currentWidth = cache?.width ?? (await width.inputValue());
  const widthValue = lane.widthMeters.toFixed(2);
  if (currentWidth !== widthValue) await width.selectOption(widthValue);
  if (cache) cache.width = widthValue;
}

export function drawableLaneCount(recipe: Pick<MapDrawRecipe, 'lanes'>): number {
  return recipe.lanes.filter((lane) => !lane.degenerate).length;
}

export async function drawLaneFromRecipe(
  page: Page,
  lane: RecipeLane,
  beforeEntityCount: number,
  optionCache?: LaneDrawOptionCache,
): Promise<void> {
  if (lane.degenerate) return;
  await page.getByTestId('element-lane').click();
  await page.getByTestId('lane-option-controls').waitFor({ state: 'visible' });
  await setLaneDrawOptions(page, lane, optionCache);
  const bezierButton = page.getByTestId('draw-tool-lane-drawBezier');
  await bezierButton.click();
  await expect(page.getByTestId('status-editor-mode')).toHaveText('Draw: Bezier');
  const points = await toClickablePoints(page, lane.points);
  if (points.length < 2) throw new Error('lane has fewer than 2 clickable screen points');
  await clickScreenPoints(page, points);
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('status-editor-mode')).toHaveText('Idle');
  await expect
    .poll(async () => Number((await page.getByTestId('status-entity-count').textContent()) ?? 0))
    .toBeGreaterThan(beforeEntityCount);
}

export async function drawPolygonFromRecipe(
  page: Page,
  polygon: RecipePolygon,
  beforeEntityCount: number,
): Promise<void> {
  await selectElementTool(page, polygon.element, 'drawPolygon', 'Draw: Polygon');
  const points = await toClickablePoints(page, polygon.points);
  if (points.length < 3) throw new Error(`${polygon.element} has fewer than 3 clickable points`);
  await clickScreenPoints(page, points);
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('status-editor-mode')).toHaveText('Idle');
  await expect
    .poll(async () => Number((await page.getByTestId('status-entity-count').textContent()) ?? 0))
    .toBeGreaterThan(beforeEntityCount);
}

export async function drawLineFromRecipe(
  page: Page,
  line: RecipeLine,
  beforeEntityCount: number,
): Promise<void> {
  await selectElementTool(page, line.element, 'drawPolyline', 'Draw: Polyline');
  const points = await toClickablePoints(page, line.points);
  if (points.length < 2) throw new Error(`${line.element} has fewer than 2 clickable points`);
  await clickScreenPoints(page, points);
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('status-editor-mode')).toHaveText('Idle');
  await expect
    .poll(async () => Number((await page.getByTestId('status-entity-count').textContent()) ?? 0))
    .toBeGreaterThan(beforeEntityCount);
}

/** 在新画布上按配方顺序画完 lanes → polygons → lines（不含 road 分组）。 */
export async function drawRecipeGeometry(
  page: Page,
  recipe: MapDrawRecipe,
  options: { onProgress?: (step: string, index: number, total: number) => void } = {},
): Promise<void> {
  const total = recipe.lanes.length + recipe.polygons.length + recipe.lines.length;
  const currentCount = async (): Promise<number> =>
    Number((await page.getByTestId('status-entity-count').textContent()) ?? 0);
  const laneOptionCache: LaneDrawOptionCache = {};
  for (let index = 0; index < recipe.lanes.length; index += 1) {
    const lane = recipe.lanes[index]!;
    await drawLaneFromRecipe(page, lane, await currentCount(), laneOptionCache);
    options.onProgress?.('lane', index + 1, total);
  }
  for (let index = 0; index < recipe.polygons.length; index += 1) {
    const polygon = recipe.polygons[index]!;
    await drawPolygonFromRecipe(page, polygon, await currentCount());
    options.onProgress?.('polygon', index + 1, total);
  }
  for (let index = 0; index < recipe.lines.length; index += 1) {
    const line = recipe.lines[index]!;
    await drawLineFromRecipe(page, line, await currentCount());
    options.onProgress?.('line', index + 1, total);
  }
}

const TREE_ROW_HEIGHT = 26;

export interface DrawRoadsOptions {
  onProgress?: (step: string, index: number, total: number) => void;
}

/**
 * 拖拽后等待目标路段子节点计数递增；超时则抛错并附带当前树行快照，
 * 便于定位虚拟化滚动/拖拽时序问题。
 */
async function assertSectionCount(
  page: Page,
  tree: Locator,
  target: LaneDragTarget,
  expectedCount: number,
): Promise<void> {
  const countLabel = layerTreeRow(tree.getByTestId(target.sectionTestId))
    .locator('span')
    .filter({ hasText: /^\d+$/ })
    .last();
  try {
    await expect(countLabel).toHaveText(String(expectedCount), { timeout: 2_500 });
  } catch (error) {
    const snapshot = await page.evaluate(() => {
      const list = document.querySelector<HTMLElement>('[data-testid="layer-tree"] .ams-scrollbar');
      return {
        scrollTop: list?.scrollTop,
        rows: Array.from(
          document.querySelectorAll<HTMLElement>('[role="treeitem"][aria-level]'),
        ).map((row) => ({
          top: row.style.top,
          level: row.getAttribute('aria-level'),
          text: row.textContent?.slice(0, 32),
        })),
      };
    });
    console.error(
      `[drawRoadsFromRecipe] drop ${target.laneId} -> ${target.sectionTestId} did not register`,
      JSON.stringify({ target, expectedCount, snapshot }),
    );
    throw error;
  }
}

/** 图层树行（react-arborist 的外层 role=treeitem，带 aria-level 与 aria-expanded）。 */
function layerTreeRow(inner: Locator): Locator {
  return inner.locator('xpath=ancestor-or-self::*[@role="treeitem" and @aria-level][1]');
}

function layerTreeSectionTestId(roadId: string, sectionId: string): string {
  return `layer-tree-node-section-section:${roadId}:${sectionId}`;
}

interface ScreenPointLike {
  x: number;
  y: number;
}

/**
 * 把虚拟化列表滚到指定行居中，并等待三帧让 react-window 重新挂载行、合成层命中测试
 * 反映新位置（见 waitForHitTest）。返回该行上可点击点的视口坐标：
 * `padding` = 行左侧 padding 区（target 为整行 div），`center` = 行中央。
 */
async function scrollLayerTreeToRow(
  page: Page,
  rowIndex: number,
  placement: 'padding' | 'center',
): Promise<ScreenPointLike> {
  return page.evaluate(
    async ({ index, placement, rowHeight }) => {
      const list = document.querySelector<HTMLElement>('[data-testid="layer-tree"] .ams-scrollbar');
      if (!list) throw new Error('LayerTree scroll container is not mounted');
      const maxScroll = Math.max(0, list.scrollHeight - list.clientHeight);
      const centered = index * rowHeight + rowHeight / 2 - list.clientHeight / 2;
      list.scrollTop = Math.max(0, Math.min(maxScroll, centered));
      for (let frame = 0; frame < 3; frame += 1) {
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => resolve());
        });
      }
      const rect = list.getBoundingClientRect();
      const rowTop = index * rowHeight - list.scrollTop;
      if (rowTop + rowHeight < 0 || rowTop > rect.height) {
        throw new Error(`row ${index} is outside the LayerTree viewport after scroll`);
      }
      return {
        x: placement === 'padding' ? rect.x + 18 : rect.x + rect.width / 2,
        y: rect.y + rowTop + rowHeight / 2,
      };
    },
    { index: rowIndex, placement, rowHeight: TREE_ROW_HEIGHT },
  );
}

/**
 * 程序化改 scrollTop 后，Chromium 的合成层命中测试要过一帧才会把新的行位置反映到
 * elementFromPoint（否则会命中滚动容器本身）。等待目标点真正落在期望行内再按鼠标。
 */
async function waitForHitTest(
  page: Page,
  point: { x: number; y: number },
  owner: { entityId: string } | { testId: string },
  description: string,
): Promise<void> {
  await expect
    .poll(
      () =>
        page.evaluate(
          ({ x, y, owner }) => {
            const hit = document.elementFromPoint(x, y);
            if (!hit) return 'no element at point';
            let ok: boolean;
            if ('entityId' in owner) {
              const node = document.querySelector(`[data-entity-id="${owner.entityId}"]`);
              ok = Boolean(node && (node === hit || node.contains(hit)));
            } else {
              const node = document.querySelector(`[data-testid="${owner.testId}"]`);
              const row = node?.closest('[role="treeitem"][aria-level]');
              ok = Boolean(row && (row === hit || row.contains(hit)));
            }
            if (ok) return null;
            const list = document.querySelector<HTMLElement>(
              '[data-testid="layer-tree"] .ams-scrollbar',
            );
            const rect = hit.getBoundingClientRect();
            return (
              `hit=${hit.tagName}.${String(hit.className).slice(0, 32)} ` +
              `[${Math.round(rect.x)},${Math.round(rect.y)} ${Math.round(rect.width)}x${Math.round(rect.height)}] ` +
              `scrollTop=${list?.scrollTop}`
            );
          },
          { x: point.x, y: point.y, owner },
        ),
      {
        timeout: 3_000,
        intervals: [16, 32, 64, 100],
        message: `hit test at (${point.x}, ${point.y}) did not land on ${description}`,
      },
    )
    .toBeNull();
}

/** 图层树滚动容器中心（拖拽时把指针停在这里，避免贴近边缘触发 dnd-kit 自动滚动）。 */
async function layerTreeCenter(page: Page): Promise<ScreenPointLike> {
  return page.evaluate(() => {
    const list = document.querySelector<HTMLElement>('[data-testid="layer-tree"] .ams-scrollbar');
    if (!list) throw new Error('LayerTree scroll container is not mounted');
    const rect = list.getBoundingClientRect();
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  });
}

async function setTreeRowExpanded(page: Page, inner: Locator, expanded: boolean): Promise<void> {
  const row = layerTreeRow(inner);
  if ((await row.getAttribute('aria-expanded')) === String(expanded)) return;
  await inner.click();
  await expect(row).toHaveAttribute('aria-expanded', String(expanded));
}

interface LaneDragTarget {
  laneId: string;
  sourceRowIndex: number;
  sectionTestId: string;
  targetRowIndex: number;
}

/**
 * 把一条未分组车道拖入道路路段：
 * 1) 滚到源车道行并按下、越过 5px 激活阈值启动拖拽；
 * 2) 保持按住，用脚本把虚拟化列表滚到目标路段行（dnd-kit 会重新测量新挂载的行）；
 * 3) 移到路段行中央（行高的中间 1/2 区域 = react-arborist 的“放入内部”热区）后松开。
 * 这样即使源/目标相距超过视口高度（Curve/Junction 等大图）也能可靠命中。
 * 注意：视觉上的 willReceiveDrop 高亮在当前 memo 实现下可能不刷新，因此落点
 * 由调用方通过路段子节点计数是否递增来断言。
 */
async function dragLaneToSection(page: Page, tree: Locator, target: LaneDragTarget): Promise<void> {
  // dnd-kit MouseSensor 把 mousemove/mouseup 监听挂在 mousedown 的原始 target 上；
  // 落在图标/文本子元素上时，指针稍一移动就离开该子元素导致拖拽无法激活。
  // 行左侧 padding 区（x≈18）的 target 是整行 div 本身，移动后事件仍冒泡到它。
  const start = await scrollLayerTreeToRow(page, target.sourceRowIndex, 'padding');
  await waitForHitTest(page, start, { entityId: target.laneId }, `source row ${target.laneId}`);

  await page.mouse.move(start.x, start.y);
  await page.mouse.down({ button: 'left' });
  try {
    await page.mouse.move(start.x + 12, start.y, { steps: 3 });
    // 等 DragOverlay 真正挂载（dnd-kit 已进入 dragging）后再滚动虚拟列表；
    // 否则在 startDrag 提交前卸载源行会导致本次拖拽丢失。
    try {
      await page.waitForFunction(() => document.querySelector('.row.preview') !== null, undefined, {
        timeout: 2_000,
      });
    } catch (error) {
      const diagnostics = await page.evaluate(
        ({ laneId, sourceRowIndex, targetRowIndex, startX, startY }) => {
          const list = document.querySelector<HTMLElement>(
            '[data-testid="layer-tree"] .ams-scrollbar',
          );
          const rows = Array.from(
            document.querySelectorAll<HTMLElement>('[role="treeitem"][aria-level]'),
          ).map((row) => ({
            top: row.style.top,
            level: row.getAttribute('aria-level'),
            text: row.textContent?.slice(0, 32),
          }));
          const source = document.querySelector<HTMLElement>(`[data-entity-id="${laneId}"]`);
          const sourceRect = source?.getBoundingClientRect();
          const stack: string[] = [];
          let hit = document.elementFromPoint(startX, startY);
          while (hit && stack.length < 8) {
            const rect = hit.getBoundingClientRect();
            stack.push(
              `${hit.tagName}#${hit.id}.${String(hit.className).slice(0, 40)} ` +
                `[${Math.round(rect.x)},${Math.round(rect.y)} ${Math.round(rect.width)}x${Math.round(rect.height)}]`,
            );
            hit = hit.parentElement;
          }
          return {
            laneId,
            sourceRowIndex,
            targetRowIndex,
            startX,
            startY,
            stack,
            scrollTop: list?.scrollTop,
            clientHeight: list?.clientHeight,
            scrollHeight: list?.scrollHeight,
            listRect: list ? list.getBoundingClientRect().toJSON() : null,
            sourceRect: sourceRect ? sourceRect.toJSON() : null,
            sourceParentClass: source?.parentElement?.className,
            events:
              (window as unknown as { __dragEvents?: string[] }).__dragEvents?.slice(-20) ?? [],
            rows,
          };
        },
        { ...target, startX: start.x, startY: start.y },
      );
      console.error(
        '[drawRoadsFromRecipe] drag did not activate',
        JSON.stringify({ ...diagnostics, rows: diagnostics.rows.slice(0, 3), stack: undefined }),
      );
      console.error('[drawRoadsFromRecipe] stack', JSON.stringify(diagnostics.stack));
      console.error('[drawRoadsFromRecipe] events', JSON.stringify(diagnostics.events));
      throw error;
    }
    // 先把指针移到列表中央停一下，避免源行贴近底边时 dnd-kit 的自动滚动插件
    // 在我们滚动到目标后再把列表拉回去。
    const center = await layerTreeCenter(page);
    await page.mouse.move(center.x, center.y, { steps: 3 });
    await page.waitForTimeout(60);
    const end = await scrollLayerTreeToRow(page, target.targetRowIndex, 'center');
    await waitForHitTest(
      page,
      end,
      { testId: target.sectionTestId },
      `target ${target.sectionTestId}`,
    );
    await page.mouse.move(end.x - 10, end.y, { steps: 4 });
    await page.mouse.move(end.x, end.y, { steps: 6 });
    // 让 dnd-kit 处理最后一次 pointermove 的碰撞结果并完成 hover 状态提交。
    await page.waitForTimeout(140);
    await page.mouse.up({ button: 'left' });
  } catch (error) {
    await page.mouse.up({ button: 'left' }).catch(() => undefined);
    throw error;
  }
}

async function createRoadsFromRecipe(
  page: Page,
  recipe: MapDrawRecipe,
  tree: Locator,
): Promise<void> {
  const inspector = page.getByTestId('inspector-panel');
  for (let roadIndex = 0; roadIndex < recipe.roads.length; roadIndex += 1) {
    const roadId = `road_${roadIndex + 1}`;
    await tree.getByRole('button', { name: /^Road$/ }).click();
    await expect(page.getByTestId('inspector-entity-id')).toHaveAttribute('title', roadId);
    const sectionCount = recipe.roads[roadIndex]!.sections.length;
    for (let sectionNumber = 2; sectionNumber <= sectionCount; sectionNumber += 1) {
      await inspector.getByRole('button', { name: 'Add section' }).click();
      await expect(inspector).toContainText(`section_${sectionNumber} · 0 lanes`);
    }
  }
}

/**
 * 通过真实 UI 在空白工作区创建全部道路（LayerTree '+' Road，必要时在 Road Inspector
 * 里 Add section），再把配方里每条车道拖入对应路段。
 * 车道 id 按绘制顺序为 lane_1..lane_N，道路 id 按创建顺序为 road_1..road_M。
 */
export async function drawRoadsFromRecipe(
  page: Page,
  recipe: MapDrawRecipe,
  options: DrawRoadsOptions = {},
): Promise<void> {
  if (recipe.roads.length === 0) return;
  const tree = await openLayersPanel(page);
  await createRoadsFromRecipe(page, recipe, tree);
  if (recipe.lanes.length === 0) return;

  await setTreeRowExpanded(page, tree.getByTestId('layer-tree-node-group-road'), true);
  await setTreeRowExpanded(page, tree.getByTestId('layer-tree-node-group-lane'), true);

  const hasJunctionGroup = recipe.polygons.some((polygon) => polygon.element === 'junction');
  const remainingLaneNumbers = new Set<number>();
  for (let laneNumber = 1; laneNumber <= recipe.lanes.length; laneNumber += 1) {
    remainingLaneNumbers.add(laneNumber);
  }
  const totalAssignments = recipe.roads.reduce(
    (sum, road) =>
      sum + road.sections.reduce((sectionSum, section) => sectionSum + section.length, 0),
    0,
  );
  const expectedSectionCounts = new Map<string, number>();
  let assigned = 0;
  let expandedRoadNumber: number | null = null;

  for (let roadIndex = 0; roadIndex < recipe.roads.length; roadIndex += 1) {
    const roadNumber = roadIndex + 1;
    const sections = recipe.roads[roadIndex]!.sections;
    const roadId = `road_${roadNumber}`;

    if (expandedRoadNumber !== null) {
      await scrollLayerTreeToRow(page, expandedRoadNumber, 'padding');
      await setTreeRowExpanded(
        page,
        tree.locator(`[data-entity-id="road_${expandedRoadNumber}"]`),
        false,
      );
    }
    await scrollLayerTreeToRow(page, roadNumber, 'padding');
    await setTreeRowExpanded(page, tree.locator(`[data-entity-id="${roadId}"]`), true);
    expandedRoadNumber = roadNumber;

    // react-arborist 的 drop() 会 open(parentId)，所以拖入首个车道后路段自动展开，
    // 已分配的车道行会插在当前道路下方并把 lane 组往下推；逐条车道重算行号。
    const lanesPerSection = sections.map(() => 0);
    for (let sectionIndex = 0; sectionIndex < sections.length; sectionIndex += 1) {
      const sectionNumber = sectionIndex + 1;
      const sectionId = `section_${sectionNumber}`;
      const sectionTestId = layerTreeSectionTestId(roadId, sectionId);
      const sectionKey = `${roadId}:${sectionId}`;
      for (const laneIndex of sections[sectionIndex]!) {
        const laneNumber = laneIndex + 1;
        const laneId = `lane_${laneNumber}`;
        if (!remainingLaneNumbers.has(laneNumber)) {
          throw new Error(`recipe road ${roadId} assigns ${laneId} more than once`);
        }
        let rowsBeforeSection = 0;
        for (let previous = 0; previous < sectionIndex; previous += 1) {
          rowsBeforeSection += 1 + (lanesPerSection[previous] ?? 0);
        }
        const targetRowIndex = roadNumber + 1 + rowsBeforeSection;
        const expandedLaneRows = lanesPerSection.reduce((sum, count) => sum + count, 0);
        // road 组行 + 全部道路行 + 当前道路各路段行 + 已展开路段内的车道行 + 可选 junction 组行
        const laneGroupRowIndex =
          1 + recipe.roads.length + sections.length + expandedLaneRows + (hasJunctionGroup ? 1 : 0);
        let rank = 0;
        for (const candidate of remainingLaneNumbers) if (candidate < laneNumber) rank += 1;
        const dragTarget: LaneDragTarget = {
          laneId,
          sourceRowIndex: laneGroupRowIndex + 1 + rank,
          sectionTestId,
          targetRowIndex,
        };
        await dragLaneToSection(page, tree, dragTarget);
        remainingLaneNumbers.delete(laneNumber);
        lanesPerSection[sectionIndex] = (lanesPerSection[sectionIndex] ?? 0) + 1;
        const expectedCount = (expectedSectionCounts.get(sectionKey) ?? 0) + 1;
        expectedSectionCounts.set(sectionKey, expectedCount);
        await assertSectionCount(page, tree, dragTarget, expectedCount);
        assigned += 1;
        options.onProgress?.('road-section', assigned, totalAssignments);
      }
    }
  }
}

export async function openLayersPanel(page: Page): Promise<Locator> {
  const tree = page.getByTestId('layer-tree');
  const button = page.getByTestId('activity-layers');
  await expect(page.getByTestId('activity-bar')).toBeVisible();
  await expect(button).toBeEnabled();
  if (!(await tree.isVisible().catch(() => false))) {
    await button.click();
  }
  await expect(tree).toBeVisible();
  await expect(page.getByTestId('workspace-panel-sidebar')).not.toContainText('Loading sidebar...');
  return tree;
}

/** 通过 Custom PROJ 对话框选择与配方一致的坐标系。 */
async function chooseProjection(page: Page, projString: string): Promise<void> {
  const dialog = page.getByRole('dialog', { name: /Choose Coordinate System/ });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Custom PROJ' }).click();
  const input = dialog.locator('#custom-proj');
  await input.fill(projString);
  await expect(dialog.getByTestId('projection-resolved-value')).not.toContainText('—');
  await dialog.getByRole('button', { name: 'Use this projection' }).click();
  await expect(dialog).toBeHidden();
}

export interface ExportedMapText {
  filename: string;
  text: string;
  size: number;
}

export async function exportMapText(page: Page, projString: string): Promise<ExportedMapText> {
  const before = (await readMockState(page)).downloads.length;
  await page.getByTestId('menu-file').click();
  await page.getByTestId('menuitem-exportApolloText').click();
  await chooseProjection(page, projString);
  await expect
    .poll(async () => (await readMockState(page)).downloads.length, { timeout: 30_000 })
    .toBe(before + 1);
  const state = await readMockState(page);
  const download = state.downloads.at(-1);
  if (!download) throw new Error('export did not record a download');
  await expect
    .poll(
      () =>
        page.evaluate((href) => {
          const blob = window.__amsE2E.blobByUrl?.get(href);
          return Boolean(blob && blob.size > 0);
        }, download.href),
      { timeout: 20_000 },
    )
    .toBe(true);
  const text = await page.evaluate(async (href) => {
    const blob = window.__amsE2E.blobByUrl?.get(href);
    if (!blob) throw new Error(`missing blob for ${href}`);
    return blob.text();
  }, download.href);
  return { filename: download.filename, text, size: download.size };
}

/** 用 UI 重新导入导出的 text proto，返回导入后的状态栏文本。 */
export async function reimportApolloText(
  page: Page,
  filename: string,
  text: string,
): Promise<string> {
  await page.evaluate(
    (file) => {
      window.__amsE2E.setNextPickerFiles([file]);
    },
    { name: filename, mimeType: 'text/plain', text },
  );
  await page.getByTestId('menu-file').click();
  await page.getByTestId('menuitem-importApollo').click();
  const imported = page.getByTestId('status-apollo-map');
  await expect(imported.getByTestId('status-apollo-filename')).toHaveText(filename, {
    timeout: 30_000,
  });
  return (await imported.textContent()) ?? '';
}
