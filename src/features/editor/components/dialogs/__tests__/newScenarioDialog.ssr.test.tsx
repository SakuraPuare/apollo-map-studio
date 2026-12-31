import React from 'react';
import type * as JsxDevRuntime from 'react/jsx-dev-runtime';
import type * as JsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useNewScenarioDialogStore } from '@/stores/newScenarioDialogStore';
import { NewScenarioDialog } from '../NewScenarioDialog';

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

function mockClientStoreSnapshot() {
  vi.spyOn(React, 'useSyncExternalStore').mockImplementation(((
    _subscribe: unknown,
    getSnapshot: () => unknown,
  ) => getSnapshot()) as typeof React.useSyncExternalStore);
}

function resetDialogStore() {
  useNewScenarioDialogStore.setState({ pending: false, resolver: null });
}

function renderForCapture(node: React.ReactElement) {
  jsxCapture.elements = [];
  return renderToStaticMarkup(node);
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

function capturedButtonByTestId(testId: string): { props: Record<string, unknown> } {
  return capturedElement('button', (props) => props['data-testid'] === testId);
}

async function clickCapturedButton(button: { props: Record<string, unknown> }) {
  const onClick = button.props.onClick;
  if (typeof onClick !== 'function') throw new Error('expected button click handler');
  await onClick();
}

beforeEach(() => {
  resetDialogStore();
  mockClientStoreSnapshot();
  jsxCapture.elements = [];
});

afterEach(() => {
  vi.restoreAllMocks();
  resetDialogStore();
});

describe('NewScenarioDialog SSR rendering', () => {
  it('renders nothing while no request is pending', () => {
    expect(renderToStaticMarkup(<NewScenarioDialog />)).toBe('');
  });

  it('renders the format dialog with default OpenSCENARIO selection and actions', () => {
    useNewScenarioDialogStore.setState({ pending: true, resolver: vi.fn() });

    const html = renderToStaticMarkup(<NewScenarioDialog />);

    expect(html).toContain('data-testid="new-scenario-dialog"');
    expect(html).toContain('New Scenario');
    expect(html).toContain('Choose the scenario document format');
    expect(html).toContain('OpenSCENARIO (.json)');
    expect(html).toContain('Classic Apollo JSON');
    expect(html).toContain('data-testid="new-scenario-format-openscenario"');
    expect(html).toContain('data-testid="new-scenario-format-classic"');
    expect(html).toMatch(
      /<input\b(?=[^>]*\bdata-testid="new-scenario-format-openscenario")(?=[^>]*\bchecked="")[^>]*>/,
    );
    expect(html).not.toMatch(
      /<input\b(?=[^>]*\bdata-testid="new-scenario-format-classic")(?=[^>]*\bchecked="")[^>]*>/,
    );
    expect(html).toContain('data-testid="new-scenario-cancel"');
    expect(html).toContain('data-testid="new-scenario-create"');
    expect(html).toContain('Cancel');
    expect(html).toContain('Create');
    expect(html).toContain('aria-label="Close dialog"');
  });
});

describe('NewScenarioDialog store contract', () => {
  it('resolves a pending request with the chosen format and clears pending state', async () => {
    const store = useNewScenarioDialogStore.getState();

    const pending = store.request();
    expect(useNewScenarioDialogStore.getState().pending).toBe(true);

    useNewScenarioDialogStore.getState().resolve('classic');

    await expect(pending).resolves.toBe('classic');
    expect(useNewScenarioDialogStore.getState().pending).toBe(false);
    expect(useNewScenarioDialogStore.getState().resolver).toBeNull();
  });

  it('resolves with null when cancelled', async () => {
    const pending = useNewScenarioDialogStore.getState().request();

    useNewScenarioDialogStore.getState().resolve(null);

    await expect(pending).resolves.toBeNull();
    expect(useNewScenarioDialogStore.getState().pending).toBe(false);
  });

  it('settles a previous request with null instead of stacking dialogs', async () => {
    const store = useNewScenarioDialogStore.getState();

    const first = store.request();
    const second = useNewScenarioDialogStore.getState().request();

    await expect(first).resolves.toBeNull();
    expect(useNewScenarioDialogStore.getState().pending).toBe(true);

    useNewScenarioDialogStore.getState().resolve('openscenario');

    await expect(second).resolves.toBe('openscenario');
    expect(useNewScenarioDialogStore.getState().pending).toBe(false);
  });
});

describe('NewScenarioDialog SSR click wiring', () => {
  it('resolves the pending request with the selected format on create', async () => {
    const pending = useNewScenarioDialogStore.getState().request();

    renderForCapture(<NewScenarioDialog />);
    await clickCapturedButton(capturedButtonByTestId('new-scenario-create'));

    await expect(pending).resolves.toBe('openscenario');
    expect(useNewScenarioDialogStore.getState().pending).toBe(false);
  });

  it('resolves the pending request with null on cancel', async () => {
    const pending = useNewScenarioDialogStore.getState().request();

    renderForCapture(<NewScenarioDialog />);
    await clickCapturedButton(capturedButtonByTestId('new-scenario-cancel'));

    await expect(pending).resolves.toBeNull();
    expect(useNewScenarioDialogStore.getState().pending).toBe(false);
  });
});
