import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type * as ReactModule from 'react';
import {
  getResponsiveLayoutClass,
  RESPONSIVE_BREAKPOINTS,
  useResponsiveLayout,
  type ResponsiveLayoutState,
} from '../useResponsiveLayout';

const reactMocks = vi.hoisted(() => {
  const cleanups: unknown[] = [];
  const stateSetters: Array<ReturnType<typeof vi.fn>> = [];
  return {
    cleanups,
    stateSetters,
    useEffect: vi.fn((effect: () => unknown) => {
      cleanups.push(effect());
    }),
    useState: vi.fn(<T>(initial: T | (() => T)) => {
      const value = typeof initial === 'function' ? (initial as () => T)() : initial;
      const setState = vi.fn();
      stateSetters.push(setState);
      return [value, setState] as const;
    }),
  };
});

vi.mock('react', async (importActual) => {
  const actual = await importActual<typeof ReactModule>();
  return {
    ...actual,
    useEffect: reactMocks.useEffect,
    useState: reactMocks.useState,
  };
});

function applyLastStateUpdate(previous: ResponsiveLayoutState): ResponsiveLayoutState {
  const setter = reactMocks.stateSetters[0];
  const lastCall = setter?.mock.calls.at(-1);
  if (!lastCall) throw new Error('No state update was recorded');
  const update = lastCall[0] as
    ResponsiveLayoutState | ((prev: ResponsiveLayoutState) => ResponsiveLayoutState);
  return typeof update === 'function' ? update(previous) : update;
}

beforeEach(() => {
  vi.clearAllMocks();
  reactMocks.cleanups.length = 0;
  reactMocks.stateSetters.length = 0;
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('getResponsiveLayoutClass', () => {
  it('treats widths below the md breakpoint as compact and md and above as regular', () => {
    expect(RESPONSIVE_BREAKPOINTS.md).toBe(768);
    expect(getResponsiveLayoutClass(0)).toBe('compact');
    expect(getResponsiveLayoutClass(767)).toBe('compact');
    expect(getResponsiveLayoutClass(768)).toBe('regular');
    expect(getResponsiveLayoutClass(1024)).toBe('regular');
    expect(getResponsiveLayoutClass(1280)).toBe('regular');
  });
});

describe('useResponsiveLayout', () => {
  it('uses the SSR-safe wide regular default when window is unavailable', () => {
    vi.stubGlobal('window', undefined);

    const state = useResponsiveLayout();

    expect(state).toEqual({
      width: 1280,
      layoutClass: 'regular',
      isCompact: false,
      isMedium: false,
      isWide: true,
      isBelowSm: false,
    });
    expect(reactMocks.cleanups).toEqual([undefined]);
  });

  it('derives compact state from the viewport and reacts to matchMedia and resize with cleanup', () => {
    const mediaListeners = new Set<() => void>();
    const resizeListeners = new Set<() => void>();
    const mediaQuery = {
      matches: false,
      media: '(max-width: 767px)',
      addEventListener: vi.fn((_type: string, listener: () => void) => {
        mediaListeners.add(listener);
      }),
      removeEventListener: vi.fn((_type: string, listener: () => void) => {
        mediaListeners.delete(listener);
      }),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    };
    const fakeWindow = {
      innerWidth: 500,
      innerHeight: 900,
      matchMedia: vi.fn(() => mediaQuery),
      addEventListener: vi.fn((type: string, listener: () => void) => {
        if (type === 'resize') resizeListeners.add(listener);
      }),
      removeEventListener: vi.fn((type: string, listener: () => void) => {
        if (type === 'resize') resizeListeners.delete(listener);
      }),
    };
    vi.stubGlobal('window', fakeWindow);

    const initial = useResponsiveLayout();

    expect(fakeWindow.matchMedia).toHaveBeenCalledWith('(max-width: 767px)');
    expect(initial).toEqual({
      width: 500,
      layoutClass: 'compact',
      isCompact: true,
      isMedium: false,
      isWide: false,
      isBelowSm: true,
    });
    expect(mediaListeners.size).toBe(1);
    expect(resizeListeners.size).toBe(1);

    const mediaListener = [...mediaListeners][0]!;
    const resizeListener = [...resizeListeners][0]!;

    fakeWindow.innerWidth = 800;
    mediaListener();
    expect(applyLastStateUpdate(initial)).toEqual({
      width: 800,
      layoutClass: 'regular',
      isCompact: false,
      isMedium: true,
      isWide: false,
      isBelowSm: false,
    });

    fakeWindow.innerWidth = 1280;
    resizeListener();
    expect(applyLastStateUpdate(initial)).toEqual({
      width: 1280,
      layoutClass: 'regular',
      isCompact: false,
      isMedium: false,
      isWide: true,
      isBelowSm: false,
    });

    const cleanup = reactMocks.cleanups.find(
      (value): value is () => void => typeof value === 'function',
    );
    cleanup?.();

    expect(mediaQuery.removeEventListener).toHaveBeenCalledWith('change', mediaListener);
    expect(fakeWindow.removeEventListener).toHaveBeenCalledWith('resize', resizeListener);
    expect(mediaListeners.size).toBe(0);
    expect(resizeListeners.size).toBe(0);
  });
});
