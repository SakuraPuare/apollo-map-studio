import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { registerBuiltinWorkspaceContributions } from '@/features/editor/components/workspaceContributions';
import type { DrawTool } from '@/core/fsm/editorMachine';
import type { MapElementType } from '@/core/elements';
import type { ActionId } from '@/core/actions/registry';
import {
  buildActionHandlers,
  createActionExecutor,
} from '@/features/editor/hooks/useActionDispatcher';
import { useApolloMapStore } from '@/stores/apolloMapStore';
import { useSceneToolStore } from '@/stores/sceneToolStore';
import { useScenarioStore } from '@/stores/scenarioStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useUIStore } from '@/stores/uiStore';
import { MenuBar } from '../MenuBar';
import { ToolStrip } from '../ToolStrip';
import { StatusBar } from '../StatusBar';

registerBuiltinWorkspaceContributions();

const initialUIState = useUIStore.getState();
const initialSettingsState = useSettingsStore.getState();
const initialSceneToolState = useSceneToolStore.getState();

function mockClientStoreSnapshot() {
  vi.spyOn(React, 'useSyncExternalStore').mockImplementation(((
    _subscribe: unknown,
    getSnapshot: () => unknown,
  ) => getSnapshot()) as typeof React.useSyncExternalStore);
}

function render(node: React.ReactElement) {
  return renderToStaticMarkup(node);
}

function actorStub() {
  return {
    send: vi.fn(),
    getSnapshot: vi.fn(() => ({
      value: 'idle',
      context: { activeElement: null, selectedEntityId: null },
    })),
  };
}

function renderToolStrip({
  currentTool = 'idle',
  currentElement = null,
  onExecuteAction = vi.fn(),
  getToggleState = () => false,
  onOpenCommandPalette = vi.fn(),
}: {
  currentTool?: string;
  currentElement?: MapElementType | null;
  onExecuteAction?: (actionId: ActionId) => void;
  getToggleState?: (actionId: ActionId) => boolean;
  onOpenCommandPalette?: () => void;
} = {}) {
  return render(
    <ToolStrip
      currentTool={currentTool}
      currentElement={currentElement}
      onSelectTool={vi.fn<(tool: DrawTool, element?: MapElementType) => void>()}
      onOpenCommandPalette={onOpenCommandPalette}
      onExecuteAction={onExecuteAction}
      getToggleState={getToggleState}
    />,
  );
}

function buttonPattern(label: string, pressed?: boolean): RegExp {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pressedLookahead =
    pressed === undefined ? '' : `(?=[^>]*\\baria-pressed="${String(pressed)}")`;
  return new RegExp(`<button\\b(?=[^>]*\\baria-label="${escaped}")${pressedLookahead}[^>]*>`);
}

function statusTogglePattern(label: string, enabled: boolean): RegExp {
  return new RegExp(
    `<div\\b(?=[^>]*\\baria-label="${label} ${enabled ? 'enabled' : 'disabled'}")` +
      `(?=[^>]*\\bdata-testid="status-toggle-${label.toLowerCase()}")` +
      `(?=[^>]*\\bdata-enabled="${String(enabled)}")[^>]*>`,
  );
}

function statusFieldPattern(testId: string, text: string): RegExp {
  const escapedTestId = testId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedText = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(
    `<span\\b(?=[^>]*\\bdata-testid="${escapedTestId}")[^>]*>\\s*${escapedText}\\s*</span>`,
  );
}

beforeEach(() => {
  useSettingsStore.setState(initialSettingsState, true);
  useUIStore.setState(initialUIState, true);
  useSceneToolStore.setState(initialSceneToolState, true);
  useApolloMapStore.setState({ header: null, bounds: null, info: null, lastError: null });
  useScenarioStore.setState({ current: null });
  mockClientStoreSnapshot();
});

afterEach(() => {
  vi.restoreAllMocks();
  useApolloMapStore.setState({ header: null, bounds: null, info: null, lastError: null });
  useSceneToolStore.setState(initialSceneToolState, true);
  useUIStore.setState(initialUIState, true);
  useSettingsStore.setState(initialSettingsState, true);
  useScenarioStore.setState({ current: null });
});

describe('toolbar/status SSR interaction coverage', () => {
  it('keeps MenuBar, ToolStrip, and StatusBar in sync when the app mode changes', () => {
    useUIStore.setState({ appMode: 'drawing' });

    const drawingMenu = render(<MenuBar onExecute={vi.fn()} getToggleState={() => false} />);
    const drawingToolbar = renderToolStrip();
    const drawingStatus = render(<StatusBar mode="idle" entityCount={0} />);

    expect(drawingMenu).toMatch(
      /<button\b(?=[^>]*\bdata-testid="mode-drawing")(?=[^>]*\baria-pressed="true")[^>]*>/,
    );
    expect(drawingToolbar).toMatch(buttonPattern('Map Elements', false));
    expect(drawingToolbar).not.toMatch(buttonPattern('Place Vehicle'));
    expect(drawingToolbar).toContain('data-testid="tool-strip"');
    expect(drawingToolbar).toContain('overflow-x-auto');
    expect(drawingStatus).toMatch(statusFieldPattern('status-app-mode', 'Drawing'));
    expect(drawingStatus).toContain('overflow-hidden');

    useUIStore.getState().toggleConnectMode();
    useUIStore.getState().toggleBoundaryBrush();
    expect(useUIStore.getState().boundaryBrush.active).toBe(true);

    useUIStore.getState().setAppMode('scene');

    const sceneMenu = render(<MenuBar onExecute={vi.fn()} getToggleState={() => false} />);
    const sceneToolbar = renderToolStrip();
    const sceneStatus = render(<StatusBar mode="idle" entityCount={0} />);

    expect(sceneMenu).toMatch(
      /<button\b(?=[^>]*\bdata-testid="mode-scene")(?=[^>]*\baria-pressed="true")[^>]*>/,
    );
    expect(sceneToolbar).toMatch(buttonPattern('Place Vehicle', false));
    expect(sceneToolbar).not.toMatch(buttonPattern('Map Elements'));
    expect(sceneStatus).toMatch(statusFieldPattern('status-app-mode', 'Scene'));
    expect(useUIStore.getState().connectMode.active).toBe(false);
    expect(useUIStore.getState().boundaryBrush.active).toBe(false);
  });

  it('renders drawing toolbar active states for mode, element, draw tool, grid, and snap', () => {
    useUIStore.setState({ appMode: 'drawing' });

    const html = renderToolStrip({
      currentTool: 'drawBezier',
      currentElement: 'lane',
      getToggleState: (actionId) => actionId === 'defaultMode' || actionId === 'toggleGrid',
    });

    expect(html).toMatch(buttonPattern('Map Elements', true));
    expect(html).toMatch(buttonPattern('Connect Lanes', false));
    expect(html).toMatch(buttonPattern('Boundary Brush', false));
    expect(html).toMatch(buttonPattern('Lane', true));
    expect(html).toMatch(buttonPattern('Lane · Draw Bezier', true));
    expect(html).toMatch(buttonPattern('Lane · Draw Arc', false));
    expect(html).toContain('data-testid="lane-direction-select"');
    expect(html).toContain('data-testid="lane-count-select"');
    expect(html).toContain('data-testid="lane-width-select"');
    expect(html).toContain('One-way');
    expect(html).toContain('Two-way');
    expect(html).toContain('3.5 m');
    expect(html).toMatch(buttonPattern('Toggle Grid', true));
    expect(html).toMatch(buttonPattern('Toggle Snap', false));
    expect(html).toMatch(buttonPattern('Command Palette'));
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-keyshortcuts="Meta+K Control+K"');
  });

  it('shows lane direction, count, and width dropdowns only when the lane element is active', () => {
    useUIStore.setState({ appMode: 'drawing' });

    const junction = renderToolStrip({ currentTool: 'drawPolygon', currentElement: 'junction' });
    expect(junction).not.toContain('lane-direction-select');
    expect(junction).not.toContain('lane-count-select');
    expect(junction).not.toContain('lane-width-select');

    useUIStore.getState().setLaneDirection('twoWay');
    useUIStore.getState().setLaneCount(4);
    const lane = renderToolStrip({ currentTool: 'drawBezier', currentElement: 'lane' });
    expect(lane).toContain('data-testid="lane-direction-select"');
    expect(lane).toContain('data-testid="lane-count-select"');
    expect(lane).toContain('data-testid="lane-width-select"');
    expect(lane).toContain('4 (2+2)');
  });

  it('switches ToolStrip from drawing tools to scene tools and preserves scene active state', () => {
    useUIStore.setState({ appMode: 'scene' });
    useSceneToolStore.setState({ tool: 'placeVehicle' });
    expect(useScenarioStore.getState().current).toBeNull();

    const html = renderToolStrip();

    for (const label of [
      'Select',
      'Place Vehicle',
      'Place Pedestrian',
      'Place Bicycle',
      'Place Static Obstacle',
      'Place Traffic Light',
      'Draw Trajectory (double-click/Enter to finish)',
      'Set Ego Start',
      'Set Ego End',
      'Add Ego Waypoint',
    ]) {
      expect(html).toMatch(buttonPattern(label));
    }
    expect(html).not.toContain('disabled=""');
    expect(html).not.toContain('scene-tools-empty-hint');
    expect(html).toMatch(buttonPattern('Select', false));
    expect(html).toMatch(buttonPattern('Place Vehicle', true));
    expect(html).toMatch(buttonPattern('Draw Trajectory (double-click/Enter to finish)', false));
    expect(html).toMatch(buttonPattern('Set Ego Start', false));
    expect(html).not.toMatch(buttonPattern('Map Elements'));
    expect(html).not.toMatch(buttonPattern('Connect Lanes'));
    expect(html).not.toMatch(buttonPattern('Boundary Brush'));
    expect(html).not.toMatch(buttonPattern('Lane'));
    expect(html).not.toMatch(buttonPattern('Lane · Draw Bezier'));
    expect(html).toMatch(buttonPattern('Toggle Grid', false));
    expect(html).toMatch(buttonPattern('Toggle Snap', false));
  });

  it('updates StatusBar mode, entity count, app mode, and grid/snap indicators from props and store', () => {
    useUIStore.setState({
      appMode: 'scene',
      gridEnabled: false,
      snapEnabled: true,
      cursorLngLat: [116.1234567, 39.7654321],
      currentZoom: 19.25,
    });

    const html = render(<StatusBar mode="drawPolyline" entityCount={3} />);

    expect(html).toMatch(statusFieldPattern('status-app-mode', 'Scene'));
    expect(html).toMatch(statusFieldPattern('status-editor-mode', 'Scene'));
    expect(html).toMatch(statusFieldPattern('status-entity-count', '3'));
    expect(html).toMatch(statusTogglePattern('Grid', false));
    expect(html).toMatch(statusTogglePattern('Snap', true));
    expect(html).toContain('116.123457, 39.765432');
    expect(html).toContain('19.3x');
  });

  it('uses toolbar action ids to toggle grid/snap stores and StatusBar output through the dispatcher', () => {
    const onOpenCommandPalette = vi.fn();
    const execute = createActionExecutor(
      buildActionHandlers({
        actorRef: actorStub() as never,
        onOpenCommandPalette,
        onOpenSettings: vi.fn(),
        onOpenAbout: vi.fn(),
        onResetLayout: vi.fn(),
        onToggleWorkspaceView: vi.fn(),
        getWorkspaceViewState: vi.fn(() => false),
      }),
    );

    const before = renderToolStrip({
      onExecuteAction: execute,
      getToggleState: (actionId) => {
        if (actionId === 'toggleGrid') return useUIStore.getState().gridEnabled;
        if (actionId === 'toggleSnap') return useUIStore.getState().snapEnabled;
        return actionId === 'defaultMode';
      },
    });
    expect(before).toMatch(buttonPattern('Toggle Grid', true));
    expect(before).toMatch(buttonPattern('Toggle Snap', false));

    execute('toggleGrid');
    execute('toggleSnap');
    execute('commandPalette');

    expect(useUIStore.getState().gridEnabled).toBe(false);
    expect(useUIStore.getState().snapEnabled).toBe(true);
    expect(useSettingsStore.getState().gridEnabled).toBe(false);
    expect(useSettingsStore.getState().snapEnabled).toBe(true);
    expect(onOpenCommandPalette).toHaveBeenCalledTimes(1);

    const afterToolbar = renderToolStrip({
      onExecuteAction: execute,
      getToggleState: (actionId) => {
        if (actionId === 'toggleGrid') return useUIStore.getState().gridEnabled;
        if (actionId === 'toggleSnap') return useUIStore.getState().snapEnabled;
        return actionId === 'defaultMode';
      },
    });
    expect(afterToolbar).toMatch(buttonPattern('Toggle Grid', false));
    expect(afterToolbar).toMatch(buttonPattern('Toggle Snap', true));

    const afterStatus = render(<StatusBar mode="idle" entityCount={0} />);
    expect(afterStatus).toMatch(statusTogglePattern('Grid', false));
    expect(afterStatus).toMatch(statusTogglePattern('Snap', true));
  });

  it('renders a dismissible status notice from the UI store', () => {
    expect(render(<StatusBar mode="idle" entityCount={0} />)).not.toContain(
      'data-testid="status-notice"',
    );

    useUIStore
      .getState()
      .showStatusNotice('Cannot finish: add at least 2 anchors', { tone: 'warn' });
    const html = render(<StatusBar mode="idle" entityCount={0} />);
    expect(html).toContain('role="status"');
    expect(html).toContain('data-testid="status-notice"');
    expect(html).toContain('data-tone="warn"');
    expect(html).toContain('Cannot finish: add at least 2 anchors');
    expect(html).toContain('data-testid="status-notice-dismiss"');
    expect(html).toContain('aria-label="Dismiss notice"');

    useUIStore.getState().clearStatusNotice();
    expect(render(<StatusBar mode="idle" entityCount={0} />)).not.toContain(
      'data-testid="status-notice"',
    );
  });

  it('renders a Fit map content button in drawing mode', () => {
    useUIStore.setState({ appMode: 'drawing' });
    const html = renderToolStrip();

    expect(html).toContain('data-testid="fit-map-content"');
    expect(html).toMatch(buttonPattern('Fit map content'));
  });

  it('renders the sticky draw toggle and reflects drawKeepTool in drawing mode', () => {
    useUIStore.setState({ appMode: 'drawing', drawKeepTool: false });
    const off = renderToolStrip({ currentTool: 'drawBezier', currentElement: 'lane' });
    expect(off).toContain('data-testid="draw-keep-tool-toggle"');
    expect(off).toMatch(buttonPattern('Keep draw tool active', false));

    useUIStore.setState({ drawKeepTool: true });
    const on = renderToolStrip({ currentTool: 'drawBezier', currentElement: 'lane' });
    expect(on).toMatch(buttonPattern('Keep draw tool active', true));

    useUIStore.setState({ appMode: 'scene' });
    const scene = renderToolStrip();
    expect(scene).not.toContain('data-testid="draw-keep-tool-toggle"');
  });

  it('surfaces Apollo map errors in the status bar and clears them on dismiss or next import', () => {
    expect(render(<StatusBar mode="idle" entityCount={0} />)).not.toContain(
      'data-testid="status-last-error"',
    );

    useApolloMapStore.getState().setError('Import failed: boom');
    const errorHtml = render(<StatusBar mode="idle" entityCount={0} />);
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('data-testid="status-last-error"');
    expect(errorHtml).toContain('Import failed: boom');
    expect(errorHtml).toContain('data-testid="status-last-error-dismiss"');
    expect(errorHtml).toContain('aria-label="Dismiss error"');

    useApolloMapStore.getState().setError(null);
    expect(render(<StatusBar mode="idle" entityCount={0} />)).not.toContain(
      'data-testid="status-last-error"',
    );

    useApolloMapStore.getState().setError('Import failed: boom');
    useApolloMapStore.getState().setImported(
      {
        source: 'imported',
        filename: 'base_map.bin',
        counts: { lane: 41, road: 41 },
        projString: '+proj=utm +zone=50 +ellps=WGS84 +datum=WGS84 +units=m +no_defs',
        importedAt: 1,
      },
      null,
    );
    expect(useApolloMapStore.getState().lastError).toBeNull();
    expect(render(<StatusBar mode="idle" entityCount={0} />)).not.toContain(
      'data-testid="status-last-error"',
    );
  });
});
