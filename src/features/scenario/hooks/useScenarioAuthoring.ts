import { useEffect } from 'react';
import type * as maplibregl from 'maplibre-gl';
import { useUIStore } from '@/stores/uiStore';
import { useScenarioStore } from '@/stores/scenarioStore';
import { ensureScenarioProjection } from '@/application/scenarioController';
import { useTaskProgressStore } from '@/stores/taskProgressStore';
import { isTaskEditingBlocked } from '@/stores/editableGuard';
import { useSceneToolStore } from '@/stores/sceneToolStore';
import { makeProjection } from '@/io/proto/projection';
import { lngLatToWorld, worldToLngLat } from '@/io/scenario/scenarioProjection';
import {
  commitTrajectory,
  handleToolClick,
} from '@/features/scenario/hooks/scenarioAuthoring/toolActions';
import {
  SCENARIO_DRAFT_SOURCE,
  SCENARIO_DRAFT_LAYERS,
  EMPTY_FC,
} from '@/features/map/components/scenarioLayerConfig';
import type { WorldPoint } from '@/types/scenario';

/**
 * 场景编辑（scene 模式）的地图交互。与绘图模式的 XState 路由完全隔离：
 * 直接挂 MapLibre 事件，按 sceneToolStore.tool 分发放置/画轨迹/设 ego。
 *
 * 仅在 appMode==='scene' 且非 select 工具时拦截点击；select 工具下放行给
 * useScenarioLayer 的 obstacle 点选逻辑。坐标经 projString 反投影回世界米。
 */
export function useScenarioAuthoring(
  mapRef: React.RefObject<maplibregl.Map | null>,
  mapLoadedRef: React.RefObject<boolean>,
) {
  const appMode = useUIStore((s) => s.appMode);
  const tool = useSceneToolStore((s) => s.tool);
  const draftVertices = useSceneToolStore((s) => s.draftVertices);
  const hasCurrent = useScenarioStore((s) => s.current !== null);
  const projString = useScenarioStore((s) => s.projString);

  useDraftPreview(mapRef, mapLoadedRef, draftVertices, appMode);

  // 无地图时首次使用场景工具才请求投影选择（切模式不弹窗）。
  useEffect(() => {
    if (appMode === 'scene' && tool !== 'select' && hasCurrent && !projString) {
      void ensureScenarioProjection();
    }
  }, [appMode, tool, hasCurrent, projString]);

  useEffect(() => {
    return useTaskProgressStore.subscribe((state, prev) => {
      const blocked = state.activeTask?.blocksEditing === true;
      const wasBlocked = prev.activeTask?.blocksEditing === true;
      if (blocked && !wasBlocked) useSceneToolStore.getState().setTool('select');
    });
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || appMode !== 'scene' || tool === 'select') return;

    const toWorld = (e: maplibregl.MapMouseEvent): WorldPoint | null => {
      const projString = useScenarioStore.getState().projString;
      if (!projString) return null;
      try {
        const proj = makeProjection(projString);
        const { x, y } = lngLatToWorld(proj, e.lngLat.lng, e.lngLat.lat);
        return { x, y };
      } catch {
        return null;
      }
    };

    const onClick = (e: maplibregl.MapMouseEvent) => {
      if (isTaskEditingBlocked()) return;
      const p = toWorld(e);
      if (!p) return;
      handleToolClick(tool, p);
    };

    const onDblClick = (e: maplibregl.MapMouseEvent) => {
      if (isTaskEditingBlocked()) return;
      if (tool !== 'drawTrajectory') return;
      // 双击结束轨迹：阻止默认缩放，提交草稿。
      e.preventDefault();
      commitTrajectory();
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (isTaskEditingBlocked()) return;
      if (tool !== 'drawTrajectory') return;
      if (ev.key === 'Enter') commitTrajectory();
      else if (ev.key === 'Escape') useSceneToolStore.getState().clearDraft();
    };

    map.on('click', onClick);
    map.on('dblclick', onDblClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      map.off('click', onClick);
      map.off('dblclick', onDblClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [appMode, tool, mapRef, mapLoadedRef]);
}

/** 草稿轨迹预览：把 draftVertices 投影成 lngLat，喂给独立 draft source。
 *  离开 scene 模式时清空预览并丢弃未提交草稿，避免黄色虚线残留且无从消除。 */
function useDraftPreview(
  mapRef: React.RefObject<maplibregl.Map | null>,
  mapLoadedRef: React.RefObject<boolean>,
  draftVertices: WorldPoint[],
  appMode: 'drawing' | 'scene',
): void {
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const inScene = appMode === 'scene';
    if (!inScene && useSceneToolStore.getState().draftVertices.length > 0) {
      useSceneToolStore.getState().clearDraft();
    }

    const apply = () => {
      if (!mapLoadedRef.current) return;
      if (!map.getSource(SCENARIO_DRAFT_SOURCE)) {
        map.addSource(SCENARIO_DRAFT_SOURCE, { type: 'geojson', data: EMPTY_FC });
        for (const layer of SCENARIO_DRAFT_LAYERS) {
          if (!map.getLayer(layer.id)) map.addLayer(layer);
        }
      }
      const src = map.getSource(SCENARIO_DRAFT_SOURCE) as maplibregl.GeoJSONSource | undefined;
      void src?.setData(inScene ? buildDraftFC(draftVertices) : EMPTY_FC);
    };

    apply();
    if (!mapLoadedRef.current) {
      map.once('load', apply);
      return () => {
        map.off('load', apply);
      };
    }
    return undefined;
  }, [draftVertices, mapRef, mapLoadedRef, appMode]);
}

/** draftVertices → {折线 + 顶点} FeatureCollection（经 projString 投影）。 */
function buildDraftFC(verts: WorldPoint[]): GeoJSON.FeatureCollection {
  const projString = useScenarioStore.getState().projString;
  if (!projString || verts.length === 0) return EMPTY_FC;
  let proj;
  try {
    proj = makeProjection(projString);
  } catch {
    return EMPTY_FC;
  }
  const coords = verts.map((v) => worldToLngLat(proj, v));
  const features: GeoJSON.Feature[] = coords.map((c) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: c },
    properties: {},
  }));
  if (coords.length >= 2) {
    features.push({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: coords },
      properties: {},
    });
  }
  return { type: 'FeatureCollection', features };
}
