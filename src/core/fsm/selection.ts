export interface SelectionContextLike {
  selectedEntityId?: string | null;
  selectedEntityIds?: readonly string[];
}

/**
 * Multi-selection ids with backwards compatibility for snapshots/mocks that
 * only carry the legacy singular `selectedEntityId`.
 */
export function selectedEntityIdsOf(context: SelectionContextLike): string[] {
  const ids = context.selectedEntityIds;
  if (ids && ids.length > 0) return [...ids];
  return context.selectedEntityId ? [context.selectedEntityId] : [];
}
