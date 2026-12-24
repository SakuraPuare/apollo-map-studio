import type { ScenarioDoc, ScenarioEvent, ScenarioObstacle, WorldPoint } from '@/types/scenario';
import { setAtPath, unsetAtPath } from '@/io/scenario/schema';
import { makeProjection } from '@/io/proto/projection';
import { reprojectScenarioDoc } from '@/io/scenario/reprojectScenario';
import type { ScenarioActions, ScenarioStore } from './scenarioStore';
import { mutateScenarioDoc, mutateScenarioRaw, replaceScenarioRaw } from './scenarioDraftSync';

type SetFn = (recipe: (state: ScenarioStore) => void) => void;

const POINT_EPS = 1e-3;

/** Apollo routingRequest waypoints are route nodes; start/end are their first/last. */
function samePoint2D(a: WorldPoint, b: WorldPoint): boolean {
  return (
    Number.isFinite(a.x) &&
    Number.isFinite(a.y) &&
    Number.isFinite(b.x) &&
    Number.isFinite(b.y) &&
    Math.hypot(a.x - b.x, a.y - b.y) <= POINT_EPS
  );
}

/** Keep routingRequest waypoint endpoints in sync when start/end moves. */
function syncWaypointCoords(waypoints: WorldPoint[], from: WorldPoint, to: WorldPoint): void {
  for (const wp of waypoints) {
    if (!samePoint2D(wp, from)) continue;
    wp.x = to.x;
    wp.y = to.y;
  }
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
          Object.assign(ob, patch);
          return true;
        });
      });
    },
    updateObstaclePosition(uid, position) {
      set((s) => {
        editDoc(s, (doc) => {
          const ob = doc.obstacles.find((o) => o.uid === uid);
          if (!ob) return false;
          ob.position = position;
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
          if (last && samePoint2D(last, doc.ego.end)) wps.splice(wps.length - 1, 0, p);
          else wps.push(p);
          return true;
        });
      });
    },
    updateEgoWaypoint(index, p) {
      set((s) => {
        editDoc(s, (doc) => {
          if (index < 0 || index >= doc.ego.waypoints.length) return false;
          const old = doc.ego.waypoints[index]!;
          const matchesStart = samePoint2D(old, doc.ego.start);
          const matchesEnd = samePoint2D(old, doc.ego.end);
          doc.ego.waypoints[index] = p;
          // Editing the route's first/last node moves the ego start/end too.
          if (matchesStart) {
            doc.ego.start = {
              ...doc.ego.start,
              x: p.x,
              y: p.y,
              ...(typeof p.h === 'number' ? { h: p.h } : {}),
            };
          }
          if (matchesEnd) {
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
          if (samePoint2D(target, doc.ego.start) || samePoint2D(target, doc.ego.end)) return false;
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
