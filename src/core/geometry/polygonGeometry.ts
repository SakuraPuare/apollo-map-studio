import * as martinez from 'martinez-polygon-clipping';
import type {
  MultiPolygon as PCMultiPolygon,
  Polygon as PCPolygon,
  Ring,
} from 'martinez-polygon-clipping';
import type { LngLat } from './interpolate';
import {
  polygonRingHasSelfIntersection,
  polylinesIntersect,
  polylineSelfIntersects,
  samePoint,
} from './primitives';

export { polylinesIntersect, polylineSelfIntersects };

function dedupeClosingPoint(coords: readonly LngLat[]): LngLat[] {
  if (coords.length < 2) return [...coords];
  const first = coords[0]!;
  const last = coords[coords.length - 1]!;
  return samePoint(first, last) ? coords.slice(0, -1) : [...coords];
}

function closeRing(coords: readonly LngLat[]): LngLat[] {
  if (coords.length === 0) return [];
  const ring = [...coords];
  const first = ring[0]!;
  const last = ring[ring.length - 1]!;
  if (!samePoint(first, last)) ring.push([first[0], first[1]]);
  return ring;
}

function toClippingPolygon(coords: readonly LngLat[]): PCPolygon {
  const ring = closeRing(coords).map(([x, y]) => [x, y] as [number, number]) as Ring;
  return ring.length >= 4 ? [ring] : [];
}

function closeClippingRing(ring: Ring): GeoJSON.Position[] | null {
  if (ring.length < 4) return null;
  const out = ring.map(([x, y]) => [x, y] as GeoJSON.Position);
  const first = out[0]!;
  const last = out[out.length - 1]!;
  const firstX = first[0]!;
  const firstY = first[1]!;
  if (firstX !== last[0] || firstY !== last[1]) out.push([firstX, firstY]);
  return out.length >= 4 ? out : null;
}

function clippingToGeoJson(result: PCMultiPolygon): GeoJSON.Polygon | GeoJSON.MultiPolygon | null {
  const coordinates: GeoJSON.Position[][][] = [];
  for (const polygon of result) {
    const rings: GeoJSON.Position[][] = [];
    for (const ring of polygon) {
      const closed = closeClippingRing(ring);
      if (closed) rings.push(closed);
    }
    if (rings.length > 0) coordinates.push(rings);
  }
  if (coordinates.length === 0) return null;
  if (coordinates.length === 1) return { type: 'Polygon', coordinates: coordinates[0]! };
  return { type: 'MultiPolygon', coordinates };
}

function normalizeSelfIntersectingPolygon(
  coords: readonly LngLat[],
): GeoJSON.Polygon | GeoJSON.MultiPolygon | null {
  return unionPolygonGeometry([coords]);
}

export function polygonGeometry(coords: readonly LngLat[]): GeoJSON.Polygon | GeoJSON.MultiPolygon {
  const openRing = dedupeClosingPoint(coords);
  const ring = closeRing(openRing);
  const fallback: GeoJSON.Polygon = { type: 'Polygon', coordinates: [ring] };
  if (ring.length < 4 || !polygonRingHasSelfIntersection(openRing)) return fallback;
  return normalizeSelfIntersectingPolygon(openRing) ?? fallback;
}

export function unionPolygonGeometry(
  rings: readonly (readonly LngLat[])[],
): GeoJSON.Polygon | GeoJSON.MultiPolygon | null {
  const polygons: PCPolygon[] = [];
  for (const ring of rings) {
    const polygon = toClippingPolygon(dedupeClosingPoint(ring));
    if (polygon.length > 0) polygons.push(polygon);
  }
  if (polygons.length === 0) return null;
  try {
    const [first, ...rest] = polygons;
    if (!first) return null;
    let result = martinez.union(first, rest[0] ?? first);
    for (let i = 1; i < rest.length; i++) {
      result = martinez.union(result, rest[i]!);
    }
    return clippingToGeoJson(result);
  } catch {
    return null;
  }
}
