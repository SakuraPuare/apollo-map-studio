import { describe, expect, it } from 'vitest';
import type { WorldPoint } from '@/types/scenario';
import {
  evaluatePerception,
  perceptionOverlayFromState,
  trafficLightDetected,
  type PerceptionActorInput,
} from '../perception';
import type { RealisticPerceptionConfig } from '../types';

const EGO: WorldPoint = { x: 0, y: 0 };
const FULL_CIRCLE = Math.PI * 2;

function actor(uid: string, x: number, y: number, name?: string): PerceptionActorInput {
  return { uid, position: { x, y }, ...(name === undefined ? {} : { name }) };
}

describe('evaluatePerception: disabled states', () => {
  it('returns full-circle detection when config is missing', () => {
    const state = evaluatePerception(EGO, 0, [actor('a', -10, 0)], 0);
    expect(state.enabled).toBe(false);
    expect(state.rangeMin).toBe(0);
    expect(state.rangeMax).toBe(Infinity);
    expect(state.fovAngle).toBe(FULL_CIRCLE);
    expect(state.actors.get('a')).toEqual({ detected: true, perceptionId: null });
  });

  it('returns full-circle detection when config is disabled or ego is null', () => {
    const cfg: RealisticPerceptionConfig = {
      enabled: false,
      detectionRange: { enabled: true, rangeMin: 100, rangeMax: 101, fovAngle: 1 },
      missDetection: { enabled: true, rate: 1 },
      idSwitch: { enabled: true, rate: 1 },
    };
    const disabled = evaluatePerception(EGO, 0, [actor('a', 0, 0, 'car')], 10, cfg);
    expect(disabled.enabled).toBe(false);
    expect(disabled.actors.get('a')).toEqual({ detected: true, perceptionId: null });

    const noEgo = evaluatePerception(null, 0, [actor('a', 0, 0, 'car')], 10, {
      ...cfg,
      enabled: true,
    });
    expect(noEgo.enabled).toBe(false);
    expect(noEgo.rangeMax).toBe(Infinity);
    expect(noEgo.actors.get('a')).toEqual({ detected: true, perceptionId: null });
  });
});

describe('evaluatePerception: range and FOV gating', () => {
  const cfg: RealisticPerceptionConfig = {
    enabled: true,
    detectionRange: { enabled: true, rangeMin: 5, rangeMax: 100, fovAngle: 90 },
  };

  it('gates actors by radial range and FOV half-angle', () => {
    const actors = [
      actor('inside', 10, 0),
      actor('edge', 10, 10),
      actor('outside', 10, 11),
      actor('behind', -10, 0),
      actor('tooClose', 3, 0),
      actor('tooFar', 101, 0),
    ];
    const state = evaluatePerception(EGO, 0, actors, 0, cfg);

    expect(state.enabled).toBe(true);
    expect(state.rangeMin).toBe(5);
    expect(state.rangeMax).toBe(100);
    expect(state.fovAngle).toBeCloseTo(Math.PI / 2, 12);

    expect(state.actors.get('inside')?.detected).toBe(true);
    expect(state.actors.get('edge')?.detected).toBe(true);
    expect(state.actors.get('outside')?.detected).toBe(false);
    expect(state.actors.get('behind')?.detected).toBe(false);
    expect(state.actors.get('tooClose')?.detected).toBe(false);
    expect(state.actors.get('tooFar')?.detected).toBe(false);
  });

  it('respects ego heading rotation', () => {
    const facingNorth = evaluatePerception(EGO, Math.PI / 2, [actor('north', 0, 20)], 0, cfg);
    expect(facingNorth.actors.get('north')?.detected).toBe(true);

    const facingNorthAtEast = evaluatePerception(EGO, Math.PI / 2, [actor('east', 20, 0)], 0, cfg);
    expect(facingNorthAtEast.actors.get('east')?.detected).toBe(false);
  });

  it('uses defaults when detectionRange fields are missing', () => {
    const state = evaluatePerception(
      EGO,
      0,
      [actor('ahead', 1000, 0), actor('behind', -1000, 0), actor('side', 0, 100)],
      0,
      { enabled: true },
    );
    expect(state.rangeMin).toBe(0);
    expect(state.rangeMax).toBe(Infinity);
    expect(state.fovAngle).toBeCloseTo((120 * Math.PI) / 180, 12);
    expect(state.actors.get('ahead')?.detected).toBe(true);
    expect(state.actors.get('behind')?.detected).toBe(false);
    expect(state.actors.get('side')?.detected).toBe(false);
  });

  it('treats a missing rangeMax as unbounded while honoring rangeMin', () => {
    const state = evaluatePerception(EGO, 0, [actor('near', 5, 0), actor('far', 1_000_000, 0)], 0, {
      enabled: true,
      detectionRange: { enabled: true, rangeMin: 10 },
    });
    expect(state.rangeMax).toBe(Infinity);
    expect(state.actors.get('near')?.detected).toBe(false);
    expect(state.actors.get('far')?.detected).toBe(true);
  });

  it('skips range and FOV gating when detectionRange.enabled is false', () => {
    const state = evaluatePerception(EGO, 0, [actor('behindFar', -1000, 0)], 0, {
      enabled: true,
      detectionRange: { enabled: false, rangeMin: 10, rangeMax: 20, fovAngle: 10 },
    });
    expect(state.actors.get('behindFar')?.detected).toBe(true);
    expect(state.rangeMin).toBe(10);
    expect(state.rangeMax).toBe(20);
    expect(state.fovAngle).toBeCloseTo((10 * Math.PI) / 180, 12);
  });
});

describe('evaluatePerception: missDetection', () => {
  it('always misses when rate is 1 and never when rate is 0', () => {
    const alwaysMiss: RealisticPerceptionConfig = {
      enabled: true,
      missDetection: { enabled: true, rate: 1 },
      idSwitch: { enabled: true, rate: 1, intervalMin: 2 },
    };
    const missed = evaluatePerception(EGO, 0, [actor('a', 10, 0, 'car')], 4, alwaysMiss);
    expect(missed.actors.get('a')).toEqual({ detected: false, perceptionId: null });

    const neverMiss: RealisticPerceptionConfig = {
      enabled: true,
      missDetection: { enabled: true, rate: 0 },
    };
    const detected = evaluatePerception(EGO, 0, [actor('a', 10, 0)], 4, neverMiss);
    expect(detected.actors.get('a')).toEqual({ detected: true, perceptionId: null });
  });

  it('is deterministic per uid and time window, and toggles across windows', () => {
    const cfg: RealisticPerceptionConfig = {
      enabled: true,
      missDetection: { enabled: true, rate: 0.5, durationMin: 0.1, durationMax: 0.5 },
    };
    const actors = [actor('a', 10, 0), actor('b', 12, 1)];

    // Same window (window = max(0.5, 0.1) = 0.5s): identical result.
    const early = evaluatePerception(EGO, 0, actors, 0.01, cfg);
    const late = evaluatePerception(EGO, 0, actors, 0.4, cfg);
    expect(late).toEqual(early);
    expect(evaluatePerception(EGO, 0, actors, 0.01, cfg)).toEqual(early);

    let missedCount = 0;
    let detectedCount = 0;
    for (let slot = 0; slot < 60; slot++) {
      const state = evaluatePerception(EGO, 0, actors, slot * 0.5 + 0.01, cfg);
      for (const input of actors) {
        const result = state.actors.get(input.uid);
        if (result?.detected) detectedCount++;
        else missedCount++;
        // A missed actor never carries a perception id.
        if (!result?.detected) expect(result?.perceptionId).toBeNull();
      }
    }
    expect(missedCount).toBeGreaterThan(0);
    expect(detectedCount).toBeGreaterThan(0);
  });

  it('does not apply when missDetection is disabled or missing', () => {
    const disabled: RealisticPerceptionConfig = {
      enabled: true,
      missDetection: { enabled: false, rate: 1 },
    };
    expect(
      evaluatePerception(EGO, 0, [actor('a', 10, 0)], 4, disabled).actors.get('a')?.detected,
    ).toBe(true);
    expect(
      evaluatePerception(EGO, 0, [actor('a', 10, 0)], 4, { enabled: true }).actors.get('a')
        ?.detected,
    ).toBe(true);
  });
});

describe('evaluatePerception: idSwitch', () => {
  it('renames detected actors using deterministic slot ids', () => {
    const cfg: RealisticPerceptionConfig = {
      enabled: true,
      idSwitch: { enabled: true, rate: 1, intervalMin: 2, intervalMax: 8 },
    };
    const named = evaluatePerception(EGO, 0, [actor('a1', 10, 0, 'car')], 5, cfg);
    expect(named.actors.get('a1')).toEqual({ detected: true, perceptionId: 'car#2' });

    const early = evaluatePerception(EGO, 0, [actor('a1', 10, 0, 'car')], 3.9, cfg);
    expect(early.actors.get('a1')).toEqual({ detected: true, perceptionId: 'car#1' });

    const unnamed = evaluatePerception(EGO, 0, [actor('x', 10, 0)], 0, cfg);
    expect(unnamed.actors.get('x')).toEqual({ detected: true, perceptionId: 'x#0' });
  });

  it('defaults the interval to 1s when intervalMin is missing', () => {
    const cfg: RealisticPerceptionConfig = {
      enabled: true,
      idSwitch: { enabled: true, rate: 1 },
    };
    const state = evaluatePerception(EGO, 0, [actor('a', 10, 0, 'car')], 7.8, cfg);
    expect(state.actors.get('a')?.perceptionId).toBe('car#7');
  });

  it('is deterministic and only switches a rate-sized share of slots', () => {
    const cfg: RealisticPerceptionConfig = {
      enabled: true,
      idSwitch: { enabled: true, rate: 0.5, intervalMin: 1, intervalMax: 4 },
    };
    const input = [actor('a', 10, 0, 'car')];

    let switched = 0;
    let stable = 0;
    for (let slot = 0; slot < 60; slot++) {
      const t = slot + 0.5;
      const first = evaluatePerception(EGO, 0, input, t, cfg);
      const second = evaluatePerception(EGO, 0, input, t, cfg);
      expect(second).toEqual(first);
      const id = first.actors.get('a')?.perceptionId;
      if (id === null) {
        stable++;
      } else {
        switched++;
        expect(id).toBe(`car#${slot}`);
      }
    }
    expect(switched).toBeGreaterThan(0);
    expect(stable).toBeGreaterThan(0);
  });

  it('does not assign perception ids to undetected actors', () => {
    const cfg: RealisticPerceptionConfig = {
      enabled: true,
      detectionRange: { enabled: true, rangeMin: 0, rangeMax: 100, fovAngle: 60 },
      idSwitch: { enabled: true, rate: 1, intervalMin: 1 },
    };
    const state = evaluatePerception(EGO, 0, [actor('behind', -10, 0, 'car')], 1, cfg);
    expect(state.actors.get('behind')).toEqual({ detected: false, perceptionId: null });
  });

  it('returns null ids when idSwitch rate is 0 or disabled', () => {
    const zeroRate: RealisticPerceptionConfig = {
      enabled: true,
      idSwitch: { enabled: true, rate: 0, intervalMin: 1 },
    };
    expect(
      evaluatePerception(EGO, 0, [actor('a', 10, 0, 'car')], 3, zeroRate).actors.get('a'),
    ).toEqual({
      detected: true,
      perceptionId: null,
    });

    const disabled: RealisticPerceptionConfig = {
      enabled: true,
      idSwitch: { enabled: false, rate: 1, intervalMin: 1 },
    };
    expect(
      evaluatePerception(EGO, 0, [actor('a', 10, 0, 'car')], 3, disabled).actors.get('a'),
    ).toEqual({
      detected: true,
      perceptionId: null,
    });
  });
});

describe('trafficLightDetected', () => {
  it('is always detected without a positive detectDistance or without ego', () => {
    expect(trafficLightDetected(EGO, { x: 1000, y: 0 })).toBe(true);
    expect(trafficLightDetected(EGO, { x: 1000, y: 0 }, 0)).toBe(true);
    expect(trafficLightDetected(EGO, { x: 1000, y: 0 }, -5)).toBe(true);
    expect(trafficLightDetected(null, { x: 1000, y: 0 }, 1)).toBe(true);
  });

  it('compares Euclidean distance against detectDistance', () => {
    expect(trafficLightDetected(EGO, { x: 3, y: 4 }, 5)).toBe(true);
    expect(trafficLightDetected(EGO, { x: -3, y: -4 }, 5)).toBe(true);
    expect(trafficLightDetected(EGO, { x: 3, y: 4 }, 4.9)).toBe(false);
    expect(trafficLightDetected({ x: 10, y: 10 }, { x: 13, y: 14 }, 5)).toBe(true);
  });
});

describe('perceptionOverlayFromState', () => {
  it('copies state fields and ego position into the overlay', () => {
    const ego: WorldPoint = { x: 1, y: 2, z: 3 };
    const cfg: RealisticPerceptionConfig = {
      enabled: true,
      detectionRange: { enabled: true, rangeMin: 2, rangeMax: 50, fovAngle: 90 },
    };
    const state = evaluatePerception(ego, 0.5, [actor('a', 10, 2)], 0, cfg);
    const overlay = perceptionOverlayFromState(ego, 0.5, state);

    expect(overlay).toEqual({
      enabled: true,
      egoPosition: { x: 1, y: 2 },
      egoHeading: 0.5,
      fovAngle: state.fovAngle,
      rangeMin: 2,
      rangeMax: 50,
    });
    expect(overlay.egoPosition).not.toBe(ego);
  });

  it('preserves disabled state and null ego', () => {
    const state = evaluatePerception(null, 1.2, [], 0);
    expect(perceptionOverlayFromState(null, 1.2, state)).toEqual({
      enabled: false,
      egoPosition: null,
      egoHeading: 1.2,
      fovAngle: FULL_CIRCLE,
      rangeMin: 0,
      rangeMax: Infinity,
    });
  });
});
