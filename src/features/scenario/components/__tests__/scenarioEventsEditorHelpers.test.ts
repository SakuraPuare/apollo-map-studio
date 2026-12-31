import { describe, expect, it } from 'vitest';
import { t } from '@/i18n';
import type {
  EventRef,
  ScenarioEventAction,
  ScenarioTrigger,
  SpeedEventAction,
} from '@/types/scenario';
import {
  EGO_ENTITY_REF,
  actionNamePath,
  effectiveTriggeringRefs,
  entityRefOptions,
  nextTriggerForKind,
  patchRelativeTargetSpeed,
  readActionName,
  toggleTriggeringEntity,
  triggeringEntityOptions,
  withSpeedTargetMode,
  withTriggeringEntitiesRule,
} from '@/features/editor/components/panels/InspectorForms/scenarioEventsEditorHelpers';

const absoluteSpeed: SpeedEventAction = {
  kind: 'speed',
  targetSpeed: 8,
  dynamicsShape: 'linear',
  dynamicsDimension: 'time',
  dynamicsValue: 2,
};

const relativeSpeed: SpeedEventAction = {
  ...absoluteSpeed,
  targetSpeed: 0,
  relativeTargetSpeed: { entityRef: 'Ego', valueType: 'factor', value: 0.5 },
};

describe('scenarioEventsEditorHelpers', () => {
  it('always offers Ego plus every entity ref and the current value exactly once', () => {
    expect(entityRefOptions(t, ['NPC_1', 'NPC_2', 'NPC_1'], undefined)).toEqual([
      { value: '', label: t('scenario.events.unset') },
      { value: 'Ego', label: 'Ego' },
      { value: 'NPC_1', label: 'NPC_1' },
      { value: 'NPC_2', label: 'NPC_2' },
    ]);
    expect(entityRefOptions(t, [], 'Ego', false)).toEqual([{ value: 'Ego', label: 'Ego' }]);
    expect(entityRefOptions(t, ['NPC_1'], 'NPC_9')).toEqual([
      { value: '', label: t('scenario.events.unset') },
      { value: 'Ego', label: 'Ego' },
      { value: 'NPC_1', label: 'NPC_1' },
      { value: 'NPC_9', label: 'NPC_9' },
    ]);
    expect(entityRefOptions(t, [], 'Ego')).not.toContainEqual({ value: '', label: 'Ego' });
  });

  it('seeds new relativeDistance triggers to Ego while preserving an existing target and position', () => {
    const seeded = nextTriggerForKind(
      { kind: 'simulationTime', rule: 'greaterOrEqual', value: 5 },
      'relativeDistance',
    );
    expect(seeded).toEqual({
      kind: 'relativeDistance',
      rule: 'greaterOrEqual',
      value: 5,
      targetRef: EGO_ENTITY_REF,
    });

    const kept = nextTriggerForKind(
      {
        kind: 'relativeDistance',
        rule: 'lessOrEqual',
        value: 50,
        targetRef: 'NPC_2',
        relativeDistanceType: 'lateral',
      },
      'relativeDistance',
    );
    expect(kept.targetRef).toBe('NPC_2');
    expect(kept.relativeDistanceType).toBe('lateral');

    const distance = nextTriggerForKind(null, 'distance');
    expect(distance).toEqual({
      kind: 'distance',
      rule: 'greaterOrEqual',
      value: 0,
      position: { x: 0, y: 0 },
    });
  });

  it('switches between absolute and relative target speed without losing unrelated dynamics', () => {
    const relative = withSpeedTargetMode(absoluteSpeed, 'relative');
    expect(relative).toEqual({
      kind: 'speed',
      targetSpeed: 0,
      dynamicsShape: 'linear',
      dynamicsDimension: 'time',
      dynamicsValue: 2,
      relativeTargetSpeed: { entityRef: 'Ego', valueType: 'factor', value: 1 },
    });
    expect(withSpeedTargetMode(relative, 'relative')).toBe(relative);

    const absolute = withSpeedTargetMode(relativeSpeed, 'absolute');
    expect(absolute).toEqual({ ...absoluteSpeed, targetSpeed: 0 });
    expect(absolute).not.toHaveProperty('relativeTargetSpeed');
    expect(withSpeedTargetMode(absolute, 'absolute')).toBe(absolute);
  });

  it('offers Ego plus every entity and currently selected triggering ref exactly once', () => {
    expect(triggeringEntityOptions(['NPC_1', 'NPC_2'], ['Ego', 'NPC_2', 'GHOST'])).toEqual([
      { value: 'Ego', label: 'Ego' },
      { value: 'NPC_1', label: 'NPC_1' },
      { value: 'NPC_2', label: 'NPC_2' },
      { value: 'GHOST', label: 'GHOST' },
    ]);
    expect(triggeringEntityOptions([], undefined)).toEqual([{ value: 'Ego', label: 'Ego' }]);
  });

  it('defaults triggering refs to the actor and materializes them when rule/refs change', () => {
    const trigger: ScenarioTrigger = {
      kind: 'relativeDistance',
      rule: 'lessOrEqual',
      value: 5,
      targetRef: 'Ego',
    };
    expect(effectiveTriggeringRefs(trigger, 'NPC_1')).toEqual(['NPC_1']);
    expect(effectiveTriggeringRefs(null, 'NPC_1')).toEqual(['NPC_1']);
    expect(
      effectiveTriggeringRefs({ ...trigger, triggeringEntityRefs: ['Ego', 'NPC_2'] }, 'NPC_1'),
    ).toEqual(['Ego', 'NPC_2']);

    expect(withTriggeringEntitiesRule(trigger, 'NPC_1', 'all')).toEqual({
      ...trigger,
      triggeringEntitiesRule: 'all',
      triggeringEntityRefs: ['NPC_1'],
    });

    const checked = toggleTriggeringEntity(trigger, 'NPC_1', 'Ego', true);
    expect(checked).toMatchObject({
      triggeringEntitiesRule: 'any',
      triggeringEntityRefs: ['NPC_1', 'Ego'],
    });
    expect(toggleTriggeringEntity(checked, 'NPC_1', 'Ego', true).triggeringEntityRefs).toEqual([
      'NPC_1',
      'Ego',
    ]);
    expect(toggleTriggeringEntity(checked, 'NPC_1', 'Ego', false).triggeringEntityRefs).toEqual([
      'NPC_1',
    ]);
    // OS 要求至少一个 entityRef：取消最后一个 ref 是 no-op。
    expect(toggleTriggeringEntity(trigger, 'NPC_1', 'NPC_1', false).triggeringEntityRefs).toEqual([
      'NPC_1',
    ]);
  });

  it('patches existing relativeTargetSpeed fields without dropping the relative form', () => {
    const patched = patchRelativeTargetSpeed(relativeSpeed, { entityRef: 'NPC_1', value: 0.25 });
    expect(patched).toMatchObject({
      kind: 'speed',
      targetSpeed: 0,
      relativeTargetSpeed: { entityRef: 'NPC_1', valueType: 'factor', value: 0.25 },
    });
    expect(patchRelativeTargetSpeed(relativeSpeed, { valueType: 'delta' })).toMatchObject({
      relativeTargetSpeed: { entityRef: 'Ego', valueType: 'delta', value: 0.5 },
    });

    const laneChange: ScenarioEventAction = {
      kind: 'laneChange',
      relativeTargetLane: 1,
      dynamicsDimension: 'distance',
      dynamicsValue: 4,
    };
    expect(patchRelativeTargetSpeed(absoluteSpeed, { value: 1 })).toBe(absoluteSpeed);
    expect(patchRelativeTargetSpeed(laneChange, { value: 1 })).toBe(laneChange);
  });

  it('addresses raw action names by EventRef and tolerates missing records', () => {
    const ref: EventRef = {
      storyIndex: 1,
      actIndex: 2,
      mgIndex: 3,
      manIndex: 4,
      eventIndex: 1,
    };
    expect(actionNamePath(ref, 2)).toEqual([
      'scenario',
      'storyboard',
      'stories',
      1,
      'acts',
      2,
      'maneuverGroups',
      3,
      'maneuvers',
      4,
      'events',
      1,
      'actions',
      2,
      'name',
    ]);
    const raw: Record<string, unknown> = {
      id: 'scenario-id',
      scenario: {
        storyboard: {
          stories: [
            {},
            {
              acts: [
                {},
                {},
                {
                  maneuverGroups: [
                    {},
                    {},
                    {},
                    {
                      maneuvers: [
                        {},
                        {},
                        {},
                        {},
                        {
                          events: [
                            {},
                            {
                              actions: [{ name: 'first-action' }, { name: 'second-action' }],
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      },
    };
    expect(readActionName(raw, ref, 0)).toBe('first-action');
    expect(readActionName(raw, ref, 1)).toBe('second-action');
    expect(readActionName(raw, ref, 2)).toBe('');
    expect(readActionName(raw, null, 0)).toBe('');
    expect(readActionName(undefined, ref, 0)).toBe('');
    expect(readActionName({ scenario: { storyboard: { stories: 'nope' } } }, ref, 0)).toBe('');
  });
});
