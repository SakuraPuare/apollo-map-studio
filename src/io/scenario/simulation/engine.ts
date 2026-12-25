import type {
  ScenarioDoc,
  ScenarioEventAction,
  ScenarioObstacle,
  ScenarioTrigger,
  WorldPoint,
} from '@/types/scenario';
import type {
  IdmLeader,
  LaneNetwork,
  LaneObstacle,
  SimulationContext,
  WorldsimConfigs,
} from './types';
import type {
  ActorState,
  EgoState,
  EventRuntime,
  FlowPlanRuntime,
  LaneChangeRuntime,
  SimActorPose,
  SimKeyframe,
  SimPose,
  SimState,
  SimulationTrace,
} from './engineTypes';
import { SIM_DT, SIM_EPS } from './engineTypes';
import { DEFAULT_EGO_IDM, DEFAULT_NPC_IDM, idmAcceleration, idmConfigFromIntelligent } from './idm';
import { buildFlowSpawnPlans, pickFlowCruiseSpeed } from './dynamicTrafficFlow';
import { readWorldsimConfigs } from './worldsimConfigs';
import {
  conditionEdgeOf,
  effectiveTriggeringEntityRefs,
  evaluateEventTrigger,
  evaluateTriggerLevel,
  isStructurallyImpossibleTrigger,
  triggerDelayOf,
  type TriggerKinematics,
  type Vec2,
} from './engineEvents';
import {
  advanceSpeedOverride,
  advanceVertexBaseline,
  applySpeedAction,
  integrateSpeed,
} from './engineSpeed';
import {
  buildEgoPath,
  buildIntelligentLanePath,
  buildTrajectoryPath,
  clamp,
  desiredSpeedForIntelligent,
  egoUniformDistance,
  egoUniformForwardSpeed,
  finiteNumber,
  isIntelligentCandidate,
  laneWidthOf,
  samplePath,
  kahanAdd,
  sampleUniformEgo,
  segmentIndexAtDistance,
} from './engineHelpers';
import { planEgoLaneRoute, planLaneChangeToMapLane, sampleLaneRoute } from './laneNetwork';
import { EGO_HALF_LENGTH, EGO_HALF_WIDTH, planObstacleAvoidanceRoute } from './laneAvoidance';

export { sampleSimulationTrace } from './engineSample';

export const SIM_END_STOP_THRESHOLD = 0.5;
const MAX_SIM_ITERATIONS = 2_000_000;

// ─── Caches ──────────────────────────────────────────────────────────────────

const configsCache = new WeakMap<ScenarioDoc, WorldsimConfigs>();

export function configsForDoc(doc: ScenarioDoc): WorldsimConfigs {
  const cached = configsCache.get(doc);
  if (cached) return cached;
  const configs = readWorldsimConfigs(doc);
  configsCache.set(doc, configs);
  return configs;
}

export type SimResolution = { mode: 'analytic' } | { mode: 'sim'; trace: SimulationTrace };

interface DocSimCache {
  none?: SimResolution;
  byLanes: WeakMap<LaneNetwork, SimResolution>;
  triggerNone?: Map<string, number>;
  triggerByLanes: WeakMap<LaneNetwork, Map<string, number>>;
}

const docSimCache = new WeakMap<ScenarioDoc, DocSimCache>();

function docCacheFor(doc: ScenarioDoc): DocSimCache {
  const cached = docSimCache.get(doc);
  if (cached) return cached;
  const created: DocSimCache = { byLanes: new WeakMap(), triggerByLanes: new WeakMap() };
  docSimCache.set(doc, created);
  return created;
}

function isAnalyticEvent(ev: {
  trigger: ScenarioTrigger | null;
  action: ScenarioEventAction;
  actions?: ScenarioEventAction[];
}): boolean {
  if (!ev.trigger) return true;
  if (ev.trigger.kind !== 'simulationTime') return false;
  if (conditionEdgeOf(ev.trigger) !== 'none') return false;
  if (triggerDelayOf(ev.trigger) > 0) return false;
  if (!Number.isFinite(ev.trigger.value)) return false;
  if (ev.trigger.rule !== 'greaterOrEqual') return false;
  if (ev.actions && ev.actions.length > 1) return false;
  if (ev.action.kind !== 'speed') return false;
  if (ev.action.relativeTargetSpeed) return false;
  return typeof ev.action.dynamicsValue === 'number' && ev.action.dynamicsValue <= 0;
}

function needsSimulation(
  doc: ScenarioDoc,
  ctx: SimulationContext | undefined,
  configs: WorldsimConfigs,
): boolean {
  const lanes = ctx?.lanes;
  if (buildFlowSpawnPlans(configs, doc, lanes).length > 0) return true;
  if (lanes) {
    if (
      doc.ego.start &&
      doc.ego.end &&
      planEgoLaneRoute(lanes, doc.ego.start, doc.ego.end, doc.ego.waypoints)
    )
      return true;
    if (configs.intelligentObstacle?.enabled === true) {
      for (const ob of doc.obstacles) {
        if (isIntelligentCandidate(ob) && buildIntelligentLanePath(ob, lanes)) return true;
      }
    }
  }
  for (const ob of doc.obstacles) {
    for (const ev of ob.events) {
      if (!isAnalyticEvent(ev)) return true;
    }
  }
  return false;
}

export function resolveSimulation(
  doc: ScenarioDoc,
  ctx: SimulationContext | undefined,
  duration: number,
): SimResolution {
  const configs = configsForDoc(doc);
  const cache = docCacheFor(doc);
  const lanes = ctx?.lanes;
  if (lanes) {
    const cached = cache.byLanes.get(lanes);
    if (cached) return cached;
  } else if (cache.none) {
    return cache.none;
  }
  const resolution: SimResolution = needsSimulation(doc, ctx, configs)
    ? { mode: 'sim', trace: buildSimulationTrace(doc, ctx, configs, duration) }
    : { mode: 'analytic' };
  if (lanes) cache.byLanes.set(lanes, resolution);
  else cache.none = resolution;
  return resolution;
}

function computeAnalyticTriggerTimes(doc: ScenarioDoc, duration: number): Map<string, number> {
  const out = new Map<string, number>();
  for (const ob of doc.obstacles) {
    for (const ev of ob.events) {
      const trigger = ev.trigger;
      if (!trigger || trigger.kind !== 'simulationTime' || !Number.isFinite(trigger.value))
        continue;
      if (trigger.rule === 'lessOrEqual') {
        if (trigger.value >= 0) out.set(ev.uid, 0);
        continue;
      }
      if (trigger.value > duration + SIM_EPS) continue;
      out.set(ev.uid, Math.max(0, trigger.value));
    }
  }
  return out;
}

export function getScenarioTriggerTimes(
  doc: ScenarioDoc,
  ctx: SimulationContext | undefined,
  duration: number,
): Map<string, number> {
  const cache = docCacheFor(doc);
  const lanes = ctx?.lanes;
  const cached = lanes ? cache.triggerByLanes.get(lanes) : cache.triggerNone;
  if (cached) return new Map(cached);
  const resolution = resolveSimulation(doc, ctx, duration);
  const times =
    resolution.mode === 'analytic'
      ? computeAnalyticTriggerTimes(doc, duration)
      : resolution.trace.triggerTimes;
  if (lanes) cache.triggerByLanes.set(lanes, times);
  else cache.triggerNone = times;
  return new Map(times);
}

// ─── Actor / ego construction ────────────────────────────────────────────────

function createEventRuntimes(ob: ScenarioObstacle): EventRuntime[] {
  const out: EventRuntime[] = [];
  for (const event of ob.events) {
    const actions = event.actions && event.actions.length > 0 ? event.actions : [event.action];
    out.push({
      uid: event.uid,
      event,
      actions,
      fired: false,
      impossible: isStructurallyImpossibleTrigger(event.trigger),
      prevLevel: false,
      satisfiedAt: null,
    });
  }
  return out;
}

interface StartDelay {
  pending: boolean;
  startTime: number | null;
  trigger: 'TIME' | 'DISTANCE' | 'NA';
  value: number | null;
}

function resolveStartDelay(ob: ScenarioObstacle): StartDelay {
  if (ob.triggerType === 'TIME') {
    const startTime = Math.max(0, finiteNumber(ob.triggerValue) ?? 0);
    return { pending: startTime > SIM_EPS, startTime, trigger: 'TIME', value: startTime };
  }
  if (ob.triggerType === 'DISTANCE') {
    const value = finiteNumber(ob.triggerValue) ?? 0;
    if (value <= SIM_EPS) return { pending: false, startTime: 0, trigger: 'DISTANCE', value: 0 };
    return { pending: true, startTime: null, trigger: 'DISTANCE', value };
  }
  return { pending: false, startTime: 0, trigger: 'NA', value: null };
}

function createDocActor(
  ob: ScenarioObstacle,
  docIndex: number,
  configs: WorldsimConfigs,
  ctx: SimulationContext | undefined,
): ActorState {
  const staticH = finiteNumber(ob.position.h);
  const staticPose: SimPose =
    staticH === undefined
      ? { x: ob.position.x, y: ob.position.y }
      : { x: ob.position.x, y: ob.position.y, h: staticH };
  const initialH = staticH ?? finiteNumber(ob.trajectory[0]?.h);
  const start = resolveStartDelay(ob);
  const actor: ActorState = {
    uid: ob.uid,
    name: ob.name,
    virtual: false,
    order: docIndex,
    kind: ob.kind,
    dimensions: ob.dimensions,
    docIndex,
    path: null,
    basePathPoints: null,
    s: 0,
    sComp: 0,
    v: 0,
    atEnd: false,
    baseline: 'none',
    segSpeeds: null,
    initialSpeed: Math.max(finiteNumber(ob.initialSpeed) ?? 0, 0),
    desiredSpeed: 0,
    idmCfg: null,
    override: null,
    started: !start.pending,
    pendingStart: start.pending,
    startTime: start.startTime,
    startTrigger: start.trigger,
    startValue: start.value,
    staticPose,
    initialPose: null,
    laneChanges: [],
    events: createEventRuntimes(ob),
    pose: { ...staticPose },
    flowPlan: null,
    flowSeq: -1,
    spawnTime: null,
    despawnTime: null,
    spawnPose: null,
    despawnPose: null,
  };

  if (configs.intelligentObstacle?.enabled === true && isIntelligentCandidate(ob) && ctx?.lanes) {
    const lanePath = buildIntelligentLanePath(ob, ctx.lanes);
    if (lanePath) {
      actor.path = lanePath;
      actor.basePathPoints = lanePath.points;
      actor.baseline = 'idm';
      actor.desiredSpeed = desiredSpeedForIntelligent(ob, configs);
      actor.idmCfg = idmConfigFromIntelligent(configs.intelligentObstacle);
      actor.pose = start.pending ? { ...staticPose } : samplePath(lanePath, 0);
      if (actor.started) actor.v = actor.initialSpeed;
      return actor;
    }
  }

  const trajectory = buildTrajectoryPath(ob);
  if (trajectory) {
    actor.path = trajectory;
    actor.basePathPoints = trajectory.points;
    actor.segSpeeds = trajectory.segSpeeds;
    actor.baseline = trajectory.segSpeeds ? 'vertex' : 'constant';
    const first = trajectory.points[0]!;
    actor.initialPose =
      initialH === undefined ? { x: first.x, y: first.y } : { x: first.x, y: first.y, h: initialH };
    actor.pose = start.pending ? { ...actor.initialPose } : samplePath(trajectory, 0);
    if (actor.started) {
      actor.v = trajectory.segSpeeds
        ? (trajectory.segSpeeds[0] ?? actor.initialSpeed)
        : actor.initialSpeed;
    }
    return actor;
  }

  actor.started = true;
  actor.pendingStart = false;
  actor.startTime = 0;
  actor.startTrigger = 'NA';
  actor.startValue = null;
  actor.pose = { ...staticPose };
  return actor;
}

function staticLaneObstacles(doc: ScenarioDoc): LaneObstacle[] {
  const out: LaneObstacle[] = [];
  for (const ob of doc.obstacles) {
    if (ob.moving) continue;
    if (!Number.isFinite(ob.position.x) || !Number.isFinite(ob.position.y)) continue;
    const h = finiteNumber(ob.position.h) ?? finiteNumber(ob.trajectory[0]?.h) ?? 0;
    out.push({
      x: ob.position.x,
      y: ob.position.y,
      h,
      length: ob.dimensions.length,
      width: ob.dimensions.width,
    });
  }
  return out;
}

function createEgoState(
  doc: ScenarioDoc,
  ctx: SimulationContext | undefined,
  duration: number,
): EgoState {
  const lanes = ctx?.lanes;
  const startPoint = doc.ego.start;
  const endPoint = doc.ego.end;
  if (lanes && startPoint && endPoint) {
    const baseRoute = planEgoLaneRoute(lanes, startPoint, endPoint, doc.ego.waypoints);
    if (baseRoute) {
      // Static obstacles may block the nominal lane route (construction zones);
      // plan a lane-change detour when one exists, otherwise keep the base route.
      const route =
        planObstacleAvoidanceRoute(lanes, baseRoute, staticLaneObstacles(doc)) ?? baseRoute;
      const startVelocity = Math.max(finiteNumber(doc.ego.startVelocity) ?? 0, 0);
      const limit = finiteNumber(route.speedLimit);
      const desiredSpeed = limit !== undefined && limit > 0 ? limit : 10;
      const startAccelRaw = finiteNumber(doc.ego.startAcceleration);
      const startAccelPending =
        startAccelRaw === undefined
          ? null
          : clamp(startAccelRaw, -DEFAULT_EGO_IDM.maxDecel, DEFAULT_EGO_IDM.maxAccel);
      const ego: EgoState = {
        mode: 'idm',
        path: null,
        route,
        duration,
        s: 0,
        sComp: 0,
        v: startVelocity,
        desiredSpeed,
        idmCfg: DEFAULT_EGO_IDM,
        startAccelPending,
        pose: null,
        heading: 0,
        traveled: 0,
      };
      const sample = sampleLaneRoute(route, 0);
      ego.pose = sample ? sample.position : { x: startPoint.x, y: startPoint.y };
      ego.heading = finiteNumber(ego.pose.h) ?? 0;
      return ego;
    }
  }
  const path = buildEgoPath(doc);
  if (!path) {
    return {
      mode: 'none',
      path: null,
      route: null,
      duration,
      s: 0,
      sComp: 0,
      v: 0,
      desiredSpeed: 0,
      idmCfg: null,
      startAccelPending: null,
      pose: null,
      heading: 0,
      traveled: 0,
    };
  }
  const pose = sampleUniformEgo(path, duration, 0);
  return {
    mode: 'uniform',
    path,
    route: null,
    duration,
    s: 0,
    sComp: 0,
    v: 0,
    desiredSpeed: 0,
    idmCfg: null,
    startAccelPending: null,
    pose,
    heading: finiteNumber(pose?.h) ?? 0,
    traveled: egoUniformDistance(path, duration, 0),
  };
}

// ─── Simulation trace build ──────────────────────────────────────────────────

function buildSimulationTrace(
  doc: ScenarioDoc,
  ctx: SimulationContext | undefined,
  configs: WorldsimConfigs,
  duration: number,
): SimulationTrace {
  const docActors = doc.obstacles.map((ob, i) => createDocActor(ob, i, configs, ctx));
  const ego = createEgoState(doc, ctx, duration);
  const flowRuntimes: FlowPlanRuntime[] = buildFlowSpawnPlans(configs, doc, ctx?.lanes).map(
    (plan) => ({
      plan,
      active: [],
      seq: 0,
      done: false,
      nextTimeTick: plan.trigger.kind === 'time' ? 0 : null,
      nextDistTick: plan.trigger.kind === 'distance' ? 0 : null,
    }),
  );
  const trace: SimulationTrace = {
    duration,
    keyframes: [],
    triggerTimes: new Map(),
    trafficLightStarts: doc.trafficLights.map(() => Infinity),
    actorMeta: new Map(),
    docUids: doc.obstacles.map((ob) => ob.uid),
  };
  const state: SimState = {
    docActors,
    flowRuntimes,
    allVirtualActors: [],
    ego,
    configs,
    duration,
    time: 0,
    laneWidth: laneWidthOf(configs),
    triggerTimes: trace.triggerTimes,
    tlStarts: trace.trafficLightStarts,
    tlResolved: doc.trafficLights.map(() => false),
    virtualOrder: 0,
    startId: finiteNumber(configs.dynamicTrafficFlow?.startId) ?? 30000,
    trace,
    lanes: ctx?.lanes,
    trafficLights: doc.trafficLights,
  };

  for (let i = 0; i < doc.trafficLights.length; i += 1) {
    const tl = doc.trafficLights[i]!;
    if (tl.triggerType === 'TIME') {
      state.tlStarts[i] = Math.max(0, finiteNumber(tl.triggerValue) ?? 0);
      state.tlResolved[i] = true;
    } else if (tl.triggerType !== 'DISTANCE') {
      state.tlStarts[i] = 0;
      state.tlResolved[i] = true;
    }
  }

  updateAllPoses(state);
  processFlowTicks(state);
  fireDueEvents(state);
  resolveTrafficLightsAtCurrentTime(state);
  recordKeyframe(state, []);
  runSimulationLoop(state);
  fillActorMeta(state, trace);
  return trace;
}

function runSimulationLoop(state: SimState): void {
  let gridIndex = 0;
  let iterations = 0;
  while (state.time < state.duration - SIM_EPS && iterations < MAX_SIM_ITERATIONS) {
    iterations += 1;
    if (isSettled(state)) break;
    const nextGrid = Math.min((gridIndex + 1) * SIM_DT, state.duration);
    if (!(nextGrid > state.time + SIM_EPS)) {
      gridIndex += 1;
      continue;
    }
    const horizon = nextGrid;
    const boundary = findEarliestBoundary(state, horizon);
    const targetTime = boundary !== null ? boundary : horizon;
    const dt = targetTime - state.time;
    resolveTrafficLightCrossings(state, dt);
    if (dt > SIM_EPS) advanceAll(state, dt);
    state.time = targetTime;
    updateAllPoses(state);
    let changed = false;
    if (activateDueStarts(state)) changed = true;
    if (processFlowTicks(state)) changed = true;
    if (fireDueEvents(state)) changed = true;
    if (changed) updateAllPoses(state);
    resolveTrafficLightsAtCurrentTime(state);
    const despawned = processDespawns(state);
    recordKeyframe(state, despawned);
    if (state.time >= nextGrid - SIM_EPS) gridIndex += 1;
  }
}

function fillActorMeta(state: SimState, trace: SimulationTrace): void {
  for (const actor of state.docActors) {
    trace.actorMeta.set(actor.uid, {
      uid: actor.uid,
      name: actor.name,
      virtual: false,
      kind: actor.kind,
      dimensions: actor.dimensions,
      order: actor.order,
    });
  }
  for (const actor of state.allVirtualActors) {
    const meta = {
      uid: actor.uid,
      name: actor.name,
      virtual: true,
      kind: actor.kind,
      dimensions: actor.dimensions,
      order: actor.order,
    } as {
      uid: string;
      name: string;
      virtual: boolean;
      kind: ActorState['kind'];
      dimensions: ActorState['dimensions'];
      order: number;
      spawnTime?: number;
      despawnTime?: number;
      spawnPose?: SimPose;
      despawnPose?: SimPose;
    };
    if (actor.spawnTime !== null) meta.spawnTime = actor.spawnTime;
    if (actor.despawnTime !== null) meta.despawnTime = actor.despawnTime;
    if (actor.spawnPose) meta.spawnPose = actor.spawnPose;
    if (actor.despawnPose) meta.despawnPose = actor.despawnPose;
    trace.actorMeta.set(actor.uid, meta);
  }
}

// ─── Flow traffic ────────────────────────────────────────────────────────────

function spawnFlowActor(state: SimState, runtime: FlowPlanRuntime): void {
  const plan = runtime.plan;
  if (!(plan.length > SIM_EPS) || plan.route.length < 2) return;
  const seq = runtime.seq;
  runtime.seq += 1;
  const cruise = pickFlowCruiseSpeed(plan, seq);
  const intelligent = state.configs.intelligentObstacle?.enabled === true;
  const path = { points: plan.route, cumDist: plan.cumDist, length: plan.length };
  const pose = samplePath(path, 0);
  const actor: ActorState = {
    uid: `flow:${plan.index}:${seq}`,
    name: String(state.startId + seq),
    virtual: true,
    order: state.virtualOrder,
    kind: 'vehicle',
    dimensions: { ...plan.dimensions },
    docIndex: -1,
    path,
    basePathPoints: null,
    s: 0,
    sComp: 0,
    v: cruise,
    atEnd: false,
    baseline: intelligent ? 'idm' : 'cruise',
    segSpeeds: null,
    initialSpeed: cruise,
    desiredSpeed: cruise,
    idmCfg: intelligent ? idmConfigFromIntelligent(state.configs.intelligentObstacle) : null,
    override: null,
    started: true,
    pendingStart: false,
    startTime: state.time,
    startTrigger: 'NA',
    startValue: null,
    staticPose: pose,
    initialPose: null,
    laneChanges: [],
    events: [],
    pose: { ...pose },
    flowPlan: plan,
    flowSeq: seq,
    spawnTime: state.time,
    despawnTime: null,
    spawnPose: { ...pose },
    despawnPose: null,
  };
  state.virtualOrder += 1;
  runtime.active.push(actor);
  state.allVirtualActors.push(actor);
}

function processFlowTicks(state: SimState): boolean {
  if (state.flowRuntimes.length === 0) return false;
  let spawned = false;
  const egoTraveled = getEgoTraveled(state);
  for (const runtime of state.flowRuntimes) {
    const plan = runtime.plan;
    if (plan.trigger.kind === 'once') {
      if (!runtime.done) {
        runtime.done = true;
        if (runtime.active.length < plan.maxVehicles) {
          spawnFlowActor(state, runtime);
          spawned = true;
        }
      }
      continue;
    }
    if (plan.trigger.kind === 'time') {
      let guard = 0;
      while (
        runtime.nextTimeTick !== null &&
        runtime.nextTimeTick <= state.time + SIM_EPS &&
        guard < 1000
      ) {
        if (runtime.active.length < plan.maxVehicles) {
          spawnFlowActor(state, runtime);
          spawned = true;
        }
        runtime.nextTimeTick += Math.max(plan.trigger.intervalS, 1e-6);
        guard += 1;
      }
      continue;
    }
    let guard = 0;
    while (
      runtime.nextDistTick !== null &&
      egoTraveled >= runtime.nextDistTick - SIM_EPS &&
      guard < 1000
    ) {
      if (runtime.active.length < plan.maxVehicles) {
        spawnFlowActor(state, runtime);
        spawned = true;
      }
      if (egoCanMove(state)) runtime.nextDistTick += Math.max(plan.trigger.intervalM, 1e-6);
      else runtime.nextDistTick = null;
      guard += 1;
    }
  }
  return spawned;
}

function processDespawns(state: SimState): ActorState[] {
  const despawned: ActorState[] = [];
  for (const runtime of state.flowRuntimes) {
    for (let i = runtime.active.length - 1; i >= 0; i -= 1) {
      const actor = runtime.active[i]!;
      if (!actor.path) continue;
      if (actor.s >= actor.path.length - SIM_EPS) {
        actor.atEnd = true;
        actor.s = actor.path.length;
        actor.v = 0;
        updateActorPose(state, actor);
        actor.despawnTime = state.time;
        actor.despawnPose = { ...actor.pose };
        despawned.push(actor);
        runtime.active.splice(i, 1);
      }
    }
  }
  return despawned;
}

// ─── Poses / kinematics ──────────────────────────────────────────────────────

function updateAllPoses(state: SimState): void {
  for (const actor of state.docActors) updateActorPose(state, actor);
  for (const runtime of state.flowRuntimes) {
    for (const actor of runtime.active) updateActorPose(state, actor);
  }
  refreshEgo(state);
}

function laneChangeProgress(lc: LaneChangeRuntime, actor: ActorState, time: number): number {
  if (!(lc.value > 0)) return 1;
  if (lc.dimension.toLowerCase() === 'distance') {
    return clamp((actor.s - lc.startS) / lc.value, 0, 1);
  }
  return clamp((time - lc.startTime) / lc.value, 0, 1);
}

function updateActorPose(state: SimState, actor: ActorState): void {
  let base: SimPose;
  if (!actor.started) base = actor.initialPose ?? actor.staticPose;
  else if (actor.path) base = samplePath(actor.path, actor.s);
  else base = actor.staticPose;
  let dx = 0;
  let dy = 0;
  for (const lc of actor.laneChanges) {
    const progress = laneChangeProgress(lc, actor, state.time);
    if (progress <= 0) continue;
    if (lc.geometry) {
      const off = lc.geometry.offsetAt({
        x: base.x,
        y: base.y,
        ...(base.h !== undefined ? { h: base.h } : {}),
      });
      if (off) {
        dx += off.dx * progress;
        dy += off.dy * progress;
      }
    } else {
      const h = base.h ?? 0;
      dx += state.laneWidth * lc.targetLane * progress * -Math.sin(h);
      dy += state.laneWidth * lc.targetLane * progress * Math.cos(h);
    }
  }
  const h = finiteNumber(base.h);
  actor.pose =
    h === undefined ? { x: base.x + dx, y: base.y + dy } : { x: base.x + dx, y: base.y + dy, h };
}

function refreshEgo(state: SimState): void {
  const ego = state.ego;
  if (ego.mode === 'none') {
    ego.pose = null;
    ego.heading = 0;
    ego.traveled = 0;
    return;
  }
  if (ego.mode === 'uniform') {
    const pose = sampleUniformEgo(ego.path, ego.duration, state.time);
    ego.pose = pose;
    ego.heading = finiteNumber(pose?.h) ?? 0;
    ego.traveled = egoUniformDistance(ego.path, ego.duration, state.time);
    return;
  }
  if (!ego.route) {
    ego.pose = null;
    return;
  }
  const sample = sampleLaneRoute(ego.route, ego.s);
  if (sample) {
    ego.pose = sample.position;
    ego.heading = finiteNumber(sample.position.h) ?? ego.heading;
  }
  ego.traveled = ego.s;
}

function getActorVelocity(actor: ActorState): Vec2 {
  if (!actor.started || !actor.path || actor.atEnd) return { x: 0, y: 0 };
  const speed = finiteNumber(actor.v) ?? 0;
  if (speed <= 0) return { x: 0, y: 0 };
  const h = finiteNumber(actor.pose.h) ?? finiteNumber(actor.initialPose?.h) ?? 0;
  return { x: Math.cos(h) * speed, y: Math.sin(h) * speed };
}

function getEgoSpeed(state: SimState): number {
  const ego = state.ego;
  if (ego.mode === 'idm') return Math.max(ego.v, 0);
  if (ego.mode === 'uniform') return egoUniformForwardSpeed(ego.path, ego.duration, state.time);
  return 0;
}

function getEgoVelocity(state: SimState): Vec2 {
  const ego = state.ego;
  if (ego.mode === 'none' || !ego.pose) return { x: 0, y: 0 };
  const speed = getEgoSpeed(state);
  if (speed <= 0) return { x: 0, y: 0 };
  return { x: Math.cos(ego.heading) * speed, y: Math.sin(ego.heading) * speed };
}

function getEgoTraveled(state: SimState): number {
  return state.ego.traveled;
}

function getEgoMaxTraveled(state: SimState): number {
  const ego = state.ego;
  if (ego.mode === 'idm' && ego.route) return ego.route.length;
  if (ego.mode === 'uniform' && ego.path) return ego.path.length;
  return 0;
}

function egoCanMove(state: SimState): boolean {
  return getEgoMaxTraveled(state) > getEgoTraveled(state) + SIM_EPS;
}

function getActorByNameOrUid(state: SimState, ref: string): ActorState | null {
  for (const actor of state.docActors) {
    if (actor.name === ref || actor.uid === ref) return actor;
  }
  for (const runtime of state.flowRuntimes) {
    for (const actor of runtime.active) {
      if (actor.name === ref || actor.uid === ref) return actor;
    }
  }
  return null;
}

function resolveTarget(
  state: SimState,
  ref: string,
): { pos: SimPose; vel: Vec2; heading: number } | null {
  if (ref.toLowerCase() === 'ego') {
    if (!state.ego.pose) return null;
    return { pos: state.ego.pose, vel: getEgoVelocity(state), heading: state.ego.heading };
  }
  const actor = getActorByNameOrUid(state, ref);
  if (!actor) return null;
  return {
    pos: actor.pose,
    vel: getActorVelocity(actor),
    heading: finiteNumber(actor.pose.h) ?? finiteNumber(actor.initialPose?.h) ?? 0,
  };
}

function resolveEntitySpeed(state: SimState, ref: string): number | null {
  if (ref.toLowerCase() === 'ego') return getEgoSpeed(state);
  const actor = getActorByNameOrUid(state, ref);
  if (!actor) return null;
  if (!actor.started || !actor.path || actor.atEnd) return 0;
  return Math.max(finiteNumber(actor.v) ?? 0, 0);
}

function ownerKinematics(owner: ActorState): TriggerKinematics {
  return {
    ownerPos: { x: owner.pose.x, y: owner.pose.y },
    ownerVel: getActorVelocity(owner),
    targetPos: null,
    targetVel: { x: 0, y: 0 },
    targetHeading: null,
  };
}

/**
 * Build per-triggering-entity kinematics. `triggeringEntityRefs` defaults to the
 * owning actor; refs resolve to `Ego` or another obstacle by name/uid. Unresolved
 * refs yield null (condition cannot hold for that entity).
 */
function eventTriggerKinematics(
  state: SimState,
  owner: ActorState,
  trigger: ScenarioTrigger,
): Array<TriggerKinematics | null> {
  const refs = effectiveTriggeringEntityRefs(trigger, owner.name || owner.uid);
  const target =
    trigger.kind === 'relativeDistance' && trigger.targetRef
      ? resolveTarget(state, trigger.targetRef)
      : null;
  const targetPos = target ? { x: target.pos.x, y: target.pos.y } : null;
  const targetVel = target ? target.vel : { x: 0, y: 0 };
  const targetHeading = target ? target.heading : null;
  return refs.map((ref) => {
    if (ref === owner.name || ref === owner.uid) {
      return { ...ownerKinematics(owner), targetPos, targetVel, targetHeading };
    }
    const subject = resolveTarget(state, ref);
    if (!subject) return null;
    return {
      ownerPos: { x: subject.pos.x, y: subject.pos.y },
      ownerVel: subject.vel,
      targetPos,
      targetVel,
      targetHeading,
    };
  });
}

/** Record edge/level satisfaction at the current simulation time. */
function recordEventCondition(
  state: SimState,
  owner: ActorState,
  ev: EventRuntime,
  trigger: ScenarioTrigger,
): void {
  if (ev.satisfiedAt !== null) return;
  const subjects = eventTriggerKinematics(state, owner, trigger);
  const level = evaluateTriggerLevel(trigger, subjects, state.time, SIM_DT, ev.prevLevel);
  const edge = conditionEdgeOf(trigger);
  let satisfied: boolean;
  if (edge === 'rising') {
    satisfied = level.risingTau !== null && level.risingTau <= SIM_EPS;
  } else if (edge === 'falling') {
    satisfied = level.fallingTau !== null && level.fallingTau <= SIM_EPS;
  } else if (edge === 'risingOrFalling') {
    satisfied =
      (level.risingTau !== null && level.risingTau <= SIM_EPS) ||
      (level.fallingTau !== null && level.fallingTau <= SIM_EPS);
  } else {
    satisfied = level.holdsNow;
  }
  if (satisfied) ev.satisfiedAt = state.time;
  ev.prevLevel = level.holdsNow;
}

// ─── Events / starts ─────────────────────────────────────────────────────────

function applyAction(
  state: SimState,
  actor: ActorState,
  action: ScenarioEventAction,
  _trigger: ScenarioTrigger | null,
): void {
  if (action.kind === 'speed') {
    applySpeedAction(actor, action, state.time, (ref) => resolveEntitySpeed(state, ref));
    return;
  }
  if (action.kind === 'laneChange') {
    const targetLane = finiteNumber(action.relativeTargetLane);
    if (targetLane === undefined) return;
    const dimension = action.dynamicsDimension || 'distance';
    const value = finiteNumber(action.dynamicsValue) ?? 0;
    const geometry =
      state.lanes && actor.basePathPoints
        ? planLaneChangeToMapLane(state.lanes, actor.basePathPoints, targetLane)
        : null;
    actor.laneChanges.push({
      eventUid: '',
      targetLane,
      dimension,
      value,
      startTime: state.time,
      startS: actor.s,
      geometry,
    });
  }
}

function fireDueEvents(state: SimState): boolean {
  let anyFired = false;
  let guard = 0;
  while (guard < 1000) {
    guard += 1;
    const due: Array<{ ev: EventRuntime; owner: ActorState }> = [];
    for (const actor of state.docActors) {
      for (const ev of actor.events) {
        if (ev.fired || ev.impossible) continue;
        const trigger = ev.event.trigger;
        if (!trigger) {
          ev.impossible = true;
          continue;
        }
        recordEventCondition(state, actor, ev, trigger);
        if (ev.satisfiedAt !== null) {
          const delay = triggerDelayOf(trigger);
          if (state.time >= ev.satisfiedAt + delay - SIM_EPS) due.push({ ev, owner: actor });
        }
      }
    }
    if (due.length === 0) break;
    for (const item of due) {
      if (item.ev.fired) continue;
      item.ev.fired = true;
      state.triggerTimes.set(item.ev.uid, state.time);
      const trigger = item.ev.event.trigger;
      for (const action of item.ev.actions) applyAction(state, item.owner, action, trigger);
      anyFired = true;
    }
    updateAllPoses(state);
  }
  return anyFired;
}

function activateDueStarts(state: SimState): boolean {
  let changed = false;
  const egoTraveled = getEgoTraveled(state);
  for (const actor of state.docActors) {
    if (!actor.pendingStart) continue;
    let shouldStart = false;
    if (
      actor.startTrigger === 'TIME' &&
      actor.startTime !== null &&
      state.time >= actor.startTime - SIM_EPS
    ) {
      shouldStart = true;
    } else if (
      actor.startTrigger === 'DISTANCE' &&
      actor.startValue !== null &&
      egoTraveled >= actor.startValue - SIM_EPS
    ) {
      shouldStart = true;
    }
    if (!shouldStart) continue;
    actor.pendingStart = false;
    actor.started = true;
    actor.s = 0;
    actor.sComp = 0;
    if (!actor.override) {
      if (actor.baseline === 'vertex' && actor.segSpeeds)
        actor.v = actor.segSpeeds[0] ?? actor.initialSpeed;
      else if (actor.baseline === 'idm') actor.v = actor.initialSpeed;
      else if (actor.baseline === 'cruise') actor.v = actor.desiredSpeed;
      else if (actor.baseline === 'constant') actor.v = actor.initialSpeed;
      else actor.v = 0;
    }
    actor.pose = actor.path ? samplePath(actor.path, 0) : { ...actor.staticPose };
    changed = true;
  }
  return changed;
}

// ─── Motion advance ──────────────────────────────────────────────────────────

const LEADER_LATERAL_CLEARANCE = 0.05;

interface LeaderCandidate {
  x: number;
  y: number;
  h: number;
  halfLength: number;
  halfWidth: number;
  vel: Vec2;
}

/**
 * Nearest obstacle whose oriented box laterally overlaps the follower's box
 * within the lane corridor. Using real box extents (instead of a fixed
 * `laneWidth * 0.75` band) keeps small roadside cones from blocking a lane the
 * ego can physically pass through.
 */
function pickLeader(
  self: { x: number; y: number; h: number; halfLength: number; halfWidth: number },
  candidates: readonly LeaderCandidate[],
): IdmLeader | null {
  const tx = Math.cos(self.h);
  const ty = Math.sin(self.h);
  const lx = -ty;
  const ly = tx;
  let best: IdmLeader | null = null;
  for (const candidate of candidates) {
    const rx = candidate.x - self.x;
    const ry = candidate.y - self.y;
    const longitudinal = rx * tx + ry * ty;
    if (longitudinal <= 0) continue;
    const lateral = Math.abs(rx * lx + ry * ly);
    const dh = candidate.h - self.h;
    const dc = Math.abs(Math.cos(dh));
    const ds = Math.abs(Math.sin(dh));
    const candidateLong = candidate.halfLength * dc + candidate.halfWidth * ds;
    const candidateLat = candidate.halfLength * ds + candidate.halfWidth * dc;
    if (lateral > self.halfWidth + candidateLat + LEADER_LATERAL_CLEARANCE) continue;
    const gap = longitudinal - self.halfLength - candidateLong;
    const leaderSpeed = candidate.vel.x * tx + candidate.vel.y * ty;
    if (best === null || gap < best.gap) best = { gap, speed: leaderSpeed };
  }
  return best;
}

function leaderCandidate(actor: ActorState): LeaderCandidate {
  return {
    x: actor.pose.x,
    y: actor.pose.y,
    h: finiteNumber(actor.pose.h) ?? 0,
    halfLength: actor.dimensions.length / 2,
    halfWidth: actor.dimensions.width / 2,
    vel: getActorVelocity(actor),
  };
}

const EGO_LEADER_LOOKAHEAD = 120;

/**
 * Nearest obstacle ahead along the ego's planned route. Projecting onto the
 * route (instead of the instantaneous heading corridor) lets the ego keep
 * driving when its route curves around an obstacle that is currently straight
 * ahead in heading terms.
 */
function pickLeaderAlongRoute(
  route: { points: WorldPoint[]; cumDist: number[]; length: number },
  egoS: number,
  candidates: readonly LeaderCandidate[],
): IdmLeader | null {
  const { points, cumDist, length } = route;
  if (points.length < 2) return null;
  const windowEnd = Math.min(length, egoS + EGO_LEADER_LOOKAHEAD);
  let startSegment = 0;
  while (startSegment < cumDist.length - 2 && cumDist[startSegment + 1]! <= egoS) {
    startSegment += 1;
  }
  let best: IdmLeader | null = null;
  for (const candidate of candidates) {
    let bestS = Infinity;
    let bestDistance = Infinity;
    let tangentX = 1;
    let tangentY = 0;
    for (let i = startSegment; i < points.length - 1; i += 1) {
      if (cumDist[i]! > windowEnd) break;
      const a = points[i]!;
      const b = points[i + 1]!;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const span2 = dx * dx + dy * dy;
      if (span2 <= 1e-12) continue;
      const t = clamp(((candidate.x - a.x) * dx + (candidate.y - a.y) * dy) / span2, 0, 1);
      const s = cumDist[i]! + t * (cumDist[i + 1]! - cumDist[i]!);
      if (s < egoS - SIM_EPS) continue;
      const px = a.x + dx * t;
      const py = a.y + dy * t;
      const distance = Math.hypot(px - candidate.x, py - candidate.y);
      if (distance < bestDistance - SIM_EPS) {
        bestDistance = distance;
        bestS = s;
        const span = Math.sqrt(span2);
        tangentX = dx / span;
        tangentY = dy / span;
      }
    }
    if (!(bestS < Infinity)) continue;
    const heading = Math.atan2(tangentY, tangentX);
    const dh = candidate.h - heading;
    const dc = Math.abs(Math.cos(dh));
    const ds = Math.abs(Math.sin(dh));
    const candidateLong = candidate.halfLength * dc + candidate.halfWidth * ds;
    const candidateLat = candidate.halfLength * ds + candidate.halfWidth * dc;
    if (bestDistance > EGO_HALF_WIDTH + candidateLat + LEADER_LATERAL_CLEARANCE) continue;
    const gap = bestS - egoS - EGO_HALF_LENGTH - candidateLong;
    const leaderSpeed = candidate.vel.x * tangentX + candidate.vel.y * tangentY;
    if (best === null || gap < best.gap) best = { gap, speed: leaderSpeed };
  }
  return best;
}

function computeEgoLeader(state: SimState): IdmLeader | null {
  const ego = state.ego;
  if (ego.mode !== 'idm' || !ego.route || !ego.pose) return null;
  const candidates: LeaderCandidate[] = [];
  for (const actor of state.docActors) candidates.push(leaderCandidate(actor));
  for (const runtime of state.flowRuntimes) {
    for (const actor of runtime.active) candidates.push(leaderCandidate(actor));
  }
  let best = pickLeaderAlongRoute(ego.route, ego.s, candidates);
  const remaining = ego.route.length - ego.s;
  if (remaining <= SIM_END_STOP_THRESHOLD) {
    const gap = Math.max(0, remaining);
    if (best === null || gap < best.gap) best = { gap, speed: 0 };
  }
  return best;
}

function computeActorLeader(state: SimState, actor: ActorState): IdmLeader | null {
  if (!actor.path || !actor.pose) return null;
  const candidates: LeaderCandidate[] = [];
  if (state.ego.pose) {
    candidates.push({
      x: state.ego.pose.x,
      y: state.ego.pose.y,
      h: state.ego.heading,
      halfLength: EGO_HALF_LENGTH,
      halfWidth: EGO_HALF_WIDTH,
      vel: getEgoVelocity(state),
    });
  }
  for (const other of state.docActors) {
    if (other === actor) continue;
    candidates.push(leaderCandidate(other));
  }
  for (const runtime of state.flowRuntimes) {
    for (const other of runtime.active) {
      if (other === actor) continue;
      candidates.push(leaderCandidate(other));
    }
  }
  return pickLeader(
    {
      x: actor.pose.x,
      y: actor.pose.y,
      h: finiteNumber(actor.pose.h) ?? 0,
      halfLength: actor.dimensions.length / 2,
      halfWidth: actor.dimensions.width / 2,
    },
    candidates,
  );
}

function egoAcceleration(state: SimState, consumeStart: boolean): number | null {
  const ego = state.ego;
  if (ego.mode !== 'idm' || !ego.route) return null;
  if (ego.startAccelPending !== null) {
    const accel = ego.startAccelPending;
    if (consumeStart) ego.startAccelPending = null;
    return accel;
  }
  return idmAcceleration(
    ego.v,
    ego.desiredSpeed,
    computeEgoLeader(state),
    ego.idmCfg ?? DEFAULT_EGO_IDM,
  );
}

function advanceActor(
  state: SimState,
  actor: ActorState,
  dt: number,
  idmAccel: number | undefined,
): void {
  if (!actor.started) {
    if (actor.override && (actor.override.kind === 'time' || actor.override.kind === 'rate')) {
      advanceSpeedOverride(actor, dt, false);
    }
    return;
  }
  if (!actor.path) return;
  if (actor.atEnd) {
    actor.v = 0;
    return;
  }
  let ds = 0;
  if (actor.override) {
    ds = advanceSpeedOverride(actor, dt, true);
  } else if (actor.baseline === 'vertex') {
    ds = advanceVertexBaseline(actor, dt);
  } else if (actor.baseline === 'idm') {
    const result = integrateSpeed(actor.v, idmAccel ?? 0, dt);
    ds = result.ds;
    actor.v = result.v;
  } else if (actor.baseline === 'cruise') {
    actor.v = Math.max(actor.desiredSpeed, 0);
    ds = actor.v * dt;
  } else if (actor.baseline === 'constant') {
    actor.v = Math.max(actor.initialSpeed, 0);
    ds = actor.v * dt;
  }
  if (ds > 0) {
    const next = kahanAdd(actor.s, actor.sComp, ds);
    if (next.sum >= actor.path.length - SIM_EPS) {
      actor.s = actor.path.length;
      actor.sComp = 0;
    } else {
      actor.s = next.sum;
      actor.sComp = next.comp;
    }
  }
  if (actor.s >= actor.path.length - SIM_EPS) {
    actor.s = actor.path.length;
    actor.atEnd = true;
    actor.v = 0;
    if (actor.override) {
      actor.override.kind = 'held';
      actor.override.target = 0;
      actor.override.startSpeed = 0;
    }
  }
}

function advanceEgo(state: SimState, dt: number, accel: number | null): void {
  const ego = state.ego;
  if (ego.mode !== 'idm' || !ego.route) return;
  const result = integrateSpeed(ego.v, accel ?? 0, dt);
  ego.v = result.v;
  if (result.ds > 0) {
    const next = kahanAdd(ego.s, ego.sComp, result.ds);
    if (next.sum >= ego.route.length - SIM_EPS) {
      ego.s = ego.route.length;
      ego.sComp = 0;
    } else {
      ego.s = next.sum;
      ego.sComp = next.comp;
    }
  }
  if (ego.s >= ego.route.length - SIM_EPS) {
    ego.s = ego.route.length;
    ego.sComp = 0;
    ego.v = 0;
  } else if (ego.route.length - ego.s <= SIM_END_STOP_THRESHOLD && ego.v <= 0.5) {
    ego.s = ego.route.length;
    ego.sComp = 0;
    ego.v = 0;
  }
}

function advanceAll(state: SimState, dt: number): void {
  const idmAccels = new Map<ActorState, number>();
  const egoAccel = egoAcceleration(state, true);
  for (const actor of state.docActors) {
    if (actor.started && actor.path && actor.baseline === 'idm' && !actor.override) {
      const leader = computeActorLeader(state, actor);
      idmAccels.set(
        actor,
        idmAcceleration(actor.v, actor.desiredSpeed, leader, actor.idmCfg ?? DEFAULT_NPC_IDM),
      );
    }
  }
  for (const runtime of state.flowRuntimes) {
    for (const actor of runtime.active) {
      if (actor.started && actor.path && actor.baseline === 'idm' && !actor.override) {
        const leader = computeActorLeader(state, actor);
        idmAccels.set(
          actor,
          idmAcceleration(actor.v, actor.desiredSpeed, leader, actor.idmCfg ?? DEFAULT_NPC_IDM),
        );
      }
    }
  }
  for (const actor of state.docActors) advanceActor(state, actor, dt, idmAccels.get(actor));
  for (const runtime of state.flowRuntimes) {
    for (const actor of runtime.active) advanceActor(state, actor, dt, idmAccels.get(actor));
  }
  advanceEgo(state, dt, egoAccel);
}

// ─── Boundaries / settle ─────────────────────────────────────────────────────

function findEarliestBoundary(state: SimState, horizon: number): number | null {
  let best: number | null = null;
  const consider = (t: number): void => {
    if (!Number.isFinite(t)) return;
    if (t <= state.time + SIM_EPS) return;
    if (t > horizon + SIM_EPS) return;
    if (best === null || t < best) best = t;
  };
  const dt = Math.max(horizon - state.time, 0);
  for (const actor of state.docActors) {
    for (const ev of actor.events) {
      if (ev.fired || ev.impossible) continue;
      const trigger = ev.event.trigger;
      if (!trigger) continue;
      if (ev.satisfiedAt !== null) {
        consider(ev.satisfiedAt + triggerDelayOf(trigger));
        continue;
      }
      const subjects = eventTriggerKinematics(state, actor, trigger);
      const level = evaluateTriggerLevel(trigger, subjects, state.time, dt, ev.prevLevel);
      const edge = conditionEdgeOf(trigger);
      let tau: number | null;
      if (edge === 'rising') {
        tau = level.risingTau;
      } else if (edge === 'falling') {
        tau = level.fallingTau;
      } else if (edge === 'risingOrFalling') {
        tau =
          level.risingTau === null
            ? level.fallingTau
            : level.fallingTau === null
              ? level.risingTau
              : Math.min(level.risingTau, level.fallingTau);
      } else {
        tau = level.firstTrueTau;
      }
      if (tau !== null) consider(state.time + tau);
    }
  }
  const egoTraveled = getEgoTraveled(state);
  const egoSpeed = getEgoSpeed(state);
  for (const actor of state.docActors) {
    if (!actor.pendingStart) continue;
    if (actor.startTrigger === 'TIME' && actor.startTime !== null) consider(actor.startTime);
    else if (actor.startTrigger === 'DISTANCE' && actor.startValue !== null && egoSpeed > SIM_EPS) {
      if (egoTraveled < actor.startValue - SIM_EPS) {
        consider(state.time + (actor.startValue - egoTraveled) / egoSpeed);
      }
    }
  }
  for (const runtime of state.flowRuntimes) {
    const plan = runtime.plan;
    if (plan.trigger.kind === 'time' && runtime.nextTimeTick !== null)
      consider(runtime.nextTimeTick);
    if (plan.trigger.kind === 'distance' && runtime.nextDistTick !== null && egoSpeed > SIM_EPS) {
      if (egoTraveled < runtime.nextDistTick - SIM_EPS) {
        consider(state.time + (runtime.nextDistTick - egoTraveled) / egoSpeed);
      }
    }
    for (const actor of runtime.active) {
      if (!actor.path || actor.atEnd || actor.v <= SIM_EPS) continue;
      const remaining = actor.path.length - actor.s;
      if (remaining > SIM_EPS) consider(state.time + remaining / actor.v);
    }
  }
  for (const actor of state.docActors) {
    if (!actor.started || !actor.path || actor.atEnd) continue;
    if (actor.override) {
      if (actor.v > SIM_EPS) {
        const remaining = actor.path.length - actor.s;
        if (remaining > SIM_EPS) consider(state.time + remaining / actor.v);
      }
      continue;
    }
    if (actor.baseline === 'vertex' && actor.segSpeeds) {
      const index = Math.min(
        segmentIndexAtDistance(actor.path.cumDist, actor.s),
        actor.segSpeeds.length - 1,
      );
      const speed = actor.segSpeeds[index] ?? 0;
      const segEnd = actor.path.cumDist[index + 1] ?? actor.path.length;
      if (speed > SIM_EPS && segEnd > actor.s + SIM_EPS) {
        consider(state.time + (segEnd - actor.s) / speed);
      }
    } else if (actor.v > SIM_EPS) {
      const remaining = actor.path.length - actor.s;
      if (remaining > SIM_EPS) consider(state.time + remaining / actor.v);
    }
  }
  if (state.ego.mode === 'idm' && state.ego.route && state.ego.v > SIM_EPS) {
    const remaining = state.ego.route.length - state.ego.s;
    if (remaining > SIM_EPS) consider(state.time + remaining / state.ego.v);
  }
  return best;
}

function actorWillMove(state: SimState, actor: ActorState): boolean {
  if (!actor.started || !actor.path || actor.atEnd) return false;
  if (actor.s >= actor.path.length - SIM_EPS) return false;
  if (actor.override) {
    const ov = actor.override;
    if (ov.kind === 'held') return ov.target > SIM_EPS;
    if (ov.kind === 'distance') return ov.target > actor.v + SIM_EPS || actor.v > SIM_EPS;
    return actor.v > SIM_EPS || Math.abs(ov.target - actor.v) > SIM_EPS;
  }
  if (actor.baseline === 'vertex') return actor.v > SIM_EPS;
  if (actor.baseline === 'constant' || actor.baseline === 'cruise') return actor.v > SIM_EPS;
  if (actor.baseline === 'idm') {
    if (actor.v > SIM_EPS) return true;
    const leader = computeActorLeader(state, actor);
    const accel = idmAcceleration(
      actor.v,
      actor.desiredSpeed,
      leader,
      actor.idmCfg ?? DEFAULT_NPC_IDM,
    );
    return accel > 1e-6;
  }
  return false;
}

function egoWillMove(state: SimState): boolean {
  const ego = state.ego;
  if (ego.mode === 'none' || !ego.pose) return false;
  if (ego.mode === 'uniform') {
    return ego.path !== null && ego.path.length > SIM_EPS && state.time < state.duration - SIM_EPS;
  }
  if (!ego.route) return false;
  if (ego.s >= ego.route.length - SIM_EPS) return false;
  if (ego.v > SIM_EPS) return true;
  const accel = egoAcceleration(state, false);
  return accel !== null && accel > 1e-6;
}

function anythingWillMove(state: SimState): boolean {
  if (egoWillMove(state)) return true;
  for (const actor of state.docActors) {
    if (actorWillMove(state, actor)) return true;
  }
  for (const runtime of state.flowRuntimes) {
    for (const actor of runtime.active) {
      if (actorWillMove(state, actor)) return true;
    }
  }
  return false;
}

function flowPlansSettled(state: SimState): boolean {
  for (const runtime of state.flowRuntimes) {
    if (runtime.active.length > 0) return false;
    const plan = runtime.plan;
    if (plan.trigger.kind === 'once') {
      if (!runtime.done) return false;
      continue;
    }
    if (plan.trigger.kind === 'time') {
      if (runtime.nextTimeTick !== null && runtime.nextTimeTick <= state.duration + SIM_EPS)
        return false;
      continue;
    }
    if (runtime.nextDistTick !== null) {
      if (egoCanMove(state)) return false;
      if (getEgoTraveled(state) >= runtime.nextDistTick - SIM_EPS) return false;
    }
  }
  return true;
}

function isSettled(state: SimState): boolean {
  if (state.flowRuntimes.length > 0 && !flowPlansSettled(state)) return false;
  for (const actor of state.docActors) {
    for (const lc of actor.laneChanges) {
      if (laneChangeProgress(lc, actor, state.time) < 1 - 1e-9) {
        const dimension = lc.dimension.toLowerCase();
        if (lc.value > 0 && dimension !== 'distance') return false;
      }
    }
  }
  for (const actor of state.docActors) {
    if (!actor.pendingStart) continue;
    if (actor.startTrigger === 'TIME' && actor.startTime !== null) {
      if (actor.startTime <= state.duration + SIM_EPS) return false;
    } else if (actor.startTrigger === 'DISTANCE' && egoWillMove(state)) {
      return false;
    }
  }
  for (const actor of state.docActors) {
    for (const ev of actor.events) {
      if (ev.fired || ev.impossible) continue;
      const trigger = ev.event.trigger;
      if (!trigger) continue;
      if (ev.satisfiedAt !== null) {
        if (ev.satisfiedAt + triggerDelayOf(trigger) <= state.duration + SIM_EPS) return false;
        continue;
      }
      if (trigger.kind === 'simulationTime') {
        if (
          trigger.rule === 'greaterOrEqual' &&
          Number.isFinite(trigger.value) &&
          trigger.value > state.time + SIM_EPS &&
          trigger.value <= state.duration + SIM_EPS
        ) {
          return false;
        }
        const edge = conditionEdgeOf(trigger);
        if (
          edge !== 'none' &&
          Number.isFinite(trigger.value) &&
          trigger.value > state.time + SIM_EPS &&
          trigger.value <= state.duration + SIM_EPS
        ) {
          if (trigger.rule === 'lessOrEqual' && edge !== 'rising') return false;
          if (trigger.rule === 'greaterOrEqual' && edge !== 'falling') return false;
        }
        continue;
      }
      if (anythingWillMove(state)) return false;
    }
  }
  return !anythingWillMove(state);
}

// ─── Traffic lights ──────────────────────────────────────────────────────────

function tlRadius(tl: { triggerValue?: number }): number {
  const value = finiteNumber(tl.triggerValue);
  return value !== undefined && value > 0 ? value : 0;
}

function resolveTrafficLightsAtCurrentTime(state: SimState): void {
  const egoPose = state.ego.pose;
  if (!egoPose) return;
  for (let i = 0; i < state.trafficLights.length; i += 1) {
    if (state.tlResolved[i]) continue;
    const tl = state.trafficLights[i]!;
    if (tl.triggerType !== 'DISTANCE') {
      state.tlStarts[i] = 0;
      state.tlResolved[i] = true;
      continue;
    }
    const radius = tlRadius(tl);
    const dist = Math.hypot(egoPose.x - tl.location.x, egoPose.y - tl.location.y);
    if (dist <= radius + SIM_EPS) {
      state.tlStarts[i] = state.time;
      state.tlResolved[i] = true;
    }
  }
}

function resolveTrafficLightCrossings(state: SimState, dt: number): void {
  if (!(dt > 0)) return;
  const egoPose = state.ego.pose;
  if (!egoPose) return;
  const egoVel = getEgoVelocity(state);
  for (let i = 0; i < state.trafficLights.length; i += 1) {
    if (state.tlResolved[i]) continue;
    const tl = state.trafficLights[i]!;
    if (tl.triggerType !== 'DISTANCE') {
      state.tlStarts[i] = 0;
      state.tlResolved[i] = true;
      continue;
    }
    const trigger: ScenarioTrigger = {
      kind: 'distance',
      rule: 'lessOrEqual',
      value: tlRadius(tl),
      position: tl.location,
    };
    const kin: TriggerKinematics = {
      ownerPos: { x: egoPose.x, y: egoPose.y },
      ownerVel: egoVel,
      targetPos: null,
      targetVel: { x: 0, y: 0 },
      targetHeading: null,
    };
    const result = evaluateEventTrigger(trigger, kin, state.time, dt);
    if (result.holdsNow) {
      state.tlStarts[i] = state.time;
      state.tlResolved[i] = true;
    } else if (result.crossingTime !== null) {
      state.tlStarts[i] = result.crossingTime;
      state.tlResolved[i] = true;
    }
  }
}

// ─── Keyframes ───────────────────────────────────────────────────────────────

function docEntry(actor: ActorState): SimActorPose {
  const h = finiteNumber(actor.pose.h);
  return h === undefined
    ? { uid: actor.uid, x: actor.pose.x, y: actor.pose.y }
    : { uid: actor.uid, x: actor.pose.x, y: actor.pose.y, h };
}

function virtualEntry(actor: ActorState): SimActorPose {
  const h = finiteNumber(actor.pose.h);
  const entry: SimActorPose = {
    uid: actor.uid,
    virtual: true,
    kind: actor.kind,
    name: actor.name,
    dimensions: { ...actor.dimensions },
    x: actor.pose.x,
    y: actor.pose.y,
  };
  if (h !== undefined) entry.h = h;
  return entry;
}

function clonePose(pose: SimPose | null): SimPose | null {
  if (!pose) return null;
  const h = finiteNumber(pose.h);
  return h === undefined ? { x: pose.x, y: pose.y } : { x: pose.x, y: pose.y, h };
}

function recordKeyframe(state: SimState, despawned: ActorState[]): void {
  const entries: SimActorPose[] = [];
  for (const actor of state.docActors) entries.push(docEntry(actor));
  const virtuals: ActorState[] = [];
  for (const runtime of state.flowRuntimes) {
    for (const actor of runtime.active) virtuals.push(actor);
  }
  for (const actor of despawned) virtuals.push(actor);
  virtuals.sort((a, b) => a.order - b.order);
  for (const actor of virtuals) entries.push(virtualEntry(actor));
  const keyframe: SimKeyframe = {
    t: state.time,
    obstacles: entries,
    ego: clonePose(state.ego.pose),
  };
  const last = state.trace.keyframes[state.trace.keyframes.length - 1];
  if (last && Math.abs(last.t - state.time) <= 1e-12) {
    state.trace.keyframes[state.trace.keyframes.length - 1] = keyframe;
  } else {
    state.trace.keyframes.push(keyframe);
  }
}
