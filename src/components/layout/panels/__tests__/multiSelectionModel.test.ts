import { describe, expect, it } from 'vitest';
import type {
  Curve,
  LaneEntity,
  ParkingSpaceEntity,
  RoadEntity,
  SignalEntity,
} from '@/types/apollo';
import {
  applyMultiFieldValue,
  buildMultiSelectionModel,
  type MultiFieldRow,
} from '../InspectorForms/multiSelectionModel';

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

function lane(id: string, speedLimit: number, turn: LaneEntity['turn']): LaneEntity {
  return {
    id,
    entityType: 'lane',
    centralCurve: CURVE,
    leftBoundary: { curve: CURVE, length: 10, boundaryType: [{ s: 0, types: ['SOLID_WHITE'] }] },
    rightBoundary: { curve: CURVE, length: 10, boundaryType: [{ s: 0, types: ['DOTTED_WHITE'] }] },
    length: 10,
    type: 'CITY_DRIVING',
    turn,
    direction: 'FORWARD',
    speedLimit,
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
  };
}

function parking(id: string, heading: number): ParkingSpaceEntity {
  return {
    id,
    entityType: 'parkingSpace',
    polygon: {
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 1 },
        { x: 1, y: 0 },
      ],
    },
    heading,
    overlapIds: [],
  };
}

function row(rows: MultiFieldRow[], id: string): MultiFieldRow {
  const hit = rows.find((candidate) => candidate.descriptor.id === id);
  if (!hit) throw new Error(`missing row ${id}`);
  return hit;
}

describe('buildMultiSelectionModel', () => {
  it('splits lane properties into common and differing rows', () => {
    const entities = [lane('a', 12.5, 'LEFT_TURN'), lane('b', 12.5, 'RIGHT_TURN')];
    const model = buildMultiSelectionModel(entities);
    expect(model?.entityType).toBe('lane');
    expect(model?.count).toBe(2);

    const speed = row(model!.common, 'lane.speedLimit');
    expect(speed.same).toBe(true);
    expect(speed.representative).toBe(12.5);
    const type = row(model!.common, 'lane.type');
    expect(type.representative).toBe('CITY_DRIVING');

    const turn = row(model!.differing, 'lane.turn');
    expect(turn.same).toBe(false);
    expect(turn.distinctCount).toBe(2);
    expect(turn.values).toEqual(['LEFT_TURN', 'RIGHT_TURN']);
  });

  it('applies a bulk value through lane schema writers', () => {
    const entities = [lane('a', 12.5, 'LEFT_TURN'), lane('b', 12.5, 'RIGHT_TURN')];
    const model = buildMultiSelectionModel(entities)!;
    const turn = row(model.differing, 'lane.turn');
    const changes = applyMultiFieldValue(turn.descriptor, entities, 'U_TURN');
    expect(changes).toHaveLength(2);
    expect(changes.map(([, entity]) => (entity as LaneEntity).turn)).toEqual(['U_TURN', 'U_TURN']);
  });

  it('returns null for mixed entity types', () => {
    const road: RoadEntity = {
      id: 'road-1',
      entityType: 'road',
      sections: [],
      junctionId: null,
      type: 'CITY_ROAD',
    };
    expect(buildMultiSelectionModel([lane('a', 10, 'NO_TURN'), road])).toBeNull();
  });

  it('reads/writes parking heading in degrees and auto-discovers primitive properties', () => {
    const parkingModel = buildMultiSelectionModel([parking('p1', 0), parking('p2', Math.PI / 2)])!;
    const heading = row(parkingModel.differing, 'field.heading');
    expect(heading.values).toEqual([0, 90]);
    const changes = applyMultiFieldValue(heading.descriptor, [parking('p1', 0)], 180);
    expect((changes[0]![1] as ParkingSpaceEntity).heading).toBeCloseTo(Math.PI);

    const base: SignalEntity = {
      id: 's',
      entityType: 'signal',
      boundary: { points: [] },
      subsignals: [],
      type: 'UNKNOWN_SIGNAL',
      overlapIds: [],
      stopLines: [],
      signInfo: [],
    };
    const signals = [
      { ...base, id: 's1', customFlag: 'x', customCount: 1 },
      { ...base, id: 's2', customFlag: 'x', customCount: 2 },
    ];
    const signalModel = buildMultiSelectionModel(signals)!;
    expect(row(signalModel.common, 'field.customFlag').representative).toBe('x');
    const customCount = row(signalModel.differing, 'field.customCount');
    expect(customCount.values).toEqual([1, 2]);
    expect(customCount.descriptor.write).toBeDefined();
    const customChanges = applyMultiFieldValue(customCount.descriptor, signals, 5);
    expect(customChanges).toHaveLength(2);
  });
});
