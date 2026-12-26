import type { LngLat } from '@/core/geometry/interpolate';
import { pointsToCoords } from '@/core/geometry/primitives';
import { polygonGeometry } from '@/core/geometry/polygonGeometry';
import type { ApolloPolygon } from '@/types/apollo';

export function polygonToCoords(polygon: ApolloPolygon): LngLat[] {
  return pointsToCoords(polygon.points);
}

export function centroid(coords: LngLat[]): LngLat {
  const n = coords.length;
  if (n === 0) return [0, 0];
  if (n < 3) {
    return [coords.reduce((s, c) => s + c[0], 0) / n, coords.reduce((s, c) => s + c[1], 0) / n];
  }
  const ox = coords[0]![0];
  const oy = coords[0]![1];
  let area2 = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < n; i++) {
    const x0 = coords[i]![0] - ox;
    const y0 = coords[i]![1] - oy;
    const next = coords[(i + 1) % n]!;
    const x1 = next[0] - ox;
    const y1 = next[1] - oy;
    const cross = x0 * y1 - x1 * y0;
    area2 += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  if (Math.abs(area2) < 1e-18) {
    return [coords.reduce((s, c) => s + c[0], 0) / n, coords.reduce((s, c) => s + c[1], 0) / n];
  }
  const factor = 1 / (3 * area2);
  return [cx * factor + ox, cy * factor + oy];
}

export function lineMid(coords: LngLat[]): LngLat {
  if (coords.length === 0) return [0, 0];
  if (coords.length <= 2) {
    const a = coords[0]!;
    const b = coords[coords.length - 1]!;
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  }
  return coords[Math.floor(coords.length / 2)]!;
}

export function featureId(props: Record<string, unknown>): string | undefined {
  const id = props.id;
  if (typeof id !== 'string') return undefined;
  const role = typeof props.role === 'string' ? props.role : 'shape';
  const noStroke = props.noStroke === true ? ':noStroke' : '';
  const side = typeof props.boundarySide === 'string' ? `:${props.boundarySide}` : '';
  const direction = typeof props.laneDirection === 'string' ? `:${props.laneDirection}` : '';
  const stopLineIndex = typeof props.stopLineIndex === 'number' ? `:${props.stopLineIndex}` : '';
  const positionIndex = typeof props.positionIndex === 'number' ? `:${props.positionIndex}` : '';
  const roadSectionIndex =
    typeof props.roadSectionIndex === 'number' ? `:${props.roadSectionIndex}` : '';
  const roadEdgeIndex = typeof props.roadEdgeIndex === 'number' ? `:${props.roadEdgeIndex}` : '';
  return `${id}:${role}${noStroke}${side}${direction}${stopLineIndex}${positionIndex}${roadSectionIndex}${roadEdgeIndex}`;
}

export function mkLine(coords: LngLat[], props: Record<string, unknown>): GeoJSON.Feature {
  return {
    type: 'Feature',
    id: featureId(props),
    properties: props,
    geometry: { type: 'LineString', coordinates: coords },
  };
}

export function mkPolygon(coords: LngLat[], props: Record<string, unknown>): GeoJSON.Feature {
  return {
    type: 'Feature',
    id: featureId(props),
    properties: props,
    geometry: polygonGeometry(coords),
  };
}

export function mkPolygonGeometry(
  geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon,
  props: Record<string, unknown>,
): GeoJSON.Feature {
  return {
    type: 'Feature',
    id: featureId(props),
    properties: props,
    geometry,
  };
}

export function mkPoint(coord: LngLat, props: Record<string, unknown>): GeoJSON.Feature {
  return {
    type: 'Feature',
    id: featureId(props),
    properties: props,
    geometry: { type: 'Point', coordinates: coord },
  };
}
