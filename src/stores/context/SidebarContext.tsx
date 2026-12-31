import { createContext, use, useState, useCallback, useMemo } from 'react';
import {
  getDefaultSidebarViewId,
  getSidebarViewDef,
  isSidebarViewAvailable,
  type SidebarViewId,
} from '@/core/workspaceViews';
import { useUIStore, type AppMode } from '@/stores/uiStore';

const SIDEBAR_TAB_STORAGE_KEY = 'apollo-map-studio:sidebar:view';

function readInitialSidebarTab(mode: AppMode): SidebarViewId {
  try {
    const saved = localStorage.getItem(SIDEBAR_TAB_STORAGE_KEY);
    if (
      saved &&
      getSidebarViewDef(saved)?.kind === 'panel' &&
      isSidebarViewAvailable(saved, mode)
    ) {
      return saved;
    }
  } catch {
    /* ignore unavailable storage */
  }
  return getDefaultSidebarViewId(mode);
}

function persistSidebarTab(tab: SidebarViewId) {
  try {
    localStorage.setItem(SIDEBAR_TAB_STORAGE_KEY, tab);
  } catch {
    /* ignore */
  }
}

interface SidebarContextValue {
  activeTab: SidebarViewId;
  setActiveTab: (tab: SidebarViewId) => void;
  /** Free-text search query, scoped to the Search tab. */
  searchQuery: string;
  setSearchQuery: (q: string) => void;
}

const SidebarContext = createContext<SidebarContextValue | null>(null);

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [activeTab, setActiveTab] = useState<SidebarViewId>(() =>
    readInitialSidebarTab(useUIStore.getState().appMode),
  );
  const [searchQuery, setSearchQuery] = useState('');

  const setTab = useCallback((tab: SidebarViewId) => {
    setActiveTab(tab);
    persistSidebarTab(tab);
  }, []);
  const setQuery = useCallback((q: string) => setSearchQuery(q), []);

  const value = useMemo<SidebarContextValue>(
    () => ({ activeTab, setActiveTab: setTab, searchQuery, setSearchQuery: setQuery }),
    [activeTab, setTab, searchQuery, setQuery],
  );

  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>;
}

export function useSidebar(): SidebarContextValue {
  const ctx = use(SidebarContext);
  if (!ctx) throw new Error('useSidebar must be used within SidebarProvider');
  return ctx;
}
