import { Suspense, lazy } from 'react';
import { FaLayerGroup } from 'react-icons/fa6';
import { registerSidebarView, type SidebarViewRenderProps } from '@/core/workspaceViewRegistry';
import { duplicate, PanelFallback } from './shared';

export const workspaceContributionOrder = 30;

const LazyLayerTree = lazy(async () => {
  const m = await import('../panels/LayerTree');
  return { default: m.LayerTree };
});

export function registerWorkspaceContribution(): void {
  registerSidebarView(
    {
      id: 'layers',
      labelKey: 'workspace.view.layers',
      icon: FaLayerGroup,
      placement: 'top',
      order: 20,
      kind: 'panel',
      action: {
        actionId: 'view:layers',
        menuOrder: 22,
      },
      render: ({ onSelect, selectedId, selectedIds, onSelectMany }: SidebarViewRenderProps) => (
        <Suspense fallback={<PanelFallback labelKey="workspace.loading.layers" />}>
          <LazyLayerTree
            onSelect={onSelect}
            selectedId={selectedId}
            selectedIds={selectedIds}
            onSelectMany={onSelectMany}
          />
        </Suspense>
      ),
    },
    duplicate,
  );
}
