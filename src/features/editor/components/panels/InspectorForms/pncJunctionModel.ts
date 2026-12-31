import { nextSubId, SUB_PREFIX } from '@/utils/idGenerator';
import type { Passage, PassageGroup } from '@/types/apollo';
import type { MapEntity } from '@/types/entities';

export interface AvailablePassageRefs {
  lane: string[];
  signal: string[];
  stopSign: string[];
  yieldSign: string[];
}

const MAX_VISIBLE_PASSAGE_REF_OPTIONS = 50;

/** Bucket reference ids by entity type in a single pass over the entity map. */
export function collectPassageRefIds(
  entities: ReadonlyMap<string, MapEntity>,
): AvailablePassageRefs {
  const refs: AvailablePassageRefs = { lane: [], signal: [], stopSign: [], yieldSign: [] };
  for (const entity of entities.values()) {
    switch (entity.entityType) {
      case 'lane':
        refs.lane.push(entity.id);
        break;
      case 'signal':
        refs.signal.push(entity.id);
        break;
      case 'stopSign':
        refs.stopSign.push(entity.id);
        break;
      case 'yieldSign':
        refs.yieldSign.push(entity.id);
        break;
      default:
        break;
    }
  }
  refs.lane.sort();
  refs.signal.sort();
  refs.stopSign.sort();
  refs.yieldSign.sort();
  return refs;
}

export interface PassageRefChoices {
  visible: string[];
  total: number;
}

/** Filter out already-selected refs, match the query, and cap rendered options. */
export function filterPassageRefChoices(
  availableIds: readonly string[],
  currentIds: ReadonlySet<string>,
  query: string,
  limit = MAX_VISIBLE_PASSAGE_REF_OPTIONS,
): PassageRefChoices {
  const q = query.trim().toLowerCase();
  const visible: string[] = [];
  let total = 0;
  for (const id of availableIds) {
    if (currentIds.has(id)) continue;
    if (q && !id.toLowerCase().includes(q)) continue;
    total += 1;
    if (visible.length < limit) visible.push(id);
  }
  return { visible, total };
}

export function shortId(id: string): string {
  return id.length > 14 ? `…${id.slice(-10)}` : id;
}

export function makeBlankPassage(existingIds: string[]): Passage {
  return {
    id: nextSubId(SUB_PREFIX.passage, existingIds),
    laneIds: [],
    signalIds: [],
    stopSignIds: [],
    yieldIds: [],
    type: 'UNKNOWN_PASSAGE',
  };
}

export function addPassageGroup(groups: PassageGroup[]): PassageGroup[] {
  return [
    ...groups,
    {
      id: nextSubId(
        SUB_PREFIX.passageGroup,
        groups.map((g) => g.id),
      ),
      passages: [],
    },
  ];
}

export function removePassageGroup(groups: PassageGroup[], gid: string): PassageGroup[] {
  return groups.filter((g) => g.id !== gid);
}

export function updatePassageInGroup(
  groups: PassageGroup[],
  groupIndex: number,
  passageIndex: number,
  next: Passage,
): PassageGroup[] {
  return groups.map((group, gi) =>
    gi === groupIndex
      ? {
          ...group,
          passages: group.passages.map((passage, pi) => (pi === passageIndex ? next : passage)),
        }
      : group,
  );
}

export function addPassageToGroup(groups: PassageGroup[], gid: string): PassageGroup[] {
  const existingPassageIds = groups.flatMap((g) => g.passages.map((p) => p.id));
  return groups.map((g) =>
    g.id === gid ? { ...g, passages: [...g.passages, makeBlankPassage(existingPassageIds)] } : g,
  );
}

export function removePassageFromGroup(
  groups: PassageGroup[],
  gid: string,
  pid: string,
): PassageGroup[] {
  return groups.map((g) =>
    g.id === gid ? { ...g, passages: g.passages.filter((p) => p.id !== pid) } : g,
  );
}
