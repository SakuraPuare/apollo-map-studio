import type { JunctionEntity, LaneEntity } from '@/types/apollo';
import type { MapEntity } from '@/types/entities';
import { boundsOfPoints } from './bounds';
import {
  buildLocalFrame,
  endpointKey,
  geometryForLane,
  type Endpoint,
} from './laneTopologyGeometry';
import type { JunctionPolygon, TopologyIndices } from './laneTopologyIndex';

interface PatchContext {
  touchedStarts: Set<string>;
  touchedEnds: Set<string>;
  orderState: { nextJunctionOrder: number };
}

function pushEndpoint(map: Map<string, Endpoint[]>, ep: Endpoint): string {
  const key = endpointKey(ep.x, ep.y);
  const list = map.get(key);
  if (list) list.push(ep);
  else map.set(key, [ep]);
  return key;
}

function removeEndpoint(map: Map<string, Endpoint[]>, key: string, laneId: string): void {
  const bucket = map.get(key);
  if (!bucket) return;
  const next = bucket.filter((ep) => ep.laneId !== laneId);
  if (next.length === 0) map.delete(key);
  else map.set(key, next);
}

function removeLaneFromIndices(indices: TopologyIndices, id: string): number {
  const laneIndex = indices.lanes.findIndex((lane) => lane.id === id);
  if (laneIndex >= 0) indices.lanes.splice(laneIndex, 1);
  indices.lanesById.delete(id);
  const geometry = indices.laneGeometry.get(id);
  if (geometry) {
    removeEndpoint(indices.startsByKey, endpointKey(geometry.start.x, geometry.start.y), id);
    removeEndpoint(indices.endsByKey, endpointKey(geometry.end.x, geometry.end.y), id);
    indices.laneGeometry.delete(id);
  }
  indices.frames.delete(id);
  indices.laneIndex.remove(id);
  return laneIndex;
}

function addLaneToIndices(
  indices: TopologyIndices,
  lane: LaneEntity,
  touchedStarts: Set<string>,
  touchedEnds: Set<string>,
): void {
  indices.lanesById.set(lane.id, lane);
  const geometry = geometryForLane(lane);
  if (!geometry) return;
  indices.laneGeometry.set(lane.id, geometry);
  touchedStarts.add(
    pushEndpoint(indices.startsByKey, {
      laneId: lane.id,
      isStart: true,
      x: geometry.start.x,
      y: geometry.start.y,
    }),
  );
  touchedEnds.add(
    pushEndpoint(indices.endsByKey, {
      laneId: lane.id,
      isStart: false,
      x: geometry.end.x,
      y: geometry.end.y,
    }),
  );
  const frame = buildLocalFrame(geometry.start, geometry.end);
  if (frame) indices.frames.set(lane.id, frame);
  else indices.frames.delete(lane.id);
  if (geometry.bbox && geometry.centerline.length >= 2) {
    indices.laneIndex.set({ id: lane.id, ...geometry.bbox });
  } else {
    indices.laneIndex.remove(lane.id);
  }
}

function removeJunctionFromIndices(indices: TopologyIndices, id: string): void {
  indices.junctionsById.delete(id);
  indices.junctionById.delete(id);
  const existingIndex = indices.junctionPolygons.findIndex((junction) => junction.id === id);
  if (existingIndex >= 0) indices.junctionPolygons.splice(existingIndex, 1);
  indices.junctionIndex.remove(id);
}

function addJunctionToIndices(
  indices: TopologyIndices,
  junction: JunctionEntity,
  order: number,
): void {
  indices.junctionsById.set(junction.id, junction);
  const polygon = junction.polygon.points.map((p) => [p.x, p.y] as [number, number]);
  const entry: JunctionPolygon = { id: junction.id, polygon, order };
  indices.junctionById.set(junction.id, entry);
  indices.junctionPolygons.push(entry);
  if (junction.polygon.points.length >= 3) {
    const bbox = boundsOfPoints(junction.polygon.points);
    if (bbox) indices.junctionIndex.set({ id: junction.id, ...bbox });
    else indices.junctionIndex.remove(junction.id);
  } else {
    indices.junctionIndex.remove(junction.id);
  }
}

function sortTouchedEndpointBuckets(
  map: Map<string, Endpoint[]>,
  keys: ReadonlySet<string>,
  lanes: readonly LaneEntity[],
): void {
  let order: Map<string, number> | null = null;
  for (const key of keys) {
    const bucket = map.get(key);
    if (!bucket || bucket.length <= 1) continue;
    if (!order) {
      order = new Map<string, number>();
      for (let i = 0; i < lanes.length; i++) order.set(lanes[i]!.id, i);
    }
    const positions = order;
    bucket.sort(
      (a, b) =>
        (positions.get(a.laneId) ?? Number.MAX_SAFE_INTEGER) -
        (positions.get(b.laneId) ?? Number.MAX_SAFE_INTEGER),
    );
  }
}

function isUnchangedDirty(
  cachedLane: LaneEntity | undefined,
  cachedJunction: JunctionEntity | undefined,
  current: MapEntity | undefined,
): boolean {
  if (cachedLane && cachedLane === current) return true;
  if (cachedJunction && cachedJunction === current) return true;
  return !cachedLane && !cachedJunction && !current;
}

function removeCachedLane(
  indices: TopologyIndices,
  id: string,
  cachedLane: LaneEntity | undefined,
): number {
  if (!cachedLane) return -1;
  return removeLaneFromIndices(indices, id);
}

function removeCachedJunction(
  indices: TopologyIndices,
  id: string,
  cachedJunction: JunctionEntity | undefined,
): number | null {
  if (!cachedJunction) return null;
  const priorOrder = indices.junctionById.get(id)?.order ?? null;
  removeJunctionFromIndices(indices, id);
  return priorOrder;
}

function insertLaneAt(indices: TopologyIndices, lane: LaneEntity, priorIndex: number): void {
  if (priorIndex < 0 || priorIndex > indices.lanes.length) {
    indices.lanes.push(lane);
    return;
  }
  indices.lanes.splice(priorIndex, 0, lane);
}

function addCurrentEntity(
  indices: TopologyIndices,
  current: MapEntity | undefined,
  context: PatchContext,
  priorLaneIndex: number,
  priorJunctionOrder: number | null,
): void {
  if (!current) return;
  if (current.entityType === 'lane') {
    addLaneToIndices(indices, current, context.touchedStarts, context.touchedEnds);
    insertLaneAt(indices, current, priorLaneIndex);
    return;
  }
  if (current.entityType === 'junction') {
    const order = priorJunctionOrder ?? context.orderState.nextJunctionOrder++;
    addJunctionToIndices(indices, current, order);
  }
}

function patchDirtyEntity(
  indices: TopologyIndices,
  id: string,
  entities: ReadonlyMap<string, MapEntity>,
  context: PatchContext,
): void {
  const current = entities.get(id);
  const cachedLane = indices.lanesById.get(id);
  const cachedJunction = indices.junctionsById.get(id);
  if (isUnchangedDirty(cachedLane, cachedJunction, current)) return;
  const priorLaneIndex = removeCachedLane(indices, id, cachedLane);
  const priorJunctionOrder = removeCachedJunction(indices, id, cachedJunction);
  addCurrentEntity(indices, current, context, priorLaneIndex, priorJunctionOrder);
}

function nextJunctionOrder(indices: TopologyIndices): number {
  let max = -1;
  for (const junction of indices.junctionPolygons) {
    if (junction.order > max) max = junction.order;
  }
  return max + 1;
}

function applyDirtyIndices(
  indices: TopologyIndices,
  entities: ReadonlyMap<string, MapEntity>,
  dirtyIds: ReadonlySet<string>,
): void {
  const context: PatchContext = {
    touchedStarts: new Set<string>(),
    touchedEnds: new Set<string>(),
    orderState: { nextJunctionOrder: nextJunctionOrder(indices) },
  };
  for (const id of dirtyIds) patchDirtyEntity(indices, id, entities, context);
  sortTouchedEndpointBuckets(indices.startsByKey, context.touchedStarts, indices.lanes);
  sortTouchedEndpointBuckets(indices.endsByKey, context.touchedEnds, indices.lanes);
}

function matchCachedLane(
  cachedLane: LaneEntity,
  current: MapEntity | undefined,
  dirty: boolean,
  adopted: Array<[string, LaneEntity]>,
): boolean {
  if (dirty) return true;
  if (!current) return false;
  if (current.entityType !== 'lane') return false;
  if (current === cachedLane) return true;
  if (cachedLane.centralCurve !== current.centralCurve) return false;
  adopted.push([cachedLane.id, current]);
  return true;
}

function matchCachedJunction(
  cachedJunction: JunctionEntity,
  current: MapEntity | undefined,
  dirty: boolean,
): boolean {
  if (dirty) return true;
  if (!current) return false;
  if (current.entityType !== 'junction') return false;
  return current === cachedJunction;
}

function collectLaneAdoptions(
  indices: TopologyIndices,
  entities: ReadonlyMap<string, MapEntity>,
  dirtyIds: ReadonlySet<string>,
): Array<[string, LaneEntity]> | null {
  const adopted: Array<[string, LaneEntity]> = [];
  for (const [id, cachedLane] of indices.lanesById) {
    const current = entities.get(id);
    if (!matchCachedLane(cachedLane, current, dirtyIds.has(id), adopted)) return null;
  }
  return adopted;
}

function junctionsMatchCache(
  indices: TopologyIndices,
  entities: ReadonlyMap<string, MapEntity>,
  dirtyIds: ReadonlySet<string>,
): boolean {
  for (const [id, cachedJunction] of indices.junctionsById) {
    const current = entities.get(id);
    if (!matchCachedJunction(cachedJunction, current, dirtyIds.has(id))) return false;
  }
  return true;
}

function isNewLane(indices: TopologyIndices, id: string, dirtyIds: ReadonlySet<string>): boolean {
  return !indices.lanesById.has(id) && !dirtyIds.has(id);
}

function isNewJunction(
  indices: TopologyIndices,
  id: string,
  dirtyIds: ReadonlySet<string>,
): boolean {
  return !indices.junctionsById.has(id) && !dirtyIds.has(id);
}

function hasUncachedEntity(
  indices: TopologyIndices,
  entities: ReadonlyMap<string, MapEntity>,
  dirtyIds: ReadonlySet<string>,
): boolean {
  for (const entity of entities.values()) {
    if (entity.entityType === 'lane') {
      if (isNewLane(indices, entity.id, dirtyIds)) return true;
    } else if (entity.entityType === 'junction') {
      if (isNewJunction(indices, entity.id, dirtyIds)) return true;
    }
  }
  return false;
}

function validateCachedIndices(
  indices: TopologyIndices,
  entities: ReadonlyMap<string, MapEntity>,
  dirtyIds: ReadonlySet<string>,
): Array<[string, LaneEntity]> | null {
  const adopted = collectLaneAdoptions(indices, entities, dirtyIds);
  if (!adopted) return null;
  if (!junctionsMatchCache(indices, entities, dirtyIds)) return null;
  if (hasUncachedEntity(indices, entities, dirtyIds)) return null;
  return adopted;
}

function adoptLanes(indices: TopologyIndices, adopted: readonly [string, LaneEntity][]): void {
  if (adopted.length === 0) return;
  const replacements = new Map(adopted);
  for (let i = 0; i < indices.lanes.length; i++) {
    const lane = indices.lanes[i]!;
    const next = replacements.get(lane.id);
    if (!next) continue;
    indices.lanes[i] = next;
    indices.lanesById.set(lane.id, next);
  }
}

/**
 * Update cached topology indices in place for `dirtyIds`.
 * Returns false when the cache no longer matches `entities` and a full rebuild
 * is required (non-dirty entity changed, or a non-dirty lane geometry changed).
 */
export function syncTopologyIndicesIncremental(
  indices: TopologyIndices,
  entities: ReadonlyMap<string, MapEntity>,
  dirtyIds: ReadonlySet<string>,
): boolean {
  const adopted = validateCachedIndices(indices, entities, dirtyIds);
  if (!adopted) return false;
  adoptLanes(indices, adopted);
  applyDirtyIndices(indices, entities, dirtyIds);
  return true;
}
