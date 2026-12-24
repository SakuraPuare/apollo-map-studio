import type { ScenarioTrigger, TriggerRule } from '@/types/scenario';
import { SIM_EPS } from './engineTypes';

export interface Vec2 {
  x: number;
  y: number;
}

export interface TriggerKinematics {
  ownerPos: Vec2;
  ownerVel: Vec2;
  targetPos: Vec2 | null;
  targetVel: Vec2;
  targetHeading: number | null;
}

export interface TriggerEvaluation {
  holdsNow: boolean;
  /** Absolute simulation time of the crossing within the horizon, or null. */
  crossingTime: number | null;
}

export type RelativeDistanceKind = 'euclid' | 'longitudinal' | 'lateral';

export type ConditionEdge = 'none' | 'rising' | 'falling' | 'risingOrFalling';

/** Condition edge normalized from raw/model literal; unknown values behave as `none`. */
export function conditionEdgeOf(trigger: ScenarioTrigger): ConditionEdge {
  const edge = trigger.conditionEdge;
  if (edge === 'rising' || edge === 'falling' || edge === 'risingOrFalling') return edge;
  return 'none';
}

/** Condition delay in seconds (non-negative), default 0. */
export function triggerDelayOf(trigger: ScenarioTrigger): number {
  const delay = trigger.delay;
  return typeof delay === 'number' && Number.isFinite(delay) && delay > 0 ? delay : 0;
}

/** Triggering entity refs; absent/empty falls back to the owning actor. */
export function effectiveTriggeringEntityRefs(
  trigger: ScenarioTrigger,
  actorName: string,
): string[] {
  const refs = trigger.triggeringEntityRefs;
  if (refs && refs.length > 0) return refs;
  return actorName ? [actorName] : [];
}

export interface TauInterval {
  start: number;
  end: number;
}

export interface TriggerLevelEvaluation {
  /** Whether the aggregated condition is true at tau = 0. */
  holdsNow: boolean;
  /** Earliest tau in [0, dt] where the level condition is true, or null. */
  firstTrueTau: number | null;
  /** Earliest false→true transition in [0, dt], or null. */
  risingTau: number | null;
  /** Earliest true→false transition in [0, dt], or null. */
  fallingTau: number | null;
  /** Truth intervals within [0, dt], merged and sorted. */
  intervals: TauInterval[];
}

export function relativeDistanceKind(type: string | undefined): RelativeDistanceKind {
  const lower = (type ?? '').toLowerCase();
  if (lower.includes('longitudinal')) return 'longitudinal';
  if (lower.includes('lateral')) return 'lateral';
  return 'euclid';
}

export function isStructurallyImpossibleTrigger(trigger: ScenarioTrigger | null): boolean {
  if (!trigger) return true;
  if (!Number.isFinite(trigger.value)) return true;
  if (trigger.kind === 'distance') {
    const pos = trigger.position;
    return !pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y);
  }
  if (trigger.kind === 'relativeDistance') return !trigger.targetRef;
  return false;
}

function axisVector(kind: RelativeDistanceKind, heading: number): Vec2 {
  if (kind === 'longitudinal') return { x: Math.cos(heading), y: Math.sin(heading) };
  return { x: -Math.sin(heading), y: Math.cos(heading) };
}

function normalizeIntervals(raw: readonly TauInterval[], dt: number): TauInterval[] {
  const horizon = Math.max(0, dt);
  const clipped: TauInterval[] = [];
  for (const iv of raw) {
    if (!Number.isFinite(iv.start) || !Number.isFinite(iv.end)) continue;
    if (iv.end < -SIM_EPS || iv.start > horizon + SIM_EPS) continue;
    const start = Math.max(0, iv.start);
    const end = Math.min(horizon, iv.end);
    if (end < start - SIM_EPS) continue;
    clipped.push({ start, end: Math.max(start, end) });
  }
  clipped.sort((a, b) => a.start - b.start);
  const merged: TauInterval[] = [];
  for (const iv of clipped) {
    const last = merged[merged.length - 1];
    if (last && iv.start <= last.end + SIM_EPS) {
      if (iv.end > last.end) last.end = iv.end;
    } else {
      merged.push({ ...iv });
    }
  }
  return merged;
}

function intersectIntervals(a: readonly TauInterval[], b: readonly TauInterval[]): TauInterval[] {
  const out: TauInterval[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    const start = Math.max(a[i]!.start, b[j]!.start);
    const end = Math.min(a[i]!.end, b[j]!.end);
    if (end >= start - SIM_EPS) out.push({ start, end: Math.max(start, end) });
    if (a[i]!.end < b[j]!.end) i += 1;
    else j += 1;
  }
  return out;
}

function quadraticDistanceIntervals(
  rel0: Vec2,
  relVel: Vec2,
  threshold: number,
  rule: TriggerRule,
  dt: number,
): TauInterval[] {
  if (!Number.isFinite(threshold)) return [];
  if (rule === 'lessOrEqual' && threshold < 0) return [];
  if (rule === 'greaterOrEqual' && threshold <= 0) return [{ start: 0, end: dt }];
  const T2 = threshold * threshold;
  const A = relVel.x * relVel.x + relVel.y * relVel.y;
  const B = 2 * (rel0.x * relVel.x + rel0.y * relVel.y);
  const C = rel0.x * rel0.x + rel0.y * rel0.y;
  if (A <= 1e-18) {
    const holds = rule === 'lessOrEqual' ? C <= T2 : C >= T2;
    return holds ? [{ start: 0, end: dt }] : [];
  }
  const disc = B * B - 4 * A * (C - T2);
  if (disc < 0) {
    // A > 0 and no real roots: q(tau) - T² stays positive everywhere.
    return rule === 'lessOrEqual' ? [] : [{ start: 0, end: dt }];
  }
  const root = Math.sqrt(Math.max(disc, 0));
  const tau1 = (-B - root) / (2 * A);
  const tau2 = (-B + root) / (2 * A);
  if (rule === 'lessOrEqual') return normalizeIntervals([{ start: tau1, end: tau2 }], dt);
  if (tau2 - tau1 <= SIM_EPS) return [{ start: 0, end: dt }];
  return normalizeIntervals(
    [
      { start: 0, end: tau1 },
      { start: tau2, end: dt },
    ],
    dt,
  );
}

function absLinearIntervals(
  c0: number,
  c1: number,
  threshold: number,
  rule: TriggerRule,
  dt: number,
): TauInterval[] {
  if (!Number.isFinite(c0) || !Number.isFinite(c1) || !Number.isFinite(threshold)) return [];
  if (rule === 'lessOrEqual' && threshold < 0) return [];
  if (rule === 'greaterOrEqual' && threshold <= 0) return [{ start: 0, end: dt }];
  if (Math.abs(c1) <= 1e-12) {
    const holds =
      rule === 'lessOrEqual'
        ? Math.abs(c0) <= threshold + SIM_EPS
        : Math.abs(c0) >= threshold - SIM_EPS;
    return holds ? [{ start: 0, end: dt }] : [];
  }
  const rA = (-threshold - c0) / c1;
  const rB = (threshold - c0) / c1;
  const lo = Math.min(rA, rB);
  const hi = Math.max(rA, rB);
  if (rule === 'lessOrEqual') return normalizeIntervals([{ start: lo, end: hi }], dt);
  if (hi - lo <= SIM_EPS) return [{ start: 0, end: dt }];
  return normalizeIntervals(
    [
      { start: 0, end: lo },
      { start: hi, end: dt },
    ],
    dt,
  );
}

function simulationTimeIntervals(
  trigger: ScenarioTrigger,
  time: number,
  dt: number,
): TauInterval[] {
  const value = trigger.value;
  if (!Number.isFinite(value)) return [];
  if (trigger.rule === 'lessOrEqual') {
    return normalizeIntervals([{ start: 0, end: value - time }], dt);
  }
  return normalizeIntervals([{ start: value - time, end: dt }], dt);
}

function subjectConditionIntervals(
  trigger: ScenarioTrigger,
  kin: TriggerKinematics,
  time: number,
  dt: number,
): TauInterval[] {
  if (!Number.isFinite(trigger.value)) return [];
  if (trigger.kind === 'simulationTime') return simulationTimeIntervals(trigger, time, dt);
  if (trigger.kind === 'distance') {
    const pos = trigger.position;
    if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y)) return [];
    const rel0 = { x: kin.ownerPos.x - pos.x, y: kin.ownerPos.y - pos.y };
    return quadraticDistanceIntervals(rel0, kin.ownerVel, trigger.value, trigger.rule, dt);
  }
  if (!trigger.targetRef || !kin.targetPos) return [];
  const rel0 = { x: kin.ownerPos.x - kin.targetPos.x, y: kin.ownerPos.y - kin.targetPos.y };
  const relVel = { x: kin.ownerVel.x - kin.targetVel.x, y: kin.ownerVel.y - kin.targetVel.y };
  const kind = relativeDistanceKind(trigger.relativeDistanceType);
  if (kind === 'euclid') {
    return quadraticDistanceIntervals(rel0, relVel, trigger.value, trigger.rule, dt);
  }
  if (kin.targetHeading === null || !Number.isFinite(kin.targetHeading)) return [];
  const axis = axisVector(kind, kin.targetHeading);
  const c0 = rel0.x * axis.x + rel0.y * axis.y;
  const c1 = relVel.x * axis.x + relVel.y * axis.y;
  return absLinearIntervals(c0, c1, trigger.value, trigger.rule, dt);
}

/**
 * Evaluate a trigger condition over `[time, time + dt]` for one or more triggering
 * entities. `any` takes the union of per-entity truth intervals, `all` their
 * intersection; a null subject (unresolved ref) contributes no intervals.
 */
export function evaluateTriggerLevel(
  trigger: ScenarioTrigger,
  subjects: ReadonlyArray<TriggerKinematics | null>,
  time: number,
  dt: number,
  prevHolds = false,
): TriggerLevelEvaluation {
  const horizon = Math.max(0, dt);
  let intervals: TauInterval[];
  if (trigger.kind === 'simulationTime') {
    intervals = simulationTimeIntervals(trigger, time, horizon);
  } else if (subjects.length === 0) {
    intervals = [];
  } else {
    const perSubject = subjects.map((kin) =>
      kin ? subjectConditionIntervals(trigger, kin, time, horizon) : [],
    );
    if (trigger.triggeringEntitiesRule === 'all') {
      let acc = perSubject[0]!.map((iv) => ({ ...iv }));
      for (let i = 1; i < perSubject.length && acc.length > 0; i += 1) {
        acc = intersectIntervals(acc, perSubject[i]!);
      }
      intervals = acc;
    } else {
      intervals = normalizeIntervals(perSubject.flat(), horizon);
    }
  }
  const holdsNow = intervals.length > 0 && intervals[0]!.start <= SIM_EPS;
  const firstTrueTau = intervals.length > 0 ? intervals[0]!.start : null;
  let risingTau: number | null = null;
  let fallingTau: number | null = null;
  if (holdsNow && !prevHolds) risingTau = 0;
  if (!holdsNow && prevHolds) fallingTau = 0;
  for (const iv of intervals) {
    if (iv.start > SIM_EPS && (risingTau === null || iv.start < risingTau)) {
      risingTau = iv.start;
    }
    if (iv.end < horizon - SIM_EPS && (fallingTau === null || iv.end < fallingTau)) {
      fallingTau = iv.end;
    }
  }
  return { holdsNow, firstTrueTau, risingTau, fallingTau, intervals };
}

/** Current scalar value of the trigger condition (distance or time), or null when unevaluable. */
export function triggerValueNow(
  trigger: ScenarioTrigger,
  kin: TriggerKinematics,
  time: number,
): number | null {
  if (trigger.kind === 'simulationTime') return time;
  if (trigger.kind === 'distance') {
    const pos = trigger.position;
    if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y)) return null;
    return Math.hypot(kin.ownerPos.x - pos.x, kin.ownerPos.y - pos.y);
  }
  if (!trigger.targetRef || !kin.targetPos) return null;
  const relX = kin.ownerPos.x - kin.targetPos.x;
  const relY = kin.ownerPos.y - kin.targetPos.y;
  const kind = relativeDistanceKind(trigger.relativeDistanceType);
  if (kind === 'euclid') return Math.hypot(relX, relY);
  if (kin.targetHeading === null || !Number.isFinite(kin.targetHeading)) return null;
  const axis = axisVector(kind, kin.targetHeading);
  return Math.abs(relX * axis.x + relY * axis.y);
}

export function conditionHolds(value: number, trigger: ScenarioTrigger): boolean {
  if (!Number.isFinite(value) || !Number.isFinite(trigger.value)) return false;
  return trigger.rule === 'lessOrEqual'
    ? value <= trigger.value + SIM_EPS
    : value >= trigger.value - SIM_EPS;
}

function scalarHolds(value: number, threshold: number, rule: TriggerRule): boolean {
  return rule === 'lessOrEqual' ? value <= threshold + SIM_EPS : value >= threshold - SIM_EPS;
}

function solveQuadraticCrossing(
  rel0: Vec2,
  relVel: Vec2,
  threshold: number,
  rule: TriggerRule,
  dt: number,
): number | null {
  const A = relVel.x * relVel.x + relVel.y * relVel.y;
  const B = 2 * (rel0.x * relVel.x + rel0.y * relVel.y);
  const C = rel0.x * rel0.x + rel0.y * rel0.y;
  const v2 = threshold * threshold;
  if (rule === 'lessOrEqual') {
    if (threshold < 0) return null;
    if (C <= v2 + SIM_EPS) return 0;
    if (A <= 1e-18) return null;
    const disc = B * B - 4 * A * (C - v2);
    if (disc < 0) return null;
    const root = Math.sqrt(disc);
    const r1 = (-B - root) / (2 * A);
    const r2 = (-B + root) / (2 * A);
    if (r2 < -SIM_EPS) return null;
    const tau = Math.max(0, r1);
    return tau <= dt + SIM_EPS ? Math.min(tau, dt) : null;
  }
  if (threshold <= 0) return 0;
  if (C >= v2 - SIM_EPS) return 0;
  if (A <= 1e-18) return null;
  const disc = B * B - 4 * A * (C - v2);
  if (disc < 0) return null;
  const root = Math.sqrt(disc);
  const r2 = (-B + root) / (2 * A);
  if (r2 < -SIM_EPS) return null;
  const tau = Math.max(0, r2);
  return tau <= dt + SIM_EPS ? Math.min(tau, dt) : null;
}

function solveAbsLinearCrossing(
  c0: number,
  c1: number,
  threshold: number,
  rule: TriggerRule,
  dt: number,
): number | null {
  if (!Number.isFinite(c0) || !Number.isFinite(c1) || !Number.isFinite(threshold)) return null;
  if (Math.abs(c1) <= 1e-12) return null;
  if (scalarHolds(Math.abs(c0), threshold, rule)) return 0;
  if (rule === 'lessOrEqual' && threshold < 0) return null;
  if (rule === 'greaterOrEqual' && threshold <= 0) return 0;
  const roots = [(threshold - c0) / c1, (-threshold - c0) / c1]
    .filter((r) => r >= -SIM_EPS && r <= dt + SIM_EPS)
    .sort((a, b) => a - b);
  for (const root of roots) {
    const tau = Math.min(Math.max(root, 0), dt);
    if (scalarHolds(Math.abs(c0 + c1 * tau), threshold, rule)) return tau;
  }
  return null;
}

function evaluateDistanceTrigger(
  trigger: ScenarioTrigger,
  kin: TriggerKinematics,
  time: number,
  dt: number,
): TriggerEvaluation {
  const pos = trigger.position;
  if (
    !pos ||
    !Number.isFinite(pos.x) ||
    !Number.isFinite(pos.y) ||
    !Number.isFinite(trigger.value)
  ) {
    return { holdsNow: false, crossingTime: null };
  }
  const rel0 = { x: kin.ownerPos.x - pos.x, y: kin.ownerPos.y - pos.y };
  const tau = solveQuadraticCrossing(rel0, kin.ownerVel, trigger.value, trigger.rule, dt);
  return { holdsNow: false, crossingTime: tau === null ? null : time + tau };
}

function evaluateRelativeDistanceTrigger(
  trigger: ScenarioTrigger,
  kin: TriggerKinematics,
  time: number,
  dt: number,
): TriggerEvaluation {
  if (!trigger.targetRef || !kin.targetPos || !Number.isFinite(trigger.value)) {
    return { holdsNow: false, crossingTime: null };
  }
  const kind = relativeDistanceKind(trigger.relativeDistanceType);
  const rel0 = { x: kin.ownerPos.x - kin.targetPos.x, y: kin.ownerPos.y - kin.targetPos.y };
  const relVel = { x: kin.ownerVel.x - kin.targetVel.x, y: kin.ownerVel.y - kin.targetVel.y };
  let tau: number | null;
  if (kind === 'euclid') {
    tau = solveQuadraticCrossing(rel0, relVel, trigger.value, trigger.rule, dt);
  } else {
    if (kin.targetHeading === null || !Number.isFinite(kin.targetHeading)) {
      return { holdsNow: false, crossingTime: null };
    }
    const axis = axisVector(kind, kin.targetHeading);
    const c0 = rel0.x * axis.x + rel0.y * axis.y;
    const c1 = relVel.x * axis.x + relVel.y * axis.y;
    tau = solveAbsLinearCrossing(c0, c1, trigger.value, trigger.rule, dt);
  }
  return { holdsNow: false, crossingTime: tau === null ? null : time + tau };
}

/**
 * Evaluate an event trigger at `time` and, when not already true, find the earliest
 * crossing within `[time, time + dt]` using linearised actor velocities.
 */
export function evaluateEventTrigger(
  trigger: ScenarioTrigger,
  kin: TriggerKinematics,
  time: number,
  dt: number,
): TriggerEvaluation {
  const now = triggerValueNow(trigger, kin, time);
  if (now !== null && conditionHolds(now, trigger)) {
    return { holdsNow: true, crossingTime: null };
  }
  if (trigger.kind === 'simulationTime') {
    if (!Number.isFinite(trigger.value)) return { holdsNow: false, crossingTime: null };
    if (trigger.rule === 'greaterOrEqual') {
      if (trigger.value <= time + SIM_EPS) return { holdsNow: true, crossingTime: null };
      if (trigger.value <= time + dt + SIM_EPS) {
        return { holdsNow: false, crossingTime: Math.max(time, trigger.value) };
      }
    }
    return { holdsNow: false, crossingTime: null };
  }
  if (trigger.kind === 'distance') return evaluateDistanceTrigger(trigger, kin, time, dt);
  return evaluateRelativeDistanceTrigger(trigger, kin, time, dt);
}
