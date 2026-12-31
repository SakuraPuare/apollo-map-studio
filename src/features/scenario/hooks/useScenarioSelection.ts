import { useEffect, useMemo } from 'react';
import type * as maplibregl from 'maplibre-gl';
import { useScenarioStore } from '@/stores/scenarioStore';
import { useSceneToolStore } from '@/stores/sceneToolStore';
import { useUIStore } from '@/stores/uiStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { isTaskEditingBlocked } from '@/stores/editableGuard';
import { useSafeProjection } from './useSafeProjection';
import { buildScenarioSelectionFeatures } from '@/io/scenario/scenarioSelectionFeatures';
import {
  SCENARIO_SELECTABLE_LAYERS,
  SCENARIO_HANDLE_IGNORE_LAYERS,
  EMPTY_FC,
} from '@/features/map/components/scenarioLayerConfig';
import {
  SCENARIO_SELECTION_SOURCE,
  SCENARIO_SELECTION_LAYERS,
} from '@/features/map/components/scenarioSelectionLayerConfig';
import { hitBbox } from '../../map/hooks/mapEventRouter/hitTest';
import { installSelectionRouter, type SelectionAdapter } from '@/core/selection/selectionRouter';
import { isScenarioHandleDragActive } from './scenarioHandleDragState';
import { setInteractionCursor } from '../../map/hooks/useCursorManager';

const TRAFFIC_LIGHT_PREFIX = 'tl:';
const OBSTACLE_PREFIX = 'ob:';
const EGO_ID = 'ego';

/** Hit-test priority: traffic light → ego points → obstacle fill. */
const SELECTABLE_LAYER_PRIORITY = [
  SCENARIO_SELECTABLE_LAYERS.trafficLight,
  SCENARIO_SELECTABLE_LAYERS.egoPoints,
  SCENARIO_SELECTABLE_LAYERS.obstacleFill,
] as const;

function hitTestScenarioSelection(map: maplibregl.Map, e: maplibregl.MapMouseEvent): string | null {
  const layers = SELECTABLE_LAYER_PRIORITY.filter((id) => Boolean(map.getLayer(id)));
  if (layers.length === 0) return null;

  const hits = map.queryRenderedFeatures(hitBbox(e.point), { layers: [...layers] });
  const doc = useScenarioStore.getState().current?.doc ?? null;
  for (const layerId of layers) {
    if (layerId === SCENARIO_SELECTABLE_LAYERS.trafficLight) {
      const hit = hits.find((f) => f.layer?.id === layerId);
      const uid = hit?.properties?.uid;
      if (typeof uid === 'string' && uid.length > 0) return `${TRAFFIC_LIGHT_PREFIX}${uid}`;
      continue;
    }
    if (layerId === SCENARIO_SELECTABLE_LAYERS.egoPoints) {
      if (hits.some((f) => f.layer?.id === layerId)) return EGO_ID;
      continue;
    }
    for (const hit of hits) {
      if (hit.layer?.id !== layerId) continue;
      const uid = hit.properties?.uid;
      // Virtual flow actors are not document obstacles and cannot be selected.
      if (
        typeof uid === 'string' &&
        uid.length > 0 &&
        doc?.obstacles.some((ob) => ob.uid === uid)
      ) {
        return `${OBSTACLE_PREFIX}${uid}`;
      }
    }
  }
  return null;
}

function selectScenarioEntity(id: string): void {
  const store = useScenarioStore.getState();
  if (id === EGO_ID) {
    store.selectEgo();
    return;
  }
  if (id.startsWith(TRAFFIC_LIGHT_PREFIX)) {
    store.selectTrafficLight(id.slice(TRAFFIC_LIGHT_PREFIX.length) || null);
    return;
  }
  if (id.startsWith(OBSTACLE_PREFIX)) {
    store.selectObstacle(id.slice(OBSTACLE_PREFIX.length) || null);
  }
}

function createScenarioSelectionAdapter(map: maplibregl.Map): SelectionAdapter {
  return {
    canInteract: () =>
      useUIStore.getState().appMode === 'scene' &&
      useSceneToolStore.getState().tool === 'select' &&
      !isTaskEditingBlocked(),
    hitTest: (e) => hitTestScenarioSelection(map, e),
    select: (id) => selectScenarioEntity(id),
    clear: () => useScenarioStore.getState().clearSelection(),
    hasSelection: () => useScenarioStore.getState().selectedKind !== null,
    isBusy: () => isScenarioHandleDragActive(),
    ignoreLayers: SCENARIO_HANDLE_IGNORE_LAYERS,
  };
}

function ensureSelectionLayers(map: maplibregl.Map): void {
  if (!map.getSource(SCENARIO_SELECTION_SOURCE)) {
    map.addSource(SCENARIO_SELECTION_SOURCE, { type: 'geojson', data: EMPTY_FC });
  }
  for (const layer of SCENARIO_SELECTION_LAYERS) {
    if (!map.getLayer(layer.id)) map.addLayer(layer);
  }
}

/**
 * Scene-mode selection routing + highlight overlay.
 *
 * Click/Escape handling is delegated to the shared [[installSelectionRouter]]
 * (installed only in scene mode so map-editor drawing behavior is unchanged).
 * Traffic light and ego highlights render via the selection GeoJSON source;
 * obstacles stay on MapLibre feature-state in [[useScenarioLayer]].
 */
export function useScenarioSelection(
  mapRef: React.RefObject<maplibregl.Map | null>,
  mapLoadedRef: React.RefObject<boolean>,
) {
  const appMode = useUIStore((s) => s.appMode);
  const selectedKind = useScenarioStore((s) => s.selectedKind);
  const selectedObstacleUid = useScenarioStore((s) => s.selectedObstacleUid);
  const selectedTrafficLightUid = useScenarioStore((s) => s.selectedTrafficLightUid);
  const doc = useScenarioStore((s) => s.current?.doc ?? null);
  const projString = useScenarioStore((s) => s.projString);

  // The effect returns a cleanup that uninstalls the router and removes both layer listeners.
  // react-doctor-disable-next-line react-doctor/effect-needs-cleanup -- cleanup is returned on line 149.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || appMode !== 'scene') return undefined;
    const uninstall = installSelectionRouter(map, createScenarioSelectionAdapter(map), {
      getClickThreshold: () => useSettingsStore.getState().clickThreshold,
      getHitBboxPadding: () => useSettingsStore.getState().hitBboxPadding,
    });
    const onEnter = () => {
      if (useSceneToolStore.getState().tool === 'select') setInteractionCursor(map, 'pointer');
    };
    const onLeave = () => setInteractionCursor(map, null);
    const selectableLayers = Object.values(SCENARIO_SELECTABLE_LAYERS);
    for (const layerId of selectableLayers) {
      map.on('mouseenter', layerId, onEnter);
      map.on('mouseleave', layerId, onLeave);
    }
    return () => {
      uninstall();
      for (const layerId of selectableLayers) {
        map.off('mouseenter', layerId, onEnter);
        map.off('mouseleave', layerId, onLeave);
      }
      setInteractionCursor(map, null);
    };
  }, [mapRef, appMode]);

  const proj = useSafeProjection(projString);

  const features = useMemo<GeoJSON.FeatureCollection>(() => {
    if (!proj || !doc || !selectedKind || selectedKind === 'obstacle') return EMPTY_FC;
    try {
      return buildScenarioSelectionFeatures(proj, doc, {
        selectedKind,
        selectedObstacleUid,
        selectedTrafficLightUid,
      });
    } catch {
      return EMPTY_FC;
    }
  }, [proj, doc, selectedKind, selectedObstacleUid, selectedTrafficLightUid]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return undefined;

    const apply = () => {
      if (!mapLoadedRef.current) return;
      ensureSelectionLayers(map);
      const source = map.getSource(SCENARIO_SELECTION_SOURCE) as
        maplibregl.GeoJSONSource | undefined;
      void source?.setData(features);
    };

    apply();
    if (!mapLoadedRef.current) {
      map.once('load', apply);
      return () => {
        map.off('load', apply);
      };
    }
    return () => {
      try {
        const source = map.getSource(SCENARIO_SELECTION_SOURCE) as
          maplibregl.GeoJSONSource | undefined;
        void source?.setData(EMPTY_FC);
      } catch {
        /* map style already torn down */
      }
    };
  }, [features, mapRef, mapLoadedRef]);
}
