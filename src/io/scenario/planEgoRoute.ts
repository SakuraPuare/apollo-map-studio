import type { LaneEntity } from '@/types/apollo';
import type { GeoPoint, MapEntity } from '@/types/entities';
import type { WorldPoint } from '@/types/scenario';
import { curvePoints } from '@/core/geometry/primitives';

export interface EgoRoutePlan {
  kind: 'lanes' | 'straight';
  /** Intermediate world-meter waypoints; empty for straight fallback. */
  waypoints: WorldPoint[];
  laneIds: string[];
}

function dist2(a: { x: number; y: number }, b: { x: number; y: number }): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

function nearestIndex(points: GeoPoint[], target: WorldPoint): number {
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < points.length; i += 1) {
    const d = dist2(points[i]!, target);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return best;
}

interface LanePathData {
  lane: LaneEntity;
  points: GeoPoint[];
}

/**
 * Plan an ego route from start to end through the map's lane successor graph.
 * Picks the lane nearest the ego start, walks successors to the lane nearest the
 * ego end, and returns the centerline slice between them. Falls back to a
 * straight line (no waypoints) when no lane path connects them.
 */
export function planEgoRoute(
  entities: ReadonlyMap<string, MapEntity>,
  start: WorldPoint,
  end: WorldPoint,
): EgoRoutePlan {
  const straight: EgoRoutePlan = { kind: 'straight', waypoints: [], laneIds: [] };
  const lanes = new Map<string, LanePathData>();
  for (const entity of entities.values()) {
    if (entity.entityType !== 'lane') continue;
    const points = curvePoints(entity.centralCurve).filter(
      (p) => Number.isFinite(p.x) && Number.isFinite(p.y),
    );
    if (points.length >= 2) lanes.set(entity.id, { lane: entity, points });
  }
  if (lanes.size === 0) return straight;

  let startId: string | null = null;
  let endId: string | null = null;
  let bestStart = Infinity;
  let bestEnd = Infinity;
  for (const [id, { points }] of lanes) {
    const ds = dist2(points[0]!, start);
    if (ds < bestStart) {
      bestStart = ds;
      startId = id;
    }
    const de = dist2(points[points.length - 1]!, end);
    if (de < bestEnd) {
      bestEnd = de;
      endId = id;
    }
  }
  if (!startId || !endId) return straight;

  const queue: string[] = [startId];
  const parent = new Map<string, string | null>([[startId, null]]);
  let found = false;
  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === endId) {
      found = true;
      break;
    }
    const successors = lanes.get(current)?.lane.successorIds ?? [];
    for (const next of successors) {
      if (!lanes.has(next) || parent.has(next)) continue;
      parent.set(next, current);
      queue.push(next);
    }
  }
  if (!found) return straight;

  const pathIds: string[] = [];
  for (let at: string | null = endId; at !== null; at = parent.get(at) ?? null) {
    pathIds.push(at);
  }
  pathIds.reverse();

  const line: GeoPoint[] = [];
  for (const id of pathIds) {
    for (const point of lanes.get(id)!.points) {
      const last = line[line.length - 1];
      if (last && dist2(last, point) < 1e-12) continue;
      line.push(point);
    }
  }
  if (line.length < 2) return straight;

  const startIndex = nearestIndex(line, start);
  const endIndex = nearestIndex(line, end);
  if (endIndex <= startIndex) return straight;

  return {
    kind: 'lanes',
    waypoints: line.slice(startIndex, endIndex + 1).map((p) => ({ x: p.x, y: p.y })),
    laneIds: pathIds,
  };
}
