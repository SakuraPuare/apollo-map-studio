import { describe, it, expect } from 'vitest';
import { makeProjection, utmProjString } from '@/io/proto/projection';
import { makeBlankScenario, makeTrafficLight } from '../factory';
import { worldToLngLat } from '../scenarioProjection';
import {
  buildScenarioSelectionFeatures,
  type ScenarioSelectionInput,
} from '../scenarioSelectionFeatures';

const proj = makeProjection(utmProjString(50, 'N'));

function baseDoc() {
  const doc = makeBlankScenario('classic', { mapDir: 'm' });
  doc.ego.start = { x: 423200, y: 4438700 };
  doc.ego.end = { x: 423300, y: 4438800 };
  doc.ego.waypoints = [{ x: 423250, y: 4438720 }];
  return doc;
}

const none: ScenarioSelectionInput = {
  selectedKind: null,
  selectedObstacleUid: null,
  selectedTrafficLightUid: null,
};

describe('buildScenarioSelectionFeatures', () => {
  it('emits a ring point at the selected traffic light', () => {
    const doc = baseDoc();
    const tl = makeTrafficLight({ x: 423260, y: 4438760 }, '900');
    doc.trafficLights.push(tl);

    const fc = buildScenarioSelectionFeatures(proj, doc, {
      ...none,
      selectedKind: 'trafficLight',
      selectedTrafficLightUid: tl.uid,
    });

    expect(fc.features).toHaveLength(1);
    const f = fc.features[0]!;
    expect(f.properties?.role).toBe('selectionRing');
    expect(f.geometry).toEqual({
      type: 'Point',
      coordinates: worldToLngLat(proj, tl.location),
    });
  });

  it('emits ego route line plus start/waypoint/end rings', () => {
    const doc = baseDoc();
    const fc = buildScenarioSelectionFeatures(proj, doc, {
      ...none,
      selectedKind: 'ego',
    });

    const line = fc.features.find((f) => f.properties?.role === 'selectionLine');
    expect(line?.geometry.type).toBe('LineString');
    expect((line!.geometry as GeoJSON.LineString).coordinates).toEqual([
      worldToLngLat(proj, doc.ego.start!),
      worldToLngLat(proj, doc.ego.waypoints[0]!),
      worldToLngLat(proj, doc.ego.end!),
    ]);

    const rings = fc.features.filter((f) => f.properties?.role === 'selectionPoint');
    expect(rings).toHaveLength(3);
    expect(rings.map((r) => (r.geometry as GeoJSON.Point).coordinates)).toEqual([
      worldToLngLat(proj, doc.ego.start!),
      worldToLngLat(proj, doc.ego.waypoints[0]!),
      worldToLngLat(proj, doc.ego.end!),
    ]);
  });

  it('emits nothing for obstacle selection, no selection, or no document', () => {
    const doc = baseDoc();
    expect(
      buildScenarioSelectionFeatures(proj, doc, {
        ...none,
        selectedKind: 'obstacle',
        selectedObstacleUid: 'ob-1',
      }).features,
    ).toHaveLength(0);
    expect(buildScenarioSelectionFeatures(proj, doc, none).features).toHaveLength(0);
    expect(buildScenarioSelectionFeatures(proj, null, none).features).toHaveLength(0);
  });

  it('is safe for missing traffic light entities', () => {
    const doc = baseDoc();
    expect(
      buildScenarioSelectionFeatures(proj, doc, {
        ...none,
        selectedKind: 'trafficLight',
        selectedTrafficLightUid: 'missing',
      }).features,
    ).toHaveLength(0);
    expect(
      buildScenarioSelectionFeatures(proj, doc, {
        ...none,
        selectedKind: 'trafficLight',
        selectedTrafficLightUid: null,
      }).features,
    ).toHaveLength(0);
  });

  it('skips non-finite coordinates instead of emitting NaN geometry', () => {
    const doc = baseDoc();
    doc.ego.waypoints = [
      { x: Number.NaN, y: 4438720 },
      { x: 423280, y: 4438740 },
    ];

    const fc = buildScenarioSelectionFeatures(proj, doc, { ...none, selectedKind: 'ego' });
    const line = fc.features.find((f) => f.properties?.role === 'selectionLine')!;
    const coords = (line.geometry as GeoJSON.LineString).coordinates as number[][];
    expect(coords).toHaveLength(3); // start + valid waypoint + end
    expect(coords.every((c) => Number.isFinite(c[0]) && Number.isFinite(c[1]))).toBe(true);

    const rings = fc.features.filter((f) => f.properties?.role === 'selectionPoint');
    expect(rings).toHaveLength(3);
    for (const ring of rings) {
      const c = (ring.geometry as GeoJSON.Point).coordinates as number[];
      expect(Number.isFinite(c[0]) && Number.isFinite(c[1])).toBe(true);
    }

    const badDoc = baseDoc();
    const badTl = makeTrafficLight({ x: Number.NaN, y: 4438760 }, 'bad');
    badDoc.trafficLights.push(badTl);
    expect(
      buildScenarioSelectionFeatures(proj, badDoc, {
        ...none,
        selectedKind: 'trafficLight',
        selectedTrafficLightUid: badTl.uid,
      }).features,
    ).toHaveLength(0);
  });
});
