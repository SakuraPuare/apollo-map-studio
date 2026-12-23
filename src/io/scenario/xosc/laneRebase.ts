import type { DiagnosticCollector, XmlNode } from './diagnostics';
import { childNode } from './diagnostics';
import type { ParamMap } from './parameters';
import { paramAttr, paramAttrNumber } from './parameters';
import type { PositionContext } from './positionCore';
import { mapEntityRefName } from './positionCore';

type ReadEntityRef = (
  node: XmlNode,
  params: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
) => string | undefined;

/** Current lane id of an actor; falls back to its resolved Init lane and memoizes the result. */
export function readActorLane(ctx: PositionContext, entityRef: string | undefined): number | null {
  if (!entityRef) return null;
  const tracked = ctx.actorLanes.get(entityRef);
  if (tracked !== undefined) return tracked;
  const laneId = ctx.entityPoses.get(entityRef)?.lane?.laneId ?? null;
  ctx.actorLanes.set(entityRef, laneId);
  return laneId;
}

export function setActorLane(
  ctx: PositionContext,
  entityRef: string | undefined,
  laneId: number | null,
): void {
  if (!entityRef) return;
  ctx.actorLanes.set(entityRef, laneId);
}

function rebaseAbsoluteTargetLane(
  absolute: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
): Record<string, unknown> | null {
  const diagnostics = ctx.diagnostics;
  const targetLane = paramAttrNumber(absolute, 'value', params, path, diagnostics);
  const layer = paramAttr(absolute, 'layer', params, path, diagnostics);
  if (layer) {
    diagnostics.info(
      'IGNORED_ELEMENT',
      path,
      `Lane layer "${layer}" is not represented in Apollo scenarios`,
    );
  }
  const actor = ctx.actingEntityRef;
  const actorLane = readActorLane(ctx, actor);
  if (!actor || actorLane === null || targetLane === undefined || !Number.isFinite(targetLane)) {
    diagnostics.warn(
      'UNSUPPORTED_ELEMENT',
      path,
      'AbsoluteTargetLane requires the acting entity current lane to be known (e.g. from Init LanePosition)',
    );
    return null;
  }
  const delta = targetLane - actorLane;
  setActorLane(ctx, actor, targetLane);
  diagnostics.info(
    'REBASED_TARGET_LANE',
    path,
    `AbsoluteTargetLane ${targetLane} rebased to RelativeTargetLane ${delta} from "${actor}" lane ${actorLane}`,
  );
  return {
    relativeTargetLane: {
      entityRef: { entityRef: mapEntityRefName(actor, ctx) },
      value: delta,
    },
  };
}

function convertRelativeTargetLane(
  relative: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  readEntityRef: ReadEntityRef,
): Record<string, unknown> {
  const refName = readEntityRef(relative, params, path, ctx.diagnostics);
  const value = paramAttrNumber(relative, 'value', params, path, ctx.diagnostics) ?? 0;
  const actor = ctx.actingEntityRef;
  if (actor) {
    const refLane = readActorLane(ctx, refName);
    setActorLane(ctx, actor, refLane === null ? null : refLane + value);
  }
  return {
    relativeTargetLane: {
      entityRef: { entityRef: mapEntityRefName(refName, ctx) },
      value,
    },
  };
}

export function convertLaneChangeTarget(
  targetNode: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
  readEntityRef: ReadEntityRef,
): Record<string, unknown> | null {
  const relative = childNode(targetNode, 'RelativeTargetLane');
  if (relative) {
    return convertRelativeTargetLane(
      relative,
      ctx,
      params,
      `${path}/RelativeTargetLane`,
      readEntityRef,
    );
  }
  const absolute = childNode(targetNode, 'AbsoluteTargetLane');
  if (absolute) {
    return rebaseAbsoluteTargetLane(absolute, ctx, params, `${path}/AbsoluteTargetLane`);
  }
  ctx.diagnostics.warn(
    'UNSUPPORTED_ELEMENT',
    path,
    'LaneChangeTarget has no supported RelativeTargetLane or AbsoluteTargetLane',
  );
  return null;
}
