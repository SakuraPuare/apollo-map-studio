import type { XmlNode } from './diagnostics';
import { attrRaw, childNode, childNodeList } from './diagnostics';
import { evaluatePolyline, projectOntoPolyline } from './geometry';
import type { ParamMap } from './parameters';
import { paramAttr, paramAttrBool, paramAttrNumber, readParameterDeclarations } from './parameters';
import type { PositionContext, PositionElement, ResolvedPosition, WorldPose } from './positionCore';
import {
  findPositionElement,
  report,
  unresolvedPlaceholder,
  worldPoseToApollo,
} from './positionCore';
import { resolveSimplePosition } from './positionRoad';

export type {
  EntityPose,
  LaneAnchor,
  PositionContext,
  ResolvedPosition,
  RoadAnchor,
  WorldPose,
} from './positionCore';
export { mapEntityRefName } from './positionCore';
export { unresolvedPlaceholder };

export function resolveTrajectoryPoints(
  trajectoryNode: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet = false,
): WorldPose[] | null {
  const scoped = readParameterDeclarations(trajectoryNode, params, path, ctx.diagnostics).params;
  const shape = childNode(trajectoryNode, 'Shape');
  const polyline = shape ? childNode(shape, 'Polyline') : undefined;
  if (!polyline) {
    report(ctx, quiet, 'UNRESOLVED_POSITION', path, 'Trajectory has no Polyline shape');
    return null;
  }
  const vertices = childNodeList(polyline, 'Vertex');
  if (vertices.length === 0) {
    report(ctx, quiet, 'UNRESOLVED_POSITION', path, 'Trajectory has no vertices');
    return null;
  }
  const points: WorldPose[] = [];
  for (const [index, vertex] of vertices.entries()) {
    const vertexPath = `${path}/Vertex[${index}]`;
    const found = findPositionElement(vertex);
    if (!found) {
      report(ctx, quiet, 'UNRESOLVED_POSITION', vertexPath, 'Trajectory vertex has no Position');
      return null;
    }
    const resolved = resolvePositionElement(
      found,
      ctx,
      scoped,
      `${vertexPath}/${found.kind}`,
      quiet,
    );
    if (!resolved.world) return null;
    points.push(resolved.world);
  }
  return points;
}

export function convertTrajectoryNode(
  trajectoryNode: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet = false,
): Record<string, unknown> | null {
  const scoped = readParameterDeclarations(trajectoryNode, params, path, ctx.diagnostics);
  const shape = childNode(trajectoryNode, 'Shape');
  const polyline = shape ? childNode(shape, 'Polyline') : undefined;
  if (!polyline) {
    report(ctx, quiet, 'UNRESOLVED_POSITION', path, 'Trajectory has no Polyline shape');
    return null;
  }
  const vertices = childNodeList(polyline, 'Vertex').map((vertex, index) => {
    const vertexPath = `${path}/Vertex[${index}]`;
    const found = findPositionElement(vertex);
    let position: Record<string, unknown>;
    if (!found) {
      report(ctx, quiet, 'UNRESOLVED_POSITION', vertexPath, 'Trajectory vertex has no Position');
      position = unresolvedPlaceholder();
    } else {
      position = convertPositionElement(vertex, ctx, scoped.params, vertexPath, quiet).json;
    }
    const out: Record<string, unknown> = { position };
    const time = paramAttrNumber(vertex, 'time', scoped.params, vertexPath, ctx.diagnostics);
    if (time !== undefined) out.time = time;
    return out;
  });
  const result: Record<string, unknown> = {};
  const name = paramAttr(trajectoryNode, 'name', scoped.params, path, ctx.diagnostics);
  if (name) result.name = name;
  const closed = paramAttrBool(trajectoryNode, 'closed', scoped.params, path, ctx.diagnostics);
  if (closed !== undefined) result.closed = closed;
  if (scoped.declarations.length > 0) result.parameterDeclarations = scoped.declarations;
  result.shape = { polyline: { vertices } };
  return result;
}

function findTrajectoryNode(node: XmlNode, ctx: PositionContext): XmlNode | null {
  const inline = childNode(node, 'Trajectory');
  if (inline) return inline;
  const ref = childNode(node, 'TrajectoryRef');
  if (ref) {
    const trajectory = childNode(ref, 'Trajectory');
    if (trajectory) return trajectory;
    const catalog = childNode(ref, 'CatalogReference');
    const entryName = catalog ? attrRaw(catalog, 'entryName') : undefined;
    if (entryName) return ctx.trajectories.get(entryName) ?? null;
  }
  const attrName = attrRaw(node, 'trajectoryRef') ?? attrRaw(node, 'name');
  if (attrName) return ctx.trajectories.get(attrName) ?? null;
  return null;
}

function resolveTrajectoryPosition(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet: boolean,
): ResolvedPosition {
  const trajectory = findTrajectoryNode(node, ctx);
  if (!trajectory) {
    report(
      ctx,
      quiet,
      'UNRESOLVED_POSITION',
      path,
      'TrajectoryPosition does not reference an inline or named Trajectory',
    );
    return { world: null, kind: 'TrajectoryPosition' };
  }
  const points = resolveTrajectoryPoints(trajectory, ctx, params, `${path}/Trajectory`, quiet);
  if (!points) return { world: null, kind: 'TrajectoryPosition' };
  const s = paramAttrNumber(node, 's', params, path, ctx.diagnostics) ?? 0;
  const t = paramAttrNumber(node, 't', params, path, ctx.diagnostics) ?? 0;
  const evaluated = evaluatePolyline(points, s, t);
  if (!evaluated) {
    report(
      ctx,
      quiet,
      'UNRESOLVED_POSITION',
      path,
      'TrajectoryPosition could not be evaluated along its trajectory',
    );
    return { world: null, kind: 'TrajectoryPosition' };
  }
  return { world: { x: evaluated.x, y: evaluated.y, h: evaluated.h }, kind: 'TrajectoryPosition' };
}

function findRouteNode(node: XmlNode, ctx: PositionContext): XmlNode | null {
  const inline = childNode(node, 'Route');
  if (inline) return inline;
  const ref = childNode(node, 'RouteRef');
  if (ref) {
    const route = childNode(ref, 'Route');
    if (route) return route;
    const catalog = childNode(ref, 'CatalogReference');
    const entryName = catalog ? attrRaw(catalog, 'entryName') : undefined;
    if (entryName) return ctx.routes.get(entryName) ?? null;
    const refName = attrRaw(ref, 'name') ?? attrRaw(ref, 'id');
    if (refName) return ctx.routes.get(refName) ?? null;
  }
  const attrName = attrRaw(node, 'routeRef') ?? attrRaw(node, 'name');
  if (attrName) return ctx.routes.get(attrName) ?? null;
  return null;
}

function routePoints(
  route: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet: boolean,
): WorldPose[] | null {
  const scoped = readParameterDeclarations(route, params, path, ctx.diagnostics).params;
  const waypoints = childNodeList(route, 'Waypoint');
  if (waypoints.length === 0) {
    report(ctx, quiet, 'UNRESOLVED_POSITION', path, 'Route has no Waypoint entries');
    return null;
  }
  const points: WorldPose[] = [];
  for (const [index, waypoint] of waypoints.entries()) {
    const waypointPath = `${path}/Waypoint[${index}]`;
    const found = findPositionElement(waypoint);
    if (!found) {
      report(ctx, quiet, 'UNRESOLVED_POSITION', waypointPath, 'Route waypoint has no Position');
      return null;
    }
    const resolved = resolvePositionElement(
      found,
      ctx,
      scoped,
      `${waypointPath}/${found.kind}`,
      quiet,
    );
    if (!resolved.world) return null;
    points.push(resolved.world);
  }
  return points;
}

function syntheticPositionFromAttrs(anchor: XmlNode): PositionElement | null {
  const synthetic: XmlNode = {};
  for (const [key, value] of Object.entries(anchor)) {
    if (key.startsWith('@_')) synthetic[key] = value;
  }
  if (attrRaw(synthetic, 'roadId') !== undefined) return { kind: 'RoadPosition', node: synthetic };
  if (attrRaw(synthetic, 'laneId') !== undefined) return { kind: 'LanePosition', node: synthetic };
  if (attrRaw(synthetic, 'x') !== undefined) return { kind: 'WorldPosition', node: synthetic };
  return null;
}

function anchorWorldPose(
  anchor: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet: boolean,
): WorldPose | null {
  const found = findPositionElement(anchor) ?? syntheticPositionFromAttrs(anchor);
  if (!found) {
    report(ctx, quiet, 'UNRESOLVED_POSITION', path, 'Route anchor has no supported Position');
    return null;
  }
  return resolvePositionElement(found, ctx, params, `${path}/${found.kind}`, quiet).world;
}

function routeAnchor(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet: boolean,
): WorldPose | null {
  const inRoute = childNode(node, 'InRoutePosition');
  if (!inRoute) {
    report(ctx, quiet, 'UNRESOLVED_POSITION', path, 'RoutePosition is missing InRoutePosition');
    return null;
  }
  for (const tag of ['FromRoadPosition', 'ToRoadPosition', 'PositionOfInterest']) {
    const anchor = childNode(inRoute, tag);
    if (!anchor) continue;
    const pose = anchorWorldPose(anchor, ctx, params, `${path}/InRoutePosition/${tag}`, quiet);
    if (pose) return pose;
  }
  return null;
}

function resolveRoutePosition(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet: boolean,
): ResolvedPosition {
  const route = findRouteNode(node, ctx);
  if (!route) {
    report(
      ctx,
      quiet,
      'UNRESOLVED_POSITION',
      path,
      'RoutePosition references a Route that is not defined inline or by name',
    );
    return { world: null, kind: 'RoutePosition' };
  }
  const points = routePoints(route, ctx, params, `${path}/Route`, quiet);
  if (!points) return { world: null, kind: 'RoutePosition' };
  const anchor = routeAnchor(node, ctx, params, path, quiet);
  if (!anchor) return { world: null, kind: 'RoutePosition' };
  const s = projectOntoPolyline(points, anchor.x, anchor.y);
  const evaluated = evaluatePolyline(points, s);
  if (!evaluated) {
    report(
      ctx,
      quiet,
      'UNRESOLVED_POSITION',
      path,
      'RoutePosition could not be evaluated along its route',
    );
    return { world: null, kind: 'RoutePosition' };
  }
  return { world: { x: evaluated.x, y: evaluated.y, h: evaluated.h }, kind: 'RoutePosition' };
}

export function resolvePositionElement(
  element: PositionElement,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet = false,
): ResolvedPosition {
  if (element.kind === 'RoutePosition') {
    return resolveRoutePosition(element.node, ctx, params, path, quiet);
  }
  if (element.kind === 'TrajectoryPosition') {
    return resolveTrajectoryPosition(element.node, ctx, params, path, quiet);
  }
  const simple = resolveSimplePosition(element, ctx, params, path, quiet);
  if (simple) return simple;
  report(ctx, quiet, 'UNSUPPORTED_POSITION', path, `Unsupported position type <${element.kind}>`);
  return { world: null, kind: element.kind };
}

export function resolvePositionContainer(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet = false,
): ResolvedPosition {
  const found = findPositionElement(node);
  if (!found) {
    report(ctx, quiet, 'UNRESOLVED_POSITION', path, 'No supported Position element was found');
    return { world: null, kind: 'unknown' };
  }
  return resolvePositionElement(found, ctx, params, `${path}/${found.kind}`, quiet);
}

export function convertPositionElement(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet = false,
): { json: Record<string, unknown>; resolved: ResolvedPosition } {
  const resolved = resolvePositionContainer(node, ctx, params, path, quiet);
  if (!resolved.world) return { json: unresolvedPlaceholder(), resolved };
  return { json: worldPoseToApollo(resolved.world), resolved };
}
