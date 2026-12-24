import type {
  SimActorMeta,
  SimActorPose,
  SimKeyframe,
  SimPose,
  SimulationTrace,
} from './engineTypes';
import { clamp, finiteNumber, lerpAngle } from './engineHelpers';

export interface SampledTraceFrame {
  obstacles: SimActorPose[];
  ego: SimPose | null;
}

function lerpPose(a: SimPose, b: SimPose, frac: number): SimPose {
  const x = a.x + (b.x - a.x) * frac;
  const y = a.y + (b.y - a.y) * frac;
  const ha = finiteNumber(a.h);
  const hb = finiteNumber(b.h);
  let h: number | undefined;
  if (ha !== undefined && hb !== undefined) h = lerpAngle(ha, hb, frac);
  else if (ha !== undefined) h = ha;
  else if (hb !== undefined) h = hb;
  return h === undefined ? { x, y } : { x, y, h };
}

function clonePose(pose: SimPose): SimPose {
  const h = finiteNumber(pose.h);
  return h === undefined ? { x: pose.x, y: pose.y } : { x: pose.x, y: pose.y, h };
}

function isVirtualActive(meta: SimActorMeta, time: number): boolean {
  if (meta.spawnTime !== undefined && time < meta.spawnTime - 1e-12) return false;
  if (meta.despawnTime !== undefined && time >= meta.despawnTime - 1e-12) return false;
  return true;
}

function findVirtualPose(
  frame: SimKeyframe,
  docCount: number,
  uid: string,
): SimActorPose | undefined {
  for (let i = docCount; i < frame.obstacles.length; i += 1) {
    const entry = frame.obstacles[i]!;
    if (entry.uid === uid) return entry;
  }
  return undefined;
}

function toDocPose(uid: string, pose: SimPose): SimActorPose {
  const h = finiteNumber(pose.h);
  return h === undefined ? { uid, x: pose.x, y: pose.y } : { uid, x: pose.x, y: pose.y, h };
}

function toVirtualPose(meta: SimActorMeta, pose: SimPose): SimActorPose {
  const h = finiteNumber(pose.h);
  const base: SimActorPose = {
    uid: meta.uid,
    virtual: true,
    kind: meta.kind,
    name: meta.name,
    dimensions: meta.dimensions,
    x: pose.x,
    y: pose.y,
  };
  if (h !== undefined) base.h = h;
  return base;
}

function frameAtExact(trace: SimulationTrace, frame: SimKeyframe, time: number): SampledTraceFrame {
  const docCount = trace.docUids.length;
  const obstacles: SimActorPose[] = [];
  for (let i = 0; i < docCount; i += 1) {
    const entry = frame.obstacles[i];
    if (!entry) continue;
    obstacles.push(toDocPose(trace.docUids[i]!, entry));
  }
  const virtuals: SimActorPose[] = [];
  for (let i = docCount; i < frame.obstacles.length; i += 1) {
    const entry = frame.obstacles[i]!;
    const meta = trace.actorMeta.get(entry.uid);
    if (!meta || !meta.virtual || !isVirtualActive(meta, time)) continue;
    virtuals.push(toVirtualPose(meta, entry));
  }
  virtuals.sort(
    (a, b) => (trace.actorMeta.get(a.uid)?.order ?? 0) - (trace.actorMeta.get(b.uid)?.order ?? 0),
  );
  obstacles.push(...virtuals);
  return { obstacles, ego: frame.ego ? clonePose(frame.ego) : null };
}

function interpolateVirtualPose(
  trace: SimulationTrace,
  k0: SimKeyframe,
  k1: SimKeyframe,
  time: number,
  frac: number,
): SimActorPose[] {
  const docCount = trace.docUids.length;
  const uids = new Set<string>();
  for (let i = docCount; i < k0.obstacles.length; i += 1) uids.add(k0.obstacles[i]!.uid);
  for (let i = docCount; i < k1.obstacles.length; i += 1) uids.add(k1.obstacles[i]!.uid);
  const out: Array<{ order: number; pose: SimActorPose }> = [];
  for (const uid of uids) {
    const meta = trace.actorMeta.get(uid);
    if (!meta || !meta.virtual || !isVirtualActive(meta, time)) continue;
    const p0 = findVirtualPose(k0, docCount, uid);
    const p1 = findVirtualPose(k1, docCount, uid);
    let pose: SimPose | null = null;
    if (p0 && p1) {
      pose = lerpPose(p0, p1, frac);
    } else if (p0 && meta.despawnPose && meta.despawnTime !== undefined) {
      const span = meta.despawnTime - k0.t;
      const f = span > 1e-12 ? clamp((time - k0.t) / span, 0, 1) : 1;
      pose = lerpPose(p0, meta.despawnPose, f);
    } else if (p1 && meta.spawnPose && meta.spawnTime !== undefined) {
      const span = k1.t - meta.spawnTime;
      const f = span > 1e-12 ? clamp((time - meta.spawnTime) / span, 0, 1) : 1;
      pose = lerpPose(meta.spawnPose, p1, f);
    } else if (p0) {
      pose = p0;
    } else if (p1) {
      pose = p1;
    }
    if (pose) out.push({ order: meta.order, pose: toVirtualPose(meta, pose) });
  }
  out.sort((a, b) => a.order - b.order);
  return out.map((entry) => entry.pose);
}

function interpolateFrames(
  trace: SimulationTrace,
  k0: SimKeyframe,
  k1: SimKeyframe,
  time: number,
  frac: number,
): SampledTraceFrame {
  const docCount = trace.docUids.length;
  const obstacles: SimActorPose[] = [];
  for (let i = 0; i < docCount; i += 1) {
    const p0 = k0.obstacles[i];
    const p1 = k1.obstacles[i];
    if (!p0 || !p1) {
      const pose = p0 ?? p1;
      if (pose) obstacles.push(toDocPose(trace.docUids[i]!, pose));
      continue;
    }
    obstacles.push(toDocPose(trace.docUids[i]!, lerpPose(p0, p1, frac)));
  }
  obstacles.push(...interpolateVirtualPose(trace, k0, k1, time, frac));
  let ego: SimPose | null = null;
  if (k0.ego && k1.ego) ego = lerpPose(k0.ego, k1.ego, frac);
  else if (k0.ego) ego = clonePose(k0.ego);
  else if (k1.ego) ego = clonePose(k1.ego);
  return { obstacles, ego };
}

/** Sample the simulation trace at arbitrary time t (clamped to the trace range). */
export function sampleSimulationTrace(trace: SimulationTrace, t: number): SampledTraceFrame {
  const frames = trace.keyframes;
  if (frames.length === 0) return { obstacles: [], ego: null };
  const first = frames[0]!;
  const last = frames[frames.length - 1]!;
  const time = Number.isFinite(t) ? clamp(t, first.t, last.t) : first.t;
  if (time <= first.t + 1e-12) return frameAtExact(trace, first, time);
  if (time >= last.t - 1e-12) return frameAtExact(trace, last, time);
  let lo = 0;
  let hi = frames.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (frames[mid]!.t <= time) lo = mid;
    else hi = mid;
  }
  const k0 = frames[lo]!;
  const k1 = frames[hi]!;
  const span = k1.t - k0.t;
  const frac = span > 1e-12 ? clamp((time - k0.t) / span, 0, 1) : 0;
  return interpolateFrames(trace, k0, k1, time, frac);
}
