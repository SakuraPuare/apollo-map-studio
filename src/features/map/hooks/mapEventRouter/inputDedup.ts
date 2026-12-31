import type * as maplibregl from 'maplibre-gl';

/**
 * Only near-identical duplicate DOM events should collapse. Wider tolerances
 * (previously 4 px / 350 ms) swallowed deliberate clicks on densely packed
 * vertices; distinct clicks keep both anchors, and the browser's own
 * double-click gesture is handled by detail >= 2 + the dblclick distance check.
 */
const DUPLICATE_PX_TOLERANCE = 1;
const DUPLICATE_MS_WINDOW = 50;

/** A dblclick commits only when it lands on (within ~3 px of) the last anchor. */
export const DBLCLICK_COMMIT_PX_TOLERANCE = 3;

export type InputSample = { x: number; y: number; ts: number };
export type ScreenPoint = { x: number; y: number };

export function sampleInput(e: maplibregl.MapMouseEvent): InputSample {
  return {
    x: e.point.x,
    y: e.point.y,
    ts: e.originalEvent.timeStamp,
  };
}

/**
 * The browser marks the 2nd (and later) click of a multi-click gesture with
 * `detail >= 2`. Those presses must not add another anchor; the matching
 * `dblclick` either commits on the last anchor or is ignored by distance.
 */
export function shouldIgnoreDrawPress(detail: number | undefined): boolean {
  return typeof detail === 'number' && detail >= 2;
}

/** Dedupe only duplicate DOM events for the same pixel in the same instant. */
export function isDuplicateInput(prev: InputSample | null, next: InputSample): boolean {
  if (!prev) return false;
  const dx = next.x - prev.x;
  const dy = next.y - prev.y;
  return Math.hypot(dx, dy) < DUPLICATE_PX_TOLERANCE && next.ts - prev.ts < DUPLICATE_MS_WINDOW;
}

/**
 * Distance-aware double-click commit: only treat the gesture as "finish this
 * shape" when the dblclick lands on the anchor that the first click placed.
 * A fast dblclick between two distinct nearby vertices stays a pair of anchors.
 */
export function shouldCommitOnDblClick(
  lastPoint: ScreenPoint | null,
  dblPoint: ScreenPoint,
): boolean {
  if (!lastPoint) return false;
  return (
    Math.hypot(dblPoint.x - lastPoint.x, dblPoint.y - lastPoint.y) <= DBLCLICK_COMMIT_PX_TOLERANCE
  );
}
