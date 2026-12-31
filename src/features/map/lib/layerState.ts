import { isEntityTypeVisible, type LayerStates } from '@/stores/uiStore';

interface LayerBackedEntity {
  id: string;
  entityType: string;
}

export function filterVisibleEntities<T extends LayerBackedEntity>(
  entities: ReadonlyMap<string, T>,
  layerStates: LayerStates,
  predicate?: (entity: T) => boolean,
): Map<string, T> {
  const visible = new Map<string, T>();
  for (const [id, entity] of entities) {
    if (!isEntityTypeVisible(layerStates, entity.entityType)) continue;
    if (predicate && !predicate(entity)) continue;
    visible.set(id, entity);
  }
  return visible;
}
