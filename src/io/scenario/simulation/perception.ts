import type { WorldPoint } from '@/types/scenario';
import type {
  PerceptionActorState,
  PerceptionOverlay,
  PerceptionState,
  RealisticPerceptionConfig,
} from './types';

const FULL_CIRCLE_RAD = Math.PI * 2;
const DEFAULT_FOV_DEG = 120;
const DEFAULT_MISS_DURATION_MAX_S = 0.5;
const DEFAULT_MISS_DURATION_MIN_S = 0.1;

/** FNV-1a 32-bit hash. Deterministic across platforms and runs. */
function fnv1a(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Deterministic unit value in [0, 1) derived from a string key. */
function unitHash(key: string): number {
  return fnv1a(key) / 0x100000000;
}

function finitePositive(value: number | undefined): number | undefined {
  return value !== undefined && Number.isFinite(value) && value > 0 ? value : undefined;
}

/** Wrap an angle into (-π, π]. */
function normalizeAngle(angle: number): number {
  const twoPi = FULL_CIRCLE_RAD;
  let wrapped = angle % twoPi;
  if (wrapped > Math.PI) wrapped -= twoPi;
  if (wrapped <= -Math.PI) wrapped += twoPi;
  return wrapped;
}

export interface PerceptionActorInput {
  uid: string;
  position: WorldPoint;
  name?: string;
}

function defaultActorStates(
  actors: ReadonlyArray<PerceptionActorInput>,
): Map<string, PerceptionActorState> {
  const states = new Map<string, PerceptionActorState>();
  for (const actor of actors) {
    states.set(actor.uid, { detected: true, perceptionId: null });
  }
  return states;
}

interface PerceptionParams {
  rangeEnabled: boolean;
  rangeMin: number;
  rangeMax: number;
  fovAngle: number;
  missEnabled: boolean;
  missRate: number;
  missWindow: number;
  idSwitchEnabled: boolean;
  idRate: number;
  idSlot: number;
}

function finiteOr(value: number | undefined, fallback: number): number {
  return value !== undefined && Number.isFinite(value) ? value : fallback;
}

function finiteRate(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value) ? value : 0;
}

function resolveMissWindow(missCfg: RealisticPerceptionConfig['missDetection']): number {
  const max = finitePositive(missCfg?.durationMax) ?? DEFAULT_MISS_DURATION_MAX_S;
  const min = finitePositive(missCfg?.durationMin) ?? DEFAULT_MISS_DURATION_MIN_S;
  return Math.max(max, min);
}

function resolveIdInterval(idCfg: RealisticPerceptionConfig['idSwitch']): number {
  const intervalMin = finitePositive(idCfg?.intervalMin) ?? 1;
  const intervalMax = finitePositive(idCfg?.intervalMax) ?? intervalMin;
  return Math.min(intervalMin, intervalMax);
}

function resolveParams(cfg: RealisticPerceptionConfig, time: number): PerceptionParams {
  const detectionRange = cfg.detectionRange;
  const fovDeg = finiteOr(detectionRange?.fovAngle, DEFAULT_FOV_DEG);
  const missCfg = cfg.missDetection;
  const idCfg = cfg.idSwitch;

  return {
    rangeEnabled: detectionRange?.enabled !== false,
    rangeMin: finiteOr(detectionRange?.rangeMin, 0),
    rangeMax: finiteOr(detectionRange?.rangeMax, Infinity),
    fovAngle: (fovDeg * Math.PI) / 180,
    missEnabled: missCfg !== undefined && missCfg.enabled !== false,
    missRate: finiteRate(missCfg?.rate),
    missWindow: resolveMissWindow(missCfg),
    idSwitchEnabled: idCfg !== undefined && idCfg.enabled !== false,
    idRate: finiteRate(idCfg?.rate),
    idSlot: Math.floor(time / resolveIdInterval(idCfg)),
  };
}

function actorInView(
  ego: WorldPoint,
  egoHeading: number,
  position: WorldPoint,
  params: PerceptionParams,
): boolean {
  if (!params.rangeEnabled) return true;
  const dx = position.x - ego.x;
  const dy = position.y - ego.y;
  const distance = Math.hypot(dx, dy);
  if (distance < params.rangeMin || distance > params.rangeMax) return false;
  const bearing = Math.atan2(dy, dx);
  return Math.abs(normalizeAngle(bearing - egoHeading)) <= params.fovAngle / 2;
}

function evaluateActor(
  ego: WorldPoint,
  egoHeading: number,
  actor: PerceptionActorInput,
  time: number,
  params: PerceptionParams,
): PerceptionActorState {
  if (!actorInView(ego, egoHeading, actor.position, params)) {
    return { detected: false, perceptionId: null };
  }

  if (params.missEnabled && params.missRate > 0) {
    const missSlot = Math.floor(time / params.missWindow);
    if (unitHash(`${actor.uid}:miss:${missSlot}`) < params.missRate) {
      return { detected: false, perceptionId: null };
    }
  }

  let perceptionId: string | null = null;
  if (params.idSwitchEnabled && params.idRate > 0) {
    if (unitHash(`${actor.uid}:id:${params.idSlot}`) < params.idRate) {
      perceptionId = `${actor.name ?? actor.uid}#${params.idSlot}`;
    }
  }
  return { detected: true, perceptionId };
}

/**
 * Evaluate the deterministic preview of realisticPerceptionConfig.
 *
 * - Disabled/missing config or no ego → every actor is detected with no id switch.
 * - detectionRange gates actors by radial range and FOV half-angle (skipped when
 *   detectionRange.enabled === false).
 * - missDetection drops actors per deterministic hash(uid, window) for a window of
 *   max(durationMax ?? 0.5, durationMin ?? 0.1) seconds (per-window state is stable).
 * - idSwitch renames detected actors to `${name ?? uid}#${slot}` with slot = floor(t / interval),
 *   interval = intervalMin ?? 1, keyed by deterministic hash(uid, slot).
 */
export function evaluatePerception(
  ego: WorldPoint | null,
  egoHeading: number,
  actors: ReadonlyArray<PerceptionActorInput>,
  t: number,
  cfg?: RealisticPerceptionConfig,
): PerceptionState {
  if (ego === null || cfg === undefined || cfg.enabled === false) {
    return {
      enabled: false,
      rangeMin: 0,
      rangeMax: Infinity,
      fovAngle: FULL_CIRCLE_RAD,
      actors: defaultActorStates(actors),
    };
  }

  const time = Number.isFinite(t) ? t : 0;
  const params = resolveParams(cfg, time);
  const states = new Map<string, PerceptionActorState>();
  for (const actor of actors) {
    states.set(actor.uid, evaluateActor(ego, egoHeading, actor, time, params));
  }

  return {
    enabled: true,
    rangeMin: params.rangeMin,
    rangeMax: params.rangeMax,
    fovAngle: params.fovAngle,
    actors: states,
  };
}

/**
 * Traffic light visibility against scenario.detectDistance.
 * Missing/non-positive detectDistance or no ego → always detected.
 */
export function trafficLightDetected(
  ego: WorldPoint | null,
  tl: WorldPoint,
  detectDistance?: number,
): boolean {
  if (ego === null) return true;
  if (detectDistance === undefined || !Number.isFinite(detectDistance) || detectDistance <= 0) {
    return true;
  }
  return Math.hypot(tl.x - ego.x, tl.y - ego.y) <= detectDistance;
}

/** Build the render overlay payload from an evaluated perception state. */
export function perceptionOverlayFromState(
  ego: WorldPoint | null,
  egoHeading: number,
  state: PerceptionState,
): PerceptionOverlay {
  return {
    enabled: state.enabled,
    egoPosition: ego === null ? null : { x: ego.x, y: ego.y },
    egoHeading,
    fovAngle: state.fovAngle,
    rangeMin: state.rangeMin,
    rangeMax: state.rangeMax,
  };
}
