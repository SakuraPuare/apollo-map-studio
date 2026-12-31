import type { ActorRefFrom } from 'xstate';
import type { editorMachine } from '@/core/fsm/editorMachine';
import { selectedEntityIdsOf } from '@/core/fsm/selection';
import { deleteVertex } from '@/features/map/components/entityMutations';
import { useMapStore } from '@/stores/mapStore';
import { isEntityTypeLocked, useUIStore } from '@/stores/uiStore';
import { isTextEditingTarget } from '@/utils/textEditingTarget';

export function handleMapKeyDown(
  actorRef: ActorRefFrom<typeof editorMachine>,
  e: KeyboardEvent,
  clearCenterGrabOffset: () => void,
) {
  if (isTextEditingTarget(e.target)) return;

  if (e.key === 'Escape') {
    clearCenterGrabOffset();
    if (useUIStore.getState().connectMode.active) {
      useUIStore.getState().exitConnectMode();
    }
    actorRef.send({ type: 'CANCEL' });
  }

  if (e.key === 'Enter') actorRef.send({ type: 'CONFIRM' });
  if (e.key !== 'Delete' && e.key !== 'Backspace') return;

  deleteSelectedEntity(actorRef);
}

export function deleteSelectedEntity(actorRef: ActorRefFrom<typeof editorMachine>): boolean {
  const snap = actorRef.getSnapshot();
  if (snap.value !== 'selected') return false;

  const store = useMapStore.getState();
  const layerStates = useUIStore.getState().layerStates;
  const ids = selectedEntityIdsOf(snap.context).filter((id) => store.entities.has(id));
  if (ids.length === 0) return false;

  const entities = ids
    .map((id) => store.entities.get(id))
    .filter((entity): entity is NonNullable<typeof entity> => Boolean(entity));
  if (
    entities.length === 0 ||
    entities.some((entity) => isEntityTypeLocked(layerStates, entity.entityType))
  ) {
    return false;
  }

  if (ids.length > 1) {
    actorRef.send({ type: 'DELETE_ENTITY' });
    for (const id of ids) store.removeEntity(id);
    return true;
  }

  const id = ids[0]!;
  const entity = entities[0]!;
  const idx = snap.context.dragPointIndex;
  const pType = snap.context.dragPointType;

  if (pType === 'vertex' && idx >= 0) {
    const result = deleteVertex(entity, idx);
    if (result) {
      store.updateEntity(id, result);
      actorRef.send({ type: 'SELECT_ENTITY', id });
      return true;
    }
  }

  actorRef.send({ type: 'DELETE_ENTITY' });
  store.removeEntity(id);
  return true;
}
