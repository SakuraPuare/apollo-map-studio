import { Suspense, lazy } from 'react';
import { FaMagnifyingGlass } from 'react-icons/fa6';
import { useTranslation, type TranslationKey } from '@/i18n';
import { registerSidebarView, type SidebarViewRenderProps } from '@/core/workspaceViewRegistry';

const duplicate = { duplicate: 'ignore' } as const;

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

function PanelFallback({ labelKey }: { labelKey: TranslationKey }) {
  const { t } = useTranslation();
  return (
    <div className="h-full w-full flex items-center justify-center text-xs text-zinc-500">
      {t(labelKey)}
    </div>
  );
}
