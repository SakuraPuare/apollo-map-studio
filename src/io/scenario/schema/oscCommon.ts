import { arr, enumOf, num, protoObject, refNode, str } from './builders';
import type { SchemaRegistry } from './types';

/** scenario.proto 顶层 enum Rule。 */
export const RULE_VALUES = [
  'equalTo',
  'greaterThan',
  'lessThan',
  'greaterOrEqual',
  'lessOrEqual',
  'notEqualTo',
] as const;

/** scenario.proto enum ParameterType。 */
export const PARAMETER_TYPE_VALUES = [
  'int',
  'double',
  'string',
  'unsignedInt',
  'unsignedShort',
  'boolean',
  'dateTime',
] as const;

const ValueConstraint = protoObject({
  rule: enumOf(RULE_VALUES, { required: true }),
  value: str({ required: true }),
});

const ValueConstraintGroup = protoObject({
  constraints: arr(refNode('ValueConstraint')),
});

const ParameterDeclaration = protoObject({
  name: str({ required: true }),
  value: str({ required: true }),
  parameter_type: enumOf(PARAMETER_TYPE_VALUES, { required: true }),
  constraint_groups: arr(refNode('ValueConstraintGroup')),
});

const File = protoObject({
  filepath: str({ required: true }),
});

const EntityRef = protoObject({
  entity_ref: str({ required: true }),
});

/**
 * OpenSCENARIO 1.x Orientation（OSC JSON 投影；worldPosition 之外的
 * Position 变体使用）。1.0 只有 h/p/r；1.2 增加 type，保留为可选。
 */
const Orientation = protoObject({
  h: num({ default: 0 }),
  p: num({ default: 0 }),
  r: num({ default: 0 }),
  type: enumOf(['relative', 'absolute'], {
    description: 'OpenSCENARIO 1.2 Orientation type (absent in 1.0)',
  }),
});

export const OSC_COMMON_REGISTRY: SchemaRegistry = {
  ValueConstraint,
  ValueConstraintGroup,
  ParameterDeclaration,
  File,
  EntityRef,
  Orientation,
};
