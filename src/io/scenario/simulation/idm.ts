import type { IdmConfig, IdmLeader, IntelligentObstacleConfig } from './types';

export const DEFAULT_EGO_IDM: IdmConfig = {
  maxAccel: 2.5,
  comfortDecel: 2,
  maxDecel: 5,
  timeHeadway: 1.5,
  minGap: 2,
  delta: 4,
};

export const DEFAULT_NPC_IDM: IdmConfig = {
  maxAccel: 2,
  comfortDecel: 2,
  maxDecel: 5,
  timeHeadway: 1.5,
  minGap: 2,
  delta: 4,
};

function positive(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback;
}

function absPositive(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value !== 0
    ? Math.abs(value)
    : fallback;
}

function nonNegative(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;
}

function sanitizeConfig(cfg: IdmConfig): IdmConfig {
  return {
    maxAccel: positive(cfg.maxAccel, DEFAULT_EGO_IDM.maxAccel),
    comfortDecel: positive(cfg.comfortDecel, DEFAULT_EGO_IDM.comfortDecel),
    maxDecel: positive(cfg.maxDecel, DEFAULT_EGO_IDM.maxDecel),
    timeHeadway: nonNegative(cfg.timeHeadway, DEFAULT_EGO_IDM.timeHeadway),
    minGap: nonNegative(cfg.minGap, DEFAULT_EGO_IDM.minGap),
    delta: positive(cfg.delta, DEFAULT_EGO_IDM.delta),
  };
}

/**
 * Standard Intelligent Driver Model acceleration, clamped to the configured
 * acceleration range. `leader` is the nearest in-lane vehicle ahead, if any.
 */
export function idmAcceleration(
  speed: number,
  desiredSpeed: number,
  leader: IdmLeader | null,
  cfg: IdmConfig,
): number {
  const c = sanitizeConfig(cfg);
  const v = Number.isFinite(speed) ? Math.max(0, speed) : 0;
  const v0 = Number.isFinite(desiredSpeed) ? desiredSpeed : 0;
  if (v0 <= 0) return v <= 0 ? 0 : -c.maxDecel;
  const free = c.maxAccel * (1 - Math.pow(v / v0, c.delta));
  let accel = free;
  if (leader && Number.isFinite(leader.gap)) {
    const gap = leader.gap;
    if (gap <= 0) return -c.maxDecel;
    const leaderSpeed = Number.isFinite(leader.speed) ? Math.max(0, leader.speed) : 0;
    const desiredGap =
      c.minGap +
      Math.max(
        0,
        v * c.timeHeadway + (v * (v - leaderSpeed)) / (2 * Math.sqrt(c.maxAccel * c.comfortDecel)),
      );
    accel -= c.maxAccel * Math.pow(desiredGap / gap, 2);
  }
  if (!Number.isFinite(accel)) return accel > 0 ? c.maxAccel : -c.maxDecel;
  return Math.min(c.maxAccel, Math.max(-c.maxDecel, accel));
}

/** Advance speed with one explicit-Euler IDM step, clamped to >= 0. */
export function stepIdmSpeed(speed: number, accel: number, dt: number): number {
  const v = Number.isFinite(speed) ? Math.max(0, speed) : 0;
  const a = Number.isFinite(accel) ? accel : 0;
  const step = Number.isFinite(dt) && dt > 0 ? dt : 0;
  const next = v + a * step;
  if (!Number.isFinite(next)) return a < 0 ? 0 : v;
  return Math.max(0, next);
}

function safeDistanceMinGap(cfg: IntelligentObstacleConfig, fallback: number): number {
  const min =
    typeof cfg.safeDistanceMin === 'number' && Number.isFinite(cfg.safeDistanceMin)
      ? Math.max(0, cfg.safeDistanceMin)
      : undefined;
  const max =
    typeof cfg.safeDistanceMax === 'number' && Number.isFinite(cfg.safeDistanceMax)
      ? Math.max(0, cfg.safeDistanceMax)
      : undefined;
  if (min !== undefined && max !== undefined) return (min + max) / 2;
  if (min !== undefined) return min;
  if (max !== undefined) return max;
  return fallback;
}

/** Derive an IDM configuration from the scenario's intelligentObstacleConfig block. */
export function idmConfigFromIntelligent(cfg?: IntelligentObstacleConfig): IdmConfig {
  if (!cfg) return { ...DEFAULT_NPC_IDM };
  const maxAccel = absPositive(cfg.maxAcceleration, DEFAULT_NPC_IDM.maxAccel);
  const comfortDecel = absPositive(cfg.comfortDeceleration, DEFAULT_NPC_IDM.comfortDecel);
  const maxDecel = absPositive(cfg.maxDeceleration, comfortDecel);
  return {
    maxAccel,
    comfortDecel,
    maxDecel,
    timeHeadway: DEFAULT_NPC_IDM.timeHeadway,
    minGap: safeDistanceMinGap(cfg, DEFAULT_NPC_IDM.minGap),
    delta: DEFAULT_NPC_IDM.delta,
  };
}
