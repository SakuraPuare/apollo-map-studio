import { useEffect } from 'react';
import type { ComponentType } from 'react';
import {
  FaArrowPointer,
  FaBicycle,
  FaCar,
  FaCube,
  FaFlag,
  FaFlagCheckered,
  FaLocationDot,
  FaPersonWalking,
  FaRoute,
  FaTrafficLight,
} from 'react-icons/fa6';
import { clsx } from 'clsx';
import { commitTrajectory } from '@/features/scenario/hooks/scenarioAuthoring/toolActions';
import { readScenarioTrafficFlow } from '@/io/scenario/trafficFlow';
import { useScenarioStore } from '@/stores/scenarioStore';
import { useSceneToolStore, type SceneTool } from '@/stores/sceneToolStore';
import type { EditorStrings } from '../strings';

interface ToolDef {
  tool: SceneTool;
  icon: ComponentType<{ className?: string }>;
  label: (strings: EditorStrings) => string;
  shortcut: string;
  testId: string;
}

const TOOL_GROUPS: ToolDef[][] = [
  [
    {
      tool: 'select',
      icon: FaArrowPointer,
      label: (s) => s.toolSelect,
      shortcut: 'V',
      testId: 'scene-tool-select',
    },
  ],
  [
    {
      tool: 'placeVehicle',
      icon: FaCar,
      label: (s) => s.toolPlaceVehicle,
      shortcut: '1',
      testId: 'scene-tool-placeVehicle',
    },
    {
      tool: 'placePedestrian',
      icon: FaPersonWalking,
      label: (s) => s.toolPlacePedestrian,
      shortcut: '2',
      testId: 'scene-tool-placePedestrian',
    },
    {
      tool: 'placeBicycle',
      icon: FaBicycle,
      label: (s) => s.toolPlaceBicycle,
      shortcut: '3',
      testId: 'scene-tool-placeBicycle',
    },
    {
      tool: 'placeStatic',
      icon: FaCube,
      label: (s) => s.toolPlaceStatic,
      shortcut: '4',
      testId: 'scene-tool-placeStatic',
    },
    {
      tool: 'placeTrafficLight',
      icon: FaTrafficLight,
      label: (s) => s.toolPlaceTrafficLight,
      shortcut: '5',
      testId: 'scene-tool-placeTrafficLight',
    },
  ],
  [
    {
      tool: 'drawTrajectory',
      icon: FaRoute,
      label: (s) => s.toolDrawTrajectory,
      shortcut: 'T',
      testId: 'scene-tool-drawTrajectory',
    },
  ],
  [
    {
      tool: 'setEgoStart',
      icon: FaFlag,
      label: (s) => s.toolSetEgoStart,
      shortcut: 'S',
      testId: 'scene-tool-setEgoStart',
    },
    {
      tool: 'setEgoEnd',
      icon: FaFlagCheckered,
      label: (s) => s.toolSetEgoEnd,
      shortcut: 'E',
      testId: 'scene-tool-setEgoEnd',
    },
    {
      tool: 'addWaypoint',
      icon: FaLocationDot,
      label: (s) => s.toolAddWaypoint,
      shortcut: 'W',
      testId: 'scene-tool-addWaypoint',
    },
  ],
];

const TOOL_BUTTON_CLASS =
  'inline-flex h-7 min-w-7 items-center justify-center gap-1 rounded px-1.5 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ams-accent/60';
const ACTIVE_TOOL_CLASS = 'bg-ams-accent/20 text-ams-accent ring-1 ring-ams-accent/40';
const IDLE_TOOL_CLASS =
  'text-ams-text-secondary hover:bg-ams-surface-active hover:text-ams-text-primary';
const SMALL_BUTTON_CLASS =
  'rounded border border-ams-border-strong px-2 py-0.5 text-[10px] text-ams-text-primary hover:bg-ams-surface-active disabled:cursor-not-allowed disabled:opacity-40';

export function SceneToolbar({ strings, readOnly }: { strings: EditorStrings; readOnly: boolean }) {
  const tool = useSceneToolStore((s) => s.tool);
  const draftCount = useSceneToolStore((s) => s.draftVertices.length);
  const view3D = useSceneToolStore((s) => s.view3D);
  const hasDocument = useScenarioStore((s) => s.current !== null);
  const trafficFlow = useScenarioStore((s) => readScenarioTrafficFlow(s.current?.doc.raw));

  // Read-only mode / closing the scenario must drop any armed authoring tool.
  /* eslint-disable react-you-might-not-need-an-effect/no-event-handler -- force tool back to select when authoring is disabled */
  useEffect(() => {
    if ((readOnly || !hasDocument) && useSceneToolStore.getState().tool !== 'select') {
      useSceneToolStore.getState().setTool('select');
    }
  }, [readOnly, hasDocument]);
  /* eslint-enable react-you-might-not-need-an-effect/no-event-handler */

  const disabled = readOnly || !hasDocument;

  return (
    <div
      className="flex min-w-0 flex-wrap items-center gap-1 border-b border-ams-border-strong bg-ams-bg-elevated/80 px-2 py-1.5"
      role="toolbar"
      aria-label={strings.title}
      data-testid="apollo-scenario-toolbar"
    >
      {TOOL_GROUPS.map((group, groupIndex) => (
        <div key={group[0]!.tool} className="flex items-center gap-0.5">
          {groupIndex > 0 && <span aria-hidden className="mx-1 h-4 w-px bg-ams-surface-active" />}
          {group.map((def) => {
            const Icon = def.icon;
            const label = def.label(strings);
            const active = tool === def.tool;
            return (
              <button
                key={def.tool}
                type="button"
                disabled={disabled}
                aria-pressed={active}
                aria-label={label}
                title={`${label} (${def.shortcut})`}
                data-testid={def.testId}
                onClick={() => useSceneToolStore.getState().setTool(def.tool)}
                className={clsx(
                  TOOL_BUTTON_CLASS,
                  active ? ACTIVE_TOOL_CLASS : IDLE_TOOL_CLASS,
                  disabled && 'cursor-not-allowed opacity-40',
                )}
              >
                <Icon className="size-3.5 shrink-0" />
              </button>
            );
          })}
        </div>
      ))}

      <div className="flex items-center gap-0.5">
        <span aria-hidden className="mx-1 h-4 w-px bg-ams-surface-active" />
        <label
          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded px-1.5 text-[11px] text-ams-text-primary hover:bg-ams-surface-active aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
          data-testid="apollo-scenario-traffic-flow-control"
          aria-disabled={disabled || undefined}
          title={strings.trafficFlowLabel}
        >
          <input
            type="checkbox"
            data-testid="scene-toggle-traffic-flow"
            checked={trafficFlow}
            disabled={disabled}
            onChange={(event) => useScenarioStore.getState().setTrafficFlow(event.target.checked)}
            aria-label={strings.trafficFlowLabel}
            className="size-3.5 shrink-0 accent-ams-accent disabled:cursor-not-allowed"
          />
          <span>{strings.trafficFlowLabel}</span>
        </label>
        <button
          type="button"
          aria-pressed={view3D}
          aria-label={strings.view3D}
          title={strings.view3D}
          data-testid="apollo-scenario-3d-toggle"
          data-active={view3D ? 'true' : 'false'}
          onClick={() => useSceneToolStore.getState().toggleView3D()}
          className={clsx(TOOL_BUTTON_CLASS, view3D ? ACTIVE_TOOL_CLASS : IDLE_TOOL_CLASS)}
        >
          <FaCube className="size-3.5 shrink-0" />
          <span>{strings.view3D}</span>
        </button>
      </div>

      <div className="ml-auto flex min-w-0 items-center gap-1">
        {tool === 'drawTrajectory' && !readOnly && (
          <>
            <span className="shrink-0 text-[10px] text-ams-warning">
              {draftCount} pts · {strings.drawTrajectoryHint}
            </span>
            <button
              type="button"
              data-testid="apollo-scenario-finish-trajectory"
              className={SMALL_BUTTON_CLASS}
              onClick={() => commitTrajectory()}
            >
              {strings.finishTrajectory}
            </button>
            <button
              type="button"
              data-testid="apollo-scenario-cancel-trajectory"
              className={SMALL_BUTTON_CLASS}
              onClick={() => {
                useSceneToolStore.getState().clearDraft();
                useSceneToolStore.getState().setTool('select');
              }}
            >
              {strings.cancelTrajectory}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
