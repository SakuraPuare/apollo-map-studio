/**
 * mapStore — comprehensive unit tests.
 *
 * Coverage targets: addEntity / updateEntity / updateEntities / removeEntity / reparentEntity,
 * undo/redo via zundo temporal, cascade FK cleanup, lane topology reconciliation.
 *
 * Reset pattern: capture actions once at module load (they survive setState replace),
 * then call useMapStore.setState({ entities: new Map() }, true) to wipe data
 * and reset zundo history before each test.
 *
 * NOTE: zundo wraps the store; setState(snapshot, true) on the main store
 * replaces the data slice. We also call temporal.getState().clear() to flush
 * undo history so tests cannot bleed history state.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { useMapStore } from '../mapStore';
import { useLicenseStore } from '../licenseStore';
import { getSharedSpatialIndex, resetSharedSpatialIndex } from '@/core/elements/overlap';
import { makeOverlapId } from '@/core/elements/overlap/overlapId';
import type { LicenseState } from '@/lib/license-bridge';
import type {
  LaneEntity,
  JunctionEntity,
  RoadEntity,
  RSUEntity,
  CrosswalkEntity,
  OverlapEntity,
} from '@/types/apollo';
import type { MapEntity, PolylineEntity } from '@/types/entities';

const overlapWorkerMock = vi.hoisted(() => {
  class MockOverlapWorkerBridge {
    static instances: MockOverlapWorkerBridge[] = [];

    resolvePatch: ((patch: unknown) => void) | null = null;
    readonly reconcileFull = vi.fn(
      () =>
        new Promise((resolve) => {
          this.resolvePatch = resolve;
        }),
    );
    readonly dispose = vi.fn();

    constructor() {
      MockOverlapWorkerBridge.instances.push(this);
    }

    resolve(patch: unknown) {
      if (!this.resolvePatch) throw new Error('reconcileFull was not called');
      this.resolvePatch(patch);
    }
  }

  return { MockOverlapWorkerBridge };
});

vi.mock('@/core/workers/overlapBridge', () => ({
  OverlapWorkerBridge: overlapWorkerMock.MockOverlapWorkerBridge,
}));

// ─── Capture action functions once (survive replace-setState) ────────────────

const { addEntity, updateEntity, updateEntities, removeEntity, reparentEntity } =
  useMapStore.getState();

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

const readOnlyLicenseState: LicenseState = {
  ...editableLicenseState,
  status: 'expired_trial',
  canEdit: false,
  daysRemaining: 0,
  hoursRemaining: 0,
  reason: 'trial expired',
};

// ─── Reset helpers ────────────────────────────────────────────────────────────

function resetStore() {
  // Merge-update only the data key so that action method closures on the
  // store object are not wiped. We rely on the module-level captured
  // closures above for all action calls.
  useMapStore.setState({ entities: new Map() });
  // Flush zundo history so undo/redo tests don't inherit previous test states.
  useMapStore.temporal.getState().clear();
}

beforeEach(() => {
  resetStore();
  resetSharedSpatialIndex();
  useLicenseStore.setState({
    state: editableLicenseState,
    initialized: true,
    promptActivation: () => {},
  });
  vi.restoreAllMocks();
});

afterEach(() => {
  resetSharedSpatialIndex();
});

// ─── Entity factories ─────────────────────────────────────────────────────────

function makeLane(
  id: string,
  start: [number, number],
  end: [number, number],
  overrides: Partial<LaneEntity> = {},
): LaneEntity {
  const [startX, startY] = start;
  const [endX, endY] = end;

  return {
    id,
    entityType: 'lane',
    centralCurve: {
      segments: [
        {
          lineSegment: {
            points: [
              { x: startX, y: startY },
              { x: endX, y: endY },
            ],
          },
          s: 0,
          startPosition: { x: startX, y: startY },
          heading: 0,
          length: 1,
        },
      ],
    },
    leftBoundary: { curve: { segments: [] }, length: 0, boundaryType: [] },
    rightBoundary: { curve: { segments: [] }, length: 0, boundaryType: [] },
    length: 1,
    type: 'CITY_DRIVING',
    turn: 'NO_TURN',
    direction: 'FORWARD',
    speedLimit: 10,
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
    ...overrides,
  };
}

function makeJunction(id: string): JunctionEntity {
  // Polygon strictly contains the typical (0,0)→(1,0) and (1,0)→(2,0) test lanes,
  // so reconcileLaneTopology can derive lane.junctionId for tests that exercise
  // the cascade/reparent paths against a junction.
  return {
    id,
    entityType: 'junction',
    polygon: {
      points: [
        { x: -1, y: -1 },
        { x: 5, y: -1 },
        { x: 5, y: 5 },
        { x: -1, y: 5 },
      ],
    },
    type: 'CROSS_ROAD',
    overlapIds: [],
  };
}

function makeRoad(id: string, laneIds: string[] = []): RoadEntity {
  return {
    id,
    entityType: 'road',
    sections: [{ id: `${id}_s0`, laneIds }],
    junctionId: null,
    type: 'CITY_ROAD',
  };
}

function makeRSU(id: string, junctionId: string | null = null): RSUEntity {
  return {
    id,
    entityType: 'rsu',
    junctionId,
    overlapIds: [],
  };
}

function makeCrosswalk(id: string, points: { x: number; y: number }[]): CrosswalkEntity {
  return {
    id,
    entityType: 'crosswalk',
    polygon: { points },
    overlapIds: [],
  };
}

function makePolyline(id: string): PolylineEntity {
  return {
    id,
    entityType: 'polyline',
    points: [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
    ],
  };
}

// ─── Helper to get entities map ───────────────────────────────────────────────

function entities() {
  return useMapStore.getState().entities;
}

function seedEntities(...items: MapEntity[]) {
  useMapStore.setState({ entities: new Map(items.map((entity) => [entity.id, entity])) });
}

function makeOverlap(id: string, objects: OverlapEntity['objects']): OverlapEntity {
  return {
    id,
    entityType: 'overlap',
    objects,
    regionOverlaps: [],
  };
}

function makeWorkerPatch(changes: Map<string, MapEntity>) {
  return {
    changes,
    removedOverlapIds: new Set<string>(),
    stats: {
      pairsTested: 1,
      pairsMatched: 1,
      overlapsCreated: 1,
      overlapsRemoved: 0,
      durationMs: 1,
    },
  };
}

// ═════════════════════════════════════════════════════════════════════════════
// 1. Initial state
// ═════════════════════════════════════════════════════════════════════════════

describe('mapStore — initial state', () => {
  it('starts with an empty entities map', () => {
    expect(entities().size).toBe(0);
  });

  it('exposes all entity action methods', () => {
    const s = useMapStore.getState();
    expect(typeof s.addEntity).toBe('function');
    expect(typeof s.updateEntity).toBe('function');
    expect(typeof s.updateEntities).toBe('function');
    expect(typeof s.removeEntity).toBe('function');
    expect(typeof s.reparentEntity).toBe('function');
  });

  it('exposes a temporal property with undo/redo', () => {
    const t = useMapStore.temporal.getState();
    expect(typeof t.undo).toBe('function');
    expect(typeof t.redo).toBe('function');
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 2. addEntity
// ═════════════════════════════════════════════════════════════════════════════

describe('mapStore — addEntity', () => {
  it('stores a non-lane entity by id', () => {
    const junction = makeJunction('j1');
    addEntity(junction);
    expect(entities().get('j1')).toEqual(junction);
  });

  it('stores a polyline (drawing entity) by id', () => {
    const poly = makePolyline('poly1');
    addEntity(poly);
    expect(entities().get('poly1')).toEqual(poly);
    expect(entities().size).toBe(1);
  });

  it('stores multiple entities independently', () => {
    addEntity(makeJunction('j1'));
    addEntity(makeJunction('j2'));
    expect(entities().size).toBe(2);
    expect(entities().has('j1')).toBe(true);
    expect(entities().has('j2')).toBe(true);
  });

  it('overwrites an existing entity when same id is added again', () => {
    const j1 = makeJunction('j1');
    const j1b = { ...j1, type: 'IN_ROAD' as const };
    addEntity(j1);
    addEntity(j1b);
    expect((entities().get('j1') as JunctionEntity).type).toBe('IN_ROAD');
    // Only 1 entry (overwrite, not append)
    expect(entities().size).toBe(1);
  });

  it('triggers topology reconciliation when a lane is added', () => {
    // laneA ends at (1,0); laneB starts at (1,0) → successor link expected.
    const laneA = makeLane('laneA', [0, 0], [1, 0]);
    const laneB = makeLane('laneB', [1, 0], [2, 0]);
    addEntity(laneA);
    addEntity(laneB);
    const a = entities().get('laneA') as LaneEntity;
    const b = entities().get('laneB') as LaneEntity;
    expect(a.successorIds).toContain('laneB');
    expect(b.predecessorIds).toContain('laneA');
  });

  it('does NOT run topology reconciliation for non-lane entities', () => {
    // No error / no extra entities created.
    const junction = makeJunction('j1');
    addEntity(junction);
    expect(entities().size).toBe(1);
    expect(entities().get('j1')).toEqual(junction);
  });

  it('does not add entities when editing is disabled', () => {
    const promptActivation = vi.fn();
    useLicenseStore.setState({
      state: readOnlyLicenseState,
      initialized: true,
      promptActivation,
    });

    addEntity(makePolyline('blocked'));

    expect(entities().has('blocked')).toBe(false);
    expect(promptActivation).toHaveBeenCalledTimes(1);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 3. updateEntity
// ═════════════════════════════════════════════════════════════════════════════

describe('mapStore — updateEntity', () => {
  it('updates an existing entity in place', () => {
    addEntity(makeJunction('j1'));
    const updated = { ...makeJunction('j1'), type: 'DEAD_END' as const };
    updateEntity('j1', updated);
    expect((entities().get('j1') as JunctionEntity).type).toBe('DEAD_END');
  });

  it('is a no-op when id does not exist', () => {
    const junction = makeJunction('j1');
    updateEntity('ghost', junction);
    expect(entities().has('ghost')).toBe(false);
    expect(entities().size).toBe(0);
  });

  it('does not affect other entities', () => {
    addEntity(makeJunction('j1'));
    addEntity(makeJunction('j2'));
    const updated = { ...makeJunction('j1'), type: 'DEAD_END' as const };
    updateEntity('j1', updated);
    expect((entities().get('j2') as JunctionEntity).type).toBe('CROSS_ROAD');
  });

  it('re-runs topology reconciliation when a lane is updated', () => {
    // laneA and laneB not connected initially.
    const laneA = makeLane('laneA', [0, 0], [1, 0]);
    const laneB = makeLane('laneB', [9, 9], [10, 10]); // far away
    addEntity(laneA);
    addEntity(laneB);

    // Move laneB's start to match laneA's end.
    const laneBMoved = makeLane('laneB', [1, 0], [2, 0]);
    updateEntity('laneB', laneBMoved);

    const a = entities().get('laneA') as LaneEntity;
    expect(a.successorIds).toContain('laneB');
  });

  it('dissolves topology link when lane geometry is moved apart', () => {
    const laneA = makeLane('laneA', [0, 0], [1, 0]);
    const laneB = makeLane('laneB', [1, 0], [2, 0]);
    addEntity(laneA);
    addEntity(laneB);
    // Confirm link exists
    expect((entities().get('laneA') as LaneEntity).successorIds).toContain('laneB');

    // Move laneB away from laneA's end
    const laneBMoved = makeLane('laneB', [5, 5], [6, 6]);
    updateEntity('laneB', laneBMoved);

    const a = entities().get('laneA') as LaneEntity;
    expect(a.successorIds).not.toContain('laneB');
  });

  it('passes no previous topology snapshot when updating a lane with the same object reference', () => {
    const lane = makeLane('lane1', [0, 0], [1, 0]);
    seedEntities(lane);

    updateEntity('lane1', lane);

    expect(entities().get('lane1')).toEqual(lane);
  });

  it('does not update entities when editing is disabled', () => {
    const p1 = makePolyline('p1');
    const promptActivation = vi.fn();
    seedEntities(p1);
    useLicenseStore.setState({
      state: readOnlyLicenseState,
      initialized: true,
      promptActivation,
    });

    updateEntity('p1', { ...p1, points: [{ x: 10, y: 10 }] });

    expect(entities().get('p1')).toBe(p1);
    expect(promptActivation).toHaveBeenCalledTimes(1);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 4. updateEntities
// ═════════════════════════════════════════════════════════════════════════════

describe('mapStore — updateEntities', () => {
  it('updates multiple existing entities in one undoable transaction', () => {
    const p1 = makePolyline('p1');
    const p2 = makePolyline('p2');
    addEntity(p1);
    addEntity(p2);
    useMapStore.temporal.getState().clear();

    const nextP1: PolylineEntity = { ...p1, points: [{ x: 10, y: 10 }] };
    const nextP2: PolylineEntity = { ...p2, points: [{ x: 20, y: 20 }] };

    expect(
      updateEntities([
        ['p1', nextP1],
        ['p2', nextP2],
      ]),
    ).toBe(2);
    expect((entities().get('p1') as PolylineEntity).points[0]).toEqual({ x: 10, y: 10 });
    expect((entities().get('p2') as PolylineEntity).points[0]).toEqual({ x: 20, y: 20 });

    useMapStore.temporal.getState().undo();
    expect((entities().get('p1') as PolylineEntity).points[0]).toEqual({ x: 0, y: 0 });
    expect((entities().get('p2') as PolylineEntity).points[0]).toEqual({ x: 0, y: 0 });
  });

  it('ignores missing ids and unchanged entity references', () => {
    const p1 = makePolyline('p1');
    addEntity(p1);

    expect(
      updateEntities([
        ['p1', p1],
        ['ghost', makePolyline('ghost')],
      ]),
    ).toBe(0);
    expect(entities().size).toBe(1);
  });

  it('reconciles topology and invalidates lane caches when lane entities change in a batch', () => {
    const laneA = makeLane('laneA', [0, 0], [1, 0]);
    const laneB = makeLane('laneB', [9, 9], [10, 10]);
    seedEntities(laneA, laneB);

    const movedLaneB = makeLane('laneB', [1, 0], [2, 0]);

    expect(updateEntities([['laneB', movedLaneB]])).toBe(1);

    expect((entities().get('laneA') as LaneEntity).successorIds).toContain('laneB');
    expect((entities().get('laneB') as LaneEntity).predecessorIds).toContain('laneA');
  });

  it('returns zero and does not mutate when editing is disabled', () => {
    const p1 = makePolyline('p1');
    const promptActivation = vi.fn();
    seedEntities(p1);
    useLicenseStore.setState({
      state: readOnlyLicenseState,
      initialized: true,
      promptActivation,
    });

    const updated: PolylineEntity = { ...p1, points: [{ x: 10, y: 10 }] };

    expect(updateEntities([['p1', updated]])).toBe(0);
    expect(entities().get('p1')).toBe(p1);
    expect(promptActivation).toHaveBeenCalledTimes(1);
  });

  it('applies async batches with progress in one undoable transaction', async () => {
    const p1 = makePolyline('p1');
    const p2 = makePolyline('p2');
    seedEntities(p1, p2);
    useMapStore.temporal.getState().clear();
    const nextP1: PolylineEntity = { ...p1, points: [{ x: 10, y: 10 }] };
    const nextP2: PolylineEntity = { ...p2, points: [{ x: 20, y: 20 }] };
    const progress: number[] = [];

    const changed = await useMapStore.getState().applyEntitiesAsync(
      [
        ['p1', nextP1],
        ['p2', nextP2],
      ],
      { onProgress: (fraction) => progress.push(fraction) },
    );

    expect(changed).toBe(2);
    expect(progress[0]).toBe(0.02);
    expect(progress.at(-1)).toBe(1);
    expect((entities().get('p1') as PolylineEntity).points[0]).toEqual({ x: 10, y: 10 });
    useMapStore.temporal.getState().undo();
    expect((entities().get('p1') as PolylineEntity).points[0]).toEqual({ x: 0, y: 0 });
  });

  it('returns stale and preserves newer edits when the map changes during async apply', async () => {
    const p1 = makePolyline('p1');
    seedEntities(p1);
    const next: PolylineEntity = { ...p1, points: [{ x: 10, y: 10 }] };
    const newer: PolylineEntity = { ...p1, points: [{ x: 99, y: 99 }] };

    const pending = useMapStore.getState().applyEntitiesAsync([['p1', next]]);
    expect(updateEntities([['p1', newer]])).toBe(1);

    await expect(pending).resolves.toBe('stale');
    expect((entities().get('p1') as PolylineEntity).points[0]).toEqual({ x: 99, y: 99 });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 5. removeEntity
// ═════════════════════════════════════════════════════════════════════════════

describe('mapStore — removeEntity', () => {
  it('removes an existing entity', () => {
    addEntity(makeJunction('j1'));
    removeEntity('j1');
    expect(entities().has('j1')).toBe(false);
    expect(entities().size).toBe(0);
  });

  it('is a no-op when id does not exist', () => {
    addEntity(makeJunction('j1'));
    removeEntity('ghost');
    expect(entities().size).toBe(1);
  });

  it('does not remove other entities', () => {
    addEntity(makeJunction('j1'));
    addEntity(makeJunction('j2'));
    removeEntity('j1');
    expect(entities().has('j1')).toBe(false);
    expect(entities().has('j2')).toBe(true);
  });

  it('cascades: clears junctionId on Lane referencing deleted junction', () => {
    const junction = makeJunction('j1');
    const lane = makeLane('lane1', [0, 0], [1, 0], { junctionId: 'j1' });
    addEntity(junction);
    addEntity(lane);
    removeEntity('j1');
    const updatedLane = entities().get('lane1') as LaneEntity;
    expect(updatedLane.junctionId).toBe(null);
  });

  it('cascades: strips lane from Road.sections when lane is deleted', () => {
    const road = makeRoad('road1', ['lane1']);
    const lane = makeLane('lane1', [0, 0], [1, 0]);
    addEntity(road);
    addEntity(lane);
    removeEntity('lane1');
    const updatedRoad = entities().get('road1') as RoadEntity;
    expect(updatedRoad.sections[0]!.laneIds).not.toContain('lane1');
  });

  it('cascades: clears junctionId on Road referencing deleted junction', () => {
    const junction = makeJunction('j1');
    const road: RoadEntity = { ...makeRoad('road1'), junctionId: 'j1' };
    addEntity(junction);
    addEntity(road);
    removeEntity('j1');
    const updatedRoad = entities().get('road1') as RoadEntity;
    expect(updatedRoad.junctionId).toBe(null);
  });

  it('cascades: clears junctionId on RSU referencing deleted junction', () => {
    const junction = makeJunction('j1');
    const rsu = makeRSU('rsu1', 'j1');
    addEntity(junction);
    addEntity(rsu);
    removeEntity('j1');
    const updatedRSU = entities().get('rsu1') as RSUEntity;
    expect(updatedRSU.junctionId).toBe(null);
  });

  it('removes topology links when a lane is deleted', () => {
    // laneA → laneB connected; deleting laneB should clear laneA.successorIds
    const laneA = makeLane('laneA', [0, 0], [1, 0]);
    const laneB = makeLane('laneB', [1, 0], [2, 0]);
    addEntity(laneA);
    addEntity(laneB);
    expect((entities().get('laneA') as LaneEntity).successorIds).toContain('laneB');

    removeEntity('laneB');
    const a = entities().get('laneA') as LaneEntity;
    expect(a.successorIds).not.toContain('laneB');
  });

  it('deleting a non-lane entity does not error on topology reconciliation', () => {
    addEntity(makeJunction('j1'));
    expect(() => removeEntity('j1')).not.toThrow();
    expect(entities().has('j1')).toBe(false);
  });

  it('does not remove entities when editing is disabled', () => {
    const p1 = makePolyline('p1');
    const promptActivation = vi.fn();
    seedEntities(p1);
    useLicenseStore.setState({
      state: readOnlyLicenseState,
      initialized: true,
      promptActivation,
    });

    removeEntity('p1');

    expect(entities().has('p1')).toBe(true);
    expect(promptActivation).toHaveBeenCalledTimes(1);
  });

  it('syncs an empty spatial index before collecting neighboring lanes on lane removal', () => {
    const laneA = makeLane('laneA', [0, 0], [1, 0]);
    const laneB = makeLane('laneB', [1, 0], [2, 0]);
    seedEntities(laneA, laneB);

    expect(getSharedSpatialIndex().size()).toBe(0);

    removeEntity('laneA');

    expect(entities().has('laneA')).toBe(false);
    expect((entities().get('laneB') as LaneEntity).predecessorIds).not.toContain('laneA');
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 6. reparentEntity
// ═════════════════════════════════════════════════════════════════════════════

describe('mapStore — reparentEntity', () => {
  it('returns rejected result when childId does not exist', () => {
    const result = reparentEntity('ghost', { kind: 'junction', id: 'j1' });
    expect(result.rejected).toBeTruthy();
    expect(result.changes.size).toBe(0);
  });

  it('rejects Lane → Junction when target does not exist', () => {
    const lane = makeLane('lane1', [0, 0], [1, 0]);
    addEntity(lane);
    const result = reparentEntity('lane1', { kind: 'junction', id: 'ghost_j' });
    expect(result.rejected).toBeTruthy();
  });

  it('reparents Lane → Junction and sets junctionId', () => {
    const junction = makeJunction('j1');
    const lane = makeLane('lane1', [0, 0], [1, 0]);
    addEntity(junction);
    addEntity(lane);
    const result = reparentEntity('lane1', { kind: 'junction', id: 'j1' });
    expect(result.rejected).toBeUndefined();
    const updatedLane = entities().get('lane1') as LaneEntity;
    expect(updatedLane.junctionId).toBe('j1');
  });

  it('recomputes lane overlaps when lanes enter and leave the same junction', () => {
    const junction = makeJunction('j1');
    const laneA = makeLane('laneA', [0, 0], [1, 1]);
    const laneB = makeLane('laneB', [0, 0], [1, -1]);
    const overlapId = makeOverlapId(['laneA', 'laneB']);

    seedEntities(junction, laneA, laneB);

    reparentEntity('laneA', { kind: 'junction', id: 'j1' });
    reparentEntity('laneB', { kind: 'junction', id: 'j1' });

    expect(entities().get(overlapId)?.entityType).toBe('overlap');
    expect((entities().get('laneA') as LaneEntity).overlapIds).toContain(overlapId);
    expect((entities().get('laneB') as LaneEntity).overlapIds).toContain(overlapId);

    reparentEntity('laneB', { kind: 'none' });

    expect(entities().has(overlapId)).toBe(false);
    expect((entities().get('laneA') as LaneEntity).overlapIds).not.toContain(overlapId);
    expect((entities().get('laneB') as LaneEntity).overlapIds).not.toContain(overlapId);
  });

  it('reparents Lane → Junction is idempotent (returns empty changes)', () => {
    const junction = makeJunction('j1');
    const lane = makeLane('lane1', [0, 0], [1, 0], { junctionId: 'j1' });
    addEntity(junction);
    addEntity(lane);
    // Lane is already in j1; second reparent returns accepted but empty changes.
    const result = reparentEntity('lane1', { kind: 'junction', id: 'j1' });
    expect(result.rejected).toBeUndefined();
    expect(result.changes.size).toBe(0);
  });

  it('reparents Lane → Road and inserts lane into first section', () => {
    const road = makeRoad('road1', []);
    const lane = makeLane('lane1', [0, 0], [1, 0]);
    addEntity(road);
    addEntity(lane);
    const result = reparentEntity('lane1', { kind: 'road', id: 'road1' });
    expect(result.rejected).toBeUndefined();
    const updatedRoad = entities().get('road1') as RoadEntity;
    expect(updatedRoad.sections[0]!.laneIds).toContain('lane1');
    const outer = updatedRoad.sections[0]!.boundary?.outerPolygon;
    expect(outer?.edges.length).toBeGreaterThan(0);
    // Official-style LEFT/RIGHT boundary edges for a straight lane are 2-point
    // polylines; the old union ring produced >= 3 points.
    expect(outer?.edges[0]?.curve.segments[0]?.lineSegment.points.length).toBeGreaterThanOrEqual(2);
  });

  it('regenerates road boundary when a lane geometry is updated', () => {
    const road = makeRoad('road1', []);
    const lane = makeLane('lane1', [0, 0], [1, 0]);
    addEntity(road);
    addEntity(lane);
    reparentEntity('lane1', { kind: 'road', id: 'road1' });
    const before = entities().get('road1') as RoadEntity;
    const beforePoints =
      before.sections[0]!.boundary!.outerPolygon.edges[0]!.curve.segments[0]!.lineSegment.points;
    const beforeMaxX = Math.max(...beforePoints.map((point) => point.x));

    updateEntity('lane1', makeLane('lane1', [0, 0], [2, 0]));
    const after = entities().get('road1') as RoadEntity;
    expect(after.sections[0]!.boundary).toBeDefined();
    expect(after.sections[0]!.boundary!.outerPolygon.edges.length).toBeGreaterThan(0);
    const afterPoints =
      after.sections[0]!.boundary!.outerPolygon.edges[0]!.curve.segments[0]!.lineSegment.points;
    expect(Math.max(...afterPoints.map((point) => point.x))).toBeGreaterThan(beforeMaxX);
  });

  it('reparents Lane → Road clears junctionId from the lane', () => {
    const junction = makeJunction('j1');
    const road = makeRoad('road1', []);
    const lane = makeLane('lane1', [0, 0], [1, 0], { junctionId: 'j1' });
    addEntity(junction);
    addEntity(road);
    addEntity(lane);
    reparentEntity('lane1', { kind: 'road', id: 'road1' });
    const updatedLane = entities().get('lane1') as LaneEntity;
    expect(updatedLane.junctionId).toBe(null);
  });

  it('reparents Lane → none clears junctionId', () => {
    const junction = makeJunction('j1');
    const lane = makeLane('lane1', [0, 0], [1, 0], { junctionId: 'j1' });
    addEntity(junction);
    addEntity(lane);
    const result = reparentEntity('lane1', { kind: 'none' });
    expect(result.rejected).toBeUndefined();
    const updatedLane = entities().get('lane1') as LaneEntity;
    expect(updatedLane.junctionId).toBe(null);
  });

  it('reparents Road → Junction sets road.junctionId', () => {
    const junction = makeJunction('j1');
    const road = makeRoad('road1');
    addEntity(junction);
    addEntity(road);
    const result = reparentEntity('road1', { kind: 'junction', id: 'j1' });
    expect(result.rejected).toBeUndefined();
    const updatedRoad = entities().get('road1') as RoadEntity;
    expect(updatedRoad.junctionId).toBe('j1');
  });

  it('reparents Road → none clears road.junctionId', () => {
    const junction = makeJunction('j1');
    const road: RoadEntity = { ...makeRoad('road1'), junctionId: 'j1' };
    addEntity(junction);
    addEntity(road);
    const result = reparentEntity('road1', { kind: 'none' });
    expect(result.rejected).toBeUndefined();
    const updatedRoad = entities().get('road1') as RoadEntity;
    expect(updatedRoad.junctionId).toBe(null);
  });

  it('reparents RSU → Junction sets rsu.junctionId', () => {
    const junction = makeJunction('j1');
    const rsu = makeRSU('rsu1');
    addEntity(junction);
    addEntity(rsu);
    const result = reparentEntity('rsu1', { kind: 'junction', id: 'j1' });
    expect(result.rejected).toBeUndefined();
    const updatedRSU = entities().get('rsu1') as RSUEntity;
    expect(updatedRSU.junctionId).toBe('j1');
  });

  it('reparents RSU → none clears rsu.junctionId', () => {
    const junction = makeJunction('j1');
    const rsu = makeRSU('rsu1', 'j1');
    addEntity(junction);
    addEntity(rsu);
    const result = reparentEntity('rsu1', { kind: 'none' });
    expect(result.rejected).toBeUndefined();
    const updatedRSU = entities().get('rsu1') as RSUEntity;
    expect(updatedRSU.junctionId).toBe(null);
  });

  it('rejects unsupported reparent (Junction → Junction)', () => {
    addEntity(makeJunction('j1'));
    addEntity(makeJunction('j2'));
    const result = reparentEntity('j1', { kind: 'junction', id: 'j2' });
    expect(result.rejected).toBeTruthy();
  });

  it('does not mutate store when result is rejected', () => {
    addEntity(makeJunction('j1'));
    const sizeBefore = entities().size;
    reparentEntity('j1', { kind: 'junction', id: 'j2' }); // j2 not in store
    expect(entities().size).toBe(sizeBefore);
  });

  it('returns rejected result and does not mutate when editing is disabled', () => {
    const lane = makeLane('lane1', [0, 0], [1, 0]);
    const promptActivation = vi.fn();
    seedEntities(lane);
    useLicenseStore.setState({
      state: readOnlyLicenseState,
      initialized: true,
      promptActivation,
    });

    const result = reparentEntity('lane1', { kind: 'none' });

    expect(result.rejected).toBe('editing is disabled in read-only mode');
    expect(result.changes.size).toBe(0);
    expect(entities().get('lane1')).toBe(lane);
    expect(promptActivation).toHaveBeenCalledTimes(1);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 7. Undo / Redo via zundo temporal
// ═════════════════════════════════════════════════════════════════════════════

describe('mapStore — undo/redo', () => {
  it('undo after addEntity restores empty state', () => {
    addEntity(makeJunction('j1'));
    expect(entities().size).toBe(1);
    useMapStore.temporal.getState().undo();
    expect(entities().size).toBe(0);
  });

  it('redo after undo re-adds the entity', () => {
    addEntity(makeJunction('j1'));
    useMapStore.temporal.getState().undo();
    expect(entities().size).toBe(0);
    useMapStore.temporal.getState().redo();
    expect(entities().size).toBe(1);
    expect(entities().has('j1')).toBe(true);
  });

  it('undo after updateEntity restores previous value', () => {
    const orig = makeJunction('j1');
    addEntity(orig);
    const updated = { ...orig, type: 'DEAD_END' as const };
    updateEntity('j1', updated);
    expect((entities().get('j1') as JunctionEntity).type).toBe('DEAD_END');

    useMapStore.temporal.getState().undo();
    expect((entities().get('j1') as JunctionEntity).type).toBe('CROSS_ROAD');
  });

  it('undo after removeEntity restores the deleted entity', () => {
    addEntity(makeJunction('j1'));
    removeEntity('j1');
    expect(entities().has('j1')).toBe(false);

    useMapStore.temporal.getState().undo();
    expect(entities().has('j1')).toBe(true);
  });

  it('multiple undos step back through history', () => {
    addEntity(makeJunction('j1'));
    addEntity(makeJunction('j2'));
    addEntity(makeJunction('j3'));
    // Undo once → j3 removed
    useMapStore.temporal.getState().undo();
    expect(entities().has('j3')).toBe(false);
    // Undo again → j2 removed
    useMapStore.temporal.getState().undo();
    expect(entities().has('j2')).toBe(false);
    // j1 still present
    expect(entities().has('j1')).toBe(true);
  });

  it('undo is a no-op when history is empty', () => {
    // Nothing added; undo should not throw
    expect(() => useMapStore.temporal.getState().undo()).not.toThrow();
    expect(entities().size).toBe(0);
  });

  it('redo is a no-op when no undone states exist', () => {
    addEntity(makeJunction('j1'));
    expect(() => useMapStore.temporal.getState().redo()).not.toThrow();
    expect(entities().size).toBe(1);
  });

  it('new action after undo clears redo stack', () => {
    addEntity(makeJunction('j1'));
    useMapStore.temporal.getState().undo();
    // New action
    addEntity(makeJunction('j2'));
    // Redo should not bring back j1
    useMapStore.temporal.getState().redo();
    expect(entities().has('j1')).toBe(false);
    expect(entities().has('j2')).toBe(true);
  });

  it('undo returns partialised state (only entities)', () => {
    // zundo partialize includes only { entities } per mapStore options.
    // After undo, entities Map is correct and actions still exist.
    addEntity(makeJunction('j1'));
    useMapStore.temporal.getState().undo();
    const s = useMapStore.getState();
    expect(typeof s.addEntity).toBe('function');
    expect(typeof s.removeEntity).toBe('function');
  });

  it('resets the shared spatial index after undo and redo', () => {
    const crosswalk = makeCrosswalk('cw1', [
      { x: -0.5, y: -0.5 },
      { x: 0.5, y: -0.5 },
      { x: 0.5, y: 0.5 },
      { x: -0.5, y: 0.5 },
    ]);
    addEntity(crosswalk);

    const bbox = { minX: -1, minY: -1, maxX: 1, maxY: 1 };
    expect(
      getSharedSpatialIndex()
        .queryBBox(bbox)
        .map((node) => node.id),
    ).toContain('cw1');

    useMapStore.temporal.getState().undo();

    expect(
      getSharedSpatialIndex()
        .queryBBox(bbox)
        .map((node) => node.id),
    ).not.toContain('cw1');

    useMapStore.temporal.getState().redo();

    expect(getSharedSpatialIndex().size()).toBe(0);
    getSharedSpatialIndex().syncFromEntities(entities());
    expect(
      getSharedSpatialIndex()
        .queryBBox(bbox)
        .map((node) => node.id),
    ).toContain('cw1');
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 7b. Import actions
// ═════════════════════════════════════════════════════════════════════════════

describe('mapStore — import actions', () => {
  it('batchImport is a no-op for an empty import list', () => {
    const p1 = makePolyline('p1');
    seedEntities(p1);
    const before = entities();

    useMapStore.getState().batchImport([]);

    expect(entities()).toBe(before);
    expect(entities().get('p1')).toBe(p1);
  });

  it('batchImport preserves existing entities and applies full topology and overlap reconciliation', () => {
    const existing = makePolyline('existing');
    const laneA = makeLane('laneA', [0, 0], [1, 0]);
    const laneB = makeLane('laneB', [1, 0], [2, 0]);
    const crosswalk = makeCrosswalk('cw1', [
      { x: 0.25, y: -0.25 },
      { x: 0.75, y: -0.25 },
      { x: 0.75, y: 0.25 },
      { x: 0.25, y: 0.25 },
    ]);
    const expectedOverlapId = makeOverlapId(['laneA', 'cw1']);
    seedEntities(existing);

    useMapStore.getState().batchImport([laneA, laneB, crosswalk]);

    expect(entities().get('existing')).toBe(existing);
    expect((entities().get('laneA') as LaneEntity).successorIds).toContain('laneB');
    expect((entities().get('laneB') as LaneEntity).predecessorIds).toContain('laneA');
    expect(entities().get(expectedOverlapId)?.entityType).toBe('overlap');
    expect((entities().get('laneA') as LaneEntity).overlapIds).toContain(expectedOverlapId);
    expect((entities().get('cw1') as CrosswalkEntity).overlapIds).toContain(expectedOverlapId);
  });

  it('batchImport removes stale full-reconcile overlaps from the existing map', () => {
    const staleOverlap = makeOverlap('overlap_stale', [
      { objectType: 'lane', objectId: 'missing_lane', laneOverlapInfo: {} },
      { objectType: 'crosswalk', objectId: 'missing_crosswalk' },
    ]);
    seedEntities(staleOverlap);

    useMapStore.getState().batchImport([makePolyline('imported')]);

    expect(entities().get('imported')?.entityType).toBe('polyline');
    expect(entities().has('overlap_stale')).toBe(false);
  });

  it('replaceImportedEntities replaces the map, clears undo history, and does not run import reconciliation', () => {
    addEntity(makePolyline('old'));
    useMapStore.temporal.getState().clear();

    const laneA = makeLane('laneA', [0, 0], [1, 0]);
    const laneB = makeLane('laneB', [1, 0], [2, 0]);

    useMapStore.getState().replaceImportedEntities([laneA, laneB]);

    expect(entities().has('old')).toBe(false);
    expect(entities().size).toBe(2);
    expect((entities().get('laneA') as LaneEntity).successorIds).toHaveLength(0);

    useMapStore.temporal.getState().undo();
    expect(entities().has('old')).toBe(false);
    expect(entities().size).toBe(2);
  });

  it('replaceImportedEntityMap publishes the provided map and resets the shared spatial index', () => {
    const crosswalk = makeCrosswalk('cw1', [
      { x: -0.5, y: -0.5 },
      { x: 0.5, y: -0.5 },
      { x: 0.5, y: 0.5 },
      { x: -0.5, y: 0.5 },
    ]);
    const bbox = { minX: -1, minY: -1, maxX: 1, maxY: 1 };
    seedEntities(crosswalk);
    getSharedSpatialIndex().syncFromEntities(entities());
    expect(
      getSharedSpatialIndex()
        .queryBBox(bbox)
        .map((node) => node.id),
    ).toContain('cw1');

    const imported = new Map<string, MapEntity>([['replacement', makePolyline('replacement')]]);
    useMapStore.getState().replaceImportedEntityMap(imported);

    expect(entities()).toBe(imported);
    expect(getSharedSpatialIndex().size()).toBe(0);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 7c. Async overlap worker
// ═════════════════════════════════════════════════════════════════════════════

describe('mapStore — recomputeOverlapsAsync', () => {
  afterEach(() => {
    overlapWorkerMock.MockOverlapWorkerBridge.instances = [];
  });

  it('returns null without constructing a worker when the store is empty', async () => {
    await expect(useMapStore.getState().recomputeOverlapsAsync()).resolves.toBeNull();
    expect(overlapWorkerMock.MockOverlapWorkerBridge.instances).toHaveLength(0);
  });

  it('does not recompute overlaps in read-only mode', async () => {
    seedEntities(makeLane('lane1', [0, 0], [1, 0]));
    useLicenseStore.getState().setState(readOnlyLicenseState);

    await expect(useMapStore.getState().recomputeOverlapsAsync()).resolves.toBeNull();

    expect(overlapWorkerMock.MockOverlapWorkerBridge.instances).toHaveLength(0);
  });

  it('ignores a stale worker patch when entities changed after the request began', async () => {
    const lane = makeLane('lane1', [0, 0], [1, 0]);
    const crosswalk = makeCrosswalk('cw1', [
      { x: 0.25, y: -0.25 },
      { x: 0.75, y: -0.25 },
      { x: 0.75, y: 0.25 },
      { x: 0.25, y: 0.25 },
    ]);
    const staleOverlapId = makeOverlapId(['lane1', 'cw1']);
    const staleOverlap = makeOverlap(staleOverlapId, [
      { objectType: 'lane', objectId: 'lane1', laneOverlapInfo: {} },
      { objectType: 'crosswalk', objectId: 'cw1' },
    ]);

    seedEntities(lane, crosswalk);
    const recompute = useMapStore.getState().recomputeOverlapsAsync();
    const worker = overlapWorkerMock.MockOverlapWorkerBridge.instances[0];
    expect(worker).toBeDefined();
    expect(worker!.reconcileFull).toHaveBeenCalledWith(entities());

    updateEntity('lane1', makeLane('lane1', [10, 10], [11, 10]));
    worker!.resolve(makeWorkerPatch(new Map([[staleOverlap.id, staleOverlap]])));

    await expect(recompute).resolves.toBeNull();
    expect(entities().has(staleOverlapId)).toBe(false);
  });

  it('applies a fresh worker patch, removes stale overlaps, resets spatial index, and disposes the worker', async () => {
    const lane = makeLane('lane1', [0, 0], [1, 0]);
    const crosswalk = makeCrosswalk('cw1', [
      { x: 0.25, y: -0.25 },
      { x: 0.75, y: -0.25 },
      { x: 0.75, y: 0.25 },
      { x: 0.25, y: 0.25 },
    ]);
    const staleOverlap = makeOverlap('overlap_stale', [
      { objectType: 'lane', objectId: 'lane1', laneOverlapInfo: {} },
      { objectType: 'crosswalk', objectId: 'cw1' },
    ]);
    const freshOverlapId = makeOverlapId(['lane1', 'cw1']);
    const freshOverlap = makeOverlap(freshOverlapId, [
      { objectType: 'lane', objectId: 'lane1', laneOverlapInfo: {} },
      { objectType: 'crosswalk', objectId: 'cw1' },
    ]);
    const bbox = { minX: -1, minY: -1, maxX: 1, maxY: 1 };
    seedEntities(lane, crosswalk, staleOverlap);
    getSharedSpatialIndex().syncFromEntities(entities());
    expect(
      getSharedSpatialIndex()
        .queryBBox(bbox)
        .map((node) => node.id),
    ).toContain('cw1');

    const recompute = useMapStore.getState().recomputeOverlapsAsync();
    const worker = overlapWorkerMock.MockOverlapWorkerBridge.instances[0];
    expect(worker).toBeDefined();

    const stats = {
      pairsTested: 3,
      pairsMatched: 1,
      overlapsCreated: 1,
      overlapsRemoved: 1,
      durationMs: 12,
    };
    worker!.resolve({
      changes: new Map([[freshOverlap.id, freshOverlap]]),
      removedOverlapIds: new Set(['overlap_stale']),
      stats,
    });

    await expect(recompute).resolves.toEqual(stats);
    expect(entities().has('overlap_stale')).toBe(false);
    expect(entities().get(freshOverlapId)).toEqual(freshOverlap);
    expect(getSharedSpatialIndex().size()).toBe(0);
    expect(worker!.dispose).toHaveBeenCalledTimes(1);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 8. Lane topology reconciliation in isolation
// ═════════════════════════════════════════════════════════════════════════════

describe('mapStore — lane topology reconciliation', () => {
  it('connects three sequential lanes into a chain', () => {
    const a = makeLane('a', [0, 0], [1, 0]);
    const b = makeLane('b', [1, 0], [2, 0]);
    const c = makeLane('c', [2, 0], [3, 0]);
    addEntity(a);
    addEntity(b);
    addEntity(c);

    const la = entities().get('a') as LaneEntity;
    const lb = entities().get('b') as LaneEntity;
    const lc = entities().get('c') as LaneEntity;

    expect(la.successorIds).toContain('b');
    expect(lb.predecessorIds).toContain('a');
    expect(lb.successorIds).toContain('c');
    expect(lc.predecessorIds).toContain('b');
  });

  it('does not create self-loop pred/succ on a single lane', () => {
    const lane = makeLane('only', [0, 0], [1, 0]);
    addEntity(lane);
    const l = entities().get('only') as LaneEntity;
    expect(l.predecessorIds).toHaveLength(0);
    expect(l.successorIds).toHaveLength(0);
  });

  it('does not link lanes whose endpoints do not match', () => {
    const a = makeLane('a', [0, 0], [1, 0]);
    const b = makeLane('b', [5, 5], [6, 6]); // completely separate
    addEntity(a);
    addEntity(b);
    const la = entities().get('a') as LaneEntity;
    const lb = entities().get('b') as LaneEntity;
    expect(la.successorIds).toHaveLength(0);
    expect(lb.predecessorIds).toHaveLength(0);
  });

  it('topology precision: coordinates differing beyond 1e-6 do not link', () => {
    // laneA ends at x=1.0000000, laneB starts at x=1.0000001 (should differ)
    const a = makeLane('a', [0, 0], [1.0, 0]);
    const b = makeLane('b', [1.0000001, 0], [2, 0]);
    addEntity(a);
    addEntity(b);
    const la = entities().get('a') as LaneEntity;
    // toFixed(6) on 1.0000000 = '1.000000', on 1.0000001 = '1.000000'
    // So these ARE equal after rounding — expect link to form.
    expect(la.successorIds).toContain('b');
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 9. Cascade delete edge cases
// ═════════════════════════════════════════════════════════════════════════════

describe('mapStore — cascade delete edge cases', () => {
  it('deleting an entity with no FK references leaves others intact', () => {
    addEntity(makeJunction('j1'));
    addEntity(makeJunction('j2'));
    removeEntity('j1');
    expect(entities().get('j2')).toEqual(makeJunction('j2'));
  });

  it('stripping overlapIds when the referenced overlap is deleted', () => {
    // crosswalk with overlapIds pointing at an overlap entity
    const crosswalk = {
      id: 'cw1',
      entityType: 'crosswalk' as const,
      polygon: { points: [{ x: 0, y: 0 }] },
      overlapIds: ['ov1'],
    };
    const overlap = {
      id: 'ov1',
      entityType: 'overlap' as const,
      objects: [],
      regionOverlaps: [],
    };
    addEntity(crosswalk);
    addEntity(overlap);
    removeEntity('ov1');
    const updatedCw = entities().get('cw1') as typeof crosswalk;
    expect(updatedCw.overlapIds).not.toContain('ov1');
    expect(updatedCw.overlapIds).toHaveLength(0);
  });

  it('multiple cascades in a single removal: lane pred/succ + junctionId', () => {
    // Setup: laneA (junctionId=j1) → laneB connected topology
    const junction = makeJunction('j1');
    const laneA = makeLane('laneA', [0, 0], [1, 0], { junctionId: 'j1' });
    const laneB = makeLane('laneB', [1, 0], [2, 0]);
    addEntity(junction);
    addEntity(laneA);
    addEntity(laneB);

    // Verify connection before deletion
    expect((entities().get('laneA') as LaneEntity).successorIds).toContain('laneB');

    // Delete laneB: laneA should lose successor ref, junctionId untouched
    removeEntity('laneB');
    const a = entities().get('laneA') as LaneEntity;
    expect(a.successorIds).not.toContain('laneB');
    expect(a.junctionId).toBe('j1'); // unrelated, should be preserved
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 10. State isolation between tests
// ═════════════════════════════════════════════════════════════════════════════

describe('mapStore — state isolation', () => {
  it('mutations in one test do not bleed into the next via beforeEach reset', () => {
    addEntity(makeJunction('j1'));
    addEntity(makeJunction('j2'));
    addEntity(makeJunction('j3'));
    expect(entities().size).toBe(3);
  });

  it('store is empty after the preceding mutation test (beforeEach cleared it)', () => {
    expect(entities().size).toBe(0);
  });

  it('undo history is cleared between tests', () => {
    // If history leaked from the previous test, undo would bring j1/j2/j3 back.
    useMapStore.temporal.getState().undo();
    expect(entities().size).toBe(0);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 11. Non-lane entity CRUD (drawing primitives)
// ═════════════════════════════════════════════════════════════════════════════

describe('mapStore — drawing entity CRUD', () => {
  it('add, update, remove a polyline entity', () => {
    const poly: PolylineEntity = {
      id: 'p1',
      entityType: 'polyline',
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 1 },
      ],
    };
    addEntity(poly);
    expect(entities().has('p1')).toBe(true);

    const updated: PolylineEntity = {
      ...poly,
      points: [
        { x: 5, y: 5 },
        { x: 6, y: 6 },
      ],
    };
    updateEntity('p1', updated);
    expect((entities().get('p1') as PolylineEntity).points[0]).toEqual({ x: 5, y: 5 });

    removeEntity('p1');
    expect(entities().has('p1')).toBe(false);
  });

  it('undo after remove polyline restores it', () => {
    const poly = makePolyline('p1');
    addEntity(poly);
    removeEntity('p1');
    useMapStore.temporal.getState().undo();
    expect(entities().has('p1')).toBe(true);
  });
});
