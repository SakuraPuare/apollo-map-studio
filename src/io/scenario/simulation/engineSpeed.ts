import type { ScenarioEventAction, SpeedEventAction } from '@/types/scenario';
import type { ActorState, SpeedOverride } from './engineTypes';
import { finiteNumber, segmentIndexAtDistance } from './engineHelpers';

function heldOverride(target: number, startTime: number, startSpeed: number): SpeedOverride {
  return {
    kind: 'held',
    target,
    startTime,
    startSpeed,
    duration: 0,
    rate: 0,
    distance: 0,
    elapsed: 0,
    traveled: 0,
  };
}

function resolveTargetSpeed(
  action: SpeedEventAction,
  resolveEntitySpeed: (ref: string) => number | null,
): number | null {
  const relative = action.relativeTargetSpeed;
  if (relative) {
    const value = finiteNumber(relative.value);
    if (value === undefined) return null;
    const base = resolveEntitySpeed(relative.entityRef);
    if (base === null || !Number.isFinite(base)) return null;
    const target = relative.valueType === 'delta' ? base + value : base * value;
    return Number.isFinite(target) ? Math.max(0, target) : null;
  }
  const target = finiteNumber(action.targetSpeed);
  return target === undefined ? null : Math.max(0, target);
}

/** Apply a speed action at `time`; returns true when the action was applied. */
export function applySpeedAction(
  actor: ActorState,
  action: ScenarioEventAction,
  time: number,
  resolveEntitySpeed: (ref: string) => number | null,
): boolean {
  if (action.kind !== 'speed') return false;
  const target = resolveTargetSpeed(action, resolveEntitySpeed);
  if (target === null) return false;
  const startSpeed = finiteNumber(actor.v) ?? 0;
  const dynamicsValue = finiteNumber(action.dynamicsValue) ?? 0;
  if (dynamicsValue <= 0) {
    actor.v = target;
    actor.override = heldOverride(target, time, target);
    return true;
  }
  if (Math.abs(target - startSpeed) <= 1e-12) {
    actor.v = target;
    actor.override = heldOverride(target, time, target);
    return true;
  }
  if (action.dynamicsDimension === 'rate') {
    const rate = Math.abs(dynamicsValue);
    if (rate <= 1e-12) {
      actor.v = target;
      actor.override = heldOverride(target, time, target);
      return true;
    }
    actor.override = {
      kind: 'rate',
      target,
      startTime: time,
      startSpeed,
      duration: 0,
      rate,
      distance: 0,
      elapsed: 0,
      traveled: 0,
    };
    return true;
  }
  if (action.dynamicsDimension === 'distance') {
    if (startSpeed <= 1e-6 && target > startSpeed) {
      // dv/ds with v=0 never starts; fall back to a gentle 1 m/s² ramp.
      actor.override = {
        kind: 'rate',
        target,
        startTime: time,
        startSpeed,
        duration: 0,
        rate: 1,
        distance: 0,
        elapsed: 0,
        traveled: 0,
      };
      return true;
    }
    actor.override = {
      kind: 'distance',
      target,
      startTime: time,
      startSpeed,
      duration: 0,
      rate: 0,
      distance: dynamicsValue,
      elapsed: 0,
      traveled: 0,
    };
    return true;
  }
  actor.override = {
    kind: 'time',
    target,
    startTime: time,
    startSpeed,
    duration: dynamicsValue,
    rate: 0,
    distance: 0,
    elapsed: 0,
    traveled: 0,
  };
  return true;
}

function advanceTimeOverride(
  ov: SpeedOverride,
  v: number,
  remaining: number,
  integrate: boolean,
): {
  ds: number;
  v: number;
  remaining: number;
} {
  const rampRemaining = Math.max(0, ov.duration - ov.elapsed);
  const step = Math.min(remaining, rampRemaining);
  let ds = 0;
  let nextV = v;
  if (step > 1e-12) {
    const a = ov.duration > 1e-12 ? (ov.target - ov.startSpeed) / ov.duration : 0;
    if (integrate) ds = Math.max(0, v) * step + 0.5 * a * step * step;
    nextV = Math.max(0, ov.startSpeed + a * (ov.elapsed + step));
    ov.elapsed += step;
  }
  if (ov.elapsed >= ov.duration - 1e-12) {
    nextV = ov.target;
    ov.kind = 'held';
    ov.elapsed = ov.duration;
    ov.startSpeed = ov.target;
  } else if (step <= 1e-12) {
    nextV = ov.target;
    ov.kind = 'held';
  }
  return { ds, v: nextV, remaining: remaining - step };
}

function advanceRateOverride(
  ov: SpeedOverride,
  v: number,
  remaining: number,
  integrate: boolean,
): {
  ds: number;
  v: number;
  remaining: number;
} {
  const rate = Math.max(ov.rate, 0);
  if (rate <= 1e-12 || Math.abs(ov.target - v) <= 1e-12) {
    ov.kind = 'held';
    return { ds: 0, v: ov.target, remaining };
  }
  const direction = ov.target > v ? 1 : -1;
  const a = direction * rate;
  const timeToTarget = Math.abs(ov.target - v) / rate;
  const step = Math.min(remaining, timeToTarget);
  let ds = 0;
  let nextV = v;
  if (step > 1e-12) {
    if (integrate) ds = Math.max(0, v * step + 0.5 * a * step * step);
    nextV = Math.max(0, v + a * step);
  }
  if (step >= timeToTarget - 1e-12 || Math.abs(ov.target - nextV) <= 1e-9) {
    nextV = ov.target;
    ov.kind = 'held';
  } else if (step <= 1e-12) {
    nextV = ov.target;
    ov.kind = 'held';
  }
  return { ds, v: nextV, remaining: remaining - step };
}

function advanceDistanceOverride(
  ov: SpeedOverride,
  v: number,
  remaining: number,
): {
  ds: number;
  v: number;
  remaining: number;
  hold: boolean;
} {
  const distanceVal = ov.distance;
  if (!(distanceVal > 1e-12) || Math.abs(ov.target - ov.startSpeed) <= 1e-12) {
    return { ds: 0, v: ov.target, remaining: 0, hold: true };
  }
  if (ov.startSpeed <= 1e-6 && ov.target > ov.startSpeed) {
    // Convert to a constant 1 m/s² fallback ramp.
    ov.kind = 'rate';
    ov.rate = 1;
    return { ds: 0, v, remaining, hold: false };
  }
  const k = (ov.target - ov.startSpeed) / distanceVal;
  if (Math.abs(k) <= 1e-12) return { ds: 0, v: ov.target, remaining: 0, hold: true };
  let tComplete: number;
  if (k > 0 || ov.target > 0) {
    tComplete = Math.log(ov.target / ov.startSpeed) / k;
  } else {
    const tiny = 1e-3;
    tComplete = ov.startSpeed > tiny ? Math.log(tiny / ov.startSpeed) / k : 0;
  }
  if (!Number.isFinite(tComplete) || tComplete <= 0) {
    return { ds: 0, v: ov.target, remaining: 0, hold: true };
  }
  const timeLeft = Math.max(0, tComplete - ov.elapsed);
  const step = Math.min(remaining, timeLeft);
  let ds = 0;
  let nextV = v;
  if (step > 1e-12) {
    const vStart = ov.startSpeed * Math.exp(k * ov.elapsed);
    let vEnd = ov.startSpeed * Math.exp(k * (ov.elapsed + step));
    vEnd = k > 0 ? Math.min(ov.target, vEnd) : Math.max(ov.target, vEnd);
    vEnd = Math.max(0, vEnd);
    ds = Math.abs(k) > 1e-12 ? (vEnd - vStart) / k : vStart * step;
    ds = Math.max(0, ds);
    ov.traveled += ds;
    nextV = vEnd;
    ov.elapsed += step;
  }
  if (ov.elapsed >= tComplete - 1e-12 || (ov.target <= 0 && nextV <= 1e-3)) {
    const residual = Math.max(0, distanceVal - ov.traveled);
    ov.traveled = distanceVal;
    return { ds: ds + residual, v: ov.target, remaining: 0, hold: true };
  }
  if (step <= 1e-12) return { ds, v: ov.target, remaining: 0, hold: true };
  return { ds, v: nextV, remaining: remaining - step, hold: false };
}

/**
 * Advance the active speed override by `dt`; returns distance travelled along the
 * base path. When `integrateDistance` is false (actor not started) only time/rate
 * ramps update the current speed.
 */
export function advanceSpeedOverride(
  actor: ActorState,
  dt: number,
  integrateDistance: boolean,
): number {
  const initial = actor.override;
  if (!initial) return 0;
  let remaining = Math.max(dt, 0);
  let totalDs = 0;
  let v = finiteNumber(actor.v) ?? 0;
  let guard = 0;
  while (remaining > 1e-12 && guard < 200) {
    guard += 1;
    const ov = actor.override;
    if (!ov) break;
    if (ov.kind === 'held') {
      v = ov.target;
      if (integrateDistance) totalDs += v * remaining;
      break;
    }
    if (ov.kind === 'time') {
      const result = advanceTimeOverride(ov, v, remaining, integrateDistance);
      totalDs += result.ds;
      v = result.v;
      remaining = result.remaining;
      continue;
    }
    if (ov.kind === 'rate') {
      const result = advanceRateOverride(ov, v, remaining, integrateDistance);
      totalDs += result.ds;
      v = result.v;
      remaining = result.remaining;
      continue;
    }
    if (!integrateDistance) {
      break;
    }
    const result = advanceDistanceOverride(ov, v, remaining);
    totalDs += result.ds;
    v = result.v;
    if (result.hold) {
      ov.kind = 'held';
      v = ov.target;
      break;
    }
    remaining = result.remaining;
  }
  actor.v = Math.max(0, finiteNumber(v) ?? 0);
  return totalDs;
}

/** Integrate a piecewise-constant vertex-speed baseline along the actor path. */
export function advanceVertexBaseline(actor: ActorState, dt: number): number {
  const path = actor.path;
  const speeds = actor.segSpeeds;
  if (!path || !speeds || speeds.length === 0) {
    actor.v = 0;
    return 0;
  }
  let remaining = Math.max(dt, 0);
  let s = actor.s;
  let totalDs = 0;
  let guard = 0;
  while (remaining > 1e-12 && s < path.length - 1e-12 && guard < 256) {
    guard += 1;
    const index = Math.min(segmentIndexAtDistance(path.cumDist, s), speeds.length - 1);
    const speed = Math.max(speeds[index] ?? 0, 0);
    actor.v = speed;
    if (speed <= 1e-12) break;
    const segEnd = path.cumDist[index + 1] ?? path.length;
    const distToEnd = Math.max(0, segEnd - s);
    const timeToEnd = distToEnd / speed;
    if (timeToEnd >= remaining) {
      s += speed * remaining;
      totalDs += speed * remaining;
      remaining = 0;
    } else {
      s = segEnd;
      totalDs += distToEnd;
      remaining -= timeToEnd;
    }
  }
  if (s >= path.length - 1e-12) {
    actor.v = 0;
  }
  return totalDs;
}

/** Integrate speed with constant acceleration, stopping cleanly at v=0. */
export function integrateSpeed(v: number, accel: number, dt: number): { ds: number; v: number } {
  const speed = finiteNumber(v) ?? 0;
  const a = finiteNumber(accel) ?? 0;
  const step = finiteNumber(dt) ?? 0;
  if (!(step > 0)) return { ds: 0, v: Math.max(0, speed) };
  if (speed + a * step <= 0 && a < 0) {
    const tStop = -speed / a;
    const ds = Math.max(0, speed * tStop + 0.5 * a * tStop * tStop);
    return { ds, v: 0 };
  }
  const ds = Math.max(0, speed * step + 0.5 * a * step * step);
  const next = speed + a * step;
  return { ds, v: Number.isFinite(next) ? Math.max(0, next) : Math.max(0, speed) };
}
