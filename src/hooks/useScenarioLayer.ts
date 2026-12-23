import { useEffect, useMemo, useRef } from 'react';
import type * as maplibregl from 'maplibre-gl';
import { useScenarioStore } from '@/store/scenarioStore';
import { useSceneToolStore } from '@/store/sceneToolStore';
import { useUIStore } from '@/store/uiStore';
import { usePlaybackStore } from '@/store/playbackStore';
import { setInteractionCursor } from './useCursorManager';
import { makeProjection } from '@/io/proto/projection';
import {
  buildScenarioDynamicFeatures,
  buildScenarioStaticFeatures,
} from '@/io/scenario/scenarioFeatures';
import { scenarioBoundsLngLat } from '@/io/scenario/scenarioProjection';
import { sampleScenarioAt, scenarioDuration } from '@/io/scenario/scenarioSampler';
import {
  SCENARIO_SOURCE,
  SCENARIO_LAYERS,
  EMPTY_FC,
  type ScenarioSourceId,
} from '@/components/map/scenarioLayerConfig';
import type { Projection } from '@/io/proto/projection';
import type {
  ScenarioDynamicFeatureCollections,
  ScenarioStaticFeatureCollections,
} from '@/io/scenario/scenarioFeatures';
import type { ScenarioDoc } from '@/types/scenario';

/**
 * 把当前激活场景渲染成独立 MapLibre 覆盖层（障碍框/朝向/轨迹/ego/红绿灯/标签）。
 * 模式与 [[useApolloLayer]] 一致：源先建、层叠在 cold 层之上，数据随 store 更新。
 *
 * 静态/动态拆分：
 *   - 静态 source（轨迹/顶点/ego 路线）只在 doc/proj 变化时构建一次；
 *   - 动态播放：useScenarioPlayback 订阅 [[playbackStore]] 的 currentTime，每帧只采样并
 *     **命令式**更新 5 个动态 source（不触发 React 重渲染，~60fps 走 store.subscribe）。
 */
export function useScenarioLayer(
  mapRef: React.RefObject<maplibregl.Map | null>,
  mapLoadedRef: React.RefObject<boolean>,
) {
  const activeKey = useScenarioStore((s) => s.activeKey);
  const loaded = useScenarioStore((s) => s.loaded);
  const projString = useScenarioStore((s) => s.projString);
  const selectedUid = useScenarioStore((s) => s.selectedObstacleUid);

  const doc = useMemo(
    () => loaded.find((l) => l.key === activeKey)?.doc ?? null,
    [loaded, activeKey],
  );

  const proj = useMemo(() => {
    if (!projString) return null;
    try {
      return makeProjection(projString);
    } catch {
      return null;
    }
  }, [projString]);

  const staticCollections = useMemo<ScenarioStaticFeatureCollections | null>(() => {
    if (!doc || !proj) return null;
    try {
      return buildScenarioStaticFeatures(proj, doc);
    } catch {
      return null;
    }
  }, [doc, proj]);

  // 初始动态集合（t=0 / 地图首次安装 source 时使用）；播放帧由 playback 单独构建。
  const initialDynamicCollections = useMemo<ScenarioDynamicFeatureCollections | null>(() => {
    if (!doc || !proj) return null;
    try {
      return buildScenarioDynamicFeatures(proj, doc, null);
    } catch {
      return null;
    }
  }, [doc, proj]);

  // 激活场景变化时同步播放时钟时长 + 复位。
  useEffect(() => {
    if (doc) usePlaybackStore.getState().reset(scenarioDuration(doc));
  }, [doc]);

  useScenarioRender(mapRef, mapLoadedRef, staticCollections, initialDynamicCollections);
  useScenarioPlayback(mapRef, doc, proj);
  useScenarioFitBounds(mapRef, mapLoadedRef, activeKey, doc, projString);
  useObstacleSelection(mapRef, selectedUid);
  useObstacleClickSelect(mapRef);
  useTrafficLightClickSelect(mapRef);
  useEgoClickSelect(mapRef);
}

const DYNAMIC_SOURCE_FIELDS: ReadonlyArray<
  readonly [ScenarioSourceId, keyof ScenarioDynamicFeatureCollections]
> = [
  [SCENARIO_SOURCE.obstacleBoxes, 'obstacleBoxes'],
  [SCENARIO_SOURCE.obstacleHeading, 'obstacleHeading'],
  [SCENARIO_SOURCE.obstacleLabels, 'obstacleLabels'],
  [SCENARIO_SOURCE.trafficLights, 'trafficLights'],
  [SCENARIO_SOURCE.egoCurrent, 'egoCurrent'],
];

const STATIC_SOURCE_FIELDS: ReadonlyArray<
  readonly [ScenarioSourceId, keyof ScenarioStaticFeatureCollections]
> = [
  [SCENARIO_SOURCE.trajectories, 'trajectories'],
  [SCENARIO_SOURCE.trajectoryVertices, 'trajectoryVertices'],
  [SCENARIO_SOURCE.ego, 'ego'],
];

function setSourceData(
  map: maplibregl.Map,
  sourceId: ScenarioSourceId,
  data: GeoJSON.FeatureCollection,
): void {
  const src = map.getSource(sourceId) as maplibregl.GeoJSONSource | undefined;
  src?.setData(data);
}

/**
 * 命令式动态渲染：订阅播放时钟，按当前时刻采样场景并只更新动态 source
 * （障碍框/朝向/标签/红绿灯/egoCurrent）。不重建静态集合。
 */
function useScenarioPlayback(
  mapRef: React.RefObject<maplibregl.Map | null>,
  doc: ScenarioDoc | null,
  proj: Projection | null,
) {
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !doc || !proj) return undefined;

    const render = (t: number) => {
      let dynamic: ScenarioDynamicFeatureCollections;
      try {
        const posed = t > 0 ? sampleScenarioAt(doc, t) : null;
        dynamic = buildScenarioDynamicFeatures(proj, doc, posed);
      } catch {
        return;
      }
      for (const [sourceId, field] of DYNAMIC_SOURCE_FIELDS) {
        setSourceData(map, sourceId, dynamic[field]);
      }
    };

    // 初次对齐 + 订阅后续时刻变化。
    // Imperative MapLibre source update, not a parent data callback.
    // react-doctor-disable-next-line react-doctor/no-pass-data-to-parent
    render(usePlaybackStore.getState().currentTime);
    let prev = usePlaybackStore.getState().currentTime;
    const unsub = usePlaybackStore.subscribe((s) => {
      if (s.currentTime === prev) return;
      prev = s.currentTime;
      render(s.currentTime);
    });
    return unsub;
  }, [mapRef, doc, proj]);
}

function useScenarioRender(
  mapRef: React.RefObject<maplibregl.Map | null>,
  mapLoadedRef: React.RefObject<boolean>,
  staticCollections: ScenarioStaticFeatureCollections | null,
  dynamicCollections: ScenarioDynamicFeatureCollections | null,
) {
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const ensureInstalled = () => {
      if (!mapLoadedRef.current) return false;
      for (const sourceId of Object.values(SCENARIO_SOURCE)) {
        if (!map.getSource(sourceId)) {
          // obstacleBoxes 用 promoteId 把 uid 提升为 feature id，供 feature-state 选中高亮。
          map.addSource(sourceId, {
            type: 'geojson',
            data: EMPTY_FC,
            ...(sourceId === SCENARIO_SOURCE.obstacleBoxes ? { promoteId: 'uid' } : {}),
          });
        }
      }
      for (const spec of SCENARIO_LAYERS) {
        if (!map.getLayer(spec.layer.id)) map.addLayer(spec.layer);
      }
      return true;
    };

    const apply = () => {
      if (!ensureInstalled()) return;
      for (const [sourceId, field] of STATIC_SOURCE_FIELDS) {
        setSourceData(map, sourceId, staticCollections?.[field] ?? EMPTY_FC);
      }
      for (const [sourceId, field] of DYNAMIC_SOURCE_FIELDS) {
        setSourceData(map, sourceId, dynamicCollections?.[field] ?? EMPTY_FC);
      }
    };

    apply();
    if (!mapLoadedRef.current) {
      map.once('load', apply);
      return () => {
        map.off('load', apply);
      };
    }
    return undefined;
  }, [staticCollections, dynamicCollections, mapRef, mapLoadedRef]);
}

// Fit bounds only when the *active scenario* changes — not on every edit,
// so editing an obstacle doesn't yank the camera around.
function useScenarioFitBounds(
  mapRef: React.RefObject<maplibregl.Map | null>,
  mapLoadedRef: React.RefObject<boolean>,
  activeKey: string | null,
  doc: ScenarioDoc | null,
  projString: string | null,
) {
  const fittedKeyRef = useRef<string | null>(null);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoadedRef.current || !doc || !projString) return;
    if (fittedKeyRef.current === activeKey) return;
    try {
      // Active scenario changes are synchronized to the external MapLibre camera.
      // react-doctor-disable-next-line react-doctor/no-event-handler
      const bounds = scenarioBoundsLngLat(makeProjection(projString), doc);
      if (bounds) {
        // react-doctor-disable-next-line react-doctor/no-event-handler, react-doctor/no-pass-data-to-parent
        map.fitBounds(bounds, { padding: 80, maxZoom: 19, animate: true, duration: 600 });
        fittedKeyRef.current = activeKey;
      }
    } catch {
      /* projection failure — skip fit */
    }
  }, [activeKey, doc, projString, mapRef, mapLoadedRef]);
}

// Highlight the selected obstacle via MapLibre feature-state — no reprojection
// or setData on selection; toggling state repaints only the affected feature.
function useObstacleSelection(
  mapRef: React.RefObject<maplibregl.Map | null>,
  selectedUid: string | null,
) {
  const prevRef = useRef<string | null>(null);
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const source = SCENARIO_SOURCE.obstacleBoxes;
    const setState = () => {
      if (!map.getSource(source)) return;
      if (prevRef.current && prevRef.current !== selectedUid) {
        map.setFeatureState({ source, id: prevRef.current }, { selected: false });
      }
      if (selectedUid) {
        map.setFeatureState({ source, id: selectedUid }, { selected: true });
      }
      prevRef.current = selectedUid;
    };
    // 源可能尚未就绪（首帧/样式重载）；用 idle 兜底重试一次。
    setState();
    map.once('idle', setState);
    return () => {
      map.off('idle', setState);
    };
  }, [mapRef, selectedUid]);
}

// Click an obstacle box → select it (drives the inspector); hover → pointer.
// 点选只在 scene 模式 + select 工具下生效：drawing 模式默认工具也是 'select'，
// 故必须同时判 appMode，否则会在绘图模式下抢点选场景实体（与绘图 FSM 串扰）。
function canClickSelect(): boolean {
  return (
    useUIStore.getState().appMode === 'scene' && useSceneToolStore.getState().tool === 'select'
  );
}

function useObstacleClickSelect(mapRef: React.RefObject<maplibregl.Map | null>) {
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const layerId = 'scenario-obstacle-fill';
    const selectObstacle = useScenarioStore.getState().selectObstacle;

    const onClick = (e: maplibregl.MapLayerMouseEvent) => {
      // 放置/画线等工具进行中时不抢点选（交给 useScenarioAuthoring）。
      if (!canClickSelect()) return;
      const uid = e.features?.[0]?.properties?.uid;
      if (typeof uid === 'string') {
        selectObstacle(uid);
        e.originalEvent.stopPropagation();
      }
    };
    const onEnter = () => {
      setInteractionCursor(map, 'pointer');
    };
    const onLeave = () => {
      setInteractionCursor(map, null);
    };

    map.on('click', layerId, onClick);
    map.on('mouseenter', layerId, onEnter);
    map.on('mouseleave', layerId, onLeave);
    return () => {
      map.off('click', layerId, onClick);
      map.off('mouseenter', layerId, onEnter);
      map.off('mouseleave', layerId, onLeave);
    };
  }, [mapRef]);
}

// Click a traffic-light circle → select it (drives the inspector).
function useTrafficLightClickSelect(mapRef: React.RefObject<maplibregl.Map | null>) {
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const layerId = 'scenario-traffic-light';
    const onClick = (e: maplibregl.MapLayerMouseEvent) => {
      if (!canClickSelect()) return;
      const uid = e.features?.[0]?.properties?.uid;
      if (typeof uid === 'string') {
        useScenarioStore.getState().selectTrafficLight(uid);
        e.originalEvent.stopPropagation();
      }
    };
    const onEnter = () => {
      setInteractionCursor(map, 'pointer');
    };
    const onLeave = () => {
      setInteractionCursor(map, null);
    };
    map.on('click', layerId, onClick);
    map.on('mouseenter', layerId, onEnter);
    map.on('mouseleave', layerId, onLeave);
    return () => {
      map.off('click', layerId, onClick);
      map.off('mouseenter', layerId, onEnter);
      map.off('mouseleave', layerId, onLeave);
    };
  }, [mapRef]);
}

// Click an ego start/end/waypoint dot → select ego (drives the inspector).
function useEgoClickSelect(mapRef: React.RefObject<maplibregl.Map | null>) {
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const layerId = 'scenario-ego-points';
    const onClick = (e: maplibregl.MapLayerMouseEvent) => {
      if (!canClickSelect()) return;
      if (e.features?.length) {
        useScenarioStore.getState().selectEgo();
        e.originalEvent.stopPropagation();
      }
    };
    const onEnter = () => {
      setInteractionCursor(map, 'pointer');
    };
    const onLeave = () => {
      setInteractionCursor(map, null);
    };
    map.on('click', layerId, onClick);
    map.on('mouseenter', layerId, onEnter);
    map.on('mouseleave', layerId, onLeave);
    return () => {
      map.off('click', layerId, onClick);
      map.off('mouseenter', layerId, onEnter);
      map.off('mouseleave', layerId, onLeave);
    };
  }, [mapRef]);
}
