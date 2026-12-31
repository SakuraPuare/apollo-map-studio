import type { Curve, CurveSegment, LineSegment, ApolloPolygon } from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import { polylineLengthMeters } from '@/utils/geo';
import { DEG_TO_M } from './projection';

const MIN_HEADING_DELTA_M = 1e-9;

/**
 * Start heading of a polyline in local ENU meters (radians, CCW from +x/east).
 * Skips coincident leading points; returns 0 when no non-degenerate direction
 * exists.
 */
export function polylineStartHeading(points: readonly GeoPoint[]): number {
  const first = points[0];
  if (!first || points.length < 2) return 0;
  const cosLat = Math.cos((first.y * Math.PI) / 180);
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]!;
    const next = points[i]!;
    const dx = (next.x - prev.x) * cosLat * DEG_TO_M;
    const dy = (next.y - prev.y) * DEG_TO_M;
    if (Math.hypot(dx, dy) > MIN_HEADING_DELTA_M) return Math.atan2(dy, dx);
  }
  return 0;
}

/**
 * Build a single-segment curve with real Apollo segment metadata:
 * `s = 0`, `start_position = first point`, `heading` = start heading (radians)
 * and `length` = polyline length in meters. Official maps populate all of
 * these on lane/stop-line/road-edge segments; emitting zeros breaks consumers
 * that read segment length/heading.
 */
export function pointsToCurve(points: GeoPoint[]): Curve {
  const seg: CurveSegment = {
    lineSegment: { points } as LineSegment,
    s: 0,
    startPosition: points[0] ?? { x: 0, y: 0 },
    heading: polylineStartHeading(points),
    length: polylineLengthMeters(points),
  };
  return { segments: [seg] };
}

export function pointsToPolygon(points: GeoPoint[]): ApolloPolygon {
  return { points };
}
