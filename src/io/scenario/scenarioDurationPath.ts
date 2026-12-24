import { isRecord } from '@/io/scenario/detect';

function asRecord(value: unknown): Record<string, unknown> | null {
  return isRecord(value) ? value : null;
}

/**
 * Locate the raw field that stores the scenario run duration:
 * OpenSCENARIO `scenario.storyboard.stopTrigger...simulationTimeCondition.value`
 * or classic `scenario.simulatorTime`.
 */
export function scenarioDurationPath(raw: Record<string, unknown>): (string | number)[] {
  const scenario = asRecord(raw.scenario);
  const storyboard = scenario && asRecord(scenario.storyboard);
  const stopTrigger = storyboard && asRecord(storyboard.stopTrigger);
  const groups =
    stopTrigger && Array.isArray(stopTrigger.conditionGroups) ? stopTrigger.conditionGroups : [];
  for (let g = 0; g < groups.length; g += 1) {
    const group = asRecord(groups[g]);
    const conditions = group && Array.isArray(group.conditions) ? group.conditions : [];
    for (let c = 0; c < conditions.length; c += 1) {
      const condition = asRecord(conditions[c]);
      const bvc = condition && asRecord(condition.byValueCondition);
      const stc = bvc && asRecord(bvc.simulationTimeCondition);
      if (stc && 'value' in stc) {
        return [
          'scenario',
          'storyboard',
          'stopTrigger',
          'conditionGroups',
          g,
          'conditions',
          c,
          'byValueCondition',
          'simulationTimeCondition',
          'value',
        ];
      }
    }
  }
  return ['scenario', 'simulatorTime'];
}
