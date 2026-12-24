import { FaTrash, FaPlus } from 'react-icons/fa6';
import { useTranslation, type TranslateFn, type TranslationKey } from '@/i18n';
import { useScenarioStore } from '@/store/scenarioStore';
import { makeEvent } from '@/io/scenario/factory';
import type {
  ScenarioObstacle,
  ScenarioEvent,
  ScenarioTrigger,
  ScenarioEventAction,
  SpeedEventAction,
  TriggerRule,
} from '@/types/scenario';
import { Row, inputCls } from './scenarioFormRows';

/**
 * 障碍物动态事件（中途变速/变道）编辑。每个事件 = 触发条件 + 一个或多个动作。
 * 新增事件 ref=null，序列化时 append 到对应 actor 的 maneuver；编辑既有事件就地 patch。
 */

const TRIGGER_KINDS: ReadonlyArray<{
  value: ScenarioTrigger['kind'];
  labelKey: TranslationKey;
}> = [
  { value: 'simulationTime', labelKey: 'scenario.events.eventTrigger.simulationTime' },
  { value: 'distance', labelKey: 'scenario.events.eventTrigger.distance' },
  { value: 'relativeDistance', labelKey: 'scenario.events.eventTrigger.relativeDistance' },
];
const ACTION_KINDS: ReadonlyArray<{
  value: ScenarioEventAction['kind'];
  labelKey: TranslationKey;
}> = [
  { value: 'speed', labelKey: 'scenario.events.actionKind.speed' },
  { value: 'laneChange', labelKey: 'scenario.events.actionKind.laneChange' },
];
const RULE_OPTIONS: ReadonlyArray<{ value: TriggerRule; labelKey: TranslationKey }> = [
  { value: 'greaterOrEqual', labelKey: 'scenario.events.rule.greaterOrEqual' },
  { value: 'lessOrEqual', labelKey: 'scenario.events.rule.lessOrEqual' },
];
const RELATIVE_DISTANCE_TYPES: ReadonlyArray<{ value: string; labelKey: TranslationKey }> = [
  {
    value: 'euclidianDistance',
    labelKey: 'scenario.events.relativeDistanceType.euclidianDistance',
  },
  { value: 'lateral', labelKey: 'scenario.events.relativeDistanceType.lateral' },
  { value: 'longitudinal', labelKey: 'scenario.events.relativeDistanceType.longitudinal' },
];
const DYNAMICS_SHAPES: ReadonlyArray<{ value: string; labelKey: TranslationKey }> = [
  { value: 'linear', labelKey: 'scenario.events.shape.linear' },
  { value: 'cubic', labelKey: 'scenario.events.shape.cubic' },
  { value: 'sinusoidal', labelKey: 'scenario.events.shape.sinusoidal' },
  { value: 'step', labelKey: 'scenario.events.shape.step' },
];
const DYNAMICS_DIMENSIONS: ReadonlyArray<{ value: string; labelKey: TranslationKey }> = [
  { value: 'time', labelKey: 'scenario.events.dimension.time' },
  { value: 'distance', labelKey: 'scenario.events.dimension.distance' },
  { value: 'rate', labelKey: 'scenario.events.dimension.rate' },
];

function eventActions(ev: ScenarioEvent): ScenarioEventAction[] {
  return ev.actions && ev.actions.length > 0 ? ev.actions : [ev.action];
}

function optionsFor(
  base: ReadonlyArray<{ value: string; labelKey: TranslationKey }>,
  current: string | undefined,
  t: TranslateFn,
): Array<{ value: string; label: string }> {
  const out = base.map(({ value, labelKey }) => ({ value, label: t(labelKey) }));
  if (current && !out.some((o) => o.value === current))
    out.push({ value: current, label: current });
  return out;
}

function targetOptions(
  t: TranslateFn,
  names: readonly string[],
  current: string | undefined,
): Array<{ value: string; label: string }> {
  const values: string[] = [];
  for (const name of [...names, ...(current ? [current] : [])]) {
    if (name && !values.includes(name)) values.push(name);
  }
  return [
    { value: '', label: t('scenario.events.unset') },
    ...values.map((name) => ({ value: name, label: name })),
  ];
}

function ensureTrigger(trig: ScenarioTrigger | null): ScenarioTrigger {
  return trig ?? { kind: 'simulationTime', rule: 'greaterOrEqual', value: 0 };
}

function nextTriggerForKind(
  prev: ScenarioTrigger | null,
  kind: ScenarioTrigger['kind'],
  seedTargetRef: string,
): ScenarioTrigger {
  const next: ScenarioTrigger = { ...ensureTrigger(prev), kind };
  if (kind === 'distance' && !next.position) next.position = { x: 0, y: 0 };
  if (kind === 'relativeDistance' && !next.targetRef) next.targetRef = seedTargetRef;
  return next;
}

export function EventsEditor({ obstacle }: { obstacle: ScenarioObstacle }) {
  const { t } = useTranslation();
  const addEvent = useScenarioStore((s) => s.addEvent);
  const removeEvent = useScenarioStore((s) => s.removeEvent);
  const docObstacles = useScenarioStore((s) => s.current?.doc.obstacles);
  const obstacleNames: string[] = [];
  for (const ob of docObstacles ?? []) {
    if (ob.name && !obstacleNames.includes(ob.name)) obstacleNames.push(ob.name);
  }
  if (obstacle.name && !obstacleNames.includes(obstacle.name)) obstacleNames.push(obstacle.name);
  const seedTargetRef = obstacle.name || obstacleNames[0] || 'Ego';

  return (
    <>
      {obstacle.events.map((ev, i) => (
        <EventCard
          key={ev.uid}
          obstacleUid={obstacle.uid}
          index={i}
          ev={ev}
          obstacleNames={obstacleNames}
          seedTargetRef={seedTargetRef}
          onRemove={() => removeEvent(obstacle.uid, i)}
        />
      ))}
      <button
        type="button"
        onClick={() => addEvent(obstacle.uid, makeEvent())}
        className="mt-1 flex items-center gap-1 rounded bg-white/5 px-2 py-1 text-[11px] text-zinc-300 hover:bg-white/10"
      >
        <FaPlus className="size-2.5" />
        {t('scenario.events.add')}
      </button>
    </>
  );
}

function EventCard({
  obstacleUid,
  index,
  ev,
  obstacleNames,
  seedTargetRef,
  onRemove,
}: {
  obstacleUid: string;
  index: number;
  ev: ScenarioEvent;
  obstacleNames: readonly string[];
  seedTargetRef: string;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  const updateEvent = useScenarioStore((s) => s.updateEvent);

  const liveEvent = (): { ev: ScenarioEvent; index: number } => {
    const doc = useScenarioStore.getState().current?.doc;
    const events = doc?.obstacles.find((o) => o.uid === obstacleUid)?.events ?? [];
    const liveIndex = events.findIndex((e) => e.uid === ev.uid);
    return liveIndex >= 0 ? { ev: events[liveIndex]!, index: liveIndex } : { ev, index };
  };

  const patch = (
    update: Partial<ScenarioEvent> | ((live: ScenarioEvent) => Partial<ScenarioEvent>),
  ) => {
    const live = liveEvent();
    updateEvent(obstacleUid, live.index, typeof update === 'function' ? update(live.ev) : update);
  };

  const updateAction = (
    actionIndex: number,
    update: (action: ScenarioEventAction) => ScenarioEventAction,
  ) => {
    patch((live) => {
      const actions = eventActions(live);
      const current = actions[actionIndex] ?? live.action;
      const next = update(current);
      if (actionIndex === 0) return { action: next };
      return {
        actions: actions.map((a, i) => (i === actionIndex ? next : i === 0 ? live.action : a)),
      };
    });
  };

  const actions = eventActions(ev);

  return (
    <div className="min-w-0 mb-2 rounded border border-white/[0.07] p-1.5">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10px] uppercase tracking-wider text-zinc-500">
          {t('scenario.events.cardTitle', { index: index + 1 })}
        </span>
        <button
          type="button"
          aria-label={t('scenario.events.remove', { index: index + 1 })}
          onClick={onRemove}
          className="rounded p-1 text-red-300/70 hover:bg-red-500/15 hover:text-red-200"
        >
          <FaTrash className="size-2.5" />
        </button>
      </div>
      <Row label={t('scenario.events.name')}>
        <input
          type="text"
          aria-label={t('scenario.events.name')}
          value={ev.name}
          onChange={(e) => patch({ name: e.target.value })}
          className={inputCls}
        />
      </Row>
      <TriggerRows
        ev={ev}
        patch={patch}
        obstacleNames={obstacleNames}
        seedTargetRef={seedTargetRef}
      />
      {actions.map((action, actionIndex) => (
        <div key={actionIndex} className="mt-1 border-t border-white/[0.05] pt-1">
          {actionIndex > 0 && (
            <div className="mb-1 text-[10px] uppercase tracking-wider text-zinc-500">
              {t('scenario.events.actionTitle', { index: actionIndex + 1 })}
            </div>
          )}
          <ActionRows
            action={action}
            actionIndex={actionIndex}
            totalActions={actions.length}
            obstacleNames={obstacleNames}
            onSwitchKind={(kind) =>
              updateAction(actionIndex, (a) => switchActionKind(a, kind, seedTargetRef))
            }
            onChange={(update) => updateAction(actionIndex, update)}
            onRemove={() => {
              const live = liveEvent();
              const list = eventActions(live.ev);
              if (list.length <= 1) return;
              patch({ actions: list.filter((_, i) => i !== actionIndex) });
            }}
          />
        </div>
      ))}
      <button
        type="button"
        onClick={() =>
          patch((live) => ({ actions: [...eventActions(live), defaultAction('speed')] }))
        }
        className="mt-1 flex items-center gap-1 rounded bg-white/5 px-2 py-1 text-[11px] text-zinc-300 hover:bg-white/10"
      >
        <FaPlus className="size-2.5" />
        {t('scenario.events.addAction')}
      </button>
    </div>
  );
}

function TriggerRows({
  ev,
  patch,
  obstacleNames,
  seedTargetRef,
}: {
  ev: ScenarioEvent;
  patch: (
    update: Partial<ScenarioEvent> | ((live: ScenarioEvent) => Partial<ScenarioEvent>),
  ) => void;
  obstacleNames: readonly string[];
  seedTargetRef: string;
}) {
  const { t } = useTranslation();
  const trig = ev.trigger;

  return (
    <>
      <Row label={t('scenario.events.trigger')}>
        <select
          aria-label={t('scenario.events.triggerTypeAria')}
          value={trig?.kind ?? 'simulationTime'}
          onChange={(e) =>
            patch((live) => ({
              trigger: nextTriggerForKind(
                live.trigger,
                e.target.value as ScenarioTrigger['kind'],
                seedTargetRef,
              ),
            }))
          }
          className={inputCls}
        >
          {TRIGGER_KINDS.map(({ value, labelKey }) => (
            <option key={value} value={value}>
              {t(labelKey)}
            </option>
          ))}
        </select>
      </Row>
      <Row label={t('scenario.events.triggerRule')}>
        <select
          aria-label={t('scenario.events.triggerRule')}
          value={trig?.rule ?? 'greaterOrEqual'}
          onChange={(e) =>
            patch((live) => ({
              trigger: { ...ensureTrigger(live.trigger), rule: e.target.value as TriggerRule },
            }))
          }
          className={inputCls}
        >
          {RULE_OPTIONS.map(({ value, labelKey }) => (
            <option key={value} value={value}>
              {t(labelKey)}
            </option>
          ))}
        </select>
      </Row>
      <Row label={t('scenario.events.triggerValue')}>
        <input
          type="number"
          aria-label={t('scenario.events.triggerValue')}
          value={trig?.value ?? 0}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (Number.isFinite(v)) {
              patch((live) => ({
                trigger: { ...ensureTrigger(live.trigger), value: v },
              }));
            }
          }}
          className={inputCls}
        />
      </Row>
      {trig?.kind === 'distance' && (
        <>
          <Row label={t('scenario.events.triggerPositionX')}>
            <input
              type="number"
              aria-label={t('scenario.events.triggerPositionX')}
              value={trig.position?.x ?? 0}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) {
                  patch((live) => {
                    const base = ensureTrigger(live.trigger);
                    const position = base.position ?? { x: 0, y: 0 };
                    return { trigger: { ...base, position: { ...position, x: v } } };
                  });
                }
              }}
              className={inputCls}
            />
          </Row>
          <Row label={t('scenario.events.triggerPositionY')}>
            <input
              type="number"
              aria-label={t('scenario.events.triggerPositionY')}
              value={trig.position?.y ?? 0}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) {
                  patch((live) => {
                    const base = ensureTrigger(live.trigger);
                    const position = base.position ?? { x: 0, y: 0 };
                    return { trigger: { ...base, position: { ...position, y: v } } };
                  });
                }
              }}
              className={inputCls}
            />
          </Row>
        </>
      )}
      {trig?.kind === 'relativeDistance' && (
        <Row label={t('scenario.events.triggerTargetRef')}>
          <select
            aria-label={t('scenario.events.triggerTargetRef')}
            value={trig.targetRef ?? ''}
            onChange={(e) =>
              patch((live) => ({
                trigger: {
                  ...ensureTrigger(live.trigger),
                  targetRef: e.target.value || undefined,
                },
              }))
            }
            className={inputCls}
          >
            {targetOptions(t, obstacleNames, trig.targetRef).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Row>
      )}
      {(trig?.kind === 'distance' || trig?.kind === 'relativeDistance') && (
        <Row label={t('scenario.events.relativeDistanceType')}>
          <select
            aria-label={t('scenario.events.relativeDistanceType')}
            value={trig?.relativeDistanceType ?? ''}
            onChange={(e) =>
              patch((live) => ({
                trigger: {
                  ...ensureTrigger(live.trigger),
                  relativeDistanceType: e.target.value || undefined,
                },
              }))
            }
            className={inputCls}
          >
            <option value="">{t('scenario.events.unset')}</option>
            {optionsFor(RELATIVE_DISTANCE_TYPES, trig?.relativeDistanceType, t).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Row>
      )}
    </>
  );
}

function ActionRows({
  action,
  actionIndex,
  totalActions,
  obstacleNames,
  onSwitchKind,
  onChange,
  onRemove,
}: {
  action: ScenarioEventAction;
  actionIndex: number;
  totalActions: number;
  obstacleNames: readonly string[];
  onSwitchKind: (kind: ScenarioEventAction['kind']) => void;
  onChange: (update: (action: ScenarioEventAction) => ScenarioEventAction) => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  const a = action;
  const dimensionOptions = optionsFor(DYNAMICS_DIMENSIONS, a.dynamicsDimension, t);
  const shapeOptions = optionsFor(
    DYNAMICS_SHAPES,
    a.kind === 'speed' ? a.dynamicsShape : undefined,
    t,
  );

  return (
    <>
      <Row label={actionIndex === 0 ? t('scenario.events.action') : `#${actionIndex + 1}`}>
        <select
          aria-label={t('scenario.events.actionTypeAria')}
          value={a.kind}
          onChange={(e) => onSwitchKind(e.target.value as ScenarioEventAction['kind'])}
          className={inputCls}
        >
          {ACTION_KINDS.map(({ value, labelKey }) => (
            <option key={value} value={value}>
              {t(labelKey)}
            </option>
          ))}
        </select>
      </Row>
      {a.kind === 'speed' ? (
        <>
          <Row label={t('scenario.events.targetSpeed')}>
            <input
              type="number"
              aria-label={t('scenario.events.targetSpeed')}
              value={a.targetSpeed}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) {
                  onChange((cur) => (cur.kind === 'speed' ? { ...cur, targetSpeed: v } : cur));
                }
              }}
              className={inputCls}
            />
          </Row>
          <Row label={t('scenario.events.dynamicsShape')}>
            <select
              aria-label={t('scenario.events.dynamicsShape')}
              value={a.dynamicsShape}
              onChange={(e) =>
                onChange((cur) =>
                  cur.kind === 'speed'
                    ? {
                        ...cur,
                        dynamicsShape: e.target.value as SpeedEventAction['dynamicsShape'],
                      }
                    : cur,
                )
              }
              className={inputCls}
            >
              {shapeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Row>
          <Row label={t('scenario.events.dynamicsDimension')}>
            <select
              aria-label={t('scenario.events.dynamicsDimension')}
              value={a.dynamicsDimension}
              onChange={(e) =>
                onChange((cur) =>
                  cur.kind === 'speed'
                    ? {
                        ...cur,
                        dynamicsDimension: e.target.value as SpeedEventAction['dynamicsDimension'],
                      }
                    : cur,
                )
              }
              className={inputCls}
            >
              {dimensionOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Row>
          <Row label={t('scenario.events.dynamicsValue')}>
            <input
              type="number"
              aria-label={t('scenario.events.dynamicsValue')}
              value={a.dynamicsValue}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) {
                  onChange((cur) => (cur.kind === 'speed' ? { ...cur, dynamicsValue: v } : cur));
                }
              }}
              className={inputCls}
            />
          </Row>
        </>
      ) : (
        <>
          <Row label={t('scenario.events.targetRef')}>
            <select
              aria-label={t('scenario.events.targetRef')}
              value={a.targetRef ?? ''}
              onChange={(e) =>
                onChange((cur) =>
                  cur.kind === 'laneChange'
                    ? { ...cur, targetRef: e.target.value || undefined }
                    : cur,
                )
              }
              className={inputCls}
            >
              {targetOptions(t, obstacleNames, a.targetRef).map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Row>
          <Row label={t('scenario.events.relativeLane')}>
            <input
              type="number"
              aria-label={t('scenario.events.relativeTargetLaneAria')}
              value={a.relativeTargetLane}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) {
                  onChange((cur) =>
                    cur.kind === 'laneChange' ? { ...cur, relativeTargetLane: v } : cur,
                  );
                }
              }}
              className={inputCls}
            />
          </Row>
          <Row label={t('scenario.events.dynamicsDimension')}>
            <select
              aria-label={t('scenario.events.dynamicsDimension')}
              value={a.dynamicsDimension}
              onChange={(e) =>
                onChange((cur) =>
                  cur.kind === 'laneChange' ? { ...cur, dynamicsDimension: e.target.value } : cur,
                )
              }
              className={inputCls}
            >
              {dimensionOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Row>
          <Row label={t('scenario.events.dynamicsValue')}>
            <input
              type="number"
              aria-label={t('scenario.events.dynamicsValue')}
              value={a.dynamicsValue}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) {
                  onChange((cur) =>
                    cur.kind === 'laneChange' ? { ...cur, dynamicsValue: v } : cur,
                  );
                }
              }}
              className={inputCls}
            />
          </Row>
        </>
      )}
      {totalActions > 1 && (
        <button
          type="button"
          aria-label={t('scenario.events.removeAction', { index: actionIndex + 1 })}
          onClick={onRemove}
          className="mt-1 rounded bg-red-500/15 px-2 py-1 text-[11px] text-red-300 hover:bg-red-500/25"
        >
          <FaTrash className="mr-1 inline size-2.5" />
          {t('scenario.events.removeAction', { index: actionIndex + 1 })}
        </button>
      )}
    </>
  );
}

function switchActionKind(
  action: ScenarioEventAction,
  kind: ScenarioEventAction['kind'],
  seedTargetRef: string,
): ScenarioEventAction {
  if (action.kind === kind) return action;
  if (kind === 'laneChange') {
    const targetRef = action.kind === 'laneChange' ? action.targetRef : undefined;
    return {
      kind: 'laneChange',
      relativeTargetLane: 1,
      targetRef: targetRef ?? seedTargetRef,
      dynamicsDimension: action.dynamicsDimension,
      dynamicsValue: action.dynamicsValue,
    };
  }
  return {
    kind: 'speed',
    targetSpeed: 5,
    dynamicsShape: action.kind === 'speed' ? action.dynamicsShape : 'linear',
    dynamicsDimension: action.dynamicsDimension as SpeedEventAction['dynamicsDimension'],
    dynamicsValue: action.dynamicsValue,
  };
}

function defaultAction(kind: ScenarioEventAction['kind']): ScenarioEventAction {
  if (kind === 'laneChange') {
    return {
      kind: 'laneChange',
      relativeTargetLane: 1,
      dynamicsDimension: 'distance',
      dynamicsValue: 0,
    };
  }
  return {
    kind: 'speed',
    targetSpeed: 5,
    dynamicsShape: 'linear',
    dynamicsDimension: 'time',
    dynamicsValue: 1,
  };
}
