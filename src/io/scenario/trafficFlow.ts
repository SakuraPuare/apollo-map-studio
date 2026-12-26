import { isRecord } from './detect';

/** 场景 raw 中交通流开关的路径（classic 与 openscenario 共用）。 */
export const TRAFFIC_FLOW_PATH = ['scenario', 'trafficFlow'] as const;

/** 读取 raw 中的 `scenario.trafficFlow`；缺失或非布尔 true 一律视为关闭。 */
export function readScenarioTrafficFlow(raw: unknown): boolean {
  if (!isRecord(raw)) return false;
  const scenario = raw.scenario;
  return isRecord(scenario) && scenario.trafficFlow === true;
}

/**
 * 就地设置/移除 raw 中的 `scenario.trafficFlow`，保留其余字段不动。
 * 返回 true 表示 raw 实际发生了变化。
 */
export function setScenarioTrafficFlow(raw: Record<string, unknown>, enabled: boolean): boolean {
  if (enabled) {
    const existing = raw.scenario;
    const scenario = isRecord(existing) ? existing : (raw.scenario = {});
    if (scenario.trafficFlow === true) return false;
    scenario.trafficFlow = true;
    return true;
  }
  const scenario = raw.scenario;
  if (isRecord(scenario) && Object.prototype.hasOwnProperty.call(scenario, 'trafficFlow')) {
    delete scenario.trafficFlow;
    return true;
  }
  return false;
}
