import { describe, expect, it } from 'vitest';
import { createApolloEntity } from '../apolloCompile';
import type { LngLat } from '../interpolate';
import type {
  AreaEntity,
  ClearAreaEntity,
  CrosswalkEntity,
  JunctionEntity,
  PNCJunctionEntity,
  ParkingSpaceEntity,
  SignalEntity,
} from '@/types/apollo';

const A: LngLat = [116.407, 39.9042];
const B: LngLat = [116.4078, 39.9042];
const RECT_POINTS: LngLat[] = [
  [116.407, 39.9042],
  [116.408, 39.9042],
  [116.408, 39.9048],
];
const QUAD: LngLat[] = [
  [116.407, 39.9042],
  [116.408, 39.9042],
  [116.408, 39.9048],
  [116.407, 39.9048],
];

type Curve = { segments: { lineSegment: { points: unknown[] } }[] };

function firstCurvePoints(entity: unknown): unknown[] {
  const e = entity as { stopLines?: Curve[]; position?: Curve[] };
  const curve = e.stopLines?.[0] ?? e.position?.[0];
  return curve?.segments[0]?.lineSegment.points ?? [];
}

describe('drawPolyline creates 2-point straight line elements', () => {
  it('keeps the signal stop line at exactly 2 points', () => {
    const signal = createApolloEntity('signal', 'drawPolyline', [A, B], []) as SignalEntity;

    expect(signal.stopLines).toHaveLength(1);
    expect(signal.stopLines[0]!.segments[0]!.lineSegment.points).toEqual([
      { x: A[0], y: A[1] },
      { x: B[0], y: B[1] },
    ]);
  });

  it.each(['stopSign', 'yieldSign', 'barrierGate', 'speedBump'] as const)(
    'keeps %s at exactly 2 points',
    (entityType) => {
      const entity = createApolloEntity(entityType, 'drawPolyline', [A, B], []);

      expect(firstCurvePoints(entity)).toEqual([
        { x: A[0], y: A[1] },
        { x: B[0], y: B[1] },
      ]);
    },
  );

  it.each(['stopSign', 'yieldSign', 'speedBump', 'barrierGate'] as const)(
    'still samples drawBezier for %s',
    (entityType) => {
      const anchors = [
        { point: A, handleIn: null, handleOut: [116.4073, 39.9045] as LngLat },
        { point: B, handleIn: [116.4075, 39.904] as LngLat, handleOut: null },
      ];
      const entity = createApolloEntity(entityType, 'drawBezier', [], anchors);

      expect(firstCurvePoints(entity).length).toBeGreaterThan(2);
    },
  );
});

describe('official polygon ring closure', () => {
  it('keeps a drawn parking space open with 4 distinct points', () => {
    const rectParking = createApolloEntity(
      'parkingSpace',
      'drawRotatedRect',
      RECT_POINTS,
      [],
    ) as ParkingSpaceEntity;
    expect(rectParking.polygon.points).toHaveLength(4);
    expect(rectParking.polygon.points[0]).not.toEqual(rectParking.polygon.points[3]);
    expect(rectParking._sourceRect).toBeDefined();

    const polygonParking = createApolloEntity(
      'parkingSpace',
      'drawPolygon',
      QUAD,
      [],
    ) as ParkingSpaceEntity;
    expect(polygonParking.polygon.points).toHaveLength(4);
    expect(polygonParking.polygon.points[0]).not.toEqual(polygonParking.polygon.points[3]);
  });

  it('drops an explicit closing point from a drawn parking space', () => {
    const parking = createApolloEntity(
      'parkingSpace',
      'drawPolygon',
      [...QUAD, QUAD[0]!],
      [],
    ) as ParkingSpaceEntity;

    expect(parking.polygon.points).toHaveLength(4);
    expect(parking.polygon.points[0]).not.toEqual(parking.polygon.points[3]);
  });

  it('closes a crosswalk drawn as a rotated rectangle or an open polygon', () => {
    const rectCrosswalk = createApolloEntity(
      'crosswalk',
      'drawRotatedRect',
      RECT_POINTS,
      [],
    ) as CrosswalkEntity;
    expect(rectCrosswalk.polygon.points).toHaveLength(5);
    expect(rectCrosswalk.polygon.points[0]).toEqual(rectCrosswalk.polygon.points[4]);

    const polygonCrosswalk = createApolloEntity(
      'crosswalk',
      'drawPolygon',
      QUAD,
      [],
    ) as CrosswalkEntity;
    expect(polygonCrosswalk.polygon.points).toHaveLength(5);
    expect(polygonCrosswalk.polygon.points[0]).toEqual(polygonCrosswalk.polygon.points[4]);
    expect(polygonCrosswalk.polygon.points[0]).toEqual({ x: QUAD[0]![0], y: QUAD[0]![1] });
  });

  it.each(['junction', 'pncJunction', 'clearArea', 'area'] as const)(
    'closes a %s polygon for both drawPolygon and drawRotatedRect',
    (entityType) => {
      const polygon = createApolloEntity(entityType, 'drawPolygon', QUAD, []) as
        JunctionEntity | PNCJunctionEntity | ClearAreaEntity | AreaEntity;
      expect(polygon.polygon.points).toHaveLength(5);
      expect(polygon.polygon.points[0]).toEqual(polygon.polygon.points[4]);

      const rect = createApolloEntity(entityType, 'drawRotatedRect', RECT_POINTS, []) as
        JunctionEntity | PNCJunctionEntity | ClearAreaEntity | AreaEntity;
      expect(rect.polygon.points).toHaveLength(5);
      expect(rect.polygon.points[0]).toEqual(rect.polygon.points[4]);
    },
  );
});
