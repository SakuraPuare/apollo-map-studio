import type { MapEntity } from '@/types/entities';
import type { WorldPoint } from '@/types/scenario';
import { buildLaneNetwork, planEgoLaneRoute } from './simulation/laneNetwork';

export interface EgoRoutePlan {
  kind: 'lanes' | 'straight';
  /** Intermediate world-meter waypoints; empty for straight fallback. */
  waypoints: WorldPoint[];
  laneIds: string[];
}

/**
 * Plan an ego route through the map's lane successor graph, honoring
 * start → waypoints → end order (Apollo routingRequest waypoints may repeat
 * start/end; the lane planner dedupes those). Falls back to straight (no
 * waypoints) when no lane path connects the targets.
 */
export function planEgoRoute(
  entities: ReadonlyMap<string, MapEntity>,
  start: WorldPoint,
  end: WorldPoint,
  waypoints: WorldPoint[] = [],
): EgoRoutePlan {
  const straight: EgoRoutePlan = { kind: 'straight', waypoints: [], laneIds: [] };
  const lanes = buildLaneNetwork(entities);
  if (lanes.lanes.size === 0) return straight;
  const route = planEgoLaneRoute(lanes, start, end, waypoints);
  if (!route) return straight;
  return { kind: 'lanes', waypoints: route.points, laneIds: route.laneIds };
}
