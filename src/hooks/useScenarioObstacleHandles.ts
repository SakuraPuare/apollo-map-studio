import { useEffect, useMemo } from 'react';
import type * as maplibregl from 'maplibre-gl';
import { makeProjection, type Projection } from '@/io/proto/projection';
import { lngLatToWorld } from '@/io/scenario/scenarioProjection';
import {
  buildScenarioObstacleHandleFeatures,
  buildScenarioObstaclePreviewFeatures,
} from '@/io/scenario/scenarioFeatures';
import {
  SCENARIO_HANDLE_SOURCE,
  SCENARIO_HANDLE_LAYERS,
  SCENARIO_PREVIEW_SOURCE,
  SCENARIO_PREVIEW_LAYERS,
  EMPTY_FC,
} from '@/components/map/scenarioLayerConfig';
import { useScenarioStore } from '@/store/scenarioStore';
import { useSceneToolStore } from '@/store/sceneToolStore';
import { useUIStore } from '@/store/uiStore';
import { isTaskEditingBlocked } from '@/lib/editable-guard';
import {
  obstacleHeadingFromRotatePointer,
  obstaclePositionFromBodyDrag,
} from '@/core/geometry/scenarioObstacleHandles';
import { setInteractionCursor } from './useCursorManager';
import type { ScenarioDoc } from '@/types/scenario';

const HANDLE_POINTS_LAYER = 'scenario-obstacle-handle-points';
const OBSTACLE_FILL_LAYER = 'scenario-obstacle-fill';
const DRAG_CLICK_THRESHOLD_PX = 3;
const CLICK_SUPPRESS_MS = 400;

interface ObstaclePose {
  x: number;
  y: number;
  h: number;
}

interface ObstacleDragBase {
  uid: string;
  start: { x: number; y: number };
  moved: boolean;
  dragPanWasEnabled: boolean;
  /** Local preview pose — the store is only written once on mouseup. */
  pose: ObstaclePose;
}

type ObstacleDrag =
  | (ObstacleDragBase & { kind: 'rotate' })
  | (ObstacleDragBase & { kind: 'move'; grabOffset: { x: number; y: number } });

function canManipulate(): boolean {
  if (isTaskEditingBlocked()) return false;
  if (useUIStore.getState().appMode !== 'scene') return false;
  if (useSceneToolStore.getState().tool !== 'select') return false;
  const store = useScenarioStore.getState();
  return Boolean(store.current && store.selectedObstacleUid && store.projString);
}

function selectedObstacle(uid: string) {
  const store = useScenarioStore.getState();
  if (store.selectedObstacleUid !== uid) return null;
  return store.current?.doc.obstacles.find((o) => o.uid === uid) ?? null;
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

function buildHandleFeaturesForState(
  appMode: string,
  tool: string,
  doc: ScenarioDoc | null,
  projString: string | null,
  selectedUid: string | null,
): GeoJSON.FeatureCollection {
  if (appMode !== 'scene' || tool !== 'select' || !doc || !projString || !selectedUid) {
    return EMPTY_FC;
  }
  const obstacle = doc.obstacles.find((o) => o.uid === selectedUid);
  if (!obstacle) return EMPTY_FC;
  try {
    return buildScenarioObstacleHandleFeatures(makeProjection(projString), obstacle);
  } catch {
    return EMPTY_FC;
  }
}

/** Current handle features straight from the stores (used when restoring after a drag). */
function currentHandleFeatures(): GeoJSON.FeatureCollection {
  const store = useScenarioStore.getState();
  return buildHandleFeaturesForState(
    useUIStore.getState().appMode,
    useSceneToolStore.getState().tool,
    store.current?.doc ?? null,
    store.projString,
    store.selectedObstacleUid,
  );
}

function ensureHandleLayers(map: maplibregl.Map) {
  if (!map.getSource(SCENARIO_HANDLE_SOURCE)) {
    map.addSource(SCENARIO_HANDLE_SOURCE, { type: 'geojson', data: EMPTY_FC });
  }
  if (!map.getSource(SCENARIO_PREVIEW_SOURCE)) {
    map.addSource(SCENARIO_PREVIEW_SOURCE, { type: 'geojson', data: EMPTY_FC });
  }
  for (const layer of SCENARIO_HANDLE_LAYERS) {
    if (!map.getLayer(layer.id)) map.addLayer(layer);
  }
  for (const layer of SCENARIO_PREVIEW_LAYERS) {
    if (!map.getLayer(layer.id)) map.addLayer(layer);
  }
}

function startRotateDrag(
  map: maplibregl.Map,
  e: maplibregl.MapLayerMouseEvent,
): ObstacleDrag | null {
  if (e.originalEvent.button !== 0 || !canManipulate()) return null;
  if (!e.features?.some((f) => f.properties?.role === 'handle')) return null;
  const uid = useScenarioStore.getState().selectedObstacleUid;
  const obstacle = uid ? selectedObstacle(uid) : null;
  if (!uid || !obstacle) return null;
  e.preventDefault();
  return {
    kind: 'rotate',
    uid,
    start: { x: e.point.x, y: e.point.y },
    moved: false,
    dragPanWasEnabled: map.dragPan.isEnabled(),
    pose: { x: obstacle.position.x, y: obstacle.position.y, h: obstacle.position.h ?? 0 },
  };
}

function startMoveDrag(map: maplibregl.Map, e: maplibregl.MapLayerMouseEvent): ObstacleDrag | null {
  if (e.originalEvent.button !== 0 || !canManipulate()) return null;
  const uid = e.features?.[0]?.properties?.uid;
  if (typeof uid !== 'string') return null;
  const obstacle = selectedObstacle(uid);
  const pointer = obstacle ? eventWorld(e) : null;
  if (!obstacle || !pointer) return null;
  e.preventDefault();
  return {
    kind: 'move',
    uid,
    grabOffset: { x: pointer.x - obstacle.position.x, y: pointer.y - obstacle.position.y },
    start: { x: e.point.x, y: e.point.y },
    moved: false,
    dragPanWasEnabled: map.dragPan.isEnabled(),
    pose: { x: obstacle.position.x, y: obstacle.position.y, h: obstacle.position.h ?? 0 },
  };
}

function beginObstacleDrag(map: maplibregl.Map, drag: ObstacleDrag) {
  if (drag.dragPanWasEnabled) map.dragPan.disable();
  setInteractionCursor(map, 'grabbing');
}

/** Commit the final local pose to the store once (mouseup only). */
function commitObstacleDrag(drag: ObstacleDrag): boolean {
  const obstacle = selectedObstacle(drag.uid);
  if (!obstacle) return false;
  const store = useScenarioStore.getState();
  if (drag.kind === 'rotate') {
    store.updateObstaclePosition(drag.uid, { ...obstacle.position, h: drag.pose.h });
  } else {
    store.updateObstaclePosition(drag.uid, {
      ...obstacle.position,
      x: drag.pose.x,
      y: drag.pose.y,
    });
  }
  return true;
}

/**
 * Apply one mousemove to the local preview only (no store mutation); returns
 * 'end' when the drag target vanished.
 */
function updateObstacleDrag(
  map: maplibregl.Map,
  drag: ObstacleDrag,
  e: maplibregl.MapMouseEvent,
): 'ok' | 'end' {
  const loc = eventWorld(e);
  if (!loc) return 'ok';
  if (Math.hypot(e.point.x - drag.start.x, e.point.y - drag.start.y) > DRAG_CLICK_THRESHOLD_PX) {
    drag.moved = true;
  }
  const obstacle = selectedObstacle(drag.uid);
  if (!obstacle) return 'end';
  let pose: ObstaclePose;
  if (drag.kind === 'rotate') {
    const h = obstacleHeadingFromRotatePointer(obstacle.position, loc);
    if (h === null) return 'ok';
    pose = { ...drag.pose, h };
  } else {
    const next = obstaclePositionFromBodyDrag(obstacle.position, drag.grabOffset, loc);
    if (!next) return 'ok';
    pose = { x: next.x, y: next.y, h: drag.pose.h };
  }
  drag.pose = pose;
  setSourceData(
    map,
    SCENARIO_PREVIEW_SOURCE,
    buildScenarioObstaclePreviewFeatures(loc.proj, obstacle, pose),
  );
  // Hide the static handle while the preview carries its own aligned handle.
  setSourceData(map, SCENARIO_HANDLE_SOURCE, EMPTY_FC);
  return 'ok';
}

function createHoverHandlers(map: maplibregl.Map, isDragging: () => boolean) {
  return {
    onHandleEnter: (e: maplibregl.MapLayerMouseEvent) => {
      const onRotateHandle = e.features?.some((f) => f.properties?.role === 'handle') === true;
      if (onRotateHandle && canManipulate()) setInteractionCursor(map, 'grab');
    },
    onHandleLeave: () => {
      if (!isDragging()) setInteractionCursor(map, null);
    },
    onBodyEnter: (e: maplibregl.MapLayerMouseEvent) => {
      if (!canManipulate()) return;
      const uid = e.features?.[0]?.properties?.uid;
      if (typeof uid === 'string' && uid === useScenarioStore.getState().selectedObstacleUid) {
        setInteractionCursor(map, 'grab');
      }
    },
    onBodyLeave: () => {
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

function installHandleInteractions(map: maplibregl.Map): () => void {
  let drag: ObstacleDrag | null = null;
  const clickState = { suppressClickUntil: 0 };

  const finishDrag = (commit: boolean) => {
    if (!drag) return;
    const current = drag;
    drag = null;
    const committed = commit && current.moved && commitObstacleDrag(current);
    if (committed) clickState.suppressClickUntil = Date.now() + CLICK_SUPPRESS_MS;
    setSourceData(map, SCENARIO_PREVIEW_SOURCE, EMPTY_FC);
    setSourceData(map, SCENARIO_HANDLE_SOURCE, currentHandleFeatures());
    if (current.dragPanWasEnabled) map.dragPan.enable();
    setInteractionCursor(map, null);
  };

  const startDrag = (next: ObstacleDrag | null) => {
    if (!next) return;
    drag = next;
    beginObstacleDrag(map, next);
  };

  const onHandleMouseDown = (e: maplibregl.MapLayerMouseEvent) => {
    startDrag(startRotateDrag(map, e));
  };
  const onBodyMouseDown = (e: maplibregl.MapLayerMouseEvent) => {
    startDrag(startMoveDrag(map, e));
  };
  const onMouseMove = (e: maplibregl.MapMouseEvent) => {
    if (!drag) return;
    if (updateObstacleDrag(map, drag, e) === 'end') finishDrag(false);
  };
  const onMouseUp = () => finishDrag(true);
  const onKeyDown = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') finishDrag(false);
  };
  const hover = createHoverHandlers(map, () => drag !== null);
  const onClickCapture = createClickSuppressor(clickState);

  map.on('mousedown', HANDLE_POINTS_LAYER, onHandleMouseDown);
  map.on('mousedown', OBSTACLE_FILL_LAYER, onBodyMouseDown);
  map.on('mousemove', onMouseMove);
  map.on('mouseenter', HANDLE_POINTS_LAYER, hover.onHandleEnter);
  map.on('mouseleave', HANDLE_POINTS_LAYER, hover.onHandleLeave);
  map.on('mouseenter', OBSTACLE_FILL_LAYER, hover.onBodyEnter);
  map.on('mouseleave', OBSTACLE_FILL_LAYER, hover.onBodyLeave);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('click', onClickCapture, true);

  return () => {
    finishDrag(false);
    map.off('mousedown', HANDLE_POINTS_LAYER, onHandleMouseDown);
    map.off('mousedown', OBSTACLE_FILL_LAYER, onBodyMouseDown);
    map.off('mousemove', onMouseMove);
    map.off('mouseenter', HANDLE_POINTS_LAYER, hover.onHandleEnter);
    map.off('mouseleave', HANDLE_POINTS_LAYER, hover.onHandleLeave);
    map.off('mouseenter', OBSTACLE_FILL_LAYER, hover.onBodyEnter);
    map.off('mouseleave', OBSTACLE_FILL_LAYER, hover.onBodyLeave);
    window.removeEventListener('mouseup', onMouseUp);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('click', onClickCapture, true);
  };
}

/**
 * Scene-mode editing handles for the selected obstacle:
 *   - rotate handle (white circle + dashed connector, same as map hot handles)
 *   - body drag to move the selected obstacle
 *
 * Only active in scene mode with the select tool. Dragging renders a live
 * preview overlay and commits the final pose to the store once on mouseup
 * (Escape cancels without writing), matching map-editing undo semantics.
 */
export function useScenarioObstacleHandles(
  mapRef: React.RefObject<maplibregl.Map | null>,
  mapLoadedRef: React.RefObject<boolean>,
) {
  const appMode = useUIStore((s) => s.appMode);
  const tool = useSceneToolStore((s) => s.tool);
  const selectedUid = useScenarioStore((s) => s.selectedObstacleUid);
  const doc = useScenarioStore((s) => s.current?.doc ?? null);
  const projString = useScenarioStore((s) => s.projString);

  const handleFeatures = useMemo<GeoJSON.FeatureCollection>(
    () => buildHandleFeaturesForState(appMode, tool, doc, projString, selectedUid),
    [appMode, tool, doc, projString, selectedUid],
  );

  useHandleRender(mapRef, mapLoadedRef, handleFeatures);
  useHandleInteractions(mapRef, appMode === 'scene' && tool === 'select');
}

function useHandleRender(
  mapRef: React.RefObject<maplibregl.Map | null>,
  mapLoadedRef: React.RefObject<boolean>,
  features: GeoJSON.FeatureCollection,
) {
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const apply = () => {
      if (!mapLoadedRef.current) return;
      ensureHandleLayers(map);
      setSourceData(map, SCENARIO_HANDLE_SOURCE, features);
    };

    apply();
    if (!mapLoadedRef.current) {
      map.once('load', apply);
      return () => {
        map.off('load', apply);
      };
    }
    return undefined;
  }, [features, mapRef, mapLoadedRef]);
}

function useHandleInteractions(mapRef: React.RefObject<maplibregl.Map | null>, active: boolean) {
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !active) return;
    return installHandleInteractions(map);
  }, [mapRef, active]);
}
