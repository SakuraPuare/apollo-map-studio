import type { DiagnosticCollector, XmlNode } from './diagnostics';
import { childNode, elementKeys, warnUnknownChildren } from './diagnostics';
import type { ParamMap } from './parameters';
import { paramAttr, paramAttrBool, paramAttrNumber } from './parameters';
import type { PositionContext } from './position';
import {
  convertPositionElement,
  convertTrajectoryNode,
  findTrajectoryEntry,
  mapEntityRefName,
} from './position';

function readEntityRef(
  node: XmlNode,
  params: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): string | undefined {
  const direct = paramAttr(node, 'entityRef', params, path, diagnostics);
  if (direct) return direct;
  const child = childNode(node, 'EntityRef');
  if (!child) return undefined;
  return paramAttr(child, 'entityRef', params, `${path}/EntityRef`, diagnostics);
}

function convertDynamics(
  node: XmlNode,
  params: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): Record<string, unknown> {
  return {
    dynamicsShape: paramAttr(node, 'dynamicsShape', params, path, diagnostics) ?? 'linear',
    value: paramAttrNumber(node, 'value', params, path, diagnostics) ?? 0,
    dynamicsDimension:
      paramAttr(node, 'dynamicsDimension', params, path, diagnostics) ?? 'distance',
  };
}

function convertSpeedTarget(
  targetNode: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
): Record<string, unknown> | null {
  const diagnostics = ctx.diagnostics;
  const absolute = childNode(targetNode, 'AbsoluteTargetSpeed');
  if (absolute) {
    const absolutePath = `${path}/AbsoluteTargetSpeed`;
    return {
      absoluteTargetSpeed: {
        value: paramAttrNumber(absolute, 'value', params, absolutePath, diagnostics) ?? 0,
      },
    };
  }
  const relative = childNode(targetNode, 'RelativeTargetSpeed');
  if (relative) {
    const relativePath = `${path}/RelativeTargetSpeed`;
    const refName = readEntityRef(relative, params, relativePath, diagnostics);
    return {
      relativeTargetSpeed: {
        continuous:
          paramAttrBool(relative, 'continuous', params, relativePath, diagnostics) ?? false,
        entityRef: { entityRef: mapEntityRefName(refName, ctx) },
        speedTargetValueType:
          paramAttr(relative, 'speedTargetValueType', params, relativePath, diagnostics) ?? 'delta',
        value: paramAttrNumber(relative, 'value', params, relativePath, diagnostics) ?? 0,
      },
    };
  }
  diagnostics.warn('UNSUPPORTED_ELEMENT', path, 'SpeedActionTarget has no supported target speed');
  return null;
}

function convertSpeedAction(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
): Record<string, unknown> | null {
  const diagnostics = ctx.diagnostics;
  warnUnknownChildren(node, ['SpeedActionDynamics', 'SpeedActionTarget'], path, diagnostics);
  const dynamicsNode = childNode(node, 'SpeedActionDynamics');
  const targetNode = childNode(node, 'SpeedActionTarget');
  if (!dynamicsNode) {
    diagnostics.warn('MISSING_SPEED_DYNAMICS', path, 'SpeedAction is missing SpeedActionDynamics');
  }
  if (!targetNode) {
    diagnostics.warn('MISSING_SPEED_TARGET', path, 'SpeedAction is missing SpeedActionTarget');
    return null;
  }
  const dynamics = dynamicsNode
    ? convertDynamics(dynamicsNode, params, `${path}/SpeedActionDynamics`, diagnostics)
    : { dynamicsShape: 'linear', value: 0, dynamicsDimension: 'distance' };
  const target = convertSpeedTarget(targetNode, ctx, params, `${path}/SpeedActionTarget`);
  if (!target) return null;
  return { speedAction: { speedActionDynamics: dynamics, speedActionTarget: target } };
}

function convertLaneChangeAction(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
): Record<string, unknown> | null {
  const diagnostics = ctx.diagnostics;
  warnUnknownChildren(node, ['LaneChangeActionDynamics', 'LaneChangeTarget'], path, diagnostics);
  const dynamicsNode = childNode(node, 'LaneChangeActionDynamics');
  const targetNode = childNode(node, 'LaneChangeTarget');
  if (!dynamicsNode) {
    diagnostics.warn(
      'MISSING_LANE_CHANGE_DYNAMICS',
      path,
      'LaneChangeAction is missing LaneChangeActionDynamics',
    );
  }
  if (!targetNode) {
    diagnostics.warn(
      'MISSING_LANE_CHANGE_TARGET',
      path,
      'LaneChangeAction is missing LaneChangeTarget',
    );
    return null;
  }
  const relative = childNode(targetNode, 'RelativeTargetLane');
  if (!relative) {
    diagnostics.warn(
      'UNSUPPORTED_ELEMENT',
      `${path}/LaneChangeTarget`,
      'Only RelativeTargetLane is supported',
    );
    return null;
  }
  const relativePath = `${path}/LaneChangeTarget/RelativeTargetLane`;
  const refName = readEntityRef(relative, params, relativePath, diagnostics);
  const dynamics = dynamicsNode
    ? convertDynamics(dynamicsNode, params, `${path}/LaneChangeActionDynamics`, diagnostics)
    : { dynamicsShape: 'linear', value: 0, dynamicsDimension: 'distance' };
  const result: Record<string, unknown> = {
    laneChangeActionDynamics: dynamics,
    laneChangeTarget: {
      relativeTargetLane: {
        entityRef: { entityRef: mapEntityRefName(refName, ctx) },
        value: paramAttrNumber(relative, 'value', params, relativePath, diagnostics) ?? 0,
      },
    },
  };
  const targetLaneOffset = paramAttrNumber(node, 'targetLaneOffset', params, path, diagnostics);
  if (targetLaneOffset !== undefined) result.targetLaneOffset = targetLaneOffset;
  return { laneChangeAction: result };
}

function convertFollowTrajectoryAction(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
): Record<string, unknown> | null {
  const diagnostics = ctx.diagnostics;
  warnUnknownChildren(
    node,
    ['TrajectoryRef', 'Trajectory', 'CatalogReference', 'TrajectoryFollowingMode', 'TimeReference'],
    path,
    diagnostics,
  );
  if (childNode(node, 'TimeReference')) {
    diagnostics.info(
      'IGNORED_ELEMENT',
      `${path}/TimeReference`,
      'TimeReference is not represented in Apollo scenarios',
    );
  }
  const refNode = childNode(node, 'TrajectoryRef');
  if (refNode) {
    warnUnknownChildren(
      refNode,
      ['Trajectory', 'CatalogReference'],
      `${path}/TrajectoryRef`,
      diagnostics,
    );
  }
  const entry = findTrajectoryEntry(node, ctx, params, path);
  if (!entry) {
    if (refNode) {
      if (!childNode(refNode, 'Trajectory') && !childNode(refNode, 'CatalogReference')) {
        diagnostics.warn(
          'UNSUPPORTED_ELEMENT',
          `${path}/TrajectoryRef`,
          'TrajectoryRef has no Trajectory or CatalogReference',
        );
      }
    } else if (!childNode(node, 'Trajectory') && !childNode(node, 'CatalogReference')) {
      diagnostics.warn(
        'UNSUPPORTED_ELEMENT',
        path,
        'FollowTrajectoryAction has no Trajectory or TrajectoryRef',
      );
    }
    return null;
  }
  const trajectory = convertTrajectoryNode(
    entry.node,
    ctx,
    entry.baseParams,
    `${path}/Trajectory`,
    false,
    entry.overrides,
  );
  if (!trajectory) return null;
  const result: Record<string, unknown> = {};
  const initialDistanceOffset = paramAttrNumber(
    node,
    'initialDistanceOffset',
    params,
    path,
    diagnostics,
  );
  if (initialDistanceOffset !== undefined) result.initialDistanceOffset = initialDistanceOffset;
  const modeNode = childNode(node, 'TrajectoryFollowingMode');
  if (modeNode) {
    const modePath = `${path}/TrajectoryFollowingMode`;
    const followingMode =
      paramAttr(modeNode, 'followingMode', params, modePath, diagnostics) ?? 'position';
    result.trajectoryFollowingMode = { followingMode };
  }
  result.trajectoryRef = { trajectory };
  return { followTrajectoryAction: result };
}

function convertLongitudinalAction(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
): Record<string, unknown> | null {
  let result: Record<string, unknown> | null = null;
  for (const key of elementKeys(node)) {
    const child = childNode(node, key);
    if (!child) continue;
    const childPath = `${path}/${key}`;
    if (key === 'SpeedAction') {
      const converted = convertSpeedAction(child, ctx, params, childPath);
      if (converted && !result) result = { longitudinalAction: converted };
    } else {
      ctx.diagnostics.warn(
        'UNSUPPORTED_ELEMENT',
        childPath,
        `Unsupported LongitudinalAction element <${key}>`,
      );
    }
  }
  return result;
}

function convertLateralAction(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
): Record<string, unknown> | null {
  let result: Record<string, unknown> | null = null;
  for (const key of elementKeys(node)) {
    const child = childNode(node, key);
    if (!child) continue;
    const childPath = `${path}/${key}`;
    if (key === 'LaneChangeAction') {
      const converted = convertLaneChangeAction(child, ctx, params, childPath);
      if (converted && !result) result = { lateralAction: converted };
    } else {
      ctx.diagnostics.warn(
        'UNSUPPORTED_ELEMENT',
        childPath,
        `Unsupported LateralAction element <${key}>`,
      );
    }
  }
  return result;
}

function convertRoutingAction(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
): Record<string, unknown> | null {
  let result: Record<string, unknown> | null = null;
  for (const key of elementKeys(node)) {
    const child = childNode(node, key);
    if (!child) continue;
    const childPath = `${path}/${key}`;
    if (key === 'FollowTrajectoryAction') {
      const converted = convertFollowTrajectoryAction(child, ctx, params, childPath);
      if (converted && !result) result = { routingAction: converted };
    } else {
      ctx.diagnostics.warn(
        'UNSUPPORTED_ELEMENT',
        childPath,
        `Unsupported RoutingAction element <${key}>`,
      );
    }
  }
  return result;
}

function convertTeleportAction(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
): Record<string, unknown> {
  const { json } = convertPositionElement(node, ctx, params, path);
  return { teleportAction: { position: json } };
}

export function convertPrivateAction(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
): Record<string, unknown> | null {
  let result: Record<string, unknown> | null = null;
  for (const key of elementKeys(node)) {
    const child = childNode(node, key);
    if (!child) continue;
    const childPath = `${path}/${key}`;
    let converted: Record<string, unknown> | null = null;
    switch (key) {
      case 'TeleportAction':
        converted = convertTeleportAction(child, ctx, params, childPath);
        break;
      case 'LongitudinalAction':
        converted = convertLongitudinalAction(child, ctx, params, childPath);
        break;
      case 'LateralAction':
        converted = convertLateralAction(child, ctx, params, childPath);
        break;
      case 'RoutingAction':
        converted = convertRoutingAction(child, ctx, params, childPath);
        break;
      default:
        ctx.diagnostics.warn(
          'UNSUPPORTED_ELEMENT',
          childPath,
          `Unsupported PrivateAction element <${key}>`,
        );
        break;
    }
    if (converted && !result) result = converted;
  }
  return result;
}

export function convertActionNode(
  actionNode: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
): Record<string, unknown> | null {
  const name = paramAttr(actionNode, 'name', params, path, ctx.diagnostics) ?? '';
  warnUnknownChildren(actionNode, ['PrivateAction'], path, ctx.diagnostics);
  const privateActionNode = childNode(actionNode, 'PrivateAction');
  if (!privateActionNode) return null;
  const privateAction = convertPrivateAction(
    privateActionNode,
    ctx,
    params,
    `${path}/PrivateAction`,
  );
  if (!privateAction) return null;
  return { name, privateAction };
}
