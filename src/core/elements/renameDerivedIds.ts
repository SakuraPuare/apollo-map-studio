/**
 * Derived overlap / region id planning for entity-id renames.
 *
 * `makeOverlapId` / `makeRegionId` embed participant ids, so renaming a
 * participant changes the canonical derived id. We only re-derive when the
 * stored id was exactly the canonical derived form, so authored official ids
 * (`Overlap_Lane_3Crosswalk_3`) are never rewritten.
 */
import type { MapEntity } from '@/types/entities';
import type { OverlapEntity } from '@/types/apollo';
import { isDerivedOverlapId, makeOverlapId } from './overlap/overlapId';
import { isDerivedRegionId, makeRegionId } from './overlap/regionId';

export interface DerivedRenamePlan {
  overlapIds: Map<string, string>;
  regionIds: Map<string, string>;
}

function canonicalOverlapId(participants: readonly string[]): string | null {
  if (participants.length === 0) return null;
  try {
    return makeOverlapId(participants);
  } catch {
    return null;
  }
}

function canonicalRegionId(participants: readonly string[], slot: number): string | null {
  if (participants.length === 0) return null;
  try {
    return makeRegionId(participants, slot);
  } catch {
    return null;
  }
}

function regionSlotFromId(id: string): number {
  const match = /__(\d+)$/.exec(id);
  return match ? Number(match[1]) : 0;
}

interface OverlapRenameContext {
  oldObjectIds: readonly string[];
  nextObjectIds: readonly string[];
  primaryNewId: string;
  entities: ReadonlyMap<string, MapEntity>;
  claimed: Set<string>;
}

function planOverlapIdRename(
  overlap: OverlapEntity,
  ctx: OverlapRenameContext,
  out: Map<string, string>,
): void {
  if (!isDerivedOverlapId(overlap.id)) return;
  const oldCanonical = canonicalOverlapId(ctx.oldObjectIds);
  if (oldCanonical === null || oldCanonical !== overlap.id) return;
  const nextCanonical = canonicalOverlapId(ctx.nextObjectIds);
  if (
    nextCanonical === null ||
    nextCanonical === overlap.id ||
    nextCanonical === ctx.primaryNewId ||
    ctx.claimed.has(nextCanonical) ||
    ctx.entities.has(nextCanonical)
  ) {
    return;
  }
  ctx.claimed.add(nextCanonical);
  out.set(overlap.id, nextCanonical);
}

function planRegionIdRenames(
  overlap: OverlapEntity,
  oldObjectIds: readonly string[],
  nextObjectIds: readonly string[],
  claimed: Set<string>,
  out: Map<string, string>,
): void {
  for (const region of overlap.regionOverlaps) {
    if (!isDerivedRegionId(region.id)) continue;
    const parsedSlot = regionSlotFromId(region.id);
    let slot = parsedSlot;
    let oldCanonical = canonicalRegionId(oldObjectIds, slot);
    if (oldCanonical !== region.id && parsedSlot !== 0) {
      // The suffix may belong to a participant id rather than the slot.
      slot = 0;
      oldCanonical = canonicalRegionId(oldObjectIds, slot);
    }
    if (oldCanonical === null || oldCanonical !== region.id) continue;
    const nextCanonical = canonicalRegionId(nextObjectIds, slot);
    if (nextCanonical === null || nextCanonical === region.id || claimed.has(nextCanonical)) {
      continue;
    }
    claimed.add(nextCanonical);
    out.set(region.id, nextCanonical);
  }
}

export function planDerivedIdRenames(
  entities: ReadonlyMap<string, MapEntity>,
  oldId: string,
  newId: string,
): DerivedRenamePlan {
  const overlapIds = new Map<string, string>();
  const regionIds = new Map<string, string>();
  const claimedRegionIds = new Set<string>();
  for (const e of entities.values()) {
    if (e.entityType !== 'overlap') continue;
    for (const region of e.regionOverlaps) claimedRegionIds.add(region.id);
  }
  const claimedOverlapIds = new Set<string>();
  for (const e of entities.values()) {
    if (e.entityType !== 'overlap') continue;
    const oldObjectIds = e.objects.map((object) => object.objectId);
    if (!oldObjectIds.includes(oldId)) continue;
    const nextObjectIds = oldObjectIds.map((id) => (id === oldId ? newId : id));
    planOverlapIdRename(
      e,
      {
        oldObjectIds,
        nextObjectIds,
        primaryNewId: newId,
        entities,
        claimed: claimedOverlapIds,
      },
      overlapIds,
    );
    planRegionIdRenames(e, oldObjectIds, nextObjectIds, claimedRegionIds, regionIds);
  }
  return { overlapIds, regionIds };
}
