import type {
  EventRef,
  ObstacleRef,
  ScenarioDoc,
  ScenarioEvent,
  ScenarioObstacle,
  ScenarioTrafficLight,
  TrafficLightRef,
} from '@/types/scenario';
import { deriveScenarioFields } from './parse';
import { serializeScenario } from './serialize';

export interface EventIdentity {
  uid: string;
  ref: EventRef | null;
  name: string;
}

export interface ObstacleIdentity {
  uid: string;
  ref: ObstacleRef | null;
  name: string;
  apolloId: number;
  events: EventIdentity[];
}

export interface TrafficLightIdentity {
  uid: string;
  ref: TrafficLightRef | null;
  signalId: string;
}

export interface DocUidSnapshot {
  obstacles: ObstacleIdentity[];
  trafficLights: TrafficLightIdentity[];
}

/** 记录当前实体 uid 与稳定身份，供重派生后按 ref/identity 重映射（raw 编辑不换 uid）。 */
export function captureUidSnapshot(
  doc: Pick<ScenarioDoc, 'obstacles' | 'trafficLights'>,
): DocUidSnapshot {
  return {
    obstacles: doc.obstacles.map((ob) => ({
      uid: ob.uid,
      ref: ob.ref ? { ...ob.ref } : null,
      name: ob.name,
      apolloId: ob.apolloId,
      events: ob.events.map((ev) => ({
        uid: ev.uid,
        ref: ev.ref ? { ...ev.ref } : null,
        name: ev.name,
      })),
    })),
    trafficLights: doc.trafficLights.map((tl) => ({
      uid: tl.uid,
      ref: tl.ref ? { ...tl.ref } : null,
      signalId: tl.signalId,
    })),
  };
}

/**
 * 用 `doc.raw` 重新派生归一化字段（meta/ego/obstacles/trafficLights）。
 * 传入编辑前的 uid 快照时，按 ref → name/apolloId → 新建实体顺序把旧 uid 映射回去。
 */
export function rederiveScenarioDoc(
  doc: ScenarioDoc,
  snapshot: DocUidSnapshot = captureUidSnapshot(doc),
): void {
  const derived = deriveScenarioFields(doc.raw, doc.format);
  doc.meta = derived.meta;
  doc.ego = derived.ego;
  doc.obstacles = remapObstacles(derived.obstacles, snapshot.obstacles);
  doc.trafficLights = remapTrafficLights(derived.trafficLights, snapshot.trafficLights);
}

/**
 * 语义编辑写回：先把归一化编辑序列化进 `doc.raw`，再从 raw 重派生并保持 uid 稳定。
 * 这样 raw 永远是完整文件 JSON 的单一事实源，语义编辑与 raw/schema 编辑不会分叉。
 */
export function syncScenarioDoc(
  doc: ScenarioDoc,
  snapshot: DocUidSnapshot = captureUidSnapshot(doc),
): void {
  doc.raw = serializeScenario(doc);
  rederiveScenarioDoc(doc, snapshot);
}

function obstacleRefKey(ref: ObstacleRef | null): string | null {
  if (!ref) return null;
  if (ref.kind === 'openscenario') {
    if (ref.objIndex !== undefined) return `os:${ref.objIndex}`;
    return ref.privateIndex !== undefined ? `os-p:${ref.privateIndex}` : null;
  }
  return ref.agentIndex !== undefined ? `classic:${ref.agentIndex}` : null;
}

function eventRefKey(ref: EventRef | null): string | null {
  if (!ref) return null;
  return `${ref.storyIndex}/${ref.actIndex}/${ref.mgIndex}/${ref.manIndex}/${ref.eventIndex}`;
}

function lightRefKey(ref: TrafficLightRef | null): string | null {
  if (!ref) return null;
  return `${ref.kind}:${ref.tlIndex}`;
}

function matchObstacle(
  next: ScenarioObstacle,
  olds: readonly ObstacleIdentity[],
  used: readonly boolean[],
): number {
  const key = obstacleRefKey(next.ref);
  const named = next.name !== '';
  // 强身份（ref + name）优先；其次是 name+apolloId（删除/插入导致索引漂移时仍能对上）。
  if (key && named) {
    const idx = olds.findIndex(
      (o, i) => !used[i] && obstacleRefKey(o.ref) === key && o.name === next.name,
    );
    if (idx >= 0) return idx;
  }
  if (named) {
    const idx = olds.findIndex(
      (o, i) => !used[i] && o.name === next.name && o.apolloId === next.apolloId,
    );
    if (idx >= 0) return idx;
  }
  if (key) {
    const idx = olds.findIndex((o, i) => !used[i] && obstacleRefKey(o.ref) === key);
    if (idx >= 0) return idx;
  }
  if (named) {
    const idx = olds.findIndex((o, i) => !used[i] && o.name === next.name);
    if (idx >= 0) return idx;
  }
  // 语义新建的实体在同步前 ref=null：按 apolloId 匹配未使用的 ref=null 旧实体。
  return olds.findIndex((o, i) => !used[i] && !o.ref && o.apolloId === next.apolloId);
}

function remapEvents(events: ScenarioEvent[], olds: readonly EventIdentity[]): ScenarioEvent[] {
  const used = olds.map(() => false);
  return events.map((ev) => {
    let idx = -1;
    const key = eventRefKey(ev.ref);
    if (key && ev.name !== '') {
      idx = olds.findIndex((o, i) => !used[i] && eventRefKey(o.ref) === key && o.name === ev.name);
    }
    if (idx < 0 && ev.name !== '') {
      idx = olds.findIndex((o, i) => !used[i] && o.name === ev.name);
    }
    if (idx < 0 && key) {
      idx = olds.findIndex((o, i) => !used[i] && eventRefKey(o.ref) === key);
    }
    if (idx < 0) idx = olds.findIndex((o, i) => !used[i] && !o.ref);
    if (idx < 0) return ev;
    used[idx] = true;
    return { ...ev, uid: olds[idx]!.uid };
  });
}

function remapObstacles(
  obstacles: ScenarioObstacle[],
  olds: readonly ObstacleIdentity[],
): ScenarioObstacle[] {
  const used = olds.map(() => false);
  return obstacles.map((ob) => {
    const idx = matchObstacle(ob, olds, used);
    if (idx < 0) return ob;
    used[idx] = true;
    return { ...ob, uid: olds[idx]!.uid, events: remapEvents(ob.events, olds[idx]!.events) };
  });
}

function remapTrafficLights(
  lights: ScenarioTrafficLight[],
  olds: readonly TrafficLightIdentity[],
): ScenarioTrafficLight[] {
  const used = olds.map(() => false);
  return lights.map((tl) => {
    let idx = -1;
    const key = lightRefKey(tl.ref);
    if (key && tl.signalId !== '') {
      idx = olds.findIndex(
        (o, i) => !used[i] && lightRefKey(o.ref) === key && o.signalId === tl.signalId,
      );
    }
    if (idx < 0 && tl.signalId !== '') {
      idx = olds.findIndex((o, i) => !used[i] && o.signalId === tl.signalId);
    }
    if (idx < 0 && key) {
      idx = olds.findIndex((o, i) => !used[i] && lightRefKey(o.ref) === key);
    }
    if (idx < 0) idx = olds.findIndex((o, i) => !used[i] && !o.ref);
    if (idx < 0) return tl;
    used[idx] = true;
    return { ...tl, uid: olds[idx]!.uid };
  });
}
