/**
 * Unit tests for useDrawCommit geometry-validation logic.
 *
 * The hook fires `commitEntity` when the FSM transitions from any draw state
 * to 'idle'. The entity is only committed when the geometry meets a minimum
 * point/anchor count. We test the `hasGeometry` decision matrix — the exact
 * conditions inside `commitEntity` — in isolation without needing a real
 * React renderer, MapStore, or MapLibre instance.
 *
 * Minimum-count table (from commitEntity source):
 *   drawBezier      anchors.length >= 2
 *   drawArc         points.length  >= 3
 *   drawRotatedRect points.length  >= 3
 *   drawPolygon     points.length  >= 3
 *   drawPolyline    points.length  >= 2
 *   drawCatmullRom  points.length  >= 2
 */

import { beforeEach, describe, it, expect, vi } from 'vitest';
import { createActor } from 'xstate';
import type { LngLat, BezierAnchor } from '@/core/geometry/interpolate';
import { editorMachine, isDrawingState } from '@/core/fsm/editorMachine';
import type { LaneEntity } from '@/types/apollo';
import { useMapStore } from '@/stores/mapStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useUIStore } from '@/stores/uiStore';
import {
  commitDrawnEntity,
  hasGeometryForState as hasGeometry,
  installDrawCommitSubscription,
} from '../useDrawCommit';

const P: LngLat = [0, 0]; // placeholder point
const P1: LngLat = [0.00001, 0];
const P2: LngLat = [0.00002, 0];
const P_UP: LngLat = [0.00001, 0.00001];
const A: BezierAnchor = { point: P, handleIn: null, handleOut: null }; // placeholder anchor
const B: BezierAnchor = { point: P1, handleIn: null, handleOut: null };
const initialUIState = useUIStore.getState();
const initialSettingsState = useSettingsStore.getState();

beforeEach(() => {
  useMapStore.setState({ entities: new Map() });
  useMapStore.temporal.getState().clear();
  useUIStore.setState(initialUIState, true);
  useSettingsStore.setState(initialSettingsState, true);
});

// ---------------------------------------------------------------------------
// Tests per draw state
// ---------------------------------------------------------------------------

describe('hasGeometry — drawPolyline', () => {
  it('false with 0 points', () => expect(hasGeometry('drawPolyline', [], [])).toBe(false));
  it('false with 1 point', () => expect(hasGeometry('drawPolyline', [P], [])).toBe(false));
  it('true with 2 points (minimum)', () =>
    expect(hasGeometry('drawPolyline', [P, P1], [])).toBe(true));
  it('false with near-duplicate 2 points', () =>
    expect(hasGeometry('drawPolyline', [P, [0.000001, 0]], [])).toBe(false));
  it('true with 5 points', () =>
    expect(hasGeometry('drawPolyline', [P, P1, P2, [0.00003, 0], [0.00004, 0]], [])).toBe(true));
});

describe('hasGeometry — drawCatmullRom', () => {
  it('false with 0 points', () => expect(hasGeometry('drawCatmullRom', [], [])).toBe(false));
  it('false with 1 point', () => expect(hasGeometry('drawCatmullRom', [P], [])).toBe(false));
  it('true with 2 points (minimum)', () =>
    expect(hasGeometry('drawCatmullRom', [P, P1], [])).toBe(true));
  it('true with 3 points', () => expect(hasGeometry('drawCatmullRom', [P, P1, P2], [])).toBe(true));
});

describe('hasGeometry — drawBezier', () => {
  it('false with 0 anchors', () => expect(hasGeometry('drawBezier', [], [])).toBe(false));
  it('false with 1 anchor', () => expect(hasGeometry('drawBezier', [], [A])).toBe(false));
  it('false with duplicate anchors', () =>
    expect(hasGeometry('drawBezier', [], [A, A])).toBe(false));
  it('true with 2 distinct anchors (minimum)', () =>
    expect(hasGeometry('drawBezier', [], [A, B])).toBe(true));
  it('true with 4 anchors', () => expect(hasGeometry('drawBezier', [], [A, B, A, B])).toBe(true));
  it('points count is irrelevant for bezier', () => {
    // Even with 10 points, bezier needs anchors.
    expect(hasGeometry('drawBezier', [P, P, P, P, P, P, P, P, P, P], [])).toBe(false);
    expect(hasGeometry('drawBezier', [P, P, P, P, P, P, P, P, P, P], [A, B])).toBe(true);
  });
});

describe('hasGeometry — drawArc', () => {
  it('false with 0 points', () => expect(hasGeometry('drawArc', [], [])).toBe(false));
  it('false with 1 point', () => expect(hasGeometry('drawArc', [P], [])).toBe(false));
  it('false with 2 points', () => expect(hasGeometry('drawArc', [P, P], [])).toBe(false));
  it('true with 3 points (minimum)', () =>
    expect(hasGeometry('drawArc', [P, P_UP, P1], [])).toBe(true));
  it('true with 4 points', () => expect(hasGeometry('drawArc', [P, P_UP, P1, P2], [])).toBe(true));
  it('false with collinear points', () =>
    expect(hasGeometry('drawArc', [P, P1, P2], [])).toBe(false));
});

describe('hasGeometry — drawRotatedRect', () => {
  it('false with 2 points', () => expect(hasGeometry('drawRotatedRect', [P, P], [])).toBe(false));
  it('true with 3 points (minimum)', () =>
    expect(hasGeometry('drawRotatedRect', [P, P1, P_UP], [])).toBe(true));
  it('false with zero width', () =>
    expect(hasGeometry('drawRotatedRect', [P, P1, P2], [])).toBe(false));
});

describe('hasGeometry — drawPolygon', () => {
  it('false with 2 points', () => expect(hasGeometry('drawPolygon', [P, P], [])).toBe(false));
  it('true with 3 points (minimum)', () =>
    expect(hasGeometry('drawPolygon', [P, P1, P_UP], [])).toBe(true));
  it('true with 6 points', () =>
    expect(
      hasGeometry('drawPolygon', [P, P1, P_UP, P2, [0.00003, 0.00001], [0.00004, 0]], []),
    ).toBe(true));
  it('false with collinear points', () =>
    expect(hasGeometry('drawPolygon', [P, P1, P2], [])).toBe(false));
});

describe('hasGeometry — non-draw states always return false', () => {
  it('idle with many points returns false', () =>
    expect(hasGeometry('idle', [P, P, P], [A, A])).toBe(false));
  it('selected with many points returns false', () =>
    expect(hasGeometry('selected', [P, P, P], [A, A])).toBe(false));
  it('editingPoint returns false', () =>
    expect(hasGeometry('editingPoint', [P, P, P], [A, A])).toBe(false));
});

// ---------------------------------------------------------------------------
// Transition contract: commit fires only on draw→idle, not idle→idle
// ---------------------------------------------------------------------------

describe('commit transition guard (idle←drawX)', () => {
  it('only triggers when prevState was a draw state and nextState is idle', () => {
    const transitions: Array<{ prev: string; next: string; shouldCommit: boolean }> = [
      { prev: 'drawPolyline', next: 'idle', shouldCommit: true },
      { prev: 'drawBezier', next: 'idle', shouldCommit: true },
      { prev: 'idle', next: 'idle', shouldCommit: false },
      { prev: 'selected', next: 'idle', shouldCommit: false },
      { prev: 'drawPolyline', next: 'selected', shouldCommit: false },
      { prev: 'editingPoint', next: 'idle', shouldCommit: false },
    ];

    for (const { prev, next, shouldCommit } of transitions) {
      const result = next === 'idle' && isDrawingState(prev);
      expect(result).toBe(shouldCommit);
    }
  });
});

describe('commitDrawnEntity', () => {
  it('adds a primitive entity when geometry is drawable and the target layer is interactive', () => {
    commitDrawnEntity('drawPolyline', [P, P1], [], null);

    const entities = Array.from(useMapStore.getState().entities.values());
    expect(entities).toHaveLength(1);
    expect(entities[0]).toMatchObject({
      entityType: 'polyline',
      points: [
        { x: P[0], y: P[1] },
        { x: P1[0], y: P1[1] },
      ],
    });
  });

  it('does not add invalid geometry', () => {
    const result = commitDrawnEntity('drawPolyline', [P], [], null);

    expect(useMapStore.getState().entities.size).toBe(0);
    expect(result).toEqual({ created: 0, added: 0 });
  });

  it('does not add an entity when its layer is locked', () => {
    useUIStore.getState().setLayerLocked('polyline', true);

    const result = commitDrawnEntity('drawPolyline', [P, P1], [], null);

    expect(useMapStore.getState().entities.size).toBe(0);
    expect(result).toEqual({ created: 1, added: 0 });
  });

  it('commits every lane of the selected template as one undoable batch with topology links', () => {
    const start: BezierAnchor = {
      point: [116.4, 39.9],
      handleIn: null,
      handleOut: null,
    };
    const end: BezierAnchor = {
      point: [116.401, 39.9],
      handleIn: null,
      handleOut: null,
    };
    useUIStore.getState().setLaneDirection('twoWay');
    useUIStore.getState().setLaneCount(2);

    commitDrawnEntity('drawBezier', [], [start, end], 'lane');

    const lanes = Array.from(useMapStore.getState().entities.values()).filter(
      (entity): entity is LaneEntity => entity.entityType === 'lane',
    );
    expect(lanes).toHaveLength(2);
    const [left, right] = lanes as [LaneEntity, LaneEntity];
    expect(left.leftNeighborReverseIds).toContain(right.id);
    expect(right.leftNeighborReverseIds).toContain(left.id);

    useMapStore.temporal.getState().undo();
    expect(useMapStore.getState().entities.size).toBe(0);
  });
});

describe('installDrawCommitSubscription', () => {
  function snapshot(value: string, overrides: Record<string, unknown> = {}) {
    return {
      value,
      context: {
        drawPoints: [],
        bezierAnchors: [],
        activeElement: null,
        ...overrides,
      },
    };
  }

  type DrawCommitSnapshot = ReturnType<typeof snapshot>;

  function actorStub(initialState = 'drawPolyline') {
    let listener: ((next: DrawCommitSnapshot) => void) | null = null;
    const unsubscribe = vi.fn();
    const actor = {
      getSnapshot: vi.fn(() => snapshot(initialState)),
      subscribe: vi.fn((fn: typeof listener) => {
        listener = fn;
        return { unsubscribe };
      }),
      send: vi.fn(),
      emit(next: DrawCommitSnapshot) {
        listener?.(next);
      },
      unsubscribe,
    };
    return actor;
  }

  it('commits post-transition geometry and sends RESET on draw-to-idle', () => {
    const actor = actorStub('drawPolyline');
    installDrawCommitSubscription(actor as never);

    actor.emit(snapshot('idle', { drawPoints: [P, P1] }));

    expect(useMapStore.getState().entities.size).toBe(1);
    expect(actor.send).toHaveBeenCalledWith({ type: 'RESET' });
  });

  it('does not commit when the next state is not idle', () => {
    const actor = actorStub('drawPolyline');
    installDrawCommitSubscription(actor as never);

    actor.emit(snapshot('selected', { drawPoints: [P, P1] }));

    expect(useMapStore.getState().entities.size).toBe(0);
    expect(actor.send).not.toHaveBeenCalled();
  });

  it('updates the previous snapshot after ignored transitions', () => {
    const actor = actorStub('selected');
    installDrawCommitSubscription(actor as never);

    actor.emit(snapshot('drawPolyline'));
    actor.emit(snapshot('idle', { drawPoints: [P, P1] }));

    expect(useMapStore.getState().entities.size).toBe(1);
    expect(actor.send).toHaveBeenCalledWith({ type: 'RESET' });
  });

  it('unsubscribes from the actor on cleanup', () => {
    const actor = actorStub('drawPolyline');

    const cleanup = installDrawCommitSubscription(actor as never);
    cleanup();

    expect(actor.unsubscribe).toHaveBeenCalledTimes(1);
  });

  it('shows a warning notice when the post-transition draft is not drawable', () => {
    const actor = actorStub('drawBezier');
    installDrawCommitSubscription(actor as never);

    actor.emit(
      snapshot('idle', {
        bezierAnchors: [
          { point: [1, 1], handleIn: null, handleOut: null },
          { point: [1, 1.000001], handleIn: null, handleOut: null },
        ],
      }),
    );

    expect(useMapStore.getState().entities.size).toBe(0);
    expect(actor.send).toHaveBeenCalledWith({ type: 'RESET' });
    const notice = useUIStore.getState().statusNotice;
    expect(notice?.tone).toBe('warn');
    expect(notice?.message).toContain('0.5 m');
  });

  it('shows a notice when the target layer is locked and nothing is added', () => {
    useUIStore.getState().setLayerLocked('polyline', true);
    const actor = actorStub('drawPolyline');
    installDrawCommitSubscription(actor as never);

    actor.emit(snapshot('idle', { drawPoints: [P, P1] }));

    expect(useMapStore.getState().entities.size).toBe(0);
    expect(useUIStore.getState().statusNotice?.message).toContain('locked');
  });

  it('shows no notice when a valid draft commits', () => {
    const actor = actorStub('drawPolyline');
    installDrawCommitSubscription(actor as never);

    actor.emit(snapshot('idle', { drawPoints: [P, P1] }));

    expect(useMapStore.getState().entities.size).toBe(1);
    expect(useUIStore.getState().statusNotice).toBeNull();
  });

  it('re-arms the same tool and element after a valid commit when drawKeepTool is on', () => {
    useUIStore.getState().setDrawKeepTool(true);
    const actor = actorStub('drawBezier');
    installDrawCommitSubscription(actor as never);

    actor.emit(
      snapshot('idle', {
        bezierAnchors: [A, B],
        activeElement: 'lane',
      }),
    );

    expect(useMapStore.getState().entities.size).toBe(1);
    expect(actor.send).toHaveBeenNthCalledWith(1, { type: 'RESET' });
    expect(actor.send).toHaveBeenNthCalledWith(2, {
      type: 'SELECT_TOOL',
      tool: 'drawBezier',
      element: 'lane',
    });
  });

  it('returns to idle after a valid commit when drawKeepTool is off', () => {
    expect(useUIStore.getState().drawKeepTool).toBe(false);
    const actor = actorStub('drawBezier');
    installDrawCommitSubscription(actor as never);

    actor.emit(
      snapshot('idle', {
        bezierAnchors: [A, B],
        activeElement: 'lane',
      }),
    );

    expect(useMapStore.getState().entities.size).toBe(1);
    expect(actor.send).toHaveBeenCalledTimes(1);
    expect(actor.send).toHaveBeenCalledWith({ type: 'RESET' });
  });

  it('does not re-arm an invalid draft even when drawKeepTool is on', () => {
    useUIStore.getState().setDrawKeepTool(true);
    const actor = actorStub('drawBezier');
    installDrawCommitSubscription(actor as never);

    actor.emit(
      snapshot('idle', {
        bezierAnchors: [
          { point: [1, 1], handleIn: null, handleOut: null },
          { point: [1, 1.000001], handleIn: null, handleOut: null },
        ],
        activeElement: 'lane',
      }),
    );

    expect(useMapStore.getState().entities.size).toBe(0);
    expect(useUIStore.getState().statusNotice?.tone).toBe('warn');
    expect(actor.send).toHaveBeenCalledTimes(1);
    expect(actor.send).toHaveBeenCalledWith({ type: 'RESET' });
  });

  it('does not re-arm when the target layer is locked', () => {
    useUIStore.getState().setDrawKeepTool(true);
    useUIStore.getState().setLayerLocked('lane', true);
    const actor = actorStub('drawBezier');
    installDrawCommitSubscription(actor as never);

    actor.emit(snapshot('idle', { bezierAnchors: [A, B], activeElement: 'lane' }));

    expect(useMapStore.getState().entities.size).toBe(0);
    expect(useUIStore.getState().statusNotice?.message).toContain('locked');
    expect(actor.send).toHaveBeenCalledTimes(1);
    expect(actor.send).toHaveBeenCalledWith({ type: 'RESET' });
  });

  it('does not re-arm when the app has switched to scene mode', () => {
    useUIStore.getState().setDrawKeepTool(true);
    useUIStore.getState().setAppMode('scene');
    const actor = actorStub('drawPolyline');
    installDrawCommitSubscription(actor as never);

    actor.emit(snapshot('idle', { drawPoints: [P, P1] }));

    expect(useMapStore.getState().entities.size).toBe(1);
    expect(actor.send).toHaveBeenCalledTimes(1);
    expect(actor.send).toHaveBeenCalledWith({ type: 'RESET' });
  });

  it('re-arms with no active element for primitive draw tools', () => {
    useUIStore.getState().setDrawKeepTool(true);
    const actor = actorStub('drawPolygon');
    installDrawCommitSubscription(actor as never);

    actor.emit(
      snapshot('idle', {
        drawPoints: [
          [0, 0],
          [0.00001, 0],
          [0.00001, 0.00001],
        ],
      }),
    );

    expect(useMapStore.getState().entities.size).toBe(1);
    expect(actor.send).toHaveBeenNthCalledWith(2, {
      type: 'SELECT_TOOL',
      tool: 'drawPolygon',
      element: undefined,
    });
  });
});

describe('sticky draw mode with the real editorMachine', () => {
  it('commits repeatedly without re-selecting the tool, and CANCEL exits', () => {
    useUIStore.getState().setDrawKeepTool(true);
    const actor = createActor(editorMachine);
    actor.start();
    const cleanup = installDrawCommitSubscription(actor);

    actor.send({ type: 'SELECT_TOOL', tool: 'drawBezier', element: 'lane' });
    const drawLane = (x: number) => {
      actor.send({ type: 'MOUSE_DOWN', point: [x, 0] });
      actor.send({ type: 'MOUSE_UP', point: [x, 0] });
      actor.send({ type: 'MOUSE_DOWN', point: [x + 0.00001, 0] });
      actor.send({ type: 'MOUSE_UP', point: [x + 0.00001, 0] });
      actor.send({ type: 'CONFIRM' });
    };

    drawLane(0);
    expect(useMapStore.getState().entities.size).toBe(1);
    expect(actor.getSnapshot().value).toBe('drawBezier');
    expect(actor.getSnapshot().context.activeElement).toBe('lane');
    expect(actor.getSnapshot().context.bezierAnchors).toEqual([]);

    drawLane(0.001);
    expect(useMapStore.getState().entities.size).toBe(2);
    expect(actor.getSnapshot().value).toBe('drawBezier');
    expect(actor.getSnapshot().context.activeElement).toBe('lane');

    // Undo/redo stay independent of the armed draw state.
    useMapStore.temporal.getState().undo();
    expect(useMapStore.getState().entities.size).toBe(1);
    useMapStore.temporal.getState().redo();
    expect(useMapStore.getState().entities.size).toBe(2);
    expect(actor.getSnapshot().value).toBe('drawBezier');

    actor.send({ type: 'CANCEL' });
    expect(actor.getSnapshot().value).toBe('idle');
    expect(actor.getSnapshot().context.activeElement).toBeNull();
    expect(actor.getSnapshot().context.bezierAnchors).toEqual([]);

    cleanup();
    actor.stop();
  });

  it('returns to idle after a valid commit when drawKeepTool is off', () => {
    const actor = createActor(editorMachine);
    actor.start();
    const cleanup = installDrawCommitSubscription(actor);

    actor.send({ type: 'SELECT_TOOL', tool: 'drawBezier', element: 'lane' });
    actor.send({ type: 'MOUSE_DOWN', point: [0, 0] });
    actor.send({ type: 'MOUSE_UP', point: [0, 0] });
    actor.send({ type: 'MOUSE_DOWN', point: [0.00001, 0] });
    actor.send({ type: 'MOUSE_UP', point: [0.00001, 0] });
    actor.send({ type: 'CONFIRM' });

    expect(useMapStore.getState().entities.size).toBe(1);
    expect(actor.getSnapshot().value).toBe('idle');
    expect(actor.getSnapshot().context.activeElement).toBeNull();

    cleanup();
    actor.stop();
  });
});
