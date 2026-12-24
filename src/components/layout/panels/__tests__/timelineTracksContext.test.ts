import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ScenarioDoc, ScenarioEvent, ScenarioObstacle } from '@/types/scenario';
import type { PosedScenario, SimulationContext } from '@/io/scenario/simulation/types';
import type * as ScenarioSamplerModule from '@/io/scenario/scenarioSampler';
import { buildTimelineTracks } from '../timelineTracks';

const samplerCalls = vi.hoisted(
  () => [] as Array<{ t: number; ctx: SimulationContext | undefined }>,
);
const triggerTimeCalls = vi.hoisted(() => [] as Array<{ ctx: SimulationContext | undefined }>);
const omitEngineTimes = vi.hoisted(() => ({ value: false }));

vi.mock('@/io/scenario/scenarioSampler', async (importOriginal) => {
  const actual = await importOriginal<typeof ScenarioSamplerModule>();
  return {
    ...actual,
    sampleScenarioAt: (doc: ScenarioDoc, t: number, ctx?: SimulationContext): PosedScenario => {
      samplerCalls.push({ t, ctx });
      return actual.sampleScenarioAt(doc, t, ctx);
    },
    getScenarioEventTriggerTimes: (
      doc: ScenarioDoc,
      ctx?: SimulationContext,
    ): Map<string, number> => {
      triggerTimeCalls.push({ ctx });
      return omitEngineTimes.value
        ? new Map<string, number>()
        : actual.getScenarioEventTriggerTimes(doc, ctx);
    },
  };
});

function baseDoc(partial: Partial<ScenarioDoc> = {}): ScenarioDoc {
  return {
    format: 'openscenario',
    meta: { id: 'timeline-ctx', tags: [], simulatorTime: 10 },
    ego: { start: { x: 0, y: 0 }, end: { x: 10, y: 0 }, waypoints: [] },
    obstacles: [],
    trafficLights: [],
    raw: {},
    ...partial,
  };
}

function distanceEvent(): ScenarioEvent {
  return {
    uid: 'ev-distance',
    name: 'ev',
    trigger: { kind: 'distance', rule: 'lessOrEqual', value: 0.5, position: { x: 40, y: 0 } },
    action: {
      kind: 'speed',
      targetSpeed: 5,
      dynamicsShape: 'linear',
      dynamicsDimension: 'time',
      dynamicsValue: 0,
    },
    ref: null,
  };
}

function obstacle(events: ScenarioEvent[]): ScenarioObstacle {
  return {
    uid: 'ob1',
    name: '1',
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
    events,
    ref: null,
  };
}

function eventKeyframes(doc: ScenarioDoc, ctx?: SimulationContext): number[] {
  const track = buildTimelineTracks(doc, 10, ctx).find((item) => item.id === 'ob-ob1')!;
  return track.keyframes.map((kf) => kf.time);
}

afterEach(() => {
  samplerCalls.length = 0;
  triggerTimeCalls.length = 0;
  omitEngineTimes.value = false;
});

describe('buildTimelineTracks simulation context passthrough', () => {
  it('passes the lane context to the engine trigger-time helper', () => {
    const doc = baseDoc({ obstacles: [obstacle([distanceEvent()])] });
    const ctx: SimulationContext = { lanes: { lanes: new Map() } };

    const times = eventKeyframes(doc, ctx);

    expect(triggerTimeCalls.length).toBeGreaterThan(0);
    expect(triggerTimeCalls.every((call) => call.ctx === ctx)).toBe(true);
    expect(times).toContain(3.95);
  });

  it('falls back to ctx-aware frame sampling when the helper omits an event', () => {
    const doc = baseDoc({ obstacles: [obstacle([distanceEvent()])] });
    const ctx: SimulationContext = { lanes: { lanes: new Map() } };
    omitEngineTimes.value = true;

    const times = eventKeyframes(doc, ctx);

    expect(samplerCalls.length).toBeGreaterThan(1);
    expect(samplerCalls[0]!.t).toBe(0);
    expect(samplerCalls.every((call) => call.ctx === ctx)).toBe(true);
    // Frame root-solving drifts slightly once the speed change drives motion.
    expect(times.some((time) => Math.abs(time - 3.95) < 0.1)).toBe(true);
  });

  it('applies triggeringEntityRefs and delay in the frame-sampling fallback', () => {
    const refEvent: ScenarioEvent = {
      uid: 'ev-ref-delay',
      name: 'ev',
      trigger: {
        kind: 'relativeDistance',
        rule: 'lessOrEqual',
        value: 20,
        targetRef: 'Ego',
        relativeDistanceType: 'euclidianDistance',
        triggeringEntitiesRule: 'any',
        triggeringEntityRefs: ['npc2'],
        delay: 1,
      },
      action: {
        kind: 'speed',
        targetSpeed: 5,
        dynamicsShape: 'linear',
        dynamicsDimension: 'time',
        dynamicsValue: 0,
      },
      ref: null,
    };
    const owner = {
      ...obstacle([refEvent]),
      uid: 'ob1',
      name: 'npc1',
      position: { x: 0, y: 50, h: 0 },
      trajectory: [
        { x: 0, y: 50 },
        { x: 120, y: 50 },
      ],
    };
    const npc2 = {
      ...obstacle([]),
      uid: 'ob2',
      name: 'npc2',
      position: { x: 0, y: 0, h: 0 },
      trajectory: [
        { x: 0, y: 0 },
        { x: 120, y: 0 },
      ],
    };
    const doc = baseDoc({
      meta: { id: 'timeline-ctx-refs', tags: [], simulatorTime: 12 },
      ego: { start: { x: 100, y: 0 }, end: { x: 100, y: 0 }, waypoints: [] },
      obstacles: [owner, npc2],
    });
    omitEngineTimes.value = true;

    const times = eventKeyframes(doc);

    expect(times.some((time) => Math.abs(time - 9) < 0.1)).toBe(true);
  });

  it('samples without a context when none is supplied', () => {
    const doc = baseDoc({ obstacles: [obstacle([distanceEvent()])] });
    omitEngineTimes.value = true;

    eventKeyframes(doc);

    expect(samplerCalls.length).toBeGreaterThan(0);
    expect(samplerCalls.every((call) => call.ctx === undefined)).toBe(true);
  });
});
