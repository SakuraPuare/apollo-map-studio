import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createActor } from 'xstate';
import { editorMachine } from '@/core/fsm/editorMachine';
import { createActionExecutor, buildActionHandlers } from '../useActionDispatcher';
import {
  createMapEventHandlers,
  createRouterContext,
} from '@/features/map/hooks/mapEventRouter/eventHandlers';
import { useLicenseStore } from '@/stores/licenseStore';
import { useMapStore } from '@/stores/mapStore';
import { useTaskProgressStore } from '@/stores/taskProgressStore';
import { useUIStore } from '@/stores/uiStore';
import type { LicenseState } from '@/api/license-bridge';
import type { Curve, LaneEntity, RoadEntity } from '@/types/apollo';
import type { MapEntity } from '@/types/entities';

const CURVE: Curve = {
  segments: [
    {
      lineSegment: {
        points: [
          { x: 0, y: 0 },
          { x: 1, y: 1 },
        ],
      },
    },
  ],
};

const EDITABLE: LicenseState = {
  status: 'trial',
  canEdit: true,
  machineCode: '',
  trialStart: 0,
  trialEnd: 0,
  daysRemaining: 7,
  hoursRemaining: 168,
  license: null,
  checkedAt: 0,
  reason: '',
};

const initialUI = useUIStore.getState();
const initialLicense = useLicenseStore.getState();

function lane(id: string): LaneEntity {
  return {
    id,
    entityType: 'lane',
    centralCurve: CURVE,
    leftBoundary: { curve: CURVE, length: 10, boundaryType: [] },
    rightBoundary: { curve: CURVE, length: 10, boundaryType: [] },
    length: 10,
    type: 'CITY_DRIVING',
    turn: 'NO_TURN',
    direction: 'FORWARD',
    speedLimit: 13.89,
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

function road(id: string): RoadEntity {
  return { id, entityType: 'road', sections: [], junctionId: null, type: 'CITY_ROAD' };
}

function setEntities(entities: MapEntity[]) {
  useMapStore.setState({ entities: new Map(entities.map((entity) => [entity.id, entity])) });
}

function makeMouseEvent(overrides: Record<string, unknown> = {}) {
  return {
    point: { x: 10, y: 10 },
    lngLat: { lng: 116, lat: 30 },
    originalEvent: {
      button: 0,
      buttons: 1,
      shiftKey: false,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      timeStamp: 1,
    },
    preventDefault: vi.fn(),
    ...overrides,
  };
}

async function flushAsync() {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

beforeEach(() => {
  useMapStore.setState({ entities: new Map() });
  useMapStore.temporal.getState().clear();
  useUIStore.setState(initialUI, true);
  useLicenseStore.setState({
    ...initialLicense,
    state: EDITABLE,
    initialized: true,
    promptActivation: vi.fn(),
  });
  useTaskProgressStore.setState({ activeTask: null });
});

afterEach(() => {
  useMapStore.setState({ entities: new Map() });
  useMapStore.temporal.getState().clear();
  useUIStore.setState(initialUI, true);
  vi.restoreAllMocks();
});

describe('modifier-click multi-selection', () => {
  it('adds same-type entities, toggles off, and replaces on a different type', async () => {
    setEntities([lane('lane-1'), lane('lane-2'), road('road-1')]);
    const actor = createActor(editorMachine).start();
    let hitId: string | null = null;
    const bridge = {
      send: vi.fn(() =>
        Promise.resolve({
          type: 'HIT_RESULT',
          hits: hitId
            ? [
                {
                  id: hitId,
                  entityType: useMapStore.getState().entities.get(hitId)?.entityType,
                  distance: 0,
                },
              ]
            : [],
        }),
      ),
    };
    const map = {
      getZoom: vi.fn(() => 18),
      queryRenderedFeatures: vi.fn(() => []),
    };
    const handlers = createMapEventHandlers(
      createRouterContext(map as never, actor as never, { current: bridge as never }),
    );

    hitId = 'lane-1';
    handlers.onClick(makeMouseEvent() as never);
    await flushAsync();
    expect(actor.getSnapshot().context.selectedEntityIds).toEqual(['lane-1']);

    hitId = 'lane-2';
    handlers.onClick(
      makeMouseEvent({
        originalEvent: { ...makeMouseEvent().originalEvent, shiftKey: true },
      }) as never,
    );
    await flushAsync();
    expect(actor.getSnapshot().context.selectedEntityIds).toEqual(['lane-1', 'lane-2']);
    expect(actor.getSnapshot().context.selectedEntityId).toBe('lane-2');

    hitId = 'lane-1';
    handlers.onClick(
      makeMouseEvent({
        originalEvent: { ...makeMouseEvent().originalEvent, ctrlKey: true },
      }) as never,
    );
    await flushAsync();
    expect(actor.getSnapshot().context.selectedEntityIds).toEqual(['lane-2']);

    hitId = 'road-1';
    handlers.onClick(
      makeMouseEvent({
        originalEvent: { ...makeMouseEvent().originalEvent, metaKey: true },
      }) as never,
    );
    await flushAsync();
    expect(actor.getSnapshot().context.selectedEntityIds).toEqual(['road-1']);
    expect(actor.getSnapshot().context.selectedEntityId).toBe('road-1');
  });
});

describe('overlapping click cycling', () => {
  it('cycles through ordered hits on repeated same-spot clicks and wraps around', async () => {
    setEntities([lane('lane-1'), lane('lane-2'), road('road-1')]);
    const actor = createActor(editorMachine).start();
    const hits = [
      { id: 'lane-1', entityType: 'lane', distance: 0 },
      { id: 'lane-2', entityType: 'lane', distance: 1 },
      { id: 'road-1', entityType: 'road', distance: 2 },
    ];
    const bridge = {
      send: vi.fn(() => Promise.resolve({ type: 'HIT_RESULT', hits: hits.slice() })),
    };
    const map = {
      getZoom: vi.fn(() => 18),
      queryRenderedFeatures: vi.fn(() => []),
    };
    const handlers = createMapEventHandlers(
      createRouterContext(map as never, actor as never, { current: bridge as never }),
    );

    handlers.onClick(makeMouseEvent() as never);
    await flushAsync();
    expect(actor.getSnapshot().context.selectedEntityIds).toEqual(['lane-1']);

    handlers.onClick(makeMouseEvent() as never);
    await flushAsync();
    expect(actor.getSnapshot().context.selectedEntityIds).toEqual(['lane-2']);

    handlers.onClick(makeMouseEvent() as never);
    await flushAsync();
    expect(actor.getSnapshot().context.selectedEntityIds).toEqual(['road-1']);

    handlers.onClick(makeMouseEvent() as never);
    await flushAsync();
    expect(actor.getSnapshot().context.selectedEntityIds).toEqual(['lane-1']);

    // Moving away resets the cycle to the top-priority hit.
    handlers.onClick(makeMouseEvent({ point: { x: 80, y: 80 } }) as never);
    await flushAsync();
    expect(actor.getSnapshot().context.selectedEntityIds).toEqual(['lane-1']);
  });
});

describe('selectAll and multi delete actions', () => {
  function execute(actor: ReturnType<typeof createActor<typeof editorMachine>>) {
    return createActionExecutor(
      buildActionHandlers({
        actorRef: actor as never,
        onOpenCommandPalette: vi.fn(),
        onOpenSettings: vi.fn(),
        onOpenAbout: vi.fn(),
        onResetLayout: vi.fn(),
        onToggleWorkspaceView: vi.fn(),
        getWorkspaceViewState: vi.fn(() => false),
      }),
    );
  }

  it('selects all interactive entities of the primary selection type and deletes them together', () => {
    setEntities([lane('lane-1'), lane('lane-2'), lane('lane-3'), road('road-1')]);
    const actor = createActor(editorMachine).start();
    const run = execute(actor);
    actor.send({ type: 'SELECT_ENTITY', id: 'lane-2' });

    run('selectAll');
    expect(actor.getSnapshot().context.selectedEntityIds).toEqual(['lane-1', 'lane-2', 'lane-3']);
    expect(actor.getSnapshot().context.selectedEntityId).toBe('lane-2');

    run('delete');
    expect(Array.from(useMapStore.getState().entities.keys())).toEqual(['road-1']);
    expect(actor.getSnapshot().value).toBe('idle');
    expect(actor.getSnapshot().context.selectedEntityIds).toEqual([]);
  });

  it('does not select entities from a locked layer', () => {
    setEntities([lane('lane-1'), lane('lane-2')]);
    const actor = createActor(editorMachine).start();
    const run = execute(actor);
    actor.send({ type: 'SELECT_ENTITY', id: 'lane-1' });
    useUIStore.getState().setLayerLocked('lane', true);

    run('selectAll');
    expect(actor.getSnapshot().context.selectedEntityIds).toEqual(['lane-1']);
  });
});
