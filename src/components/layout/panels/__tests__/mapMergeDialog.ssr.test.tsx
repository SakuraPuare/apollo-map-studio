import React from 'react';
import type * as JsxDevRuntime from 'react/jsx-dev-runtime';
import type * as JsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLicenseStore } from '@/store/licenseStore';
import { useMapStore } from '@/store/mapStore';
import { useTaskProgressStore } from '@/store/taskProgressStore';
import { resetSharedSpatialIndex } from '@/core/elements/overlap';
import { clearLaneArcLengthCache } from '@/core/elements/overlap/computeLaneS';
import type { LicenseState } from '@/lib/license-bridge';
import { MapMergeDialog, useMapMergeDialogStore } from '../MapMergeDialog';
import { ToolboxPanel } from '../ToolboxPanel';

const mergeMock = vi.hoisted(() => ({
  mergeMapFiles: vi.fn(),
}));

vi.mock('@/application/mapIO', () => ({
  mergeMapFiles: mergeMock.mergeMapFiles,
}));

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
  useMapMergeDialogStore.setState({
    open: false,
    files: [],
    status: null,
    error: null,
    busy: false,
  });
  useMapStore.setState({ entities: new Map() });
  useMapStore.temporal.getState().clear();
  useTaskProgressStore.setState({ activeTask: null });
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

function invokeHandler(props: Record<string, unknown>, name: string, event?: unknown): unknown {
  const handler = props[name];
  if (typeof handler !== 'function') throw new Error(`expected ${name} handler`);
  return handler(event);
}

function makeFile(name: string): File {
  return { name } as File;
}

beforeEach(() => {
  vi.restoreAllMocks();
  resetStores();
  mergeMock.mergeMapFiles.mockReset();
  mockClientStoreSnapshot();
});

afterEach(() => {
  vi.restoreAllMocks();
  resetStores();
});

describe('MapMergeDialog SSR rendering', () => {
  it('renders nothing when closed and exposes the merge controls when open', () => {
    expect(renderToStaticMarkup(<MapMergeDialog />)).toBe('');

    useMapMergeDialogStore.getState().openDialog();
    const html = renderForCapture(<MapMergeDialog />);

    expect(html).toContain('role="dialog"');
    expect(html).toContain('data-testid="map-merge-dialog"');
    expect(html).toContain('data-testid="map-merge-files"');
    expect(html).toContain('data-testid="map-merge-apply"');
    expect(html).toContain('data-testid="map-merge-cancel"');

    const input = capturedByTestId('input', 'map-merge-files');
    expect(input.props).toMatchObject({
      type: 'file',
      multiple: true,
      accept: '.txt,.pb.txt,.bin',
    });
    expect(capturedByTestId('button', 'map-merge-apply').props.disabled).toBe(true);

    const first = makeFile('shard-0.txt');
    const second = makeFile('shard-1.bin');
    invokeHandler(input.props, 'onChange', { target: { files: [first, second] } });
    expect(useMapMergeDialogStore.getState().files).toEqual([first, second]);

    const withFiles = renderForCapture(<MapMergeDialog />);
    expect(withFiles).toContain('shard-0.txt');
    expect(withFiles).toContain('shard-1.bin');
    expect(withFiles).toContain('2 file(s) selected');
    expect(capturedByTestId('button', 'map-merge-apply').props.disabled).toBe(false);
  });

  it('closes on cancel', () => {
    useMapMergeDialogStore.getState().openDialog();
    renderForCapture(<MapMergeDialog />);

    const cancel = capturedByTestId('button', 'map-merge-cancel');
    invokeHandler(cancel.props, 'onClick');

    expect(useMapMergeDialogStore.getState().open).toBe(false);
    expect(renderToStaticMarkup(<MapMergeDialog />)).toBe('');
  });

  it('merges selected files through mapIO and shows the merged/total counts', async () => {
    const files = [makeFile('shard-0.txt'), makeFile('shard-1.bin')];
    mergeMock.mergeMapFiles.mockResolvedValue({
      merged: 5,
      entities: 7,
      files: 2,
      skipped: 0,
    });
    useMapMergeDialogStore.getState().openDialog();
    useMapMergeDialogStore.getState().setFiles(files);
    renderForCapture(<MapMergeDialog />);

    const apply = capturedByTestId('button', 'map-merge-apply');
    await invokeHandler(apply.props, 'onClick');

    expect(mergeMock.mergeMapFiles).toHaveBeenCalledWith(files);
    expect(useMapMergeDialogStore.getState().error).toBeNull();
    expect(useMapMergeDialogStore.getState().status).toBe(
      'Merged 5 entities from 2 file(s) · 7 total',
    );
    expect(useMapMergeDialogStore.getState().busy).toBe(false);
    const html = renderToStaticMarkup(<MapMergeDialog />);
    expect(html).toContain('data-testid="map-merge-status"');
    expect(html).not.toContain('data-testid="map-merge-error"');
  });

  it('shows the merge error and no status when mapIO rejects', async () => {
    const files = [makeFile('shard-0.txt')];
    mergeMock.mergeMapFiles.mockRejectedValue(
      new Error('Duplicate entity id "cw_1" in shard-0.txt.'),
    );
    useMapMergeDialogStore.getState().openDialog();
    useMapMergeDialogStore.getState().setFiles(files);
    renderForCapture(<MapMergeDialog />);

    const apply = capturedByTestId('button', 'map-merge-apply');
    await invokeHandler(apply.props, 'onClick');

    expect(useMapMergeDialogStore.getState().status).toBeNull();
    expect(useMapMergeDialogStore.getState().error).toBe(
      'Duplicate entity id "cw_1" in shard-0.txt.',
    );
    expect(useMapMergeDialogStore.getState().busy).toBe(false);
    const html = renderToStaticMarkup(<MapMergeDialog />);
    expect(html).toContain('data-testid="map-merge-error"');
    expect(html).toContain('Duplicate entity id');
    expect(html).not.toContain('data-testid="map-merge-status"');
  });

  it('opens the merge dialog from the toolbox button', () => {
    renderForCapture(<ToolboxPanel />);

    const button = capturedByTestId('button', 'toolbox-map-merge');
    expect(button.props.disabled).toBe(false);
    invokeHandler(button.props, 'onClick');

    expect(useMapMergeDialogStore.getState().open).toBe(true);
  });
});
