/**
 * Atomic entity-id rename — pure identity change across the whole map.
 *
 * Hand-drawn maps generate ids like `lane_1` / `signal_1`, while official
 * Apollo maps and contest scenarios reference ids like `Lane_277` / `Signal_5`.
 * Renaming must move the entity's map key and cascade every id reference
 * without touching geometry, topology derivation, overlap derivation or road
 * boundaries (the caller bypasses the mutation pipeline).
 *
 * Reference surface (see types/apollo.ts):
 *   - lane: predecessor/successor/neighbor/selfReverse arrays, junctionId
 *   - road: sections[].laneIds, junctionId, wire id (`_apolloId`)
 *   - rsu: junctionId
 *   - pncJunction: passageGroups[].passages[].{signal,yield,stopSign,lane}Ids
 *   - overlap: objects[].objectId, laneOverlapInfo.regionOverlapId, crosswalk
 *     regionOverlapId, regionOverlaps[].id, plus the overlap's own id when it
 *     was canonical (`overlap_<sorted participants>`, or official-looking
 *     derived region id `region_<sorted participants>[__slot]`).
 *   - every participant (junction / parkingSpace / signal / crosswalk /
 *     stopSign / speedBump / yieldSign / clearArea / barrierGate / area /
 *     pncJunction / rsu / lane): `overlapIds[]`.
 *
 * Unknown / raw fields are preserved by spreading entity objects untouched.
 * Entities whose content is not affected keep their original object identity.
 */
import type { MapEntity } from '@/types/entities';
import type {
  LaneEntity,
  ObjectOverlapInfo,
  OverlapEntity,
  PNCJunctionEntity,
  PassageGroup,
  RoadEntity,
  RSUEntity,
} from '@/types/apollo';
import { planDerivedIdRenames } from './renameDerivedIds';

export interface EntityIdRewriteMaps {
  /** Entity id → replacement id (entity's own id + cross-entity references). */
  readonly entityIds?: ReadonlyMap<string, string>;
  /** Derived overlap entity id → replacement id (`overlapIds[]` + overlap `id`). */
  readonly overlapIds?: ReadonlyMap<string, string>;
  /** Derived region overlap id → replacement id (`regionOverlapId` + `regionOverlaps[].id`). */
  readonly regionIds?: ReadonlyMap<string, string>;
}

export interface RenameEntityValidation {
  readonly ok: boolean;
  readonly oldId: string;
  readonly newId: string;
  readonly rejected?: string;
}

export type RenameEntityIdOutcome =
  | {
      readonly ok: true;
      readonly oldId: string;
      readonly newId: string;
      readonly changed: boolean;
      readonly entities: Map<string, MapEntity>;
      readonly changedIds: Set<string>;
      /** Every id rewritten: primary entity + derived overlap/region ids. */
      readonly idMap: Map<string, string>;
    }
  | {
      readonly ok: false;
      readonly oldId: string;
      readonly newId: string;
      readonly changed: false;
      readonly rejected: string;
      readonly entities: Map<string, MapEntity>;
      readonly changedIds: Set<string>;
      readonly idMap: Map<string, string>;
    };

/** Result surfaced by `mapStore.renameEntity` (UI/validation feedback). */
export interface RenameEntityResult {
  readonly ok: boolean;
  readonly oldId: string;
  readonly newId: string;
  readonly changed: boolean;
  readonly rejected?: string;
}

function rewriteId(id: string, map?: ReadonlyMap<string, string>): string {
  if (!map || map.size === 0) return id;
  return map.get(id) ?? id;
}

function rewriteNullableId(id: string | null, map?: ReadonlyMap<string, string>): string | null {
  if (id === null) return null;
  return rewriteId(id, map);
}

function rewriteIds(ids: readonly string[], map?: ReadonlyMap<string, string>): string[] {
  if (!map || map.size === 0) return ids as string[];
  let out: string[] | null = null;
  for (let i = 0; i < ids.length; i++) {
    const current = ids[i]!;
    const next = map.get(current);
    if (next === undefined || next === current) continue;
    out ??= ids.slice();
    out[i] = next;
  }
  return out ?? (ids as string[]);
}

function fieldsUnchanged<T extends object>(
  previous: T,
  next: T,
  keys: readonly (keyof T)[],
): boolean {
  for (const key of keys) {
    if (previous[key] !== next[key]) return false;
  }
  return true;
}

function rewriteOverlapObject(
  object: ObjectOverlapInfo,
  maps: EntityIdRewriteMaps,
): ObjectOverlapInfo {
  const objectId = rewriteId(object.objectId, maps.entityIds);
  let next: ObjectOverlapInfo = object;
  if (objectId !== object.objectId) {
    next = { ...object, objectId } as ObjectOverlapInfo;
  }
  if (object.objectType === 'lane') {
    const regionId = object.laneOverlapInfo.regionOverlapId;
    if (regionId !== undefined) {
      const rewritten = rewriteId(regionId, maps.regionIds);
      if (rewritten !== regionId) {
        const laneObject = next as Extract<ObjectOverlapInfo, { objectType: 'lane' }>;
        next = {
          ...laneObject,
          laneOverlapInfo: { ...laneObject.laneOverlapInfo, regionOverlapId: rewritten },
        };
      }
    }
  } else if (object.objectType === 'crosswalk') {
    if (object.regionOverlapId !== undefined) {
      const rewritten = rewriteId(object.regionOverlapId, maps.regionIds);
      if (rewritten !== object.regionOverlapId) {
        const crosswalkObject = next as Extract<ObjectOverlapInfo, { objectType: 'crosswalk' }>;
        next = { ...crosswalkObject, regionOverlapId: rewritten };
      }
    }
  }
  return next;
}

function rewriteOverlapEntity(entity: OverlapEntity, maps: EntityIdRewriteMaps): OverlapEntity {
  const id = rewriteId(entity.id, maps.overlapIds);
  let objectsChanged = false;
  const objects = entity.objects.map((object) => {
    const next = rewriteOverlapObject(object, maps);
    if (next !== object) objectsChanged = true;
    return next;
  });
  let regionsChanged = false;
  const regionOverlaps = entity.regionOverlaps.map((region) => {
    const regionId = rewriteId(region.id, maps.regionIds);
    if (regionId === region.id) return region;
    regionsChanged = true;
    return { ...region, id: regionId };
  });
  if (id === entity.id && !objectsChanged && !regionsChanged) return entity;
  return {
    ...entity,
    id,
    objects: objectsChanged ? objects : entity.objects,
    regionOverlaps: regionsChanged ? regionOverlaps : entity.regionOverlaps,
  };
}

function rewritePassageGroups(
  groups: PassageGroup[],
  map: ReadonlyMap<string, string> | undefined,
): { passageGroups: PassageGroup[]; changed: boolean } {
  let changed = false;
  const passageGroups = groups.map((group) => {
    let groupChanged = false;
    const passages = group.passages.map((passage) => {
      const signalIds = rewriteIds(passage.signalIds, map);
      const yieldIds = rewriteIds(passage.yieldIds, map);
      const stopSignIds = rewriteIds(passage.stopSignIds, map);
      const laneIds = rewriteIds(passage.laneIds, map);
      if (
        signalIds === passage.signalIds &&
        yieldIds === passage.yieldIds &&
        stopSignIds === passage.stopSignIds &&
        laneIds === passage.laneIds
      ) {
        return passage;
      }
      groupChanged = true;
      return { ...passage, signalIds, yieldIds, stopSignIds, laneIds };
    });
    if (!groupChanged) return group;
    changed = true;
    return { ...group, passages };
  });
  return changed ? { passageGroups, changed: true } : { passageGroups: groups, changed: false };
}

const LANE_REFERENCE_KEYS = [
  'id',
  'predecessorIds',
  'successorIds',
  'leftNeighborForwardIds',
  'rightNeighborForwardIds',
  'leftNeighborReverseIds',
  'rightNeighborReverseIds',
  'selfReverseLaneIds',
  'junctionId',
  'overlapIds',
] as const satisfies readonly (keyof LaneEntity)[];

function rewriteLaneEntity(e: LaneEntity, maps: EntityIdRewriteMaps): LaneEntity {
  const next: LaneEntity = {
    ...e,
    id: rewriteId(e.id, maps.entityIds),
    predecessorIds: rewriteIds(e.predecessorIds, maps.entityIds),
    successorIds: rewriteIds(e.successorIds, maps.entityIds),
    leftNeighborForwardIds: rewriteIds(e.leftNeighborForwardIds, maps.entityIds),
    rightNeighborForwardIds: rewriteIds(e.rightNeighborForwardIds, maps.entityIds),
    leftNeighborReverseIds: rewriteIds(e.leftNeighborReverseIds, maps.entityIds),
    rightNeighborReverseIds: rewriteIds(e.rightNeighborReverseIds, maps.entityIds),
    selfReverseLaneIds: rewriteIds(e.selfReverseLaneIds, maps.entityIds),
    junctionId: rewriteNullableId(e.junctionId, maps.entityIds),
    overlapIds: rewriteIds(e.overlapIds, maps.overlapIds),
  };
  return fieldsUnchanged(e, next, LANE_REFERENCE_KEYS) ? e : next;
}

function rewriteRoadEntity(e: RoadEntity, maps: EntityIdRewriteMaps): RoadEntity {
  const id = rewriteId(e.id, maps.entityIds);
  let sectionsChanged = false;
  const sections = e.sections.map((section) => {
    const laneIds = rewriteIds(section.laneIds, maps.entityIds);
    if (laneIds === section.laneIds) return section;
    sectionsChanged = true;
    return { ...section, laneIds };
  });
  const junctionId = rewriteNullableId(e.junctionId, maps.entityIds);
  let apolloId = e._apolloId;
  if (apolloId !== undefined) {
    apolloId = id !== e.id ? id : rewriteId(apolloId, maps.entityIds);
  }
  const next: RoadEntity = {
    ...e,
    id,
    sections: sectionsChanged ? sections : e.sections,
    junctionId,
  };
  if (apolloId !== undefined) next._apolloId = apolloId;
  const keys = ['id', 'sections', 'junctionId', '_apolloId'] as const;
  return fieldsUnchanged(e, next, keys) ? e : next;
}

function rewritePncJunctionEntity(
  e: PNCJunctionEntity,
  maps: EntityIdRewriteMaps,
): PNCJunctionEntity {
  const { passageGroups, changed: passagesChanged } = rewritePassageGroups(
    e.passageGroups,
    maps.entityIds,
  );
  const next: PNCJunctionEntity = {
    ...e,
    id: rewriteId(e.id, maps.entityIds),
    overlapIds: rewriteIds(e.overlapIds, maps.overlapIds),
    passageGroups: passagesChanged ? passageGroups : e.passageGroups,
  };
  const keys = ['id', 'overlapIds', 'passageGroups'] as const;
  return fieldsUnchanged(e, next, keys) ? e : next;
}

function rewriteRsuEntity(e: RSUEntity, maps: EntityIdRewriteMaps): RSUEntity {
  const next: RSUEntity = {
    ...e,
    id: rewriteId(e.id, maps.entityIds),
    junctionId: rewriteNullableId(e.junctionId, maps.entityIds),
    overlapIds: rewriteIds(e.overlapIds, maps.overlapIds),
  };
  const keys = ['id', 'junctionId', 'overlapIds'] as const;
  return fieldsUnchanged(e, next, keys) ? e : next;
}

function rewriteOverlapCarrierEntity<T extends MapEntity>(e: T, maps: EntityIdRewriteMaps): T {
  const carrier = e as T & { overlapIds?: string[] };
  const id = rewriteId(carrier.id, maps.entityIds);
  const hasOverlapIds = Array.isArray(carrier.overlapIds);
  const overlapIds = hasOverlapIds ? rewriteIds(carrier.overlapIds!, maps.overlapIds) : undefined;
  if (id === carrier.id && (!hasOverlapIds || overlapIds === carrier.overlapIds)) return e;
  const next: Record<string, unknown> = { ...carrier, id };
  if (hasOverlapIds) next.overlapIds = overlapIds;
  return next as T;
}

/**
 * Rewrite an entity's own id and every id-bearing reference field according to
 * `maps`. Pure; returns the same reference when nothing changes. Geometry,
 * samples, curves, unknown/raw fields are carried through by spread.
 */
export function rewriteEntityIdReferences<T extends MapEntity>(
  entity: T,
  maps: EntityIdRewriteMaps,
): T {
  const { entityIds, overlapIds, regionIds } = maps;
  if (!entityIds?.size && !overlapIds?.size && !regionIds?.size) return entity;

  switch (entity.entityType) {
    case 'lane':
      return rewriteLaneEntity(entity as LaneEntity, maps) as T;
    case 'road':
      return rewriteRoadEntity(entity as RoadEntity, maps) as T;
    case 'overlap':
      return rewriteOverlapEntity(entity as OverlapEntity, maps) as T;
    case 'pncJunction':
      return rewritePncJunctionEntity(entity as PNCJunctionEntity, maps) as T;
    case 'rsu':
      return rewriteRsuEntity(entity as RSUEntity, maps) as T;
    default:
      return rewriteOverlapCarrierEntity(entity, maps);
  }
}

/**
 * Validate a proposed rename without mutating anything.
 *
 * Rules:
 *   - source entity must exist and must not be a derived overlap entity;
 *   - new id is trimmed, must be non-empty, and must not collide with any
 *     existing entity key (same id = valid no-op).
 */
export function validateEntityRename(
  entities: ReadonlyMap<string, MapEntity>,
  oldId: string,
  rawNewId: string,
): RenameEntityValidation {
  const newId = rawNewId.trim();
  const entity = entities.get(oldId);
  if (!entity) return { ok: false, oldId, newId, rejected: `entity '${oldId}' not found` };
  if (entity.entityType === 'overlap') {
    return {
      ok: false,
      oldId,
      newId,
      rejected: `cannot rename derived entity type '${entity.entityType}'`,
    };
  }
  if (newId.length === 0) {
    return { ok: false, oldId, newId, rejected: 'new id must not be empty' };
  }
  if (newId === oldId) return { ok: true, oldId, newId };
  if (entities.has(newId)) {
    return { ok: false, oldId, newId, rejected: `id '${newId}' already exists` };
  }
  return { ok: true, oldId, newId };
}

export function renameEntityId(
  entities: Map<string, MapEntity>,
  oldId: string,
  rawNewId: string,
): RenameEntityIdOutcome {
  const validation = validateEntityRename(entities, oldId, rawNewId);
  const { newId } = validation;
  const base = {
    oldId,
    newId,
    entities,
    changedIds: new Set<string>(),
    idMap: new Map<string, string>(),
  };
  if (!validation.ok) {
    return {
      ok: false,
      changed: false,
      rejected: validation.rejected ?? 'rename rejected',
      ...base,
    };
  }
  if (newId === oldId) {
    return { ok: true, changed: false, ...base };
  }

  const entityIds = new Map<string, string>([[oldId, newId]]);
  const { overlapIds, regionIds } = planDerivedIdRenames(entities, oldId, newId);
  const maps: EntityIdRewriteMaps = { entityIds, overlapIds, regionIds };
  const nextEntities = new Map<string, MapEntity>();
  const changedIds = new Set<string>();
  for (const entity of entities.values()) {
    const rewritten = rewriteEntityIdReferences(entity, maps);
    nextEntities.set(rewritten.id, rewritten);
    if (rewritten !== entity || rewritten.id !== entity.id) changedIds.add(rewritten.id);
  }

  const idMap = new Map<string, string>([...entityIds, ...overlapIds, ...regionIds]);
  return {
    ok: true,
    oldId,
    newId,
    changed: true,
    entities: nextEntities,
    changedIds,
    idMap,
  };
}
