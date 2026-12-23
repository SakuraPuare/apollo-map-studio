import type { LaneEntity } from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import { METERS_PER_DEGREE } from '@/config/mapConstants';
import { curvePoints } from './apolloCompile/laneBoundaryGeometry';
import { boundsOfPoints, type Bounds } from './bounds';

const COORD_KEY_PRECISION = 6;
export const NEIGHBOR_QUERY_PADDING_M = 12;

export interface Endpoint {
  laneId: string;
  isStart: boolean;
  x: number;
  y: number;
}

export interface LocalFrame {
  sx: number;
  sy: number;
  ex: number;
  ey: number;
  ux: number;
  uy: number;
}

export interface LaneGeometry {
  start: GeoPoint;
  end: GeoPoint;
  centerline: GeoPoint[];
  bbox: Bounds | null;
}

export function endpointKey(x: number, y: number): string {
  return `${x.toFixed(COORD_KEY_PRECISION)},${y.toFixed(COORD_KEY_PRECISION)}`;
}

export function buildLocalFrame(start: GeoPoint, end: GeoPoint): LocalFrame | null {
  const cosLat = Math.cos((start.y * Math.PI) / 180);
  const mPerLng = METERS_PER_DEGREE * cosLat;
  const ex = (end.x - start.x) * mPerLng;
  const ey = (end.y - start.y) * METERS_PER_DEGREE;
  const len = Math.hypot(ex, ey);
  if (len < 1e-3) return null;
  return { sx: 0, sy: 0, ex, ey, ux: ex / len, uy: ey / len };
}

function metersToLngDegrees(meters: number, latDeg: number): number {
  const cosLat = Math.max(0.01, Math.abs(Math.cos((latDeg * Math.PI) / 180)));
  return meters / (METERS_PER_DEGREE * cosLat);
}

export function paddedLaneBBoxFromBBox(bbox: Bounds, refLat: number, paddingM: number): Bounds {
  const dx = metersToLngDegrees(paddingM, refLat);
  const dy = paddingM / METERS_PER_DEGREE;
  return {
    minX: bbox.minX - dx,
    minY: bbox.minY - dy,
    maxX: bbox.maxX + dx,
    maxY: bbox.maxY + dy,
  };
}

const laneGeometryCache = new WeakMap<LaneEntity['centralCurve'], LaneGeometry>();

export function geometryForLane(lane: LaneEntity): LaneGeometry | null {
  const cached = laneGeometryCache.get(lane.centralCurve);
  if (cached) return cached;
  const centerline = curvePoints(lane.centralCurve);
  const start = centerline[0] ?? null;
  const end = centerline[centerline.length - 1] ?? null;
  if (!start || !end) return null;
  const geometry: LaneGeometry = {
    start,
    end,
    centerline,
    bbox: boundsOfPoints(centerline),
  };
  laneGeometryCache.set(lane.centralCurve, geometry);
  return geometry;
}
