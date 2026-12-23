import type { DrawTool } from '@/core/fsm/editorMachine';
import type { WorkspaceMode } from '@/core/workspaceViews';
import {
  getWorkspaceRegistryRevision,
  getWorkspaceViewByActionId,
  isWorkspaceViewActionId,
} from '@/core/workspaceViews';
import { getActionDefs } from './definitions';
import type { ActionDef, KeyBinding, ToolStripSlot } from './types';

export type KeyBindingEvent = Pick<
  KeyboardEvent,
  'key' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'
>;

interface DerivedActionsCache {
  revision: number;
  actionMap: Map<ActionDef['id'], ActionDef>;
  menuNames: string[];
  menuActions: Map<string, ActionDef[]>;
  menuActionsByMode: Map<string, ActionDef[]>;
  commandPaletteActions: ActionDef[];
  commandPaletteActionsByMode: Map<WorkspaceMode, ActionDef[]>;
  keyBindingActions: ActionDef[];
  toolActions: Map<DrawTool, ActionDef>;
  toolStripActions: Map<ToolStripSlot, ActionDef[]>;
}

let derivedCache: DerivedActionsCache | null = null;

function buildDerivedCache(revision: number): DerivedActionsCache {
  const defs = getActionDefs();
  const menus = new Set<string>();
  const toolActions = new Map<DrawTool, ActionDef>();
  for (const action of defs) {
    if (action.menu) menus.add(action.menu);
    if (action.drawTool && !toolActions.has(action.drawTool)) {
      toolActions.set(action.drawTool, action);
    }
  }
  return {
    revision,
    actionMap: new Map(defs.map((a) => [a.id, a] as const)),
    menuNames: Array.from(menus),
    menuActions: new Map(),
    menuActionsByMode: new Map(),
    commandPaletteActions: defs.filter((a) => a.inCommandPalette),
    commandPaletteActionsByMode: new Map(),
    keyBindingActions: defs.filter((a) => a.keybinding),
    toolActions,
    toolStripActions: new Map(),
  };
}

function getDerivedCache(): DerivedActionsCache {
  const revision = getWorkspaceRegistryRevision();
  if (derivedCache?.revision === revision) return derivedCache;
  derivedCache = buildDerivedCache(revision);
  return derivedCache;
}

export function getActionMap(): Map<ActionDef['id'], ActionDef> {
  return getDerivedCache().actionMap;
}

export function getMenuActions(menu: string): ActionDef[] {
  const cache = getDerivedCache();
  const cached = cache.menuActions.get(menu);
  if (cached) return cached;
  const actions = getActionDefs()
    .filter((a) => a.menu === menu)
    .sort((a, b) => (a.menuOrder ?? 99) - (b.menuOrder ?? 99));
  cache.menuActions.set(menu, actions);
  return actions;
}

export function getMenuActionsForMode(menu: string, mode: WorkspaceMode): ActionDef[] {
  const cache = getDerivedCache();
  const key = `${menu}\0${mode}`;
  const cached = cache.menuActionsByMode.get(key);
  if (cached) return cached;
  const actions = getMenuActions(menu).filter((action) => isActionAvailableForMode(action, mode));
  cache.menuActionsByMode.set(key, actions);
  return actions;
}

export function getMenuNames(): string[] {
  return getDerivedCache().menuNames;
}

export function getCommandPaletteActions(): ActionDef[] {
  return getDerivedCache().commandPaletteActions;
}

export function getCommandPaletteActionsForMode(mode: WorkspaceMode): ActionDef[] {
  const cache = getDerivedCache();
  const cached = cache.commandPaletteActionsByMode.get(mode);
  if (cached) return cached;
  const actions = cache.commandPaletteActions.filter((action) =>
    isActionAvailableForMode(action, mode),
  );
  cache.commandPaletteActionsByMode.set(mode, actions);
  return actions;
}

export function getKeyBindingActions(): ActionDef[] {
  return getDerivedCache().keyBindingActions;
}

export function getToolAction(drawTool: DrawTool): ActionDef | undefined {
  return getDerivedCache().toolActions.get(drawTool);
}

export function getToolStripSlotActions(slot: ToolStripSlot): ActionDef[] {
  const cache = getDerivedCache();
  const cached = cache.toolStripActions.get(slot);
  if (cached) return cached;
  const actions = getActionDefs()
    .filter((a) => a.uiSlot === slot)
    .sort((a, b) => (a.uiOrder ?? 99) - (b.uiOrder ?? 99));
  cache.toolStripActions.set(slot, actions);
  return actions;
}

function isActionAvailableForMode(action: ActionDef, mode: WorkspaceMode): boolean {
  if (!isWorkspaceViewActionId(action.id)) return true;
  return Boolean(getWorkspaceViewByActionId(action.id, mode));
}

export function matchesKeybinding(e: KeyBindingEvent, kb: KeyBinding): boolean {
  if (e.key.toLowerCase() !== kb.key.toLowerCase()) return false;
  if (!!kb.ctrl !== (e.ctrlKey || e.metaKey)) return false;
  if (!!kb.shift !== e.shiftKey) return false;
  if (!!kb.alt !== e.altKey) return false;
  return true;
}

// ─── Platform-aware shortcut display ─────────────────────────────────
//
// Registry authors write the canonical Mac glyph form (⌘S, ⇧⌘Z, ⌥⌫…) once.
// At render time we map those glyphs to Ctrl+/Shift+/Alt+ on non-Mac. The
// keybinding matcher already treats ctrl+meta as the same modifier, so we
// only need to fix the *display*, not the dispatch path.

let cachedIsMac: boolean | null = null;

interface NavigatorUAData {
  platform?: string;
}

export function isMacPlatform(): boolean {
  if (cachedIsMac !== null) return cachedIsMac;
  if (typeof navigator === 'undefined') {
    cachedIsMac = false;
    return cachedIsMac;
  }
  const uaData = (navigator as Navigator & { userAgentData?: NavigatorUAData }).userAgentData;
  if (uaData?.platform) {
    cachedIsMac = /mac/i.test(uaData.platform);
    return cachedIsMac;
  }
  // navigator.platform is deprecated but still populated everywhere we ship.
  // userAgent fallback covers iPad masquerading as desktop Safari.
  const platform = navigator.platform ?? '';
  const ua = navigator.userAgent ?? '';
  cachedIsMac = /Mac|iPhone|iPad|iPod/.test(platform) || /Macintosh|iPhone|iPad|iPod/.test(ua);
  return cachedIsMac;
}

/** Test-only: reset the memoised platform check between tests. */
export function _resetIsMacCache(): void {
  cachedIsMac = null;
}

/**
 * Render a registry shortcut string for the current platform. Mac keeps the
 * compact glyph form (`⌘S`); other platforms get `Ctrl+S`-style spelling.
 * Non-modifier glyphs (`⌫` Backspace, `⏎` Return, etc.) pass through.
 */
export function formatShortcut(shortcut: string | undefined): string {
  if (!shortcut) return '';
  if (isMacPlatform()) return shortcut;
  // Order matters: split modifier prefix from the trailing key. The registry
  // always lists modifiers in canonical ⌃⌥⇧⌘ order, then the key glyph last.
  return shortcut
    .replace(/⌘/g, 'Ctrl+')
    .replace(/⌃/g, 'Ctrl+')
    .replace(/⇧/g, 'Shift+')
    .replace(/⌥/g, 'Alt+');
}
