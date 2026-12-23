import { arr, num, protoObject, refNode } from './builders';
import type { SchemaRegistry } from './types';

/**
 * apollo.common.PointENU —— 地图参考系坐标（UTM/ENU，米）。
 * proto 中 x/y 默认 NaN（缺省表示未设置），因此这里不提供数值默认值。
 */
export const POINT_ENU = protoObject(
  {
    x: num({ description: 'East from the map origin (meters)' }),
    y: num({ description: 'North from the map origin (meters)' }),
    z: num({ default: 0, description: 'Up from the WGS-84 ellipsoid (meters)' }),
  },
  { description: 'apollo.common.PointENU' },
);

/** apollo.hdmap.Polygon：`point` 为 PointENU 数组（非凸多边形）。 */
export const HD_MAP_POLYGON = protoObject(
  {
    point: arr(refNode('PointEnu')),
  },
  { description: 'apollo.hdmap.Polygon' },
);

/** apollo.hdmap.LineSegment：`point` 为 PointENU 数组（直线段）。 */
export const HD_MAP_LINE_SEGMENT = protoObject(
  {
    point: arr(refNode('PointEnu')),
  },
  { description: 'apollo.hdmap.LineSegment' },
);

export const MAP_GEOMETRY_REGISTRY: SchemaRegistry = {
  PointEnu: POINT_ENU,
  HdMapPolygon: HD_MAP_POLYGON,
  HdMapLineSegment: HD_MAP_LINE_SEGMENT,
};
