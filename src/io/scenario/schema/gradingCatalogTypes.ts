/** 评分配置目录条目类型（gradingDefaults.ts + gradingContestCatalog.ts 共用）。 */
export interface GradingMetricPreset {
  description: string;
  conditionKey: string;
  alternativeConditionKeys?: readonly string[];
  isCritical?: boolean;
  requireAllTimePass?: boolean;
  oncePassStayPass?: boolean;
}

export interface GradingConfigMetricOverride {
  description: string;
  conditionKey: string;
}

export interface GradingConfigCatalogEntry {
  path: string;
  label: string;
  kind: 'base' | 'contest';
  useScore?: boolean;
  useTime?: boolean;
  computeTimeMetricName?: string;
  computeTimeAsFirstTrue?: boolean;
  metricNames: readonly string[];
  /** 配置里被注释掉的模板 metric（仍常用作 override / deselect 值）。 */
  templateMetricNames?: readonly string[];
  metricOverrides?: Readonly<Record<string, GradingConfigMetricOverride>>;
}
