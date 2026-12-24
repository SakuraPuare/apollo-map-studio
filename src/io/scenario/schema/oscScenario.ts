import { arr, bool, enumOf, int, num, protoObject, refNode, str } from './builders';
import { PAD_DRIVING_ACTIONS } from './importedSchema';
import { validateMetricSelectionExclusion } from './rules';
import type { SchemaNode, SchemaRegistry } from './types';

export const TRAFFIC_LIGHT_COLORS = ['UNKNOWN', 'RED', 'YELLOW', 'GREEN', 'BLACK'] as const;

export const SCENARIO_MODE_VALUES = [
  'WORLDSIM',
  'LOGSIM',
  'LOGSIM_CONTROL',
  'LOGSIM_PERCEPTION',
  'LOG2WORLDSIM',
] as const;

const TrafficLightState = protoObject({
  color: enumOf(TRAFFIC_LIGHT_COLORS, { default: 'GREEN' }),
  blink: bool({ default: false }),
  keep_time: num({ default: 10.0 }),
});

const TrafficLightLocation = protoObject({
  x: num(),
  y: num(),
  z: num(),
});

const TrafficLight = protoObject(
  {
    id: str(),
    location: refNode('TrafficLightLocation'),
    trigger_type: enumOf(['NA', 'DISTANCE', 'TIME'], { default: 'NA' }),
    trigger_value: num({ default: 30.0, description: 'Trigger distance or trigger time' }),
    initial_state: refNode('TrafficLightState'),
    state_group: arr(refNode('TrafficLightState')),
  },
  { description: 'scenario.proto TL (traffic light override)' },
);

const DefaultTlConfig = protoObject({
  default_light_behavior: enumOf(['ALWAYS_GREEN', 'CYCLICAL'], { default: 'ALWAYS_GREEN' }),
  red_time: num({ default: 15.0 }),
  green_time: num({ default: 13.0 }),
  yellow_time: num({ default: 3.0 }),
});

const RoadNetwork = protoObject({
  logic_file: refNode('File'),
  traffic_lights: arr(refNode('TrafficLight')),
  default_tl_config: refNode('DefaultTlConfig'),
});

const FileHeaderLicense = protoObject({
  name: str({ required: true }),
  resource: str(),
  sqdxld: str(),
  text: str(),
});

const FileHeader = protoObject({
  author: str({ required: true }),
  date: str({ required: true }),
  description: str({ required: true }),
  rev_major: int({ required: true }),
  rev_minor: int({ required: true }),
  license: refNode('FileHeaderLicense'),
  properties: refNode('Properties'),
});

const AutoCarPoint = protoObject({
  x: num(),
  y: num(),
  z: num(),
  heading: num(),
});

const AutoCarInfo = protoObject({
  start: refNode('AutoCarPoint'),
  end: refNode('AutoCarPoint'),
  parking_point: refNode('AutoCarPoint'),
  routing_request: refNode('RoutingRequest'),
  start_velocity: num({ default: 0.0 }),
  start_acceleration: num({ default: 0.0 }),
  zone_cover_command: refNode('ZoneCoverCommand'),
  precise_parking_command: refNode('PreciseParkingCommand'),
});

const LogsimInfo = protoObject({
  origin_log_file_path: arr(str()),
  log_file_start_time: num(),
  log_file_end_time: num(),
  backtrack_time: num({ default: 1.0 }),
  vehicle: str(),
});

const GradingConfigInfo = protoObject(
  {
    grade_config: refNode('GradingConfig'),
    base_grade_config_file: str(),
    select_default_metric: arr(str()),
    deselect_default_metric: arr(str()),
  },
  {
    custom: validateMetricSelectionExclusion,
    description: 'scenario.proto GradingConfigInfo',
  },
);

const DriveActionConfig = protoObject({
  drive_action: enumOf(PAD_DRIVING_ACTIONS, { default: 'NONE' }),
  trigger_time: num({ default: 0.0 }),
});

const FuzzingConfig = protoObject({});

/** Scenario 消息里来自 scenario.proto 的字段（snake_case，装配时统一转 camelCase）。 */
export const SCENARIO_OS_PROTO_FIELDS: Readonly<Record<string, SchemaNode>> = {
  name: str({ description: 'Scenario name (from filename when converted to osc)' }),
  description: str({ description: 'From OpenSCENARIO fileHeader.description' }),
  file_header: refNode('FileHeader'),
  parameter_declarations: arr(refNode('ParameterDeclaration')),
  road_network: refNode('RoadNetwork', {
    description: 'Required for OpenSCENARIO scenarios; classic scenarios use mapDir instead',
  }),
  entities: refNode('Entities'),
  storyboard: refNode('Storyboard'),
  auto_car_info: refNode('AutoCarInfo'),
  logsim_info: refNode('LogsimInfo'),
  grading_config_info: refNode('GradingConfigInfo'),
  drive_action_config: arr(refNode('DriveActionConfig')),
  fuzzing_config: refNode('FuzzingConfig'),
  detect_distance: num({ default: 120.0, description: 'Traffic light detection distance' }),
  mode: enumOf(SCENARIO_MODE_VALUES, { default: 'WORLDSIM' }),
  traffic_flow: bool({ default: false }),
};

export const OSC_SCENARIO_REGISTRY: SchemaRegistry = {
  TrafficLightState,
  TrafficLightLocation,
  TrafficLight,
  DefaultTlConfig,
  RoadNetwork,
  FileHeaderLicense,
  FileHeader,
  AutoCarPoint,
  AutoCarInfo,
  LogsimInfo,
  GradingConfigInfo,
  DriveActionConfig,
  FuzzingConfig,
};
