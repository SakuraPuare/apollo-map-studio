/**
 * Overlap reconcile — 参与实体 overlapIds 回写.
 *
 * 独立成 sibling module 控制 reconcile.ts 体量：把派生 overlap id 集合同步回
 * 每个参与实体的 `overlapIds`。
 *
 * 2026-12-25: derived map 现在可能包含**保留的官方 id**（如
 * `Overlap_Lane_3Crosswalk_3`），不能再按 `overlap_*` 前缀判断是否派生。
 * 规则改为：
 *   - 保留 cur 中仍指向现存 overlap 且未被删除的 id（顺序不变）
 *   - 追加 derived 中尚未引用的 id（按字典序，保证稳定）
 *   - 指向非 overlap / 已删除实体的 stale id 丢弃
 */
import type { MapEntity } from '@/types/entities';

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
    if (overlapIdsAlreadyCurrent(cur, entities, derivedIds, removedOverlapIds)) continue;

    const next: string[] = [];
    const seen = new Set<string>();
    for (const id of cur) {
      if (removedOverlapIds.has(id)) continue;
      if (seen.has(id)) continue;
      const target = entities.get(id);
      if (target?.entityType !== 'overlap') continue;
      seen.add(id);
      next.push(id);
    }
    if (derivedIds) {
      const missing: string[] = [];
      for (const id of derivedIds) {
        if (!seen.has(id)) {
          seen.add(id);
          missing.push(id);
        }
      }
      if (missing.length > 0) {
        missing.sort();
        next.push(...missing);
      }
    }
    if (arraysEqual(cur, next)) continue;
    const draft = changes.get(e.id) ?? e;
    changes.set(e.id, { ...draft, overlapIds: next } as MapEntity);
  }
}

/**
 * 快速路径：cur 中每个 id 都未删除、指向现存 overlap、无重复，且覆盖所有
 * derived id。不分配任何容器。
 */
function overlapIdsAlreadyCurrent(
  cur: readonly string[],
  entities: ReadonlyMap<string, MapEntity>,
  derivedIds: ReadonlySet<string> | undefined,
  removedOverlapIds: ReadonlySet<string>,
): boolean {
  const seen = new Set<string>();
  let derivedSeen = 0;
  for (const id of cur) {
    if (removedOverlapIds.has(id)) return false;
    if (seen.has(id)) return false;
    seen.add(id);
    if (entities.get(id)?.entityType !== 'overlap') return false;
    if (derivedIds?.has(id)) derivedSeen++;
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
