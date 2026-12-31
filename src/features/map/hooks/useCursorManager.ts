import { useEffect } from 'react';
import type * as maplibregl from 'maplibre-gl';
import type { ActorRefFrom } from 'xstate';
import type { editorMachine } from '@/core/fsm/editorMachine';
import { isDrawingState } from '@/core/fsm/editorMachine';
import { useMapStore } from '@/stores/mapStore';
import { useUIStore } from '@/stores/uiStore';
import { shouldDisableDragPanForSnapshot } from './useDragPan';

export interface CanvasCursorTarget {
  style: { cursor: string };
}

export type InteractionCursor = 'grab' | 'grabbing' | 'crosshair' | 'pointer';

interface CursorState {
  base: string;
  override: InteractionCursor | null;
}

interface CursorMap {
  getCanvas(): CanvasCursorTarget;
}

const cursorStates = new WeakMap<CanvasCursorTarget, CursorState>();

function stateForCanvas(canvas: CanvasCursorTarget): CursorState {
  let state = cursorStates.get(canvas);
  if (!state) {
    state = { base: '', override: null };
    cursorStates.set(canvas, state);
  }
  return state;
}

function paintCursor(canvas: CanvasCursorTarget, state: CursorState) {
  const next = state.override ?? state.base;
  if (canvas.style.cursor !== next) canvas.style.cursor = next;
}

export function cursorForState(
  currentState: string,
  connectModeActive = false,
  boundaryBrushActive = false,
): string {
  if (boundaryBrushActive) return 'crosshair';
  // Connect-lanes mode wins over FSM-driven cursor: it's a non-FSM modal
  // overlay and the user needs an unambiguous "pick a lane" affordance.
  if (connectModeActive) return 'crosshair';
  if (currentState === 'editingPoint') return 'grabbing';
  if (isDrawingState(currentState)) return 'crosshair';
  return '';
}

/**
 * Transient cursor override (middle-button pan, etc.) layered over the
 * state-derived base cursor. All canvas cursor writes go through this module.
 */
export function setInteractionCursor(map: CursorMap, cursor: InteractionCursor | null) {
  const canvas = map.getCanvas();
  const state = stateForCanvas(canvas);
  if (state.override === cursor) return;
  state.override = cursor;
  paintCursor(canvas, state);
}

export function installCursorManager(
  canvas: CanvasCursorTarget,
  actorRef: ActorRefFrom<typeof editorMachine>,
  map?: Pick<maplibregl.Map, 'on' | 'off'>,
): () => void {
  let hoveredHotPoint = false;

  const applyCursor = () => {
    const snapshot = actorRef.getSnapshot();
    const stateName = snapshot.value as string;
    const ui = useUIStore.getState();
    let base = cursorForState(stateName, ui.connectMode.active, ui.boundaryBrush.active);
    if (!base && stateName === 'selected') {
      if (hoveredHotPoint || shouldDisableDragPanForSnapshot(snapshot)) base = 'grab';
    }

    const cursorState = stateForCanvas(canvas);
    cursorState.base = base;
    paintCursor(canvas, cursorState);
  };

  applyCursor();
  const subscription = actorRef.subscribe(applyCursor);
  const unsubUI = useUIStore.subscribe((s, prev) => {
    if (
      s.connectMode.active !== prev.connectMode.active ||
      s.boundaryBrush.active !== prev.boundaryBrush.active ||
      s.layerStates !== prev.layerStates
    ) {
      applyCursor();
    }
  });
  const unsubStore = useMapStore.subscribe((s, prev) => {
    if (s.entities !== prev.entities) applyCursor();
  });

  const onHotPointEnter = () => {
    hoveredHotPoint = true;
    applyCursor();
  };
  const onHotPointLeave = () => {
    hoveredHotPoint = false;
    applyCursor();
  };
  map?.on('mouseenter', 'hot-points', onHotPointEnter);
  map?.on('mouseleave', 'hot-points', onHotPointLeave);

  return () => {
    subscription.unsubscribe();
    unsubUI();
    unsubStore();
    map?.off('mouseenter', 'hot-points', onHotPointEnter);
    map?.off('mouseleave', 'hot-points', onHotPointLeave);
  };
}

export function useCursorManager(
  mapRef: React.RefObject<maplibregl.Map | null>,
  actorRef: ActorRefFrom<typeof editorMachine>,
) {
  useEffect(() => {
    const map = mapRef.current;
    const canvas = map?.getCanvas();
    if (!map || !canvas) return;
    return installCursorManager(canvas, actorRef, map);
  }, [actorRef, mapRef]);
}
