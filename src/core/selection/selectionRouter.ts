import type * as maplibregl from 'maplibre-gl';
import { CLICK_THRESHOLD_PX, HIT_BBOX_PADDING_PX } from '@/config/mapConstants';
import { makeHitBbox } from './hitBbox';
import { isTextEditingTarget } from '@/utils/textEditingTarget';

/**
 * Mode-specific selection adapter plugged into [[installSelectionRouter]].
 *
 * The router owns the shared interaction contract: blank-click clears, clicks
 * after a pan/drag are ignored, clicks on handle/control layers are ignored,
 * async hit-tests are discarded when stale, and Escape clears unless busy.
 */
export interface SelectionAdapter {
  canInteract(): boolean;
  hitTest(e: maplibregl.MapMouseEvent): string | null | Promise<string | null>;
  select(id: string, e: maplibregl.MapMouseEvent): void;
  clear(): void;
  hasSelection(): boolean;
  isBusy?(): boolean;
  ignoreLayers?: readonly string[];
}

const PRIMARY_MOUSE_BUTTON = 0;

function isPromiseLike(value: unknown): value is Promise<string | null> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'then' in value &&
    typeof value.then === 'function'
  );
}

export interface SelectionRouterOptions {
  /** Current click-vs-drag threshold in CSS px (defaults to the map constant). */
  getClickThreshold?: () => number;
  /** Current hit-test bbox padding in CSS px (defaults to the map constant). */
  getHitBboxPadding?: () => number;
}

/**
 * Install click + Escape selection routing on `map` for the given adapter.
 * Returns a cleanup function that removes every listener and invalidates
 * any in-flight hit-test.
 */
export function installSelectionRouter(
  map: maplibregl.Map,
  adapter: SelectionAdapter,
  options: SelectionRouterOptions = {},
): () => void {
  const getClickThreshold = options.getClickThreshold ?? (() => CLICK_THRESHOLD_PX);
  const getHitBboxPadding = options.getHitBboxPadding ?? (() => HIT_BBOX_PADDING_PX);
  let mouseDownPos: { x: number; y: number; interactive: boolean } | null = null;
  let generation = 0;

  const applyHit = (id: string | null, e: maplibregl.MapMouseEvent) => {
    if (id) adapter.select(id, e);
    else adapter.clear();
  };

  const onMouseDown = (e: maplibregl.MapMouseEvent) => {
    if ((e.originalEvent?.button ?? 0) !== PRIMARY_MOUSE_BUTTON) return;
    mouseDownPos = { x: e.point.x, y: e.point.y, interactive: adapter.canInteract() };
  };

  const onClick = (e: maplibregl.MapMouseEvent) => {
    const start = mouseDownPos;
    mouseDownPos = null;
    const clickGeneration = ++generation;

    if (!adapter.canInteract()) return;
    if ((e.originalEvent?.button ?? 0) !== PRIMARY_MOUSE_BUTTON) return;
    // A gesture that began while a place/draw tool was active must not clear or
    // reselect just because the tool switched back to select before the click
    // event fired (e.g. placing an element resets to the select tool).
    if (start && !start.interactive) return;
    if (start && Math.hypot(e.point.x - start.x, e.point.y - start.y) > getClickThreshold()) {
      return;
    }

    // Handle/control layers win over selection: clicking a handle must neither
    // select a different entity nor clear the current one.
    const ignoreLayers = (adapter.ignoreLayers ?? []).filter((id) => Boolean(map.getLayer(id)));
    if (ignoreLayers.length > 0) {
      const hits = map.queryRenderedFeatures(makeHitBbox(e.point, getHitBboxPadding()), {
        layers: ignoreLayers,
      });
      if (hits.length > 0) return;
    }

    let result: string | null | Promise<string | null>;
    try {
      result = adapter.hitTest(e);
    } catch {
      return;
    }

    if (isPromiseLike(result)) {
      void result.then(
        (id) => {
          if (clickGeneration !== generation) return;
          if (!adapter.canInteract()) return;
          applyHit(id, e);
        },
        () => {
          /* hit-test failure: leave selection untouched */
        },
      );
      return;
    }
    applyHit(result, e);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    if (isTextEditingTarget(e.target)) return;
    if (!adapter.canInteract()) return;
    if (adapter.isBusy?.()) return;
    if (!adapter.hasSelection()) return;
    generation++;
    adapter.clear();
  };

  map.on('mousedown', onMouseDown);
  map.on('click', onClick);
  window.addEventListener('keydown', onKeyDown);

  return () => {
    generation++;
    mouseDownPos = null;
    map.off('mousedown', onMouseDown);
    map.off('click', onClick);
    window.removeEventListener('keydown', onKeyDown);
  };
}
