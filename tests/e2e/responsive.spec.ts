import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures/app';
import { selectors } from './helpers/selectors';

type PanelId = 'map' | 'sidebar' | 'inspector' | 'toolbox' | 'timeline';

const DRAWING_LAYOUT_KEY = 'apollo-map-studio:layout:drawing';
const COMPACT_DRAWING_LAYOUT_KEY = 'apollo-map-studio:layout:drawing:compact';
const WIDE_VIEWPORT = { width: 1280, height: 800 };
const COMPACT_VIEWPORT = { width: 720, height: 600 };
const NARROW_VIEWPORT = { width: 480, height: 800 };
const WORKSPACE_PANEL_IDS: Record<PanelId, true> = {
  map: true,
  sidebar: true,
  inspector: true,
  toolbox: true,
  timeline: true,
};

test.describe('responsive workspace layout', () => {
  test('keeps the regular three-column layout at desktop width without horizontal overflow', async ({
    ams,
    page,
  }) => {
    await page.setViewportSize(WIDE_VIEWPORT);
    await ams.gotoWorkspace();

    await expectLayoutClass(page, 'regular');
    await expect(page.locator(selectors.workspace.panel('map'))).toBeVisible();
    await expect(page.locator(selectors.workspace.panel('sidebar'))).toBeVisible();
    await expect(page.locator(selectors.workspace.panel('inspector'))).toBeVisible();
    await expectNoDocumentHorizontalOverflow(page);
  });

  test('opens the sidebar panel from the activity bar in the compact bottom group', async ({
    ams,
    page,
  }) => {
    await page.setViewportSize(COMPACT_VIEWPORT);
    await ams.gotoWorkspace();

    await expectLayoutClass(page, 'compact');
    await expect(page.locator(selectors.activity.bar)).toBeVisible();
    await expect(page.locator(selectors.workspace.panel('map'))).toBeVisible();

    await page.locator(selectors.activity.button('layers')).click();

    const sidebar = page.locator(selectors.workspace.panel('sidebar'));
    await expect(sidebar).toBeVisible();
    await expect(page.getByTestId('layer-tree')).toBeVisible();
    await expectWithinViewport(page, sidebar);
    await expectNoDocumentHorizontalOverflow(page);

    const mapBox = await boundingBox(page, page.locator(selectors.workspace.panel('map')));
    const sidebarBox = await boundingBox(page, sidebar);
    expect(sidebarBox.y).toBeGreaterThanOrEqual(mapBox.y + mapBox.height - 2);
  });

  test('keeps the compact tool strip horizontally scrollable without widening the document', async ({
    ams,
    page,
  }) => {
    await page.setViewportSize(COMPACT_VIEWPORT);
    await ams.gotoWorkspace();
    await expectLayoutClass(page, 'compact');

    const toolStrip = page.locator(selectors.workspace.toolStrip);
    await expect(toolStrip).toBeVisible();
    await expectToolStripScrollable(page, toolStrip);
    await expectNoDocumentHorizontalOverflow(page);
  });

  test('fits the compact settings dialog inside the viewport', async ({ ams, page }) => {
    await page.setViewportSize(COMPACT_VIEWPORT);
    await ams.gotoWorkspace();
    await expectLayoutClass(page, 'compact');

    await page.locator(selectors.activity.button('settings')).click();

    const dialog = page.getByRole('dialog', { name: 'Settings' });
    await expect(dialog).toBeVisible();
    const surface = dialog.locator(':scope > div').first();
    await expect(surface).toBeVisible();
    await expectWithinViewport(page, surface);
    await expectElementContainsHorizontally(surface);
    await expectNoDocumentHorizontalOverflow(page);

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });

  test('fits the compact command palette inside the viewport', async ({ ams, page }) => {
    await page.setViewportSize(COMPACT_VIEWPORT);
    await ams.gotoWorkspace();
    await expectLayoutClass(page, 'compact');

    await page.locator(selectors.toolbar.commandPalette).click();

    const palette = page.getByTestId('command-palette');
    await expect(palette).toBeVisible();
    await expect(page.getByTestId('command-palette-input')).toBeVisible();
    await expectWithinViewport(page, palette);
    await expectNoDocumentHorizontalOverflow(page);

    await page.keyboard.press('Escape');
    await expect(palette).toHaveCount(0);
  });

  test('switches layout class on resize and preserves the regular saved layout', async ({
    ams,
    page,
  }) => {
    await page.setViewportSize(WIDE_VIEWPORT);
    await ams.gotoWorkspace();
    await expectLayoutClass(page, 'regular');
    await expect(page.locator(selectors.workspace.panel('sidebar'))).toBeVisible();
    await expect(page.locator(selectors.workspace.panel('inspector'))).toBeVisible();

    await clickViewAction(page, 'view:toolbox');
    await expect(page.locator(selectors.workspace.panel('toolbox'))).toBeVisible();
    await expectSavedPanelIds(page, DRAWING_LAYOUT_KEY, (ids) =>
      ['map', 'sidebar', 'inspector', 'toolbox'].every((id) => ids.has(id as PanelId)),
    );

    await page.setViewportSize(COMPACT_VIEWPORT);
    await expectLayoutClass(page, 'compact');
    await expect(page.locator(selectors.workspace.panel('map'))).toBeVisible();
    await expect(page.locator(selectors.workspace.toolStrip)).toBeVisible();

    // Compact layout edits are stored under the separate :compact key.
    await clickViewAction(page, 'view:toolbox');
    await expectSavedPanelIds(page, COMPACT_DRAWING_LAYOUT_KEY, (ids) => !ids.has('toolbox'));

    const compactRegularIds = await readSavedPanelIds(page, DRAWING_LAYOUT_KEY);
    expect(compactRegularIds).not.toBeNull();
    expect([...compactRegularIds!].sort()).toEqual(['inspector', 'map', 'sidebar', 'toolbox']);

    await page.setViewportSize(WIDE_VIEWPORT);
    await expectLayoutClass(page, 'regular');
    await expect(page.locator(selectors.workspace.panel('map'))).toBeVisible();
    await expect(page.locator(selectors.workspace.panel('sidebar'))).toBeVisible();
    await expect(page.locator(selectors.workspace.panel('inspector'))).toBeVisible();
    await expect(page.locator(selectors.workspace.panel('toolbox'))).toBeVisible();

    const restoredRegularIds = await readSavedPanelIds(page, DRAWING_LAYOUT_KEY);
    expect(restoredRegularIds).not.toBeNull();
    expect([...restoredRegularIds!].sort()).toEqual(['inspector', 'map', 'sidebar', 'toolbox']);
  });

  test('keeps the narrow viewport, sidebar panel, and status bar inside the viewport', async ({
    ams,
    page,
  }) => {
    await page.setViewportSize(NARROW_VIEWPORT);
    await ams.gotoWorkspace();

    await expectLayoutClass(page, 'compact');
    await expect(page.locator(selectors.workspace.layout)).toBeVisible();
    await expect(page.locator(selectors.workspace.panel('map'))).toBeVisible();
    await expect(page.locator(selectors.status.bar)).toBeVisible();
    await expectNoDocumentHorizontalOverflow(page);

    const toolStrip = page.locator(selectors.workspace.toolStrip);
    await expect(toolStrip).toBeVisible();
    const stripMetrics = await toolStripMetrics(toolStrip);
    expect(['auto', 'scroll']).toContain(stripMetrics.overflowX);
    expect(stripMetrics.scrollWidth).toBeGreaterThan(stripMetrics.clientWidth);
    expect(stripMetrics.maxScroll).toBeGreaterThan(0);

    await page.locator(selectors.activity.button('layers')).click();

    const sidebar = page.locator(selectors.workspace.panel('sidebar'));
    await expect(sidebar).toBeVisible();
    await expect(page.getByTestId('layer-tree')).toBeVisible();
    await expectWithinViewport(page, sidebar);
    await expectElementContainsHorizontally(sidebar);
    await expectElementContainsHorizontally(page.locator(selectors.status.bar));
    await expectNoDocumentHorizontalOverflow(page);
  });
});

async function expectLayoutClass(
  page: Page,
  layoutClass: 'compact' | 'regular',
): Promise<void> {
  await expect(page.locator(selectors.workspace.layout)).toHaveAttribute(
    'data-layout-class',
    layoutClass,
  );
}

async function boundingBox(page: Page, locator: Locator) {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  expect(box, 'element should have a bounding box').not.toBeNull();
  return box!;
}

async function expectWithinViewport(page: Page, locator: Locator): Promise<void> {
  await expect(locator).toBeVisible();
  await expect
    .poll(
      async () => {
        const box = await locator.boundingBox().catch(() => null);
        if (!box) return false;
        const viewport = await page.evaluate(() => ({
          width: window.innerWidth,
          height: window.innerHeight,
        }));
        return (
          box.x >= -1 &&
          box.y >= -1 &&
          box.x + box.width <= viewport.width + 1 &&
          box.y + box.height <= viewport.height + 1
        );
      },
      { message: 'element should fit inside the viewport' },
    )
    .toBe(true);
}

async function expectElementContainsHorizontally(locator: Locator): Promise<void> {
  await expect(locator).toBeVisible();
  await expect
    .poll(
      async () =>
        locator
          .evaluate((element) => element.scrollWidth <= element.clientWidth + 1)
          .catch(() => false),
      { message: 'element content should not overflow horizontally' },
    )
    .toBe(true);
}

async function expectNoDocumentHorizontalOverflow(page: Page): Promise<void> {
  await expect
    .poll(
      async () =>
        page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      { message: 'document should not overflow horizontally' },
    )
    .toBe(true);
}

interface ToolStripMetrics {
  overflowX: string;
  scrollWidth: number;
  clientWidth: number;
  maxScroll: number;
  left: number;
  right: number;
}

async function toolStripMetrics(toolStrip: Locator): Promise<ToolStripMetrics> {
  return toolStrip.evaluate((element) => {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    const previous = element.scrollLeft;
    element.scrollLeft = element.scrollWidth;
    const maxScroll = element.scrollLeft;
    element.scrollLeft = previous;
    return {
      overflowX: style.overflowX,
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
      maxScroll,
      left: rect.left,
      right: rect.right,
    };
  });
}

async function expectToolStripScrollable(page: Page, toolStrip: Locator): Promise<void> {
  const metrics = await toolStripMetrics(toolStrip);
  expect(['auto', 'scroll']).toContain(metrics.overflowX);
  expect(metrics.scrollWidth).toBeGreaterThanOrEqual(metrics.clientWidth);
  const viewport = await page.evaluate(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));
  expect(metrics.left).toBeGreaterThanOrEqual(-1);
  expect(metrics.right).toBeLessThanOrEqual(viewport.width + 1);
  if (metrics.scrollWidth > metrics.clientWidth + 1) {
    expect(metrics.maxScroll).toBeGreaterThan(0);
  }
}

async function clickViewAction(page: Page, actionId: string): Promise<void> {
  await page.locator(selectors.menu.root('View')).click();
  const item = page.locator(selectors.menu.action(actionId));
  await expect(item).toBeVisible();
  await expect(item).toBeEnabled();
  await item.click();
  await expect(item).toHaveCount(0);
}

async function readSavedPanelIds(page: Page, key: string): Promise<Set<PanelId> | null> {
  const raw = await page.evaluate((storageKey) => localStorage.getItem(storageKey), key);
  if (!raw) return null;
  try {
    const ids = new Set<PanelId>();
    collectPanelIds(JSON.parse(raw), ids);
    return ids;
  } catch {
    return null;
  }
}

async function expectSavedPanelIds(
  page: Page,
  key: string,
  predicate: (ids: Set<PanelId>) => boolean,
): Promise<void> {
  await expect
    .poll(
      async () => {
        const ids = await readSavedPanelIds(page, key);
        return ids !== null && predicate(ids);
      },
      { message: `saved layout ${key} should match` },
    )
    .toBe(true);
}

function collectPanelIds(value: unknown, out: Set<PanelId>): void {
  if (typeof value === 'string') {
    if (isPanelId(value)) out.add(value);
    return;
  }

  if (Array.isArray(value)) {
    for (const item of value) collectPanelIds(item, out);
    return;
  }

  if (value === null || typeof value !== 'object') return;

  for (const [key, child] of Object.entries(value)) {
    if (key === 'panels') collectPanelRecord(child, out);
    else if (['id', 'panelIds', 'views', 'activeView'].includes(key)) {
      collectPanelIds(child, out);
    }
  }
}

function collectPanelRecord(value: unknown, out: Set<PanelId>): void {
  if (value === null || typeof value !== 'object') {
    collectPanelIds(value, out);
    return;
  }

  for (const [panelId, panel] of Object.entries(value)) {
    if (isPanelId(panelId)) out.add(panelId);
    collectPanelIds(panel, out);
  }
}

function isPanelId(value: string): value is PanelId {
  return Object.hasOwn(WORKSPACE_PANEL_IDS, value);
}
