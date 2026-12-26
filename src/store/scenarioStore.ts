import { create } from 'zustand';
import { temporal } from 'zundo';
import { immer } from 'zustand/middleware/immer';
import { enableMapSet } from 'immer';
import { nanoid } from 'nanoid';
import type { ScenarioDoc } from '@/types/scenario';
import { makeBlankScenario } from '@/io/scenario/factory';
import { createEditActions } from './scenarioEditActions';
import type {
  ScenarioActions,
  ScenarioSession,
  ScenarioState,
  ScenarioStore,
} from './scenarioStoreTypes';

export type {
  ScenarioActions,
  ScenarioSession,
  ScenarioStore,
  SelectedKind,
} from './scenarioStoreTypes';

enableMapSet();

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
