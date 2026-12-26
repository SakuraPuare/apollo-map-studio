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

interface DerivedRenameCandidate {
  readonly oldId: string;
  readonly nextId: string;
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

/**
 * Resolve candidate derived id renames against final-id occupancy: old ids
 * being renamed away are vacated, so swaps/chains are valid; a target that
 * collides with a surviving id or another accepted target drops that candidate
 * (derived ids are best-effort, never a rename failure). Restarting after a
 * drop lets an earlier candidate that targeted the dropped old id fail too.
 */
function resolveDerivedRenames(
  existingIds: ReadonlySet<string>,
  candidates: readonly DerivedRenameCandidate[],
): Map<string, string> {
  const active: DerivedRenameCandidate[] = [];
  const seenOld = new Set<string>();
  for (const candidate of candidates) {
    if (candidate.oldId === candidate.nextId || seenOld.has(candidate.oldId)) continue;
    seenOld.add(candidate.oldId);
    active.push(candidate);
  }
  if (active.length === 0) return new Map();
  const dropped = new Set<string>();
  for (;;) {
    const occupied = new Set(existingIds);
    for (const candidate of active) {
      if (!dropped.has(candidate.oldId)) occupied.delete(candidate.oldId);
    }
    let conflict: string | null = null;
    const accepted = new Map<string, string>();
    for (const candidate of active) {
      if (dropped.has(candidate.oldId)) continue;
      if (occupied.has(candidate.nextId)) {
        conflict = candidate.oldId;
        break;
      }
      occupied.add(candidate.nextId);
      accepted.set(candidate.oldId, candidate.nextId);
    }
    if (conflict === null) return accepted;
    dropped.add(conflict);
    if (dropped.size === active.length) return new Map();
  }
}

/**
 * Plan derived overlap/region renames for a whole batch of entity-id renames
 * in one pass over the map. `entityIds` holds only actual old→new renames.
 */
export function planDerivedIdRenamesBatch(
  entities: ReadonlyMap<string, MapEntity>,
  entityIds: ReadonlyMap<string, string>,
): DerivedRenamePlan {
  if (entityIds.size === 0) return { overlapIds: new Map(), regionIds: new Map() };
  const postEntityIds = new Set<string>();
  const overlaps: OverlapEntity[] = [];
  for (const entity of entities.values()) {
    postEntityIds.add(entityIds.get(entity.id) ?? entity.id);
    if (entity.entityType === 'overlap') overlaps.push(entity);
  }
  for (const newId of entityIds.values()) postEntityIds.add(newId);

  const overlapCandidates: DerivedRenameCandidate[] = [];
  const regionCandidates: DerivedRenameCandidate[] = [];
  const existingRegionIds = new Set<string>();
  for (const overlap of overlaps) {
    for (const region of overlap.regionOverlaps) existingRegionIds.add(region.id);
  }
  for (const overlap of overlaps) {
    const oldObjectIds = overlap.objects.map((object) => object.objectId);
    let participantChanged = false;
    const nextObjectIds = oldObjectIds.map((id) => {
      const next = entityIds.get(id);
      if (next === undefined || next === id) return id;
      participantChanged = true;
      return next;
    });
    if (!participantChanged) continue;

    if (isDerivedOverlapId(overlap.id)) {
      const oldCanonical = canonicalOverlapId(oldObjectIds);
      if (oldCanonical !== null && oldCanonical === overlap.id) {
        const nextCanonical = canonicalOverlapId(nextObjectIds);
        if (nextCanonical !== null && nextCanonical !== overlap.id) {
          overlapCandidates.push({ oldId: overlap.id, nextId: nextCanonical });
        }
      }
    }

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
      if (nextCanonical !== null && nextCanonical !== region.id) {
        regionCandidates.push({ oldId: region.id, nextId: nextCanonical });
      }
    }
  }
  return {
    overlapIds: resolveDerivedRenames(postEntityIds, overlapCandidates),
    regionIds: resolveDerivedRenames(existingRegionIds, regionCandidates),
  };
}
