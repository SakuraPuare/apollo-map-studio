import { arr, bool, int, protoOneOf, protoObject, refNode, str } from './builders';
import { GRADING_CONDITION_REGISTRY, GRADING_CONDITION_VARIANTS } from './gradingConditionSchema';
import { MAP_GEOMETRY_REGISTRY } from './mapGeometrySchema';
import type { SchemaOneOfNode, SchemaRegistry } from './types';

/** Condition.grade_planning（与 39 个 oneof 条件字段并存）。 */
const GradePlanning = protoObject({
  duration: int({
    default: 0,
    description: 'negative: grade all planning points; 0: none; positive k: within k seconds',
  }),
  update_obstacles: bool({ default: false }),
  use_planning_as_history: bool({ default: false }),
});

/** Metric：一个评估项。 */
const GradingMetric = protoObject({
  name: str(),
  description: str(),
  condition: refNode('GradingCondition'),
  is_critical: bool({ default: true }),
  require_all_time_pass: bool({ default: true }),
  once_pass_stay_pass: bool({ default: true }),
  get_deduction_score: bool({ default: true }),
});

/** GradingConfig：baseGradeConfigFile 对应文本配置文件的结构。 */
const GradingConfig = protoObject({
  metric: arr(refNode('GradingMetric')),
  use_score: bool({ default: false }),
  use_time: bool({ default: false }),
  compute_time_metric_name: str({ default: 'ReachEnd' }),
  compute_time_as_first_true: bool({ default: true }),
});

export const GRADING_CONDITION: SchemaOneOfNode = protoOneOf(GRADING_CONDITION_VARIANTS, {
  fields: { grade_planning: refNode('GradePlanning') },
  description:
    'Grading Condition: exactly one of the 39 condition variants, optionally with gradePlanning',
});

export const GRADING_SCHEMA_REGISTRY: SchemaRegistry = {
  ...MAP_GEOMETRY_REGISTRY,
  ...GRADING_CONDITION_REGISTRY,
  GradePlanning,
  GradingMetric,
  GradingConfig,
  GradingCondition: GRADING_CONDITION,
};
