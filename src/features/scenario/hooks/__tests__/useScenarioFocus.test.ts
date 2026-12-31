import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type * as ReactModule from 'react';
import type { ScenarioDoc, ScenarioTarget } from '@/types/scenario';

const reactMocks = vi.hoisted(() => ({
  useEffect: vi.fn((effect: () => unknown) => {
    effect();
  }),
}));

const storeMocks = vi.hoisted(() => {
  const uiState = {
    focusScenarioRequest: null as { target: ScenarioTarget; requestId: number } | null,
    clearFocusScenarioRequest: vi.fn(),
  };
  const playbackState = { currentTime: 0 };
  return {
    uiState,
    playbackState,
    useUIStore: vi.fn((selector: (state: typeof uiState) => unknown) => selector(uiState)),
    usePlaybackStore: { getState: () => playbackState },
  };
});

const samplerMocks = vi.hoisted(() => ({
  posed: null as unknown,
  sampleScenarioAt: vi.fn(() => samplerMocks.posed),
}));

const projectionMocks = vi.hoisted(() => ({
  worldToLngLat: vi.fn(
    (_proj: unknown, p: { x: number; y: number }) => [p.x, p.y] as [number, number],
  ),
}));

vi.mock('react', async (importActual) => {
  const actual = await importActual<typeof ReactModule>();
  return { ...actual, useEffect: reactMocks.useEffect };
});

vi.mock('@/stores/uiStore', () => ({ useUIStore: storeMocks.useUIStore }));
vi.mock('@/stores/playbackStore', () => ({ usePlaybackStore: storeMocks.usePlaybackStore }));
vi.mock('@/io/scenario/scenarioSampler', () => ({
  sampleScenarioAt: samplerMocks.sampleScenarioAt,
}));
vi.mock('@/io/scenario/scenarioProjection', () => ({
  worldToLngLat: projectionMocks.worldToLngLat,
}));

import { useScenarioFocus } from '../useScenarioFocus';

function makeDoc(partial: Partial<ScenarioDoc> = {}): ScenarioDoc {
  return {
    format: 'openscenario',
    meta: { id: 'focus', tags: [], simulatorTime: 10 },
    ego: { start: { x: 0, y: 0 }, end: { x: 0, y: 0 }, waypoints: [] },
    obstacles: [],
    trafficLights: [],
    raw: {},
    ...partial,
  };
}

function makeMap(zoom = 15) {
  return { getZoom: vi.fn(() => zoom), easeTo: vi.fn() };
}

const proj = {} as never;

beforeEach(() => {
  vi.clearAllMocks();
  storeMocks.uiState.focusScenarioRequest = null;
  storeMocks.uiState.clearFocusScenarioRequest = vi.fn();
  storeMocks.playbackState.currentTime = 0;
  samplerMocks.posed = { obstacles: [], trafficLights: [], ego: null };
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useScenarioFocus', () => {
  it('does nothing without a request, map, or loaded map', () => {
    const map = makeMap();
    useScenarioFocus({ current: map } as never, { current: true }, makeDoc(), proj, undefined);

    storeMocks.uiState.focusScenarioRequest = {
      target: { kind: 'ego' },
      requestId: 1,
    };
    useScenarioFocus({ current: null } as never, { current: true }, makeDoc(), proj, undefined);
    useScenarioFocus({ current: map } as never, { current: false }, makeDoc(), proj, undefined);

    expect(map.easeTo).not.toHaveBeenCalled();
    expect(storeMocks.uiState.clearFocusScenarioRequest).not.toHaveBeenCalled();
  });

  it('focuses an obstacle at its sampled position at the current playhead time', () => {
    const doc = makeDoc();
    samplerMocks.posed = {
      obstacles: [{ uid: 'ob1', position: { x: 30, y: 20 } }],
      trafficLights: [],
      ego: null,
    };
    storeMocks.playbackState.currentTime = 7;
    storeMocks.uiState.focusScenarioRequest = {
      target: { kind: 'obstacle', uid: 'ob1' },
      requestId: 3,
    };
    const map = makeMap(15);

    useScenarioFocus({ current: map } as never, { current: true }, doc, proj, undefined);

    expect(samplerMocks.sampleScenarioAt).toHaveBeenCalledWith(doc, 7, undefined);
    expect(map.easeTo).toHaveBeenCalledWith({
      center: [30, 20],
      zoom: 19,
      duration: 450,
    });
    expect(storeMocks.uiState.clearFocusScenarioRequest).toHaveBeenCalledWith(3);
  });

  it('preserves a higher zoom and resolves traffic lights without sampling', () => {
    const doc = makeDoc({
      trafficLights: [
        {
          uid: 'tl1',
          signalId: 'S1',
          location: { x: 50, y: 60 },
          triggerType: 'NA',
          initialColor: 'RED',
          stateGroup: [],
          ref: null,
        },
      ],
    });
    storeMocks.uiState.focusScenarioRequest = {
      target: { kind: 'trafficLight', uid: 'tl1' },
      requestId: 4,
    };
    const map = makeMap(21);

    useScenarioFocus({ current: map } as never, { current: true }, doc, proj, undefined);

    expect(samplerMocks.sampleScenarioAt).not.toHaveBeenCalled();
    expect(map.easeTo).toHaveBeenCalledWith({
      center: [50, 60],
      zoom: 21,
      duration: 450,
    });
    expect(storeMocks.uiState.clearFocusScenarioRequest).toHaveBeenCalledWith(4);
  });

  it('falls back to the ego start and clears unfocusable requests', () => {
    storeMocks.uiState.focusScenarioRequest = { target: { kind: 'ego' }, requestId: 5 };
    const map = makeMap();
    const doc = makeDoc({ ego: { start: { x: 11, y: 12 }, end: { x: 0, y: 0 }, waypoints: [] } });
    // Sampler throws → fallback to the document start point.
    samplerMocks.sampleScenarioAt.mockImplementationOnce(() => {
      throw new Error('sampling failed');
    });

    useScenarioFocus({ current: map } as never, { current: true }, doc, proj, undefined);
    expect(map.easeTo).toHaveBeenCalledWith({ center: [11, 12], zoom: 19, duration: 450 });

    storeMocks.uiState.focusScenarioRequest = {
      target: { kind: 'obstacle', uid: 'missing' },
      requestId: 6,
    };
    useScenarioFocus({ current: map } as never, { current: true }, doc, proj, undefined);
    expect(storeMocks.uiState.clearFocusScenarioRequest).toHaveBeenCalledWith(6);

    storeMocks.uiState.focusScenarioRequest = { target: { kind: 'ego' }, requestId: 7 };
    useScenarioFocus({ current: map } as never, { current: true }, null, proj, undefined);
    expect(storeMocks.uiState.clearFocusScenarioRequest).toHaveBeenCalledWith(7);
  });
});
