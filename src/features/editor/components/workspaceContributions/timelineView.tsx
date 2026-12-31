import { Clock } from 'lucide-react';
import { registerWorkspacePanelView } from '@/core/workspaceViewRegistry';

const duplicate = { duplicate: 'ignore' } as const;

export const workspaceContributionOrder = 60;

const whenScene = ({ appMode }: { appMode: 'drawing' | 'scene' }) => appMode === 'scene';

export function registerWorkspaceContribution(): void {
  registerWorkspacePanelView(
    {
      id: 'timelinePanel',
      actionId: 'view:timeline',
      labelKey: 'workspace.view.timeline',
      icon: Clock,
      menuOrder: 25,
      panelId: 'timeline',
      when: whenScene,
    },
    duplicate,
  );
}
