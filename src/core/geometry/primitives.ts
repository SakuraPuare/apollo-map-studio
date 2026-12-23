/**
 * Shared pure 2D geometry primitives.
 *
 * Consolidates coordinate conversion, curve flattening, bounds, point-in-
 * polygon and segment/self-intersection logic used by validation, hit
 * testing, polygon normalization, entity bounds, snapping and lane topology.
 * No React / store / DOM dependencies.
 */
import RBush from 'rbush';
import type { Curve } from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import type { LngLat } from './interpolate';
import { boundsOverlap, type Bounds } from './bounds';

export * from './bounds';

const EPSILON = 1e-12;
const INDEXED_SEGMENT_THRESHOLD = 64;

// ─── Coordinate conversion ────────────────────────────────────────────────

/** GeoPoint → LngLat */
export function toLngLat(p: GeoPoint): LngLat {
  return [p.x, p.y];
}

/** LngLat → GeoPoint */
export function toGeoPoint(p: LngLat): GeoPoint {
  return { x: p[0], y: p[1] };
}

/** GeoPoint[] → LngLat[] */
export function pointsToCoords(points: readonly GeoPoint[]): LngLat[] {
  const out: LngLat[] = new Array(points.length);
  for (let i = 0; i < points.length; i++) {
    const point = points[i]!;
    out[i] = [point.x, point.y];
  }
  return out;
}

/** LngLat[] → GeoPoint[] */
export function coordsToPoints(coords: readonly LngLat[]): GeoPoint[] {
  const out: GeoPoint[] = new Array(coords.length);
  for (let i = 0; i < coords.length; i++) {
    const coord = coords[i]!;
    out[i] = { x: coord[0], y: coord[1] };
  }
  return out;
}

/** Flatten a curve for rendering (keeps consecutive duplicates). */
export function curveToCoords(curve: Curve | undefined): LngLat[] {
  const out: LngLat[] = [];
  for (const segment of curve?.segments ?? []) {
    for (const point of segment.lineSegment.points) out.push(toLngLat(point));
  }
  return out;
}

/**
 * Flatten a curve's segments into GeoPoints, dropping consecutive duplicates
 * at segment boundaries (imported Apollo curves often repeat join points).
 */
export function curvePoints(curve: Curve | undefined): GeoPoint[] {
  const out: GeoPoint[] = [];
  for (const segment of curve?.segments ?? []) {
    for (const point of segment.lineSegment.points) {
      const prev = out[out.length - 1];
      if (prev && prev.x === point.x && prev.y === point.y) continue;
      out.push(point);
    }
  }
  return out;
}

// ─── Segment / polygon predicates ─────────────────────────────────────────

export function samePoint(a: LngLat, b: LngLat): boolean {
  return a[0] === b[0] && a[1] === b[1];
}

/** 2D cross product (b - a) × (c - a). */
export function cross(a: LngLat, b: LngLat, c: LngLat): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function nearlyZero(value: number): boolean {
  return Math.abs(value) <= EPSILON;
}

function within(value: number, a: number, b: number): boolean {
  return value >= Math.min(a, b) - EPSILON && value <= Math.max(a, b) + EPSILON;
}

function onSegment(a: LngLat, b: LngLat, p: LngLat): boolean {
  return nearlyZero(cross(a, b, p)) && within(p[0], a[0], b[0]) && within(p[1], a[1], b[1]);
}

/** 严格线段相交：不含端点重合、不含端点落在另一段上。 */
export function segmentsIntersect(a1: LngLat, a2: LngLat, b1: LngLat, b2: LngLat): boolean {
  const d1 = cross(a1, a2, b1);
  const d2 = cross(a1, a2, b2);
  const d3 = cross(b1, b2, a1);
  const d4 = cross(b1, b2, a2);

  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) {
    return true;
  }
  return false;
}

/** Inclusive segment crossing test (endpoints count; collinear/parallel excluded). */
export function segmentsCross(a1: LngLat, a2: LngLat, b1: LngLat, b2: LngLat): boolean {
  const rx = a2[0] - a1[0];
  const ry = a2[1] - a1[1];
  const sx = b2[0] - b1[0];
  const sy = b2[1] - b1[1];
  const denom = rx * sy - ry * sx;
  if (Math.abs(denom) < 1e-12) return false;
  const dx = b1[0] - a1[0];
  const dy = b1[1] - a1[1];
  const t = (dx * sy - dy * sx) / denom;
  const u = (dx * ry - dy * rx) / denom;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}

/** 线段相交或接触（epsilon 容差 + 共线端点判定），用于多边形归一化。 */
export function segmentsTouchOrCross(a1: LngLat, a2: LngLat, b1: LngLat, b2: LngLat): boolean {
  const d1 = cross(a1, a2, b1);
  const d2 = cross(a1, a2, b2);
  const d3 = cross(b1, b2, a1);
  const d4 = cross(b1, b2, a2);

  if (
    ((d1 > EPSILON && d2 < -EPSILON) || (d1 < -EPSILON && d2 > EPSILON)) &&
    ((d3 > EPSILON && d4 < -EPSILON) || (d3 < -EPSILON && d4 > EPSILON))
  ) {
    return true;
  }
  return (
    onSegment(a1, a2, b1) || onSegment(a1, a2, b2) || onSegment(b1, b2, a1) || onSegment(b1, b2, a2)
  );
}

/** 点是否在多边形内（半开射线法）。 */
export function pointInPolygon(point: LngLat, polygon: readonly LngLat[]): boolean {
  if (polygon.length < 3) return false;
  const [px, py] = point;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const pi = polygon[i]!;
    const pj = polygon[j]!;
    const [xi, yi] = pi;
    const [xj, yj] = pj;
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/** 检查多边形是否自交（将 newPt 加入 points 后形成的新边是否与已有边相交） */
export function wouldSelfIntersect(points: readonly LngLat[], newPt: LngLat): boolean {
  const n = points.length;
  if (n < 2) return false;

  const edgeStart = points[n - 1]!;
  const edgeEnd = newPt;

  for (let i = 0; i < n - 2; i++) {
    if (segmentsIntersect(edgeStart, edgeEnd, points[i]!, points[i + 1]!)) {
      return true;
    }
  }
  return false;
}

/** 检查闭合多边形是否自交（闭合边 points[n-1]→points[0] 与其他边） */
export function polygonSelfIntersects(points: readonly LngLat[]): boolean {
  const n = points.length;
  if (n < 4) return false;

  for (let i = 0; i < n; i++) {
    const a1 = points[i]!;
    const a2 = points[(i + 1) % n]!;
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const b1 = points[j]!;
      const b2 = points[(j + 1) % n]!;
      if (segmentsIntersect(a1, a2, b1, b2)) {
        return true;
      }
    }
  }
  return false;
}

// ─── Indexed self-intersection / polyline intersection ─────────────────────

interface SegmentItem extends Bounds {
  index: number;
}

function segmentItem(coords: readonly LngLat[], index: number): SegmentItem | null {
  const a = coords[index]!;
  const b = coords[(index + 1) % coords.length]!;
  if (samePoint(a, b)) return null;
  return {
    minX: Math.min(a[0], b[0]),
    minY: Math.min(a[1], b[1]),
    maxX: Math.max(a[0], b[0]),
    maxY: Math.max(a[1], b[1]),
    index,
  };
}

function openSegmentItem(coords: readonly LngLat[], index: number): SegmentItem | null {
  const a = coords[index]!;
  const b = coords[index + 1]!;
  if (samePoint(a, b)) return null;
  return {
    minX: Math.min(a[0], b[0]),
    minY: Math.min(a[1], b[1]),
    maxX: Math.max(a[0], b[0]),
    maxY: Math.max(a[1], b[1]),
    index,
  };
}

function adjacentSegments(a: number, b: number, segmentCount: number): boolean {
  const diff = Math.abs(a - b);
  return diff === 1 || diff === segmentCount - 1;
}

function buildSegmentItems(coords: readonly LngLat[]): SegmentItem[] {
  const items: SegmentItem[] = [];
  for (let i = 0; i < coords.length; i++) {
    const item = segmentItem(coords, i);
    if (item) items.push(item);
  }
  return items;
}

function buildOpenSegmentItems(coords: readonly LngLat[]): SegmentItem[] {
  const items: SegmentItem[] = [];
  for (let i = 0; i < coords.length - 1; i++) {
    const item = openSegmentItem(coords, i);
    if (item) items.push(item);
  }
  return items;
}

function nonAdjacentSegmentsTouchOrCross(
  coords: readonly LngLat[],
  a: SegmentItem,
  b: SegmentItem,
): boolean {
  if (adjacentSegments(a.index, b.index, coords.length)) return false;
  const a1 = coords[a.index]!;
  const a2 = coords[(a.index + 1) % coords.length]!;
  const b1 = coords[b.index]!;
  const b2 = coords[(b.index + 1) % coords.length]!;
  return segmentsTouchOrCross(a1, a2, b1, b2);
}

function needsPolygonNormalizationBruteForce(
  coords: readonly LngLat[],
  items: readonly SegmentItem[],
): boolean {
  for (let i = 0; i < items.length; i++) {
    const item = items[i]!;
    for (let j = i + 1; j < items.length; j++) {
      const other = items[j]!;
      if (!boundsOverlap(item, other)) continue;
      if (nonAdjacentSegmentsTouchOrCross(coords, item, other)) return true;
    }
  }
  return false;
}

function needsPolygonNormalizationIndexed(
  coords: readonly LngLat[],
  items: readonly SegmentItem[],
): boolean {
  const tree = new RBush<SegmentItem>();
  if (items.length < 4) return false;
  tree.load([...items]);

  for (const item of items) {
    for (const other of tree.search(item)) {
      if (other.index <= item.index) continue;
      if (nonAdjacentSegmentsTouchOrCross(coords, item, other)) return true;
    }
  }
  return false;
}

/** Closed ring self-touching/crossing check used before polygon clipping. */
export function polygonRingHasSelfIntersection(coords: readonly LngLat[]): boolean {
  if (coords.length < 4) return false;
  const items = buildSegmentItems(coords);
  if (items.length < 4) return false;
  if (items.length < INDEXED_SEGMENT_THRESHOLD) {
    return needsPolygonNormalizationBruteForce(coords, items);
  }
  return needsPolygonNormalizationIndexed(coords, items);
}

function nonAdjacentOpenSegmentsTouchOrCross(
  coords: readonly LngLat[],
  a: SegmentItem,
  b: SegmentItem,
): boolean {
  if (Math.abs(a.index - b.index) === 1) return false;
  const a1 = coords[a.index]!;
  const a2 = coords[a.index + 1]!;
  const b1 = coords[b.index]!;
  const b2 = coords[b.index + 1]!;
  return segmentsTouchOrCross(a1, a2, b1, b2);
}

function polylineSelfIntersectsBruteForce(
  coords: readonly LngLat[],
  items: readonly SegmentItem[],
): boolean {
  for (let i = 0; i < items.length; i++) {
    const item = items[i]!;
    for (let j = i + 1; j < items.length; j++) {
      const other = items[j]!;
      if (!boundsOverlap(item, other)) continue;
      if (nonAdjacentOpenSegmentsTouchOrCross(coords, item, other)) return true;
    }
  }
  return false;
}

function polylineSelfIntersectsIndexed(
  coords: readonly LngLat[],
  items: readonly SegmentItem[],
): boolean {
  const tree = new RBush<SegmentItem>();
  tree.load([...items]);
  for (const item of items) {
    for (const other of tree.search(item)) {
      if (other.index <= item.index) continue;
      if (nonAdjacentOpenSegmentsTouchOrCross(coords, item, other)) return true;
    }
  }
  return false;
}

export function polylineSelfIntersects(coords: readonly LngLat[]): boolean {
  if (coords.length < 4) return false;
  const items = buildOpenSegmentItems(coords);
  if (items.length < 3) return false;
  if (items.length < INDEXED_SEGMENT_THRESHOLD) {
    return polylineSelfIntersectsBruteForce(coords, items);
  }
  return polylineSelfIntersectsIndexed(coords, items);
}

function openSegmentsTouchOrCrossBetween(
  aCoords: readonly LngLat[],
  a: SegmentItem,
  bCoords: readonly LngLat[],
  b: SegmentItem,
): boolean {
  const a1 = aCoords[a.index]!;
  const a2 = aCoords[a.index + 1]!;
  const b1 = bCoords[b.index]!;
  const b2 = bCoords[b.index + 1]!;
  return segmentsTouchOrCross(a1, a2, b1, b2);
}

export function polylinesIntersect(
  aCoords: readonly LngLat[],
  bCoords: readonly LngLat[],
): boolean {
  if (aCoords.length < 2 || bCoords.length < 2) return false;
  const aItems = buildOpenSegmentItems(aCoords);
  const bItems = buildOpenSegmentItems(bCoords);
  if (aItems.length === 0 || bItems.length === 0) return false;

  const tree = new RBush<SegmentItem>();
  tree.load([...bItems]);
  for (const item of aItems) {
    for (const other of tree.search(item)) {
      if (!boundsOverlap(item, other)) continue;
      if (openSegmentsTouchOrCrossBetween(aCoords, item, bCoords, other)) return true;
    }
  }
  return false;
}
