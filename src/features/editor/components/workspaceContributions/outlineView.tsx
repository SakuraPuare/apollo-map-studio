import { Suspense, lazy } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { registerSidebarView } from '@/core/workspaceViewRegistry';
import { duplicate, PanelFallback } from './shared';

export const workspaceContributionOrder = 20;

const whenDrawing = ({ appMode }: { appMode: 'drawing' | 'scene' }) => appMode === 'drawing';

const LazyMapOutline = lazy(async () => {
  const m = await import('../panels/MapOutline');
  return { default: m.MapOutline };
});

export function registerWorkspaceContribution(): void {
  registerSidebarView(
    {
      id: 'outline',
      labelKey: 'workspace.view.outline',
      icon: SlidersHorizontal,
      placement: 'top',
      order: 10,
      kind: 'panel',
      when: whenDrawing,
      action: {
        actionId: 'view:outline',
        menuOrder: 21,
      },
      render: () => (
        <Suspense fallback={<PanelFallback labelKey="workspace.loading.outline" />}>
          <LazyMapOutline />
        </Suspense>
      ),
    },
    duplicate,
  );
}
