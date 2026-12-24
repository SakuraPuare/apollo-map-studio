import React from 'react';
import type * as JsxDevRuntime from 'react/jsx-dev-runtime';
import type * as JsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { registerBuiltinWorkspaceContributions } from '@/components/layout/workspaceContributions';
import { _resetIsMacCache } from '@/core/actions/registry/helpers';
import { makeBlankScenario } from '@/io/scenario/factory';
import { useScenarioStore } from '@/store/scenarioStore';
import { useUIStore } from '@/store/uiStore';
import type {
  ObstacleKind,
  ScenarioDoc,
  ScenarioObstacle,
  ScenarioTrafficLight,
} from '@/types/scenario';
import { CommandPalette } from '../CommandPalette';
import { ScenarioBrowser } from '../ScenarioBrowser';

registerBuiltinWorkspaceContributions();

const jsxCapture = vi.hoisted(() => ({
  elements: [] as Array<{ type: unknown; props: Record<string, unknown> }>,
}));

const scenarioLoaderMock = vi.hoisted(() => ({
  loadScenarioFromPicker: vi.fn(),
  saveCurrentScenario: vi.fn(),
  newScenarioFromUI: vi.fn(),
  closeCurrentScenario: vi.fn(),
  formatScenarioLoadMessage: vi.fn((result: { ok: boolean; filename: string }) =>
    result.ok ? `Loaded ${result.filename}` : `Failed ${result.filename}`,
  ),
}));

function recordCapturedElement(type: unknown, props: unknown): void {
  if (typeof type !== 'string' || typeof props !== 'object' || props === null) return;
  jsxCapture.elements.push({ type, props: props as Record<string, unknown> });
}

vi.mock('react/jsx-runtime', async () => {
  const actual = await vi.importActual<typeof JsxRuntime>('react/jsx-runtime');

  const jsx: typeof actual.jsx = (type, props, key) => {
    recordCapturedElement(type, props);
    return actual.jsx(type, props, key);
  };
  const jsxs: typeof actual.jsxs = (type, props, key) => {
    recordCapturedElement(type, props);
    return actual.jsxs(type, props, key);
  };

  return { ...actual, jsx, jsxs };
});

vi.mock('react/jsx-dev-runtime', async () => {
  const actual = await vi.importActual<typeof JsxDevRuntime>('react/jsx-dev-runtime');

  const jsxDEV: typeof actual.jsxDEV = (...args) => {
    const [type, props] = args;
    recordCapturedElement(type, props);
    return actual.jsxDEV(...args);
  };

  return { ...actual, jsxDEV };
});

vi.mock('@/io/scenario/scenarioController', () => scenarioLoaderMock);

const initialUIState = useUIStore.getState();

function resetScenarioStore() {
  useScenarioStore.setState({
    current: null,
    projString: null,
    selectedObstacleUid: null,
    selectedTrafficLightUid: null,
    selectedKind: null,
    notice: null,
  });
  useScenarioStore.temporal.getState().clear();
}

function mockClientStoreSnapshot() {
  vi.spyOn(React, 'useSyncExternalStore').mockImplementation(((
    _subscribe: unknown,
    getSnapshot: () => unknown,
  ) => getSnapshot()) as typeof React.useSyncExternalStore);
}

function render(node: React.ReactElement) {
  return renderToStaticMarkup(node);
}

function renderForCapture(node: React.ReactElement) {
  jsxCapture.elements = [];
  return render(node);
}

function renderPalette() {
  return render(
    <CommandPalette
      open
      onOpenChange={vi.fn()}
      onExecute={vi.fn()}
      getToggleState={(actionId) => actionId === 'toggleGrid'}
    />,
  );
}

function obstacle(
  uid: string,
  name: string,
  apolloId: number,
  kind: ObstacleKind,
  moving = false,
): ScenarioObstacle {
  return {
    uid,
    name,
    apolloId,
    kind,
    dimensions: { length: 4.5, width: 2, height: 1.5 },
    position: { x: apolloId, y: apolloId + 1, h: 0 },
    initialSpeed: moving ? 6 : 0,
    moving,
    trajectory: moving
      ? [
          { x: 0, y: 0 },
          { x: 10, y: 0 },
        ]
      : [],
    triggerType: 'NA',
    events: [],
    ref: null,
  };
}

function trafficLight(uid: string, signalId: string): ScenarioTrafficLight {
  return {
    uid,
    signalId,
    location: { x: 100, y: 200 },
    triggerType: 'NA',
    initialColor: 'RED',
    stateGroup: [{ color: 'RED', keepTime: 30 }],
    ref: null,
  };
}

function scenarioDoc(
  overrides: Pick<Partial<ScenarioDoc>, 'obstacles' | 'trafficLights'> = {},
): ScenarioDoc {
  return {
    ...makeBlankScenario('openscenario', { mapDir: 'maps/test', simulatorTime: 60 }),
    ...overrides,
  };
}

function loadScenarioBrowserFixtures() {
  const activeDoc = scenarioDoc({
    obstacles: [
      obstacle('ob-1', 'car_alpha', 1, 'vehicle', true),
      obstacle('ob-2', 'person_beta', 2, 'pedestrian'),
    ],
    trafficLights: [trafficLight('tl-1', 'signal_main')],
  });

  useScenarioStore.setState({
    current: { key: 'scene-a', filename: 'scene-a.json', doc: activeDoc, dirty: true },
    selectedObstacleUid: 'ob-1',
    selectedTrafficLightUid: null,
    selectedKind: 'obstacle',
  });
}

function textContent(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) return value.map(textContent).join('');
  if (React.isValidElement(value)) {
    return textContent((value.props as { children?: unknown }).children);
  }
  return '';
}

function capturedElement(
  type: string,
  predicate: (props: Record<string, unknown>) => boolean,
): { props: Record<string, unknown> } {
  const element = jsxCapture.elements.find(
    (candidate) => candidate.type === type && predicate(candidate.props),
  );
  if (!element) throw new Error(`expected captured ${type}`);
  return element;
}

function capturedButtonByText(text: string): { props: Record<string, unknown> } {
  return capturedElement('button', (props) => textContent(props.children).includes(text));
}

function capturedButtonByLabel(label: string): { props: Record<string, unknown> } {
  return capturedElement('button', (props) => props['aria-label'] === label);
}

async function clickCapturedButton(button: { props: Record<string, unknown> }) {
  const onClick = button.props.onClick;
  if (typeof onClick !== 'function') throw new Error('expected button click handler');
  await onClick();
}

function changeCapturedSelect(select: { props: Record<string, unknown> }, value: string) {
  const onChange = select.props.onChange;
  if (typeof onChange !== 'function') throw new Error('expected select change handler');
  onChange({ target: { value } });
}

beforeEach(() => {
  useUIStore.setState(initialUIState, true);
  resetScenarioStore();
  vi.stubGlobal('navigator', { platform: 'Win32', userAgent: 'Windows' });
  _resetIsMacCache();
  mockClientStoreSnapshot();
  jsxCapture.elements = [];
  scenarioLoaderMock.loadScenarioFromPicker.mockReset();
  scenarioLoaderMock.saveCurrentScenario.mockReset();
  scenarioLoaderMock.newScenarioFromUI.mockReset();
  scenarioLoaderMock.closeCurrentScenario.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  _resetIsMacCache();
  useUIStore.setState(initialUIState, true);
  resetScenarioStore();
});

describe('CommandPalette SSR integration', () => {
  it('renders registered commands, shortcut formatting, and toggle state when open', () => {
    useUIStore.setState({ appMode: 'drawing' });

    const html = renderPalette();

    expect(html).toContain('Type a command or search...');
    expect(html).toContain('Draw Polyline');
    expect(html).toContain('Toggle Grid');
    expect(html).toContain('Ctrl+G');
    expect(html).toContain('text-cyan-400');
  });

  it('keeps Mac shortcut glyphs when the platform reports macOS', () => {
    vi.stubGlobal('navigator', { platform: 'MacIntel', userAgent: 'Macintosh' });
    _resetIsMacCache();
    useUIStore.setState({ appMode: 'drawing' });

    const html = renderPalette();

    expect(html).toContain('⌘G');
    expect(html).toContain('⇧⌘Z');
    expect(html).not.toContain('Ctrl+G');
  });

  it('filters scene-only workspace actions from the current UI mode', () => {
    useUIStore.setState({ appMode: 'drawing' });
    expect(renderPalette()).not.toContain('Scenarios');
    expect(renderPalette()).not.toContain('Timeline');

    useUIStore.setState({ appMode: 'scene' });
    const sceneHtml = renderPalette();

    expect(sceneHtml).toContain('Scenarios');
    expect(sceneHtml).toContain('Timeline');
  });

  it('renders no markup while closed', () => {
    expect(render(<CommandPalette open={false} onOpenChange={vi.fn()} onExecute={vi.fn()} />)).toBe(
      '',
    );
  });
});

describe('ScenarioBrowser SSR integration', () => {
  it('renders empty browser state and disabled export without a current scenario', () => {
    const html = render(<ScenarioBrowser />);

    expect(html).toContain('openscenario');
    expect(html).toContain('classic');
    expect(html).toContain('Open an Apollo scenario JSON or OpenSCENARIO .xosc file');
    expect(html).toContain('disabled=""');
    expect(html).toContain('No reference map');
    expect(html).toContain('Import map');
    expect(html).toContain('Scenarios share the loaded map projection and OpenDRIVE road network.');
  });

  it('renders dirty markers, file-level notices, and the scenario summary', () => {
    useScenarioStore.setState({
      current: {
        key: 'scene-a',
        filename: 'scene-a.json',
        doc: scenarioDoc(),
        dirty: true,
      },
      notice: 'Loaded scene-a.json',
    });

    const html = render(<ScenarioBrowser />);

    expect(html).toContain('Loaded scene-a.json');
    expect(html).toContain('data-dirty="true"');
    expect(html).toContain('scenario-dirty-dot');
    expect(html).toContain('data-testid="scenario-summary"');
    expect(html).toContain('data-testid="scenario-properties"');
    expect(html).toContain('Scenario Properties');
  });

  it('prefers the scenario description as title and falls back to the filename', () => {
    const doc = scenarioDoc();
    doc.raw = { ...doc.raw, id: '6a6c3f21abf06e3f1359083e', descriptionEnTokens: ['红绿灯场景'] };
    useScenarioStore.setState({
      current: { key: 'scene-a', filename: '6a6c3f21abf06e3f1359083e.json', doc },
    });

    const html = render(<ScenarioBrowser />);

    expect(html).toMatch(/data-testid="scenario-title"[^>]*>红绿灯场景</);
    expect(html).toContain('6a6c3f21abf06e3f1359083e.json');
  });

  it('renders the current scenario obstacle and traffic light lists from the store', () => {
    loadScenarioBrowserFixtures();

    const html = render(<ScenarioBrowser />);

    expect(html).toContain('scene-a.json');
    expect(html).not.toContain('scene-b.json');
    expect(html).toContain('car_alpha');
    expect(html).toContain('vehicle');
    expect(html).toContain('person_beta');
    expect(html).toContain('pedestrian');
    expect(html).toContain('moving');
    expect(html).toContain('signal_main');
    expect(html.match(/aria-current="true"/g)).toHaveLength(1);
  });

  it('does not render the obstacle or traffic light lists when the scenario has none', () => {
    useScenarioStore.setState({
      current: { key: 'empty-scene', filename: 'empty-scene.json', doc: scenarioDoc() },
    });

    const html = render(<ScenarioBrowser />);

    expect(html).toContain('empty-scene.json');
    expect(html).not.toContain('Obstacles (0)');
    expect(html).not.toContain('Traffic lights (0)');
    expect(html).not.toContain('car_alpha');
  });

  it('invokes toolbar load, new, save, format, and close handlers without browser E2E', async () => {
    loadScenarioBrowserFixtures();
    scenarioLoaderMock.loadScenarioFromPicker
      .mockResolvedValueOnce({ ok: true, filename: 'valid.json', diagnostics: 0 })
      .mockResolvedValueOnce({
        ok: false,
        filename: 'bad.json',
        diagnostics: 0,
        failure: { filename: 'bad.json', reason: 'bad' },
      })
      .mockResolvedValueOnce(null)
      .mockRejectedValueOnce(new Error('picker failed'));
    scenarioLoaderMock.newScenarioFromUI
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false)
      .mockRejectedValueOnce(new Error('new failed'));
    scenarioLoaderMock.saveCurrentScenario.mockReturnValueOnce(true).mockReturnValueOnce(false);
    scenarioLoaderMock.closeCurrentScenario.mockReturnValueOnce(false);

    renderForCapture(<ScenarioBrowser />);

    const formatSelect = capturedElement(
      'select',
      (props) => props['aria-label'] === 'New scenario format',
    );
    changeCapturedSelect(formatSelect, 'classic');

    const loadButton = capturedButtonByText('Open Scenario');
    await clickCapturedButton(loadButton);
    await clickCapturedButton(loadButton);
    await clickCapturedButton(loadButton);
    await clickCapturedButton(loadButton);
    expect(scenarioLoaderMock.loadScenarioFromPicker).toHaveBeenCalledTimes(4);

    const newButton = capturedButtonByText('New');
    await clickCapturedButton(newButton);
    await clickCapturedButton(newButton);
    await clickCapturedButton(newButton);
    expect(scenarioLoaderMock.newScenarioFromUI).toHaveBeenCalledTimes(3);
    expect(scenarioLoaderMock.newScenarioFromUI).toHaveBeenCalledWith('openscenario');

    const saveButton = capturedButtonByText('Export');
    await clickCapturedButton(saveButton);
    await clickCapturedButton(saveButton);
    expect(scenarioLoaderMock.saveCurrentScenario).toHaveBeenCalledTimes(2);

    await clickCapturedButton(capturedButtonByLabel('Close scenario'));
    expect(scenarioLoaderMock.closeCurrentScenario).toHaveBeenCalledTimes(1);
  });

  it('invokes obstacle and traffic light selection handlers from captured SSR props', async () => {
    loadScenarioBrowserFixtures();
    renderForCapture(<ScenarioBrowser />);

    await clickCapturedButton(capturedButtonByText('person_beta'));
    expect(useScenarioStore.getState().selectedObstacleUid).toBe('ob-2');

    await clickCapturedButton(capturedButtonByText('car_alpha'));
    expect(useScenarioStore.getState().selectedKind).toBeNull();

    await clickCapturedButton(capturedButtonByText('signal_main'));
    expect(useScenarioStore.getState().selectedKind).toBe('trafficLight');
    expect(useScenarioStore.getState().selectedTrafficLightUid).toBe('tl-1');
  });
});
