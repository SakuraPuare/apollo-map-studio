import * as inspectorView from './inspectorView';
import * as layersView from './layersView';
import * as mapEditorView from './mapEditorView';
import * as outlineView from './outlineView';
import * as scenarioBrowserView from './scenarioBrowserView';
import * as searchView from './searchView';
import * as settingsView from './settingsView';
import * as timelineView from './timelineView';
import * as toolboxView from './toolboxView';
import * as workspacePanels from './workspacePanels';

interface WorkspaceContributionModule {
  workspaceContributionOrder?: number;
  registerWorkspaceContribution?: () => void;
}

const builtinContributions: WorkspaceContributionModule[] = [
  workspacePanels,
  mapEditorView,
  outlineView,
  scenarioBrowserView,
  layersView,
  searchView,
  inspectorView,
  toolboxView,
  timelineView,
  settingsView,
];

let builtinsRegistered = false;

export function registerBuiltinWorkspaceContributions(): void {
  if (builtinsRegistered) return;
  builtinContributions
    .toSorted((a, b) => (a.workspaceContributionOrder ?? 50) - (b.workspaceContributionOrder ?? 50))
    .forEach((module) => module.registerWorkspaceContribution?.());
  builtinsRegistered = true;
}
