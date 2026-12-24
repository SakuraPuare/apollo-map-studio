/**
 * Overlap pipeline — reconcile 主流程.
 *
 * 纯函数：(entities, mode) → patch.
 *   mode = 'incremental': 只处理 dirtyIds 影响的 lane × neighbors 配对
 *   mode = 'full':        全图重建（导入完成 / 用户手动重算 / 导出前校验）
 *
 * ID / 对象保留（2026-12-25 起）：
 *   - 同一 participant 对仍然存在时，复用现有 OverlapEntity 的 id 与
 *     object/region 数值（官方 `Overlap_Lane_3Crosswalk_3` 不被改写成
 *     `overlap_*`，`region_overlap_id` / start_s / end_s 不被覆盖）。
 *   - 新对子使用语义化 canonical id `overlap_<sortedParticipants...>`。
 *   - 已消失的对子删除；unsupported/malformed 旧 overlap 在参与实体仍存在时
 *     原样保留（不建模不代表可以删官方数据）。
 *   - 几何变化通过模块级 WeakMap 记录派生几何签名来判定；签名相同的现有
 *     overlap 原样保留，未变时 reconcile(reconcile(x)) === x。
 *
 * region_overlap：lane × crosswalk 自动派生 RegionOverlapInfo（精确相交区域）；
 * 用户可通过 inspector 「pin」按钮锁住 polygon 不被几何重算覆盖
 * （`_userOverrides: ['regionOverlaps']`）.
 */
import type { MapEntity } from '@/types/entities';
import type {
  LaneEntity,
  ObjectOverlapInfo,
  OverlapEntity,
  RegionOverlapInfo,
} from '@/types/apollo';
import { METERS_PER_DEGREE } from '@/config/mapConstants';
import { isOverlapParticipant } from './geometryAdapters';
import { pointInPolygon } from './intersect';
import { type SpatialIndex, bboxForEntity, getSharedSpatialIndex } from './spatialIndex';
import {
  detectPair,
  detectLaneLanePairHits,
  emitLaneLaneObjects,
  findPairRule,
  findNonLanePairRule,
  detectNonLanePair,
  emitNonLaneObjects,
  lanesCorridorsTouch,
  OVERLAP_POLYGON_TOUCH_TOL_M,
  OVERLAP_EXISTING_PARKING_TOL_M,
  OVERLAP_EXISTING_LANE_CORRIDOR_TOL_M,
  type PairGeoHit,
  type LaneLaneHits,
} from './pairTable';
import { makeOverlapId } from './overlapId';
import { makeRegionId } from './regionId';
import { laneArcLength, invalidateLaneArcLength } from './computeLaneS';
import type { BBox, ReconcileMode, ReconcilePatch } from './types';
import {
  isRegionOverlapsPinned,
  mergeWithOverrides,
  objectsExactlyEqual,
  regionOverlapsEqual,
} from './reconcileDiffHelpers';
import { applyOverlapIdsBack } from './reconcileIds';
import { pairGeometrySignature } from './fingerprint';

type EntityWithOverlap = MapEntity & { overlapIds?: string[] };

/**
 * Candidate pre-filter must be at least as wide as the loosest existing-pair
 * re-validation tolerance, otherwise rescued pairs never enter the candidate
 * set at all. New pairs still use the strict per-rule tolerances.
 */
const SCAN_QUERY_PAD_M = Math.max(
  OVERLAP_POLYGON_TOUCH_TOL_M,
  OVERLAP_EXISTING_PARKING_TOL_M,
  OVERLAP_EXISTING_LANE_CORRIDOR_TOL_M,
);

/** Raw derived candidate before resolving against an existing overlap entity. */
interface DerivedCandidate {
  pairKey: string;
  participantIds: string[];
  objects: ObjectOverlapInfo[];
  regions: RegionOverlapInfo[];
}

interface DerivedOverlap {
  id: string;
  participantIds: string[];
  objects: ObjectOverlapInfo[];
  regions: RegionOverlapInfo[];
  existing?: OverlapEntity;
}

interface DerivedScanResult {
  candidates: Map<string, DerivedCandidate>;
  pairsTested: number;
  pairsMatched: number;
}

interface ExistingScope {
  /** id → existing overlap reachable in this reconcile pass */
  overlaps: Map<string, OverlapEntity>;
  /** canonical participant-set key → existing overlap */
  byPairKey: Map<string, OverlapEntity>;
  /** null = full mode (all entities in scope) */
  participantIds: Set<string> | null;
}

/**
 * Derived-geometry signature per overlap entity ("geometry didn't change"
 * detector). WeakMap keeps no entity alive after store replacement / GC, and
 * cannot collide across maps that reuse the same ids.
 */
const derivedSignatureCache = new WeakMap<OverlapEntity, string>();

function pairKeyOfObjects(objects: readonly { objectType: string; objectId: string }[]): string {
  return objects
    .map((o) => `${o.objectType}:${o.objectId}`)
    .sort()
    .join('|');
}

function pairKeyForEntities(
  a: { entityType: MapEntity['entityType']; id: string },
  b: { entityType: MapEntity['entityType']; id: string },
): string {
  return pairKeyOfObjects([
    { objectType: a.entityType, objectId: a.id },
    { objectType: b.entityType, objectId: b.id },
  ]);
}

function padBBoxMeters(bbox: BBox, meters: number): BBox {
  if (meters <= 0) return bbox;
  const deg = meters / METERS_PER_DEGREE;
  return {
    minX: bbox.minX - deg,
    minY: bbox.minY - deg,
    maxX: bbox.maxX + deg,
    maxY: bbox.maxY + deg,
  };
}

function syncSpatialIndex(
  entities: ReadonlyMap<string, MapEntity>,
  mode: ReconcileMode,
  index?: SpatialIndex,
): SpatialIndex {
  const idx = index ?? getSharedSpatialIndex();
  // Caller-supplied indices (e.g. the import worker's fresh SpatialIndex) must
  // still be populated from the current entity map. Skipping sync made every
  // query return zero neighbors, so full reconcile removed all overlaps.
  if (mode.mode === 'full') idx.syncFromEntities(entities);
  else idx.syncDirty(entities, mode.dirtyIds);
  return idx;
}

function makePointInJunction(
  entities: ReadonlyMap<string, MapEntity>,
  idx: SpatialIndex,
): (point: { x: number; y: number }) => boolean {
  const pad = 1e-6;
  return (point) => {
    const nodes = idx.queryBBox({
      minX: point.x - pad,
      minY: point.y - pad,
      maxX: point.x + pad,
      maxY: point.y + pad,
    });
    for (const node of nodes) {
      if (node.entityType !== 'junction') continue;
      const entity = entities.get(node.id);
      if (entity?.entityType === 'junction' && pointInPolygon(point, entity.polygon.points)) {
        return true;
      }
    }
    return false;
  };
}

function addExistingScopeEntity(scope: ExistingScope, overlap: OverlapEntity): void {
  if (scope.overlaps.has(overlap.id)) return;
  scope.overlaps.set(overlap.id, overlap);
  const key = pairKeyOfObjects(overlap.objects);
  if (!scope.byPairKey.has(key)) scope.byPairKey.set(key, overlap);
}

function buildExistingScope(
  entities: ReadonlyMap<string, MapEntity>,
  mode: ReconcileMode,
): ExistingScope {
  const overlaps = new Map<string, OverlapEntity>();
  const byPairKey = new Map<string, OverlapEntity>();
  const scope: ExistingScope = { overlaps, byPairKey, participantIds: null };

  if (mode.mode === 'full') {
    for (const e of entities.values()) {
      if (e.entityType === 'overlap') addExistingScopeEntity(scope, e as OverlapEntity);
    }
    return scope;
  }

  const participantIds = new Set<string>(mode.dirtyIds);
  scope.participantIds = participantIds;
  for (const id of mode.dirtyIds) {
    const e = entities.get(id);
    if (!e) continue;
    const overlapIds = (e as EntityWithOverlap).overlapIds;
    if (!Array.isArray(overlapIds)) continue;
    for (const overlapId of overlapIds) {
      const overlap = entities.get(overlapId);
      if (overlap?.entityType !== 'overlap') continue;
      const ov = overlap as OverlapEntity;
      addExistingScopeEntity(scope, ov);
      for (const object of ov.objects) participantIds.add(object.objectId);
    }
  }
  return scope;
}

function fallbackLaneLaneHits(laneA: LaneEntity, laneB: LaneEntity): LaneLaneHits {
  return {
    hitA: { intersects: true, laneInterval: { startS: 0, endS: laneArcLength(laneA) } },
    hitB: { intersects: true, laneInterval: { startS: 0, endS: laneArcLength(laneB) } },
  };
}

function regionInfoForHit(
  lane: LaneEntity,
  other: MapEntity,
  hit: PairGeoHit,
): { regionId?: string; regions: RegionOverlapInfo[] } {
  if (!hit.regionPolygon || hit.regionPolygon.length < 3) return { regions: [] };
  const regionId = makeRegionId([lane.id, other.id], 0);
  return {
    regionId,
    regions: [{ id: regionId, polygons: [{ points: hit.regionPolygon }] }],
  };
}

function addCandidate(
  candidates: Map<string, DerivedCandidate>,
  objects: ObjectOverlapInfo[],
  regions: RegionOverlapInfo[],
): void {
  const pairKey = pairKeyOfObjects(objects);
  if (candidates.has(pairKey)) return;
  candidates.set(pairKey, {
    pairKey,
    participantIds: Array.from(new Set(objects.map((o) => o.objectId))),
    objects,
    regions,
  });
}

function isNonLaneParticipant(entity: MapEntity): boolean {
  switch (entity.entityType) {
    case 'junction':
    case 'crosswalk':
    case 'signal':
    case 'stopSign':
    case 'yieldSign':
    case 'barrierGate':
      return true;
    default:
      return false;
  }
}

function scanDerivedOverlaps(
  entities: ReadonlyMap<string, MapEntity>,
  mode: ReconcileMode,
  dirtyLanes: readonly LaneEntity[],
  idx: SpatialIndex,
  scope: ExistingScope,
  onProgress?: (processed: number, total: number) => void,
): DerivedScanResult {
  const candidates = new Map<string, DerivedCandidate>();
  let pairsTested = 0;
  let pairsMatched = 0;
  const total = dirtyLanes.length;
  onProgress?.(0, total);
  const pointInJunction = makePointInJunction(entities, idx);
  const laneContext = { pointInJunction };
  const touchPad = SCAN_QUERY_PAD_M;

  for (let i = 0; i < dirtyLanes.length; i++) {
    const lane = dirtyLanes[i]!;
    const rawBox = bboxForEntity(lane);
    if (rawBox) {
      const queryBox = padBBoxMeters(rawBox, touchPad);
      for (const n of idx.queryBBox(queryBox)) {
        if (n.id === lane.id) continue;
        const other = entities.get(n.id);
        if (!other) continue;
        if (other.entityType === 'lane') {
          const pairKey = pairKeyForEntities(lane, other);
          if (candidates.has(pairKey)) continue;
          pairsTested++;
          const existing = scope.byPairKey.get(pairKey);
          const hadAuthoredExisting =
            existing !== undefined && existing.id !== makeOverlapId([lane.id, other.id]);
          let hits = detectLaneLanePairHits(lane, other, laneContext);
          if (
            !hits.hitA.intersects &&
            hadAuthoredExisting &&
            lanesCorridorsTouch(lane, other, OVERLAP_EXISTING_LANE_CORRIDOR_TOL_M)
          ) {
            hits = fallbackLaneLaneHits(lane, other);
          }
          if (!hits.hitA.intersects) continue;
          const objects = emitLaneLaneObjects(lane, other, hits.hitA, hits.hitB);
          addCandidate(candidates, objects, []);
          pairsMatched++;
          continue;
        }
        const rule = findPairRule(other.entityType);
        if (!rule) continue;
        const pairKey = pairKeyForEntities(lane, other);
        if (candidates.has(pairKey)) continue;
        pairsTested++;
        const existing = scope.byPairKey.get(pairKey);
        const hadAuthoredExisting =
          existing !== undefined && existing.id !== makeOverlapId([lane.id, other.id]);
        const detectOpts =
          rule.secondaryType === 'parkingSpace' && hadAuthoredExisting
            ? { polygonTouchToleranceM: OVERLAP_EXISTING_PARKING_TOL_M }
            : undefined;
        const hit = detectPair(lane, other, rule, detectOpts);
        if (!hit.intersects) continue;
        const { regionId, regions } = regionInfoForHit(lane, other, hit);
        const objects = rule.emitObjects(lane, other, hit, regionId ? { regionId } : undefined);
        addCandidate(candidates, objects, regions);
        pairsMatched++;
      }
    }
    onProgress?.(i + 1, total);
  }

  // Non-lane pairs (junction×signal, crosswalk×junction, junction×stopSign, ...).
  const nonLaneSeeds: MapEntity[] = [];
  if (mode.mode === 'full') {
    for (const e of entities.values()) {
      if (isNonLaneParticipant(e)) nonLaneSeeds.push(e);
    }
  } else {
    for (const id of mode.dirtyIds) {
      const e = entities.get(id);
      if (e && isNonLaneParticipant(e)) nonLaneSeeds.push(e);
    }
  }
  for (const entity of nonLaneSeeds) {
    const bbox = idx.getBBox(entity.id) ?? bboxForEntity(entity);
    if (!bbox) continue;
    const queryBox = padBBoxMeters(bbox, touchPad);
    for (const n of idx.queryBBox(queryBox)) {
      if (n.id === entity.id) continue;
      const other = entities.get(n.id);
      if (!other || other.entityType === 'lane' || other.entityType === entity.entityType) continue;
      if (!findNonLanePairRule(entity.entityType, other.entityType)) continue;
      const pairKey = pairKeyForEntities(entity, other);
      if (candidates.has(pairKey)) continue;
      pairsTested++;
      if (!detectNonLanePair(entity, other)) continue;
      const objects = emitNonLaneObjects(entity, other);
      addCandidate(candidates, objects, []);
      pairsMatched++;
    }
  }

  return { candidates, pairsTested, pairsMatched };
}

function resolveDerivedOverlaps(
  candidates: ReadonlyMap<string, DerivedCandidate>,
  entities: ReadonlyMap<string, MapEntity>,
  scope: ExistingScope,
): Map<string, DerivedOverlap> {
  const derived = new Map<string, DerivedOverlap>();
  for (const candidate of candidates.values()) {
    let existing = scope.byPairKey.get(candidate.pairKey);
    const canonicalId = makeOverlapId(candidate.participantIds);
    if (!existing) {
      const direct = entities.get(canonicalId);
      if (
        direct?.entityType === 'overlap' &&
        pairKeyOfObjects((direct as OverlapEntity).objects) === candidate.pairKey
      ) {
        existing = direct as OverlapEntity;
      }
    }
    const id = existing?.id ?? canonicalId;
    derived.set(id, {
      id,
      participantIds: candidate.participantIds,
      objects: candidate.objects,
      regions: candidate.regions,
      existing,
    });
  }
  return derived;
}

function isSupportedExistingPair(
  existing: OverlapEntity,
  entities: ReadonlyMap<string, MapEntity>,
): boolean {
  if (existing.objects.length !== 2) return false;
  const [a, b] = existing.objects;
  if (!a || !b) return false;
  if (a.objectType === 'unknown' || b.objectType === 'unknown') return false;
  const ea = entities.get(a.objectId);
  const eb = entities.get(b.objectId);
  if (!ea || !eb) return false;
  if (a.objectType !== ea.entityType || b.objectType !== eb.entityType) return false;
  const ta = ea.entityType;
  const tb = eb.entityType;
  if (ta === 'lane' && tb === 'lane') return true;
  if (ta === 'lane' && findPairRule(tb)) return true;
  if (tb === 'lane' && findPairRule(ta)) return true;
  return findNonLanePairRule(ta, tb) !== null;
}

function shouldRemoveExistingOverlap(
  existing: OverlapEntity,
  entities: ReadonlyMap<string, MapEntity>,
): boolean {
  // Any missing participant → always drop the orphan overlap.
  for (const object of existing.objects) {
    if (!entities.get(object.objectId)) return true;
  }
  // Modeled pair that failed geometric detection → drop. Unsupported /
  // malformed source overlaps (unknown object types, mismatched participant
  // types) are preserved as-is.
  return isSupportedExistingPair(existing, entities);
}

function orderObjectsLikeExisting(
  existing: readonly ObjectOverlapInfo[],
  derived: readonly ObjectOverlapInfo[],
): ObjectOverlapInfo[] {
  if (existing.length !== derived.length) return [...derived];
  const used = new Set<number>();
  const ordered: ObjectOverlapInfo[] = [];
  for (const oldObject of existing) {
    const idx = derived.findIndex(
      (candidate, i) =>
        !used.has(i) &&
        candidate.objectType === oldObject.objectType &&
        candidate.objectId === oldObject.objectId,
    );
    if (idx < 0) return [...derived];
    used.add(idx);
    ordered.push(derived[idx]!);
  }
  return ordered;
}

function rebuildExistingOverlap(
  existing: OverlapEntity,
  candidate: DerivedCandidate,
  pinned: boolean,
): { objects: ObjectOverlapInfo[]; regionOverlaps: RegionOverlapInfo[] } {
  const existingRegionId = existing.regionOverlaps[0]?.id;
  const candidateRegionId = candidate.regions[0]?.id;
  const derivedHasRegion = candidate.regions.length > 0;
  const regionIdForObjects =
    !pinned && derivedHasRegion ? (existingRegionId ?? candidateRegionId) : undefined;

  const mappedObjects = candidate.objects.map((obj) => {
    if (obj.objectType === 'lane') {
      const laneOverlapInfo = { ...obj.laneOverlapInfo };
      if (pinned) {
        delete laneOverlapInfo.regionOverlapId;
      } else if (regionIdForObjects) {
        laneOverlapInfo.regionOverlapId = regionIdForObjects;
      } else {
        delete laneOverlapInfo.regionOverlapId;
      }
      return { ...obj, laneOverlapInfo };
    }
    if (obj.objectType === 'crosswalk') {
      const next = { ...obj };
      if (pinned || !regionIdForObjects) delete next.regionOverlapId;
      else next.regionOverlapId = regionIdForObjects;
      return next;
    }
    return obj;
  });

  const ordered = orderObjectsLikeExisting(existing.objects, mappedObjects);
  const mergedObjects = mergeWithOverrides(existing, ordered);

  let nextRegions: RegionOverlapInfo[];
  if (pinned) {
    nextRegions = existing.regionOverlaps;
  } else if (!derivedHasRegion) {
    nextRegions = existing.regionOverlaps.length > 0 ? [] : existing.regionOverlaps;
  } else {
    const withExistingId = candidate.regions.map((region, idx) =>
      idx === 0 && existingRegionId ? { ...region, id: existingRegionId } : region,
    );
    nextRegions =
      existing.regionOverlaps.length === withExistingId.length &&
      regionOverlapsEqual(existing.regionOverlaps, withExistingId)
        ? existing.regionOverlaps
        : withExistingId;
  }

  return { objects: mergedObjects, regionOverlaps: nextRegions };
}

interface DiffResult {
  changes: Map<string, MapEntity>;
  removedOverlapIds: Set<string>;
  overlapsCreated: number;
}

function diffWithExisting(
  entities: ReadonlyMap<string, MapEntity>,
  candidates: ReadonlyMap<string, DerivedCandidate>,
  derived: ReadonlyMap<string, DerivedOverlap>,
  scope: ExistingScope,
): DiffResult {
  const changes = new Map<string, MapEntity>();
  const removedOverlapIds = new Set<string>();
  let overlapsCreated = 0;
  const matchedExistingIds = new Set<string>();

  for (const ov of derived.values()) {
    if (ov.existing) matchedExistingIds.add(ov.existing.id);
  }

  for (const existing of scope.overlaps.values()) {
    if (matchedExistingIds.has(existing.id)) continue;
    // Official maps may carry multiple overlaps for the same participant pair
    // (apollo_virtual_map has 12 duplicate-id pairs). Keep every existing
    // overlap whose pair is still derived; only drop pairs that vanished.
    if (candidates.has(pairKeyOfObjects(existing.objects))) continue;
    if (shouldRemoveExistingOverlap(existing, entities)) {
      removedOverlapIds.add(existing.id);
    }
  }

  const fingerprintCache = new Map<string, string>();
  for (const [id, ov] of derived) {
    const candidate = candidates.get(pairKeyOfObjects(ov.objects));
    if (!candidate) continue;
    const signature = pairGeometrySignature(entities, ov.participantIds, fingerprintCache);
    const existing = ov.existing;

    if (!existing) {
      const next: OverlapEntity = {
        id,
        entityType: 'overlap',
        objects: ov.objects,
        regionOverlaps: ov.regions,
      };
      derivedSignatureCache.set(next, signature);
      changes.set(id, next);
      overlapsCreated++;
      continue;
    }

    const canonicalId = makeOverlapId(ov.participantIds);
    const cachedSignature = derivedSignatureCache.get(existing);
    const pinned = isRegionOverlapsPinned(existing);

    let geometryChanged: boolean;
    if (cachedSignature !== undefined) {
      geometryChanged = cachedSignature !== signature;
    } else if (existing.id === canonicalId && (existing._userOverrides?.length ?? 0) > 0) {
      // Canonical overlap with pinned overrides whose WeakMap entry was lost
      // (test/clone/reload path): rebuild derived values while honoring pins.
      geometryChanged = !(
        objectsExactlyEqual(existing.objects, candidate.objects) &&
        regionOverlapsEqual(existing.regionOverlaps, candidate.regions)
      );
    } else {
      // Imported official overlap (even one whose authored id happens to match
      // our canonical form, e.g. borregas_ave) or a cold canonical overlap:
      // keep its authored id/values until a geometry change is observed across
      // reconciles.
      geometryChanged = false;
    }
    if (!geometryChanged) {
      derivedSignatureCache.set(existing, signature);
      continue;
    }

    const rebuilt = rebuildExistingOverlap(existing, candidate, pinned);
    if (
      objectsExactlyEqual(existing.objects, rebuilt.objects) &&
      regionOverlapsEqual(existing.regionOverlaps, rebuilt.regionOverlaps)
    ) {
      derivedSignatureCache.set(existing, signature);
      continue;
    }
    const next: OverlapEntity = {
      ...existing,
      objects: rebuilt.objects,
      regionOverlaps: rebuilt.regionOverlaps,
    };
    derivedSignatureCache.set(next, signature);
    changes.set(id, next);
  }

  // Sync participant overlapIds back. Incremental scope is dirty ids +
  // derived participants + existing overlap participants (full mode = all).
  let participantScope = scope.participantIds;
  if (participantScope !== null) {
    participantScope = new Set(participantScope);
    for (const ov of derived.values()) {
      for (const pid of ov.participantIds) participantScope.add(pid);
    }
  }
  applyOverlapIdsBack(entities, derived, removedOverlapIds, changes, participantScope);

  return { changes, removedOverlapIds, overlapsCreated };
}

/** 主入口 */
export function reconcileOverlaps(
  entities: ReadonlyMap<string, MapEntity>,
  mode: ReconcileMode,
  index?: SpatialIndex,
  onProgress?: (processed: number, total: number) => void,
): ReconcilePatch {
  const startTime = performance.now();

  // 优先使用 caller 注入的索引；否则用模块级 singleton：
  //   - full mode：syncFromEntities 全量 ref 比对（cold start / undo / 大改）
  //   - incremental：syncDirty 仅刷 dirtyIds，O(dirty) 不是 O(N)。这是
  //     编辑期 < 16ms 帧预算的关键抓手。
  const idx = syncSpatialIndex(entities, mode, index);

  const scope = buildExistingScope(entities, mode);
  const dirtyLanes = collectDirtyLanes(entities, mode, idx);
  const { candidates, pairsTested, pairsMatched } = scanDerivedOverlaps(
    entities,
    mode,
    dirtyLanes,
    idx,
    scope,
    onProgress,
  );
  const derived = resolveDerivedOverlaps(candidates, entities, scope);
  const result = diffWithExisting(entities, candidates, derived, scope);
  const durationMs = performance.now() - startTime;

  return {
    changes: result.changes,
    removedOverlapIds: result.removedOverlapIds,
    stats: {
      pairsTested,
      pairsMatched,
      overlapsCreated: result.overlapsCreated,
      overlapsRemoved: result.removedOverlapIds.size,
      durationMs,
    },
  };
}

/**
 * 用 R-tree O(log N + k) 邻居查询代替全表 O(N) 扫描.
 *
 * 假设：`idx` 在调用前已经被 reconcile 主流程 syncDirty / syncFromEntities
 * 同步过 —— 所以 query 命中的 bbox 反映的是当前几何（modulo 刚 mutate 但
 * 不在 dirtyIds 里的违约场景，那是 caller 的合同问题，不该索引兜底）.
 */
function expandLanesNearBBox(
  entities: ReadonlyMap<string, MapEntity>,
  idx: SpatialIndex,
  bbox: BBox,
  acc: Map<string, LaneEntity>,
): void {
  const queryBox = padBBoxMeters(bbox, SCAN_QUERY_PAD_M);
  for (const n of idx.queryBBox(queryBox)) {
    if (n.entityType !== 'lane' || acc.has(n.id)) continue;
    const lane = entities.get(n.id);
    if (lane && lane.entityType === 'lane') acc.set(n.id, lane);
  }
}

function collectDirtyLanes(
  entities: ReadonlyMap<string, MapEntity>,
  mode: ReconcileMode,
  idx: SpatialIndex,
): LaneEntity[] {
  if (mode.mode === 'full') {
    const out: LaneEntity[] = [];
    for (const e of entities.values()) if (e.entityType === 'lane') out.push(e);
    return out;
  }

  const lanes = new Map<string, LaneEntity>();
  for (const id of mode.dirtyIds) {
    const e = entities.get(id);
    if (!e) continue;
    if (e.entityType === 'lane') {
      lanes.set(e.id, e);
      continue;
    }
    if (!isOverlapParticipant(e)) continue;
    const bbox = bboxForEntity(e);
    if (bbox) expandLanesNearBBox(entities, idx, bbox, lanes);
  }
  return Array.from(lanes.values());
}

export function invalidateLaneCaches(removedLaneIds: Iterable<string>): void {
  for (const id of removedLaneIds) invalidateLaneArcLength(id);
}
