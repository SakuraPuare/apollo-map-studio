import type { Dimensions, ObstacleKind, TrafficLightColor, WorldPoint } from '@/types/scenario';

// ─── Map lane network (world meters) ─────────────────────────────────────────

/** One lane centerline sampled in world meters (same CRS as scenario coordinates). */
export interface LanePath {
  id: string;
  points: WorldPoint[];
  cumDist: number[];
  length: number;
  speedLimit?: number;
  successorIds: string[];
  leftNeighborForwardIds: string[];
  rightNeighborForwardIds: string[];
  leftNeighborReverseIds: string[];
  rightNeighborReverseIds: string[];
}

export interface LaneNetwork {
  lanes: ReadonlyMap<string, LanePath>;
}

/** Continuous ego route along lane centerlines. */
export interface LaneRoute {
  laneIds: string[];
  points: WorldPoint[];
  cumDist: number[];
  length: number;
  speedLimit?: number;
}

/**
 * Map-derived lateral offset from the actor's base trajectory to the target lane.
 * `offsetAt` returns world-meter (dx, dy) at a base pose; null when geometry ends.
 */
export interface LaneChangeGeometry {
  offsetAt(base: WorldPoint): { dx: number; dy: number } | null;
}

/** Stationary world-meter obstacle footprint used for ego route avoidance. */
export interface LaneObstacle {
  x: number;
  y: number;
  h: number;
  length: number;
  width: number;
}

// ─── IDM controller ──────────────────────────────────────────────────────────

export interface IdmConfig {
  maxAccel: number;
  comfortDecel: number;
  maxDecel: number;
  timeHeadway: number;
  minGap: number;
  delta: number;
}

export interface IdmLeader {
  /** Bumper-to-bumper gap in meters (>= 0). */
  gap: number;
  /** Leader speed in m/s. */
  speed: number;
}

// ─── Apollo worldsim extension configs (read from ScenarioDoc.raw) ───────────

export interface SpawnPointConfig {
  name?: string;
  spawnX?: number;
  spawnY?: number;
  spawnHeading?: number;
  densityMode?: string;
  spawnIntervalS?: number;
  spawnDistanceM?: number;
  maxVehicles?: number;
  trajectoryLengthM?: number;
  endX?: number;
  endY?: number;
  lateralThreshold?: number;
  cruiseSpeedMin?: number;
  cruiseSpeedMax?: number;
  routeWaypoints?: Array<{ x: number; y: number }>;
}

export interface DynamicTrafficFlowConfig {
  enabled: boolean;
  spawnPoints: SpawnPointConfig[];
  startId: number;
  idRange: number;
}

export interface IntelligentObstacleConfig {
  enabled?: boolean;
  cruiseSpeedMin?: number;
  cruiseSpeedMax?: number;
  maxDeceleration?: number;
  safeDistanceMin?: number;
  safeDistanceMax?: number;
  detectionDistance?: number;
  maxAcceleration?: number;
  comfortDeceleration?: number;
  maxJerk?: number;
  laneWidth?: number;
}

export interface RealisticPerceptionConfig {
  enabled?: boolean;
  missDetection?: {
    enabled?: boolean;
    rate?: number;
    durationMin?: number;
    durationMax?: number;
  };
  idSwitch?: {
    enabled?: boolean;
    rate?: number;
    intervalMin?: number;
    intervalMax?: number;
  };
  detectionRange?: {
    enabled?: boolean;
    rangeMin?: number;
    rangeMax?: number;
    fovAngle?: number;
  };
}

export interface WorldsimConfigs {
  dynamicTrafficFlow?: DynamicTrafficFlowConfig;
  intelligentObstacle?: IntelligentObstacleConfig;
  realisticPerception?: RealisticPerceptionConfig;
  /** scenario.trafficFlow (classic + OS): enable background traffic flow. */
  trafficFlow: boolean;
  /** scenario.detectDistance: ego traffic-light detection range (meters). */
  detectDistance?: number;
}

// ─── Dynamic traffic flow plans ──────────────────────────────────────────────

export interface FlowSpawnPlan {
  index: number;
  name: string;
  start: WorldPoint;
  /** Polyline from spawn point through routeWaypoints to end (world meters). */
  route: WorldPoint[];
  cumDist: number[];
  length: number;
  maxVehicles: number;
  trigger:
    | { kind: 'time'; intervalS: number }
    | { kind: 'distance'; intervalM: number }
    | { kind: 'once' };
  cruiseSpeedMin: number;
  cruiseSpeedMax: number;
  dimensions: Dimensions;
}

// ─── Perception preview (realisticPerceptionConfig / detectDistance) ─────────

export interface PerceptionActorState {
  detected: boolean;
  /** Display id after deterministic id-switch simulation; null = original name. */
  perceptionId: string | null;
}

export interface PerceptionState {
  enabled: boolean;
  rangeMin: number;
  rangeMax: number;
  fovAngle: number;
  actors: Map<string, PerceptionActorState>;
}

export interface PerceptionOverlay {
  enabled: boolean;
  egoPosition: WorldPoint | null;
  egoHeading: number;
  fovAngle: number;
  rangeMin: number;
  rangeMax: number;
}

// ─── Posed scenario (render + timeline output) ───────────────────────────────

/** An actor pose at time t. Virtual actors (flow traffic) carry their own metadata. */
export interface ObstaclePose {
  uid: string;
  position: WorldPoint;
  kind?: ObstacleKind;
  name?: string;
  dimensions?: Dimensions;
  virtual?: boolean;
  detected?: boolean;
  perceptionId?: string | null;
}

export interface TrafficLightPose {
  uid: string;
  color: TrafficLightColor;
  blink: boolean;
  /** False when ego is beyond scenario.detectDistance (preview only). */
  detected?: boolean;
}

export interface EgoPose {
  position: WorldPoint;
}

export interface PosedScenario {
  obstacles: ObstaclePose[];
  trafficLights: TrafficLightPose[];
  ego: EgoPose | null;
  perception?: PerceptionOverlay | null;
}

/** Optional simulation context (map lanes for IDM / lane changes). */
export interface SimulationContext {
  lanes?: LaneNetwork;
}
