import { describe, expect, it } from 'vitest';
import type {
  ApolloEntity,
  ApolloPolygon,
  AreaEntity,
  BarrierGateEntity,
  BoundaryEdge,
  Curve,
  CurveSegment,
  LaneBoundary,
  LaneEntity,
  ParkingSpaceEntity,
  RoadEntity,
  SignalEntity,
  SpeedBumpEntity,
  StopSignEntity,
  YieldSignEntity,
} from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import {
  apolloEntityCoords,
  deleteApolloVertex,
  getApolloEditPoints,
  isApolloAreaEntity,
  isApolloPolygonEditPoints,
  moveApolloEntity,
  setAllApolloEditPoints,
  setApolloEditPoint,
} from '../apolloCompile/editPoints';
import { regenerateSignalGeometry } from '../apolloCompile/signalTemplate';

const pt = (x: number, y: number, z?: number): GeoPoint =>
  z === undefined ? { x, y } : { x, y, z };

const polygon = (points: GeoPoint[]): ApolloPolygon => ({ points });

function segment(points: GeoPoint[], startPosition?: GeoPoint): CurveSegment {
  return {
    lineSegment: { points },
    ...(startPosition ? { startPosition } : {}),
  };
}

function curve(...segments: GeoPoint[][]): Curve {
  return { segments: segments.map((points) => segment(points, points[0])) };
}

function sparseCurve(...segments: CurveSegment[]): Curve {
  return { segments };
}

function laneBoundary(points: GeoPoint[] = [], length = 0): LaneBoundary {
  return {
    curve: points.length > 0 ? curve(points) : { segments: [] },
    length,
    boundaryType: [],
  };
}

function makeLane(points: GeoPoint[] = [pt(0, 0), pt(1, 0)]): LaneEntity {
  return {
    id: 'lane_1',
    entityType: 'lane',
    centralCurve: curve(points),
    leftBoundary: laneBoundary(),
    rightBoundary: laneBoundary(),
    length: 0,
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
    leftSamples: [{ s: 0, width: 1 }],
    rightSamples: [{ s: 0, width: 1 }],
    leftRoadSamples: [],
    rightRoadSamples: [],
  };
}

function makeRoad(edges: BoundaryEdge[] = [roadEdge([pt(0, 0), pt(1, 0)])]): RoadEntity {
  return {
    id: 'road_1',
    entityType: 'road',
    sections: [
      {
        id: 'section_1',
        laneIds: [],
        boundary: {
          outerPolygon: { edges },
          holes: [],
        },
      },
    ],
    junctionId: null,
    type: 'CITY_ROAD',
  };
}

function makeRoadWithoutBoundary(): RoadEntity {
  return {
    id: 'road_empty',
    entityType: 'road',
    sections: [{ id: 'section_1', laneIds: [] }],
    junctionId: null,
    type: 'CITY_ROAD',
  };
}

function roadEdge(points: GeoPoint[], extraSegments: GeoPoint[][] = []): BoundaryEdge {
  return {
    type: 'LEFT_BOUNDARY',
    curve: curve(points, ...extraSegments),
  };
}

function makeSignal(stopLines: Curve[] = [curve([pt(0, 0), pt(1, 0)])]): SignalEntity {
  return {
    id: 'signal_1',
    entityType: 'signal',
    boundary: polygon([pt(10, 10), pt(11, 10), pt(11, 11)]),
    subsignals: [],
    type: 'MIX_3_VERTICAL',
    overlapIds: [],
    stopLines,
    signInfo: [],
  };
}

function makeBarrierGate(stopLines: Curve[] = [curve([pt(0, 0), pt(1, 0)])]): BarrierGateEntity {
  return {
    id: 'barrier_1',
    entityType: 'barrierGate',
    type: 'ROD',
    polygon: polygon([pt(5, 5), pt(6, 5), pt(6, 6)]),
    stopLines,
    overlapIds: [],
  };
}

function makeStopSign(stopLines: Curve[] = [curve([pt(0, 0), pt(1, 0)])]): StopSignEntity {
  return {
    id: 'stop_1',
    entityType: 'stopSign',
    stopLines,
    type: 'ONE_WAY',
    overlapIds: [],
  };
}

function makeYieldSign(stopLines: Curve[] = [curve([pt(0, 0), pt(1, 0)])]): YieldSignEntity {
  return {
    id: 'yield_1',
    entityType: 'yieldSign',
    stopLines,
    overlapIds: [],
  };
}

function makeSpeedBump(position: Curve[] = [curve([pt(0, 0), pt(1, 0)])]): SpeedBumpEntity {
  return {
    id: 'speed_bump_1',
    entityType: 'speedBump',
    position,
    overlapIds: [],
  };
}

function templateSignal(stopLines: Curve[]): SignalEntity {
  return regenerateSignalGeometry({
    id: 'signal_template',
    entityType: 'signal',
    boundary: { points: [] },
    subsignals: [],
    type: 'MIX_3_HORIZONTAL',
    overlapIds: [],
    stopLines,
    signInfo: [],
  });
}

function boundaryCenter(points: GeoPoint[]): { x: number; y: number } {
  return {
    x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
    y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
  };
}

describe('edit point readers', () => {
  it('flattens multi-segment lane centerlines and de-duplicates shared vertices', () => {
    const lane = makeLane();
    lane.centralCurve = curve([pt(0, 0), pt(1, 0)], [pt(1, 0), pt(2, 0)]);

    expect(getApolloEditPoints(lane)).toEqual([pt(0, 0), pt(1, 0), pt(2, 0)]);
  });

  it('uses line fallbacks and empty curves for non-polygon entities', () => {
    expect(getApolloEditPoints(makeBarrierGate([curve([pt(1, 1), pt(2, 2)])]))).toEqual([
      pt(1, 1),
      pt(2, 2),
    ]);
    expect(getApolloEditPoints(makeBarrierGate([]))).toEqual([pt(5, 5), pt(6, 5), pt(6, 6)]);
    expect(getApolloEditPoints(makeSignal([]))).toEqual([pt(10, 10), pt(11, 10), pt(11, 11)]);
    expect(getApolloEditPoints(makeStopSign([]))).toEqual([]);
    expect(getApolloEditPoints(makeYieldSign([]))).toEqual([]);
    expect(getApolloEditPoints(makeSpeedBump([]))).toEqual([]);
  });

  it('returns road outer edge points or an empty array for missing road geometry', () => {
    expect(getApolloEditPoints(makeRoad([roadEdge([pt(0, 0), pt(1, 0)])]))).toEqual([
      pt(0, 0),
      pt(1, 0),
    ]);
    expect(getApolloEditPoints(makeRoadWithoutBoundary())).toEqual([]);
    expect(getApolloEditPoints(makeRoad([]))).toEqual([]);
    expect(
      getApolloEditPoints(makeRoad([{ type: 'LEFT_BOUNDARY', curve: { segments: [] } }])),
    ).toEqual([]);
  });

  it('ignores malformed polygon-like entities and unsupported Apollo entities', () => {
    const malformedArea: ApolloEntity = {
      id: 'area_missing_polygon',
      entityType: 'area',
      type: 'Driveable',
      overlapIds: [],
      polygon: undefined as never,
    };
    const rsu: ApolloEntity = {
      id: 'rsu_1',
      entityType: 'rsu',
      junctionId: null,
      overlapIds: [],
    };

    expect(getApolloEditPoints(malformedArea)).toEqual([]);
    expect(getApolloEditPoints(rsu)).toEqual([]);
  });
});

describe('edit point writers', () => {
  it('updates polygon entities before falling through to line handlers', () => {
    const area: ApolloEntity = {
      id: 'area_1',
      entityType: 'area',
      type: 'Driveable',
      polygon: polygon([pt(0, 0), pt(1, 0), pt(1, 1)]),
      overlapIds: [],
    };

    const next = setAllApolloEditPoints(area, [pt(2, 2), pt(3, 2), pt(3, 3)]);

    expect(next).not.toBe(area);
    expect(getApolloEditPoints(next)).toEqual([pt(2, 2), pt(3, 2), pt(3, 3)]);
  });

  it('updates barrier gate and signal stop lines or their fallback polygons', () => {
    const line = sparseCurve(segment([pt(0, 0), pt(1, 0)]), segment([pt(2, 0), pt(3, 0)]));
    const barrierWithLine = setAllApolloEditPoints(makeBarrierGate([line]), [pt(9, 9), pt(10, 9)]);
    const barrierWithoutLine = setAllApolloEditPoints(makeBarrierGate([]), [
      pt(4, 4),
      pt(5, 4),
      pt(5, 5),
    ]);
    const signalWithLine = setAllApolloEditPoints(makeSignal([line]), [pt(7, 7), pt(8, 7)]);
    const signalWithoutLine = setAllApolloEditPoints(makeSignal([]), [
      pt(1, 1),
      pt(2, 1),
      pt(2, 2),
    ]);

    const barrierCurve = (barrierWithLine as BarrierGateEntity).stopLines[0]!;
    expect(barrierCurve.segments).toHaveLength(1);
    expect(barrierCurve.segments[0]?.lineSegment.points).toEqual([pt(9, 9), pt(10, 9)]);
    expect(barrierCurve.segments[0]?.startPosition).toEqual(pt(9, 9));
    expect(barrierCurve.segments[0]?.heading).toBeCloseTo(0, 6);
    expect(barrierCurve.segments[0]?.length).toBeGreaterThan(0);
    expect((barrierWithoutLine as BarrierGateEntity).polygon.points).toEqual([
      pt(4, 4),
      pt(5, 4),
      pt(5, 5),
    ]);
    const signalCurve = (signalWithLine as SignalEntity).stopLines[0]!;
    expect(signalCurve.segments).toHaveLength(1);
    expect(signalCurve.segments[0]?.lineSegment.points).toEqual([pt(7, 7), pt(8, 7)]);
    expect(signalCurve.segments[0]?.startPosition).toEqual(pt(7, 7));
    expect(signalCurve.segments[0]?.heading).toBeCloseTo(0, 6);
    expect(signalCurve.segments[0]?.length).toBeGreaterThan(0);
    expect((barrierWithLine as BarrierGateEntity).stopLines[0]?.segments).toHaveLength(1);
    expect((signalWithoutLine as SignalEntity).boundary.points).toEqual([
      pt(1, 1),
      pt(2, 1),
      pt(2, 2),
    ]);
  });

  it('replaces multi-segment lane centerlines with one edited segment and re-derives boundaries', () => {
    const lane = makeLane();
    lane.centralCurve = sparseCurve(
      { ...segment([pt(0, 0), pt(1, 0)], pt(0, 0)), s: 0, heading: 0.5, length: 10 },
      segment([pt(2, 0), pt(3, 0)]),
    );
    lane.leftBoundary = { ...laneBoundary([pt(0, 1), pt(1, 1)], 12), virtual: true };
    lane.rightBoundary = { ...laneBoundary([pt(0, -1), pt(1, -1)], 13), virtual: true };

    const next = setAllApolloEditPoints(lane, [pt(10, 10), pt(11, 10), pt(12, 10)]) as LaneEntity;

    expect(next.centralCurve.segments).toHaveLength(1);
    expect(next.centralCurve.segments[0]).toMatchObject({
      s: 0,
      startPosition: pt(10, 10),
      lineSegment: { points: [pt(10, 10), pt(11, 10), pt(12, 10)] },
    });
    // Segment metadata is recomputed from the edited polyline (not stale).
    expect(next.centralCurve.segments[0]?.heading).toBeCloseTo(0, 6);
    expect(next.centralCurve.segments[0]?.length).toBeGreaterThan(0);
    // 2-point straight boundaries stay 2-point after re-derivation.
    expect(next.leftBoundary.curve.segments[0]?.lineSegment.points).toHaveLength(2);
    expect(next.rightBoundary.curve.segments[0]?.lineSegment.points).toHaveLength(2);
    expect(next.leftBoundary.length).toBeGreaterThan(0);
    expect(next.rightBoundary.length).toBeGreaterThan(0);
    expect(next.leftBoundary.virtual).toBe(true);
    expect(next.rightBoundary.virtual).toBe(true);
    expect(next.length).toBeGreaterThan(0);
  });

  it('round-trips a multi-segment lane centerline through edit points', () => {
    const lane = makeLane();
    lane.centralCurve = sparseCurve(
      segment([pt(0, 0), pt(1, 0)], pt(0, 0)),
      segment([pt(1, 0), pt(2, 0), pt(3, 0)], pt(1, 0)),
    );

    expect(getApolloEditPoints(lane)).toEqual([pt(0, 0), pt(1, 0), pt(2, 0), pt(3, 0)]);

    const edited = setApolloEditPoint(lane, 2, pt(2, 5)) as LaneEntity;
    expect(edited.centralCurve.segments).toHaveLength(1);
    expect(getApolloEditPoints(edited)).toEqual([pt(0, 0), pt(1, 0), pt(2, 5), pt(3, 0)]);

    const movedStart = setApolloEditPoint(edited, 0, pt(-1, 0)) as LaneEntity;
    expect(movedStart.centralCurve.segments[0]?.startPosition).toEqual(pt(-1, 0));
    expect(getApolloEditPoints(movedStart)).toEqual([pt(-1, 0), pt(1, 0), pt(2, 5), pt(3, 0)]);
  });

  it('creates a first lane segment when setting an empty center curve', () => {
    const lane = makeLane([]);
    lane.centralCurve = { segments: [] };

    const next = setAllApolloEditPoints(lane, [pt(1, 1), pt(2, 2)]) as LaneEntity;

    expect(next.centralCurve.segments[0]?.lineSegment.points).toEqual([pt(1, 1), pt(2, 2)]);
  });

  it('updates road first edges and no-ops when editable road geometry is absent', () => {
    const secondSegment = [pt(2, 0), pt(3, 0)];
    const road = makeRoad([roadEdge([pt(0, 0), pt(1, 0)], [secondSegment])]);
    const noBoundary = makeRoadWithoutBoundary();
    const noEdges = makeRoad([]);
    const emptyEdge = makeRoad([{ type: 'LEFT_BOUNDARY', curve: { segments: [] } }]);

    const updated = setAllApolloEditPoints(road, [pt(10, 0), pt(11, 0)]) as RoadEntity;
    const filledEmptyEdge = setAllApolloEditPoints(emptyEdge, [pt(4, 4), pt(5, 5)]) as RoadEntity;

    expect(setAllApolloEditPoints(noBoundary, [pt(1, 1)])).toBe(noBoundary);
    expect(setAllApolloEditPoints(noEdges, [pt(1, 1)])).toBe(noEdges);
    expect(
      updated.sections[0]?.boundary?.outerPolygon.edges[0]?.curve.segments[0]?.lineSegment.points,
    ).toEqual([pt(10, 0), pt(11, 0)]);
    expect(
      updated.sections[0]?.boundary?.outerPolygon.edges[0]?.curve.segments[1]?.lineSegment.points,
    ).toEqual(secondSegment);
    expect(
      filledEmptyEdge.sections[0]?.boundary?.outerPolygon.edges[0]?.curve.segments[0]?.lineSegment
        .points,
    ).toEqual([pt(4, 4), pt(5, 5)]);
  });

  it('updates stop sign, yield sign, and speed bump first curves', () => {
    const stop = setAllApolloEditPoints(makeStopSign(), [pt(1, 2), pt(3, 4)]) as StopSignEntity;
    const yieldSign = setAllApolloEditPoints(makeYieldSign(), [
      pt(5, 6),
      pt(7, 8),
    ]) as YieldSignEntity;
    const speedBump = setAllApolloEditPoints(makeSpeedBump(), [
      pt(9, 10),
      pt(11, 12),
    ]) as SpeedBumpEntity;

    expect(stop.stopLines[0]?.segments[0]?.lineSegment.points).toEqual([pt(1, 2), pt(3, 4)]);
    expect(yieldSign.stopLines[0]?.segments[0]?.lineSegment.points).toEqual([pt(5, 6), pt(7, 8)]);
    expect(speedBump.position[0]?.segments[0]?.lineSegment.points).toEqual([pt(9, 10), pt(11, 12)]);
  });

  it('leaves empty stop sign, yield sign, and speed bump curve arrays unchanged', () => {
    const stop = makeStopSign([]);
    const yieldSign = makeYieldSign([{ segments: [] }]);
    const speedBump = makeSpeedBump([]);

    expect(setAllApolloEditPoints(stop, [pt(1, 2), pt(3, 4)])).toBe(stop);
    expect(setAllApolloEditPoints(yieldSign, [pt(5, 6), pt(7, 8)])).toBe(yieldSign);
    expect(setAllApolloEditPoints(speedBump, [pt(9, 10), pt(11, 12)])).toBe(speedBump);
  });

  it('returns unsupported Apollo entities unchanged', () => {
    const rsu: ApolloEntity = {
      id: 'rsu_2',
      entityType: 'rsu',
      junctionId: null,
      overlapIds: [],
    };

    expect(setAllApolloEditPoints(rsu, [pt(1, 1)])).toBe(rsu);
  });

  it('leaves malformed polygon-like entities unchanged when writing or moving', () => {
    const malformedArea: ApolloEntity = {
      id: 'area_missing_polygon',
      entityType: 'area',
      type: 'Driveable',
      overlapIds: [],
      polygon: undefined as never,
    };

    expect(setAllApolloEditPoints(malformedArea, [pt(1, 1)])).toBe(malformedArea);
    expect(setApolloEditPoint(malformedArea, 0, pt(2, 2))).toBe(malformedArea);
    expect(moveApolloEntity(malformedArea, 1, 1)).toBe(malformedArea);
    expect(deleteApolloVertex(malformedArea, 0)).toBeNull();
  });
});

describe('single point updates and moves', () => {
  it('updates one point and returns the original entity for lower and upper index bounds', () => {
    const area: ApolloEntity = {
      id: 'area_2',
      entityType: 'area',
      type: 'Driveable',
      polygon: polygon([pt(0, 0), pt(1, 0), pt(1, 1)]),
      overlapIds: [],
    };

    const updated = setApolloEditPoint(area, 1, pt(9, 9));

    expect(getApolloEditPoints(updated)).toEqual([pt(0, 0), pt(9, 9), pt(1, 1)]);
    expect(setApolloEditPoint(area, -1, pt(5, 5))).toBe(area);
    expect(setApolloEditPoint(area, 3, pt(5, 5))).toBe(area);
  });

  it('moves non-lane edit points and preserves z values', () => {
    const signal = makeSignal([]);
    signal.boundary = polygon([pt(1, 1, 4), pt(2, 1), pt(2, 2)]);

    const moved = moveApolloEntity(signal, 10, -1) as SignalEntity;

    expect(moved.boundary.points).toEqual([pt(11, 0, 4), pt(12, 0), pt(12, 1)]);
  });

  it('moves lane curves, boundaries, and missing startPosition fallbacks', () => {
    const lane = makeLane();
    lane.centralCurve = sparseCurve(
      segment([pt(0, 0, 5), pt(1, 0)], pt(-1, -1, 7)),
      segment([pt(1, 0), pt(2, 0)]),
      segment([]),
    );
    lane.leftBoundary = {
      ...lane.leftBoundary,
      curve: sparseCurve(segment([pt(0, 1)], pt(0, 1))),
    };
    lane.rightBoundary = {
      ...lane.rightBoundary,
      curve: sparseCurve(segment([pt(0, -1)])),
    };

    const moved = moveApolloEntity(lane, 10, -2) as LaneEntity;

    expect(moved.centralCurve.segments[0]?.startPosition).toEqual(pt(9, -3, 7));
    expect(moved.centralCurve.segments[0]?.lineSegment.points).toEqual([pt(10, -2, 5), pt(11, -2)]);
    expect(moved.centralCurve.segments[1]?.startPosition).toEqual(pt(11, -2));
    expect(moved.centralCurve.segments[1]?.lineSegment.points).toEqual([pt(11, -2), pt(12, -2)]);
    expect(moved.centralCurve.segments[2]?.startPosition).toEqual(pt(10, -2));
    expect(moved.leftBoundary.curve.segments[0]?.startPosition).toEqual(pt(10, -1));
    expect(moved.rightBoundary.curve.segments[0]?.startPosition).toEqual(pt(10, -3));
  });

  it('does not move entities without edit points', () => {
    const road = makeRoadWithoutBoundary();

    expect(moveApolloEntity(road, 1, 1)).toBe(road);
  });
});

describe('vertex deletion', () => {
  it('uses polygon minimums for polygon edit points', () => {
    const triangle: ApolloEntity = {
      id: 'area_3',
      entityType: 'area',
      type: 'Driveable',
      polygon: polygon([pt(0, 0), pt(1, 0), pt(1, 1)]),
      overlapIds: [],
    };
    const quad: ApolloEntity = {
      ...triangle,
      id: 'area_4',
      polygon: polygon([pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 1)]),
    };

    expect(deleteApolloVertex(triangle, 1)).toBeNull();
    expect(getApolloEditPoints(deleteApolloVertex(quad, 1)!)).toEqual([
      pt(0, 0),
      pt(1, 1),
      pt(0, 1),
    ]);
    expect(getApolloEditPoints(deleteApolloVertex(quad, 99)!)).toEqual([
      pt(0, 0),
      pt(1, 0),
      pt(1, 1),
      pt(0, 1),
    ]);
  });

  it('uses polyline minimums for lanes even though lanes are area hit entities', () => {
    expect(deleteApolloVertex(makeLane([pt(0, 0), pt(1, 0)]), 0)).toBeNull();

    const next = deleteApolloVertex(makeLane([pt(0, 0), pt(1, 0), pt(2, 0)]), 1) as LaneEntity;

    expect(next.centralCurve.segments[0]?.lineSegment.points).toEqual([pt(0, 0), pt(2, 0)]);
  });
});

describe('polygon ring closure', () => {
  const closedArea = (points: GeoPoint[]): AreaEntity => ({
    id: 'area_ring',
    entityType: 'area',
    type: 'Driveable',
    polygon: polygon(points),
    overlapIds: [],
  });

  it('exposes distinct vertices for closed rings and re-closes on write', () => {
    const area = closedArea([pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 1), pt(0, 0)]);

    expect(getApolloEditPoints(area)).toEqual([pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 1)]);

    const movedFirst = setApolloEditPoint(area, 0, pt(-1, 0)) as AreaEntity;
    expect(movedFirst.polygon.points).toEqual([pt(-1, 0), pt(1, 0), pt(1, 1), pt(0, 1), pt(-1, 0)]);
    expect(getApolloEditPoints(movedFirst)).toEqual([pt(-1, 0), pt(1, 0), pt(1, 1), pt(0, 1)]);

    const movedLast = setApolloEditPoint(area, 3, pt(0, 2)) as AreaEntity;
    expect(movedLast.polygon.points).toEqual([pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 2), pt(0, 0)]);
  });

  it('does not duplicate an already closed ring when writing points', () => {
    const area = closedArea([pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 1), pt(0, 0)]);
    const edited = setAllApolloEditPoints(area, [
      pt(0, 0),
      pt(1, 0),
      pt(1, 1),
      pt(0, 1),
      pt(0, 0),
    ]) as AreaEntity;

    expect(edited.polygon.points).toHaveLength(5);
    expect(edited.polygon.points[0]).toEqual(edited.polygon.points[4]);
  });

  it('preserves z values and closure when moving a closed ring', () => {
    const area = closedArea([pt(0, 0, 5), pt(1, 0, 5), pt(1, 1, 6), pt(0, 1, 6), pt(0, 0, 5)]);

    const moved = moveApolloEntity(area, 10, -1) as AreaEntity;

    expect(moved.polygon.points).toEqual([
      pt(10, -1, 5),
      pt(11, -1, 5),
      pt(11, 0, 6),
      pt(10, 0, 6),
      pt(10, -1, 5),
    ]);
  });

  it('keeps parking spaces open with four vertices and normalizes imported closed rings', () => {
    const parking: ParkingSpaceEntity = {
      id: 'parking_ring',
      entityType: 'parkingSpace',
      heading: 0,
      polygon: polygon([pt(0, 0), pt(2, 0), pt(2, 4), pt(0, 4)]),
      overlapIds: [],
    };

    expect(getApolloEditPoints(parking)).toEqual([pt(0, 0), pt(2, 0), pt(2, 4), pt(0, 4)]);

    const edited = setApolloEditPoint(parking, 1, pt(3, 0)) as ParkingSpaceEntity;
    expect(edited.polygon.points).toEqual([pt(0, 0), pt(3, 0), pt(2, 4), pt(0, 4)]);
    expect(edited.polygon.points).toHaveLength(4);

    const closedParking: ParkingSpaceEntity = {
      ...parking,
      id: 'parking_closed',
      polygon: polygon([pt(0, 0), pt(2, 0), pt(2, 4), pt(0, 4), pt(0, 0)]),
    };
    expect(getApolloEditPoints(closedParking)).toHaveLength(4);

    const moved = moveApolloEntity(closedParking, 1, 1) as ParkingSpaceEntity;
    expect(moved.polygon.points).toEqual([pt(1, 1), pt(3, 1), pt(3, 5), pt(1, 5)]);
    expect(moved.polygon.points[0]).not.toEqual(moved.polygon.points[3]);
  });

  it('respects polygon minimum vertex counts on closed rings', () => {
    const triangle = closedArea([pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 0)]);
    const quad = closedArea([pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 1), pt(0, 0)]);

    expect(deleteApolloVertex(triangle, 1)).toBeNull();

    const deleted = deleteApolloVertex(quad, 1) as AreaEntity;
    expect(deleted.polygon.points).toEqual([pt(0, 0), pt(1, 1), pt(0, 1), pt(0, 0)]);
  });
});

describe('multi-curve signal stop lines', () => {
  it('flattens stop-line points across every curve and segment', () => {
    const multiSegment = sparseCurve(
      segment([pt(0, 0), pt(1, 0)], pt(0, 0)),
      segment([pt(1, 0), pt(2, 0)], pt(1, 0)),
    );
    const second = sparseCurve(segment([pt(10, 0), pt(11, 0)], pt(10, 0)));
    const signal = makeSignal([multiSegment, second]);

    expect(getApolloEditPoints(signal)).toEqual([
      pt(0, 0),
      pt(1, 0),
      pt(2, 0),
      pt(10, 0),
      pt(11, 0),
    ]);
  });

  it('edits one curve without destroying or rewriting the other curves', () => {
    const first = sparseCurve(
      segment([pt(0, 0), pt(1, 0)], pt(0, 0)),
      segment([pt(1, 0), pt(2, 0)], pt(1, 0)),
    );
    const second: Curve = {
      segments: [
        {
          lineSegment: { points: [pt(10, 0), pt(12, 0)] },
          s: 0,
          startPosition: pt(10, 0),
          heading: 0.5,
          length: 7,
        },
      ],
    };
    const third: Curve = {
      segments: [
        {
          lineSegment: { points: [pt(20, 0), pt(21, 0)] },
          s: 0,
          startPosition: pt(20, 0),
          heading: -0.5,
          length: 9,
        },
      ],
    };
    const signal = makeSignal([first, second, third]);

    const edited = setApolloEditPoint(signal, 4, pt(11, 1)) as SignalEntity;

    expect(edited.stopLines).toHaveLength(3);
    expect(edited.stopLines[0]).toBe(first);
    expect(edited.stopLines[2]).toBe(third);
    const updated = edited.stopLines[1]!;
    expect(updated.segments).toHaveLength(1);
    expect(updated.segments[0]?.lineSegment.points).toEqual([pt(10, 0), pt(11, 1)]);
    expect(updated.segments[0]?.startPosition).toEqual(pt(10, 0));
    // polylineStartHeading measures cos(lat) at the start point (0° here).
    expect(updated.segments[0]?.heading).toBeCloseTo(Math.PI / 4, 9);
    expect(updated.segments[0]?.length).toBeGreaterThan(0);
    expect(getApolloEditPoints(edited)).toEqual([
      pt(0, 0),
      pt(1, 0),
      pt(2, 0),
      pt(10, 0),
      pt(11, 1),
      pt(20, 0),
      pt(21, 0),
    ]);
  });

  it('writes flat points back across all stop-line curves', () => {
    const first: Curve = {
      segments: [
        {
          lineSegment: { points: [pt(0, 0), pt(1, 0)] },
          s: 0,
          startPosition: pt(0, 0),
          heading: 0,
          length: 5,
        },
      ],
    };
    const second: Curve = {
      segments: [
        {
          lineSegment: { points: [pt(10, 0), pt(11, 0)] },
          s: 0,
          startPosition: pt(10, 0),
          heading: 0,
          length: 5,
        },
      ],
    };
    const signal = makeSignal([first, second]);

    const edited = setAllApolloEditPoints(signal, [
      pt(0, 1),
      pt(1, 1),
      pt(10, 1),
      pt(11, 1),
    ]) as SignalEntity;

    expect(edited.stopLines.map((c) => c.segments[0]?.lineSegment.points)).toEqual([
      [pt(0, 1), pt(1, 1)],
      [pt(10, 1), pt(11, 1)],
    ]);
    for (const stopLine of edited.stopLines) {
      expect(stopLine.segments[0]?.startPosition).toEqual(
        stopLine.segments[0]?.lineSegment.points[0],
      );
      expect(stopLine.segments[0]?.heading).toBeCloseTo(0, 6);
      expect(stopLine.segments[0]?.length).toBeGreaterThan(0);
    }
    expect(edited.boundary).toBe(signal.boundary);
  });

  it('deletes a vertex from the owning curve only and keeps a 2-point minimum per curve', () => {
    const first = curve([pt(0, 0), pt(1, 0), pt(2, 0)]);
    const second = curve([pt(10, 0), pt(11, 0)]);
    const signal = makeSignal([first, second]);

    expect(deleteApolloVertex(signal, 3)).toBeNull();

    const next = deleteApolloVertex(signal, 1) as SignalEntity;

    expect(getApolloEditPoints(next)).toEqual([pt(0, 0), pt(2, 0), pt(10, 0), pt(11, 0)]);
    expect(next.stopLines[1]).toBe(second);
  });

  it('regenerates a template-derived boundary when a stop line point is dragged', () => {
    const signal = templateSignal([
      curve([pt(116.407, 39.904), pt(116.408, 39.904)]),
      curve([pt(116.409, 39.904), pt(116.41, 39.904)]),
    ]);
    const oldCenter = boundaryCenter(signal.boundary.points);
    const secondCurve = signal.stopLines[1]!;

    const edited = setApolloEditPoint(signal, 1, pt(116.408, 39.905)) as SignalEntity;

    const stopPoints = edited.stopLines[0]!.segments[0]!.lineSegment.points;
    const expectedAnchor = {
      x: (stopPoints[0]!.x + stopPoints[1]!.x) / 2,
      y: (stopPoints[0]!.y + stopPoints[1]!.y) / 2,
    };
    const newCenter = boundaryCenter(edited.boundary.points);
    expect(newCenter.x).toBeCloseTo(expectedAnchor.x, 9);
    expect(newCenter.y).toBeCloseTo(expectedAnchor.y, 9);
    expect(newCenter.y).not.toBeCloseTo(oldCenter.y, 4);
    expect(edited.stopLines[1]).toBe(secondCurve);
    expect(edited.subsignals).toHaveLength(3);
  });

  it('preserves an imported custom boundary and subsignals when a stop line is dragged', () => {
    const signal = makeSignal([curve([pt(116.407, 39.904), pt(116.408, 39.904)])]);
    signal.boundary = polygon([
      pt(116.41, 39.905, 5),
      pt(116.41, 39.905, 5.45),
      pt(116.4101, 39.905, 5.45),
      pt(116.4101, 39.905, 5),
    ]);
    signal.subsignals = [{ id: 'Subsignal_sub_1', type: 'ARROW_LEFT' }];

    const edited = setApolloEditPoint(signal, 0, pt(116.4075, 39.9045)) as SignalEntity;

    expect(edited.boundary).toBe(signal.boundary);
    expect(edited.subsignals).toBe(signal.subsignals);
    expect(getApolloEditPoints(edited)[0]).toEqual(pt(116.4075, 39.9045));
  });

  it('moves derived boundaries with the stop line and translates custom boundaries rigidly', () => {
    const derived = templateSignal([curve([pt(0, 0), pt(2, 0)])]);
    const movedDerived = moveApolloEntity(derived, 10, -1) as SignalEntity;

    expect(getApolloEditPoints(movedDerived)).toEqual([pt(10, -1), pt(12, -1)]);
    const center = boundaryCenter(movedDerived.boundary.points);
    expect(center.x).toBeCloseTo(11, 9);
    expect(center.y).toBeCloseTo(-1, 9);

    const custom = makeSignal([curve([pt(0, 0), pt(2, 0)])]);
    custom.boundary = polygon([pt(5, 5, 5), pt(5, 5, 5.45), pt(5.1, 5, 5.45), pt(5.1, 5, 5)]);
    custom.subsignals = [
      { id: 'Subsignal_sub_1', type: 'ARROW_LEFT', location: { x: 5, y: 5, z: 5 } },
    ];

    const moved = moveApolloEntity(custom, 10, -1) as SignalEntity;

    expect(moved.boundary.points[0]).toEqual(pt(15, 4, 5));
    expect(moved.subsignals[0]?.location).toEqual({ x: 15, y: 4, z: 5 });
    expect(getApolloEditPoints(moved)).toEqual([pt(10, -1), pt(12, -1)]);
  });
});

describe('entity coordinate conversion and type predicates', () => {
  it('returns empty coordinates for entities without edit points', () => {
    expect(apolloEntityCoords(makeSpeedBump([]))).toEqual([]);
  });

  it('converts non-lane edit points directly to coordinates', () => {
    const area: ApolloEntity = {
      id: 'area_5',
      entityType: 'area',
      type: 'Driveable',
      polygon: polygon([pt(0, 0), pt(1, 0), pt(1, 1)]),
      overlapIds: [],
    };

    expect(apolloEntityCoords(area)).toEqual([
      [0, 0],
      [1, 0],
      [1, 1],
    ]);
  });

  it('builds synthetic lane rings with default widths when samples are absent', () => {
    const lane = makeLane([pt(116, 39.9), pt(116.001, 39.9)]);
    lane.leftSamples = [];
    lane.rightSamples = [];

    const coords = apolloEntityCoords(lane);

    expect(coords.length).toBeGreaterThanOrEqual(4);
    expect(coords[0]).not.toEqual(coords[coords.length - 1]);
  });

  it('uses explicit lane boundary edges when both sides are present', () => {
    const lane = makeLane([pt(0, 0), pt(2, 0)]);
    lane.leftBoundary = laneBoundary([pt(0, 1), pt(2, 1)]);
    lane.rightBoundary = laneBoundary([pt(0, -1), pt(2, -1)]);

    expect(apolloEntityCoords(lane)).toEqual([
      [0, 1],
      [2, 1],
      [2, -1],
      [0, -1],
    ]);
  });

  it('distinguishes area hit-testing from polygon edit point topology', () => {
    expect(isApolloAreaEntity({ entityType: 'lane' })).toBe(true);
    expect(isApolloAreaEntity({ entityType: 'signal' })).toBe(false);
    expect(isApolloPolygonEditPoints({ entityType: 'area' })).toBe(true);
    expect(isApolloPolygonEditPoints({ entityType: 'lane' })).toBe(false);
  });
});
