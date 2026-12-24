import { Suspense, lazy } from 'react';
import { FaLayerGroup } from 'react-icons/fa6';
import { useTranslation, type TranslationKey } from '@/i18n';
import { registerSidebarView, type SidebarViewRenderProps } from '@/core/workspaceViewRegistry';

const duplicate = { duplicate: 'ignore' } as const;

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

function PanelFallback({ labelKey }: { labelKey: TranslationKey }) {
  const { t } = useTranslation();
  return (
    <div className="h-full w-full flex items-center justify-center text-xs text-zinc-500">
      {t(labelKey)}
    </div>
  );
}
