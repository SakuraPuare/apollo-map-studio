import { isRecord, num } from '../detect';
import type { SchemaCustomContext, SchemaDiagnostic } from './types';
import { makeDiagnostic } from './validation';

/** 路由端点与 waypoint 首/末点允许的舍入误差（米）：3 mm 级坐标抖动不告警，106 m 级偏差必报。 */
const ROUTE_ENDPOINT_TOLERANCE_M = 0.01;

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
  if (looksOpenScenario) {
    diagnostics.push(...validateOpenScenarioReferences(value, context.path));
  }
  return diagnostics;
}

/**
 * OpenSCENARIO 交叉引用 / 结构完整性检查（当前 schema 只做类型检查）：
 * - entityRef 必须指向某个 scenarioObjects[].name（或主车 `Ego`）；
 * - 实体 name/id 不可重复；
 * - polyline.vertices 不可为空（静态障碍物语料最少 1 点）；
 * - routingRequest waypoint 首/末点应与 autoCarInfo.start/end 一致。
 *
 * 除重复实体名外均为 warning：语料里存在少量历史数据偏差（如 8930 的 end 与
 * 末 waypoint 差 106 m），需要在不阻断编辑的前提下提示。
 */
function validateOpenScenarioReferences(
  scenario: Record<string, unknown>,
  basePath: string,
): SchemaDiagnostic[] {
  const diagnostics: SchemaDiagnostic[] = [];
  const entities = isRecord(scenario.entities) ? scenario.entities : undefined;
  const objects =
    entities && Array.isArray(entities.scenarioObjects) ? entities.scenarioObjects : [];

  const names = new Set<string>();
  const firstByName = new Map<string, number>();
  const firstById = new Map<number, number>();

  objects.forEach((obj, index) => {
    if (!isRecord(obj)) return;
    const parsedName = typeof obj.name === 'string' ? obj.name : String(num(obj.id));
    if (parsedName !== '') names.add(parsedName);

    if (typeof obj.name === 'string' && obj.name !== '') {
      const first = firstByName.get(obj.name);
      if (first === undefined) {
        firstByName.set(obj.name, index);
      } else {
        diagnostics.push(
          makeDiagnostic(
            'error',
            'duplicate-entity-name',
            `${basePath}.entities.scenarioObjects[${index}].name`,
            `Duplicate entity name "${obj.name}" (already used by scenarioObjects[${first}])`,
          ),
        );
      }
    }

    if (typeof obj.id === 'number' && Number.isFinite(obj.id)) {
      const first = firstById.get(obj.id);
      if (first === undefined) {
        firstById.set(obj.id, index);
      } else {
        diagnostics.push(
          makeDiagnostic(
            'warning',
            'duplicate-entity-id',
            `${basePath}.entities.scenarioObjects[${index}].id`,
            `Duplicate entity id ${obj.id} (already used by scenarioObjects[${first}])`,
          ),
        );
      }
    }
  });

  walkEntityRefs(scenario, basePath, (name, path) => {
    if (name === 'Ego' || names.has(name)) return;
    diagnostics.push(
      makeDiagnostic(
        'warning',
        'dangling-entity-ref',
        path,
        `Entity reference "${name}" does not match any scenarioObjects[].name`,
      ),
    );
  });

  walkEmptyPolylines(scenario, basePath, diagnostics);
  validateRoutingEndpoints(scenario, basePath, diagnostics);
  return diagnostics;
}

/** 深度遍历 raw 片段，访问所有 `entityRef` 字符串（含 `{ entityRef: name }` 形态）。 */
function walkEntityRefs(
  node: unknown,
  path: string,
  visit: (name: string, path: string) => void,
): void {
  if (Array.isArray(node)) {
    node.forEach((item, index) => walkEntityRefs(item, `${path}[${index}]`, visit));
    return;
  }
  if (!isRecord(node)) return;
  for (const [key, value] of Object.entries(node)) {
    const child = `${path}.${key}`;
    if (key === 'entityRef') {
      if (typeof value === 'string') {
        visit(value, child);
        continue;
      }
      if (isRecord(value) && typeof value.entityRef === 'string') {
        visit(value.entityRef, `${child}.entityRef`);
        continue;
      }
    }
    walkEntityRefs(value, child, visit);
  }
}

/** 找出 vertices 为空的 polyline（轨迹被删空但残留 routingAction 的退化形态）。 */
function walkEmptyPolylines(node: unknown, path: string, out: SchemaDiagnostic[]): void {
  if (Array.isArray(node)) {
    node.forEach((item, index) => walkEmptyPolylines(item, `${path}[${index}]`, out));
    return;
  }
  if (!isRecord(node)) return;
  if (isRecord(node.polyline)) {
    const vertices = node.polyline.vertices;
    if (Array.isArray(vertices) && vertices.length === 0) {
      out.push(
        makeDiagnostic(
          'warning',
          'empty-polyline-vertices',
          `${path}.polyline.vertices`,
          'Trajectory polyline has no vertices',
        ),
      );
    }
  }
  for (const [key, value] of Object.entries(node)) {
    walkEmptyPolylines(value, `${path}.${key}`, out);
  }
}

function isFinitePoint2D(value: unknown): value is { x: number; y: number } {
  return (
    isRecord(value) &&
    typeof value.x === 'number' &&
    Number.isFinite(value.x) &&
    typeof value.y === 'number' &&
    Number.isFinite(value.y)
  );
}

/** routingRequest.waypoint 首/末点应与 autoCarInfo.start/end 重合（路线节点惯例）。 */
function validateRoutingEndpoints(
  scenario: Record<string, unknown>,
  basePath: string,
  out: SchemaDiagnostic[],
): void {
  const aci = isRecord(scenario.autoCarInfo) ? scenario.autoCarInfo : undefined;
  if (!aci) return;
  const routing = isRecord(aci.routingRequest) ? aci.routingRequest : undefined;
  const waypoints = routing && Array.isArray(routing.waypoint) ? routing.waypoint : [];
  if (waypoints.length === 0) return;

  const endpoints = [
    { anchor: aci.start, entry: waypoints[0], role: 'start', index: 0 },
    {
      anchor: aci.end,
      entry: waypoints[waypoints.length - 1],
      role: 'end',
      index: waypoints.length - 1,
    },
  ];
  for (const { anchor, entry, role, index } of endpoints) {
    const pose = isRecord(entry) && isRecord(entry.pose) ? entry.pose : undefined;
    if (!isFinitePoint2D(anchor) || !isFinitePoint2D(pose)) continue;
    const distance = Math.hypot(anchor.x - pose.x, anchor.y - pose.y);
    if (distance <= ROUTE_ENDPOINT_TOLERANCE_M) continue;
    const label = role === 'start' ? 'First' : 'Last';
    out.push(
      makeDiagnostic(
        'warning',
        `waypoint-${role}-mismatch`,
        `${basePath}.autoCarInfo.routingRequest.waypoint[${index}].pose`,
        `${label} route waypoint is ${distance.toFixed(2)} m from autoCarInfo.${role}`,
      ),
    );
  }
}
