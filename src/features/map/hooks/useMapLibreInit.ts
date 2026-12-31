import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { readMapCenter, readMapZoom, useSettingsStore } from '@/stores/settingsStore';
import { t } from '@/i18n';
import { useSceneToolStore } from '@/stores/sceneToolStore';
import { DARK_STYLE } from './mapLibreInit/assets';
import { applyBasemap } from './mapLibreInit/basemap';
import { addEditorLayers } from './mapLibreInit/layers';
import { applySceneViewCamera } from './mapLibreInit/sceneViewCamera';

interface E2EWindow extends Window {
  __amsE2E?: { map?: maplibregl.Map };
}

export function useMapLibreInit(containerRef: React.RefObject<HTMLDivElement | null>) {
  const mapRef = useRef<maplibregl.Map | null>(null);
  const mapLoadedRef = useRef(false);
  const basemap = useSettingsStore((s) => s.basemap);
  const basemapOpacity = useSettingsStore((s) => s.basemapOpacity);
  const view3D = useSceneToolStore((s) => s.view3D);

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
      // 地图重挂载时若 3D 仍开启，直接落到俯仰视角而不是先平面再动画。
      applySceneViewCamera(map, useSceneToolStore.getState().view3D, { animate: false });
      // Dockview can finish laying out after MapLibre initialises; make sure
      // the canvas backing store matches the final panel size.
      map.resize();
      canvas.dataset.mapReady = 'true';
    };

    map.on('load', onLoad);
    if (map.loaded()) onLoad();

    // MapLibre 6's built-in `trackResize` (default true) already observes the
    // container, throttles resize to 50ms, and calls resize() + redraw()
    // together. Do NOT add another ResizeObserver here: an unthrottled
    // map.resize() clears the canvas backing store without scheduling a
    // redraw, which makes dragging the panel divider flicker blank until
    // MapLibre's next throttled redraw.
    mapRef.current = map;
    return () => {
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

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoadedRef.current) return;
    applySceneViewCamera(map, view3D);
  }, [view3D]);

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
