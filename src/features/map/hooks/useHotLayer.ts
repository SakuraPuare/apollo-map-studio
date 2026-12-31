import { useEffect } from 'react';
import type * as maplibregl from 'maplibre-gl';
import type { ActorRefFrom } from 'xstate';
import type { editorMachine } from '@/core/fsm/editorMachine';
import { useMapStore } from '@/stores/mapStore';
import { isEntityTypeInteractive, useUIStore, type LayerStates } from '@/stores/uiStore';
import { entityToHotFeatures, lineFeature, polygonFeature } from '@/core/geometry/geoJsonHelpers';
import { entityRenderCoords, isAreaEntity } from '@/core/geometry/compile';
import { selectedEntityIdsOf } from '@/core/fsm/selection';
import { applyDrag } from '@/features/map/components/entityMutations';
import type { DragPointType } from '@/types/editor';
import type { LngLat } from '@/core/geometry/interpolate';
import type { MapEntity } from '@/types/entities';
import { samePoint } from './layerRenderState';
import { bindLayerRenderSources } from './layerRenderSubscription';

export { samePoint };

const EMPTY_FC: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

export type HotSourceTracker = {
  map: maplibregl.Map | null;
  source: maplibregl.GeoJSONSource | null;
  isEmpty: boolean;
  lastFeatures: GeoJSON.Feature[] | null;
};

export function createHotSourceTracker(): HotSourceTracker {
  return { map: null, source: null, isEmpty: false, lastFeatures: null };
}

export type HotRenderState = {
  selectedEntityId: string | null;
  entity: MapEntity | null;
  isEditingPoint: boolean;
  dragPointIndex: number;
  dragPointType: DragPointType;
  dragCurrentPoint: LngLat | null;
  dragAltKey: boolean;
  canRenderEntity: boolean;
  /** Extra selected entities (multi-select; primary carries edit handles). */
  secondaryEntities?: readonly MapEntity[];
};

export function sameHotRenderState(a: HotRenderState | null, b: HotRenderState) {
  if (!a) return false;
  if (
    a.selectedEntityId !== b.selectedEntityId ||
    a.entity !== b.entity ||
    a.isEditingPoint !== b.isEditingPoint ||
    a.dragPointIndex !== b.dragPointIndex ||
    a.dragPointType !== b.dragPointType ||
    a.dragAltKey !== b.dragAltKey ||
    a.canRenderEntity !== b.canRenderEntity ||
    !samePoint(a.dragCurrentPoint, b.dragCurrentPoint)
  ) {
    return false;
  }
  const aSecondary = a.secondaryEntities ?? [];
  const bSecondary = b.secondaryEntities ?? [];
  if (aSecondary.length !== bSecondary.length) return false;
  return aSecondary.every((entity, index) => entity === bSecondary[index]);
}

function canRenderHotEntity(entity: MapEntity, layerStates: LayerStates): boolean {
  return isEntityTypeInteractive(layerStates, entity.entityType);
}

export function hotRenderStateFromSnapshot(
  snapshot: ReturnType<ActorRefFrom<typeof editorMachine>['getSnapshot']>,
): HotRenderState {
  const selectedIds = selectedEntityIdsOf(snapshot.context);
  const selectedEntityId =
    snapshot.context.selectedEntityId ?? selectedIds[selectedIds.length - 1] ?? null;
  const entities = useMapStore.getState().entities;
  const entity = selectedEntityId ? (entities.get(selectedEntityId) ?? null) : null;
  const secondaryEntities: MapEntity[] = [];
  for (const id of selectedIds) {
    if (id === selectedEntityId) continue;
    const secondary = entities.get(id);
    if (secondary) secondaryEntities.push(secondary);
  }
  const layerStates = useUIStore.getState().layerStates;
  return {
    selectedEntityId,
    entity,
    isEditingPoint: snapshot.value === 'editingPoint',
    dragPointIndex: snapshot.context.dragPointIndex,
    dragPointType: snapshot.context.dragPointType,
    dragCurrentPoint: snapshot.context.dragCurrentPoint,
    dragAltKey: snapshot.context.dragAltKey,
    canRenderEntity: entity ? canRenderHotEntity(entity, layerStates) : false,
    secondaryEntities: secondaryEntities.length > 0 ? secondaryEntities : undefined,
  };
}

export function hotDisplayEntity(state: HotRenderState): MapEntity | null {
  if (!state.entity) return null;
  return state.isEditingPoint &&
    state.dragCurrentPoint &&
    (state.dragPointIndex >= 0 ||
      state.dragPointType === 'rotate' ||
      state.dragPointType === 'center')
    ? applyDrag(
        state.entity,
        state.dragPointIndex,
        state.dragPointType,
        state.dragCurrentPoint,
        state.dragAltKey,
      )
    : state.entity;
}

export function renderHotFrame({
  map,
  mapLoaded,
  actorRef,
  lastRenderState,
  tracker,
}: {
  map: maplibregl.Map;
  mapLoaded: boolean;
  actorRef: ActorRefFrom<typeof editorMachine>;
  lastRenderState: HotRenderState | null;
  tracker?: HotSourceTracker;
}): HotRenderState | null {
  if (!mapLoaded) return lastRenderState;

  const src = map.getSource('hot') as maplibregl.GeoJSONSource | undefined;
  if (!src) return lastRenderState;

  const activeTracker = tracker ?? createHotSourceTracker();
  if (activeTracker.map !== map || activeTracker.source !== src) {
    activeTracker.map = map;
    activeTracker.source = src;
    activeTracker.isEmpty = false;
    activeTracker.lastFeatures = null;
  }

  const nextState = hotRenderStateFromSnapshot(actorRef.getSnapshot());

  if (sameHotRenderState(lastRenderState, nextState)) return lastRenderState;

  if (!nextState.selectedEntityId || !nextState.entity || !nextState.canRenderEntity) {
    if (!activeTracker.isEmpty) {
      void src.setData(EMPTY_FC);
      activeTracker.isEmpty = true;
      activeTracker.lastFeatures = null;
    }
    return nextState;
  }

  const displayEntity = hotDisplayEntity(nextState);
  const features = displayEntity ? entityToHotFeatures(displayEntity) : [];
  const layerStates = useUIStore.getState().layerStates;
  for (const secondary of nextState.secondaryEntities ?? []) {
    if (!canRenderHotEntity(secondary, layerStates)) continue;
    const coords = entityRenderCoords(secondary);
    if (coords.length < 2) continue;
    features.push(isAreaEntity(secondary) ? polygonFeature(coords) : lineFeature(coords));
  }
  if (activeTracker.isEmpty || activeTracker.lastFeatures !== features) {
    void src.setData({ type: 'FeatureCollection', features });
  }
  activeTracker.isEmpty = features.length === 0;
  activeTracker.lastFeatures = features;
  return nextState;
}

export function installHotLayer(
  map: maplibregl.Map,
  mapLoadedRef: React.RefObject<boolean>,
  actorRef: ActorRefFrom<typeof editorMachine>,
): () => void {
  let frameId: number | null = null;
  let lastRenderState: HotRenderState | null = null;
  const tracker = createHotSourceTracker();

  const renderHotLayer = () => {
    frameId = null;
    lastRenderState = renderHotFrame({
      map,
      mapLoaded: mapLoadedRef.current,
      actorRef,
      lastRenderState,
      tracker,
    });
  };

  const scheduleRender = () => {
    if (frameId !== null) return;
    frameId = requestAnimationFrame(renderHotLayer);
  };

  const unbindSources = bindLayerRenderSources({
    map,
    mapLoadedRef,
    actorRef,
    scheduleRender,
    extraSubscriptions: () =>
      useMapStore.subscribe((state, prevState) => {
        if (state.entities !== prevState.entities) {
          scheduleRender();
        }
      }),
  });

  return () => {
    unbindSources();
    if (frameId !== null) {
      cancelAnimationFrame(frameId);
    }
  };
}

export function useHotLayer(
  mapRef: React.RefObject<maplibregl.Map | null>,
  mapLoadedRef: React.RefObject<boolean>,
  actorRef: ActorRefFrom<typeof editorMachine>,
) {
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    return installHotLayer(map, mapLoadedRef, actorRef);
  }, [actorRef, mapLoadedRef, mapRef]);
}
