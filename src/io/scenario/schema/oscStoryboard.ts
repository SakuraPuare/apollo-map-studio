import { arr, bool, enumOf, int, num, protoObject, protoOneOf, refNode, str } from './builders';
import { RULE_VALUES } from './oscCommon';
import type { SchemaRegistry } from './types';

export const COORDINATE_SYSTEM_VALUES = ['entity', 'lane', 'road', 'trajectory'] as const;

const TransitionDynamics = protoObject({
  dynamics_dimension: enumOf(['distance', 'rate', 'time'], { required: true }),
  dynamics_shape: enumOf(['linear', 'cubic', 'sinusoidal', 'step'], { default: 'linear' }),
  following_mode: enumOf(['position', 'follow'], { default: 'position' }),
  value: num({ required: true }),
});

const AbsoluteTargetSpeed = protoObject({
  value: num({ required: true }),
});

const RelativeTargetSpeed = protoObject({
  continuous: bool({ default: false }),
  entity_ref: refNode('EntityRef', { required: true }),
  speed_target_value_type: enumOf(['delta', 'factor'], { required: true }),
  value: num({ required: true }),
});

const SpeedActionTarget = protoOneOf({
  relative_target_speed: refNode('RelativeTargetSpeed'),
  absolute_target_speed: refNode('AbsoluteTargetSpeed'),
});

const SpeedAction = protoObject({
  speed_action_dynamics: refNode('TransitionDynamics', { required: true }),
  speed_action_target: refNode('SpeedActionTarget', { required: true }),
});

const DynamicConstraints = protoObject({
  max_acceleration: num(),
  max_acceleration_rate: num(),
  max_deceleration: num(),
  max_deceleration_rate: num(),
  max_speed: num(),
});

const LongitudinalAction = protoOneOf({ speed_action: refNode('SpeedAction') });

const RelativeTargetLane = protoObject({
  entity_ref: refNode('EntityRef', { required: true }),
  value: int({ required: true }),
});

const LaneChangeTarget = protoOneOf({
  relative_target_lane: refNode('RelativeTargetLane'),
});

const LaneChangeAction = protoObject({
  lane_change_action_dynamics: refNode('TransitionDynamics', { required: true }),
  lane_change_target: refNode('LaneChangeTarget', { required: true }),
  target_lane_offset: num({ default: 0 }),
});

const LateralAction = protoOneOf({ lane_change_action: refNode('LaneChangeAction') });

const TeleportAction = protoObject({
  position: refNode('Position', { required: true }),
});

const TrajectoryFollowingMode = protoObject({
  following_mode: enumOf(['position', 'follow'], { default: 'position' }),
});

const FollowTrajectoryAction = protoObject({
  initial_distance_offset: num(),
  time_reference: refNode('TimeReference'),
  trajectory_following_mode: refNode('TrajectoryFollowingMode'),
  trajectory_ref: refNode('TrajectoryRef'),
});

const RoutingAction = protoOneOf({
  follow_trajectory_action: refNode('FollowTrajectoryAction'),
});

const PrivateAction = protoOneOf({
  longitudinal_action: refNode('LongitudinalAction'),
  lateral_action: refNode('LateralAction'),
  teleport_action: refNode('TeleportAction'),
  routing_action: refNode('RoutingAction'),
});

const Private = protoObject({
  entity_ref: refNode('EntityRef', { required: true }),
  private_actions: arr(refNode('PrivateAction'), { description: 'proto requires >= 1 action' }),
});

const InitActions = protoObject({
  privates: arr(refNode('Private')),
});

const Init = protoObject({
  actions: refNode('InitActions', { required: true }),
});

const Actors = protoObject({
  select_triggering_entities: bool({ default: false }),
  entity_refs: arr(refNode('EntityRef')),
});

const StoryboardAction = protoObject(
  {
    name: str({ required: true }),
    private_action: refNode('PrivateAction'),
  },
  { description: 'scenario.proto Action (event action wrapper)' },
);

const Event = protoObject({
  maximum_execution_count: int({ default: 1 }),
  name: str({ required: true }),
  priority: enumOf(['override', 'parallel', 'skip'], { default: 'parallel' }),
  actions: arr(refNode('StoryboardAction')),
  start_trigger: refNode('Trigger'),
});

const Maneuver = protoObject({
  name: str(),
  parameter_declarations: arr(refNode('ParameterDeclaration')),
  events: arr(refNode('Event')),
});

const ManeuverGroup = protoObject({
  maximum_execution_count: int({ default: 1 }),
  name: str(),
  actors: refNode('Actors', { required: true }),
  maneuvers: arr(refNode('Maneuver')),
});

const Act = protoObject({
  name: str(),
  maneuver_groups: arr(refNode('ManeuverGroup')),
  start_trigger: refNode('Trigger'),
  stop_trigger: refNode('Trigger'),
});

const Story = protoObject({
  name: str(),
  parameter_declarations: arr(refNode('ParameterDeclaration')),
  acts: arr(refNode('Act')),
});

const Storyboard = protoObject({
  init: refNode('Init', { required: true }),
  stories: arr(refNode('Story')),
  stop_trigger: refNode('Trigger', { required: true }),
});

/** scenario.proto Condition / Trigger 系列（与评分 Condition 不同命名空间）。 */
const TriggeringEntities = protoObject({
  triggering_entities_rule: enumOf(['all', 'any'], { required: true }),
  entity_refs: arr(refNode('EntityRef'), { description: 'proto requires >= 1 entity ref' }),
});

const OscSpeedCondition = protoObject({
  rule: enumOf(RULE_VALUES, { required: true }),
  value: num({ required: true }),
  directional_dimension: enumOf(['longitudinal', 'lateral', 'vertical'], {
    default: 'longitudinal',
    description: 'Inferred tail: proto truncated inside SpeedCondition.DirectionalDimension',
  }),
});

const OscDistanceCondition = protoObject({
  position: refNode('Position', { required: true }),
  relative_distance_type: enumOf(['lateral', 'longitudinal', 'euclidianDistance'], {
    description: 'Inferred tail: relativeDistanceType (corpus always sets euclidianDistance)',
  }),
  rule: enumOf(RULE_VALUES, { required: true }),
  value: num({ required: true }),
  freespace: bool({ default: false }),
});

const OscRelativeDistanceCondition = protoObject({
  entity_ref: refNode('EntityRef', { required: true }),
  relative_distance_type: enumOf(['lateral', 'longitudinal', 'euclidianDistance'], {
    description: 'Inferred tail: relativeDistanceType (corpus always sets euclidianDistance)',
  }),
  rule: enumOf(RULE_VALUES, { required: true }),
  value: num({ required: true }),
  freespace: bool({ default: false }),
  relative_position_type: enumOf(['all', 'front', 'rear', 'left', 'right']),
});

const OscSimulationTimeCondition = protoObject({
  rule: enumOf(RULE_VALUES, { required: true }),
  value: num({ required: true }),
});

const EntityCondition = protoOneOf({
  speed_condition: refNode('OscSpeedCondition'),
  distance_condition: refNode('OscDistanceCondition'),
  relative_distance_condition: refNode('OscRelativeDistanceCondition'),
});

const ByEntityCondition = protoObject({
  triggering_entities: refNode('TriggeringEntities', { required: true }),
  entity_condition: refNode('EntityCondition', { required: true }),
});

const ByValueCondition = protoOneOf({
  simulation_time_condition: refNode('OscSimulationTimeCondition'),
});

const OscCondition = protoOneOf(
  {
    by_entity_condition: refNode('ByEntityCondition'),
    by_value_condition: refNode('ByValueCondition'),
  },
  {
    fields: {
      condition_edge: enumOf(['falling', 'none', 'rising', 'risingOrFalling'], { required: true }),
      delay: num({ default: 0 }),
      name: str(),
    },
    description: 'scenario.proto Condition: edge/delay/name + one of byEntity/byValue',
  },
);

const ConditionGroup = protoObject({
  conditions: arr(refNode('OscCondition'), { description: 'AND grouping; proto requires >= 1' }),
});

const Trigger = protoObject({
  condition_groups: arr(refNode('ConditionGroup'), { description: 'OR grouping' }),
});

export const OSC_STORYBOARD_REGISTRY: SchemaRegistry = {
  TransitionDynamics,
  AbsoluteTargetSpeed,
  RelativeTargetSpeed,
  SpeedActionTarget,
  SpeedAction,
  DynamicConstraints,
  LongitudinalAction,
  RelativeTargetLane,
  LaneChangeTarget,
  LaneChangeAction,
  LateralAction,
  TeleportAction,
  TrajectoryFollowingMode,
  FollowTrajectoryAction,
  RoutingAction,
  PrivateAction,
  Private,
  InitActions,
  Init,
  Actors,
  StoryboardAction,
  Event,
  Maneuver,
  ManeuverGroup,
  Act,
  Story,
  Storyboard,
  TriggeringEntities,
  OscSpeedCondition,
  OscDistanceCondition,
  OscRelativeDistanceCondition,
  OscSimulationTimeCondition,
  EntityCondition,
  ByEntityCondition,
  ByValueCondition,
  OscCondition,
  ConditionGroup,
  Trigger,
};
