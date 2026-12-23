import { arr, bool, int, num, obj, str } from './builders';
import type { SchemaNode } from './types';

/**
 * 语料里存在、但 scenario.proto 未定义的 Apollo 扩展块（camelCase 原生 key）。
 * 它们由 Apollo 世界模拟器扩展配置直接读取，保留为 schema 字段以便 100% 编辑。
 */

const ObstacleSpawnPoint = obj({
  name: str(),
  spawnX: num(),
  spawnY: num(),
  spawnHeading: num(),
  densityMode: str({ description: 'e.g. "DISTANCE_SPACING"' }),
  spawnIntervalS: num(),
  spawnDistanceM: num(),
  maxVehicles: int(),
  trajectoryLengthM: num(),
  endX: num(),
  endY: num(),
  lateralThreshold: num(),
  cruiseSpeedMin: num(),
  cruiseSpeedMax: num(),
  routeWaypoints: arr(obj({ x: num(), y: num() })),
});

const DynamicTrafficFlowConfig = obj({
  enabled: bool(),
  spawnPoints: arr(ObstacleSpawnPoint),
  startId: int(),
  idRange: int(),
});

/** scenario.intelligentObstacleConfig（23 个语料文件出现）。 */
export const INTELLIGENT_OBSTACLE_CONFIG = obj({
  cruiseSpeedMin: num(),
  cruiseSpeedMax: num(),
  maxDeceleration: num(),
  safeDistanceMin: num(),
  safeDistanceMax: num(),
  detectionDistance: num(),
  enabled: bool(),
  maxAcceleration: num(),
  comfortDeceleration: num(),
  maxJerk: num(),
  laneWidth: num(),
});

/** scenario.realisticPerceptionConfig（21 个语料文件出现）。 */
export const REALISTIC_PERCEPTION_CONFIG = obj({
  enabled: bool(),
  missDetection: obj({
    enabled: bool(),
    rate: num(),
    durationMin: num(),
    durationMax: num(),
  }),
  idSwitch: obj({
    enabled: bool(),
    rate: num(),
    intervalMin: num(),
    intervalMax: num(),
  }),
  detectionRange: obj({
    enabled: bool(),
    rangeMin: num(),
    rangeMax: num(),
    fovAngle: num(),
  }),
});

/** scenario.dynamicTrafficFlowConfig（5 个语料文件出现）。 */
export const DYNAMIC_TRAFFIC_FLOW_CONFIG = DynamicTrafficFlowConfig;

/** scenario 扩展字段（camelCase 原生 key，无 protoName）。 */
export const EXTENSION_SCENARIO_FIELDS: Readonly<Record<string, SchemaNode>> = {
  intelligentObstacleConfig: INTELLIGENT_OBSTACLE_CONFIG,
  realisticPerceptionConfig: REALISTIC_PERCEPTION_CONFIG,
  dynamicTrafficFlowConfig: DYNAMIC_TRAFFIC_FLOW_CONFIG,
};
