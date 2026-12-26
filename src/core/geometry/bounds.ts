import RBush from 'rbush';
import type { Curve } from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import type { LngLat } from './interpolate';

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface BoundsNode extends Bounds {
  id: string;
}

/** Mutable single-pass bounds accumulator that ignores non-finite points. */
export class BoundsAccumulator {
  private minX = Infinity;
  private minY = Infinity;
  private maxX = -Infinity;
  private maxY = -Infinity;

  addPoint(point: { x: number; y: number }): void {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
    if (point.x < this.minX) this.minX = point.x;
    if (point.y < this.minY) this.minY = point.y;
    if (point.x > this.maxX) this.maxX = point.x;
    if (point.y > this.maxY) this.maxY = point.y;
  }

  addPoints(points: readonly { x: number; y: number }[]): void {
    for (const point of points) this.addPoint(point);
  }

  addCoords(coords: readonly LngLat[]): void {
    for (const coord of coords) this.addPoint({ x: coord[0], y: coord[1] });
  }

  addCurve(curve: Curve | undefined): void {
    for (const segment of curve?.segments ?? []) {
      for (const point of segment.lineSegment.points) this.addPoint(point);
    }
  }

  result(): Bounds | null {
    if (!Number.isFinite(this.minX)) return null;
    return { minX: this.minX, minY: this.minY, maxX: this.maxX, maxY: this.maxY };
  }
}

export function boundsOfPoints(points: readonly GeoPoint[]): Bounds | null {
  const accumulator = new BoundsAccumulator();
  accumulator.addPoints(points);
  return accumulator.result();
}

/** Extend an existing `[minX, minY, maxX, maxY]` tuple with a coordinate list. */
export function extendBoundsTuple(
  coords: readonly (readonly number[])[],
  bounds: [number, number, number, number],
): [number, number, number, number] {
  let [minX, minY, maxX, maxY] = bounds;
  for (const coord of coords) {
    const x = coord[0]!;
    const y = coord[1]!;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return [minX, minY, maxX, maxY];
}

/** Tuple form used by hit-testing (`Infinity` sentinels when empty). */
export function boundsTupleOfCoords(coords: readonly LngLat[]): [number, number, number, number] {
  return extendBoundsTuple(coords, [Infinity, Infinity, -Infinity, -Infinity]);
}

export function boundsOverlap(a: Bounds, b: Bounds): boolean {
  return a.minX <= b.maxX && a.maxX >= b.minX && a.minY <= b.maxY && a.maxY >= b.minY;
}

/** Minimal RBush wrapper for precomputed bounds nodes. */
export class BBoxIndex<T extends BoundsNode = BoundsNode> {
  private readonly tree = new RBush<T>();
  private readonly nodes = new Map<string, T>();

  build(items: Iterable<T>): void {
    this.tree.clear();
    this.nodes.clear();
    const bulk: T[] = [];
    for (const item of items) {
      this.nodes.set(item.id, item);
      bulk.push(item);
    }
    if (bulk.length > 0) this.tree.load(bulk);
  }

  set(item: T): void {
    const existing = this.nodes.get(item.id);
    if (existing) this.tree.remove(existing);
    this.nodes.set(item.id, item);
    this.tree.insert(item);
  }

  remove(id: string): void {
    const existing = this.nodes.get(id);
    if (!existing) return;
    this.tree.remove(existing);
    this.nodes.delete(id);
  }

  queryBBox(bbox: Bounds): T[] {
    return this.tree.search(bbox);
  }
}
