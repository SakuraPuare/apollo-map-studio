import { describe, it, expect, afterEach } from 'vitest';
import type { JunctionEntity, LaneEntity, RoadEntity } from '@/types/apollo';
import type { MapEntity, PolylineEntity } from '@/types/entities';
import { resetSharedSpatialIndex } from '@/core/elements/overlap';
import { applyMapMutation, applyMapMutationAsync } from '../mapMutationPipeline';

afterEach(() => {
  resetSharedSpatialIndex();
});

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

function makeRoad(id: string, laneIds: string[]): RoadEntity {
  return {
    id,
    entityType: 'road',
    sections: [{ id: `${id}_s0`, laneIds }],
    junctionId: null,
    type: 'CITY_ROAD',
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

function mapOf(...items: MapEntity[]): Map<string, MapEntity> {
  return new Map(items.map((entity) => [entity.id, entity]));
}

describe('mapMutationPipeline — applyMapMutation', () => {
  it('clones the base map, applies upserts/removals, and derives metadata', () => {
    const laneA = makeLane('laneA', [0, 0], [1, 0]);
    const poly = makePolyline('p1');
    const base = mapOf(laneA, poly);
    const movedLaneA = makeLane('laneA', [0, 0], [2, 0]);
    const laneB = makeLane('laneB', [10, 10], [11, 11]);

    const result = applyMapMutation(base, {
      upserts: [
        ['laneA', movedLaneA],
        ['laneB', laneB],
      ],
      removals: ['p1'],
    });

    expect(result.entities).not.toBe(base);
    expect(base.get('laneA')).toBe(laneA);
    expect(base.has('p1')).toBe(true);
    expect(result.entities.get('laneA')).toEqual(movedLaneA);
    expect(result.entities.get('laneB')).toEqual(laneB);
    expect(result.entities.has('p1')).toBe(false);

    expect(result.dirtyIds).toEqual(new Set(['laneA', 'laneB', 'p1']));
    expect(result.changedLaneIds).toEqual(new Set(['laneA', 'laneB']));
    expect(result.changedLaneGeometryIds).toEqual(new Set(['laneA']));
    expect(result.topologyReconciled).toBe(true);
  });

  it('uses previous entities to dissolve stale topology links', () => {
    const oldLaneB = makeLane('laneB', [1, 0], [2, 0]);
    const laneA = makeLane('laneA', [0, 0], [1, 0], { successorIds: ['laneB'] });
    const base = mapOf(laneA, oldLaneB);
    const movedLaneB = makeLane('laneB', [5, 5], [6, 6]);

    const result = applyMapMutation(base, {
      upserts: [['laneB', movedLaneB]],
      previousEntities: new Map([['laneB', oldLaneB]]),
    });

    const nextLaneA = result.entities.get('laneA') as LaneEntity;
    expect(nextLaneA.successorIds).not.toContain('laneB');
    expect(result.topologyReconciled).toBe(true);
  });

  it('skips topology reconciliation when reconcileTopology is false', () => {
    const junction = makeJunction('j1');
    const lane = makeLane('lane1', [0, 0], [1, 0], { junctionId: 'j1' });
    const base = mapOf(junction, lane);

    const result = applyMapMutation(base, {
      upserts: [['lane1', { ...lane, junctionId: null }]],
      reconcileTopology: false,
    });

    const nextLane = result.entities.get('lane1') as LaneEntity;
    expect(nextLane.junctionId).toBeNull();
    expect(result.topologyReconciled).toBe(false);
  });

  it('recomputes road boundaries for changed lane geometry', () => {
    const lane = makeLane('lane1', [0, 0], [1, 0]);
    const road = makeRoad('road1', ['lane1']);
    const base = mapOf(lane, road);

    const result = applyMapMutation(base, {
      upserts: [['lane1', makeLane('lane1', [0, 0], [2, 0])]],
      reconcileTopology: false,
    });

    const nextRoad = result.entities.get('road1') as RoadEntity;
    const outer = nextRoad.sections[0]!.boundary?.outerPolygon;
    expect(outer?.edges.length).toBeGreaterThan(0);
    const points = outer!.edges[0]!.curve.segments[0]!.lineSegment.points;
    expect(Math.max(...points.map((point) => point.x))).toBeGreaterThan(1);
    expect(result.changedLaneGeometryIds).toEqual(new Set(['lane1']));
  });

  it('runs the async pipeline with progress and matches the sync result', async () => {
    const laneA = makeLane('laneA', [0, 0], [1, 0]);
    const laneB = makeLane('laneB', [1, 0], [2, 0]);
    const road = makeRoad('road1', ['laneA', 'laneB']);
    const base = mapOf(laneA, laneB, road);
    const movedA = makeLane('laneA', [0, 0.5], [1, 0.5]);
    const batch = {
      upserts: [['laneA', movedA]] as Array<[string, MapEntity]>,
      previousEntities: new Map<string, MapEntity>([['laneA', laneA]]),
    };
    const sync = applyMapMutation(base, batch);
    const progress: number[] = [];

    const asyncResult = await applyMapMutationAsync(base, batch, {
      onProgress: (fraction) => progress.push(fraction),
      yieldFn: async () => undefined,
    });

    expect(asyncResult.dirtyIds).toEqual(sync.dirtyIds);
    expect(asyncResult.entities.get('laneA')).toEqual(sync.entities.get('laneA'));
    expect(asyncResult.entities.get('road1')).toEqual(sync.entities.get('road1'));
    expect(progress[0]).toBe(0.02);
    expect(progress.at(-1)).toBe(1);
    expect(progress.length).toBeGreaterThan(3);
  });

  it('recomputes boundaries for explicitly affected roads', () => {
    const lane = makeLane('lane1', [0, 0], [1, 0]);
    const road = makeRoad('road1', ['lane1']);
    const base = mapOf(lane, road);

    const result = applyMapMutation(base, {
      upserts: [['road1', { ...road, sections: road.sections.map((s) => ({ ...s })) }]],
      affectedRoadIds: ['road1'],
    });

    const nextRoad = result.entities.get('road1') as RoadEntity;
    expect(nextRoad.sections[0]!.boundary?.outerPolygon.edges.length).toBeGreaterThan(0);
    expect(result.affectedRoadIds).toEqual(new Set(['road1']));
  });
});
