import type { RenameEntityResult } from '@/core/elements/renameEntityId';

export interface EntityIdSubmitDeps {
  rename: (id: string, newId: string) => RenameEntityResult;
  select?: (id: string) => void;
}

export interface EntityIdSubmitResult {
  ok: boolean;
  /** Effective id after the attempt (new id on success, old id on failure). */
  id: string;
  changed: boolean;
  error?: string;
}

/**
 * Pure submit helper: validate through the store's rename action, then move
 * selection only when the id actually changed. Kept outside the component file
 * so the form component module only exports React components.
 */
export function submitEntityIdChange(
  oldId: string,
  rawNewId: string,
  deps: EntityIdSubmitDeps,
): EntityIdSubmitResult {
  const outcome = deps.rename(oldId, rawNewId);
  if (!outcome.ok) {
    return {
      ok: false,
      id: oldId,
      changed: false,
      error: outcome.rejected ?? 'rename rejected',
    };
  }
  if (outcome.changed && outcome.newId !== oldId) deps.select?.(outcome.newId);
  return { ok: true, id: outcome.newId, changed: outcome.changed };
}
