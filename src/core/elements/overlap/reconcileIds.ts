/**
 * Overlap reconcile — 参与实体 overlapIds 回写.
 *
 * 独立成 sibling module 控制 reconcile.ts 体量：把派生 overlap id 集合同步回
 * 每个参与实体的 `overlapIds`，稳定态走零分配快速路径。
 */
import type { MapEntity } from '@/types/entities';
import { isDerivedOverlapId } from './overlapId';

type EntityWithOverlap = MapEntity & { overlapIds?: string[] };

export interface DerivedOverlapIds {
  readonly id: string;
  readonly participantIds: readonly string[];
}

export function applyOverlapIdsBack(
  entities: ReadonlyMap<string, MapEntity>,
  derived: ReadonlyMap<string, DerivedOverlapIds>,
  removedOverlapIds: ReadonlySet<string>,
  changes: Map<string, MapEntity>,
  participantScope: ReadonlySet<string> | null,
): void {
  const derivedByParticipant = new Map<string, Set<string>>();
  for (const ov of derived.values()) {
    for (const pid of ov.participantIds) {
      const ids = derivedByParticipant.get(pid);
      if (ids) ids.add(ov.id);
      else derivedByParticipant.set(pid, new Set([ov.id]));
    }
  }

  const participantEntities =
    participantScope === null ? entities.values() : scopedEntities(entities, participantScope);

  for (const e of participantEntities) {
    const cur = (e as EntityWithOverlap).overlapIds;
    if (!Array.isArray(cur)) continue;
    const derivedIds = derivedByParticipant.get(e.id);
    // 稳定态常见：cur 已是排序去重的最终结果 → 跳过 Set/数组/sort 分配。
    if (overlapIdsAlreadyCurrent(cur, derived, derivedIds, removedOverlapIds)) continue;

    const nextSet = new Set<string>();
    for (const id of cur) {
      if (!removedOverlapIds.has(id) && !isDerivedOverlapId(id)) nextSet.add(id);
    }
    if (derivedIds) {
      for (const id of derivedIds) nextSet.add(id);
    }
    const next = Array.from(nextSet).sort();
    if (arraysEqual(cur, next)) continue;
    const draft = changes.get(e.id) ?? e;
    changes.set(e.id, { ...draft, overlapIds: next } as MapEntity);
  }
}

/**
 * cur 是否已经等于「保留的非派生 id ∪ 当前 derived id」的排序去重结果。
 * 快速路径不分配任何容器：要求 cur 严格升序（同时保证无重复）、不含待删除
 * id、每个派生 id 都属于当前 derived 且全部 derived id 都在 cur 中。
 */
function overlapIdsAlreadyCurrent(
  cur: readonly string[],
  derived: ReadonlyMap<string, DerivedOverlapIds>,
  derivedIds: ReadonlySet<string> | undefined,
  removedOverlapIds: ReadonlySet<string>,
): boolean {
  let derivedSeen = 0;
  let prev: string | undefined;
  for (const id of cur) {
    if (prev !== undefined && id <= prev) return false;
    prev = id;
    if (removedOverlapIds.has(id)) return false;
    if (isDerivedOverlapId(id)) {
      if (!derived.has(id) || !derivedIds || !derivedIds.has(id)) return false;
      derivedSeen++;
    }
  }
  return derivedSeen === (derivedIds?.size ?? 0);
}

function* scopedEntities(
  entities: ReadonlyMap<string, MapEntity>,
  ids: ReadonlySet<string>,
): Iterable<MapEntity> {
  for (const id of ids) {
    const entity = entities.get(id);
    if (entity) yield entity;
  }
}

function arraysEqual(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
