import type * as maplibregl from 'maplibre-gl';
import type { RefObject } from 'react';
import type { ActorRefFrom } from 'xstate';
import { applyDrag } from '@/components/map/entityMutations';
import { isDrawingState, type editorMachine } from '@/core/fsm/editorMachine';
import { selectedEntityIdsOf } from '@/core/fsm/selection';
import {
  findLaneBoundaryPaintHit,
  setLaneBoundaryTypeRange,
  type LaneBoundarySide,
} from '@/core/geometry/laneBoundaryPaint';
import { useMapStore } from '@/store/mapStore';
import { useSettingsStore } from '@/store/settingsStore';
import { isEntityTypeInteractive, useUIStore } from '@/store/uiStore';
import { isTaskEditingBlocked } from '@/lib/editable-guard';
import type { BoundaryLineType, LaneEntity } from '@/types/apollo';
import type { SpatialWorkerBridge } from '@/core/workers/spatialBridge';
import { setInteractionCursor } from '@/hooks/useCursorManager';
import { createCursorScheduler } from './cursorScheduler';
import { hitBbox, toLngLat, workerHitTest, workerHitTestCandidates } from './hitTest';
import { nextCycledHit, type ClickCycleState } from './clickCycle';
import {
  isDuplicateInput,
  sampleInput,
  shouldCommitOnDblClick,
  shouldIgnoreDrawPress,
  type InputSample,
} from './inputDedup';
import { handleConnectModeClick } from './connectMode';
import { entityTypeForDrawState } from './drawLayer';
import { handleMapKeyDown } from './keyboard';
import { handleSelectedMouseDown } from './selectionDrag';
import { applyMoveSnap, applySnap as applySnapToPoint } from './snap';
import { getDrawRejectionReason } from '@/core/mapEditingApi';
import { notifyDrawRejection } from '@/hooks/useDrawCommit';
import { isTextEditingTarget } from '../textEditingTarget';

interface BoundaryBrushStroke {
  laneId: string;
  side: LaneBoundarySide;
  startS: number;
  type: BoundaryLineType;
}

interface RouterMutableState {
  mouseDownScreenPos: { x: number; y: number } | null;
  centerGrabOffset: [number, number] | null;
  middlePanLastScreenPos: { x: number; y: number } | null;
  lastDrawInput: InputSample | null;
  lastDrawScreenPoint: { x: number; y: number } | null;
  boundaryBrushDragging: boolean;
  lastBoundaryBrushHit: string | null;
  boundaryBrushStroke: BoundaryBrushStroke | null;
  clickCycle: ClickCycleState | null;
}

export interface RouterContext {
  map: maplibregl.Map;
  actorRef: ActorRefFrom<typeof editorMachine>;
  bridgeRef: RefObject<SpatialWorkerBridge | null>;
  mutable: RouterMutableState;
  cursorScheduler: ReturnType<typeof createCursorScheduler>;
}

type HitTest = (
  e: maplibregl.MapMouseEvent,
  filter?: (entityType: string) => boolean,
) => Promise<string | null>;

const PRIMARY_MOUSE_BUTTON = 0;
const MIDDLE_MOUSE_BUTTON = 1;
const MIDDLE_MOUSE_BUTTON_MASK = 4;

function applySnap(ctx: RouterContext, lngLat: [number, number], excludeId: string | null = null) {
  return applySnapToPoint(ctx.map, ctx.actorRef, lngLat, excludeId);
}

function isPrimaryMouseButton(e: maplibregl.MapMouseEvent): boolean {
  return e.originalEvent.button === PRIMARY_MOUSE_BUTTON;
}

function isMiddleMouseButton(e: maplibregl.MapMouseEvent): boolean {
  return e.originalEvent.button === MIDDLE_MOUSE_BUTTON;
}

function isMiddleMouseDragging(e: maplibregl.MapMouseEvent): boolean {
  return (e.originalEvent.buttons & MIDDLE_MOUSE_BUTTON_MASK) !== 0;
}

function startMiddlePan(ctx: RouterContext, e: maplibregl.MapMouseEvent): void {
  ctx.mutable.middlePanLastScreenPos = { x: e.point.x, y: e.point.y };
  setInteractionCursor(ctx.map, 'grabbing');
  e.preventDefault();
}

function updateMiddlePan(ctx: RouterContext, e: maplibregl.MapMouseEvent): void {
  const last = ctx.mutable.middlePanLastScreenPos;
  if (!last) return;
  const dx = e.point.x - last.x;
  const dy = e.point.y - last.y;
  if (dx !== 0 || dy !== 0) {
    ctx.map.panBy([-dx, -dy], { duration: 0, noMoveStart: true });
  }
  ctx.mutable.middlePanLastScreenPos = { x: e.point.x, y: e.point.y };
  e.preventDefault();
}

function endMiddlePan(ctx: RouterContext, e?: maplibregl.MapMouseEvent): void {
  if (!ctx.mutable.middlePanLastScreenPos) return;
  ctx.mutable.middlePanLastScreenPos = null;
  setInteractionCursor(ctx.map, null);
  if (e) e.preventDefault();
}

export function snapEditingDragPoint(
  ctx: RouterContext,
  snap: ReturnType<RouterContext['actorRef']['getSnapshot']>,
  rawPoint: [number, number],
): [number, number] {
  const entityId = snap.context.selectedEntityId ?? null;
  if (snap.context.dragPointType !== 'center') return applySnap(ctx, rawPoint, entityId);

  const centerPoint = ctx.mutable.centerGrabOffset
    ? ([
        rawPoint[0] - ctx.mutable.centerGrabOffset[0],
        rawPoint[1] - ctx.mutable.centerGrabOffset[1],
      ] as [number, number])
    : rawPoint;
  return applyMoveSnap(ctx.map, ctx.actorRef, centerPoint, entityId);
}

function hitTest(ctx: RouterContext): HitTest {
  return (e, filter) => workerHitTest(ctx.map, ctx.bridgeRef.current, e, filter);
}

function hitTestCandidates(ctx: RouterContext): (e: maplibregl.MapMouseEvent) => Promise<string[]> {
  return (e) => workerHitTestCandidates(ctx.map, ctx.bridgeRef.current, e);
}

function canDrawInCurrentLayer(ctx: RouterContext): boolean {
  const snap = ctx.actorRef.getSnapshot();
  const entityType = entityTypeForDrawState(
    snap.value as string,
    snap.context.activeElement ?? null,
  );
  if (!entityType) return true;
  return isEntityTypeInteractive(useUIStore.getState().layerStates, entityType);
}

function handleDrawInput(ctx: RouterContext, e: maplibregl.MapMouseEvent): void {
  if (!isPrimaryMouseButton(e)) return;
  if (!canDrawInCurrentLayer(ctx)) {
    clearSnapTargetIfAny();
    return;
  }
  if (shouldIgnoreDrawPress(e.originalEvent.detail)) return;
  const sample = sampleInput(e);
  if (isDuplicateInput(ctx.mutable.lastDrawInput, sample)) {
    ctx.mutable.lastDrawInput = sample;
    return;
  }
  ctx.mutable.lastDrawInput = sample;
  ctx.mutable.lastDrawScreenPoint = { x: e.point.x, y: e.point.y };
  ctx.actorRef.send({ type: 'MOUSE_DOWN', point: applySnap(ctx, toLngLat(e)) });
}

function isLaneEntity(entity: { entityType: string }): entity is LaneEntity {
  return entity.entityType === 'lane';
}

function handleBoundaryBrushInput(ctx: RouterContext, e: maplibregl.MapMouseEvent): boolean {
  const brush = useUIStore.getState().boundaryBrush;
  if (!brush.active) return false;

  const layerStates = useUIStore.getState().layerStates;
  const lanes = Array.from(useMapStore.getState().entities.values()).filter(
    (entity): entity is LaneEntity =>
      isLaneEntity(entity) && isEntityTypeInteractive(layerStates, entity.entityType),
  );
  const hit = findLaneBoundaryPaintHit(lanes, toLngLat(e));
  if (!hit) return true;

  const existing = ctx.mutable.boundaryBrushStroke;
  const stroke: BoundaryBrushStroke =
    existing &&
    existing.laneId === hit.laneId &&
    existing.side === hit.side &&
    existing.type === brush.type
      ? existing
      : { laneId: hit.laneId, side: hit.side, startS: hit.s, type: brush.type };
  ctx.mutable.boundaryBrushStroke = stroke;

  const startS = Math.min(stroke.startS, hit.s);
  const endS = Math.max(stroke.startS, hit.s);
  const hitKey = `${hit.laneId}:${hit.side}:${brush.type}:${startS.toFixed(4)}:${endS.toFixed(4)}`;
  if (ctx.mutable.lastBoundaryBrushHit === hitKey) return true;
  ctx.mutable.lastBoundaryBrushHit = hitKey;

  const lane = useMapStore.getState().entities.get(hit.laneId);
  if (!lane || !isLaneEntity(lane)) return true;
  const next = setLaneBoundaryTypeRange(lane, hit.side, startS, endS, brush.type);
  useMapStore.getState().updateEntity(lane.id, next);
  ctx.actorRef.send({ type: 'SELECT_ENTITY', id: lane.id });
  return true;
}

function isAdditiveSelectionClick(e: maplibregl.MapMouseEvent): boolean {
  const original = e.originalEvent;
  return Boolean(original.shiftKey || original.ctrlKey || original.metaKey);
}

function applyHitSelection(
  ctx: RouterContext,
  hitId: string | null,
  additive: boolean,
  expectedState: 'idle' | 'selected',
): void {
  const current = ctx.actorRef.getSnapshot();
  if ((current.value as string) !== expectedState) return;

  const store = useMapStore.getState();
  const currentIds = selectedEntityIdsOf(current.context).filter((id) => store.entities.has(id));

  if (!hitId) {
    if (expectedState === 'selected' && !additive) ctx.actorRef.send({ type: 'DESELECT' });
    return;
  }

  // Non-additive click replaces the selection (also lets missing/legacy store
  // records behave as before: the FSM still records the primary id).
  if (!additive || currentIds.length === 0) {
    ctx.actorRef.send({ type: 'SELECT_ENTITY', id: hitId });
    return;
  }

  if (currentIds.includes(hitId)) {
    const remaining = currentIds.filter((id) => id !== hitId);
    if (remaining.length === 0) {
      ctx.actorRef.send({ type: 'DESELECT' });
      return;
    }
    const currentPrimary = current.context.selectedEntityId ?? null;
    const primaryId =
      currentPrimary && remaining.includes(currentPrimary)
        ? currentPrimary
        : (remaining[remaining.length - 1] ?? null ?? undefined);
    ctx.actorRef.send({ type: 'SELECT_ENTITIES', ids: remaining, primaryId });
    return;
  }

  // Multi-select is restricted to a single entity type: adding a different
  // type replaces the selection with the newly clicked entity.
  const primaryId = current.context.selectedEntityId ?? currentIds[0] ?? null;
  const selectionType =
    (primaryId ? store.entities.get(primaryId)?.entityType : undefined) ??
    store.entities.get(currentIds[0]!)?.entityType;
  const hitType = store.entities.get(hitId)?.entityType;
  if (selectionType && hitType && selectionType !== hitType) {
    ctx.actorRef.send({ type: 'SELECT_ENTITY', id: hitId });
    return;
  }
  ctx.actorRef.send({ type: 'SELECT_ENTITY', id: hitId, additive: true });
}

function selectAtClick(
  ctx: RouterContext,
  e: maplibregl.MapMouseEvent,
  expectedState: 'idle' | 'selected',
): void {
  const additive = isAdditiveSelectionClick(e);
  hitTestCandidates(ctx)(e).then((hitIds) => {
    const current = ctx.actorRef.getSnapshot();
    if ((current.value as string) !== expectedState) return;

    if (additive) {
      ctx.mutable.clickCycle = null;
      applyHitSelection(ctx, hitIds[0] ?? null, true, expectedState);
      return;
    }

    const { hitId, cycle } = nextCycledHit({
      previous: ctx.mutable.clickCycle,
      point: { x: e.point.x, y: e.point.y },
      candidates: hitIds,
      selectedId: current.context.selectedEntityId,
    });
    ctx.mutable.clickCycle = cycle;
    applyHitSelection(ctx, hitId, false, expectedState);
  });
}

function handleSelectClick(ctx: RouterContext, e: maplibregl.MapMouseEvent): void {
  const hotHits = ctx.map.queryRenderedFeatures(hitBbox(e.point), { layers: ['hot-points'] });
  if (hotHits.length > 0) {
    ctx.mutable.clickCycle = null;
    return;
  }
  selectAtClick(ctx, e, 'selected');
}

function handleIdleClick(ctx: RouterContext, e: maplibregl.MapMouseEvent): void {
  selectAtClick(ctx, e, 'idle');
}

function isClickAfterDrag(ctx: RouterContext, e: maplibregl.MapMouseEvent): boolean {
  const start = ctx.mutable.mouseDownScreenPos;
  if (!start) return false;
  return (
    Math.hypot(e.point.x - start.x, e.point.y - start.y) >
    useSettingsStore.getState().clickThreshold
  );
}

function clearSnapTargetIfAny(): void {
  if (useUIStore.getState().currentSnapTarget) {
    useUIStore.getState().setSnapTarget(null);
  }
}

function onMouseDown(ctx: RouterContext, e: maplibregl.MapMouseEvent): void {
  if (isTaskEditingBlocked()) return;
  ctx.mutable.mouseDownScreenPos = { x: e.point.x, y: e.point.y };
  const state = ctx.actorRef.getSnapshot().value as string;

  if (useUIStore.getState().boundaryBrush.active) {
    if (!isPrimaryMouseButton(e)) return;
    ctx.mutable.boundaryBrushDragging = true;
    ctx.mutable.lastBoundaryBrushHit = null;
    ctx.mutable.boundaryBrushStroke = null;
    handleBoundaryBrushInput(ctx, e);
    return;
  }

  if (isDrawingState(state) && isMiddleMouseButton(e)) {
    startMiddlePan(ctx, e);
    return;
  }

  if (!isPrimaryMouseButton(e)) return;

  const selectedDrag = handleSelectedMouseDown(ctx.map, ctx.actorRef, e);
  if (selectedDrag.handled) {
    if ('centerGrabOffset' in selectedDrag) {
      ctx.mutable.centerGrabOffset = selectedDrag.centerGrabOffset!;
    }
    return;
  }

  if (state === 'editingPoint') return;
  if (state === 'drawBezier') handleDrawInput(ctx, e);
}

function onClick(ctx: RouterContext, e: maplibregl.MapMouseEvent): void {
  if (isTaskEditingBlocked()) return;
  if (!isPrimaryMouseButton(e)) return;
  if (isClickAfterDrag(ctx, e)) return;
  if (handleBoundaryBrushInput(ctx, e)) return;
  if (handleConnectModeClick(ctx.actorRef, hitTest(ctx), e)) return;

  const state = ctx.actorRef.getSnapshot().value as string;
  if (state === 'editingPoint') return;
  if (state === 'selected') return handleSelectClick(ctx, e);
  if (state === 'idle') return handleIdleClick(ctx, e);
  if (state !== 'drawBezier') handleDrawInput(ctx, e);
}

function onMouseMove(ctx: RouterContext, e: maplibregl.MapMouseEvent): void {
  if (isTaskEditingBlocked()) {
    ctx.cursorScheduler.schedule([e.lngLat.lng, e.lngLat.lat]);
    return;
  }
  if (ctx.mutable.middlePanLastScreenPos) {
    if (isMiddleMouseDragging(e)) updateMiddlePan(ctx, e);
    else endMiddlePan(ctx, e);
    return;
  }

  ctx.cursorScheduler.schedule([e.lngLat.lng, e.lngLat.lat]);
  const snap = ctx.actorRef.getSnapshot();
  const state = snap.value as string;

  if (state === 'editingPoint') {
    const pt = snapEditingDragPoint(ctx, snap, toLngLat(e));
    ctx.actorRef.send({ type: 'DRAG_MOVE', point: pt });
    return;
  }

  if (ctx.mutable.boundaryBrushDragging) {
    handleBoundaryBrushInput(ctx, e);
    return;
  }

  if (useUIStore.getState().boundaryBrush.active) {
    clearSnapTargetIfAny();
    return;
  }

  if (state === 'selected') {
    clearSnapTargetIfAny();
    return;
  }

  if (state === 'idle') {
    clearSnapTargetIfAny();
    return;
  }

  if (canDrawInCurrentLayer(ctx)) {
    ctx.actorRef.send({ type: 'MOUSE_MOVE', point: applySnap(ctx, toLngLat(e)) });
  } else {
    clearSnapTargetIfAny();
  }
}

function onMouseUp(ctx: RouterContext, e: maplibregl.MapMouseEvent): void {
  if (isTaskEditingBlocked()) return;
  const snap = ctx.actorRef.getSnapshot();
  const state = snap.value as string;

  if (ctx.mutable.middlePanLastScreenPos) {
    endMiddlePan(ctx, e);
    return;
  }

  if (ctx.mutable.boundaryBrushDragging) {
    handleBoundaryBrushInput(ctx, e);
    ctx.mutable.boundaryBrushDragging = false;
    ctx.mutable.lastBoundaryBrushHit = null;
    ctx.mutable.boundaryBrushStroke = null;
    return;
  }

  if (state === 'editingPoint') {
    handleEditingMouseUp(ctx, e, snap);
    return;
  }

  ctx.mutable.centerGrabOffset = null;
  if (!isPrimaryMouseButton(e) && isDrawingState(state)) return;
  ctx.actorRef.send({ type: 'MOUSE_UP', point: applySnap(ctx, toLngLat(e)) });
}

function handleEditingMouseUp(
  ctx: RouterContext,
  e: maplibregl.MapMouseEvent,
  snap: ReturnType<RouterContext['actorRef']['getSnapshot']>,
): void {
  const entityId = snap.context.selectedEntityId;
  const pt = snapEditingDragPoint(ctx, snap, toLngLat(e));
  const idx = snap.context.dragPointIndex;
  const pType = snap.context.dragPointType;
  const alt = snap.context.dragAltKey;
  if (entityId) {
    const entity = useMapStore.getState().entities.get(entityId);
    if (entity && isEntityTypeInteractive(useUIStore.getState().layerStates, entity.entityType)) {
      useMapStore.getState().updateEntity(entityId, applyDrag(entity, idx, pType, pt, alt));
    }
  }

  ctx.actorRef.send({ type: 'DRAG_END', point: pt });
  useUIStore.getState().setSnapTarget(null);
  ctx.mutable.centerGrabOffset = null;
}

function onDblClick(ctx: RouterContext, e: maplibregl.MapMouseEvent): void {
  if (isTaskEditingBlocked()) return;
  e.preventDefault();
  if (!isPrimaryMouseButton(e)) return;
  const lastPoint = ctx.mutable.lastDrawScreenPoint;
  ctx.mutable.lastDrawInput = null;
  ctx.mutable.lastDrawScreenPoint = null;
  if (!canDrawInCurrentLayer(ctx)) return;
  // Only finish when the dblclick lands on the anchor placed by its first
  // click. Otherwise it was two distinct fast clicks; keep both anchors.
  if (!shouldCommitOnDblClick(lastPoint, { x: e.point.x, y: e.point.y })) return;
  const snap = ctx.actorRef.getSnapshot();
  const state = snap.value as string;
  if (isDrawingState(state)) {
    const rejection = getDrawRejectionReason(
      state,
      snap.context.drawPoints,
      snap.context.bezierAnchors,
    );
    if (rejection) {
      notifyDrawRejection(rejection);
      return;
    }
  }
  ctx.actorRef.send({ type: 'DOUBLE_CLICK', point: applySnap(ctx, toLngLat(e)) });
}

function onKeyDown(ctx: RouterContext, e: KeyboardEvent): void {
  if (isTaskEditingBlocked()) return;
  if (e.key === 'Enter' && !isTextEditingTarget(e.target)) {
    const snap = ctx.actorRef.getSnapshot();
    const state = snap.value as string;
    if (isDrawingState(state)) {
      const rejection = getDrawRejectionReason(
        state,
        snap.context.drawPoints,
        snap.context.bezierAnchors,
      );
      if (rejection) {
        notifyDrawRejection(rejection);
        return;
      }
    }
  }
  handleMapKeyDown(ctx.actorRef, e, () => {
    ctx.mutable.centerGrabOffset = null;
  });
}

function onZoomEnd(ctx: RouterContext): void {
  useUIStore.getState().setCurrentZoom(ctx.map.getZoom());
}

export function createMapEventHandlers(ctx: RouterContext) {
  return {
    onMouseDown: (e: maplibregl.MapMouseEvent) => onMouseDown(ctx, e),
    onClick: (e: maplibregl.MapMouseEvent) => onClick(ctx, e),
    onMouseMove: (e: maplibregl.MapMouseEvent) => onMouseMove(ctx, e),
    onMouseUp: (e: maplibregl.MapMouseEvent) => onMouseUp(ctx, e),
    onDblClick: (e: maplibregl.MapMouseEvent) => onDblClick(ctx, e),
    onKeyDown: (e: KeyboardEvent) => onKeyDown(ctx, e),
    onZoomEnd: () => onZoomEnd(ctx),
  };
}

export function createRouterContext(
  map: maplibregl.Map,
  actorRef: ActorRefFrom<typeof editorMachine>,
  bridgeRef: RefObject<SpatialWorkerBridge | null>,
): RouterContext {
  return {
    map,
    actorRef,
    bridgeRef,
    cursorScheduler: createCursorScheduler(),
    mutable: {
      mouseDownScreenPos: null,
      centerGrabOffset: null,
      middlePanLastScreenPos: null,
      lastDrawInput: null,
      lastDrawScreenPoint: null,
      boundaryBrushDragging: false,
      lastBoundaryBrushHit: null,
      boundaryBrushStroke: null,
      clickCycle: null,
    },
  };
}
