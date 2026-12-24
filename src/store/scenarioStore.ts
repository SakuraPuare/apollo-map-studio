import { create } from 'zustand';
import { temporal } from 'zundo';
import { immer } from 'zustand/middleware/immer';
import { enableMapSet } from 'immer';
import { nanoid } from 'nanoid';
import type {
  ScenarioDiagnostic,
  ScenarioDoc,
  ScenarioEgo,
  ScenarioEvent,
  ScenarioFormat,
  ScenarioObstacle,
  ScenarioTrafficLight,
  TrajectoryVertex,
  WorldPoint,
} from '@/types/scenario';
import { makeBlankScenario, type BlankScenarioOptions } from '@/io/scenario/factory';
import { createEditActions } from './scenarioEditActions';

enableMapSet();

/** 一份已加载场景的会话条目（用于浏览面板）。 */
export interface LoadedScenario {
  /** 编辑器内部稳定 key。 */
  key: string;
  /** 来源文件名（展示用）。 */
  filename: string;
  doc: ScenarioDoc;
  /** 加载/导入阶段产生的诊断（xosc 导入、schema 校验等）。 */
  diagnostics?: ScenarioDiagnostic[];
  /** 来源类型（JSON 场景文件或 .xosc 导入）。 */
  sourceKind?: 'json' | 'xosc';
  /** 自加载/上次导出以来是否有未保存编辑。 */
  dirty?: boolean;
}

/** 当前选中实体的类别（驱动 Inspector 分发）。 */
export type SelectedKind = 'obstacle' | 'trafficLight' | 'ego' | null;

interface ScenarioState {
  /** 已加载的场景列表（可同时载入多份用于浏览/对比）。 */
  loaded: LoadedScenario[];
  /** 当前激活渲染/编辑的场景 key。 */
  activeKey: string | null;
  /** 渲染所用投影字符串（来自所加载地图，或用户选择）。 */
  projString: string | null;
  /** 当前选中的障碍物 uid（驱动 Inspector）。 */
  selectedObstacleUid: string | null;
  /** 当前选中的红绿灯 uid。 */
  selectedTrafficLightUid: string | null;
  /** 当前选中实体类别。 */
  selectedKind: SelectedKind;
  /** 最近一次文件级操作的结果提示（菜单/命令面板触发时展示）。 */
  notice: string | null;
}

export interface ScenarioActions {
  setProjString(proj: string | null): void;
  addLoaded(entry: LoadedScenario): void;
  setActive(key: string | null): void;
  removeLoaded(key: string): void;
  clear(): void;
  selectObstacle(uid: string | null): void;
  selectTrafficLight(uid: string | null): void;
  selectEgo(): void;
  /** 标记当前激活场景已保存（导出后清除未保存标记）。 */
  markActiveSaved(): void;
  /** 写入/清除文件级操作提示。 */
  setNotice(message: string | null): void;
  // 新建
  newScenario(format: ScenarioFormat, opts?: BlankScenarioOptions & { filename?: string }): void;
  // editing — all operate on the active doc
  updateObstacle(uid: string, patch: Partial<ScenarioObstacle>): void;
  updateObstaclePosition(uid: string, position: WorldPoint): void;
  addObstacle(ob: ScenarioObstacle): void;
  removeObstacle(uid: string): void;
  updateEgo(patch: Partial<ScenarioEgo>): void;
  setEgoPoint(role: 'start' | 'end', p: WorldPoint): void;
  addEgoWaypoint(p: WorldPoint): void;
  updateEgoWaypoint(index: number, p: WorldPoint): void;
  removeEgoWaypoint(index: number): void;
  addTrafficLight(tl: ScenarioTrafficLight): void;
  updateTrafficLight(uid: string, patch: Partial<ScenarioTrafficLight>): void;
  removeTrafficLight(uid: string): void;
  // 轨迹顶点
  addTrajectoryVertex(uid: string, v: TrajectoryVertex): void;
  updateTrajectoryVertex(uid: string, index: number, v: TrajectoryVertex): void;
  removeTrajectoryVertex(uid: string, index: number): void;
  // 动态事件
  addEvent(uid: string, ev: ScenarioEvent): void;
  updateEvent(uid: string, index: number, patch: Partial<ScenarioEvent>): void;
  removeEvent(uid: string, index: number): void;
  // raw/schema 路径编辑（相对文档根）
  setDocumentValue(path: readonly (string | number)[], value: unknown): void;
  deleteDocumentValue(path: readonly (string | number)[]): void;
}

export type ScenarioStore = ScenarioState & ScenarioActions;

type SetFn = (recipe: (state: ScenarioStore) => void) => void;

/** 会话级动作：加载/激活/移除/选择。 */
function createSessionActions(
  set: SetFn,
): Pick<
  ScenarioActions,
  | 'setProjString'
  | 'addLoaded'
  | 'setActive'
  | 'removeLoaded'
  | 'clear'
  | 'selectObstacle'
  | 'selectTrafficLight'
  | 'selectEgo'
  | 'markActiveSaved'
  | 'setNotice'
  | 'newScenario'
> {
  return {
    setProjString(proj) {
      set((s) => {
        s.projString = proj;
      });
    },
    addLoaded(entry) {
      set((s) => {
        const cleanEntry: LoadedScenario = { ...entry, dirty: false };
        const existing = s.loaded.findIndex((l) => l.key === entry.key);
        if (existing >= 0) s.loaded[existing] = cleanEntry;
        else s.loaded.push(cleanEntry);
        s.activeKey = entry.key;
        s.notice = null;
        clearSelection(s);
      });
    },
    setActive(key) {
      set((s) => {
        s.activeKey = key;
        s.notice = null;
        clearSelection(s);
      });
    },
    removeLoaded(key) {
      set((s) => {
        s.loaded = s.loaded.filter((l) => l.key !== key);
        s.notice = null;
        if (s.activeKey === key) {
          s.activeKey = s.loaded[0]?.key ?? null;
          clearSelection(s);
        }
      });
    },
    clear() {
      set((s) => {
        s.loaded = [];
        s.activeKey = null;
        s.notice = null;
        clearSelection(s);
      });
    },
    selectObstacle(uid) {
      set((s) => {
        selectObstacleIn(s, uid);
      });
    },
    selectTrafficLight(uid) {
      set((s) => {
        s.selectedTrafficLightUid = uid;
        s.selectedObstacleUid = null;
        s.selectedKind = uid ? 'trafficLight' : null;
      });
    },
    selectEgo() {
      set((s) => {
        s.selectedObstacleUid = null;
        s.selectedTrafficLightUid = null;
        s.selectedKind = 'ego';
      });
    },
    markActiveSaved() {
      set((s) => {
        const entry = s.loaded.find((l) => l.key === s.activeKey);
        if (entry) entry.dirty = false;
      });
    },
    setNotice(message) {
      set((s) => {
        s.notice = message;
      });
    },
    newScenario(format, opts) {
      set((s) => {
        const doc = makeBlankScenario(format, opts);
        const filename = opts?.filename ?? `untitled-${format}.json`;
        const entry: LoadedScenario = { key: nanoid(), filename, doc, dirty: true };
        s.loaded.push(entry);
        s.activeKey = entry.key;
        s.notice = null;
        clearSelection(s);
      });
    },
  };
}

/** 清空全部选中态。 */
function clearSelection(s: ScenarioState): void {
  s.selectedObstacleUid = null;
  s.selectedTrafficLightUid = null;
  s.selectedKind = null;
}

function selectObstacleIn(s: ScenarioState, uid: string | null): void {
  s.selectedObstacleUid = uid;
  s.selectedTrafficLightUid = null;
  s.selectedKind = uid ? 'obstacle' : null;
}

export const useScenarioStore = create<ScenarioStore>()(
  temporal(
    immer<ScenarioStore>((set) => ({
      loaded: [],
      activeKey: null,
      projString: null,
      selectedObstacleUid: null,
      selectedTrafficLightUid: null,
      selectedKind: null,
      notice: null,
      ...createSessionActions(set),
      ...createEditActions(set),
    })),
    {
      partialize: (state) => ({ loaded: state.loaded, activeKey: state.activeKey }),
      limit: 100,
    },
  ),
);
