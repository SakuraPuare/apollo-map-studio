import { useEffect } from 'react';
import * as maplibregl from 'maplibre-gl';
import {
  boundsCenter,
  boundsForEntity,
  isTinyBounds,
  type EntityBounds,
} from '@/core/geometry/entityBounds';
import type { MapEntity } from '@/types/entities';
import { useMapStore } from '@/store/mapStore';
import { useUIStore } from '@/store/uiStore';
import { t } from '@/i18n';

const FOCUS_PADDING = 120;
const FOCUS_DURATION_MS = 550;
export const FOCUS_MAX_ZOOM = 22;
export const TINY_FOCUS_ZOOM = 22;

/** Cap zoom-in at 22 (MapLibre default max) or the map's own lower max. */
export function focusMaxZoomForMap(map: maplibregl.Map): number {
  const mapMax = typeof map.getMaxZoom === 'function' ? map.getMaxZoom() : FOCUS_MAX_ZOOM;
  return Number.isFinite(mapMax) ? Math.min(FOCUS_MAX_ZOOM, mapMax) : FOCUS_MAX_ZOOM;
}

export function boundsForEntities(entities: Iterable<MapEntity>): EntityBounds | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let found = false;

  for (const entity of entities) {
    const bounds = boundsForEntity(entity);
    if (!bounds) continue;
    found = true;
    if (bounds.minX < minX) minX = bounds.minX;
    if (bounds.minY < minY) minY = bounds.minY;
    if (bounds.maxX > maxX) maxX = bounds.maxX;
    if (bounds.maxY > maxY) maxY = bounds.maxY;
  }

  return found ? { minX, minY, maxX, maxY } : null;
}

export function useFocusEntity(
  mapRef: React.RefObject<maplibregl.Map | null>,
  mapLoadedRef: React.RefObject<boolean>,
) {
  const request = useUIStore((s) => s.focusEntityRequest);
  const clearFocusEntityRequest = useUIStore((s) => s.clearFocusEntityRequest);
  const fitRequest = useUIStore((s) => s.fitMapContentRequest);
  const clearFitMapContentRequest = useUIStore((s) => s.clearFitMapContentRequest);
  const entities = useMapStore((s) => s.entities);

  // One-shot focus requests drive the imperative MapLibre camera; this effect
  // synchronizes with the map handle, it does not mirror props into state.
  /* eslint-disable react-you-might-not-need-an-effect/no-event-handler -- imperative MapLibre camera command */
  useEffect(() => {
    if (!request) return;
    const map = mapRef.current;
    if (!map || !mapLoadedRef.current) return;

    const entity = entities.get(request.entityId);
    const bounds = entity ? boundsForEntity(entity) : null;
    if (!bounds) {
      clearFocusEntityRequest(request.requestId);
      return;
    }

    const maxZoom = focusMaxZoomForMap(map);

    if (isTinyBounds(bounds)) {
      // Imperative MapLibre camera command — drives the map handle, not a
      // parent callback. The rule's heuristic misreads ref-method calls.
      // react-doctor-disable-next-line react-doctor/no-pass-data-to-parent
      map.easeTo({
        center: boundsCenter(bounds),
        zoom: Math.max(map.getZoom(), Math.min(TINY_FOCUS_ZOOM, maxZoom)),
        duration: FOCUS_DURATION_MS,
      });
    } else {
      // react-doctor-disable-next-line react-doctor/no-pass-data-to-parent
      map.fitBounds(
        new maplibregl.LngLatBounds([bounds.minX, bounds.minY], [bounds.maxX, bounds.maxY]),
        {
          padding: FOCUS_PADDING,
          duration: FOCUS_DURATION_MS,
          maxZoom,
        },
      );
    }

    clearFocusEntityRequest(request.requestId);
  }, [clearFocusEntityRequest, entities, mapLoadedRef, mapRef, request]);
  /* eslint-enable react-you-might-not-need-an-effect/no-event-handler */

  /* eslint-disable react-you-might-not-need-an-effect/no-event-handler -- imperative MapLibre fitBounds command */
  useEffect(() => {
    if (!fitRequest) return;
    const map = mapRef.current;
    if (!map || !mapLoadedRef.current) return;

    const bounds = boundsForEntities(entities.values());
    if (!bounds) {
      useUIStore
        .getState()
        .showStatusNotice(t('layout.status.notice.nothingToFit'), { tone: 'warn' });
    } else {
      // react-doctor-disable-next-line react-doctor/no-pass-data-to-parent
      map.fitBounds(
        new maplibregl.LngLatBounds([bounds.minX, bounds.minY], [bounds.maxX, bounds.maxY]),
        {
          padding: FOCUS_PADDING,
          duration: FOCUS_DURATION_MS,
          maxZoom: focusMaxZoomForMap(map),
        },
      );
    }

    clearFitMapContentRequest(fitRequest.requestId);
  }, [clearFitMapContentRequest, entities, fitRequest, mapLoadedRef, mapRef]);
  /* eslint-enable react-you-might-not-need-an-effect/no-event-handler */
}
