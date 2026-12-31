import {
  DEFAULT_LANE_HALF_WIDTH,
  DEFAULT_LANE_SPEED_LIMIT_MPS,
  DEFAULT_LANE_BOUNDARY_TYPE,
} from '@/config/mapConstants';
import { nextEntityId } from '@/utils/idGenerator';
import type { MapEntity } from '@/types/entities';
import type { LngLat, BezierAnchor } from '@/core/geometry/interpolate';
import {
  DEFAULT_LANE_COUNT,
  DEFAULT_LANE_DIRECTION,
  buildLaneSlots,
  type LaneDirectionMode,
} from '@/core/geometry/laneTemplates';
import {
  cubicBezier,
  threePointArc,
  catmullRom,
  rectCorners,
  rotatedRectFromPoints,
  closePolygonRing,
  openPolygonRing,
} from '@/core/geometry/interpolate';
import { coordsToPoints, toGeoPoint } from '@/core/geometry/coords';
import { isPolygonClosedElement } from '@/core/elementDescriptors';
import type { MapElementType } from '@/core/elements';
import type {
  ApolloEntity,
  AreaEntity,
  BarrierGateEntity,
  ClearAreaEntity,
  CrosswalkEntity,
  JunctionEntity,
  LaneEntity,
  PNCJunctionEntity,
  ParkingSpaceEntity,
  SignalEntity,
  SourceDrawInfo,
  SourceRectInfo,
  SpeedBumpEntity,
  StopSignEntity,
  YieldSignEntity,
  BoundaryLineType,
} from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import { anchorToData } from '@/core/geometry/anchorConvert';
import { pointsToCurve, pointsToPolygon } from './conversions';
import { createLaneFromCenterPoints, createLaneTemplateEntities } from './laneEntity';
import { buildSignalTemplate } from './signalTemplate';

interface DrawResult {
  drawTool: string;
  points: LngLat[];
  anchors: BezierAnchor[];
  laneHalfWidth?: number;
  laneSpeedLimit?: number;
  laneBoundaryType?: BoundaryLineType;
}

function extractLinePoints(draw: DrawResult): GeoPoint[] {
  if (draw.drawTool === 'drawBezier' && draw.anchors.length >= 2)
    return coordsToPoints(cubicBezier(draw.anchors));
  if (draw.drawTool === 'drawArc' && draw.points.length >= 3)
    return coordsToPoints(threePointArc(draw.points[0]!, draw.points[1]!, draw.points[2]!));
  if (draw.drawTool === 'drawCatmullRom' && draw.points.length >= 2)
    return coordsToPoints(catmullRom(draw.points));
  return coordsToPoints(draw.points);
}

function extractPolygonCoords(draw: DrawResult): LngLat[] {
  if (draw.drawTool === 'drawRotatedRect' && draw.points.length >= 3) {
    const r = rotatedRectFromPoints(draw.points[0]!, draw.points[1]!, draw.points[2]!);
    return rectCorners(r.p1, r.p2, r.rotation);
  }
  return draw.points;
}

/**
 * Polygon point list following the official per-type ring convention:
 * junction/crosswalk/pncJunction/clearArea/area are closed (first === last),
 * parkingSpace is open (4 distinct corners). See `isPolygonClosedElement`.
 */
function extractPolygonPoints(draw: DrawResult, elementType: MapElementType): GeoPoint[] {
  const coords = extractPolygonCoords(draw);
  return coordsToPoints(
    isPolygonClosedElement(elementType) ? closePolygonRing(coords) : openPolygonRing(coords),
  );
}

function buildSourceInfo(d: DrawResult): SourceDrawInfo | undefined {
  if (d.drawTool === 'drawBezier' && d.anchors.length >= 2) {
    return { drawTool: d.drawTool, anchors: d.anchors.map(anchorToData) };
  }
  if (d.drawTool === 'drawArc' && d.points.length >= 3) {
    return {
      drawTool: d.drawTool,
      arcPoints: [toGeoPoint(d.points[0]!), toGeoPoint(d.points[1]!), toGeoPoint(d.points[2]!)],
    };
  }
  if (d.drawTool === 'drawCatmullRom' && d.points.length >= 2) {
    return { drawTool: d.drawTool, points: d.points.map(toGeoPoint) };
  }
  return undefined;
}

function buildRectInfo(d: DrawResult): SourceRectInfo | undefined {
  if (d.drawTool === 'drawRotatedRect' && d.points.length >= 3) {
    const r = rotatedRectFromPoints(d.points[0]!, d.points[1]!, d.points[2]!);
    return { p1: toGeoPoint(r.p1), p2: toGeoPoint(r.p2), rotation: r.rotation };
  }
  return undefined;
}

function createLane(id: string, d: DrawResult): LaneEntity {
  const boundaryType = d.laneBoundaryType ?? DEFAULT_LANE_BOUNDARY_TYPE;
  return createLaneFromCenterPoints({
    id,
    centerPts: extractLinePoints(d),
    halfWidth: d.laneHalfWidth ?? DEFAULT_LANE_HALF_WIDTH,
    speedLimit: d.laneSpeedLimit ?? DEFAULT_LANE_SPEED_LIMIT_MPS,
    leftBoundaryType: boundaryType,
    rightBoundaryType: boundaryType,
    source: buildSourceInfo(d),
  });
}

function createJunction(id: string, d: DrawResult): JunctionEntity {
  const rect = buildRectInfo(d);
  return {
    id,
    entityType: 'junction',
    polygon: pointsToPolygon(extractPolygonPoints(d, 'junction')),
    type: 'CROSS_ROAD',
    overlapIds: [],
    ...(rect ? { _sourceRect: rect } : {}),
  };
}

function createPNCJunction(id: string, d: DrawResult): PNCJunctionEntity {
  const rect = buildRectInfo(d);
  return {
    id,
    entityType: 'pncJunction',
    polygon: pointsToPolygon(extractPolygonPoints(d, 'pncJunction')),
    overlapIds: [],
    passageGroups: [],
    ...(rect ? { _sourceRect: rect } : {}),
  };
}

function createParkingSpace(id: string, d: DrawResult): ParkingSpaceEntity {
  const rect = buildRectInfo(d);
  return {
    id,
    entityType: 'parkingSpace',
    polygon: pointsToPolygon(extractPolygonPoints(d, 'parkingSpace')),
    heading: 0,
    overlapIds: [],
    ...(rect ? { _sourceRect: rect } : {}),
  };
}

function createCrosswalk(id: string, d: DrawResult): CrosswalkEntity {
  const rect = buildRectInfo(d);
  return {
    id,
    entityType: 'crosswalk',
    polygon: pointsToPolygon(extractPolygonPoints(d, 'crosswalk')),
    overlapIds: [],
    ...(rect ? { _sourceRect: rect } : {}),
  };
}

function createSignal(id: string, d: DrawResult): SignalEntity {
  const source = buildSourceInfo(d);
  const linePts = extractLinePoints(d);
  // Official Junction_V1.0 / contest maps default to MIX_3_HORIZONTAL
  // (2.2 m × 0.45 m, z 5.00–5.45).
  const type: SignalEntity['type'] = 'MIX_3_HORIZONTAL';
  let boundary = pointsToPolygon([]);
  let subsignals: SignalEntity['subsignals'] = [];
  if (linePts.length >= 2) {
    const first = linePts[0]!;
    const last = linePts[linePts.length - 1]!;
    const anchor: GeoPoint = {
      x: (first.x + last.x) / 2,
      y: (first.y + last.y) / 2,
    };
    // Metric-space heading (scale lng by cos(lat)) so the template's box
    // wide axis is truly parallel to the stop line.
    const cosLat = Math.cos(((first.y + last.y) / 2) * (Math.PI / 180));
    const heading = Math.atan2(last.y - first.y, (last.x - first.x) * cosLat);
    const tpl = buildSignalTemplate({ type, anchor, heading });
    boundary = tpl.boundary;
    subsignals = tpl.subsignals;
  }
  return {
    id,
    entityType: 'signal',
    boundary,
    subsignals,
    type,
    overlapIds: [],
    stopLines: [pointsToCurve(linePts)],
    signInfo: [],
    ...(source ? { _source: source } : {}),
  };
}

function createStopSign(id: string, d: DrawResult): StopSignEntity {
  const source = buildSourceInfo(d);
  return {
    id,
    entityType: 'stopSign',
    stopLines: [pointsToCurve(extractLinePoints(d))],
    type: 'ONE_WAY',
    overlapIds: [],
    ...(source ? { _source: source } : {}),
  };
}

function createSpeedBump(id: string, d: DrawResult): SpeedBumpEntity {
  const source = buildSourceInfo(d);
  return {
    id,
    entityType: 'speedBump',
    position: [pointsToCurve(extractLinePoints(d))],
    overlapIds: [],
    ...(source ? { _source: source } : {}),
  };
}

function createYieldSign(id: string, d: DrawResult): YieldSignEntity {
  const source = buildSourceInfo(d);
  return {
    id,
    entityType: 'yieldSign',
    stopLines: [pointsToCurve(extractLinePoints(d))],
    overlapIds: [],
    ...(source ? { _source: source } : {}),
  };
}

function createClearArea(id: string, d: DrawResult): ClearAreaEntity {
  const rect = buildRectInfo(d);
  return {
    id,
    entityType: 'clearArea',
    polygon: pointsToPolygon(extractPolygonPoints(d, 'clearArea')),
    overlapIds: [],
    ...(rect ? { _sourceRect: rect } : {}),
  };
}

function createBarrierGate(id: string, d: DrawResult): BarrierGateEntity {
  const source = buildSourceInfo(d);
  return {
    id,
    entityType: 'barrierGate',
    type: 'ROD',
    polygon: pointsToPolygon([]),
    stopLines: [pointsToCurve(extractLinePoints(d))],
    overlapIds: [],
    ...(source ? { _source: source } : {}),
  };
}

function createArea(id: string, d: DrawResult): AreaEntity {
  const rect = buildRectInfo(d);
  return {
    id,
    entityType: 'area',
    type: 'Driveable',
    polygon: pointsToPolygon(extractPolygonPoints(d, 'area')),
    overlapIds: [],
    ...(rect ? { _sourceRect: rect } : {}),
  };
}

const FACTORY_MAP: Record<MapElementType, (id: string, d: DrawResult) => ApolloEntity> = {
  lane: createLane,
  junction: createJunction,
  pncJunction: createPNCJunction,
  parkingSpace: createParkingSpace,
  crosswalk: createCrosswalk,
  signal: createSignal,
  stopSign: createStopSign,
  speedBump: createSpeedBump,
  yieldSign: createYieldSign,
  clearArea: createClearArea,
  barrierGate: createBarrierGate,
  area: createArea,
};

export interface CreateApolloEntityOptions {
  laneHalfWidth?: number;
  laneSpeedLimit?: number;
  laneBoundaryType?: BoundaryLineType;
  laneDirection?: LaneDirectionMode;
  laneCount?: number;
  entities?: ReadonlyMap<string, MapEntity>;
}

export function createApolloEntities(
  elementType: MapElementType,
  drawTool: string,
  points: LngLat[],
  anchors: BezierAnchor[],
  options?: CreateApolloEntityOptions,
): ApolloEntity[] {
  const draw: DrawResult = {
    drawTool,
    points,
    anchors,
    laneHalfWidth: options?.laneHalfWidth,
    laneSpeedLimit: options?.laneSpeedLimit,
    laneBoundaryType: options?.laneBoundaryType,
  };
  if (elementType === 'lane') {
    const slots = buildLaneSlots(
      options?.laneDirection ?? DEFAULT_LANE_DIRECTION,
      options?.laneCount ?? DEFAULT_LANE_COUNT,
    );
    if (slots.length > 1) {
      return createLaneTemplateEntities(slots, extractLinePoints(draw), draw, options ?? {});
    }
  }
  const id = nextEntityId(elementType, options?.entities);
  return [FACTORY_MAP[elementType](id, draw)];
}

export function createApolloEntity(
  elementType: MapElementType,
  drawTool: string,
  points: LngLat[],
  anchors: BezierAnchor[],
  options?: {
    laneHalfWidth?: number;
    laneSpeedLimit?: number;
    laneBoundaryType?: BoundaryLineType;
    entities?: ReadonlyMap<string, MapEntity>;
  },
): ApolloEntity {
  const id = nextEntityId(elementType, options?.entities);
  return FACTORY_MAP[elementType](id, {
    drawTool,
    points,
    anchors,
    laneHalfWidth: options?.laneHalfWidth,
    laneSpeedLimit: options?.laneSpeedLimit,
    laneBoundaryType: options?.laneBoundaryType,
  });
}
