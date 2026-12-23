import type { GradingConfigCatalogEntry, GradingConfigMetricOverride } from './gradingCatalogTypes';

const CONTEST_METRICS = [
  'Collision',
  'SpeedLimit',
  'OnRoad',
  'HardBrake',
  'AccelerationLimit',
  'CentripetalAccelerationLimit',
  'RunRedLight',
] as const;

const CONTEST_METRICS_NO_REDLIGHT = CONTEST_METRICS.filter((name) => name !== 'RunRedLight');
const CONTEST_TAIL = ['ReachEnd', 'TimeLimit', 'KeyPoint'] as const;
const CONTEST_DIR = 'grading_system/conf/contest/';

function contestEntry(
  path: string,
  label: string,
  metricNames: readonly string[],
  overrides?: Readonly<Record<string, GradingConfigMetricOverride>>,
  options: { computeTimeMetricName?: string; computeTimeAsFirstTrue?: boolean } = {},
): GradingConfigCatalogEntry {
  return {
    path,
    label,
    kind: 'contest',
    useScore: true,
    useTime: true,
    computeTimeMetricName: options.computeTimeMetricName ?? 'ReachEnd',
    computeTimeAsFirstTrue: options.computeTimeAsFirstTrue ?? true,
    metricNames,
    ...(overrides ? { metricOverrides: overrides } : {}),
  };
}

const CROSSWALK_OVERRIDE: Readonly<Record<string, GradingConfigMetricOverride>> = {
  ContestMetric: {
    description: 'ADC should stop when person cross.',
    conditionKey: 'crosswalkStopCondition',
  },
};

const FOLLOW_BYPASS_OVERRIDE: Readonly<Record<string, GradingConfigMetricOverride>> = {
  ContestMetric: {
    description:
      'ADC should follow the obstacle car when obstacle car moves fast,bypass it when moves slow.',
    conditionKey: 'followAndBypassCondition',
  },
};

const OBSTACLE_BYPASS_OVERRIDE: Readonly<Record<string, GradingConfigMetricOverride>> = {
  ContestMetric: {
    description: 'When ADC bypass obstacle, should keep lateral distance larger than 1m',
    conditionKey: 'obstacleBypassCondition',
  },
};

const REDLIGHT_STOP_OVERRIDE: Readonly<Record<string, GradingConfigMetricOverride>> = {
  ContestMetric: {
    description: 'ADC Red Light should Stop.',
    conditionKey: 'redLightStopCondition',
  },
};

const TURN_LEFT_OVERRIDE: Readonly<Record<string, GradingConfigMetricOverride>> = {
  ContestMetric: {
    description:
      'ADC Left signal red and straight signal green should enter the pending area wait.',
    conditionKey: 'turnLeftPendingCondition',
  },
};

const WORKING_ZONE_OVERRIDE: Readonly<Record<string, GradingConfigMetricOverride>> = {
  ContestMetric: {
    description: 'ADC should bypass working zone.',
    conditionKey: 'workingZoneAvoidLimitCondition',
  },
};

/** conf/contest/*.conf 的 17 个评分配置目录。 */
export const CONTEST_CONFIGS: readonly GradingConfigCatalogEntry[] = [
  contestEntry(
    `${CONTEST_DIR}grading_metrics_crosswalk_stop.conf`,
    'Contest: Crosswalk Stop',
    [...CONTEST_METRICS, 'ContestMetric', ...CONTEST_TAIL],
    CROSSWALK_OVERRIDE,
  ),
  contestEntry(
    `${CONTEST_DIR}grading_metrics_follow_and_bypass.conf`,
    'Contest: Follow and Bypass',
    [...CONTEST_METRICS, 'ContestMetric', ...CONTEST_TAIL],
    FOLLOW_BYPASS_OVERRIDE,
  ),
  contestEntry(`${CONTEST_DIR}grading_metrics_junction_bypass.conf`, 'Contest: Junction Bypass', [
    ...CONTEST_METRICS,
    ...CONTEST_TAIL,
  ]),
  contestEntry(
    `${CONTEST_DIR}grading_metrics_limited_time_parking.conf`,
    'Contest: Limited Time Parking',
    [
      'Collision',
      'SpeedLimit',
      'HardBrake',
      'AccelerationLimit',
      'CentripetalAccelerationLimit',
      'RunRedLight',
      'ReachEnd',
      'ContestMetric',
      'KeyPoint',
    ],
    {
      ContestMetric: {
        description: 'ADC should parking in parking space on limited time.',
        conditionKey: 'limitedTimeParkingCondition',
      },
    },
    { computeTimeMetricName: 'ContestMetric', computeTimeAsFirstTrue: false },
  ),
  contestEntry(
    `${CONTEST_DIR}grading_metrics_new_crosswalk.conf`,
    'Contest: New Crosswalk',
    [...CONTEST_METRICS, 'ContestMetric', ...CONTEST_TAIL],
    CROSSWALK_OVERRIDE,
  ),
  contestEntry(
    `${CONTEST_DIR}grading_metrics_new_follow_and_bypass.conf`,
    'Contest: New Follow and Bypass',
    [...CONTEST_METRICS, 'ContestMetric', ...CONTEST_TAIL],
    FOLLOW_BYPASS_OVERRIDE,
  ),
  contestEntry(
    `${CONTEST_DIR}grading_metrics_new_junction_bypass.conf`,
    'Contest: New Junction Bypass',
    [...CONTEST_METRICS, ...CONTEST_TAIL],
  ),
  contestEntry(
    `${CONTEST_DIR}grading_metrics_new_obstacle_bypass.conf`,
    'Contest: New Obstacle Bypass',
    [...CONTEST_METRICS, 'ContestMetric', ...CONTEST_TAIL],
    OBSTACLE_BYPASS_OVERRIDE,
  ),
  contestEntry(
    `${CONTEST_DIR}grading_metrics_new_redlight_stop.conf`,
    'Contest: New Red Light Stop',
    [...CONTEST_METRICS, 'ContestMetric', ...CONTEST_TAIL],
    REDLIGHT_STOP_OVERRIDE,
  ),
  contestEntry(
    `${CONTEST_DIR}grading_metrics_new_turn_left_pending.conf`,
    'Contest: New Turn Left Pending',
    [...CONTEST_METRICS_NO_REDLIGHT, 'ContestMetric', ...CONTEST_TAIL],
    TURN_LEFT_OVERRIDE,
  ),
  contestEntry(
    `${CONTEST_DIR}grading_metrics_new_working_zone_avoid_limit.conf`,
    'Contest: New Working Zone Avoid Limit',
    [...CONTEST_METRICS, 'ContestMetric', ...CONTEST_TAIL],
    WORKING_ZONE_OVERRIDE,
  ),
  contestEntry(
    `${CONTEST_DIR}grading_metrics_obstacle_bypass.conf`,
    'Contest: Obstacle Bypass',
    [...CONTEST_METRICS, 'ContestMetric', ...CONTEST_TAIL],
    OBSTACLE_BYPASS_OVERRIDE,
  ),
  contestEntry(
    `${CONTEST_DIR}grading_metrics_redlight_stop.conf`,
    'Contest: Red Light Stop',
    [...CONTEST_METRICS, 'ContestMetric', ...CONTEST_TAIL],
    REDLIGHT_STOP_OVERRIDE,
  ),
  contestEntry(
    `${CONTEST_DIR}grading_metrics_speedbump_limit.conf`,
    'Contest: Speedbump Limit',
    [...CONTEST_METRICS, 'ContestMetric', ...CONTEST_TAIL],
    {
      ContestMetric: {
        description: 'ADC should low speed pass speedbump',
        conditionKey: 'speedbumpLimitCondition',
      },
    },
  ),
  contestEntry(
    `${CONTEST_DIR}grading_metrics_turn_left_pending.conf`,
    'Contest: Turn Left Pending',
    [...CONTEST_METRICS_NO_REDLIGHT, 'ContestMetric', ...CONTEST_TAIL],
    TURN_LEFT_OVERRIDE,
  ),
  contestEntry(
    `${CONTEST_DIR}grading_metrics_unprotected_turn_left.conf`,
    'Contest: Unprotected Turn Left',
    [...CONTEST_METRICS, ...CONTEST_TAIL],
  ),
  contestEntry(
    `${CONTEST_DIR}grading_metrics_working_zone_avoid_limit.conf`,
    'Contest: Working Zone Avoid Limit',
    [...CONTEST_METRICS, 'ContestMetric', ...CONTEST_TAIL],
    WORKING_ZONE_OVERRIDE,
  ),
];
