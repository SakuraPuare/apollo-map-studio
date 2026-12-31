import type * as maplibregl from 'maplibre-gl';
import type { GeoJSONFeatureId, GeoJSONSourceDiff } from 'maplibre-gl';

export function featureId(feature: GeoJSON.Feature): GeoJSONFeatureId | null {
  return typeof feature.id === 'string' || typeof feature.id === 'number' ? feature.id : null;
}

/**
 * Cold line layers exclude `noStroke` LineStrings; lane base edges exist only
 * as stitch/decoration input and are never painted. Dropping them at the
 * MapLibre boundary cuts the GeoJSON payload by roughly a quarter.
 */
export function isColdRenderableFeature(feature: GeoJSON.Feature): boolean {
  return !(feature.geometry.type === 'LineString' && feature.properties?.noStroke === true);
}

export function setColdSourceData(
  src: maplibregl.GeoJSONSource,
  features: GeoJSON.Feature[],
): Promise<unknown> | maplibregl.GeoJSONSource {
  return src.setData({ type: 'FeatureCollection', features });
}

export function updateColdSource(
  src: maplibregl.GeoJSONSource,
  diff: GeoJSONSourceDiff,
): Promise<unknown> | maplibregl.GeoJSONSource {
  return src.updateData(diff);
}
