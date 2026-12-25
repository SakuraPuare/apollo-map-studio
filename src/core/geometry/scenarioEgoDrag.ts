/**
 * Scenario ego drag geometry (world meters, pure functions).
 *
 * The ego has three kinds of draggable points on the map: start, end, and
 * waypoints (by index). Feature properties carry `role` + optional `index`;
 * these helpers map those back to a drag target and apply immutable point
 * replacements. Mirrors the obstacle handle helpers in scenarioObstacleHandles.
 */
import type { ScenarioEgo, WorldPoint } from '@/types/scenario';

export type EgoDragTarget =
  { kind: 'start' } | { kind: 'end' } | { kind: 'waypoint'; index: number };

const POINT_EPS = 1e-3;

/** Same 2D tolerance the scenario store uses for routing waypoint endpoints. */
function samePoint2D(a: WorldPoint, b: WorldPoint): boolean {
  return (
    Number.isFinite(a.x) &&
    Number.isFinite(a.y) &&
    Number.isFinite(b.x) &&
    Number.isFinite(b.y) &&
    Math.hypot(a.x - b.x, a.y - b.y) <= POINT_EPS
  );
}

/** Keep routing waypoint endpoints in sync when start/end moves (x/y only). */
function syncWaypointEndpoints(
  waypoints: WorldPoint[],
  endpoint: WorldPoint | undefined,
  position: WorldPoint,
): WorldPoint[] {
  if (!endpoint) return waypoints;
  let changed = false;
  const next = waypoints.map((wp) => {
    if (!samePoint2D(wp, endpoint)) return wp;
    changed = true;
    return { ...wp, x: position.x, y: position.y };
  });
  return changed ? next : waypoints;
}

/** Map feature properties (role/index) → drag target. role is 'egoStart' | 'egoEnd' | 'egoWaypoint'. */
export function egoDragTargetFromFeature(role: unknown, index: unknown): EgoDragTarget | null {
  if (role === 'egoStart') return { kind: 'start' };
  if (role === 'egoEnd') return { kind: 'end' };
  if (role !== 'egoWaypoint') return null;
  // waypoint requires a non-negative integer index; anything else → null.
  if (typeof index !== 'number' || !Number.isInteger(index) || index < 0) return null;
  return { kind: 'waypoint', index };
}

/** World point for the given target, or null when a waypoint index is out of range. */
export function egoPointForTarget(ego: ScenarioEgo, target: EgoDragTarget): WorldPoint | null {
  if (target.kind === 'start') return ego.start ?? null;
  if (target.kind === 'end') return ego.end ?? null;
  return ego.waypoints[target.index] ?? null;
}

/** Immutable replace: returns a new ScenarioEgo with the target point replaced; invalid waypoint index returns ego unchanged. */
export function replaceEgoPoint(
  ego: ScenarioEgo,
  target: EgoDragTarget,
  position: WorldPoint,
): ScenarioEgo {
  if (target.kind === 'start') {
    return {
      ...ego,
      start: position,
      waypoints: syncWaypointEndpoints(ego.waypoints, ego.start, position),
    };
  }
  if (target.kind === 'end') {
    return {
      ...ego,
      end: position,
      waypoints: syncWaypointEndpoints(ego.waypoints, ego.end, position),
    };
  }
  if (target.index < 0 || target.index >= ego.waypoints.length) return ego;
  const old = ego.waypoints[target.index]!;
  const waypoints = ego.waypoints.slice();
  waypoints[target.index] = position;
  const next: ScenarioEgo = { ...ego, waypoints };
  const heading = typeof position.h === 'number' ? { h: position.h } : {};
  // Editing a waypoint that is also a route endpoint moves the ego start/end too.
  if (ego.start && samePoint2D(old, ego.start)) {
    next.start = { ...ego.start, x: position.x, y: position.y, ...heading };
  }
  if (ego.end && samePoint2D(old, ego.end)) {
    next.end = { ...ego.end, x: position.x, y: position.y, ...heading };
  }
  return next;
}

/** Pointer world position minus the grab offset captured at mousedown; preserves z/h/v from original. */
export function draggedEgoPoint(
  original: WorldPoint,
  grabOffset: { x: number; y: number },
  pointer: { x: number; y: number },
): WorldPoint {
  return {
    ...original,
    x: pointer.x - grabOffset.x,
    y: pointer.y - grabOffset.y,
  };
}
