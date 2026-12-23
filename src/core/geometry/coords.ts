/**
 * 统一坐标转换：GeoPoint ↔ LngLat
 * 消除散落各处的 .map(p => [p.x, p.y]) 样板代码
 */
export { coordsToPoints, pointsToCoords, toGeoPoint, toLngLat } from './primitives';
