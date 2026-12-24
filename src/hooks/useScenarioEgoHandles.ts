import { useEffect } from 'react';
import type * as maplibregl from 'maplibre-gl';
import { makeProjection, type Projection } from '@/io/proto/projection';
import { lngLatToWorld } from '@/io/scenario/scenarioProjection';
import {
  draggedEgoPoint,
  egoDragTargetFromFeature,
  egoPointForTarget,
  replaceEgoPoint,
  type EgoDragTarget,
} from '@/core/geometry/scenarioEgoDrag';
import { buildScenarioEgoPreviewFeatures } from '@/io/scenario/scenarioEgoPreview';
import {
  EMPTY_FC,
  SCENARIO_EGO_PREVIEW_LAYERS,
  SCENARIO_EGO_PREVIEW_SOURCE,
  SCENARIO_SELECTABLE_LAYERS,
} from '@/components/map/scenarioLayerConfig';
import { useScenarioStore } from '@/store/scenarioStore';
import { useSceneToolStore } from '@/store/sceneToolStore';
import { useUIStore } from '@/store/uiStore';
import { isTaskEditingBlocked } from '@/lib/editable-guard';
import { setInteractionCursor } from './useCursorManager';
import { setScenarioHandleDragActive } from './scenarioHandleDragState';
import type { WorldPoint } from '@/types/scenario';

const EGO_POINTS_LAYER = SCENARIO_SELECTABLE_LAYERS.egoPoints;
const DRAG_CLICK_THRESHOLD_PX = 3;
const CLICK_SUPPRESS_MS = 400;

interface EgoDrag {
  target: EgoDragTarget;
  /** World position captured at mousedown; the preview is offset from this. */
  original: WorldPoint;
  grabOffset: { x: number; y: number };
  start: { x: number; y: number };
  moved: boolean;
  dragPanWasEnabled: boolean;
  /** Local preview position — the store is only written once on mouseup. */
  position: WorldPoint;
}

function canManipulate(): boolean {
  if (isTaskEditingBlocked()) return false;
  if (useUIStore.getState().appMode !== 'scene') return false;
  if (useSceneToolStore.getState().tool !== 'select') return false;
  const store = useScenarioStore.getState();
  return Boolean(store.current && store.projString);
}

function eventWorld(
  e: maplibregl.MapMouseEvent,
): { proj: Projection; x: number; y: number } | null {
  const projString = useScenarioStore.getState().projString;
  if (!projString) return null;
  try {
    const proj = makeProjection(projString);
    const { x, y } = lngLatToWorld(proj, e.lngLat.lng, e.lngLat.lat);
    return { proj, x, y };
  } catch {
    return null;
  }
}

function setSourceData(map: maplibregl.Map, sourceId: string, data: GeoJSON.FeatureCollection) {
  const src = map.getSource(sourceId) as maplibregl.GeoJSONSource | undefined;
  src?.setData(data);
}

function ensurePreviewLayers(map: maplibregl.Map) {
  if (!map.getSource(SCENARIO_EGO_PREVIEW_SOURCE)) {
    map.addSource(SCENARIO_EGO_PREVIEW_SOURCE, { type: 'geojson', data: EMPTY_FC });
  }
  for (const layer of SCENARIO_EGO_PREVIEW_LAYERS) {
    if (!map.getLayer(layer.id)) map.addLayer(layer);
  }
}

/** Traffic lights sit above ego points in the selectable priority order. */
function hasTrafficLightHit(map: maplibregl.Map, point: maplibregl.PointLike): boolean {
  const layerId = SCENARIO_SELECTABLE_LAYERS.trafficLight;
  if (!map.getLayer(layerId)) return false;
  return map.queryRenderedFeatures(point, { layers: [layerId] }).length > 0;
}

function startEgoDrag(map: maplibregl.Map, e: maplibregl.MapLayerMouseEvent): EgoDrag | null {
  if (e.originalEvent.button !== 0 || !canManipulate()) return null;
  if (hasTrafficLightHit(map, e.point)) return null;
  const props = e.features?.[0]?.properties;
  const target = egoDragTargetFromFeature(props?.role, props?.index);
  if (!target) return null;
  const doc = useScenarioStore.getState().current?.doc;
  const original = doc ? egoPointForTarget(doc.ego, target) : null;
  const pointer = original ? eventWorld(e) : null;
  if (!original || !pointer) return null;
  e.preventDefault();
  return {
    target,
    original,
    grabOffset: { x: pointer.x - original.x, y: pointer.y - original.y },
    start: { x: e.point.x, y: e.point.y },
    moved: false,
    dragPanWasEnabled: map.dragPan.isEnabled(),
    position: original,
  };
}

/**
 * Apply one mousemove to the local preview only (no store mutation); returns
 * 'end' when the drag target vanished.
 */
function updateEgoDrag(
  map: maplibregl.Map,
  drag: EgoDrag,
  e: maplibregl.MapMouseEvent,
): 'ok' | 'end' {
  const pointer = eventWorld(e);
  if (!pointer) return 'ok';
  if (Math.hypot(e.point.x - drag.start.x, e.point.y - drag.start.y) > DRAG_CLICK_THRESHOLD_PX) {
    drag.moved = true;
  }
  const doc = useScenarioStore.getState().current?.doc;
  if (!doc || !egoPointForTarget(doc.ego, drag.target)) return 'end';
  drag.position = draggedEgoPoint(drag.original, drag.grabOffset, pointer);
  const previewEgo = replaceEgoPoint(doc.ego, drag.target, drag.position);
  setSourceData(
    map,
    SCENARIO_EGO_PREVIEW_SOURCE,
    buildScenarioEgoPreviewFeatures(pointer.proj, previewEgo, drag.target),
  );
  return 'ok';
}

/** Commit the final local position to the store once (mouseup only). */
function commitEgoDrag(drag: EgoDrag): boolean {
  const store = useScenarioStore.getState();
  const doc = store.current?.doc;
  if (!doc || !egoPointForTarget(doc.ego, drag.target)) return false;
  const { target, position } = drag;
  // Select before the edit: zundo snapshots on every set, so a trailing
  // selectEgo() would leave a selection-only entry on top of the move and
  // make the first undo a no-op for the document.
  store.selectEgo();
  if (target.kind === 'waypoint') {
    store.updateEgoWaypoint(target.index, position);
  } else {
    store.setEgoPoint(target.kind, position);
  }
  return true;
}

function createHoverHandlers(map: maplibregl.Map, isDragging: () => boolean) {
  return {
    onEnter: () => {
      if (canManipulate()) setInteractionCursor(map, 'grab');
    },
    onLeave: () => {
      if (!isDragging()) setInteractionCursor(map, null);
    },
  };
}

function createClickSuppressor(state: { suppressClickUntil: number }) {
  return (ev: MouseEvent) => {
    if (Date.now() > state.suppressClickUntil) return;
    state.suppressClickUntil = 0;
    ev.stopPropagation();
    ev.preventDefault();
  };
}

function installEgoInteractions(map: maplibregl.Map): () => void {
  let drag: EgoDrag | null = null;
  const clickState = { suppressClickUntil: 0 };

  const finishDrag = (commit: boolean) => {
    setScenarioHandleDragActive(false);
    if (!drag) return;
    const current = drag;
    drag = null;
    const committed = commit && current.moved && commitEgoDrag(current);
    if (committed) clickState.suppressClickUntil = Date.now() + CLICK_SUPPRESS_MS;
    setSourceData(map, SCENARIO_EGO_PREVIEW_SOURCE, EMPTY_FC);
    if (current.dragPanWasEnabled) map.dragPan.enable();
    setInteractionCursor(map, null);
  };

  const onMouseDown = (e: maplibregl.MapLayerMouseEvent) => {
    if (drag) return;
    const next = startEgoDrag(map, e);
    if (!next) return;
    drag = next;
    setScenarioHandleDragActive(true);
    if (next.dragPanWasEnabled) map.dragPan.disable();
    setInteractionCursor(map, 'grabbing');
  };
  const onMouseMove = (e: maplibregl.MapMouseEvent) => {
    if (!drag) return;
    if (updateEgoDrag(map, drag, e) === 'end') finishDrag(false);
  };
  const onMouseUp = () => finishDrag(true);
  const onKeyDown = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') finishDrag(false);
  };
  const hover = createHoverHandlers(map, () => drag !== null);
  const onClickCapture = createClickSuppressor(clickState);

  map.on('mousedown', EGO_POINTS_LAYER, onMouseDown);
  map.on('mousemove', onMouseMove);
  map.on('mouseenter', EGO_POINTS_LAYER, hover.onEnter);
  map.on('mouseleave', EGO_POINTS_LAYER, hover.onLeave);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('click', onClickCapture, true);

  return () => {
    finishDrag(false);
    setScenarioHandleDragActive(false);
    setSourceData(map, SCENARIO_EGO_PREVIEW_SOURCE, EMPTY_FC);
    map.off('mousedown', EGO_POINTS_LAYER, onMouseDown);
    map.off('mousemove', onMouseMove);
    map.off('mouseenter', EGO_POINTS_LAYER, hover.onEnter);
    map.off('mouseleave', EGO_POINTS_LAYER, hover.onLeave);
    window.removeEventListener('mouseup', onMouseUp);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('click', onClickCapture, true);
  };
}

/**
 * Scene-mode direct drag editing for ego start/end/waypoints. The existing ego
 * point circles are the drag targets; dragging renders a live preview overlay
 * and commits the final position to the store once on mouseup (Escape cancels
 * without writing), matching obstacle handle semantics.
 */
export function useScenarioEgoHandles(
  mapRef: React.RefObject<maplibregl.Map | null>,
  mapLoadedRef: React.RefObject<boolean>,
) {
  const appMode = useUIStore((s) => s.appMode);
  const tool = useSceneToolStore((s) => s.tool);
  const active = appMode === 'scene' && tool === 'select';

  useEgoPreviewLayers(mapRef, mapLoadedRef, active);
  useEgoInteractions(mapRef, active);
}

function useEgoPreviewLayers(
  mapRef: React.RefObject<maplibregl.Map | null>,
  mapLoadedRef: React.RefObject<boolean>,
  active: boolean,
) {
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !active) return;
    const apply = () => {
      if (!mapLoadedRef.current) return;
      ensurePreviewLayers(map);
    };
    apply();
    if (!mapLoadedRef.current) {
      map.once('load', apply);
      return () => {
        map.off('load', apply);
        setSourceData(map, SCENARIO_EGO_PREVIEW_SOURCE, EMPTY_FC);
      };
    }
    return () => {
      setSourceData(map, SCENARIO_EGO_PREVIEW_SOURCE, EMPTY_FC);
    };
  }, [mapRef, mapLoadedRef, active]);
}

function useEgoInteractions(mapRef: React.RefObject<maplibregl.Map | null>, active: boolean) {
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !active) return;
    return installEgoInteractions(map);
  }, [mapRef, active]);
}
