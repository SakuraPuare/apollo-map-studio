import { describe, expect, it } from 'vitest';
import { DEFAULT_LANE_BOUNDARY_TYPE, DEFAULT_LANE_HALF_WIDTH } from '@/config/mapConstants';
import { createDrawnEntities } from '@/core/mapEditingApi';
import type { BezierAnchor } from '@/core/geometry/interpolate';
import type { LaneEntity } from '@/types/apollo';
import type { GeoPoint, MapEntity } from '@/types/entities';
import { pointsToCurve } from '../apolloCompile/conversions';
import { createLaneFromCenterPoints } from '../apolloCompile/laneEntity';

const ANCHORS: BezierAnchor[] = [
  { point: [116.4, 39.9], handleIn: null, handleOut: null },
  { point: [116.401, 39.9], handleIn: null, handleOut: null },
];

function firstLane(entities: readonly MapEntity[]): LaneEntity {
  const lane = entities.find((entity): entity is LaneEntity => entity.entityType === 'lane');
  if (!lane) throw new Error('expected lane');
  return lane;
}

describe('lane creation — official-compatible defaults', () => {
  it('sets virtual boundaries, road samples, and real curve segment metadata', () => {
    const lane = firstLane(
      createDrawnEntities('drawBezier', [], ANCHORS, 'lane', { entities: new Map() }),
    );

    expect(lane.leftBoundary.virtual).toBe(true);
    expect(lane.rightBoundary.virtual).toBe(true);
    expect(lane.leftBoundary.boundaryType).toEqual([{ s: 0, types: [DEFAULT_LANE_BOUNDARY_TYPE] }]);
    expect(lane.rightBoundary.boundaryType).toEqual([
      { s: 0, types: [DEFAULT_LANE_BOUNDARY_TYPE] },
    ]);
    expect(DEFAULT_LANE_BOUNDARY_TYPE).toBe('SOLID_WHITE');

    // Road samples mirror the left/right sample profile per centerline point.
    expect(lane.leftRoadSamples.length).toBe(lane.leftSamples.length);
    expect(lane.rightRoadSamples.length).toBe(lane.rightSamples.length);
    expect(lane.leftRoadSamples.length).toBeGreaterThan(1);
    expect(lane.leftRoadSamples.map((sample) => sample.width)).toEqual(
      lane.leftSamples.map((sample) => sample.width),
    );
    expect(lane.rightRoadSamples.map((sample) => sample.width)).toEqual(
      lane.rightSamples.map((sample) => sample.width),
    );

    // Central + boundary curve segments carry real s / heading / length.
    const center = lane.centralCurve.segments[0]!;
    expect(center.s).toBe(0);
    expect(center.startPosition).toEqual(center.lineSegment.points[0]);
    expect(center.length).toBeGreaterThan(0);
    expect(center.heading).toBeCloseTo(0, 3);
    for (const boundary of [lane.leftBoundary, lane.rightBoundary]) {
      const seg = boundary.curve.segments[0]!;
      expect(seg.length).toBeGreaterThan(0);
      expect(seg.heading).toBeCloseTo(0, 3);
      expect(boundary.length).toBeGreaterThan(0);
    }
  });

  it('applies virtual boundaries and road samples to multi-lane templates', () => {
    const lanes = createDrawnEntities('drawBezier', [], ANCHORS, 'lane', {
      entities: new Map(),
      laneCount: 2,
    }).filter((entity): entity is LaneEntity => entity.entityType === 'lane');

    expect(lanes).toHaveLength(2);
    for (const lane of lanes) {
      expect(lane.leftBoundary.virtual).toBe(true);
      expect(lane.rightBoundary.virtual).toBe(true);
      expect(lane.leftRoadSamples.length).toBe(lane.leftSamples.length);
      expect(lane.rightRoadSamples.length).toBe(lane.rightSamples.length);
      expect(lane.leftRoadSamples.length).toBeGreaterThan(1);
      expect(lane.centralCurve.segments[0]!.length).toBeGreaterThan(0);
    }
  });

  it('seeds virtual boundaries and road samples in createLaneFromCenterPoints itself', () => {
    const lane = createLaneFromCenterPoints({
      id: 'lane_seed',
      centerPts: [
        { x: 116.4, y: 39.9 },
        { x: 116.401, y: 39.9 },
      ],
      halfWidth: DEFAULT_LANE_HALF_WIDTH,
      speedLimit: 10,
      leftBoundaryType: 'SOLID_WHITE',
      rightBoundaryType: 'SOLID_WHITE',
    });
    expect(lane.leftBoundary.virtual).toBe(true);
    expect(lane.rightBoundary.virtual).toBe(true);
    expect(lane.leftRoadSamples).toEqual([{ s: 0, width: DEFAULT_LANE_HALF_WIDTH }]);
    expect(lane.rightRoadSamples).toEqual([{ s: 0, width: DEFAULT_LANE_HALF_WIDTH }]);
    expect(lane.centralCurve.segments[0]!.length).toBeGreaterThan(0);
  });

  it('recomputes real heading and length in pointsToCurve', () => {
    const east: GeoPoint[] = [
      { x: 116.4, y: 39.9 },
      { x: 116.401, y: 39.9 },
    ];
    const eastCurve = pointsToCurve(east).segments[0]!;
    expect(eastCurve.s).toBe(0);
    expect(eastCurve.startPosition).toEqual(east[0]);
    expect(eastCurve.heading).toBeCloseTo(0, 6);
    expect(eastCurve.length).toBeGreaterThan(80);
    expect(eastCurve.length).toBeLessThan(90);

    const north: GeoPoint[] = [
      { x: 116.4, y: 39.9 },
      { x: 116.4, y: 39.901 },
    ];
    const northCurve = pointsToCurve(north).segments[0]!;
    expect(northCurve.heading).toBeCloseTo(Math.PI / 2, 4);
    expect(northCurve.length).toBeGreaterThan(100);
    expect(northCurve.length).toBeLessThan(120);

    const single = pointsToCurve([{ x: 116.4, y: 39.9 }]).segments[0]!;
    expect(single.heading).toBe(0);
    expect(single.length).toBe(0);
    expect(single.startPosition).toEqual({ x: 116.4, y: 39.9 });
  });
});
