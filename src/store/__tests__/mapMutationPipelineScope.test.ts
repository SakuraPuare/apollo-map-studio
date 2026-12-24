/**
 * Narrow mutation scope — store-level regressions.
 *
 * 属性编辑（speed_limit / turn / direction / boundaryType …）走 updateEntity →
 * applyMapMutation 时不得触发拓扑 / overlap / 道路边界重算；删除 / 新增 lane
 * 只影响真正相邻或重叠的实体。含两张真实官方地图（ParkingLot_V1.0 /
 * Junction_V1.0）的 hasMapBin 守卫回归。
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { useMapStore } from '../mapStore';
import { useLicenseStore } from '../licenseStore';
import { resetSharedSpatialIndex } from '@/core/elements/overlap';
import { decodeMapBin } from '@/io/proto/binCodec';
import { apolloMapToLonLat } from '@/io/proto/adapter';
import { apolloMapToEntities } from '@/io/proto/entityBridge';
import { hasMapBin, resolveMapBin } from '@/io/proto/__tests__/mapDataPaths';
import type { LicenseState } from '@/lib/license-bridge';
import type {
  CrosswalkEntity,
  Curve,
  LaneEntity,
  OverlapEntity,
  RoadBoundary,
  RoadEntity,
} from '@/types/apollo';
import type { GeoPoint, MapEntity } from '@/types/entities';

const { addEntity, updateEntity, removeEntity } = useMapStore.getState();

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

beforeEach(() => {
  useMapStore.setState({ entities: new Map() });
  useMapStore.temporal.getState().clear();
  resetSharedSpatialIndex();
  useLicenseStore.setState({
    state: editableLicenseState,
    initialized: true,
    promptActivation: () => {},
  });
});

afterEach(() => {
  resetSharedSpatialIndex();
});

function entities(): ReadonlyMap<string, MapEntity> {
  return useMapStore.getState().entities;
}

function replaceMap(map: ReadonlyMap<string, MapEntity>): void {
  useMapStore.getState().replaceImportedEntityMap(new Map(map));
}

function makeCurve(points: Array<[number, number]>): Curve {
  return {
    segments: [{ lineSegment: { points: points.map(([x, y]) => ({ x, y })) } }],
  };
}

function curvePointList(curve: Curve): GeoPoint[] {
  return curve.segments.flatMap((segment) => segment.lineSegment.points);
}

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

function makeCrosswalk(
  id: string,
  points: Array<[number, number]>,
  overlapIds: string[] = [],
): CrosswalkEntity {
  return {
    id,
    entityType: 'crosswalk',
    polygon: { points: points.map(([x, y]) => ({ x, y })) },
    overlapIds,
  };
}

function makeOverlap(id: string, laneId: string, crosswalkId: string): OverlapEntity {
  return {
    id,
    entityType: 'overlap',
    objects: [
      {
        objectType: 'lane',
        objectId: laneId,
        laneOverlapInfo: { startS: 0, endS: 1 },
      },
      { objectType: 'crosswalk', objectId: crosswalkId },
    ],
    regionOverlaps: [],
  };
}

function makeRoad(id: string, laneIds: string[], boundary?: RoadBoundary): RoadEntity {
  return {
    id,
    entityType: 'road',
    sections: [{ id: `${id}_s0`, laneIds, ...(boundary ? { boundary } : {}) }],
    junctionId: null,
    type: 'UNKNOWN_ROAD',
  };
}

const SENTINEL_BOUNDARY: RoadBoundary = {
  outerPolygon: {
    edges: [
      {
        type: 'LEFT_BOUNDARY',
        curve: makeCurve([
          [0, 0],
          [1, 0],
        ]),
      },
    ],
  },
  holes: [],
};

function sortedEntityJson(entries: Iterable<[string, MapEntity]>): Array<[string, string]> {
  return [...entries]
    .map(([id, entity]) => [id, JSON.stringify(entity)] as [string, string])
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}

function snapshotWithoutSpeedLimit(
  map: ReadonlyMap<string, MapEntity>,
  laneId: string,
): Array<[string, string]> {
  return sortedEntityJson(
    [...map.entries()].map(([id, entity]) => {
      if (id === laneId && entity.entityType === 'lane') {
        const { speedLimit: _speedLimit, ...rest } = entity;
        return [id, rest as MapEntity] as [string, MapEntity];
      }
      return [id, entity] as [string, MapEntity];
    }),
  );
}

// ─── synthetic store-level scope regressions ────────────────────────────────

describe('mapMutationPipeline — store-level narrow scope (synthetic)', () => {
  it('updateEntity on a pure attribute edit preserves official neighbours, overlaps and road boundary', () => {
    const laneA = makeLane('laneA', [0, 0], [1, 0], {
      successorIds: ['laneB'],
      overlapIds: ['Overlap_Official'],
    });
    const laneB = makeLane('laneB', [10, 10], [11, 11], { predecessorIds: ['laneA'] });
    const crosswalk = makeCrosswalk(
      'cw1',
      [
        [0.4, -0.4],
        [0.6, -0.4],
        [0.6, 0.4],
        [0.4, 0.4],
      ],
      ['Overlap_Official'],
    );
    const overlap = makeOverlap('Overlap_Official', 'laneA', 'cw1');
    const road = makeRoad('road1', ['laneA'], SENTINEL_BOUNDARY);

    replaceMap(
      new Map<string, MapEntity>([
        ['laneA', laneA],
        ['laneB', laneB],
        ['cw1', crosswalk],
        ['Overlap_Official', overlap],
        ['road1', road],
      ]),
    );

    updateEntity('laneA', { ...laneA, speedLimit: (laneA.speedLimit ?? 0) + 1 });

    const after = entities();
    const edited = after.get('laneA') as LaneEntity;
    expect(edited.speedLimit).toBe((laneA.speedLimit ?? 0) + 1);
    expect(edited.successorIds).toEqual(['laneB']);
    expect(edited.overlapIds).toEqual(['Overlap_Official']);
    expect(after.get('laneB')).toBe(laneB);
    expect(after.get('cw1')).toBe(crosswalk);
    expect(after.get('Overlap_Official')).toBe(overlap);
    expect(after.get('road1')).toBe(road);
  });

  it('removeEntity on a lane removes only its overlaps and clears its road membership', () => {
    const laneA = makeLane('laneA', [0, 0], [1, 0], {
      successorIds: ['laneB'],
      overlapIds: ['Overlap_Official'],
    });
    const laneB = makeLane('laneB', [1, 0], [2, 0], { predecessorIds: ['laneA'] });
    const laneFar = makeLane('laneFar', [100, 100], [101, 101]);
    const crosswalk = makeCrosswalk(
      'cw1',
      [
        [0.4, -0.4],
        [0.6, -0.4],
        [0.6, 0.4],
        [0.4, 0.4],
      ],
      ['Overlap_Official'],
    );
    const overlap = makeOverlap('Overlap_Official', 'laneA', 'cw1');
    const road = makeRoad('road1', ['laneA', 'laneB'], SENTINEL_BOUNDARY);
    const roadFar = makeRoad('roadFar', ['laneFar']);

    replaceMap(
      new Map<string, MapEntity>([
        ['laneA', laneA],
        ['laneB', laneB],
        ['laneFar', laneFar],
        ['cw1', crosswalk],
        ['Overlap_Official', overlap],
        ['road1', road],
        ['roadFar', roadFar],
      ]),
    );

    removeEntity('laneA');

    const after = entities();
    expect(after.has('laneA')).toBe(false);
    expect(after.has('Overlap_Official')).toBe(false);
    expect((after.get('cw1') as CrosswalkEntity).overlapIds).toEqual([]);
    expect((after.get('laneB') as LaneEntity).predecessorIds).not.toContain('laneA');
    expect(after.get('laneFar')).toBe(laneFar);
    expect(after.get('roadFar')).toBe(roadFar);

    const nextRoad = after.get('road1') as RoadEntity;
    expect(nextRoad.sections[0]!.laneIds).toEqual(['laneB']);
    expect(nextRoad.sections[0]!.boundary?.outerPolygon.edges.length).toBeGreaterThan(0);
  });

  it('addEntity of an unrelated lane leaves existing entities untouched', () => {
    const lane = makeLane('lane1', [0, 0], [1, 0]);
    const laneFar = makeLane('laneFar', [50, 50], [51, 51]);
    replaceMap(
      new Map<string, MapEntity>([
        ['lane1', lane],
        ['laneFar', laneFar],
      ]),
    );

    addEntity(makeLane('laneAdded', [80, 80], [81, 81]));

    const after = entities();
    expect(after.size).toBe(3);
    expect(after.get('lane1')).toBe(lane);
    expect(after.get('laneFar')).toBe(laneFar);
  });

  it('addEntity of an adjacent lane only updates the touching endpoint relation', () => {
    const laneA = makeLane('laneA', [0, 0], [1, 0]);
    const laneFar = makeLane('laneFar', [50, 50], [51, 51]);
    replaceMap(
      new Map<string, MapEntity>([
        ['laneA', laneA],
        ['laneFar', laneFar],
      ]),
    );

    addEntity(makeLane('laneC', [1, 0], [2, 0]));

    const after = entities();
    const updatedA = after.get('laneA') as LaneEntity;
    expect(updatedA.successorIds).toEqual(['laneC']);
    expect(updatedA.predecessorIds).toEqual([]);
    expect(updatedA.overlapIds).toEqual([]);
    const added = after.get('laneC') as LaneEntity;
    expect(added.predecessorIds).toEqual(['laneA']);
    expect(after.get('laneFar')).toBe(laneFar);
  });
});

// ─── real official maps (hasMapBin-guarded) ─────────────────────────────────

const LOCAL_TMERC =
  '+proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +ellps=WGS84 +datum=WGS84 +units=m +no_defs';

const REAL_MAPS = ['ParkingLot_V1.0', 'Junction_V1.0'] as const;
const mapCache = new Map<string, Promise<Map<string, MapEntity>>>();

function loadMap(name: string): Promise<Map<string, MapEntity>> {
  let pending = mapCache.get(name);
  if (!pending) {
    pending = (async () => {
      const bytes = new Uint8Array(readFileSync(resolveMapBin(name)));
      const decoded = await decodeMapBin(bytes);
      const { map } = await apolloMapToLonLat(decoded, LOCAL_TMERC, { inPlace: false });
      const entitiesList = apolloMapToEntities(map as Parameters<typeof apolloMapToEntities>[0]);
      return new Map(entitiesList.map((entity) => [entity.id, entity]));
    })();
    mapCache.set(name, pending);
  }
  return pending;
}

const TOPOLOGY_PEER_PAD_DEG = 20 / 111_320; // > NEIGHBOR_QUERY_PADDING_M (12 m)

interface LaneBBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

function lanePoints(lane: LaneEntity): GeoPoint[] {
  return curvePointList(lane.centralCurve);
}

function laneBBox(lane: LaneEntity): LaneBBox {
  const box: LaneBBox = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const point of lanePoints(lane)) {
    if (point.x < box.minX) box.minX = point.x;
    if (point.y < box.minY) box.minY = point.y;
    if (point.x > box.maxX) box.maxX = point.x;
    if (point.y > box.maxY) box.maxY = point.y;
  }
  return box;
}

function laneEndKeys(lane: LaneEntity): [string, string] | null {
  const points = lanePoints(lane);
  if (points.length < 2) return null;
  const first = points[0]!;
  const last = points[points.length - 1]!;
  return [
    `${first.x.toFixed(6)},${first.y.toFixed(6)}`,
    `${last.x.toFixed(6)},${last.y.toFixed(6)}`,
  ];
}

function laneReferencesLaneId(lane: LaneEntity, id: string): boolean {
  return [
    lane.predecessorIds,
    lane.successorIds,
    lane.leftNeighborForwardIds,
    lane.rightNeighborForwardIds,
    lane.leftNeighborReverseIds,
    lane.rightNeighborReverseIds,
    lane.selfReverseLaneIds,
  ].some((ids) => ids.includes(id));
}

function addTopologyPeers(
  lanes: readonly LaneEntity[],
  seed: LaneEntity,
  affected: Set<string>,
): void {
  const seedBox = laneBBox(seed);
  const seedEnds = laneEndKeys(seed);
  const cosLat = Math.max(0.01, Math.abs(Math.cos((lanePoints(seed)[0]!.y * Math.PI) / 180)));
  const padX = TOPOLOGY_PEER_PAD_DEG / cosLat;
  const padY = TOPOLOGY_PEER_PAD_DEG;
  for (const other of lanes) {
    if (affected.has(other.id)) continue;
    if (seedEnds) {
      const otherEnds = laneEndKeys(other);
      if (otherEnds && (seedEnds.includes(otherEnds[0]) || seedEnds.includes(otherEnds[1]))) {
        affected.add(other.id);
        continue;
      }
    }
    const box = laneBBox(other);
    if (
      box.minX <= seedBox.maxX + padX &&
      box.maxX >= seedBox.minX - padX &&
      box.minY <= seedBox.maxY + padY &&
      box.maxY >= seedBox.minY - padY
    ) {
      affected.add(other.id);
    }
  }
}

/**
 * Limits of what a lane removal may touch:
 *   removed lane + cascade-cleanup lanes referencing it (topology seed) +
 *   one-hop topology peers of those seeds + overlap participants of overlaps
 *   referencing the lane + roads containing the lane.
 */
function affectedByLaneRemoval(
  before: ReadonlyMap<string, MapEntity>,
  laneId: string,
): Set<string> {
  const affected = new Set<string>([laneId]);
  const lanes = [...before.values()].filter(
    (entity): entity is LaneEntity => entity.entityType === 'lane',
  );

  for (const entity of before.values()) {
    if (entity.entityType === 'road' && entity.sections.some((s) => s.laneIds.includes(laneId))) {
      affected.add(entity.id);
    }
    if (
      entity.entityType === 'overlap' &&
      entity.objects.some((object) => object.objectId === laneId)
    ) {
      affected.add(entity.id);
      for (const object of entity.objects) affected.add(object.objectId);
    }
  }

  const seeds = new Set<string>([laneId]);
  for (const lane of lanes) {
    if (lane.id !== laneId && laneReferencesLaneId(lane, laneId)) seeds.add(lane.id);
  }
  for (const seedId of seeds) {
    const seed = before.get(seedId);
    if (seed?.entityType === 'lane') addTopologyPeers(lanes, seed, affected);
  }
  return affected;
}

function entityOverlapIds(entity: MapEntity): readonly string[] | null {
  if ('overlapIds' in entity && Array.isArray(entity.overlapIds)) {
    return entity.overlapIds as string[];
  }
  return null;
}

function makeShiftedFarLane(source: LaneEntity, id: string): LaneEntity {
  const points = lanePoints(source).map((point) => ({ x: point.x + 0.5, y: point.y + 0.5 }));
  return {
    ...source,
    id,
    centralCurve: { segments: [{ lineSegment: { points } }] },
    leftBoundary: { curve: { segments: [] }, length: 0, boundaryType: [] },
    rightBoundary: { curve: { segments: [] }, length: 0, boundaryType: [] },
    leftSamples: source.leftSamples.slice(0, 1),
    rightSamples: source.rightSamples.slice(0, 1),
    leftRoadSamples: [],
    rightRoadSamples: [],
    turn: 'NO_TURN',
    direction: 'FORWARD',
    type: 'CITY_DRIVING',
    speedLimit: 3,
    predecessorIds: [],
    successorIds: [],
    leftNeighborForwardIds: [],
    rightNeighborForwardIds: [],
    leftNeighborReverseIds: [],
    rightNeighborReverseIds: [],
    selfReverseLaneIds: [],
    junctionId: null,
    overlapIds: [],
  };
}

const hasRealMaps = REAL_MAPS.every((name) => hasMapBin(name));

describe.runIf(hasRealMaps)('mapMutationPipeline — real maps narrow scope', () => {
  for (const mapName of REAL_MAPS) {
    it(
      `${mapName}: lane speed_limit edit leaves every other field byte-identical`,
      { timeout: 120_000 },
      async () => {
        const base = await loadMap(mapName);
        const lane = [...base.values()].find(
          (entity): entity is LaneEntity =>
            entity.entityType === 'lane' && entity.overlapIds.length > 0,
        );
        expect(lane).toBeDefined();

        replaceMap(base);
        const before = snapshotWithoutSpeedLimit(base, lane!.id);
        const nextSpeed = (lane!.speedLimit ?? 0) + 1;

        updateEntity(lane!.id, { ...lane!, speedLimit: nextSpeed });

        const after = entities();
        expect(after.size).toBe(base.size);
        expect((after.get(lane!.id) as LaneEntity).speedLimit).toBe(nextSpeed);
        // Neighbours, overlaps (ids/objects/regionOverlaps/overlapIds) and road
        // boundaries must be byte-identical.
        expect(snapshotWithoutSpeedLimit(after, lane!.id)).toEqual(before);
      },
    );

    it(
      `${mapName}: deleting a lane only touches its overlaps, road and neighbours`,
      { timeout: 120_000 },
      async () => {
        const cached = await loadMap(mapName);
        const before = new Map(cached);
        const lane = [...before.values()].find(
          (entity): entity is LaneEntity =>
            entity.entityType === 'lane' && entity.overlapIds.length > 0,
        );
        expect(lane).toBeDefined();
        const affected = affectedByLaneRemoval(before, lane!.id);
        const beforeJson = new Map(
          [...before.entries()].map(([id, entity]) => [id, JSON.stringify(entity)]),
        );
        const overlapsBefore = [...before.values()].filter(
          (entity) => entity.entityType === 'overlap',
        );
        const removedOverlapIds = overlapsBefore
          .filter(
            (overlap) =>
              overlap.entityType === 'overlap' &&
              overlap.objects.some((object) => object.objectId === lane!.id),
          )
          .map((overlap) => overlap.id);

        replaceMap(before);
        removeEntity(lane!.id);

        const after = entities();
        expect(after.has(lane!.id)).toBe(false);

        for (const overlapId of removedOverlapIds) {
          expect(after.has(overlapId), `overlap ${overlapId} should be gone`).toBe(false);
        }
        for (const overlap of overlapsBefore) {
          if (overlap.entityType !== 'overlap' || !removedOverlapIds.includes(overlap.id)) continue;
          for (const object of overlap.objects) {
            const participant = after.get(object.objectId);
            if (!participant) continue;
            expect(
              entityOverlapIds(participant) ?? [],
              `participant ${object.objectId} still references removed overlap ${overlap.id}`,
            ).not.toContain(overlap.id);
          }
        }
        const overlapsAfter = [...after.values()].filter(
          (entity) => entity.entityType === 'overlap',
        );
        expect(overlapsAfter.length).toBe(overlapsBefore.length - removedOverlapIds.length);

        for (const [id, entity] of after) {
          if (affected.has(id)) continue;
          expect(beforeJson.has(id), `unexpected new entity ${id}`).toBe(true);
          expect(JSON.stringify(entity), `unaffected entity ${id} changed`).toBe(
            beforeJson.get(id),
          );
        }
        for (const id of before.keys()) {
          if (affected.has(id)) continue;
          expect(after.has(id), `unaffected entity ${id} removed`).toBe(true);
        }

        for (const entity of before.values()) {
          if (
            entity.entityType === 'road' &&
            entity.sections.some((section) => section.laneIds.includes(lane!.id))
          ) {
            const nextRoad = after.get(entity.id) as RoadEntity | undefined;
            expect(nextRoad, `road ${entity.id} missing`).toBeDefined();
            expect(nextRoad!.sections.some((section) => section.laneIds.includes(lane!.id))).toBe(
              false,
            );
          }
        }
      },
    );

    it(
      `${mapName}: adding an unrelated lane leaves existing entities byte-identical`,
      { timeout: 120_000 },
      async () => {
        const cached = await loadMap(mapName);
        const before = new Map(cached);
        const source = [...before.values()].find(
          (entity): entity is LaneEntity => entity.entityType === 'lane',
        );
        expect(source).toBeDefined();
        const newLane = makeShiftedFarLane(source!, 'Lane_Added_Far');
        const beforeSnapshot = sortedEntityJson(before);

        replaceMap(before);
        addEntity(newLane);

        const after = entities();
        expect(after.size).toBe(before.size + 1);
        expect(after.has('Lane_Added_Far')).toBe(true);
        const existingAfter = new Map(
          [...after.entries()].filter(([id]) => id !== 'Lane_Added_Far'),
        );
        expect(sortedEntityJson(existingAfter)).toEqual(beforeSnapshot);
      },
    );
  }
});
