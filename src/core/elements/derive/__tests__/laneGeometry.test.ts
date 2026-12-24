import { describe, expect, it } from 'vitest';
import type { Curve, LaneEntity, LaneSampleAssociation } from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import { curvePoints } from '@/core/geometry/apolloCompile/laneBoundaryGeometry';
import { deriveLaneBoundaryGeometry } from '../rules/laneGeometry';

const DEG_LAT = 1 / 111320;
const COS_LAT = Math.cos((39.9 * Math.PI) / 180);
const DEG_LNG = 1 / (111320 * COS_LAT);

/** Local ENU meters relative to (116.4, 39.9). */
function P(east: number, north: number): GeoPoint {
  return { x: 116.4 + east * DEG_LNG, y: 39.9 + north * DEG_LAT };
}

function line(points: GeoPoint[]): Curve {
  return {
    segments: [
      {
        lineSegment: { points },
        s: 0,
        startPosition: points[0] ?? { x: 0, y: 0 },
        heading: 0,
        length: 0,
      },
    ],
  };
}

function makeLane(overrides: Partial<LaneEntity> = {}): LaneEntity {
  return {
    id: 'lane_geom_test',
    entityType: 'lane',
    centralCurve: line([P(0, 0), P(50, 0)]),
    leftBoundary: {
      curve: { segments: [] },
      length: 0,
      virtual: true,
      boundaryType: [{ s: 0, types: ['SOLID_WHITE'] }],
    },
    rightBoundary: {
      curve: { segments: [] },
      length: 0,
      virtual: true,
      boundaryType: [{ s: 0, types: ['SOLID_WHITE'] }],
    },
    length: 50,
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
    leftSamples: [{ s: 0, width: 1.75 }],
    rightSamples: [{ s: 0, width: 1.75 }],
    leftRoadSamples: [],
    rightRoadSamples: [],
    ...overrides,
  };
}

/** Signed lateral offset (m) of a point relative to a straight centerline chord. */
function lateralOf(point: GeoPoint, start: GeoPoint, end: GeoPoint): number {
  const dx = (end.x - start.x) * COS_LAT * 111320;
  const dy = (end.y - start.y) * 111320;
  const len = Math.hypot(dx, dy);
  const px = (point.x - start.x) * COS_LAT * 111320;
  const py = (point.y - start.y) * 111320;
  return (dx / len) * py - (dy / len) * px;
}

function curveMidpoint(curve: Curve): GeoPoint {
  const pts = curvePoints(curve);
  return pts[Math.floor(pts.length / 2)]!;
}

describe('deriveLaneBoundaryGeometry — preservation rules', () => {
  it('keeps multi-entry per-s boundary types (scaling s) and virtual flags', () => {
    const lane = makeLane({
      length: 50,
      leftBoundary: {
        curve: { segments: [] },
        length: 0,
        virtual: true,
        boundaryType: [
          { s: 0, types: ['SOLID_WHITE'] },
          { s: 25, types: ['DOTTED_WHITE'] },
        ],
      },
      rightBoundary: {
        curve: { segments: [] },
        length: 0,
        virtual: false,
        boundaryType: [{ s: 0, types: ['SOLID_YELLOW'] }],
      },
    });

    const next = deriveLaneBoundaryGeometry(lane);
    const newLength = next.leftBoundary.length ?? 0;
    expect(newLength).toBeGreaterThan(49);
    expect(next.leftBoundary.boundaryType).toHaveLength(2);
    expect(next.leftBoundary.boundaryType[0]?.types).toEqual(['SOLID_WHITE']);
    expect(next.leftBoundary.boundaryType[1]?.types).toEqual(['DOTTED_WHITE']);
    expect(next.leftBoundary.boundaryType[1]?.s).toBeCloseTo(newLength / 2, 4);
    expect(next.leftBoundary.virtual).toBe(true);
    expect(next.rightBoundary.virtual).toBe(false);
    expect(next.rightBoundary.boundaryType).toEqual([{ s: 0, types: ['SOLID_YELLOW'] }]);

    // Boundary curves carry real segment metadata (heading + length).
    const seg = next.leftBoundary.curve.segments[0]!;
    expect(seg.heading).toBeCloseTo(0, 6);
    expect(seg.length).toBeGreaterThan(49);
  });

  it('preserves mirrored left/right boundary orientation across a geometry edit', () => {
    // Left boundary authored on the geometric right (south) side.
    const lane = makeLane({
      leftBoundary: {
        curve: line([P(0, -1.7), P(50, -1.7)]),
        length: 50,
        virtual: true,
        boundaryType: [{ s: 0, types: ['SOLID_WHITE'] }],
      },
      rightBoundary: {
        curve: line([P(0, 1.7), P(50, 1.7)]),
        length: 50,
        virtual: true,
        boundaryType: [{ s: 0, types: ['SOLID_WHITE'] }],
      },
      leftSamples: [{ s: 0, width: 1.7 }],
      rightSamples: [{ s: 0, width: 1.7 }],
    });

    const edited = {
      ...lane,
      centralCurve: line([P(0, 0), P(50, 10)]),
    };
    const next = deriveLaneBoundaryGeometry(edited);
    const start = P(0, 0);
    const end = P(50, 10);
    const leftLateral = lateralOf(curveMidpoint(next.leftBoundary.curve), start, end);
    const rightLateral = lateralOf(curveMidpoint(next.rightBoundary.curve), start, end);
    expect(leftLateral).toBeLessThan(-1);
    expect(rightLateral).toBeGreaterThan(1);
  });

  it('keeps 2-point straight boundaries as 2 points and expands them when the lane bends', () => {
    const lane = makeLane({
      centralCurve: line([P(0, 0), P(10, 0), P(20, 0), P(30, 0)]),
      leftBoundary: {
        curve: line([P(0, 1.75), P(30, 1.75)]),
        length: 30,
        virtual: true,
        boundaryType: [{ s: 0, types: ['SOLID_WHITE'] }],
      },
      rightBoundary: {
        curve: line([P(0, -1.75), P(30, -1.75)]),
        length: 30,
        virtual: true,
        boundaryType: [{ s: 0, types: ['SOLID_WHITE'] }],
      },
    });

    const extended = deriveLaneBoundaryGeometry({
      ...lane,
      centralCurve: line([P(0, 0), P(10, 0), P(20, 0), P(40, 0)]),
    });
    expect(extended.leftBoundary.curve.segments[0]!.lineSegment.points).toHaveLength(2);
    expect(extended.rightBoundary.curve.segments[0]!.lineSegment.points).toHaveLength(2);

    const bent = deriveLaneBoundaryGeometry({
      ...extended,
      centralCurve: line([P(0, 0), P(10, 4), P(20, 0), P(40, 0)]),
    });
    expect(bent.leftBoundary.curve.segments[0]!.lineSegment.points).toHaveLength(4);
    expect(bent.rightBoundary.curve.segments[0]!.lineSegment.points).toHaveLength(4);
  });

  it('preserves a variable per-point width profile when point count changes', () => {
    const samples: LaneSampleAssociation[] = [
      { s: 0, width: 1 },
      { s: 10, width: 1.5 },
      { s: 20, width: 2 },
      { s: 30, width: 2.5 },
    ];
    const lane = makeLane({
      centralCurve: line([P(0, 0), P(10, 0), P(20, 0), P(30, 0)]),
      leftSamples: samples,
      rightSamples: samples,
      leftRoadSamples: [
        { s: 0, width: 3 },
        { s: 10, width: 4 },
        { s: 20, width: 5 },
        { s: 30, width: 6 },
      ],
      rightRoadSamples: [
        { s: 0, width: 3 },
        { s: 10, width: 4 },
        { s: 20, width: 5 },
        { s: 30, width: 6 },
      ],
      length: 30,
    });

    // Drop the last vertex → 3 centerline points, 4 samples.
    const next = deriveLaneBoundaryGeometry({
      ...lane,
      centralCurve: line([P(0, 0), P(10, 0), P(20, 0)]),
    });
    expect(next.leftSamples).toHaveLength(3);
    expect(next.leftSamples.map((sample) => sample.width)).not.toEqual(
      next.leftSamples.map(() => next.leftSamples[0]!.width),
    );
    expect(next.leftSamples[0]!.width).toBe(1);
    expect(next.leftSamples[1]!.width).toBeCloseTo(1.5, 1);
    expect(next.leftSamples[2]!.width).toBeCloseTo(2, 1);
    expect(next.leftRoadSamples).toHaveLength(3);
    expect(next.leftRoadSamples[0]!.width).toBe(3);
    expect(next.leftRoadSamples[2]!.width).toBeCloseTo(5, 1);
  });

  it('keeps per-point widths index-aligned when vertices are dragged with the same count', () => {
    const lane = makeLane({
      centralCurve: line([P(0, 0), P(10, 0), P(20, 0)]),
      leftSamples: [
        { s: 0, width: 1 },
        { s: 10, width: 2 },
        { s: 20, width: 3 },
      ],
      rightSamples: [
        { s: 0, width: 1 },
        { s: 10, width: 2 },
        { s: 20, width: 3 },
      ],
      leftRoadSamples: [
        { s: 0, width: 3 },
        { s: 10, width: 4 },
        { s: 20, width: 5 },
      ],
      rightRoadSamples: [
        { s: 0, width: 3 },
        { s: 10, width: 4 },
        { s: 20, width: 5 },
      ],
      length: 20,
    });

    const next = deriveLaneBoundaryGeometry({
      ...lane,
      centralCurve: line([P(0, 0), P(10, 4), P(20, 0)]),
    });
    expect(next.leftSamples.map((sample) => sample.width)).toEqual([1, 2, 3]);
    expect(next.leftRoadSamples.map((sample) => sample.width)).toEqual([3, 4, 5]);
    expect(next.leftSamples[1]!.s).toBeGreaterThan(10.5);
  });

  it('keeps empty road samples empty and does not flatten single-sample road profiles', () => {
    const empty = deriveLaneBoundaryGeometry(makeLane());
    expect(empty.leftRoadSamples).toEqual([]);
    expect(empty.rightRoadSamples).toEqual([]);

    const seeded = deriveLaneBoundaryGeometry(
      makeLane({
        leftRoadSamples: [{ s: 0, width: 2.5 }],
        rightRoadSamples: [{ s: 0, width: 2.5 }],
      }),
    );
    expect(seeded.leftRoadSamples.length).toBe(2);
    expect(seeded.leftRoadSamples.every((sample) => sample.width === 2.5)).toBe(true);
  });

  it('returns the same reference when geometry and derived fields are unchanged', () => {
    const once = deriveLaneBoundaryGeometry(makeLane({ length: undefined }));
    expect(deriveLaneBoundaryGeometry(once)).toBe(once);
  });
});
