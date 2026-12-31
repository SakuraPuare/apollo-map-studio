import { useRef, useEffect } from 'react';
import type * as maplibregl from 'maplibre-gl';
import type { ActorRefFrom, SnapshotFrom } from 'xstate';
import type { editorMachine } from '@/core/fsm/editorMachine';
import { getDragCenter } from '@/features/map/components/entityMutations';
import { isPolygonEditEntity } from '@/core/entityOps';
import { useMapStore } from '@/stores/mapStore';
import { isEntityTypeInteractive, useUIStore } from '@/stores/uiStore';
import { useTaskProgressStore } from '@/stores/taskProgressStore';
import { getSource } from '@/types/apollo';

type EditorSnapshot = SnapshotFrom<typeof editorMachine>;

export function shouldDisableDragPan(
  currentState: string,
  isDraggingHandle: boolean,
  boundaryBrushActive = false,
  selectedLineActive = false,
  editBlocked = false,
): boolean {
  if (editBlocked) return false;
  return (
    boundaryBrushActive ||
    selectedLineActive ||
    isDraggingHandle ||
    currentState === 'editingPoint' ||
    currentState === 'drawBezier'
  );
}

function isSelectedLineDragActive(snapshot: EditorSnapshot): boolean {
  if ((snapshot.value as string) !== 'selected') return false;

  const selectedEntityId = snapshot.context.selectedEntityId;
  if (!selectedEntityId) return false;

  const entity = useMapStore.getState().entities.get(selectedEntityId);
  if (!entity) return false;
  if (!isEntityTypeInteractive(useUIStore.getState().layerStates, entity.entityType)) return false;

  const source = getSource(entity);
  if (source?.drawTool === 'drawBezier' || source?.drawTool === 'drawArc') return false;
  return !isPolygonEditEntity(entity) && getDragCenter(entity) !== null;
}

export function shouldDisableDragPanForSnapshot(snapshot: EditorSnapshot): boolean {
  return shouldDisableDragPan(
    snapshot.value as string,
    snapshot.context.isDraggingHandle,
    useUIStore.getState().boundaryBrush.active,
    isSelectedLineDragActive(snapshot),
    useTaskProgressStore.getState().activeTask?.blocksEditing === true,
  );
}

export function installDragPanSync(
  map: Pick<maplibregl.Map, 'dragPan'>,
  actorRef: ActorRefFrom<typeof editorMachine>,
  dragPanDisabledRef: { current: boolean },
): () => void {
  const syncDragPan = () => {
    const snapshot = actorRef.getSnapshot();
    const shouldDisable = shouldDisableDragPanForSnapshot(snapshot);

    if (shouldDisable === dragPanDisabledRef.current) return;
    dragPanDisabledRef.current = shouldDisable;
    if (shouldDisable) map.dragPan.disable();
    else map.dragPan.enable();
  };

  syncDragPan();
  const subscription = actorRef.subscribe(syncDragPan);
  const unsubUI = useUIStore.subscribe((state, prev) => {
    if (
      state.boundaryBrush.active !== prev.boundaryBrush.active ||
      state.layerStates !== prev.layerStates
    ) {
      syncDragPan();
    }
  });
  const unsubMap = useMapStore.subscribe((state, prev) => {
    if (state.entities !== prev.entities) syncDragPan();
  });
  const unsubTask = useTaskProgressStore.subscribe((state, prev) => {
    if (state.activeTask?.blocksEditing !== prev.activeTask?.blocksEditing) syncDragPan();
  });

  return () => {
    subscription.unsubscribe();
    unsubUI();
    unsubMap();
    unsubTask();
  };
}

export function useDragPan(
  mapRef: React.RefObject<maplibregl.Map | null>,
  actorRef: ActorRefFrom<typeof editorMachine>,
) {
  const dragPanDisabledRef = useRef(false);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    return installDragPanSync(map, actorRef, dragPanDisabledRef);
  }, [actorRef, mapRef]);
}
