import type { FC, PointerEvent as ReactPointerEvent } from 'react';
import type {
  ApolloSceneDocument,
  ApolloSelection,
  ApolloTrafficLight,
} from '@apollo-map-studio/core';
import {
  CANVAS_LABEL_CLASS,
  safeTestId,
  selectionMatches,
  signalShellClassName,
  worldToScreen,
} from './view';
import type { ViewState } from './view';

export interface ScenarioLayerProps {
  sceneDocument: ApolloSceneDocument | null;
  selection: ApolloSelection | null;
  view: ViewState;
  onSelect: (selection: ApolloSelection | null) => void;
}

function trafficColor(light: ApolloTrafficLight): string {
  const color = String(light.initialState?.color || 'GREEN').toUpperCase();
  if (color === 'RED') return '#e5484d';
  if (color === 'YELLOW') return '#f59e0b';
  return '#22c55e';
}

export const ScenarioLayer: FC<ScenarioLayerProps> = ({
  sceneDocument,
  selection,
  view,
  onSelect,
}) => {
  if (!sceneDocument) return null;
  const selectEntity = (event: ReactPointerEvent, targetSelection: ApolloSelection) => {
    event.stopPropagation();
    onSelect(targetSelection);
  };
  const selectedStart = selection?.kind === 'start';
  const selectedEnd = selection?.kind === 'end';
  const start = sceneDocument.start;
  const end = sceneDocument.end;

  const objectFill = (kind: string | undefined): string => {
    const normalized = kind || 'obstacle';
    if (normalized === 'vehicle') return 'fill-[#246bfd]';
    if (normalized === 'pedestrian') return 'fill-[#f59e0b]';
    if (normalized === 'obstacle') return 'fill-[#64748b]';
    return 'fill-black';
  };

  return (
    <>
      {start &&
        (() => {
          const screen = worldToScreen(start, view);
          return (
            <g key="scenario-start">
              <circle
                className="fill-[#16a34a] stroke-white [stroke-width:2] [vector-effect:non-scaling-stroke] cursor-pointer"
                cx={screen.x}
                cy={screen.y}
                r={8}
                data-apollo-map-entity="true"
                data-apollo-map-kind="start"
                data-testid="apollo-map-scenario-start"
                onPointerDown={(event) => selectEntity(event, { kind: 'start', id: 'start' })}
              />
              <text className={CANVAS_LABEL_CLASS} x={screen.x + 11} y={screen.y - 9}>
                起点{selectedStart ? ' · 已选' : ''}
              </text>
            </g>
          );
        })()}
      {end &&
        (() => {
          const screen = worldToScreen(end, view);
          return (
            <g key="scenario-end">
              <circle
                className="fill-[#e5484d] stroke-white [stroke-width:2] [vector-effect:non-scaling-stroke] cursor-pointer"
                cx={screen.x}
                cy={screen.y}
                r={8}
                data-apollo-map-entity="true"
                data-apollo-map-kind="end"
                data-testid="apollo-map-scenario-end"
                onPointerDown={(event) => selectEntity(event, { kind: 'end', id: 'end' })}
              />
              <text className={CANVAS_LABEL_CLASS} x={screen.x + 11} y={screen.y - 9}>
                终点{selectedEnd ? ' · 已选' : ''}
              </text>
            </g>
          );
        })()}

      {sceneDocument.trafficLights?.map((light) => {
        const screen = worldToScreen(light.location, view);
        const selected = selectionMatches(selection, 'trafficLight', light.id);
        return (
          <g key={`traffic-${light.id}`}>
            <g
              className="cursor-pointer"
              transform={`translate(${screen.x} ${screen.y})`}
              data-apollo-map-entity="true"
              data-apollo-map-kind="traffic-light"
              data-apollo-map-id={light.id}
              data-testid={`apollo-map-traffic-light-${safeTestId(light.id)}`}
              onPointerDown={(event) => selectEntity(event, { kind: 'trafficLight', id: light.id })}
            >
              <circle className={signalShellClassName(selected)} cx={0} cy={0} r={9} />
              <circle className="fill-[#22c55e]" cx={0} cy={0} r={4.5} fill={trafficColor(light)} />
            </g>
            <text className={CANVAS_LABEL_CLASS} x={screen.x + 12} y={screen.y - 10}>
              {light.id}
            </text>
          </g>
        );
      })}

      {sceneDocument.objects?.map((object) => {
        const screen = worldToScreen(object, view);
        const selected = selectionMatches(selection, 'object', object.id);
        const scale = view.scale;
        const length = Math.max((object.length || 2) * scale, 12);
        const width = Math.max((object.width || 1.5) * scale, 9);
        const heading = ((object.heading || 0) * 180) / Math.PI;
        const className = `cursor-move [vector-effect:non-scaling-stroke] ${objectFill(
          object.kind,
        )} ${selected ? 'stroke-[#e0455b] [stroke-width:3.5]' : 'stroke-white [stroke-width:2]'}`;
        return (
          <g key={`object-${object.id}`}>
            <g
              transform={`translate(${screen.x} ${screen.y}) rotate(${-heading})`}
              data-apollo-map-entity="true"
              data-apollo-map-kind="object"
              data-apollo-map-id={object.id}
              data-testid={`apollo-map-object-${safeTestId(object.id)}`}
              onPointerDown={(event) => selectEntity(event, { kind: 'object', id: object.id })}
            >
              {object.kind === 'pedestrian' ? (
                <circle className={className} r={Math.max(width / 2, 6)} />
              ) : (
                <rect
                  className={className}
                  x={-length / 2}
                  y={-width / 2}
                  width={length}
                  height={width}
                  rx={object.kind === 'vehicle' ? 4 : 2}
                />
              )}
              <line
                className="stroke-white [stroke-width:2] [vector-effect:non-scaling-stroke] pointer-events-none"
                x1={0}
                y1={0}
                x2={Math.max(length / 2, 10)}
                y2={0}
              />
            </g>
            <text className={CANVAS_LABEL_CLASS} x={screen.x + 10} y={screen.y - 12}>
              {object.id}
            </text>
          </g>
        );
      })}
    </>
  );
};
