import type {
  ApolloBoundary,
  ApolloBounds,
  ApolloPoint,
  ApolloSelection,
} from '@apollo-map-studio/core';

export interface ViewState {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function niceStep(target: number): number {
  if (!Number.isFinite(target) || target <= 0) return 10;
  const exponent = Math.floor(Math.log10(target));
  const fraction = target / 10 ** exponent;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  return nice * 10 ** exponent;
}

export function worldToScreen(point: ApolloPoint, view: ViewState): { x: number; y: number } {
  return {
    x: point.x * view.scale + view.offsetX,
    y: -point.y * view.scale + view.offsetY,
  };
}

export function screenToWorld(x: number, y: number, view: ViewState): ApolloPoint {
  return {
    x: (x - view.offsetX) / view.scale,
    y: -(y - view.offsetY) / view.scale,
  };
}

export function pointsPath(points: ApolloPoint[], view: ViewState): string {
  if (!points.length) return '';
  return points
    .map((point, index) => {
      const screen = worldToScreen(point, view);
      return `${index === 0 ? 'M' : 'L'} ${screen.x.toFixed(2)} ${screen.y.toFixed(2)}`;
    })
    .join(' ');
}

export function closedPath(points: ApolloPoint[], view: ViewState): string {
  const path = pointsPath(points, view);
  return path ? `${path} Z` : '';
}

export function selectionMatches(
  selection: ApolloSelection | null,
  kind: ApolloSelection['kind'],
  id: string,
): boolean {
  return selection?.kind === kind && selection.id === id;
}

export function safeTestId(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export const CANVAS_LABEL_CLASS =
  'fill-[#26354d] text-[10px] [font-weight:750] [paint-order:stroke] stroke-[rgba(255,255,255,0.92)] [stroke-width:3] [stroke-linejoin:round] pointer-events-none';

export function signalShellClassName(selected: boolean): string {
  return selected
    ? 'fill-white stroke-[#e0455b] [stroke-width:3] [vector-effect:non-scaling-stroke]'
    : 'fill-white stroke-[#24334b] [stroke-width:1.6] [vector-effect:non-scaling-stroke]';
}

export function boundaryClassName(boundary: ApolloBoundary | undefined, selected = false): string {
  const base =
    'fill-none [stroke-linecap:round] [stroke-linejoin:round] [vector-effect:non-scaling-stroke] cursor-pointer';
  const type = String(boundary?.boundaryTypes?.[0] || 'SOLID_WHITE').toUpperCase();
  if (selected) {
    const dash = type.includes('DOTTED') ? ' [stroke-dasharray:4_4]' : '';
    return `${base} stroke-[#e0455b] [stroke-width:3.4]${dash}`;
  }
  if (type.includes('DOTTED')) {
    return `${base} stroke-[#13a8c6] [stroke-width:1.8] [stroke-dasharray:4_4]`;
  }
  if (type.includes('DOUBLE')) {
    return `${base} stroke-[#e8a317] [stroke-width:3.2]`;
  }
  if (type.includes('CURB')) {
    return `${base} stroke-[#4b5565] [stroke-width:3]`;
  }
  if (type.includes('YELLOW')) {
    return `${base} stroke-[#e6a00f] [stroke-width:1.8]`;
  }
  return `${base} stroke-[#13a8c6] [stroke-width:1.8]`;
}

export function fitBounds(bounds: ApolloBounds, width: number, height: number): ViewState {
  const spanX = Math.max(Math.abs(bounds.maxX - bounds.minX), 1);
  const spanY = Math.max(Math.abs(bounds.maxY - bounds.minY), 1);
  const padding = 58;
  const usableWidth = Math.max(width - padding * 2, 80);
  const usableHeight = Math.max(height - padding * 2, 80);
  const scale = clamp(Math.min(usableWidth / spanX, usableHeight / spanY), 0.000001, 4000);
  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerY = (bounds.minY + bounds.maxY) / 2;
  return {
    scale,
    offsetX: width / 2 - centerX * scale,
    offsetY: height / 2 + centerY * scale,
  };
}
