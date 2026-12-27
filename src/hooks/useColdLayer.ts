import { useEffect, useRef } from 'react';
import type * as maplibregl from 'maplibre-gl';
import type { ActorRefFrom } from 'xstate';
import type { editorMachine } from '@/core/fsm/editorMachine';
import type { SpatialWorkerBridge } from '@/core/workers/spatialBridge';
import type { SerializedEntity } from '@/core/workers/protocol';
import { setupColdLayerSync, type ColdLayerRefs } from './coldLayerSync';

type EntitySnapshot = Map<string, SerializedEntity>;

export function useColdLayer(
  mapRef: React.RefObject<maplibregl.Map | null>,
  mapLoadedRef: React.RefObject<boolean>,
  _actorRef: ActorRefFrom<typeof editorMachine>,
  bridgeRef: React.RefObject<SpatialWorkerBridge | null>,
) {
  const prevEntitiesRef = useRef<EntitySnapshot | null>(null);
  const syncFrameRef = useRef<number | null>(null);
  const syncVersionRef = useRef(0);
  const entityFeatureCacheRef = useRef<Map<string, GeoJSON.Feature[]>>(null!);
  // react-doctor-disable-next-line react-doctor/no-ref-current-in-render -- lazy per-hook cache; initialized once on first render.
  if (entityFeatureCacheRef.current === null) entityFeatureCacheRef.current = new Map();

  useEffect(() => {
    const map = mapRef.current;
    const bridge = bridgeRef.current;
    if (!map || !bridge) return;

    const refs: ColdLayerRefs = {
      prevEntitiesRef,
      syncFrameRef,
      syncVersionRef,
      entityFeatureCacheRef,
    };
    return setupColdLayerSync({ map, mapLoadedRef, bridge, refs });
  }, [bridgeRef, mapLoadedRef, mapRef]);
}
