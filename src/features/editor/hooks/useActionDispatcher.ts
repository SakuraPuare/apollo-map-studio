/**
 * useActionDispatcher — connects Action Registry to actual handlers
 *
 * This hook:
 * 1. Registers all action handlers in one place
 * 2. Sets up keyboard shortcuts from the registry
 * 3. Provides execute(actionId) for any UI surface to call
 * 4. Provides getToggleState(actionId) for toggle actions
 */

import { useCallback, useEffect, useMemo } from 'react';
import type { ActorRefFrom } from 'xstate';
import { isDrawingState } from '@/core/fsm/editorMachine';
import type { DrawTool, editorMachine } from '@/core/fsm/editorMachine';
import { selectedEntityIdsOf } from '@/core/fsm/selection';
import type { MapElementType } from '@/core/elements';
import { useMapStore } from '@/stores/mapStore';
import { isEntityTypeInteractive, useUIStore } from '@/stores/uiStore';
import {
  getActionDefs,
  getActionMap,
  getKeyBindingActionsForMode,
  matchesKeybinding,
  type ActionDef,
  type ActionId,
  type WorkspaceViewActionId,
} from '@/core/actions/registry';
import {
  getWorkspaceViewDefs,
  isWorkspaceViewActionId,
  type WorkspaceMode,
} from '@/core/workspaceViews';
import { switchMapProjection } from '@/application/mapProjection';
import {
  pickAndImportApollo,
  exportApolloBin,
  exportApolloText,
  exportApolloSimBin,
  exportApolloRoutingBin,
} from '@/io/mapIO';
import { appBridge } from '@/api/app-bridge';
import { assertEditable } from '@/stores/editableGuard';
import { useScenarioStore } from '@/stores/scenarioStore';
import { useNewScenarioDialogStore } from '@/stores/newScenarioDialogStore';
import { usePlaybackStore } from '@/stores/playbackStore';
import { useSceneToolStore, type SceneTool } from '@/stores/sceneToolStore';
import {
  formatScenarioLoadMessage,
  loadScenarioFromPicker,
  newScenarioFromUI,
  saveCurrentScenario,
} from '@/application/scenarioController';
import { t } from '@/i18n';
import {
  copySelectionToClipboard,
  hasSelectionClipboard,
  pasteSelectionFromClipboard,
} from '@/features/editor/lib/selectionClipboard';
import { deleteSelectedEntity } from '../../map/hooks/mapEventRouter/keyboard';
import { isTextEditingTarget } from '@/utils/textEditingTarget';

export { isTextEditingTarget } from '@/utils/textEditingTarget';

/**
 * Set of action ids that mutate map state — blocked when the license
 * is not in an editable state. Categories `edit`, `tool`, `selection`
 * are blocked wholesale; specific extras (`connectLanes`) blocked by id.
 */
export function actionRequiresEdit(id: ActionId): boolean {
  if (id === 'copySelection') return false;
  if (id === 'connectLanes') return true;
  const def = getActionMap().get(id);
  if (!def) return false;
  return def.category === 'edit' || def.category === 'tool' || def.category === 'selection';
}

export interface ActionDispatcher {
  /**
   * Execute an action by ID. Typed as `ActionId` so `execute('tool:typo')`
   * is a compile-time error — every UI surface shares the same known-good
   * set of identifiers with the Action Registry.
   */
  execute: (actionId: ActionId) => void;
  /** Select a draw tool while preserving ToolStrip's Apollo element context. */
  selectTool: (tool: DrawTool, element?: MapElementType) => void;
  /** Get toggle state for toggle actions */
  getToggleState: (actionId: ActionId) => boolean;
  /** All action definitions (for UI rendering) */
  actions: ActionDef[];
}

interface ActionDispatcherOptions {
  actorRef: ActorRefFrom<typeof editorMachine>;
  onOpenCommandPalette: () => void;
  onOpenSettings: () => void;
  onOpenAbout: () => void;
  onResetLayout: () => void;
  onToggleWorkspaceView?: (actionId: WorkspaceViewActionId) => void;
  onShowWorkspaceView?: (actionId: WorkspaceViewActionId) => void;
  getWorkspaceViewState?: (actionId: WorkspaceViewActionId) => boolean;
}

export type { ActionDispatcherOptions };

function importApollo() {
  void pickAndImportApollo();
}

/** 场景动作都在场景舞台上执行，并把 Scenarios 面板带到前台。 */
function enterScenarioStage(options: ActionDispatcherOptions) {
  if (useUIStore.getState().appMode !== 'scene') useUIStore.getState().setAppMode('scene');
  options.onShowWorkspaceView?.('view:scenarios');
}

async function createScenarioFromAction(options: ActionDispatcherOptions) {
  const format = await useNewScenarioDialogStore.getState().request();
  if (!format) return;
  try {
    const created = await newScenarioFromUI(format);
    if (created) {
      enterScenarioStage(options);
      useScenarioStore
        .getState()
        .setNotice(t('panels.scenarioBrowser.message.created', { format }));
    }
  } catch (err) {
    useScenarioStore
      .getState()
      .setNotice(
        err instanceof Error ? err.message : t('panels.scenarioBrowser.error.createFailed'),
      );
  }
}

async function openScenarioFromAction(options: ActionDispatcherOptions) {
  try {
    const result = await loadScenarioFromPicker();
    if (!result) return;
    enterScenarioStage(options);
    useScenarioStore.getState().setNotice(formatScenarioLoadMessage(result, t));
  } catch (err) {
    enterScenarioStage(options);
    useScenarioStore
      .getState()
      .setNotice(err instanceof Error ? err.message : t('panels.scenarioBrowser.error.loadFailed'));
  }
}

function exportScenarioFromAction() {
  const saved = saveCurrentScenario();
  useScenarioStore
    .getState()
    .setNotice(
      saved
        ? t('panels.scenarioBrowser.message.exported')
        : t('panels.scenarioBrowser.message.nothingToExport'),
    );
}

function registerFileHandlers(map: Map<ActionId, () => void>, options: ActionDispatcherOptions) {
  map.set('importApollo', importApollo);
  map.set('switchMapProjection', () => void switchMapProjection());
  map.set('newScenario', () => void createScenarioFromAction(options));
  map.set('openScenario', () => void openScenarioFromAction(options));
  map.set('exportScenario', exportScenarioFromAction);
  map.set('exportApolloBin', () => void exportApolloBin());
  map.set('exportApolloText', () => void exportApolloText());
  map.set('exportApolloSimMap', () => void exportApolloSimBin());
  map.set('exportApolloRoutingMap', () => void exportApolloRoutingBin());
  map.set('settings', options.onOpenSettings);
}

function registerHistoryHandlers(map: Map<ActionId, () => void>, options: ActionDispatcherOptions) {
  const historyWithCancel = (op: 'undo' | 'redo') => {
    const ui = useUIStore.getState();
    if (ui.appMode === 'scene') {
      if (!useScenarioStore.getState().current) return;
      options.actorRef.send({ type: 'CANCEL' });
      const temporal = useScenarioStore.temporal.getState();
      if (op === 'undo') temporal.undo();
      else temporal.redo();
      return;
    }
    const snap = options.actorRef.getSnapshot();
    const state = snap.value as string;
    // In a drawing state, undo removes the last placed draft point. Only a
    // sticky-armed empty draft (drawKeepTool enabled, zero draft points) falls
    // through to map undo instead of swallowing Cmd+Z on a no-op.
    const hasDraft =
      (snap.context?.drawPoints?.length ?? 0) > 0 || (snap.context?.bezierAnchors?.length ?? 0) > 0;
    const keepToolArmedEmpty = ui.drawKeepTool && !hasDraft;
    if (op === 'undo' && isDrawingState(state) && !keepToolArmedEmpty) {
      options.actorRef.send({ type: 'REMOVE_LAST_POINT' });
      return;
    }
    options.actorRef.send({ type: 'CANCEL' });
    if (op === 'undo') useMapStore.temporal.getState().undo();
    else useMapStore.temporal.getState().redo();
  };
  map.set('undo', () => historyWithCancel('undo'));
  map.set('redo', () => historyWithCancel('redo'));
  map.set('delete', () => {
    if (useUIStore.getState().appMode === 'scene') {
      const store = useScenarioStore.getState();
      if (store.selectedKind === 'obstacle' && store.selectedObstacleUid) {
        store.removeObstacle(store.selectedObstacleUid);
      } else if (store.selectedKind === 'trafficLight' && store.selectedTrafficLightUid) {
        store.removeTrafficLight(store.selectedTrafficLightUid);
      }
      return;
    }
    deleteSelectedEntity(options.actorRef);
  });
  map.set('selectAll', () => {
    selectAllSameType(options.actorRef);
  });
}

function selectAllSameType(actorRef: ActorRefFrom<typeof editorMachine>): void {
  const snap = actorRef.getSnapshot();
  if (snap.value !== 'idle' && snap.value !== 'selected') return;
  const store = useMapStore.getState();
  const layerStates = useUIStore.getState().layerStates;
  const currentIds = selectedEntityIdsOf(snap.context).filter((id) => store.entities.has(id));
  if (currentIds.length === 0) return;

  const primaryId = snap.context.selectedEntityId ?? currentIds[0]!;
  const primary = store.entities.get(primaryId) ?? store.entities.get(currentIds[0]!);
  if (!primary || !isEntityTypeInteractive(layerStates, primary.entityType)) return;

  const ids: string[] = [];
  for (const entity of store.entities.values()) {
    if (
      entity.entityType === primary.entityType &&
      isEntityTypeInteractive(layerStates, entity.entityType)
    ) {
      ids.push(entity.id);
    }
  }
  if (ids.length === 0) return;
  const nextPrimary = ids.includes(primaryId) ? primaryId : ids[ids.length - 1]!;
  actorRef.send({ type: 'SELECT_ENTITIES', ids, primaryId: nextPrimary });
}

function registerClipboardHandlers(
  map: Map<ActionId, () => void>,
  options: ActionDispatcherOptions,
) {
  map.set('copySelection', () => {
    copySelectionToClipboard(getSelectedClipboardEntity(options.actorRef));
  });

  map.set('pasteSelection', () => {
    const snap = options.actorRef.getSnapshot();
    if (snap.value !== 'idle' && snap.value !== 'selected') return;
    const store = useMapStore.getState();
    const pasted = pasteSelectionFromClipboard(store.entities);
    if (!pasted) return;
    store.addEntity(pasted);
    options.actorRef.send({ type: 'SELECT_ENTITY', id: pasted.id });
  });
}

function getSelectedClipboardEntity(actorRef: ActorRefFrom<typeof editorMachine>) {
  const snap = actorRef.getSnapshot();
  if (snap.value !== 'selected' || !snap.context.selectedEntityId) return null;
  return useMapStore.getState().entities.get(snap.context.selectedEntityId) ?? null;
}

function registerViewHandlers(map: Map<ActionId, () => void>, options: ActionDispatcherOptions) {
  map.set('toggleGrid', () => useUIStore.getState().toggleGrid());
  map.set('toggleSnap', () => useUIStore.getState().toggleSnap());
  map.set('resetLayout', options.onResetLayout);
  for (const view of getWorkspaceViewDefs()) {
    map.set(view.actionId, () => options.onToggleWorkspaceView?.(view.actionId));
  }
  map.set('commandPalette', options.onOpenCommandPalette);
}

function registerHelpHandlers(map: Map<ActionId, () => void>, options: ActionDispatcherOptions) {
  map.set('about', options.onOpenAbout);
  map.set('openHelp', () => void appBridge.openHelp());
}

function registerModeHandlers(map: Map<ActionId, () => void>, options: ActionDispatcherOptions) {
  map.set('defaultMode', () => {
    options.actorRef.send({ type: 'CANCEL' });
    options.actorRef.send({ type: 'RESET' });
    if (useUIStore.getState().connectMode.active) useUIStore.getState().exitConnectMode();
    if (useUIStore.getState().boundaryBrush.active) useUIStore.getState().exitBoundaryBrush();
  });

  map.set('connectLanes', () => {
    options.actorRef.send({ type: 'CANCEL' });
    useUIStore.getState().toggleConnectMode();
  });

  map.set('boundaryBrush', () => {
    options.actorRef.send({ type: 'CANCEL' });
    options.actorRef.send({ type: 'RESET' });
    useUIStore.getState().toggleBoundaryBrush();
  });
}

function registerPlaybackHandlers(map: Map<ActionId, () => void>) {
  const hasScenario = () => useScenarioStore.getState().current !== null;
  const step = (delta: number) => {
    if (!hasScenario()) return;
    const playback = usePlaybackStore.getState();
    playback.pause();
    playback.setCurrentTime(playback.currentTime + delta);
  };

  map.set('togglePlayback', () => {
    if (!hasScenario()) return;
    const playback = usePlaybackStore.getState();
    if (!playback.isPlaying && playback.currentTime >= playback.duration - 1e-3) {
      playback.setCurrentTime(0);
    }
    playback.toggle();
  });
  map.set('playbackStepBack', () => step(-1));
  map.set('playbackStepForward', () => step(1));
  map.set('playbackStepBackFine', () => step(-0.1));
  map.set('playbackStepForwardFine', () => step(0.1));
  map.set('playbackToStart', () => {
    if (!hasScenario()) return;
    const playback = usePlaybackStore.getState();
    playback.pause();
    playback.setCurrentTime(0);
  });
  map.set('playbackToEnd', () => {
    if (!hasScenario()) return;
    const playback = usePlaybackStore.getState();
    playback.pause();
    playback.setCurrentTime(playback.duration);
  });
}

function registerSceneToolHandlers(map: Map<ActionId, () => void>) {
  const setTool = (tool: SceneTool) => () => {
    if (useUIStore.getState().appMode !== 'scene') return;
    useSceneToolStore.getState().setTool(tool);
  };
  map.set('sceneTool:select', setTool('select'));
  map.set('sceneTool:placeVehicle', setTool('placeVehicle'));
  map.set('sceneTool:placePedestrian', setTool('placePedestrian'));
  map.set('sceneTool:placeBicycle', setTool('placeBicycle'));
  map.set('sceneTool:placeStatic', setTool('placeStatic'));
  map.set('sceneTool:placeTrafficLight', setTool('placeTrafficLight'));
  map.set('sceneTool:drawTrajectory', setTool('drawTrajectory'));
  map.set('sceneTool:setEgoStart', setTool('setEgoStart'));
  map.set('sceneTool:setEgoEnd', setTool('setEgoEnd'));
  map.set('sceneTool:addWaypoint', setTool('addWaypoint'));
}

function registerToolHandlers(map: Map<ActionId, () => void>, options: ActionDispatcherOptions) {
  for (const action of getActionDefs()) {
    if (!action.drawTool) continue;
    const tool = action.drawTool;
    map.set(action.id, () => {
      const activeElement = options.actorRef.getSnapshot().context.activeElement ?? undefined;
      options.actorRef.send({ type: 'SELECT_TOOL', tool, element: activeElement });
    });
  }
}

export function buildActionHandlers(options: ActionDispatcherOptions): Map<ActionId, () => void> {
  const map = new Map<ActionId, () => void>();
  registerFileHandlers(map, options);
  registerHistoryHandlers(map, options);
  registerClipboardHandlers(map, options);
  registerViewHandlers(map, options);
  registerHelpHandlers(map, options);
  registerModeHandlers(map, options);
  registerPlaybackHandlers(map);
  registerSceneToolHandlers(map);
  registerToolHandlers(map, options);
  return map;
}

function useActionHandlers(options: ActionDispatcherOptions): Map<ActionId, () => void> {
  const {
    actorRef,
    onOpenAbout,
    onOpenCommandPalette,
    onOpenSettings,
    onResetLayout,
    onToggleWorkspaceView,
    onShowWorkspaceView,
  } = options;
  return useMemo(
    () =>
      buildActionHandlers({
        actorRef,
        onOpenAbout,
        onOpenCommandPalette,
        onOpenSettings,
        onResetLayout,
        onToggleWorkspaceView,
        onShowWorkspaceView,
      }),
    [
      actorRef,
      onOpenAbout,
      onOpenCommandPalette,
      onOpenSettings,
      onResetLayout,
      onToggleWorkspaceView,
      onShowWorkspaceView,
    ],
  );
}

export function installKeyboardShortcuts(
  execute: (actionId: ActionId) => void,
  target: Pick<Window, 'addEventListener' | 'removeEventListener'> = window,
  getMode: () => WorkspaceMode = () => useUIStore.getState().appMode,
): () => void {
  const handler = (e: KeyboardEvent) => {
    if (e.defaultPrevented) return;
    const inInput = isTextEditingTarget(e.target);
    const target = e.target as {
      tagName?: string;
      closest?: (selector: string) => unknown;
    } | null;
    const tag = (target?.tagName ?? '').toUpperCase();
    const onControl =
      tag === 'BUTTON' ||
      tag === 'SELECT' ||
      tag === 'A' ||
      tag === 'SUMMARY' ||
      (typeof target?.closest === 'function' && Boolean(target.closest('[role="button"]')));

    for (const action of getKeyBindingActionsForMode(getMode())) {
      if (!action.keybinding) continue;
      if (inInput && !action.keybinding.global) continue;
      // Space on a focused control activates that control instead of playback.
      if (onControl && action.keybinding.key === ' ' && !action.keybinding.global) continue;
      if (!matchesKeybinding(e, action.keybinding)) continue;
      e.preventDefault();
      execute(action.id);
      return;
    }
  };

  target.addEventListener('keydown', handler as EventListener);
  return () => target.removeEventListener('keydown', handler as EventListener);
}

function useKeyboardShortcuts(execute: (actionId: ActionId) => void) {
  useEffect(() => installKeyboardShortcuts(execute), [execute]);
}

export function installClipboardEvents(
  execute: (actionId: ActionId) => void,
  actorRef: ActorRefFrom<typeof editorMachine>,
  target: Pick<Window, 'addEventListener' | 'removeEventListener'> = window,
): () => void {
  const handleCopy = (e: ClipboardEvent) => {
    if (isTextEditingTarget(e.target)) return;
    if (!getSelectedClipboardEntity(actorRef)) return;
    e.preventDefault();
    execute('copySelection');
  };

  const handlePaste = (e: ClipboardEvent) => {
    if (isTextEditingTarget(e.target)) return;
    if (!hasSelectionClipboard()) return;
    e.preventDefault();
    execute('pasteSelection');
  };

  target.addEventListener('copy', handleCopy as EventListener);
  target.addEventListener('paste', handlePaste as EventListener);
  return () => {
    target.removeEventListener('copy', handleCopy as EventListener);
    target.removeEventListener('paste', handlePaste as EventListener);
  };
}

function useClipboardEvents(
  execute: (actionId: ActionId) => void,
  actorRef: ActorRefFrom<typeof editorMachine>,
) {
  useEffect(() => installClipboardEvents(execute, actorRef), [actorRef, execute]);
}

export function installNativeMenuActions(execute: (actionId: ActionId) => void): () => void {
  return appBridge.onNativeMenuAction((actionId) => execute(actionId as ActionId));
}

function useNativeMenuActions(execute: (actionId: ActionId) => void) {
  useEffect(() => installNativeMenuActions(execute), [execute]);
}

function useActionToggleState(
  getWorkspaceViewState?: (actionId: WorkspaceViewActionId) => boolean,
) {
  const gridEnabled = useUIStore((s) => s.gridEnabled);
  const snapEnabled = useUIStore((s) => s.snapEnabled);
  const connectModeActive = useUIStore((s) => s.connectMode.active);
  const boundaryBrushActive = useUIStore((s) => s.boundaryBrush.active);
  const mapElementToolActive = !connectModeActive && !boundaryBrushActive;

  return useCallback(
    (actionId: ActionId): boolean => {
      switch (actionId) {
        case 'toggleGrid':
          return gridEnabled;
        case 'toggleSnap':
          return snapEnabled;
        case 'connectLanes':
          return connectModeActive;
        case 'boundaryBrush':
          return boundaryBrushActive;
        case 'defaultMode':
          return mapElementToolActive;
        default:
          if (isWorkspaceViewActionId(actionId)) {
            return getWorkspaceViewState?.(actionId) ?? false;
          }
          return false;
      }
    },
    [
      gridEnabled,
      snapEnabled,
      connectModeActive,
      boundaryBrushActive,
      mapElementToolActive,
      getWorkspaceViewState,
    ],
  );
}

function executeActionWithHandlers(handlers: Map<ActionId, () => void>, actionId: ActionId) {
  if (actionRequiresEdit(actionId)) {
    if (!assertEditable(actionId)) return;
    const appMode = useUIStore.getState().appMode;
    const sceneAllowedAction =
      actionId === 'undo' ||
      actionId === 'redo' ||
      actionId === 'delete' ||
      actionId.startsWith('sceneTool:');
    if (appMode !== 'drawing' && !(appMode === 'scene' && sceneAllowedAction)) return;
  }
  const handler = handlers.get(actionId);
  if (handler) handler();
  else console.warn(`[ActionRegistry] No handler for action: ${actionId}`);
}

export function createActionExecutor(handlers: Map<ActionId, () => void>) {
  return (actionId: ActionId) => executeActionWithHandlers(handlers, actionId);
}

export function createToolSelector(actorRef: ActorRefFrom<typeof editorMachine>) {
  return (tool: DrawTool, element?: MapElementType) => selectToolWithActor(actorRef, tool, element);
}

function selectToolWithActor(
  actorRef: ActorRefFrom<typeof editorMachine>,
  tool: DrawTool,
  element?: MapElementType,
) {
  if (!assertEditable(`tool:${tool}`)) return;
  actorRef.send({ type: 'SELECT_TOOL', tool, element });
}

function useActionExecute(handlers: Map<ActionId, () => void>) {
  return useCallback(
    (actionId: ActionId) => executeActionWithHandlers(handlers, actionId),
    [handlers],
  );
}

function useToolSelector(actorRef: ActorRefFrom<typeof editorMachine>) {
  return useCallback(
    (tool: DrawTool, element?: MapElementType) => selectToolWithActor(actorRef, tool, element),
    [actorRef],
  );
}

export function useActionDispatcher(options: ActionDispatcherOptions): ActionDispatcher {
  const handlers = useActionHandlers(options);
  const execute = useActionExecute(handlers);
  const selectTool = useToolSelector(options.actorRef);
  const getToggleState = useActionToggleState(options.getWorkspaceViewState);
  useKeyboardShortcuts(execute);
  useClipboardEvents(execute, options.actorRef);
  useNativeMenuActions(execute);

  return {
    execute,
    selectTool,
    getToggleState,
    actions: getActionDefs(),
  };
}
