import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { TranslationKey } from '@/i18n';

export type WorkspaceMode = 'drawing' | 'scene';
export type WorkspacePanelId = string;
type WorkspacePanelComponent = string;
type WorkbenchPanelZone = 'editor' | 'primarySidebar' | 'secondarySidebar' | 'bottomPanel';
type WorkspaceViewId = string;
export type SidebarViewId = string;
export type WorkspaceViewActionId = `view:${string}`;

interface WorkspaceContext {
  appMode: WorkspaceMode;
}

type WorkspaceWhenClause = (context: WorkspaceContext) => boolean;

export interface SidebarViewRenderProps {
  onSelect: (id: string | null) => void;
  selectedId: string | null;
  selectedIds?: string[];
  onSelectMany?: (ids: string[], primaryId: string | null) => void;
}

type SidebarViewRenderer = (props: SidebarViewRenderProps) => ReactNode;

export type WorkspaceDockDirection = 'left' | 'right' | 'above' | 'below' | 'within';

export interface WorkspacePanelDef {
  id: WorkspacePanelId;
  component: WorkspacePanelComponent;
  defaultTitleKey: TranslationKey;
  zone: WorkbenchPanelZone;
  order: number;
  defaultSize?: { width?: number; height?: number };
  /** Built into the fresh/default layout. Defaults to true; false hides it until opened. */
  defaultOpen?: boolean;
  /** Preferred dock target when the panel is opened; falls back to its zone placement. */
  preferredDock?: { referencePanel: WorkspacePanelId; direction: WorkspaceDockDirection };
  when?: WorkspaceWhenClause;
}

interface WorkspaceViewActionBase {
  id: WorkspaceViewId;
  actionId: WorkspaceViewActionId;
  labelKey: TranslationKey;
  icon: LucideIcon;
  menuOrder: number;
  when?: WorkspaceWhenClause;
}

export interface WorkspacePanelViewDef extends WorkspaceViewActionBase {
  kind: 'panel';
  panelId: WorkspacePanelId;
}

interface SidebarWorkspaceViewDef extends WorkspaceViewActionBase {
  kind: 'sidebar';
  panelId: 'sidebar';
  sidebarViewId: SidebarViewId;
}

export type WorkspaceViewDef = WorkspacePanelViewDef | SidebarWorkspaceViewDef;

interface SidebarViewActionDef {
  actionId: WorkspaceViewActionId;
  menuOrder: number;
}

export interface SidebarViewDef {
  id: SidebarViewId;
  labelKey: TranslationKey;
  icon: LucideIcon;
  placement: 'top' | 'bottom';
  order: number;
  kind: 'panel' | 'modal';
  render?: SidebarViewRenderer;
  action?: SidebarViewActionDef;
  when?: WorkspaceWhenClause;
}

const workspacePanels = new Map<WorkspacePanelId, WorkspacePanelDef>();
const workspacePanelViews = new Map<WorkspaceViewId, WorkspacePanelViewDef>();
const sidebarViews = new Map<SidebarViewId, SidebarViewDef>();

let registryRevision = 0;

interface RegistrySnapshot {
  panelDefs: WorkspacePanelDef[];
  panelDefsByMode: Map<WorkspaceMode | undefined, WorkspacePanelDef[]>;
  sidebarDefs: SidebarViewDef[];
  sidebarViewsByPlacement: Map<string, SidebarViewDef[]>;
  workspaceViewDefs: WorkspaceViewDef[];
  workspaceViewByActionId: Map<string, WorkspaceViewDef>;
  defaultSidebarViewIdByMode: Map<WorkspaceMode | undefined, SidebarViewId>;
}

let snapshot: RegistrySnapshot | null = null;

export function getWorkspaceRegistryRevision(): number {
  return registryRevision;
}

function invalidateRegistrySnapshot(): void {
  registryRevision += 1;
  snapshot = null;
}

function getRegistrySnapshot(): RegistrySnapshot {
  if (snapshot) return snapshot;
  const panelDefs = [...workspacePanels.values()].toSorted((a, b) => a.order - b.order);
  const sidebarDefs = [...sidebarViews.values()].toSorted((a, b) => a.order - b.order);
  const sidebarWorkspaceViews: SidebarWorkspaceViewDef[] = [];
  for (const view of sidebarDefs) {
    if (view.kind === 'panel' && view.action) {
      sidebarWorkspaceViews.push({
        id: view.id,
        actionId: view.action.actionId,
        labelKey: view.labelKey,
        icon: view.icon,
        menuOrder: view.action.menuOrder,
        kind: 'sidebar',
        panelId: 'sidebar',
        sidebarViewId: view.id,
        when: view.when,
      });
    }
  }
  const workspaceViewDefs = [...sidebarWorkspaceViews, ...workspacePanelViews.values()].toSorted(
    (a, b) => a.menuOrder - b.menuOrder,
  );
  const workspaceViewByActionId = new Map<string, WorkspaceViewDef>();
  for (const view of workspaceViewDefs) {
    workspaceViewByActionId.set(view.actionId, view);
  }
  snapshot = {
    panelDefs,
    panelDefsByMode: new Map(),
    sidebarDefs,
    sidebarViewsByPlacement: new Map(),
    workspaceViewDefs,
    workspaceViewByActionId,
    defaultSidebarViewIdByMode: new Map(),
  };
  return snapshot;
}

interface RegisterOptions {
  duplicate?: 'error' | 'ignore';
}

export function registerWorkspacePanel(
  panel: WorkspacePanelDef,
  options: RegisterOptions = {},
): void {
  if (workspacePanels.has(panel.id)) {
    if (options.duplicate === 'ignore') return;
    throw new Error(`Duplicate workspace panel: ${panel.id}`);
  }
  workspacePanels.set(panel.id, panel);
  invalidateRegistrySnapshot();
}

export function registerWorkspacePanelView(
  view: Omit<WorkspacePanelViewDef, 'kind'>,
  options: RegisterOptions = {},
): void {
  if (!workspacePanels.has(view.panelId)) {
    throw new Error(`Unknown workspace panel: ${view.panelId}`);
  }
  if (workspacePanelViews.has(view.id)) {
    if (options.duplicate === 'ignore') return;
    throw new Error(`Duplicate workspace panel view: ${view.id}`);
  }
  if (getRegistrySnapshot().workspaceViewByActionId.has(view.actionId)) {
    throw new Error(`Duplicate workspace view action: ${view.actionId}`);
  }
  workspacePanelViews.set(view.id, { ...view, kind: 'panel' });
  invalidateRegistrySnapshot();
}

export function registerSidebarView(view: SidebarViewDef, options: RegisterOptions = {}): void {
  if (sidebarViews.has(view.id)) {
    if (options.duplicate === 'ignore') return;
    throw new Error(`Duplicate sidebar view: ${view.id}`);
  }
  if (view.action && getRegistrySnapshot().workspaceViewByActionId.has(view.action.actionId)) {
    throw new Error(`Duplicate workspace view action: ${view.action.actionId}`);
  }
  sidebarViews.set(view.id, view);
  invalidateRegistrySnapshot();
}

export function getWorkspacePanelDefs(mode?: WorkspaceMode): WorkspacePanelDef[] {
  const snap = getRegistrySnapshot();
  const cached = snap.panelDefsByMode.get(mode);
  if (cached) return cached;
  const defs = snap.panelDefs.filter((panel) => isWorkspacePanelAvailable(panel, mode));
  snap.panelDefsByMode.set(mode, defs);
  return defs;
}

export function getWorkspaceViewDefs(): WorkspaceViewDef[] {
  return getRegistrySnapshot().workspaceViewDefs;
}

export function isWorkspaceViewActionId(actionId: string): actionId is WorkspaceViewActionId {
  return (
    actionId.startsWith('view:') && getRegistrySnapshot().workspaceViewByActionId.has(actionId)
  );
}

export function isWorkspacePanelId(id: string): id is WorkspacePanelId {
  return workspacePanels.has(id);
}

export function getWorkspacePanelDef(panelId: WorkspacePanelId): WorkspacePanelDef {
  const panel = workspacePanels.get(panelId);
  if (!panel) throw new Error(`Unknown workspace panel: ${panelId}`);
  return panel;
}

export function getWorkspaceViewByActionId(
  actionId: WorkspaceViewActionId,
  mode?: WorkspaceMode,
): WorkspaceViewDef | undefined {
  const view = getRegistrySnapshot().workspaceViewByActionId.get(actionId);
  if (!view || !isWorkspaceViewAvailable(view, mode)) return undefined;
  return view;
}

export function getSidebarViewDef(viewId: SidebarViewId): SidebarViewDef | undefined {
  return sidebarViews.get(viewId);
}

export function getDefaultSidebarViewId(mode?: WorkspaceMode): SidebarViewId {
  const snap = getRegistrySnapshot();
  const cached = snap.defaultSidebarViewIdByMode.get(mode);
  if (cached) return cached;
  const view = snap.sidebarDefs.find(
    (candidate) => candidate.kind === 'panel' && isSidebarViewAvailable(candidate, mode),
  );
  if (!view) throw new Error(`No sidebar panel view is available for mode: ${mode ?? 'any'}`);
  snap.defaultSidebarViewIdByMode.set(mode, view.id);
  return view.id;
}

export function getSidebarViewsByPlacement(
  placement: SidebarViewDef['placement'],
  mode?: WorkspaceMode,
): SidebarViewDef[] {
  const snap = getRegistrySnapshot();
  const key = `${placement}\0${mode ?? ''}`;
  const cached = snap.sidebarViewsByPlacement.get(key);
  if (cached) return cached;
  const views = snap.sidebarDefs.filter(
    (view) => view.placement === placement && isSidebarViewAvailable(view, mode),
  );
  snap.sidebarViewsByPlacement.set(key, views);
  return views;
}

export function isSidebarViewAvailable(
  view: SidebarViewDef | SidebarViewId,
  mode?: WorkspaceMode,
): boolean {
  const def = typeof view === 'string' ? getSidebarViewDef(view) : view;
  if (!def) return false;
  return isWhenClauseEnabled(def.when, mode);
}

function isWorkspaceViewAvailable(view: WorkspaceViewDef, mode?: WorkspaceMode): boolean {
  return isWhenClauseEnabled(view.when, mode);
}

export function isWorkspacePanelAvailable(
  panel: WorkspacePanelDef | WorkspacePanelId,
  mode?: WorkspaceMode,
): boolean {
  const def = typeof panel === 'string' ? workspacePanels.get(panel) : panel;
  if (!def) return false;
  return isWhenClauseEnabled(def.when, mode);
}

function isWhenClauseEnabled(
  when: WorkspaceWhenClause | undefined,
  mode: WorkspaceMode | undefined,
) {
  if (!when) return true;
  if (!mode) return true;
  return when({ appMode: mode });
}
