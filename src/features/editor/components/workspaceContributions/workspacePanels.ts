import { registerWorkspacePanel } from '@/core/workspaceViewRegistry';

const duplicate = { duplicate: 'ignore' } as const;

export const workspaceContributionOrder = 0;

const whenScene = ({ appMode }: { appMode: 'drawing' | 'scene' }) => appMode === 'scene';

export function registerWorkspaceContribution(): void {
  registerWorkspacePanel(
    {
      id: 'map',
      component: 'map',
      defaultTitleKey: 'workspace.panel.map',
      zone: 'editor',
      order: 10,
    },
    duplicate,
  );

  registerWorkspacePanel(
    {
      id: 'sidebar',
      component: 'sidebar',
      defaultTitleKey: 'workspace.panel.sidebar',
      zone: 'primarySidebar',
      order: 20,
      defaultSize: { width: 240 },
    },
    duplicate,
  );

  registerWorkspacePanel(
    {
      id: 'inspector',
      component: 'inspector',
      defaultTitleKey: 'workspace.panel.inspector',
      zone: 'secondarySidebar',
      order: 30,
      defaultSize: { width: 280 },
    },
    duplicate,
  );

  registerWorkspacePanel(
    {
      id: 'toolbox',
      component: 'toolbox',
      defaultTitleKey: 'workspace.panel.toolbox',
      zone: 'secondarySidebar',
      order: 35,
      defaultOpen: false,
      preferredDock: { referencePanel: 'inspector', direction: 'below' },
      defaultSize: { width: 280, height: 280 },
    },
    duplicate,
  );

  registerWorkspacePanel(
    {
      id: 'timeline',
      component: 'timeline',
      defaultTitleKey: 'workspace.panel.timeline',
      zone: 'bottomPanel',
      order: 40,
      defaultSize: { height: 180 },
      when: whenScene,
    },
    duplicate,
  );
}
