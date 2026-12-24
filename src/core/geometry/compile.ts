/**
 * 纯函数版实体 → GeoJSON 编译器
 * 可在 Worker 和主线程中复用，不依赖 React
 */
import type { DrawingEntity, MapEntity } from '@/types/entities';
import type { ApolloEntity } from '@/types/apollo';
import type { BezierAnchor, LngLat } from '@/core/geometry/interpolate';
import { catmullRom, cubicBezier, threePointArc, rectCorners } from '@/core/geometry/interpolate';
import { anchorToRuntime } from '@/core/geometry/anchorConvert';
import { pointsToCoords, toLngLat } from '@/core/geometry/coords';
import { polygonGeometry } from '@/core/geometry/polygonGeometry';
import { boundsTupleOfCoords } from '@/core/geometry/primitives';
import {
  compileApolloFeatures,
  apolloEntityCoords,
  hasApolloFeatureRenderer,
  isApolloAreaEntity,
} from './apolloCompile';
import { DEFAULT_COLD_FEATURE_STYLE, type ColdFeatureStyle } from './apolloCompile/featureStyle';

export type { ColdFeatureStyle };

const CURVE_COLORS: Record<string, string> = {
  polyline: '#00d4ff',
  catmullRom: '#00ff88',
  bezier: '#ff66cc',
  arc: '#ffaa00',
  rect: '#ff4444',
  polygon: '#aa66ff',
};

function lineFeature(coords: LngLat[], props: Record<string, unknown> = {}): GeoJSON.Feature {
  return {
    type: 'Feature',
    id: featureId(props),
    properties: { ...props },
    geometry: { type: 'LineString', coordinates: coords },
  };
}

function polygonFeature(coords: LngLat[], props: Record<string, unknown> = {}): GeoJSON.Feature {
  return {
    type: 'Feature',
    id: featureId(props),
    properties: { ...props },
    geometry: polygonGeometry(coords),
  };
}

function featureId(props: Record<string, unknown>): string | undefined {
  const id = props.id;
  if (typeof id !== 'string') return undefined;
  const role = typeof props.role === 'string' ? props.role : 'shape';
  const noStroke = props.noStroke === true ? ':noStroke' : '';
  const side = typeof props.boundarySide === 'string' ? `:${props.boundarySide}` : '';
  const direction = typeof props.laneDirection === 'string' ? `:${props.laneDirection}` : '';
  return `${id}:${role}${noStroke}${side}${direction}`;
}

/** 判断 entityType 是否为基础绘制图形 */
function isDrawingEntity(entity: MapEntity): entity is DrawingEntity {
  return (
    entity.entityType === 'polyline' ||
    entity.entityType === 'catmullRom' ||
    entity.entityType === 'bezier' ||
    entity.entityType === 'arc' ||
    entity.entityType === 'rect' ||
    entity.entityType === 'polygon'
  );
}

/**
 * Entities that must participate in the cold spatial worker. This includes
 * rendered entities and geometry-backed entities that only support hit testing
 * (parkingLot / speedControl). Geometry-less records like overlap are skipped.
 */
export function isColdSyncEntity(entity: MapEntity): boolean {
  if (
    isDrawingEntity(entity) ||
    hasApolloFeatureRenderer(entity.entityType as ApolloEntity['entityType'])
  ) {
    return true;
  }
  return entity.entityType === 'parkingLot' || entity.entityType === 'speedControl';
}

/** 将实体编译为冷层 GeoJSON features */
export function compileColdFeatures(
  entity: MapEntity,
  style: ColdFeatureStyle = DEFAULT_COLD_FEATURE_STYLE,
): GeoJSON.Feature[] {
  // Apollo 实体走专用编译器
  if (!isDrawingEntity(entity)) {
    return compileApolloFeatures(entity as ApolloEntity, style);
  }

  const color = CURVE_COLORS[entity.entityType] ?? '#ffffff';
  const props = { color, id: entity.id, entityType: entity.entityType };
  const features: GeoJSON.Feature[] = [];

  // 冷层只渲染几何体，不渲染顶点（顶点仅在选中时由热层显示）
  if (entity.entityType === 'polyline' || entity.entityType === 'catmullRom') {
    const coords = pointsToCoords(entity.points);
    const line = entity.entityType === 'catmullRom' ? catmullRom(coords) : coords;
    features.push(lineFeature(line, props));
  } else if (entity.entityType === 'bezier') {
    const anchors: BezierAnchor[] = entity.anchors.map(anchorToRuntime);
    features.push(lineFeature(cubicBezier(anchors), props));
  } else if (entity.entityType === 'arc') {
    const p1 = toLngLat(entity.start);
    const p2 = toLngLat(entity.mid);
    const p3 = toLngLat(entity.end);
    features.push(lineFeature(threePointArc(p1, p2, p3), props));
  } else if (entity.entityType === 'rect') {
    const p1 = toLngLat(entity.p1);
    const p2 = toLngLat(entity.p2);
    const corners = rectCorners(p1, p2, entity.rotation);
    features.push(polygonFeature(corners, props));
  } else if (entity.entityType === 'polygon') {
    const coords = pointsToCoords(entity.points);
    features.push(polygonFeature(coords, props));
  }

  return features;
}

/** 计算实体的 AABB 包围盒 [minX, minY, maxX, maxY] */
export function entityBBox(entity: MapEntity): [number, number, number, number] {
  return boundsTupleOfCoords(entityCoords(entity));
}

/** 提取实体的所有坐标点（用于 AABB 和 hitTest） */
export function entityCoords(entity: MapEntity): LngLat[] {
  if (!isDrawingEntity(entity)) {
    return apolloEntityCoords(entity as ApolloEntity);
  }
  if (entity.entityType === 'polyline' || entity.entityType === 'catmullRom') {
    return pointsToCoords(entity.points);
  }
  if (entity.entityType === 'bezier') {
    return cubicBezier(entity.anchors.map(anchorToRuntime));
  }
  if (entity.entityType === 'arc') {
    return threePointArc(toLngLat(entity.start), toLngLat(entity.mid), toLngLat(entity.end));
  }
  if (entity.entityType === 'rect') {
    return rectCorners(toLngLat(entity.p1), toLngLat(entity.p2), entity.rotation);
  }
  if (entity.entityType === 'polygon') {
    return pointsToCoords(entity.points);
  }
  return [];
}

/** 获取实体的渲染曲线坐标（用于精确 hitTest） */
export function entityRenderCoords(entity: MapEntity): LngLat[] {
  if (!isDrawingEntity(entity)) {
    return apolloEntityCoords(entity as ApolloEntity);
  }
  if (entity.entityType === 'catmullRom') {
    return catmullRom(pointsToCoords(entity.points));
  }
  return entityCoords(entity);
}

/** 判断实体是否为面类型 */
export function isAreaEntity(entity: MapEntity): boolean {
  if (!isDrawingEntity(entity)) {
    return isApolloAreaEntity(entity as ApolloEntity);
  }
  return entity.entityType === 'rect' || entity.entityType === 'polygon';
}
