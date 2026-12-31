import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FOCUS_MAX_ZOOM, focusMaxZoomForMap, useFocusEntity } from '../useFocusEntity';
import type * as ReactModule from 'react';

const reactMocks = vi.hoisted(() => ({
  useEffect: vi.fn((effect: () => unknown) => {
    effect();
  }),
}));

const storeMocks = vi.hoisted(() => {
  const uiState = {
    focusEntityRequest: null as { entityId: string; requestId: string } | null,
    clearFocusEntityRequest: vi.fn(),
    fitMapContentRequest: null as { requestId: number } | null,
    clearFitMapContentRequest: vi.fn(),
    showStatusNotice: vi.fn(),
  };
  const mapState = {
    entities: new Map<string, unknown>(),
  };
  const useUIStore = Object.assign(
    vi.fn((selector: (state: typeof uiState) => unknown) => selector(uiState)),
    { getState: () => uiState },
  );
  return {
    uiState,
    mapState,
    useUIStore,
    useMapStore: vi.fn((selector: (state: typeof mapState) => unknown) => selector(mapState)),
  };
});

const geometryMocks = vi.hoisted(() => ({
  bounds: null as unknown,
  center: [0, 0] as [number, number],
  tiny: false,
  boundsForEntity: vi.fn(
    (entity: unknown) => geometryMocks.boundsByEntity?.get(entity) ?? geometryMocks.bounds,
  ),
  boundsByEntity: null as Map<unknown, unknown> | null,
  boundsCenter: vi.fn(() => geometryMocks.center),
  isTinyBounds: vi.fn(() => geometryMocks.tiny),
}));

const mapLibreMock = vi.hoisted(() => ({
  LngLatBounds: class FakeLngLatBounds {
    sw: unknown;
    ne: unknown;

    constructor(sw: unknown, ne: unknown) {
      this.sw = sw;
      this.ne = ne;
    }
  },
}));

vi.mock('react', async (importActual) => {
  const actual = await importActual<typeof ReactModule>();
  return {
    ...actual,
    useEffect: reactMocks.useEffect,
  };
});

vi.mock('@/stores/uiStore', () => ({
  useUIStore: storeMocks.useUIStore,
}));

vi.mock('@/stores/mapStore', () => ({
  useMapStore: storeMocks.useMapStore,
}));

vi.mock('@/core/geometry/entityBounds', () => ({
  boundsForEntity: geometryMocks.boundsForEntity,
  boundsCenter: geometryMocks.boundsCenter,
  isTinyBounds: geometryMocks.isTinyBounds,
}));

vi.mock('maplibre-gl', () => ({
  LngLatBounds: mapLibreMock.LngLatBounds,
}));

function makeMap(zoom = 17, maxZoom?: number) {
  return {
    getZoom: vi.fn(() => zoom),
    ...(maxZoom === undefined ? {} : { getMaxZoom: vi.fn(() => maxZoom) }),
    easeTo: vi.fn(),
    fitBounds: vi.fn(),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  storeMocks.uiState.focusEntityRequest = null;
  storeMocks.uiState.clearFocusEntityRequest = vi.fn();
  storeMocks.uiState.fitMapContentRequest = null;
  storeMocks.uiState.clearFitMapContentRequest = vi.fn();
  storeMocks.uiState.showStatusNotice = vi.fn();
  storeMocks.mapState.entities = new Map();
  geometryMocks.bounds = null;
  geometryMocks.boundsByEntity = null;
  geometryMocks.center = [0, 0];
  geometryMocks.tiny = false;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('focusMaxZoomForMap', () => {
  it('caps at FOCUS_MAX_ZOOM and respects a lower map max', () => {
    expect(FOCUS_MAX_ZOOM).toBe(22);
    expect(focusMaxZoomForMap(makeMap(12) as never)).toBe(22);
    expect(focusMaxZoomForMap(makeMap(12, 19) as never)).toBe(19);
    expect(focusMaxZoomForMap(makeMap(12, 24) as never)).toBe(22);
  });
});

describe('useFocusEntity', () => {
  it('does nothing without a focus request, map, or loaded map', () => {
    const map = makeMap();
    useFocusEntity({ current: map } as never, { current: true });

    storeMocks.uiState.focusEntityRequest = { entityId: 'lane-1', requestId: 'request-1' };
    useFocusEntity({ current: null } as never, { current: true });
    useFocusEntity({ current: map } as never, { current: false });

    expect(map.easeTo).not.toHaveBeenCalled();
    expect(map.fitBounds).not.toHaveBeenCalled();
    expect(storeMocks.uiState.clearFocusEntityRequest).not.toHaveBeenCalled();
  });

  it('clears the request when the entity has no focusable bounds', () => {
    storeMocks.uiState.focusEntityRequest = { entityId: 'missing', requestId: 'request-1' };

    useFocusEntity({ current: makeMap() } as never, { current: true });

    expect(storeMocks.uiState.clearFocusEntityRequest).toHaveBeenCalledWith('request-1');
    expect(geometryMocks.boundsForEntity).not.toHaveBeenCalled();
  });

  it('uses easeTo for tiny bounds and preserves higher current zoom', () => {
    const entity = { id: 'point-1' };
    storeMocks.uiState.focusEntityRequest = { entityId: 'point-1', requestId: 'request-2' };
    storeMocks.mapState.entities.set('point-1', entity);
    geometryMocks.bounds = { minX: 1, minY: 2, maxX: 1, maxY: 2 };
    geometryMocks.center = [1, 2];
    geometryMocks.tiny = true;
    const map = makeMap(23);

    useFocusEntity({ current: map } as never, { current: true });

    expect(geometryMocks.boundsForEntity).toHaveBeenCalledWith(entity);
    expect(map.easeTo).toHaveBeenCalledWith({
      center: [1, 2],
      zoom: 23,
      duration: 550,
    });
    expect(map.fitBounds).not.toHaveBeenCalled();
    expect(storeMocks.uiState.clearFocusEntityRequest).toHaveBeenCalledWith('request-2');
  });

  it('zooms tiny bounds up to the raised focus cap', () => {
    const entity = { id: 'point-1' };
    storeMocks.uiState.focusEntityRequest = { entityId: 'point-1', requestId: 'request-2b' };
    storeMocks.mapState.entities.set('point-1', entity);
    geometryMocks.bounds = { minX: 1, minY: 2, maxX: 1, maxY: 2 };
    geometryMocks.center = [1, 2];
    geometryMocks.tiny = true;
    const map = makeMap(14, 19);

    useFocusEntity({ current: map } as never, { current: true });

    expect(map.easeTo).toHaveBeenCalledWith({
      center: [1, 2],
      zoom: 19,
      duration: 550,
    });
  });

  it('uses fitBounds for larger bounds with the raised max zoom', () => {
    const entity = { id: 'lane-1' };
    storeMocks.uiState.focusEntityRequest = { entityId: 'lane-1', requestId: 'request-3' };
    storeMocks.mapState.entities.set('lane-1', entity);
    geometryMocks.bounds = { minX: 1, minY: 2, maxX: 3, maxY: 4 };
    geometryMocks.tiny = false;
    const map = makeMap(12);

    useFocusEntity({ current: map } as never, { current: true });

    const [boundsArg, options] = map.fitBounds.mock.calls[0]!;
    expect(boundsArg).toMatchObject({ sw: [1, 2], ne: [3, 4] });
    expect(options).toEqual({ padding: 120, duration: 550, maxZoom: 22 });
    expect(map.easeTo).not.toHaveBeenCalled();
    expect(storeMocks.uiState.clearFocusEntityRequest).toHaveBeenCalledWith('request-3');
  });

  it('uses the map max zoom when it is lower than the focus cap', () => {
    const entity = { id: 'lane-1' };
    storeMocks.uiState.focusEntityRequest = { entityId: 'lane-1', requestId: 'request-4' };
    storeMocks.mapState.entities.set('lane-1', entity);
    geometryMocks.bounds = { minX: 1, minY: 2, maxX: 3, maxY: 4 };
    geometryMocks.tiny = false;
    const map = makeMap(12, 18);

    useFocusEntity({ current: map } as never, { current: true });

    const [, options] = map.fitBounds.mock.calls[0]!;
    expect(options).toEqual({ padding: 120, duration: 550, maxZoom: 18 });
  });

  it('fits all entities on a fit-map-content request', () => {
    const first = { id: 'a' };
    const second = { id: 'b' };
    storeMocks.mapState.entities.set('a', first);
    storeMocks.mapState.entities.set('b', second);
    geometryMocks.boundsByEntity = new Map<unknown, unknown>([
      [first, { minX: 10, minY: 20, maxX: 11, maxY: 21 }],
      [second, { minX: 9, minY: 18, maxX: 12, maxY: 21 }],
    ]);
    storeMocks.uiState.fitMapContentRequest = { requestId: 4 };
    const map = makeMap(12);

    useFocusEntity({ current: map } as never, { current: true });

    expect(map.fitBounds).toHaveBeenCalledTimes(1);
    const [boundsArg, options] = map.fitBounds.mock.calls[0]!;
    expect(boundsArg).toMatchObject({ sw: [9, 18], ne: [12, 21] });
    expect(options).toEqual({ padding: 120, duration: 550, maxZoom: 22 });
    expect(storeMocks.uiState.clearFitMapContentRequest).toHaveBeenCalledWith(4);
    expect(storeMocks.uiState.showStatusNotice).not.toHaveBeenCalled();
  });

  it('shows a notice when fit-map-content has nothing with bounds', () => {
    storeMocks.uiState.fitMapContentRequest = { requestId: 5 };
    const map = makeMap(12);

    useFocusEntity({ current: map } as never, { current: true });

    expect(map.fitBounds).not.toHaveBeenCalled();
    expect(storeMocks.uiState.showStatusNotice).toHaveBeenCalledWith(
      'Nothing to fit: no entities with visible geometry',
      { tone: 'warn' },
    );
    expect(storeMocks.uiState.clearFitMapContentRequest).toHaveBeenCalledWith(5);
  });
});
