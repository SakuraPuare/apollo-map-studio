import { describe, expect, it } from 'vitest';
import type { BezierAnchor, LngLat } from '@/core/geometry/interpolate';
import type { LaneDirectionMode } from '@/core/geometry/laneTemplates';
import { buildLaneSlots } from '@/core/geometry/laneTemplates';
import { curvePoints } from '@/core/geometry/primitives';
import { createDrawnEntities } from '@/core/mapEditingApi';
import { haversineMeters } from '@/utils/geo';
import { entityToHotFeatures } from '@/core/geometry/geoJsonHelpers';
import { getSource, type BoundaryLineType, type LaneEntity } from '@/types/apollo';
import type { GeoPoint, MapEntity } from '@/types/entities';

const AXIS_START = { x: 116.4, y: 39.9 };
const AXIS_END = { x: 116.401, y: 39.9 };
const ANCHORS: BezierAnchor[] = [
  { point: [AXIS_START.x, AXIS_START.y], handleIn: null, handleOut: null },
  { point: [AXIS_END.x, AXIS_END.y], handleIn: null, handleOut: null },
];
const HALF_WIDTH = 1.75;
const FULL_WIDTH = HALF_WIDTH * 2;

function drawLanes(
  direction: LaneDirectionMode,
  laneCount: number,
  laneBoundaryType: BoundaryLineType = 'SOLID_WHITE',
  entities?: ReadonlyMap<string, MapEntity>,
): LaneEntity[] {
  return createDrawnEntities('drawBezier', [], ANCHORS, 'lane', {
    laneHalfWidth: HALF_WIDTH,
    laneBoundaryType,
    laneDirection: direction,
    laneCount,
    entities,
  }).filter((entity): entity is LaneEntity => entity.entityType === 'lane');
}

function boundaryTypes(lane: LaneEntity): [BoundaryLineType, BoundaryLineType] {
  return [
    lane.leftBoundary.boundaryType[0]!.types[0]!,
    lane.rightBoundary.boundaryType[0]!.types[0]!,
  ];
}

function centerlinePoints(lane: LaneEntity): GeoPoint[] {
  return curvePoints(lane.centralCurve);
}

/** 最近 axisX 处的中心线点，用于量取车道相对轴线的横向偏移。 */
function pointNearAxisX(lane: LaneEntity, axisX: number): GeoPoint {
  let best = centerlinePoints(lane)[0]!;
  for (const point of centerlinePoints(lane)) {
    if (Math.abs(point.x - axisX) < Math.abs(best.x - axisX)) best = point;
  }
  return best;
}

function isForward(lane: LaneEntity): boolean {
  const points = centerlinePoints(lane);
  return points[0]!.x < points[points.length - 1]!.x;
}

describe('lane layout — direction + lane count', () => {
  it('coerces two-way roads to at least 2 lanes and keeps one-way counts in 1..6', () => {
    expect(buildLaneSlots('twoWay', 1)).toHaveLength(2);
    expect(buildLaneSlots('twoWay', 3)).toHaveLength(3);
    expect(buildLaneSlots('twoWay', 99)).toHaveLength(6);
    expect(buildLaneSlots('oneWay', 0)).toHaveLength(1);
    expect(buildLaneSlots('oneWay', 99)).toHaveLength(6);
  });

  it('keeps single-lane default behavior (one forward lane centered on the axis)', () => {
    const lanes = drawLanes('oneWay', 1);

    expect(lanes).toHaveLength(1);
    const [lane] = lanes as [LaneEntity];
    expect(lane.id).toBe('lane_1');
    expect(lane._source?.drawTool).toBe('drawBezier');
    expect(boundaryTypes(lane)).toEqual(['SOLID_WHITE', 'SOLID_WHITE']);
    const start = centerlinePoints(lane)[0]!;
    expect(haversineMeters(start, AXIS_START)).toBeLessThan(0.05);
    expect(lane.leftSamples[0]).toEqual({ s: 0, width: HALF_WIDTH });
    expect(lane.rightSamples[0]).toEqual({ s: 0, width: HALF_WIDTH });
  });

  it('draws two-way 2 lanes as one reverse lane on the left and one forward lane on the right', () => {
    const lanes = drawLanes('twoWay', 2);

    expect(lanes.map((lane) => lane.id)).toEqual(['lane_1', 'lane_2']);
    const [left, right] = lanes as [LaneEntity, LaneEntity];
    expect(isForward(left)).toBe(false);
    expect(isForward(right)).toBe(true);

    const leftStart = pointNearAxisX(left, AXIS_END.x);
    const rightStart = pointNearAxisX(right, AXIS_START.x);
    expect(leftStart.y).toBeGreaterThan(AXIS_START.y);
    expect(rightStart.y).toBeLessThan(AXIS_START.y);
    expect(haversineMeters(leftStart, AXIS_END)).toBeCloseTo(FULL_WIDTH / 2, 1);
    expect(haversineMeters(rightStart, AXIS_START)).toBeCloseTo(FULL_WIDTH / 2, 1);

    // 对向分隔线在行驶方向左侧；外侧为默认边界类型。
    expect(boundaryTypes(left)).toEqual(['SOLID_YELLOW', 'SOLID_WHITE']);
    expect(boundaryTypes(right)).toEqual(['SOLID_YELLOW', 'SOLID_WHITE']);
    expect(getSource(left)?.drawTool).toBe('drawBezier');
    if (left._source?.drawTool === 'drawBezier') {
      expect(left._source.anchors).toHaveLength(2);
    }
    expect(left.leftBoundary.curve.segments[0]!.lineSegment.points.length).toBeGreaterThan(2);
  });

  it('draws one-way 2 lanes as two forward lanes symmetric about the axis', () => {
    const lanes = drawLanes('oneWay', 2);

    expect(lanes).toHaveLength(2);
    const [north, south] = lanes as [LaneEntity, LaneEntity];
    expect(isForward(north)).toBe(true);
    expect(isForward(south)).toBe(true);

    const northPoint = pointNearAxisX(north, AXIS_START.x);
    const southPoint = pointNearAxisX(south, AXIS_START.x);
    expect(northPoint.y).toBeGreaterThan(AXIS_START.y);
    expect(southPoint.y).toBeLessThan(AXIS_START.y);
    expect(haversineMeters(northPoint, AXIS_START)).toBeCloseTo(FULL_WIDTH / 2, 1);
    expect(haversineMeters(southPoint, AXIS_START)).toBeCloseTo(FULL_WIDTH / 2, 1);

    // 外缘保持默认边界类型，同向分隔线为白虚线。
    expect(boundaryTypes(north)).toEqual(['SOLID_WHITE', 'DOTTED_WHITE']);
    expect(boundaryTypes(south)).toEqual(['DOTTED_WHITE', 'SOLID_WHITE']);
  });

  it('draws one-way 3 lanes with the middle lane on the axis and outer lanes one width away', () => {
    const lanes = drawLanes('oneWay', 3);

    expect(lanes).toHaveLength(3);
    expect(lanes.every(isForward)).toBe(true);
    const offsets = lanes.map((lane) =>
      haversineMeters(pointNearAxisX(lane, AXIS_START.x), AXIS_START),
    );
    expect(offsets[0]).toBeCloseTo(FULL_WIDTH, 1);
    expect(offsets[1]).toBeCloseTo(0, 2);
    expect(offsets[2]).toBeCloseTo(FULL_WIDTH, 1);
  });

  it('draws two-way 3 lanes as 2 forward + 1 reverse', () => {
    const lanes = drawLanes('twoWay', 3);

    expect(lanes).toHaveLength(3);
    expect(lanes.map(isForward)).toEqual([false, true, true]);
    const offsets = lanes.map((lane) =>
      haversineMeters(pointNearAxisX(lane, AXIS_START.x), AXIS_START),
    );
    expect(offsets[0]).toBeCloseTo(FULL_WIDTH * 0.5, 1);
    expect(offsets[1]).toBeCloseTo(FULL_WIDTH * 0.5, 1);
    expect(offsets[2]).toBeCloseTo(FULL_WIDTH * 1.5, 1);
    expect(lanes.map(boundaryTypes)).toEqual([
      ['SOLID_YELLOW', 'SOLID_WHITE'],
      ['SOLID_YELLOW', 'DOTTED_WHITE'],
      ['DOTTED_WHITE', 'SOLID_WHITE'],
    ]);
  });

  it('draws two-way 4 lanes as two reverse lanes then two forward lanes with mixed dividers', () => {
    const lanes = drawLanes('twoWay', 4);

    expect(lanes).toHaveLength(4);
    expect(lanes.map(isForward)).toEqual([false, false, true, true]);

    const offsets = lanes.map((lane) =>
      haversineMeters(pointNearAxisX(lane, AXIS_START.x), AXIS_START),
    );
    expect(offsets[0]).toBeCloseTo(FULL_WIDTH * 1.5, 1);
    expect(offsets[1]).toBeCloseTo(FULL_WIDTH * 0.5, 1);
    expect(offsets[2]).toBeCloseTo(FULL_WIDTH * 0.5, 1);
    expect(offsets[3]).toBeCloseTo(FULL_WIDTH * 1.5, 1);

    const ys = lanes.map((lane) => pointNearAxisX(lane, AXIS_START.x).y);
    expect(ys[0]).toBeGreaterThan(ys[1]!);
    expect(ys[1]).toBeGreaterThan(AXIS_START.y);
    expect(ys[2]).toBeLessThan(AXIS_START.y);
    expect(ys[2]).toBeGreaterThan(ys[3]!);

    expect(lanes.map(boundaryTypes)).toEqual([
      ['DOTTED_WHITE', 'SOLID_WHITE'],
      ['SOLID_YELLOW', 'DOTTED_WHITE'],
      ['SOLID_YELLOW', 'DOTTED_WHITE'],
      ['DOTTED_WHITE', 'SOLID_WHITE'],
    ]);
  });

  it('keeps Bezier handles on every generated lane instead of degrading to polyline vertices', () => {
    const curved: BezierAnchor[] = [
      { point: [116.4, 39.9], handleIn: null, handleOut: [116.40015, 39.90005] },
      { point: [116.4008, 39.9], handleIn: [116.40065, 39.90005], handleOut: null },
    ];
    const lanes = createDrawnEntities('drawBezier', [], curved, 'lane', {
      laneHalfWidth: HALF_WIDTH,
      laneDirection: 'twoWay',
      laneCount: 4,
    }).filter((entity): entity is LaneEntity => entity.entityType === 'lane');

    expect(lanes).toHaveLength(4);
    for (const lane of lanes) {
      const source = getSource(lane);
      expect(source?.drawTool).toBe('drawBezier');
      if (source?.drawTool !== 'drawBezier') continue;
      expect(source.anchors).toHaveLength(2);
      expect(source.anchors[0]!.handleIn).toBeNull();
      expect(source.anchors[0]!.handleOut).not.toBeNull();
      expect(source.anchors[1]!.handleIn).not.toBeNull();
      expect(source.anchors[1]!.handleOut).toBeNull();
    }

    const features = entityToHotFeatures(lanes[0]!);
    expect(features.filter((f) => f.properties?.role === 'vertex')).toHaveLength(2);
    expect(features.filter((f) => f.properties?.role === 'handle')).toHaveLength(2);
    expect(curvePoints(lanes[0]!.centralCurve).length).toBeGreaterThan(10);
  });

  it('keeps Arc sources on every lane for arc-drawn multi-lane roads', () => {
    const arcPoints: LngLat[] = [
      [116.4, 39.9],
      [116.4005, 39.9005],
      [116.401, 39.9],
    ];
    const lanes = createDrawnEntities('drawArc', arcPoints, [], 'lane', {
      laneHalfWidth: HALF_WIDTH,
      laneDirection: 'oneWay',
      laneCount: 3,
    }).filter((entity): entity is LaneEntity => entity.entityType === 'lane');

    expect(lanes).toHaveLength(3);
    for (const lane of lanes) {
      const source = getSource(lane);
      expect(source?.drawTool).toBe('drawArc');
      if (source?.drawTool !== 'drawArc') continue;
      expect(source.arcPoints).toHaveLength(3);
    }
    const features = entityToHotFeatures(lanes[0]!);
    expect(features.filter((f) => f.properties?.role === 'vertex')).toHaveLength(3);
  });

  it('continues lane id numbering after existing lanes for every generated lane', () => {
    const existing = [['lane_7', { id: 'lane_7', entityType: 'lane' } as LaneEntity]] as const;
    const lanes = drawLanes('oneWay', 2, 'SOLID_WHITE', new Map(existing));

    expect(lanes.map((lane) => lane.id)).toEqual(['lane_8', 'lane_9']);
  });
});
