import React from 'react';
import type * as JsxDevRuntime from 'react/jsx-dev-runtime';
import type * as JsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseScenario } from '@/io/scenario/parse';
import { useScenarioStore } from '@/stores/scenarioStore';
import { useSceneToolStore } from '@/stores/sceneToolStore';
import { SceneToolbar } from '../components/SceneToolbar';
import { editorStrings } from '../strings';

const jsxCapture = vi.hoisted(() => ({
  elements: [] as Array<{ type: unknown; props: Record<string, unknown> }>,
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

function seedClassicScenario() {
  const raw = {
    id: 'toolbar-classic',
    scenario: {
      mapDir: 'modules/map/data/test',
      agent: [],
      trafficLights: [],
      simulatorTime: 30,
      customUnknown: { keep: true },
    },
  };
  const doc = parseScenario(raw);
  useScenarioStore.setState({
    current: { key: 'toolbar-classic', filename: 'scenario.json', doc, dirty: false },
    projString: null,
    selectedObstacleUid: null,
    selectedTrafficLightUid: null,
    selectedKind: null,
    notice: null,
  });
  useScenarioStore.temporal.getState().clear();
}

function capturedByTestId(testId: string) {
  return jsxCapture.elements.find((element) => element.props['data-testid'] === testId);
}

function mockClientStoreSnapshot() {
  vi.spyOn(React, 'useSyncExternalStore').mockImplementation(((
    _subscribe: unknown,
    getSnapshot: () => unknown,
  ) => getSnapshot()) as typeof React.useSyncExternalStore);
}

beforeEach(() => {
  jsxCapture.elements = [];
  mockClientStoreSnapshot();
  useScenarioStore.setState({
    current: null,
    projString: null,
    selectedObstacleUid: null,
    selectedTrafficLightUid: null,
    selectedKind: null,
    notice: null,
  });
  useScenarioStore.temporal.getState().clear();
  useSceneToolStore.setState({ tool: 'select', draftVertices: [], view3D: false });
  seedClassicScenario();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('SceneToolbar view and traffic flow controls', () => {
  it('renders the trafficFlow toggle and writes scenario.trafficFlow through the store', () => {
    const strings = editorStrings('zh');
    const html = renderToStaticMarkup(<SceneToolbar strings={strings} readOnly={false} />);
    expect(html).toContain('跟随交通流 (trafficFlow)');
    expect(html).toContain('data-testid="scene-toggle-traffic-flow"');

    const toggle = capturedByTestId('scene-toggle-traffic-flow');
    expect(toggle).toBeDefined();
    expect(toggle!.props.checked).toBe(false);

    (toggle!.props.onChange as (event: { target: { checked: boolean } }) => void)({
      target: { checked: true },
    });
    const doc = useScenarioStore.getState().current!.doc;
    expect((doc.raw.scenario as Record<string, unknown>).trafficFlow).toBe(true);
    expect(useScenarioStore.getState().current!.dirty).toBe(true);
    expect((doc.raw.scenario as Record<string, unknown>).customUnknown).toEqual({ keep: true });

    const checkedHtml = renderToStaticMarkup(<SceneToolbar strings={strings} readOnly={false} />);
    expect(checkedHtml).toMatch(
      /<input\b(?=[^>]*data-testid="scene-toggle-traffic-flow")(?=[^>]*checked)[^>]*>/,
    );

    jsxCapture.elements = [];
    renderToStaticMarkup(<SceneToolbar strings={strings} readOnly={false} />);
    const checkedToggle = capturedByTestId('scene-toggle-traffic-flow');
    expect(checkedToggle!.props.checked).toBe(true);
    (checkedToggle!.props.onChange as (event: { target: { checked: boolean } }) => void)({
      target: { checked: false },
    });
    expect(
      Object.prototype.hasOwnProperty.call(
        useScenarioStore.getState().current!.doc.raw.scenario as Record<string, unknown>,
        'trafficFlow',
      ),
    ).toBe(false);
  });

  it('renders the 3D toggle and flips the view3D store state', () => {
    const strings = editorStrings('zh');
    const html = renderToStaticMarkup(<SceneToolbar strings={strings} readOnly={false} />);
    expect(html).toContain('3D 视角');
    expect(html).toContain('data-testid="apollo-scenario-3d-toggle"');
    expect(html).toMatch(
      /<button\b(?=[^>]*data-testid="apollo-scenario-3d-toggle")(?=[^>]*aria-pressed="false")[^>]*>/,
    );

    const button = capturedByTestId('apollo-scenario-3d-toggle');
    (button!.props.onClick as () => void)();
    expect(useSceneToolStore.getState().view3D).toBe(true);

    jsxCapture.elements = [];
    const onHtml = renderToStaticMarkup(<SceneToolbar strings={strings} readOnly={false} />);
    expect(onHtml).toMatch(
      /<button\b(?=[^>]*data-testid="apollo-scenario-3d-toggle")(?=[^>]*aria-pressed="true")[^>]*>/,
    );
    const onButton = capturedByTestId('apollo-scenario-3d-toggle');
    (onButton!.props.onClick as () => void)();
    expect(useSceneToolStore.getState().view3D).toBe(false);
  });

  it('disables the trafficFlow control in readOnly mode', () => {
    const toggle = () => {
      jsxCapture.elements = [];
      renderToStaticMarkup(<SceneToolbar strings={editorStrings('zh')} readOnly />);
      return capturedByTestId('scene-toggle-traffic-flow');
    };
    expect(toggle()!.props.disabled).toBe(true);
  });
});
