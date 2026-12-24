import { DEFAULT_GRADE_CONFIG_PATH } from '@/io/scenario/schema';

/** 语料（2026CCF / xh_2025 等）里扩展块的常用默认值，供空白场景一键补齐。 */
export const GRADING_QUICK_DESELECT_METRIC = 'Checkpoint';

export function defaultIntelligentObstacleConfig(): Record<string, unknown> {
  return {
    cruiseSpeedMin: 10,
    cruiseSpeedMax: 15,
    maxDeceleration: -3,
    safeDistanceMin: 7,
    safeDistanceMax: 10,
    detectionDistance: 50,
    enabled: true,
    maxAcceleration: 2,
    comfortDeceleration: 2,
    maxJerk: 5,
    laneWidth: 3.75,
  };
}

export function defaultRealisticPerceptionConfig(): Record<string, unknown> {
  return {
    enabled: true,
    missDetection: { enabled: true, rate: 0.05, durationMin: 0.1, durationMax: 0.5 },
    idSwitch: { enabled: true, rate: 0.1, intervalMin: 2, intervalMax: 8 },
    detectionRange: { enabled: true, rangeMin: 0, rangeMax: 100, fovAngle: 120 },
  };
}

export function defaultDynamicTrafficFlowConfig(): Record<string, unknown> {
  return { enabled: true, spawnPoints: [], startId: 30000, idRange: 20000 };
}

export function defaultSpawnPoint(index: number): Record<string, unknown> {
  return {
    name: `SpawnPoint${index}`,
    spawnX: 0,
    spawnY: 0,
    spawnHeading: 0,
    densityMode: 'DISTANCE_SPACING',
    spawnIntervalS: 5,
    spawnDistanceM: 40,
    maxVehicles: 10,
    trajectoryLengthM: 500,
    endX: 0,
    endY: 0,
    lateralThreshold: 2,
  };
}

export function defaultGradingConfigInfo(): Record<string, unknown> {
  return { baseGradeConfigFile: DEFAULT_GRADE_CONFIG_PATH };
}
