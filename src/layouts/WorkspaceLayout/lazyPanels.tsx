import { Suspense, lazy, useMemo } from 'react';
import { useSelector } from '@xstate/react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useEditorActor } from '@/stores/context/EditorContext';
import { useMapStore } from '@/stores/mapStore';
import { useUIStore } from '@/stores/uiStore';
import { useScenarioStore } from '@/stores/scenarioStore';
import { getEntityLabel } from '@/core/entityRegistry';
import { useTranslation } from '@/i18n';

const LazyMapCanvas = lazy(async () => {
  const module = await import('@/features/map/components/MapCanvas');
  return { default: module.MapCanvas };
});

const LazySidebarPanel = lazy(async () => {
  const module = await import('../../features/editor/components/panels/SidebarPanel');
  return { default: module.SidebarPanelContent };
});

const LazyTimelinePanel = lazy(async () => {
  const module = await import('../../features/scenario/components/TimelinePanel');
  return { default: module.TimelinePanel };
});

const LazyToolboxPanel = lazy(async () => {
  const module = await import('../../features/editor/components/panels/ToolboxPanel');
  return { default: module.ToolboxPanel };
});

export const LazyCommandPalette = lazy(async () => {
  const module = await import('../../features/editor/components/panels/CommandPalette');
  return { default: module.CommandPalette };
});

export const LazySettingsPanel = lazy(async () => {
  const module = await import('../../features/editor/components/panels/SettingsPanel');
  return { default: module.SettingsPanel };
});

export const LazyProjPickerDialog = lazy(async () => {
  const module = await import('@/features/editor/components/dialogs/ProjPickerDialog');
  return { default: module.ProjPickerDialog };
});

export const LazyNewScenarioDialog = lazy(async () => {
  const module = await import('@/features/editor/components/dialogs/NewScenarioDialog');
  return { default: module.NewScenarioDialog };
});

const LazyEntityForm = lazy(async () => {
  const module = await import('../../features/editor/components/panels/InspectorForms');
  return { default: module.EntityForm };
});

const LazyMultiEntityForm = lazy(async () => {
  const module =
    await import('../../features/editor/components/panels/InspectorForms/MultiEntityForm');
  return { default: module.MultiEntityForm };
});

const LazyScenarioObstacleForm = lazy(async () => {
  const module =
    await import('../../features/editor/components/panels/InspectorForms/ScenarioObstacleForm');
  return { default: module.ScenarioObstacleForm };
});

const LazyScenarioEgoForm = lazy(async () => {
  const module =
    await import('../../features/editor/components/panels/InspectorForms/ScenarioEgoForm');
  return { default: module.ScenarioEgoForm };
});

const LazyScenarioTrafficLightForm = lazy(async () => {
  const module =
    await import('../../features/editor/components/panels/InspectorForms/ScenarioTrafficLightForm');
  return { default: module.ScenarioTrafficLightForm };
});

function PanelFallback({ label }: { label: string }) {
  return (
    <div className="h-full w-full min-w-0 flex items-center justify-center p-2 text-center text-xs text-zinc-500">
      {label}
    </div>
  );
}

export function OverlayFallback({ label }: { label: string }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 text-xs text-zinc-300">
      {label}
    </div>
  );
}

export function MapPanelContent() {
  const actorRef = useEditorActor();
  const { t } = useTranslation();
  return (
    <div className="@container min-w-0 w-full h-full" data-testid="workspace-panel-map">
      <Suspense fallback={<PanelFallback label={t('workspace.loading.map')} />}>
        <LazyMapCanvas actorRef={actorRef} />
      </Suspense>
    </div>
  );
}

export function makeSidebarPanel(onOpenSettings: () => void) {
  return function SidebarSlot() {
    const { t } = useTranslation();
    return (
      <div className="@container min-w-0 h-full w-full" data-testid="workspace-panel-sidebar">
        <Suspense fallback={<PanelFallback label={t('workspace.loading.sidebar')} />}>
          <LazySidebarPanel onOpenSettings={onOpenSettings} />
        </Suspense>
      </div>
    );
  };
}

export function InspectorPanelContent() {
  const appMode = useUIStore((s) => s.appMode);
  return (
    <div className="@container min-w-0 h-full w-full" data-testid="workspace-panel-inspector">
      {appMode === 'scene' ? <ScenarioInspectorContent /> : <MapEntityInspectorContent />}
    </div>
  );
}

function ScenarioInspectorContent() {
  const { t } = useTranslation();
  const selectedKind = useScenarioStore((s) => s.selectedKind);
  const selectedObstacleUid = useScenarioStore((s) => s.selectedObstacleUid);
  const selectedTrafficLightUid = useScenarioStore((s) => s.selectedTrafficLightUid);
  const doc = useScenarioStore((s) => s.current?.doc);

  let body: React.ReactNode = null;
  if (doc && selectedKind === 'obstacle') {
    const obstacle = doc.obstacles.find((o) => o.uid === selectedObstacleUid);
    if (obstacle) body = <LazyScenarioObstacleForm key={obstacle.uid} obstacle={obstacle} />;
  } else if (doc && selectedKind === 'trafficLight') {
    const light = doc.trafficLights.find((t) => t.uid === selectedTrafficLightUid);
    if (light) body = <LazyScenarioTrafficLightForm key={light.uid} light={light} />;
  } else if (doc && selectedKind === 'ego') {
    body = <LazyScenarioEgoForm ego={doc.ego} />;
  }

  if (!body) {
    return (
      <ScrollArea className="h-full min-w-0 bg-zinc-900/50">
        <div className="py-8 px-3 text-center text-zinc-600 text-xs">
          {t('layout.inspector.scenarioEmpty')}
        </div>
      </ScrollArea>
    );
  }
  return (
    <ScrollArea className="h-full min-w-0 bg-zinc-900/50">
      <div className="mx-auto w-full min-w-0">
        <Suspense fallback={<PanelFallback label={t('workspace.loading.inspector')} />}>
          {body}
        </Suspense>
      </div>
    </ScrollArea>
  );
}

function MapEntityInspectorContent() {
  const actorRef = useEditorActor();
  const { t } = useTranslation();
  const selectedId = useSelector(actorRef, (s) => s.context.selectedEntityId);
  const selectedIds = useSelector(actorRef, (s) => s.context.selectedEntityIds);
  const entities = useMapStore((s) => s.entities);
  const selectedEntities = useMemo(() => {
    const ids =
      selectedIds && selectedIds.length > 0 ? selectedIds : selectedId ? [selectedId] : [];
    const out = [];
    for (const id of ids) {
      const entity = entities.get(id);
      if (entity) out.push(entity);
    }
    return out;
  }, [entities, selectedId, selectedIds]);
  const primary = useMemo(() => {
    if (selectedId) {
      const hit = selectedEntities.find((entity) => entity.id === selectedId);
      if (hit) return hit;
    }
    return selectedEntities[0];
  }, [selectedEntities, selectedId]);

  return (
    <ScrollArea className="h-full min-w-0 bg-zinc-900/50">
      <div className="mx-auto w-full min-w-0 p-2 sm:p-3" data-testid="inspector-panel">
        {selectedEntities.length > 1 && primary ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 mb-3 pb-2 border-b border-white/10">
              <span
                className="min-w-0 truncate font-medium text-sm text-cyan-400"
                data-testid="inspector-title"
              >
                {getEntityLabel(primary.entityType)}
              </span>
              <span
                className="shrink-0 text-[10px] font-mono text-cyan-300/80"
                data-testid="inspector-multi-count"
              >
                {t('inspector.multi.selectedCount', { count: selectedEntities.length })}
              </span>
            </div>
            <Suspense fallback={<PanelFallback label={t('workspace.loading.inspector')} />}>
              <LazyMultiEntityForm entities={selectedEntities} />
            </Suspense>
          </>
        ) : primary ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 mb-3 pb-2 border-b border-white/10">
              <span
                className="min-w-0 truncate font-medium text-sm text-cyan-400"
                data-testid="inspector-title"
              >
                {getEntityLabel(primary.entityType)}
              </span>
              <span
                className="min-w-0 max-w-full truncate text-[10px] font-mono text-zinc-600"
                title={primary.id}
                data-testid="inspector-entity-id"
              >
                {primary.id.length > 16 ? `...${primary.id.slice(-12)}` : primary.id}
              </span>
            </div>
            <Suspense fallback={<PanelFallback label={t('workspace.loading.inspector')} />}>
              <LazyEntityForm entity={primary} />
            </Suspense>
          </>
        ) : (
          <div className="py-8 px-2 text-center text-zinc-600 text-xs">
            {t('layout.inspector.selectEntity')}
          </div>
        )}
      </div>
    </ScrollArea>
  );
}

export function TimelinePanelContent() {
  const { t } = useTranslation();
  return (
    <div className="@container min-w-0 h-full w-full" data-testid="workspace-panel-timeline">
      <Suspense fallback={<PanelFallback label={t('workspace.loading.timeline')} />}>
        <LazyTimelinePanel />
      </Suspense>
    </div>
  );
}

export function ToolboxPanelContent() {
  const { t } = useTranslation();
  return (
    <div className="@container min-w-0 h-full w-full" data-testid="workspace-panel-toolbox">
      <Suspense fallback={<PanelFallback label={t('workspace.loading.toolbox')} />}>
        <LazyToolboxPanel />
      </Suspense>
    </div>
  );
}
