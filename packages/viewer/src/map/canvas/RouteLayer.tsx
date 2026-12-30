import type { FC } from 'react';
import type { ApolloRouteResult } from '@apollo-map-studio/core';
import { CANVAS_LABEL_CLASS, pointsPath, worldToScreen } from './view';
import type { ViewState } from './view';

export interface RouteLayerProps {
  route?: ApolloRouteResult | null;
  view: ViewState;
}

export const RouteLayer: FC<RouteLayerProps> = ({ route, view }) => {
  if (!route?.points || route.points.length < 2) return null;
  const path = pointsPath(route.points, view);
  const start = worldToScreen(route.points[0], view);
  const end = worldToScreen(route.points[route.points.length - 1], view);
  return (
    <g data-testid="apollo-map-route-layer">
      <path
        className="fill-none stroke-[#0f9f6e] [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:5] [stroke-dasharray:10_5] [vector-effect:non-scaling-stroke] [filter:drop-shadow(0_2px_3px_rgba(15,159,110,0.28))] pointer-events-none"
        d={path}
        data-testid="apollo-map-route-path"
      />
      <circle
        className="fill-white stroke-[#0f9f6e] [stroke-width:3] [vector-effect:non-scaling-stroke] pointer-events-none"
        cx={start.x}
        cy={start.y}
        r={6}
      />
      <circle
        className="fill-white stroke-[#0f9f6e] [stroke-width:3] [vector-effect:non-scaling-stroke] pointer-events-none"
        cx={end.x}
        cy={end.y}
        r={6}
      />
      <text className={CANVAS_LABEL_CLASS} x={start.x + 10} y={start.y - 9}>
        路由起点
      </text>
      <text className={CANVAS_LABEL_CLASS} x={end.x + 10} y={end.y - 9}>
        路由终点
      </text>
    </g>
  );
};
