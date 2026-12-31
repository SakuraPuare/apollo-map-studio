import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TaskProgressOverlay } from '../TaskProgressOverlay';
import { useTaskProgressStore } from '@/stores/taskProgressStore';
import { useProjDialogStore } from '@/stores/projDialogStore';
import { useLicenseStore } from '@/stores/licenseStore';
import { assertEditable } from '@/stores/editableGuard';
import type { LicenseState } from '@/api/license-bridge';

const NOW = Date.UTC(2026, 0, 1, 0, 0, 0);

function mockClientStoreSnapshot() {
  vi.spyOn(React, 'useSyncExternalStore').mockImplementation(((
    _subscribe: unknown,
    getSnapshot: () => unknown,
  ) => getSnapshot()) as typeof React.useSyncExternalStore);
}

beforeEach(() => {
  vi.spyOn(Date, 'now').mockReturnValue(NOW);
  mockClientStoreSnapshot();
  useProjDialogStore.setState({ pending: false, resolver: null });
  useTaskProgressStore.setState({ activeTask: null });
});

afterEach(() => {
  vi.restoreAllMocks();
  useTaskProgressStore.setState({ activeTask: null });
});

describe('TaskProgressOverlay (non-blocking card)', () => {
  it('renders a pointer-transparent floating card with stage, counts and ETA', () => {
    useTaskProgressStore.setState({
      activeTask: {
        id: 'cold-layer-sync',
        label: 'Rendering map layers',
        progress: 0.5,
        stage: 'render',
        processed: 1200,
        total: 2400,
        unit: 'entities',
        startedAt: NOW - 10_000,
        visibleAfterMs: 0,
        blocksEditing: true,
      },
    });

    const html = renderToStaticMarkup(<TaskProgressOverlay />);

    expect(html).toContain('pointer-events-none');
    expect(html).not.toContain('fixed inset-0');
    expect(html).not.toContain('bg-black/45');
    expect(html).toContain('Rendering map layers');
    expect(html).toContain('1,200 / 2,400 entities');
    expect(html).toContain('~10s remaining');
    expect(html).toContain('Pan and zoom stay available');
    expect(html).toContain('data-testid="task-progress-card"');
  });

  it('hides when a projection dialog is pending', () => {
    useProjDialogStore.setState({ pending: true, resolver: () => {} });
    useTaskProgressStore.setState({
      activeTask: {
        id: 't',
        label: 'Loading',
        progress: 0.5,
        startedAt: NOW,
        visibleAfterMs: 0,
      },
    });
    expect(renderToStaticMarkup(<TaskProgressOverlay />)).toBe('');
  });
});

describe('edit blocking during map tasks', () => {
  const editable: LicenseState = {
    status: 'trial',
    canEdit: true,
    machineCode: 'm',
    trialStart: 0,
    trialEnd: 1,
    daysRemaining: 1,
    hoursRemaining: 1,
    license: null,
    checkedAt: 0,
    reason: '',
  };

  it('rejects edits without triggering the license prompt while a blocking task runs', () => {
    const promptActivation = vi.fn();
    useLicenseStore.setState({ state: editable, initialized: true, promptActivation });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    useTaskProgressStore.setState({
      activeTask: {
        id: 'apollo-import',
        label: 'Importing',
        progress: 0.5,
        startedAt: NOW,
        visibleAfterMs: 0,
        blocksEditing: true,
      },
    });

    expect(assertEditable('addEntity')).toBe(false);
    expect(promptActivation).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('Blocked addEntity: map task in progress'),
    );
  });

  it('allows edits when only a non-blocking task is active', () => {
    useLicenseStore.setState({
      state: editable,
      initialized: true,
      promptActivation: vi.fn(),
    });
    useTaskProgressStore.setState({
      activeTask: {
        id: 'other',
        label: 'Other',
        progress: 0.5,
        startedAt: NOW,
        visibleAfterMs: 0,
      },
    });
    expect(assertEditable('addEntity')).toBe(true);
  });
});
