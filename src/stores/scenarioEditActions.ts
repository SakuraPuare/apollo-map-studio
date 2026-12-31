import type {
  ObstacleKind,
  ScenarioDoc,
  ScenarioEvent,
  ScenarioEventAction,
  ScenarioObstacle,
  WorldPoint,
} from '@/types/scenario';
import { isRecord } from '@/io/scenario/detect';
import { setAtPath, unsetAtPath } from '@/io/scenario/schema';
import { setScenarioTrafficFlow } from '@/io/scenario/trafficFlow';
import {
  MISC_OBJECT_CATEGORY_VALUES,
  PEDESTRIAN_CATEGORY_VALUES,
} from '@/io/scenario/schema/oscEntities';
import { makeProjection } from '@/io/proto/projection';
import { sameRoutePoint } from '@/core/geometry/scenarioRoutePoints';
import { reprojectScenarioDoc } from '@/io/scenario/reprojectScenario';
import type { ScenarioActions, ScenarioStore } from './scenarioStoreTypes';
import { mutateScenarioDoc, mutateScenarioRaw, replaceScenarioRaw } from './scenarioDraftSync';

type SetFn = (recipe: (state: ScenarioStore) => void) => void;

/** Keep routingRequest waypoint endpoints in sync when start/end moves. */
function syncWaypointCoords(
  waypoints: WorldPoint[],
  from: WorldPoint | undefined,
  to: WorldPoint,
): void {
  if (!from) return;
  for (const wp of waypoints) {
    if (!sameRoutePoint(wp, from)) continue;
    wp.x = to.x;
    wp.y = to.y;
  }
}

/** 重写 raw 中所有 entityRef 字段（字符串或 { entityRef }）里的实体名。 */
function rewriteEntityRefsInRaw(node: unknown, from: string, to: string): void {
  if (Array.isArray(node)) {
    for (const item of node) rewriteEntityRefsInRaw(item, from, to);
    return;
  }
  if (!isRecord(node)) return;
  if (node.entityRef === from) node.entityRef = to;
  for (const value of Object.values(node)) rewriteEntityRefsInRaw(value, from, to);
}

/** 同步归一化模型里的事件引用（触发目标 / 变道参照 / 相对速度实体）。 */
function rewriteEntityRefsInEvents(
  obstacles: readonly ScenarioObstacle[],
  from: string,
  to: string,
): void {
  for (const ev of obstacles.flatMap((ob) => ob.events)) {
    if (ev.trigger?.targetRef === from) ev.trigger.targetRef = to;
    if (ev.trigger?.triggeringEntityRefs) {
      ev.trigger.triggeringEntityRefs = ev.trigger.triggeringEntityRefs.map((name) =>
        name === from ? to : name,
      );
    }
    const actions = new Set<ScenarioEventAction>(
      ev.actions ? [ev.action, ...ev.actions] : [ev.action],
    );
    for (const action of actions) {
      if (action.kind === 'laneChange' && action.targetRef === from) {
        action.targetRef = to;
      } else if (action.kind === 'speed' && action.relativeTargetSpeed?.entityRef === from) {
        action.relativeTargetSpeed.entityRef = to;
      }
    }
  }
}

/**
 * 移动/旋转障碍物：同步变换轨迹顶点，保持轨迹相对位姿。
 * 单顶点轨迹（静态障碍物惯例）严格跟随 teleport pose；多顶点按位置增量平移、
 * 按朝向增量绕旧位置旋转（顶点自带 heading 时同步旋转）。
 */
function moveObstaclePose(ob: ScenarioObstacle, next: WorldPoint): void {
  const prev = ob.position;
  ob.position = next;
  if (ob.trajectory.length === 0) return;
  if (ob.trajectory.length === 1) {
    const vertex = ob.trajectory[0]!;
    ob.trajectory = [
      {
        ...vertex,
        x: next.x,
        y: next.y,
        ...(typeof next.h === 'number' ? { h: next.h } : {}),
      },
    ];
    return;
  }
  const dx = next.x - prev.x;
  const dy = next.y - prev.y;
  const dh = (next.h ?? 0) - (prev.h ?? 0);
  if (dx === 0 && dy === 0 && dh === 0) return;
  const cos = Math.cos(dh);
  const sin = Math.sin(dh);
  ob.trajectory = ob.trajectory.map((vertex) => {
    const rx = vertex.x - prev.x;
    const ry = vertex.y - prev.y;
    return {
      ...vertex,
      x: prev.x + rx * cos - ry * sin + dx,
      y: prev.y + rx * sin + ry * cos + dy,
      ...(typeof vertex.h === 'number' ? { h: vertex.h + dh } : {}),
    };
  });
}

type SessionActionKey =
  | 'setProjString'
  | 'openScenario'
  | 'closeScenario'
  | 'selectObstacle'
  | 'selectTrafficLight'
  | 'selectEgo'
  | 'clearSelection'
  | 'markCurrentSaved'
  | 'setNotice'
  | 'newScenario';

type EditActionKeys = Exclude<keyof ScenarioActions, SessionActionKey>;

/**
 * 保持 kind 与 OS category 一致：vehicle↔bicycle 由 vehicleCategory 决定；
 * 跨 holder 改 kind 时把 category 重置为新 kind 的合法默认值（避免写出非法枚举）；
 * staticObstacle/unknown 无 category。
 */
function categoryForKind(kind: ObstacleKind, category: string | undefined): string | undefined {
  if (kind === 'bicycle') return 'bicycle';
  if (kind === 'vehicle') return category && category !== 'bicycle' ? category : 'car';
  if (kind === 'pedestrian') {
    return category && (PEDESTRIAN_CATEGORY_VALUES as readonly string[]).includes(category)
      ? category
      : 'pedestrian';
  }
  if (kind === 'miscObject') {
    return category && (MISC_OBJECT_CATEGORY_VALUES as readonly string[]).includes(category)
      ? category
      : 'none';
  }
  return undefined;
}

function normalizeKindCategory(
  prevKind: ObstacleKind,
  prevCategory: string | undefined,
  patch: { kind?: ObstacleKind; category?: string },
): { kind: ObstacleKind; category: string | undefined } {
  let kind = patch.kind ?? prevKind;
  let category = 'category' in patch ? patch.category : prevCategory;
  const kindChanged = patch.kind !== undefined && patch.kind !== prevKind;
  const categoryChanged = 'category' in patch && patch.category !== prevCategory;

  if (categoryChanged && (kind === 'vehicle' || kind === 'bicycle')) {
    kind = category === 'bicycle' ? 'bicycle' : 'vehicle';
  }
  if (kindChanged || (categoryChanged && kind !== 'vehicle' && kind !== 'bicycle')) {
    category = categoryForKind(kind, category);
  }
  return { kind, category };
}

/** 重派生后若选中实体已不存在（raw 删除/语义删除），清理对应选中态。 */
function pruneSelection(s: ScenarioStore, doc: ScenarioDoc): void {
  if (s.selectedObstacleUid && !doc.obstacles.some((o) => o.uid === s.selectedObstacleUid)) {
    s.selectedObstacleUid = null;
    if (s.selectedKind === 'obstacle') s.selectedKind = null;
  }
  if (
    s.selectedTrafficLightUid &&
    !doc.trafficLights.some((t) => t.uid === s.selectedTrafficLightUid)
  ) {
    s.selectedTrafficLightUid = null;
    if (s.selectedKind === 'trafficLight') s.selectedKind = null;
  }
}

/** 对 active doc 做语义编辑并写回 raw/重派生；返回是否真的改了东西。 */
function editDoc(s: ScenarioStore, run: (doc: ScenarioDoc) => boolean): boolean {
  const entry = s.current;
  if (!entry) return false;
  const changed = mutateScenarioDoc(entry.doc, run);
  if (changed) {
    entry.dirty = true;
    pruneSelection(s, entry.doc);
  }
  return changed;
}

/** 编辑级动作：均作用于当前激活文档，并保持 raw 与归一化投影同步。 */
export function createEditActions(set: SetFn): Pick<ScenarioActions, EditActionKeys> {
  return {
    reprojectCurrentScenario(fromProjString, toProjString) {
      if (fromProjString === toProjString) return false;
      let changed = false;
      set((s) => {
        const from = makeProjection(fromProjString);
        const to = makeProjection(toProjString);
        changed = editDoc(s, (doc) => reprojectScenarioDoc(doc, from, to));
      });
      return changed;
    },
    updateObstacle(uid, patch) {
      set((s) => {
        editDoc(s, (doc) => {
          const ob = doc.obstacles.find((o) => o.uid === uid);
          if (!ob) return false;
          const { name, apolloId, kind: patchKind, category: patchCategory, ...rest } = patch;
          let nextName = ob.name;
          if (name !== undefined && name !== ob.name) {
            // classic 实体名由 agent.id 派生，不能独立改名；OS 实体名需非空且唯一。
            if (doc.format !== 'openscenario') return false;
            if (name.trim() === '') return false;
            if (doc.obstacles.some((o) => o.uid !== uid && o.name === name)) return false;
            nextName = name;
          }
          let nextId = ob.apolloId;
          if (apolloId !== undefined && apolloId !== ob.apolloId) {
            if (!Number.isInteger(apolloId) || apolloId < 0) return false;
            if (doc.obstacles.some((o) => o.uid !== uid && o.apolloId === apolloId)) return false;
            nextId = apolloId;
          }
          if (doc.format === 'openscenario' && (patchKind !== undefined || 'category' in patch)) {
            const normalized = normalizeKindCategory(ob.kind, ob.category, {
              kind: patchKind,
              ...('category' in patch ? { category: patchCategory } : {}),
            });
            ob.kind = normalized.kind;
            if (normalized.category === undefined) delete ob.category;
            else ob.category = normalized.category;
          } else if (patchKind !== undefined) {
            ob.kind = patchKind;
          }
          Object.assign(ob, rest);
          if (nextName !== ob.name) {
            const previous = ob.name;
            rewriteEntityRefsInRaw(doc.raw, previous, nextName);
            rewriteEntityRefsInEvents(doc.obstacles, previous, nextName);
            ob.name = nextName;
          }
          ob.apolloId = nextId;
          return true;
        });
      });
    },
    updateObstaclePosition(uid, position) {
      set((s) => {
        editDoc(s, (doc) => {
          const ob = doc.obstacles.find((o) => o.uid === uid);
          if (!ob) return false;
          moveObstaclePose(ob, position);
          return true;
        });
      });
    },
    addObstacle(ob) {
      set((s) => {
        const changed = editDoc(s, (doc) => {
          doc.obstacles.push(ob);
          return true;
        });
        if (!changed) return;
        s.selectedObstacleUid = ob.uid;
        s.selectedTrafficLightUid = null;
        s.selectedKind = 'obstacle';
      });
    },
    removeObstacle(uid) {
      set((s) => {
        editDoc(s, (doc) => {
          const idx = doc.obstacles.findIndex((o) => o.uid === uid);
          if (idx < 0) return false;
          doc.obstacles.splice(idx, 1);
          return true;
        });
      });
    },
    updateEgo(patch) {
      set((s) => {
        editDoc(s, (doc) => {
          if (Object.keys(patch).length === 0) return false;
          if (patch.start) syncWaypointCoords(doc.ego.waypoints, doc.ego.start, patch.start);
          if (patch.end) syncWaypointCoords(doc.ego.waypoints, doc.ego.end, patch.end);
          Object.assign(doc.ego, patch);
          return true;
        });
      });
    },
    setEgoPoint(role, p) {
      set((s) => {
        editDoc(s, (doc) => {
          syncWaypointCoords(doc.ego.waypoints, doc.ego[role], p);
          doc.ego[role] = p;
          return true;
        });
      });
    },
    addEgoWaypoint(p) {
      set((s) => {
        editDoc(s, (doc) => {
          const wps = doc.ego.waypoints;
          const last = wps[wps.length - 1];
          // Route node list keeps end last: insert new via points before it.
          if (last && doc.ego.end && sameRoutePoint(last, doc.ego.end)) {
            wps.splice(wps.length - 1, 0, p);
          } else wps.push(p);
          return true;
        });
      });
    },
    updateEgoWaypoint(index, p) {
      set((s) => {
        editDoc(s, (doc) => {
          if (index < 0 || index >= doc.ego.waypoints.length) return false;
          const old = doc.ego.waypoints[index]!;
          const matchesStart = doc.ego.start !== undefined && sameRoutePoint(old, doc.ego.start);
          const matchesEnd = doc.ego.end !== undefined && sameRoutePoint(old, doc.ego.end);
          doc.ego.waypoints[index] = p;
          // Editing the route's first/last node moves the ego start/end too.
          if (matchesStart && doc.ego.start) {
            doc.ego.start = {
              ...doc.ego.start,
              x: p.x,
              y: p.y,
              ...(typeof p.h === 'number' ? { h: p.h } : {}),
            };
          }
          if (matchesEnd && doc.ego.end) {
            doc.ego.end = {
              ...doc.ego.end,
              x: p.x,
              y: p.y,
              ...(typeof p.h === 'number' ? { h: p.h } : {}),
            };
          }
          return true;
        });
      });
    },
    removeEgoWaypoint(index) {
      set((s) => {
        editDoc(s, (doc) => {
          if (index < 0 || index >= doc.ego.waypoints.length) return false;
          const target = doc.ego.waypoints[index]!;
          // start/end are required route endpoints; via points are removable.
          if (
            (doc.ego.start !== undefined && sameRoutePoint(target, doc.ego.start)) ||
            (doc.ego.end !== undefined && sameRoutePoint(target, doc.ego.end))
          ) {
            return false;
          }
          doc.ego.waypoints.splice(index, 1);
          return true;
        });
      });
    },
    setEgoWaypoints(waypoints) {
      set((s) => {
        editDoc(s, (doc) => {
          doc.ego.waypoints = waypoints.map((p) => ({ ...p }));
          return true;
        });
      });
    },
    addTrafficLight(tl) {
      set((s) => {
        const changed = editDoc(s, (doc) => {
          doc.trafficLights.push(tl);
          return true;
        });
        if (!changed) return;
        s.selectedTrafficLightUid = tl.uid;
        s.selectedObstacleUid = null;
        s.selectedKind = 'trafficLight';
      });
    },
    updateTrafficLight(uid, patch) {
      set((s) => {
        editDoc(s, (doc) => {
          const tl = doc.trafficLights.find((t) => t.uid === uid);
          if (!tl) return false;
          Object.assign(tl, patch);
          return true;
        });
      });
    },
    removeTrafficLight(uid) {
      set((s) => {
        editDoc(s, (doc) => {
          const idx = doc.trafficLights.findIndex((t) => t.uid === uid);
          if (idx < 0) return false;
          doc.trafficLights.splice(idx, 1);
          return true;
        });
      });
    },
    ...createTrajectoryActions(set),
    ...createEventActions(set),
    setTrafficFlow(enabled) {
      set((s) => {
        const entry = s.current;
        if (!entry) return;
        const changed = mutateScenarioRaw(entry.doc, (raw) => setScenarioTrafficFlow(raw, enabled));
        if (changed) {
          entry.dirty = true;
          pruneSelection(s, entry.doc);
        }
      });
    },
    setDocumentValue(path, value) {
      set((s) => {
        const entry = s.current;
        if (!entry) return;
        const changed = mutateScenarioRaw(entry.doc, (raw) => setAtPath(raw, path, value));
        if (changed) {
          entry.dirty = true;
          pruneSelection(s, entry.doc);
        }
      });
    },
    deleteDocumentValue(path) {
      set((s) => {
        const entry = s.current;
        if (!entry) return;
        const changed = mutateScenarioRaw(entry.doc, (raw) => unsetAtPath(raw, path));
        if (changed) {
          entry.dirty = true;
          pruneSelection(s, entry.doc);
        }
      });
    },
    replaceDocumentRaw(raw, format) {
      set((s) => {
        const entry = s.current;
        if (!entry) return;
        const changed = replaceScenarioRaw(entry.doc, raw, format);
        if (changed) {
          entry.dirty = true;
          pruneSelection(s, entry.doc);
        }
      });
    },
  };
}

/** 轨迹顶点动作。更新轨迹后同步 moving（length>1）。 */
function createTrajectoryActions(
  set: SetFn,
): Pick<
  ScenarioActions,
  'addTrajectoryVertex' | 'updateTrajectoryVertex' | 'removeTrajectoryVertex'
> {
  const syncMoving = (ob: ScenarioObstacle) => {
    ob.moving = ob.trajectory.length > 1;
  };
  return {
    addTrajectoryVertex(uid, v) {
      set((s) => {
        editDoc(s, (doc) => {
          const ob = doc.obstacles.find((o) => o.uid === uid);
          if (!ob) return false;
          ob.trajectory.push(v);
          syncMoving(ob);
          return true;
        });
      });
    },
    updateTrajectoryVertex(uid, index, v) {
      set((s) => {
        editDoc(s, (doc) => {
          const ob = doc.obstacles.find((o) => o.uid === uid);
          if (!ob || index < 0 || index >= ob.trajectory.length) return false;
          ob.trajectory[index] = v;
          return true;
        });
      });
    },
    removeTrajectoryVertex(uid, index) {
      set((s) => {
        editDoc(s, (doc) => {
          const ob = doc.obstacles.find((o) => o.uid === uid);
          if (!ob || index < 0 || index >= ob.trajectory.length) return false;
          ob.trajectory.splice(index, 1);
          syncMoving(ob);
          return true;
        });
      });
    },
  };
}

/** 动态事件动作。 */
function createEventActions(
  set: SetFn,
): Pick<ScenarioActions, 'addEvent' | 'updateEvent' | 'removeEvent'> {
  return {
    addEvent(uid, ev) {
      set((s) => {
        editDoc(s, (doc) => {
          const ob = doc.obstacles.find((o) => o.uid === uid);
          if (!ob) return false;
          ob.events.push(ev);
          return true;
        });
      });
    },
    updateEvent(uid, index, patch) {
      set((s) => {
        editDoc(s, (doc) => {
          const ev = doc.obstacles.find((o) => o.uid === uid)?.events[index];
          if (!ev) return false;
          Object.assign(ev, patch);
          syncEventActions(ev, patch);
          return true;
        });
      });
    },
    removeEvent(uid, index) {
      set((s) => {
        editDoc(s, (doc) => {
          const ob = doc.obstacles.find((o) => o.uid === uid);
          if (!ob || index < 0 || index >= ob.events.length) return false;
          ob.events.splice(index, 1);
          return true;
        });
      });
    },
  };
}

/** 保持 `action`（首动作）与可选 `actions` 序列一致。 */
function syncEventActions(ev: ScenarioEvent, patch: Partial<ScenarioEvent>): void {
  if (patch.actions) {
    const first = patch.actions[0];
    if (first) ev.action = first;
    if (patch.actions.length <= 1) delete ev.actions;
  } else if (patch.action && ev.actions && ev.actions.length > 0) {
    ev.actions[0] = ev.action;
  }
}
