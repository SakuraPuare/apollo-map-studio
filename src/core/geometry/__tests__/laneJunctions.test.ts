import { describe, expect, it } from 'vitest';
import type { LaneEntity } from '@/types/apollo';
import type { BezierAnchor, LngLat } from '@/core/geometry/interpolate';
import { createApolloEntity, compileApolloFeatures, pointsToCurve } from '../apolloCompile';
import { applyLaneJunctions } from '../laneJunctions';
import { decorateBoundary } from '../laneJunctions/boundaryDecor';
import {
  buildLaneFeatureMap,
  cloneFeature,
  endpointDirection,
  laneEndpointsFromEntity,
  sideJoinOffset,
  syncPolygonFromEdges,
  updateLineEndpoint,
  type LaneEndpoint,
} from '../laneJunctions/internal';

const DEG_TO_M = 111320;
const LAT = 30;
const cosLat = Math.cos((LAT * Math.PI) / 180);
const mPerLng = cosLat * DEG_TO_M;
const mPerLat = DEG_TO_M;
const WIDTH = 3.5;

const pt = (x: number, y: number) => ({ x, y });

function toM(coord: LngLat | { x: number; y: number }) {
  const x = Array.isArray(coord) ? coord[0] : coord.x;
  const y = Array.isArray(coord) ? coord[1] : coord.y;
  return [x * mPerLng, y * mPerLat] as const;
}

function distFrom(a: LngLat | { x: number; y: number }, b: LngLat | { x: number; y: number }) {
  const [ax, ay] = toM(a);
  const [bx, by] = toM(b);
  return Math.hypot(ax - bx, ay - by);
}

function offsetFrom(
  coord: LngLat | { x: number; y: number },
  origin: LngLat | { x: number; y: number },
) {
  const [x, y] = toM(coord);
  const [ox, oy] = toM(origin);
  return [x - ox, y - oy] as const;
}

function makeLane(
  id: string,
  coords: LngLat[],
  widths: { left?: number; right?: number } = {},
): LaneEntity {
  const lane = createApolloEntity('lane', 'drawPolyline', coords, [], {
    laneHalfWidth: WIDTH,
  }) as LaneEntity;
  return {
    ...lane,
    id,
    leftSamples: [{ s: 0, width: widths.left ?? WIDTH }],
    rightSamples: [{ s: 0, width: widths.right ?? WIDTH }],
  };
}

function makeBezierLane(id: string, anchors: BezierAnchor[]): LaneEntity {
  const lane = createApolloEntity('lane', 'drawBezier', [], anchors, {
    laneHalfWidth: WIDTH,
  }) as LaneEntity;
  return {
    ...lane,
    id,
    leftSamples: [{ s: 0, width: WIDTH }],
    rightSamples: [{ s: 0, width: WIDTH }],
  };
}

function withoutSource(lane: LaneEntity): LaneEntity {
  const { _source, ...rest } = lane;
  void _source;
  return rest as LaneEntity;
}

function stitch(lanes: LaneEntity[], excludeId?: string | null) {
  const features = lanes.flatMap((lane) => compileApolloFeatures(lane));
  return applyLaneJunctions(features, lanes, excludeId);
}

function laneLine(
  features: GeoJSON.Feature[],
  id: string,
  role: 'laneEdgeLeft' | 'laneEdgeRight',
): GeoJSON.Feature<GeoJSON.LineString> {
  const feature = features.find(
    (item) => item.properties?.id === id && item.properties?.role === role,
  );
  expect(feature?.geometry.type).toBe('LineString');
  return feature as GeoJSON.Feature<GeoJSON.LineString>;
}

function lanePolygon(features: GeoJSON.Feature[], id: string): GeoJSON.Feature<GeoJSON.Polygon> {
  const feature = features.find(
    (item) => item.properties?.id === id && item.geometry.type === 'Polygon',
  );
  expect(feature?.geometry.type).toBe('Polygon');
  return feature as GeoJSON.Feature<GeoJSON.Polygon>;
}

function laneDecorLines(
  features: GeoJSON.Feature[],
  id: string,
  side: 'left' | 'right',
): GeoJSON.Feature<GeoJSON.LineString>[] {
  return features.filter(
    (item) =>
      item.properties?.id === id &&
      item.properties?.role === 'laneBoundaryDecor' &&
      item.properties?.boundarySide === side &&
      item.geometry.type === 'LineString',
  ) as GeoJSON.Feature<GeoJSON.LineString>[];
}

function polygonEndpoint(
  polygon: GeoJSON.Feature<GeoJSON.Polygon>,
  left: GeoJSON.Feature<GeoJSON.LineString>,
  right: GeoJSON.Feature<GeoJSON.LineString>,
  side: 'left' | 'right',
  isStart: boolean,
): LngLat {
  const ring = polygon.geometry.coordinates[0]!;
  const logicalLen = ring.length - 1;
  const leftLen = left.geometry.coordinates.length;
  const rightLen = right.geometry.coordinates.length;
  expect(logicalLen).toBe(leftLen + rightLen);

  const index =
    side === 'left' ? (isStart ? 0 : leftLen - 1) : isStart ? leftLen + rightLen - 1 : leftLen;
  return ring[index] as LngLat;
}

function lineFeature(
  coords: LngLat[],
  props: Record<string, unknown> = {},
): GeoJSON.Feature<GeoJSON.LineString> {
  return {
    type: 'Feature',
    properties: props,
    geometry: { type: 'LineString', coordinates: coords },
  };
}

describe('applyLaneJunctions', () => {
  it('90° 右转时，内侧右边界收短到西南交点，且 polygon 同步更新', () => {
    const junction = pt(116.001, LAT);
    const laneA = makeLane('laneA', [
      [116.001 - 100 / mPerLng, LAT],
      [junction.x, junction.y],
    ]);
    const laneB = makeLane('laneB', [
      [junction.x, junction.y],
      [junction.x, LAT - 100 / mPerLat],
    ]);

    const features = stitch([laneA, laneB]);
    const rightA = laneLine(features, 'laneA', 'laneEdgeRight');
    const rightB = laneLine(features, 'laneB', 'laneEdgeRight');
    const joinA = rightA.geometry.coordinates[rightA.geometry.coordinates.length - 1] as LngLat;
    const joinB = rightB.geometry.coordinates[0] as LngLat;

    expect(joinA[0]).toBeCloseTo(joinB[0], 10);
    expect(joinA[1]).toBeCloseTo(joinB[1], 10);
    expect(joinA[0]).toBeLessThan(junction.x);
    expect(joinA[1]).toBeLessThan(junction.y);

    const polyA = lanePolygon(features, 'laneA');
    const polyB = lanePolygon(features, 'laneB');
    expect(
      polygonEndpoint(
        polyA,
        laneLine(features, 'laneA', 'laneEdgeLeft'),
        rightA,
        'right',
        false,
      )[0],
    ).toBeCloseTo(joinA[0], 10);
    expect(
      polygonEndpoint(
        polyA,
        laneLine(features, 'laneA', 'laneEdgeLeft'),
        rightA,
        'right',
        false,
      )[1],
    ).toBeCloseTo(joinA[1], 10);
    expect(
      polygonEndpoint(polyB, laneLine(features, 'laneB', 'laneEdgeLeft'), rightB, 'right', true)[0],
    ).toBeCloseTo(joinA[0], 10);
    expect(
      polygonEndpoint(polyB, laneLine(features, 'laneB', 'laneEdgeLeft'), rightB, 'right', true)[1],
    ).toBeCloseTo(joinA[1], 10);
  });

  it('尖锐 V 形连续转向时，内侧保持精确交点，外侧限制在 3w 内', () => {
    const segLen = 100;
    const alpha = (150 * Math.PI) / 180;
    const junction = pt(116.001, LAT);
    const laneA = makeLane('laneA', [
      [junction.x - segLen / mPerLng, LAT],
      [junction.x, junction.y],
    ]);
    const laneB = makeLane('laneB', [
      [junction.x, junction.y],
      [
        junction.x + (segLen * Math.cos(alpha)) / mPerLng,
        junction.y + (segLen * Math.sin(alpha)) / mPerLat,
      ],
    ]);

    const features = stitch([laneA, laneB]);
    const rightA = laneLine(features, 'laneA', 'laneEdgeRight');
    const rightB = laneLine(features, 'laneB', 'laneEdgeRight');
    const leftA = laneLine(features, 'laneA', 'laneEdgeLeft');
    const joinInner = rightA.geometry.coordinates[rightA.geometry.coordinates.length - 1] as LngLat;
    const joinInnerB = rightB.geometry.coordinates[0] as LngLat;
    const joinOuter = leftA.geometry.coordinates[leftA.geometry.coordinates.length - 1] as LngLat;

    expect(joinInner[0]).toBeCloseTo(joinInnerB[0], 10);
    expect(joinInner[1]).toBeCloseTo(joinInnerB[1], 10);
    expect(distFrom(joinInner, junction)).toBeGreaterThan(3 * WIDTH);
    expect(distFrom(joinOuter, junction)).toBeLessThanOrEqual(3 * WIDTH + 0.25);

    const polyA = lanePolygon(features, 'laneA');
    const polyB = lanePolygon(features, 'laneB');
    expect(
      distFrom(polygonEndpoint(polyA, leftA, rightA, 'right', false), junction),
    ).toBeGreaterThan(3 * WIDTH);
    expect(
      distFrom(
        polygonEndpoint(polyB, laneLine(features, 'laneB', 'laneEdgeLeft'), rightB, 'right', true),
        junction,
      ),
    ).toBeGreaterThan(3 * WIDTH);
  });

  it('小角度连续转向时，外侧 join 用 bevel，不能被径向截到中心线附近', () => {
    const junction = pt(116.001, LAT);
    const angle = (-12 * Math.PI) / 180;
    const laneA = makeLane('laneA', [
      [junction.x - 100 / mPerLng, junction.y],
      [junction.x, junction.y],
    ]);
    const laneB = makeLane('laneB', [
      [junction.x, junction.y],
      [
        junction.x + (100 * Math.cos(angle)) / mPerLng,
        junction.y + (100 * Math.sin(angle)) / mPerLat,
      ],
    ]);

    const features = stitch([laneA, laneB]);
    const leftJoin = laneLine(features, 'laneA', 'laneEdgeLeft').geometry.coordinates.at(
      -1,
    ) as LngLat;
    const [, dy] = offsetFrom(leftJoin, junction);

    expect(dy).toBeGreaterThan(WIDTH * 0.8);
  });

  it('曲线 lane 接续时只移动边界端点，不裁掉曲线采样点形成长三角', () => {
    const junction = pt(116.001, LAT);
    const straight = makeLane('straight', [
      [junction.x - 50 / mPerLng, junction.y],
      [junction.x, junction.y],
    ]);
    const curve = makeBezierLane('curve', [
      {
        point: [junction.x, junction.y],
        handleIn: null,
        handleOut: [junction.x, junction.y + 35 / mPerLat],
      },
      {
        point: [junction.x + 70 / mPerLng, junction.y + 70 / mPerLat],
        handleIn: [junction.x + 25 / mPerLng, junction.y + 70 / mPerLat],
        handleOut: null,
      },
    ]);

    const original = [straight, curve].flatMap((lane) => compileApolloFeatures(lane));
    const features = stitch([straight, curve]);
    const straightLeft = laneLine(features, 'straight', 'laneEdgeLeft').geometry.coordinates.at(
      -1,
    ) as LngLat;
    const straightRight = laneLine(features, 'straight', 'laneEdgeRight').geometry.coordinates.at(
      -1,
    ) as LngLat;
    const originalLeft = laneLine(original, 'curve', 'laneEdgeLeft').geometry.coordinates;
    const stitchedLeft = laneLine(features, 'curve', 'laneEdgeLeft').geometry.coordinates;
    const originalRight = laneLine(original, 'curve', 'laneEdgeRight').geometry.coordinates;
    const stitchedRight = laneLine(features, 'curve', 'laneEdgeRight').geometry.coordinates;

    const originalLeftNext = originalLeft[1] as LngLat;
    const stitchedLeftNext = stitchedLeft[1] as LngLat;
    const originalRightNext = originalRight[1] as LngLat;
    const stitchedRightNext = stitchedRight[1] as LngLat;

    expect(stitchedLeft.length).toBe(originalLeft.length);
    expect(stitchedRight.length).toBe(originalRight.length);
    expect(stitchedLeft[0]![0]).toBeCloseTo(straightLeft[0], 10);
    expect(stitchedLeft[0]![1]).toBeCloseTo(straightLeft[1], 10);
    expect(stitchedRight[0]![0]).toBeCloseTo(straightRight[0], 10);
    expect(stitchedRight[0]![1]).toBeCloseTo(straightRight[1], 10);
    expect(stitchedLeftNext[0]).toBeCloseTo(originalLeftNext[0], 10);
    expect(stitchedLeftNext[1]).toBeCloseTo(originalLeftNext[1], 10);
    expect(stitchedRightNext[0]).toBeCloseTo(originalRightNext[0], 10);
    expect(stitchedRightNext[1]).toBeCloseTo(originalRightNext[1], 10);
  });

  it('无 source 的密集曲线 lane 接续时也不能裁掉曲线采样点', () => {
    const junction = pt(116.001, LAT);
    const straight = makeLane('straight', [
      [junction.x - 50 / mPerLng, junction.y],
      [junction.x, junction.y],
    ]);
    const curve = withoutSource(
      makeBezierLane('curve', [
        {
          point: [junction.x, junction.y],
          handleIn: null,
          handleOut: [junction.x, junction.y + 35 / mPerLat],
        },
        {
          point: [junction.x + 70 / mPerLng, junction.y + 70 / mPerLat],
          handleIn: [junction.x + 25 / mPerLng, junction.y + 70 / mPerLat],
          handleOut: null,
        },
      ]),
    );

    const original = [straight, curve].flatMap((lane) => compileApolloFeatures(lane));
    const features = stitch([straight, curve]);
    const originalLeft = laneLine(original, 'curve', 'laneEdgeLeft').geometry.coordinates;
    const stitchedLeft = laneLine(features, 'curve', 'laneEdgeLeft').geometry.coordinates;
    const originalRight = laneLine(original, 'curve', 'laneEdgeRight').geometry.coordinates;
    const stitchedRight = laneLine(features, 'curve', 'laneEdgeRight').geometry.coordinates;
    const originalLeftNext = originalLeft[1] as LngLat;
    const stitchedLeftNext = stitchedLeft[1] as LngLat;
    const originalRightNext = originalRight[1] as LngLat;
    const stitchedRightNext = stitchedRight[1] as LngLat;

    expect(stitchedLeft.length).toBe(originalLeft.length);
    expect(stitchedRight.length).toBe(originalRight.length);
    expect(stitchedLeftNext[0]).toBeCloseTo(originalLeftNext[0], 10);
    expect(stitchedLeftNext[1]).toBeCloseTo(originalLeftNext[1], 10);
    expect(stitchedRightNext[0]).toBeCloseTo(originalRightNext[0], 10);
    expect(stitchedRightNext[1]).toBeCloseTo(originalRightNext[1], 10);
  });

  it('无 source 的密集直切线 lane 接续时也不能按 sparse polyline 裁点', () => {
    const junction = pt(116.001, LAT);
    const straight = makeLane('straight', [
      [junction.x, junction.y - 50 / mPerLat],
      [junction.x, junction.y],
    ]);
    const denseCoords = Array.from({ length: 24 }, (_, i) => {
      const xMeters = i * 1.2;
      const yMeters = i < 10 ? 0 : -((i - 9) * (i - 9) * 0.18);
      return [junction.x + xMeters / mPerLng, junction.y + yMeters / mPerLat] as LngLat;
    });
    const dense = makeLane('dense', denseCoords);

    const original = [straight, dense].flatMap((lane) => compileApolloFeatures(lane));
    const features = stitch([straight, dense]);
    const originalRight = laneLine(original, 'dense', 'laneEdgeRight').geometry.coordinates;
    const stitchedRight = laneLine(features, 'dense', 'laneEdgeRight').geometry.coordinates;
    const originalRightNext = originalRight[1] as LngLat;
    const stitchedRightNext = stitchedRight[1] as LngLat;

    expect(stitchedRight.length).toBe(originalRight.length);
    expect(stitchedRightNext[0]).toBeCloseTo(originalRightNext[0], 10);
    expect(stitchedRightNext[1]).toBeCloseTo(originalRightNext[1], 10);
  });

  it('不同左右宽度时，左右 join 使用各自边界宽度', () => {
    const junction = pt(116.001, LAT);
    const laneA = makeLane(
      'laneA',
      [
        [116.001 - 100 / mPerLng, LAT],
        [junction.x, junction.y],
      ],
      { left: 2, right: 3 },
    );
    const laneB = makeLane(
      'laneB',
      [
        [junction.x, junction.y],
        [junction.x, LAT + 100 / mPerLat],
      ],
      { left: 4, right: 5 },
    );

    const features = stitch([laneA, laneB]);
    const leftJoin = laneLine(features, 'laneA', 'laneEdgeLeft').geometry.coordinates.at(
      -1,
    ) as LngLat;
    const rightJoin = laneLine(features, 'laneA', 'laneEdgeRight').geometry.coordinates.at(
      -1,
    ) as LngLat;
    const [leftDx, leftDy] = offsetFrom(leftJoin, junction);
    const [rightDx, rightDy] = offsetFrom(rightJoin, junction);

    expect(leftDx).toBeCloseTo(-4, 3);
    expect(leftDy).toBeCloseTo(2, 3);
    expect(rightDx).toBeCloseTo(5, 3);
    expect(rightDy).toBeCloseTo(-3, 3);
  });

  it('excludeId 对应的 lane 不参与剩余 feature 的 junction 修正', () => {
    const junction = pt(116.001, LAT);
    const laneA = makeLane('laneA', [
      [116.001 - 100 / mPerLng, LAT],
      [junction.x, junction.y],
    ]);
    const laneB = makeLane('laneB', [
      [junction.x, junction.y],
      [junction.x, LAT + 100 / mPerLat],
    ]);

    const original = compileApolloFeatures(laneA);
    const originalLeft = laneLine(original, 'laneA', 'laneEdgeLeft').geometry.coordinates.at(
      -1,
    ) as LngLat;
    const originalRight = laneLine(original, 'laneA', 'laneEdgeRight').geometry.coordinates.at(
      -1,
    ) as LngLat;
    const features = applyLaneJunctions([...original], [laneA, laneB], laneB.id);
    const leftAfter = laneLine(features, 'laneA', 'laneEdgeLeft').geometry.coordinates.at(
      -1,
    ) as LngLat;
    const rightAfter = laneLine(features, 'laneA', 'laneEdgeRight').geometry.coordinates.at(
      -1,
    ) as LngLat;

    expect(leftAfter[0]).toBeCloseTo(originalLeft[0], 10);
    expect(leftAfter[1]).toBeCloseTo(originalLeft[1], 10);
    expect(rightAfter[0]).toBeCloseTo(originalRight[0], 10);
    expect(rightAfter[1]).toBeCloseTo(originalRight[1], 10);
  });

  it('start-start 分叉不强行缝左右边界', () => {
    const junction = pt(116.001, LAT);
    const laneA = makeLane('laneA', [
      [junction.x, junction.y],
      [junction.x + 100 / mPerLng, junction.y],
    ]);
    const laneB = makeLane('laneB', [
      [junction.x, junction.y],
      [junction.x, junction.y + 100 / mPerLat],
    ]);

    const original = [laneA, laneB].flatMap((lane) => compileApolloFeatures(lane));
    const features = stitch([laneA, laneB]);

    for (const id of ['laneA', 'laneB']) {
      for (const role of ['laneEdgeLeft', 'laneEdgeRight'] as const) {
        const before = laneLine(original, id, role).geometry.coordinates[0] as LngLat;
        const after = laneLine(features, id, role).geometry.coordinates[0] as LngLat;
        expect(after[0]).toBeCloseTo(before[0], 10);
        expect(after[1]).toBeCloseTo(before[1], 10);
      }
    }
  });

  it('end-end 合流不强行缝左右边界', () => {
    const junction = pt(116.001, LAT);
    const laneA = makeLane('laneA', [
      [junction.x - 100 / mPerLng, junction.y],
      [junction.x, junction.y],
    ]);
    const laneB = makeLane('laneB', [
      [junction.x, junction.y - 100 / mPerLat],
      [junction.x, junction.y],
    ]);

    const original = [laneA, laneB].flatMap((lane) => compileApolloFeatures(lane));
    const features = stitch([laneA, laneB]);

    for (const id of ['laneA', 'laneB']) {
      for (const role of ['laneEdgeLeft', 'laneEdgeRight'] as const) {
        const beforeCoords = laneLine(original, id, role).geometry.coordinates;
        const afterCoords = laneLine(features, id, role).geometry.coordinates;
        const before = beforeCoords[beforeCoords.length - 1] as LngLat;
        const after = afterCoords[afterCoords.length - 1] as LngLat;
        expect(after[0]).toBeCloseTo(before[0], 10);
        expect(after[1]).toBeCloseTo(before[1], 10);
      }
    }
  });

  it('导入 lane 有显式边界时不做端点 stitching，只保留边界装饰', () => {
    const junction = pt(116.001, LAT);
    const laneA = makeLane('laneA', [
      [junction.x - 100 / mPerLng, junction.y],
      [junction.x, junction.y],
    ]);
    const laneB = makeLane('laneB', [
      [junction.x, junction.y],
      [junction.x, junction.y + 100 / mPerLat],
    ]);
    laneA.leftBoundary.curve = pointsToCurve([
      { x: junction.x - 100 / mPerLng, y: junction.y + 2 / mPerLat },
      { x: junction.x, y: junction.y + 2 / mPerLat },
    ]);
    laneA.rightBoundary.curve = pointsToCurve([
      { x: junction.x - 100 / mPerLng, y: junction.y - 2 / mPerLat },
      { x: junction.x, y: junction.y - 2 / mPerLat },
    ]);
    laneB.leftBoundary.curve = pointsToCurve([
      { x: junction.x - 2 / mPerLng, y: junction.y },
      { x: junction.x - 2 / mPerLng, y: junction.y + 100 / mPerLat },
    ]);
    laneB.rightBoundary.curve = pointsToCurve([
      { x: junction.x + 2 / mPerLng, y: junction.y },
      { x: junction.x + 2 / mPerLng, y: junction.y + 100 / mPerLat },
    ]);
    laneA.leftBoundary.boundaryType = [{ s: 0, types: ['SOLID_YELLOW'] }];
    laneB.leftBoundary.boundaryType = [{ s: 0, types: ['SOLID_YELLOW'] }];

    const original = [laneA, laneB].flatMap((lane) => compileApolloFeatures(lane));
    const features = stitch([laneA, laneB]);

    for (const id of ['laneA', 'laneB']) {
      for (const role of ['laneEdgeLeft', 'laneEdgeRight'] as const) {
        expect(laneLine(features, id, role).geometry.coordinates).toEqual(
          laneLine(original, id, role).geometry.coordinates,
        );
      }
      expect(laneDecorLines(features, id, 'left').length).toBeGreaterThan(0);
    }
  });

  it('左右边界按各自 boundaryType 渲染，不再共用同一种样式', () => {
    const lane = makeLane('laneA', [
      [116.0, LAT],
      [116.001, LAT],
    ]);
    lane.leftBoundary.boundaryType = [{ s: 0, types: ['DOUBLE_YELLOW'] }];
    lane.rightBoundary.boundaryType = [{ s: 0, types: ['DOTTED_WHITE'] }];

    const features = stitch([lane]);
    const leftDecor = laneDecorLines(features, lane.id, 'left');
    const rightDecor = laneDecorLines(features, lane.id, 'right');

    expect(leftDecor).toHaveLength(2);
    expect(leftDecor.every((feature) => feature.properties?.boundaryType === 'DOUBLE_YELLOW')).toBe(
      true,
    );
    expect(leftDecor.every((feature) => feature.properties?.color === '#f3d046')).toBe(true);

    expect(rightDecor).toHaveLength(1);
    expect(rightDecor[0]!.properties?.boundaryType).toBe('DOTTED_WHITE');
    expect(rightDecor[0]!.properties?.color).toBe('#ffffff');
    expect(rightDecor[0]!.properties?.dashed).toBe(true);
    expect(rightDecor[0]!.properties?.dotted).toBe(true);
  });

  it('同一侧 boundaryType 按 s 分段渲染', () => {
    const lane = makeLane('laneA', [
      [116.0, LAT],
      [116.0 + 120 / mPerLng, LAT],
    ]);
    lane.leftBoundary.boundaryType = [
      { s: 0, types: ['SOLID_YELLOW'] },
      { s: 60, types: ['DOTTED_YELLOW'] },
    ];

    const features = stitch([lane]);
    const leftDecor = laneDecorLines(features, lane.id, 'left');

    expect(leftDecor).toHaveLength(2);
    expect(leftDecor[0]!.properties?.boundaryType).toBe('SOLID_YELLOW');
    expect(leftDecor[0]!.properties?.dashed).toBeUndefined();
    expect(leftDecor[1]!.properties?.boundaryType).toBe('DOTTED_YELLOW');
    expect(leftDecor[1]!.properties?.dashed).toBe(true);
    expect(leftDecor[1]!.properties?.dotted).toBe(true);
  });
});

describe('lane junction internals and boundary decoration edge cases', () => {
  it('trims folded sparse endpoints after a stitch join lands behind the terminal segment', () => {
    const line = lineFeature([
      [0, LAT],
      [0.1 / mPerLng, LAT],
      [10 / mPerLng, LAT],
    ]);

    updateLineEndpoint({
      feature: line,
      isStart: true,
      joinPt: [1 / mPerLng, LAT],
      dir: [1, 0],
      cosLat,
    });

    expect(line.geometry.coordinates).toHaveLength(2);
    expect(line.geometry.coordinates[0]).toEqual([1 / mPerLng, LAT]);
    expect(line.geometry.coordinates[1]).toEqual([10 / mPerLng, LAT]);
  });

  it('leaves endpoint coordinates untouched when optional refs cannot be updated', () => {
    const empty = lineFeature([]);
    updateLineEndpoint({
      feature: undefined,
      isStart: true,
      joinPt: [116, LAT],
      dir: [1, 0],
      cosLat,
    });
    updateLineEndpoint({
      feature: empty,
      isStart: true,
      joinPt: [116, LAT],
      dir: [1, 0],
      cosLat,
    });

    expect(empty.geometry.coordinates).toEqual([]);

    const polygon: GeoJSON.Feature<GeoJSON.Polygon> = {
      type: 'Feature',
      properties: {},
      geometry: { type: 'Polygon', coordinates: [[[116, LAT]]] },
    };

    syncPolygonFromEdges(undefined);
    syncPolygonFromEdges({ polygon });

    expect(polygon.geometry.coordinates).toEqual([[[116, LAT]]]);

    const emptyPolygon: GeoJSON.Feature<GeoJSON.Polygon> = {
      type: 'Feature',
      properties: {},
      geometry: { type: 'Polygon', coordinates: [[[116, LAT]]] },
    };
    syncPolygonFromEdges({
      polygon: emptyPolygon,
      left: lineFeature([]),
      right: lineFeature([]),
    });

    expect(emptyPolygon.geometry.coordinates).toEqual([[]]);
  });

  it('uses same-side exact joins for start-start endpoints and falls back to bevel for parallel offsets', () => {
    const startA: LaneEndpoint = {
      id: 'a',
      isStart: true,
      pts: [
        { x: 0, y: 0 },
        { x: 1 / mPerLng, y: 0 },
      ],
      leftWidth: 3,
      rightWidth: 3,
      trimBoundaryOnStitch: true,
    };
    const startB: LaneEndpoint = {
      ...startA,
      id: 'b',
      pts: [
        { x: 0, y: 0 },
        { x: 0, y: 1 / mPerLat },
      ],
    };
    const parallelB: LaneEndpoint = {
      ...startA,
      id: 'parallel',
      leftWidth: 5,
      rightWidth: 5,
    };
    const endB: LaneEndpoint = {
      ...startA,
      id: 'endB',
      isStart: false,
    };
    const shallowTurnB: LaneEndpoint = {
      ...startA,
      id: 'shallowTurn',
      isStart: false,
    };
    const narrowShallowTurnB: LaneEndpoint = {
      ...shallowTurnB,
      leftWidth: 0.5,
    };
    const shallowTurnDir: [number, number] = [
      Math.cos((-30 * Math.PI) / 180),
      Math.sin((-30 * Math.PI) / 180),
    ];
    const narrowShallowTurnDir: [number, number] = [
      Math.cos((-15.5 * Math.PI) / 180),
      Math.sin((-15.5 * Math.PI) / 180),
    ];

    const exact = sideJoinOffset('left', startA, startB, [1, 0], [0, 1]);
    const bevel = sideJoinOffset('left', startA, parallelB, [1, 0], [1, 0]);
    const continuousBevel = sideJoinOffset('right', startA, endB, [1, 0], [1, 0]);
    const shallowOuterBevel = sideJoinOffset('left', startA, shallowTurnB, [1, 0], shallowTurnDir);
    const cappedByBevel = sideJoinOffset(
      'left',
      { ...startA, leftWidth: 0.1 },
      narrowShallowTurnB,
      [1, 0],
      narrowShallowTurnDir,
    );

    expect(exact).toEqual([-3, 3]);
    expect(bevel[0]).toBeCloseTo(0, 10);
    expect(bevel[1]).toBeCloseTo(4, 10);
    expect(continuousBevel[0]).toBeCloseTo(0, 10);
    expect(continuousBevel[1]).toBeCloseTo(-3, 10);
    expect(shallowOuterBevel[0]).toBeCloseTo(0.8038, 4);
    expect(shallowOuterBevel[1]).toBeCloseTo(3, 10);
    expect(cappedByBevel[0]).toBeCloseTo(0.0668, 4);
    expect(cappedByBevel[1]).toBeCloseTo(0.2909, 4);
  });

  it('short-circuits endpoints for explicit boundary curves but keeps placeholders on the centerline path', () => {
    const explicit = makeLane('explicit', [
      [116, LAT],
      [116.001, LAT],
    ]);
    explicit.leftBoundary.curve = pointsToCurve([
      { x: 116, y: LAT + 2 / mPerLat },
      { x: 116.001, y: LAT + 2 / mPerLat },
    ]);
    explicit.rightBoundary.curve = pointsToCurve([
      { x: 116, y: LAT - 2 / mPerLat },
      { x: 116.001, y: LAT - 2 / mPerLat },
    ]);
    const placeholder = makeLane('placeholder', [
      [116, LAT],
      [116.001, LAT],
    ]);
    const centerline = pointsToCurve([
      { x: 116, y: LAT },
      { x: 116.001, y: LAT },
    ]);
    placeholder.leftBoundary.curve = centerline;
    placeholder.rightBoundary.curve = centerline;

    expect(laneEndpointsFromEntity(explicit)).toEqual([]);
    expect(laneEndpointsFromEntity(placeholder)).toHaveLength(2);
  });

  it('reports trim decisions for source tools, dense samples, degenerate curves, and default widths', () => {
    const sparse = makeLane('sparse', [
      [116, LAT],
      [116.001, LAT],
    ]);
    const dense = makeLane(
      'dense',
      Array.from({ length: 7 }, (_, i) => [116 + i * 0.00001, LAT] as LngLat),
    );
    const arc = createApolloEntity(
      'lane',
      'drawArc',
      [
        [116, LAT],
        [116.0005, LAT + 0.0002],
        [116.001, LAT],
      ],
      [],
      { laneHalfWidth: WIDTH },
    ) as LaneEntity;
    const noSamples: LaneEntity = {
      ...sparse,
      id: 'noSamples',
      leftSamples: [],
      rightSamples: [],
    };
    const degenerate: LaneEntity = {
      ...sparse,
      id: 'degenerate',
      centralCurve: pointsToCurve([{ x: 116, y: LAT }]),
    };

    expect(
      laneEndpointsFromEntity(sparse).map((endpoint) => endpoint.trimBoundaryOnStitch),
    ).toEqual([true, true]);
    expect(laneEndpointsFromEntity(dense).map((endpoint) => endpoint.trimBoundaryOnStitch)).toEqual(
      [false, false],
    );
    expect(laneEndpointsFromEntity(arc).map((endpoint) => endpoint.trimBoundaryOnStitch)).toEqual([
      false,
      false,
    ]);
    expect(laneEndpointsFromEntity(noSamples)[0]).toMatchObject({
      leftWidth: 1.75,
      rightWidth: 1.75,
    });
    expect(laneEndpointsFromEntity(degenerate)).toEqual([]);
  });

  it('normalizes decoration segments, duplicate offsets, fallback color, and curb priority', () => {
    const lane = makeLane('decor', [
      [116, LAT],
      [116 + 30 / mPerLng, LAT],
    ]);
    lane.leftBoundary.boundaryType = [
      { s: 10, types: ['UNKNOWN'] },
      { s: 10 + 1e-5, types: ['CURB', 'SOLID_WHITE'] },
      { s: 20, types: ['UNKNOWN', 'SOLID_WHITE'] },
      { s: 30, types: ['SOLID_YELLOW'] },
    ];
    const boundary = lineFeature(
      [
        [116, LAT],
        [116 + 30 / mPerLng, LAT],
      ],
      { color: '#123456' },
    );

    const decor = decorateBoundary(lane, 'left', boundary);

    expect(decor.map((feature) => feature.properties?.boundaryType)).toEqual([
      'UNKNOWN',
      'CURB',
      'SOLID_WHITE',
    ]);
    expect(decor[0]!.properties).toMatchObject({
      boundarySegmentIndex: 0,
      boundaryVariantIndex: 0,
      color: '#123456',
    });
    expect(decor[1]!.properties).toMatchObject({
      boundarySegmentIndex: 1,
      boundaryType: 'CURB',
      color: '#9aa6b2',
    });
    expect(decor[2]!.properties).toMatchObject({
      boundarySegmentIndex: 2,
      boundaryType: 'SOLID_WHITE',
      color: '#ffffff',
    });
    expect(decor[0]!.geometry.coordinates[0]![0]).toBeCloseTo(116, 10);
    expect(decor[1]!.geometry.coordinates[0]![0]).toBeCloseTo(116 + 10 / mPerLng, 10);
    expect(decor[2]!.geometry.coordinates.at(-1)![0]).toBeCloseTo(116 + 30 / mPerLng, 10);
  });

  it('skips degenerate boundary decoration inputs and handles missing boundary metadata', () => {
    const lane = makeLane('decor', [
      [116, LAT],
      [116.001, LAT],
    ]);
    const withoutLeftBoundary = { id: lane.id };

    expect(decorateBoundary(lane, 'left', undefined)).toEqual([]);
    expect(decorateBoundary(lane, 'left', lineFeature([[116, LAT]]))).toEqual([]);
    expect(
      decorateBoundary(
        lane,
        'left',
        lineFeature([
          [116, LAT],
          [116, LAT],
        ]),
      ),
    ).toEqual([]);

    const decor = decorateBoundary(
      withoutLeftBoundary,
      'left',
      lineFeature(
        [
          [116, LAT],
          [116.001, LAT],
        ],
        { color: '#654321' },
      ),
    );

    expect(decor).toHaveLength(1);
    expect(decor[0]!.properties).toMatchObject({
      boundaryType: 'UNKNOWN',
      color: '#654321',
    });

    const fallbackDecor = decorateBoundary(
      withoutLeftBoundary,
      'left',
      lineFeature([
        [116, LAT],
        [116.001, LAT],
      ]),
    );

    expect(fallbackDecor[0]!.properties?.color).toBe('#4a9eff');
  });

  it('builds lane feature refs defensively and normalizes zero-length endpoint directions', () => {
    const laneFeature = lineFeature(
      [
        [116, LAT],
        [116.001, LAT],
      ],
      { entityType: 'lane', id: 'laneA', role: 'laneEdgeLeft' },
    );
    const map = buildLaneFeatureMap([
      lineFeature([[0, 0]], { entityType: 'road', id: 'roadA', role: 'laneEdgeLeft' }),
      lineFeature([[0, 0]], { entityType: 'lane', role: 'laneEdgeLeft' }),
      {
        type: 'Feature',
        properties: { entityType: 'lane', id: 'pointLane' },
        geometry: { type: 'Point', coordinates: [116, LAT] },
      },
      laneFeature,
    ]);
    const endpoint: LaneEndpoint = {
      id: 'flat',
      isStart: true,
      pts: [
        { x: 116, y: LAT },
        { x: 116, y: LAT },
      ],
      leftWidth: WIDTH,
      rightWidth: WIDTH,
      trimBoundaryOnStitch: true,
    };
    const pointFeature: GeoJSON.Feature<GeoJSON.Point> = {
      type: 'Feature',
      properties: {},
      geometry: { type: 'Point', coordinates: [116, LAT] },
    };

    expect(map.size).toBe(2);
    expect(map.get('laneA')?.left).toBe(laneFeature);
    expect(map.get('pointLane')).toEqual({});
    expect(cloneFeature(pointFeature)).toBe(pointFeature);
    expect(endpointDirection(endpoint, cosLat)).toEqual([0, 1]);
  });
});

describe('applyLaneJunctions — decorateOnly (incremental cache support)', () => {
  function makeLanePair(): { laneA: LaneEntity; laneB: LaneEntity } {
    const junction = pt(116.001, LAT);
    const laneA = makeLane('laneA', [
      [116.001 - 100 / mPerLng, LAT],
      [junction.x, junction.y],
    ]);
    const laneB = makeLane('laneB', [
      [junction.x, junction.y],
      [junction.x, LAT - 100 / mPerLat],
    ]);
    laneA.leftBoundary.boundaryType = [{ s: 0, types: ['SOLID_YELLOW'] }];
    laneA.rightBoundary.boundaryType = [{ s: 0, types: ['SOLID_WHITE'] }];
    laneB.leftBoundary.boundaryType = [{ s: 0, types: ['SOLID_YELLOW'] }];
    laneB.rightBoundary.boundaryType = [{ s: 0, types: ['SOLID_WHITE'] }];
    return { laneA, laneB };
  }

  it('decorateOnly=undefined decorates every lane (back-compat)', () => {
    const { laneA, laneB } = makeLanePair();
    const features = stitch([laneA, laneB]);
    expect(laneDecorLines(features, 'laneA', 'left').length).toBeGreaterThan(0);
    expect(laneDecorLines(features, 'laneB', 'left').length).toBeGreaterThan(0);
  });

  it('decorateOnly={laneA} decorates only laneA, leaving laneB undecorated', () => {
    const { laneA, laneB } = makeLanePair();
    const input = [laneA, laneB].flatMap((lane) => compileApolloFeatures(lane));
    const result = applyLaneJunctions([...input], [laneA, laneB], null, new Set(['laneA']));
    expect(laneDecorLines(result, 'laneA', 'left').length).toBeGreaterThan(0);
    expect(laneDecorLines(result, 'laneA', 'right').length).toBeGreaterThan(0);
    expect(laneDecorLines(result, 'laneB', 'left').length).toBe(0);
    expect(laneDecorLines(result, 'laneB', 'right').length).toBe(0);
  });

  it('decorateOnly=empty set produces zero new decoration', () => {
    const { laneA, laneB } = makeLanePair();
    const input = [laneA, laneB].flatMap((lane) => compileApolloFeatures(lane));
    const result = applyLaneJunctions([...input], [laneA, laneB], null, new Set());
    expect(laneDecorLines(result, 'laneA', 'left').length).toBe(0);
    expect(laneDecorLines(result, 'laneB', 'left').length).toBe(0);
  });

  it('decorateOnly does not affect junction stitching — both edges still join', () => {
    const { laneA, laneB } = makeLanePair();
    const input = [laneA, laneB].flatMap((lane) => compileApolloFeatures(lane));
    const result = applyLaneJunctions([...input], [laneA, laneB], null, new Set(['laneA']));
    const rightA = laneLine(result, 'laneA', 'laneEdgeRight');
    const rightB = laneLine(result, 'laneB', 'laneEdgeRight');
    const joinA = rightA.geometry.coordinates[rightA.geometry.coordinates.length - 1] as LngLat;
    const joinB = rightB.geometry.coordinates[0] as LngLat;
    // laneB is an endpoint dependent of laneA, so it is still stitched.
    expect(joinA[0]).toBeCloseTo(joinB[0], 10);
    expect(joinA[1]).toBeCloseTo(joinB[1], 10);
  });

  it('decorateOnly only clones target lanes and passes unrelated features through', () => {
    const { laneA, laneB } = makeLanePair();
    const laneC = makeLane('laneC', [
      [117.0, LAT],
      [117.001, LAT],
    ]);
    const input = [laneA, laneB, laneC].flatMap((lane) => compileApolloFeatures(lane));
    const result = applyLaneJunctions([...input], [laneA, laneB, laneC], null, new Set(['laneA']));
    const inputLeftC = input.find(
      (item) => item.properties?.id === 'laneC' && item.properties?.role === 'laneEdgeLeft',
    );
    const resultLeftC = result.find(
      (item) => item.properties?.id === 'laneC' && item.properties?.role === 'laneEdgeLeft',
    );
    const inputLeftA = input.find(
      (item) => item.properties?.id === 'laneA' && item.properties?.role === 'laneEdgeLeft',
    );
    const resultLeftA = result.find(
      (item) => item.properties?.id === 'laneA' && item.properties?.role === 'laneEdgeLeft',
    );

    expect(resultLeftC).toBe(inputLeftC);
    expect(resultLeftA).not.toBe(inputLeftA);
    expect(laneDecorLines(result, 'laneC', 'left')).toHaveLength(0);
  });
});

// ─── Snap-connected lane boundary regression ──────────────
//
// Bug context: when two multi-point lanes are snapped together, the analytic
// miter intersection can land past a short terminal segment. Single-lane
// offset code collapses those unsafe tight-turn segments, but stitching used
// to reintroduce them by overwriting only the connected endpoint.
//
// This block sweeps practical turn angles and short terminal-segment cases
// to pin geometric invariants for two connected lanes.

describe('Snap-connected lane boundaries (regression sweep)', () => {
  function segmentsCross(a1: LngLat, a2: LngLat, b1: LngLat, b2: LngLat): boolean {
    const A1 = toM(a1);
    const A2 = toM(a2);
    const B1 = toM(b1);
    const B2 = toM(b2);
    const d1x = A2[0] - A1[0];
    const d1y = A2[1] - A1[1];
    const d2x = B2[0] - B1[0];
    const d2y = B2[1] - B1[1];
    const denom = d1x * d2y - d1y * d2x;
    if (Math.abs(denom) < 1e-12) return false;
    const dx = B1[0] - A1[0];
    const dy = B1[1] - A1[1];
    const t = (dx * d2y - dy * d2x) / denom;
    const u = (dx * d1y - dy * d1x) / denom;
    return t > 1e-6 && t < 1 - 1e-6 && u > 1e-6 && u < 1 - 1e-6;
  }
  function selfCrosses(coords: LngLat[]): boolean {
    for (let i = 0; i < coords.length - 1; i++) {
      for (let j = i + 2; j < coords.length - 1; j++) {
        if (segmentsCross(coords[i]!, coords[i + 1]!, coords[j]!, coords[j + 1]!)) return true;
      }
    }
    return false;
  }
  function pairCrosses(a: LngLat[], b: LngLat[]): boolean {
    for (let i = 0; i < a.length - 1; i++) {
      for (let j = 0; j < b.length - 1; j++) {
        if (segmentsCross(a[i]!, a[i + 1]!, b[j]!, b[j + 1]!)) return true;
      }
    }
    return false;
  }

  const STEP_M = 30;
  const stepLng = STEP_M / mPerLng;
  const stepLat = STEP_M / mPerLat;

  // Practical angle range only. |angle| ≥ 165° (head-to-head U-turns)
  // require a junction entity, not a continuous lane connection — A's
  // "left" and B's "left" land on physically opposite sides, so no
  // single-point join can satisfy both.
  for (const turnDeg of [30, 60, 90, 120, 140, 160, -30, -60, -90, -120, -140, -160]) {
    it(`turn ${turnDeg}° produces non-crossing boundary geometry`, () => {
      const rad = (turnDeg * Math.PI) / 180;
      const a = makeLane('A', [
        [-stepLng * 2, LAT],
        [-stepLng, LAT],
        [0, LAT],
      ]);
      const dirX = Math.cos(rad);
      const dirY = Math.sin(rad);
      const b = makeLane('B', [
        [0, LAT],
        [stepLng * dirX, LAT + stepLat * dirY],
        [stepLng * 2 * dirX, LAT + stepLat * 2 * dirY],
      ]);

      const features = stitch([a, b]);
      const aLeft = laneLine(features, 'A', 'laneEdgeLeft').geometry.coordinates as LngLat[];
      const aRight = laneLine(features, 'A', 'laneEdgeRight').geometry.coordinates as LngLat[];
      const bLeft = laneLine(features, 'B', 'laneEdgeLeft').geometry.coordinates as LngLat[];
      const bRight = laneLine(features, 'B', 'laneEdgeRight').geometry.coordinates as LngLat[];

      const failures: string[] = [];
      if (selfCrosses(aLeft)) failures.push('A.left self');
      if (selfCrosses(aRight)) failures.push('A.right self');
      if (selfCrosses(bLeft)) failures.push('B.left self');
      if (selfCrosses(bRight)) failures.push('B.right self');
      if (pairCrosses(aLeft, bLeft)) failures.push('A.left × B.left');
      if (pairCrosses(aRight, bRight)) failures.push('A.right × B.right');
      expect(failures).toEqual([]);
    });
  }

  it('short terminal segments do not reintroduce boundary crossing after stitching', () => {
    const terminalM = 5;
    const bodyM = 30;
    const terminalLng = terminalM / mPerLng;
    const terminalLat = terminalM / mPerLat;
    const bodyLng = bodyM / mPerLng;
    const bodyLat = bodyM / mPerLat;

    for (const turnDeg of [120, 140, 160, -120, -140, -160]) {
      const rad = (turnDeg * Math.PI) / 180;
      const dirX = Math.cos(rad);
      const dirY = Math.sin(rad);
      const a = makeLane('A', [
        [-bodyLng, LAT],
        [-terminalLng, LAT],
        [0, LAT],
      ]);
      const b = makeLane('B', [
        [0, LAT],
        [terminalLng * dirX, LAT + terminalLat * dirY],
        [bodyLng * dirX, LAT + bodyLat * dirY],
      ]);

      const features = stitch([a, b]);
      const aLeft = laneLine(features, 'A', 'laneEdgeLeft').geometry.coordinates as LngLat[];
      const aRight = laneLine(features, 'A', 'laneEdgeRight').geometry.coordinates as LngLat[];
      const bLeft = laneLine(features, 'B', 'laneEdgeLeft').geometry.coordinates as LngLat[];
      const bRight = laneLine(features, 'B', 'laneEdgeRight').geometry.coordinates as LngLat[];

      const failures: string[] = [];
      if (selfCrosses(aLeft)) failures.push(`${turnDeg}: A.left self`);
      if (selfCrosses(aRight)) failures.push(`${turnDeg}: A.right self`);
      if (selfCrosses(bLeft)) failures.push(`${turnDeg}: B.left self`);
      if (selfCrosses(bRight)) failures.push(`${turnDeg}: B.right self`);
      if (pairCrosses(aLeft, bLeft)) failures.push(`${turnDeg}: A.left x B.left`);
      if (pairCrosses(aRight, bRight)) failures.push(`${turnDeg}: A.right x B.right`);
      expect(failures).toEqual([]);
    }
  });
});
