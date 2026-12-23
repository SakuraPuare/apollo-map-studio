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

export interface ResolvedTrajectoryEntry {
  node: XmlNode;
  baseParams: ParamMap;
  overrides?: ParamMap;
}

interface ResolvedRouteEntry {
  node: XmlNode;
  baseParams: ParamMap;
  overrides?: ParamMap;
}

interface EvaluatedTrajectory {
  points: (WorldPose | null)[];
  times: (number | undefined)[];
}

function sampleCurvaturePath(
  start: WorldPose,
  curvatureStart: number,
  curvatureEnd: number,
  length: number,
  times?: { start?: number; end?: number },
): { points: WorldPose[]; times: (number | undefined)[] } {
  const segments = Math.min(200, Math.max(2, Math.ceil(length / 1)));
  const curvatureDot = (curvatureEnd - curvatureStart) / length;
  const points: WorldPose[] = [];
  const timeValues: (number | undefined)[] = [];
  const push = (x: number, y: number, s: number): void => {
    const heading = start.h + curvatureStart * s + 0.5 * curvatureDot * s * s;
    const pose: WorldPose = { x, y, h: heading };
    if (start.z !== undefined) pose.z = start.z;
    points.push(pose);
    if (times?.start !== undefined && times?.end !== undefined) {
      timeValues.push(times.start + ((times.end - times.start) * s) / length);
    } else {
      timeValues.push(undefined);
    }
  };
  let x = start.x;
  let y = start.y;
  push(x, y, 0);
  const step = length / segments;
  for (let i = 1; i <= segments; i++) {
    const sMid = step * (i - 0.5);
    const midHeading = start.h + curvatureStart * sMid + 0.5 * curvatureDot * sMid * sMid;
    x += Math.cos(midHeading) * step;
    y += Math.sin(midHeading) * step;
    push(x, y, step * i);
  }
  return { points, times: timeValues };
}

function evaluatePolylineShape(
  polyline: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet: boolean,
): EvaluatedTrajectory | null {
  const vertices = childNodeList(polyline, 'Vertex');
  if (vertices.length === 0) {
    report(ctx, quiet, 'UNRESOLVED_POSITION', path, 'Trajectory has no vertices');
    return null;
  }
  const points: (WorldPose | null)[] = [];
  const times: (number | undefined)[] = [];
  for (const [index, vertex] of vertices.entries()) {
    const vertexPath = `${path}/Vertex[${index}]`;
    times.push(paramAttrNumber(vertex, 'time', params, vertexPath, ctx.diagnostics));
    const found = findPositionElement(vertex);
    if (!found) {
      report(ctx, quiet, 'UNRESOLVED_POSITION', vertexPath, 'Trajectory vertex has no Position');
      points.push(null);
      continue;
    }
    const resolved = resolvePositionElement(
      found,
      ctx,
      params,
      `${vertexPath}/${found.kind}`,
      quiet,
    );
    points.push(resolved.world);
  }
  return { points, times };
}

function evaluateClothoidShape(
  clothoid: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet: boolean,
): EvaluatedTrajectory | null {
  const found = findPositionElement(clothoid);
  let startPose: WorldPose | null;
  if (found) {
    const resolved = resolvePositionElement(found, ctx, params, `${path}/${found.kind}`, quiet);
    startPose = resolved.world;
  } else if (ctx.trajectoryStartPose) {
    startPose = ctx.trajectoryStartPose;
  } else {
    report(
      ctx,
      quiet,
      'UNRESOLVED_POSITION',
      path,
      'Clothoid trajectory is missing a start Position',
    );
    return null;
  }
  if (!startPose) return null;
  const length = paramAttrNumber(clothoid, 'length', params, path, ctx.diagnostics);
  if (length === undefined || length <= 0) {
    report(ctx, quiet, 'UNRESOLVED_POSITION', path, 'Clothoid trajectory has no positive length');
    return null;
  }
  const curvature = paramAttrNumber(clothoid, 'curvature', params, path, ctx.diagnostics) ?? 0;
  const curvatureDot =
    paramAttrNumber(clothoid, 'curvatureDot', params, path, ctx.diagnostics) ??
    paramAttrNumber(clothoid, 'curvaturePrime', params, path, ctx.diagnostics) ??
    0;
  const startTime = paramAttrNumber(clothoid, 'startTime', params, path, ctx.diagnostics);
  const stopTime = paramAttrNumber(clothoid, 'stopTime', params, path, ctx.diagnostics);
  const sampled = sampleCurvaturePath(
    startPose,
    curvature,
    curvature + curvatureDot * length,
    length,
    { start: startTime, end: stopTime },
  );
  return { points: sampled.points, times: sampled.times };
}

function evaluateClothoidSplineShape(
  spline: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet: boolean,
): EvaluatedTrajectory | null {
  const segments = childNodeList(spline, 'ClothoidSplineSegment');
  if (segments.length === 0) {
    report(ctx, quiet, 'UNRESOLVED_POSITION', path, 'ClothoidSpline has no segments');
    return null;
  }
  const points: WorldPose[] = [];
  let current: WorldPose | null = null;
  for (const [index, segment] of segments.entries()) {
    const segmentPath = `${path}/ClothoidSplineSegment[${index}]`;
    const startNode = childNode(segment, 'PositionStart');
    if (startNode) {
      const found = findPositionElement(startNode);
      if (!found) {
        report(
          ctx,
          quiet,
          'UNRESOLVED_POSITION',
          `${segmentPath}/PositionStart`,
          'ClothoidSplineSegment PositionStart has no Position',
        );
        return null;
      }
      const resolved = resolvePositionElement(
        found,
        ctx,
        params,
        `${segmentPath}/PositionStart/${found.kind}`,
        quiet,
      );
      if (!resolved.world) return null;
      current = resolved.world;
      const last = points[points.length - 1];
      if (!last || Math.hypot(last.x - current.x, last.y - current.y) > 1e-9) {
        points.push(current);
      }
    }
    if (!current) {
      if (ctx.trajectoryStartPose) {
        current = ctx.trajectoryStartPose;
        points.push(current);
      } else {
        report(
          ctx,
          quiet,
          'UNRESOLVED_POSITION',
          path,
          'ClothoidSpline first segment is missing PositionStart',
        );
        return null;
      }
    }
    const length = paramAttrNumber(segment, 'length', params, segmentPath, ctx.diagnostics);
    if (length === undefined || length <= 0) continue;
    const curvatureStart =
      paramAttrNumber(segment, 'curvatureStart', params, segmentPath, ctx.diagnostics) ?? 0;
    const curvatureEnd =
      paramAttrNumber(segment, 'curvatureEnd', params, segmentPath, ctx.diagnostics) ??
      curvatureStart;
    const hOffset = paramAttrNumber(segment, 'hOffset', params, segmentPath, ctx.diagnostics) ?? 0;
    const segmentStart = hOffset === 0 ? current : { ...current, h: current.h + hOffset };
    const sampled = sampleCurvaturePath(segmentStart, curvatureStart, curvatureEnd, length);
    if (points.length === 0 && sampled.points[0]) points.push(sampled.points[0]);
    for (let i = 1; i < sampled.points.length; i++) {
      const point = sampled.points[i];
      if (point) points.push(point);
    }
    current = sampled.points[sampled.points.length - 1] ?? current;
  }
  if (points.length < 2) {
    report(
      ctx,
      quiet,
      'UNRESOLVED_POSITION',
      path,
      'ClothoidSpline produced fewer than two points',
    );
    return null;
  }
  return { points, times: points.map(() => undefined) };
}

function knotVector(controlCount: number, degree: number): number[] {
  const knots: number[] = [];
  for (let i = 0; i <= degree; i++) knots.push(0);
  const interior = controlCount - degree - 1;
  for (let i = 1; i <= interior; i++) knots.push(i / (interior + 1));
  for (let i = 0; i <= degree; i++) knots.push(1);
  return knots;
}

function findKnotSpan(n: number, degree: number, u: number, knots: readonly number[]): number {
  if (u >= (knots[n + 1] ?? 1)) return n;
  if (u <= (knots[degree] ?? 0)) return degree;
  let low = degree;
  let high = n + 1;
  let mid = Math.floor((low + high) / 2);
  while (u < (knots[mid] ?? 0) || u >= (knots[mid + 1] ?? 1)) {
    if (u < (knots[mid] ?? 0)) high = mid;
    else low = mid;
    mid = Math.floor((low + high) / 2);
  }
  return mid;
}

function basisFunctions(
  span: number,
  u: number,
  degree: number,
  knots: readonly number[],
): number[] {
  const basis = new Array<number>(degree + 1).fill(0);
  const left = new Array<number>(degree + 1).fill(0);
  const right = new Array<number>(degree + 1).fill(0);
  basis[0] = 1;
  for (let j = 1; j <= degree; j++) {
    left[j] = u - (knots[span + 1 - j] ?? 0);
    right[j] = (knots[span + j] ?? 0) - u;
    let saved = 0;
    for (let r = 0; r < j; r++) {
      const denominator = (right[r + 1] ?? 0) + (left[j - r] ?? 0);
      const temp = denominator === 0 ? 0 : (basis[r] ?? 0) / denominator;
      basis[r] = saved + (right[r + 1] ?? 0) * temp;
      saved = (left[j - r] ?? 0) * temp;
    }
    basis[j] = saved;
  }
  return basis;
}

function evaluateNurbsShape(
  nurbs: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet: boolean,
): EvaluatedTrajectory | null {
  const order = paramAttrNumber(nurbs, 'order', params, path, ctx.diagnostics) ?? 4;
  const controlPoints = childNodeList(nurbs, 'ControlPoint');
  if (controlPoints.length < 2) {
    report(
      ctx,
      quiet,
      'UNRESOLVED_POSITION',
      path,
      'Nurbs trajectory needs at least two ControlPoint entries',
    );
    return null;
  }
  const positions: WorldPose[] = [];
  const weights: number[] = [];
  for (const [index, controlPoint] of controlPoints.entries()) {
    const pointPath = `${path}/ControlPoint[${index}]`;
    const found = findPositionElement(controlPoint);
    if (!found) {
      report(ctx, quiet, 'UNRESOLVED_POSITION', pointPath, 'Nurbs ControlPoint has no Position');
      return null;
    }
    const resolved = resolvePositionElement(
      found,
      ctx,
      params,
      `${pointPath}/${found.kind}`,
      quiet,
    );
    if (!resolved.world) return null;
    positions.push(resolved.world);
    weights.push(paramAttrNumber(controlPoint, 'weight', params, pointPath, ctx.diagnostics) ?? 1);
  }
  const degree = Math.max(1, Math.min(Math.floor(order) - 1, positions.length - 1));
  const knots = knotVector(positions.length, degree);
  const lastIndex = positions.length - 1;
  const sampleCount = Math.min(200, Math.max(20, positions.length * 12));
  const points: WorldPose[] = [];
  for (let sample = 0; sample <= sampleCount; sample++) {
    const u = sample / sampleCount;
    const span = findKnotSpan(lastIndex, degree, u, knots);
    const basis = basisFunctions(span, u, degree, knots);
    let weightedX = 0;
    let weightedY = 0;
    let weightedZ = 0;
    let weightSum = 0;
    let hasZ = false;
    for (let j = 0; j <= degree; j++) {
      const index = span - degree + j;
      const point = positions[index];
      if (!point) continue;
      const weighted = (basis[j] ?? 0) * (weights[index] ?? 1);
      weightedX += weighted * point.x;
      weightedY += weighted * point.y;
      weightSum += weighted;
      if (point.z !== undefined) {
        weightedZ += weighted * point.z;
        hasZ = true;
      }
    }
    if (weightSum === 0) continue;
    const pose: WorldPose = { x: weightedX / weightSum, y: weightedY / weightSum, h: 0 };
    if (hasZ) pose.z = weightedZ / weightSum;
    points.push(pose);
  }
  if (points.length === 0) {
    report(ctx, quiet, 'UNRESOLVED_POSITION', path, 'Nurbs trajectory produced no points');
    return null;
  }
  for (let i = 0; i < points.length; i++) {
    const previous = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    const point = points[i];
    if (!point || !previous || !next) continue;
    const dx = next.x - previous.x;
    const dy = next.y - previous.y;
    if (Math.abs(dx) + Math.abs(dy) > 1e-9) point.h = Math.atan2(dy, dx);
    else if (i > 0 && points[i - 1]) point.h = points[i - 1]!.h;
  }
  return { points, times: points.map(() => undefined) };
}

function evaluateTrajectoryShape(
  trajectoryNode: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet: boolean,
): EvaluatedTrajectory | null {
  const shape = childNode(trajectoryNode, 'Shape');
  if (!shape) {
    report(ctx, quiet, 'UNRESOLVED_POSITION', path, 'Trajectory has no Shape');
    return null;
  }
  const polyline = childNode(shape, 'Polyline');
  if (polyline) {
    return evaluatePolylineShape(polyline, ctx, params, `${path}/Shape/Polyline`, quiet);
  }
  const clothoid = childNode(shape, 'Clothoid');
  if (clothoid) {
    return evaluateClothoidShape(clothoid, ctx, params, `${path}/Shape/Clothoid`, quiet);
  }
  const spline = childNode(shape, 'ClothoidSpline');
  if (spline) {
    return evaluateClothoidSplineShape(spline, ctx, params, `${path}/Shape/ClothoidSpline`, quiet);
  }
  const nurbs = childNode(shape, 'Nurbs');
  if (nurbs) {
    return evaluateNurbsShape(nurbs, ctx, params, `${path}/Shape/Nurbs`, quiet);
  }
  report(
    ctx,
    quiet,
    'UNRESOLVED_POSITION',
    path,
    'Trajectory Shape has no supported geometry (Polyline/Clothoid/ClothoidSpline/Nurbs)',
  );
  return null;
}

export function resolveTrajectoryPoints(
  trajectoryNode: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet = false,
  overrides?: ParamMap,
): WorldPose[] | null {
  const scoped = readParameterDeclarations(
    trajectoryNode,
    params,
    path,
    ctx.diagnostics,
    overrides,
  ).params;
  const evaluated = evaluateTrajectoryShape(trajectoryNode, ctx, scoped, path, quiet);
  if (!evaluated) return null;
  const points: WorldPose[] = [];
  for (const point of evaluated.points) {
    if (!point) return null;
    points.push(point);
  }
  return points;
}

export function convertTrajectoryNode(
  trajectoryNode: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet = false,
  overrides?: ParamMap,
): Record<string, unknown> | null {
  const scoped = readParameterDeclarations(
    trajectoryNode,
    params,
    path,
    ctx.diagnostics,
    overrides,
  );
  const evaluated = evaluateTrajectoryShape(trajectoryNode, ctx, scoped.params, path, quiet);
  if (!evaluated) return null;
  const vertices = evaluated.points.map((pose, index) => {
    const out: Record<string, unknown> = {
      position: pose ? worldPoseToApollo(pose) : unresolvedPlaceholder(),
    };
    const time = evaluated.times[index];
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

function hasTrajectoryReference(node: XmlNode): boolean {
  return (
    childNode(node, 'Trajectory') !== undefined ||
    childNode(node, 'TrajectoryRef') !== undefined ||
    childNode(node, 'CatalogReference') !== undefined ||
    attrRaw(node, 'trajectoryRef') !== undefined ||
    attrRaw(node, 'name') !== undefined
  );
}

export function findTrajectoryEntry(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet = false,
): ResolvedTrajectoryEntry | null {
  const inline = childNode(node, 'Trajectory');
  if (inline) return { node: inline, baseParams: params };
  const ref = childNode(node, 'TrajectoryRef');
  if (ref) {
    const refTrajectory = childNode(ref, 'Trajectory');
    if (refTrajectory) return { node: refTrajectory, baseParams: params };
    const catalog = childNode(ref, 'CatalogReference');
    if (catalog) {
      if (!ctx.catalogs.hasSources) {
        const entryName = paramAttr(
          catalog,
          'entryName',
          params,
          `${path}/TrajectoryRef/CatalogReference`,
          ctx.diagnostics,
        );
        const named = entryName ? ctx.trajectories.get(entryName) : undefined;
        if (named) return { node: named, baseParams: params };
      }
      const resolved = ctx.catalogs.resolve(
        catalog,
        params,
        `${path}/TrajectoryRef/CatalogReference`,
        ctx.diagnostics,
        { catalogType: 'TrajectoryCatalog', quiet },
      );
      if (!resolved) return null;
      if (resolved.tag !== 'Trajectory') {
        ctx.diagnostics.warn(
          'UNRESOLVED_CATALOG',
          `${path}/TrajectoryRef/CatalogReference`,
          `Catalog entry "${resolved.catalogName}::${resolved.entryName}" is <${resolved.tag}>, expected <Trajectory>`,
        );
        return null;
      }
      return {
        node: resolved.node,
        baseParams: resolved.baseParams,
        overrides: resolved.overrides,
      };
    }
  }
  const directCatalog = childNode(node, 'CatalogReference');
  if (directCatalog) {
    if (!ctx.catalogs.hasSources) {
      const entryName = paramAttr(
        directCatalog,
        'entryName',
        params,
        `${path}/CatalogReference`,
        ctx.diagnostics,
      );
      const named = entryName ? ctx.trajectories.get(entryName) : undefined;
      if (named) return { node: named, baseParams: params };
    }
    const resolved = ctx.catalogs.resolve(
      directCatalog,
      params,
      `${path}/CatalogReference`,
      ctx.diagnostics,
      { catalogType: 'TrajectoryCatalog', quiet },
    );
    if (!resolved) return null;
    if (resolved.tag !== 'Trajectory') {
      ctx.diagnostics.warn(
        'UNRESOLVED_CATALOG',
        `${path}/CatalogReference`,
        `Catalog entry "${resolved.catalogName}::${resolved.entryName}" is <${resolved.tag}>, expected <Trajectory>`,
      );
      return null;
    }
    return { node: resolved.node, baseParams: resolved.baseParams, overrides: resolved.overrides };
  }
  const attrName = attrRaw(node, 'trajectoryRef') ?? attrRaw(node, 'name');
  if (attrName) {
    const named = ctx.trajectories.get(attrName);
    if (named) return { node: named, baseParams: params };
  }
  return null;
}

function resolveTrajectoryPosition(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet: boolean,
): ResolvedPosition {
  const entry = findTrajectoryEntry(node, ctx, params, path, quiet);
  if (!entry) {
    if (!hasTrajectoryReference(node)) {
      report(
        ctx,
        quiet,
        'UNRESOLVED_POSITION',
        path,
        'TrajectoryPosition does not reference an inline or named Trajectory',
      );
    }
    return { world: null, kind: 'TrajectoryPosition' };
  }
  const points = resolveTrajectoryPoints(
    entry.node,
    ctx,
    entry.baseParams,
    `${path}/Trajectory`,
    quiet,
    entry.overrides,
  );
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

function hasRouteReference(node: XmlNode): boolean {
  return (
    childNode(node, 'Route') !== undefined ||
    childNode(node, 'RouteRef') !== undefined ||
    attrRaw(node, 'routeRef') !== undefined ||
    attrRaw(node, 'name') !== undefined
  );
}

function resolveCatalogRouteEntry(
  catalog: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet: boolean,
): ResolvedRouteEntry | null {
  if (!ctx.catalogs.hasSources) {
    const entryName = paramAttr(catalog, 'entryName', params, path, ctx.diagnostics);
    const named = entryName ? ctx.routes.get(entryName) : undefined;
    if (named) return { node: named, baseParams: params };
  }
  const resolved = ctx.catalogs.resolve(catalog, params, path, ctx.diagnostics, {
    catalogType: 'RouteCatalog',
    quiet,
  });
  if (!resolved) return null;
  if (resolved.tag !== 'Route') {
    ctx.diagnostics.warn(
      'UNRESOLVED_CATALOG',
      path,
      `Catalog entry "${resolved.catalogName}::${resolved.entryName}" is <${resolved.tag}>, expected <Route>`,
    );
    return null;
  }
  return { node: resolved.node, baseParams: resolved.baseParams, overrides: resolved.overrides };
}

function findRouteEntry(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet: boolean,
): ResolvedRouteEntry | null {
  const inline = childNode(node, 'Route');
  if (inline) return { node: inline, baseParams: params };
  const ref = childNode(node, 'RouteRef');
  if (ref) {
    const refRoute = childNode(ref, 'Route');
    if (refRoute) return { node: refRoute, baseParams: params };
    const catalog = childNode(ref, 'CatalogReference');
    if (catalog) {
      return resolveCatalogRouteEntry(
        catalog,
        ctx,
        params,
        `${path}/RouteRef/CatalogReference`,
        quiet,
      );
    }
    const routeId = attrRaw(ref, 'routeId') ?? attrRaw(ref, 'name') ?? attrRaw(ref, 'id');
    if (routeId) {
      const named = ctx.routes.get(routeId);
      if (named) return { node: named, baseParams: params };
    }
  }
  const directCatalog = childNode(node, 'CatalogReference');
  if (directCatalog) {
    return resolveCatalogRouteEntry(directCatalog, ctx, params, `${path}/CatalogReference`, quiet);
  }
  const attrName = attrRaw(node, 'routeRef') ?? attrRaw(node, 'name');
  if (attrName) {
    const named = ctx.routes.get(attrName);
    if (named) return { node: named, baseParams: params };
  }
  return null;
}

function routePoints(
  route: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet: boolean,
  overrides?: ParamMap,
): WorldPose[] | null {
  const scoped = readParameterDeclarations(route, params, path, ctx.diagnostics, overrides).params;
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

/** Resolve the waypoints of an AssignRouteAction (inline Route or CatalogReference). */
export function resolveAssignRoutePoints(
  actionNode: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet = false,
): WorldPose[] | null {
  const entry = findRouteEntry(actionNode, ctx, params, path, quiet);
  if (!entry) {
    report(
      ctx,
      quiet,
      'UNRESOLVED_POSITION',
      path,
      'AssignRouteAction references a Route that is not defined inline or by name',
    );
    return null;
  }
  return routePoints(entry.node, ctx, entry.baseParams, `${path}/Route`, quiet, entry.overrides);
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

function routeAnchorArcLength(
  node: XmlNode,
  points: readonly WorldPose[],
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet: boolean,
): number | null {
  const inRoute = childNode(node, 'InRoutePosition');
  if (!inRoute) {
    report(ctx, quiet, 'UNRESOLVED_POSITION', path, 'RoutePosition is missing InRoutePosition');
    return null;
  }
  const inRoutePath = `${path}/InRoutePosition`;
  for (const tag of ['FromLaneCoordinates', 'ToLaneCoordinates']) {
    const coordinates = childNode(inRoute, tag);
    if (!coordinates) continue;
    const pathS = paramAttrNumber(
      coordinates,
      'pathS',
      params,
      `${inRoutePath}/${tag}`,
      ctx.diagnostics,
    );
    if (pathS !== undefined) return pathS;
  }
  const current = childNode(inRoute, 'CurrentPosition');
  if (current) {
    const laneCoordinates = childNode(current, 'PositionInLaneCoordinates');
    if (laneCoordinates) {
      const pathS = paramAttrNumber(
        laneCoordinates,
        'pathS',
        params,
        `${inRoutePath}/CurrentPosition/PositionInLaneCoordinates`,
        ctx.diagnostics,
      );
      if (pathS !== undefined) return pathS;
    }
  }
  for (const tag of [
    'PositionOfInterest',
    'FromRoadPosition',
    'ToRoadPosition',
    'CurrentPosition',
  ]) {
    const anchor = childNode(inRoute, tag);
    if (!anchor) continue;
    const pose = anchorWorldPose(anchor, ctx, params, `${inRoutePath}/${tag}`, quiet);
    if (pose) return projectOntoPolyline(points, pose.x, pose.y);
  }
  report(
    ctx,
    quiet,
    'UNRESOLVED_POSITION',
    inRoutePath,
    'InRoutePosition has no supported anchor (lane coordinates or road/position anchor)',
  );
  return null;
}

function resolveRoutePosition(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  quiet: boolean,
): ResolvedPosition {
  const entry = findRouteEntry(node, ctx, params, path, quiet);
  if (!entry) {
    if (!hasRouteReference(node)) {
      report(
        ctx,
        quiet,
        'UNRESOLVED_POSITION',
        path,
        'RoutePosition references a Route that is not defined inline or by name',
      );
    }
    return { world: null, kind: 'RoutePosition' };
  }
  const points = routePoints(
    entry.node,
    ctx,
    entry.baseParams,
    `${path}/Route`,
    quiet,
    entry.overrides,
  );
  if (!points) return { world: null, kind: 'RoutePosition' };
  const s = routeAnchorArcLength(node, points, ctx, params, path, quiet);
  if (s === null) return { world: null, kind: 'RoutePosition' };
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
