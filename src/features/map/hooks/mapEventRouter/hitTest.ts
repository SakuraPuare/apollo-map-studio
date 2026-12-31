import type * as maplibregl from 'maplibre-gl';
import type { LngLat } from '@/core/geometry/interpolate';
import type { SpatialWorkerBridge } from '@/core/workers/spatialBridge';
import { useSettingsStore } from '@/stores/settingsStore';
import { isEntityTypeInteractive, useUIStore } from '@/stores/uiStore';

export type HitFilter = (entityType: string) => boolean;

export function toLngLat(e: maplibregl.MapMouseEvent): LngLat {
  return [e.lngLat.lng, e.lngLat.lat];
}

export function hitBbox(point: maplibregl.PointLike): [maplibregl.PointLike, maplibregl.PointLike] {
  const p = point as maplibregl.Point;
  const pad = useSettingsStore.getState().hitBboxPadding;
  return [
    [p.x - pad, p.y - pad],
    [p.x + pad, p.y + pad],
  ];
}

export function pixelToRadius(map: maplibregl.Map, px: number): number {
  const zoom = map.getZoom();
  return (px * 360) / (512 * Math.pow(2, zoom));
}

export function workerHitTestCandidates(
  map: maplibregl.Map,
  bridge: SpatialWorkerBridge | null,
  e: maplibregl.MapMouseEvent,
  filter?: HitFilter,
): Promise<string[]> {
  if (!bridge) return Promise.resolve([]);
  const pt = toLngLat(e);
  return bridge
    .send({
      type: 'HIT_TEST',
      point: pt,
      radius: pixelToRadius(map, useSettingsStore.getState().hitTestRadius),
    })
    .then((result) => {
      if (result.type !== 'HIT_RESULT' || result.hits.length === 0) return [];
      const layerStates = useUIStore.getState().layerStates;
      const ids: string[] = [];
      for (const hit of result.hits) {
        if (!isEntityTypeInteractive(layerStates, hit.entityType)) continue;
        if (filter && !filter(hit.entityType)) continue;
        if (!ids.includes(hit.id)) ids.push(hit.id);
      }
      return ids;
    })
    .catch(() => []);
}

export function workerHitTest(
  map: maplibregl.Map,
  bridge: SpatialWorkerBridge | null,
  e: maplibregl.MapMouseEvent,
  filter?: HitFilter,
): Promise<string | null> {
  return workerHitTestCandidates(map, bridge, e, filter).then((ids) => ids[0] ?? null);
}
