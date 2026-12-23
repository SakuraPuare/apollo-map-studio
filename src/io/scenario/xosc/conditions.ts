import { isRecord } from '../detect';
import type { XmlNode } from './diagnostics';
import { childNode, childNodeList, elementKeys, warnUnknownChildren } from './diagnostics';
import type { ParamMap } from './parameters';
import { paramAttr, paramAttrBool, paramAttrNumber } from './parameters';
import type { PositionContext } from './position';
import { convertPositionElement, mapEntityRefName, unresolvedPlaceholder } from './position';

function normalizeDistanceType(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  if (raw === 'cartesianDistance' || raw === 'euclideanDistance') return 'euclidianDistance';
  return raw;
}

function convertDistanceCondition(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
): Record<string, unknown> {
  const diagnostics = ctx.diagnostics;
  warnUnknownChildren(node, ['Position'], path, diagnostics);
  let position: Record<string, unknown>;
  if (childNode(node, 'Position')) {
    position = convertPositionElement(node, ctx, params, path).json;
  } else {
    diagnostics.warn('MISSING_POSITION', path, 'DistanceCondition is missing a Position element');
    position = unresolvedPlaceholder();
  }
  const result: Record<string, unknown> = { position };
  const relativeDistanceType = normalizeDistanceType(
    paramAttr(node, 'relativeDistanceType', params, path, diagnostics),
  );
  if (relativeDistanceType) result.relativeDistanceType = relativeDistanceType;
  const freespace = paramAttrBool(node, 'freespace', params, path, diagnostics);
  if (freespace !== undefined) result.freespace = freespace;
  const coordinateSystem = paramAttr(node, 'coordinateSystem', params, path, diagnostics);
  if (coordinateSystem) result.coordinateSystem = coordinateSystem;
  result.rule = paramAttr(node, 'rule', params, path, diagnostics) ?? 'greaterOrEqual';
  result.value = paramAttrNumber(node, 'value', params, path, diagnostics) ?? 0;
  return result;
}

function convertRelativeDistanceCondition(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
): Record<string, unknown> | null {
  const diagnostics = ctx.diagnostics;
  const entityRef = paramAttr(node, 'entityRef', params, path, diagnostics);
  if (!entityRef) {
    diagnostics.warn('MISSING_ENTITY_REF', path, 'RelativeDistanceCondition is missing entityRef');
    return null;
  }
  const result: Record<string, unknown> = {
    entityRef: { entityRef: mapEntityRefName(entityRef, ctx) },
  };
  const relativeDistanceType = normalizeDistanceType(
    paramAttr(node, 'relativeDistanceType', params, path, diagnostics),
  );
  if (relativeDistanceType) result.relativeDistanceType = relativeDistanceType;
  const freespace = paramAttrBool(node, 'freespace', params, path, diagnostics);
  if (freespace !== undefined) result.freespace = freespace;
  result.rule = paramAttr(node, 'rule', params, path, diagnostics) ?? 'greaterOrEqual';
  result.value = paramAttrNumber(node, 'value', params, path, diagnostics) ?? 0;
  return result;
}

function convertSpeedCondition(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
): Record<string, unknown> {
  const diagnostics = ctx.diagnostics;
  const result: Record<string, unknown> = {
    rule: paramAttr(node, 'rule', params, path, diagnostics) ?? 'greaterOrEqual',
    value: paramAttrNumber(node, 'value', params, path, diagnostics) ?? 0,
  };
  const direction = paramAttr(node, 'direction', params, path, diagnostics);
  if (direction) result.direction = direction;
  return result;
}

/**
 * OpenSCENARIO ReachPositionCondition is true once the triggering entity's reference
 * point is within `tolerance` of `Position`; Apollo's DistanceCondition with
 * rule=lessOrEqual and freespace=false expresses the same predicate.
 */
function convertReachPositionCondition(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
): Record<string, unknown> {
  const diagnostics = ctx.diagnostics;
  warnUnknownChildren(node, ['Position'], path, diagnostics);
  let position: Record<string, unknown>;
  if (childNode(node, 'Position')) {
    position = convertPositionElement(node, ctx, params, path).json;
  } else {
    diagnostics.warn(
      'MISSING_POSITION',
      path,
      'ReachPositionCondition is missing a Position element',
    );
    position = unresolvedPlaceholder();
  }
  const tolerance = paramAttrNumber(node, 'tolerance', params, path, diagnostics) ?? 0;
  return {
    position,
    relativeDistanceType: 'euclidianDistance',
    rule: 'lessOrEqual',
    value: tolerance,
    freespace: false,
  };
}

/**
 * Apollo has no duration on SpeedCondition, so StandStillCondition becomes speed <= 0
 * and the lost standstill duration is reported as a partial mapping.
 */
function convertStandStillCondition(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
): Record<string, unknown> {
  const diagnostics = ctx.diagnostics;
  warnUnknownChildren(node, [], path, diagnostics);
  const duration = paramAttrNumber(node, 'duration', params, path, diagnostics);
  if (duration !== undefined && duration > 0) {
    diagnostics.warn(
      'PARTIAL_MAPPING',
      path,
      `StandStillCondition duration ${duration}s is not represented; mapped to SpeedCondition speed <= 0`,
    );
  }
  return { rule: 'lessOrEqual', value: 0 };
}

function convertEntityCondition(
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
    let outputKey = key.charAt(0).toLowerCase() + key.slice(1);
    switch (key) {
      case 'DistanceCondition':
        converted = convertDistanceCondition(child, ctx, params, childPath);
        break;
      case 'RelativeDistanceCondition':
        converted = convertRelativeDistanceCondition(child, ctx, params, childPath);
        break;
      case 'SpeedCondition':
        converted = convertSpeedCondition(child, ctx, params, childPath);
        break;
      case 'ReachPositionCondition':
        converted = convertReachPositionCondition(child, ctx, params, childPath);
        outputKey = 'distanceCondition';
        break;
      case 'StandStillCondition':
        converted = convertStandStillCondition(child, ctx, params, childPath);
        outputKey = 'speedCondition';
        break;
      default:
        ctx.diagnostics.warn(
          'UNSUPPORTED_CONDITION',
          childPath,
          `Unsupported EntityCondition <${key}>`,
        );
        break;
    }
    if (converted && !result) result = { [outputKey]: converted };
  }
  return result;
}

function convertTriggeringEntities(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
): Record<string, unknown> {
  const diagnostics = ctx.diagnostics;
  warnUnknownChildren(node, ['EntityRef'], path, diagnostics);
  const rule = paramAttr(node, 'triggeringEntitiesRule', params, path, diagnostics) ?? 'any';
  const entityRefs = childNodeList(node, 'EntityRef').map((refNode, index) => {
    const refPath = `${path}/EntityRef[${index}]`;
    const name = paramAttr(refNode, 'entityRef', params, refPath, diagnostics);
    return { entityRef: mapEntityRefName(name, ctx) };
  });
  return { triggeringEntitiesRule: rule, entityRefs };
}

function convertByEntityCondition(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
): Record<string, unknown> | null {
  const diagnostics = ctx.diagnostics;
  warnUnknownChildren(node, ['TriggeringEntities', 'EntityCondition'], path, diagnostics);
  const triggeringNode = childNode(node, 'TriggeringEntities');
  let triggeringEntities: Record<string, unknown>;
  if (triggeringNode) {
    triggeringEntities = convertTriggeringEntities(
      triggeringNode,
      ctx,
      params,
      `${path}/TriggeringEntities`,
    );
  } else {
    diagnostics.warn(
      'MISSING_TRIGGERING_ENTITIES',
      path,
      'ByEntityCondition is missing TriggeringEntities',
    );
    triggeringEntities = { triggeringEntitiesRule: 'any', entityRefs: [] };
  }
  const entityConditionNode = childNode(node, 'EntityCondition');
  if (!entityConditionNode) {
    diagnostics.warn(
      'MISSING_ENTITY_CONDITION',
      path,
      'ByEntityCondition is missing EntityCondition',
    );
    return null;
  }
  const entityCondition = convertEntityCondition(
    entityConditionNode,
    ctx,
    params,
    `${path}/EntityCondition`,
  );
  if (!entityCondition) return null;
  return { triggeringEntities, entityCondition };
}

function convertByValueCondition(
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
    if (key === 'SimulationTimeCondition') {
      const converted = {
        rule: paramAttr(child, 'rule', params, childPath, ctx.diagnostics) ?? 'greaterOrEqual',
        value: paramAttrNumber(child, 'value', params, childPath, ctx.diagnostics) ?? 0,
      };
      if (!result) result = { simulationTimeCondition: converted };
    } else {
      ctx.diagnostics.warn(
        'UNSUPPORTED_CONDITION',
        childPath,
        `Unsupported ByValueCondition <${key}>`,
      );
    }
  }
  return result;
}

function convertCondition(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
): Record<string, unknown> | null {
  const diagnostics = ctx.diagnostics;
  const result: Record<string, unknown> = {
    conditionEdge: paramAttr(node, 'conditionEdge', params, path, diagnostics) ?? 'none',
  };
  const name = paramAttr(node, 'name', params, path, diagnostics);
  if (name) result.name = name;
  const delay = paramAttrNumber(node, 'delay', params, path, diagnostics);
  if (delay !== undefined) result.delay = delay;

  const byEntity = childNode(node, 'ByEntityCondition');
  if (byEntity) {
    const converted = convertByEntityCondition(byEntity, ctx, params, `${path}/ByEntityCondition`);
    if (!converted) return null;
    result.byEntityCondition = converted;
    return result;
  }
  const byValue = childNode(node, 'ByValueCondition');
  if (byValue) {
    const converted = convertByValueCondition(byValue, ctx, params, `${path}/ByValueCondition`);
    if (!converted) return null;
    result.byValueCondition = converted;
    return result;
  }
  diagnostics.warn(
    'UNSUPPORTED_CONDITION',
    path,
    'Condition has no supported ByEntityCondition or ByValueCondition',
  );
  return null;
}

function convertConditionGroup(
  node: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
): Record<string, unknown> | null {
  warnUnknownChildren(node, ['Condition'], path, ctx.diagnostics);
  const conditions = childNodeList(node, 'Condition')
    .map((conditionNode, index) =>
      convertCondition(conditionNode, ctx, params, `${path}/Condition[${index}]`),
    )
    .filter((value): value is Record<string, unknown> => isRecord(value));
  if (conditions.length === 0) return null;
  return { conditions };
}

export function convertTrigger(
  triggerNode: XmlNode,
  ctx: PositionContext,
  params: ParamMap,
  path: string,
): Record<string, unknown> | null {
  warnUnknownChildren(triggerNode, ['ConditionGroup'], path, ctx.diagnostics);
  const conditionGroups = childNodeList(triggerNode, 'ConditionGroup')
    .map((groupNode, index) =>
      convertConditionGroup(groupNode, ctx, params, `${path}/ConditionGroup[${index}]`),
    )
    .filter((value): value is Record<string, unknown> => isRecord(value));
  if (conditionGroups.length === 0) return null;
  return { conditionGroups };
}
