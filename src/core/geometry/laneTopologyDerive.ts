import type { LaneEntity } from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import { METERS_PER_DEGREE } from '@/config/mapConstants';
import { pointInPolygon, segmentsCross } from './primitives';
import {
  NEIGHBOR_QUERY_PADDING_M,
  endpointKey,
  paddedLaneBBoxFromBBox,
  type Endpoint,
  type JunctionPolygon,
  type LaneGeometry,
  type LocalFrame,
  type TopologyIndices,
} from './laneTopologyIndex';

const NEIGHBOR_MIN_LATERAL_M = 1.0;
const NEIGHBOR_MAX_LATERAL_M = 8.0;
const NEIGHBOR_MIN_OVERLAP_RATIO = 0.5;
const PARALLEL_DOT_THRESHOLD = 0.95;

/**
 * `_userOverrides` sentinel that pins every derived topology field of a lane.
 * Imported maps set this on their lanes so official topology (including an
 * authored `junction_id: null` and intentionally one-sided neighbor arrays)
 * survives geometry edits and full reconciliation. It is editor-session only
 * and is never persisted to `editor_meta`.
 */
export const LANE_TOPOLOGY_OVERRIDE_PATH = 'topology';

/** Per-field override paths understood by topology reconciliation. */
export const LANE_TOPOLOGY_FIELDS = [
  'predecessorIds',
  'successorIds',
  'leftNeighborForwardIds',
  'rightNeighborForwardIds',
  'leftNeighborReverseIds',
  'rightNeighborReverseIds',
  'selfReverseLaneIds',
  'junctionId',
] as const;

export type LaneTopologyField = (typeof LANE_TOPOLOGY_FIELDS)[number];

const EMPTY_OVERRIDES: ReadonlySet<string> = new Set();

function topologyFieldOverridden(
  overrides: ReadonlySet<string>,
  field: LaneTopologyField,
): boolean {
  return overrides.has(LANE_TOPOLOGY_OVERRIDE_PATH) || overrides.has(field);
}

interface NeighborBuckets {
  lF: string[];
  rF: string[];
  lR: string[];
  rR: string[];
}

interface NeighborFrame {
  s: GeoPoint;
  frame: LocalFrame;
  aLen: number;
  lxA: number;
  lyA: number;
}

interface DerivedLaneTopology {
  pred: string[];
  succ: string[];
  selfReverse: string[];
  junctionId: string | null;
  neighbors: NeighborBuckets;
}

function polylineHitsPolygon(
  line: readonly [number, number][],
  polygon: readonly [number, number][],
): boolean {
  if (line.length < 2 || polygon.length < 3) return false;
  if (pointInPolygon(line[0]!, polygon)) return true;
  if (pointInPolygon(line[line.length - 1]!, polygon)) return true;
  for (let i = 0; i < line.length - 1; i++) {
    const a1 = line[i]!;
    const a2 = line[i + 1]!;
    for (let j = 0, k = polygon.length - 1; j < polygon.length; k = j++) {
      if (segmentsCross(a1, a2, polygon[k]!, polygon[j]!)) return true;
    }
  }
  return false;
}

function setEqual(a: readonly string[], b: readonly string[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  const seen = new Set(a);
  for (const id of b) if (!seen.has(id)) return false;
  return seen.size === b.length;
}

function derivePredSucc(
  lane: LaneEntity,
  s: GeoPoint,
  t: GeoPoint,
  startsByKey: ReadonlyMap<string, Endpoint[]>,
  endsByKey: ReadonlyMap<string, Endpoint[]>,
): { pred: string[]; succ: string[] } {
  const predIds = new Set<string>();
  for (const ep of endsByKey.get(endpointKey(s.x, s.y)) ?? []) {
    if (ep.laneId !== lane.id) predIds.add(ep.laneId);
  }
  const succIds = new Set<string>();
  for (const ep of startsByKey.get(endpointKey(t.x, t.y)) ?? []) {
    if (ep.laneId !== lane.id) succIds.add(ep.laneId);
  }
  return { pred: Array.from(predIds), succ: Array.from(succIds) };
}

function deriveSelfReverse(lane: LaneEntity, s: GeoPoint, t: GeoPoint, indices: TopologyIndices) {
  const sKey = endpointKey(s.x, s.y);
  const tKey = endpointKey(t.x, t.y);
  const result = new Set<string>();
  for (const ep of indices.endsByKey.get(sKey) ?? []) {
    if (ep.laneId === lane.id) continue;
    const other = indices.lanesById.get(ep.laneId);
    if (!other) continue;
    const os = indices.laneGeometry.get(other.id)?.start;
    if (os && endpointKey(os.x, os.y) === tKey) result.add(ep.laneId);
  }
  return Array.from(result);
}

function deriveJunctionId(
  centerline: readonly GeoPoint[],
  junctionPolygons: readonly JunctionPolygon[],
): string | null {
  const centralLine: [number, number][] = centerline.map((p) => [p.x, p.y]);
  for (const j of junctionPolygons) {
    if (j.polygon.length >= 3 && polylineHitsPolygon(centralLine, j.polygon)) return j.id;
  }
  return null;
}

function classifyNeighbor(
  ctx: NeighborFrame,
  otherGeometry: LaneGeometry,
): { isForward: boolean; isLeft: boolean } | null {
  const { s, frame, aLen, lxA, lyA } = ctx;
  const mPerLng = METERS_PER_DEGREE * Math.cos((s.y * Math.PI) / 180);
  const oStartX = (otherGeometry.start.x - s.x) * mPerLng;
  const oStartY = (otherGeometry.start.y - s.y) * METERS_PER_DEGREE;
  const oEndX = (otherGeometry.end.x - s.x) * mPerLng;
  const oEndY = (otherGeometry.end.y - s.y) * METERS_PER_DEGREE;
  const dx = oEndX - oStartX;
  const dy = oEndY - oStartY;
  const bLen = Math.hypot(dx, dy);
  if (bLen < 1e-3) return null;

  const cosTheta = (dx / bLen) * frame.ux + (dy / bLen) * frame.uy;
  const isForward =
    cosTheta > PARALLEL_DOT_THRESHOLD ? true : cosTheta < -PARALLEL_DOT_THRESHOLD ? false : null;
  if (isForward === null) return null;

  const oStartLon = oStartX * frame.ux + oStartY * frame.uy;
  const oEndLon = oEndX * frame.ux + oEndY * frame.uy;
  const bLonMin = Math.min(oStartLon, oEndLon);
  const bLonMax = Math.max(oStartLon, oEndLon);
  const overlap = Math.max(0, Math.min(aLen, bLonMax) - Math.max(0, bLonMin));
  const minLen = Math.min(aLen, bLonMax - bLonMin);
  if (minLen < 1e-3 || overlap < NEIGHBOR_MIN_OVERLAP_RATIO * minLen) return null;

  const midBX = (oStartX + oEndX) / 2;
  const midBY = (oStartY + oEndY) / 2;
  const latMid = midBX * lxA + midBY * lyA;
  const absLat = Math.abs(latMid);
  if (absLat < NEIGHBOR_MIN_LATERAL_M || absLat > NEIGHBOR_MAX_LATERAL_M) return null;
  return { isForward, isLeft: latMid > 0 };
}

function pushNeighbor(
  buckets: NeighborBuckets,
  id: string,
  cls: { isForward: boolean; isLeft: boolean },
) {
  if (cls.isForward) {
    if (cls.isLeft) buckets.lF.push(id);
    else buckets.rF.push(id);
  } else if (cls.isLeft) buckets.lR.push(id);
  else buckets.rR.push(id);
}

function deriveNeighbors(
  lane: LaneEntity,
  s: GeoPoint,
  frameA: LocalFrame,
  candidates: readonly LaneEntity[],
  indices: TopologyIndices,
): NeighborBuckets {
  const buckets: NeighborBuckets = { lF: [], rF: [], lR: [], rR: [] };
  const ctx: NeighborFrame = {
    s,
    frame: frameA,
    aLen: Math.hypot(frameA.ex, frameA.ey),
    lxA: -frameA.uy,
    lyA: frameA.ux,
  };

  for (const other of candidates) {
    if (other.id === lane.id || !indices.frames.has(other.id)) continue;
    const otherGeometry = indices.laneGeometry.get(other.id);
    if (!otherGeometry) continue;
    const cls = classifyNeighbor(ctx, otherGeometry);
    if (cls) pushNeighbor(buckets, other.id, cls);
  }

  return {
    lF: Array.from(new Set(buckets.lF)),
    rF: Array.from(new Set(buckets.rF)),
    lR: Array.from(new Set(buckets.lR)),
    rR: Array.from(new Set(buckets.rR)),
  };
}

function candidateJunctions(indices: TopologyIndices, geom: LaneGeometry): JunctionPolygon[] {
  if (!geom.bbox || indices.junctionPolygons.length === 0) return [];
  const results: JunctionPolygon[] = [];
  for (const n of indices.junctionIndex.queryBBox(geom.bbox)) {
    const j = indices.junctionById.get(n.id);
    if (j) results.push(j);
  }
  return results.sort((a, b) => a.order - b.order);
}

function neighborCandidates(
  indices: TopologyIndices,
  lane: LaneEntity,
  geom: LaneGeometry,
): LaneEntity[] {
  const frameA = indices.frames.get(lane.id);
  if (!frameA || !geom.bbox) return [];
  const bbox = paddedLaneBBoxFromBBox(geom.bbox, geom.start.y, NEIGHBOR_QUERY_PADDING_M);
  const results: LaneEntity[] = [];
  for (const n of indices.laneIndex.queryBBox(bbox)) {
    const e = indices.lanesById.get(n.id);
    if (e && e.id !== lane.id) results.push(e);
  }
  return results;
}

function deriveLaneTopology(
  indices: TopologyIndices,
  lane: LaneEntity,
  geom: LaneGeometry,
): DerivedLaneTopology {
  const { start: s, end: t } = geom;
  const { pred, succ } = derivePredSucc(lane, s, t, indices.startsByKey, indices.endsByKey);
  const frameA = indices.frames.get(lane.id);
  return {
    pred,
    succ,
    selfReverse: deriveSelfReverse(lane, s, t, indices),
    junctionId: deriveJunctionId(geom.centerline, candidateJunctions(indices, geom)),
    neighbors: frameA
      ? deriveNeighbors(lane, s, frameA, neighborCandidates(indices, lane, geom), indices)
      : { lF: [], rF: [], lR: [], rR: [] },
  };
}

function laneNeedsUpdate(
  lane: LaneEntity,
  next: DerivedLaneTopology,
  overrides: ReadonlySet<string>,
): boolean {
  const { lF, rF, lR, rR } = next.neighbors;
  const changed: Array<[LaneTopologyField, boolean]> = [
    ['predecessorIds', !setEqual(lane.predecessorIds, next.pred)],
    ['successorIds', !setEqual(lane.successorIds, next.succ)],
    ['selfReverseLaneIds', !setEqual(lane.selfReverseLaneIds, next.selfReverse)],
    ['junctionId', lane.junctionId !== next.junctionId],
    ['leftNeighborForwardIds', !setEqual(lane.leftNeighborForwardIds, lF)],
    ['rightNeighborForwardIds', !setEqual(lane.rightNeighborForwardIds, rF)],
    ['leftNeighborReverseIds', !setEqual(lane.leftNeighborReverseIds, lR)],
    ['rightNeighborReverseIds', !setEqual(lane.rightNeighborReverseIds, rR)],
  ];
  return changed.some(
    ([field, isChanged]) => isChanged && !topologyFieldOverridden(overrides, field),
  );
}

function updatedLane(
  lane: LaneEntity,
  next: DerivedLaneTopology,
  overrides: ReadonlySet<string>,
): LaneEntity {
  const { lF, rF, lR, rR } = next.neighbors;
  return {
    ...lane,
    predecessorIds: topologyFieldOverridden(overrides, 'predecessorIds')
      ? lane.predecessorIds
      : next.pred,
    successorIds: topologyFieldOverridden(overrides, 'successorIds')
      ? lane.successorIds
      : next.succ,
    selfReverseLaneIds: topologyFieldOverridden(overrides, 'selfReverseLaneIds')
      ? lane.selfReverseLaneIds
      : next.selfReverse,
    junctionId: topologyFieldOverridden(overrides, 'junctionId')
      ? lane.junctionId
      : next.junctionId,
    leftNeighborForwardIds: topologyFieldOverridden(overrides, 'leftNeighborForwardIds')
      ? lane.leftNeighborForwardIds
      : lF,
    rightNeighborForwardIds: topologyFieldOverridden(overrides, 'rightNeighborForwardIds')
      ? lane.rightNeighborForwardIds
      : rF,
    leftNeighborReverseIds: topologyFieldOverridden(overrides, 'leftNeighborReverseIds')
      ? lane.leftNeighborReverseIds
      : lR,
    rightNeighborReverseIds: topologyFieldOverridden(overrides, 'rightNeighborReverseIds')
      ? lane.rightNeighborReverseIds
      : rR,
  };
}

export function deriveChangesForLanes(
  indices: TopologyIndices,
  laneIds: Iterable<string>,
): Map<string, LaneEntity> {
  const changes = new Map<string, LaneEntity>();
  for (const laneId of laneIds) {
    const lane = indices.lanesById.get(laneId);
    if (!lane) continue;
    const geom = indices.laneGeometry.get(lane.id);
    if (!geom) continue;
    const overrideArr = lane._userOverrides;
    const overrides =
      overrideArr && overrideArr.length > 0 ? new Set(overrideArr) : EMPTY_OVERRIDES;
    const next = deriveLaneTopology(indices, lane, geom);
    if (laneNeedsUpdate(lane, next, overrides)) {
      changes.set(lane.id, updatedLane(lane, next, overrides));
    }
  }
  return changes;
}
