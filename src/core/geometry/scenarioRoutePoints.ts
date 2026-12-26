import type { WorldPoint } from '@/types/scenario';

/** Same 2D tolerance the scenario store uses for routing waypoint endpoints. */
export function sameRoutePoint(a: WorldPoint, b: WorldPoint): boolean {
  return (
    Number.isFinite(a.x) &&
    Number.isFinite(a.y) &&
    Number.isFinite(b.x) &&
    Number.isFinite(b.y) &&
    Math.hypot(a.x - b.x, a.y - b.y) <= 1e-3
  );
}
