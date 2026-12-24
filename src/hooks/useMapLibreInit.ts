import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { readMapCenter, readMapZoom, useSettingsStore } from '@/store/settingsStore';
import { t } from '@/i18n';
import { DARK_STYLE } from './mapLibreInit/assets';
import { applyBasemap } from './mapLibreInit/basemap';
import { addEditorLayers } from './mapLibreInit/layers';

export function useMapLibreInit(containerRef: React.RefObject<HTMLDivElement | null>) {
  const mapRef = useRef<maplibregl.Map | null>(null);
  const mapLoadedRef = useRef(false);
  const basemap = useSettingsStore((s) => s.basemap);
  const basemapOpacity = useSettingsStore((s) => s.basemapOpacity);

  useEffect(() => {
    if (!containerRef.current) return;

    maplibregl.setWorkerUrl(maplibreWorkerUrl);
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: DARK_STYLE,
      center: readMapCenter(),
      zoom: readMapZoom(),
      doubleClickZoom: false,
    });
    const canvas = map.getCanvas();
    canvas.dataset.testid = 'maplibre-canvas';
    canvas.dataset.mapReady = 'false';
    canvas.ariaLabel = t('layout.mapCanvas.maplibreAria');

    const onLoad = () => {
      if (mapLoadedRef.current) return;
      addEditorLayers(map);
      applyBasemap(
        map,
        useSettingsStore.getState().basemap,
        useSettingsStore.getState().basemapOpacity,
      );
      mapLoadedRef.current = true;
      canvas.dataset.mapReady = 'true';
    };

    map.on('load', onLoad);
    if (map.loaded()) onLoad();

    mapRef.current = map;
    return () => {
      map.off('load', onLoad);
      map.remove();
      mapRef.current = null;
      mapLoadedRef.current = false;
    };
  }, [containerRef]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoadedRef.current) return;
    applyBasemap(map, basemap, basemapOpacity);
  }, [basemap, basemapOpacity]);

  const laneArrowSpacing = useSettingsStore((s) => s.laneArrowSpacing);
  const laneArrowSize = useSettingsStore((s) => s.laneArrowSize);
  const laneArrowOpacity = useSettingsStore((s) => s.laneArrowOpacity);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoadedRef.current) return;
    map.setLayoutProperty('cold-lane-arrows', 'symbol-spacing', laneArrowSpacing);
    map.setLayoutProperty('cold-lane-arrows', 'icon-size', laneArrowSize / 20);
    map.setPaintProperty('cold-lane-arrows', 'icon-opacity', laneArrowOpacity);
  }, [laneArrowOpacity, laneArrowSize, laneArrowSpacing]);

  return { mapRef, mapLoadedRef };
}
