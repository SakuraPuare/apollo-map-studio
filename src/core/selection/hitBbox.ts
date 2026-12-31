import type * as maplibregl from 'maplibre-gl';
import { HIT_BBOX_PADDING_PX } from '@/config/mapConstants';

/**
 * Expand a screen-space point into a square query bounding box for
 * `map.queryRenderedFeatures`.
 */
export function makeHitBbox(
  point: maplibregl.PointLike,
  pad: number = HIT_BBOX_PADDING_PX,
): [maplibregl.PointLike, maplibregl.PointLike] {
  const p = point as maplibregl.Point;
  return [
    [p.x - pad, p.y - pad],
    [p.x + pad, p.y + pad],
  ];
}
