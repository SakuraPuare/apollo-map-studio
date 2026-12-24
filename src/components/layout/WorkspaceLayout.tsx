import { Suspense, useRef, useCallback, useEffect, useState } from 'react';
import { DockviewReact, type DockviewReadyEvent, type DockviewApi } from 'dockview-react';
import 'dockview-react/dist/styles/dockview.css';

import { MenuBar } from './MenuBar';
import { DesktopTitleBar } from './DesktopTitleBar';
import { StatusBar } from './StatusBar';
import { ToolStrip } from './ToolStrip';
import { ActivityBar, type ActivityTab } from './ActivityBar';
import { TaskProgressOverlay } from './TaskProgressOverlay';
import { FileDropOverlay } from './FileDropOverlay';
import { AboutDialog } from '@/components/dialogs/AboutDialog';
import { LicenseBanner } from '@/components/license/LicenseBanner';
import { ActivationDialog } from '@/components/license/ActivationDialog';
import { useLicenseSync } from '@/hooks/useLicense';
import { usePlaybackClock } from '@/hooks/usePlaybackClock';
import { useDesktopWindowState } from '@/hooks/useDesktopWindowState';
import { isDesktopRuntime } from '@/lib/app-bridge';
import { useMapStore } from '@/store/mapStore';
import { useUIStore, type AppMode } from '@/store/uiStore';
import { EditorProvider, useEditorActor } from '@/context/EditorContext';
import { SidebarProvider, useSidebar } from '@/context/SidebarContext';
import { useActionDispatcher } from '@/hooks/useActionDispatcher';
import { useMapImportDrop } from '@/hooks/useMapImportDrop';
import { t as translate, useTranslation } from '@/i18n';

import { useActorRef, useSelector } from '@xstate/react';
import { editorMachine } from '@/core/fsm/editorMachine';
import type { DrawTool } from '@/core/fsm/editorMachine';
import type { MapElementType } from '@/core/elements';
import {
  createDefaultLayout,
  clearSavedLayout,
  closeWorkspacePanel,
  isWorkspacePanelId,
  loadLayout,
  openWorkspacePanel,
  saveLayout,
  syncWorkspacePanelTitles,
  type WorkspacePanelId,
} from './WorkspaceLayout/dockviewLayout';
import {
  InspectorPanelContent,
  LazyCommandPalette,
  LazyProjPickerDialog,
  LazySettingsPanel,
  MapPanelContent,
  OverlayFallback,
  TimelinePanelContent,
  ToolboxPanelContent,
  makeSidebarPanel,
} from './WorkspaceLayout/lazyPanels';
import type { WorkspaceViewActionId } from '@/core/actions/registry';
import {
  getDefaultSidebarViewId,
  getSidebarViewDef,
  getWorkspaceViewByActionId,
  isSidebarViewAvailable,
} from '@/core/workspaceViews';

// ─── Inner Layout ─────────────────────────────────────────

function WorkspaceLayoutInner() {
  useLicenseSync();
  usePlaybackClock();
  const fileDropActive = useMapImportDrop();
  const windowState = useDesktopWindowState();
  const desktopRuntime = isDesktopRuntime();
  const actorRef = useEditorActor();
  const currentState = useSelector(actorRef, (s) => s.value as string);
  const activeElement = useSelector(actorRef, (s) => s.context.activeElement);
  const entityCount = useMapStore((s) => s.entities.size);
  const appMode = useUIStore((s) => s.appMode);
  const { t, locale } = useTranslation();

  const { activeTab, setActiveTab } = useSidebar();
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [openPanelIds, setOpenPanelIds] = useState<ReadonlySet<WorkspacePanelId>>(new Set());
  const apiRef = useRef<DockviewApi | null>(null);
  /** Mode of the currently mounted Dockview instance (differs from store during mode switch). */
  const dockviewModeRef = useRef<AppMode | null>(null);
  /** Pending view reveal requested while the target mode's Dockview is still mounting. */
  const pendingShowViewRef = useRef<WorkspaceViewActionId | null>(null);

  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const openAbout = useCallback(() => setAboutOpen(true), []);
  const components = useDockviewComponents(openSettings);
  const refreshOpenPanels = useCallback((api: DockviewApi) => {
    setOpenPanelIds(
      new Set(
        api.panels.reduce<string[]>((acc, panel) => {
          if (isWorkspacePanelId(panel.id)) acc.push(panel.id);
          return acc;
        }, []),
      ),
    );
  }, []);

  // Reset layout handler (needs apiRef + current mode)
  const handleResetLayout = useCallback(() => {
    if (apiRef.current) {
      clearSavedLayout(appMode);
      apiRef.current.clear();
      createDefaultLayout(apiRef.current, appMode);
      refreshOpenPanels(apiRef.current);
    }
  }, [appMode, refreshOpenPanels]);

  const handleWorkspaceViewToggle = useWorkspaceViewToggle({
    apiRef,
    activeTab,
    appMode,
    setActiveTab,
    refreshOpenPanels,
  });

  const applyShowWorkspaceView = useCallback(
    (api: DockviewApi, actionId: WorkspaceViewActionId, mode: AppMode) => {
      const view = getWorkspaceViewByActionId(actionId, mode);
      if (!view) return;
      if (view.kind === 'sidebar') {
        setActiveTab(view.sidebarViewId);
        openWorkspacePanel(api, 'sidebar', { mode, title: translate(view.labelKey) });
      } else {
        openWorkspacePanel(api, view.panelId, { mode });
      }
      refreshOpenPanels(api);
    },
    [refreshOpenPanels, setActiveTab],
  );

  const handleShowWorkspaceView = useCallback(
    (actionId: WorkspaceViewActionId) => {
      pendingShowViewRef.current = actionId;
      const mode = useUIStore.getState().appMode;
      const api = apiRef.current;
      if (!api || dockviewModeRef.current !== mode) return;
      const pending = pendingShowViewRef.current;
      pendingShowViewRef.current = null;
      if (pending) applyShowWorkspaceView(api, pending, mode);
    },
    [applyShowWorkspaceView],
  );

  const handleDockviewLayoutReady = useCallback(
    (api: DockviewApi) => {
      dockviewModeRef.current = appMode;
      const pending = pendingShowViewRef.current;
      if (!pending) return;
      pendingShowViewRef.current = null;
      applyShowWorkspaceView(api, pending, appMode);
    },
    [appMode, applyShowWorkspaceView],
  );

  const getWorkspaceViewState = useCallback(
    (actionId: WorkspaceViewActionId) => {
      const view = getWorkspaceViewByActionId(actionId, appMode);
      if (!view) return false;
      if (view.kind === 'sidebar') {
        return openPanelIds.has('sidebar') && activeTab === view.sidebarViewId;
      }
      return openPanelIds.has(view.panelId);
    },
    [activeTab, appMode, openPanelIds],
  );

  // Action dispatcher — single source of all action handling + keyboard shortcuts
  const { execute, selectTool, getToggleState } = useActionDispatcher({
    actorRef,
    onOpenCommandPalette: () => setCommandPaletteOpen((open) => !open),
    onOpenSettings: () => setSettingsOpen(true),
    onOpenAbout: openAbout,
    onResetLayout: handleResetLayout,
    onToggleWorkspaceView: handleWorkspaceViewToggle,
    onShowWorkspaceView: handleShowWorkspaceView,
    getWorkspaceViewState,
  });

  useEffect(() => {
    const api = apiRef.current;
    if (api) syncWorkspacePanelTitles(api, activeTab);
  }, [locale, activeTab, appMode]);

  useEffect(() => {
    if (isSidebarViewAvailable(activeTab, appMode)) return;
    setActiveTab(getDefaultSidebarViewId(appMode));
  }, [activeTab, appMode, setActiveTab]);

  const onReady = useDockviewReady(
    apiRef,
    appMode,
    activeTab,
    refreshOpenPanels,
    handleDockviewLayoutReady,
  );

  return (
    <div
      className="h-screen w-screen flex flex-col bg-zinc-950 text-zinc-100"
      data-testid="workspace-layout"
      aria-label={t('layout.workspace.ariaLabel')}
    >
      <DesktopTitleBar windowState={windowState} />
      <WorkspaceToolbar
        desktopRuntime={desktopRuntime}
        execute={execute}
        getToggleState={getToggleState}
        currentTool={currentState}
        currentElement={activeElement as MapElementType | null}
        onSelectTool={selectTool}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
      />
      <WorkspaceMainContent
        appMode={appMode}
        activeTab={activeTab}
        components={components}
        onReady={onReady}
        onTabChange={handleActivityTabChange}
      />
      <StatusBar mode={currentState} entityCount={entityCount} />
      <WorkspaceOverlays
        commandPaletteOpen={commandPaletteOpen}
        settingsOpen={settingsOpen}
        aboutOpen={aboutOpen}
        execute={execute}
        getToggleState={getToggleState}
        onCommandPaletteOpenChange={setCommandPaletteOpen}
        onSettingsClose={() => setSettingsOpen(false)}
        onAboutClose={() => setAboutOpen(false)}
      />
      <FileDropOverlay active={fileDropActive} />
    </div>
  );

  function handleActivityTabChange(tab: ActivityTab) {
    const sidebarView = getSidebarViewDef(tab);
    if (!isSidebarViewAvailable(tab, appMode)) return;
    if (sidebarView?.kind === 'modal') {
      if (tab === 'settings') setSettingsOpen(true);
      setActiveTab(getDefaultSidebarViewId(appMode));
      return;
    }
    if (sidebarView?.kind === 'panel') {
      const api = apiRef.current;
      if (api) {
        openWorkspacePanel(api, 'sidebar', { mode: appMode, title: t(sidebarView.labelKey) });
        refreshOpenPanels(api);
      }
    }
    setActiveTab(tab);
  }
}

function useWorkspaceViewToggle({
  apiRef,
  activeTab,
  appMode,
  setActiveTab,
  refreshOpenPanels,
}: {
  apiRef: React.RefObject<DockviewApi | null>;
  activeTab: ActivityTab;
  appMode: AppMode;
  setActiveTab: (tab: ActivityTab) => void;
  refreshOpenPanels: (api: DockviewApi) => void;
}) {
  return useCallback(
    (actionId: WorkspaceViewActionId) => {
      const api = apiRef.current;
      if (!api) return;

      const view = getWorkspaceViewByActionId(actionId, appMode);
      if (!view) return;

      if (view.kind === 'sidebar') {
        const tab = view.sidebarViewId;
        const shouldClose = api.getPanel('sidebar') && activeTab === tab;
        if (shouldClose) {
          closeWorkspacePanel(api, 'sidebar');
        } else {
          setActiveTab(tab);
          openWorkspacePanel(api, 'sidebar', {
            mode: appMode,
            title: translate(view.labelKey),
          });
        }
        refreshOpenPanels(api);
        return;
      }

      if (api.getPanel(view.panelId)) closeWorkspacePanel(api, view.panelId);
      else openWorkspacePanel(api, view.panelId, { mode: appMode });
      refreshOpenPanels(api);
    },
    [activeTab, apiRef, appMode, refreshOpenPanels, setActiveTab],
  );
}

interface WorkspaceToolbarProps {
  desktopRuntime: boolean;
  execute: ReturnType<typeof useActionDispatcher>['execute'];
  getToggleState: ReturnType<typeof useActionDispatcher>['getToggleState'];
  currentTool: string;
  currentElement: MapElementType | null;
  onSelectTool: (tool: DrawTool, element?: MapElementType) => void;
  onOpenCommandPalette: () => void;
}

function WorkspaceToolbar({
  desktopRuntime,
  execute,
  getToggleState,
  currentTool,
  currentElement,
  onSelectTool,
  onOpenCommandPalette,
}: WorkspaceToolbarProps) {
  return (
    <>
      <MenuBar onExecute={execute} getToggleState={getToggleState} showBrand={!desktopRuntime} />
      <LicenseBanner />
      <ToolStrip
        currentTool={currentTool}
        currentElement={currentElement}
        onSelectTool={onSelectTool}
        onOpenCommandPalette={onOpenCommandPalette}
        onExecuteAction={execute}
        getToggleState={getToggleState}
      />
    </>
  );
}

interface WorkspaceMainContentProps {
  appMode: AppMode;
  activeTab: ActivityTab;
  components: ReturnType<typeof useDockviewComponents>;
  onReady: (event: DockviewReadyEvent) => void;
  onTabChange: (tab: ActivityTab) => void;
}

function WorkspaceMainContent({
  appMode,
  activeTab,
  components,
  onReady,
  onTabChange,
}: WorkspaceMainContentProps) {
  const { t } = useTranslation();
  return (
    <div className="flex-1 flex overflow-hidden" data-testid="workspace-main">
      <ActivityBar activeTab={activeTab} appMode={appMode} onTabChange={onTabChange} />
      <div
        className="flex-1"
        data-testid="workspace-dockview"
        aria-label={t('layout.workspace.panelsAria')}
      >
        <DockviewReact
          key={appMode}
          components={components}
          onReady={onReady}
          className="dockview-theme-dark"
        />
      </div>
    </div>
  );
}

function useDockviewComponents(openSettings: () => void) {
  return useRef({
    map: MapPanelContent,
    sidebar: makeSidebarPanel(openSettings),
    inspector: InspectorPanelContent,
    timeline: TimelinePanelContent,
    toolbox: ToolboxPanelContent,
  }).current;
}

function useDockviewReady(
  apiRef: React.RefObject<DockviewApi | null>,
  appMode: AppMode,
  activeTab: ActivityTab,
  refreshOpenPanels: (api: DockviewApi) => void,
  onLayoutReady?: (api: DockviewApi) => void,
) {
  return useCallback(
    (event: DockviewReadyEvent) => {
      apiRef.current = event.api;
      if (!loadLayout(event.api, appMode)) createDefaultLayout(event.api, appMode);
      syncWorkspacePanelTitles(event.api, activeTab);
      refreshOpenPanels(event.api);
      onLayoutReady?.(event.api);
      event.api.onDidLayoutChange(() => {
        saveLayout(event.api, appMode);
        refreshOpenPanels(event.api);
      });
    },
    [apiRef, appMode, activeTab, refreshOpenPanels, onLayoutReady],
  );
}

interface WorkspaceOverlaysProps {
  commandPaletteOpen: boolean;
  settingsOpen: boolean;
  aboutOpen: boolean;
  execute: ReturnType<typeof useActionDispatcher>['execute'];
  getToggleState: ReturnType<typeof useActionDispatcher>['getToggleState'];
  onCommandPaletteOpenChange: React.Dispatch<React.SetStateAction<boolean>>;
  onSettingsClose: () => void;
  onAboutClose: () => void;
}

function WorkspaceOverlays({
  commandPaletteOpen,
  settingsOpen,
  aboutOpen,
  execute,
  getToggleState,
  onCommandPaletteOpenChange,
  onSettingsClose,
  onAboutClose,
}: WorkspaceOverlaysProps) {
  const { t } = useTranslation();
  return (
    <>
      {commandPaletteOpen && (
        <Suspense fallback={<OverlayFallback label={t('workspace.loading.commandPalette')} />}>
          <LazyCommandPalette
            open={commandPaletteOpen}
            onOpenChange={onCommandPaletteOpenChange}
            onExecute={execute}
            getToggleState={getToggleState}
          />
        </Suspense>
      )}
      {settingsOpen && (
        <Suspense fallback={<OverlayFallback label={t('workspace.loading.settings')} />}>
          <LazySettingsPanel open={settingsOpen} onClose={onSettingsClose} />
        </Suspense>
      )}
      <AboutDialog open={aboutOpen} onClose={onAboutClose} />
      <Suspense fallback={null}>
        <LazyProjPickerDialog />
      </Suspense>
      <TaskProgressOverlay />
      <ActivationDialog />
    </>
  );
}

// ─── Main Component ───────────────────────────────────────

export function WorkspaceLayout() {
  const actorRef = useActorRef(editorMachine);
  return (
    <EditorProvider actorRef={actorRef}>
      <SidebarProvider>
        <WorkspaceLayoutInner />
      </SidebarProvider>
    </EditorProvider>
  );
}
