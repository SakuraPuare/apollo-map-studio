/**
 * uiStore — 编辑器 UI 状态层。
 *
 * 这个 store 是 ToolStrip / StatusBar / LayerPanel 的事实来源；
 * 它本身是纯 zustand（不持久化、不依赖 localStorage / window），
 * 所以可以直接在 node 环境跑而无需 jsdom。
 *
 * 测试策略：
 *   - 每个 it 通过 `useUIStore.setState(initialSnapshot, true)` 重置（true = replace）
 *   - 不 mock 业务核心
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { isEntityTypeLocked, isEntityTypeVisible, useUIStore } from '../uiStore';
import { useSettingsStore } from '../settingsStore';

// 在每个 it 前把 store 还原到模块初始态
const initialSnapshot = useUIStore.getState();
const initialSettingsSnapshot = useSettingsStore.getState();

beforeEach(() => {
  useUIStore.setState(initialSnapshot, true);
  useSettingsStore.setState(initialSettingsSnapshot, true);
});

describe('uiStore — 默认 state', () => {
  it('grid 默认开启（视觉默认）/ snap 默认关闭', () => {
    expect(useUIStore.getState().gridEnabled).toBe(true);
    expect(useUIStore.getState().snapEnabled).toBe(false);
  });

  it('appMode 默认 drawing，sidebar 默认可见', () => {
    expect(useUIStore.getState().appMode).toBe('drawing');
    expect(useUIStore.getState().sidebarVisible).toBe(true);
  });

  it('所有默认 entity 类型默认 visible / unlocked', () => {
    const types = [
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
    ];
    const s = useUIStore.getState();
    expect(Object.keys(s.layerStates)).toEqual(types);
    for (const t of types) {
      expect(isEntityTypeVisible(s.layerStates, t)).toBe(true);
      expect(isEntityTypeLocked(s.layerStates, t)).toBe(false);
    }
  });

  it('cursorLngLat 默认 null，currentZoom 默认 18', () => {
    expect(useUIStore.getState().cursorLngLat).toBe(null);
    expect(useUIStore.getState().currentZoom).toBe(18);
  });

  it('drawKeepTool 默认关闭', () => {
    expect(useUIStore.getState().drawKeepTool).toBe(false);
  });
});

describe('uiStore — toggle actions', () => {
  it('toggleGrid 翻转 gridEnabled', () => {
    expect(useUIStore.getState().gridEnabled).toBe(true);
    useUIStore.getState().toggleGrid();
    expect(useUIStore.getState().gridEnabled).toBe(false);
    useUIStore.getState().toggleGrid();
    expect(useUIStore.getState().gridEnabled).toBe(true);
  });

  it('grid/snap toggles persist into settingsStore', () => {
    useUIStore.getState().toggleGrid();
    useUIStore.getState().toggleSnap();

    expect(useSettingsStore.getState().gridEnabled).toBe(false);
    expect(useSettingsStore.getState().snapEnabled).toBe(true);
  });

  it('setGridEnabled / setSnapEnabled update UI and settings together', () => {
    useUIStore.getState().setGridEnabled(false);
    useUIStore.getState().setSnapEnabled(true);

    expect(useUIStore.getState().gridEnabled).toBe(false);
    expect(useUIStore.getState().snapEnabled).toBe(true);
    expect(useSettingsStore.getState().gridEnabled).toBe(false);
    expect(useSettingsStore.getState().snapEnabled).toBe(true);
  });

  it('setDrawKeepTool mirrors into settingsStore', () => {
    useUIStore.getState().setDrawKeepTool(true);
    expect(useUIStore.getState().drawKeepTool).toBe(true);
    expect(useSettingsStore.getState().drawKeepTool).toBe(true);

    useUIStore.getState().setDrawKeepTool(false);
    expect(useUIStore.getState().drawKeepTool).toBe(false);
    expect(useSettingsStore.getState().drawKeepTool).toBe(false);
  });

  it('toggleSnap 翻转 snapEnabled，且不影响 gridEnabled', () => {
    const gridBefore = useUIStore.getState().gridEnabled;
    useUIStore.getState().toggleSnap();
    expect(useUIStore.getState().snapEnabled).toBe(true);
    expect(useUIStore.getState().gridEnabled).toBe(gridBefore);
  });

  it('toggleSidebar 翻转 sidebarVisible', () => {
    useUIStore.getState().toggleSidebar();
    expect(useUIStore.getState().sidebarVisible).toBe(false);
  });

  it('toggleAppMode 在 drawing / scene 之间切换', () => {
    expect(useUIStore.getState().appMode).toBe('drawing');
    useUIStore.getState().toggleConnectMode();
    useUIStore.getState().toggleBoundaryBrush();
    expect(useUIStore.getState().boundaryBrush.active).toBe(true);

    useUIStore.getState().toggleAppMode();
    expect(useUIStore.getState().appMode).toBe('scene');
    expect(useUIStore.getState().connectMode.active).toBe(false);
    expect(useUIStore.getState().boundaryBrush.active).toBe(false);

    useUIStore.getState().toggleAppMode();
    expect(useUIStore.getState().appMode).toBe('drawing');
  });

  it('lane direction and count keep two-way roads at >= 2 lanes and clamp to 1..6', () => {
    const s = useUIStore.getState();
    expect(s.laneDirection).toBe('oneWay');
    expect(s.laneCount).toBe(1);

    s.setLaneDirection('twoWay');
    expect(useUIStore.getState().laneDirection).toBe('twoWay');
    expect(useUIStore.getState().laneCount).toBe(2);

    useUIStore.getState().setLaneCount(1);
    expect(useUIStore.getState().laneCount).toBe(2);

    useUIStore.getState().setLaneCount(99);
    expect(useUIStore.getState().laneCount).toBe(6);

    useUIStore.getState().setLaneDirection('oneWay');
    expect(useUIStore.getState().laneCount).toBe(6);

    useUIStore.getState().setLaneCount(0);
    expect(useUIStore.getState().laneCount).toBe(1);
  });

  it('boundary brush stores selected boundary type and excludes connect mode', () => {
    const s = useUIStore.getState();
    expect(s.boundaryBrush).toEqual({ active: false, type: 'SOLID_WHITE' });

    s.toggleBoundaryBrush();
    expect(useUIStore.getState().boundaryBrush.active).toBe(true);

    useUIStore.getState().setBoundaryBrushType('CURB');
    expect(useUIStore.getState().boundaryBrush).toEqual({ active: true, type: 'CURB' });

    useUIStore.getState().toggleConnectMode();
    expect(useUIStore.getState().connectMode.active).toBe(true);
    expect(useUIStore.getState().boundaryBrush.active).toBe(false);
  });

  it('setAppMode 直接设值', () => {
    useUIStore.getState().toggleConnectMode();
    useUIStore.getState().toggleBoundaryBrush();
    useUIStore.getState().setAppMode('scene');
    expect(useUIStore.getState().appMode).toBe('scene');
    expect(useUIStore.getState().connectMode.active).toBe(false);
    expect(useUIStore.getState().boundaryBrush.active).toBe(false);
  });
});

describe('uiStore — layer state', () => {
  it('setLayerVisible 关闭某个图层而不影响别的', () => {
    const s = useUIStore.getState();
    s.setLayerVisible('lane', false);
    expect(isEntityTypeVisible(useUIStore.getState().layerStates, 'lane')).toBe(false);
    // 别的图层保持默认 visible
    expect(isEntityTypeVisible(useUIStore.getState().layerStates, 'crosswalk')).toBe(true);
  });

  it('setLayerLocked 锁定单个图层', () => {
    useUIStore.getState().setLayerLocked('signal', true);
    expect(isEntityTypeLocked(useUIStore.getState().layerStates, 'signal')).toBe(true);
  });

  it('toggleLayerVisible 在 visible/false 间翻转', () => {
    const s = useUIStore.getState();
    s.toggleLayerVisible('lane');
    expect(isEntityTypeVisible(useUIStore.getState().layerStates, 'lane')).toBe(false);
    s.toggleLayerVisible('lane');
    expect(isEntityTypeVisible(useUIStore.getState().layerStates, 'lane')).toBe(true);
  });

  it('toggleLayerLocked 翻转锁定态', () => {
    useUIStore.getState().toggleLayerLocked('lane');
    expect(isEntityTypeLocked(useUIStore.getState().layerStates, 'lane')).toBe(true);
  });

  it('未注册的 type 回退默认（visible=true / locked=false）', () => {
    const s = useUIStore.getState();
    expect(isEntityTypeVisible(s.layerStates, 'not-a-type')).toBe(true);
    expect(isEntityTypeLocked(s.layerStates, 'not-a-type')).toBe(false);
  });
});

describe('uiStore — viewport state', () => {
  it('setCursorLngLat 写入坐标', () => {
    useUIStore.getState().setCursorLngLat([116.4, 39.9]);
    expect(useUIStore.getState().cursorLngLat).toEqual([116.4, 39.9]);
  });

  it('setCursorLngLat(null) 清空坐标', () => {
    useUIStore.getState().setCursorLngLat([1, 2]);
    useUIStore.getState().setCursorLngLat(null);
    expect(useUIStore.getState().cursorLngLat).toBe(null);
  });

  it('setCurrentZoom 写入 zoom', () => {
    useUIStore.getState().setCurrentZoom(20);
    expect(useUIStore.getState().currentZoom).toBe(20);
  });

  it('requestFocusEntity 为相同实体生成新的定位请求', () => {
    const s = useUIStore.getState();
    s.requestFocusEntity('road_1');
    const first = useUIStore.getState().focusEntityRequest;

    s.requestFocusEntity('road_1');
    const second = useUIStore.getState().focusEntityRequest;

    expect(first).toMatchObject({ entityId: 'road_1', requestId: 1 });
    expect(second).toMatchObject({ entityId: 'road_1', requestId: 2 });
  });

  it('clearFocusEntityRequest 只清理匹配 requestId 的请求', () => {
    const s = useUIStore.getState();
    s.requestFocusEntity('lane_1');
    s.clearFocusEntityRequest(999);
    expect(useUIStore.getState().focusEntityRequest).not.toBeNull();

    s.clearFocusEntityRequest(1);
    expect(useUIStore.getState().focusEntityRequest).toBeNull();
  });

  it('requestFitMapContent 递增 requestId，clear 只清理匹配请求', () => {
    useUIStore.getState().requestFitMapContent();
    expect(useUIStore.getState().fitMapContentRequest).toEqual({ requestId: 1 });
    useUIStore.getState().requestFitMapContent();
    expect(useUIStore.getState().fitMapContentRequest).toEqual({ requestId: 2 });

    useUIStore.getState().clearFitMapContentRequest(1);
    expect(useUIStore.getState().fitMapContentRequest).toEqual({ requestId: 2 });

    useUIStore.getState().clearFitMapContentRequest(2);
    expect(useUIStore.getState().fitMapContentRequest).toBeNull();
  });
});

describe('uiStore — status notice', () => {
  it('showStatusNotice 写入消息与 tone，默认 info', () => {
    useUIStore.getState().showStatusNotice('Saved');
    const notice = useUIStore.getState().statusNotice;
    expect(notice).toMatchObject({ message: 'Saved', tone: 'info' });
    expect(typeof notice?.id).toBe('number');
  });

  it('showStatusNotice 支持 warn 并递增 id', () => {
    useUIStore.getState().showStatusNotice('First', { tone: 'warn' });
    const first = useUIStore.getState().statusNotice!;
    useUIStore.getState().showStatusNotice('Second', { tone: 'warn' });
    const second = useUIStore.getState().statusNotice!;

    expect(second.id).toBeGreaterThan(first.id);
    expect(second).toEqual({ id: second.id, message: 'Second', tone: 'warn' });
  });

  it('clearStatusNotice 只清理匹配 id（或不带 id 清理当前）', () => {
    useUIStore.getState().showStatusNotice('One');
    const firstId = useUIStore.getState().statusNotice!.id;
    useUIStore.getState().showStatusNotice('Two');
    const secondId = useUIStore.getState().statusNotice!.id;

    useUIStore.getState().clearStatusNotice(firstId);
    expect(useUIStore.getState().statusNotice?.id).toBe(secondId);

    useUIStore.getState().clearStatusNotice(secondId);
    expect(useUIStore.getState().statusNotice).toBeNull();

    useUIStore.getState().showStatusNotice('Three');
    useUIStore.getState().clearStatusNotice();
    expect(useUIStore.getState().statusNotice).toBeNull();
  });
});
