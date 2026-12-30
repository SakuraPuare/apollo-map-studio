import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';
import { getDocumentBounds } from '@apollo-map-studio/core';
import type { ApolloMapDocument, ApolloSelection } from '@apollo-map-studio/core';
import { clamp, fitBounds, screenToWorld } from './view';
import type { ViewState } from './view';

interface PanState {
  pointerId: number;
  startX: number;
  startY: number;
  originOffsetX: number;
  originOffsetY: number;
}

export interface CanvasViewportInput {
  documentKey: string;
  mapDocument: ApolloMapDocument | null;
  onSelect: (selection: ApolloSelection | null) => void;
}

/** Track the container's layout box as an external ResizeObserver store. */
function useElementSize(ref: RefObject<HTMLDivElement | null>) {
  const sizeRef = useRef({ width: 0, height: 0 });
  const getSnapshot = useCallback(() => sizeRef.current, []);
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const element = ref.current;
      if (!element) return () => undefined;
      const update = () => {
        const rect = element.getBoundingClientRect();
        const width = Math.max(rect.width, 1);
        const height = Math.max(rect.height, 1);
        const previous = sizeRef.current;
        if (previous.width === width && previous.height === height) return;
        sizeRef.current = { width, height };
        onStoreChange();
      };
      update();
      const observer = new ResizeObserver(update);
      observer.observe(element);
      return () => observer.disconnect();
    },
    [ref],
  );
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function useCanvasViewport({ documentKey, mapDocument, onSelect }: CanvasViewportInput) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const panRef = useRef<PanState | null>(null);
  const size = useElementSize(containerRef);
  const [fittedKey, setFittedKey] = useState<string | null>(null);
  const [view, setView] = useState<ViewState>({ scale: 1, offsetX: 0, offsetY: 0 });
  const [panning, setPanning] = useState(false);
  const viewRef = useRef(view);

  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  const bounds = useMemo(() => getDocumentBounds(mapDocument), [mapDocument]);

  const fit = useCallback(() => {
    if (!size.width || !size.height) return;
    setView(fitBounds(bounds, size.width, size.height));
  }, [bounds, size.height, size.width]);

  // A new document resets the camera to fit its bounds. Adjust state during
  // render (React's "adjusting state when props change" pattern) instead of
  // mirroring derived boundary state through an effect.
  if (mapDocument && size.width > 0 && size.height > 0 && fittedKey !== documentKey) {
    setFittedKey(documentKey);
    setView(fitBounds(bounds, size.width, size.height));
  }

  const zoomAt = useCallback((factor: number, screenX: number, screenY: number) => {
    setView((current) => {
      const nextScale = clamp(current.scale * factor, 0.000001, 8000);
      if (nextScale === current.scale) return current;
      const world = screenToWorld(screenX, screenY, current);
      return {
        scale: nextScale,
        offsetX: screenX - world.x * nextScale,
        offsetY: screenY + world.y * nextScale,
      };
    });
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const factor = Math.exp(-event.deltaY * 0.0014);
      zoomAt(factor, event.clientX - rect.left, event.clientY - rect.top);
    };
    container.addEventListener('wheel', onWheel, { passive: false });
    return () => container.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  const startPan = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.button !== 0) return;
    const target = event.target as Element;
    if (target.closest('[data-apollo-map-entity="true"]')) return;
    const current = viewRef.current;
    panRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originOffsetX: current.offsetX,
      originOffsetY: current.offsetY,
    };
    svgRef.current?.setPointerCapture(event.pointerId);
    setPanning(true);
    onSelect(null);
  };

  const handlePointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const pan = panRef.current;
    if (!pan || pan.pointerId !== event.pointerId) return;
    setView((current) => ({
      ...current,
      offsetX: pan.originOffsetX + (event.clientX - pan.startX),
      offsetY: pan.originOffsetY + (event.clientY - pan.startY),
    }));
  };

  const handlePointerUp = (event: ReactPointerEvent<SVGSVGElement>) => {
    const pan = panRef.current;
    if (!pan || pan.pointerId !== event.pointerId) return;
    panRef.current = null;
    setPanning(false);
    if (svgRef.current?.hasPointerCapture(event.pointerId)) {
      svgRef.current.releasePointerCapture(event.pointerId);
    }
  };

  return {
    containerRef,
    svgRef,
    size,
    view,
    panning,
    fit,
    zoomAt,
    startPan,
    handlePointerMove,
    handlePointerUp,
  };
}
