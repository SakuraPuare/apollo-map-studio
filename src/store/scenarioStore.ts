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

/** 当前打开的唯一场景会话（一次只编辑一个场景）。 */
export interface ScenarioSession {
  /** 编辑器内部稳定 key（换文档时变化，用于地图 fitBounds 复位）。 */
  key: string;
  /** 来源文件名（展示/导出用）。 */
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
  /** 当前打开的场景；同一时间只允许一个。 */
  current: ScenarioSession | null;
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
  /** 打开场景并替换当前场景（新场景恒为未修改状态）。 */
  openScenario(entry: ScenarioSession): void;
  /** 关闭当前场景并清空选中态。 */
  closeScenario(): void;
  selectObstacle(uid: string | null): void;
  selectTrafficLight(uid: string | null): void;
  selectEgo(): void;
  /** 清空全部选中态（点空白/Escape）。幂等。 */
  clearSelection(): void;
  /** 标记当前场景已保存（导出后清除未保存标记）。 */
  markCurrentSaved(): void;
  /** 写入/清除文件级操作提示。 */
  setNotice(message: string | null): void;
  /** Re-project the current scenario's world coordinates from one CRS to another. */
  reprojectCurrentScenario(fromProjString: string, toProjString: string): boolean;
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
  /** Replace all ego waypoints (e.g. after planning a route along lanes). */
  setEgoWaypoints(waypoints: WorldPoint[]): void;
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
  /** 用整份 JSON 替换当前文档（原始 JSON 编辑器“应用”）。 */
  replaceDocumentRaw(raw: Record<string, unknown>, format: ScenarioFormat): void;
}

export type ScenarioStore = ScenarioState & ScenarioActions;

type SetFn = (recipe: (state: ScenarioStore) => void) => void;

/** 会话级动作：加载/激活/移除/选择。 */
function createSessionActions(
  set: SetFn,
): Pick<
  ScenarioActions,
  | 'setProjString'
  | 'openScenario'
  | 'closeScenario'
  | 'selectObstacle'
  | 'selectTrafficLight'
  | 'selectEgo'
  | 'clearSelection'
  | 'markCurrentSaved'
  | 'setNotice'
  | 'newScenario'
> {
  return {
    setProjString(proj) {
      set((s) => {
        s.projString = proj;
      });
    },
    openScenario(entry) {
      set((s) => {
        s.current = { ...entry, dirty: false };
        s.notice = null;
        clearSelection(s);
      });
    },
    closeScenario() {
      set((s) => {
        s.current = null;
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
    clearSelection() {
      set((s) => {
        clearSelection(s);
      });
    },
    markCurrentSaved() {
      set((s) => {
        if (s.current) s.current.dirty = false;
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
        const entry: ScenarioSession = { key: nanoid(), filename, doc, dirty: true };
        s.current = entry;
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

/** 撤销栈只记录文档编辑；500 条足够覆盖 61 障碍物的长会话。 */
export const SCENARIO_HISTORY_LIMIT = 500;

const docFingerprints = new WeakMap<ScenarioDoc, string>();

/** 语义编辑会重建 doc 引用；用惰性指纹区分真实文档变化与 no-op 赋值。 */
function docFingerprint(doc: ScenarioDoc): string {
  let fingerprint = docFingerprints.get(doc);
  if (fingerprint === undefined) {
    fingerprint = JSON.stringify(doc);
    docFingerprints.set(doc, fingerprint);
  }
  return fingerprint;
}

function sameHistoryEntry(past: ScenarioSession | null, current: ScenarioSession | null): boolean {
  if (past === current) return true;
  if (!past || !current) return false;
  if (past.key !== current.key) return false;
  if (past.doc === current.doc) return true;
  return docFingerprint(past.doc) === docFingerprint(current.doc);
}

interface ScenarioHistoryState {
  current: ScenarioSession | null;
}

export const useScenarioStore = create<ScenarioStore>()(
  temporal(
    immer<ScenarioStore>((set) => ({
      current: null,
      projString: null,
      selectedObstacleUid: null,
      selectedTrafficLightUid: null,
      selectedKind: null,
      notice: null,
      ...createSessionActions(set),
      ...createEditActions(set),
    })),
    {
      partialize: (state): ScenarioHistoryState => ({ current: state.current }),
      equality: (past, current) => sameHistoryEntry(past.current, current.current),
      limit: SCENARIO_HISTORY_LIMIT,
    },
  ),
);

const temporalState = useScenarioStore.temporal.getState();

/** Undo/redo 恢复的文档可能不再包含当前选中实体：清掉悬空选中态（不写入历史）。 */
function pruneSelectionAfterHistory(): void {
  const state = useScenarioStore.getState();
  const entry = state.current;
  if (!entry) return;
  const obstacleGone =
    state.selectedObstacleUid !== null &&
    !entry.doc.obstacles.some((o) => o.uid === state.selectedObstacleUid);
  const lightGone =
    state.selectedTrafficLightUid !== null &&
    !entry.doc.trafficLights.some((t) => t.uid === state.selectedTrafficLightUid);
  if (!obstacleGone && !lightGone) return;
  useScenarioStore.setState((s) => {
    if (obstacleGone) {
      s.selectedObstacleUid = null;
      if (s.selectedKind === 'obstacle') s.selectedKind = null;
    }
    if (lightGone) {
      s.selectedTrafficLightUid = null;
      if (s.selectedKind === 'trafficLight') s.selectedKind = null;
    }
  });
}

useScenarioStore.temporal.setState({
  undo: (steps?: number) => {
    temporalState.undo(steps);
    pruneSelectionAfterHistory();
  },
  redo: (steps?: number) => {
    temporalState.redo(steps);
    pruneSelectionAfterHistory();
  },
});
