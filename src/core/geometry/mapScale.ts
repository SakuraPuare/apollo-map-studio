/**
 * Web Mercator scale helpers (pure functions).
 */

/** Equatorial circumference / 256px tile size at zoom 0 (Web Mercator). */
const EQUATORIAL_METERS_PER_PIXEL_Z0 = 156543.03392;

/** Web Mercator latitude clamp (projection singularity). */
const MAX_MERCATOR_LAT = 85.05112878;

/**
 * Web Mercator meters per CSS pixel at a given latitude and zoom.
 *
 * Formula: `156543.03392 * cos(lat * π/180) / 2^zoom`.
 * Non-finite inputs (and results that overflow/underflow to non-finite) fall
 * back to `0` so callers always get a finite number; latitude is clamped to
 * the Mercator range so the cosine stays positive.
 */
export function metersPerPixel(latitudeDeg: number, zoom: number): number {
  if (!Number.isFinite(latitudeDeg) || !Number.isFinite(zoom)) return 0;
  const lat = Math.max(-MAX_MERCATOR_LAT, Math.min(MAX_MERCATOR_LAT, latitudeDeg));
  const mpp = (EQUATORIAL_METERS_PER_PIXEL_Z0 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom;
  return Number.isFinite(mpp) ? mpp : 0;
}
