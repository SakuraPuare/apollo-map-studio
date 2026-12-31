import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { registerBuiltinWorkspaceContributions } from '@/features/editor/components/workspaceContributions';
import {
  formatShortcut,
  getActionDefs,
  getActionMap,
  getMenuActions,
  getMenuActionsForMode,
  getCommandPaletteActions,
  getCommandPaletteActionsForMode,
  getKeyBindingActions,
  getKeyBindingActionsForMode,
  getMenuNames,
  getToolAction,
  getToolStripSlotActions,
  isMacPlatform,
  matchesKeybinding,
} from '../registry';
import { _resetIsMacCache } from '../registry/helpers';
import type { DrawTool } from '@/core/fsm/editorMachine';
import { getSidebarViewsByPlacement, getWorkspaceViewDefs } from '@/core/workspaceViews';
import type { ActionDef, KeyBindingEvent } from '../registry';

registerBuiltinWorkspaceContributions();

describe('Action Registry', () => {
  // ── Structural integrity ────────────────────────────────

  it('every action has a unique ID', () => {
    const ids = getActionDefs().map((a) => a.id);
    const unique = new Set(ids);
    expect(unique.size).toBe(ids.length);
  });

  it('every action has a non-empty label key', () => {
    for (const a of getActionDefs()) {
      expect(a.labelKey.length).toBeGreaterThan(0);
    }
  });

  it('every action has a valid category', () => {
    const validCategories = ['file', 'edit', 'view', 'tool', 'selection', 'help'];
    for (const a of getActionDefs()) {
      expect(validCategories).toContain(a.category);
    }
  });

  it('action map covers all definitions', () => {
    expect(getActionMap().size).toBe(getActionDefs().length);
  });

  it('selection ToolStrip slot exposes top-level mode actions', () => {
    expect(getToolStripSlotActions('selection').map((a) => a.id)).toEqual([
      'defaultMode',
      'connectLanes',
      'boundaryBrush',
    ]);
  });

  it('returns undefined for an unregistered draw tool lookup', () => {
    expect(getToolAction('missingDrawTool' as DrawTool)).toBeUndefined();
  });

  // ── Coverage checks ─────────────────────────────────────

  it('all tool actions define a drawTool', () => {
    const toolActions = getActionDefs().filter((a) => a.category === 'tool');
    for (const a of toolActions) {
      expect(a.drawTool, `${a.id} missing drawTool`).toBeDefined();
    }
  });

  it('all actions with shortcuts have keybindings defined', () => {
    const withShortcuts = getActionDefs().filter(
      (a) => a.shortcut && a.shortcut.length <= 3, // single-key shortcuts
    );
    for (const a of withShortcuts) {
      expect(a.keybinding, `${a.id} has shortcut "${a.shortcut}" but no keybinding`).toBeDefined();
    }
  });

  it('no duplicate keybindings within the same stage', () => {
    const kbActions = getKeyBindingActions();
    const seen = new Map<string, ActionDef>();

    for (const a of kbActions) {
      const kb = a.keybinding!;
      const key = `${kb.ctrl ? 'C' : ''}${kb.shift ? 'S' : ''}${kb.alt ? 'A' : ''}+${kb.key}`;
      const previous = seen.get(key);
      if (previous) {
        const previousModes = previous.modes ?? (['drawing', 'scene'] as const);
        const currentModes = a.modes ?? (['drawing', 'scene'] as const);
        const sharedMode = previousModes.some((mode) => currentModes.includes(mode));
        expect(sharedMode, `Duplicate keybinding "${key}": ${previous.id} and ${a.id}`).toBe(false);
      }
      seen.set(key, a);
    }
  });

  // ── Menu coverage ───────────────────────────────────────

  it('File menu has Apollo import/export and settings', () => {
    const fileActions = getMenuActions('file');
    const ids = fileActions.map((a) => a.id);
    expect(ids).toContain('importApollo');
    expect(ids).toContain('exportApolloBin');
    expect(ids).toContain('exportApolloText');
    expect(ids).toContain('exportApolloSimMap');
    expect(ids).toContain('exportApolloRoutingMap');
    expect(ids).toContain('settings');
  });

  it('Edit menu has undo, redo, copy, paste, and delete', () => {
    const editActions = getMenuActions('edit');
    const ids = editActions.map((a) => a.id);
    expect(ids).toContain('undo');
    expect(ids).toContain('redo');
    expect(ids).toContain('copySelection');
    expect(ids).toContain('pasteSelection');
    expect(ids).toContain('delete');
    expect(ids).toContain('boundaryBrush');
  });

  it('View menu has grid and snap toggles', () => {
    const viewActions = getMenuActions('view');
    const ids = viewActions.map((a) => a.id);
    expect(ids).toContain('toggleGrid');
    expect(ids).toContain('toggleSnap');
  });

  it('View menu exposes workspace panels', () => {
    const viewActions = getMenuActions('view');
    const ids = viewActions.map((a) => a.id);
    for (const view of getWorkspaceViewDefs()) {
      expect(ids).toContain(view.actionId);
    }
  });

  it('View menu filters mode-scoped workspace panels', () => {
    const drawingIds = getMenuActionsForMode('view', 'drawing').map((a) => a.id);
    const sceneIds = getMenuActionsForMode('view', 'scene').map((a) => a.id);
    expect(drawingIds).toContain('resetLayout');
    expect(sceneIds).toContain('resetLayout');
    expect(drawingIds).not.toContain('view:timeline');
    expect(drawingIds).not.toContain('view:scenarios');
    expect(sceneIds).toContain('view:timeline');
    expect(sceneIds).toContain('view:scenarios');
  });

  it('filters File menu actions by workflow stage', () => {
    expect(getMenuActionsForMode('file', 'drawing').map((a) => a.id)).toEqual([
      'importApollo',
      'newScenario',
      'openScenario',
      'switchMapProjection',
      'exportApolloBin',
      'exportApolloText',
      'exportApolloSimMap',
      'exportApolloRoutingMap',
      'settings',
    ]);
    expect(getMenuActionsForMode('file', 'scene').map((a) => a.id)).toEqual([
      'importApollo',
      'newScenario',
      'openScenario',
      'exportScenario',
      'switchMapProjection',
      'settings',
    ]);
  });

  it('collects menu names from actions that declare menus', () => {
    expect(getMenuNames()).toEqual(['file', 'edit', 'view', 'about']);
  });

  it('keeps the top-level menu action contracts stable by mode', () => {
    expect(getMenuActionsForMode('file', 'drawing').map((a) => a.id)).toEqual([
      'importApollo',
      'newScenario',
      'openScenario',
      'switchMapProjection',
      'exportApolloBin',
      'exportApolloText',
      'exportApolloSimMap',
      'exportApolloRoutingMap',
      'settings',
    ]);
    expect(getMenuActionsForMode('file', 'scene').map((a) => a.id)).toEqual([
      'importApollo',
      'newScenario',
      'openScenario',
      'exportScenario',
      'switchMapProjection',
      'settings',
    ]);
    expect(getMenuActionsForMode('edit', 'drawing').map((a) => a.id)).toEqual([
      'undo',
      'redo',
      'selectAll',
      'copySelection',
      'pasteSelection',
      'delete',
      'connectLanes',
      'boundaryBrush',
    ]);
    expect(getMenuActionsForMode('view', 'drawing').map((a) => a.id)).toEqual([
      'resetLayout',
      'view:mapEditor',
      'view:outline',
      'view:layers',
      'view:search',
      'view:inspector',
      'view:toolbox',
      'toggleGrid',
      'toggleSnap',
    ]);
    expect(getMenuActionsForMode('view', 'scene').map((a) => a.id)).toEqual([
      'resetLayout',
      'view:mapEditor',
      'view:layers',
      'view:search',
      'view:inspector',
      'view:timeline',
      'view:toolbox',
      'view:scenarios',
      'toggleGrid',
      'toggleSnap',
    ]);
    expect(getMenuActionsForMode('about', 'drawing').map((a) => a.id)).toEqual([
      'about',
      'openHelp',
    ]);
  });

  it('command palette filters mode-scoped workspace panels and file actions', () => {
    const drawingIds = getCommandPaletteActionsForMode('drawing').map((a) => a.id);
    const sceneIds = getCommandPaletteActionsForMode('scene').map((a) => a.id);
    expect(drawingIds).toContain('undo');
    expect(sceneIds).toContain('undo');
    expect(drawingIds).not.toContain('view:timeline');
    expect(drawingIds).not.toContain('view:scenarios');
    expect(sceneIds).toContain('view:timeline');
    expect(sceneIds).toContain('view:scenarios');
    expect(drawingIds).toEqual(expect.arrayContaining(['newScenario', 'openScenario']));
    expect(drawingIds).not.toContain('exportScenario');
    expect(drawingIds).toContain('exportApolloSimMap');
    expect(sceneIds).toEqual(
      expect.arrayContaining(['newScenario', 'openScenario', 'exportScenario']),
    );
    expect(sceneIds).not.toContain('exportApolloBin');
    expect(sceneIds).not.toContain('exportApolloSimMap');
  });

  it('binds scene playback and scene-tool shortcuts by stage', () => {
    const scene = getKeyBindingActionsForMode('scene');
    const sceneByKey = (key: string, shift = false) =>
      scene.find(
        (action) =>
          action.keybinding?.key === key &&
          Boolean(action.keybinding.shift) === shift &&
          !action.keybinding.ctrl &&
          !action.keybinding.alt,
      );
    expect(sceneByKey(' ')?.id).toBe('togglePlayback');
    expect(sceneByKey('ArrowLeft')?.id).toBe('playbackStepBack');
    expect(sceneByKey('ArrowRight')?.id).toBe('playbackStepForward');
    expect(sceneByKey('ArrowLeft', true)?.id).toBe('playbackStepBackFine');
    expect(sceneByKey('ArrowRight', true)?.id).toBe('playbackStepForwardFine');
    expect(sceneByKey('Home')?.id).toBe('playbackToStart');
    expect(sceneByKey('End')?.id).toBe('playbackToEnd');
    expect(sceneByKey('v')?.id).toBe('sceneTool:select');
    expect(sceneByKey('1')?.id).toBe('sceneTool:placeVehicle');
    expect(sceneByKey('5')?.id).toBe('sceneTool:placeTrafficLight');
    expect(sceneByKey('t')?.id).toBe('sceneTool:drawTrajectory');
    expect(sceneByKey('s')?.id).toBe('sceneTool:setEgoStart');
    expect(sceneByKey('e')?.id).toBe('sceneTool:setEgoEnd');
    expect(sceneByKey('w')?.id).toBe('sceneTool:addWaypoint');

    const drawing = getKeyBindingActionsForMode('drawing');
    expect(drawing.some((action) => action.id.startsWith('sceneTool:'))).toBe(false);
    expect(drawing.some((action) => action.id === 'togglePlayback')).toBe(false);
    expect(
      drawing.find((action) => action.keybinding?.key === 'v' && !action.keybinding.ctrl)?.id,
    ).toBe('boundaryBrush');
  });

  it('resolves ⌘S to the export action of the active stage', () => {
    const drawingCtrlS = getKeyBindingActionsForMode('drawing')
      .filter(
        (action) =>
          action.keybinding?.key.toLowerCase() === 's' &&
          action.keybinding.ctrl === true &&
          !action.keybinding.shift,
      )
      .map((action) => action.id);
    const sceneCtrlS = getKeyBindingActionsForMode('scene')
      .filter(
        (action) =>
          action.keybinding?.key.toLowerCase() === 's' &&
          action.keybinding.ctrl === true &&
          !action.keybinding.shift,
      )
      .map((action) => action.id);
    expect(drawingCtrlS).toEqual(['exportApolloBin']);
    expect(sceneCtrlS).toEqual(['exportScenario']);
  });

  it('resolves workspace actions after contributions are bootstrapped', () => {
    const actionIds = getActionDefs().map((a) => a.id);
    for (const view of getWorkspaceViewDefs()) {
      expect(actionIds).toContain(view.actionId);
    }
  });

  it('derives workspace view actions with stable View menu invariants', () => {
    const actionsById = getActionMap();

    for (const view of getWorkspaceViewDefs()) {
      const action = actionsById.get(view.actionId);

      expect(action, view.actionId).toBeDefined();
      expect(action).toMatchObject({
        id: view.actionId,
        labelKey: view.labelKey,
        category: 'view',
        inCommandPalette: true,
        menu: 'view',
        menuOrder: view.menuOrder,
        isToggle: true,
      });
      expect(action?.icon).toBe(view.icon);
    }
  });

  it('sidebar activity views are contributed by mode', () => {
    const drawingIds = getSidebarViewsByPlacement('top', 'drawing').map((view) => view.id);
    const sceneIds = getSidebarViewsByPlacement('top', 'scene').map((view) => view.id);
    expect(drawingIds).toEqual(['outline', 'layers', 'search']);
    expect(sceneIds).toEqual(['scenarios', 'layers', 'search']);
  });

  it('About menu has version information and help documentation', () => {
    const aboutActions = getMenuActions('about');
    const ids = aboutActions.map((a) => a.id);
    expect(ids).toContain('about');
    expect(ids).toContain('openHelp');
  });

  it('menu actions are sorted by menuOrder', () => {
    for (const menu of ['file', 'edit', 'view', 'about'] as const) {
      const actions = getMenuActions(menu);
      for (let i = 1; i < actions.length; i++) {
        const prev = actions[i - 1]!;
        const curr = actions[i]!;
        expect(
          (prev.menuOrder ?? 99) <= (curr.menuOrder ?? 99),
          `${menu} menu: ${prev.id} should come before ${curr.id}`,
        ).toBe(true);
      }
    }
  });

  // ── Command palette coverage ────────────────────────────

  it('command palette includes all tool actions', () => {
    const cpActions = getCommandPaletteActions();
    const cpIds = new Set(cpActions.map((a) => a.id));
    const toolActions = getActionDefs().filter((a) => a.category === 'tool');

    for (const t of toolActions) {
      expect(cpIds.has(t.id), `Tool "${t.id}" not in command palette`).toBe(true);
    }
  });

  it('command palette includes undo/redo/copy/paste/delete', () => {
    const cpIds = new Set(getCommandPaletteActions().map((a) => a.id));
    expect(cpIds.has('undo')).toBe(true);
    expect(cpIds.has('redo')).toBe(true);
    expect(cpIds.has('copySelection')).toBe(true);
    expect(cpIds.has('pasteSelection')).toBe(true);
    expect(cpIds.has('delete')).toBe(true);
  });

  it('command palette does not include itself', () => {
    const cpIds = new Set(getCommandPaletteActions().map((a) => a.id));
    expect(cpIds.has('commandPalette')).toBe(false);
  });

  it('command palette exposes every executable menu action for the active mode', () => {
    for (const mode of ['drawing', 'scene'] as const) {
      const commandIds = new Set(getCommandPaletteActionsForMode(mode).map((a) => a.id));
      for (const menu of getMenuNames()) {
        for (const action of getMenuActionsForMode(menu, mode)) {
          expect(commandIds.has(action.id), `${mode} command palette missing ${action.id}`).toBe(
            true,
          );
        }
      }
    }
  });

  it('declares global shortcut exceptions only for actions that may run from text editing targets', () => {
    const globalShortcutIds = getKeyBindingActions()
      .filter((action) => action.keybinding?.global)
      .map((action) => action.id);
    expect(globalShortcutIds).toEqual([
      'exportApolloBin',
      'exportApolloText',
      'exportScenario',
      'undo',
      'redo',
      'toggleGrid',
      'commandPalette',
    ]);

    for (const id of [
      'settings',
      'copySelection',
      'pasteSelection',
      'delete',
      'defaultMode',
      'connectLanes',
      'boundaryBrush',
      'tool:drawPolyline',
      'tool:drawBezier',
      'tool:drawArc',
      'tool:drawRotatedRect',
      'tool:drawPolygon',
    ] as const) {
      expect(getActionMap().get(id)?.keybinding?.global, id).not.toBe(true);
    }
  });

  // ── Keybinding matching ─────────────────────────────────

  function fakeEvent(opts: {
    key: string;
    ctrlKey?: boolean;
    metaKey?: boolean;
    shiftKey?: boolean;
    altKey?: boolean;
  }): KeyBindingEvent {
    return {
      key: opts.key,
      ctrlKey: opts.ctrlKey ?? false,
      metaKey: opts.metaKey ?? false,
      shiftKey: opts.shiftKey ?? false,
      altKey: opts.altKey ?? false,
    };
  }

  it('matchesKeybinding works for simple key', () => {
    expect(matchesKeybinding(fakeEvent({ key: 'v' }), { key: 'v' })).toBe(true);
    expect(matchesKeybinding(fakeEvent({ key: 'V' }), { key: 'v' })).toBe(true);
    expect(matchesKeybinding(fakeEvent({ key: 'v' }), { key: 'b' })).toBe(false);
    expect(matchesKeybinding(fakeEvent({ key: 'v', altKey: true }), { key: 'v' })).toBe(false);
  });

  it('matchesKeybinding works for ctrl+key', () => {
    expect(
      matchesKeybinding(fakeEvent({ key: 'z', ctrlKey: true }), { key: 'z', ctrl: true }),
    ).toBe(true);
    expect(
      matchesKeybinding(fakeEvent({ key: 'z', metaKey: true }), { key: 'z', ctrl: true }),
    ).toBe(true);
    expect(matchesKeybinding(fakeEvent({ key: 'z', ctrlKey: true }), { key: 'z' })).toBe(false);
  });

  it('matchesKeybinding works for ctrl+shift+key', () => {
    expect(
      matchesKeybinding(fakeEvent({ key: 'z', ctrlKey: true, shiftKey: true }), {
        key: 'z',
        ctrl: true,
        shift: true,
      }),
    ).toBe(true);
    expect(
      matchesKeybinding(fakeEvent({ key: 'z', ctrlKey: true, shiftKey: true }), {
        key: 'z',
        ctrl: true,
      }),
    ).toBe(false);
    expect(
      matchesKeybinding(fakeEvent({ key: 'z', ctrlKey: true, altKey: true }), {
        key: 'z',
        ctrl: true,
      }),
    ).toBe(false);
  });

  it('matchesKeybinding requires every declared modifier and rejects extras', () => {
    expect(matchesKeybinding(fakeEvent({ key: 'x', altKey: true }), { key: 'x', alt: true })).toBe(
      true,
    );
    expect(matchesKeybinding(fakeEvent({ key: 'x' }), { key: 'x', alt: true })).toBe(false);
    expect(matchesKeybinding(fakeEvent({ key: 'x' }), { key: 'x', shift: true })).toBe(false);
    expect(
      matchesKeybinding(fakeEvent({ key: 'x', ctrlKey: true, metaKey: true }), {
        key: 'x',
        ctrl: true,
      }),
    ).toBe(true);
  });

  // ── All draw tools are registered ───────────────────────

  it('all DrawTool types have a corresponding action', () => {
    // drawRect was unified into drawRotatedRect (legacy project only had the
    // rotatable rect tool); the axis-aligned FSM state still exists but is
    // no longer user-reachable via action registry.
    const drawTools: DrawTool[] = [
      'drawPolyline',
      'drawCatmullRom',
      'drawBezier',
      'drawArc',
      'drawRotatedRect',
      'drawPolygon',
    ];

    const actionsByDrawTool = new Map(
      getActionDefs()
        .filter((a) => a.drawTool)
        .map((a) => [a.drawTool, a]),
    );

    for (const tool of drawTools) {
      const action = actionsByDrawTool.get(tool);
      expect(action, `No action registered for DrawTool "${tool}"`).toBeDefined();
    }
  });

  // ── Platform-aware shortcut formatting ──────────────────

  describe('formatShortcut', () => {
    beforeEach(() => _resetIsMacCache());
    afterEach(() => {
      vi.unstubAllGlobals();
      _resetIsMacCache();
    });

    function stubPlatform(platform: string, ua = '', userAgentDataPlatform?: string) {
      vi.stubGlobal('navigator', {
        platform,
        userAgent: ua,
        userAgentData:
          userAgentDataPlatform === undefined ? undefined : { platform: userAgentDataPlatform },
      });
    }

    it('keeps Mac glyphs verbatim on macOS', () => {
      stubPlatform('MacIntel');
      expect(formatShortcut('⌘S')).toBe('⌘S');
      expect(formatShortcut('⇧⌘Z')).toBe('⇧⌘Z');
      expect(formatShortcut('⌘,')).toBe('⌘,');
    });

    it('rewrites Mac glyphs to Ctrl/Shift/Alt on Windows', () => {
      stubPlatform('Win32');
      expect(formatShortcut('⌘S')).toBe('Ctrl+S');
      expect(formatShortcut('⇧⌘Z')).toBe('Shift+Ctrl+Z');
      expect(formatShortcut('⌘,')).toBe('Ctrl+,');
    });

    it('rewrites Mac glyphs on Linux', () => {
      stubPlatform('Linux x86_64');
      expect(formatShortcut('⌘K')).toBe('Ctrl+K');
    });

    it('passes through non-modifier glyphs and bare letters', () => {
      stubPlatform('Win32');
      expect(formatShortcut('⌫')).toBe('⌫');
      expect(formatShortcut('H')).toBe('H');
    });

    it('handles undefined/empty input', () => {
      stubPlatform('Win32');
      expect(formatShortcut(undefined)).toBe('');
      expect(formatShortcut('')).toBe('');
    });

    it('uses navigator.userAgentData platform before legacy platform fields', () => {
      stubPlatform('Win32', 'Windows', 'macOS');
      expect(isMacPlatform()).toBe(true);
      expect(formatShortcut('⌘K')).toBe('⌘K');
    });

    it('detects Apple mobile and desktop Safari user agents from legacy fields', () => {
      stubPlatform('iPad', '');
      expect(isMacPlatform()).toBe(true);

      _resetIsMacCache();
      stubPlatform('Linux armv8l', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)');
      expect(formatShortcut('⌘S')).toBe('⌘S');
    });

    it('memoises the platform until the test reset hook clears it', () => {
      stubPlatform('Win32');
      expect(isMacPlatform()).toBe(false);

      stubPlatform('MacIntel');
      expect(isMacPlatform()).toBe(false);
      expect(formatShortcut('⌘S')).toBe('Ctrl+S');

      _resetIsMacCache();
      expect(isMacPlatform()).toBe(true);
      expect(formatShortcut('⌘S')).toBe('⌘S');
    });

    it('treats a missing navigator as non-Mac and caches that result', () => {
      vi.stubGlobal('navigator', undefined);
      expect(isMacPlatform()).toBe(false);

      stubPlatform('MacIntel');
      expect(formatShortcut('⌘S')).toBe('Ctrl+S');

      _resetIsMacCache();
      expect(formatShortcut('⌘S')).toBe('⌘S');
    });
  });

  // ── Toggle actions have isToggle flag ───────────────────

  it('toggle actions are marked with isToggle', () => {
    const toggleIds = ['toggleGrid', 'toggleSnap'] as const;
    for (const id of toggleIds) {
      const action = getActionMap().get(id);
      expect(action?.isToggle, `${id} should have isToggle=true`).toBe(true);
    }
  });
});
