import { describe, expect, it } from 'vitest';
import { t } from '@/i18n';
import type {
  ScenarioDoc,
  ScenarioEvent,
  ScenarioObstacle,
  ScenarioTrafficLight,
} from '@/types/scenario';
import { getScenarioEventTriggerTimes, trafficLightStartTime } from '@/io/scenario/scenarioSampler';
import { obstacleColor } from '@/io/scenario/scenarioFeatures';
import { buildTimelineTracks } from '../timelineTracks';

function baseDoc(partial: Partial<ScenarioDoc> = {}): ScenarioDoc {
  return {
    format: 'openscenario',
    meta: { id: 'timeline', tags: [], simulatorTime: 10 },
    ego: { start: { x: 0, y: 0 }, end: { x: 0, y: 0 }, waypoints: [] },
    obstacles: [],
    trafficLights: [],
    raw: {},
    ...partial,
  };
}

describe('timeline ego track', () => {
  it('omits the ego track when start and end are unset', () => {
    const doc = baseDoc({ ego: { waypoints: [] } });
    expect(buildTimelineTracks(doc, 10).some((track) => track.id === 'ego')).toBe(false);
  });

  it('keeps the ego track when start or end is set', () => {
    const doc = baseDoc({ ego: { start: { x: 0, y: 0 }, waypoints: [] } });
    expect(buildTimelineTracks(doc, 10).some((track) => track.id === 'ego')).toBe(true);
  });
});

function obstacle(partial: Partial<ScenarioObstacle> = {}): ScenarioObstacle {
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
    events: [],
    ref: null,
    ...partial,
  };
}

function event(
  trigger: ScenarioEvent['trigger'],
  partial: Partial<ScenarioEvent> = {},
): ScenarioEvent {
  return {
    uid: 'ev1',
    name: 'ev',
    trigger,
    action: {
      kind: 'speed',
      targetSpeed: 5,
      dynamicsShape: 'linear',
      dynamicsDimension: 'time',
      dynamicsValue: 0,
    },
    ref: null,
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

describe('buildTimelineTracks', () => {
  it('keeps stable ego/obstacle/signal track ids, names and colors', () => {
    const ob = obstacle();
    const tl = trafficLight({ stateGroup: [{ color: 'GREEN', keepTime: 5 }] });
    const doc = baseDoc({ obstacles: [ob], trafficLights: [tl] });

    const tracks = buildTimelineTracks(doc, 10);

    expect(tracks.map((track) => track.id)).toEqual(['ego', `ob-${ob.uid}`, `tl-${tl.uid}`]);
    expect(tracks.map((track) => track.target)).toEqual([
      { kind: 'ego' },
      { kind: 'obstacle', uid: ob.uid },
      { kind: 'trafficLight', uid: tl.uid },
    ]);
    expect(tracks[1]!.name).toBe(
      t('panels.timeline.track.obstacle', { name: ob.name, kind: ob.kind }),
    );
    expect(tracks[1]!.color).toBe(obstacleColor(ob.kind));
    expect(tracks[2]!.name).toBe(t('panels.timeline.track.signal', { id: tl.signalId }));
    expect(tracks[2]!.color).toBe('#22c55e');
  });

  it('includes keyframes for distance, relativeDistance and simulationTime events', () => {
    const ob = obstacle({
      events: [
        event({ kind: 'distance', rule: 'lessOrEqual', value: 0.5, position: { x: 40, y: 0 } }),
        event(
          {
            kind: 'relativeDistance',
            rule: 'lessOrEqual',
            value: 10,
            targetRef: 'Ego',
            relativeDistanceType: 'euclidianDistance',
          },
          {
            uid: 'ev2',
            action: {
              kind: 'laneChange',
              relativeTargetLane: 1,
              dynamicsDimension: 'time',
              dynamicsValue: 0,
            },
          },
        ),
        event({ kind: 'simulationTime', rule: 'greaterOrEqual', value: 7 }, { uid: 'ev3' }),
      ],
    });
    const doc = baseDoc({
      // Stationary ego at x=50 so relativeDistance threshold 10 is reached when ob.x === 40.
      ego: { start: { x: 50, y: 0 }, end: { x: 50, y: 0 }, waypoints: [] },
      obstacles: [ob],
    });

    const track = buildTimelineTracks(doc, 10).find((item) => item.id === `ob-${ob.uid}`)!;
    const speedLabel = t('panels.timeline.keyframe.speed');
    const laneLabel = t('panels.timeline.keyframe.laneChange');

    const distanceKf = track.keyframes.find(
      (kf) => kf.label === speedLabel && kf.time < 6 && kf.time > 3,
    );
    const relativeKf = track.keyframes.find((kf) => kf.label === laneLabel);
    const timeKf = track.keyframes.find((kf) => kf.label === speedLabel && kf.time === 7);

    expect(distanceKf?.time).toBeCloseTo(3.95, 5);
    // ev1 slows the obstacle to 5 m/s at 3.95s, so it reaches x=40 (ev2) 0.1s later.
    expect(relativeKf?.time).toBeCloseTo(4.05, 5);
    expect(timeKf?.time).toBe(7);
    expect(track.keyframes.map((kf) => kf.time)).toEqual(
      [...track.keyframes.map((kf) => kf.time)].sort((a, b) => a - b),
    );
  });

  it('derives DISTANCE-triggered obstacle start keyframes from ego motion', () => {
    const ob = obstacle({
      triggerType: 'DISTANCE',
      triggerValue: 50,
    });
    const doc = baseDoc({
      ego: { start: { x: 0, y: 0 }, end: { x: 100, y: 0 }, waypoints: [] },
      obstacles: [ob],
    });

    const track = buildTimelineTracks(doc, 10).find((item) => item.id === `ob-${ob.uid}`)!;
    expect(track.keyframes[0]).toMatchObject({ label: t('panels.timeline.keyframe.move') });
    expect(track.keyframes[0]!.time).toBeCloseTo(5, 6);
  });

  it('aligns DISTANCE-triggered traffic light keyframes with the sampler helper', () => {
    const tl = trafficLight({
      location: { x: 50, y: 0 },
      triggerType: 'DISTANCE',
      triggerValue: 10,
      initialColor: 'RED',
      stateGroup: [
        { color: 'RED', keepTime: 5 },
        { color: 'GREEN', keepTime: 5 },
      ],
    });
    const doc = baseDoc({
      ego: { start: { x: 0, y: 0 }, end: { x: 100, y: 0 }, waypoints: [] },
      trafficLights: [tl],
    });

    const track = buildTimelineTracks(doc, 10).find((item) => item.id === `tl-${tl.uid}`)!;
    expect(track.keyframes[0]!.time).toBeCloseTo(trafficLightStartTime(doc, tl), 6);
    expect(track.keyframes[0]).toMatchObject({ time: 4, label: 'RED' });
    expect(track.keyframes[1]).toMatchObject({ time: 9, label: 'GREEN' });
  });

  it('hides static obstacles and shows only the motion window for dynamic ones', () => {
    const moving = obstacle({ uid: 'moving', name: 'mover' });
    const staticOb = obstacle({
      uid: 'static',
      name: 'wall',
      moving: false,
      initialSpeed: 0,
      trajectory: [],
    });
    const doc = baseDoc({ obstacles: [moving, staticOb] });

    const tracks = buildTimelineTracks(doc, 10);
    expect(tracks.map((track) => track.id)).toEqual(['ego', `ob-${moving.uid}`]);
    const track = tracks[1]!;
    expect(track.startTime).toBeCloseTo(0, 6);
    expect(track.endTime).toBeCloseTo(10, 6);
    expect(track.keyframes[0]).toMatchObject({
      time: 0,
      label: t('panels.timeline.keyframe.move'),
    });
    expect(track.keyframes.at(-1)).toMatchObject({
      time: 10,
      label: t('panels.timeline.keyframe.end'),
    });
  });

  it('ends the motion track when a speed event stops the obstacle and drops later events', () => {
    const ob = obstacle({
      uid: 'stopper',
      trajectory: [
        { x: 0, y: 0 },
        { x: 1000, y: 0 },
      ],
      events: [
        event(
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 5 },
          {
            uid: 'ev-stop',
            action: {
              kind: 'speed',
              targetSpeed: 0,
              dynamicsShape: 'linear',
              dynamicsDimension: 'time',
              dynamicsValue: 0,
            },
          },
        ),
        event(
          { kind: 'simulationTime', rule: 'greaterOrEqual', value: 8 },
          {
            uid: 'ev-after-stop',
            action: {
              kind: 'speed',
              targetSpeed: 0,
              dynamicsShape: 'linear',
              dynamicsDimension: 'time',
              dynamicsValue: 0,
            },
          },
        ),
      ],
    });
    const doc = baseDoc({ obstacles: [ob] });

    const track = buildTimelineTracks(doc, 20).find((item) => item.id === `ob-${ob.uid}`)!;
    expect(track.startTime).toBeCloseTo(0, 6);
    expect(track.endTime).toBeCloseTo(5, 6);
    const speedTimes = track.keyframes
      .filter((kf) => kf.label === t('panels.timeline.keyframe.speed'))
      .map((kf) => kf.time);
    expect(speedTimes).toEqual([5]);
  });

  it('uses triggeringEntityRefs, rule and delay for event keyframes like the engine', () => {
    const owner = obstacle({
      uid: 'ob1',
      name: 'npc1',
      position: { x: 0, y: 50, h: 0 },
      trajectory: [
        { x: 0, y: 50 },
        { x: 250, y: 50 },
      ],
      initialSpeed: 10,
      events: [
        event(
          {
            kind: 'relativeDistance',
            rule: 'greaterOrEqual',
            value: 10,
            targetRef: 'Ego',
            relativeDistanceType: 'euclidianDistance',
            triggeringEntitiesRule: 'any',
            triggeringEntityRefs: ['npc2', 'npc3'],
          },
          { uid: 'ev-any' },
        ),
        event(
          {
            kind: 'relativeDistance',
            rule: 'greaterOrEqual',
            value: 10,
            targetRef: 'Ego',
            relativeDistanceType: 'euclidianDistance',
            triggeringEntitiesRule: 'all',
            triggeringEntityRefs: ['npc2', 'npc3'],
          },
          { uid: 'ev-all' },
        ),
      ],
    });
    const npc2 = obstacle({
      uid: 'ob2',
      name: 'npc2',
      position: { x: 0, y: 0, h: 0 },
      trajectory: [
        { x: 0, y: 0 },
        { x: 250, y: 0 },
      ],
      initialSpeed: 10,
    });
    const npc3 = obstacle({
      uid: 'ob3',
      name: 'npc3',
      position: { x: 0, y: 0, h: Math.PI / 2 },
      trajectory: [
        { x: 0, y: 0 },
        { x: 0, y: 100 },
      ],
      initialSpeed: 5,
    });
    const delayed = obstacle({
      uid: 'ob4',
      name: 'delayed',
      position: { x: 0, y: 0, h: 0 },
      trajectory: [
        { x: 0, y: 0 },
        { x: 250, y: 0 },
      ],
      initialSpeed: 10,
      events: [
        event(
          {
            kind: 'distance',
            rule: 'lessOrEqual',
            value: 0.5,
            position: { x: 40, y: 0 },
            delay: 2,
          },
          { uid: 'ev-delay' },
        ),
      ],
    });
    const falling = obstacle({
      uid: 'ob5',
      name: 'falling',
      position: { x: 0, y: 0, h: 0 },
      trajectory: [
        { x: 0, y: 0 },
        { x: 250, y: 0 },
      ],
      initialSpeed: 10,
      events: [
        event(
          {
            kind: 'distance',
            rule: 'greaterOrEqual',
            value: 5,
            position: { x: 40.3, y: 0 },
            conditionEdge: 'falling',
          },
          { uid: 'ev-falling' },
        ),
      ],
    });
    const doc = baseDoc({
      meta: { id: 'timeline-trigger-meta', tags: [], simulatorTime: 25 },
      ego: { start: { x: 0, y: 0 }, end: { x: 0, y: 0 }, waypoints: [] },
      obstacles: [owner, npc2, npc3, delayed, falling],
    });

    const tracks = buildTimelineTracks(doc, 25);
    const engineTimes = getScenarioEventTriggerTimes(doc);
    const speedLabel = t('panels.timeline.keyframe.speed');
    const keyframeTimes = (id: string): number[] =>
      tracks
        .find((item) => item.id === id)!
        .keyframes.filter((kf) => kf.label === speedLabel)
        .map((kf) => kf.time);

    expect(engineTimes.get('ev-any')).toBeCloseTo(1, 5);
    expect(engineTimes.get('ev-all')).toBeCloseTo(2, 5);
    expect(engineTimes.get('ev-delay')).toBeCloseTo(3.95 + 2, 5);
    expect(engineTimes.get('ev-falling')).toBeCloseTo(3.53, 5);

    const expectedByTrack: Array<[string, string[]]> = [
      ['ob-ob1', ['ev-any', 'ev-all']],
      ['ob-ob4', ['ev-delay']],
      ['ob-ob5', ['ev-falling']],
    ];
    for (const [trackId, eventIds] of expectedByTrack) {
      const times = keyframeTimes(trackId);
      for (const id of eventIds) {
        const expected = engineTimes.get(id)!;
        expect(times.some((time) => Math.abs(time - expected) <= 1e-6)).toBe(true);
      }
    }
  });

  it('shows only the initial color at 0 for unreachable DISTANCE traffic lights', () => {
    const tl = trafficLight({
      location: { x: 50, y: 100 },
      triggerType: 'DISTANCE',
      triggerValue: 10,
      initialColor: 'YELLOW',
      stateGroup: [{ color: 'GREEN', keepTime: 5 }],
    });
    const doc = baseDoc({
      ego: { start: { x: 0, y: 0 }, end: { x: 100, y: 0 }, waypoints: [] },
      trafficLights: [tl],
    });

    const track = buildTimelineTracks(doc, 10).find((item) => item.id === `tl-${tl.uid}`)!;
    expect(track.keyframes).toEqual([{ time: 0, label: 'YELLOW' }]);
  });
});
