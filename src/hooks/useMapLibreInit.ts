import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { readMapCenter, readMapZoom, useSettingsStore } from '@/store/settingsStore';
import { t } from '@/i18n';
import { DARK_STYLE } from './mapLibreInit/assets';
import { applyBasemap } from './mapLibreInit/basemap';
import { addEditorLayers } from './mapLibreInit/layers';

interface E2EWindow extends Window {
  __amsE2E?: { map?: maplibregl.Map };
}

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

    // E2E harness hook: only present when tests install window.__amsE2E.
    // Lets Playwright convert map coordinates to screen pixels without
    // importing MapLibre internals into the test process.
    const e2eWindow: E2EWindow | null = typeof window === 'undefined' ? null : window;
    if (e2eWindow?.__amsE2E) e2eWindow.__amsE2E.map = map;

    const onLoad = () => {
      if (mapLoadedRef.current) return;
      addEditorLayers(map);
      applyBasemap(
        map,
        useSettingsStore.getState().basemap,
        useSettingsStore.getState().basemapOpacity,
      );
      mapLoadedRef.current = true;
      // Dockview can finish laying out after MapLibre initialises; make sure
      // the canvas backing store matches the final panel size.
      map.resize();
      canvas.dataset.mapReady = 'true';
    };

    map.on('load', onLoad);
    if (map.loaded()) onLoad();

    // Panel drags / lazy layout changes resize the container without firing a
    // MapLibre window resize event. Keep the backing store in sync so the map
    // never stays at the 1x1 / pre-layout size.
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      resizeObserver = new ResizeObserver(() => {
        map.resize();
      });
      resizeObserver.observe(containerRef.current);
    }

    mapRef.current = map;
    return () => {
      resizeObserver?.disconnect();
      if (e2eWindow?.__amsE2E?.map === map) delete e2eWindow.__amsE2E.map;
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
