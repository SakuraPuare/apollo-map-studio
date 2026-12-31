/* eslint-disable react-you-might-not-need-an-effect/no-event-handler, react-you-might-not-need-an-effect/no-derived-state, react-you-might-not-need-an-effect/no-chain-state-updates, react-you-might-not-need-an-effect/no-pass-live-state-to-parent, react-you-might-not-need-an-effect/no-pass-data-to-parent -- Embedded editor bootstraps the scenario from async base_map decode + props and reports dirty state to the host. */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useActorRef } from '@xstate/react';
import {
  FaCode,
  FaFloppyDisk,
  FaListCheck,
  FaListUl,
  FaRotateLeft,
  FaRotateRight,
} from 'react-icons/fa6';
import { clsx } from 'clsx';

import { EditorProvider } from '@/stores/context/EditorContext';
import { editorMachine } from '@/core/fsm/editorMachine';
import { MapCanvas } from '@/features/map/components/MapCanvas';
import { ScenarioBrowser } from '@/features/scenario/components/ScenarioBrowser';
import { TimelinePanel } from '@/features/scenario/components/TimelinePanel';
import { usePlaybackClock } from '@/features/scenario/hooks/usePlaybackClock';
import { getLocale, setLocale, type Locale } from '@/i18n';
import { readScenarioTrafficFlow } from '@/io/scenario/trafficFlow';
import { useScenarioStore, type ScenarioSession } from '@/stores/scenarioStore';
import { useSceneToolStore, type SceneTool } from '@/stores/sceneToolStore';
import { useApolloMapStore } from '@/stores/apolloMapStore';
import { useUIStore, type AppMode } from '@/stores/uiStore';
import { usePlaybackStore } from '@/stores/playbackStore';
import { applyDecodedMap, decodeMap, resetEditorStores } from './mapBootstrap';
import {
  buildScenarioSavePayload,
  createBlankScenarioDoc,
  createScenarioDocForProps,
  scenarioDocFingerprint,
  scenarioSessionFilename,
} from './model';
import { editorStrings, normalizeEditorLocale, type EditorLocale } from './strings';
import { InspectorPanel } from './components/InspectorPanel';
import { RawJsonPanel } from './components/RawJsonPanel';
import { SceneToolbar } from './components/SceneToolbar';
import { SchemaPanel } from './components/SchemaPanel';
import type { ScenarioEditorProps } from './public-api';
import './style.css';

type RightTab = 'inspector' | 'schema' | 'json';
type MapLoadState = 'loading' | 'ready' | 'error';

function createSessionKey(): string {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') return cryptoApi.randomUUID();
  return `scenario_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

const KEY_TO_TOOL: Record<string, SceneTool> = {
  v: 'select',
  '1': 'placeVehicle',
  '2': 'placePedestrian',
  '3': 'placeBicycle',
  '4': 'placeStatic',
  '5': 'placeTrafficLight',
  t: 'drawTrajectory',
  s: 'setEgoStart',
  e: 'setEgoEnd',
  w: 'addWaypoint',
};

const BUTTON_GHOST_CLASS =
  'inline-flex h-7 items-center justify-center gap-1 rounded border border-ams-border-strong px-2 text-[11px] text-ams-text-primary hover:bg-ams-surface-active disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ams-accent/60';
/* Editor root shell. Lives on the root element as utilities; the package's CSS scoping plugin
   scopes class selectors to the root element itself as well as its descendants. */
const EDITOR_SHELL_CLASS =
  'relative isolate box-border flex h-full min-h-[560px] w-full min-w-0 select-none bg-ams-bg-base font-ams-editor text-ams-editor text-ams-text-primary scheme-dark';
/* Re-enable text selection only for actual edit/copy surfaces inside the editor shell. */
const SELECTABLE_TEXT_CLASS = [
  '[&_input]:select-text',
  '[&_textarea]:select-text',
  "[&_[contenteditable='']]:select-text",
  "[&_[contenteditable='true']]:select-text",
  "[&_[contenteditable='plaintext-only']]:select-text",
  "[&_[role='textbox']]:select-text",
  '[&_.select-text]:select-text',
  "[&_[data-selectable='text']]:select-text",
].join(' ');
/* Shared scrollbar hook used by components rendered inside the editor (e.g. InspectorPanel and
   src/features/scenario/components/TimelinePanel.tsx). */
const SCROLLBAR_HOOK_CLASS = [
  '[&_.ams-scrollbar]:[scrollbar-color:rgba(113,113,122,0.45)_transparent]',
  '[&_.ams-scrollbar]:[scrollbar-width:thin]',
  '[&_.ams-scrollbar::-webkit-scrollbar]:h-[8px]',
  '[&_.ams-scrollbar::-webkit-scrollbar]:w-[8px]',
  '[&_.ams-scrollbar::-webkit-scrollbar-track]:bg-transparent',
  '[&_.ams-scrollbar::-webkit-scrollbar-thumb]:rounded-[999px]',
  '[&_.ams-scrollbar::-webkit-scrollbar-thumb]:border-2',
  '[&_.ams-scrollbar::-webkit-scrollbar-thumb]:border-solid',
  '[&_.ams-scrollbar::-webkit-scrollbar-thumb]:border-transparent',
  '[&_.ams-scrollbar::-webkit-scrollbar-thumb]:bg-clip-padding',
  '[&_.ams-scrollbar::-webkit-scrollbar-thumb]:bg-[rgba(113,113,122,0.35)]',
  '[&_.ams-scrollbar::-webkit-scrollbar-thumb:hover]:bg-[rgba(161,161,170,0.55)]',
  '[&_.ams-scrollbar::-webkit-scrollbar-corner]:bg-transparent',
].join(' ');
const TAB_BUTTON_CLASS =
  'inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ams-accent/60';

function useScenarioHistory(readOnly: boolean) {
  const subscribe = useCallback(
    (listener: () => void) => useScenarioStore.temporal.subscribe(listener),
    [],
  );
  const getSnapshot = useCallback(() => {
    const temporal = useScenarioStore.temporal.getState();
    return `${temporal.pastStates.length}:${temporal.futureStates.length}`;
  }, []);
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const [pastCount, futureCount] = snapshot.split(':').map(Number);
  const undo = useCallback(() => {
    if (readOnly) return;
    useScenarioStore.temporal.getState().undo();
  }, [readOnly]);
  const redo = useCallback(() => {
    if (readOnly) return;
    useScenarioStore.temporal.getState().redo();
  }, [readOnly]);
  return {
    canUndo: !readOnly && (pastCount ?? 0) > 0,
    canRedo: !readOnly && (futureCount ?? 0) > 0,
    undo,
    redo,
  };
}

export function ScenarioEditor({
  map,
  scenario = null,
  defaultFormat,
  readOnly = false,
  locale,
  onSave,
  onDirtyChange,
  className,
  headerExtra,
}: ScenarioEditorProps): React.JSX.Element {
  const activeLocale: EditorLocale = normalizeEditorLocale(locale, getLocale());
  const strings = editorStrings(activeLocale);

  const actorRef = useActorRef(editorMachine);
  usePlaybackClock();
  const history = useScenarioHistory(readOnly);

  // ─── Locale sync for the embedded map-studio components ───
  const previousLocaleRef = useRef<Locale | null>(null);
  useEffect(() => {
    if (previousLocaleRef.current === null) previousLocaleRef.current = getLocale();
  }, []);
  useEffect(() => {
    setLocale(activeLocale === 'zh' ? 'zh-CN' : 'en');
    return () => {
      const previous = previousLocaleRef.current;
      if (previous) setLocale(previous);
    };
  }, [activeLocale]);

  // ─── Lifecycle: appMode is forced to scene; unmount resets owned stores ───
  const activeRef = useRef(false);
  const resettingRef = useRef(false);
  const generationRef = useRef(0);
  const mapReadyRef = useRef(false);
  const previousAppModeRef = useRef<AppMode | null>(null);
  useEffect(() => {
    activeRef.current = true;
    const ui = useUIStore.getState();
    previousAppModeRef.current = ui.appMode;
    ui.setAppMode('scene');
    const unsubscribe = useUIStore.subscribe((state) => {
      if (state.appMode === 'scene') return;
      queueMicrotask(() => {
        if (activeRef.current && useUIStore.getState().appMode !== 'scene') {
          useUIStore.getState().setAppMode('scene');
        }
      });
    });
    return () => {
      activeRef.current = false;
      unsubscribe();
      generationRef.current += 1;
      mapReadyRef.current = false;
      const previous = previousAppModeRef.current;
      if (previous && useUIStore.getState().appMode !== previous) {
        useUIStore.getState().setAppMode(previous);
      }
      resettingRef.current = true;
      resetEditorStores();
      resettingRef.current = false;
    };
  }, []);

  // ─── Editor state + map bootstrap (base_map bytes -> read-only map background) ───
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [savedBaseline, setSavedBaseline] = useState<{
    name: string;
    description: string;
  } | null>(null);
  const [scenarioLoadError, setScenarioLoadError] = useState<string | null>(null);
  const initializedKeyRef = useRef<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const savingRef = useRef(false);
  const [mapState, setMapState] = useState<MapLoadState>('loading');
  const [mapError, setMapError] = useState<string | null>(null);
  const [mapProgress, setMapProgress] = useState(0);
  const [reloadNonce, setReloadNonce] = useState(0);
  const mapByteLength =
    map.baseMap instanceof Uint8Array ? map.baseMap.byteLength : map.baseMap.byteLength;
  const mapKey = useMemo(
    () => `${map.id}|${map.format}|${map.name}|${mapByteLength}`,
    [map.id, map.format, map.name, mapByteLength],
  );

  useEffect(() => {
    const generation = (generationRef.current += 1);
    let cancelled = false;
    resettingRef.current = true;
    resetEditorStores();
    resettingRef.current = false;
    mapReadyRef.current = false;
    initializedKeyRef.current = null;
    setMapState('loading');
    setMapError(null);
    setMapProgress(0);
    setScenarioLoadError(null);
    setSaveError(null);
    setSaveMessage(null);
    setName('');
    setDescription('');
    setSavedBaseline(null);
    void (async () => {
      try {
        const decoded = await decodeMap(map, (progress) => {
          if (cancelled || generation !== generationRef.current) return;
          const next = progress.progress;
          if (typeof next === 'number' && Number.isFinite(next)) {
            setMapProgress(Math.min(Math.max(next, 0), 1));
          }
        });
        if (cancelled || generation !== generationRef.current) return;
        applyDecodedMap(decoded);
        mapReadyRef.current = true;
        setMapProgress(1);
        setMapState('ready');
      } catch (error) {
        if (cancelled || generation !== generationRef.current) return;
        mapReadyRef.current = false;
        setMapError(error instanceof Error ? error.message : String(error));
        setMapState('error');
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mapKey captures the base_map payload identity.
  }, [mapKey, reloadNonce]);

  // ─── Scenario initialization (after map projection is known) ───
  const scenarioSignature = useMemo(() => {
    if (!scenario) return `new|${defaultFormat ?? ''}`;
    let rawText: string;
    try {
      rawText = JSON.stringify(scenario.raw ?? null);
    } catch {
      rawText = String(scenario.raw);
    }
    return `${scenario.name}|${scenario.description ?? ''}|${scenario.format ?? ''}|${rawText}`;
  }, [scenario, defaultFormat]);

  useEffect(() => {
    if (mapState !== 'ready') return;
    const key = `${mapKey}|${scenarioSignature}`;
    if (initializedKeyRef.current === key) return;
    initializedKeyRef.current = key;

    const projString = useApolloMapStore.getState().info?.projString ?? null;
    const result = createScenarioDocForProps({
      scenario,
      defaultFormat,
      context: { mapId: map.id, mapDir: map.mapDir },
    });
    const resolvedName = scenario
      ? scenario.name.trim() || strings.defaultName
      : strings.defaultName;
    const resolvedDescription = scenario?.description ?? '';
    const entry: ScenarioSession = {
      key: createSessionKey(),
      filename: scenario
        ? scenarioSessionFilename(scenario.name, result.format)
        : scenarioSessionFilename(null, result.format),
      doc: result.doc,
      sourceKind: 'json',
    };
    const store = useScenarioStore.getState();
    store.setProjString(projString);
    store.openScenario(entry);
    if (!scenario) {
      useScenarioStore.setState((state) => {
        if (state.current) state.current.dirty = true;
      });
    }
    useScenarioStore.temporal.getState().clear();
    usePlaybackStore.getState().reset(30);
    useSceneToolStore.getState().setTool('select');
    setName(resolvedName);
    setDescription(resolvedDescription);
    setSavedBaseline(
      scenario && !result.failed ? { name: resolvedName, description: resolvedDescription } : null,
    );
    setScenarioLoadError(result.failed ? strings.scenarioLoadFailed : null);
    setSaveError(null);
    setSaveMessage(null);
  }, [mapState, mapKey, scenarioSignature, scenario, defaultFormat, map.id, map.mapDir, strings]);

  const openBlankScenario = useCallback(
    (formatInput?: string | null, options?: { keepMeta?: boolean }) => {
      const format =
        formatInput === 'classic' || formatInput === 'openscenario'
          ? formatInput
          : defaultFormat === 'classic'
            ? 'classic'
            : 'openscenario';
      const doc = createBlankScenarioDoc(format, { mapId: map.id, mapDir: map.mapDir });
      const store = useScenarioStore.getState();
      store.setProjString(useApolloMapStore.getState().info?.projString ?? store.projString);
      const entry: ScenarioSession = {
        key: createSessionKey(),
        filename: scenarioSessionFilename(null, format),
        doc,
        sourceKind: 'json',
      };
      store.openScenario(entry);
      useScenarioStore.setState((state) => {
        if (state.current) state.current.dirty = true;
      });
      useScenarioStore.temporal.getState().clear();
      usePlaybackStore.getState().reset(30);
      useSceneToolStore.getState().setTool('select');
      if (!options?.keepMeta) {
        setName(strings.defaultName);
        setDescription('');
      }
      setSavedBaseline(null);
      setScenarioLoadError(null);
      setSaveError(null);
      setSaveMessage(null);
    },
    [map.id, map.mapDir, defaultFormat, strings],
  );

  // Keep a scenario alive when the browser's close button clears the session.
  useEffect(() => {
    if (mapState !== 'ready') return undefined;
    return useScenarioStore.subscribe((state, prev) => {
      if (state.current !== null || prev.current === null) return;
      if (!activeRef.current || resettingRef.current) return;
      queueMicrotask(() => {
        if (!activeRef.current || resettingRef.current) return;
        if (useScenarioStore.getState().current !== null) return;
        openBlankScenario();
      });
    });
  }, [mapState, openBlankScenario]);

  // ─── Derived editor state ───
  const storeDirty = useScenarioStore((s) => s.current?.dirty === true);
  const hasCurrent = useScenarioStore((s) => s.current !== null);
  const view3D = useSceneToolStore((s) => s.view3D);
  const trafficFlow = useScenarioStore((s) => readScenarioTrafficFlow(s.current?.doc.raw));
  const docFormat = useScenarioStore((s) => s.current?.doc.format ?? null);
  const formatValue = docFormat ?? 'openscenario';
  const canSwitchFormat = !readOnly && !scenario;
  const metaDirty =
    savedBaseline === null
      ? true
      : name.trim() !== savedBaseline.name || description.trim() !== savedBaseline.description;
  const dirty = !readOnly && mapState === 'ready' && hasCurrent && (storeDirty || metaDirty);

  const lastDirtyRef = useRef<boolean | undefined>(undefined);
  useEffect(() => {
    if (lastDirtyRef.current === dirty) return;
    lastDirtyRef.current = dirty;
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  const [rightTab, setRightTab] = useState<RightTab>('inspector');

  const canSave = Boolean(
    !readOnly && !saving && onSave && name.trim().length > 0 && mapState === 'ready' && hasCurrent,
  );

  const handleSave = useCallback(async () => {
    if (readOnly || savingRef.current || !onSave) return;
    const trimmedName = name.trim();
    if (!trimmedName) return;
    const entry = useScenarioStore.getState().current;
    if (!entry) return;
    const nameAtSave = name;
    const descriptionAtSave = description;
    const payload = buildScenarioSavePayload({ name: trimmedName, description, doc: entry.doc });
    const savedFingerprint = JSON.stringify(payload.raw);
    savingRef.current = true;
    setSaving(true);
    setSaveError(null);
    setSaveMessage(null);
    try {
      await onSave(payload);
      const latest = useScenarioStore.getState().current;
      if (
        latest &&
        latest.key === entry.key &&
        scenarioDocFingerprint(latest.doc) === savedFingerprint
      ) {
        useScenarioStore.getState().markCurrentSaved();
      }
      setSavedBaseline({ name: payload.name, description: payload.description ?? '' });
      setName((current) => (current === nameAtSave ? payload.name : current));
      setDescription((current) =>
        current === descriptionAtSave ? (payload.description ?? '') : current,
      );
      setSaveMessage(strings.saved);
    } catch (error) {
      setSaveError(
        `${strings.saveFailed}: ${error instanceof Error ? error.message : String(error)}`,
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }, [readOnly, onSave, name, description, strings]);

  const handleFormatChange = (nextFormat: string) => {
    if (readOnly || !canSwitchFormat || nextFormat === formatValue) return;
    if (
      dirty &&
      typeof window !== 'undefined' &&
      typeof window.confirm === 'function' &&
      !window.confirm(strings.confirmFormatChange)
    ) {
      return;
    }
    openBlankScenario(nextFormat, { keepMeta: true });
  };

  // ─── Keyboard shortcuts (scene tools, undo/redo, delete, save) ───
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName?.toLowerCase() ?? '';
      const editable =
        tagName === 'input' ||
        tagName === 'textarea' ||
        tagName === 'select' ||
        target?.isContentEditable === true ||
        target?.getAttribute('role') === 'textbox';
      const key = event.key.toLowerCase();
      const mod = event.metaKey || event.ctrlKey;
      if (mod && !event.altKey) {
        if (key === 's') {
          if (!canSave) return;
          event.preventDefault();
          void handleSave();
          return;
        }
        if (key === 'z' && !editable) {
          event.preventDefault();
          if (event.shiftKey) history.redo();
          else history.undo();
          return;
        }
        if (key === 'y' && !editable) {
          event.preventDefault();
          history.redo();
          return;
        }
        return;
      }
      if (editable || event.altKey || !mapReadyRef.current) return;
      if (event.key === 'Escape') {
        useSceneToolStore.getState().clearDraft();
        useSceneToolStore.getState().setTool('select');
        useScenarioStore.getState().clearSelection();
        event.preventDefault();
        return;
      }
      if (readOnly) return;
      const tool = KEY_TO_TOOL[key];
      if (tool) {
        event.preventDefault();
        useSceneToolStore.getState().setTool(tool);
        return;
      }
      if (key === 'delete' || key === 'backspace') {
        const store = useScenarioStore.getState();
        if (store.selectedKind === 'obstacle' && store.selectedObstacleUid) {
          store.removeObstacle(store.selectedObstacleUid);
          event.preventDefault();
        } else if (store.selectedKind === 'trafficLight' && store.selectedTrafficLightUid) {
          store.removeTrafficLight(store.selectedTrafficLightUid);
          event.preventDefault();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canSave, handleSave, history, readOnly]);

  const activeError = saveError ?? scenarioLoadError ?? null;
  const formatLabel =
    formatValue === 'classic' ? strings.formatClassic : strings.formatOpenScenario;

  return (
    <EditorProvider actorRef={actorRef}>
      <div
        className={clsx(
          'apollo-scenario-editor',
          EDITOR_SHELL_CLASS,
          SELECTABLE_TEXT_CLASS,
          SCROLLBAR_HOOK_CLASS,
          className,
        )}
        data-testid="apollo-scenario-editor"
        data-readonly={readOnly ? 'true' : 'false'}
        data-dirty={dirty ? 'true' : 'false'}
        data-map-state={mapState}
        data-view-3d={view3D ? 'true' : 'false'}
        data-traffic-flow={trafficFlow ? 'true' : 'false'}
      >
        <div className="apollo-scenario-editor__surface flex h-full min-h-0 w-full flex-col bg-ams-bg-base text-ams-text-primary">
          <header className="flex shrink-0 flex-wrap items-center gap-2 border-b border-ams-border-strong bg-ams-bg-elevated/90 px-3 py-2">
            <div className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-ams-text-primary">
              <span aria-hidden className="size-2 rounded-full bg-ams-accent" />
              <span>{strings.title}</span>
            </div>

            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              <label className="flex min-w-[150px] flex-1 items-center">
                <span className="sr-only">{strings.nameLabel}</span>
                <input
                  type="text"
                  data-testid="apollo-scenario-name"
                  value={name}
                  disabled={readOnly}
                  onChange={(event) => setName(event.target.value)}
                  placeholder={strings.namePlaceholder}
                  aria-label={strings.nameLabel}
                  title={strings.nameLabel}
                  className="h-7 min-w-0 w-full rounded border border-ams-border-strong bg-ams-bg-base px-2 text-xs text-ams-text-primary placeholder:text-ams-text-disabled focus:border-ams-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                />
              </label>
              <label className="flex min-w-[150px] flex-1 items-center">
                <span className="sr-only">{strings.descriptionLabel}</span>
                <input
                  type="text"
                  data-testid="apollo-scenario-description"
                  value={description}
                  disabled={readOnly}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder={strings.descriptionPlaceholder}
                  aria-label={strings.descriptionLabel}
                  title={strings.descriptionLabel}
                  className="h-7 min-w-0 w-full rounded border border-ams-border-strong bg-ams-bg-base px-2 text-xs text-ams-text-primary placeholder:text-ams-text-disabled focus:border-ams-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                />
              </label>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              {canSwitchFormat ? (
                <label className="flex items-center gap-1 text-[10px] text-ams-text-muted">
                  <span>{strings.formatLabel}</span>
                  <select
                    data-testid="apollo-scenario-format"
                    value={formatValue}
                    disabled={!hasCurrent}
                    onChange={(event) => handleFormatChange(event.target.value)}
                    aria-label={strings.formatLabel}
                    className="h-7 rounded border border-ams-border-strong bg-ams-bg-base px-1.5 text-[11px] text-ams-text-primary focus:border-ams-accent focus:outline-none disabled:opacity-50"
                  >
                    <option value="openscenario">{strings.formatOpenScenario}</option>
                    <option value="classic">{strings.formatClassic}</option>
                  </select>
                </label>
              ) : (
                <span
                  data-testid="apollo-scenario-format"
                  data-format={formatValue}
                  className="rounded border border-ams-border-strong px-1.5 py-0.5 text-[10px] text-ams-text-secondary"
                >
                  {formatLabel}
                </span>
              )}

              {readOnly && (
                <span
                  data-testid="apollo-scenario-readonly-badge"
                  className="rounded bg-ams-warning/15 px-1.5 py-0.5 text-[10px] text-ams-warning"
                >
                  {strings.readOnly}
                </span>
              )}
              {dirty && (
                <span
                  data-testid="apollo-scenario-dirty"
                  className="inline-flex items-center gap-1 rounded bg-ams-warning/15 px-1.5 py-0.5 text-[10px] text-ams-warning"
                >
                  <span aria-hidden className="size-1.5 rounded-full bg-ams-warning" />
                  {strings.unsaved}
                </span>
              )}

              <button
                type="button"
                data-testid="apollo-scenario-undo"
                onClick={history.undo}
                disabled={!history.canUndo}
                title={strings.undo}
                aria-label={strings.undo}
                className={BUTTON_GHOST_CLASS}
              >
                <FaRotateLeft className="size-3" />
              </button>
              <button
                type="button"
                data-testid="apollo-scenario-redo"
                onClick={history.redo}
                disabled={!history.canRedo}
                title={strings.redo}
                aria-label={strings.redo}
                className={BUTTON_GHOST_CLASS}
              >
                <FaRotateRight className="size-3" />
              </button>

              <button
                type="button"
                data-testid="apollo-scenario-save"
                disabled={!canSave}
                onClick={() => void handleSave()}
                title={
                  onSave
                    ? canSave
                      ? strings.save
                      : strings.saveUnavailable
                    : strings.saveUnavailable
                }
                className="inline-flex h-7 items-center gap-1 rounded bg-ams-accent px-2.5 text-[11px] font-medium text-ams-accent-fg hover:bg-ams-accent-hover disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ams-accent"
              >
                <FaFloppyDisk className="size-3" />
                {saving ? strings.saving : strings.save}
              </button>

              {headerExtra && <span className="flex items-center gap-1.5">{headerExtra}</span>}
            </div>
          </header>

          {activeError && (
            <div
              role="alert"
              data-testid="apollo-scenario-error"
              className="shrink-0 border-b border-ams-danger/20 bg-ams-danger/10 px-3 py-1.5 text-[11px] text-ams-danger"
            >
              {activeError}
            </div>
          )}
          {saveMessage && !activeError && (
            <div
              role="status"
              aria-live="polite"
              data-testid="apollo-scenario-status"
              className="shrink-0 border-b border-ams-success/20 bg-ams-success/10 px-3 py-1.5 text-[11px] text-ams-success"
            >
              {saveMessage}
            </div>
          )}
          {readOnly && !activeError && (
            <div
              role="status"
              data-testid="apollo-scenario-readonly-notice"
              className="shrink-0 border-b border-ams-warning/20 bg-ams-warning/10 px-3 py-1.5 text-[11px] text-ams-warning"
            >
              {strings.readOnlyNotice}
            </div>
          )}

          <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
            <aside
              className="flex w-[280px] shrink-0 flex-col border-r border-ams-border-strong bg-ams-bg-base/60 sm:w-[320px]"
              aria-label={strings.sidebarAria}
              inert={readOnly}
            >
              <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
                <ScenarioBrowser />
              </div>
            </aside>

            <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
              <SceneToolbar strings={strings} readOnly={readOnly} />
              <div
                className="relative min-h-0 min-w-0 flex-1 overflow-hidden bg-ams-bg-base"
                data-testid="apollo-scenario-map-area"
                aria-label={strings.mapAria}
              >
                {mapState === 'loading' && (
                  <div
                    data-testid="apollo-scenario-loading"
                    className="flex h-full w-full flex-col items-center justify-center gap-2 text-xs text-ams-text-secondary"
                  >
                    <span>{strings.loadingMap}</span>
                    <span className="text-[10px] text-ams-text-disabled">
                      {Math.round(mapProgress * 100)}%
                    </span>
                  </div>
                )}
                {mapState === 'error' && (
                  <div
                    role="alert"
                    data-testid="apollo-scenario-map-error"
                    className="flex h-full w-full flex-col items-center justify-center gap-3 p-4 text-center text-xs text-ams-danger"
                  >
                    <span>
                      {strings.mapLoadFailed}: {mapError}
                    </span>
                    <button
                      type="button"
                      data-testid="apollo-scenario-retry"
                      onClick={() => setReloadNonce((value) => value + 1)}
                      className={BUTTON_GHOST_CLASS}
                    >
                      {strings.retry}
                    </button>
                  </div>
                )}
                {mapState === 'ready' && <MapCanvas actorRef={actorRef} />}
                {mapState === 'ready' && readOnly && (
                  <div
                    aria-hidden="true"
                    data-testid="apollo-scenario-readonly-overlay"
                    className="absolute inset-0 z-20 cursor-default"
                  />
                )}
              </div>
              <div
                className="h-44 shrink-0 border-t border-ams-border-strong bg-ams-bg-base"
                data-testid="apollo-scenario-timeline"
                aria-label="Timeline"
              >
                <TimelinePanel />
              </div>
            </main>

            <aside
              className="flex w-[300px] shrink-0 flex-col border-l border-ams-border-strong bg-ams-bg-base/60 sm:w-[340px]"
              aria-label={strings.inspectorTab}
              inert={readOnly}
            >
              <div
                className="flex shrink-0 items-center gap-0.5 border-b border-ams-border-strong px-2 py-1.5"
                role="tablist"
                aria-label={strings.inspectorTab}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === 'inspector'}
                  data-testid="apollo-scenario-tab-inspector"
                  onClick={() => setRightTab('inspector')}
                  className={clsx(
                    TAB_BUTTON_CLASS,
                    rightTab === 'inspector'
                      ? 'bg-ams-accent/20 text-ams-accent'
                      : 'text-ams-text-secondary hover:bg-ams-surface-hover',
                  )}
                >
                  <FaListCheck className="size-3" aria-hidden="true" />
                  {strings.inspectorTab}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === 'schema'}
                  data-testid="apollo-scenario-tab-schema"
                  onClick={() => setRightTab('schema')}
                  className={clsx(
                    TAB_BUTTON_CLASS,
                    rightTab === 'schema'
                      ? 'bg-ams-accent/20 text-ams-accent'
                      : 'text-ams-text-secondary hover:bg-ams-surface-hover',
                  )}
                >
                  <FaListUl className="size-3" aria-hidden="true" />
                  {strings.schemaTab}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === 'json'}
                  data-testid="apollo-scenario-tab-json"
                  onClick={() => setRightTab('json')}
                  className={clsx(
                    TAB_BUTTON_CLASS,
                    rightTab === 'json'
                      ? 'bg-ams-accent/20 text-ams-accent'
                      : 'text-ams-text-secondary hover:bg-ams-surface-hover',
                  )}
                >
                  <FaCode className="size-3" aria-hidden="true" />
                  {strings.jsonTab}
                </button>
              </div>
              <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
                {rightTab === 'inspector' && <InspectorPanel strings={strings} />}
                {rightTab === 'schema' && <SchemaPanel strings={strings} />}
                {rightTab === 'json' && <RawJsonPanel strings={strings} readOnly={readOnly} />}
              </div>
            </aside>
          </div>
        </div>
      </div>
    </EditorProvider>
  );
}
