import type * as maplibregl from 'maplibre-gl';
import type { GeoJSONFeatureId, GeoJSONSourceDiff } from 'maplibre-gl';

export function featureId(feature: GeoJSON.Feature): GeoJSONFeatureId | null {
  if (typeof feature.id === 'string' || typeof feature.id === 'number') return feature.id;
  const promoted = feature.properties?.featureId;
  if (typeof promoted === 'string' || typeof promoted === 'number') return promoted;
  return null;
}

export function withPromotedFeatureId(feature: GeoJSON.Feature): GeoJSON.Feature {
  const id = featureId(feature);
  if (id == null || feature.properties?.featureId === id) return feature;
  return { ...feature, properties: { ...feature.properties, featureId: id } };
}

export function bucketNeedsPromotedFeatureIds(features: GeoJSON.Feature[]): boolean {
  for (const feature of features) {
    const id = featureId(feature);
    if (id != null && feature.properties?.featureId !== id) return true;
  }
  return false;
}

export function setColdSourceData(
  src: maplibregl.GeoJSONSource,
  features: GeoJSON.Feature[],
): Promise<unknown> | maplibregl.GeoJSONSource {
  return src.setData({ type: 'FeatureCollection', features: features.map(withPromotedFeatureId) });
}

export function updateColdSourceChunk(
  src: maplibregl.GeoJSONSource,
  diff: GeoJSONSourceDiff,
): Promise<unknown> | maplibregl.GeoJSONSource {
  return src.updateData(diff);
}
