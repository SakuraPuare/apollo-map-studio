import { describe, expect, it } from 'vitest';
import {
  DEFAULT_EGO_IDM,
  DEFAULT_NPC_IDM,
  idmAcceleration,
  idmConfigFromIntelligent,
  stepIdmSpeed,
} from '../idm';

describe('IDM constants', () => {
  it('exposes the agreed ego defaults and a sane NPC default', () => {
    expect(DEFAULT_EGO_IDM).toEqual({
      maxAccel: 2.5,
      comfortDecel: 2,
      maxDecel: 5,
      timeHeadway: 1.5,
      minGap: 2,
      delta: 4,
    });
    expect(DEFAULT_NPC_IDM.maxAccel).toBeGreaterThan(0);
    expect(DEFAULT_NPC_IDM.comfortDecel).toBeGreaterThan(0);
    expect(DEFAULT_NPC_IDM.maxDecel).toBeGreaterThan(0);
    expect(DEFAULT_NPC_IDM.delta).toBe(4);
  });
});

describe('idmAcceleration', () => {
  it('accelerates toward the desired speed on a free road', () => {
    expect(idmAcceleration(0, 10, null, DEFAULT_EGO_IDM)).toBeCloseTo(2.5);
    const cruising = idmAcceleration(5, 10, null, DEFAULT_EGO_IDM);
    expect(cruising).toBeGreaterThan(0);
    expect(cruising).toBeLessThanOrEqual(DEFAULT_EGO_IDM.maxAccel);
    expect(idmAcceleration(10, 10, null, DEFAULT_EGO_IDM)).toBeCloseTo(0);
    const over = idmAcceleration(15, 10, null, DEFAULT_EGO_IDM);
    expect(over).toBeLessThan(0);
    expect(over).toBeGreaterThanOrEqual(-DEFAULT_EGO_IDM.maxDecel);
  });

  it('decelerates for a slower leader ahead', () => {
    const free = idmAcceleration(10, 10, null, DEFAULT_EGO_IDM);
    const closing = idmAcceleration(10, 10, { gap: 60, speed: 0 }, DEFAULT_EGO_IDM);
    expect(closing).toBeLessThan(free);
    expect(closing).toBeLessThan(0);
    expect(closing).toBeGreaterThan(-DEFAULT_EGO_IDM.maxDecel);
    expect(idmAcceleration(10, 10, { gap: 5, speed: 0 }, DEFAULT_EGO_IDM)).toBe(-5);
  });

  it('brakes at maxDecel when the leader gap is zero or negative', () => {
    expect(idmAcceleration(10, 10, { gap: 0, speed: 5 }, DEFAULT_EGO_IDM)).toBe(-5);
    expect(idmAcceleration(10, 10, { gap: -2, speed: 5 }, DEFAULT_EGO_IDM)).toBe(-5);
  });

  it('brakes to zero when the desired speed is zero', () => {
    expect(idmAcceleration(5, 0, null, DEFAULT_EGO_IDM)).toBe(-5);
    expect(idmAcceleration(5, -1, null, DEFAULT_EGO_IDM)).toBe(-5);
    expect(idmAcceleration(0, 0, null, DEFAULT_EGO_IDM)).toBe(0);
    let speed = 5;
    speed = stepIdmSpeed(speed, idmAcceleration(speed, 0, null, DEFAULT_EGO_IDM), 0.5);
    expect(speed).toBeCloseTo(2.5);
    speed = stepIdmSpeed(speed, idmAcceleration(speed, 0, null, DEFAULT_EGO_IDM), 0.5);
    expect(speed).toBeCloseTo(0);
  });

  it('guards non-finite inputs and config fields', () => {
    expect(Number.isFinite(idmAcceleration(Number.NaN, 10, null, DEFAULT_EGO_IDM))).toBe(true);
    expect(Number.isFinite(idmAcceleration(5, Number.NaN, null, DEFAULT_EGO_IDM))).toBe(true);
    const noLeader = idmAcceleration(5, 10, null, DEFAULT_EGO_IDM);
    expect(
      idmAcceleration(5, 10, { gap: Number.POSITIVE_INFINITY, speed: 0 }, DEFAULT_EGO_IDM),
    ).toBeCloseTo(noLeader);
    expect(
      Number.isFinite(idmAcceleration(5, 10, { gap: 10, speed: Number.NaN }, DEFAULT_EGO_IDM)),
    ).toBe(true);
    const broken = {
      maxAccel: Number.NaN,
      comfortDecel: Number.NaN,
      maxDecel: Number.NaN,
      timeHeadway: Number.NaN,
      minGap: Number.NaN,
      delta: Number.NaN,
    };
    expect(idmAcceleration(0, 10, null, broken)).toBeCloseTo(DEFAULT_EGO_IDM.maxAccel);
    const result = idmAcceleration(10, 10, { gap: 5, speed: 0 }, DEFAULT_EGO_IDM);
    expect(result).toBeGreaterThanOrEqual(-DEFAULT_EGO_IDM.maxDecel);
    expect(result).toBeLessThanOrEqual(DEFAULT_EGO_IDM.maxAccel);
  });
});

describe('stepIdmSpeed', () => {
  it('integrates speed and clamps it at zero', () => {
    expect(stepIdmSpeed(10, 2, 1)).toBeCloseTo(12);
    expect(stepIdmSpeed(10, -5, 10)).toBe(0);
    expect(stepIdmSpeed(5, 1, 0)).toBe(5);
    expect(stepIdmSpeed(5, 1, Number.NaN)).toBe(5);
    expect(stepIdmSpeed(Number.NaN, 1, 1)).toBeCloseTo(1);
    expect(stepIdmSpeed(5, Number.NaN, 1)).toBe(5);
  });
});

describe('idmConfigFromIntelligent', () => {
  it('returns the NPC defaults when the block is missing', () => {
    expect(idmConfigFromIntelligent()).toEqual(DEFAULT_NPC_IDM);
    expect(idmConfigFromIntelligent({})).toEqual({
      ...DEFAULT_NPC_IDM,
      maxDecel: DEFAULT_NPC_IDM.comfortDecel,
    });
  });

  it('maps positive/absolute accelerations and safe distances', () => {
    const cfg = idmConfigFromIntelligent({
      maxAcceleration: 3,
      comfortDeceleration: -1.5,
      maxDeceleration: -6,
      safeDistanceMin: 2,
      safeDistanceMax: 4,
    });
    expect(cfg).toEqual({
      maxAccel: 3,
      comfortDecel: 1.5,
      maxDecel: 6,
      timeHeadway: 1.5,
      minGap: 3,
      delta: 4,
    });
  });

  it('falls back sensibly for partial configs', () => {
    const minOnly = idmConfigFromIntelligent({ safeDistanceMin: 1.5 });
    expect(minOnly.minGap).toBe(1.5);
    expect(minOnly.maxAccel).toBe(DEFAULT_NPC_IDM.maxAccel);
    expect(minOnly.comfortDecel).toBe(DEFAULT_NPC_IDM.comfortDecel);
    expect(minOnly.maxDecel).toBe(DEFAULT_NPC_IDM.comfortDecel);

    const maxOnly = idmConfigFromIntelligent({ safeDistanceMax: 5, maxDeceleration: 4 });
    expect(maxOnly.minGap).toBe(5);
    expect(maxOnly.maxDecel).toBe(4);

    const zeros = idmConfigFromIntelligent({
      maxAcceleration: 0,
      comfortDeceleration: 0,
      maxDeceleration: 0,
      safeDistanceMin: Number.NaN,
    });
    expect(zeros.maxAccel).toBe(DEFAULT_NPC_IDM.maxAccel);
    expect(zeros.comfortDecel).toBe(DEFAULT_NPC_IDM.comfortDecel);
    expect(zeros.maxDecel).toBe(DEFAULT_NPC_IDM.comfortDecel);
    expect(zeros.minGap).toBe(DEFAULT_NPC_IDM.minGap);
  });
});
