import { nextSubId, SUB_PREFIX } from '@/lib/idGenerator';
import type { Passage, PassageGroup } from '@/types/apollo';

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
  gid: string,
  next: Passage,
): PassageGroup[] {
  return groups.map((g) =>
    g.id === gid ? { ...g, passages: g.passages.map((p) => (p.id === next.id ? next : p)) } : g,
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
