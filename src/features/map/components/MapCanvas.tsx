import { useRef, useEffect } from 'react';
import type { ActorRefFrom } from 'xstate';
import type { editorMachine } from '@/core/fsm/editorMachine';
import { SpatialWorkerBridge } from '@/core/workers/spatialBridge';
import { useMapLibreInit } from '@/features/map/hooks/useMapLibreInit';
import { useDrawCommit } from '@/features/editor/hooks/useDrawCommit';
import { useMapEventRouter } from '@/features/map/hooks/useMapEventRouter';
import { useOverlayLayer } from '@/features/map/hooks/useOverlayLayer';
import { useColdLayer } from '@/features/map/hooks/useColdLayer';
import { useHotLayer } from '@/features/map/hooks/useHotLayer';
import { useGridLayer } from '@/features/map/hooks/useGridLayer';
import { useApolloLayer } from '@/features/map/hooks/useApolloLayer';
import { useScenarioLayer } from '@/features/scenario/hooks/useScenarioLayer';
import { useScenarioAuthoring } from '@/features/scenario/hooks/useScenarioAuthoring';
import { useScenarioObstacleHandles } from '@/features/scenario/hooks/useScenarioObstacleHandles';
import { useScenarioEgoHandles } from '@/features/scenario/hooks/useScenarioEgoHandles';
import { useCursorManager } from '@/features/map/hooks/useCursorManager';
import { useDragPan } from '@/features/map/hooks/useDragPan';
import { useFocusEntity } from '@/features/map/hooks/useFocusEntity';
import { useTranslation } from '@/i18n';

interface MapCanvasProps {
  actorRef: ActorRefFrom<typeof editorMachine>;
}

function ElectronE2EMapHarness() {
  const { t } = useTranslation();
  return (
    <div
      className="w-full h-full min-w-0 min-h-0 bg-zinc-950"
      data-testid="map-canvas"
      aria-label={t('layout.mapCanvas.aria')}
    >
      <div
        className="h-full w-full"
        data-testid="maplibre-canvas"
        data-map-ready="true"
        aria-hidden="true"
      />
    </div>
  );
}

function MapCanvasRuntime({ actorRef }: MapCanvasProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const bridgeRef = useRef<SpatialWorkerBridge | null>(null);

  useEffect(() => {
    const bridge = new SpatialWorkerBridge();
    bridgeRef.current = bridge;
    return () => {
      bridge.dispose();
      bridgeRef.current = null;
    };
  }, []);

  const { mapRef, mapLoadedRef } = useMapLibreInit(containerRef);

  useDrawCommit(actorRef);
  useMapEventRouter(mapRef, actorRef, bridgeRef);
  useOverlayLayer(mapRef, mapLoadedRef, actorRef);
  useColdLayer(mapRef, mapLoadedRef, actorRef, bridgeRef);
  useHotLayer(mapRef, mapLoadedRef, actorRef);
  useGridLayer(mapRef, mapLoadedRef);
  useApolloLayer(mapRef, mapLoadedRef);
  useScenarioLayer(mapRef, mapLoadedRef);
  useScenarioAuthoring(mapRef, mapLoadedRef);
  useScenarioObstacleHandles(mapRef, mapLoadedRef);
  useScenarioEgoHandles(mapRef, mapLoadedRef);
  useCursorManager(mapRef, actorRef);
  useDragPan(mapRef, actorRef);
  useFocusEntity(mapRef, mapLoadedRef);

  return (
    <div
      ref={containerRef}
      className="w-full h-full min-w-0 min-h-0"
      data-testid="map-canvas"
      aria-label={t('layout.mapCanvas.aria')}
    />
  );
}

export function MapCanvas(props: MapCanvasProps) {
  if (import.meta.env.VITE_APOLLO_ELECTRON_E2E === '1') {
    return <ElectronE2EMapHarness />;
  }

  return <MapCanvasRuntime {...props} />;
}
