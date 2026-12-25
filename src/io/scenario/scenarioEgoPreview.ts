import type { Projection } from '@/io/proto/projection';
import type { ScenarioEgo } from '@/types/scenario';
import type { EgoDragTarget } from '@/core/geometry/scenarioEgoDrag';
import { worldToLngLat } from './scenarioProjection';

function isActive(active: EgoDragTarget | null, role: string, index?: number): boolean {
  if (!active) return false;
  if (active.kind === 'start') return role === 'egoStart';
  if (active.kind === 'end') return role === 'egoEnd';
  return role === 'egoWaypoint' && active.index === index;
}

/**
 * GeoJSON features for the live ego drag preview: route line + start/end/waypoint points.
 *
 * Pure and side-effect free: never mutates `ego`. `active` flags the point being
 * dragged so the layer can render it larger/highlighted.
 */
export function buildScenarioEgoPreviewFeatures(
  proj: Projection,
  ego: ScenarioEgo,
  active: EgoDragTarget | null,
): GeoJSON.FeatureCollection {
  const startCoord = ego.start ? worldToLngLat(proj, ego.start) : null;
  const waypointCoords = ego.waypoints.map((w) => worldToLngLat(proj, w));
  const endCoord = ego.end ? worldToLngLat(proj, ego.end) : null;
  const nodeCoords: [number, number][] = [
    ...(startCoord ? [startCoord] : []),
    ...waypointCoords,
    ...(endCoord ? [endCoord] : []),
  ];
  const routeCoords: [number, number][] = [];
  for (const coord of nodeCoords) {
    const prev = routeCoords[routeCoords.length - 1];
    if (prev && Math.hypot(prev[0] - coord[0], prev[1] - coord[1]) <= 1e-8) continue;
    routeCoords.push(coord);
  }

  const features: GeoJSON.Feature[] = [];
  if (routeCoords.length >= 2) {
    features.push({
      type: 'Feature',
      properties: { role: 'egoPreviewRoute' },
      geometry: { type: 'LineString', coordinates: routeCoords },
    });
  }

  const pushPoint = (
    coord: [number, number],
    role: 'egoStart' | 'egoEnd' | 'egoWaypoint',
    index?: number,
  ) => {
    const properties: Record<string, unknown> = {
      role,
      ...(role === 'egoWaypoint' ? { index } : {}),
      active: isActive(active, role, index),
    };
    features.push({
      type: 'Feature',
      properties,
      geometry: { type: 'Point', coordinates: coord },
    });
  };

  if (startCoord) pushPoint(startCoord, 'egoStart');
  waypointCoords.forEach((coord, i) => pushPoint(coord, 'egoWaypoint', i));
  if (endCoord) pushPoint(endCoord, 'egoEnd');

  return { type: 'FeatureCollection', features };
}
