import { describe, expect, it } from 'vitest';
import type {
  ScenarioDoc,
  ScenarioEvent,
  ScenarioEventAction,
  ScenarioObstacle,
  ScenarioTrigger,
  SpeedEventAction,
} from '@/types/scenario';
import { getScenarioEventTriggerTimes, sampleScenarioAt } from '../../scenarioSampler';

function baseDoc(partial: Partial<ScenarioDoc> = {}): ScenarioDoc {
  return {
    format: 'openscenario',
    meta: { id: 'engine-triggers', tags: [], simulatorTime: 20 },
    ego: { start: { x: 0, y: 0 }, end: { x: 0, y: 0 }, waypoints: [] },
    obstacles: [],
    trafficLights: [],
    raw: {},
    ...partial,
  };
}

function obstacle(partial: Partial<ScenarioObstacle> = {}): ScenarioObstacle {
  return {
    uid: 'ob1',
    name: 'npc',
    apolloId: 1,
    kind: 'vehicle',
    dimensions: { length: 4, width: 2, height: 1.5 },
    position: { x: 0, y: 0, h: 0 },
    initialSpeed: 10,
    moving: true,
    trajectory: [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ],
    triggerType: 'NA',
    events: [],
    ref: null,
    ...partial,
  };
}

function speedEvent(
  uid: string,
  trigger: ScenarioTrigger,
  action: Partial<SpeedEventAction> = {},
): ScenarioEvent {
  return {
    uid,
    name: uid,
    trigger,
    action: {
      kind: 'speed',
      targetSpeed: 10,
      dynamicsShape: 'linear',
      dynamicsDimension: 'time',
      dynamicsValue: 0,
      ...action,
    },
    ref: null,
  };
}

function laneChangeAction(
  partial: Partial<Extract<ScenarioEventAction, { kind: 'laneChange' }>> = {},
): ScenarioEventAction {
  return {
    kind: 'laneChange',
    relativeTargetLane: 1,
    dynamicsDimension: 'time',
    dynamicsValue: 0,
    ...partial,
  };
}

function multiActionEvent(
  uid: string,
  trigger: ScenarioTrigger,
  actions: ScenarioEventAction[],
): ScenarioEvent {
  return { uid, name: uid, trigger, action: actions[0]!, actions, ref: null };
}

describe('engine: distance and relativeDistance triggers', () => {
  it('fires an exact distance crossing and drives motion from that time', () => {
    const ob = obstacle({
      events: [
        speedEvent(
          'ev1',
          { kind: 'distance', rule: 'lessOrEqual', value: 0.5, position: { x: 40, y: 0 } },
          { targetSpeed: 5 },
        ),
      ],
    });
    const doc = baseDoc({ obstacles: [ob] });

    expect(sampleScenarioAt(doc, 3.9).obstacles[0]!.position.x).toBeCloseTo(39, 3);
    // ev1 fires at x=39.5 (t=3.95) and slows the obstacle to 5 m/s.
    expect(sampleScenarioAt(doc, 4).obstacles[0]!.position.x).toBeCloseTo(39.75, 2);
    const times = getScenarioEventTriggerTimes(doc);
    expect(times.get('ev1')).toBeCloseTo(3.95, 5);
  });

  it('uses euclid, longitudinal and lateral projections for relativeDistance', () => {
    const target = obstacle({
      uid: 'target',
      name: 'target',
      moving: false,
      trajectory: [],
      position: { x: 50, y: 0, h: 0 },
      initialSpeed: 0,
    });
    const mover = obstacle({
      uid: 'mover',
      trajectory: [
        { x: 0, y: 5 },
        { x: 100, y: 5 },
      ],
      events: [
        speedEvent('ev-long', {
          kind: 'relativeDistance',
          rule: 'lessOrEqual',
          value: 10,
          targetRef: 'target',
          relativeDistanceType: 'longitudinal',
        }),
        speedEvent('ev-euclid', {
          kind: 'relativeDistance',
          rule: 'lessOrEqual',
          value: 10,
          targetRef: 'target',
          relativeDistanceType: 'euclidianDistance',
        }),
      ],
    });
    const doc = baseDoc({ obstacles: [target, mover] });
    const times = getScenarioEventTriggerTimes(doc);

    expect(times.get('ev-long')).toBeCloseTo(4, 5);
    expect(times.get('ev-euclid')).toBeCloseTo(4.1339745962, 5);
  });

  it('projects relativeDistance onto the target heading for lateral and longitudinal motion', () => {
    const target = obstacle({
      uid: 'target',
      name: 'target',
      moving: false,
      trajectory: [],
      position: { x: 50, y: 0, h: 0 },
      initialSpeed: 0,
    });
    const mover = obstacle({
      uid: 'mover',
      trajectory: [
        { x: 50, y: -20 },
        { x: 50, y: 20 },
      ],
      events: [
        speedEvent('ev-lat', {
          kind: 'relativeDistance',
          rule: 'lessOrEqual',
          value: 10,
          targetRef: 'target',
          relativeDistanceType: 'lateral',
        }),
        speedEvent('ev-long-zero', {
          kind: 'relativeDistance',
          rule: 'lessOrEqual',
          value: 10,
          targetRef: 'target',
          relativeDistanceType: 'longitudinal',
        }),
      ],
    });
    const doc = baseDoc({ obstacles: [target, mover] });
    const times = getScenarioEventTriggerTimes(doc);

    // Lateral distance |y| drops to 10 when y = -10 (t = 1s).
    expect(times.get('ev-lat')).toBeCloseTo(1, 5);
    // Longitudinal offset is always 0, so it fires immediately.
    expect(times.get('ev-long-zero')).toBe(0);
  });

  it('returns physical trigger times for the 3.95 / 4.05 fixture while applying the speed action', () => {
    const ob = obstacle({
      uid: 'ob1',
      initialSpeed: 10,
      trajectory: [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
      ],
      events: [
        speedEvent(
          'ev1',
          { kind: 'distance', rule: 'lessOrEqual', value: 0.5, position: { x: 40, y: 0 } },
          { targetSpeed: 5 },
        ),
        multiActionEvent(
          'ev2',
          {
            kind: 'relativeDistance',
            rule: 'lessOrEqual',
            value: 10,
            targetRef: 'Ego',
            relativeDistanceType: 'euclidianDistance',
          },
          [laneChangeAction({ dynamicsDimension: 'time', dynamicsValue: 0 })],
        ),
        speedEvent(
          'ev3',
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 7 },
          { targetSpeed: 5 },
        ),
      ],
    });
    const doc = baseDoc({
      meta: { id: 'timeline-fixture', tags: [], simulatorTime: 10 },
      ego: { start: { x: 50, y: 0 }, end: { x: 50, y: 0 }, waypoints: [] },
      obstacles: [ob],
    });

    const times = getScenarioEventTriggerTimes(doc);
    expect(times.get('ev1')).toBeCloseTo(3.95, 5);
    // ev1 slows the obstacle to 5 m/s at 3.95s, so it reaches x=40 (ev2) at 4.05s.
    expect(times.get('ev2')).toBeCloseTo(4.05, 5);
    expect(times.get('ev3')).toBe(7);

    // Physical sampling still applies the 3.95s speed drop.
    expect(sampleScenarioAt(doc, 3.9).obstacles[0]!.position.x).toBeCloseTo(39, 3);
    expect(sampleScenarioAt(doc, 4).obstacles[0]!.position.x).toBeCloseTo(39.75, 2);
  });

  it('projects relativeDistance along the target heading rather than world axes', () => {
    const target = obstacle({
      uid: 'target',
      name: 'target',
      moving: false,
      trajectory: [],
      position: { x: 50, y: 0, h: Math.PI / 2 },
      initialSpeed: 0,
    });
    const mover = obstacle({
      uid: 'mover',
      trajectory: [
        { x: 0, y: 5 },
        { x: 100, y: 5 },
      ],
      events: [
        speedEvent('ev-lat-rot', {
          kind: 'relativeDistance',
          rule: 'lessOrEqual',
          value: 10,
          targetRef: 'target',
          relativeDistanceType: 'lateral',
        }),
        speedEvent('ev-long-rot', {
          kind: 'relativeDistance',
          rule: 'lessOrEqual',
          value: 4,
          targetRef: 'target',
          relativeDistanceType: 'longitudinal',
        }),
      ],
    });
    const doc = baseDoc({ obstacles: [target, mover] });
    const times = getScenarioEventTriggerTimes(doc);

    // With the target facing north, lateral is |x-50| and longitudinal is a constant 5.
    expect(times.get('ev-lat-rot')).toBeCloseTo(4, 5);
    expect(times.has('ev-long-rot')).toBe(false);
  });

  it('skips a relativeTargetSpeed action when the referenced entity is missing', () => {
    const ob = obstacle({
      events: [
        speedEvent(
          'ev-missing-target',
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 1 },
          { relativeTargetSpeed: { entityRef: 'ghost', valueType: 'factor', value: 2 } },
        ),
      ],
    });
    const doc = baseDoc({ obstacles: [ob] });

    expect(sampleScenarioAt(doc, 2).obstacles[0]!.position.x).toBeCloseTo(20, 2);
    expect(getScenarioEventTriggerTimes(doc).get('ev-missing-target')).toBe(1);
  });

  it('reports simulationTime trigger times on the analytic fast path', () => {
    const ob = obstacle({
      events: [
        speedEvent(
          'ev-simple',
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 5 },
          { targetSpeed: 0 },
        ),
      ],
    });
    const doc = baseDoc({
      meta: { id: 'analytic-trigger', tags: [], simulatorTime: 10 },
      obstacles: [ob],
    });

    expect(getScenarioEventTriggerTimes(doc).get('ev-simple')).toBe(5);
  });

  it('omits never-firing triggers from the trigger-time map', () => {
    const ob = obstacle({
      events: [
        speedEvent(
          'ev-no-pos',
          { kind: 'distance', rule: 'lessOrEqual', value: 1 },
          { targetSpeed: 20 },
        ),
        speedEvent('ev-no-target', { kind: 'relativeDistance', rule: 'lessOrEqual', value: 1 }),
        speedEvent(
          'ev-ghost',
          { kind: 'relativeDistance', rule: 'lessOrEqual', value: 1, targetRef: 'ghost' },
          { targetSpeed: 20 },
        ),
        speedEvent(
          'ev-future',
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 50 },
          { targetSpeed: 20 },
        ),
        speedEvent(
          'ev-ok',
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 1 },
          { targetSpeed: 10 },
        ),
      ],
    });
    const doc = baseDoc({ obstacles: [ob] });
    const times = getScenarioEventTriggerTimes(doc);

    expect(times.get('ev-ok')).toBe(1);
    expect(times.has('ev-no-pos')).toBe(false);
    expect(times.has('ev-no-target')).toBe(false);
    expect(times.has('ev-ghost')).toBe(false);
    expect(times.has('ev-future')).toBe(false);
  });
});

describe('engine: multi-action events', () => {
  it('applies multiple actions of one event in order', () => {
    const ob = obstacle({
      events: [
        multiActionEvent('ev-multi', { kind: 'simulationTime', rule: 'greaterOrEqual', value: 1 }, [
          laneChangeAction({ relativeTargetLane: 1, dynamicsDimension: 'time', dynamicsValue: 0 }),
          {
            kind: 'speed',
            targetSpeed: 20,
            dynamicsShape: 'linear',
            dynamicsDimension: 'time',
            dynamicsValue: 0,
          },
        ]),
      ],
    });
    const doc = baseDoc({ obstacles: [ob] });
    const pose = sampleScenarioAt(doc, 2).obstacles[0]!.position;

    expect(pose.x).toBeCloseTo(30, 2);
    expect(pose.y).toBeCloseTo(3.5, 2);
  });

  it('lets a later speed action override an earlier one in the same event', () => {
    const ob = obstacle({
      events: [
        multiActionEvent(
          'ev-multi-speed',
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 1 },
          [
            {
              kind: 'speed',
              targetSpeed: 20,
              dynamicsShape: 'linear',
              dynamicsDimension: 'time',
              dynamicsValue: 0,
            },
            {
              kind: 'speed',
              targetSpeed: 10,
              dynamicsShape: 'linear',
              dynamicsDimension: 'time',
              dynamicsValue: 0,
            },
          ],
        ),
      ],
    });
    const doc = baseDoc({ obstacles: [ob] });
    expect(sampleScenarioAt(doc, 2).obstacles[0]!.position.x).toBeCloseTo(20, 2);
  });
});
