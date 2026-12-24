import type { ScenarioDoc, ScenarioEvent, ScenarioObstacle } from '@/types/scenario';
import { setAtPath, unsetAtPath } from '@/io/scenario/schema';
import { makeProjection } from '@/io/proto/projection';
import { reprojectScenarioDoc } from '@/io/scenario/reprojectScenario';
import type { ScenarioActions, ScenarioStore } from './scenarioStore';
import { mutateScenarioDoc, mutateScenarioRaw, replaceScenarioRaw } from './scenarioDraftSync';

type SetFn = (recipe: (state: ScenarioStore) => void) => void;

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
          Object.assign(doc.ego, patch);
          return true;
        });
      });
    },
    setEgoPoint(role, p) {
      set((s) => {
        editDoc(s, (doc) => {
          doc.ego[role] = p;
          return true;
        });
      });
    },
    addEgoWaypoint(p) {
      set((s) => {
        editDoc(s, (doc) => {
          doc.ego.waypoints.push(p);
          return true;
        });
      });
    },
    updateEgoWaypoint(index, p) {
      set((s) => {
        editDoc(s, (doc) => {
          if (index < 0 || index >= doc.ego.waypoints.length) return false;
          doc.ego.waypoints[index] = p;
          return true;
        });
      });
    },
    removeEgoWaypoint(index) {
      set((s) => {
        editDoc(s, (doc) => {
          if (index < 0 || index >= doc.ego.waypoints.length) return false;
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
