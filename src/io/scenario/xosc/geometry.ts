export interface PolylinePoint {
  x: number;
  y: number;
}

export interface PolylineEvaluation {
  x: number;
  y: number;
  h: number;
}

/** Evaluate a polyline at arc length `s` (meters), optionally offset laterally by `t` (left positive). */
export function evaluatePolyline(
  points: readonly PolylinePoint[],
  s: number,
  t = 0,
): PolylineEvaluation | null {
  if (points.length === 0) return null;
  if (points.length === 1) {
    const only = points[0];
    if (!only) return null;
    return { x: only.x, y: only.y, h: 0 };
  }
  let remaining = Math.max(0, s);
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (!a || !b) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = Math.hypot(dx, dy);
    if (length < 1e-9) continue;
    const isLast = i === points.length - 2;
    if (remaining <= length || isLast) {
      const ratio = Math.min(1, remaining / length);
      const heading = Math.atan2(dy, dx);
      const x = a.x + dx * ratio - Math.sin(heading) * t;
      const y = a.y + dy * ratio + Math.cos(heading) * t;
      return { x, y, h: heading };
    }
    remaining -= length;
  }
  const last = points[points.length - 1];
  return last ? { x: last.x, y: last.y, h: 0 } : null;
}

/** Arc length of the nearest point on the polyline to (px, py). */
export function projectOntoPolyline(
  points: readonly PolylinePoint[],
  px: number,
  py: number,
): number {
  if (points.length <= 1) return 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  let bestS = 0;
  let accumulated = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (!a || !b) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lengthSquared = dx * dx + dy * dy;
    const length = Math.sqrt(lengthSquared);
    let ratio = 0;
    if (lengthSquared > 1e-12) {
      ratio = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / lengthSquared));
    }
    const cx = a.x + dx * ratio;
    const cy = a.y + dy * ratio;
    const distance = Math.hypot(px - cx, py - cy);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestS = accumulated + ratio * length;
    }
    accumulated += length;
  }
  return bestS;
}
