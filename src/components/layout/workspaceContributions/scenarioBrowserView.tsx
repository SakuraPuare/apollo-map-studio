import { Suspense, lazy } from 'react';
import { FaCarTunnel } from 'react-icons/fa6';
import { useTranslation, type TranslationKey } from '@/i18n';
import { registerSidebarView } from '@/core/workspaceViewRegistry';

const duplicate = { duplicate: 'ignore' } as const;

export const workspaceContributionOrder = 25;

const whenScene = ({ appMode }: { appMode: 'drawing' | 'scene' }) => appMode === 'scene';

const LazyScenarioBrowser = lazy(async () => {
  const m = await import('../panels/ScenarioBrowser');
  return { default: m.ScenarioBrowser };
});

export function registerWorkspaceContribution(): void {
  registerSidebarView(
    {
      id: 'scenarios',
      labelKey: 'workspace.view.scenarios',
      icon: FaCarTunnel,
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

function PanelFallback({ labelKey }: { labelKey: TranslationKey }) {
  const { t } = useTranslation();
  return (
    <div className="h-full w-full flex items-center justify-center text-xs text-zinc-500">
      {t(labelKey)}
    </div>
  );
}
