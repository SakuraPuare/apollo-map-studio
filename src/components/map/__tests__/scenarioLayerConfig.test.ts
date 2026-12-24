import { describe, expect, it } from 'vitest';
import { SCENARIO_LAYERS, SCENARIO_SOURCE } from '../scenarioLayerConfig';

type ScenarioLayer = (typeof SCENARIO_LAYERS)[number]['layer'];

const layers = SCENARIO_LAYERS.map((spec) => spec.layer);
const sources = Object.values(SCENARIO_SOURCE) as string[];

function findLayer(id: string): ScenarioLayer {
  const layer = layers.find((candidate) => candidate.id === id);
  if (!layer) throw new Error(`missing layer ${id}`);
  return layer;
}

function collectUndefined(value: unknown, path = 'root'): string[] {
  if (value === undefined) return [path];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectUndefined(item, `${path}[${index}]`));
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, entry]) =>
      collectUndefined(entry, `${path}.${key}`),
    );
  }
  return [];
}

describe('scenario layer configuration', () => {
  it('wires every layer to a known scenario source with unique ids', () => {
    const ids = layers.map((layer) => layer.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const spec of SCENARIO_LAYERS) {
      expect(sources).toContain(spec.source);
      expect('source' in spec.layer ? spec.layer.source : undefined).toBe(spec.source);
    }
    expect(SCENARIO_SOURCE.perception).toBe('scenario-perception');
  });

  it('places perception layers below obstacle boxes', () => {
    const obstacleFillIndex = layers.findIndex((layer) => layer.id === 'scenario-obstacle-fill');
    const expected = [
      ['scenario-perception-fov-fill', 'fill', 'fov'],
      ['scenario-perception-fov-outline', 'line', 'fov'],
      ['scenario-perception-range-ring', 'line', 'rangeRing'],
    ] as const;
    for (const [id, type, role] of expected) {
      const index = layers.findIndex((layer) => layer.id === id);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(obstacleFillIndex);
      const layer = findLayer(id);
      expect(layer.type).toBe(type);
      expect('source' in layer ? layer.source : undefined).toBe(SCENARIO_SOURCE.perception);
      expect('filter' in layer ? layer.filter : undefined).toEqual(['==', ['get', 'role'], role]);
    }
  });

  it('styles virtual and undetected actors in obstacle fill/outline', () => {
    const fill = findLayer('scenario-obstacle-fill');
    if (fill.type !== 'fill') throw new Error('expected fill layer');
    expect(fill.paint?.['fill-opacity']).toEqual([
      'case',
      ['boolean', ['feature-state', 'selected'], false],
      0.55,
      ['==', ['get', 'detected'], false],
      0.08,
      ['==', ['get', 'virtual'], true],
      0.38,
      0.3,
    ]);

    const outline = findLayer('scenario-obstacle-outline');
    if (outline.type !== 'line') throw new Error('expected line layer');
    expect(outline.paint?.['line-opacity']).toEqual([
      'case',
      ['==', ['get', 'detected'], false],
      0.35,
      1,
    ]);
  });

  it('hides labels for undetected actors and tints virtual labels cyan', () => {
    const label = findLayer('scenario-obstacle-label');
    if (label.type !== 'symbol') throw new Error('expected symbol layer');
    expect(label.filter).toEqual(['!=', ['get', 'detected'], false]);
    expect(label.paint?.['text-color']).toEqual([
      'case',
      ['==', ['get', 'virtual'], true],
      '#67e8f9',
      '#e5e7eb',
    ]);
  });

  it('dims undetected traffic lights', () => {
    const trafficLight = findLayer('scenario-traffic-light');
    if (trafficLight.type !== 'circle') throw new Error('expected circle layer');
    expect(trafficLight.paint?.['circle-opacity']).toEqual([
      'case',
      ['==', ['get', 'detected'], false],
      0.25,
      1,
    ]);
  });

  it('keeps every layer paint/layout/filter expression fully defined', () => {
    for (const layer of layers) {
      if ('paint' in layer) expect(collectUndefined(layer.paint)).toEqual([]);
      if ('layout' in layer) expect(collectUndefined(layer.layout)).toEqual([]);
      if ('filter' in layer) expect(collectUndefined(layer.filter)).toEqual([]);
    }
  });
});
