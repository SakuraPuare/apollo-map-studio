import type * as maplibregl from 'maplibre-gl';
import type { ActorRefFrom } from 'xstate';
import type { editorMachine } from '@/core/fsm/editorMachine';
import { useUIStore } from '@/stores/uiStore';

interface LayerRenderSourcesOptions {
  map: maplibregl.Map;
  mapLoadedRef: { readonly current: boolean };
  actorRef: ActorRefFrom<typeof editorMachine>;
  scheduleRender: () => void;
  extraSubscriptions?: () => (() => void) | undefined;
}

/**
 * Subscribe actor / UI layer-state / optional extra-store render triggers and
 * schedule the first frame once the map has loaded. Returns an unsubscribe fn.
 */
export function bindLayerRenderSources(options: LayerRenderSourcesOptions): () => void {
  const { map, mapLoadedRef, actorRef, scheduleRender } = options;
  const actorSubscription = actorRef.subscribe(scheduleRender);
  const unsubscribeExtra = options.extraSubscriptions?.();
  const unsubscribeUI = useUIStore.subscribe((state, prevState) => {
    if (state.layerStates !== prevState.layerStates) scheduleRender();
  });
  if (mapLoadedRef.current) {
    scheduleRender();
  } else {
    map.once('load', scheduleRender);
  }
  return () => {
    actorSubscription.unsubscribe();
    unsubscribeExtra?.();
    unsubscribeUI();
    map.off('load', scheduleRender);
  };
}
