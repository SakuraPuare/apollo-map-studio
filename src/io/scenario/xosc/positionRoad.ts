import type { XmlNode } from './diagnostics';
import type { ParamMap } from './parameters';
import { paramAttr, paramAttrNumber } from './parameters';
import type {
  EntityPose,
  LaneAnchor,
  PositionContext,
  PositionElement,
  ResolvedPosition,
  RoadAnchor,
  WorldPose,
} from './positionCore';
import {
  applyOrientation,
  getReferencePose,
  readOrientation,
  report,
  resolveGeoPose,
  resolveRelativeCartesianPose,
  resolveWorldPose,
  roadPoseToWorld,
} from './positionCore';

function resolveRoadPose(
  roadId: string,
  s: number,
  t: number,
  ctx: PositionContext,
  path: string,
  quiet: boolean,
): { world: WorldPose; road: RoadAnchor } | null {
  const resolver = ctx.resolver;
  if (!resolver) {
    report(
      ctx,
      quiet,
      'UNRESOLVED_POSITION',
      path,
      `Road position requires a resolver (roadId="${roadId}")`,
    );
    return null;
  }
  if (!resolver.hasRoad(roadId)) {
    report(
      ctx,
      quiet,
      'UNRESOLVED_POSITION',
      path,
      `Road "${roadId}" was not found in the road network`,
    );
    return null;
  }
  try {
    const pose = resolver.resolveRoadPosition(roadId, s, t);
    if (!pose) {
      report(
        ctx,
        quiet,
        'UNRESOLVED_POSITION',
        path,
        `Road "${roadId}" could not be resolved at s=${s}, t=${t}`,
      );
      return null;
    }
    return { world: roadPoseToWorld(pose), road: { roadId, s, t } };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'resolver error';
    report(ctx, quiet, 'UNRESOLVED_POSITION', path, `Road "${roadId}" resolver failed: ${message}`);
    return null;
  }
}

function resolveLanePose(
  roadId: string,
  laneId: number,
  s: number,
  offset: number,
  ctx: PositionContext,
  path: string,
  quiet: boolean,
): { world: WorldPose; lane: LaneAnchor } | null {
  const resolver = ctx.resolver;
  if (!resolver) {
    report(
      ctx,
      quiet,
      'UNRESOLVED_POSITION',
      path,
      `Lane position requires a resolver (roadId="${roadId}")`,
    );
    return null;
  }
  if (!resolver.hasLane(roadId, laneId)) {
    report(
      ctx,
      quiet,
      'UNRESOLVED_POSITION',
      path,
      `Lane ${laneId} on road "${roadId}" was not found`,
    );
    return null;
  }
  try {
    const pose = resolver.resolveLanePosition(roadId, laneId, s, offset);
    if (!pose) {
      report(
        ctx,
        quiet,
        'UNRESOLVED_POSITION',
        path,
        `Lane ${laneId} on road "${roadId}" could not be resolved`,
      );
      return null;
    }
    return { world: roadPoseToWorld(pose), lane: { roadId, laneId, s, offset } };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'resolver error';
    report(ctx, quiet, 'UNRESOLVED_POSITION', path, `Lane resolver failed: ${message}`);
    return null;
  }
}

function worldToRoadAnchor(pose: EntityPose, ctx: PositionContext): RoadAnchor | null {
  if (!ctx.resolver) return null;
  try {
    const location = ctx.resolver.worldToRoad(pose.x, pose.y);
    return location ? { roadId: location.roadId, s: location.s, t: location.t } : null;
  } catch {
    return null;
  }
}

function worldToLaneAnchor(pose: EntityPose, ctx: PositionContext): LaneAnchor | null {
  if (!ctx.resolver) return null;
  try {
    const location = ctx.resolver.worldToLane(pose.x, pose.y);
    return location
      ? { roadId: location.roadId, laneId: location.laneId, s: location.s, offset: location.offset }
      : null;
  } catch {
    return null;
  }
}

function resolveRoadPositionNode(
  node: XmlNode,
  params: ParamMap,
  path: string,
  ctx: PositionContext,
  quiet: boolean,
): ResolvedPosition {
  const roadId = paramAttr(node, 'roadId', params, path, ctx.diagnostics);
  if (!roadId) {
    report(ctx, quiet, 'UNRESOLVED_POSITION', path, 'RoadPosition is missing roadId');
    return { world: null, kind: 'RoadPosition' };
  }
  const s = paramAttrNumber(node, 's', params, path, ctx.diagnostics) ?? 0;
  const t = paramAttrNumber(node, 't', params, path, ctx.diagnostics) ?? 0;
  const base = resolveRoadPose(roadId, s, t, ctx, path, quiet);
  if (!base) return { world: null, kind: 'RoadPosition' };
  const orientation = readOrientation(node, params, path, ctx.diagnostics);
  return {
    world: applyOrientation(base.world, orientation),
    road: base.road,
    kind: 'RoadPosition',
  };
}

function resolveRelativeRoadNode(
  node: XmlNode,
  params: ParamMap,
  path: string,
  ctx: PositionContext,
  quiet: boolean,
): ResolvedPosition {
  const entityRef = paramAttr(node, 'entityRef', params, path, ctx.diagnostics);
  const ref = getReferencePose(entityRef, ctx, path, quiet);
  if (!ref) return { world: null, kind: 'RelativeRoadPosition' };
  const refRoad = ref.road ?? worldToRoadAnchor(ref, ctx);
  if (!refRoad) {
    report(
      ctx,
      quiet,
      'UNRESOLVED_POSITION',
      path,
      `Could not determine road position of reference entity "${entityRef ?? ''}"`,
    );
    return { world: null, kind: 'RelativeRoadPosition' };
  }
  const ds = paramAttrNumber(node, 'ds', params, path, ctx.diagnostics) ?? 0;
  const dt = paramAttrNumber(node, 'dt', params, path, ctx.diagnostics) ?? 0;
  const base = resolveRoadPose(refRoad.roadId, refRoad.s + ds, refRoad.t + dt, ctx, path, quiet);
  if (!base) return { world: null, kind: 'RelativeRoadPosition' };
  const orientation = readOrientation(node, params, path, ctx.diagnostics);
  return {
    world: applyOrientation(base.world, orientation),
    road: base.road,
    kind: 'RelativeRoadPosition',
  };
}

function resolveLanePositionNode(
  node: XmlNode,
  params: ParamMap,
  path: string,
  ctx: PositionContext,
  quiet: boolean,
): ResolvedPosition {
  const roadId = paramAttr(node, 'roadId', params, path, ctx.diagnostics);
  const laneId = paramAttrNumber(node, 'laneId', params, path, ctx.diagnostics);
  if (!roadId || laneId === undefined) {
    report(ctx, quiet, 'UNRESOLVED_POSITION', path, 'LanePosition is missing roadId or laneId');
    return { world: null, kind: 'LanePosition' };
  }
  const s = paramAttrNumber(node, 's', params, path, ctx.diagnostics) ?? 0;
  const offset = paramAttrNumber(node, 'offset', params, path, ctx.diagnostics) ?? 0;
  const base = resolveLanePose(roadId, laneId, s, offset, ctx, path, quiet);
  if (!base) return { world: null, kind: 'LanePosition' };
  const orientation = readOrientation(node, params, path, ctx.diagnostics);
  return {
    world: applyOrientation(base.world, orientation),
    lane: base.lane,
    kind: 'LanePosition',
  };
}

function resolveRelativeLaneNode(
  node: XmlNode,
  params: ParamMap,
  path: string,
  ctx: PositionContext,
  quiet: boolean,
): ResolvedPosition {
  const entityRef = paramAttr(node, 'entityRef', params, path, ctx.diagnostics);
  const ref = getReferencePose(entityRef, ctx, path, quiet);
  if (!ref) return { world: null, kind: 'RelativeLanePosition' };
  const refLane = ref.lane ?? worldToLaneAnchor(ref, ctx);
  if (!refLane) {
    report(
      ctx,
      quiet,
      'UNRESOLVED_POSITION',
      path,
      `Could not determine lane position of reference entity "${entityRef ?? ''}"`,
    );
    return { world: null, kind: 'RelativeLanePosition' };
  }
  const dLane = paramAttrNumber(node, 'dLane', params, path, ctx.diagnostics) ?? 0;
  const ds = paramAttrNumber(node, 'ds', params, path, ctx.diagnostics) ?? 0;
  const offset = paramAttrNumber(node, 'offset', params, path, ctx.diagnostics) ?? 0;
  const base = resolveLanePose(
    refLane.roadId,
    refLane.laneId + dLane,
    refLane.s + ds,
    refLane.offset + offset,
    ctx,
    path,
    quiet,
  );
  if (!base) return { world: null, kind: 'RelativeLanePosition' };
  const orientation = readOrientation(node, params, path, ctx.diagnostics);
  return {
    world: applyOrientation(base.world, orientation),
    lane: base.lane,
    kind: 'RelativeLanePosition',
  };
}

export function resolveSimplePosition(
  element: PositionElement,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet: boolean,
): ResolvedPosition | null {
  switch (element.kind) {
    case 'WorldPosition':
      return {
        world: resolveWorldPose(element.node, params, path, ctx, quiet),
        kind: element.kind,
      };
    case 'GeoPosition':
      return { world: resolveGeoPose(element.node, params, path, ctx, quiet), kind: element.kind };
    case 'RelativeWorldPosition':
    case 'RelativeObjectPosition':
      return resolveRelativeCartesianPose(element.node, element.kind, params, path, ctx, quiet);
    case 'RoadPosition':
      return resolveRoadPositionNode(element.node, params, path, ctx, quiet);
    case 'RelativeRoadPosition':
      return resolveRelativeRoadNode(element.node, params, path, ctx, quiet);
    case 'LanePosition':
      return resolveLanePositionNode(element.node, params, path, ctx, quiet);
    case 'RelativeLanePosition':
      return resolveRelativeLaneNode(element.node, params, path, ctx, quiet);
    default:
      return null;
  }
}
