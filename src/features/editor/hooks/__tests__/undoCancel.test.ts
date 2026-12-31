/**
 * R1 regression test — verify undo/redo flushes FSM state before time-traveling.
 *
 * Bug: zundo only partializes `mapStore.entities`. Ctrl+Z mid-draw rolls back
 * entities while FSM still holds stale drawPoints/dragPointIndex. Next
 * CONFIRM/DRAG_END writes corrupted data.
 *
 * Fix: dispatcher wraps undo/redo to send { type: 'CANCEL' } to the FSM
 * actor first. This unit test guards the ordering — CANCEL must be observed
 * strictly before temporal.undo/redo is invoked.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { buildActionHandlers, createActionExecutor } from '../useActionDispatcher';
import { useUIStore } from '@/stores/uiStore';

// Mock the temporal/store singletons before importing the dispatcher so the
// module-level references resolve to our spies.
const temporalUndo = vi.fn();
const temporalRedo = vi.fn();

vi.mock('@/stores/mapStore', () => ({
  useMapStore: Object.assign(
    vi.fn(() => ({ entities: new Map() })),
    {
      getState: vi.fn(() => ({ entities: new Map() })),
      temporal: {
        getState: vi.fn(() => ({
          undo: temporalUndo,
          redo: temporalRedo,
        })),
      },
    },
  ),
}));

vi.mock('@/stores/uiStore', () => ({
  useUIStore: Object.assign(
    vi.fn(() => false),
    {
      getState: vi.fn(() => ({
        appMode: 'drawing',
        drawKeepTool: false,
        toggleGrid: vi.fn(),
        toggleSnap: vi.fn(),
        connectMode: { active: false },
        boundaryBrush: { active: false },
      })),
    },
  ),
}));

vi.mock('@/stores/editableGuard', () => ({
  assertEditable: vi.fn(() => true),
}));

describe('R1 undo/redo FSM closure', () => {
  beforeEach(() => {
    temporalUndo.mockClear();
    temporalRedo.mockClear();
  });

  it('sends CANCEL to the FSM actor before calling temporal.undo() in non-drawing states', () => {
    const callLog: string[] = [];

    const actorRef = {
      send: vi.fn((event: { type: string }) => {
        callLog.push(`send:${event.type}`);
      }),
      getSnapshot: vi.fn(() => ({ value: 'selected', context: {} })),
    };

    temporalUndo.mockImplementation(() => {
      callLog.push('temporal.undo');
    });
    temporalRedo.mockImplementation(() => {
      callLog.push('temporal.redo');
    });

    const execute = createActionExecutor(
      buildActionHandlers({
        actorRef: actorRef as never,
        onOpenCommandPalette: vi.fn(),
        onOpenSettings: vi.fn(),
        onOpenAbout: vi.fn(),
        onResetLayout: vi.fn(),
        onToggleWorkspaceView: vi.fn(),
        getWorkspaceViewState: vi.fn(() => false),
      }),
    );

    execute('undo');
    expect(callLog).toEqual(['send:CANCEL', 'temporal.undo']);

    callLog.length = 0;
    execute('redo');
    expect(callLog).toEqual(['send:CANCEL', 'temporal.redo']);
  });

  it('removes the last placed vertex instead of cancelling when the FSM is drawing with a draft', () => {
    const sendCalls: { type: string }[] = [];
    const actorRef = {
      send: vi.fn((event: { type: string }) => sendCalls.push(event)),
      getSnapshot: vi.fn(() => ({
        value: 'drawBezier',
        context: { drawPoints: [], bezierAnchors: [{ point: [0, 0] }] },
      })),
    };

    const execute = createActionExecutor(
      buildActionHandlers({
        actorRef: actorRef as never,
        onOpenCommandPalette: vi.fn(),
        onOpenSettings: vi.fn(),
        onOpenAbout: vi.fn(),
        onResetLayout: vi.fn(),
        onToggleWorkspaceView: vi.fn(),
        getWorkspaceViewState: vi.fn(() => false),
      }),
    );

    execute('undo');
    expect(sendCalls).toEqual([{ type: 'REMOVE_LAST_POINT' }]);
    expect(temporalUndo).not.toHaveBeenCalled();
  });

  it('falls through to map undo when sticky draw mode is armed with an empty draft', () => {
    vi.mocked(useUIStore.getState).mockReturnValue({
      appMode: 'drawing',
      drawKeepTool: true,
    } as never);
    const callLog: string[] = [];
    const actorRef = {
      send: vi.fn((event: { type: string }) => callLog.push(`send:${event.type}`)),
      getSnapshot: vi.fn(() => ({
        value: 'drawBezier',
        context: { drawPoints: [], bezierAnchors: [] },
      })),
    };
    temporalUndo.mockImplementation(() => {
      callLog.push('temporal.undo');
    });

    const execute = createActionExecutor(
      buildActionHandlers({
        actorRef: actorRef as never,
        onOpenCommandPalette: vi.fn(),
        onOpenSettings: vi.fn(),
        onOpenAbout: vi.fn(),
        onResetLayout: vi.fn(),
        onToggleWorkspaceView: vi.fn(),
        getWorkspaceViewState: vi.fn(() => false),
      }),
    );

    execute('undo');
    expect(callLog).toEqual(['send:CANCEL', 'temporal.undo']);
    expect(temporalUndo).toHaveBeenCalledTimes(1);
  });

  it('idle-state undo still invokes temporal.undo (CANCEL is a no-op in idle)', () => {
    const sendCalls: { type: string }[] = [];
    const actorRef = {
      send: vi.fn((e) => sendCalls.push(e)),
      getSnapshot: vi.fn(() => ({ value: 'idle', context: {} })),
    };

    const execute = createActionExecutor(
      buildActionHandlers({
        actorRef: actorRef as never,
        onOpenCommandPalette: vi.fn(),
        onOpenSettings: vi.fn(),
        onOpenAbout: vi.fn(),
        onResetLayout: vi.fn(),
        onToggleWorkspaceView: vi.fn(),
        getWorkspaceViewState: vi.fn(() => false),
      }),
    );

    execute('undo');
    expect(sendCalls).toEqual([{ type: 'CANCEL' }]);
    expect(temporalUndo).toHaveBeenCalledTimes(1);
  });
});
