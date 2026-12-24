import { t } from '@/i18n';
import type {
  ScenarioDoc,
  ScenarioEvent,
  ScenarioObstacle,
  ScenarioTrigger,
  WorldPoint,
} from '@/types/scenario';
import { obstacleColor } from '@/io/scenario/scenarioFeatures';
import type { SimulationContext } from '@/io/scenario/simulation/types';
import {
  getScenarioEventTriggerTimes,
  getScenarioObstacleMotionWindows,
  sampleScenarioAt,
  trafficLightStartTime,
} from '@/io/scenario/scenarioSampler';

/**
 * 从激活场景文档派生时间轴轨道（替代旧的硬编码 demo 轨道）。
 *
 * 每个动态实体一条轨道，关键帧标注「该时刻发生了什么」：
 *   - 障碍物：触发起始时刻 + 各 speedAction/laneChange 事件的触发时刻；
 *   - 红绿灯：配时方案各相位的切换时刻（累加 keepTime）；
 *   - ego：起点(0)、终点(duration)。
 *
 * 纯函数，便于单测 & 与渲染解耦。
 */

export interface TimelineKeyframe {
  time: number; // 秒
  label: string;
}

export interface TimelineTrack {
  id: string;
  name: string;
  color: string;
  keyframes: TimelineKeyframe[];
  /** Motion span for dynamic actor tracks (start moving → stop). */
  startTime?: number;
  endTime?: number;
}

/** Convert a pointer X coordinate inside the track area into a clamped timeline time. */
export function pointerTimeOnTimeline(
  clientX: number,
  rectLeft: number,
  scrollLeft: number,
  zoom: number,
  duration: number,
): number {
  const time = (clientX - rectLeft + scrollLeft) / Math.max(zoom, 1e-9);
  return Math.min(Math.max(time, 0), duration);
}

const EGO_COLOR = '#38bdf8';
const TL_TRACK_COLOR = '#22c55e';

/** 距离类事件触发时刻的确定性采样段数（有界，不随场景复杂度/帧率增长）。 */
const TIMELINE_SAMPLE_COUNT = 120;
const EPS = 1e-9;

interface TimelineFrame {
  t: number;
  ego: WorldPoint | null;
  obstacles: Map<string, WorldPoint>;
}

interface Vec2 {
  x: number;
  y: number;
}

function buildTimelineFrames(
  doc: ScenarioDoc,
  duration: number,
  ctx?: SimulationContext,
): TimelineFrame[] {
  const span = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const steps = span > 0 ? TIMELINE_SAMPLE_COUNT : 1;
  const frames: TimelineFrame[] = [];
  for (let i = 0; i <= steps; i++) {
    const time = span > 0 ? (span * i) / steps : 0;
    const posed = sampleScenarioAt(doc, time, ctx);
    const obstacles = new Map<string, WorldPoint>();
    for (const p of posed.obstacles) obstacles.set(p.uid, p.position);
    frames.push({ t: time, ego: posed.ego?.position ?? null, obstacles });
  }
  return frames;
}

function conditionHoldsAtSqDist(distSq: number, trigger: ScenarioTrigger): boolean {
  const value = trigger.value;
  if (!Number.isFinite(value)) return false;
  if (trigger.rule === 'lessOrEqual') return value >= 0 && distSq <= value * value + EPS;
  return value <= 0 || distSq + EPS >= value * value;
}

/**
 * 在相对位移 [r0, r1] 线性插值区间内求最早满足触发条件的参数 u∈[0,1]。
 * 距离平方是 u 的二次函数，可直接解根，避免窄阈值被粗采样漏掉。
 */
function firstSatisfiedU(r0: Vec2, r1: Vec2, trigger: ScenarioTrigger): number | null {
  const f0 = r0.x * r0.x + r0.y * r0.y;
  if (conditionHoldsAtSqDist(f0, trigger)) return 0;
  const value = trigger.value;
  if (!Number.isFinite(value)) return null;
  if (trigger.rule === 'lessOrEqual' && value < 0) return null;
  if (trigger.rule === 'greaterOrEqual' && value <= 0) return null;

  const r2 = value * value;
  const dx = r1.x - r0.x;
  const dy = r1.y - r0.y;
  const A = dx * dx + dy * dy;
  if (A <= 1e-18) return null;
  const B = 2 * (r0.x * dx + r0.y * dy);
  const C = f0 - r2;
  const disc = B * B - 4 * A * C;
  if (disc < 0) return null;
  const root = Math.sqrt(disc);

  if (trigger.rule === 'lessOrEqual') {
    const u1 = (-B - root) / (2 * A);
    const u2 = (-B + root) / (2 * A);
    if (u2 < -EPS || u1 > 1 + EPS) return null;
    return Math.min(Math.max(u1, 0), 1);
  }

  // greaterOrEqual（f0 < r2）：凸二次函数向上穿越上根 u2。
  const u2 = (-B + root) / (2 * A);
  if (u2 < -EPS || u2 > 1 + EPS) return null;
  return Math.min(Math.max(u2, 0), 1);
}

function firstSatisfiedTime(
  frames: TimelineFrame[],
  trigger: ScenarioTrigger,
  vectorAt: (frame: TimelineFrame) => Vec2 | null,
): number | null {
  if (frames.length === 0) return null;
  const firstVec = vectorAt(frames[0]!);
  if (
    firstVec &&
    conditionHoldsAtSqDist(firstVec.x * firstVec.x + firstVec.y * firstVec.y, trigger)
  )
    return frames[0]!.t;

  for (let i = 1; i < frames.length; i++) {
    const prev = frames[i - 1]!;
    const cur = frames[i]!;
    const r0 = vectorAt(prev);
    const r1 = vectorAt(cur);
    if (!r0 || !r1) continue;
    const u = firstSatisfiedU(r0, r1, trigger);
    if (u !== null) return prev.t + (cur.t - prev.t) * u;
  }
  return null;
}

function eventTriggerTime(
  doc: ScenarioDoc,
  ob: ScenarioObstacle,
  ev: ScenarioEvent,
  getFrames: () => TimelineFrame[],
  engineTriggerTimes: ReadonlyMap<string, number>,
): number | null {
  // Exact engine trigger times win: frame root-solving drifts once an earlier
  // distance-triggered event changes the motion profile.
  const engineTime = engineTriggerTimes.get(ev.uid);
  if (engineTime !== undefined) return engineTime;

  const trigger = ev.trigger;
  if (!trigger) return null;
  if (trigger.kind === 'simulationTime') return trigger.value;

  if (trigger.kind === 'distance') {
    const position = trigger.position;
    if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.y)) return 0;
    const vectorAt = (frame: TimelineFrame): Vec2 => {
      const p = frame.obstacles.get(ob.uid) ?? ob.position;
      return { x: p.x - position.x, y: p.y - position.y };
    };
    return firstSatisfiedTime(getFrames(), trigger, vectorAt);
  }

  const targetRef = trigger.targetRef;
  const useEgo = !targetRef || targetRef.toLowerCase() === 'ego';
  let targetOb: ScenarioObstacle | undefined;
  if (!useEgo) {
    targetOb = doc.obstacles.find(
      (candidate) => candidate.name === targetRef || candidate.uid === targetRef,
    );
    if (!targetOb) return 0;
  }
  const vectorAt = (frame: TimelineFrame): Vec2 | null => {
    const source = frame.obstacles.get(ob.uid) ?? ob.position;
    const target = useEgo ? frame.ego : frame.obstacles.get(targetOb!.uid);
    if (!target) return null;
    return { x: source.x - target.x, y: source.y - target.y };
  };
  return firstSatisfiedTime(getFrames(), trigger, vectorAt);
}

export function buildTimelineTracks(
  doc: ScenarioDoc,
  duration: number,
  ctx?: SimulationContext,
): TimelineTrack[] {
  const tracks: TimelineTrack[] = [];
  let frames: TimelineFrame[] | null = null;
  const getFrames = (): TimelineFrame[] => {
    if (!frames) frames = buildTimelineFrames(doc, duration, ctx);
    return frames;
  };
  let engineTriggerTimes: ReadonlyMap<string, number> | null = null;
  const getEngineTriggerTimes = (): ReadonlyMap<string, number> => {
    if (!engineTriggerTimes) engineTriggerTimes = getScenarioEventTriggerTimes(doc, ctx);
    return engineTriggerTimes;
  };
  const motionWindows = getScenarioObstacleMotionWindows(doc, ctx);

  // ego
  tracks.push({
    id: 'ego',
    name: t('panels.timeline.track.ego'),
    color: EGO_COLOR,
    keyframes: [
      { time: 0, label: t('panels.timeline.keyframe.start') },
      { time: duration, label: t('panels.timeline.keyframe.end') },
    ],
  });

  // 障碍物：静态障碍物不显示；动态障碍物只覆盖“开始移动到停下/到终点”的区间。
  for (const ob of doc.obstacles) {
    if (!ob.moving) continue;
    const window = motionWindows.get(ob.uid);
    if (!window) continue;
    const kfs: TimelineKeyframe[] = [
      { time: window.start, label: t('panels.timeline.keyframe.move') },
      { time: window.end, label: t('panels.timeline.keyframe.end') },
    ];
    for (const ev of ob.events) {
      const triggerTime = eventTriggerTime(doc, ob, ev, getFrames, getEngineTriggerTimes());
      if (triggerTime === null) continue;
      if (triggerTime < window.start - 1e-6 || triggerTime > window.end + 1e-6) continue;
      kfs.push({
        time: triggerTime,
        label:
          ev.action.kind === 'speed'
            ? t('panels.timeline.keyframe.speed')
            : t('panels.timeline.keyframe.laneChange'),
      });
    }
    tracks.push({
      id: `ob-${ob.uid}`,
      name: t('panels.timeline.track.obstacle', { name: ob.name, kind: ob.kind }),
      color: obstacleColor(ob.kind),
      keyframes: kfs.sort((a, b) => a.time - b.time),
      startTime: window.start,
      endTime: window.end,
    });
  }

  // 红绿灯
  for (const tl of doc.trafficLights) {
    const kfs: TimelineKeyframe[] = [];
    const start = trafficLightStartTime(doc, tl, ctx);
    if (Number.isFinite(start)) {
      let time = start;
      for (const st of tl.stateGroup) {
        kfs.push({ time, label: st.color });
        if (typeof st.keepTime === 'number' && st.keepTime > 0) time += st.keepTime;
      }
    }
    if (kfs.length === 0) kfs.push({ time: 0, label: tl.initialColor });
    tracks.push({
      id: `tl-${tl.uid}`,
      name: t('panels.timeline.track.signal', { id: tl.signalId }),
      color: TL_TRACK_COLOR,
      keyframes: kfs,
    });
  }

  return tracks;
}
