import { Settings } from 'lucide-react';
import { registerSidebarView } from '@/core/workspaceViewRegistry';

const duplicate = { duplicate: 'ignore' } as const;

export const workspaceContributionOrder = 100;

export function registerWorkspaceContribution(): void {
  registerSidebarView(
    {
      id: 'settings',
      labelKey: 'workspace.sidebar.settings',
      icon: Settings,
      placement: 'bottom',
      order: 100,
      kind: 'modal',
    },
    duplicate,
  );
}
