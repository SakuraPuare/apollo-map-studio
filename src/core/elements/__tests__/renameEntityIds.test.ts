import { describe, expect, it } from 'vitest';
import type { Curve, LaneEntity, OverlapEntity, RoadEntity } from '@/types/apollo';
import type { MapEntity } from '@/types/entities';
import { renameEntityIds } from '../renameEntityId';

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
    leftSamples: [],
    rightSamples: [],
    leftRoadSamples: [],
    rightRoadSamples: [],
    ...overrides,
  };
}

function makeRoad(id: string, laneIds: string[]): RoadEntity {
  return {
    id,
    entityType: 'road',
    sections: [{ id: 's0', laneIds }],
    junctionId: null,
    type: 'CITY_ROAD',
  };
}

function makeDerivedOverlap(): OverlapEntity {
  return {
    id: 'overlap_lane_a_lane_b',
    entityType: 'overlap',
    objects: [
      {
        objectType: 'lane',
        objectId: 'lane_a',
        laneOverlapInfo: { regionOverlapId: 'region_lane_a_lane_b' },
      },
      { objectType: 'lane', objectId: 'lane_b', laneOverlapInfo: {} },
    ],
    regionOverlaps: [
      {
        id: 'region_lane_a_lane_b',
        polygons: [
          {
            points: [
              { x: 0, y: 0 },
              { x: 1, y: 0 },
              { x: 1, y: 1 },
            ],
          },
        ],
      },
    ],
  };
}

function toMap(items: MapEntity[]): Map<string, MapEntity> {
  return new Map(items.map((entity) => [entity.id, entity]));
}

describe('renameEntityIds batch renames', () => {
  it('swaps two ids in one pass and rewrites every reference', () => {
    const laneA = makeLane('lane_a', { predecessorIds: ['lane_b'], overlapIds: ['ov_1'] });
    const laneB = makeLane('lane_b', { predecessorIds: ['lane_a'] });
    const road = makeRoad('road_1', ['lane_a', 'lane_b']);
    const entities = toMap([laneA, laneB, road]);

    const outcome = renameEntityIds(
      entities,
      new Map([
        ['lane_a', 'lane_b'],
        ['lane_b', 'lane_a'],
      ]),
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.changed).toBe(true);
    expect(outcome.changedIds).toEqual(new Set(['lane_a', 'lane_b', 'road_1']));
    expect([...entities.keys()]).toEqual(['lane_a', 'lane_b', 'road_1']);

    const swappedA = outcome.entities.get('lane_a');
    const swappedB = outcome.entities.get('lane_b');
    const swappedRoad = outcome.entities.get('road_1');
    expect(swappedA?.entityType).toBe('lane');
    expect(swappedB?.entityType).toBe('lane');
    if (swappedA?.entityType !== 'lane' || swappedB?.entityType !== 'lane') return;
    expect(swappedA.centralCurve).toBe(laneB.centralCurve);
    expect(swappedB.centralCurve).toBe(laneA.centralCurve);
    expect(swappedA.predecessorIds).toEqual(['lane_b']);
    expect(swappedB.predecessorIds).toEqual(['lane_a']);
    expect(swappedB.overlapIds).toEqual(['ov_1']);
    expect(swappedRoad?.entityType).toBe('road');
    if (swappedRoad?.entityType === 'road') {
      expect(swappedRoad.sections[0]?.laneIds).toEqual(['lane_b', 'lane_a']);
    }
  });

  it('resolves chains a→b, b→c against the final mapping', () => {
    const laneA = makeLane('lane_a', { successorIds: ['lane_b'] });
    const laneB = makeLane('lane_b', { predecessorIds: ['lane_a'] });
    const road = makeRoad('road_1', ['lane_a', 'lane_b']);
    const entities = toMap([laneA, laneB, road]);

    const outcome = renameEntityIds(
      entities,
      new Map([
        ['lane_a', 'lane_b'],
        ['lane_b', 'lane_c'],
      ]),
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect([...outcome.entities.keys()]).toEqual(['lane_b', 'lane_c', 'road_1']);
    const chainedB = outcome.entities.get('lane_b');
    const chainedC = outcome.entities.get('lane_c');
    const chainedRoad = outcome.entities.get('road_1');
    expect(chainedB?.entityType).toBe('lane');
    expect(chainedC?.entityType).toBe('lane');
    if (chainedB?.entityType !== 'lane' || chainedC?.entityType !== 'lane') return;
    expect(chainedB.centralCurve).toBe(laneA.centralCurve);
    expect(chainedB.successorIds).toEqual(['lane_c']);
    expect(chainedC.centralCurve).toBe(laneB.centralCurve);
    expect(chainedC.predecessorIds).toEqual(['lane_b']);
    if (chainedRoad?.entityType === 'road') {
      expect(chainedRoad.sections[0]?.laneIds).toEqual(['lane_b', 'lane_c']);
    }
  });

  it('plans derived overlap and region id renames once from the combined mapping', () => {
    const overlap = makeDerivedOverlap();
    const laneA = makeLane('lane_a', { overlapIds: [overlap.id] });
    const laneB = makeLane('lane_b', { overlapIds: [overlap.id] });
    const entities = toMap([laneA, laneB, overlap]);

    const outcome = renameEntityIds(
      entities,
      new Map([
        ['lane_a', 'lane_x'],
        ['lane_b', 'lane_y'],
      ]),
    );
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.idMap.get('overlap_lane_a_lane_b')).toBe('overlap_lane_x_lane_y');
    expect(outcome.idMap.get('region_lane_a_lane_b')).toBe('region_lane_x_lane_y');
    expect(outcome.entities.has('overlap_lane_a_lane_b')).toBe(false);
    const rewrittenOverlap = outcome.entities.get('overlap_lane_x_lane_y');
    expect(rewrittenOverlap?.entityType).toBe('overlap');
    if (rewrittenOverlap?.entityType !== 'overlap') return;
    expect(rewrittenOverlap.objects.map((object) => object.objectId)).toEqual(['lane_x', 'lane_y']);
    expect(rewrittenOverlap.objects[0]).toMatchObject({
      laneOverlapInfo: { regionOverlapId: 'region_lane_x_lane_y' },
    });
    expect(rewrittenOverlap.regionOverlaps.map((region) => region.id)).toEqual([
      'region_lane_x_lane_y',
    ]);
    const afterX = outcome.entities.get('lane_x');
    if (afterX?.entityType === 'lane') {
      expect(afterX.overlapIds).toEqual(['overlap_lane_x_lane_y']);
    }
  });

  it('rejects collisions against the surviving final ids atomically', () => {
    const laneA = makeLane('lane_a');
    const laneB = makeLane('lane_b');
    const entities = toMap([laneA, laneB]);

    const existing = renameEntityIds(entities, new Map([['lane_a', 'lane_b']]));
    expect(existing).toMatchObject({
      ok: false,
      changed: false,
      oldId: 'lane_a',
      newId: 'lane_b',
      rejected: "id 'lane_b' already exists",
    });
    if (!existing.ok) expect(existing.entities).toBe(entities);
    expect([...entities.keys()]).toEqual(['lane_a', 'lane_b']);

    const duplicateTarget = renameEntityIds(
      entities,
      new Map([
        ['lane_a', 'lane_x'],
        ['lane_b', 'lane_x'],
      ]),
    );
    expect(duplicateTarget.ok).toBe(false);
    if (!duplicateTarget.ok) {
      expect(duplicateTarget.oldId).toBe('lane_b');
      expect(duplicateTarget.rejected).toContain('already exists');
      expect(duplicateTarget.entities).toBe(entities);
    }
    expect(entities.get('lane_a')).toBe(laneA);
    expect(entities.get('lane_b')).toBe(laneB);

    const missing = renameEntityIds(entities, new Map([['ghost', 'lane_x']]));
    expect(missing).toMatchObject({ ok: false, oldId: 'ghost' });
    if (!missing.ok) expect(missing.rejected).toContain('not found');

    const empty = renameEntityIds(entities, new Map([['lane_a', '   ']]));
    expect(empty).toMatchObject({ ok: false, newId: '' });
    if (!empty.ok) expect(empty.rejected).toContain('empty');
  });

  it('treats same-id mappings as a no-op and rejects overlap sources', () => {
    const laneA = makeLane('lane_a');
    const overlap = makeDerivedOverlap();
    const entities = toMap([laneA, overlap]);

    const noop = renameEntityIds(entities, new Map([['lane_a', ' lane_a ']]));
    expect(noop).toMatchObject({ ok: true, changed: false });
    expect(noop.entities).toBe(entities);

    const derived = renameEntityIds(entities, new Map([[overlap.id, 'overlap_x']]));
    expect(derived).toMatchObject({ ok: false, changed: false });
    if (!derived.ok) expect(derived.rejected).toContain('derived');
    expect(entities.get(overlap.id)).toBe(overlap);
  });

  it('rewrites a large multi-rename batch in a bounded number of input passes', () => {
    class CountingMap extends Map<string, MapEntity> {
      iterations = 0;
      override keys() {
        this.iterations++;
        return super.keys();
      }
      override values() {
        this.iterations++;
        return super.values();
      }
      override entries() {
        this.iterations++;
        return super.entries();
      }
      override [Symbol.iterator]() {
        this.iterations++;
        return super[Symbol.iterator]();
      }
    }

    const entities = new CountingMap();
    const total = 3000;
    for (let i = 0; i < total; i++) {
      const id = `lane_${i}`;
      entities.set(id, makeLane(id));
    }
    const mapping = new Map<string, string>();
    for (let i = 0; i < 1000; i++) {
      mapping.set(`lane_${i}`, `Lane_${i}`);
    }

    const outcome = renameEntityIds(entities, mapping);
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.changed).toBe(true);
    expect(outcome.entities.size).toBe(total);
    expect(outcome.entities.has('Lane_0')).toBe(true);
    expect(outcome.entities.has('Lane_999')).toBe(true);
    expect(outcome.entities.has('lane_1000')).toBe(true);
    expect(outcome.changedIds.size).toBe(1000);
    // Validation, derived planning and the rewrite each read the input once;
    // the count stays constant instead of scaling with mapping.size.
    expect(entities.iterations).toBeLessThanOrEqual(4);
  });
});
