import proj4 from 'proj4';
import type { RoadNetworkResolver, RoadPose } from '@/io/opendrive/resolver';
import { sanitizeProjString } from '@/io/proto/projection';
import type { CatalogContext } from './catalogs';
import type { DiagnosticCollector, XmlNode } from './diagnostics';
import { attrRaw, childNode } from './diagnostics';
import type { ParamMap } from './parameters';
import { paramAttr, paramAttrNumber } from './parameters';

const WGS84 = '+proj=longlat +datum=WGS84 +no_defs';

const POSITION_TYPES = [
  'WorldPosition',
  'RelativeWorldPosition',
  'RelativeObjectPosition',
  'RoadPosition',
  'RelativeRoadPosition',
  'LanePosition',
  'RelativeLanePosition',
  'RoutePosition',
  'TrajectoryPosition',
  'GeoPosition',
] as const;

export interface WorldPose {
  x: number;
  y: number;
  z?: number;
  h: number;
  p?: number;
  r?: number;
  v?: number;
}

export interface RoadAnchor {
  roadId: string;
  s: number;
  t: number;
}

export interface LaneAnchor {
  roadId: string;
  laneId: number;
  s: number;
  offset: number;
}

export interface EntityPose extends WorldPose {
  road?: RoadAnchor;
  lane?: LaneAnchor;
}

export interface ResolvedPosition {
  world: WorldPose | null;
  road?: RoadAnchor;
  lane?: LaneAnchor;
  kind: string;
}

export interface PositionContext {
  resolver?: RoadNetworkResolver;
  projString?: string;
  entityPoses: Map<string, EntityPose>;
  routes: Map<string, XmlNode>;
  trajectories: Map<string, XmlNode>;
  catalogs: CatalogContext;
  diagnostics: DiagnosticCollector;
  egoEntityName?: string;
  /** Actor pose used as the start of trajectories that omit an explicit start position. */
  trajectoryStartPose?: WorldPose;
  /** Raw entityRef of the actor a PrivateAction applies to (single-actor maneuver/init private). */
  actingEntityRef?: string;
  /**
   * Lane-id state used to rebase OpenSCENARIO AbsoluteTargetLane onto Apollo's
   * RelativeTargetLane. `null` records an actor whose lane cannot be determined.
   */
  actorLanes: Map<string, number | null>;
}

export interface PositionElement {
  kind: string;
  node: XmlNode;
}

export interface OrientationValues {
  h?: number;
  p?: number;
  r?: number;
  type?: 'relative' | 'absolute';
}

export function mapEntityRefName(name: string | undefined, ctx: PositionContext): string {
  if (!name) return '';
  return ctx.egoEntityName && name === ctx.egoEntityName ? 'Ego' : name;
}

export function findPositionElement(node: XmlNode): PositionElement | null {
  const wrapper = childNode(node, 'Position');
  if (wrapper) return findPositionElement(wrapper);
  for (const kind of POSITION_TYPES) {
    const child = childNode(node, kind);
    if (child) return { kind, node: child };
  }
  return null;
}

export function report(
  ctx: PositionContext,
  quiet: boolean,
  code: string,
  path: string,
  message: string,
): void {
  if (quiet) return;
  ctx.diagnostics.warn(code, path, message);
}

export function worldPoseToApollo(pose: WorldPose): Record<string, unknown> {
  const worldPosition: Record<string, unknown> = { x: pose.x, y: pose.y };
  if (pose.z !== undefined) worldPosition.z = pose.z;
  worldPosition.h = pose.h;
  if (pose.p !== undefined) worldPosition.p = pose.p;
  if (pose.r !== undefined) worldPosition.r = pose.r;
  if (pose.v !== undefined) worldPosition.v = pose.v;
  return { worldPosition };
}

export function unresolvedPlaceholder(): Record<string, unknown> {
  return { worldPosition: { x: 0, y: 0 } };
}

export function readOrientation(
  node: XmlNode,
  params: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): OrientationValues {
  const result: OrientationValues = {};
  const read = (source: XmlNode, sourcePath: string): void => {
    const h = paramAttrNumber(source, 'h', params, sourcePath, diagnostics);
    const p = paramAttrNumber(source, 'p', params, sourcePath, diagnostics);
    const r = paramAttrNumber(source, 'r', params, sourcePath, diagnostics);
    if (h !== undefined) result.h = h;
    if (p !== undefined) result.p = p;
    if (r !== undefined) result.r = r;
  };
  read(node, path);
  const orientation = childNode(node, 'Orientation');
  if (orientation) {
    read(orientation, `${path}/Orientation`);
    const type = attrRaw(orientation, 'type');
    if (type === 'relative' || type === 'absolute') result.type = type;
  }
  return result;
}

export function applyOrientation(pose: WorldPose, orientation: OrientationValues): WorldPose {
  const heading =
    orientation.type === 'absolute' ? (orientation.h ?? pose.h) : pose.h + (orientation.h ?? 0);
  const out: WorldPose = { ...pose, h: heading };
  if (orientation.p !== undefined) out.p = orientation.p;
  if (orientation.r !== undefined) out.r = orientation.r;
  return out;
}

export function roadPoseToWorld(pose: RoadPose): WorldPose {
  const world: WorldPose = { x: pose.x, y: pose.y, h: pose.h };
  if (pose.z !== undefined) world.z = pose.z;
  return world;
}

export function getReferencePose(
  entityRef: string | undefined,
  ctx: PositionContext,
  path: string,
  quiet: boolean,
): EntityPose | null {
  if (!entityRef) {
    report(ctx, quiet, 'UNRESOLVED_POSITION', path, 'Relative position is missing entityRef');
    return null;
  }
  const pose = ctx.entityPoses.get(entityRef);
  if (!pose) {
    report(
      ctx,
      quiet,
      'UNRESOLVED_POSITION',
      path,
      `Reference entity "${entityRef}" has no resolved pose`,
    );
    return null;
  }
  return pose;
}

export function entityReferencePose(
  node: XmlNode,
  params: ParamMap,
  path: string,
  ctx: PositionContext,
  quiet: boolean,
): { entityRef: string | undefined; ref: EntityPose | null } {
  const entityRef = paramAttr(node, 'entityRef', params, path, ctx.diagnostics);
  const ref = getReferencePose(entityRef, ctx, path, quiet);
  return { entityRef, ref };
}

export function resolveWorldPose(
  node: XmlNode,
  params: ParamMap,
  path: string,
  ctx: PositionContext,
  quiet: boolean,
): WorldPose | null {
  const x = paramAttrNumber(node, 'x', params, path, ctx.diagnostics);
  const y = paramAttrNumber(node, 'y', params, path, ctx.diagnostics);
  if (x === undefined || y === undefined) {
    report(ctx, quiet, 'UNRESOLVED_POSITION', path, 'WorldPosition is missing numeric x/y');
    return null;
  }
  const orientation = readOrientation(node, params, path, ctx.diagnostics);
  const pose: WorldPose = { x, y, h: orientation.h ?? 0 };
  const z = paramAttrNumber(node, 'z', params, path, ctx.diagnostics);
  const v = paramAttrNumber(node, 'v', params, path, ctx.diagnostics);
  if (z !== undefined) pose.z = z;
  if (v !== undefined) pose.v = v;
  if (orientation.p !== undefined) pose.p = orientation.p;
  if (orientation.r !== undefined) pose.r = orientation.r;
  return pose;
}

export function resolveGeoPose(
  node: XmlNode,
  params: ParamMap,
  path: string,
  ctx: PositionContext,
  quiet: boolean,
): WorldPose | null {
  const longitude = paramAttrNumber(node, 'longitude', params, path, ctx.diagnostics);
  const latitude = paramAttrNumber(node, 'latitude', params, path, ctx.diagnostics);
  if (longitude === undefined || latitude === undefined) {
    report(
      ctx,
      quiet,
      'UNRESOLVED_POSITION',
      path,
      'GeoPosition is missing numeric longitude/latitude',
    );
    return null;
  }
  if (!ctx.projString) {
    report(
      ctx,
      quiet,
      'UNRESOLVED_POSITION',
      path,
      'GeoPosition requires options.projString to convert to world coordinates',
    );
    return null;
  }
  try {
    const converter = proj4(WGS84, sanitizeProjString(ctx.projString));
    const projected = converter.forward([longitude, latitude]);
    const x = projected[0];
    const y = projected[1];
    if (x === undefined || y === undefined || !Number.isFinite(x) || !Number.isFinite(y)) {
      report(
        ctx,
        quiet,
        'UNRESOLVED_POSITION',
        path,
        'GeoPosition projection returned non-finite coordinates',
      );
      return null;
    }
    const orientation = readOrientation(node, params, path, ctx.diagnostics);
    const pose: WorldPose = { x, y, h: orientation.h ?? 0 };
    const altitude = paramAttrNumber(node, 'altitude', params, path, ctx.diagnostics);
    if (altitude !== undefined) pose.z = altitude;
    if (orientation.p !== undefined) pose.p = orientation.p;
    if (orientation.r !== undefined) pose.r = orientation.r;
    return pose;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'projection error';
    report(ctx, quiet, 'UNRESOLVED_POSITION', path, `GeoPosition projection failed: ${message}`);
    return null;
  }
}

export function resolveRelativeCartesianPose(
  node: XmlNode,
  kind: string,
  params: ParamMap,
  path: string,
  ctx: PositionContext,
  quiet: boolean,
): ResolvedPosition {
  const { ref } = entityReferencePose(node, params, path, ctx, quiet);
  if (!ref) return { world: null, kind };
  const dx = paramAttrNumber(node, 'dx', params, path, ctx.diagnostics) ?? 0;
  const dy = paramAttrNumber(node, 'dy', params, path, ctx.diagnostics) ?? 0;
  const dz = paramAttrNumber(node, 'dz', params, path, ctx.diagnostics);
  const orientation = readOrientation(node, params, path, ctx.diagnostics);
  const cos = Math.cos(ref.h);
  const sin = Math.sin(ref.h);
  const pose: WorldPose = {
    x: ref.x + dx * cos - dy * sin,
    y: ref.y + dx * sin + dy * cos,
    h: orientation.type === 'absolute' ? (orientation.h ?? 0) : ref.h + (orientation.h ?? 0),
  };
  if (dz !== undefined) pose.z = (ref.z ?? 0) + dz;
  else if (ref.z !== undefined) pose.z = ref.z;
  if (orientation.p !== undefined) pose.p = orientation.p;
  if (orientation.r !== undefined) pose.r = orientation.r;
  return { world: pose, kind };
}
