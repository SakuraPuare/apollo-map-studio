import { describe, expect, it } from 'vitest';
import type {
  AreaEntity,
  BarrierGateEntity,
  CrosswalkEntity,
  Curve,
  JunctionEntity,
  LaneEntity,
  ObjectOverlapInfo,
  OverlapEntity,
  PNCJunctionEntity,
  RoadEntity,
  RSUEntity,
  SignalEntity,
} from '@/types/apollo';
import type { MapEntity } from '@/types/entities';
import { makeOverlapId } from '../overlap/overlapId';
import { makeRegionId } from '../overlap/regionId';
import { renameEntityId, validateEntityRename, rewriteEntityIdReferences } from '../renameEntityId';
import { classifyEntityChange, NO_ENTITY_CHANGE_IMPACT } from '../topologyAffecting';

function curve(
  points: Array<{ x: number; y: number }> = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
  ],
): Curve {
  return { segments: [{ lineSegment: { points } }] };
}

function makeLane(id: string, overrides: Partial<LaneEntity> = {}): LaneEntity {
  return {
    id,
    entityType: 'lane',
    centralCurve: curve(),
    leftBoundary: { curve: curve(), length: 1, boundaryType: [{ s: 0, types: ['SOLID_WHITE'] }] },
    rightBoundary: { curve: curve(), length: 1, boundaryType: [{ s: 0, types: ['SOLID_WHITE'] }] },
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
    leftSamples: [{ s: 0, width: 1.5 }],
    rightSamples: [{ s: 0, width: 1.5 }],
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
        { x: 2, y: -1 },
        { x: 2, y: 2 },
      ],
    },
    type: 'CROSS_ROAD',
    overlapIds: [],
  };
}

function makeRoad(
  id: string,
  laneIds: string[] = [],
  overrides: Partial<RoadEntity> = {},
): RoadEntity {
  return {
    id,
    entityType: 'road',
    sections: [{ id: `${id}_s0`, laneIds }],
    junctionId: null,
    type: 'CITY_ROAD',
    ...overrides,
  };
}

function makeSignal(id: string): SignalEntity {
  return {
    id,
    entityType: 'signal',
    boundary: {
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
      ],
    },
    subsignals: [{ id: 'sub_1', type: 'CIRCLE' }],
    type: 'MIX_3_VERTICAL',
    overlapIds: [],
    stopLines: [curve()],
    signInfo: [],
  };
}

function makeCrosswalk(id: string): CrosswalkEntity {
  return {
    id,
    entityType: 'crosswalk',
    polygon: {
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
      ],
    },
    overlapIds: [],
  };
}

function makeArea(id: string): AreaEntity {
  return {
    id,
    entityType: 'area',
    type: 'Driveable',
    polygon: {
      points: [
        { x: 0, y: 0 },
        { x: 2, y: 0 },
        { x: 2, y: 2 },
      ],
    },
    overlapIds: [],
  };
}

function makeBarrierGate(id: string): BarrierGateEntity {
  return {
    id,
    entityType: 'barrierGate',
    type: 'ROD',
    polygon: {
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
      ],
    },
    stopLines: [curve()],
    overlapIds: [],
  };
}

function makeRSU(id: string, junctionId: string | null = null): RSUEntity {
  return { id, entityType: 'rsu', junctionId, overlapIds: [] };
}

function makePNC(id: string): PNCJunctionEntity {
  return {
    id,
    entityType: 'pncJunction',
    polygon: {
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
      ],
    },
    overlapIds: [],
    passageGroups: [
      {
        id: 'pg_1',
        passages: [
          {
            id: 'p_1',
            signalIds: ['signal_1'],
            yieldIds: ['yield_1'],
            stopSignIds: ['stop_1'],
            laneIds: ['lane_A'],
            type: 'ENTRANCE',
          },
        ],
      },
    ],
  };
}

function laneObject(objectId: string, regionOverlapId?: string): ObjectOverlapInfo {
  return {
    objectType: 'lane',
    objectId,
    laneOverlapInfo: regionOverlapId ? { regionOverlapId } : {},
  };
}

function crosswalkObject(objectId: string, regionOverlapId?: string): ObjectOverlapInfo {
  return {
    objectType: 'crosswalk',
    objectId,
    ...(regionOverlapId ? { regionOverlapId } : {}),
  };
}

function overlapEntity(
  id: string,
  objects: ObjectOverlapInfo[],
  regionIds: string[] = [],
): OverlapEntity {
  return {
    id,
    entityType: 'overlap',
    objects,
    regionOverlaps: regionIds.map((regionId) => ({
      id: regionId,
      polygons: [
        {
          points: [
            { x: 0, y: 0 },
            { x: 1, y: 0 },
            { x: 1, y: 1 },
          ],
        },
      ],
    })),
  };
}

function toMap(items: MapEntity[]): Map<string, MapEntity> {
  return new Map(items.map((item) => [item.id, item]));
}

describe('validateEntityRename', () => {
  it('rejects missing entities, empty ids, collisions, and derived overlaps', () => {
    const overlap = overlapEntity('overlap_1', []);
    const entities = toMap([makeLane('lane_1'), overlap]);

    expect(validateEntityRename(entities, 'ghost', 'Lane_1')).toMatchObject({
      ok: false,
      rejected: expect.stringContaining('not found'),
    });
    expect(validateEntityRename(entities, 'lane_1', '   ')).toMatchObject({
      ok: false,
      rejected: expect.stringContaining('empty'),
    });
    expect(validateEntityRename(entities, 'lane_1', 'overlap_1')).toMatchObject({
      ok: false,
      rejected: expect.stringContaining('already exists'),
    });
    expect(validateEntityRename(entities, 'overlap_1', 'overlap_2')).toMatchObject({
      ok: false,
      rejected: expect.stringContaining('derived'),
    });
  });

  it('trims the new id and treats same-id as a valid no-op', () => {
    const entities = toMap([makeLane('lane_1')]);
    expect(validateEntityRename(entities, 'lane_1', '  Lane_5  ')).toEqual({
      ok: true,
      oldId: 'lane_1',
      newId: 'Lane_5',
    });
    expect(validateEntityRename(entities, 'lane_1', ' lane_1 ')).toEqual({
      ok: true,
      oldId: 'lane_1',
      newId: 'lane_1',
    });
  });
});

describe('renameEntityId — lane cascade', () => {
  it('moves the key and rewrites topology, road, pnc, overlap and region references', () => {
    const overlapCwId = makeOverlapId(['lane_A', 'CW_1']);
    const overlapSigId = makeOverlapId(['lane_A', 'signal_1']);
    const regionId = makeRegionId(['lane_A', 'CW_1'], 0);

    const laneA = makeLane('lane_A', {
      predecessorIds: ['lane_B'],
      successorIds: ['lane_B'],
      leftNeighborForwardIds: ['lane_B'],
      rightNeighborForwardIds: ['lane_B'],
      leftNeighborReverseIds: ['lane_B'],
      rightNeighborReverseIds: ['lane_B'],
      selfReverseLaneIds: ['lane_B'],
      junctionId: 'J_1',
      overlapIds: [overlapCwId, overlapSigId],
      _userOverrides: ['turn'],
    });
    const laneB = makeLane('lane_B', {
      predecessorIds: ['lane_A'],
      successorIds: ['lane_A'],
      leftNeighborForwardIds: ['lane_A'],
      rightNeighborForwardIds: ['lane_A'],
      leftNeighborReverseIds: ['lane_A'],
      rightNeighborReverseIds: ['lane_A'],
      selfReverseLaneIds: ['lane_A'],
      junctionId: 'J_1',
    });
    const junction = makeJunction('J_1');
    const road = makeRoad('road_1', ['lane_A', 'lane_B'], { junctionId: 'J_1' });
    const signal = makeSignal('signal_1');
    signal.overlapIds = [overlapSigId];
    const crosswalk = makeCrosswalk('CW_1');
    crosswalk.overlapIds = [overlapCwId];
    const pnc = makePNC('pnc_1');
    const overlapCw = overlapEntity(
      overlapCwId,
      [laneObject('lane_A', regionId), crosswalkObject('CW_1', regionId)],
      [regionId],
    );
    const overlapSig = overlapEntity(overlapSigId, [
      laneObject('lane_A'),
      { objectType: 'signal', objectId: 'signal_1' },
    ]);

    const entities = toMap([
      laneA,
      laneB,
      junction,
      road,
      signal,
      crosswalk,
      pnc,
      overlapCw,
      overlapSig,
    ]);

    const outcome = renameEntityId(entities, 'lane_A', 'Lane_A');
    expect(outcome).toMatchObject({ ok: true, changed: true, oldId: 'lane_A', newId: 'Lane_A' });
    if (!outcome.ok) return;

    const next = outcome.entities;
    expect(next.has('lane_A')).toBe(false);
    expect(next.has('Lane_A')).toBe(true);
    // Original map is untouched.
    expect(entities.has('lane_A')).toBe(true);
    expect(entities.get('lane_A')).toBe(laneA);

    const renamed = next.get('Lane_A') as LaneEntity;
    expect(renamed.id).toBe('Lane_A');
    // Identity change only: geometry references are carried through verbatim.
    expect(renamed.centralCurve).toBe(laneA.centralCurve);
    expect(renamed.leftBoundary).toBe(laneA.leftBoundary);
    expect(renamed.leftSamples).toBe(laneA.leftSamples);
    expect(renamed._userOverrides).toBe(laneA._userOverrides);
    expect(renamed.junctionId).toBe('J_1');

    const nextOverlapCwId = makeOverlapId(['Lane_A', 'CW_1']);
    const nextOverlapSigId = makeOverlapId(['Lane_A', 'signal_1']);
    const nextRegionId = makeRegionId(['Lane_A', 'CW_1'], 0);

    expect(renamed.overlapIds).toEqual([nextOverlapCwId, nextOverlapSigId]);

    const nextLaneB = next.get('lane_B') as LaneEntity;
    expect(nextLaneB.predecessorIds).toEqual(['Lane_A']);
    expect(nextLaneB.successorIds).toEqual(['Lane_A']);
    expect(nextLaneB.leftNeighborForwardIds).toEqual(['Lane_A']);
    expect(nextLaneB.rightNeighborForwardIds).toEqual(['Lane_A']);
    expect(nextLaneB.leftNeighborReverseIds).toEqual(['Lane_A']);
    expect(nextLaneB.rightNeighborReverseIds).toEqual(['Lane_A']);
    expect(nextLaneB.selfReverseLaneIds).toEqual(['Lane_A']);

    const nextRoad = next.get('road_1') as RoadEntity;
    expect(nextRoad.sections[0]!.laneIds).toEqual(['Lane_A', 'lane_B']);
    expect(nextRoad.junctionId).toBe('J_1');

    const nextPnc = next.get('pnc_1') as PNCJunctionEntity;
    expect(nextPnc.passageGroups[0]!.passages[0]!.laneIds).toEqual(['Lane_A']);

    // Untouched entities keep object identity.
    expect(next.get('J_1')).toBe(junction);

    const nextSignal = next.get('signal_1') as SignalEntity;
    expect(nextSignal.overlapIds).toEqual([nextOverlapSigId]);
    const nextCrosswalk = next.get('CW_1') as CrosswalkEntity;
    expect(nextCrosswalk.overlapIds).toEqual([nextOverlapCwId]);

    expect(next.has(overlapCwId)).toBe(false);
    expect(next.has(nextOverlapCwId)).toBe(true);
    const nextOverlapCw = next.get(nextOverlapCwId) as OverlapEntity;
    expect(nextOverlapCw.id).toBe(nextOverlapCwId);
    expect(nextOverlapCw.objects[0]).toMatchObject({
      objectType: 'lane',
      objectId: 'Lane_A',
      laneOverlapInfo: { regionOverlapId: nextRegionId },
    });
    expect(nextOverlapCw.objects[1]).toMatchObject({
      objectType: 'crosswalk',
      objectId: 'CW_1',
      regionOverlapId: nextRegionId,
    });
    expect(nextOverlapCw.regionOverlaps[0]!.id).toBe(nextRegionId);

    const nextOverlapSig = next.get(nextOverlapSigId) as OverlapEntity;
    expect(nextOverlapSig.objects[0]).toMatchObject({ objectId: 'Lane_A' });
    expect(nextOverlapSig.objects[1]).toMatchObject({ objectId: 'signal_1' });

    expect(outcome.changedIds).toContain('Lane_A');
    expect(outcome.changedIds).toContain('lane_B');
    expect(outcome.changedIds).toContain('road_1');
    expect(outcome.changedIds).toContain('pnc_1');
    expect(outcome.changedIds).toContain('signal_1');
    expect(outcome.changedIds).toContain('CW_1');
    expect(outcome.changedIds).toContain(nextOverlapCwId);
    expect(outcome.changedIds).toContain(nextOverlapSigId);
  });

  it('preserves authored official overlap and region ids while updating participants', () => {
    const regionId = 'RegionOverlapInfo_Lane_3Crosswalk_3';
    const overlapId = 'Overlap_Lane_3Crosswalk_3';
    const lane = makeLane('Lane_3', { overlapIds: [overlapId] });
    const crosswalk = makeCrosswalk('Crosswalk_3');
    crosswalk.overlapIds = [overlapId];
    const overlap = overlapEntity(
      overlapId,
      [laneObject('Lane_3', regionId), crosswalkObject('Crosswalk_3', regionId)],
      [regionId],
    );
    const entities = toMap([lane, crosswalk, overlap]);

    const outcome = renameEntityId(entities, 'Lane_3', 'Lane_X');
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;

    expect(outcome.entities.has(overlapId)).toBe(true);
    const nextOverlap = outcome.entities.get(overlapId) as OverlapEntity;
    expect(nextOverlap.id).toBe(overlapId);
    expect(nextOverlap.objects[0]).toMatchObject({
      objectId: 'Lane_X',
      laneOverlapInfo: { regionOverlapId: regionId },
    });
    expect(nextOverlap.regionOverlaps[0]!.id).toBe(regionId);
    expect((outcome.entities.get('Crosswalk_3') as CrosswalkEntity).overlapIds).toEqual([
      overlapId,
    ]);
    expect((outcome.entities.get('Lane_X') as LaneEntity).overlapIds).toEqual([overlapId]);
  });

  it('keeps non-canonical derived-looking overlap ids stable', () => {
    const overlap = overlapEntity('overlap_custom', [
      laneObject('lane_1'),
      { objectType: 'signal', objectId: 'signal_1' },
    ]);
    const lane = makeLane('lane_1', { overlapIds: ['overlap_custom'] });
    const signal = makeSignal('signal_1');
    signal.overlapIds = ['overlap_custom'];
    const entities = toMap([lane, signal, overlap]);

    const outcome = renameEntityId(entities, 'signal_1', 'Signal_5');
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;

    expect(outcome.entities.has('overlap_custom')).toBe(true);
    expect((outcome.entities.get('overlap_custom') as OverlapEntity).objects[1]).toMatchObject({
      objectId: 'Signal_5',
    });
    expect((outcome.entities.get('lane_1') as LaneEntity).overlapIds).toEqual(['overlap_custom']);
    expect((outcome.entities.get('Signal_5') as SignalEntity).overlapIds).toEqual([
      'overlap_custom',
    ]);
  });

  it('rewrites signal references and re-derives canonical overlap ids', () => {
    const oldOverlapId = makeOverlapId(['lane_1', 'signal_1']);
    const newOverlapId = makeOverlapId(['lane_1', 'Signal_5']);
    const lane = makeLane('lane_1', { overlapIds: [oldOverlapId] });
    const signal = makeSignal('signal_1');
    signal.overlapIds = [oldOverlapId];
    const overlap = overlapEntity(oldOverlapId, [
      laneObject('lane_1'),
      { objectType: 'signal', objectId: 'signal_1' },
    ]);
    const entities = toMap([lane, signal, overlap]);

    const outcome = renameEntityId(entities, 'signal_1', 'Signal_5');
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;

    expect(outcome.entities.has(oldOverlapId)).toBe(false);
    expect(outcome.entities.has(newOverlapId)).toBe(true);
    expect((outcome.entities.get('lane_1') as LaneEntity).overlapIds).toEqual([newOverlapId]);
    expect((outcome.entities.get('Signal_5') as SignalEntity).overlapIds).toEqual([newOverlapId]);
    expect((outcome.entities.get(newOverlapId) as OverlapEntity).objects[1]).toMatchObject({
      objectType: 'signal',
      objectId: 'Signal_5',
    });
  });
});

describe('renameEntityId — other entity types', () => {
  it('rewrites junctionId on lanes, roads and RSUs plus junction overlap participants', () => {
    const overlapId = makeOverlapId(['J_1', 'lane_1']);
    const newOverlapId = makeOverlapId(['Junction_1', 'lane_1']);
    const lane = makeLane('lane_1', { junctionId: 'J_1', overlapIds: [overlapId] });
    const junction = makeJunction('J_1');
    junction.overlapIds = [overlapId];
    const road = makeRoad('road_1', ['lane_1'], { junctionId: 'J_1' });
    const rsu = makeRSU('rsu_1', 'J_1');
    const overlap = overlapEntity(overlapId, [
      { objectType: 'junction', objectId: 'J_1' },
      laneObject('lane_1'),
    ]);
    const entities = toMap([lane, junction, road, rsu, overlap]);

    const outcome = renameEntityId(entities, 'J_1', 'Junction_1');
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;

    const next = outcome.entities;
    expect((next.get('lane_1') as LaneEntity).junctionId).toBe('Junction_1');
    expect((next.get('lane_1') as LaneEntity).overlapIds).toEqual([newOverlapId]);
    expect((next.get('road_1') as RoadEntity).junctionId).toBe('Junction_1');
    expect((next.get('rsu_1') as RSUEntity).junctionId).toBe('Junction_1');
    expect(next.has(newOverlapId)).toBe(true);
    expect((next.get(newOverlapId) as OverlapEntity).objects[0]).toMatchObject({
      objectType: 'junction',
      objectId: 'Junction_1',
    });
  });

  it('rewrites area and barrierGate overlap references', () => {
    const areaOverlap = makeOverlapId(['area_1', 'lane_1']);
    const barrierOverlap = makeOverlapId(['barriergate_1', 'lane_1']);
    const area = makeArea('area_1');
    area.overlapIds = [areaOverlap];
    const barrier = makeBarrierGate('barriergate_1');
    barrier.overlapIds = [barrierOverlap];
    const lane = makeLane('lane_1', { overlapIds: [areaOverlap, barrierOverlap] });
    const entities = toMap([
      area,
      barrier,
      lane,
      overlapEntity(areaOverlap, [
        { objectType: 'area', objectId: 'area_1' },
        laneObject('lane_1'),
      ]),
      overlapEntity(barrierOverlap, [
        { objectType: 'barrierGate', objectId: 'barriergate_1' },
        laneObject('lane_1'),
      ]),
    ]);

    const first = renameEntityId(entities, 'area_1', 'Area_3');
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const nextAreaOverlap = makeOverlapId(['Area_3', 'lane_1']);
    expect(first.entities.has(nextAreaOverlap)).toBe(true);
    expect((first.entities.get('lane_1') as LaneEntity).overlapIds).toEqual([
      nextAreaOverlap,
      barrierOverlap,
    ]);
    expect((first.entities.get('Area_3') as AreaEntity).overlapIds).toEqual([nextAreaOverlap]);

    const second = renameEntityId(first.entities, 'barriergate_1', 'BarrierGate_2');
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    const nextBarrierOverlap = makeOverlapId(['BarrierGate_2', 'lane_1']);
    expect(second.entities.has(nextBarrierOverlap)).toBe(true);
    expect((second.entities.get('lane_1') as LaneEntity).overlapIds).toEqual([
      nextAreaOverlap,
      nextBarrierOverlap,
    ]);
    expect((second.entities.get('BarrierGate_2') as BarrierGateEntity).overlapIds).toEqual([
      nextBarrierOverlap,
    ]);
  });

  it('updates a road wire id and preserves unknown raw fields', () => {
    const rawRoad = {
      ...makeRoad('road_1', ['lane_1'], { junctionId: 'J_1', _apolloId: 'road_orig' }),
      raw_extra: { keep: 'yes' },
    };
    const rawLane = { ...makeLane('lane_1'), raw_extra: { keep: 'lane' } };
    const entities = toMap([rawRoad, rawLane, makeJunction('J_1')]);

    const outcome = renameEntityId(entities, 'road_1', 'Road_7');
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;

    const renamed = outcome.entities.get('Road_7');
    expect(renamed).toMatchObject({
      id: 'Road_7',
      entityType: 'road',
      _apolloId: 'Road_7',
      raw_extra: { keep: 'yes' },
    });
    if (renamed?.entityType === 'road') {
      expect(renamed.sections[0]!.laneIds).toEqual(['lane_1']);
    }
  });

  it('rejects invalid renames without mutating the input map', () => {
    const lane = makeLane('lane_1');
    const entities = toMap([lane]);

    const collision = renameEntityId(entities, 'lane_1', 'lane_1');
    expect(collision).toMatchObject({ ok: true, changed: false });
    expect(collision.entities).toBe(entities);

    const missing = renameEntityId(entities, 'ghost', 'Lane_1');
    expect(missing).toMatchObject({ ok: false, changed: false });
    expect(missing.entities).toBe(entities);

    const empty = renameEntityId(entities, 'lane_1', '  ');
    expect(empty).toMatchObject({ ok: false, changed: false });
    expect(empty.entities).toBe(entities);
    expect(entities.get('lane_1')).toBe(lane);
  });

  it('rewrites references for arbitrary maps through the pure rewrite helper', () => {
    const lane = makeLane('lane_1', { predecessorIds: ['lane_0'] });
    const rewritten = rewriteEntityIdReferences(lane, {
      entityIds: new Map([['lane_0', 'Lane_0']]),
    });
    expect(rewritten).not.toBe(lane);
    expect(rewritten.id).toBe('lane_1');
    expect(rewritten.predecessorIds).toEqual(['Lane_0']);
    expect(rewritten.centralCurve).toBe(lane.centralCurve);

    const unchanged = rewriteEntityIdReferences(lane, {
      entityIds: new Map([['unrelated', 'X']]),
    });
    expect(unchanged).toBe(lane);
  });
});

describe('classifyEntityChange — rename is identity-only', () => {
  it('treats id-only renames of lanes, junctions, roads and signals as no impact', () => {
    const lane = makeLane('lane_1', { junctionId: 'J_1', predecessorIds: ['lane_0'] });
    const renamedLane = rewriteEntityIdReferences(lane, {
      entityIds: new Map([['lane_1', 'Lane_1']]),
    });
    expect(classifyEntityChange(lane, renamedLane)).toEqual(NO_ENTITY_CHANGE_IMPACT);

    const junction = makeJunction('J_1');
    const renamedJunction = rewriteEntityIdReferences(junction, {
      entityIds: new Map([['J_1', 'Junction_1']]),
    });
    expect(classifyEntityChange(junction, renamedJunction)).toEqual(NO_ENTITY_CHANGE_IMPACT);

    const road = makeRoad('road_1', ['lane_1']);
    const renamedRoad = rewriteEntityIdReferences(road, {
      entityIds: new Map([['road_1', 'Road_1']]),
    });
    expect(classifyEntityChange(road, renamedRoad)).toEqual(NO_ENTITY_CHANGE_IMPACT);

    const signal = makeSignal('signal_1');
    const renamedSignal = rewriteEntityIdReferences(signal, {
      entityIds: new Map([['signal_1', 'Signal_1']]),
    });
    expect(classifyEntityChange(signal, renamedSignal)).toEqual(NO_ENTITY_CHANGE_IMPACT);
  });

  it('still reports geometry changes that accompany an id change', () => {
    const lane = makeLane('lane_1');
    const moved = {
      ...makeLane('Lane_1'),
      centralCurve: curve([
        { x: 0, y: 0 },
        { x: 5, y: 5 },
      ]),
    };
    const impact = classifyEntityChange(lane, moved);
    expect(impact.topology).toBe(true);
    expect(impact.laneGeometry).toBe(true);
    expect(impact.overlap).toBe(true);
  });
});
