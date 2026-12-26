import type { FC, ReactNode } from 'react';
import type { ViewState } from './view';
import { niceStep, screenToWorld } from './view';

export interface GridLayerProps {
  view: ViewState;
  size: { width: number; height: number };
}

export const GridLayer: FC<GridLayerProps> = ({ view, size }) => {
  if (!size.width || !size.height) return null;
  const topLeft = screenToWorld(0, 0, view);
  const bottomRight = screenToWorld(size.width, size.height, view);
  const minX = Math.min(topLeft.x, bottomRight.x);
  const maxX = Math.max(topLeft.x, bottomRight.x);
  const minY = Math.min(topLeft.y, bottomRight.y);
  const maxY = Math.max(topLeft.y, bottomRight.y);
  const step = niceStep(90 / Math.max(view.scale, 0.000001));
  const lines: ReactNode[] = [];
  const startX = Math.floor(minX / step) * step;
  const startY = Math.floor(minY / step) * step;
  for (let x = startX, count = 0; x <= maxX + step && count < 120; x += step, count += 1) {
    const screenX = x * view.scale + view.offsetX;
    lines.push(
      <line
        key={`grid-x-${x}`}
        className="stroke-[#dde6f0] [stroke-width:1] [vector-effect:non-scaling-stroke]"
        x1={screenX}
        x2={screenX}
        y1={0}
        y2={size.height}
      />,
    );
    lines.push(
      <text
        key={`grid-label-x-${x}`}
        className="fill-[#95a3b7] text-[9px] pointer-events-none"
        x={screenX + 3}
        y={13}
      >
        {Math.round(x)}
      </text>,
    );
  }
  for (let y = startY, count = 0; y <= maxY + step && count < 120; y += step, count += 1) {
    const screenY = -y * view.scale + view.offsetY;
    lines.push(
      <line
        key={`grid-y-${y}`}
        className="stroke-[#dde6f0] [stroke-width:1] [vector-effect:non-scaling-stroke]"
        x1={0}
        x2={size.width}
        y1={screenY}
        y2={screenY}
      />,
    );
    lines.push(
      <text
        key={`grid-label-y-${y}`}
        className="fill-[#95a3b7] text-[9px] pointer-events-none"
        x={5}
        y={screenY - 3}
      >
        {Math.round(y)}
      </text>,
    );
  }
  return <>{lines}</>;
};
