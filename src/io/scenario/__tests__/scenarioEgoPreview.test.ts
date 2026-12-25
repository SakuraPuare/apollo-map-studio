import { describe, it, expect } from 'vitest';
import { makeProjection, utmProjString } from '@/io/proto/projection';
import type { ScenarioEgo } from '@/types/scenario';
import { worldToLngLat } from '../scenarioProjection';
import { buildScenarioEgoPreviewFeatures } from '../scenarioEgoPreview';

const proj = makeProjection(utmProjString(50, 'N'));

function makeEgo(): ScenarioEgo {
  return {
    start: { x: 423200, y: 4438700, h: 0 },
    end: { x: 423400, y: 4438900 },
    waypoints: [
      { x: 423260, y: 4438760 },
      { x: 423320, y: 4438820 },
    ],
  };
}

describe('buildScenarioEgoPreviewFeatures', () => {
  it('emits a route LineString in start → waypoints → end order', () => {
    const ego = makeEgo();
    const fc = buildScenarioEgoPreviewFeatures(proj, ego, null);
    const route = fc.features.find((f) => f.properties?.role === 'egoPreviewRoute');
    expect(route).toBeDefined();
    expect(route!.geometry.type).toBe('LineString');
    const coords = (route!.geometry as GeoJSON.LineString).coordinates;
    expect(coords).toHaveLength(4);
    expect(coords[0]).toEqual(worldToLngLat(proj, ego.start!));
    expect(coords[1]).toEqual(worldToLngLat(proj, ego.waypoints[0]!));
    expect(coords[2]).toEqual(worldToLngLat(proj, ego.waypoints[1]!));
    expect(coords[3]).toEqual(worldToLngLat(proj, ego.end!));
  });

  it('converts world meters to lng/lat (coords differ from world coordinates)', () => {
    const ego = makeEgo();
    const fc = buildScenarioEgoPreviewFeatures(proj, ego, null);
    const route = fc.features.find((f) => f.properties?.role === 'egoPreviewRoute');
    const coords = (route!.geometry as GeoJSON.LineString).coordinates;
    expect(coords[0]).not.toEqual([ego.start!.x, ego.start!.y]);
    expect(coords[0]![0]).toBeCloseTo(worldToLngLat(proj, ego.start!)[0], 9);
    expect(coords[0]![1]).toBeCloseTo(worldToLngLat(proj, ego.start!)[1], 9);
  });

  it('emits point features with roles and waypoint indices', () => {
    const fc = buildScenarioEgoPreviewFeatures(proj, makeEgo(), null);
    const points = fc.features.filter((f) => f.geometry.type === 'Point');
    expect(points.map((p) => p.properties?.role)).toEqual([
      'egoStart',
      'egoWaypoint',
      'egoWaypoint',
      'egoEnd',
    ]);
    expect(points[0]!.properties?.index).toBeUndefined();
    expect(points[1]!.properties?.index).toBe(0);
    expect(points[2]!.properties?.index).toBe(1);
    expect(points[3]!.properties?.index).toBeUndefined();
  });

  it('marks active false on all points when nothing is dragged', () => {
    const fc = buildScenarioEgoPreviewFeatures(proj, makeEgo(), null);
    const points = fc.features.filter((f) => f.geometry.type === 'Point');
    expect(points.every((p) => p.properties?.active === false)).toBe(true);
  });

  it('marks only the dragged start as active', () => {
    const fc = buildScenarioEgoPreviewFeatures(proj, makeEgo(), { kind: 'start' });
    const active = fc.features.filter((f) => f.properties?.active === true);
    expect(active).toHaveLength(1);
    expect(active[0]!.properties?.role).toBe('egoStart');
  });

  it('marks only the dragged end as active', () => {
    const fc = buildScenarioEgoPreviewFeatures(proj, makeEgo(), { kind: 'end' });
    const active = fc.features.filter((f) => f.properties?.active === true);
    expect(active).toHaveLength(1);
    expect(active[0]!.properties?.role).toBe('egoEnd');
  });

  it('marks only the matching waypoint index as active', () => {
    const fc = buildScenarioEgoPreviewFeatures(proj, makeEgo(), { kind: 'waypoint', index: 1 });
    const active = fc.features.filter((f) => f.properties?.active === true);
    expect(active).toHaveLength(1);
    expect(active[0]!.properties?.role).toBe('egoWaypoint');
    expect(active[0]!.properties?.index).toBe(1);
  });

  it('emits no route or points before start/end are set', () => {
    const fc = buildScenarioEgoPreviewFeatures(proj, { waypoints: [] }, null);
    expect(fc.features).toEqual([]);
  });

  it('does not mutate the ego input', () => {
    const ego = makeEgo();
    const snapshot = JSON.stringify(ego);
    buildScenarioEgoPreviewFeatures(proj, ego, { kind: 'waypoint', index: 0 });
    expect(JSON.stringify(ego)).toBe(snapshot);
  });

  it('dedupes consecutive route coords when waypoints include start/end nodes', () => {
    const ego = makeEgo();
    ego.waypoints = [{ ...ego.start! }, { x: 423300, y: 4438800 }, { ...ego.end! }];
    const fc = buildScenarioEgoPreviewFeatures(proj, ego, null);
    const route = fc.features.find((f) => f.properties?.role === 'egoPreviewRoute');
    const coords = (route!.geometry as GeoJSON.LineString).coordinates;
    expect(coords).toHaveLength(3);
    expect(coords[0]).toEqual(worldToLngLat(proj, ego.start!));
    expect(coords[1]).toEqual(worldToLngLat(proj, ego.waypoints[1]!));
    expect(coords[2]).toEqual(worldToLngLat(proj, ego.end!));
  });
});
