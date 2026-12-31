import type { LaneEntity, RoadEntity, RoadSection, RSUEntity } from '@/types/apollo';
import type { MapEntity } from '@/types/entities';

export type ParentTarget =
  | { kind: 'junction'; id: string }
  | { kind: 'road'; id: string }
  | { kind: 'roadSection'; roadId: string; sectionId: string }
  | { kind: 'none' };

export interface ReparentResult {
  changes: Map<string, MapEntity>;
  rejected?: string;
}

const EMPTY: ReparentResult = { changes: new Map() };

function rejected(reason: string): ReparentResult {
  return { changes: new Map(), rejected: reason };
}

function stripLaneFromAllSections(
  laneId: string,
  allEntities: ReadonlyMap<string, MapEntity>,
  exceptRoadId?: string,
): Map<string, RoadEntity> {
  const touched = new Map<string, RoadEntity>();
  for (const e of allEntities.values()) {
    if (e.entityType !== 'road') continue;
    if (exceptRoadId && e.id === exceptRoadId) continue;
    const road = e;
    let dirty = false;
    const sections: RoadSection[] = road.sections.map((s) => {
      const laneSet = new Set(s.laneIds);
      if (laneSet.has(laneId)) {
        dirty = true;
        return { ...s, laneIds: s.laneIds.filter((id) => id !== laneId) };
      }
      return s;
    });
    if (dirty) touched.set(road.id, { ...road, sections });
  }
  return touched;
}

type ReparentHandler = (
  child: MapEntity,
  target: ParentTarget,
  allEntities: ReadonlyMap<string, MapEntity>,
) => ReparentResult;

function resolveJunctionTarget(
  target: ParentTarget,
  allEntities: ReadonlyMap<string, MapEntity>,
): string | ReparentResult {
  const t = target as Extract<ParentTarget, { kind: 'junction' }>;
  const j = allEntities.get(t.id);
  if (j?.entityType !== 'junction') return rejected('target is not a junction');
  return t.id;
}

function laneRelocationChanges(
  lane: LaneEntity,
  nextJunctionId: string | null,
  allEntities: ReadonlyMap<string, MapEntity>,
): Map<string, MapEntity> {
  const changes = new Map<string, MapEntity>();
  if (lane.junctionId !== nextJunctionId && (nextJunctionId !== null || lane.junctionId)) {
    changes.set(lane.id, { ...lane, junctionId: nextJunctionId });
  }
  for (const [id, road] of stripLaneFromAllSections(lane.id, allEntities)) {
    changes.set(id, road);
  }
  return changes;
}

function handleLaneToJunction(
  child: MapEntity,
  target: ParentTarget,
  allEntities: ReadonlyMap<string, MapEntity>,
): ReparentResult {
  const junctionId = resolveJunctionTarget(target, allEntities);
  if (typeof junctionId !== 'string') return junctionId;
  return { changes: laneRelocationChanges(child as LaneEntity, junctionId, allEntities) };
}

function handleLaneToRoad(
  child: MapEntity,
  target: ParentTarget,
  allEntities: ReadonlyMap<string, MapEntity>,
): ReparentResult {
  const t = target as Extract<ParentTarget, { kind: 'road' }>;
  const r = allEntities.get(t.id);
  if (r?.entityType !== 'road') return rejected('target is not a road');
  const road = r;
  const sectionId = road.sections[0]?.id ?? `${road.id}_s0`;
  return reparent(child, { kind: 'roadSection', roadId: road.id, sectionId }, allEntities);
}

function handleLaneToRoadSection(
  child: MapEntity,
  target: ParentTarget,
  allEntities: ReadonlyMap<string, MapEntity>,
): ReparentResult {
  const t = target as Extract<ParentTarget, { kind: 'roadSection' }>;
  const r = allEntities.get(t.roadId);
  if (r?.entityType !== 'road') return rejected('target road missing');
  const road = r;
  const lane = child as LaneEntity;
  const changes = new Map<string, MapEntity>();

  if (lane.junctionId) {
    changes.set(lane.id, { ...lane, junctionId: null });
  }

  let alreadyThere = false;
  let mutatedSections = false;
  let sections: RoadSection[] = road.sections.map((s) => {
    const laneSet = new Set(s.laneIds);
    if (s.id === t.sectionId) {
      if (laneSet.has(lane.id)) {
        alreadyThere = true;
        return s;
      }
      mutatedSections = true;
      return { ...s, laneIds: [...s.laneIds, lane.id] };
    }
    if (laneSet.has(lane.id)) {
      mutatedSections = true;
      return { ...s, laneIds: s.laneIds.filter((id) => id !== lane.id) };
    }
    return s;
  });

  if (!alreadyThere && !sections.some((s) => s.id === t.sectionId)) {
    sections = [...sections, { id: t.sectionId, laneIds: [lane.id] }];
    mutatedSections = true;
  }

  if (alreadyThere && !mutatedSections && !lane.junctionId) return { changes };

  if (mutatedSections) {
    changes.set(road.id, { ...road, sections });
  }

  for (const [id, otherRoad] of stripLaneFromAllSections(lane.id, allEntities, road.id)) {
    changes.set(id, otherRoad);
  }

  return { changes };
}

function handleLaneToNone(
  child: MapEntity,
  _target: ParentTarget,
  allEntities: ReadonlyMap<string, MapEntity>,
): ReparentResult {
  return { changes: laneRelocationChanges(child as LaneEntity, null, allEntities) };
}

function handleEntityToJunction(
  child: MapEntity,
  target: ParentTarget,
  allEntities: ReadonlyMap<string, MapEntity>,
): ReparentResult {
  const junctionId = resolveJunctionTarget(target, allEntities);
  if (typeof junctionId !== 'string') return junctionId;
  const entity = child as RoadEntity | RSUEntity;
  if (entity.junctionId === junctionId) return EMPTY;
  return { changes: new Map([[entity.id, { ...entity, junctionId }]]) };
}

function handleEntityToNone(child: MapEntity): ReparentResult {
  const entity = child as RoadEntity | RSUEntity;
  if (!entity.junctionId) return EMPTY;
  return { changes: new Map([[entity.id, { ...entity, junctionId: null }]]) };
}

const HANDLERS: Record<string, ReparentHandler> = {
  'lane:junction': handleLaneToJunction,
  'lane:road': handleLaneToRoad,
  'lane:roadSection': handleLaneToRoadSection,
  'lane:none': handleLaneToNone,
  'road:junction': handleEntityToJunction,
  'road:none': handleEntityToNone,
  'rsu:junction': handleEntityToJunction,
  'rsu:none': handleEntityToNone,
};

export function reparent(
  child: MapEntity,
  target: ParentTarget,
  allEntities: ReadonlyMap<string, MapEntity>,
): ReparentResult {
  const key = `${child.entityType}:${target.kind}`;
  const handler = HANDLERS[key];
  if (!handler) return rejected(`cannot reparent ${child.entityType} → ${target.kind}`);
  return handler(child, target, allEntities);
}

export function canReparent(
  child: MapEntity,
  target: ParentTarget,
  allEntities: ReadonlyMap<string, MapEntity>,
): boolean {
  return reparent(child, target, allEntities).rejected === undefined;
}
