import { describe } from 'vitest';
import { benchCase } from '@/test/benchCase';
import { makeProjection, utmProjString } from '@/io/proto/projection';
import type {
  ScenarioDoc,
  ScenarioObstacle,
  ScenarioTrafficLight,
  TrajectoryVertex,
} from '@/types/scenario';
import { buildScenarioDynamicFeatures, buildScenarioStaticFeatures } from '../scenarioFeatures';
import { sampleScenarioAt, scenarioDuration } from '../scenarioSampler';

const proj = makeProjection(utmProjString(50, 'N'));

function makeTrajectory(index: number): TrajectoryVertex[] {
  const x0 = 423000 + (index % 10) * 30;
  const y0 = 4438000 + Math.floor(index / 10) * 30;
  return Array.from({ length: 8 }, (_, i) => ({ x: x0, y: y0 + i * 25 }));
}

function makeObstacle(index: number): ScenarioObstacle {
  const classic = index % 3 === 0;
  const trajectory = makeTrajectory(index).map((v) =>
    classic ? { ...v, speed: 6 + (index % 5) } : v,
  );
  return {
    uid: `ob-${index}`,
    name: `ob-${index}`,
    apolloId: index + 1,
    kind: 'vehicle',
    dimensions: { length: 4.4, width: 1.8, height: 1.5 },
    position: { x: trajectory[0]!.x, y: trajectory[0]!.y, h: 0 },
    initialSpeed: classic ? 0 : 8,
    moving: true,
    trajectory,
    triggerType: 'NA',
    events: classic
      ? []
      : [
          {
            uid: `ev-${index}`,
            name: 'slow',
            trigger: { kind: 'simulationTime', rule: 'greaterOrEqual', value: 2 },
            action: {
              kind: 'speed',
              targetSpeed: 4,
              dynamicsShape: 'linear',
              dynamicsDimension: 'time',
              dynamicsValue: 0,
            },
            ref: null,
          },
        ],
    ref: null,
  };
}

function makeTrafficLight(index: number): ScenarioTrafficLight {
  return {
    uid: `tl-${index}`,
    signalId: `Sig_${index}`,
    location: { x: 423000 + index * 10, y: 4438000 + index * 10 },
    triggerType: 'NA',
    initialColor: 'RED',
    stateGroup: [
      { color: 'GREEN', keepTime: 10 },
      { color: 'YELLOW', keepTime: 3 },
      { color: 'RED', keepTime: 12 },
    ],
    ref: null,
  };
}

function makeScenario(obstacleCount: number): ScenarioDoc {
  return {
    format: 'openscenario',
    meta: { id: 'bench-playback', tags: [] },
    ego: {
      start: { x: 423000, y: 4438000 },
      end: { x: 423500, y: 4438500 },
      waypoints: [
        { x: 423200, y: 4438200 },
        { x: 423350, y: 4438350 },
      ],
    },
    obstacles: Array.from({ length: obstacleCount }, (_, i) => makeObstacle(i)),
    trafficLights: Array.from({ length: 10 }, (_, i) => makeTrafficLight(i)),
    raw: {},
  };
}

const doc = makeScenario(120);
const posed = sampleScenarioAt(doc, 5);
void scenarioDuration(doc);

describe('scenario playback hot path', () => {
  benchCase('sampleScenarioAt — 120 obstacles, cached profiles', () => {
    sampleScenarioAt(doc, 5);
  });

  benchCase('scenarioDuration — cached per doc', () => {
    scenarioDuration(doc);
  });

  benchCase('buildScenarioStaticFeatures — doc/proj change only', () => {
    buildScenarioStaticFeatures(proj, doc);
  });

  benchCase('buildScenarioDynamicFeatures — per playback frame', () => {
    buildScenarioDynamicFeatures(proj, doc, posed);
  });
});
