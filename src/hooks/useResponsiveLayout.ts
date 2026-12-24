import { useEffect, useState } from 'react';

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

/**
 * Viewport-driven layout classification shared by the workspace shell.
 * SSR-safe: renders the wide/regular default until the client effect runs.
 */
export function useResponsiveLayout(): ResponsiveLayoutState {
  const [state, setState] = useState<ResponsiveLayoutState>(() =>
    computeResponsiveLayoutState(getViewportWidth()),
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const update = () => {
      const next = computeResponsiveLayoutState(getViewportWidth());
      setState((previous) => {
        if (
          previous.width === next.width &&
          previous.layoutClass === next.layoutClass &&
          previous.isCompact === next.isCompact &&
          previous.isMedium === next.isMedium &&
          previous.isWide === next.isWide &&
          previous.isBelowSm === next.isBelowSm
        ) {
          return previous;
        }
        return next;
      });
    };

    update();

    const mediaQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia(`(max-width: ${RESPONSIVE_BREAKPOINTS.md - 1}px)`)
        : null;
    const legacyListener = () => update();

    if (mediaQuery) {
      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', update);
      } else if (typeof mediaQuery.addListener === 'function') {
        mediaQuery.addListener(legacyListener);
      }
    }
    window.addEventListener('resize', update);

    return () => {
      if (mediaQuery) {
        if (typeof mediaQuery.removeEventListener === 'function') {
          mediaQuery.removeEventListener('change', update);
        } else if (typeof mediaQuery.removeListener === 'function') {
          mediaQuery.removeListener(legacyListener);
        }
      }
      window.removeEventListener('resize', update);
    };
  }, []);

  return state;
}
