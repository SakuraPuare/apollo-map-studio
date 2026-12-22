import { useEffect } from 'react';
import type * as maplibregl from 'maplibre-gl';
import type { ActorRefFrom } from 'xstate';
import type { editorMachine } from '@/core/fsm/editorMachine';
import { isDrawingState } from '@/core/fsm/editorMachine';
import {
  catmullRom,
  cubicBezier,
  threePointArc,
  rectCorners,
  rotatedRectFromPoints,
  type BezierAnchor,
} from '@/core/geometry/interpolate';
import { lineFeature, pointFeature, handleLineFeature, polygonFeature } from '@/lib/geoJsonHelpers';
import type { LngLat } from '@/core/geometry/interpolate';
import { isEntityTypeInteractive, useUIStore } from '@/store/uiStore';
import type { SnapTarget } from '@/core/geometry/snap';
import { entityTypeForDrawState } from './mapEventRouter/drawLayer';

const EMPTY_FC: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

export type OverlayRenderState = {
  currentState: string;
  drawPoints: LngLat[];
  previewPoint: LngLat | null;
  bezierAnchors: BezierAnchor[];
  canRenderOverlay: boolean;
};

export function samePoint(a: LngLat | null, b: LngLat | null) {
  if (a === b) return true;
  if (!a || !b) return false;
  return a[0] === b[0] && a[1] === b[1];
}

export function sameOverlayRenderState(a: OverlayRenderState | null, b: OverlayRenderState) {
  return (
    !!a &&
    a.currentState === b.currentState &&
    a.drawPoints === b.drawPoints &&
    a.bezierAnchors === b.bezierAnchors &&
    a.canRenderOverlay === b.canRenderOverlay &&
    samePoint(a.previewPoint, b.previewPoint)
  );
}

// Per-draw-state feature builders. Each one receives the render state and
// returns the GeoJSON features for that state. Splitting them out keeps each
// builder's complexity well below the lint threshold and makes the dispatch
// table the single source of truth for "which states render an overlay".
type OverlayBuilder = (state: OverlayRenderState) => GeoJSON.Feature[];

function withPreview(drawPoints: LngLat[], previewPoint: LngLat | null): LngLat[] {
  return previewPoint ? [...drawPoints, previewPoint] : drawPoints;
}

function vertexFeatures(drawPoints: LngLat[]): GeoJSON.Feature[] {
  return drawPoints.map((pt) => pointFeature(pt, 'vertex'));
}

function buildPolylineFeatures({
  drawPoints,
  previewPoint,
}: OverlayRenderState): GeoJSON.Feature[] {
  const features: GeoJSON.Feature[] = [];
  const allPts = withPreview(drawPoints, previewPoint);
  if (allPts.length >= 2) features.push(lineFeature(allPts));
  features.push(...vertexFeatures(drawPoints));
  return features;
}

function buildCatmullRomFeatures({
  drawPoints,
  previewPoint,
}: OverlayRenderState): GeoJSON.Feature[] {
  const features: GeoJSON.Feature[] = [];
  const allPts = withPreview(drawPoints, previewPoint);
  if (allPts.length >= 2) features.push(lineFeature(catmullRom(allPts)));
  features.push(...vertexFeatures(drawPoints));
  return features;
}

function bezierAnchorFeatures(anchors: BezierAnchor[]): GeoJSON.Feature[] {
  const features: GeoJSON.Feature[] = [];
  for (const anchor of anchors) {
    features.push(pointFeature(anchor.point, 'vertex'));
    if (anchor.handleIn) {
      features.push(handleLineFeature(anchor.point, anchor.handleIn));
      features.push(pointFeature(anchor.handleIn, 'handle'));
    }
    if (anchor.handleOut) {
      features.push(handleLineFeature(anchor.point, anchor.handleOut));
      features.push(pointFeature(anchor.handleOut, 'handle'));
    }
  }
  return features;
}

function buildBezierFeatures({
  bezierAnchors,
  previewPoint,
}: OverlayRenderState): GeoJSON.Feature[] {
  const features: GeoJSON.Feature[] = [];
  const runtimeAnchors: BezierAnchor[] = bezierAnchors.map((anchor) => ({ ...anchor }));

  if (previewPoint && runtimeAnchors.length > 0) {
    const preview: BezierAnchor = { point: previewPoint, handleIn: null, handleOut: null };
    const withPreviewAnchors = [...runtimeAnchors, preview];
    if (withPreviewAnchors.length >= 2) {
      features.push(lineFeature(cubicBezier(withPreviewAnchors)));
    }
  } else if (runtimeAnchors.length >= 2) {
    features.push(lineFeature(cubicBezier(runtimeAnchors)));
  }

  features.push(...bezierAnchorFeatures(runtimeAnchors));
  return features;
}

function buildArcFeatures({ drawPoints, previewPoint }: OverlayRenderState): GeoJSON.Feature[] {
  const features: GeoJSON.Feature[] = vertexFeatures(drawPoints);
  const allPts = withPreview(drawPoints, previewPoint);
  if (allPts.length === 3) {
    features.push(lineFeature(threePointArc(allPts[0]!, allPts[1]!, allPts[2]!)));
  } else if (allPts.length === 2) {
    features.push(lineFeature(allPts));
  }
  return features;
}

function buildRotatedRectFeatures({
  drawPoints,
  previewPoint,
}: OverlayRenderState): GeoJSON.Feature[] {
  const features: GeoJSON.Feature[] = vertexFeatures(drawPoints);
  const allPts = withPreview(drawPoints, previewPoint);
  if (allPts.length === 3) {
    const r = rotatedRectFromPoints(allPts[0]!, allPts[1]!, allPts[2]!);
    features.push(polygonFeature(rectCorners(r.p1, r.p2, r.rotation)));
  } else if (allPts.length === 2) {
    // 显示主轴
    features.push(lineFeature([allPts[0]!, allPts[1]!]));
  } else if (allPts.length === 1 && previewPoint) {
    features.push(lineFeature([allPts[0]!, previewPoint]));
  }
  return features;
}

function buildPolygonFeatures({ drawPoints, previewPoint }: OverlayRenderState): GeoJSON.Feature[] {
  const features: GeoJSON.Feature[] = vertexFeatures(drawPoints);
  const allPts = withPreview(drawPoints, previewPoint);
  if (allPts.length >= 3) {
    features.push(polygonFeature(allPts));
  } else if (allPts.length === 2) {
    features.push(lineFeature(allPts));
  }
  return features;
}

const OVERLAY_BUILDERS: Record<string, OverlayBuilder> = {
  drawPolyline: buildPolylineFeatures,
  drawCatmullRom: buildCatmullRomFeatures,
  drawBezier: buildBezierFeatures,
  drawArc: buildArcFeatures,
  drawRotatedRect: buildRotatedRectFeatures,
  drawPolygon: buildPolygonFeatures,
};

export function buildOverlayFeatures(renderState: OverlayRenderState): GeoJSON.Feature[] {
  const builder = OVERLAY_BUILDERS[renderState.currentState];
  return builder ? builder(renderState) : [];
}

export function snapTargetFeatureCollection(target: SnapTarget): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {
          kind: target.kind,
          entityId: target.entityId,
          entityType: target.entityType,
        },
        geometry: { type: 'Point', coordinates: [target.point.x, target.point.y] },
      },
    ],
  };
}

export function applySnapIndicatorSource(
  map: maplibregl.Map,
  mapLoaded: boolean,
  target: SnapTarget | null,
) {
  if (!mapLoaded) return;
  const src = map.getSource('snap') as maplibregl.GeoJSONSource | undefined;
  if (!src) return;
  src.setData(target ? snapTargetFeatureCollection(target) : EMPTY_FC);
}

export function installSnapIndicatorLayer(
  map: maplibregl.Map,
  mapLoadedRef: React.RefObject<boolean>,
): () => void {
  const apply = (target: SnapTarget | null) =>
    applySnapIndicatorSource(map, mapLoadedRef.current, target);

  // Local imperative call that pushes snap geometry into the map source —
  // not a parent callback. The rule's heuristic misreads it.
  // react-doctor-disable-next-line react-doctor/no-pass-data-to-parent
  apply(useUIStore.getState().currentSnapTarget);
  return useUIStore.subscribe((s, prev) => {
    if (s.currentSnapTarget !== prev.currentSnapTarget) {
      apply(s.currentSnapTarget);
    }
  });
}

function useSnapIndicatorLayer(
  mapRef: React.RefObject<maplibregl.Map | null>,
  mapLoadedRef: React.RefObject<boolean>,
) {
  // Snap indicator — independent source so it can render outside draw
  // states (e.g. during vertex drag). Subscribes to `currentSnapTarget`
  // from the UI store; the store's setter dedupes identity churn so this
  // effect only runs on real snap state changes.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    return installSnapIndicatorLayer(map, mapLoadedRef);
  }, [mapLoadedRef, mapRef]);
}

function overlayRenderStateFromSnapshot(
  snapshot: ReturnType<ActorRefFrom<typeof editorMachine>['getSnapshot']>,
): OverlayRenderState {
  const activeEntityType = entityTypeForDrawState(
    snapshot.value as string,
    snapshot.context.activeElement ?? null,
  );
  return {
    currentState: snapshot.value as string,
    drawPoints: snapshot.context.drawPoints,
    previewPoint: snapshot.context.previewPoint,
    bezierAnchors: snapshot.context.bezierAnchors,
    canRenderOverlay: activeEntityType
      ? isEntityTypeInteractive(useUIStore.getState().layerStates, activeEntityType)
      : true,
  };
}

export function renderOverlayFrame({
  map,
  mapLoaded,
  actorRef,
  lastRenderState,
}: {
  map: maplibregl.Map;
  mapLoaded: boolean;
  actorRef: ActorRefFrom<typeof editorMachine>;
  lastRenderState: OverlayRenderState | null;
}): OverlayRenderState | null {
  if (!mapLoaded) return lastRenderState;

  const src = map.getSource('overlay') as maplibregl.GeoJSONSource | undefined;
  if (!src) return lastRenderState;

  const nextState = overlayRenderStateFromSnapshot(actorRef.getSnapshot());

  if (sameOverlayRenderState(lastRenderState, nextState)) return lastRenderState;

  if (!isDrawingState(nextState.currentState) || !nextState.canRenderOverlay) {
    src.setData(EMPTY_FC);
    return nextState;
  }

  src.setData({
    type: 'FeatureCollection',
    features: buildOverlayFeatures(nextState),
  });
  return nextState;
}

export function installOverlayLayer(
  map: maplibregl.Map,
  mapLoadedRef: React.RefObject<boolean>,
  actorRef: ActorRefFrom<typeof editorMachine>,
): () => void {
  let frameId: number | null = null;
  let lastRenderState: OverlayRenderState | null = null;

  const renderOverlayLayer = () => {
    frameId = null;
    lastRenderState = renderOverlayFrame({
      map,
      mapLoaded: mapLoadedRef.current,
      actorRef,
      lastRenderState,
    });
  };

  const scheduleRender = () => {
    if (frameId !== null) return;
    frameId = requestAnimationFrame(renderOverlayLayer);
  };

  const actorSubscription = actorRef.subscribe(scheduleRender);
  const unsubscribeUI = useUIStore.subscribe((state, prevState) => {
    if (state.layerStates !== prevState.layerStates) {
      scheduleRender();
    }
  });

  if (mapLoadedRef.current) {
    scheduleRender();
  } else {
    map.once('load', scheduleRender);
  }

  return () => {
    actorSubscription.unsubscribe();
    unsubscribeUI();
    map.off('load', scheduleRender);
    if (frameId !== null) {
      cancelAnimationFrame(frameId);
    }
  };
}

export function useOverlayLayer(
  mapRef: React.RefObject<maplibregl.Map | null>,
  mapLoadedRef: React.RefObject<boolean>,
  actorRef: ActorRefFrom<typeof editorMachine>,
) {
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    return installOverlayLayer(map, mapLoadedRef, actorRef);
  }, [actorRef, mapLoadedRef, mapRef]);

  useSnapIndicatorLayer(mapRef, mapLoadedRef);
}
