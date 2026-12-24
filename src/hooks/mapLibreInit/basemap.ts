import type * as maplibregl from 'maplibre-gl';
import { BASEMAP_PRESETS, type BasemapId, type BasemapPresetConfig } from '@/config/mapConstants';

export const BASEMAP_LAYER_ID = 'basemap-osm';
export const BASEMAP_SOURCE_ID = 'basemap-osm-source';

const FIRST_EDITOR_LAYER_ID = 'grid-line';
const MAX_OVERLAY_SLOTS = 4;
const appliedBasemap = new WeakMap<maplibregl.Map, { basemap: BasemapId; opacity: number }>();

interface BasemapRasterLayerSpec {
  layerId: string;
  sourceId: string;
  tiles: string;
  attribution: string;
  maxzoom: number;
  scheme?: 'xyz' | 'tms';
  paint?: BasemapPresetConfig['paint'];
}

function overlayLayerId(index: number): string {
  return `basemap-overlay-${index}`;
}

function overlaySourceId(index: number): string {
  return `basemap-overlay-${index}-source`;
}

function rasterLayerSpecs(preset: BasemapPresetConfig): BasemapRasterLayerSpec[] {
  if (!preset.tiles) return [];
  const specs: BasemapRasterLayerSpec[] = [
    {
      layerId: BASEMAP_LAYER_ID,
      sourceId: BASEMAP_SOURCE_ID,
      tiles: preset.tiles,
      attribution: preset.attribution,
      maxzoom: preset.maxzoom,
      scheme: preset.scheme,
      paint: preset.paint,
    },
  ];
  for (let index = 0; index < (preset.overlays?.length ?? 0); index++) {
    const overlay = preset.overlays![index]!;
    specs.push({
      layerId: overlayLayerId(index),
      sourceId: overlaySourceId(index),
      tiles: overlay.tiles,
      attribution: overlay.attribution ?? '',
      maxzoom: overlay.maxzoom ?? preset.maxzoom,
      scheme: overlay.scheme,
      paint: overlay.paint,
    });
  }
  return specs;
}

function removeExistingBasemap(map: maplibregl.Map): void {
  for (let index = MAX_OVERLAY_SLOTS - 1; index >= 0; index--) {
    if (map.getLayer(overlayLayerId(index))) map.removeLayer(overlayLayerId(index));
  }
  if (map.getLayer(BASEMAP_LAYER_ID)) map.removeLayer(BASEMAP_LAYER_ID);
  for (let index = 0; index < MAX_OVERLAY_SLOTS; index++) {
    if (map.getSource(overlaySourceId(index))) map.removeSource(overlaySourceId(index));
  }
  if (map.getSource(BASEMAP_SOURCE_ID)) map.removeSource(BASEMAP_SOURCE_ID);
}

function layerPaint(spec: BasemapRasterLayerSpec, opacity: number) {
  return { ...(spec.paint ?? {}), 'raster-opacity': opacity };
}

/**
 * Install/swap/remove the raster basemap selected in settings. Supports
 * multi-layer presets (satellite + road/label overlays) and live opacity
 * updates without recreating sources. Switching presets removes the old
 * layers/sources first so the change is immediate.
 */
export function applyBasemap(map: maplibregl.Map, basemap: BasemapId, opacityPercent = 100): void {
  const opacity = Number.isFinite(opacityPercent)
    ? Math.min(1, Math.max(0, opacityPercent / 100))
    : 1;
  const applied = appliedBasemap.get(map);
  const specs = rasterLayerSpecs(BASEMAP_PRESETS[basemap]);
  const hasExpectedLayers = specs.every((spec) => Boolean(map.getLayer(spec.layerId)));
  if (applied?.basemap === basemap && hasExpectedLayers) {
    if (applied.opacity !== opacity) {
      for (const spec of specs) {
        map.setPaintProperty(spec.layerId, 'raster-opacity', opacity);
      }
      appliedBasemap.set(map, { basemap, opacity });
    }
    return;
  }

  removeExistingBasemap(map);
  for (const spec of specs) {
    map.addSource(spec.sourceId, {
      type: 'raster',
      tiles: [spec.tiles],
      tileSize: 256,
      maxzoom: spec.maxzoom,
      ...(spec.attribution ? { attribution: spec.attribution } : {}),
      ...(spec.scheme ? { scheme: spec.scheme } : {}),
    });
    map.addLayer(
      {
        id: spec.layerId,
        type: 'raster',
        source: spec.sourceId,
        paint: layerPaint(spec, opacity),
      },
      map.getLayer(FIRST_EDITOR_LAYER_ID) ? FIRST_EDITOR_LAYER_ID : undefined,
    );
  }
  appliedBasemap.set(map, { basemap, opacity });
}
