import type { LucideIcon } from 'lucide-react';
import type { DrawTool } from '@/core/fsm/editorMachine';
import type { WorkspaceMode, WorkspaceViewActionId } from '@/core/workspaceViews';
import type { TranslationKey } from '@/i18n';

export type ActionCategory = 'file' | 'edit' | 'view' | 'tool' | 'selection' | 'help';

export type ActionMenuId = 'file' | 'edit' | 'view' | 'about';

export type ActionId =
  | 'importApollo'
  | 'switchMapProjection'
  | 'exportApolloBin'
  | 'exportApolloText'
  | 'exportApolloSimMap'
  | 'exportApolloRoutingMap'
  | 'newScenario'
  | 'openScenario'
  | 'exportScenario'
  | 'settings'
  | 'undo'
  | 'redo'
  | 'selectAll'
  | 'copySelection'
  | 'pasteSelection'
  | 'delete'
  | 'toggleGrid'
  | 'toggleSnap'
  | 'resetLayout'
  | WorkspaceViewActionId
  | 'commandPalette'
  | 'about'
  | 'openHelp'
  | 'defaultMode'
  | 'connectLanes'
  | 'boundaryBrush'
  | 'togglePlayback'
  | 'playbackStepBack'
  | 'playbackStepForward'
  | 'playbackStepBackFine'
  | 'playbackStepForwardFine'
  | 'playbackToStart'
  | 'playbackToEnd'
  | 'sceneTool:select'
  | 'sceneTool:placeVehicle'
  | 'sceneTool:placePedestrian'
  | 'sceneTool:placeBicycle'
  | 'sceneTool:placeStatic'
  | 'sceneTool:placeTrafficLight'
  | 'sceneTool:drawTrajectory'
  | 'sceneTool:setEgoStart'
  | 'sceneTool:setEgoEnd'
  | 'sceneTool:addWaypoint'
  | 'tool:drawPolyline'
  | 'tool:drawBezier'
  | 'tool:drawArc'
  | 'tool:drawRotatedRect'
  | 'tool:drawPolygon'
  | 'tool:drawCatmullRom';

export type ToolStripSlot = 'selection' | 'view';

export interface ActionDef {
  id: ActionId;
  labelKey: TranslationKey;
  category: ActionCategory;
  shortcut?: string;
  keybinding?: KeyBinding;
  icon?: LucideIcon;
  inCommandPalette: boolean;
  menu?: ActionMenuId;
  menuOrder?: number;
  isToggle?: boolean;
  drawTool?: DrawTool;
  uiSlot?: ToolStripSlot;
  uiOrder?: number;
  /** When set, the action is only offered in these workspace stages. */
  modes?: readonly WorkspaceMode[];
}

export interface KeyBinding {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  global?: boolean;
}
