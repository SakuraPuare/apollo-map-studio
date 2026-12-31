import { useEffect } from 'react';
import type * as maplibregl from 'maplibre-gl';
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
} from '@/features/map/components/scenarioLayerConfig';
import { useScenarioStore } from '@/stores/scenarioStore';
import { useSceneToolStore } from '@/stores/sceneToolStore';
import { useUIStore } from '@/stores/uiStore';
import { setInteractionCursor } from '../../map/hooks/useCursorManager';
import { setScenarioHandleDragActive } from './scenarioHandleDragState';
import {
  bindScenarioWindowHandlers,
  canManipulateScenario,
  CLICK_SUPPRESS_MS,
  createClickSuppressor,
  createDragWindowCallbacks,
  createHoverLeaveHandler,
  DRAG_CLICK_THRESHOLD_PX,
  eventWorldFromStore,
  setSourceData,
} from './scenarioHandleInteraction';
import type { WorldPoint } from '@/types/scenario';

const EGO_POINTS_LAYER = SCENARIO_SELECTABLE_LAYERS.egoPoints;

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
  if (e.originalEvent.button !== 0 || !canManipulateScenario(false)) return null;
  if (hasTrafficLightHit(map, e.point)) return null;
  const props = e.features?.[0]?.properties;
  const target = egoDragTargetFromFeature(props?.role, props?.index);
  if (!target) return null;
  const doc = useScenarioStore.getState().current?.doc;
  const original = doc ? egoPointForTarget(doc.ego, target) : null;
  const pointer = original ? eventWorldFromStore(e) : null;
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
  const pointer = eventWorldFromStore(e);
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
      if (canManipulateScenario(false)) setInteractionCursor(map, 'grab');
    },
    onLeave: createHoverLeaveHandler(map, isDragging),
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
  const { onMouseUp, onKeyDown } = createDragWindowCallbacks(finishDrag);
  const hover = createHoverHandlers(map, () => drag !== null);
  const onClickCapture = createClickSuppressor(clickState);

  map.on('mousedown', EGO_POINTS_LAYER, onMouseDown);
  map.on('mousemove', onMouseMove);
  map.on('mouseenter', EGO_POINTS_LAYER, hover.onEnter);
  map.on('mouseleave', EGO_POINTS_LAYER, hover.onLeave);
  const unbindWindow = bindScenarioWindowHandlers({ onMouseUp, onKeyDown, onClickCapture });

  return () => {
    finishDrag(false);
    setScenarioHandleDragActive(false);
    setSourceData(map, SCENARIO_EGO_PREVIEW_SOURCE, EMPTY_FC);
    map.off('mousedown', EGO_POINTS_LAYER, onMouseDown);
    map.off('mousemove', onMouseMove);
    map.off('mouseenter', EGO_POINTS_LAYER, hover.onEnter);
    map.off('mouseleave', EGO_POINTS_LAYER, hover.onLeave);
    unbindWindow();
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
