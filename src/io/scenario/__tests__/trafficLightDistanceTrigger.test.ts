import { describe, expect, it } from 'vitest';
import { makeProjection, utmProjString } from '@/io/proto/projection';
import type { ScenarioDoc, ScenarioTrafficLight } from '@/types/scenario';
import { sampleScenarioAt, trafficLightStartTime } from '../scenarioSampler';
import { buildScenarioDynamicFeatures } from '../scenarioFeatures';

function baseDoc(partial: Partial<ScenarioDoc> = {}): ScenarioDoc {
  return {
    format: 'openscenario',
    meta: { id: 'tl-distance', tags: [], simulatorTime: 10 },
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
    triggerType: 'NA',
    initialColor: 'RED',
    stateGroup: [],
    ref: null,
    ...partial,
  };
}

describe('scenarioSampler: DISTANCE traffic light triggers', () => {
  it('starts when the ego first comes within triggerValue of the light', () => {
    const tl = trafficLight({
      triggerType: 'DISTANCE',
      triggerValue: 10,
      stateGroup: [{ color: 'GREEN', keepTime: 100 }],
    });
    const doc = baseDoc({ trafficLights: [tl] });

    expect(trafficLightStartTime(doc, tl)).toBeCloseTo(4, 6);
    expect(sampleScenarioAt(doc, 3.9).trafficLights[0]).toMatchObject({ color: 'RED' });
    expect(sampleScenarioAt(doc, 4.1).trafficLights[0]).toMatchObject({ color: 'GREEN' });
  });

  it('walks waypoints in order when finding the earliest in-range time', () => {
    const tl = trafficLight({
      location: { x: 0, y: 30 },
      triggerType: 'DISTANCE',
      triggerValue: 5,
      stateGroup: [{ color: 'GREEN', keepTime: 100 }],
    });
    const doc = baseDoc({
      ego: {
        start: { x: 0, y: 0 },
        waypoints: [{ x: 0, y: 30 }],
        end: { x: 40, y: 30 },
      },
      trafficLights: [tl],
    });

    // Total path 70m, enters the 5m radius at 25m along the first leg.
    expect(trafficLightStartTime(doc, tl)).toBeCloseTo((25 / 70) * 10, 6);
    expect(sampleScenarioAt(doc, 3.5).trafficLights[0]!.color).toBe('RED');
    expect(sampleScenarioAt(doc, 3.7).trafficLights[0]!.color).toBe('GREEN');
  });

  it('treats missing or non-positive triggerValue as zero radius', () => {
    const onPath = baseDoc({
      trafficLights: [
        trafficLight({ triggerType: 'DISTANCE', triggerValue: 0 }),
        trafficLight({ uid: 'tl2', triggerType: 'DISTANCE' }),
      ],
    });
    expect(trafficLightStartTime(onPath, onPath.trafficLights[0]!)).toBeCloseTo(5, 6);
    expect(trafficLightStartTime(onPath, onPath.trafficLights[1]!)).toBeCloseTo(5, 6);

    const offPath = trafficLight({
      location: { x: 50, y: 1 },
      triggerType: 'DISTANCE',
      triggerValue: 0,
    });
    expect(trafficLightStartTime(baseDoc({ trafficLights: [offPath] }), offPath)).toBe(Infinity);
  });

  it('keeps the initial color and blink throughout when the ego never enters range', () => {
    const tl = trafficLight({
      location: { x: 50, y: 100 },
      triggerType: 'DISTANCE',
      triggerValue: 10,
      initialColor: 'RED',
      initialBlink: true,
      stateGroup: [{ color: 'GREEN', keepTime: 2 }],
    });
    const doc = baseDoc({ trafficLights: [tl] });

    expect(trafficLightStartTime(doc, tl)).toBe(Infinity);
    expect(sampleScenarioAt(doc, 0).trafficLights[0]).toMatchObject({
      color: 'RED',
      blink: true,
    });
    expect(sampleScenarioAt(doc, 100).trafficLights[0]).toMatchObject({
      color: 'RED',
      blink: true,
    });
  });

  it('preserves TIME and NA trigger behavior', () => {
    const timeTl = trafficLight({
      triggerType: 'TIME',
      triggerValue: 2,
      stateGroup: [{ color: 'GREEN', keepTime: 100 }],
    });
    const naTl = trafficLight({
      uid: 'tl-na',
      triggerType: 'NA',
      stateGroup: [{ color: 'YELLOW', keepTime: 100 }],
    });
    const doc = baseDoc({ trafficLights: [timeTl, naTl] });

    expect(trafficLightStartTime(doc, timeTl)).toBe(2);
    expect(trafficLightStartTime(doc, naTl)).toBe(0);
    expect(sampleScenarioAt(doc, 1.9).trafficLights[0]!.color).toBe('RED');
    expect(sampleScenarioAt(doc, 2.1).trafficLights[0]!.color).toBe('GREEN');
    expect(sampleScenarioAt(doc, 0).trafficLights[1]!.color).toBe('YELLOW');
  });
});

describe('scenarioFeatures: traffic light blink propagation', () => {
  const proj = makeProjection(utmProjString(50, 'N'));

  it('uses initialBlink when no posed state is supplied', () => {
    const doc = baseDoc({
      trafficLights: [
        trafficLight({
          location: { x: 423260, y: 4438760 },
          initialBlink: true,
        }),
      ],
    });

    const features = buildScenarioDynamicFeatures(proj, doc);
    expect(features.trafficLights.features[0]!.properties).toMatchObject({
      color: '#ef4444',
      initialColor: 'RED',
      blink: true,
    });
  });

  it('uses posed blink and color over initial values', () => {
    const doc = baseDoc({
      trafficLights: [
        trafficLight({
          location: { x: 423260, y: 4438760 },
          initialColor: 'RED',
          initialBlink: true,
        }),
      ],
    });
    const uid = doc.trafficLights[0]!.uid;

    const off = buildScenarioDynamicFeatures(proj, doc, {
      obstacles: [],
      trafficLights: [{ uid, color: 'GREEN', blink: false }],
      ego: null,
    });
    expect(off.trafficLights.features[0]!.properties).toMatchObject({
      color: '#22c55e',
      blink: false,
    });

    const on = buildScenarioDynamicFeatures(proj, doc, {
      obstacles: [],
      trafficLights: [{ uid, color: 'YELLOW', blink: true }],
      ego: null,
    });
    expect(on.trafficLights.features[0]!.properties).toMatchObject({
      color: '#eab308',
      blink: true,
    });
  });
});
