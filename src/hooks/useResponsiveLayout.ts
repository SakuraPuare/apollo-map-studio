import { useMemo, useSyncExternalStore } from 'react';

export const RESPONSIVE_BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
} as const;

export type ResponsiveLayoutClass = 'compact' | 'regular';

export interface ResponsiveLayoutState {
  width: number;
  layoutClass: ResponsiveLayoutClass;
  isCompact: boolean;
  isMedium: boolean;
  isWide: boolean;
  isBelowSm: boolean;
}

export function getResponsiveLayoutClass(width: number): ResponsiveLayoutClass {
  return width < RESPONSIVE_BREAKPOINTS.md ? 'compact' : 'regular';
}

function computeResponsiveLayoutState(width: number): ResponsiveLayoutState {
  const layoutClass = getResponsiveLayoutClass(width);
  return {
    width,
    layoutClass,
    isCompact: layoutClass === 'compact',
    isMedium: width >= RESPONSIVE_BREAKPOINTS.md && width < RESPONSIVE_BREAKPOINTS.lg,
    isWide: width >= RESPONSIVE_BREAKPOINTS.lg,
    isBelowSm: width < RESPONSIVE_BREAKPOINTS.sm,
  };
}

const SSR_DEFAULT_STATE: ResponsiveLayoutState = computeResponsiveLayoutState(
  RESPONSIVE_BREAKPOINTS.xl,
);

function getViewportWidth(): number {
  if (typeof window === 'undefined') return SSR_DEFAULT_STATE.width;
  return typeof window.innerWidth === 'number' ? window.innerWidth : SSR_DEFAULT_STATE.width;
}

function subscribeViewport(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;

  const mediaQuery =
    typeof window.matchMedia === 'function'
      ? window.matchMedia(`(max-width: ${RESPONSIVE_BREAKPOINTS.md - 1}px)`)
      : null;
  const legacyListener = () => onStoreChange();

  if (mediaQuery) {
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', onStoreChange);
    } else if (typeof mediaQuery.addListener === 'function') {
      mediaQuery.addListener(legacyListener);
    }
  }
  window.addEventListener('resize', onStoreChange);

  return () => {
    if (mediaQuery) {
      if (typeof mediaQuery.removeEventListener === 'function') {
        mediaQuery.removeEventListener('change', onStoreChange);
      } else if (typeof mediaQuery.removeListener === 'function') {
        mediaQuery.removeListener(legacyListener);
      }
    }
    window.removeEventListener('resize', onStoreChange);
  };
}

/**
 * Viewport-driven layout classification shared by the workspace shell.
 * SSR-safe: renders the wide/regular default until the client subscribes.
 */
export function useResponsiveLayout(): ResponsiveLayoutState {
  const width = useSyncExternalStore(subscribeViewport, getViewportWidth, getViewportWidth);
  return useMemo(() => computeResponsiveLayoutState(width), [width]);
}
