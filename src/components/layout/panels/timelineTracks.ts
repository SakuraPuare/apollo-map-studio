import { t } from '@/i18n';
import type {
  ScenarioDoc,
  ScenarioEvent,
  ScenarioObstacle,
  ScenarioTarget,
  ScenarioTrigger,
  WorldPoint,
} from '@/types/scenario';
import { obstacleColor } from '@/io/scenario/scenarioFeatures';
import {
  conditionEdgeOf,
  effectiveTriggeringEntityRefs,
  evaluateTriggerLevel,
  triggerDelayOf,
  type TriggerKinematics,
} from '@/io/scenario/simulation/engineEvents';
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
  /** 该轨道对应的场景实体；点击轨道/关键帧时用于选中并定位。 */
  target: ScenarioTarget;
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

function framePointForRef(doc: ScenarioDoc, frame: TimelineFrame, ref: string): WorldPoint | null {
  if (ref.toLowerCase() === 'ego') return frame.ego;
  const ob = doc.obstacles.find((candidate) => candidate.name === ref || candidate.uid === ref);
  if (!ob) return null;
  return frame.obstacles.get(ob.uid) ?? null;
}

function frameSubjectKinematics(
  doc: ScenarioDoc,
  trigger: ScenarioTrigger,
  ref: string,
  prev: TimelineFrame,
  cur: TimelineFrame,
): TriggerKinematics | null {
  const p0 = framePointForRef(doc, prev, ref);
  const p1 = framePointForRef(doc, cur, ref);
  if (!p0 || !p1) return null;
  let targetPos: Vec2 | null = null;
  let targetVel: Vec2 = { x: 0, y: 0 };
  let targetHeading: number | null = null;
  if (trigger.kind === 'relativeDistance' && trigger.targetRef) {
    const t0 = framePointForRef(doc, prev, trigger.targetRef);
    const t1 = framePointForRef(doc, cur, trigger.targetRef);
    if (!t0 || !t1) return null;
    targetPos = { x: t0.x, y: t0.y };
    targetVel = { x: t1.x - t0.x, y: t1.y - t0.y };
    targetHeading = typeof t0.h === 'number' && Number.isFinite(t0.h) ? t0.h : null;
  }
  return {
    ownerPos: { x: p0.x, y: p0.y },
    ownerVel: { x: p1.x - p0.x, y: p1.y - p0.y },
    targetPos,
    targetVel,
    targetHeading,
  };
}

/**
 * Frame-based fallback mirroring engine trigger semantics (triggering refs,
 * any/all rule, conditionEdge, delay). Each frame pair is linearised as u∈[0,1]
 * and solved by the same interval math the engine uses.
 */
function frameTriggerTime(
  doc: ScenarioDoc,
  ob: ScenarioObstacle,
  trigger: ScenarioTrigger,
  frames: TimelineFrame[],
): number | null {
  if (frames.length < 2) return null;
  const refs = effectiveTriggeringEntityRefs(trigger, ob.name || ob.uid);
  const edge = conditionEdgeOf(trigger);
  const delay = triggerDelayOf(trigger);
  let prevLevel = false;
  let best: number | null = null;
  const consider = (tau: number | null, prevT: number, curT: number): void => {
    if (tau === null) return;
    const clamped = Math.min(Math.max(tau, 0), 1);
    const time = prevT + (curT - prevT) * clamped;
    if (best === null || time < best) best = time;
  };
  for (let i = 1; i < frames.length; i += 1) {
    const prev = frames[i - 1]!;
    const cur = frames[i]!;
    const subjects = refs.map((ref) => frameSubjectKinematics(doc, trigger, ref, prev, cur));
    const level = evaluateTriggerLevel(trigger, subjects, prev.t, 1, prevLevel);
    if (edge === 'rising') consider(level.risingTau, prev.t, cur.t);
    else if (edge === 'falling') consider(level.fallingTau, prev.t, cur.t);
    else if (edge === 'risingOrFalling') {
      consider(level.risingTau, prev.t, cur.t);
      consider(level.fallingTau, prev.t, cur.t);
    } else {
      consider(level.firstTrueTau, prev.t, cur.t);
    }
    prevLevel = level.intervals.some((iv) => iv.end >= 1 - EPS);
  }
  return best === null ? null : best + delay;
}

function simulationTimeTriggerTime(trigger: ScenarioTrigger): number | null {
  const value = trigger.value;
  if (!Number.isFinite(value)) return null;
  const delay = triggerDelayOf(trigger);
  const edge = conditionEdgeOf(trigger);
  if (trigger.rule === 'lessOrEqual') {
    if (value < 0) return null;
    if (edge === 'falling') return value + delay;
    return delay;
  }
  if (edge === 'falling') return null;
  return Math.max(0, value) + delay;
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
  if (trigger.kind === 'simulationTime') return simulationTimeTriggerTime(trigger);
  return frameTriggerTime(doc, ob, trigger, getFrames());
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

  // ego（未设置起点和终点时没有自车，不生成自车轨）
  if (doc.ego.start || doc.ego.end) {
    tracks.push({
      id: 'ego',
      target: { kind: 'ego' },
      name: t('panels.timeline.track.ego'),
      color: EGO_COLOR,
      keyframes: [
        { time: 0, label: t('panels.timeline.keyframe.start') },
        { time: duration, label: t('panels.timeline.keyframe.end') },
      ],
    });
  }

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
      target: { kind: 'obstacle', uid: ob.uid },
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
      target: { kind: 'trafficLight', uid: tl.uid },
      name: t('panels.timeline.track.signal', { id: tl.signalId }),
      color: TL_TRACK_COLOR,
      keyframes: kfs,
    });
  }

  return tracks;
}
