import { describe, expect, it } from 'vitest';
import { makeProjection, utmProjString } from '@/io/proto/projection';
import { buildTimelineTracks } from '@/features/scenario/components/timelineTracks';
import type {
  ScenarioDoc,
  ScenarioEvent,
  ScenarioObstacle,
  ScenarioTrafficLight,
  ScenarioTrigger,
} from '@/types/scenario';
import { buildScenarioDynamicFeatures } from '../scenarioFeatures';
import { sampleScenarioAt } from '../scenarioSampler';

const proj = makeProjection(utmProjString(50, 'N'));

function makeDoc(partial: Partial<ScenarioDoc> = {}): ScenarioDoc {
  return {
    format: 'openscenario',
    meta: { id: 'playback-completeness', tags: [], simulatorTime: 10 },
    ego: { start: { x: 0, y: 0 }, end: { x: 100, y: 0 }, waypoints: [] },
    obstacles: [],
    trafficLights: [],
    raw: {},
    ...partial,
  };
}

function trafficLight(partial: Partial<ScenarioTrafficLight> = {}): ScenarioTrafficLight {
  return {
    uid: 'tl1',
    signalId: 'Sig_1',
    location: { x: 50, y: 0 },
    triggerType: 'DISTANCE',
    triggerValue: 5,
    initialColor: 'RED',
    stateGroup: [{ color: 'GREEN', keepTime: 20 }],
    ref: null,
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
    position: { x: 0, y: 50, h: 0 },
    initialSpeed: 0,
    moving: false,
    trajectory: [],
    triggerType: 'NA',
    events: [],
    ref: null,
    ...partial,
  };
}

function speedEvent(trigger: ScenarioTrigger, uid = 'ev-speed'): ScenarioEvent {
  return {
    uid,
    name: uid,
    trigger,
    action: {
      kind: 'speed',
      targetSpeed: 10,
      dynamicsShape: 'linear',
      dynamicsDimension: 'time',
      dynamicsValue: 1,
    },
    ref: null,
  };
}

function laneChangeEvent(trigger: ScenarioTrigger, uid = 'ev-lane'): ScenarioEvent {
  return {
    uid,
    name: uid,
    trigger,
    action: {
      kind: 'laneChange',
      relativeTargetLane: 1,
      dynamicsDimension: 'time',
      dynamicsValue: 1,
    },
    ref: null,
  };
}

describe('scenario playback completeness: DISTANCE traffic light triggers', () => {
  it('starts when the ego enters triggerValue range of the light location', () => {
    const doc = makeDoc({ trafficLights: [trafficLight()] });

    expect(sampleScenarioAt(doc, 4.4).trafficLights[0]!.color).toBe('RED');
    expect(sampleScenarioAt(doc, 4.5).trafficLights[0]!.color).toBe('GREEN');
    expect(sampleScenarioAt(doc, 4.6).trafficLights[0]!.color).toBe('GREEN');
  });

  it('treats the range boundary as inclusive at t=0 and while crossing it', () => {
    const inside = makeDoc({
      trafficLights: [trafficLight({ location: { x: 3, y: 0 }, triggerValue: 5 })],
    });
    const atRange = makeDoc({
      trafficLights: [trafficLight({ location: { x: 5, y: 0 }, triggerValue: 5 })],
    });
    const behindAtRange = makeDoc({
      trafficLights: [trafficLight({ location: { x: -5, y: 0 }, triggerValue: 5 })],
    });
    const behindOutOfRange = makeDoc({
      trafficLights: [trafficLight({ location: { x: -5.01, y: 0 }, triggerValue: 5 })],
    });

    expect(sampleScenarioAt(inside, 0).trafficLights[0]!.color).toBe('GREEN');
    expect(sampleScenarioAt(atRange, 0).trafficLights[0]!.color).toBe('GREEN');
    expect(sampleScenarioAt(behindAtRange, 0).trafficLights[0]!.color).toBe('GREEN');
    expect(sampleScenarioAt(behindOutOfRange, 0).trafficLights[0]!.color).toBe('RED');
  });

  it('follows the full ego path through waypoints', () => {
    const doc = makeDoc({
      ego: {
        start: { x: 0, y: 0 },
        waypoints: [{ x: 0, y: 50 }],
        end: { x: 100, y: 50 },
      },
      trafficLights: [trafficLight({ location: { x: 20, y: 50 }, triggerValue: 5 })],
    });

    expect(sampleScenarioAt(doc, 2).trafficLights[0]!.color).toBe('RED');
    expect(sampleScenarioAt(doc, 4.2).trafficLights[0]!.color).toBe('RED');
    expect(sampleScenarioAt(doc, 4.4).trafficLights[0]!.color).toBe('GREEN');
  });

  it('stays at the initial color when the ego path never enters range', () => {
    const doc = makeDoc({
      trafficLights: [trafficLight({ location: { x: 50, y: 20 }, triggerValue: 5 })],
    });

    for (const t of [0, 5, 10, 25]) {
      expect(sampleScenarioAt(doc, t).trafficLights[0]!.color).toBe('RED');
    }
  });

  it('treats a missing or zero triggerValue as a zero-range trigger', () => {
    const missingOnPath = makeDoc({
      trafficLights: [trafficLight({ location: { x: 50, y: 0 }, triggerValue: undefined })],
    });
    const missingOffPath = makeDoc({
      trafficLights: [trafficLight({ location: { x: 50, y: 10 }, triggerValue: undefined })],
    });
    const zeroOnPath = makeDoc({
      trafficLights: [trafficLight({ location: { x: 50, y: 0 }, triggerValue: 0 })],
    });

    expect(sampleScenarioAt(missingOnPath, 4.9).trafficLights[0]!.color).toBe('RED');
    expect(sampleScenarioAt(missingOnPath, 5).trafficLights[0]!.color).toBe('GREEN');
    expect(sampleScenarioAt(missingOffPath, 5).trafficLights[0]!.color).toBe('RED');
    expect(sampleScenarioAt(zeroOnPath, 4.9).trafficLights[0]!.color).toBe('RED');
    expect(sampleScenarioAt(zeroOnPath, 5).trafficLights[0]!.color).toBe('GREEN');
  });

  it('stays at the initial color when there is no usable ego path', () => {
    const nonFiniteEgo = makeDoc({
      ego: {
        start: { x: Number.NaN, y: Number.NaN },
        end: { x: Number.NaN, y: Number.NaN },
        waypoints: [],
      },
      trafficLights: [trafficLight({ location: { x: 0, y: 0 }, triggerValue: 10 })],
    });
    const parkedAway = makeDoc({
      ego: {
        start: { x: 0, y: 100 },
        end: { x: 0, y: 100 },
        waypoints: [],
      },
      trafficLights: [trafficLight({ location: { x: 0, y: 0 }, triggerValue: 10 })],
    });

    for (const t of [0, 5, 10]) {
      expect(sampleScenarioAt(nonFiniteEgo, t).trafficLights[0]!.color).toBe('RED');
      expect(sampleScenarioAt(parkedAway, t).trafficLights[0]!.color).toBe('RED');
    }
  });

  it('preserves TIME-triggered light timing and cycling', () => {
    const doc = makeDoc({
      trafficLights: [
        trafficLight({
          triggerType: 'TIME',
          triggerValue: 4,
          initialColor: 'RED',
          stateGroup: [
            { color: 'GREEN', keepTime: 3 },
            { color: 'YELLOW', keepTime: 3 },
          ],
        }),
      ],
    });

    expect(sampleScenarioAt(doc, 3.9).trafficLights[0]!.color).toBe('RED');
    expect(sampleScenarioAt(doc, 4).trafficLights[0]!.color).toBe('GREEN');
    expect(sampleScenarioAt(doc, 7).trafficLights[0]!.color).toBe('YELLOW');
    expect(sampleScenarioAt(doc, 10).trafficLights[0]!.color).toBe('GREEN');
  });
});

describe('scenario playback completeness: traffic light feature blink state', () => {
  it('emits blink from the document initial state when no posed state is supplied', () => {
    const doc = makeDoc({
      trafficLights: [
        trafficLight({ uid: 'tl-blink', initialBlink: true }),
        trafficLight({ uid: 'tl-solid' }),
      ],
    });

    const features = buildScenarioDynamicFeatures(proj, doc).trafficLights.features;

    expect(features[0]!.properties).toMatchObject({ uid: 'tl-blink', blink: true });
    expect(features[1]!.properties).toMatchObject({ uid: 'tl-solid', blink: false });
  });

  it('uses posed blink overrides and falls back per uid', () => {
    const doc = makeDoc({
      trafficLights: [
        trafficLight({ uid: 'tl-posed-blink', initialBlink: false }),
        trafficLight({ uid: 'tl-posed-solid', initialBlink: true }),
        trafficLight({ uid: 'tl-unposed', initialBlink: true }),
      ],
    });

    const features = buildScenarioDynamicFeatures(proj, doc, {
      obstacles: [],
      trafficLights: [
        { uid: 'tl-posed-blink', color: 'GREEN', blink: true },
        { uid: 'tl-posed-solid', color: 'RED', blink: false },
      ],
      ego: null,
    }).trafficLights.features;

    expect(features[0]!.properties).toMatchObject({
      uid: 'tl-posed-blink',
      color: '#22c55e',
      blink: true,
    });
    expect(features[1]!.properties).toMatchObject({
      uid: 'tl-posed-solid',
      color: '#ef4444',
      blink: false,
    });
    expect(features[2]!.properties).toMatchObject({ uid: 'tl-unposed', blink: true });
  });
});

describe('scenario playback completeness: timeline tracks', () => {
  it('emits keyframes for simulationTime, distance, and relativeDistance event triggers', () => {
    const duration = 10;
    const doc = makeDoc({
      meta: { id: 'timeline-events', tags: [], simulatorTime: duration },
      ego: { start: { x: 80, y: 0 }, end: { x: 80, y: 0 }, waypoints: [] },
      obstacles: [
        obstacle({
          uid: 'ob1',
          name: 'npc',
          moving: true,
          initialSpeed: 10,
          triggerType: 'NA',
          position: { x: 0, y: 0, h: 0 },
          trajectory: [
            { x: 0, y: 0 },
            { x: 100, y: 0 },
          ],
          events: [
            speedEvent({ kind: 'simulationTime', rule: 'greaterOrEqual', value: 2 }, 'ev-time'),
            speedEvent(
              { kind: 'distance', rule: 'lessOrEqual', value: 5, position: { x: 50, y: 0 } },
              'ev-distance',
            ),
            laneChangeEvent(
              {
                kind: 'relativeDistance',
                rule: 'lessOrEqual',
                value: 10,
                targetRef: 'Ego',
                relativeDistanceType: 'euclidianDistance',
              },
              'ev-relative',
            ),
          ],
        }),
      ],
    });

    const tracks = buildTimelineTracks(doc, duration);
    const track = tracks.find((candidate) => candidate.id === 'ob-ob1');
    expect(track).toBeDefined();

    const times = track!.keyframes.map((kf) => kf.time);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(times).toContain(2);

    expect(track!.keyframes.find((kf) => Math.abs(kf.time - 4.5) <= 0.3)).toBeDefined();
    expect(track!.keyframes.find((kf) => Math.abs(kf.time - 7) <= 0.3)).toBeDefined();
  });

  it('aligns DISTANCE-triggered traffic light keyframes with sampler timing', () => {
    const doc = makeDoc({
      trafficLights: [
        trafficLight({
          uid: 'tl-dist',
          location: { x: 50, y: 0 },
          triggerValue: 5,
          stateGroup: [
            { color: 'GREEN', keepTime: 20 },
            { color: 'YELLOW', keepTime: 20 },
          ],
        }),
      ],
    });

    const tracks = buildTimelineTracks(doc, 10);
    const track = tracks.find((candidate) => candidate.id === 'tl-tl-dist');
    expect(track).toBeDefined();

    const first = track!.keyframes.find((kf) => Math.abs(kf.time - 4.5) <= 0.01);
    expect(first).toBeDefined();
    expect(first!.label).toBe('GREEN');

    const start = first!.time;
    expect(sampleScenarioAt(doc, start - 0.01).trafficLights[0]!.color).toBe('RED');
    expect(sampleScenarioAt(doc, start).trafficLights[0]!.color).toBe('GREEN');
    expect(sampleScenarioAt(doc, start + 0.01).trafficLights[0]!.color).toBe('GREEN');
  });

  it('keeps TIME-triggered traffic light keyframes at the configured time', () => {
    const doc = makeDoc({
      trafficLights: [
        trafficLight({
          uid: 'tl-time',
          triggerType: 'TIME',
          triggerValue: 3,
          stateGroup: [{ color: 'GREEN', keepTime: 20 }],
        }),
      ],
    });

    const track = buildTimelineTracks(doc, 10).find((candidate) => candidate.id === 'tl-tl-time');
    expect(track).toBeDefined();
    expect(track!.keyframes[0]).toMatchObject({ time: 3, label: 'GREEN' });
  });
});
