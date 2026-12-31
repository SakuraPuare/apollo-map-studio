import { useEffect } from 'react';
import type * as maplibregl from 'maplibre-gl';
import type { Projection } from '@/io/proto/projection';
import { sampleScenarioAt } from '@/io/scenario/scenarioSampler';
import { worldToLngLat } from '@/io/scenario/scenarioProjection';
import type { SimulationContext } from '@/io/scenario/simulation/types';
import { usePlaybackStore } from '@/stores/playbackStore';
import { useUIStore } from '@/stores/uiStore';
import type { ScenarioDoc, ScenarioTarget, WorldPoint } from '@/types/scenario';

const FOCUS_DURATION_MS = 450;
const MIN_FOCUS_ZOOM = 19;

function resolveTargetPoint(
  doc: ScenarioDoc,
  target: ScenarioTarget,
  time: number,
  ctx?: SimulationContext,
): WorldPoint | null {
  const obstacleDocPoint = (uid: string): WorldPoint | null => {
    const ob = doc.obstacles.find((candidate) => candidate.uid === uid);
    if (!ob) return null;
    return ob.position ?? ob.trajectory[0] ?? null;
  };

  if (target.kind === 'trafficLight') {
    const tl = doc.trafficLights.find((candidate) => candidate.uid === target.uid);
    return tl?.location ?? null;
  }

  try {
    const posed = sampleScenarioAt(doc, time, ctx);
    if (target.kind === 'ego') {
      return posed.ego?.position ?? doc.ego.start ?? null;
    }
    const pose = posed.obstacles.find((candidate) => candidate.uid === target.uid);
    return pose?.position ?? obstacleDocPoint(target.uid);
  } catch {
    if (target.kind === 'ego') return doc.ego.start ?? null;
    return obstacleDocPoint(target.uid);
  }
}

/**
 * 响应时间轴发出的场景实体聚焦请求：按当前播放时刻采样实体位置并移动相机。
 * 与 [[useFocusEntity]]（Apollo 地图实体）分离，因为场景实体是时变的。
 */
export function useScenarioFocus(
  mapRef: React.RefObject<maplibregl.Map | null>,
  mapLoadedRef: React.RefObject<boolean>,
  doc: ScenarioDoc | null,
  proj: Projection | null,
  simContext: SimulationContext | undefined,
) {
  const request = useUIStore((s) => s.focusScenarioRequest);
  const clearFocusScenarioRequest = useUIStore((s) => s.clearFocusScenarioRequest);

  // One-shot scenario focus requests drive the imperative MapLibre camera; the
  // refs are map handles, not parent-owned state to mirror.
  /* eslint-disable react-you-might-not-need-an-effect/no-event-handler -- imperative MapLibre camera command */
  useEffect(() => {
    if (!request) return;
    const map = mapRef.current;
    if (!map || !mapLoadedRef.current) return;
    if (!doc || !proj) {
      clearFocusScenarioRequest(request.requestId);
      return;
    }

    const time = usePlaybackStore.getState().currentTime;
    const point = resolveTargetPoint(doc, request.target, time, simContext);
    if (!point) {
      clearFocusScenarioRequest(request.requestId);
      return;
    }

    try {
      const center = worldToLngLat(proj, point);
      if (!Number.isFinite(center[0]) || !Number.isFinite(center[1])) {
        clearFocusScenarioRequest(request.requestId);
        return;
      }
      // Imperative MapLibre camera command — mirrors useFocusEntity.
      // react-doctor-disable-next-line react-doctor/no-pass-data-to-parent
      map.easeTo({
        center,
        zoom: Math.max(map.getZoom(), MIN_FOCUS_ZOOM),
        duration: FOCUS_DURATION_MS,
      });
    } catch {
      /* projection failure — drop the request */
    }
    clearFocusScenarioRequest(request.requestId);
  }, [request, doc, proj, simContext, mapRef, mapLoadedRef, clearFocusScenarioRequest]);
  /* eslint-enable react-you-might-not-need-an-effect/no-event-handler */
}
