import type { JunctionEntity, LaneEntity } from '@/types/apollo';
import type { GeoPoint, MapEntity } from '@/types/entities';
import { BBoxIndex, boundsOfPoints, type BoundsNode } from './bounds';
import {
  NEIGHBOR_QUERY_PADDING_M,
  buildLocalFrame,
  endpointKey,
  geometryForLane,
  paddedLaneBBoxFromBBox,
  type Endpoint,
  type LaneGeometry,
  type LocalFrame,
} from './laneTopologyGeometry';

export { NEIGHBOR_QUERY_PADDING_M, endpointKey, paddedLaneBBoxFromBBox };
export type { Endpoint, LaneGeometry, LocalFrame };
export { syncTopologyIndicesIncremental } from './laneTopologyCache';

export interface JunctionPolygon {
  id: string;
  polygon: [number, number][];
  order: number;
}

export interface TopologyIndices {
  lanes: LaneEntity[];
  laneGeometry: Map<string, LaneGeometry>;
  frames: Map<string, LocalFrame>;
  startsByKey: Map<string, Endpoint[]>;
  endsByKey: Map<string, Endpoint[]>;
  junctionPolygons: JunctionPolygon[];
  junctionById: Map<string, JunctionPolygon>;
  junctionIndex: BBoxIndex<BoundsNode>;
  junctionsById: Map<string, JunctionEntity>;
  lanesById: Map<string, LaneEntity>;
  laneIndex: BBoxIndex<BoundsNode>;
}

function pushEndpoint(map: Map<string, Endpoint[]>, ep: Endpoint): void {
  const key = endpointKey(ep.x, ep.y);
  const list = map.get(key);
  if (list) list.push(ep);
  else map.set(key, [ep]);
}

function collectEntities(entities: ReadonlyMap<string, MapEntity>) {
  const lanes: LaneEntity[] = [];
  const junctions: JunctionEntity[] = [];
  for (const e of entities.values()) {
    if (e.entityType === 'lane') lanes.push(e);
    else if (e.entityType === 'junction') junctions.push(e);
  }
  return { lanes, junctions };
}

function buildLaneIndices(lanes: readonly LaneEntity[]) {
  const laneGeometry = new Map<string, LaneGeometry>();
  const frames = new Map<string, LocalFrame>();
  const startsByKey = new Map<string, Endpoint[]>();
  const endsByKey = new Map<string, Endpoint[]>();

  for (const lane of lanes) {
    const geometry = geometryForLane(lane);
    if (!geometry) continue;
    laneGeometry.set(lane.id, geometry);
    pushEndpoint(startsByKey, {
      laneId: lane.id,
      isStart: true,
      x: geometry.start.x,
      y: geometry.start.y,
    });
    pushEndpoint(endsByKey, {
      laneId: lane.id,
      isStart: false,
      x: geometry.end.x,
      y: geometry.end.y,
    });
    const frame = buildLocalFrame(geometry.start, geometry.end);
    if (frame) frames.set(lane.id, frame);
  }

  return { laneGeometry, frames, startsByKey, endsByKey };
}

function buildJunctionPolygons(junctions: readonly JunctionEntity[]): JunctionPolygon[] {
  return junctions.map((j, order) => ({
    id: j.id,
    polygon: j.polygon.points.map((p) => [p.x, p.y] as [number, number]),
    order,
  }));
}

function buildLaneIndex(laneGeometry: ReadonlyMap<string, LaneGeometry>): BBoxIndex<BoundsNode> {
  const nodes: BoundsNode[] = [];
  for (const [id, geometry] of laneGeometry) {
    if (geometry.bbox && geometry.centerline.length >= 2) {
      nodes.push({ id, ...geometry.bbox });
    }
  }
  const index = new BBoxIndex<BoundsNode>();
  index.build(nodes);
  return index;
}

function buildJunctionIndex(junctions: readonly JunctionEntity[]): BBoxIndex<BoundsNode> {
  const nodes: BoundsNode[] = [];
  for (const junction of junctions) {
    if (junction.polygon.points.length < 3) continue;
    const bbox = boundsOfPoints(junction.polygon.points);
    if (bbox) nodes.push({ id: junction.id, ...bbox });
  }
  const index = new BBoxIndex<BoundsNode>();
  index.build(nodes);
  return index;
}

export function buildTopologyIndices(entities: ReadonlyMap<string, MapEntity>): TopologyIndices {
  const { lanes, junctions } = collectEntities(entities);
  const laneParts = buildLaneIndices(lanes);
  const junctionPolygons = buildJunctionPolygons(junctions);
  const junctionById = new Map(junctionPolygons.map((junction) => [junction.id, junction]));
  const junctionsById = new Map(junctions.map((junction) => [junction.id, junction]));
  const lanesById = new Map(lanes.map((lane) => [lane.id, lane]));

  return {
    lanes,
    junctionPolygons,
    junctionById,
    junctionsById,
    lanesById,
    laneIndex: buildLaneIndex(laneParts.laneGeometry),
    junctionIndex: buildJunctionIndex(junctions),
    ...laneParts,
  };
}

function addEndpointPeers(indices: TopologyIndices, point: GeoPoint, affected: Set<string>) {
  const key = endpointKey(point.x, point.y);
  for (const ep of indices.startsByKey.get(key) ?? []) affected.add(ep.laneId);
  for (const ep of indices.endsByKey.get(key) ?? []) affected.add(ep.laneId);
}

function addSpatialLanePeers(
  indices: TopologyIndices,
  geometry: LaneGeometry,
  affected: Set<string>,
) {
  if (!geometry.bbox) return;
  const padded = paddedLaneBBoxFromBBox(geometry.bbox, geometry.start.y, NEIGHBOR_QUERY_PADDING_M);
  for (const node of indices.laneIndex.queryBBox(padded)) affected.add(node.id);
}

function addLanePeers(indices: TopologyIndices, lane: LaneEntity, affected: Set<string>) {
  affected.add(lane.id);
  const geometry = indices.laneGeometry.get(lane.id);
  if (!geometry) return;
  addEndpointPeers(indices, geometry.start, affected);
  addEndpointPeers(indices, geometry.end, affected);
  addSpatialLanePeers(indices, geometry, affected);
}

function addPreviousLanePeers(indices: TopologyIndices, lane: LaneEntity, affected: Set<string>) {
  affected.add(lane.id);
  const geometry = geometryForLane(lane);
  if (!geometry) return;
  addEndpointPeers(indices, geometry.start, affected);
  addEndpointPeers(indices, geometry.end, affected);
  addSpatialLanePeers(indices, geometry, affected);
}

function addJunctionLanePeers(
  indices: TopologyIndices,
  junction: JunctionEntity,
  affected: Set<string>,
) {
  const bbox = boundsOfPoints(junction.polygon.points);
  if (!bbox) return;
  for (const node of indices.laneIndex.queryBBox(bbox)) affected.add(node.id);
}

function junctionEntityFromPolygon(junction: JunctionPolygon): JunctionEntity {
  return {
    id: junction.id,
    entityType: 'junction',
    polygon: { points: junction.polygon.map(([x, y]) => ({ x, y })) },
    overlapIds: [],
  } as JunctionEntity;
}

function markDirtyJunctionLanes(
  indices: TopologyIndices,
  dirtyJunctionIds: ReadonlySet<string>,
  affected: Set<string>,
): void {
  for (const lane of indices.lanes) {
    if (lane.junctionId && dirtyJunctionIds.has(lane.junctionId)) affected.add(lane.id);
  }
}

export function collectAffectedLanes(
  indices: TopologyIndices,
  dirtyIds: ReadonlySet<string>,
  previousEntities?: ReadonlyMap<string, MapEntity>,
): Set<string> {
  const affected = new Set<string>();
  const dirtyJunctionIds = new Set<string>();

  for (const id of dirtyIds) {
    const current = indices.lanesById.get(id);
    const previous = previousEntities?.get(id);
    if (current) addLanePeers(indices, current, affected);
    if (previous?.entityType === 'lane') addPreviousLanePeers(indices, previous, affected);
    if (previous?.entityType === 'junction') {
      dirtyJunctionIds.add(previous.id);
      addJunctionLanePeers(indices, previous, affected);
    }
  }

  for (const id of dirtyIds) {
    const junction = indices.junctionById.get(id);
    if (!junction) continue;
    dirtyJunctionIds.add(id);
    addJunctionLanePeers(indices, junctionEntityFromPolygon(junction), affected);
  }

  if (dirtyJunctionIds.size > 0) markDirtyJunctionLanes(indices, dirtyJunctionIds, affected);

  return affected;
}
