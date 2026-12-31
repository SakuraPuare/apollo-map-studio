import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useApolloLayer } from '../useApolloLayer';
import type * as ReactModule from 'react';

const reactMocks = vi.hoisted(() => {
  const cleanups: unknown[] = [];
  return {
    cleanups,
    useEffect: vi.fn((effect: () => unknown) => {
      cleanups.push(effect());
    }),
  };
});

const apolloStoreMock = vi.hoisted(() => {
  type ApolloState = { bounds: unknown };
  const state: ApolloState = { bounds: null };
  return {
    state,
    useApolloMapStore: vi.fn((selector: (state: ApolloState) => unknown) => selector(state)),
  };
});

vi.mock('react', async (importActual) => {
  const actual = await importActual<typeof ReactModule>();
  return {
    ...actual,
    useEffect: reactMocks.useEffect,
  };
});

vi.mock('@/stores/apolloMapStore', () => ({
  useApolloMapStore: apolloStoreMock.useApolloMapStore,
}));

function makeMap() {
  return {
    fitBounds: vi.fn(),
    once: vi.fn(),
    off: vi.fn(),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  reactMocks.cleanups.length = 0;
  apolloStoreMock.state.bounds = null;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useApolloLayer', () => {
  it('fits imported bounds on a loaded map without registering viewer layers', () => {
    const bounds = [
      [1, 2],
      [3, 4],
    ];
    apolloStoreMock.state.bounds = bounds;
    const map = makeMap();

    useApolloLayer({ current: map } as never, { current: true });

    expect(map.fitBounds).toHaveBeenCalledWith(bounds, {
      padding: 60,
      animate: true,
      duration: 600,
    });
    expect(map.once).not.toHaveBeenCalled();
  });

  it('waits for map load and unregisters the load listener on cleanup', () => {
    const bounds = [
      [1, 2],
      [3, 4],
    ];
    apolloStoreMock.state.bounds = bounds;
    const map = makeMap();
    const mapLoadedRef = { current: false };

    useApolloLayer({ current: map } as never, mapLoadedRef);

    expect(map.fitBounds).not.toHaveBeenCalled();
    expect(map.once).toHaveBeenCalledWith('load', expect.any(Function));

    mapLoadedRef.current = true;
    const onLoad = map.once.mock.calls[0]![1] as () => void;
    onLoad();

    expect(map.fitBounds).toHaveBeenCalledWith(bounds, {
      padding: 60,
      animate: true,
      duration: 600,
    });
    const cleanup = reactMocks.cleanups.find(
      (value): value is () => void => typeof value === 'function',
    );
    cleanup?.();

    expect(map.off).toHaveBeenCalledWith('load', onLoad);
  });

  it('does nothing until bounds exist and skips missing map refs', () => {
    const map = makeMap();

    useApolloLayer({ current: map } as never, { current: true });
    useApolloLayer({ current: null } as never, { current: true });

    expect(map.fitBounds).not.toHaveBeenCalled();
    expect(map.once).not.toHaveBeenCalled();
    expect(reactMocks.useEffect).toHaveBeenCalledTimes(2);
  });
});
