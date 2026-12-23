import type { DiagnosticCollector, XmlNode } from './diagnostics';
import { childNode, childNodeList, elementKeys, warnUnknownChildren } from './diagnostics';
import { convertActionNode, convertPrivateAction } from './actions';
import { convertTrigger } from './conditions';
import type { ParamMap } from './parameters';
import { paramAttr, paramAttrBool, paramAttrNumber, readParameterDeclarations } from './parameters';
import type { PositionContext } from './position';
import { mapEntityRefName } from './position';

const STORYBOARD_PATH = 'OpenSCENARIO/Storyboard';
const KNOWN_PRIVATE_ACTION_KEYS = [
  'TeleportAction',
  'LongitudinalAction',
  'LateralAction',
  'RoutingAction',
  'AccelerationAction',
  'ParkingAction',
];

export interface InitPrivateRaw {
  entityRef: string;
  node: XmlNode;
  path: string;
  teleportNode: XmlNode | null;
  trajectoryNode: XmlNode | null;
  assignRouteNode: XmlNode | null;
  acquirePositionNode: XmlNode | null;
  speedValue: number | undefined;
  accelerationValue: number | undefined;
  hasParking: boolean;
}

export interface InitRaw {
  privates: InitPrivateRaw[];
}

function findSpeedActionNode(longitudinalNode: XmlNode): XmlNode | undefined {
  for (const key of elementKeys(longitudinalNode)) {
    if (key === 'SpeedAction') return childNode(longitudinalNode, key);
  }
  return undefined;
}

function readAbsoluteSpeedValue(
  speedActionNode: XmlNode,
  params: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): number | undefined {
  const target = childNode(speedActionNode, 'SpeedActionTarget');
  if (!target) return undefined;
  const absolute = childNode(target, 'AbsoluteTargetSpeed');
  if (!absolute) return undefined;
  return paramAttrNumber(
    absolute,
    'value',
    params,
    `${path}/SpeedActionTarget/AbsoluteTargetSpeed`,
    diagnostics,
  );
}

function readAccelerationValue(
  accelerationNode: XmlNode,
  params: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): number | undefined {
  const target = childNode(accelerationNode, 'AccelerationActionTarget');
  const absolute =
    (target ? childNode(target, 'AbsoluteTargetAcceleration') : undefined) ??
    childNode(accelerationNode, 'AbsoluteTargetAcceleration');
  const source = absolute ?? accelerationNode;
  return paramAttrNumber(source, 'value', params, path, diagnostics);
}

function findTrajectoryInRouting(routingNode: XmlNode): XmlNode | null {
  for (const key of elementKeys(routingNode)) {
    if (key !== 'FollowTrajectoryAction') continue;
    const follow = childNode(routingNode, key);
    if (!follow) continue;
    const ref = childNode(follow, 'TrajectoryRef');
    const trajectory =
      childNode(follow, 'Trajectory') ?? (ref ? childNode(ref, 'Trajectory') : undefined);
    if (trajectory) return trajectory;
  }
  return null;
}

function findRoutingChild(routingNode: XmlNode, tag: string): XmlNode | null {
  for (const key of elementKeys(routingNode)) {
    if (key !== tag) continue;
    return childNode(routingNode, key) ?? null;
  }
  return null;
}

function readEntityRefAttr(
  privateNode: XmlNode,
  params: ParamMap,
  path: string,
  diagnostics: DiagnosticCollector,
): string {
  const direct = paramAttr(privateNode, 'entityRef', params, path, diagnostics);
  if (direct) return direct;
  const child = childNode(privateNode, 'EntityRef');
  if (!child) return '';
  return paramAttr(child, 'entityRef', params, `${path}/EntityRef`, diagnostics) ?? '';
}

const KNOWN_ROUTING_ACTION_CHILDREN = [
  'FollowTrajectoryAction',
  'AssignRouteAction',
  'AcquirePositionAction',
] as const;

function captureInitRoutingAction(
  routingNode: XmlNode,
  raw: InitPrivateRaw,
  actionPath: string,
  diagnostics: DiagnosticCollector,
): void {
  if (!raw.trajectoryNode) raw.trajectoryNode = findTrajectoryInRouting(routingNode);
  if (!raw.assignRouteNode)
    raw.assignRouteNode = findRoutingChild(routingNode, 'AssignRouteAction');
  if (!raw.acquirePositionNode) {
    raw.acquirePositionNode = findRoutingChild(routingNode, 'AcquirePositionAction');
  }
  for (const subKey of elementKeys(routingNode)) {
    if ((KNOWN_ROUTING_ACTION_CHILDREN as readonly string[]).includes(subKey)) continue;
    diagnostics.warn(
      'UNSUPPORTED_ELEMENT',
      `${actionPath}/RoutingAction/${subKey}`,
      `Unsupported RoutingAction element <${subKey}>`,
    );
  }
}

function readInitPrivate(
  privateNode: XmlNode,
  index: number,
  params: ParamMap,
  diagnostics: DiagnosticCollector,
): InitPrivateRaw {
  const entityRef = readEntityRefAttr(
    privateNode,
    params,
    `${STORYBOARD_PATH}/Init/Actions/Private[${index}]`,
    diagnostics,
  );
  const path = `${STORYBOARD_PATH}/Init/Actions/Private[${entityRef || index}]`;
  warnUnknownChildren(privateNode, ['PrivateAction', 'EntityRef'], path, diagnostics);
  const raw: InitPrivateRaw = {
    entityRef,
    node: privateNode,
    path,
    teleportNode: null,
    trajectoryNode: null,
    assignRouteNode: null,
    acquirePositionNode: null,
    speedValue: undefined,
    accelerationValue: undefined,
    hasParking: false,
  };
  const actions = childNodeList(privateNode, 'PrivateAction');
  actions.forEach((actionNode, actionIndex) => {
    const actionPath = `${path}/PrivateAction[${actionIndex}]`;
    for (const key of elementKeys(actionNode)) {
      const child = childNode(actionNode, key);
      if (!child) continue;
      if (!KNOWN_PRIVATE_ACTION_KEYS.includes(key)) {
        diagnostics.warn(
          'UNSUPPORTED_ELEMENT',
          `${actionPath}/${key}`,
          `Unsupported PrivateAction element <${key}>`,
        );
        continue;
      }
      if (key === 'TeleportAction' && !raw.teleportNode) raw.teleportNode = child;
      else if (key === 'LongitudinalAction' && raw.speedValue === undefined) {
        const speedNode = findSpeedActionNode(child);
        if (speedNode) {
          raw.speedValue = readAbsoluteSpeedValue(
            speedNode,
            params,
            `${actionPath}/LongitudinalAction/SpeedAction`,
            diagnostics,
          );
        }
      } else if (key === 'RoutingAction') {
        captureInitRoutingAction(child, raw, actionPath, diagnostics);
      } else if (key === 'AccelerationAction' && raw.accelerationValue === undefined) {
        raw.accelerationValue = readAccelerationValue(
          child,
          params,
          `${actionPath}/AccelerationAction`,
          diagnostics,
        );
      } else if (key === 'ParkingAction') {
        raw.hasParking = true;
      }
    }
  });
  return raw;
}

export function parseInitRaw(
  root: XmlNode,
  params: ParamMap,
  diagnostics: DiagnosticCollector,
): InitRaw {
  const storyboard = childNode(root, 'Storyboard');
  if (!storyboard) return { privates: [] };
  const init = childNode(storyboard, 'Init');
  if (!init) return { privates: [] };
  const initPath = `${STORYBOARD_PATH}/Init`;
  warnUnknownChildren(init, ['Actions'], initPath, diagnostics);
  const actions = childNode(init, 'Actions');
  if (!actions) return { privates: [] };
  const actionsPath = `${initPath}/Actions`;
  warnUnknownChildren(actions, ['Private'], actionsPath, diagnostics);
  const privates = childNodeList(actions, 'Private').map((privateNode, index) =>
    readInitPrivate(privateNode, index, params, diagnostics),
  );
  return { privates };
}

export function convertInitPrivates(
  initRaw: InitRaw,
  ctx: PositionContext,
  params: ParamMap,
): Record<string, unknown>[] {
  const result: Record<string, unknown>[] = [];
  for (const raw of initRaw.privates) {
    if (raw.entityRef === ctx.egoEntityName) continue;
    const previousActor = ctx.actingEntityRef;
    ctx.actingEntityRef = raw.entityRef || undefined;
    try {
      const privateActions = childNodeList(raw.node, 'PrivateAction')
        .map((actionNode, index) =>
          convertPrivateAction(actionNode, ctx, params, `${raw.path}/PrivateAction[${index}]`),
        )
        .filter((value): value is Record<string, unknown> => value !== null);
      if (privateActions.length === 0) continue;
      result.push({
        entityRef: { entityRef: mapEntityRefName(raw.entityRef, ctx) },
        privateActions,
      });
    } finally {
      ctx.actingEntityRef = previousActor;
    }
  }
  return result;
}

function convertManeuverGroup(
  node: XmlNode,
  ctx: PositionContext,
  parentParams: ParamMap,
  path: string,
): Record<string, unknown> {
  const diagnostics = ctx.diagnostics;
  const scoped = readParameterDeclarations(node, parentParams, path, diagnostics);
  warnUnknownChildren(
    node,
    ['ParameterDeclarations', 'Actors', 'Maneuver', 'CatalogReference'],
    path,
    diagnostics,
  );
  const result: Record<string, unknown> = {};
  const name = paramAttr(node, 'name', scoped.params, path, diagnostics);
  if (name) result.name = name;
  const maxExecutions = paramAttrNumber(
    node,
    'maximumExecutionCount',
    scoped.params,
    path,
    diagnostics,
  );
  if (maxExecutions !== undefined) result.maximumExecutionCount = maxExecutions;
  if (scoped.declarations.length > 0) result.parameterDeclarations = scoped.declarations;

  const actorsNode = childNode(node, 'Actors');
  const rawActorRefs: string[] = [];
  if (actorsNode) {
    const actorsPath = `${path}/Actors`;
    warnUnknownChildren(actorsNode, ['EntityRef'], actorsPath, diagnostics);
    const entityRefs = childNodeList(actorsNode, 'EntityRef').map((refNode, index) => {
      const refPath = `${actorsPath}/EntityRef[${index}]`;
      const refName = paramAttr(refNode, 'entityRef', scoped.params, refPath, diagnostics);
      if (refName) rawActorRefs.push(refName);
      return { entityRef: mapEntityRefName(refName, ctx) };
    });
    const actors: Record<string, unknown> = { entityRefs };
    const selectTriggering = paramAttrBool(
      actorsNode,
      'selectTriggeringEntities',
      scoped.params,
      actorsPath,
      diagnostics,
    );
    if (selectTriggering !== undefined) actors.selectTriggeringEntities = selectTriggering;
    result.actors = actors;
  } else {
    diagnostics.warn('MISSING_ACTORS', path, 'ManeuverGroup is missing Actors');
    result.actors = { entityRefs: [] };
  }

  const previousStartPose = ctx.trajectoryStartPose;
  const previousActor = ctx.actingEntityRef;
  if (rawActorRefs.length === 1) {
    ctx.actingEntityRef = rawActorRefs[0];
    const actorPose = ctx.entityPoses.get(rawActorRefs[0] ?? '');
    if (actorPose) ctx.trajectoryStartPose = actorPose;
  } else {
    ctx.actingEntityRef = undefined;
  }
  try {
    const maneuvers = childNodeList(node, 'Maneuver').map((maneuverNode, index) =>
      convertManeuver(maneuverNode, ctx, scoped.params, `${path}/Maneuver[${index}]`),
    );
    const catalogRefNode = childNode(node, 'CatalogReference');
    if (catalogRefNode) {
      const resolved = ctx.catalogs.resolve(
        catalogRefNode,
        scoped.params,
        `${path}/CatalogReference`,
        diagnostics,
        { catalogType: 'ManeuverCatalog' },
      );
      if (resolved) {
        if (resolved.tag === 'Maneuver') {
          maneuvers.push(
            convertManeuver(
              resolved.node,
              ctx,
              resolved.baseParams,
              `${path}/Maneuver[${maneuvers.length}]`,
              resolved.overrides,
            ),
          );
        } else {
          diagnostics.warn(
            'UNRESOLVED_CATALOG',
            `${path}/CatalogReference`,
            `Catalog entry "${resolved.catalogName}::${resolved.entryName}" is <${resolved.tag}>, expected <Maneuver>`,
          );
        }
      }
    }
    result.maneuvers = maneuvers;
  } finally {
    ctx.trajectoryStartPose = previousStartPose;
    ctx.actingEntityRef = previousActor;
  }
  return result;
}

function convertEvent(
  node: XmlNode,
  ctx: PositionContext,
  parentParams: ParamMap,
  path: string,
): Record<string, unknown> | null {
  const diagnostics = ctx.diagnostics;
  const scoped = readParameterDeclarations(node, parentParams, path, diagnostics);
  warnUnknownChildren(node, ['ParameterDeclarations', 'Action', 'StartTrigger'], path, diagnostics);
  const actions = childNodeList(node, 'Action')
    .map((actionNode, index) =>
      convertActionNode(actionNode, ctx, scoped.params, `${path}/Action[${index}]`),
    )
    .filter((value): value is Record<string, unknown> => value !== null);
  if (actions.length === 0) return null;
  const result: Record<string, unknown> = {
    name: paramAttr(node, 'name', scoped.params, path, diagnostics) ?? '',
    actions,
  };
  const priority = paramAttr(node, 'priority', scoped.params, path, diagnostics);
  if (priority) result.priority = priority === 'overwrite' ? 'override' : priority;
  const maxExecutions = paramAttrNumber(
    node,
    'maximumExecutionCount',
    scoped.params,
    path,
    diagnostics,
  );
  if (maxExecutions !== undefined) result.maximumExecutionCount = maxExecutions;
  if (scoped.declarations.length > 0) result.parameterDeclarations = scoped.declarations;
  const startTriggerNode = childNode(node, 'StartTrigger');
  if (startTriggerNode) {
    const trigger = convertTrigger(startTriggerNode, ctx, scoped.params, `${path}/StartTrigger`);
    if (trigger) result.startTrigger = trigger;
  }
  return result;
}

function convertManeuver(
  node: XmlNode,
  ctx: PositionContext,
  parentParams: ParamMap,
  path: string,
  overrides?: ParamMap,
): Record<string, unknown> {
  const diagnostics = ctx.diagnostics;
  const scoped = readParameterDeclarations(node, parentParams, path, diagnostics, overrides);
  warnUnknownChildren(node, ['ParameterDeclarations', 'Event'], path, diagnostics);
  const result: Record<string, unknown> = {};
  const name = paramAttr(node, 'name', scoped.params, path, diagnostics);
  if (name) result.name = name;
  if (scoped.declarations.length > 0) result.parameterDeclarations = scoped.declarations;
  result.events = childNodeList(node, 'Event')
    .map((eventNode, index) =>
      convertEvent(eventNode, ctx, scoped.params, `${path}/Event[${index}]`),
    )
    .filter((value): value is Record<string, unknown> => value !== null);
  return result;
}

function convertAct(
  node: XmlNode,
  ctx: PositionContext,
  parentParams: ParamMap,
  path: string,
): Record<string, unknown> {
  const diagnostics = ctx.diagnostics;
  const scoped = readParameterDeclarations(node, parentParams, path, diagnostics);
  warnUnknownChildren(
    node,
    ['ParameterDeclarations', 'ManeuverGroup', 'StartTrigger', 'StopTrigger'],
    path,
    diagnostics,
  );
  const result: Record<string, unknown> = {};
  const name = paramAttr(node, 'name', scoped.params, path, diagnostics);
  if (name) result.name = name;
  if (scoped.declarations.length > 0) result.parameterDeclarations = scoped.declarations;
  result.maneuverGroups = childNodeList(node, 'ManeuverGroup').map((groupNode, index) =>
    convertManeuverGroup(groupNode, ctx, scoped.params, `${path}/ManeuverGroup[${index}]`),
  );
  const startTriggerNode = childNode(node, 'StartTrigger');
  if (startTriggerNode) {
    const trigger = convertTrigger(startTriggerNode, ctx, scoped.params, `${path}/StartTrigger`);
    if (trigger) result.startTrigger = trigger;
  }
  const stopTriggerNode = childNode(node, 'StopTrigger');
  if (stopTriggerNode) {
    const trigger = convertTrigger(stopTriggerNode, ctx, scoped.params, `${path}/StopTrigger`);
    if (trigger) result.stopTrigger = trigger;
  }
  return result;
}

function convertStory(
  node: XmlNode,
  ctx: PositionContext,
  parentParams: ParamMap,
  path: string,
): Record<string, unknown> {
  const diagnostics = ctx.diagnostics;
  const scoped = readParameterDeclarations(node, parentParams, path, diagnostics);
  warnUnknownChildren(node, ['ParameterDeclarations', 'Act'], path, diagnostics);
  const result: Record<string, unknown> = {};
  const name = paramAttr(node, 'name', scoped.params, path, diagnostics);
  if (name) result.name = name;
  if (scoped.declarations.length > 0) result.parameterDeclarations = scoped.declarations;
  result.acts = childNodeList(node, 'Act').map((actNode, index) =>
    convertAct(actNode, ctx, scoped.params, `${path}/Act[${index}]`),
  );
  return result;
}

export function convertStories(
  root: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
): Record<string, unknown>[] {
  const storyboard = childNode(root, 'Storyboard');
  if (!storyboard) return [];
  warnUnknownChildren(
    storyboard,
    ['Init', 'Story', 'StopTrigger', 'Route', 'Routes', 'Trajectory', 'ParameterDeclarations'],
    STORYBOARD_PATH,
    ctx.diagnostics,
  );
  const scoped = readParameterDeclarations(
    storyboard,
    params,
    STORYBOARD_PATH,
    ctx.diagnostics,
  ).params;
  return childNodeList(storyboard, 'Story').map((storyNode, index) =>
    convertStory(storyNode, ctx, scoped, `${STORYBOARD_PATH}/Story[${index}]`),
  );
}

export function defaultStopTrigger(): Record<string, unknown> {
  return {
    conditionGroups: [
      {
        conditions: [
          {
            conditionEdge: 'none',
            name: 'end',
            byValueCondition: {
              simulationTimeCondition: { rule: 'greaterOrEqual', value: 120 },
            },
          },
        ],
      },
    ],
  };
}

export function convertStopTrigger(
  root: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
): Record<string, unknown> {
  const storyboard = childNode(root, 'Storyboard');
  const stopNode = storyboard ? childNode(storyboard, 'StopTrigger') : undefined;
  const path = `${STORYBOARD_PATH}/StopTrigger`;
  if (!stopNode) {
    ctx.diagnostics.warn(
      'DEFAULT_STOP_TRIGGER',
      path,
      'Storyboard has no StopTrigger; defaulting to simulationTime 120s',
    );
    return defaultStopTrigger();
  }
  const scoped = storyboard
    ? readParameterDeclarations(storyboard, params, STORYBOARD_PATH, ctx.diagnostics).params
    : params;
  const converted = convertTrigger(stopNode, ctx, scoped, path);
  if (!converted) {
    ctx.diagnostics.warn(
      'DEFAULT_STOP_TRIGGER',
      path,
      'StopTrigger has no supported conditions; defaulting to simulationTime 120s',
    );
    return defaultStopTrigger();
  }
  return converted;
}
