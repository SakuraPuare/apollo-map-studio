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
