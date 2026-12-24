import { describe, expect, it } from 'vitest';
import type { ScenarioDoc } from '@/types/scenario';
import { readWorldsimConfigs } from '../worldsimConfigs';

function docWithScenario(scenario: unknown): ScenarioDoc {
  return {
    format: 'openscenario',
    meta: { id: 's1', tags: [] },
    ego: { start: { x: 0, y: 0 }, end: { x: 0, y: 0 }, waypoints: [] },
    obstacles: [],
    trafficLights: [],
    raw: { scenario },
  };
}

describe('readWorldsimConfigs', () => {
  it('reads all extension blocks with nested spawn points', () => {
    const cfg = readWorldsimConfigs(
      docWithScenario({
        trafficFlow: true,
        detectDistance: 100,
        dynamicTrafficFlowConfig: {
          enabled: true,
          startId: 31000,
          idRange: 15000,
          spawnPoints: [
            {
              name: 'BatchRoute1',
              spawnX: 423827.6,
              spawnY: 4438470.1,
              spawnHeading: -0.01,
              densityMode: 'DISTANCE_SPACING',
              spawnIntervalS: 5,
              spawnDistanceM: 45,
              maxVehicles: 10,
              trajectoryLengthM: 500,
              endX: 424068.1,
              endY: 4438467.8,
              lateralThreshold: 2,
              cruiseSpeedMin: 10,
              cruiseSpeedMax: 12,
              routeWaypoints: [
                { x: 1, y: 2 },
                { x: 3, y: 4 },
              ],
            },
          ],
        },
        intelligentObstacleConfig: {
          enabled: true,
          cruiseSpeedMin: 10,
          cruiseSpeedMax: 15,
          maxDeceleration: -3,
          safeDistanceMin: 7,
          safeDistanceMax: 10,
          detectionDistance: 50,
          maxAcceleration: 2,
          comfortDeceleration: 2,
          maxJerk: 5,
          laneWidth: 3.75,
        },
        realisticPerceptionConfig: {
          enabled: true,
          missDetection: { enabled: true, rate: 0.05, durationMin: 0.1, durationMax: 0.5 },
          idSwitch: { enabled: true, rate: 0.02, intervalMin: 2, intervalMax: 8 },
          detectionRange: { enabled: true, rangeMin: 0, rangeMax: 100, fovAngle: 120 },
        },
      }),
    );

    expect(cfg).toEqual({
      trafficFlow: true,
      detectDistance: 100,
      dynamicTrafficFlow: {
        enabled: true,
        startId: 31000,
        idRange: 15000,
        spawnPoints: [
          {
            name: 'BatchRoute1',
            spawnX: 423827.6,
            spawnY: 4438470.1,
            spawnHeading: -0.01,
            densityMode: 'DISTANCE_SPACING',
            spawnIntervalS: 5,
            spawnDistanceM: 45,
            maxVehicles: 10,
            trajectoryLengthM: 500,
            endX: 424068.1,
            endY: 4438467.8,
            lateralThreshold: 2,
            cruiseSpeedMin: 10,
            cruiseSpeedMax: 12,
            routeWaypoints: [
              { x: 1, y: 2 },
              { x: 3, y: 4 },
            ],
          },
        ],
      },
      intelligentObstacle: {
        enabled: true,
        cruiseSpeedMin: 10,
        cruiseSpeedMax: 15,
        maxDeceleration: -3,
        safeDistanceMin: 7,
        safeDistanceMax: 10,
        detectionDistance: 50,
        maxAcceleration: 2,
        comfortDeceleration: 2,
        maxJerk: 5,
        laneWidth: 3.75,
      },
      realisticPerception: {
        enabled: true,
        missDetection: { enabled: true, rate: 0.05, durationMin: 0.1, durationMax: 0.5 },
        idSwitch: { enabled: true, rate: 0.02, intervalMin: 2, intervalMax: 8 },
        detectionRange: { enabled: true, rangeMin: 0, rangeMax: 100, fovAngle: 120 },
      },
    });
  });

  it('applies dynamic traffic flow defaults when the block exists', () => {
    expect(readWorldsimConfigs(docWithScenario({ dynamicTrafficFlowConfig: {} }))).toEqual({
      trafficFlow: false,
      dynamicTrafficFlow: { enabled: true, spawnPoints: [], startId: 30000, idRange: 20000 },
    });

    const disabled = readWorldsimConfigs(
      docWithScenario({ dynamicTrafficFlowConfig: { enabled: false } }),
    );
    expect(disabled.dynamicTrafficFlow?.enabled).toBe(false);
  });

  it('returns empty config for missing or non-object scenario', () => {
    expect(readWorldsimConfigs(docWithScenario(undefined))).toEqual({ trafficFlow: false });
    expect(readWorldsimConfigs(docWithScenario('nope'))).toEqual({ trafficFlow: false });
    expect(readWorldsimConfigs(docWithScenario([1, 2]))).toEqual({ trafficFlow: false });
  });

  it('ignores garbage blocks and wrong-typed values', () => {
    const cfg = readWorldsimConfigs(
      docWithScenario({
        trafficFlow: 'true',
        detectDistance: '100',
        dynamicTrafficFlowConfig: 'x',
        intelligentObstacleConfig: [],
        realisticPerceptionConfig: 5,
      }),
    );
    expect(cfg).toEqual({ trafficFlow: false });
  });

  it('ignores non-finite numbers and wrong-typed nested fields', () => {
    const cfg = readWorldsimConfigs(
      docWithScenario({
        detectDistance: Number.POSITIVE_INFINITY,
        intelligentObstacleConfig: {
          enabled: 'yes',
          laneWidth: Number.NaN,
          cruiseSpeedMin: Number.POSITIVE_INFINITY,
          maxAcceleration: '2',
        },
        realisticPerceptionConfig: {
          enabled: true,
          missDetection: { enabled: true, rate: Number.NaN, durationMin: 'x' },
          idSwitch: 'bad',
        },
        dynamicTrafficFlowConfig: {
          spawnPoints: [
            { spawnX: Number.POSITIVE_INFINITY, spawnY: 2, name: 7, densityMode: false },
            'not-an-object',
            null,
            {
              spawnX: 1,
              spawnY: 2,
              routeWaypoints: [{ x: 1, y: 2 }, { x: 'a', y: 2 }, null, { x: 3, y: 4 }],
            },
          ],
        },
      }),
    );

    expect(cfg.detectDistance).toBeUndefined();
    expect(cfg.intelligentObstacle).toEqual({});
    expect(cfg.realisticPerception).toEqual({
      enabled: true,
      missDetection: { enabled: true },
    });
    expect(cfg.dynamicTrafficFlow?.spawnPoints).toEqual([
      { spawnY: 2 },
      {
        spawnX: 1,
        spawnY: 2,
        routeWaypoints: [
          { x: 1, y: 2 },
          { x: 3, y: 4 },
        ],
      },
    ]);
  });

  it('reads classic trafficFlow and detectDistance', () => {
    const cfg = readWorldsimConfigs(docWithScenario({ trafficFlow: true, detectDistance: 100 }));
    expect(cfg).toEqual({ trafficFlow: true, detectDistance: 100 });

    expect(readWorldsimConfigs(docWithScenario({ trafficFlow: false, detectDistance: 0 }))).toEqual(
      { trafficFlow: false },
    );
    expect(
      readWorldsimConfigs(docWithScenario({ detectDistance: -5 })).detectDistance,
    ).toBeUndefined();
  });
});
