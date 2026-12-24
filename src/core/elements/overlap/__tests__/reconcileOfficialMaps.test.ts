/**
 * Official-map overlap reconcile regression.
 *
 * Full reconcile must keep every official overlap's pair, authored id and
 * authored objects/regions/start_s/end_s. It may add derived pairs (e.g.
 * crosswalk contacts), but must never drop or rewrite a live official pair,
 * and a second full pass must be a no-op.
 *
 * Skipped automatically when Git LFS blobs are placeholders (`hasMapBin`).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { decodeMapBin } from '@/io/proto/binCodec';
import { apolloMapToEntities } from '@/io/proto/entityBridge';
import { apolloMapToLonLat, readHeaderProjString } from '@/io/proto/adapter';
import { UTM_PRESETS } from '@/io/proto/projection';
import { hasMapBin, resolveMapBin } from '@/io/proto/__tests__/mapDataPaths';
import type { OverlapEntity } from '@/types/apollo';
import type { MapEntity } from '@/types/entities';
import { reconcileOverlaps, invalidateLaneCaches } from '../reconcile';
import { clearLaneArcLengthCache } from '../computeLaneS';
import { resetSharedSpatialIndex } from '../spatialIndex';
import type { ReconcilePatch } from '../types';

function pairKey(o: OverlapEntity): string {
  return o.objects
    .map((x) => `${x.objectType}:${x.objectId}`)
    .sort()
    .join('|');
}

function kind(o: OverlapEntity): string {
  return o.objects
    .map((x) => x.objectType)
    .sort()
    .join('+');
}

function countKinds(overlaps: readonly OverlapEntity[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const o of overlaps) {
    const k = kind(o);
    out[k] = (out[k] ?? 0) + 1;
  }
  return out;
}

async function loadMap(name: string): Promise<Map<string, MapEntity>> {
  const bytes = new Uint8Array(readFileSync(resolveMapBin(name)));
  const enu = (await decodeMapBin(bytes)) as Record<string, unknown>;
  const proj = readHeaderProjString(enu) ?? UTM_PRESETS.beijing;
  const { map: lonLat } = await apolloMapToLonLat(enu, proj);
  const entities = new Map<string, MapEntity>();
  for (const e of apolloMapToEntities(lonLat as never)) entities.set(e.id, e);
  return entities;
}

function applyPatch(entities: Map<string, MapEntity>, patch: ReconcilePatch): void {
  for (const id of patch.removedOverlapIds) entities.delete(id);
  for (const [id, e] of patch.changes) entities.set(id, e);
}

const EXPECTED_OFFICIAL: Record<
  string,
  { total: number; kinds: Record<string, number>; orphanIds?: string[] }
> = {
  'ParkingLot_V1.0': {
    total: 60,
    kinds: { 'lane+parkingSpace': 60 },
  },
  'Junction_V1.0': {
    total: 248,
    kinds: { 'crosswalk+lane': 218, 'lane+signal': 30 },
  },
  Xh_2026_contest: {
    total: 618,
    kinds: {
      'junction+lane': 192,
      'crosswalk+lane': 248,
      'lane+speedBump': 14,
      'lane+signal': 69,
      'lane+parkingSpace': 43,
      'lane+yieldSign': 1,
      'lane+stopSign': 2,
      'area+lane': 49,
    },
  },
  xh_2025_gs_contest: {
    total: 280,
    kinds: {
      'crosswalk+lane': 67,
      'junction+lane': 70,
      'lane+signal': 27,
      'lane+parkingSpace': 52,
      'area+lane': 64,
    },
    // Official malformed overlap whose Lane_29 participant does not exist in
    // the map; an orphan overlap cannot be preserved.
    orphanIds: ['Overlap_Junction_9Lane_29'],
  },
  apollo_virtual_map: {
    total: 917,
    kinds: {
      'junction+signal': 6,
      'crosswalk+junction': 14,
      'lane+lane': 524,
      'junction+lane': 173,
      'crosswalk+lane': 175,
      'lane+signal': 18,
      'lane+parkingSpace': 4,
      'lane+speedBump': 3,
    },
  },
};

describe('official-map overlap reconcile', () => {
  for (const [name, expected] of Object.entries(EXPECTED_OFFICIAL)) {
    it.runIf(hasMapBin(name))(
      `${name}: preserves every live official overlap id/objects and is idempotent`,
      { timeout: 180_000 },
      async () => {
        const entities = await loadMap(name);
        const official = [...entities.values()].filter(
          (e): e is OverlapEntity => e.entityType === 'overlap',
        );
        expect(official.length).toBe(expected.total);
        expect(countKinds(official)).toEqual(expected.kinds);

        const orphanIds = new Set(expected.orphanIds ?? []);
        const liveOfficial = official.filter((o) =>
          o.objects.every((obj) => entities.has(obj.objectId)),
        );
        expect(liveOfficial.length).toBe(official.length - orphanIds.size);

        clearLaneArcLengthCache();
        resetSharedSpatialIndex();
        invalidateLaneCaches([]);

        const patch1 = reconcileOverlaps(entities, { mode: 'full' });
        applyPatch(entities, patch1);

        const afterById = new Map<string, OverlapEntity>();
        for (const e of entities.values()) {
          if (e.entityType === 'overlap') afterById.set(e.id, e as OverlapEntity);
        }

        for (const before of liveOfficial) {
          const after = afterById.get(before.id);
          expect(
            after,
            `overlap ${before.id} (${pairKey(before)}) was dropped/renamed`,
          ).toBeDefined();
          expect(pairKey(after!)).toBe(pairKey(before));
          expect(after!.objects).toEqual(before.objects);
          expect(after!.regionOverlaps).toEqual(before.regionOverlaps);
        }
        for (const orphanId of orphanIds) {
          expect(afterById.has(orphanId)).toBe(false);
        }

        // Every official pair key is still represented.
        const afterKeys = new Set([...afterById.values()].map(pairKey));
        for (const before of liveOfficial) {
          expect(afterKeys.has(pairKey(before))).toBe(true);
        }

        // Second full pass must be a no-op.
        const patch2 = reconcileOverlaps(entities, { mode: 'full' });
        expect(patch2.changes.size).toBe(0);
        expect(patch2.removedOverlapIds.size).toBe(0);
      },
    );
  }

  it.runIf(hasMapBin('borregas_ave'))(
    'borregas_ave: keeps official non-lane pairs (junction×signal, junction×stop_sign)',
    { timeout: 120_000 },
    async () => {
      const entities = await loadMap('borregas_ave');
      const official = [...entities.values()].filter(
        (e): e is OverlapEntity => e.entityType === 'overlap',
      );
      const nonLane = official.filter((o) => !o.objects.some((x) => x.objectType === 'lane'));
      expect(countKinds(nonLane)).toEqual({ 'junction+signal': 15, 'junction+stopSign': 2 });

      clearLaneArcLengthCache();
      resetSharedSpatialIndex();
      invalidateLaneCaches([]);
      const patch = reconcileOverlaps(entities, { mode: 'full' });
      applyPatch(entities, patch);

      const afterById = new Map<string, OverlapEntity>();
      for (const e of entities.values()) {
        if (e.entityType === 'overlap') afterById.set(e.id, e as OverlapEntity);
      }
      for (const before of nonLane) {
        const after = afterById.get(before.id);
        expect(after, `non-lane overlap ${before.id} was dropped`).toBeDefined();
        expect(pairKey(after!)).toBe(pairKey(before));
        expect(after!.objects).toEqual(before.objects);
      }
      const again = reconcileOverlaps(entities, { mode: 'full' });
      expect(again.changes.size).toBe(0);
      expect(again.removedOverlapIds.size).toBe(0);
    },
  );
});
