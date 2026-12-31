import type * as maplibregl from 'maplibre-gl';
import { makeProjection, type Projection } from '@/io/proto/projection';
import { lngLatToWorld } from '@/io/scenario/scenarioProjection';
import { useScenarioStore } from '@/stores/scenarioStore';
import { useSceneToolStore } from '@/stores/sceneToolStore';
import { useUIStore } from '@/stores/uiStore';
import { isTaskEditingBlocked } from '@/stores/editableGuard';
import { setInteractionCursor } from '../../map/hooks/useCursorManager';

export const DRAG_CLICK_THRESHOLD_PX = 3;
export const CLICK_SUPPRESS_MS = 400;

export interface ClickSuppressState {
  suppressClickUntil: number;
}

/** Scene-mode select-tool guard shared by ego/obstacle handle interaction hooks. */
export function canManipulateScenario(requireObstacleSelection: boolean): boolean {
  if (isTaskEditingBlocked()) return false;
  if (useUIStore.getState().appMode !== 'scene') return false;
  if (useSceneToolStore.getState().tool !== 'select') return false;
  const store = useScenarioStore.getState();
  return Boolean(
    store.current && store.projString && (!requireObstacleSelection || store.selectedObstacleUid),
  );
}

export function eventWorldFromStore(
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

export function setSourceData(
  map: maplibregl.Map,
  sourceId: string,
  data: GeoJSON.FeatureCollection,
): void {
  const src = map.getSource(sourceId) as maplibregl.GeoJSONSource | undefined;
  void src?.setData(data);
}

export function createHoverLeaveHandler(
  map: maplibregl.Map,
  isDragging: () => boolean,
): () => void {
  return () => {
    if (!isDragging()) setInteractionCursor(map, null);
  };
}

export function createClickSuppressor(state: ClickSuppressState) {
  return (ev: MouseEvent) => {
    if (Date.now() > state.suppressClickUntil) return;
    state.suppressClickUntil = 0;
    ev.stopPropagation();
    ev.preventDefault();
  };
}

export function createDragWindowCallbacks(finishDrag: (commit: boolean) => void): {
  onMouseUp: () => void;
  onKeyDown: (ev: KeyboardEvent) => void;
} {
  return {
    onMouseUp: () => finishDrag(true),
    onKeyDown: (ev) => {
      if (ev.key === 'Escape') finishDrag(false);
    },
  };
}

export function bindScenarioWindowHandlers(handlers: {
  onMouseUp: () => void;
  onKeyDown: (ev: KeyboardEvent) => void;
  onClickCapture: (ev: MouseEvent) => void;
}): () => void {
  window.addEventListener('mouseup', handlers.onMouseUp);
  window.addEventListener('keydown', handlers.onKeyDown);
  window.addEventListener('click', handlers.onClickCapture, true);
  return () => {
    window.removeEventListener('mouseup', handlers.onMouseUp);
    window.removeEventListener('keydown', handlers.onKeyDown);
    window.removeEventListener('click', handlers.onClickCapture, true);
  };
}
