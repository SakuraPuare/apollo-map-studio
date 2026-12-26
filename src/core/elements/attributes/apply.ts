/**
 * Pure application of parsed bulk-attribute rows to a map.
 *
 * - lane / signal / other entity types apply positionally to the existing
 *   entities of that type in store insertion order, preserving geometry and
 *   renaming ids (cascading references) through one batch rename pass without
 *   running any derive pipeline.
 * - road / overlap rows create or replace entities by id; road section
 *   boundaries and overlap region polygons are preserved when ids/order match.
 * - Any failure leaves the input map untouched (the caller only commits on ok).
 */
import type {
  AreaEntity,
  AreaType,
  BarrierGateEntity,
  BarrierGateType,
  JunctionEntity,
  JunctionType,
  LaneBoundary,
  LaneBoundaryTypeEntry,
  LaneEntity,
  ObjectOverlapInfo,
  OverlapEntity,
  RegionOverlapInfo,
  RoadEntity,
  RoadSection,
  RSUEntity,
  SignalEntity,
  StopSignEntity,
  StopSignType,
  Subsignal,
} from '@/types/apollo';
import type { GeoPoint, MapEntity } from '@/types/entities';
import { renameEntityIds } from '@/core/elements/renameEntityId';
import { reconcileRoadBoundariesForRoadIds } from '@/core/elements/roadBoundary';
import { pointsToCurve } from '@/core/geometry/apolloCompile/conversions';
import type {
  AttributeRow,
  LaneAttributeRow,
  OtherAttributeRow,
  OverlapAttributeRow,
  RoadAttributeRow,
  SignalAttributeRow,
} from './types';

/** @public */
export interface AttributeMutationSuccess {
  ok: true;
  applied: number;
  entities: Map<string, MapEntity>;
}

/** @public */
export interface AttributeMutationFailure {
  ok: false;
  error: string;
}

export type AttributeMutationResult = AttributeMutationSuccess | AttributeMutationFailure;

interface PendingRename {
  oldId: string;
  newId: string;
  line: number;
}

function failure(error: string): AttributeMutationFailure {
  return { ok: false, error };
}

function boundaryWithMetadata(
  boundary: LaneBoundary,
  types: LaneBoundaryTypeEntry[] | undefined,
  virtualFlag: boolean | null | undefined,
): LaneBoundary {
  let next = boundary;
  if (types !== undefined) {
    next = {
      ...next,
      boundaryType: types.map((entry) =>
        entry.s !== undefined
          ? { s: entry.s, types: [...entry.types] }
          : { types: [...entry.types] },
      ),
    };
  }
  if (virtualFlag !== undefined) {
    if (virtualFlag === null) {
      if ('virtual' in next) {
        const cleared = { ...next };
        delete cleared.virtual;
        next = cleared;
      }
    } else {
      next = { ...next, virtual: virtualFlag };
    }
  }
  return next;
}

function laneFromRow(existing: LaneEntity, row: LaneAttributeRow): LaneEntity {
  const next: LaneEntity = {
    ...existing,
    type: row.type,
    turn: row.turn,
    direction: row.direction,
    leftBoundary: boundaryWithMetadata(
      existing.leftBoundary,
      row.leftBoundaryTypes,
      row.leftVirtual,
    ),
    rightBoundary: boundaryWithMetadata(
      existing.rightBoundary,
      row.rightBoundaryTypes,
      row.rightVirtual,
    ),
    junctionId: row.junctionId,
    predecessorIds: [...row.predecessorIds],
    successorIds: [...row.successorIds],
    leftNeighborForwardIds: [...row.leftNeighborForwardIds],
    rightNeighborForwardIds: [...row.rightNeighborForwardIds],
    leftNeighborReverseIds: [...row.leftNeighborReverseIds],
    rightNeighborReverseIds: [...row.rightNeighborReverseIds],
    selfReverseLaneIds: [...row.selfReverseLaneIds],
    overlapIds: [...row.overlapIds],
  };
  if (row.speedLimit !== undefined) next.speedLimit = row.speedLimit;
  else delete next.speedLimit;
  return next;
}

function signalFromRow(existing: SignalEntity, row: SignalAttributeRow): SignalEntity {
  const locationById = new Map(existing.subsignals.map((sub) => [sub.id, sub.location] as const));
  const subsignals: Subsignal[] = row.subsignals.map((sub, index) => {
    // Explicit x:y[:z] wins; otherwise keep geometry: match by id first, fall
    // back to the same positional slot so renaming an id does not drop location.
    const location =
      sub.location ?? locationById.get(sub.id) ?? existing.subsignals[index]?.location;
    return location !== undefined
      ? { id: sub.id, type: sub.type, location }
      : { id: sub.id, type: sub.type };
  });
  return {
    ...existing,
    type: row.type,
    signInfo: row.signInfo.map((type) => ({ type })),
    subsignals,
    ...(row.overlapIds !== undefined ? { overlapIds: [...row.overlapIds] } : {}),
    ...(row.stopLines !== undefined
      ? { stopLines: row.stopLines.map((curve) => pointsToCurve(curve.points)) }
      : {}),
  };
}

function withOverlapIds(entity: MapEntity, overlapIds: string[] | undefined): MapEntity {
  if (overlapIds === undefined || !('overlapIds' in entity)) return entity;
  const current = entity.overlapIds;
  if (
    Array.isArray(current) &&
    current.length === overlapIds.length &&
    current.every((id, index) => id === overlapIds[index])
  ) {
    return entity;
  }
  return { ...entity, overlapIds: [...overlapIds] };
}

/**
 * Apply the fields the parser emitted for the selected "other" entity type.
 * Column applicability is decided once in the parser spec, so only fields that
 * belong to each entity's scalar surface reach this switch.
 */
function updateOtherAttributes(existing: MapEntity, row: OtherAttributeRow): MapEntity {
  const { fields } = row;
  switch (existing.entityType) {
    case 'stopSign': {
      if (!('type' in fields)) return existing;
      if (fields.type === null || fields.type === undefined) {
        if (!('type' in existing)) return existing;
        const next: StopSignEntity = { ...existing };
        delete next.type;
        return next;
      }
      if (existing.type === fields.type) return existing;
      return { ...existing, type: fields.type as StopSignType };
    }
    case 'junction': {
      if (!('type' in fields)) return existing;
      if (fields.type === null || fields.type === undefined) {
        if (!('type' in existing)) return existing;
        const next: JunctionEntity = { ...existing };
        delete next.type;
        return next;
      }
      if (existing.type === fields.type) return existing;
      return { ...existing, type: fields.type as JunctionType };
    }
    case 'barrierGate': {
      if (!('type' in fields) || typeof fields.type !== 'string') return existing;
      if (existing.type === fields.type) return existing;
      return { ...existing, type: fields.type as BarrierGateType };
    }
    case 'parkingSpace': {
      if (fields.heading === undefined || existing.heading === fields.heading) return existing;
      return { ...existing, heading: fields.heading };
    }
    case 'area': {
      let next: AreaEntity = existing;
      if ('type' in fields && typeof fields.type === 'string' && next.type !== fields.type) {
        next = { ...next, type: fields.type as AreaType };
      }
      if ('name' in fields) {
        if (fields.name === null || fields.name === undefined) {
          if ('name' in next) {
            const cleared: AreaEntity = { ...next };
            delete cleared.name;
            next = cleared;
          }
        } else if (next.name !== fields.name) {
          next = { ...next, name: fields.name };
        }
      }
      return next;
    }
    case 'rsu': {
      if (!('junctionId' in fields)) return existing;
      const junctionId = fields.junctionId ?? null;
      if (existing.junctionId === junctionId) return existing;
      return { ...existing, junctionId };
    }
    default:
      return existing;
  }
}

function updateOtherEntity(existing: MapEntity, row: OtherAttributeRow): MapEntity {
  return withOverlapIds(updateOtherAttributes(existing, row), row.fields.overlapIds);
}

function resolveRoadInternalId(
  current: ReadonlyMap<string, MapEntity>,
  next: ReadonlyMap<string, MapEntity>,
  wireId: string,
): string {
  const currentDirect = current.get(wireId);
  if (currentDirect?.entityType === 'road') return wireId;
  const nextDirect = next.get(wireId);
  if (!currentDirect && nextDirect?.entityType === 'road') return wireId;
  for (const entity of next.values()) {
    if (entity.entityType === 'road' && entity._apolloId === wireId) return entity.id;
  }
  if (!nextDirect && !currentDirect) return wireId;
  let candidate = `${wireId}__road`;
  while (next.has(candidate)) candidate += '_';
  return candidate;
}

function applyRoadRows(
  next: Map<string, MapEntity>,
  current: ReadonlyMap<string, MapEntity>,
  rows: readonly RoadAttributeRow[],
): string | null {
  for (const row of rows) {
    const internalId = resolveRoadInternalId(current, next, row.id);
    const existingRoadValue = current.get(internalId);
    const existingRoad = existingRoadValue?.entityType === 'road' ? existingRoadValue : undefined;
    const previousById = new Map<string, RoadSection>();
    if (existingRoad) {
      for (const section of existingRoad.sections) {
        if (!previousById.has(section.id)) previousById.set(section.id, section);
      }
    }
    const sections: RoadSection[] = row.sections.map((section, index) => {
      const previous = previousById?.get(section.id) ?? existingRoad?.sections[index];
      const boundary = previous?.boundary;
      return {
        id: section.id,
        laneIds: [...section.laneIds],
        ...(boundary !== undefined ? { boundary } : {}),
      };
    });
    const apolloId = internalId !== row.id ? row.id : existingRoad?._apolloId;
    const road: RoadEntity = {
      id: internalId,
      entityType: 'road',
      sections,
      junctionId: row.junctionId,
      ...(row.type !== undefined ? { type: row.type } : {}),
      ...(apolloId !== undefined ? { _apolloId: apolloId } : {}),
    };
    next.set(internalId, road);
  }
  return null;
}

function cloneGeoPoint(point: GeoPoint): GeoPoint {
  return point.z !== undefined
    ? { x: point.x, y: point.y, z: point.z }
    : { x: point.x, y: point.y };
}

function applyOverlapRows(
  next: Map<string, MapEntity>,
  current: ReadonlyMap<string, MapEntity>,
  rows: readonly OverlapAttributeRow[],
): string | null {
  for (const row of rows) {
    const existing = current.get(row.id);
    if (existing && existing.entityType !== 'overlap') {
      return `Line ${row.line}: id "${row.id}" already exists as ${existing.entityType}.`;
    }
    const existingOverlap = existing?.entityType === 'overlap' ? existing : undefined;
    const previousRegions = new Map<string, RegionOverlapInfo>();
    if (existingOverlap) {
      for (const region of existingOverlap.regionOverlaps) {
        if (!previousRegions.has(region.id)) previousRegions.set(region.id, region);
      }
    }
    const regionOverlaps: RegionOverlapInfo[] = row.regionIds.map((id, regionIndex) => {
      const previous = previousRegions.get(id);
      const override = row.regionPolygons?.[regionIndex];
      const polygons =
        override !== undefined
          ? override.map((polygon) => ({ points: polygon.points.map(cloneGeoPoint) }))
          : (previous?.polygons ?? []);
      return { id, polygons };
    });
    const objects: ObjectOverlapInfo[] = row.objects.map((object) =>
      object.objectType === 'lane'
        ? {
            objectType: 'lane',
            objectId: object.objectId,
            laneOverlapInfo: { ...object.laneOverlapInfo },
          }
        : { ...object },
    );
    const overlap: OverlapEntity = {
      id: row.id,
      entityType: 'overlap',
      objects,
      regionOverlaps,
      ...(existingOverlap?._userOverrides !== undefined
        ? { _userOverrides: existingOverlap._userOverrides }
        : {}),
    };
    next.set(row.id, overlap);
  }
  return null;
}

function stripRemovedOverlapReferences(
  next: Map<string, MapEntity>,
  removedIds: ReadonlySet<string>,
): void {
  if (removedIds.size === 0) return;
  for (const [id, entity] of next) {
    if (!('overlapIds' in entity)) continue;
    const overlapIds = entity.overlapIds;
    if (!Array.isArray(overlapIds) || !overlapIds.some((oid) => removedIds.has(oid))) continue;
    next.set(id, { ...entity, overlapIds: overlapIds.filter((oid) => !removedIds.has(oid)) });
  }
}

function applyRoadBoundaryEdgeTypes(
  next: Map<string, MapEntity>,
  row: RoadAttributeRow,
): string | null {
  const specs = row.boundaryEdgeTypes;
  if (specs === undefined || specs.length === 0) return null;
  const entity = next.get(row.id);
  if (!entity || entity.entityType !== 'road') {
    return `Line ${row.line}: road "${row.id}" not found for boundaryEdgeTypes.`;
  }
  const sectionIndexById = new Map<string, number>();
  for (let index = 0; index < entity.sections.length; index++) {
    const sectionId = entity.sections[index]!.id;
    if (!sectionIndexById.has(sectionId)) sectionIndexById.set(sectionId, index);
  }
  const sections = entity.sections.slice();
  let sectionsChanged = false;
  for (const spec of specs) {
    const sectionIndex = sectionIndexById.get(spec.sectionId);
    if (sectionIndex === undefined) {
      return `Line ${row.line}: road "${row.id}" has no section "${spec.sectionId}".`;
    }
    const section = sections[sectionIndex]!;
    const boundary = section.boundary;
    const holeKeys = Object.keys(spec.holes);
    if (!boundary) {
      if ((spec.outer && spec.outer.length > 0) || holeKeys.length > 0) {
        return `Line ${row.line}: section "${spec.sectionId}" has no boundary to type.`;
      }
      continue;
    }
    let outerEdges = boundary.outerPolygon.edges;
    let boundaryChanged = false;
    if (spec.outer !== undefined && spec.outer.length > 0) {
      if (outerEdges.length !== spec.outer.length) {
        return `Line ${row.line}: section "${spec.sectionId}" outer has ${outerEdges.length} edge(s) but ${spec.outer.length} type(s) specified.`;
      }
      outerEdges = outerEdges.map((edge, edgeIndex) => ({
        ...edge,
        type: spec.outer![edgeIndex]!,
      }));
      boundaryChanged = true;
    }
    let holes = boundary.holes;
    for (const key of holeKeys) {
      const holeIndex = Number(key);
      const hole = holes[holeIndex];
      if (!hole) {
        return `Line ${row.line}: section "${spec.sectionId}" has no hole ${holeIndex}.`;
      }
      const types = spec.holes[holeIndex] ?? [];
      if (types.length === 0) continue;
      if (hole.edges.length !== types.length) {
        return `Line ${row.line}: section "${spec.sectionId}" hole ${holeIndex} has ${hole.edges.length} edge(s) but ${types.length} type(s) specified.`;
      }
      holes = holes.map((candidate, index) =>
        index === holeIndex
          ? {
              ...candidate,
              edges: candidate.edges.map((edge, edgeIndex) => ({
                ...edge,
                type: types[edgeIndex]!,
              })),
            }
          : candidate,
      );
      boundaryChanged = true;
    }
    if (!boundaryChanged) continue;
    sections[sectionIndex] = {
      ...section,
      boundary: { ...boundary, outerPolygon: { edges: outerEdges }, holes },
    };
    sectionsChanged = true;
  }
  if (sectionsChanged) next.set(row.id, { ...entity, sections });
  return null;
}

function applyPositionalRows(
  kind: 'lane' | 'signal',
  next: Map<string, MapEntity>,
  current: ReadonlyMap<string, MapEntity>,
  rows: readonly (LaneAttributeRow | SignalAttributeRow)[],
  renames: PendingRename[],
): string | null {
  const existingList: MapEntity[] = [];
  for (const entity of current.values()) {
    if (entity.entityType !== kind) continue;
    existingList.push(entity);
    if (existingList.length === rows.length) break;
  }
  if (rows.length > existingList.length) {
    const row = rows[existingList.length]!;
    return `Line ${row.line}: ${kind} row ${existingList.length + 1} exceeds the ${existingList.length} existing ${kind}(s); draw them first.`;
  }
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    const existing = existingList[i]!;
    const updated =
      kind === 'lane'
        ? laneFromRow(existing as LaneEntity, row as LaneAttributeRow)
        : signalFromRow(existing as SignalEntity, row as SignalAttributeRow);
    next.set(existing.id, updated);
    if (row.id !== existing.id) renames.push({ oldId: existing.id, newId: row.id, line: row.line });
  }
  return null;
}

function applyOtherRows(
  next: Map<string, MapEntity>,
  current: ReadonlyMap<string, MapEntity>,
  rows: readonly OtherAttributeRow[],
  renames: PendingRename[],
): string | null {
  const entityType = rows[0]!.entityType;
  const existingList: MapEntity[] = [];
  for (const entity of current.values()) {
    if (entity.entityType !== entityType) continue;
    existingList.push(entity);
    if (existingList.length === rows.length) break;
  }
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    const existing = existingList[i];
    if (existing) {
      next.set(existing.id, updateOtherEntity(existing, row));
      if (row.id !== existing.id) {
        renames.push({ oldId: existing.id, newId: row.id, line: row.line });
      }
      continue;
    }
    if (entityType !== 'rsu') {
      return `Line ${row.line}: ${entityType} requires geometry and cannot be created from attributes only; draw it first.`;
    }
    if (next.has(row.id)) return `Line ${row.line}: id "${row.id}" already exists.`;
    const created: RSUEntity = {
      id: row.id,
      entityType: 'rsu',
      junctionId: row.fields.junctionId ?? null,
      overlapIds: [...(row.fields.overlapIds ?? [])],
    };
    next.set(row.id, created);
  }
  return null;
}

/**
 * Apply all id renames in one batch pass. The core renames validate against
 * the final mapping (swaps/chains succeed) and plan derived overlap/region ids
 * once; a rejected rename is mapped back to the initiating row line.
 */
function applyRenames(
  next: Map<string, MapEntity>,
  renames: readonly PendingRename[],
): { ok: true; entities: Map<string, MapEntity> } | AttributeMutationFailure {
  if (renames.length === 0) return { ok: true, entities: next };
  const mapping = new Map<string, string>();
  const lineByOldId = new Map<string, number>();
  for (const rename of renames) {
    if (rename.oldId === rename.newId) continue;
    mapping.set(rename.oldId, rename.newId);
    lineByOldId.set(rename.oldId, rename.line);
  }
  if (mapping.size === 0) return { ok: true, entities: next };
  const outcome = renameEntityIds(next, mapping);
  if (!outcome.ok) {
    const line = lineByOldId.get(outcome.oldId) ?? 0;
    return failure(
      `Line ${line}: cannot rename "${outcome.oldId}" to "${outcome.newId}": ${outcome.rejected}.`,
    );
  }
  return { ok: true, entities: outcome.entities };
}

/**
 * Apply parsed rows to `current` atomically. `rows` must be the non-empty,
 * single-kind output of `parseAttributesTsv`; map-dependent checks (missing
 * entities, collisions with existing non-row entities, boundary shapes) are
 * validated here. Returns the new map only when every row succeeds and never
 * mutates `current`.
 */
export function applyAttributeRows(
  current: ReadonlyMap<string, MapEntity>,
  rows: readonly AttributeRow[],
): AttributeMutationResult {
  const first = rows[0]!;
  const kind = first.kind;
  const next = new Map(current);
  const renames: PendingRename[] = [];
  let error: string | null;
  if (kind === 'road') {
    const roadRows = rows as readonly RoadAttributeRow[];
    error = applyRoadRows(next, current, roadRows);
    if (!error) {
      const internalIds = roadRows.map((row) => resolveRoadInternalId(current, next, row.id));
      const roadIds = new Set(internalIds);
      // Attribute-only creation/membership edits never enter the mutation
      // pipeline, so derive boundaries for the touched roads explicitly on the
      // cloned map before it is committed. Equivalent existing boundaries stay
      // verbatim; sections without lanes keep no boundary.
      reconcileRoadBoundariesForRoadIds(next, roadIds);
      // Optional boundaryEdgeTypes overrides apply to the derived boundaries
      // (curve geometry preserved; edge counts must match exactly).
      for (let index = 0; index < roadRows.length; index += 1) {
        const row = roadRows[index]!;
        const internalId = internalIds[index]!;
        error = applyRoadBoundaryEdgeTypes(
          next,
          internalId === row.id ? row : { ...row, id: internalId },
        );
        if (error) break;
      }
    }
  } else if (kind === 'overlap') {
    const overlapRows = rows as readonly OverlapAttributeRow[];
    error = applyOverlapRows(next, current, overlapRows);
    if (!error) {
      // Overlap rows describe the complete overlap set: drop every existing
      // overlap entity not listed, and strip its id from participants' overlapIds.
      const rowIds = new Set(overlapRows.map((row) => row.id));
      const removedOverlapIds = new Set<string>();
      for (const entity of current.values()) {
        if (entity.entityType !== 'overlap' || rowIds.has(entity.id)) continue;
        removedOverlapIds.add(entity.id);
        next.delete(entity.id);
      }
      stripRemovedOverlapReferences(next, removedOverlapIds);
    }
  } else if (kind === 'lane' || kind === 'signal') {
    error = applyPositionalRows(
      kind,
      next,
      current,
      rows as readonly (LaneAttributeRow | SignalAttributeRow)[],
      renames,
    );
  } else {
    error = applyOtherRows(next, current, rows as readonly OtherAttributeRow[], renames);
  }
  if (error) return failure(error);
  const renamed = applyRenames(next, renames);
  if (!renamed.ok) return renamed;
  return { ok: true, applied: rows.length, entities: renamed.entities };
}
