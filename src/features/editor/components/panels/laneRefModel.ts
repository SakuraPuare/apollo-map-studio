import { useMapStore } from '@/stores/mapStore';

export interface LaneRefSelectionActor {
  send: (event: { type: 'SELECT_ENTITY'; id: string }) => void;
}

export function laneRefDisplayLabel(id: string, short = true): string {
  return short && id.length > 12 ? `…${id.slice(-6)}` : id;
}

export function selectLaneRef(
  id: string,
  actorRef: LaneRefSelectionActor,
  entities: ReadonlyMap<string, unknown> = useMapStore.getState().entities,
): boolean {
  if (!entities.has(id)) return false;
  actorRef.send({ type: 'SELECT_ENTITY', id });
  return true;
}
