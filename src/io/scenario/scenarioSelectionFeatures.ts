import type { Projection } from '@/io/proto/projection';
import type { ScenarioDoc } from '@/types/scenario';
import { worldToLngLat, type LngLat } from './scenarioProjection';

/** Selection snapshot consumed by [[buildScenarioSelectionFeatures]]. */
export interface ScenarioSelectionInput {
  selectedKind: 'obstacle' | 'trafficLight' | 'ego' | null;
  selectedObstacleUid: string | null;
  selectedTrafficLightUid: string | null;
}

const EMPTY_FC: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

function projectPoint(proj: Projection, p: { x: number; y: number }): LngLat | null {
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return null;
  try {
    const [lng, lat] = worldToLngLat(proj, p);
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null;
    return [lng, lat];
  } catch {
    return null;
  }
}

function pointFeature(
  coord: LngLat,
  role: 'selectionRing' | 'selectionPoint',
  extra: Record<string, unknown> = {},
): GeoJSON.Feature {
  return {
    type: 'Feature',
    properties: { ...extra, role },
    geometry: { type: 'Point', coordinates: coord },
  };
}

/**
 * Highlight overlay features for the current scenario selection:
 *   - trafficLight: cyan ring at the signal location
 *   - ego: cyan route line + rings on start / waypoints / end
 *   - obstacle: none (handled by MapLibre feature-state in useScenarioLayer)
 *
 * Pure and NaN-safe: missing entities or non-finite coordinates emit nothing.
 */
export function buildScenarioSelectionFeatures(
  proj: Projection,
  doc: ScenarioDoc | null,
  selection: ScenarioSelectionInput,
): GeoJSON.FeatureCollection {
  if (!doc) return EMPTY_FC;

  if (selection.selectedKind === 'trafficLight') {
    const uid = selection.selectedTrafficLightUid;
    const tl = uid ? doc.trafficLights.find((t) => t.uid === uid) : undefined;
    if (!tl) return EMPTY_FC;
    const coord = projectPoint(proj, tl.location);
    if (!coord) return EMPTY_FC;
    return {
      type: 'FeatureCollection',
      features: [pointFeature(coord, 'selectionRing', { uid: tl.uid })],
    };
  }

  if (selection.selectedKind === 'ego') {
    const start = doc.ego.start ? projectPoint(proj, doc.ego.start) : null;
    const end = doc.ego.end ? projectPoint(proj, doc.ego.end) : null;
    const waypoints: LngLat[] = [];
    for (const w of doc.ego.waypoints) {
      const coord = projectPoint(proj, w);
      if (coord) waypoints.push(coord);
    }

    const features: GeoJSON.Feature[] = [];
    const path: LngLat[] = [];
    if (start) path.push(start);
    path.push(...waypoints);
    if (end) path.push(end);
    if (path.length >= 2) {
      features.push({
        type: 'Feature',
        properties: { role: 'selectionLine' },
        geometry: { type: 'LineString', coordinates: path },
      });
    }
    for (const coord of [start, ...waypoints, end]) {
      if (coord) features.push(pointFeature(coord, 'selectionPoint'));
    }
    return { type: 'FeatureCollection', features };
  }

  return EMPTY_FC;
}
