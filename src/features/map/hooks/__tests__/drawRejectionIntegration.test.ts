import { beforeEach, describe, expect, it } from 'vitest';
import { createActor } from 'xstate';
import { editorMachine } from '@/core/fsm/editorMachine';
import { createRouterContext, createMapEventHandlers } from '../mapEventRouter/eventHandlers';
import { installDrawCommitSubscription } from '@/features/editor/hooks/useDrawCommit';
import { useMapStore } from '@/stores/mapStore';
import { useUIStore } from '@/stores/uiStore';

const initialUIState = useUIStore.getState();

beforeEach(() => {
  useUIStore.setState(initialUIState, true);
  useMapStore.setState({ entities: new Map() });
  useMapStore.temporal.getState().clear();
});

const mapStub = {} as never;

describe('draw commit rejection feedback (real editorMachine)', () => {
  it('keeps the bezier draft in the draw state and shows a notice on invalid Enter', () => {
    const actor = createActor(editorMachine);
    actor.start();
    actor.send({ type: 'SELECT_TOOL', tool: 'drawBezier' });
    actor.send({ type: 'MOUSE_DOWN', point: [1, 1] });
    actor.send({ type: 'MOUSE_DOWN', point: [1, 1.000001] });

    const handlers = createMapEventHandlers(createRouterContext(mapStub, actor, { current: null }));
    handlers.onKeyDown({ key: 'Enter', target: null } as KeyboardEvent);

    const snap = actor.getSnapshot();
    expect(snap.value).toBe('drawBezier');
    expect(snap.context.bezierAnchors).toHaveLength(2);
    expect(useUIStore.getState().statusNotice?.tone).toBe('warn');
    expect(useUIStore.getState().statusNotice?.message).toContain('0.5 m');
    expect(useMapStore.getState().entities.size).toBe(0);
    actor.stop();
  });

  it('commits a valid draft on Enter and leaves no rejection notice', () => {
    const actor = createActor(editorMachine);
    actor.start();
    actor.send({ type: 'SELECT_TOOL', tool: 'drawPolyline' });
    actor.send({ type: 'MOUSE_DOWN', point: [0, 0] });
    actor.send({ type: 'MOUSE_DOWN', point: [0.00001, 0] });
    installDrawCommitSubscription(actor);

    const handlers = createMapEventHandlers(createRouterContext(mapStub, actor, { current: null }));
    handlers.onKeyDown({ key: 'Enter', target: null } as KeyboardEvent);

    expect(useMapStore.getState().entities.size).toBe(1);
    expect(useUIStore.getState().statusNotice).toBeNull();
    actor.stop();
  });
});
