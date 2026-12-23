import { isRecord } from '../detect';
import type { SchemaCustomContext, SchemaDiagnostic } from './types';
import { makeDiagnostic } from './validation';

function stringItems(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

/**
 * `selectDefaultMetric` 与 `deselectDefaultMetric` 互斥：
 * - 两者同时非空 → error（metric-selection-conflict）；
 * - 同一 metric 同时出现在两个列表 → error（metric-selection-overlap）。
 *
 * 同时用于 GradingConfigInfo 与 classic 场景顶层字段。
 */
export function validateMetricSelectionExclusion(
  value: unknown,
  { path }: SchemaCustomContext,
): SchemaDiagnostic[] {
  if (!isRecord(value)) return [];
  const select = stringItems(value.selectDefaultMetric);
  const deselect = stringItems(value.deselectDefaultMetric);
  const diagnostics: SchemaDiagnostic[] = [];
  if (select.length > 0 && deselect.length > 0) {
    diagnostics.push(
      makeDiagnostic(
        'error',
        'metric-selection-conflict',
        path,
        'selectDefaultMetric and deselectDefaultMetric cannot both be non-empty',
      ),
    );
  }
  const overlap = select.filter((metric) => deselect.includes(metric));
  if (overlap.length > 0) {
    diagnostics.push(
      makeDiagnostic(
        'error',
        'metric-selection-overlap',
        path,
        `Metric(s) present in both selectDefaultMetric and deselectDefaultMetric: ${overlap.join(', ')}`,
      ),
    );
  }
  return diagnostics;
}

/**
 * 合并的 scenario 对象校验：
 * - 沿用 selectDefaultMetric/deselectDefaultMetric 互斥；
 * - OpenSCENARIO 形态（带 storyboard / autoCarInfo / entities）必须带 roadNetwork
 *   （proto required，但 classic 场景顶部没有该字段，所以不能静态标记 required）。
 */
export function validateScenarioObject(
  value: unknown,
  context: SchemaCustomContext,
): SchemaDiagnostic[] {
  const diagnostics = validateMetricSelectionExclusion(value, context);
  if (!isRecord(value)) return diagnostics;
  const looksOpenScenario = 'storyboard' in value || 'autoCarInfo' in value || 'entities' in value;
  if (looksOpenScenario && !('roadNetwork' in value)) {
    diagnostics.push(
      makeDiagnostic(
        'error',
        'missing-required',
        `${context.path}.roadNetwork`,
        'OpenSCENARIO-style scenario requires roadNetwork',
      ),
    );
  }
  return diagnostics;
}
