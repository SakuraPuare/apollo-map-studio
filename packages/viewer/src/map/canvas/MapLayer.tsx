import type { FC, PointerEvent as ReactPointerEvent } from 'react';
import {
  getBoundaryPoints,
  getCurvePoints,
  getSignalLocation,
  getStopLinePoints,
  getStopSignLocation,
} from '@apollo-map-studio/core';
import type { ApolloMapDocument, ApolloSelection } from '@apollo-map-studio/core';
import {
  boundaryClassName,
  CANVAS_LABEL_CLASS,
  closedPath,
  pointsPath,
  safeTestId,
  selectionMatches,
  signalShellClassName,
  worldToScreen,
} from './view';
import type { ViewState } from './view';

const POLYGON_BASE = '[vector-effect:non-scaling-stroke] cursor-pointer';
const POLYGON_DEFAULT = 'fill-[rgba(124,58,237,0.14)] stroke-[#7c3aed] [stroke-width:1.8]';
const POLYGON_CROSSWALK = 'fill-[rgba(245,184,46,0.19)] stroke-[#d3920f] [stroke-width:1.8]';
const POLYGON_SELECTED = 'fill-[rgba(224,69,91,0.2)] stroke-[#e0455b] [stroke-width:2.8]';

const LANE_CENTER_BASE =
  'fill-none [stroke-linecap:round] [stroke-linejoin:round] [vector-effect:non-scaling-stroke] cursor-pointer';
const LANE_CENTER_DEFAULT = 'stroke-[#246bfd] [stroke-width:2.2]';
const LANE_CENTER_SELECTED =
  'stroke-[#e0455b] [stroke-width:3.4] [filter:drop-shadow(0_0_3px_rgba(224,69,91,0.36))]';

const STOPLINE_BASE =
  'fill-none [stroke-linecap:round] [vector-effect:non-scaling-stroke] cursor-pointer';
const STOPLINE_DEFAULT = 'stroke-[#e74c3c] [stroke-width:5]';
const STOPLINE_SELECTED = 'stroke-[#9f1239] [stroke-width:7]';

function polygonClassName(selected: boolean, crosswalk = false): string {
  return `${POLYGON_BASE} ${
    selected ? POLYGON_SELECTED : crosswalk ? POLYGON_CROSSWALK : POLYGON_DEFAULT
  }`;
}

export interface MapLayerProps {
  mapDocument: ApolloMapDocument | null;
  selection: ApolloSelection | null;
  view: ViewState;
  onSelect: (selection: ApolloSelection | null) => void;
}

export const MapLayer: FC<MapLayerProps> = ({ mapDocument, selection, view, onSelect }) => {
  if (!mapDocument) return null;
  const selectEntity = (event: ReactPointerEvent, targetSelection: ApolloSelection) => {
    event.stopPropagation();
    onSelect(targetSelection);
  };
  const selectedId = selection?.id;

  return (
    <>
      {mapDocument.roads?.flatMap((road) =>
        (road.sections || []).map((section, sectionIndex) => {
          const points = getBoundaryPoints(section.boundary);
          if (points.length < 2) return null;
          return (
            <path
              key={`road-${road.id}-${section.id || sectionIndex}`}
              className="fill-none stroke-[#93a1b5] [stroke-width:1.3] [vector-effect:non-scaling-stroke] [pointer-events:stroke]"
              d={pointsPath(points, view)}
              data-apollo-map-entity="true"
              data-apollo-map-kind="road"
              data-apollo-map-id={road.id}
              data-testid={`apollo-map-road-${safeTestId(road.id)}`}
              onPointerDown={(event) => selectEntity(event, { kind: 'road', id: road.id })}
            />
          );
        }),
      )}

      {mapDocument.junctions?.map((junction) => {
        const points = junction.polygon || [];
        if (points.length < 3) return null;
        const selected = selectionMatches(selection, 'junction', junction.id);
        return (
          <g key={`junction-${junction.id}`}>
            <path
              className={polygonClassName(selected)}
              d={closedPath(points, view)}
              data-apollo-map-entity="true"
              data-apollo-map-kind="junction"
              data-apollo-map-id={junction.id}
              data-testid={`apollo-map-junction-${safeTestId(junction.id)}`}
              onPointerDown={(event) => selectEntity(event, { kind: 'junction', id: junction.id })}
            />
          </g>
        );
      })}

      {mapDocument.crosswalks?.map((crosswalk) => {
        const points = crosswalk.polygon || [];
        if (points.length < 3) return null;
        const selected = selectionMatches(selection, 'crosswalk', crosswalk.id);
        return (
          <g key={`crosswalk-${crosswalk.id}`}>
            <path
              className={polygonClassName(selected, true)}
              d={closedPath(points, view)}
              data-apollo-map-entity="true"
              data-apollo-map-kind="crosswalk"
              data-apollo-map-id={crosswalk.id}
              data-testid={`apollo-map-crosswalk-${safeTestId(crosswalk.id)}`}
              onPointerDown={(event) =>
                selectEntity(event, { kind: 'crosswalk', id: crosswalk.id })
              }
            />
          </g>
        );
      })}

      {mapDocument.lanes.map((lane) => {
        const center = getCurvePoints(lane.centralCurve);
        const left = getBoundaryPoints(lane.leftBoundary);
        const right = getBoundaryPoints(lane.rightBoundary);
        const selected = selectionMatches(selection, 'lane', lane.id);
        return (
          <g key={`lane-${lane.id}`}>
            {left.length >= 2 && (
              <path
                className={boundaryClassName(lane.leftBoundary, selected)}
                d={pointsPath(left, view)}
                data-apollo-map-entity="true"
                data-apollo-map-kind="lane-boundary"
                data-apollo-map-id={lane.id}
                data-testid={`apollo-map-lane-left-${safeTestId(lane.id)}`}
                onPointerDown={(event) => selectEntity(event, { kind: 'lane', id: lane.id })}
              />
            )}
            {right.length >= 2 && (
              <path
                className={boundaryClassName(lane.rightBoundary, selected)}
                d={pointsPath(right, view)}
                data-apollo-map-entity="true"
                data-apollo-map-kind="lane-boundary"
                data-apollo-map-id={lane.id}
                data-testid={`apollo-map-lane-right-${safeTestId(lane.id)}`}
                onPointerDown={(event) => selectEntity(event, { kind: 'lane', id: lane.id })}
              />
            )}
            {center.length >= 2 && (
              <path
                className={`${LANE_CENTER_BASE} ${
                  selected ? LANE_CENTER_SELECTED : LANE_CENTER_DEFAULT
                }`}
                d={pointsPath(center, view)}
                data-apollo-map-entity="true"
                data-apollo-map-kind="lane"
                data-apollo-map-id={lane.id}
                data-testid={`apollo-map-lane-${safeTestId(lane.id)}`}
                onPointerDown={(event) => selectEntity(event, { kind: 'lane', id: lane.id })}
              />
            )}
            {selected && center[0] && (
              <text
                className={CANVAS_LABEL_CLASS}
                x={worldToScreen(center[0], view).x + 7}
                y={worldToScreen(center[0], view).y - 8}
              >
                {lane.id}
              </text>
            )}
          </g>
        );
      })}

      {mapDocument.signals?.map((signal) => {
        const location = getSignalLocation(signal);
        const selected = selectionMatches(selection, 'signal', signal.id);
        return (
          <g key={`signal-${signal.id}`}>
            {(signal.stopLines || []).map((stopLine, stopLineIndex) => {
              const points = getStopLinePoints(stopLine);
              if (points.length < 2) return null;
              return (
                <path
                  key={`${signal.id}-stop-${stopLineIndex}`}
                  className={`${STOPLINE_BASE} ${selected ? STOPLINE_SELECTED : STOPLINE_DEFAULT}`}
                  d={pointsPath(points, view)}
                  data-apollo-map-entity="true"
                  data-apollo-map-kind="stop-line"
                  data-apollo-map-id={signal.id}
                  data-testid={`apollo-map-stopline-${safeTestId(signal.id)}-${stopLineIndex}`}
                  onPointerDown={(event) =>
                    selectEntity(event, { kind: 'signal', id: signal.id, stopLineIndex })
                  }
                />
              );
            })}
            {location && (
              <g
                className="cursor-pointer"
                transform={`translate(${worldToScreen(location, view).x} ${
                  worldToScreen(location, view).y
                })`}
                data-apollo-map-entity="true"
                data-apollo-map-kind="signal"
                data-apollo-map-id={signal.id}
                data-testid={`apollo-map-signal-${safeTestId(signal.id)}`}
                onPointerDown={(event) => selectEntity(event, { kind: 'signal', id: signal.id })}
              >
                <rect
                  className={signalShellClassName(selected)}
                  x={-7}
                  y={-10}
                  width={14}
                  height={20}
                  rx={4}
                />
                <circle className="fill-[#22c55e]" cx={0} cy={-4} r={3.2} />
                <circle cx={0} cy={3} r={3.2} fill="#d9dee8" />
              </g>
            )}
          </g>
        );
      })}

      {mapDocument.stopSigns?.map((stopSign) => {
        const location = getStopSignLocation(stopSign);
        const selected = selectionMatches(selection, 'stopSign', stopSign.id);
        return (
          <g key={`stop-sign-${stopSign.id}`}>
            {(stopSign.stopLines || []).map((stopLine, stopLineIndex) => {
              const points = getStopLinePoints(stopLine);
              if (points.length < 2) return null;
              return (
                <path
                  key={`${stopSign.id}-stop-${stopLineIndex}`}
                  className={`${STOPLINE_BASE} ${selected ? STOPLINE_SELECTED : STOPLINE_DEFAULT}`}
                  d={pointsPath(points, view)}
                  data-apollo-map-entity="true"
                  data-apollo-map-kind="stop-line"
                  data-apollo-map-id={stopSign.id}
                  onPointerDown={(event) =>
                    selectEntity(event, { kind: 'stopSign', id: stopSign.id, stopLineIndex })
                  }
                />
              );
            })}
            {location && (
              <g
                className="cursor-pointer"
                transform={`translate(${worldToScreen(location, view).x} ${
                  worldToScreen(location, view).y
                })`}
                data-apollo-map-entity="true"
                data-apollo-map-kind="stop-sign"
                data-apollo-map-id={stopSign.id}
                onPointerDown={(event) =>
                  selectEntity(event, { kind: 'stopSign', id: stopSign.id })
                }
              >
                <polygon className={signalShellClassName(selected)} points="-8,-8 8,-8 8,8 -8,8" />
                <text className={CANVAS_LABEL_CLASS} x={-4} y={3}>
                  STOP
                </text>
              </g>
            )}
          </g>
        );
      })}

      {selectedId && selection?.kind === 'lane' && <title>{`已选择车道 ${selectedId}`}</title>}
    </>
  );
};
