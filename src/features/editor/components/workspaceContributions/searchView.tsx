import { Suspense, lazy } from 'react';
import { FaMagnifyingGlass } from 'react-icons/fa6';
import { registerSidebarView, type SidebarViewRenderProps } from '@/core/workspaceViewRegistry';
import { duplicate, PanelFallback } from './shared';

export const workspaceContributionOrder = 40;

const LazySearchPanel = lazy(async () => {
  const m = await import('../panels/SearchPanel');
  return { default: m.SearchPanel };
});

export function registerWorkspaceContribution(): void {
  registerSidebarView(
    {
      id: 'search',
      labelKey: 'workspace.view.search',
      icon: FaMagnifyingGlass,
      placement: 'top',
      order: 30,
      kind: 'panel',
      action: {
        actionId: 'view:search',
        menuOrder: 23,
      },
      render: ({ onSelect, selectedId }: SidebarViewRenderProps) => (
        <Suspense fallback={<PanelFallback labelKey="workspace.loading.search" />}>
          <LazySearchPanel onSelect={onSelect} selectedId={selectedId} />
        </Suspense>
      ),
    },
    duplicate,
  );
}
