/**
 * Scenario obstacle handle geometry (world meters, pure functions).
 *
 * Shares the obstacle box / heading-arrow convention from scenarioProjection:
 *   - heading h = 0 points +x; local +x is forward, local +y is left.
 *   - the rotate handle sits on local +y (left of the box), outside its edge,
 *     mirroring the map editor's rect rotate handle (half-extent + 18% margin).
 *   - therefore the center→handle direction is h + π/2. Dragging maps the
 *     pointer direction back by subtracting π/2 so the heading arrow follows
 *     the pointer: handle(h) → pointer → h (round-trip).
 */
import type { WorldPoint } from '@/types/scenario';

const TWO_PI = Math.PI * 2;
const MIN_POINTER_DISTANCE = 1e-6;

/** Wrap heading to (-π, π] (matches the map editor's atan2 range). */
export function normalizeHeading(h: number): number {
  if (!Number.isFinite(h)) return 0;
  const wrapped = ((((h + Math.PI) % TWO_PI) + TWO_PI) % TWO_PI) - Math.PI;
  return wrapped === -Math.PI ? Math.PI : wrapped;
}

/**
 * Distance from the obstacle center to the rotate handle, in meters.
 *
 * `minGapMeters` is a screen-space minimum gap converted to world meters by
 * the caller (see `HANDLE_MIN_GAP_PX` + `metersPerPixel`), so small obstacles
 * keep the handle clear of the box at every zoom. Non-finite values are
 * treated as 0.
 */
export function obstacleRotateHandleOffset(
  length: number,
  width: number,
  minGapMeters = 0,
): number {
  const l = Number.isFinite(length) ? Math.max(length, 0) : 0;
  const w = Number.isFinite(width) ? Math.max(width, 0) : 0;
  const gap = Number.isFinite(minGapMeters) ? Math.max(minGapMeters, 0) : 0;
  return w / 2 + Math.max(Math.max(l, w) * 0.18, gap);
}

/** Rotate-handle world position for an obstacle pose (local +y side). */
export function obstacleRotateHandlePosition(
  position: WorldPoint,
  length: number,
  width: number,
  minGapMeters = 0,
): WorldPoint {
  const h = Number.isFinite(position.h) ? (position.h as number) : 0;
  const offset = obstacleRotateHandleOffset(length, width, minGapMeters);
  return {
    x: position.x - Math.sin(h) * offset,
    y: position.y + Math.cos(h) * offset,
  };
}

/**
 * Heading implied by dragging the rotate handle to `pointer`.
 * Returns null when the pointer is non-finite or sits on the obstacle center
 * (direction undefined).
 */
export function obstacleHeadingFromRotatePointer(
  center: { x: number; y: number },
  pointer: { x: number; y: number },
): number | null {
  const dx = pointer.x - center.x;
  const dy = pointer.y - center.y;
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return null;
  if (Math.hypot(dx, dy) < MIN_POINTER_DISTANCE) return null;
  return normalizeHeading(Math.atan2(dy, dx) - Math.PI / 2);
}

/** Heading arrow shaft length (meters), shared by line and arrowhead rendering. */
export function obstacleHeadingArrowLength(length: number): number {
  return Math.max((Number.isFinite(length) ? length : 0) / 2 + 1, 1.5);
}

/** New obstacle position after dragging the body with a fixed pointer grab offset. */
export function obstaclePositionFromBodyDrag(
  base: WorldPoint,
  grabOffset: { x: number; y: number },
  pointer: { x: number; y: number },
): WorldPoint | null {
  const x = pointer.x - grabOffset.x;
  const y = pointer.y - grabOffset.y;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return { ...base, x, y };
}
