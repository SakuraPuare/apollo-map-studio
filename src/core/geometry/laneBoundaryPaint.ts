import type { BoundaryLineType, LaneBoundaryTypeEntry, LaneEntity } from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import type { LngLat } from './interpolate';
import { offsetPolylineDeg } from './apolloCompile';
import { curvePoints, explicitLaneBoundaryEdges } from './apolloCompile/laneBoundaryGeometry';
import { DEG_TO_M } from './laneJunctions/internal';

export type LaneBoundarySide = 'left' | 'right';

export interface LaneBoundaryPaintHit {
  laneId: string;
  side: LaneBoundarySide;
  s: number;
  distanceMeters: number;
}

export interface LaneBoundaryPaintOptions {
  maxDistanceMeters?: number;
  /** Paint only this s-range on the hit side; omitted paints the segment at hit.s. */
  range?: { startS: number; endS: number };
}

const DEFAULT_MAX_DISTANCE_METERS = 8;
const EPSILON_S = 1e-4;

function offsetBoundarySide(
  centerPoints: GeoPoint[],
  samples: LaneEntity['leftSamples'] | LaneEntity['rightSamples'],
  side: LaneBoundarySide,
): GeoPoint[] {
  const width = samples[0]?.width ?? 0;
  if (Math.abs(width) <= 1e-9) return centerPoints;
  return offsetPolylineDeg(centerPoints, width, side);
}

function boundaryPointsPair(lane: LaneEntity): { left: GeoPoint[]; right: GeoPoint[] } {
  const centerPoints = curvePoints(lane.centralCurve);
  const explicit = explicitLaneBoundaryEdges(lane, centerPoints);
  if (explicit) return explicit;

  if (centerPoints.length < 2) return { left: [], right: [] };
  return {
    left: offsetBoundarySide(centerPoints, lane.leftSamples, 'left'),
    right: offsetBoundarySide(centerPoints, lane.rightSamples, 'right'),
  };
}

function closestSOnPolyline(
  points: GeoPoint[],
  target: LngLat,
): { s: number; distanceMeters: number; lengthMeters: number } | null {
  if (points.length < 2) return null;
  let latSum = 0;
  for (const point of points) latSum += point.y;
  const avgLat = latSum / points.length;
  const cosLat = Math.cos((avgLat * Math.PI) / 180);
  const targetX = target[0] * cosLat * DEG_TO_M;
  const targetY = target[1] * DEG_TO_M;
  let accumulated = 0;
  let best: { s: number; distanceMeters: number } | null = null;
  let ax = points[0]!.x * cosLat * DEG_TO_M;
  let ay = points[0]!.y * DEG_TO_M;

  for (let i = 0; i < points.length - 1; i++) {
    const next = points[i + 1]!;
    const bx = next.x * cosLat * DEG_TO_M;
    const by = next.y * DEG_TO_M;
    const vx = bx - ax;
    const vy = by - ay;
    const lenSq = vx * vx + vy * vy;
    const len = Math.sqrt(lenSq);
    if (len <= 1e-9) {
      ax = bx;
      ay = by;
      continue;
    }

    const rawT = ((targetX - ax) * vx + (targetY - ay) * vy) / lenSq;
    const t = Math.max(0, Math.min(1, rawT));
    const closestX = ax + vx * t;
    const closestY = ay + vy * t;
    const distanceMeters = Math.hypot(targetX - closestX, targetY - closestY);
    const s = accumulated + len * t;
    if (!best || distanceMeters < best.distanceMeters) best = { s, distanceMeters };
    accumulated += len;
    ax = bx;
    ay = by;
  }

  if (!best) return null;
  return { ...best, lengthMeters: accumulated };
}

function normalizeBoundaryTypes(
  entries: LaneBoundaryTypeEntry[],
  lengthMeters: number,
): LaneBoundaryTypeEntry[] {
  if (entries.length === 0) return [];
  const sorted = entries
    .map((entry) => ({
      ...entry,
      s: Math.max(0, Math.min(lengthMeters, entry.s ?? 0)),
      types: [...entry.types],
    }))
    .sort((a, b) => (a.s ?? 0) - (b.s ?? 0));

  const merged: LaneBoundaryTypeEntry[] = [];
  for (const entry of sorted) {
    const last = merged[merged.length - 1];
    if (last && Math.abs((last.s ?? 0) - (entry.s ?? 0)) <= EPSILON_S) {
      merged[merged.length - 1] = entry;
    } else {
      merged.push(entry);
    }
  }
  return merged;
}

function sameTypes(a: BoundaryLineType[], b: BoundaryLineType[]): boolean {
  return a.length === b.length && a.every((type, index) => type === b[index]);
}

function collapseBoundaryTypes(entries: LaneBoundaryTypeEntry[]): LaneBoundaryTypeEntry[] {
  return entries.filter((entry, index) => {
    const prev = entries[index - 1];
    return !prev || !sameTypes(prev.types, entry.types);
  });
}

export function setLaneBoundaryTypeAtS(
  lane: LaneEntity,
  side: LaneBoundarySide,
  s: number,
  type: BoundaryLineType,
): LaneEntity {
  const boundary = side === 'left' ? lane.leftBoundary : lane.rightBoundary;
  const lengthMeters = Math.max(0, boundary.length ?? lane.length ?? s);
  const clampedS = Math.max(0, Math.min(lengthMeters, s));
  const entries = normalizeBoundaryTypes(boundary.boundaryType, Math.max(lengthMeters, clampedS));
  const nextType: BoundaryLineType[] = [type];

  let nextEntries: LaneBoundaryTypeEntry[];
  if (entries.length === 0) {
    nextEntries = [{ s: 0, types: nextType }];
  } else {
    nextEntries = [...entries];
    if (clampedS <= EPSILON_S) {
      nextEntries[0] = { s: 0, types: nextType };
    } else {
      const exactIndex = nextEntries.findIndex(
        (entry) => Math.abs((entry.s ?? 0) - clampedS) <= EPSILON_S,
      );
      if (exactIndex >= 0) {
        nextEntries[exactIndex] = { s: nextEntries[exactIndex]!.s, types: nextType };
      } else {
        nextEntries.push({ s: clampedS, types: nextType });
        nextEntries.sort((a, b) => (a.s ?? 0) - (b.s ?? 0));
      }
    }
  }

  const collapsed = collapseBoundaryTypes(nextEntries);

  const nextBoundary = { ...boundary, boundaryType: collapsed };
  return side === 'left'
    ? { ...lane, leftBoundary: nextBoundary }
    : { ...lane, rightBoundary: nextBoundary };
}

export function setLaneBoundaryType(
  lane: LaneEntity,
  side: LaneBoundarySide,
  type: BoundaryLineType,
): LaneEntity {
  const boundary = side === 'left' ? lane.leftBoundary : lane.rightBoundary;
  const nextBoundary = { ...boundary, boundaryType: [{ s: 0, types: [type] }] };
  return side === 'left'
    ? { ...lane, leftBoundary: nextBoundary }
    : { ...lane, rightBoundary: nextBoundary };
}

function paintBoundaryPoint(
  entries: LaneBoundaryTypeEntry[],
  s: number,
  types: BoundaryLineType[],
): LaneBoundaryTypeEntry[] {
  if (s <= EPSILON_S) return [{ s: 0, types }, ...entries.slice(1)];
  const exactIndex = entries.findIndex((entry) => Math.abs((entry.s ?? 0) - s) <= EPSILON_S);
  if (exactIndex >= 0) {
    return entries.map((entry, index) => (index === exactIndex ? { ...entry, types } : entry));
  }
  const next = [...entries, { s, types }];
  next.sort((a, b) => (a.s ?? 0) - (b.s ?? 0));
  return next;
}

function paintBoundaryRange(
  entries: LaneBoundaryTypeEntry[],
  lo: number,
  hi: number,
  lengthMeters: number,
  types: BoundaryLineType[],
): LaneBoundaryTypeEntry[] {
  const before = entries.filter((entry) => (entry.s ?? 0) < lo - EPSILON_S);
  const suffix = entries.filter((entry) => (entry.s ?? 0) >= hi - EPSILON_S);
  let activeAtEnd: LaneBoundaryTypeEntry | undefined;
  for (const entry of entries) {
    if ((entry.s ?? 0) <= hi + EPSILON_S) activeAtEnd = entry;
    else break;
  }
  const next = [...before, { s: lo, types }];
  if (suffix.length > 0) {
    if ((suffix[0]!.s ?? 0) > hi + EPSILON_S && activeAtEnd) {
      next.push({ s: hi, types: [...activeAtEnd.types] });
    }
    next.push(...suffix);
  } else if (hi < lengthMeters - EPSILON_S && activeAtEnd) {
    next.push({ s: hi, types: [...activeAtEnd.types] });
  }
  return next;
}

/**
 * Paint `type` over the s-range [startS, endS] on one boundary side.
 *
 * Multi-entry boundaries keep their entries outside the range and restore the
 * original type at endS when the range ends inside a segment (a zero-length
 * range paints from startS to the next entry). Single-entry boundaries stay
 * single-entry (equivalent to `setLaneBoundaryType`) because the type is
 * uniform over the side and the Inspector/export model one entry.
 */
export function setLaneBoundaryTypeRange(
  lane: LaneEntity,
  side: LaneBoundarySide,
  startS: number,
  endS: number,
  type: BoundaryLineType,
): LaneEntity {
  const boundary = side === 'left' ? lane.leftBoundary : lane.rightBoundary;
  const lengthMeters = Math.max(0, boundary.length ?? lane.length ?? Math.max(startS, endS));
  const entries = normalizeBoundaryTypes(
    boundary.boundaryType,
    Math.max(lengthMeters, startS, endS),
  );
  const lo = Math.max(0, Math.min(lengthMeters, Math.min(startS, endS)));
  const hi = Math.max(0, Math.min(lengthMeters, Math.max(startS, endS)));
  const nextType: BoundaryLineType[] = [type];

  const nextEntries =
    entries.length <= 1 || (lo <= EPSILON_S && hi >= lengthMeters - EPSILON_S)
      ? [{ s: 0, types: nextType }]
      : hi - lo <= EPSILON_S
        ? paintBoundaryPoint(entries, lo, nextType)
        : paintBoundaryRange(entries, lo, hi, lengthMeters, nextType);

  const collapsed = collapseBoundaryTypes(normalizeBoundaryTypes(nextEntries, lengthMeters));
  const nextBoundary = { ...boundary, boundaryType: collapsed };
  return side === 'left'
    ? { ...lane, leftBoundary: nextBoundary }
    : { ...lane, rightBoundary: nextBoundary };
}

export function findLaneBoundaryPaintHit(
  lanes: Iterable<LaneEntity>,
  point: LngLat,
  options: LaneBoundaryPaintOptions = {},
): LaneBoundaryPaintHit | null {
  const maxDistanceMeters = options.maxDistanceMeters ?? DEFAULT_MAX_DISTANCE_METERS;
  let best: LaneBoundaryPaintHit | null = null;

  for (const lane of lanes) {
    const boundaries = boundaryPointsPair(lane);
    for (const side of ['left', 'right'] as const) {
      const match = closestSOnPolyline(side === 'left' ? boundaries.left : boundaries.right, point);
      if (!match || match.distanceMeters > maxDistanceMeters) continue;
      if (!best || match.distanceMeters < best.distanceMeters) {
        best = {
          laneId: lane.id,
          side,
          s: match.s,
          distanceMeters: match.distanceMeters,
        };
      }
    }
  }

  return best;
}

export function paintLaneBoundaryTypeAtPoint(
  lane: LaneEntity,
  point: LngLat,
  type: BoundaryLineType,
  options: LaneBoundaryPaintOptions = {},
): { lane: LaneEntity; hit: LaneBoundaryPaintHit } | null {
  const hit = findLaneBoundaryPaintHit([lane], point, options);
  if (!hit) return null;
  const { range } = options;
  return {
    lane: setLaneBoundaryTypeRange(
      lane,
      hit.side,
      range ? range.startS : hit.s,
      range ? range.endS : hit.s,
      type,
    ),
    hit,
  };
}
