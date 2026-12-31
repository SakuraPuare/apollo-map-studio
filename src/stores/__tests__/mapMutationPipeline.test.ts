import { describe, it, expect, afterEach } from 'vitest';
import type {
  AreaEntity,
  BarrierGateEntity,
  CrosswalkEntity,
  Curve,
  JunctionEntity,
  LaneEntity,
  OverlapEntity,
  PNCJunctionEntity,
  ParkingLotEntity,
  ParkingSpaceEntity,
  RoadEntity,
  RSUEntity,
  SignalEntity,
  SpeedBumpEntity,
  StopSignEntity,
} from '@/types/apollo';
import type { MapEntity, PolylineEntity } from '@/types/entities';
import { resetSharedSpatialIndex } from '@/core/elements/overlap';
import { classifyEntityChange, type EntityChangeImpact } from '@/core/elements/topologyAffecting';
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

const OFFICIAL_OVERLAP_ID = 'Overlap_LaneACrosswalk_1';

function makeOverlapEntity(id: string, laneId = 'laneA', otherId = 'cw1'): OverlapEntity {
  return {
    id,
    entityType: 'overlap',
    objects: [
      {
        objectType: 'lane',
        objectId: laneId,
        laneOverlapInfo: { startS: 0, endS: 1 },
      },
      { objectType: 'crosswalk', objectId: otherId },
    ],
    regionOverlaps: [],
  };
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

/**
 * 字段级影响面矩阵 —— 决定 mutation pipeline 各派生阶段（topology / overlap /
 * roadBoundary）是否消费本次改动. 纯属性编辑必须全 false.
 */
const NO_IMPACT: EntityChangeImpact = {
  topology: false,
  overlap: false,
  laneGeometry: false,
  roadMembership: false,
};

function makeCurve(points: Array<[number, number]>): Curve {
  return {
    segments: [
      {
        lineSegment: { points: points.map(([x, y]) => ({ x, y })) },
      },
    ],
  };
}

function makePolygon(points: Array<[number, number]>): { points: Array<{ x: number; y: number }> } {
  return { points: points.map(([x, y]) => ({ x, y })) };
}

function makeRoadWithSections(laneIds: string[]): RoadEntity {
  return { ...makeRoad('road1', laneIds), sections: [{ id: 'road1_s0', laneIds }] };
}

describe('classifyEntityChange — derived-field impact matrix', () => {
  const lane = makeLane('lane1', [0, 0], [1, 0], {
    junctionId: 'j1',
    predecessorIds: ['lane0'],
    leftSamples: [{ s: 0, width: 1.5 }],
    rightSamples: [{ s: 0, width: 1.5 }],
  });

  it('pure lane attribute edits have no derived impact', () => {
    const boundaries = (left: LaneEntity['leftBoundary']): LaneEntity => ({
      ...lane,
      leftBoundary: left,
    });
    const mutations: Array<[string, LaneEntity]> = [
      ['speedLimit', { ...lane, speedLimit: (lane.speedLimit ?? 0) + 1 }],
      ['turn', { ...lane, turn: 'LEFT_TURN' }],
      ['direction', { ...lane, direction: 'BACKWARD' }],
      ['type', { ...lane, type: 'BIKING' }],
      ['length', { ...lane, length: 2 }],
      [
        'boundaryType',
        boundaries({
          ...lane.leftBoundary,
          boundaryType: [{ s: 0, types: ['SOLID_YELLOW'] }],
          virtual: true,
        }),
      ],
    ];
    for (const [label, next] of mutations) {
      expect(classifyEntityChange(lane, next), label).toEqual(NO_IMPACT);
    }
  });

  it('lane geometry maps to the right stages', () => {
    const widthWidened: LaneEntity = {
      ...lane,
      leftSamples: [{ s: 0, width: 2.5 }],
    };
    expect(classifyEntityChange(lane, widthWidened)).toEqual({
      ...NO_IMPACT,
      overlap: true,
      laneGeometry: true,
    });

    const boundaryCurve = makeCurve([
      [0, 0],
      [1, 0],
    ]);
    const boundaryMoved = makeCurve([
      [0, 0.01],
      [1, 0.01],
    ]);
    const withBoundary: LaneEntity = {
      ...lane,
      leftBoundary: { ...lane.leftBoundary, curve: boundaryCurve },
    };
    expect(
      classifyEntityChange(withBoundary, {
        ...withBoundary,
        leftBoundary: { ...withBoundary.leftBoundary, curve: boundaryMoved },
      }),
    ).toEqual({ ...NO_IMPACT, overlap: true, laneGeometry: true });

    expect(
      classifyEntityChange(lane, {
        ...lane,
        centralCurve: makeCurve([
          [0, 0],
          [1, 0.01],
        ]),
      }),
    ).toEqual({ topology: true, overlap: true, laneGeometry: true, roadMembership: false });

    // Topology refs are authored data now: editing them must not trigger a
    // reconcile that re-derives the value away.
    expect(classifyEntityChange(lane, { ...lane, predecessorIds: [] })).toEqual(NO_IMPACT);
    expect(classifyEntityChange(lane, { ...lane, successorIds: ['lane2'] })).toEqual(NO_IMPACT);
    expect(classifyEntityChange(lane, { ...lane, leftNeighborForwardIds: ['lane3'] })).toEqual(
      NO_IMPACT,
    );
    expect(classifyEntityChange(lane, { ...lane, selfReverseLaneIds: ['lane4'] })).toEqual(
      NO_IMPACT,
    );

    // junctionId still feeds overlap `sameJunction`, but is not re-derived.
    expect(classifyEntityChange(lane, { ...lane, junctionId: null })).toEqual({
      ...NO_IMPACT,
      overlap: true,
    });

    expect(classifyEntityChange(undefined, lane)).toEqual({
      ...NO_IMPACT,
      topology: true,
      overlap: true,
    });
    expect(classifyEntityChange(lane, undefined)).toEqual({
      ...NO_IMPACT,
      topology: true,
      overlap: true,
    });
  });

  it('junction polygon drives topology and overlap; type alone is inert', () => {
    const junction = makeJunction('j1');
    expect(
      classifyEntityChange(junction, {
        ...junction,
        polygon: makePolygon([
          [0, 0],
          [2, 0],
          [2, 2],
        ]),
      }),
    ).toEqual({
      ...NO_IMPACT,
      topology: true,
      overlap: true,
    });
    expect(classifyEntityChange(junction, { ...junction, type: 'IN_ROAD' })).toEqual(NO_IMPACT);
    expect(classifyEntityChange(undefined, junction)).toEqual({
      ...NO_IMPACT,
      topology: true,
      overlap: true,
    });
    expect(classifyEntityChange(junction, undefined)).toEqual({
      ...NO_IMPACT,
      topology: true,
      overlap: true,
    });
  });

  it('road section membership drives only road boundaries', () => {
    const road = makeRoadWithSections(['lane1']);
    expect(classifyEntityChange(road, makeRoadWithSections(['lane1', 'lane2']))).toEqual({
      ...NO_IMPACT,
      roadMembership: true,
    });
    expect(classifyEntityChange(road, { ...road, type: 'HIGHWAY' })).toEqual(NO_IMPACT);
    expect(classifyEntityChange(undefined, road)).toEqual(NO_IMPACT);
    expect(classifyEntityChange(road, undefined)).toEqual(NO_IMPACT);
  });

  it('overlap participants react only to geometry changes and add/remove', () => {
    const polygon = makePolygon([
      [0, 0],
      [1, 0],
      [1, 1],
    ]);
    const polygonMoved = makePolygon([
      [0, 0.1],
      [1, 0.1],
      [1, 1.1],
    ]);

    const crosswalk: CrosswalkEntity = {
      id: 'cw1',
      entityType: 'crosswalk',
      polygon,
      overlapIds: [],
    };
    expect(classifyEntityChange(crosswalk, { ...crosswalk, polygon: polygonMoved })).toEqual({
      ...NO_IMPACT,
      overlap: true,
    });
    expect(classifyEntityChange(undefined, crosswalk)).toEqual({ ...NO_IMPACT, overlap: true });

    const parkingSpace: ParkingSpaceEntity = {
      id: 'ps1',
      entityType: 'parkingSpace',
      polygon,
      heading: 0,
      overlapIds: [],
    };
    expect(classifyEntityChange(parkingSpace, { ...parkingSpace, heading: 1.5 })).toEqual(
      NO_IMPACT,
    );
    expect(classifyEntityChange(parkingSpace, { ...parkingSpace, polygon: polygonMoved })).toEqual({
      ...NO_IMPACT,
      overlap: true,
    });

    const signal: SignalEntity = {
      id: 'sig1',
      entityType: 'signal',
      boundary: polygon,
      subsignals: [],
      type: 'MIX_3_HORIZONTAL',
      overlapIds: [],
      stopLines: [
        makeCurve([
          [0, 0],
          [1, 0],
        ]),
      ],
      signInfo: [],
    };
    expect(classifyEntityChange(signal, { ...signal, type: 'MIX_3_VERTICAL' })).toEqual(NO_IMPACT);
    expect(classifyEntityChange(signal, { ...signal, boundary: polygonMoved })).toEqual({
      ...NO_IMPACT,
      overlap: true,
    });
    expect(
      classifyEntityChange(signal, {
        ...signal,
        stopLines: [
          makeCurve([
            [0, 0.1],
            [1, 0.1],
          ]),
        ],
      }),
    ).toEqual({ ...NO_IMPACT, overlap: true });
    expect(classifyEntityChange(undefined, signal)).toEqual({ ...NO_IMPACT, overlap: true });

    const stopSign: StopSignEntity = {
      id: 'ss1',
      entityType: 'stopSign',
      stopLines: [
        makeCurve([
          [0, 0],
          [1, 0],
        ]),
      ],
      type: 'ONE_WAY',
      overlapIds: [],
    };
    expect(classifyEntityChange(stopSign, { ...stopSign, type: 'ALL_WAY' })).toEqual(NO_IMPACT);
    expect(
      classifyEntityChange(stopSign, {
        ...stopSign,
        stopLines: [
          makeCurve([
            [0, 0.1],
            [1, 0.1],
          ]),
        ],
      }),
    ).toEqual({ ...NO_IMPACT, overlap: true });

    const speedBump: SpeedBumpEntity = {
      id: 'sb1',
      entityType: 'speedBump',
      position: [
        makeCurve([
          [0, 0],
          [1, 0],
        ]),
      ],
      overlapIds: [],
    };
    expect(
      classifyEntityChange(speedBump, {
        ...speedBump,
        position: [
          makeCurve([
            [0, 0.1],
            [1, 0.1],
          ]),
        ],
      }),
    ).toEqual({ ...NO_IMPACT, overlap: true });

    const barrierGate: BarrierGateEntity = {
      id: 'bg1',
      entityType: 'barrierGate',
      type: 'ROD',
      polygon,
      stopLines: [
        makeCurve([
          [0, 0],
          [1, 0],
        ]),
      ],
      overlapIds: [],
    };
    expect(classifyEntityChange(barrierGate, { ...barrierGate, type: 'FENCE' })).toEqual(NO_IMPACT);
    expect(
      classifyEntityChange(barrierGate, {
        ...barrierGate,
        stopLines: [
          makeCurve([
            [0, 0.1],
            [1, 0.1],
          ]),
        ],
      }),
    ).toEqual({ ...NO_IMPACT, overlap: true });

    const pnc: PNCJunctionEntity = {
      id: 'pnc1',
      entityType: 'pncJunction',
      polygon,
      overlapIds: [],
      passageGroups: [],
    };
    expect(classifyEntityChange(pnc, { ...pnc, polygon: polygonMoved })).toEqual({
      ...NO_IMPACT,
      overlap: true,
    });
    expect(
      classifyEntityChange(pnc, {
        ...pnc,
        passageGroups: [{ id: 'pg1', passages: [] }],
      }),
    ).toEqual(NO_IMPACT);

    const area: AreaEntity = {
      id: 'area1',
      entityType: 'area',
      type: 'Driveable',
      polygon,
      overlapIds: [],
    };
    expect(classifyEntityChange(area, { ...area, polygon: polygonMoved })).toEqual({
      ...NO_IMPACT,
      overlap: true,
    });
    expect(classifyEntityChange(area, { ...area, name: 'renamed' })).toEqual(NO_IMPACT);
  });

  it('non-derived entities stay inert', () => {
    const overlap = makeOverlapEntity('Overlap_Official');
    const mergeToggled: OverlapEntity = {
      ...overlap,
      objects: overlap.objects.map((object) =>
        object.objectType === 'lane'
          ? { ...object, laneOverlapInfo: { ...object.laneOverlapInfo, isMerge: true } }
          : object,
      ),
    };
    expect(classifyEntityChange(overlap, mergeToggled)).toEqual(NO_IMPACT);
    expect(
      classifyEntityChange(overlap, { ...overlap, _userOverrides: ['regionOverlaps'] }),
    ).toEqual(NO_IMPACT);

    const rsu: RSUEntity = { id: 'rsu1', entityType: 'rsu', junctionId: 'j1', overlapIds: [] };
    expect(classifyEntityChange(rsu, { ...rsu, junctionId: null })).toEqual(NO_IMPACT);

    const poly = makePolyline('p1');
    expect(
      classifyEntityChange(poly, {
        ...poly,
        points: [
          { x: 5, y: 5 },
          { x: 6, y: 6 },
        ],
      }),
    ).toEqual(NO_IMPACT);

    const parkingLot: ParkingLotEntity = {
      id: 'pl1',
      entityType: 'parkingLot',
      polygon: makePolygon([
        [0, 0],
        [1, 0],
        [1, 1],
      ]),
      overlapIds: [],
    };
    expect(
      classifyEntityChange(parkingLot, {
        ...parkingLot,
        polygon: makePolygon([
          [0, 0.1],
          [1, 0.1],
          [1, 1.1],
        ]),
      }),
    ).toEqual(NO_IMPACT);
  });
});

describe('mapMutationPipeline — field-aware narrow scope', () => {
  function officialFixture() {
    const boundary = {
      outerPolygon: {
        edges: [
          {
            type: 'LEFT_BOUNDARY' as const,
            curve: makeCurve([
              [0, 0],
              [1, 0],
            ]),
          },
        ],
      },
      holes: [],
    };
    const laneA = makeLane('laneA', [0, 0], [1, 0], {
      successorIds: ['laneB'],
      overlapIds: [OFFICIAL_OVERLAP_ID],
      junctionId: 'j1',
    });
    const laneB = makeLane('laneB', [10, 10], [11, 11], { predecessorIds: ['laneA'] });
    const junction = makeJunction('j1'); // polygon far from laneA intentionally
    const junctionFar: JunctionEntity = {
      ...junction,
      polygon: makePolygon([
        [20, 20],
        [21, 20],
        [21, 21],
      ]),
    };
    const crosswalk: CrosswalkEntity = {
      id: 'cw1',
      entityType: 'crosswalk',
      polygon: makePolygon([
        [0.5, -0.5],
        [0.6, -0.5],
        [0.6, 0.5],
        [0.5, 0.5],
      ]),
      overlapIds: [OFFICIAL_OVERLAP_ID],
    };
    const overlap = makeOverlapEntity(OFFICIAL_OVERLAP_ID, 'laneA', 'cw1');
    const road: RoadEntity = {
      ...makeRoad('road1', ['laneA']),
      sections: [{ id: 'road1_s0', laneIds: ['laneA'], boundary }],
    };
    const map = mapOf(laneA, laneB, junctionFar, crosswalk, overlap, road);
    return { map, laneA, laneB, junction: junctionFar, crosswalk, overlap, road };
  }

  it.each([
    ['speedLimit', (lane: LaneEntity) => ({ ...lane, speedLimit: (lane.speedLimit ?? 0) + 1 })],
    ['turn', (lane: LaneEntity) => ({ ...lane, turn: 'RIGHT_TURN' as const })],
    ['direction', (lane: LaneEntity) => ({ ...lane, direction: 'BIDIRECTION' as const })],
    ['type', (lane: LaneEntity) => ({ ...lane, type: 'SIDEWALK' as const })],
    ['length', (lane: LaneEntity) => ({ ...lane, length: 2 })],
    [
      'boundaryType',
      (lane: LaneEntity): LaneEntity => ({
        ...lane,
        leftBoundary: {
          ...lane.leftBoundary,
          boundaryType: [{ s: 0, types: ['DOTTED_YELLOW'] }],
          virtual: true,
        },
      }),
    ],
  ] as const)(
    'lane %s edit leaves neighbours, overlaps and road boundaries byte-identical',
    (_label, mutate) => {
      const { map, laneA, laneB, junction, crosswalk, overlap, road } = officialFixture();
      const next = mutate(laneA);
      const result = applyMapMutation(map, {
        upserts: [[laneA.id, next]],
        previousEntities: new Map([[laneA.id, laneA]]),
      });

      expect(result.topologyReconciled).toBe(false);
      expect(result.changedLaneGeometryIds.size).toBe(0);
      expect(result.entities.get('laneA')).toBe(next);

      // Untouched entities keep their exact object identity.
      expect(result.entities.get('laneB')).toBe(laneB);
      expect(result.entities.get('j1')).toBe(junction);
      expect(result.entities.get('cw1')).toBe(crosswalk);
      expect(result.entities.get(OFFICIAL_OVERLAP_ID)).toBe(overlap);
      expect(result.entities.get('road1')).toBe(road);

      // Official topology / overlap / junction references are preserved verbatim.
      const edited = result.entities.get('laneA') as LaneEntity;
      expect(edited.successorIds).toEqual(['laneB']);
      expect(edited.junctionId).toBe('j1');
      expect(edited.overlapIds).toEqual([OFFICIAL_OVERLAP_ID]);
    },
  );

  it('explicit topology-only edits are written verbatim without topology reconcile', () => {
    const laneA = makeLane('laneA', [0, 0], [1, 0], { successorIds: ['laneB'] });
    const laneB = makeLane('laneB', [1, 0], [2, 0], { predecessorIds: ['laneA'] });
    const base = mapOf(laneA, laneB);
    const edited: LaneEntity = {
      ...laneA,
      successorIds: ['laneC'],
      junctionId: 'j9',
      _userOverrides: ['successorIds', 'junctionId'],
    };

    const result = applyMapMutation(base, {
      upserts: [['laneA', edited]],
      previousEntities: new Map([['laneA', laneA]]),
    });

    expect(result.topologyReconciled).toBe(false);
    expect(result.entities.get('laneB')).toBe(laneB);
    const stored = result.entities.get('laneA') as LaneEntity;
    expect(stored.successorIds).toEqual(['laneC']);
    expect(stored.junctionId).toBe('j9');
  });

  it('geometry edit preserves overridden topology fields while deriving the rest', () => {
    const laneA = makeLane('laneA', [0, 0], [1, 0], {
      successorIds: ['laneAuthored'],
      junctionId: 'jAuthored',
      _userOverrides: ['successorIds', 'junctionId'],
    });
    const laneB = makeLane('laneB', [1, 0], [2, 0], { predecessorIds: ['laneA'] });
    const moved: LaneEntity = {
      ...laneA,
      centralCurve: makeCurve([
        [0, 0],
        [1, 0.001],
      ]),
    };

    const result = applyMapMutation(mapOf(laneA, laneB), {
      upserts: [['laneA', moved]],
      previousEntities: new Map([['laneA', laneA]]),
    });

    const stored = result.entities.get('laneA') as LaneEntity;
    // Overridden fields keep their authored values even though geometry changed.
    expect(stored.successorIds).toEqual(['laneAuthored']);
    expect(stored.junctionId).toBe('jAuthored');
    // Non-overridden fields still re-derive from the new geometry.
    expect(stored.predecessorIds).toEqual([]);
  });

  it('import-pinned lane topology survives geometry edits and peer reconciliation', () => {
    const laneA = makeLane('laneA', [0, 0], [1, 0], {
      successorIds: ['laneB'],
      junctionId: null,
      _userOverrides: ['topology'],
    });
    const laneB = makeLane('laneB', [1, 0], [2, 0], {
      predecessorIds: ['laneA'],
      _userOverrides: ['topology'],
    });
    const moved: LaneEntity = {
      ...laneA,
      centralCurve: makeCurve([
        [5, 5],
        [6, 5],
      ]),
    };

    const result = applyMapMutation(mapOf(laneA, laneB), {
      upserts: [['laneA', moved]],
      previousEntities: new Map([['laneA', laneA]]),
    });

    const storedA = result.entities.get('laneA') as LaneEntity;
    const storedB = result.entities.get('laneB') as LaneEntity;
    expect(storedA.successorIds).toEqual(['laneB']);
    expect(storedA.junctionId).toBeNull();
    expect(storedB.predecessorIds).toEqual(['laneA']);
  });

  it('lane width change recomputes road boundary but not topology or neighbours', () => {
    const laneA = makeLane('laneA', [0, 0], [1, 0], {
      leftSamples: [{ s: 0, width: 1.5 }],
      rightSamples: [{ s: 0, width: 1.5 }],
    });
    const laneB = makeLane('laneB', [1, 0], [2, 0]);
    const road = makeRoad('road1', ['laneA']);
    const base = mapOf(laneA, laneB, road);
    const widened: LaneEntity = {
      ...laneA,
      leftSamples: [{ s: 0, width: 3 }],
      rightSamples: [{ s: 0, width: 3 }],
    };

    const result = applyMapMutation(base, {
      upserts: [['laneA', widened]],
      previousEntities: new Map([['laneA', laneA]]),
    });

    expect(result.topologyReconciled).toBe(false);
    expect(result.changedLaneGeometryIds).toEqual(new Set(['laneA']));
    expect(result.entities.get('laneB')).toBe(laneB);
    expect((result.entities.get('laneA') as LaneEntity).successorIds).toEqual([]);

    const nextRoad = result.entities.get('road1') as RoadEntity;
    expect(nextRoad).not.toBe(road);
    const edges = nextRoad.sections[0]!.boundary?.outerPolygon.edges ?? [];
    expect(edges.length).toBeGreaterThan(0);
    const points = edges.flatMap((edge) =>
      edge.curve.segments.flatMap((segment) => segment.lineSegment.points),
    );
    // Corridor width 3 m on each side → boundary extends ~±3 m laterally
    // (synthetic coordinates are degrees, lat meters ≈ 111_320 m/deg).
    const maxLateralMeters = Math.max(...points.map((point) => Math.abs(point.y))) * 111_320;
    expect(maxLateralMeters).toBeGreaterThan(2);
  });
});
