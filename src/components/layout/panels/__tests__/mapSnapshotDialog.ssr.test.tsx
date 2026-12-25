import React from 'react';
import type * as JsxDevRuntime from 'react/jsx-dev-runtime';
import type * as JsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useApolloMapStore } from '@/store/apolloMapStore';
import { useLicenseStore } from '@/store/licenseStore';
import { useMapStore } from '@/store/mapStore';
import { useTaskProgressStore } from '@/store/taskProgressStore';
import { MapSnapshotDialog, useMapSnapshotDialogStore } from '../MapSnapshotDialog';
import { ToolboxPanel } from '../ToolboxPanel';

const importFileMock = vi.hoisted(() => vi.fn());

vi.mock('@/application/mapIO', () => ({
  importFile: importFileMock,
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

const editableLicenseState = {
  status: 'trial' as const,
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
  useMapSnapshotDialogStore.setState({
    open: false,
    selectedFile: null,
    error: null,
    busy: false,
  });
  useMapStore.setState({ entities: new Map() });
  useTaskProgressStore.setState({ activeTask: null });
  useApolloMapStore.getState().clear();
  useLicenseStore.setState({
    state: editableLicenseState,
    initialized: true,
    promptActivation: vi.fn(),
  });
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

function capturedByTestId(type: string, testId: string) {
  return capturedElement(type, (props) => props['data-testid'] === testId);
}

function snapshotFile(name = 'snapshot.pb.txt') {
  return new File(['map_name: "test"'], name, { type: 'text/plain' });
}

beforeEach(() => {
  vi.restoreAllMocks();
  importFileMock.mockReset();
  resetStores();
  mockClientStoreSnapshot();
});

afterEach(() => {
  vi.restoreAllMocks();
  resetStores();
});

describe('MapSnapshotDialog', () => {
  it('renders the toolbox snapshot action and opens the dialog on click', () => {
    const html = renderForCapture(<ToolboxPanel />);

    expect(html).toContain('data-testid="toolbox-map-snapshot"');
    expect(html).toContain('Apply exact map snapshot…');
    expect(html).not.toContain('data-testid="map-snapshot-dialog"');

    const button = capturedByTestId('button', 'toolbox-map-snapshot');
    expect(button.props.disabled).toBe(false);
    const onClick = button.props.onClick;
    if (typeof onClick !== 'function') throw new Error('expected snapshot button handler');
    onClick();

    expect(useMapSnapshotDialogStore.getState().open).toBe(true);
    const openHtml = renderForCapture(<ToolboxPanel />);

    expect(openHtml).toContain('role="dialog"');
    expect(openHtml).toContain('data-testid="map-snapshot-dialog"');
    expect(openHtml).toContain('data-testid="map-snapshot-file"');
    expect(openHtml).toContain('type="file"');
    expect(openHtml).toContain('accept=".txt,.pb.txt,.bin"');
    expect(openHtml).toContain('data-testid="map-snapshot-apply"');
    expect(openHtml).toContain('Apply snapshot');
    expect(openHtml).toContain('data-testid="map-snapshot-cancel"');
  });

  it('closes the dialog on cancel', () => {
    useMapSnapshotDialogStore.getState().openDialog();
    renderForCapture(<ToolboxPanel />);

    const cancel = capturedByTestId('button', 'map-snapshot-cancel');
    const onClick = cancel.props.onClick;
    if (typeof onClick !== 'function') throw new Error('expected cancel handler');
    onClick();

    expect(useMapSnapshotDialogStore.getState().open).toBe(false);
    expect(renderToStaticMarkup(<ToolboxPanel />)).not.toContain('map-snapshot-dialog');
  });

  it('shows an error when applying without a selected file', async () => {
    useMapSnapshotDialogStore.getState().openDialog();
    renderForCapture(<MapSnapshotDialog />);

    const apply = capturedByTestId('button', 'map-snapshot-apply');
    const onClick = apply.props.onClick;
    if (typeof onClick !== 'function') throw new Error('expected apply handler');
    await onClick();

    expect(importFileMock).not.toHaveBeenCalled();
    expect(useMapSnapshotDialogStore.getState().error).toBe('Choose a map snapshot file first.');

    const html = renderToStaticMarkup(<MapSnapshotDialog />);
    expect(html).toContain('data-testid="map-snapshot-error"');
    expect(html).toContain('Choose a map snapshot file first.');
  });

  it('imports the selected file through importFile and closes on success', async () => {
    useMapSnapshotDialogStore.getState().openDialog();
    renderForCapture(<MapSnapshotDialog />);

    const file = snapshotFile();
    const input = capturedByTestId('input', 'map-snapshot-file');
    const onChange = input.props.onChange;
    if (typeof onChange !== 'function') throw new Error('expected file input handler');
    onChange({ target: { files: [file] } });

    expect(useMapSnapshotDialogStore.getState().selectedFile).toBe(file);
    expect(useMapSnapshotDialogStore.getState().error).toBeNull();

    importFileMock.mockResolvedValue({ source: 'imported' });
    renderForCapture(<MapSnapshotDialog />);
    const apply = capturedByTestId('button', 'map-snapshot-apply');
    const onClick = apply.props.onClick;
    if (typeof onClick !== 'function') throw new Error('expected apply handler');
    await onClick();

    expect(importFileMock).toHaveBeenCalledWith(file);
    expect(useMapSnapshotDialogStore.getState().open).toBe(false);
    expect(renderToStaticMarkup(<MapSnapshotDialog />)).toBe('');
  });

  it('keeps the dialog open and surfaces the import error when importFile returns null', async () => {
    useMapSnapshotDialogStore.getState().openDialog();
    useMapSnapshotDialogStore.getState().setSelectedFile(snapshotFile());
    useApolloMapStore.getState().setError('unsupported snapshot file');
    importFileMock.mockResolvedValue(null);
    renderForCapture(<MapSnapshotDialog />);

    const apply = capturedByTestId('button', 'map-snapshot-apply');
    const onClick = apply.props.onClick;
    if (typeof onClick !== 'function') throw new Error('expected apply handler');
    await onClick();

    expect(useMapSnapshotDialogStore.getState().open).toBe(true);
    expect(useMapSnapshotDialogStore.getState().busy).toBe(false);
    const html = renderToStaticMarkup(<MapSnapshotDialog />);
    expect(html).toContain('data-testid="map-snapshot-error"');
    expect(html).toContain('unsupported snapshot file');
  });

  it('keeps the dialog open and surfaces thrown import errors', async () => {
    useMapSnapshotDialogStore.getState().openDialog();
    useMapSnapshotDialogStore.getState().setSelectedFile(snapshotFile());
    importFileMock.mockRejectedValue(new Error('decode boom'));
    renderForCapture(<MapSnapshotDialog />);

    const apply = capturedByTestId('button', 'map-snapshot-apply');
    const onClick = apply.props.onClick;
    if (typeof onClick !== 'function') throw new Error('expected apply handler');
    await onClick();

    expect(useMapSnapshotDialogStore.getState().open).toBe(true);
    expect(useMapSnapshotDialogStore.getState().error).toBe('decode boom');
    expect(renderToStaticMarkup(<MapSnapshotDialog />)).toContain('decode boom');
  });

  it('disables apply while an import is busy', () => {
    useMapSnapshotDialogStore.getState().openDialog();
    useMapSnapshotDialogStore.getState().setSelectedFile(snapshotFile());
    useMapSnapshotDialogStore.getState().setBusy(true);
    renderForCapture(<MapSnapshotDialog />);

    expect(capturedByTestId('button', 'map-snapshot-apply').props.disabled).toBe(true);
    expect(capturedByTestId('button', 'map-snapshot-cancel').props.disabled).toBe(true);
    expect(capturedByTestId('input', 'map-snapshot-file').props.disabled).toBe(true);
  });
});
