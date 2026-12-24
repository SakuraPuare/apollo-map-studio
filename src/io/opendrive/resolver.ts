import { makeProjection } from '@/io/proto/projection';
import type {
  LaneLocation,
  OpenDriveDocument,
  OpenDriveRoad,
  RoadLocation,
  RoadPose,
} from './types';
import {
  effectiveRoadLength,
  findNearestLane,
  laneCenterOffset,
  projectPointOntoRoad,
  roadPointToWorld,
} from './geometry';

export type { LaneLocation, RoadLocation, RoadPose } from './types';

export interface RoadNetworkResolver {
  hasRoad(roadId: string): boolean;
  hasLane(roadId: string, laneId: number): boolean;
  roadLength(roadId: string): number | null;
  resolveRoadPosition(roadId: string, s: number, t: number): RoadPose | null;
  resolveLanePosition(roadId: string, laneId: number, s: number, offset?: number): RoadPose | null;
  worldToRoad(x: number, y: number, roadId?: string): RoadLocation | null;
  worldToLane(x: number, y: number, roadId?: string, laneId?: number): LaneLocation | null;
}

function roadHasLane(road: OpenDriveRoad, laneId: number): boolean {
  for (const section of road.laneSections) {
    if (laneId === 0) {
      if (section.center) return true;
      continue;
    }
    const side = laneId > 0 ? section.left : section.right;
    if (side.some((lane) => lane.id === laneId)) return true;
  }
  return false;
}

function laneLocationAt(
  road: OpenDriveRoad,
  location: RoadLocation,
  laneId?: number,
): LaneLocation | null {
  if (laneId !== undefined) {
    const center = laneCenterOffset(road, laneId, location.s);
    if (center === null) return null;
    return {
      roadId: road.id,
      laneId,
      s: location.s,
      offset: location.t - center,
      heading: location.heading,
    };
  }
  const nearest = findNearestLane(road, location.s, location.t);
  if (!nearest) return null;
  return {
    roadId: road.id,
    laneId: nearest.laneId,
    s: location.s,
    offset: location.t - nearest.centerT,
    heading: location.heading,
  };
}

/**
 * Wrap a resolver so its world poses/inputs are transformed from one map
 * projection to another. Road-local (roadId/s/t) inputs stay untouched;
 * headings are preserved because UTM/tmerc projections are conformal.
 */
export function reprojectResolver(
  resolver: RoadNetworkResolver,
  fromProjString: string,
  toProjString: string,
): RoadNetworkResolver {
  const from = makeProjection(fromProjString);
  const to = makeProjection(toProjString);
  const forward = (x: number, y: number) => {
    const lonLat = from.toLonLat({ x, y });
    return to.fromLonLat(lonLat);
  };
  const inverse = (x: number, y: number) => {
    const lonLat = to.toLonLat({ x, y });
    return from.fromLonLat(lonLat);
  };
  const mapPose = (pose: RoadPose | null): RoadPose | null => {
    if (!pose) return pose;
    const next = forward(pose.x, pose.y);
    return { ...pose, x: next.x, y: next.y };
  };
  return {
    hasRoad: (roadId) => resolver.hasRoad(roadId),
    hasLane: (roadId, laneId) => resolver.hasLane(roadId, laneId),
    roadLength: (roadId) => resolver.roadLength(roadId),
    resolveRoadPosition: (roadId, s, t) => mapPose(resolver.resolveRoadPosition(roadId, s, t)),
    resolveLanePosition: (roadId, laneId, s, offset) =>
      mapPose(resolver.resolveLanePosition(roadId, laneId, s, offset)),
    worldToRoad: (x, y, roadId) => {
      const local = inverse(x, y);
      return resolver.worldToRoad(local.x, local.y, roadId);
    },
    worldToLane: (x, y, roadId, laneId) => {
      const local = inverse(x, y);
      return resolver.worldToLane(local.x, local.y, roadId, laneId);
    },
  };
}

export function createOpenDriveResolver(doc: OpenDriveDocument): RoadNetworkResolver {
  const roadById = new Map<string, OpenDriveRoad>();
  for (const road of doc.roads) roadById.set(road.id, road);

  const findRoad = (roadId: string): OpenDriveRoad | null => roadById.get(roadId) ?? null;

  return {
    hasRoad(roadId) {
      return roadById.has(roadId);
    },

    hasLane(roadId, laneId) {
      const road = findRoad(roadId);
      return road ? roadHasLane(road, laneId) : false;
    },

    roadLength(roadId) {
      const road = findRoad(roadId);
      return road ? effectiveRoadLength(road) : null;
    },

    resolveRoadPosition(roadId, s, t) {
      const road = findRoad(roadId);
      return road ? roadPointToWorld(road, s, t) : null;
    },

    resolveLanePosition(roadId, laneId, s, offset = 0) {
      const road = findRoad(roadId);
      if (!road) return null;
      const center = laneCenterOffset(road, laneId, s);
      if (center === null) return null;
      return roadPointToWorld(road, s, center + offset);
    },

    worldToRoad(x, y, roadId) {
      if (roadId !== undefined) {
        const road = findRoad(roadId);
        if (!road) return null;
        return projectPointOntoRoad(road, x, y).location;
      }
      let best: RoadLocation | null = null;
      let bestDistance = Infinity;
      for (const road of doc.roads) {
        const projection = projectPointOntoRoad(road, x, y);
        if (projection.distance < bestDistance) {
          bestDistance = projection.distance;
          best = projection.location;
        }
      }
      return best;
    },

    worldToLane(x, y, roadId, laneId) {
      if (roadId !== undefined) {
        const road = findRoad(roadId);
        if (!road) return null;
        const location = projectPointOntoRoad(road, x, y).location;
        return laneLocationAt(road, location, laneId);
      }
      let best: LaneLocation | null = null;
      let bestDistance = Infinity;
      for (const road of doc.roads) {
        if (laneId !== undefined && !roadHasLane(road, laneId)) continue;
        const projection = projectPointOntoRoad(road, x, y);
        if (projection.distance >= bestDistance) continue;
        const lane = laneLocationAt(road, projection.location, laneId);
        if (!lane) continue;
        bestDistance = projection.distance;
        best = lane;
      }
      return best;
    },
  };
}
