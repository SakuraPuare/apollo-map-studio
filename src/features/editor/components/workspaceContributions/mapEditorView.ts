import { Columns3 } from 'lucide-react';
import { registerWorkspacePanelView } from '@/core/workspaceViewRegistry';

const duplicate = { duplicate: 'ignore' } as const;

export const workspaceContributionOrder = 10;

export function registerWorkspaceContribution(): void {
  registerWorkspacePanelView(
    {
      id: 'mapEditor',
      actionId: 'view:mapEditor',
      labelKey: 'workspace.view.mapEditor',
      icon: Columns3,
      menuOrder: 20,
      panelId: 'map',
    },
    duplicate,
  );
}
