import { create, type StateCreator } from 'zustand';
import type { SnapTarget } from '@/core/geometry/snap';
import type { BoundaryLineType } from '@/types/apollo';
import type { ScenarioTarget } from '@/types/scenario';
import {
  DEFAULT_LANE_COUNT,
  DEFAULT_LANE_DIRECTION,
  coerceLaneCount,
  coerceLaneDirection,
  type LaneDirectionMode,
} from '@/core/geometry/laneTemplates';
import {
  readDrawKeepTool,
  readGridEnabled,
  readSnapEnabled,
  useSettingsStore,
} from './settingsStore';

// ─── Entity type visibility / lock state ────────────────────

const ENTITY_TYPES = [
  'road',
  'lane',
  'junction',
  'parkingSpace',
  'parkingLot',
  'signal',
  'crosswalk',
  'stopSign',
  'yieldSign',
  'speedBump',
  'clearArea',
  'pncJunction',
  'rsu',
  'area',
  'barrierGate',
  'overlap',
  'speedControl',
  'polyline',
  'catmullRom',
  'bezier',
  'arc',
  'rect',
  'polygon',
] as const;

interface LayerState {
  visible: boolean;
  locked: boolean;
}

export type LayerStates = Record<string, LayerState>;

export function isEntityTypeVisible(layerStates: LayerStates, type: string): boolean {
  return layerStates[type]?.visible ?? true;
}

export function isEntityTypeLocked(layerStates: LayerStates, type: string): boolean {
  return layerStates[type]?.locked ?? false;
}

export function isEntityTypeInteractive(layerStates: LayerStates, type: string): boolean {
  return isEntityTypeVisible(layerStates, type) && !isEntityTypeLocked(layerStates, type);
}

// ─── UI State ───────────────────────────────────────────────

export type AppMode = 'drawing' | 'scene';

type StatusNoticeTone = 'info' | 'warn';

interface StatusNotice {
  id: number;
  message: string;
  tone: StatusNoticeTone;
}

interface UIState {
  // App mode — drawing (绘图模式) vs scene (场景模式)
  appMode: AppMode;

  // Grid & Snap
  gridEnabled: boolean;
  snapEnabled: boolean;

  // Sticky draw mode: keep element + tool armed after a valid commit.
  drawKeepTool: boolean;

  // Layer visibility/lock
  layerStates: LayerStates;

  // Viewport info (from MapLibre)
  cursorLngLat: [number, number] | null;
  currentZoom: number;
  focusEntityRequest: { entityId: string; requestId: number } | null;
  focusScenarioRequest: { target: ScenarioTarget; requestId: number } | null;
  fitMapContentRequest: { requestId: number } | null;

  // Transient status-bar notice (draw commit rejections, empty fit, …)
  statusNotice: StatusNotice | null;

  // Sidebar
  sidebarVisible: boolean;

  // Active snap indicator (live during drawing/dragging — null = no snap)
  currentSnapTarget: SnapTarget | null;

  // Connect mode — wait for two lane clicks then join their endpoints.
  connectMode: {
    active: boolean;
    /** First lane id, or null when waiting for the first click. */
    firstLaneId: string | null;
  };

  // Boundary brush — Word-like border pencil for lane boundary type segments.
  boundaryBrush: {
    active: boolean;
    type: BoundaryLineType;
  };

  // 多车道绘制选项：方向（单向/双向）+ 总车道数（双向按顺向+对向拆分）。
  laneDirection: LaneDirectionMode;
  laneCount: number;
}

interface UIActions {
  setAppMode: (mode: AppMode) => void;
  toggleAppMode: () => void;

  toggleGrid: () => void;
  toggleSnap: () => void;
  setGridEnabled: (value: boolean) => void;
  setSnapEnabled: (value: boolean) => void;
  setDrawKeepTool: (value: boolean) => void;

  setLayerVisible: (type: string, visible: boolean) => void;
  setLayerLocked: (type: string, locked: boolean) => void;
  toggleLayerVisible: (type: string) => void;
  toggleLayerLocked: (type: string) => void;

  setCursorLngLat: (pos: [number, number] | null) => void;
  setCurrentZoom: (zoom: number) => void;
  requestFocusEntity: (entityId: string) => void;
  clearFocusEntityRequest: (requestId: number) => void;
  requestFocusScenario: (target: ScenarioTarget) => void;
  clearFocusScenarioRequest: (requestId: number) => void;
  requestFitMapContent: () => void;
  clearFitMapContentRequest: (requestId: number) => void;

  showStatusNotice: (message: string, options?: { tone?: StatusNoticeTone }) => void;
  clearStatusNotice: (id?: number) => void;

  toggleSidebar: () => void;

  setSnapTarget: (target: SnapTarget | null) => void;

  /** Toggle connect-mode on/off. Auto-resets `firstLaneId` on disable. */
  toggleConnectMode: () => void;
  /** Force-disable connect mode (e.g. on ESC, after second click commits). */
  exitConnectMode: () => void;
  /** Record the first picked lane while in connect mode. */
  setConnectFirstLane: (id: string | null) => void;

  toggleBoundaryBrush: () => void;
  setBoundaryBrushType: (type: BoundaryLineType) => void;
  exitBoundaryBrush: () => void;

  setLaneDirection: (direction: LaneDirectionMode) => void;
  setLaneCount: (count: number) => void;
}

type UIStore = UIState & UIActions;
type UISet = Parameters<StateCreator<UIStore>>[0];
type UIGet = Parameters<StateCreator<UIStore>>[1];

const DEFAULT_LAYER_STATE: LayerState = { visible: true, locked: false };

let statusNoticeSeq = 0;

// Initialize all entity types as visible and unlocked
const defaultLayerStates: LayerStates = {};
for (const type of ENTITY_TYPES) {
  defaultLayerStates[type] = { ...DEFAULT_LAYER_STATE };
}

function patchLayer(
  layerStates: LayerStates,
  type: string,
  patch: Partial<LayerState>,
): Record<string, LayerState> {
  const cur = layerStates[type] ?? DEFAULT_LAYER_STATE;
  return { ...layerStates, [type]: { ...cur, ...patch } };
}

const initialUIState: UIState = {
  appMode: 'drawing',
  gridEnabled: readGridEnabled(),
  snapEnabled: readSnapEnabled(),
  drawKeepTool: readDrawKeepTool(),
  layerStates: defaultLayerStates,
  cursorLngLat: null,
  currentZoom: 18,
  focusEntityRequest: null,
  focusScenarioRequest: null,
  fitMapContentRequest: null,
  statusNotice: null,
  sidebarVisible: true,
  currentSnapTarget: null,
  connectMode: { active: false, firstLaneId: null },
  boundaryBrush: { active: false, type: 'SOLID_WHITE' },
  laneDirection: DEFAULT_LANE_DIRECTION,
  laneCount: DEFAULT_LANE_COUNT,
};

function sameSnapTarget(prev: SnapTarget | null, target: SnapTarget | null): boolean {
  return (
    prev === target ||
    Boolean(
      prev &&
      target &&
      prev.kind === target.kind &&
      prev.entityId === target.entityId &&
      prev.point.x === target.point.x &&
      prev.point.y === target.point.y,
    )
  );
}

type CoreUIActions = Omit<
  UIActions,
  | 'toggleBoundaryBrush'
  | 'setBoundaryBrushType'
  | 'exitBoundaryBrush'
  | 'showStatusNotice'
  | 'clearStatusNotice'
>;
type PreferenceActions = Pick<
  UIActions,
  'toggleGrid' | 'toggleSnap' | 'setGridEnabled' | 'setSnapEnabled' | 'setDrawKeepTool'
>;

function createUIActions(set: UISet, get: UIGet): CoreUIActions {
  const viewportActions = createViewportActions(set);
  const preferenceActions = createPreferenceActions(set, get);

  return {
    ...createAppModeActions(set),
    ...preferenceActions,

    setLayerVisible(type, visible) {
      set((s) => ({ layerStates: patchLayer(s.layerStates, type, { visible }) }));
    },
    setLayerLocked(type, locked) {
      set((s) => ({ layerStates: patchLayer(s.layerStates, type, { locked }) }));
    },
    toggleLayerVisible(type) {
      set((s) => ({
        layerStates: patchLayer(s.layerStates, type, {
          visible: !(s.layerStates[type]?.visible ?? true),
        }),
      }));
    },
    toggleLayerLocked(type) {
      set((s) => ({
        layerStates: patchLayer(s.layerStates, type, {
          locked: !(s.layerStates[type]?.locked ?? false),
        }),
      }));
    },

    setCursorLngLat(pos) {
      set({ cursorLngLat: pos });
    },
    setCurrentZoom(zoom) {
      set({ currentZoom: zoom });
    },

    toggleSidebar() {
      set((s) => ({ sidebarVisible: !s.sidebarVisible }));
    },

    setSnapTarget(target) {
      const prev = get().currentSnapTarget;
      if (sameSnapTarget(prev, target)) return;
      set({ currentSnapTarget: target });
    },

    toggleConnectMode() {
      set((s) => ({
        connectMode: s.connectMode.active
          ? { active: false, firstLaneId: null }
          : { active: true, firstLaneId: null },
        boundaryBrush: { ...s.boundaryBrush, active: false },
      }));
    },
    exitConnectMode() {
      set({ connectMode: { active: false, firstLaneId: null } });
    },
    setConnectFirstLane(id) {
      set((s) => ({ connectMode: { ...s.connectMode, firstLaneId: id } }));
    },
    setLaneDirection(direction) {
      const next = coerceLaneDirection(direction);
      set((s) => ({
        laneDirection: next,
        laneCount: coerceLaneCount(s.laneCount, next),
      }));
    },
    setLaneCount(count) {
      set((s) => ({ laneCount: coerceLaneCount(count, s.laneDirection) }));
    },
    ...viewportActions,
  };
}

function createAppModeActions(set: UISet): Pick<UIActions, 'setAppMode' | 'toggleAppMode'> {
  return {
    setAppMode(mode) {
      set((s) =>
        mode === 'scene'
          ? {
              appMode: mode,
              connectMode: { active: false, firstLaneId: null },
              boundaryBrush: { ...s.boundaryBrush, active: false },
            }
          : { appMode: mode },
      );
    },
    toggleAppMode() {
      set((s) =>
        s.appMode === 'drawing'
          ? {
              appMode: 'scene',
              connectMode: { active: false, firstLaneId: null },
              boundaryBrush: { ...s.boundaryBrush, active: false },
            }
          : { appMode: 'drawing' },
      );
    },
  };
}

function createPreferenceActions(set: UISet, get: UIGet): PreferenceActions {
  return {
    toggleGrid() {
      const next = !get().gridEnabled;
      set({ gridEnabled: next });
      useSettingsStore.getState().setGridEnabled(next);
    },
    toggleSnap() {
      const next = !get().snapEnabled;
      set({ snapEnabled: next });
      useSettingsStore.getState().setSnapEnabled(next);
    },
    setGridEnabled(value) {
      set({ gridEnabled: value });
      useSettingsStore.getState().setGridEnabled(value);
    },
    setSnapEnabled(value) {
      set({ snapEnabled: value });
      useSettingsStore.getState().setSnapEnabled(value);
    },
    setDrawKeepTool(value) {
      set({ drawKeepTool: value });
      useSettingsStore.getState().setDrawKeepTool(value);
    },
  };
}

function createViewportActions(
  set: UISet,
): Pick<
  UIActions,
  | 'requestFocusEntity'
  | 'clearFocusEntityRequest'
  | 'requestFocusScenario'
  | 'clearFocusScenarioRequest'
  | 'requestFitMapContent'
  | 'clearFitMapContentRequest'
> {
  return {
    requestFocusEntity(entityId) {
      set((s) => ({
        focusEntityRequest: {
          entityId,
          requestId: (s.focusEntityRequest?.requestId ?? 0) + 1,
        },
      }));
    },
    clearFocusEntityRequest(requestId) {
      set((s) =>
        s.focusEntityRequest?.requestId === requestId ? { focusEntityRequest: null } : {},
      );
    },
    requestFocusScenario(target) {
      set((s) => ({
        focusScenarioRequest: {
          target,
          requestId: (s.focusScenarioRequest?.requestId ?? 0) + 1,
        },
      }));
    },
    clearFocusScenarioRequest(requestId) {
      set((s) =>
        s.focusScenarioRequest?.requestId === requestId ? { focusScenarioRequest: null } : {},
      );
    },
    requestFitMapContent() {
      set((s) => ({
        fitMapContentRequest: {
          requestId: (s.fitMapContentRequest?.requestId ?? 0) + 1,
        },
      }));
    },
    clearFitMapContentRequest(requestId) {
      set((s) =>
        s.fitMapContentRequest?.requestId === requestId ? { fitMapContentRequest: null } : {},
      );
    },
  };
}

function createStatusNoticeActions(
  set: UISet,
): Pick<UIActions, 'showStatusNotice' | 'clearStatusNotice'> {
  return {
    showStatusNotice(message, options) {
      statusNoticeSeq += 1;
      set({
        statusNotice: {
          id: statusNoticeSeq,
          message,
          tone: options?.tone ?? 'info',
        },
      });
    },
    clearStatusNotice(id) {
      set((s) => {
        if (!s.statusNotice) return {};
        if (id !== undefined && s.statusNotice.id !== id) return {};
        return { statusNotice: null };
      });
    },
  };
}

function createBoundaryBrushActions(
  set: UISet,
): Pick<UIActions, 'toggleBoundaryBrush' | 'setBoundaryBrushType' | 'exitBoundaryBrush'> {
  return {
    toggleBoundaryBrush() {
      set((s) => ({
        boundaryBrush: { ...s.boundaryBrush, active: !s.boundaryBrush.active },
        connectMode: { active: false, firstLaneId: null },
      }));
    },
    setBoundaryBrushType(type) {
      set({ boundaryBrush: { active: true, type } });
    },
    exitBoundaryBrush() {
      set((s) => ({ boundaryBrush: { ...s.boundaryBrush, active: false } }));
    },
  };
}

export const useUIStore = create<UIStore>()((set, get) => ({
  ...initialUIState,
  ...createUIActions(set, get),
  ...createStatusNoticeActions(set),
  ...createBoundaryBrushActions(set),
}));
