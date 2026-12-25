import type { Projection } from '@/io/proto/projection';
import type { ScenarioDoc, WorldPoint } from '@/types/scenario';

function convertPoint(p: WorldPoint, from: Projection, to: Projection): WorldPoint {
  const lonLat = from.toLonLat(p.z === undefined ? { x: p.x, y: p.y } : { x: p.x, y: p.y, z: p.z });
  const next = to.fromLonLat(lonLat);
  return { ...p, x: next.x, y: next.y };
}

/**
 * Re-project every world-space coordinate in a scenario document from one
 * projection to another while preserving geographic positions. Mutates
 * normalized fields only; callers run it inside `mutateScenarioDoc` so raw
 * JSON is patched and re-derived with uid stability.
 */
export function reprojectScenarioDoc(doc: ScenarioDoc, from: Projection, to: Projection): boolean {
  doc.ego = {
    ...doc.ego,
    ...(doc.ego.start ? { start: convertPoint(doc.ego.start, from, to) } : {}),
    ...(doc.ego.end ? { end: convertPoint(doc.ego.end, from, to) } : {}),
    waypoints: doc.ego.waypoints.map((point) => convertPoint(point, from, to)),
    ...(doc.ego.parkingPoint ? { parkingPoint: convertPoint(doc.ego.parkingPoint, from, to) } : {}),
  };
  doc.obstacles = doc.obstacles.map((obstacle) => ({
    ...obstacle,
    position: convertPoint(obstacle.position, from, to),
    trajectory: obstacle.trajectory.map((vertex) => ({
      ...vertex,
      ...convertPoint(vertex, from, to),
    })),
    events: obstacle.events.map((event) =>
      event.trigger?.position
        ? {
            ...event,
            trigger: {
              ...event.trigger,
              position: convertPoint(event.trigger.position, from, to),
            },
          }
        : event,
    ),
  }));
  doc.trafficLights = doc.trafficLights.map((light) => ({
    ...light,
    location: convertPoint(light.location, from, to),
  }));
  return true;
}
