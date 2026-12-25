import type {
  ScenarioDoc,
  ScenarioObstacle,
  ScenarioTrafficLight,
  TrajectoryVertex,
  WorldPoint,
} from '@/types/scenario';
import type {
  EgoPose,
  ObstaclePose,
  PosedScenario,
  SimulationContext,
  TrafficLightPose,
  WorldsimConfigs,
} from './simulation/types';
import { configsForDoc, getScenarioTriggerTimes, resolveSimulation } from './simulation/engine';
import { sampleSimulationTrace } from './simulation/engineSample';
import {
  evaluatePerception,
  perceptionOverlayFromState,
  trafficLightDetected,
} from './simulation/perception';

export type {
  EgoPose,
  ObstaclePose,
  PosedScenario,
  SimulationContext,
  TrafficLightPose,
} from './simulation/types';

/**
 * 场景时间采样器（纯函数，无副作用，便于单测）。
 *
 * 给定一份场景文档与仿真时刻 `t`（秒），算出每个动态实体在该时刻的姿态。
 * 简单场景走解析快路径（classic speed / OS 顶点 v、initialSpeed、simulationTime 瞬变、
 * 匀速 ego、红绿灯循环）；需要动态语义时走固定步长仿真引擎
 * （distance/relativeDistance 触发、speedAction time/distance/rate 渐变、
 * relativeTargetSpeed、laneChange、ego IDM 车道跟随、intelligentObstacle NPC、
 * dynamicTrafficFlow 车流），并在两种路径上统一叠加 realisticPerception / detectDistance 预览。
 *
 * 设计为「派生姿态」而非「改 doc」：返回轻量 PosedScenario，渲染层据此打补丁，
 * 绝不污染 ScenarioDoc.raw 的 round-trip 保真度。
 */

/** 默认仿真时长（秒），当 meta.simulatorTime 缺省时兜底。 */
export const DEFAULT_SIM_DURATION = 30;

/** 时长上限保护（秒）：openscenario 最终速度为 0 / 恒 0 时走不完全程的 totalTime 兜底。 */
const MAX_INTEGRATION_T = 3600;

const durationCache = new WeakMap<ScenarioDoc, number>();

/**
 * 场景仿真总时长（秒）。优先 meta.simulatorTime；否则取所有实体运动结束时刻的最大值；
 * 仍无则 DEFAULT_SIM_DURATION。
 */
export function scenarioDuration(doc: ScenarioDoc): number {
  const cached = durationCache.get(doc);
  if (cached !== undefined) return cached;

  const duration = computeScenarioDuration(doc);
  durationCache.set(doc, duration);
  return duration;
}

function computeScenarioDuration(doc: ScenarioDoc): number {
  if (typeof doc.meta.simulatorTime === 'number' && doc.meta.simulatorTime > 0) {
    return doc.meta.simulatorTime;
  }
  let max = 0;
  for (const ob of doc.obstacles) {
    const prof = obstacleProfile(ob, doc);
    if (prof) max = Math.max(max, prof.startTime + prof.totalTime);
  }
  for (const tl of doc.trafficLights) {
    const cycle = trafficLightCycle(tl);
    if (cycle > 0) max = Math.max(max, cycle);
  }
  return max > 0 ? Math.ceil(max) : DEFAULT_SIM_DURATION;
}

/** 在时刻 t 采样整份场景。 */
export function sampleScenarioAt(
  doc: ScenarioDoc,
  t: number,
  ctx?: SimulationContext,
): PosedScenario {
  const configs = configsForDoc(doc);
  const resolution = resolveSimulation(doc, ctx, scenarioDuration(doc));
  if (resolution.mode === 'sim') {
    const trace = resolution.trace;
    const sampled = sampleSimulationTrace(trace, t);
    const obstacles: ObstaclePose[] = sampled.obstacles.map((actor) => {
      const position =
        actor.h === undefined ? { x: actor.x, y: actor.y } : { x: actor.x, y: actor.y, h: actor.h };
      if (actor.virtual) {
        const pose: ObstaclePose = { uid: actor.uid, position, virtual: true };
        if (actor.kind !== undefined) pose.kind = actor.kind;
        if (actor.name !== undefined) pose.name = actor.name;
        if (actor.dimensions !== undefined) pose.dimensions = actor.dimensions;
        return pose;
      }
      return { uid: actor.uid, position };
    });
    const trafficLights = doc.trafficLights.map((tl, i) =>
      sampleTrafficLightWithStart(tl, trace.trafficLightStarts[i] ?? Infinity, t),
    );
    const ego = sampled.ego ? { position: egoPosition(sampled.ego) } : null;
    return finalizePosedScenario(doc, configs, obstacles, trafficLights, ego, t);
  }
  const obstacles = doc.obstacles.map((ob) => sampleObstacle(ob, t, doc));
  const trafficLights = doc.trafficLights.map((tl) => sampleTrafficLight(doc, tl, t));
  const ego = sampleEgo(doc, t);
  return finalizePosedScenario(doc, configs, obstacles, trafficLights, ego, t);
}

/** 各事件（key = event.uid）的精确触发时刻；永不触发的事件不出现。 */
export function getScenarioEventTriggerTimes(
  doc: ScenarioDoc,
  ctx?: SimulationContext,
): Map<string, number> {
  return getScenarioTriggerTimes(doc, ctx, scenarioDuration(doc));
}

export interface ObstacleMotionWindow {
  start: number;
  end: number;
}

/** Whether an obstacle has any speed source that can actually move it. */
function hasPositiveMotion(ob: ScenarioObstacle): boolean {
  if (Number.isFinite(ob.initialSpeed) && ob.initialSpeed > 0) return true;
  if (
    ob.trajectory.some(
      (v) => (typeof v.speed === 'number' && v.speed > 0) || (typeof v.v === 'number' && v.v > 0),
    )
  ) {
    return true;
  }
  return ob.events.some(
    (ev) =>
      ev.action.kind === 'speed' &&
      (ev.action.relativeTargetSpeed
        ? ev.action.relativeTargetSpeed.value > 0
        : ev.action.targetSpeed > 0),
  );
}

function analyticMotionWindow(
  ob: ScenarioObstacle,
  doc: ScenarioDoc,
  duration: number,
): ObstacleMotionWindow | null {
  if (!ob.moving || ob.trajectory.length < 2 || !hasPositiveMotion(ob)) return null;
  const profile = obstacleProfile(ob, doc);
  if (!profile) return null;

  let start: number;
  let end: number;
  if (profile.cumTime) {
    // classic speed / OS vertex v: fixed per-segment timing.
    start = profile.startTime;
    end = profile.startTime + profile.totalTime;
  } else if (profile.segStarts && profile.segSpeeds) {
    // OS initialSpeed + simulationTime speed steps: first/last positive segment.
    let firstStart: number | null = null;
    let lastEnd: number | null = null;
    for (let i = 0; i < profile.segSpeeds.length; i += 1) {
      if (profile.segSpeeds[i]! <= 0) continue;
      const segStart = profile.segStarts[i]!;
      if (firstStart === null) firstStart = segStart;
      const nextStart = profile.segStarts[i + 1];
      lastEnd = nextStart !== undefined ? nextStart : profile.totalTime;
    }
    if (firstStart === null || lastEnd === null) return null;
    start = profile.startTime + Math.max(0, firstStart);
    end = profile.startTime + lastEnd;
    if (profile.totalTime < MAX_INTEGRATION_T - 1)
      end = Math.min(end, profile.startTime + profile.totalTime);
  } else {
    return null;
  }

  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  start = Math.max(0, start);
  end = Math.min(duration, end);
  return end > start + 1e-3 ? { start, end } : null;
}

/**
 * 动态障碍物真正在动的区间（秒，绝对仿真时刻）：起点=开始移动，终点=停下/到达轨迹终点。
 * 静态障碍物（!moving 或无有效运动）不返回条目；供时间轴只展示运动中的动态障碍物。
 */
export function getScenarioObstacleMotionWindows(
  doc: ScenarioDoc,
  ctx?: SimulationContext,
): Map<string, ObstacleMotionWindow> {
  const duration = scenarioDuration(doc);
  const resolution = resolveSimulation(doc, ctx, duration);
  const out = new Map<string, ObstacleMotionWindow>();

  if (resolution.mode === 'sim') {
    const docUids = new Set(doc.obstacles.map((ob) => ob.uid));
    const prev = new Map<string, { x: number; y: number; t: number }>();
    for (const frame of resolution.trace.keyframes) {
      for (const pose of frame.obstacles) {
        if (!docUids.has(pose.uid)) continue;
        const last = prev.get(pose.uid);
        if (last && Math.hypot(pose.x - last.x, pose.y - last.y) > 1e-4) {
          const win = out.get(pose.uid);
          if (win) win.end = frame.t;
          else out.set(pose.uid, { start: last.t, end: frame.t });
        }
        prev.set(pose.uid, { x: pose.x, y: pose.y, t: frame.t });
      }
    }
    for (const [uid, win] of out) {
      win.start = Math.max(0, win.start);
      win.end = Math.min(duration, win.end);
      if (win.end <= win.start + 1e-3) out.delete(uid);
    }
    return out;
  }

  for (const ob of doc.obstacles) {
    const win = analyticMotionWindow(ob, doc, duration);
    if (win) out.set(ob.uid, win);
  }
  return out;
}

function egoPosition(pose: { x: number; y: number; h?: number }): WorldPoint {
  return pose.h === undefined ? { x: pose.x, y: pose.y } : { x: pose.x, y: pose.y, h: pose.h };
}

function finalizePosedScenario(
  doc: ScenarioDoc,
  configs: WorldsimConfigs,
  obstacles: ObstaclePose[],
  trafficLights: TrafficLightPose[],
  ego: EgoPose | null,
  t: number,
): PosedScenario {
  const docNames = new Map(doc.obstacles.map((ob) => [ob.uid, ob.name]));
  const actors = obstacles.map((pose) => ({
    uid: pose.uid,
    position: pose.position,
    name: pose.name ?? docNames.get(pose.uid) ?? pose.uid,
  }));
  const egoPos = ego?.position ?? null;
  const egoHeading = egoPos?.h ?? 0;
  const state = evaluatePerception(egoPos, egoHeading, actors, t, configs.realisticPerception);
  let perception: PosedScenario['perception'];
  if (state.enabled) {
    for (const pose of obstacles) {
      const actorState = state.actors.get(pose.uid);
      if (!actorState) continue;
      if (!actorState.detected) pose.detected = false;
      if (actorState.perceptionId !== null) pose.perceptionId = actorState.perceptionId;
    }
    perception = perceptionOverlayFromState(egoPos, egoHeading, state);
  }
  const detectDistance = configs.detectDistance;
  if (
    egoPos &&
    typeof detectDistance === 'number' &&
    Number.isFinite(detectDistance) &&
    detectDistance > 0
  ) {
    for (let i = 0; i < trafficLights.length; i += 1) {
      const tl = doc.trafficLights[i];
      if (!tl) continue;
      if (!trafficLightDetected(egoPos, tl.location, detectDistance)) {
        trafficLights[i]!.detected = false;
      }
    }
  }
  const posed: PosedScenario = { obstacles, trafficLights, ego };
  if (perception !== undefined) posed.perception = perception;
  return posed;
}

// ─── 障碍物运动 ──────────────────────────────────────────────────────────────

/**
 * 障碍物的「时间→弧长」剖面：把 trajectory 折线参数化为按时间推进。
 *
 * classic 模式用 cumTime[i] / cumDist[i] 段线性反查；
 * openscenario 模式按速度事件切成恒定速度时间段，预计算每段起点的累计弧长，
 * 采样时二分定位所在段 + 段内线性外推，不再逐帧数值积分。
 */
interface MotionProfile {
  startTime: number; // 何时开始动（秒，相对仿真起点）
  totalTime: number; // 走完全程耗时（秒）
  cumDist: number[];
  vertices: TrajectoryVertex[];
  /** classic 模式（顶点带 speed）：到达第 i 个顶点的时刻。 */
  cumTime: number[] | null;
  /** openscenario 模式：恒定速度段的起点时刻（升序，首项 0）。 */
  segStarts: number[] | null;
  /** openscenario 模式：各恒定速度段的速度（m/s）。 */
  segSpeeds: number[] | null;
  /** openscenario 模式：各速度段起点处的累计弧长。 */
  segStartDist: number[] | null;
}

const profileCache = new WeakMap<ScenarioObstacle, MotionProfile | null>();

/** 两点世界距离（米）。 */
function dist(a: TrajectoryVertex, b: TrajectoryVertex): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** 障碍物触发起始时刻（秒）。TIME 直接取秒数；DISTANCE 按主车沿路径走完该距离的时刻换算。 */
export function obstacleStartTime(ob: ScenarioObstacle, doc: ScenarioDoc): number {
  if (ob.triggerType === 'TIME' && typeof ob.triggerValue === 'number') {
    return Math.max(0, ob.triggerValue);
  }
  if (ob.triggerType === 'DISTANCE' && typeof ob.triggerValue === 'number') {
    const prof = egoProfile(doc);
    const total = prof?.cumDist[prof.cumDist.length - 1] ?? 0;
    if (total > 1e-9) {
      const duration =
        typeof doc.meta.simulatorTime === 'number' && doc.meta.simulatorTime > 0
          ? doc.meta.simulatorTime
          : DEFAULT_SIM_DURATION;
      return Math.max(0, Math.min(ob.triggerValue / total, 1)) * duration;
    }
  }
  return 0;
}

/**
 * 构造障碍物运动剖面（按 obstacle 身份缓存）。静态物 / 单点轨迹返回 null（不参与动画，保持初始位置）。
 *
 * classic：顶点逐点带 speed → 逐段按两端平均速度求段时长，用 cumTime 段线性反查。
 * openscenario：顶点无 speed，用 initialSpeed + speedAction 事件（simulationTime 触发）
 *   构造**随时间**变化的速度剖面；构造时一次性积分出累积距离表，采样时查表。
 */
function obstacleProfile(ob: ScenarioObstacle, doc: ScenarioDoc): MotionProfile | null {
  const cached = profileCache.get(ob);
  if (cached !== undefined) return cached;

  const profile = buildObstacleProfile(ob, doc);
  profileCache.set(ob, profile);
  return profile;
}

function buildObstacleProfile(ob: ScenarioObstacle, doc: ScenarioDoc): MotionProfile | null {
  if (!ob.moving || ob.trajectory.length < 2) return null;

  const verts = ob.trajectory;
  const cumDist = [0];
  for (let i = 1; i < verts.length; i++) {
    cumDist.push(cumDist[i - 1]! + dist(verts[i - 1]!, verts[i]!));
  }
  const total = cumDist[cumDist.length - 1]!;
  if (total <= 1e-9) return null;

  const startTime = obstacleStartTime(ob, doc);
  // 任一顶点带 speed → classic 逐点速度模式。
  const classic = verts.some((v) => typeof v.speed === 'number' && Number.isFinite(v.speed));

  if (classic) {
    const cumTime = [0];
    for (let i = 1; i < verts.length; i++) {
      const segLen = cumDist[i]! - cumDist[i - 1]!;
      const v = segmentClassicSpeed(verts[i - 1]!, verts[i]!) ?? Math.max(ob.initialSpeed, 0.1);
      cumTime.push(cumTime[i - 1]! + segLen / Math.max(v, 0.1));
    }
    return {
      startTime,
      totalTime: cumTime[cumTime.length - 1]!,
      cumDist,
      vertices: verts,
      cumTime,
      segStarts: null,
      segSpeeds: null,
      segStartDist: null,
    };
  }

  // openscenario worldPosition.v 逐点速度（缺失值用初速/前值回填，段速度取两端均值）。
  if (verts.some((v) => typeof v.v === 'number' && Number.isFinite(v.v))) {
    const base = Number.isFinite(ob.initialSpeed) ? ob.initialSpeed : 0;
    const vertexSpeeds: number[] = [];
    let previous = base;
    for (let i = 0; i < verts.length; i++) {
      const value = verts[i]!.v;
      if (typeof value === 'number' && Number.isFinite(value)) {
        previous = value;
        vertexSpeeds.push(value);
      } else if (i === 0) {
        vertexSpeeds.push(base);
        previous = base;
      } else {
        vertexSpeeds.push(previous);
      }
    }
    const cumTime = [0];
    for (let i = 1; i < verts.length; i++) {
      const segLen = cumDist[i]! - cumDist[i - 1]!;
      const speed = Math.max((vertexSpeeds[i - 1]! + vertexSpeeds[i]!) / 2, 0.1);
      cumTime.push(cumTime[i - 1]! + segLen / speed);
    }
    return {
      startTime,
      totalTime: cumTime[cumTime.length - 1]!,
      cumDist,
      vertices: verts,
      cumTime,
      segStarts: null,
      segSpeeds: null,
      segStartDist: null,
    };
  }

  return buildOpenScenarioProfile(
    verts,
    cumDist,
    total,
    startTime,
    makeSpeedProfile(ob, startTime),
  );
}

function buildOpenScenarioProfile(
  vertices: TrajectoryVertex[],
  cumDist: number[],
  total: number,
  startTime: number,
  speed: SpeedProfile,
): MotionProfile {
  // 全程速度恒 0：位置不变，时长取时长上限兜底值。
  if (speed.maxSpeed <= 0) {
    return {
      startTime,
      totalTime: MAX_INTEGRATION_T,
      cumDist,
      vertices,
      cumTime: null,
      segStarts: null,
      segSpeeds: null,
      segStartDist: null,
    };
  }

  const segStarts: number[] = [];
  const segSpeeds: number[] = [];
  const segStartDist: number[] = [];
  let distance = 0;
  let totalTime = MAX_INTEGRATION_T;

  for (let i = 0; i < speed.segments.length; i++) {
    const seg = speed.segments[i]!;
    segStarts.push(seg.start);
    segSpeeds.push(seg.speed);
    segStartDist.push(distance);

    if (seg.speed <= 0) continue;
    const next = speed.segments[i + 1];
    if (next) {
      const segDist = (next.start - seg.start) * seg.speed;
      if (distance + segDist >= total) {
        totalTime = seg.start + (total - distance) / seg.speed;
        break;
      }
      distance += segDist;
    } else {
      totalTime = seg.start + (total - distance) / seg.speed;
      break;
    }
  }

  return {
    startTime,
    totalTime,
    cumDist,
    vertices,
    cumTime: null,
    segStarts,
    segSpeeds,
    segStartDist,
  };
}

/** classic 段速度：两端 speed 均值（都缺则 null，交给 openscenario 剖面）。 */
function segmentClassicSpeed(a: TrajectoryVertex, b: TrajectoryVertex): number | null {
  const sa = a.speed;
  const sb = b.speed;
  if (typeof sa === 'number' && typeof sb === 'number') return Math.max((sa + sb) / 2, 0.1);
  if (typeof sa === 'number') return Math.max(sa, 0.1);
  if (typeof sb === 'number') return Math.max(sb, 0.1);
  return null;
}

interface SpeedSegment {
  start: number;
  speed: number;
}

interface SpeedProfile {
  /** 恒定速度时间段（首段 start=0，start 升序；末段延伸到 totalTime）。 */
  segments: SpeedSegment[];
  maxSpeed: number;
}

/**
 * openscenario 速度剖面：初速 + speedAction 事件（simulationTime 触发）的阶梯函数，
 * 归并成有序的恒定速度段（localTime 相对运动开始，秒）。
 * dynamics 的渐变这里简化为「到触发时刻即切到目标速度」（阶梯），位置精度足够动画用。
 */
function makeSpeedProfile(ob: ScenarioObstacle, startTime: number): SpeedProfile {
  const base = Math.max(ob.initialSpeed, 0);
  const steps: Array<{ at: number; speed: number }> = [];
  for (const ev of ob.events) {
    if (ev.action.kind !== 'speed') continue;
    if (ev.trigger?.kind !== 'simulationTime') continue;
    // 事件触发用绝对仿真时刻；剖面是相对运动开始，减去 startTime。
    steps.push({ at: ev.trigger.value - startTime, speed: Math.max(ev.action.targetSpeed, 0) });
  }
  steps.sort((a, b) => a.at - b.at);

  // <=0 的事件在运动开始即生效；同刻事件后者覆盖前者。
  let initialSpeed = base;
  const changes: SpeedSegment[] = [];
  for (const s of steps) {
    if (s.at <= 0) {
      initialSpeed = s.speed;
      continue;
    }
    const last = changes[changes.length - 1];
    if (last && last.start === s.at) last.speed = s.speed;
    else changes.push({ start: s.at, speed: s.speed });
  }

  const segments: SpeedSegment[] = [{ start: 0, speed: initialSpeed }];
  let maxSpeed = initialSpeed;
  for (const c of changes) {
    const prev = segments[segments.length - 1]!;
    if (c.speed === prev.speed) continue;
    segments.push(c);
    if (c.speed > maxSpeed) maxSpeed = c.speed;
  }
  return { segments, maxSpeed };
}

/** 首个满足 arr[i] >= threshold 的索引（从 lo 开始）；不存在返回 -1。 */
function lowerBound(arr: ArrayLike<number>, threshold: number, lo = 1): number {
  let left = lo;
  let right = arr.length - 1;
  let result = -1;
  while (left <= right) {
    const mid = (left + right) >> 1;
    if (arr[mid]! >= threshold) {
      result = mid;
      right = mid - 1;
    } else {
      left = mid + 1;
    }
  }
  return result;
}

/** 最后一个 start <= t 的段索引（starts 升序且首项 0）。 */
function segmentIndexAt(starts: number[], t: number): number {
  let lo = 0;
  let hi = starts.length - 1;
  let idx = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (starts[mid]! <= t) {
      idx = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return idx;
}

/** 沿剖面在 localDist 处插值出世界点（含段方向朝向 h）。 */
function pointAtDistance(prof: MotionProfile, localDist: number): WorldPoint {
  const { cumDist, vertices } = prof;
  const total = cumDist[cumDist.length - 1]!;
  const d = Math.min(Math.max(localDist, 0), total);
  const i = lowerBound(cumDist, d - 1e-9, 1);
  if (i !== -1) {
    const segLen = cumDist[i]! - cumDist[i - 1]!;
    const frac = segLen > 1e-9 ? (d - cumDist[i - 1]!) / segLen : 0;
    const a = vertices[i - 1]!;
    const b = vertices[i]!;
    return {
      x: a.x + (b.x - a.x) * frac,
      y: a.y + (b.y - a.y) * frac,
      h: Math.atan2(b.y - a.y, b.x - a.x),
    };
  }
  const last = vertices[vertices.length - 1]!;
  const prev = vertices[vertices.length - 2] ?? last;
  return { x: last.x, y: last.y, h: Math.atan2(last.y - prev.y, last.x - prev.x) };
}

/** localTime（相对运动开始）→ 已行驶弧长。 */
function distanceAtTime(prof: MotionProfile, localTime: number): number {
  const total = prof.cumDist[prof.cumDist.length - 1]!;
  if (localTime <= 0) return 0;
  if (localTime >= prof.totalTime) return total;

  if (prof.cumTime) {
    // classic：按 cumTime 段线性插值，二分定位所在段。
    const { cumTime, cumDist } = prof;
    const i = lowerBound(cumTime, localTime, 1);
    if (i === -1) return total;
    const segDt = cumTime[i]! - cumTime[i - 1]!;
    const frac = segDt > 1e-9 ? (localTime - cumTime[i - 1]!) / segDt : 0;
    return cumDist[i - 1]! + (cumDist[i]! - cumDist[i - 1]!) * frac;
  }

  // openscenario：二分定位于恒定速度段，段内按起点的累计弧长 + speed * elapsed 精确求值。
  if (!prof.segStarts || !prof.segSpeeds || !prof.segStartDist) return 0;
  const idx = segmentIndexAt(prof.segStarts, localTime);
  const start = prof.segStarts[idx]!;
  const d = prof.segStartDist[idx]! + (localTime - start) * prof.segSpeeds[idx]!;
  return Math.min(Math.max(d, 0), total);
}

function sampleObstacle(ob: ScenarioObstacle, t: number, doc: ScenarioDoc): ObstaclePose {
  const prof = obstacleProfile(ob, doc);
  if (!prof) return { uid: ob.uid, position: ob.position };
  const localTime = t - prof.startTime;
  if (localTime <= 0) {
    // 未触发：停在轨迹起点（保留初始朝向；缺失时回落到首顶点 heading）。
    const first = prof.vertices[0]!;
    const h = ob.position.h ?? first.h;
    return {
      uid: ob.uid,
      position: h === undefined ? { x: first.x, y: first.y } : { x: first.x, y: first.y, h },
    };
  }
  const d = distanceAtTime(prof, localTime);
  return { uid: ob.uid, position: pointAtDistance(prof, d) };
}

// ─── 红绿灯配时 ──────────────────────────────────────────────────────────────

/** 一个完整配时周期时长（秒）。stateGroup 为空或无 keepTime 时返回 0（视作静态）。 */
function trafficLightCycle(tl: ScenarioTrafficLight): number {
  let sum = 0;
  for (const st of tl.stateGroup) {
    if (typeof st.keepTime === 'number' && st.keepTime > 0) sum += st.keepTime;
  }
  return sum;
}

const trafficLightStartCache = new WeakMap<ScenarioDoc, WeakMap<ScenarioTrafficLight, number>>();

/**
 * ego 沿 start→waypoints→end 在 scenarioDuration 内匀速推进时，首次进入
 * 以 target 为圆心、radius 为半径的圆的时刻（秒）；全程未进入返回 Infinity。
 */
function earliestEgoWithinRange(doc: ScenarioDoc, target: WorldPoint, radius: number): number {
  const prof = egoProfile(doc);
  if (!prof || prof.points.length === 0) return Infinity;

  const points = prof.points;
  const cum = prof.cumDist;
  const total = cum[cum.length - 1]!;
  const r2 = radius * radius;
  const first = points[0]!;
  const firstDistSq = (first.x - target.x) ** 2 + (first.y - target.y) ** 2;
  if (total <= 1e-9) return firstDistSq <= r2 ? 0 : Infinity;
  if (firstDistSq <= r2) return 0;

  const duration = scenarioDuration(doc);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const fx = a.x - target.x;
    const fy = a.y - target.y;
    const A = dx * dx + dy * dy;
    if (A > 1e-18) {
      const B = 2 * (fx * dx + fy * dy);
      const C = fx * fx + fy * fy - r2;
      const disc = B * B - 4 * A * C;
      if (disc >= 0) {
        const root = Math.sqrt(disc);
        const u1 = (-B - root) / (2 * A);
        const u2 = (-B + root) / (2 * A);
        if (u2 >= 0 && u1 <= 1) {
          const u = Math.min(Math.max(u1, 0), 1);
          const segStart = cum[i - 1]!;
          const segEnd = cum[i]!;
          const segFracStart = segStart / total;
          const segFracEnd = segEnd / total;
          return (segFracStart + (segFracEnd - segFracStart) * u) * duration;
        }
      }
    } else if (fx * fx + fy * fy <= r2) {
      return (cum[i - 1]! / total) * duration;
    }
  }
  return Infinity;
}

function computeTrafficLightStartTime(doc: ScenarioDoc, tl: ScenarioTrafficLight): number {
  if (tl.triggerType === 'TIME' && typeof tl.triggerValue === 'number') {
    return Math.max(0, tl.triggerValue);
  }
  if (tl.triggerType === 'DISTANCE') {
    const radius = typeof tl.triggerValue === 'number' && tl.triggerValue > 0 ? tl.triggerValue : 0;
    return earliestEgoWithinRange(doc, tl.location, radius);
  }
  return 0;
}

/**
 * 红绿灯触发起始时刻（秒）。
 *   - TIME：取触发秒数（负值归零）；
 *   - DISTANCE：主车沿 start→waypoints→end 首次进入灯位置 triggerValue 米范围内的时刻，
 *     全程未进入返回 Infinity（保持初始色）；
 *   - 其它：0。
 */
export function trafficLightStartTime(
  doc: ScenarioDoc,
  tl: ScenarioTrafficLight,
  ctx?: SimulationContext,
): number {
  if (ctx) {
    const resolution = resolveSimulation(doc, ctx, scenarioDuration(doc));
    if (resolution.mode === 'sim') {
      const index = doc.trafficLights.indexOf(tl);
      if (index >= 0) return resolution.trace.trafficLightStarts[index] ?? Infinity;
    }
  }
  const byTl = trafficLightStartCache.get(doc);
  const cached = byTl?.get(tl);
  if (cached !== undefined) return cached;

  const value = computeTrafficLightStartTime(doc, tl);
  if (byTl) {
    byTl.set(tl, value);
  } else {
    const map = new WeakMap<ScenarioTrafficLight, number>();
    map.set(tl, value);
    trafficLightStartCache.set(doc, map);
  }
  return value;
}

function sampleTrafficLight(
  doc: ScenarioDoc,
  tl: ScenarioTrafficLight,
  t: number,
): TrafficLightPose {
  return sampleTrafficLightWithStart(tl, trafficLightStartTime(doc, tl), t);
}

function sampleTrafficLightWithStart(
  tl: ScenarioTrafficLight,
  start: number,
  t: number,
): TrafficLightPose {
  const cycle = trafficLightCycle(tl);
  // 无配时方案：恒为初始色。
  if (cycle <= 0 || tl.stateGroup.length === 0) {
    return { uid: tl.uid, color: tl.initialColor, blink: tl.initialBlink ?? false };
  }
  if (t < start) {
    return { uid: tl.uid, color: tl.initialColor, blink: tl.initialBlink ?? false };
  }
  // 在周期内定位当前态（循环播放）。
  let local = (t - start) % cycle;
  for (const st of tl.stateGroup) {
    const keep = typeof st.keepTime === 'number' && st.keepTime > 0 ? st.keepTime : 0;
    if (keep <= 0) continue;
    if (local < keep) return { uid: tl.uid, color: st.color, blink: st.blink ?? false };
    local -= keep;
  }
  // 浮点兜底：落回最后一个有效态。
  const last = tl.stateGroup[tl.stateGroup.length - 1]!;
  return { uid: tl.uid, color: last.color, blink: last.blink ?? false };
}

// ─── ego 运动 ────────────────────────────────────────────────────────────────

interface EgoProfile {
  points: WorldPoint[];
  cumDist: number[];
}

const egoProfileCache = new WeakMap<ScenarioDoc, EgoProfile | null>();

function egoProfile(doc: ScenarioDoc): EgoProfile | null {
  const cached = egoProfileCache.get(doc);
  if (cached !== undefined) return cached;
  if (!doc.ego.start && !doc.ego.end) {
    egoProfileCache.set(doc, null);
    return null;
  }

  const path: Array<WorldPoint | undefined> = [doc.ego.start, ...doc.ego.waypoints, doc.ego.end];
  const valid: WorldPoint[] = [];
  for (const p of path) {
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    const prev = valid[valid.length - 1];
    // routingRequest waypoints commonly repeat start/end; skip zero-length duplicates.
    if (prev && Math.hypot(prev.x - p.x, prev.y - p.y) <= 1e-3) continue;
    valid.push(p);
  }
  let profile: EgoProfile | null = null;
  if (valid.length === 1) {
    profile = { points: valid, cumDist: [0] };
  } else if (valid.length >= 2) {
    const cumDist = [0];
    for (let i = 1; i < valid.length; i++) {
      const prev = valid[i - 1]!;
      const cur = valid[i]!;
      cumDist.push(cumDist[i - 1]! + Math.hypot(cur.x - prev.x, cur.y - prev.y));
    }
    profile = { points: valid, cumDist };
  }
  egoProfileCache.set(doc, profile);
  return profile;
}

/** Distance over which a uniform-path ego turns from start.heading to the path tangent. */
const EGO_TURN_IN_DISTANCE = 10;

function normalizeAngle(angle: number): number {
  const twoPi = Math.PI * 2;
  let wrapped = angle % twoPi;
  if (wrapped > Math.PI) wrapped -= twoPi;
  if (wrapped <= -Math.PI) wrapped += twoPi;
  return wrapped;
}

function blendStartHeading(start: WorldPoint, pathHeading: number, distance: number): number {
  const startHeading =
    typeof start.h === 'number' && Number.isFinite(start.h) ? start.h : undefined;
  if (startHeading === undefined || distance >= EGO_TURN_IN_DISTANCE) return pathHeading;
  const t = Math.min(Math.max(distance / EGO_TURN_IN_DISTANCE, 0), 1);
  const weight = t * t * (3 - 2 * t);
  return normalizeAngle(startHeading + normalizeAngle(pathHeading - startHeading) * weight);
}

/**
 * ego 在 simulatorTime 内沿 start→waypoints→end 匀速推进。
 * ego 无逐点速度（见 [[apollo-scenario-format]]），只能按总时长均匀分配。
 */
function sampleEgo(doc: ScenarioDoc, t: number): EgoPose | null {
  const prof = egoProfile(doc);
  if (!prof) return null;
  const valid = prof.points;
  if (valid.length < 2) return { position: valid[0]! };

  const cum = prof.cumDist;
  const total = cum[cum.length - 1]!;
  if (total <= 1e-9) return { position: valid[0]! };

  const duration = scenarioDuration(doc);
  const frac = Math.min(Math.max(t / Math.max(duration, 1e-6), 0), 1);
  const target = total * frac;
  const i = lowerBound(cum, target - 1e-9, 1);
  if (i === -1) return { position: valid[valid.length - 1]! };
  const segLen = cum[i]! - cum[i - 1]!;
  const f = segLen > 1e-9 ? (target - cum[i - 1]!) / segLen : 0;
  const a = valid[i - 1]!;
  const b = valid[i]!;
  return {
    position: {
      x: a.x + (b.x - a.x) * f,
      y: a.y + (b.y - a.y) * f,
      h: blendStartHeading(valid[0]!, Math.atan2(b.y - a.y, b.x - a.x), target),
    },
  };
}
