import { pointsToCurve } from '@/core/geometry/apolloCompile/conversions';
import { curvePoints } from '@/core/geometry/apolloCompile/laneBoundaryGeometry';
import {
  stopLineAnchorAndHeading,
  syncTemplateDerivedSignalGeometry,
} from '@/core/geometry/apolloCompile/signalTemplate';
import { metersToDegLat, metersToDegLng } from '@/utils/geo';
import { signInfoTypeOptions, type SignalFormValues } from '@/utils/schemas';
import type { SignalEntity, SignInfoType, SubsignalType } from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import { arraysShallowEqual } from './formSync';
import { replaceCurvePoints } from './geometryPointsModel';

export type SignInfoFlag = (typeof signInfoTypeOptions)[number];

const SIGN_INFO_TYPE_SET: ReadonlySet<string> = new Set(signInfoTypeOptions);

/** Default length of a newly added stop-line curve (m) — one lane width. */
const NEW_STOP_LINE_LENGTH_M = 3.5;

/** Step between added stop-line curves along the stop-line direction (m). */
const NEW_STOP_LINE_STEP_M = 3.5;

function signInfoFlagsFromEntity(entity: SignalEntity): SignInfoFlag[] {
  const result: SignInfoFlag[] = [];
  for (const s of entity.signInfo) {
    if (SIGN_INFO_TYPE_SET.has(s.type)) result.push(s.type as SignInfoFlag);
  }
  return result;
}

export function signalFormValuesFromEntity(entity: SignalEntity): SignalFormValues {
  return { type: entity.type, signInfo: signInfoFlagsFromEntity(entity) };
}

export function applySignalFormValuesToEntity(
  entity: SignalEntity,
  value: Partial<SignalFormValues>,
): SignalEntity | null {
  let next: SignalEntity = entity;
  if (value.type && value.type !== entity.type) {
    next = { ...next, type: value.type };
  }
  if (value.signInfo !== undefined) {
    const nextFlags = value.signInfo.filter((t): t is SignInfoFlag => typeof t === 'string');
    const liveFlags = next.signInfo.map((s) => s.type);
    if (!arraysShallowEqual(nextFlags, liveFlags)) {
      next = { ...next, signInfo: nextFlags.map((t) => ({ type: t as SignInfoType })) };
    }
  }
  if (next === entity) return null;
  if (next.type !== entity.type) {
    // Changing the layout type must not wipe imported boundary/subsignals;
    // template-derived (or missing) pieces follow the new layout.
    return syncTemplateDerivedSignalGeometry(entity, next);
  }
  return next;
}

export function applySignalSubsignalTypeToEntity(
  entity: SignalEntity,
  index: number,
  type: SubsignalType,
): SignalEntity | null {
  const current = entity.subsignals[index];
  if (!current || current.type === type) return null;
  const subsignals = entity.subsignals.map((s, i) => (i === index ? { ...s, type } : s));
  return { ...entity, subsignals };
}

export function applySignalSubsignalIdToEntity(
  entity: SignalEntity,
  index: number,
  id: string,
): SignalEntity | null {
  const current = entity.subsignals[index];
  if (!current || current.id === id) return null;
  const subsignals = entity.subsignals.map((s, i) => (i === index ? { ...s, id } : s));
  return { ...entity, subsignals };
}

export type SubsignalLocationAxis = 'x' | 'y' | 'z';

export function applySignalSubsignalLocationToEntity(
  entity: SignalEntity,
  index: number,
  axis: SubsignalLocationAxis,
  value: number | undefined,
): SignalEntity | null {
  const current = entity.subsignals[index];
  if (!current) return null;
  const location: { x?: number; y?: number; z?: number } = current.location
    ? { ...current.location }
    : {};
  if (value === undefined) {
    if (current.location === undefined) return null;
    if (axis === 'z') {
      if (location.z === undefined) return null;
      delete location.z;
    } else {
      const next = { ...current };
      delete next.location;
      const subsignals = entity.subsignals.map((s, i) => (i === index ? next : s));
      return { ...entity, subsignals };
    }
  } else {
    if (current.location?.[axis] === value) return null;
    location[axis] = value;
  }
  const nextLocation = {
    x: location.x ?? 0,
    y: location.y ?? 0,
    ...(location.z !== undefined ? { z: location.z } : {}),
  };
  const subsignals = entity.subsignals.map((s, i) =>
    i === index ? { ...s, location: nextLocation } : s,
  );
  return { ...entity, subsignals };
}

/**
 * Rebuild one signal stop-line curve from numeric vertices. Derived boundary /
 * subsignals follow the new geometry when they were template-derived; custom
 * imported geometry stays untouched.
 */
export function updateSignalStopLinePoints(
  entity: SignalEntity,
  curveIndex: number,
  points: readonly GeoPoint[],
): SignalEntity | null {
  const stopLines = replaceCurvePoints(entity.stopLines, curveIndex, points);
  if (!stopLines) return null;
  const next: SignalEntity = { ...withoutSignalSource(entity), stopLines };
  return syncTemplateDerivedSignalGeometry(entity, next);
}

function signalStopLineSeed(entity: SignalEntity): { anchor: GeoPoint; heading: number } {
  for (let i = entity.stopLines.length - 1; i >= 0; i--) {
    const ah = stopLineAnchorAndHeading(curvePoints(entity.stopLines[i]));
    if (ah) return ah;
  }
  const boundaryPoints = entity.boundary.points;
  if (boundaryPoints.length === 0) {
    return { anchor: { x: 0, y: 0 }, heading: 0 };
  }
  let sx = 0;
  let sy = 0;
  for (const point of boundaryPoints) {
    sx += point.x;
    sy += point.y;
  }
  return {
    anchor: { x: sx / boundaryPoints.length, y: sy / boundaryPoints.length },
    heading: 0,
  };
}

/** Straight 2-point stop line near the signal, stepped along the stop-line
 *  direction so repeated adds sit side by side instead of stacking. */
function defaultStopLinePoints(entity: SignalEntity): GeoPoint[] {
  const { anchor, heading } = signalStopLineSeed(entity);
  const halfLength = NEW_STOP_LINE_LENGTH_M / 2;
  const step = NEW_STOP_LINE_STEP_M * entity.stopLines.length;
  const dirX = Math.cos(heading) * metersToDegLng(anchor.y);
  const dirY = Math.sin(heading) * metersToDegLat();
  const cx = anchor.x + dirX * step;
  const cy = anchor.y + dirY * step;
  return [
    { x: cx - dirX * halfLength, y: cy - dirY * halfLength },
    { x: cx + dirX * halfLength, y: cy + dirY * halfLength },
  ];
}

function withoutSignalSource(entity: SignalEntity): SignalEntity {
  if (entity._source === undefined) return entity;
  const next: SignalEntity = { ...entity };
  delete next._source;
  return next;
}

/**
 * Append a straight 2-point stop line near the signal/lane. Derived boundary /
 * subsignals are refreshed; imported custom geometry is preserved. The old
 * bezier source handles only describe the first curve, so they are dropped
 * once multiple curves must be edited through the generic handle set.
 */
export function addSignalStopLine(entity: SignalEntity): SignalEntity {
  const stopLines = [...entity.stopLines, pointsToCurve(defaultStopLinePoints(entity))];
  const next: SignalEntity = { ...withoutSignalSource(entity), stopLines };
  return syncTemplateDerivedSignalGeometry(entity, next);
}

/**
 * Remove one stop-line curve. Derived boundary / subsignals follow the new
 * first curve; imported custom geometry is preserved. Returns null for an
 * out-of-range index.
 */
export function removeSignalStopLine(entity: SignalEntity, index: number): SignalEntity | null {
  if (index < 0 || index >= entity.stopLines.length) return null;
  const stopLines = entity.stopLines.filter((_, i) => i !== index);
  const next: SignalEntity = { ...withoutSignalSource(entity), stopLines };
  return syncTemplateDerivedSignalGeometry(entity, next);
}
