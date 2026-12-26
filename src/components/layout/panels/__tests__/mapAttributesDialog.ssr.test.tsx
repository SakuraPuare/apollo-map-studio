import React from 'react';
import type * as JsxDevRuntime from 'react/jsx-dev-runtime';
import type * as JsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLicenseStore } from '@/store/licenseStore';
import { useMapStore } from '@/store/mapStore';
import { resetSharedSpatialIndex } from '@/core/elements/overlap';
import { clearLaneArcLengthCache } from '@/core/elements/overlap/computeLaneS';
import type { LicenseState } from '@/lib/license-bridge';
import type { Curve, LaneEntity } from '@/types/apollo';
import { MapAttributesDialog, useMapAttributesDialogStore } from '../MapAttributesDialog';
import { LANE_COLUMNS } from '@/core/elements/attributes/spec';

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

const editableLicenseState: LicenseState = {
  status: 'trial',
  canEdit: true,
  machineCode: '',
  trialStart: 0,
  trialEnd: 0,
  daysRemaining: 7,
  hoursRemaining: 7 * 24,
  license: null,
  checkedAt: 0,
  reason: '',
};

function mockClientStoreSnapshot() {
  vi.spyOn(React, 'useSyncExternalStore').mockImplementation(((
    _subscribe: unknown,
    getSnapshot: () => unknown,
  ) => getSnapshot()) as typeof React.useSyncExternalStore);
}

function resetStores() {
  useMapAttributesDialogStore.setState({
    open: false,
    type: 'lane',
    text: '',
    error: null,
    status: null,
  });
  useMapStore.setState({ entities: new Map() });
  useMapStore.temporal.getState().clear();
  resetSharedSpatialIndex();
  clearLaneArcLengthCache();
  useLicenseStore.setState({
    state: editableLicenseState,
    initialized: true,
    promptActivation: () => {},
  });
}

function renderForCapture(node: React.ReactElement) {
  jsxCapture.elements = [];
  return renderToStaticMarkup(node);
}

function capturedByTestId(type: string, testId: string) {
  const element = jsxCapture.elements.find(
    (candidate) => candidate.type === type && candidate.props['data-testid'] === testId,
  );
  if (!element) throw new Error(`expected captured ${type} with testid ${testId}`);
  return element;
}

function invokeHandler(props: Record<string, unknown>, name: string, event?: unknown): void {
  const handler = props[name];
  if (typeof handler !== 'function') throw new Error(`expected ${name} handler`);
  handler(event);
}

function curve(): Curve {
  return {
    segments: [
      {
        lineSegment: {
          points: [
            { x: 0, y: 0 },
            { x: 1, y: 0 },
          ],
        },
      },
    ],
  };
}

function makeLane(id: string): LaneEntity {
  return {
    id,
    entityType: 'lane',
    centralCurve: curve(),
    leftBoundary: { curve: curve(), boundaryType: [] },
    rightBoundary: { curve: curve(), boundaryType: [] },
    type: 'CITY_DRIVING',
    turn: 'NO_TURN',
    direction: 'FORWARD',
    predecessorIds: [],
    successorIds: [],
    leftNeighborForwardIds: [],
    rightNeighborForwardIds: [],
    leftNeighborReverseIds: [],
    rightNeighborReverseIds: [],
    selfReverseLaneIds: [],
    junctionId: null,
    overlapIds: [],
    leftSamples: [],
    rightSamples: [],
    leftRoadSamples: [],
    rightRoadSamples: [],
  };
}

function laneTsv(id: string): string {
  return `${LANE_COLUMNS.join('\t')}\n${id}\tCITY_DRIVING\tLEFT_TURN\tFORWARD\t8\tJ_1\t\t\t\t\t\t\t\t`;
}

beforeEach(() => {
  vi.restoreAllMocks();
  resetStores();
  mockClientStoreSnapshot();
});

afterEach(() => {
  vi.restoreAllMocks();
  resetStores();
});

describe('MapAttributesDialog SSR rendering', () => {
  it('renders nothing when closed and exposes the dialog controls when open', () => {
    expect(renderToStaticMarkup(<MapAttributesDialog />)).toBe('');

    useMapAttributesDialogStore.getState().openDialog();
    const html = renderForCapture(<MapAttributesDialog />);

    expect(html).toContain('role="dialog"');
    expect(html).toContain('data-testid="map-attributes-dialog"');
    expect(html).toContain('data-testid="map-attributes-type"');
    expect(html).toContain('data-testid="map-attributes-input"');
    expect(html).toContain('data-testid="map-attributes-apply"');
    expect(html).toContain('data-testid="map-attributes-cancel"');
    expect(html).toContain('value="lane"');
    expect(html).toContain('value="road"');
    expect(html).toContain('value="overlap"');
    expect(html).toContain('value="signal"');
    expect(html).toContain('value="rect"');

    const select = capturedByTestId('select', 'map-attributes-type');
    expect(select.props.value).toBe('lane');
    invokeHandler(select.props, 'onChange', { target: { value: 'road' } });
    expect(useMapAttributesDialogStore.getState().type).toBe('road');

    const textarea = capturedByTestId('textarea', 'map-attributes-input');
    expect(textarea.props.defaultValue).toBe('');
    expect(textarea.props.onChange).toBeUndefined();
  });

  it('closes on cancel', () => {
    useMapAttributesDialogStore.getState().openDialog();
    renderForCapture(<MapAttributesDialog />);

    const cancel = capturedByTestId('button', 'map-attributes-cancel');
    invokeHandler(cancel.props, 'onClick');

    expect(useMapAttributesDialogStore.getState().open).toBe(false);
    expect(renderToStaticMarkup(<MapAttributesDialog />)).toBe('');
  });

  it('shows a clear error and does not mutate the map on invalid TSV', () => {
    useMapStore.setState({ entities: new Map([['lane_1', makeLane('lane_1')]]) });
    useMapAttributesDialogStore.getState().openDialog();
    useMapAttributesDialogStore.getState().setText('id\tbogus\nx\ty');
    renderForCapture(<MapAttributesDialog />);

    const before = useMapStore.getState().entities;
    const applyButton = capturedByTestId('button', 'map-attributes-apply');
    invokeHandler(applyButton.props, 'onClick');

    expect(useMapStore.getState().entities).toBe(before);
    const error = useMapAttributesDialogStore.getState().error;
    expect(error).toContain('Line 1: invalid header for lane');
    expect(useMapAttributesDialogStore.getState().status).toBeNull();

    const html = renderToStaticMarkup(<MapAttributesDialog />);
    expect(html).toContain('data-testid="map-attributes-error"');
    expect(html).toContain('Line 1: invalid header for lane');
    expect(html).not.toContain('data-testid="map-attributes-status"');
  });

  it('applies valid TSV through the store action and shows the applied count', () => {
    useMapStore.setState({ entities: new Map([['lane_1', makeLane('lane_1')]]) });
    useMapAttributesDialogStore.getState().openDialog();
    useMapAttributesDialogStore.getState().setText(laneTsv('Lane_1'));
    renderForCapture(<MapAttributesDialog />);

    const applyButton = capturedByTestId('button', 'map-attributes-apply');
    invokeHandler(applyButton.props, 'onClick');

    expect(useMapAttributesDialogStore.getState().error).toBeNull();
    const status = useMapAttributesDialogStore.getState().status;
    expect(status).toContain('(1)');
    expect(useMapStore.getState().entities.has('Lane_1')).toBe(true);
    expect(useMapStore.getState().entities.has('lane_1')).toBe(false);

    const html = renderToStaticMarkup(<MapAttributesDialog />);
    expect(html).toContain('data-testid="map-attributes-status"');
    expect(html).toContain('(1)');
    expect(html).not.toContain('data-testid="map-attributes-error"');
  });
});
