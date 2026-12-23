/**
 * 从 apollo-simulator 的 grading_system/conf/*.conf 与 conf/contest/*.conf
 * 抽取的 base 评分配置目录，供 UI 下拉框选择 baseGradeConfigFile / 指标名。
 *
 * 文本配置使用 proto snake_case 字段；这里全部归一化为 camelCase conditionKey，
 * 与 gradingConditionSchema.ts 的字段名对应。
 */
import type { GradingConfigCatalogEntry, GradingMetricPreset } from './gradingCatalogTypes';
import { CONTEST_CONFIGS } from './gradingContestCatalog';

export type {
  GradingConfigCatalogEntry,
  GradingConfigMetricOverride,
  GradingMetricPreset,
} from './gradingCatalogTypes';

export const DEFAULT_GRADE_CONFIG_PATH = 'grading_system/conf/grading_metrics_default.conf';

export const GRADING_METRIC_PRESETS: Readonly<Record<string, GradingMetricPreset>> = {
  HasRouting: {
    description: 'Routing response must be present',
    conditionKey: 'routingCondition',
    requireAllTimePass: false,
  },
  Collision: {
    description: 'Collision between ADC and other objects.',
    conditionKey: 'logicalCondition',
    alternativeConditionKeys: ['objectOverlapCondition'],
  },
  SpeedLimit: { description: 'ADC speed limit.', conditionKey: 'speedCondition' },
  OnRoad: { description: 'ADC Must Be On Road', conditionKey: 'onRoadCondition' },
  HardBrake: { description: 'ADC hard brake.', conditionKey: 'accelerationCondition' },
  AccelerationLimit: {
    description: 'ADC acceleration limit.',
    conditionKey: 'accelerationCondition',
  },
  RunRedLight: { description: 'ADC Obey Red Light.', conditionKey: 'runRedLightCondition' },
  ChangeLaneAtJunction: {
    description: 'Lane-change in a traffic junction.',
    conditionKey: 'changeLaneAtJunctionCondition',
  },
  CrosswalkYieldToPedestrians: {
    description: 'Yield to pedestrians at crosswalks.',
    conditionKey: 'crosswalkYieldCondition',
  },
  BrakeTap: { description: 'ADC has quick brake taps.', conditionKey: 'brakeTapCondition' },
  RunStopSign: {
    description: 'ADC must stop at stop signs.',
    conditionKey: 'runStopSignCondition',
  },
  Jerk: { description: 'ADC jerk.', conditionKey: 'jerkCondition' },
  CentripetalAccelerationLimit: {
    description: 'ADC centripetal acceleration limit.',
    conditionKey: 'centripetalAccelerationCondition',
  },
  DistanceToEnd: {
    description: 'Estimate distance ADC current position to end point',
    conditionKey: 'distToEndCondition',
  },
  DistanceToLaneCenter: {
    description: 'Estimate distance ADC current position to central curve of lane',
    conditionKey: 'distToLaneCenterCondition',
  },
  ReachEnd: {
    description: 'ADC Reach Destination.',
    conditionKey: 'regionOverlapLwCondition',
    alternativeConditionKeys: ['regionOverlapCondition'],
    requireAllTimePass: false,
    oncePassStayPass: true,
  },
  Checkpoint: {
    description: 'Midway Checkpoints.',
    conditionKey: 'checkpointCondition',
    requireAllTimePass: false,
  },
  TimeLimit: {
    description: 'ADC Time Limit.',
    conditionKey: 'timeLimitCondition',
    oncePassStayPass: false,
  },
  AntiCheating: {
    description: 'Use planning trajectory to anti cheat.',
    conditionKey: 'antiCheatingCondition',
  },
  KeyPoint: { description: 'Key Points of ADC Trajectory', conditionKey: 'keyPointCondition' },
  ContestMetric: {
    description: 'Contest-specific metric (condition varies per contest config)',
    conditionKey: 'logicalCondition',
  },
  CrosswalkStop: {
    description: 'ADC should stop when person cross.',
    conditionKey: 'crosswalkStopCondition',
  },
  FollowAndBypass: {
    description: 'Follow the obstacle car when it moves fast, bypass it when it moves slow.',
    conditionKey: 'followAndBypassCondition',
  },
  ObstacleBypass: {
    description: 'When ADC bypass obstacle, keep lateral distance larger than 1m',
    conditionKey: 'obstacleBypassCondition',
  },
  LimitedTimeParking: {
    description: 'ADC should park in parking space within limited time.',
    conditionKey: 'limitedTimeParkingCondition',
  },
  RedLightStop: {
    description: 'ADC Red Light should Stop.',
    conditionKey: 'redLightStopCondition',
  },
  TurnLeftPending: {
    description:
      'ADC Left signal red and straight signal green should enter the pending area wait.',
    conditionKey: 'turnLeftPendingCondition',
  },
  SpeedbumpLimit: {
    description: 'ADC should low speed pass speedbump',
    conditionKey: 'speedbumpLimitCondition',
  },
  BypassWorkingZone: {
    description: 'ADC should bypass working zone.',
    conditionKey: 'workingZoneAvoidLimitCondition',
  },
};

const BASE_CONFIGS: readonly GradingConfigCatalogEntry[] = [
  {
    path: DEFAULT_GRADE_CONFIG_PATH,
    label: 'Default',
    kind: 'base',
    metricNames: [
      'HasRouting',
      'Collision',
      'SpeedLimit',
      'OnRoad',
      'HardBrake',
      'AccelerationLimit',
      'RunRedLight',
      'ChangeLaneAtJunction',
      'CrosswalkYieldToPedestrians',
      'BrakeTap',
      'RunStopSign',
    ],
    templateMetricNames: ['ReachEnd', 'Checkpoint'],
  },
  {
    path: 'grading_system/conf/grading_metrics_worldsim.conf',
    label: 'WorldSim',
    kind: 'base',
    metricNames: [
      'Collision',
      'SpeedLimit',
      'OnRoad',
      'HardBrake',
      'AccelerationLimit',
      'RunRedLight',
      'HasRouting',
    ],
  },
  {
    path: 'grading_system/conf/grading_metrics_worldsim_parking.conf',
    label: 'WorldSim Parking',
    kind: 'base',
    metricNames: [
      'Collision',
      'SpeedLimit',
      'OnRoad',
      'HardBrake',
      'AccelerationLimit',
      'RunRedLight',
      'HasRouting',
    ],
  },
  {
    path: 'grading_system/conf/grading_metrics_logsim.conf',
    label: 'LogSim',
    kind: 'base',
    metricNames: [
      'HasRouting',
      'Collision',
      'SpeedLimit',
      'OnRoad',
      'HardBrake',
      'AccelerationLimit',
      'RunRedLight',
      'ChangeLaneAtJunction',
      'CrosswalkYieldToPedestrians',
    ],
  },
  {
    path: 'grading_system/conf/grading_metrics_logsim_control.conf',
    label: 'LogSim Control',
    kind: 'base',
    metricNames: [
      'HasRouting',
      'Collision',
      'SpeedLimit',
      'OnRoad',
      'HardBrake',
      'AccelerationLimit',
      'RunRedLight',
      'ChangeLaneAtJunction',
      'CrosswalkYieldToPedestrians',
      'BrakeTap',
      'RunStopSign',
    ],
  },
  {
    path: 'grading_system/conf/grading_metrics_octopus.conf',
    label: 'Octopus',
    kind: 'base',
    metricNames: [
      'Collision',
      'SpeedLimit',
      'HardBrake',
      'AccelerationLimit',
      'RunRedLight',
      'HasRouting',
      'DistanceToEnd',
      'DistanceToLaneCenter',
      'ChangeLaneAtJunction',
      'CrosswalkYieldToPedestrians',
      'RunStopSign',
    ],
  },
];

export const GRADING_CONFIG_CATALOG: readonly GradingConfigCatalogEntry[] = [
  ...BASE_CONFIGS,
  ...CONTEST_CONFIGS,
];

export const GRADING_CONFIG_PATHS: readonly string[] = GRADING_CONFIG_CATALOG.map(
  (entry) => entry.path,
);

export function findGradingConfigEntry(path: string): GradingConfigCatalogEntry | undefined {
  return GRADING_CONFIG_CATALOG.find((entry) => entry.path === path);
}
