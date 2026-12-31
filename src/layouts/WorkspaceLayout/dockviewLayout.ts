import type { DockviewApi } from 'dockview-react';
import type { AppMode } from '@/stores/uiStore';
import type { ResponsiveLayoutClass } from '@/hooks/useResponsiveLayout';
import {
  getSidebarViewDef,
  getWorkspacePanelDefs,
  getWorkspacePanelDef,
  isWorkspacePanelId,
  isWorkspacePanelAvailable,
  type SidebarViewId,
  type WorkspaceDockDirection,
  type WorkspacePanelDef,
  type WorkspacePanelId,
} from '@/core/workspaceViews';
import { t } from '@/i18n';

const LAYOUT_KEY_BY_MODE: Record<AppMode, string> = {
  drawing: 'apollo-map-studio:layout:drawing',
  scene: 'apollo-map-studio:layout:scene',
};

const COMPACT_LAYOUT_KEY_SUFFIX = ':compact';
const COMPACT_MAP_HEIGHT_RATIO = 0.6;
const COMPACT_BOTTOM_HEIGHT_RATIO = 0.4;
const FALLBACK_VIEWPORT = { width: 1280, height: 900 } as const;

export { isWorkspacePanelId };
export type { WorkspacePanelId };

function getLayoutKey(mode: AppMode, layoutClass: ResponsiveLayoutClass = 'regular') {
  const base = LAYOUT_KEY_BY_MODE[mode];
  return layoutClass === 'compact' ? `${base}${COMPACT_LAYOUT_KEY_SUFFIX}` : base;
}

function getViewportSize() {
  const width =
    typeof window !== 'undefined' && typeof window.innerWidth === 'number' && window.innerWidth > 0
      ? window.innerWidth
      : FALLBACK_VIEWPORT.width;
  const height =
    typeof window !== 'undefined' &&
    typeof window.innerHeight === 'number' &&
    window.innerHeight > 0
      ? window.innerHeight
      : FALLBACK_VIEWPORT.height;
  return { width, height };
}

function clampSize(min: number, value: number, max: number) {
  return Math.round(Math.min(max, Math.max(min, value)));
}

function getAdaptiveDefaultSize(panel: WorkspacePanelDef) {
  const size = panel.defaultSize;
  if (!size) return undefined;
  const viewport = getViewportSize();

  if (panel.id === 'sidebar' && size.width !== undefined) {
    const width = viewport.width >= 1280 ? 240 : clampSize(180, viewport.width * 0.18, 240);
    return { ...size, width };
  }
  if (panel.id === 'inspector' && size.width !== undefined) {
    return { ...size, width: clampSize(220, viewport.width * 0.22, 280) };
  }
  if (panel.id === 'toolbox' && size.height !== undefined) {
    return { ...size, height: clampSize(220, viewport.height * 0.3, 280) };
  }
  if (panel.id === 'timeline' && size.height !== undefined) {
    return { ...size, height: clampSize(140, viewport.height * 0.22, 180) };
  }
  return size;
}

export function clearSavedLayout(mode: AppMode, layoutClass: ResponsiveLayoutClass = 'regular') {
  localStorage.removeItem(getLayoutKey(mode, layoutClass));
}

export function clearAllSavedLayouts() {
  for (const mode of Object.keys(LAYOUT_KEY_BY_MODE) as AppMode[]) {
    clearSavedLayout(mode, 'regular');
    clearSavedLayout(mode, 'compact');
  }
}

export function saveLayout(
  api: DockviewApi,
  mode: AppMode,
  layoutClass: ResponsiveLayoutClass = 'regular',
) {
  try {
    localStorage.setItem(getLayoutKey(mode, layoutClass), JSON.stringify(api.toJSON()));
  } catch {
    /* ignore */
  }
}

export function loadLayout(
  api: DockviewApi,
  mode: AppMode,
  layoutClass: ResponsiveLayoutClass = 'regular',
): boolean {
  try {
    const saved = localStorage.getItem(getLayoutKey(mode, layoutClass));
    if (saved) {
      const layout = JSON.parse(saved);
      if (!savedLayoutPanelsAreAvailable(layout, mode)) {
        throw new Error('Saved layout contains panels unavailable in the current mode');
      }
      api.fromJSON(layout);
      if (!hasEditorPanel(api, mode)) throw new Error('Saved layout is missing the editor panel');
      return true;
    }
  } catch {
    try {
      api.clear();
    } catch {
      /* ignore */
    }
    clearSavedLayout(mode, layoutClass);
  }
  return false;
}

export function createDefaultLayout(
  api: DockviewApi,
  mode: AppMode,
  layoutClass: ResponsiveLayoutClass = 'regular',
) {
  const panels = getWorkspacePanelDefs(mode);
  const editorDef = panels.find((panel) => panel.zone === 'editor');
  if (!editorDef) throw new Error(`No editor panel is available for mode: ${mode}`);

  if (layoutClass === 'compact') {
    createCompactDefaultLayout(api, panels, editorDef);
    return;
  }

  const editorPanel = api.addPanel({
    id: editorDef.id,
    component: editorDef.component,
    title: t(editorDef.defaultTitleKey),
    ...getInitialSizeOptions(editorDef.defaultSize),
  });

  for (const panel of panels.filter(
    (candidate) => candidate.id !== editorDef.id && candidate.defaultOpen !== false,
  )) {
    const preferredDock = getPreferredDock(api, panel);
    const position = preferredDock ?? {
      referencePanel: editorPanel,
      direction: getPanelDirection(panel),
    };
    api.addPanel({
      id: panel.id,
      component: panel.component,
      title: t(panel.defaultTitleKey),
      position,
      ...getInitialSizeOptions(getAdaptiveDefaultSize(panel), position.direction),
    });
  }
}

function createCompactDefaultLayout(
  api: DockviewApi,
  panels: WorkspacePanelDef[],
  editorDef: WorkspacePanelDef,
) {
  const viewport = getViewportSize();
  const mapHeight = Math.round(viewport.height * COMPACT_MAP_HEIGHT_RATIO);
  const bottomHeight = Math.round(viewport.height * COMPACT_BOTTOM_HEIGHT_RATIO);

  const editorPanel = api.addPanel({
    id: editorDef.id,
    component: editorDef.component,
    title: t(editorDef.defaultTitleKey),
    initialHeight: mapHeight,
  });

  // Compact keeps every available workbench panel reachable as a tab in the
  // bottom group, including panels that are closed by default on desktop.
  const [firstBottomPanel, ...remainingBottomPanels] = panels.filter(
    (panel) => panel.id !== editorDef.id,
  );

  if (firstBottomPanel) {
    const bottomGroupPanel = api.addPanel({
      id: firstBottomPanel.id,
      component: firstBottomPanel.component,
      title: t(firstBottomPanel.defaultTitleKey),
      position: { referencePanel: editorPanel, direction: 'below' },
      initialHeight: bottomHeight,
    });

    for (const panel of remainingBottomPanels) {
      api.addPanel({
        id: panel.id,
        component: panel.component,
        title: t(panel.defaultTitleKey),
        position: { referencePanel: bottomGroupPanel, direction: 'within' },
      });
    }
  }

  // Sidebar is the default active tab in the compact bottom group.
  api.getPanel('sidebar')?.focus();
}

function hasEditorPanel(api: DockviewApi, mode: AppMode): boolean {
  const editorDef = getWorkspacePanelDefs(mode).find((panel) => panel.zone === 'editor');
  return Boolean(editorDef && api.getPanel(editorDef.id));
}

function savedLayoutPanelsAreAvailable(layout: unknown, mode: AppMode): boolean {
  const panelIds = new Set<WorkspacePanelId>();
  collectWorkspacePanelIds(layout, panelIds);
  for (const panelId of panelIds) {
    if (!isWorkspacePanelAvailable(panelId, mode)) return false;
  }
  return true;
}

function collectWorkspacePanelIds(value: unknown, out: Set<WorkspacePanelId>): void {
  if (typeof value === 'string') {
    if (isWorkspacePanelId(value)) out.add(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectWorkspacePanelIds(item, out);
    return;
  }
  if (value === null || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (key === 'id') collectWorkspacePanelIds(child, out);
    else if (key === 'panelIds') collectWorkspacePanelIds(child, out);
    else if (key === 'views') collectWorkspacePanelIds(child, out);
    else if (key === 'activeView') collectWorkspacePanelIds(child, out);
    else if (key === 'panels') collectWorkspacePanelRecord(child, out);
  }
}

function collectWorkspacePanelRecord(value: unknown, out: Set<WorkspacePanelId>): void {
  if (value === null || typeof value !== 'object') {
    collectWorkspacePanelIds(value, out);
    return;
  }

  for (const [panelId, panel] of Object.entries(value)) {
    if (isWorkspacePanelId(panelId)) out.add(panelId);
    collectWorkspacePanelIds(panel, out);
  }
}

export function openWorkspacePanel(
  api: DockviewApi,
  panelId: WorkspacePanelId,
  options: {
    mode?: AppMode;
    title?: string;
    layoutClass?: ResponsiveLayoutClass;
  } = {},
) {
  const existing = api.getPanel(panelId);
  if (existing) {
    if (options.title) existing.api.setTitle(options.title);
    existing.focus();
    return existing;
  }

  const def = getWorkspacePanelDef(panelId);
  if (!isWorkspacePanelAvailable(def, options.mode)) return undefined;
  const title = options.title ?? t(def.defaultTitleKey);

  if ((options.layoutClass ?? 'regular') === 'compact') {
    return openCompactWorkspacePanel(api, def, title);
  }

  const preferredDock = getPreferredDock(api, def);
  const referencePanel = preferredDock?.referencePanel ?? getReferencePanel(api, panelId);
  const direction: WorkspaceDockDirection | undefined =
    preferredDock?.direction ?? (referencePanel ? getPanelDirection(def) : undefined);
  const position = referencePanel && direction ? { referencePanel, direction } : undefined;

  return api.addPanel({
    id: def.id,
    component: def.component,
    title,
    position,
    ...getInitialSizeOptions(def.defaultSize, direction),
  });
}

function openCompactWorkspacePanel(api: DockviewApi, def: WorkspacePanelDef, title: string) {
  const bottomPanels = getWorkspacePanelDefs().filter(
    (candidate) => candidate.zone !== 'editor' && candidate.id !== def.id,
  );
  const bottomReference = bottomPanels
    .map((candidate) => api.getPanel(candidate.id))
    .find((panel) => panel !== undefined);

  if (def.zone === 'editor') {
    return api.addPanel({
      id: def.id,
      component: def.component,
      title,
      ...(bottomReference
        ? { position: { referencePanel: bottomReference, direction: 'above' as const } }
        : {}),
    });
  }

  if (bottomReference) {
    return api.addPanel({
      id: def.id,
      component: def.component,
      title,
      position: { referencePanel: bottomReference, direction: 'within' },
    });
  }

  const editorDef = getWorkspacePanelDefs().find((candidate) => candidate.zone === 'editor');
  const mapPanel = editorDef ? api.getPanel(editorDef.id) : undefined;
  if (!mapPanel) {
    return api.addPanel({
      id: def.id,
      component: def.component,
      title,
    });
  }

  return api.addPanel({
    id: def.id,
    component: def.component,
    title,
    position: { referencePanel: mapPanel, direction: 'below' },
    initialHeight: Math.round(getViewportSize().height * COMPACT_BOTTOM_HEIGHT_RATIO),
  });
}

export function closeWorkspacePanel(api: DockviewApi, panelId: WorkspacePanelId): boolean {
  const panel = api.getPanel(panelId);
  if (!panel) return false;
  api.removePanel(panel);
  return true;
}

/**
 * Re-apply localized titles to every open workspace panel. Saved layouts
 * persist titles in their serialized form, so titles must be refreshed when
 * the locale changes or the active sidebar tab switches.
 */
export function syncWorkspacePanelTitles(api: DockviewApi, activeSidebarTab?: SidebarViewId) {
  for (const def of getWorkspacePanelDefs()) {
    api.getPanel(def.id)?.api.setTitle(t(def.defaultTitleKey));
  }
  if (activeSidebarTab) {
    const sidebar = api.getPanel('sidebar');
    if (!sidebar) return;
    const view = getSidebarViewDef(activeSidebarTab);
    sidebar.api.setTitle(view ? t(view.labelKey) : t('workspace.panel.sidebar'));
  }
}

function getReferencePanel(api: DockviewApi, panelId: WorkspacePanelId) {
  const def = getWorkspacePanelDef(panelId);
  if (def.zone === 'editor') return api.activePanel;
  for (const candidate of getWorkspacePanelDefs()) {
    if (candidate.id === panelId) continue;
    const panel = api.getPanel(candidate.id);
    if (panel) return panel;
  }
  return undefined;
}

function getPreferredDock(api: DockviewApi, panel: WorkspacePanelDef) {
  if (!panel.preferredDock) return undefined;
  const referencePanel = api.getPanel(panel.preferredDock.referencePanel);
  if (!referencePanel) return undefined;
  return { referencePanel, direction: panel.preferredDock.direction };
}

function getPanelDirection(panel: WorkspacePanelDef): WorkspaceDockDirection {
  if (panel.zone === 'primarySidebar') return 'left';
  if (panel.zone === 'bottomPanel') return 'below';
  return 'right';
}

function getInitialSizeOptions(
  size: { width?: number; height?: number } | undefined,
  direction?: WorkspaceDockDirection,
) {
  if (!size || direction === 'within') return {};
  if (direction === 'above' || direction === 'below') {
    return size.height !== undefined ? { initialHeight: size.height } : {};
  }
  return size.width !== undefined ? { initialWidth: size.width } : {};
}
