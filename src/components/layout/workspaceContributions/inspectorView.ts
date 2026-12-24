import { FaTableColumns } from 'react-icons/fa6';
import { registerWorkspacePanelView } from '@/core/workspaceViewRegistry';

const duplicate = { duplicate: 'ignore' } as const;

export const workspaceContributionOrder = 50;

export function registerWorkspaceContribution(): void {
  registerWorkspacePanelView(
    {
      id: 'inspector',
      actionId: 'view:inspector',
      labelKey: 'workspace.view.inspector',
      icon: FaTableColumns,
      menuOrder: 24,
      panelId: 'inspector',
    },
    duplicate,
  );
}
