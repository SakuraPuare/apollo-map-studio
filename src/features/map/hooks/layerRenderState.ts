import type { LngLat } from '@/core/geometry/interpolate';

/** Identity/coordinate equality for nullable drag points. */
export function samePoint(a: LngLat | null, b: LngLat | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return a[0] === b[0] && a[1] === b[1];
}
