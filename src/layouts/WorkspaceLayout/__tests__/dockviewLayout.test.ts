import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { registerBuiltinWorkspaceContributions } from '@/features/editor/components/workspaceContributions';
import {
  clearAllSavedLayouts,
  clearSavedLayout,
  closeWorkspacePanel,
  createDefaultLayout,
  loadLayout,
  openWorkspacePanel,
  saveLayout,
} from '../dockviewLayout';
import type { AppMode } from '@/stores/uiStore';

const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
    }),
  };
})();

Object.defineProperty(globalThis, 'localStorage', {
  value: localStorageMock,
  writable: true,
});

beforeEach(() => {
  registerBuiltinWorkspaceContributions();
  localStorageMock.clear();
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('dockviewLayout storage cleanup', () => {
  it('clears the saved layout for one app mode', () => {
    clearSavedLayout('drawing');

    expect(localStorageMock.removeItem).toHaveBeenCalledWith('apollo-map-studio:layout:drawing');
  });

  it('clears the compact layout key separately from the regular key', () => {
    clearSavedLayout('scene', 'compact');

    expect(localStorageMock.removeItem).toHaveBeenCalledWith(
      'apollo-map-studio:layout:scene:compact',
    );
    expect(localStorageMock.removeItem).not.toHaveBeenCalledWith('apollo-map-studio:layout:scene');
  });

  it('clears every layout key for both layout classes', () => {
    clearAllSavedLayouts();

    expect(localStorageMock.removeItem).toHaveBeenCalledWith('apollo-map-studio:layout:drawing');
    expect(localStorageMock.removeItem).toHaveBeenCalledWith('apollo-map-studio:layout:scene');
    expect(localStorageMock.removeItem).toHaveBeenCalledWith(
      'apollo-map-studio:layout:drawing:compact',
    );
    expect(localStorageMock.removeItem).toHaveBeenCalledWith(
      'apollo-map-studio:layout:scene:compact',
    );
  });
});

interface AddPanelOptions {
  id: string;
  component: string;
  title: string;
  initialWidth?: number;
  initialHeight?: number;
  position?: {
    referencePanel: FakePanel;
    direction: string;
  };
}

class FakePanel {
  focus = vi.fn();
  api = {
    setTitle: vi.fn((title: string) => {
      this.title = title;
    }),
  };

  constructor(
    public readonly id: string,
    public readonly component: string,
    public title: string,
    public readonly position?: AddPanelOptions['position'],
  ) {}
}

class FakeDockviewApi {
  panels = new Map<string, FakePanel>();
  addCalls: AddPanelOptions[] = [];
  removeCalls: FakePanel[] = [];
  activePanel: FakePanel | undefined;
  toJSON = vi.fn(() => ({ grid: { root: 'layout' } }));
  fromJSON = vi.fn((layout: { panelIds?: string[] }) => {
    for (const id of layout.panelIds ?? []) {
      this.addPanel({ id, component: id, title: id });
    }
  });
  clear = vi.fn(() => {
    this.panels.clear();
  });

  addPanel(options: AddPanelOptions): FakePanel {
    this.addCalls.push(options);
    const panel = new FakePanel(options.id, options.component, options.title, options.position);
    this.panels.set(options.id, panel);
    this.activePanel = panel;
    return panel;
  }

  getPanel(id: string): FakePanel | undefined {
    return this.panels.get(id);
  }

  removePanel(panel: FakePanel): void {
    this.removeCalls.push(panel);
    this.panels.delete(panel.id);
  }
}

function api(): FakeDockviewApi {
  return new FakeDockviewApi();
}

describe('dockviewLayout persistence', () => {
  it('saves a serialized layout under the app-mode-specific key', () => {
    const dockview = api();

    saveLayout(dockview as never, 'scene');

    expect(localStorageMock.setItem).toHaveBeenCalledWith(
      'apollo-map-studio:layout:scene',
      JSON.stringify({ grid: { root: 'layout' } }),
    );
  });

  it('loads a valid saved layout and clears corrupted JSON', () => {
    const dockview = api();
    localStorageMock.setItem(
      'apollo-map-studio:layout:drawing',
      JSON.stringify({ panelIds: ['map'] }),
    );

    expect(loadLayout(dockview as never, 'drawing')).toBe(true);
    expect(dockview.fromJSON).toHaveBeenCalledWith({ panelIds: ['map'] });

    localStorageMock.setItem('apollo-map-studio:layout:drawing', '{bad json');
    expect(loadLayout(dockview as never, 'drawing')).toBe(false);
    expect(localStorageMock.removeItem).toHaveBeenCalledWith('apollo-map-studio:layout:drawing');
    expect(dockview.clear).toHaveBeenCalled();
    expect(dockview.panels.size).toBe(0);
  });

  it('clears saved layouts that restore without the editor panel', () => {
    const dockview = api();
    localStorageMock.setItem(
      'apollo-map-studio:layout:drawing',
      JSON.stringify({ panelIds: ['sidebar', 'inspector'] }),
    );

    expect(loadLayout(dockview as never, 'drawing')).toBe(false);
    expect(localStorageMock.removeItem).toHaveBeenCalledWith('apollo-map-studio:layout:drawing');
    expect(dockview.clear).toHaveBeenCalled();
    expect(dockview.panels.size).toBe(0);
  });

  it('clears saved layouts that restore panels unavailable in the current mode', () => {
    const dockview = api();
    localStorageMock.setItem(
      'apollo-map-studio:layout:drawing',
      JSON.stringify({ panelIds: ['map', 'timeline'] }),
    );

    expect(loadLayout(dockview as never, 'drawing')).toBe(false);
    expect(localStorageMock.removeItem).toHaveBeenCalledWith('apollo-map-studio:layout:drawing');
  });

  it('clears real Dockview layouts whose panel record or views reference mode-unavailable panels', () => {
    const dockview = api();
    const layout = {
      panels: {
        map: { contentComponent: 'map' },
        timeline: { contentComponent: 'timeline' },
      },
      grid: {
        root: {
          type: 'branch',
          data: [
            {
              type: 'leaf',
              views: ['map', 'timeline'],
              activeView: 'map',
            },
          ],
        },
      },
    };
    localStorageMock.setItem('apollo-map-studio:layout:drawing', JSON.stringify(layout));

    expect(loadLayout(dockview as never, 'drawing')).toBe(false);
    expect(dockview.fromJSON).not.toHaveBeenCalled();
    expect(localStorageMock.removeItem).toHaveBeenCalledWith('apollo-map-studio:layout:drawing');
  });

  it('returns false when no layout is saved', () => {
    expect(loadLayout(api() as never, 'drawing')).toBe(false);
  });

  it('ignores localStorage write failures when saving a layout', () => {
    const dockview = api();
    localStorageMock.setItem.mockImplementationOnce(() => {
      throw new Error('quota exceeded');
    });

    expect(() => saveLayout(dockview as never, 'drawing')).not.toThrow();
  });

  it('stores compact layouts under a separate key without clobbering the regular layout', () => {
    const dockview = api();

    saveLayout(dockview as never, 'drawing', 'compact');

    expect(localStorageMock.setItem).toHaveBeenCalledWith(
      'apollo-map-studio:layout:drawing:compact',
      JSON.stringify({ grid: { root: 'layout' } }),
    );
    expect(localStorageMock.setItem).not.toHaveBeenCalledWith(
      'apollo-map-studio:layout:drawing',
      expect.anything(),
    );
  });

  it('loads compact layouts from the compact key and leaves the regular layout untouched', () => {
    const dockview = api();
    localStorageMock.setItem(
      'apollo-map-studio:layout:drawing',
      JSON.stringify({ panelIds: ['map'] }),
    );

    expect(loadLayout(dockview as never, 'drawing', 'compact')).toBe(false);
    expect(dockview.fromJSON).not.toHaveBeenCalled();
    expect(localStorageMock.getItem).toHaveBeenCalledWith(
      'apollo-map-studio:layout:drawing:compact',
    );
    expect(localStorageMock.removeItem).not.toHaveBeenCalledWith(
      'apollo-map-studio:layout:drawing',
    );

    localStorageMock.setItem(
      'apollo-map-studio:layout:drawing:compact',
      JSON.stringify({ panelIds: ['map', 'sidebar'] }),
    );

    expect(loadLayout(dockview as never, 'drawing', 'compact')).toBe(true);
    expect(dockview.fromJSON).toHaveBeenCalledWith({ panelIds: ['map', 'sidebar'] });
  });
});

describe('dockviewLayout default panels', () => {
  it.each([
    ['drawing', ['map', 'sidebar', 'inspector']],
    ['scene', ['map', 'sidebar', 'inspector', 'timeline']],
  ] satisfies Array<[AppMode, string[]]>)(
    'creates default %s panels in registry order without hidden panels',
    (mode, expectedPanelIds) => {
      const dockview = api();

      createDefaultLayout(dockview as never, mode);

      expect(dockview.addCalls.map((call) => call.id)).toEqual(expectedPanelIds);
      expect(dockview.getPanel('toolbox')).toBeUndefined();
      expect(dockview.addCalls[0]!.position).toBeUndefined();
      expect(dockview.addCalls[1]).toMatchObject({
        id: 'sidebar',
        position: { direction: 'left' },
        initialWidth: 240,
      });
      expect(dockview.addCalls[2]).toMatchObject({
        id: 'inspector',
        position: { direction: 'right' },
        initialWidth: 280,
      });
      if (mode === 'scene') {
        expect(dockview.addCalls.at(-1)).toMatchObject({
          id: 'timeline',
          position: { direction: 'below' },
          initialHeight: 180,
        });
      }
    },
  );
});

describe('dockviewLayout compact defaults', () => {
  it('stacks the map over a tabbed bottom group for drawing mode', () => {
    vi.stubGlobal('window', { innerWidth: 600, innerHeight: 900 });
    const dockview = api();

    createDefaultLayout(dockview as never, 'drawing', 'compact');

    expect(dockview.addCalls.map((call) => call.id)).toEqual([
      'map',
      'sidebar',
      'inspector',
      'toolbox',
    ]);
    const mapCall = dockview.addCalls[0]!;
    const sidebarCall = dockview.addCalls[1]!;
    const sidebarPanel = dockview.getPanel('sidebar')!;
    expect(mapCall.position).toBeUndefined();
    expect(mapCall.initialHeight).toBe(540);
    expect(sidebarCall).toMatchObject({
      id: 'sidebar',
      position: { referencePanel: dockview.getPanel('map'), direction: 'below' },
      initialHeight: 360,
    });
    expect(dockview.addCalls[2]).toMatchObject({
      id: 'inspector',
      position: { referencePanel: sidebarPanel, direction: 'within' },
    });
    expect(dockview.addCalls[2]!.initialWidth).toBeUndefined();
    expect(dockview.addCalls[2]!.initialHeight).toBeUndefined();
    expect(dockview.addCalls[3]).toMatchObject({
      id: 'toolbox',
      position: { referencePanel: sidebarPanel, direction: 'within' },
    });
    expect(sidebarPanel.focus).toHaveBeenCalled();
  });

  it('adds the timeline tab to the compact bottom group in scene mode', () => {
    vi.stubGlobal('window', { innerWidth: 500, innerHeight: 800 });
    const dockview = api();

    createDefaultLayout(dockview as never, 'scene', 'compact');

    expect(dockview.addCalls.map((call) => call.id)).toEqual([
      'map',
      'sidebar',
      'inspector',
      'toolbox',
      'timeline',
    ]);
    expect(dockview.addCalls.at(-1)).toMatchObject({
      id: 'timeline',
      position: { referencePanel: dockview.getPanel('sidebar'), direction: 'within' },
    });
  });

  it('adapts regular default panel sizes to the viewport while preserving >=1280 sizes', () => {
    vi.stubGlobal('window', { innerWidth: 900, innerHeight: 800 });
    const narrow = api();

    createDefaultLayout(narrow as never, 'scene', 'regular');

    expect(narrow.addCalls.find((call) => call.id === 'sidebar')?.initialWidth).toBe(180);
    expect(narrow.addCalls.find((call) => call.id === 'inspector')?.initialWidth).toBe(220);
    expect(narrow.addCalls.find((call) => call.id === 'timeline')?.initialHeight).toBe(176);

    vi.stubGlobal('window', { innerWidth: 1280, innerHeight: 900 });
    const wide = api();

    createDefaultLayout(wide as never, 'scene', 'regular');

    expect(wide.addCalls.find((call) => call.id === 'sidebar')?.initialWidth).toBe(240);
    expect(wide.addCalls.find((call) => call.id === 'inspector')?.initialWidth).toBe(280);
    expect(wide.addCalls.find((call) => call.id === 'timeline')?.initialHeight).toBe(180);
  });
});

describe('dockviewLayout open/close helpers', () => {
  it('focuses and retitles an existing panel instead of adding a duplicate', () => {
    const dockview = api();
    const existing = dockview.addPanel({
      id: 'sidebar',
      component: 'sidebar-panel',
      title: 'Outline',
    });

    const opened = openWorkspacePanel(dockview as never, 'sidebar', {
      title: 'Search',
      mode: 'drawing',
    });

    expect(opened).toBe(existing);
    expect(existing.api.setTitle).toHaveBeenCalledWith('Search');
    expect(existing.focus).toHaveBeenCalledTimes(1);
    expect(dockview.addCalls).toHaveLength(1);
  });

  it('adds a new panel relative to an existing workspace panel', () => {
    const dockview = api();
    const editor = dockview.addPanel({
      id: 'map',
      component: 'map',
      title: 'Map',
    });

    const opened = openWorkspacePanel(dockview as never, 'inspector', { mode: 'drawing' });

    expect(opened?.id).toBe('inspector');
    expect(dockview.addCalls.at(-1)).toMatchObject({
      id: 'inspector',
      component: 'inspector',
      title: 'Inspector',
      position: {
        referencePanel: editor,
        direction: 'right',
      },
      initialWidth: 280,
    });
    expect(opened?.id).toBe('inspector');
  });

  it('docks the toolbox below the inspector with a bounded height', () => {
    const dockview = api();
    dockview.addPanel({ id: 'map', component: 'map', title: 'Map' });
    const inspector = dockview.addPanel({
      id: 'inspector',
      component: 'inspector',
      title: 'Inspector',
    });

    const opened = openWorkspacePanel(dockview as never, 'toolbox', { mode: 'drawing' });

    expect(opened?.id).toBe('toolbox');
    expect(dockview.addCalls.at(-1)).toMatchObject({
      id: 'toolbox',
      position: {
        referencePanel: inspector,
        direction: 'below',
      },
      initialHeight: 280,
    });
    expect(opened?.id).toBe('toolbox');
  });

  it('falls back to the right column when the toolbox preferred dock target is closed', () => {
    const dockview = api();
    const editor = dockview.addPanel({ id: 'map', component: 'map', title: 'Map' });

    const opened = openWorkspacePanel(dockview as never, 'toolbox', { mode: 'drawing' });

    expect(opened?.id).toBe('toolbox');
    expect(dockview.addCalls.at(-1)).toMatchObject({
      id: 'toolbox',
      position: {
        referencePanel: editor,
        direction: 'right',
      },
      initialWidth: 280,
    });
    expect(opened?.id).toBe('toolbox');
  });

  it('does not open panels unavailable in the current mode', () => {
    const dockview = api();

    expect(openWorkspacePanel(dockview as never, 'timeline', { mode: 'drawing' })).toBeUndefined();
    expect(dockview.addCalls).toHaveLength(0);
  });

  it('uses the active panel as reference when opening an editor-zone panel', () => {
    const dockview = api();
    const active = dockview.addPanel({
      id: 'sidebar',
      component: 'sidebar-panel',
      title: 'Outline',
    });

    openWorkspacePanel(dockview as never, 'map', { mode: 'drawing' });

    expect(dockview.addCalls.at(-1)!.position).toEqual({
      referencePanel: active,
      direction: 'right',
    });
  });

  it('opens a panel without a position when no reference panel exists', () => {
    const dockview = api();

    const opened = openWorkspacePanel(dockview as never, 'sidebar', { mode: 'drawing' });

    expect(opened?.id).toBe('sidebar');
    expect(dockview.addCalls.at(-1)).toMatchObject({
      id: 'sidebar',
      component: 'sidebar',
      title: 'Map Properties',
    });
    expect(dockview.addCalls.at(-1)!.position).toBeUndefined();
  });

  it('closes existing panels and reports whether a panel was removed', () => {
    const dockview = api();
    const panel = dockview.addPanel({
      id: 'toolbox',
      component: 'toolbox-panel',
      title: 'Toolbox',
    });

    expect(closeWorkspacePanel(dockview as never, 'toolbox')).toBe(true);
    expect(dockview.removeCalls).toEqual([panel]);
    expect(closeWorkspacePanel(dockview as never, 'toolbox')).toBe(false);
  });

  it('opens compact panels as tabs in the existing bottom group', () => {
    vi.stubGlobal('window', { innerWidth: 600, innerHeight: 900 });
    const dockview = api();
    dockview.addPanel({ id: 'map', component: 'map', title: 'Map' });
    const sidebar = dockview.addPanel({
      id: 'sidebar',
      component: 'sidebar',
      title: 'Map Properties',
    });

    const opened = openWorkspacePanel(dockview as never, 'inspector', {
      mode: 'drawing',
      layoutClass: 'compact',
    });

    expect(opened?.id).toBe('inspector');
    expect(dockview.addCalls.at(-1)).toMatchObject({
      id: 'inspector',
      position: { referencePanel: sidebar, direction: 'within' },
    });
    expect(dockview.addCalls.at(-1)!.initialWidth).toBeUndefined();
  });

  it('opens compact panels below the map when no bottom group exists yet', () => {
    vi.stubGlobal('window', { innerWidth: 600, innerHeight: 900 });
    const dockview = api();
    const map = dockview.addPanel({ id: 'map', component: 'map', title: 'Map' });

    const opened = openWorkspacePanel(dockview as never, 'sidebar', {
      mode: 'drawing',
      layoutClass: 'compact',
    });

    expect(opened?.id).toBe('sidebar');
    expect(dockview.addCalls.at(-1)).toMatchObject({
      id: 'sidebar',
      position: { referencePanel: map, direction: 'below' },
      initialHeight: 360,
    });
  });

  it('focuses an existing compact panel without adding a tab', () => {
    const dockview = api();
    const existing = dockview.addPanel({
      id: 'sidebar',
      component: 'sidebar',
      title: 'Map Properties',
    });

    const opened = openWorkspacePanel(dockview as never, 'sidebar', {
      mode: 'drawing',
      layoutClass: 'compact',
    });

    expect(opened).toBe(existing);
    expect(existing.focus).toHaveBeenCalledTimes(1);
    expect(dockview.addCalls).toHaveLength(1);
  });
});
