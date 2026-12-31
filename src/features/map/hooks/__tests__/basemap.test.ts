import { describe, expect, it, vi } from 'vitest';
import { applyBasemap, BASEMAP_LAYER_ID, BASEMAP_SOURCE_ID } from '../mapLibreInit/basemap';
import { BASEMAP_PRESETS } from '@/config/mapConstants';

function makeMap() {
  const layers = new Map<string, unknown>();
  const sources = new Map<string, unknown>();
  const map = {
    getLayer: vi.fn((id: string) => (id === 'grid-line' ? { id } : layers.get(id))),
    getSource: vi.fn((id: string) => sources.get(id)),
    addLayer: vi.fn((layer: { id: string }, _before?: string) => {
      layers.set(layer.id, layer);
    }),
    addSource: vi.fn((id: string, source: unknown) => {
      sources.set(id, source);
    }),
    removeLayer: vi.fn((id: string) => {
      layers.delete(id);
    }),
    removeSource: vi.fn((id: string) => {
      sources.delete(id);
    }),
    setPaintProperty: vi.fn(),
  };
  return { map, layers, sources };
}

describe('applyBasemap presets', () => {
  it('adds OSM, then swaps to AMap and removes the previous layer/source immediately', () => {
    const { map, layers, sources } = makeMap();
    applyBasemap(map as never, 'osm');
    expect(sources.get(BASEMAP_SOURCE_ID)).toMatchObject({
      tiles: [BASEMAP_PRESETS.osm.tiles],
      attribution: BASEMAP_PRESETS.osm.attribution,
    });
    expect(layers.has(BASEMAP_LAYER_ID)).toBe(true);

    applyBasemap(map as never, 'amap');
    expect(map.removeLayer).toHaveBeenCalledWith(BASEMAP_LAYER_ID);
    expect(map.removeSource).toHaveBeenCalledWith(BASEMAP_SOURCE_ID);
    expect(sources.get(BASEMAP_SOURCE_ID)).toMatchObject({
      tiles: [BASEMAP_PRESETS.amap.tiles],
      attribution: BASEMAP_PRESETS.amap.attribution,
    });
    expect(layers.has(BASEMAP_LAYER_ID)).toBe(true);
  });

  it('configures Tencent with TMS scheme and marks GCJ-02 presets', () => {
    const { map, sources } = makeMap();
    applyBasemap(map as never, 'tencent');
    expect(sources.get(BASEMAP_SOURCE_ID)).toMatchObject({
      scheme: 'tms',
      attribution: BASEMAP_PRESETS.tencent.attribution,
    });
    expect(BASEMAP_PRESETS.tencent.datum).toBe('gcj02');
    expect(BASEMAP_PRESETS.amap.datum).toBe('gcj02');
    expect(BASEMAP_PRESETS['carto-light'].datum).toBe('wgs84');
    expect(BASEMAP_PRESETS['esri-satellite'].datum).toBe('wgs84');
  });

  it('stacks satellite imagery with road and label overlay layers for hybrid', () => {
    const { map, layers, sources } = makeMap();
    applyBasemap(map as never, 'esri-hybrid');
    expect(sources.get(BASEMAP_SOURCE_ID)).toMatchObject({
      tiles: [BASEMAP_PRESETS['esri-hybrid'].tiles],
    });
    expect(sources.get('basemap-overlay-0-source')).toMatchObject({
      tiles: [BASEMAP_PRESETS['esri-hybrid'].overlays![0]!.tiles],
    });
    expect(sources.get('basemap-overlay-1-source')).toMatchObject({
      tiles: [BASEMAP_PRESETS['esri-hybrid'].overlays![1]!.tiles],
    });
    expect(layers.has('basemap-overlay-0')).toBe(true);
    expect(layers.has('basemap-overlay-1')).toBe(true);
    expect(map.addLayer.mock.calls.map((call) => call[1])).toEqual([
      'grid-line',
      'grid-line',
      'grid-line',
    ]);
  });

  it('updates basemap opacity in place without recreating sources', () => {
    const { map } = makeMap();
    applyBasemap(map as never, 'osm', 100);
    applyBasemap(map as never, 'osm', 55);
    expect(map.addSource).toHaveBeenCalledTimes(1);
    expect(map.addLayer).toHaveBeenCalledTimes(1);
    expect(map.setPaintProperty).toHaveBeenCalledWith(BASEMAP_LAYER_ID, 'raster-opacity', 0.55);
  });

  it('is idempotent for the same selection and clears to blank', () => {
    const { map, layers, sources } = makeMap();
    applyBasemap(map as never, 'carto-dark');
    applyBasemap(map as never, 'carto-dark');
    expect(map.addSource).toHaveBeenCalledTimes(1);
    expect(map.addLayer).toHaveBeenCalledTimes(1);

    applyBasemap(map as never, 'blank');
    expect(layers.has(BASEMAP_LAYER_ID)).toBe(false);
    expect(sources.has(BASEMAP_SOURCE_ID)).toBe(false);
  });
});
