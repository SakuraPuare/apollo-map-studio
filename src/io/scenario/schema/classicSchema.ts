import { arr, bool, enumOf, int, num, obj, protoObject, refNode, str } from './builders';
import type { SchemaNode, SchemaRegistry } from './types';

export const AGENT_TYPE_VALUES = [
  'VEHICLE',
  'BICYCLE',
  'PEDESTRIAN',
  'UNKNOWN_UNMOVABLE',
  'UNKNOWN_MOVABLE',
  'BIG_TRUCK',
] as const;

export const AGENT_MOTION_TYPE_VALUES = ['STATIC', 'LANE_FOLLOW', 'TRACKED'] as const;
export const AGENT_TRIGGER_TYPE_VALUES = ['DISTANCE', 'TIME'] as const;

/** 旧版 classic 场景的 start/end 坐标（x/y 必有，heading 可选）。 */
const LegacyPoint = obj({
  x: num({ required: true }),
  y: num({ required: true }),
  heading: num({ description: 'heading (rad)' }),
});

const AgentTrackedPoint = protoObject({
  x: num(),
  y: num(),
  heading: num(),
  speed: num(),
  acceleration: num(),
});

const AgentNearCar = protoObject({
  distance: num({ default: 20 }),
  acceleration: num({ default: -2 }),
  is_same_lane: bool({ default: false }),
  only_include_behind: bool({ default: true }),
});

const AgentNearCrosswalk = protoObject({
  distance: num({ default: 15 }),
  acceleration: num({ default: -1 }),
});

/** agent_server_msgs/agent.proto AgentConfig。 */
const AgentConfig = protoObject({
  id: int(),
  description: str(),
  width: num({ default: 2.0 }),
  length: num({ default: 5.0 }),
  height: num({ default: 1.8 }),
  type: enumOf(AGENT_TYPE_VALUES),
  appear_time: num({ description: 'deprecated' }),
  disappear_time: num({ description: 'deprecated' }),
  tracked_point: arr(refNode('AgentTrackedPoint')),
  motiontype: enumOf(AGENT_MOTION_TYPE_VALUES),
  distance: num(),
  start_position: refNode('AgentTrackedPoint'),
  end_position: refNode('AgentTrackedPoint'),
  start_lane: str(),
  end_lane: str(),
  trigger_type: enumOf(AGENT_TRIGGER_TYPE_VALUES),
  start_distance: num({ description: 'Start when distance from adc < startDistance' }),
  start_time: num({ default: 0.0 }),
  avoid_rear_end_collision: bool({ default: true }),
  rear_end_collision_distance: num({ default: 3.0, description: 'deprecated' }),
  near_car: refNode('AgentNearCar'),
  near_crosswalk: refNode('AgentNearCrosswalk'),
});

/** classic 场景顶层字段（与 OS 字段共存于 scenario 对象上，均为 camelCase）。 */
export const CLASSIC_SCENARIO_FIELDS: Readonly<Record<string, SchemaNode>> = {
  start: refNode('LegacyPoint'),
  end: refNode('LegacyPoint'),
  mapDir: str({
    description: 'Map directory (classic equivalent of roadNetwork.logicFile.filepath)',
  }),
  simulatorTime: num({ description: 'Simulation duration in seconds' }),
  trafficFlow: bool({ protoName: 'traffic_flow', description: 'Enable traffic flow simulation' }),
  baseGradeConfigFile: str({ description: 'Base grading metric config path' }),
  selectDefaultMetric: arr(str(), { description: 'Legacy top-level metric selection' }),
  deselectDefaultMetric: arr(str(), { description: 'Legacy top-level metric selection' }),
  gradeConfig: refNode('GradingConfig'),
  name: str(),
  routingRequest: refNode('RoutingRequest'),
  startVelocity: num(),
  startAcceleration: num(),
  trafficLights: arr(refNode('TrafficLight')),
  agent: arr(refNode('AgentConfig')),
};

export const CLASSIC_SCHEMA_REGISTRY: SchemaRegistry = {
  LegacyPoint,
  AgentTrackedPoint,
  AgentNearCar,
  AgentNearCrosswalk,
  AgentConfig,
};
