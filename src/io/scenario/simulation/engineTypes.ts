import type {
  Dimensions,
  ObstacleKind,
  ScenarioEvent,
  ScenarioEventAction,
  ScenarioTrafficLight,
  WorldPoint,
} from '@/types/scenario';
import type {
  FlowSpawnPlan,
  IdmConfig,
  LaneChangeGeometry,
  LaneNetwork,
  LaneRoute,
  WorldsimConfigs,
} from './types';

export const SIM_DT = 1 / 30;
export const SIM_EPS = 1e-9;

/** Minimal world pose used inside the simulation trace. */
export interface SimPose {
  x: number;
  y: number;
  h?: number;
}

/** Actor entry stored in a simulation keyframe. */
export interface SimActorPose extends SimPose {
  uid: string;
  virtual?: boolean;
  kind?: ObstacleKind;
  name?: string;
  dimensions?: Dimensions;
}

export interface SimKeyframe {
  t: number;
  /** Doc obstacles first (doc order), then active virtual flow actors. */
  obstacles: SimActorPose[];
  ego: SimPose | null;
}

export interface SimActorMeta {
  uid: string;
  name: string;
  virtual: boolean;
  kind: ObstacleKind;
  dimensions: Dimensions;
  order: number;
  spawnTime?: number;
  despawnTime?: number;
  spawnPose?: SimPose;
  despawnPose?: SimPose;
}

export interface SimulationTrace {
  duration: number;
  keyframes: SimKeyframe[];
  /** Event trigger times keyed by event uid (physical simulation times). */
  triggerTimes: Map<string, number>;
  /** Traffic-light start times aligned with doc.trafficLights. */
  trafficLightStarts: number[];
  actorMeta: Map<string, SimActorMeta>;
  docUids: string[];
}

export interface PathData {
  points: WorldPoint[];
  cumDist: number[];
  length: number;
}

export interface EgoPathData extends PathData {
  singlePose: SimPose | null;
}

export type SpeedBaseline = 'vertex' | 'constant' | 'idm' | 'cruise' | 'none';

export interface SpeedOverride {
  kind: 'held' | 'time' | 'rate' | 'distance';
  target: number;
  startTime: number;
  startSpeed: number;
  duration: number;
  rate: number;
  distance: number;
  elapsed: number;
  traveled: number;
}

export interface LaneChangeRuntime {
  eventUid: string;
  targetLane: number;
  dimension: string;
  value: number;
  startTime: number;
  startS: number;
  geometry: LaneChangeGeometry | null;
}

export interface EventRuntime {
  uid: string;
  event: ScenarioEvent;
  actions: ScenarioEventAction[];
  fired: boolean;
  impossible: boolean;
  /** Aggregated condition level at the previous evaluation (for conditionEdge). */
  prevLevel: boolean;
  /** Absolute time the condition/edge was first satisfied; delay is added on firing. */
  satisfiedAt: number | null;
}

export interface ActorState {
  uid: string;
  name: string;
  virtual: boolean;
  order: number;
  kind: ObstacleKind;
  dimensions: Dimensions;
  docIndex: number;
  path: PathData | null;
  basePathPoints: WorldPoint[] | null;
  s: number;
  sComp: number;
  v: number;
  atEnd: boolean;
  baseline: SpeedBaseline;
  segSpeeds: number[] | null;
  initialSpeed: number;
  desiredSpeed: number;
  idmCfg: IdmConfig | null;
  override: SpeedOverride | null;
  started: boolean;
  pendingStart: boolean;
  startTime: number | null;
  startTrigger: 'TIME' | 'DISTANCE' | 'NA';
  startValue: number | null;
  staticPose: SimPose;
  initialPose: SimPose | null;
  laneChanges: LaneChangeRuntime[];
  events: EventRuntime[];
  pose: SimPose;
  flowPlan: FlowSpawnPlan | null;
  flowSeq: number;
  spawnTime: number | null;
  despawnTime: number | null;
  spawnPose: SimPose | null;
  despawnPose: SimPose | null;
}

export interface EgoState {
  mode: 'none' | 'uniform' | 'idm';
  path: EgoPathData | null;
  route: LaneRoute | null;
  duration: number;
  s: number;
  sComp: number;
  v: number;
  desiredSpeed: number;
  idmCfg: IdmConfig | null;
  startAccelPending: number | null;
  pose: SimPose | null;
  heading: number;
  traveled: number;
}

export interface FlowPlanRuntime {
  plan: FlowSpawnPlan;
  active: ActorState[];
  seq: number;
  done: boolean;
  nextTimeTick: number | null;
  nextDistTick: number | null;
}

export interface SimState {
  docActors: ActorState[];
  flowRuntimes: FlowPlanRuntime[];
  allVirtualActors: ActorState[];
  ego: EgoState;
  configs: WorldsimConfigs;
  duration: number;
  time: number;
  laneWidth: number;
  triggerTimes: Map<string, number>;
  tlStarts: number[];
  tlResolved: boolean[];
  virtualOrder: number;
  startId: number;
  trace: SimulationTrace;
  lanes: LaneNetwork | undefined;
  trafficLights: ScenarioTrafficLight[];
}
