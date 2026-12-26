/** 经纬度点 (WGS84) */
export interface GeoPoint {
  x: number; // longitude
  y: number; // latitude
  z?: number;
}

/** 贝塞尔锚点（存储用） */
export interface BezierAnchorData {
  point: GeoPoint;
  handleIn: GeoPoint | null;
  handleOut: GeoPoint | null;
}
