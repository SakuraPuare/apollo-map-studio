import { Suspense, lazy } from 'react';
import { TrainFrontTunnel } from 'lucide-react';
import { registerSidebarView } from '@/core/workspaceViewRegistry';
import { duplicate, PanelFallback } from './shared';

export const workspaceContributionOrder = 25;

const whenScene = ({ appMode }: { appMode: 'drawing' | 'scene' }) => appMode === 'scene';

const LazyScenarioBrowser = lazy(async () => {
  const m = await import('@/features/scenario/components/ScenarioBrowser');
  return { default: m.ScenarioBrowser };
});

export function registerWorkspaceContribution(): void {
  registerSidebarView(
    {
      id: 'scenarios',
      labelKey: 'workspace.view.scenarios',
      icon: TrainFrontTunnel,
      placement: 'top',
      order: 5,
      kind: 'panel',
      when: whenScene,
      action: {
        actionId: 'view:scenarios',
        menuOrder: 27,
      },
      render: () => (
        <Suspense fallback={<PanelFallback labelKey="workspace.loading.scenarios" />}>
          <LazyScenarioBrowser />
        </Suspense>
      ),
    },
    duplicate,
  );
}
