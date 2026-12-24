import { Suspense, lazy } from 'react';
import { FaFolderTree } from 'react-icons/fa6';
import { useTranslation, type TranslationKey } from '@/i18n';
import { registerSidebarView } from '@/core/workspaceViewRegistry';

const duplicate = { duplicate: 'ignore' } as const;

export const workspaceContributionOrder = 20;

const LazyMapOutline = lazy(async () => {
  const m = await import('../panels/MapOutline');
  return { default: m.MapOutline };
});

export function registerWorkspaceContribution(): void {
  registerSidebarView(
    {
      id: 'outline',
      labelKey: 'workspace.view.outline',
      icon: FaFolderTree,
      placement: 'top',
      order: 10,
      kind: 'panel',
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

function PanelFallback({ labelKey }: { labelKey: TranslationKey }) {
  const { t } = useTranslation();
  return (
    <div className="h-full w-full flex items-center justify-center text-xs text-zinc-500">
      {t(labelKey)}
    </div>
  );
}
