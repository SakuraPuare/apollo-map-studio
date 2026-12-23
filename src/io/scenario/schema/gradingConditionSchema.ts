import { arr, bool, enumOf, num, protoFields, protoObject, refNode, str } from './builders';
import type { SchemaNode, SchemaRegistry } from './types';

/**
 * apollo.replay_engine_common.grading_system_msgs/grading_condition.proto
 * 的 Condition（39 个 oneof 分支 + gradePlanning 公共字段）及其全部子消息。
 *
 * JSON 字段一律 camelCase（protobuf JSON 映射），每个字段保留 protoName 元数据。
 */

export const GRADING_CONDITION_VARIANTS: Readonly<Record<string, SchemaNode>> = {
  logical_condition: refNode('LogicalCondition'),
  speed_condition: refNode('SpeedCondition'),
  acceleration_condition: refNode('AccelerationCondition'),
  jerk_condition: refNode('JerkCondition'),
  object_overlap_condition: refNode('ObjectOverlapCondition'),
  region_overlap_condition: refNode('RegionOverlapCondition'),
  region_overlap_lw_condition: refNode('RegionOverlapLwCondition'),
  spin_condition: refNode('SpinCondition'),
  on_road_condition: refNode('OnRoadCondition'),
  run_red_light_condition: refNode('RunRedLightCondition'),
  change_lane_at_junction_condition: refNode('ChangeLaneAtJunctionCondition'),
  routing_condition: refNode('RoutingCondition'),
  crosswalk_yield_condition: refNode('CrosswalkYieldCondition'),
  abnormal_stop_condition: refNode('AbnormalStopCondition'),
  brake_tap_condition: refNode('BrakeTapCondition'),
  run_stop_sign_condition: refNode('RunStopSignCondition'),
  checkpoint_condition: refNode('CheckpointCondition'),
  dist_to_end_condition: refNode('DistToEndCondition'),
  dist_to_lane_center_condition: refNode('DistToLaneCenterCondition'),
  crosswalk_stop_condition: refNode('CrosswalkStopCondition'),
  red_light_stop_condition: refNode('RedLightStopCondition'),
  speedbump_limit_condition: refNode('SpeedbumpLimitCondition'),
  working_zone_avoid_limit_condition: refNode('WorkingZoneAvoidLimitCondition'),
  limited_time_parking_condition: refNode('LimitedTimeParkingCondition'),
  follow_and_bypass_condition: refNode('FollowAndBypassCondition'),
  obstacle_bypass_condition: refNode('ObstacleBypassCondition'),
  centripetal_acceleration_condition: refNode('CentripetalAccelerationCondition'),
  time_limit_condition: refNode('TimeLimitCondition'),
  anti_cheating_condition: refNode('AntiCheatingCondition'),
  key_point_condition: refNode('KeyPointCondition'),
  turn_left_pending_condition: refNode('TurnLeftPendingCondition'),
  change_lane_limit_condition: refNode('ChangeLaneLimitCondition'),
  dist_to_obstacle_car_condition: refNode('DistToObstacleCarCondition'),
  ttc_condition: refNode('TtcCondition'),
  position_accuracy_condition: refNode('PositionAccuracyCondition'),
  zone_cover_condition: refNode('ZoneCoverCondition'),
  stop_at_junction_condition: refNode('StopAtJunctionCondition'),
  reverse_at_junction_condition: refNode('ReverseAtJunctionCondition'),
  sharp_turn_condition: refNode('SharpTurnCondition'),
};

/** 39 个 camelCase 条件字段名（按 proto 声明顺序），供 UI 下拉框与测试使用。 */
export const GRADING_CONDITION_TYPE_KEYS: readonly string[] = Object.keys(
  protoFields(GRADING_CONDITION_VARIANTS),
);

const LogicalCondition = protoObject(
  {
    operator_type: enumOf(['UNKNOWN', 'NOT', 'AND', 'OR', 'IMPLY', 'XOR']),
    sub_condition: arr(refNode('GradingCondition')),
  },
  { description: 'LogicalCondition: recursive combination of grading conditions' },
);

const SharpTurnCondition = protoObject({
  name: str({ default: 'sharp_turn' }),
  min_angular_speed: num({ default: -1.0 }),
  max_angular_speed: num({ default: 1.0 }),
  min_lateral_acceleration: num({ default: -2.5 }),
  max_lateral_acceleration: num({ default: 2.5 }),
});

const ReverseAtJunctionCondition = protoObject({
  name: str({ default: 'reverse_at_juction' }),
});

const StopAtJunctionCondition = protoObject({
  name: str({ default: 'stop_at_juction' }),
  duration: num({ default: 5, description: 'seconds' }),
  fwd_obstacle_dist: num({ default: 3, description: 'meters' }),
});

const ZoneCoverCondition = protoObject({
  name: str({ default: 'zone_cover' }),
  zone_id: str(),
  cover_ratio: num({ default: 0.9 }),
});

const PositionAccuracyCondition = protoObject({
  name: str({ default: 'position_accuracy' }),
  x: num(),
  y: num(),
  z: num({ default: 0.0 }),
  h: num(),
  dx: num({ default: 0.1, description: 'meters' }),
  dy: num({ default: 0.1, description: 'meters' }),
  dh: num({ default: 3, description: 'degrees' }),
});

const TtcCondition = protoObject({
  name: str({ default: 'ttc' }),
  time: num({ default: 3 }),
});

const SpeedLimitRegion = protoObject({
  limit_min_speed: num(),
  limit_max_speed: num(),
  limit_region: refNode('HdMapPolygon'),
});

const SpeedCondition = protoObject({
  name: str({ default: 'speed' }),
  min_speed: num({ default: -0.5 }),
  max_speed: num({ default: 1000.0 }),
  use_score: bool({ default: false }),
  single_deduction: num({ default: 5 }),
  deduction_unit: num({ default: 1.0 }),
  speed_limit_regions: arr(refNode('SpeedLimitRegion')),
});

const CentripetalAccelerationCondition = protoObject({
  name: str({ default: 'centripetal_acceleration' }),
  max_centripetal_acceleration: num({ default: 2.0 }),
  use_score: bool({ default: false }),
  single_deduction: num({ default: 5 }),
  deduction_unit: num({ default: 1 }),
});

const AccelerationCondition = protoObject({
  name: str({ default: 'acceleration' }),
  min_acceleration: num({ default: -1000.0 }),
  max_acceleration: num({ default: 1000.0 }),
  use_score: bool({ default: false }),
  single_deduction: num({ default: 5 }),
  deduction_unit: num({ default: 1 }),
  duration: num({ default: 2 }),
  cut_in_distance: num({ default: 1 }),
  ttc: num({ default: 5 }),
  dist_stopline: num({ default: 25 }),
  light_turn_prev_time: num({ default: 4 }),
});

const JerkCondition = protoObject({
  name: str({ default: 'jerk' }),
  min_jerk: num({ default: -1000.0 }),
  max_jerk: num({ default: 1000.0 }),
});

const SpinCondition = protoObject({
  name: str({ default: 'spin' }),
  min_spin: num({ default: -1000.0 }),
  max_spin: num({ default: 1000.0 }),
});

const ObjectOverlapCondition = protoObject({
  source_object_ids: str(),
  target_object_ids: str(),
  distance: num(),
  direction: enumOf(['EXCLUDE_BACK', 'INCLUDE_BACK'], { default: 'EXCLUDE_BACK' }),
  ignore_object_ids: arr(str()),
  use_score: bool({ default: false }),
});

const RegionOverlapCondition = protoObject({
  object_ids: str(),
  region_corner_xy: arr(num(), {
    description: 'Region corner coordinates flattened as [x1, y1, x2, y2, ...]',
  }),
  require_fully_contain: bool(),
  heading: num(),
  use_score: bool({ default: false }),
});

const RegionOverlapLwCondition = protoObject({
  object_ids: str(),
  x: num(),
  y: num(),
  length: num(),
  width: num(),
  require_fully_contain: bool(),
  use_score: bool({ default: false }),
});

const OnRoadCondition = protoObject({
  use_road_boundary: bool({ default: false }),
  use_score: bool({ default: false }),
});

const RunRedLightCondition = protoObject({
  use_score: bool({ default: false }),
});

const RedLightStopCondition = protoObject({
  min_distance: num({ default: 2.0 }),
  max_distance: num({ default: 2.2 }),
  use_score: bool({ default: false }),
  single_deduction: num({ default: 5 }),
});

const ChangeLaneAtJunctionCondition = protoObject({
  use_score: bool({ default: false }),
});

const RoutingCondition = protoObject({
  use_score: bool({ default: false }),
});

const CrosswalkYieldCondition = protoObject({
  use_score: bool({ default: false }),
  threshold_speed: num({ default: 1, description: 'm/s' }),
  over_speed_distance: num({ default: 1 }),
  under_speed_distance: num({ default: 0.75 }),
});

const CrosswalkStopCondition = protoObject({
  min_distance: num({ default: 2.2 }),
  max_distance: num({ default: 2.7 }),
  use_score: bool({ default: false }),
  single_deduction: num({ default: 5 }),
});

const AbnormalStopCondition = protoObject({
  duration: num({ default: 20.0 }),
  distance: num({ default: 10.0 }),
  x: num(),
  y: num(),
  use_score: bool({ default: false }),
  fwd_obstacle_dist: num({ default: 3.0 }),
});

const BrakeTapCondition = protoObject({
  min_duration: num({ default: 1.0 }),
  max_duration: num({ default: 4.0 }),
  use_score: bool({ default: false }),
});

const RunStopSignCondition = protoObject({
  distance: num({ default: 2.0 }),
  use_score: bool({ default: false }),
  single_deduction: num({ default: 100 }),
});

const CheckpointCondition = protoObject(
  {
    checkpoint: arr(refNode('GradingCondition')),
    use_score: bool({ default: false }),
    required_pass: bool({ default: true }),
  },
  { description: 'CheckpointCondition: recursive list of sub-conditions' },
);

const DistToEndCondition = protoObject({});
const DistToLaneCenterCondition = protoObject({});

const TimeLimitCondition = protoObject({
  timeout: num({ description: 'seconds' }),
  use_score: bool({ default: false }),
});

const SpeedbumpLimitCondition = protoObject({
  speedbump_half_width: num({ default: 0.2 }),
  max_speed: num({ default: 3.0 }),
  deduction_speed_unit: num({ default: 1.0 }),
  use_score: bool({ default: false }),
  single_deduction: num({ default: 5 }),
});

const WorkingZoneAvoidLimitCondition = protoObject({
  working_zone: arr(refNode('HdMapPolygon')),
  max_speed: num({ default: 8.33 }),
  whole_area: refNode('HdMapPolygon'),
  use_score: bool({ default: false }),
  single_deduction: num({ default: 3 }),
});

const LimitedTimeParkingCondition = protoObject({
  parking_lot: refNode('HdMapPolygon'),
  use_score: bool({ default: false }),
  single_deduction: num({ default: 20 }),
});

const FollowCarDistanceLimit = protoObject({
  min_follow_distance: num(),
  single_deduction: num({ default: 20 }),
  deduction_speed_unit: num({ default: 10 }),
});

const FollowAndBypassCondition = protoObject({
  test_range: refNode('HdMapPolygon'),
  divide_speed: num({ default: 3.0 }),
  obstacle_id: str(),
  end_line: refNode('HdMapLineSegment'),
  use_score: bool({ default: false }),
  fail_to_bypass_deducted_score: num({ default: 100 }),
  follow_car_limit: refNode('FollowCarDistanceLimit'),
});

const ObstacleBypassCondition = protoObject({
  test_range: refNode('HdMapPolygon'),
  obstacle_id: str(),
  min_lateral_distance: num({ default: 1.0 }),
  max_speed: num({ default: 5.0 }),
  use_score: bool({ default: false }),
  single_deduction: num({ default: 5 }),
});

const AntiCheatingCondition = protoObject({
  use_score: bool({ default: false }),
});

const KeyPoint = protoObject({
  x: num(),
  y: num(),
  z: num({ default: 0.0 }),
  radius: num({ default: 2.0 }),
});

const KeyPointCondition = protoObject({
  use_score: bool({ default: false }),
  in_order: bool({ default: true }),
  radius: num({ default: 2.0 }),
  point: arr(refNode('KeyPoint')),
});

const TurnLeftPendingCondition = protoObject({
  use_score: bool({ default: false }),
  stop_line: refNode('HdMapLineSegment'),
  pending_area: refNode('HdMapPolygon'),
  max_entry_time_sec: num({ default: 15.0 }),
  left_signal_id: str(),
  straight_signal_id: str(),
  min_distance: num({ default: 2.0 }),
  max_distance: num({ default: 2.2 }),
  single_deduction: num({ default: 5 }),
});

const ChangeLaneLimitCondition = protoObject({
  use_score: bool({ default: false }),
  max_distance: num({ default: 30.0 }),
  obstacle_id: str(),
  behind_length: num({ default: 110.0 }),
});

const DistToObstacleCarCondition = protoObject({
  use_score: bool({ default: false }),
  obstacle_id: str(),
  max_distance: num({ default: 2.5, description: 'meters' }),
  min_distance: num({ default: 2.0, description: 'meters' }),
  if_adc_following_car: bool({ default: false }),
  single_deduction: num({ default: 40 }),
});

/** 除 GradingCondition 本身外，grading_condition.proto 中的全部子消息节点。 */
export const GRADING_CONDITION_REGISTRY: SchemaRegistry = {
  LogicalCondition,
  SharpTurnCondition,
  ReverseAtJunctionCondition,
  StopAtJunctionCondition,
  ZoneCoverCondition,
  PositionAccuracyCondition,
  TtcCondition,
  SpeedLimitRegion,
  SpeedCondition,
  CentripetalAccelerationCondition,
  AccelerationCondition,
  JerkCondition,
  SpinCondition,
  ObjectOverlapCondition,
  RegionOverlapCondition,
  RegionOverlapLwCondition,
  OnRoadCondition,
  RunRedLightCondition,
  RedLightStopCondition,
  ChangeLaneAtJunctionCondition,
  RoutingCondition,
  CrosswalkYieldCondition,
  CrosswalkStopCondition,
  AbnormalStopCondition,
  BrakeTapCondition,
  RunStopSignCondition,
  CheckpointCondition,
  DistToEndCondition,
  DistToLaneCenterCondition,
  TimeLimitCondition,
  SpeedbumpLimitCondition,
  WorkingZoneAvoidLimitCondition,
  LimitedTimeParkingCondition,
  FollowCarDistanceLimit,
  FollowAndBypassCondition,
  ObstacleBypassCondition,
  AntiCheatingCondition,
  KeyPoint,
  KeyPointCondition,
  TurnLeftPendingCondition,
  ChangeLaneLimitCondition,
  DistToObstacleCarCondition,
};
