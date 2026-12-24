/**
 * Overlap pipeline — participant geometry fingerprint.
 *
 * Reconcile uses this to decide whether an existing overlap's authored values
 * (`start_s`/`end_s`/`region_overlap`) should be preserved ("geometry didn't
 * change") or recomputed ("geometry changed"). Hashing the participants'
 * geometry directly is more faithful than comparing derived interval values:
 * the same geometry can be classified through different branches (e.g. an
 * existing-pair corridor rescue vs. an explicit centerline crossing) and must
 * still be treated as unchanged.
 */
import type { MapEntity } from '@/types/entities';
import type { GeoPoint } from '@/types/entities';
import { curveToPolyline, getPolygon, getPolylines, getStopLines } from './geometryAdapters';

const floatBuf = new Float64Array(1);
const bits = new Uint32Array(floatBuf.buffer);

function hashInt(h: number, v: number): number {
  return Math.imul(h ^ (v | 0), 16777619) >>> 0;
}

function hashFloat(h: number, v: number): number {
  if (!Number.isFinite(v)) return hashInt(h, 0);
  floatBuf[0] = v;
  h = hashInt(h, bits[0]!);
  return hashInt(h, bits[1]!);
}

function hashPoint(h: number, p: GeoPoint): number {
  h = hashFloat(h, p.x);
  return hashFloat(h, p.y);
}

function hashPoints(h: number, points: readonly GeoPoint[]): number {
  h = hashInt(h, points.length);
  for (const p of points) h = hashPoint(h, p);
  return h;
}

function hashCurve(h: number, curve: Parameters<typeof curveToPolyline>[0]): number {
  return hashPoints(h, curveToPolyline(curve));
}

function fingerprintEntity(entity: MapEntity): string {
  let h = 2166136261 >>> 0;
  h = hashInt(h, entity.entityType.length);
  h = hashInt(h, entity.id.length);
  if (entity.entityType === 'lane') {
    h = hashCurve(h, entity.centralCurve);
    h = hashCurve(h, entity.leftBoundary.curve);
    h = hashCurve(h, entity.rightBoundary.curve);
    h = hashInt(h, entity.leftSamples.length);
    for (const s of entity.leftSamples) {
      h = hashFloat(h, s.s);
      h = hashFloat(h, s.width);
    }
    h = hashInt(h, entity.rightSamples.length);
    for (const s of entity.rightSamples) {
      h = hashFloat(h, s.s);
      h = hashFloat(h, s.width);
    }
    return h.toString(16);
  }

  const poly = getPolygon(entity);
  if (poly && poly.length > 0) h = hashPoints(h, poly);
  for (const line of getStopLines(entity)) h = hashPoints(h, line);
  for (const line of getPolylines(entity)) h = hashPoints(h, line);
  return h.toString(16);
}

/** Geometry fingerprint string for a participant set (order-independent). */
export function pairGeometrySignature(
  entities: ReadonlyMap<string, MapEntity>,
  participantIds: readonly string[],
  cache?: Map<string, string>,
): string {
  const ids = Array.from(new Set(participantIds)).toSorted();
  return ids
    .map((id) => {
      const cached = cache?.get(id);
      if (cached !== undefined) return cached;
      const entity = entities.get(id);
      const fp = entity ? fingerprintEntity(entity) : 'missing';
      cache?.set(id, fp);
      return fp;
    })
    .join('|');
}
