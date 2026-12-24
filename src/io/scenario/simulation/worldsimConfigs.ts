import type { ScenarioDoc } from '@/types/scenario';
import { isRecord } from '../detect';
import type {
  DynamicTrafficFlowConfig,
  IntelligentObstacleConfig,
  RealisticPerceptionConfig,
  SpawnPointConfig,
  WorldsimConfigs,
} from './types';

const DEFAULT_FLOW_START_ID = 30000;
const DEFAULT_FLOW_ID_RANGE = 20000;

function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

const SPAWN_POINT_NUMBER_KEYS = [
  'spawnX',
  'spawnY',
  'spawnHeading',
  'spawnIntervalS',
  'spawnDistanceM',
  'maxVehicles',
  'trajectoryLengthM',
  'endX',
  'endY',
  'lateralThreshold',
  'cruiseSpeedMin',
  'cruiseSpeedMax',
] as const;

function readSpawnPoint(raw: Record<string, unknown>): SpawnPointConfig {
  const point: SpawnPointConfig = {};

  if (typeof raw.name === 'string') point.name = raw.name;
  if (typeof raw.densityMode === 'string') point.densityMode = raw.densityMode;

  for (const key of SPAWN_POINT_NUMBER_KEYS) {
    const value = finiteNumber(raw[key]);
    if (value !== undefined) point[key] = value;
  }

  if (Array.isArray(raw.routeWaypoints)) {
    const waypoints: Array<{ x: number; y: number }> = [];
    for (const entry of raw.routeWaypoints) {
      if (!isRecord(entry)) continue;
      const x = finiteNumber(entry.x);
      const y = finiteNumber(entry.y);
      if (x !== undefined && y !== undefined) waypoints.push({ x, y });
    }
    point.routeWaypoints = waypoints;
  }

  return point;
}

function readDynamicTrafficFlow(raw: Record<string, unknown>): DynamicTrafficFlowConfig {
  const spawnPoints: SpawnPointConfig[] = [];
  if (Array.isArray(raw.spawnPoints)) {
    for (const entry of raw.spawnPoints) {
      if (isRecord(entry)) spawnPoints.push(readSpawnPoint(entry));
    }
  }
  return {
    enabled: raw.enabled !== false,
    spawnPoints,
    startId: finiteNumber(raw.startId) ?? DEFAULT_FLOW_START_ID,
    idRange: finiteNumber(raw.idRange) ?? DEFAULT_FLOW_ID_RANGE,
  };
}

const INTELLIGENT_OBSTACLE_NUMBER_KEYS = [
  'cruiseSpeedMin',
  'cruiseSpeedMax',
  'maxDeceleration',
  'safeDistanceMin',
  'safeDistanceMax',
  'detectionDistance',
  'maxAcceleration',
  'comfortDeceleration',
  'maxJerk',
  'laneWidth',
] as const;

function readIntelligentObstacle(raw: Record<string, unknown>): IntelligentObstacleConfig {
  const cfg: IntelligentObstacleConfig = {};
  if (typeof raw.enabled === 'boolean') cfg.enabled = raw.enabled;
  for (const key of INTELLIGENT_OBSTACLE_NUMBER_KEYS) {
    const value = finiteNumber(raw[key]);
    if (value !== undefined) cfg[key] = value;
  }
  return cfg;
}

function copyEnabled(raw: Record<string, unknown>, target: { enabled?: boolean }): void {
  if (typeof raw.enabled === 'boolean') target.enabled = raw.enabled;
}

function readRealisticPerception(raw: Record<string, unknown>): RealisticPerceptionConfig {
  const cfg: RealisticPerceptionConfig = {};
  copyEnabled(raw, cfg);

  if (isRecord(raw.missDetection)) {
    const miss: NonNullable<RealisticPerceptionConfig['missDetection']> = {};
    copyEnabled(raw.missDetection, miss);
    for (const key of ['rate', 'durationMin', 'durationMax'] as const) {
      const value = finiteNumber(raw.missDetection[key]);
      if (value !== undefined) miss[key] = value;
    }
    cfg.missDetection = miss;
  }

  if (isRecord(raw.idSwitch)) {
    const idSwitch: NonNullable<RealisticPerceptionConfig['idSwitch']> = {};
    copyEnabled(raw.idSwitch, idSwitch);
    for (const key of ['rate', 'intervalMin', 'intervalMax'] as const) {
      const value = finiteNumber(raw.idSwitch[key]);
      if (value !== undefined) idSwitch[key] = value;
    }
    cfg.idSwitch = idSwitch;
  }

  if (isRecord(raw.detectionRange)) {
    const range: NonNullable<RealisticPerceptionConfig['detectionRange']> = {};
    copyEnabled(raw.detectionRange, range);
    for (const key of ['rangeMin', 'rangeMax', 'fovAngle'] as const) {
      const value = finiteNumber(raw.detectionRange[key]);
      if (value !== undefined) range[key] = value;
    }
    cfg.detectionRange = range;
  }

  return cfg;
}

/**
 * Read Apollo worldsim extension blocks from the raw scenario JSON.
 * Every field is validated defensively: non-finite numbers and wrong-typed
 * values are ignored rather than coerced.
 */
export function readWorldsimConfigs(doc: ScenarioDoc): WorldsimConfigs {
  const root = isRecord(doc.raw) ? doc.raw : {};
  const scenario = isRecord(root.scenario) ? root.scenario : {};

  const configs: WorldsimConfigs = { trafficFlow: scenario.trafficFlow === true };

  const flowRaw = scenario.dynamicTrafficFlowConfig;
  if (isRecord(flowRaw)) configs.dynamicTrafficFlow = readDynamicTrafficFlow(flowRaw);

  const obstacleRaw = scenario.intelligentObstacleConfig;
  if (isRecord(obstacleRaw)) configs.intelligentObstacle = readIntelligentObstacle(obstacleRaw);

  const perceptionRaw = scenario.realisticPerceptionConfig;
  if (isRecord(perceptionRaw)) {
    configs.realisticPerception = readRealisticPerception(perceptionRaw);
  }

  const detectDistance = finiteNumber(scenario.detectDistance);
  if (detectDistance !== undefined && detectDistance > 0) {
    configs.detectDistance = detectDistance;
  }

  return configs;
}
