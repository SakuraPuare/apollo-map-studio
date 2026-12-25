import type { Dimensions, ScenarioDoc, WorldPoint } from '@/types/scenario';
import type {
  FlowSpawnPlan,
  LaneNetwork,
  LanePath,
  SpawnPointConfig,
  WorldsimConfigs,
} from './types';

const DEFAULT_VEHICLE_DIMENSIONS: Dimensions = { length: 4.5, width: 2, height: 1.5 };
const DEFAULT_TRAJECTORY_LENGTH_M = 50;
const DEFAULT_DISTANCE_INTERVAL_M = 45;
const DEFAULT_MAX_VEHICLES = 5;
const DEFAULT_CRUISE_MIN = 8;
const DEFAULT_CRUISE_MAX = 12;
const BACKGROUND_FLOW_MAX_PLANS = 4;
const BACKGROUND_FLOW_MIN_LANE_LENGTH_M = 10;
const BACKGROUND_FLOW_INTERVAL_S = 5;
const BACKGROUND_FLOW_MAX_VEHICLES = 2;
const POINT_DEDUPE_EPS_M = 1e-6;

function positiveFinite(value: number | undefined): number | undefined {
  return value !== undefined && Number.isFinite(value) && value > 0 ? value : undefined;
}

function resolveCruiseRange(
  spawn: SpawnPointConfig,
  fallbackMin: number,
  fallbackMax: number,
): { min: number; max: number } {
  let min = positiveFinite(spawn.cruiseSpeedMin) ?? fallbackMin;
  let max = positiveFinite(spawn.cruiseSpeedMax) ?? fallbackMax;
  if (min > max) {
    const swap = min;
    min = max;
    max = swap;
  }
  return { min, max };
}

function cumulativeDistances(points: readonly WorldPoint[]): {
  cumDist: number[];
  length: number;
} {
  const cumDist: number[] = [0];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const cur = points[i];
    if (prev === undefined || cur === undefined) continue;
    total += Math.hypot(cur.x - prev.x, cur.y - prev.y);
    cumDist.push(total);
  }
  return { cumDist, length: total };
}

function appendUniquePoint(route: WorldPoint[], point: WorldPoint): void {
  const last = route[route.length - 1];
  if (last !== undefined && Math.hypot(point.x - last.x, point.y - last.y) < POINT_DEDUPE_EPS_M) {
    return;
  }
  route.push(point);
}

function buildSpawnRoute(
  spawn: SpawnPointConfig,
  start: WorldPoint,
  heading: number,
): WorldPoint[] {
  const route: WorldPoint[] = [];
  appendUniquePoint(route, start);

  const waypoints: WorldPoint[] = [];
  if (spawn.routeWaypoints !== undefined) {
    for (const wp of spawn.routeWaypoints) {
      if (!Number.isFinite(wp.x) || !Number.isFinite(wp.y)) continue;
      waypoints.push({ x: wp.x, y: wp.y });
    }
  }
  for (const wp of waypoints) appendUniquePoint(route, wp);

  const endX = spawn.endX;
  const endY = spawn.endY;
  const hasEnd =
    endX !== undefined && endY !== undefined && Number.isFinite(endX) && Number.isFinite(endY);
  if (hasEnd) {
    appendUniquePoint(route, { x: endX, y: endY });
    return route;
  }

  const trajectoryLength = positiveFinite(spawn.trajectoryLengthM);
  if (trajectoryLength !== undefined) {
    appendUniquePoint(route, {
      x: start.x + Math.cos(heading) * trajectoryLength,
      y: start.y + Math.sin(heading) * trajectoryLength,
    });
    return route;
  }

  // Waypoints present: their last point is the end, don't append an extra one.
  if (waypoints.length > 0) return route;

  appendUniquePoint(route, {
    x: start.x + Math.cos(heading) * DEFAULT_TRAJECTORY_LENGTH_M,
    y: start.y + Math.sin(heading) * DEFAULT_TRAJECTORY_LENGTH_M,
  });
  return route;
}

function buildTrigger(spawn: SpawnPointConfig): FlowSpawnPlan['trigger'] {
  const densityMode = spawn.densityMode;
  const distanceMode =
    typeof densityMode === 'string' && densityMode.toUpperCase().includes('DISTANCE');
  const spawnDistanceM = positiveFinite(spawn.spawnDistanceM);
  if (distanceMode || spawnDistanceM !== undefined) {
    return { kind: 'distance', intervalM: spawnDistanceM ?? DEFAULT_DISTANCE_INTERVAL_M };
  }
  const spawnIntervalS = positiveFinite(spawn.spawnIntervalS);
  if (spawnIntervalS !== undefined) {
    return { kind: 'time', intervalS: spawnIntervalS };
  }
  return { kind: 'once' };
}

function resolveSpawnStart(spawn: SpawnPointConfig): { start: WorldPoint; heading: number } | null {
  const spawnX = spawn.spawnX;
  const spawnY = spawn.spawnY;
  if (spawnX === undefined || spawnY === undefined) return null;
  if (!Number.isFinite(spawnX) || !Number.isFinite(spawnY)) return null;
  const heading =
    spawn.spawnHeading !== undefined && Number.isFinite(spawn.spawnHeading)
      ? spawn.spawnHeading
      : 0;
  return { start: { x: spawnX, y: spawnY, h: heading }, heading };
}

function resolveMaxVehicles(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) return DEFAULT_MAX_VEHICLES;
  const floored = Math.floor(value);
  return floored >= 1 ? floored : DEFAULT_MAX_VEHICLES;
}

function resolveCruiseForSpawn(
  spawn: SpawnPointConfig,
  cfg: WorldsimConfigs,
): { min: number; max: number } {
  const obstacle = cfg.intelligentObstacle;
  const fallbackMin = positiveFinite(obstacle?.cruiseSpeedMin) ?? DEFAULT_CRUISE_MIN;
  const fallbackMax = positiveFinite(obstacle?.cruiseSpeedMax) ?? DEFAULT_CRUISE_MAX;
  return resolveCruiseRange(spawn, fallbackMin, fallbackMax);
}

function buildSpawnPlan(
  spawn: SpawnPointConfig,
  index: number,
  cfg: WorldsimConfigs,
): FlowSpawnPlan | null {
  const resolvedStart = resolveSpawnStart(spawn);
  if (resolvedStart === null) return null;
  const { start, heading } = resolvedStart;

  const route = buildSpawnRoute(spawn, start, heading);
  if (route.length < 2) return null;

  const { cumDist, length } = cumulativeDistances(route);
  const cruise = resolveCruiseForSpawn(spawn, cfg);
  const name = spawn.name !== undefined && spawn.name.length > 0 ? spawn.name : `flow-${index}`;

  return {
    index,
    name,
    start,
    route,
    cumDist,
    length,
    maxVehicles: resolveMaxVehicles(spawn.maxVehicles),
    trigger: buildTrigger(spawn),
    cruiseSpeedMin: cruise.min,
    cruiseSpeedMax: cruise.max,
    dimensions: { ...DEFAULT_VEHICLE_DIMENSIONS },
  };
}

interface LaneCandidate {
  lane: LanePath;
  first: WorldPoint;
  second: WorldPoint;
  distanceToEgo: number;
}

function compareLaneCandidates(a: LaneCandidate, b: LaneCandidate): number {
  if (a.distanceToEgo !== b.distanceToEgo) return a.distanceToEgo - b.distanceToEgo;
  if (a.lane.id === b.lane.id) return 0;
  return a.lane.id < b.lane.id ? -1 : 1;
}

function buildLaneFlowPlans(doc: ScenarioDoc, lanes: LaneNetwork): FlowSpawnPlan[] {
  const egoStart = doc.ego.start;
  const candidates: LaneCandidate[] = [];

  for (const lane of lanes.lanes.values()) {
    if (!Number.isFinite(lane.length) || lane.length < BACKGROUND_FLOW_MIN_LANE_LENGTH_M) continue;
    const first = lane.points[0];
    const second = lane.points[1];
    if (first === undefined || second === undefined) continue;
    if (!Number.isFinite(first.x) || !Number.isFinite(first.y)) continue;
    if (!Number.isFinite(second.x) || !Number.isFinite(second.y)) continue;
    const distanceToEgo = egoStart
      ? Math.hypot(first.x - egoStart.x, first.y - egoStart.y)
      : Number.POSITIVE_INFINITY;
    candidates.push({ lane, first, second, distanceToEgo });
  }

  candidates.sort(compareLaneCandidates);

  return candidates.slice(0, BACKGROUND_FLOW_MAX_PLANS).map((candidate, index) => {
    const { lane, first, second } = candidate;
    const heading = Math.atan2(second.y - first.y, second.x - first.x);
    const start: WorldPoint = { x: first.x, y: first.y, h: heading };
    const hasCumDist = lane.cumDist.length === lane.points.length;
    const { cumDist, length } = hasCumDist
      ? { cumDist: [...lane.cumDist], length: lane.length }
      : cumulativeDistances(lane.points);

    return {
      index,
      name: `traffic-${lane.id}`,
      start,
      route: lane.points.map((point) => ({ ...point })),
      cumDist,
      length,
      maxVehicles: BACKGROUND_FLOW_MAX_VEHICLES,
      trigger: { kind: 'time', intervalS: BACKGROUND_FLOW_INTERVAL_S },
      cruiseSpeedMin: DEFAULT_CRUISE_MIN,
      cruiseSpeedMax: DEFAULT_CRUISE_MAX,
      dimensions: { ...DEFAULT_VEHICLE_DIMENSIONS },
    };
  });
}

/**
 * Build deterministic traffic-flow spawn plans.
 *
 * Priority:
 *   1. dynamicTrafficFlowConfig (when enabled and spawnPoints present) — one plan per valid spawn point.
 *   2. scenario.trafficFlow with a loaded lane network — synthetic background plans from the lanes nearest ego.
 *   3. none.
 */
export function buildFlowSpawnPlans(
  cfg: WorldsimConfigs,
  doc: ScenarioDoc,
  lanes?: LaneNetwork,
): FlowSpawnPlan[] {
  const flow = cfg.dynamicTrafficFlow;
  if (flow !== undefined && flow.enabled && flow.spawnPoints.length > 0) {
    const plans: FlowSpawnPlan[] = [];
    for (let i = 0; i < flow.spawnPoints.length; i++) {
      const spawn = flow.spawnPoints[i];
      if (spawn === undefined) continue;
      const plan = buildSpawnPlan(spawn, i, cfg);
      if (plan !== null) plans.push(plan);
    }
    return plans;
  }

  if (cfg.trafficFlow === true && lanes !== undefined && lanes.lanes.size > 0) {
    return buildLaneFlowPlans(doc, lanes);
  }

  return [];
}

function hashUnit(a: number, b: number): number {
  let h = (Math.imul(a | 0, 0x9e3779b1) + 0x7f4a7c15) | 0;
  h ^= Math.imul(b | 0, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 0x100000000;
}

/** Deterministic cruise speed in [plan.cruiseSpeedMin, plan.cruiseSpeedMax] for vehicle `seq`. */
export function pickFlowCruiseSpeed(plan: FlowSpawnPlan, seq: number): number {
  const min = plan.cruiseSpeedMin;
  const max = plan.cruiseSpeedMax;
  if (!Number.isFinite(min)) return Number.isFinite(max) ? max : 0;
  if (!Number.isFinite(max) || max <= min) return min;
  const unit = hashUnit(plan.index, seq);
  const speed = min + (max - min) * unit;
  return Math.min(max, Math.max(min, speed));
}
