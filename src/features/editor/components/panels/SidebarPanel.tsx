import { useCallback, useEffect, useRef } from 'react';
import { useSelector } from '@xstate/react';
import { useEditorActor } from '@/stores/context/EditorContext';
import { useSidebar } from '@/stores/context/SidebarContext';
import { useUIStore } from '@/stores/uiStore';
import { getDefaultSidebarViewId, getSidebarViewDef } from '@/core/workspaceViews';

interface SidebarPanelContentProps {
  /** Hook to open the global Settings modal when the user clicks the settings tab. */
  onOpenSettings: () => void;
}

/**
 * The single Dockview panel that hosts the left sidebar's content.
 * Switches between tabs from the ActivityBar via SidebarContext.
 */
export function SidebarPanelContent({ onOpenSettings }: SidebarPanelContentProps) {
  const { activeTab, setActiveTab } = useSidebar();
  const activeView = getSidebarViewDef(activeTab);
  const actorRef = useEditorActor();
  const selectedId = useSelector(actorRef, (s) => s.context.selectedEntityId);
  const selectedEntityIds = useSelector(actorRef, (s) => s.context.selectedEntityIds);
  const selectedIds =
    selectedEntityIds && selectedEntityIds.length > 0
      ? [...selectedEntityIds]
      : selectedId
        ? [selectedId]
        : [];
  const requestFocusEntity = useUIStore((s) => s.requestFocusEntity);

  const onOpenSettingsRef = useRef(onOpenSettings);
  // react-doctor-disable-next-line react-doctor/no-ref-current-in-render -- latest callback ref for the deferred modal opener.
  onOpenSettingsRef.current = onOpenSettings;

  const handleSelect = useCallback(
    (id: string | null) => {
      if (!id) return;
      actorRef.send({ type: 'SELECT_ENTITY', id });
      requestFocusEntity(id);
    },
    [actorRef, requestFocusEntity],
  );

  const handleSelectMany = useCallback(
    (ids: string[], primaryId: string | null) => {
      if (ids.length === 0) return;
      const primary = primaryId && ids.includes(primaryId) ? primaryId : ids[ids.length - 1]!;
      actorRef.send({ type: 'SELECT_ENTITIES', ids, primaryId: primary });
      requestFocusEntity(primary);
    },
    [actorRef, requestFocusEntity],
  );

  // Modal activity entries open outside the sidebar, then restore a panel view
  // so the Dockview sidebar title/content never remains on a non-panel entry.
  useEffect(() => {
    if (activeView?.kind === 'modal') {
      onOpenSettingsRef.current();
      setActiveTab(getDefaultSidebarViewId(useUIStore.getState().appMode));
    }
  }, [activeView, setActiveTab]);

  return (
    <div className="h-full min-w-0 bg-zinc-900/50 overflow-hidden flex flex-col @container">
      <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
        {activeView?.render?.({
          onSelect: handleSelect,
          selectedId,
          selectedIds,
          onSelectMany: handleSelectMany,
        })}
      </div>
    </div>
  );
}
