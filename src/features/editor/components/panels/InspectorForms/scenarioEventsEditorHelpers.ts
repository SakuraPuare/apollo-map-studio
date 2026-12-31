import type { TranslateFn } from '@/i18n';
import { isRecord } from '@/io/scenario/detect';
import type {
  EventRef,
  ScenarioEventAction,
  ScenarioTrigger,
  SpeedEventAction,
  TriggeringEntitiesRule,
} from '@/types/scenario';

/**
 * scenarioEventsEditor 的纯逻辑助手（无 React/DOM），便于单测。
 * 事件模型里 `Ego` 不是障碍物，但 dozens 个语料触发/参照都指向它，
 * 因此所有实体引用下拉都必须始终包含 `Ego` + 全部实体名。
 */

export const EGO_ENTITY_REF = 'Ego';

export type SpeedTargetMode = 'absolute' | 'relative';
export type SpeedTargetValueType = NonNullable<
  SpeedEventAction['relativeTargetSpeed']
>['valueType'];
export type RawPathSegment = string | number;

export interface EntityRefOption {
  value: string;
  label: string;
}

/** 实体引用选项：`Ego` + 全部实体名 + 当前值（即使当前值已不在实体表里）。 */
export function entityRefOptions(
  t: TranslateFn,
  names: readonly string[],
  current: string | undefined,
  allowUnset = true,
): EntityRefOption[] {
  const values: string[] = [EGO_ENTITY_REF];
  for (const name of [...names, ...(current ? [current] : [])]) {
    if (name && !values.includes(name)) values.push(name);
  }
  const options = values.map((name) => ({ value: name, label: name }));
  return allowUnset ? [{ value: '', label: t('scenario.events.unset') }, ...options] : options;
}

/** 切换触发类型；新建/切换到 relativeDistance 时默认参照 `Ego`（语料 23/23 都指向 Ego）。 */
export function nextTriggerForKind(
  prev: ScenarioTrigger | null,
  kind: ScenarioTrigger['kind'],
): ScenarioTrigger {
  const next: ScenarioTrigger = {
    ...(prev ?? { kind: 'simulationTime', rule: 'greaterOrEqual', value: 0 }),
    kind,
  };
  if (kind === 'distance' && !next.position) next.position = { x: 0, y: 0 };
  if (kind === 'relativeDistance' && !next.targetRef) next.targetRef = EGO_ENTITY_REF;
  return next;
}

/** 绝对/相对目标速度切换。相对模式默认跟随 Ego（factor 1），绝对模式下移除 relativeTargetSpeed。 */
export function withSpeedTargetMode(
  action: SpeedEventAction,
  mode: SpeedTargetMode,
): SpeedEventAction {
  if (mode === 'relative') {
    if (action.relativeTargetSpeed) return action;
    return {
      ...action,
      targetSpeed: 0,
      relativeTargetSpeed: { entityRef: EGO_ENTITY_REF, valueType: 'factor', value: 1 },
    };
  }
  if (!action.relativeTargetSpeed) return action;
  const next: SpeedEventAction = { ...action };
  delete next.relativeTargetSpeed;
  return next;
}

/** 只改已有 relativeTargetSpeed 的某个字段，保留其余字段（不会退回 absolute）。 */
export function patchRelativeTargetSpeed(
  action: ScenarioEventAction,
  patch: Partial<NonNullable<SpeedEventAction['relativeTargetSpeed']>>,
): ScenarioEventAction {
  if (action.kind !== 'speed' || !action.relativeTargetSpeed) return action;
  return {
    ...action,
    relativeTargetSpeed: { ...action.relativeTargetSpeed, ...patch },
  };
}

/** 触发实体选项：`Ego` + 全部实体 + 当前已选值（去重，顺序稳定）。 */
export function triggeringEntityOptions(
  names: readonly string[],
  current: readonly string[] | undefined,
): EntityRefOption[] {
  const values: string[] = [EGO_ENTITY_REF];
  for (const name of [...names, ...(current ?? [])]) {
    if (name && !values.includes(name)) values.push(name);
  }
  return values.map((name) => ({ value: name, label: name }));
}

/** 当前生效的触发实体：模型缺省（raw 无 triggeringEntities）= 所属 actor。 */
export function effectiveTriggeringRefs(
  trigger: ScenarioTrigger | null,
  actorName: string,
): string[] {
  const refs = trigger?.triggeringEntityRefs;
  if (refs && refs.length > 0) return [...refs];
  return actorName ? [actorName] : [];
}

function triggerBase(trigger: ScenarioTrigger | null): ScenarioTrigger {
  return trigger ?? { kind: 'simulationTime', rule: 'greaterOrEqual', value: 0 };
}

/** 切换 triggeringEntities 规则（any/all）；把默认 refs 落成显式值，避免规则改了却没写回。 */
export function withTriggeringEntitiesRule(
  trigger: ScenarioTrigger | null,
  actorName: string,
  rule: TriggeringEntitiesRule,
): ScenarioTrigger {
  return {
    ...triggerBase(trigger),
    triggeringEntitiesRule: rule,
    triggeringEntityRefs: effectiveTriggeringRefs(trigger, actorName),
  };
}

/** 勾选/取消触发实体；OS 要求至少一个 entityRef，取消最后一个时为 no-op。 */
export function toggleTriggeringEntity(
  trigger: ScenarioTrigger | null,
  actorName: string,
  entity: string,
  checked: boolean,
): ScenarioTrigger {
  const base = triggerBase(trigger);
  const current = effectiveTriggeringRefs(trigger, actorName);
  const next = checked
    ? current.includes(entity)
      ? current
      : [...current, entity]
    : current.filter((name) => name !== entity);
  return {
    ...base,
    triggeringEntitiesRule: trigger?.triggeringEntitiesRule ?? 'any',
    triggeringEntityRefs: next.length > 0 ? next : current,
  };
}

/** 动作记录 `name` 在 raw 中的路径（OpenSCENARIO storyboard 事件动作）。 */
export function actionNamePath(ref: EventRef, actionIndex: number): RawPathSegment[] {
  return [
    'scenario',
    'storyboard',
    'stories',
    ref.storyIndex,
    'acts',
    ref.actIndex,
    'maneuverGroups',
    ref.mgIndex,
    'maneuvers',
    ref.manIndex,
    'events',
    ref.eventIndex,
    'actions',
    actionIndex,
    'name',
  ];
}

function readAtPath(root: unknown, path: readonly RawPathSegment[]): unknown {
  let cur: unknown = root;
  for (const seg of path) {
    if (typeof seg === 'number') {
      if (!Array.isArray(cur)) return undefined;
      cur = cur[seg];
    } else {
      if (!isRecord(cur)) return undefined;
      cur = cur[seg];
    }
  }
  return cur;
}

/** 读 raw 事件动作记录现有的 name（动作名未进归一化模型，按 ref+index 回 raw 取）。 */
export function readActionName(
  raw: Record<string, unknown> | undefined,
  ref: EventRef | null,
  actionIndex: number,
): string {
  if (!raw || !ref) return '';
  const value = readAtPath(raw, actionNamePath(ref, actionIndex));
  return typeof value === 'string' ? value : '';
}
