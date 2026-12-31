import { Toolbox } from 'lucide-react';
import { registerWorkspacePanelView } from '@/core/workspaceViewRegistry';

const duplicate = { duplicate: 'ignore' } as const;

export const workspaceContributionOrder = 55;

export function registerWorkspaceContribution(): void {
  registerWorkspacePanelView(
    {
      id: 'toolbox',
      actionId: 'view:toolbox',
      labelKey: 'workspace.view.toolbox',
      icon: Toolbox,
      menuOrder: 26,
      panelId: 'toolbox',
    },
    duplicate,
  );
}
