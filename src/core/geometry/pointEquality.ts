import type { GeoPoint } from '@/types/entities';

/** Exact x/y equality. */
export function samePoint2D(a: GeoPoint, b: GeoPoint): boolean {
  return a.x === b.x && a.y === b.y;
}

export function samePoints2D(a: readonly GeoPoint[], b: readonly GeoPoint[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (!samePoint2D(a[i]!, b[i]!)) return false;
  }
  return true;
}

function samePointsWithZ(
  a: readonly GeoPoint[],
  b: readonly GeoPoint[],
  missingZAsZero: boolean,
): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const left = a[i]!;
    const right = b[i]!;
    if (left.x !== right.x || left.y !== right.y) return false;
    const leftZ = missingZAsZero ? (left.z ?? 0) : left.z;
    const rightZ = missingZAsZero ? (right.z ?? 0) : right.z;
    if (leftZ !== rightZ) return false;
  }
  return true;
}

/** Exact x/y/z equality with missing z normalized to 0. */
export function samePoints3D(a: readonly GeoPoint[], b: readonly GeoPoint[]): boolean {
  return samePointsWithZ(a, b, true);
}

/** Exact x/y/z equality distinguishing missing z from z = 0. */
export function samePointsStrict3D(a: readonly GeoPoint[], b: readonly GeoPoint[]): boolean {
  return samePointsWithZ(a, b, false);
}
