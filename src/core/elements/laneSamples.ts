import type { LaneSampleAssociation } from '@/types/apollo';
import type { GeoPoint } from '@/types/entities';
import { haversineMeters } from '@/utils/geo';

/** Cumulative geodesic arc length at each centerline vertex. */
export function cumulativeS(points: readonly GeoPoint[]): number[] {
  const out: number[] = Array.from({ length: points.length }, () => 0);
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    if (i > 0) total += haversineMeters(points[i - 1]!, points[i]!);
    out[i] = total;
  }
  return out;
}

/**
 * Sample half-width at every centerline vertex. Exact per-point match when
 * sample count == point count, otherwise linear interpolation by cumulative s.
 */
export function widthsAtPoints(
  samples: readonly LaneSampleAssociation[],
  sValues: readonly number[],
  fallback: number,
): number[] {
  if (samples.length === 0) return sValues.map(() => fallback);
  if (samples.length === 1) return sValues.map(() => samples[0]!.width);
  if (samples.length === sValues.length) return samples.map((sample) => sample.width);

  const sorted = samples.toSorted((a, b) => a.s - b.s);
  const first = sorted[0]!;
  const last = sorted[sorted.length - 1]!;
  const widths = Array.from({ length: sValues.length }, () => 0);
  let cursor = 1;
  for (let i = 0; i < sValues.length; i++) {
    const s = sValues[i]!;
    if (s <= first.s) {
      widths[i] = first.width;
      continue;
    }
    if (s >= last.s) {
      widths[i] = last.width;
      continue;
    }
    while (cursor < sorted.length && s > sorted[cursor]!.s) cursor++;
    const prev = sorted[cursor - 1]!;
    const next = sorted[cursor]!;
    const span = next.s - prev.s;
    widths[i] =
      span <= 1e-9 ? next.width : prev.width + ((next.width - prev.width) * (s - prev.s)) / span;
  }
  return widths;
}

export function sameLaneSamples(
  a: readonly LaneSampleAssociation[],
  b: readonly LaneSampleAssociation[],
): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i]!.s !== b[i]!.s || a[i]!.width !== b[i]!.width) return false;
  }
  return true;
}
