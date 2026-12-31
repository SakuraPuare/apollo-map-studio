import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useMapLibreInit } from '../useMapLibreInit';
import { addEditorLayers } from '../mapLibreInit/layers';
import { readMapCenter, readMapZoom } from '@/stores/settingsStore';
import type * as ReactModule from 'react';

const reactMocks = vi.hoisted(() => {
  const cleanups: unknown[] = [];
  return {
    cleanups,
    useEffect: vi.fn((effect: () => unknown) => {
      cleanups.push(effect());
    }),
    useRef: vi.fn(<T>(initial: T) => ({ current: initial })),
  };
});

const mapLibreMock = vi.hoisted(() => {
  const state = {
    map: null as unknown,
    options: null as unknown,
  };
  return {
    state,
    Map: vi.fn(function MockMap(options: unknown) {
      state.options = options;
      return state.map;
    }),
    setWorkerUrl: vi.fn(),
  };
});

const mapLibreWorkerMock = vi.hoisted(() => ({
  url: '/assets/maplibre-gl-worker.js',
}));

const settingsStoreMock = vi.hoisted(() => {
  const settings = {
    basemap: 'blank' as 'blank' | 'osm',
    laneArrowSpacing: 32,
    laneArrowSize: 24,
    laneArrowOpacity: 0.75,
  };
  return {
    settings,
    useSettingsStore: Object.assign(
      vi.fn((selector: (state: typeof settings) => unknown) => selector(settings)),
      { getState: () => settings },
    ),
    readMapCenter: vi.fn(() => [120, 30]),
    readMapZoom: vi.fn(() => 15),
  };
});

const sceneToolStoreMock = vi.hoisted(() => {
  const tools = { view3D: false };
  return {
    tools,
    useSceneToolStore: Object.assign(
      vi.fn((selector: (state: typeof tools) => unknown) => selector(tools)),
      { getState: () => tools },
    ),
  };
});

const layersMock = vi.hoisted(() => ({
  addEditorLayers: vi.fn(),
}));

vi.mock('react', async (importActual) => {
  const actual = await importActual<typeof ReactModule>();
  return {
    ...actual,
    useEffect: reactMocks.useEffect,
    useRef: reactMocks.useRef,
  };
});

vi.mock('maplibre-gl', () => ({
  Map: mapLibreMock.Map,
  setWorkerUrl: mapLibreMock.setWorkerUrl,
}));

vi.mock('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url', () => ({
  default: mapLibreWorkerMock.url,
}));

vi.mock('@/stores/settingsStore', () => ({
  useSettingsStore: settingsStoreMock.useSettingsStore,
  readMapCenter: settingsStoreMock.readMapCenter,
  readMapZoom: settingsStoreMock.readMapZoom,
}));

vi.mock('@/stores/sceneToolStore', () => ({
  useSceneToolStore: sceneToolStoreMock.useSceneToolStore,
}));

vi.mock('../mapLibreInit/assets', () => ({
  DARK_STYLE: { version: 8, sources: {}, layers: [] },
}));

vi.mock('../mapLibreInit/layers', () => ({
  addEditorLayers: layersMock.addEditorLayers,
}));

function makeMap() {
  const canvas = {
    dataset: {} as Record<string, string>,
    ariaLabel: '',
  };

  return {
    canvas,
    getCanvas: vi.fn(() => canvas),
    loaded: vi.fn(() => false),
    on: vi.fn(),
    off: vi.fn(),
    remove: vi.fn(),
    resize: vi.fn(),
    easeTo: vi.fn(),
    jumpTo: vi.fn(),
    setLayoutProperty: vi.fn(),
    setPaintProperty: vi.fn(),
    getLayer: vi.fn(),
    getSource: vi.fn(),
    addSource: vi.fn(),
    addLayer: vi.fn(),
    removeLayer: vi.fn(),
    removeSource: vi.fn(),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  reactMocks.cleanups.length = 0;
  mapLibreMock.state.map = makeMap();
  mapLibreMock.state.options = null;
  settingsStoreMock.settings.basemap = 'blank';
  settingsStoreMock.settings.laneArrowSpacing = 32;
  settingsStoreMock.settings.laneArrowSize = 24;
  settingsStoreMock.settings.laneArrowOpacity = 0.75;
  sceneToolStoreMock.tools.view3D = false;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useMapLibreInit', () => {
  it('points MapLibre at the bundled worker before creating the map', () => {
    useMapLibreInit({ current: { nodeName: 'DIV' } } as never);

    expect(mapLibreMock.setWorkerUrl).toHaveBeenCalledTimes(1);
    expect(mapLibreMock.setWorkerUrl).toHaveBeenCalledWith(mapLibreWorkerMock.url);
    expect(mapLibreMock.setWorkerUrl.mock.invocationCallOrder[0]).toBeLessThan(
      mapLibreMock.Map.mock.invocationCallOrder[0]!,
    );
  });

  it('creates the map from persisted settings, marks load state, and cleans up', () => {
    const container = { nodeName: 'DIV' };
    const result = useMapLibreInit({ current: container } as never);
    const map = mapLibreMock.state.map as ReturnType<typeof makeMap>;

    expect(mapLibreMock.Map).toHaveBeenCalledWith({
      container,
      style: { version: 8, sources: {}, layers: [] },
      center: [120, 30],
      zoom: 15,
      doubleClickZoom: false,
    });
    expect(readMapCenter).toHaveBeenCalledTimes(1);
    expect(readMapZoom).toHaveBeenCalledTimes(1);
    expect(map.getCanvas).toHaveBeenCalledTimes(1);
    expect(map.canvas.dataset.testid).toBe('maplibre-canvas');
    expect(map.canvas.dataset.mapReady).toBe('false');
    expect(map.canvas.ariaLabel).toBe('MapLibre canvas');
    expect(map.on).toHaveBeenCalledWith('load', expect.any(Function));

    const onLoad = map.on.mock.calls[0]![1] as () => void;
    onLoad();
    expect(result.mapLoadedRef.current).toBe(true);
    expect(addEditorLayers).toHaveBeenCalledWith(map);
    expect(map.canvas.dataset.mapReady).toBe('true');

    const cleanup = reactMocks.cleanups.find(
      (value): value is () => void => typeof value === 'function',
    );
    cleanup?.();

    expect(map.off).toHaveBeenCalledWith('load', onLoad);
    expect(map.remove).toHaveBeenCalledTimes(1);
    expect(result.mapRef.current).toBeNull();
    expect(result.mapLoadedRef.current).toBe(false);
  });

  it('leaves container resizing to MapLibre built-in trackResize', () => {
    const observerCtor = vi.fn().mockImplementation(() => ({
      observe: vi.fn(),
      disconnect: vi.fn(),
    }));
    vi.stubGlobal('ResizeObserver', observerCtor);

    try {
      useMapLibreInit({ current: { nodeName: 'DIV' } } as never);
      expect(observerCtor).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('applies lane arrow settings when the map loads before the settings effect runs', () => {
    const map = makeMap();
    map.on.mockImplementation((event: string, handler: () => void) => {
      if (event === 'load') handler();
      return map;
    });
    mapLibreMock.state.map = map;

    useMapLibreInit({ current: { nodeName: 'DIV' } } as never);

    expect(map.setLayoutProperty).toHaveBeenCalledWith('cold-lane-arrows', 'symbol-spacing', 32);
    expect(map.setLayoutProperty).toHaveBeenCalledWith('cold-lane-arrows', 'icon-size', 1.2);
    expect(map.setPaintProperty).toHaveBeenCalledWith('cold-lane-arrows', 'icon-opacity', 0.75);
  });

  it('marks the canvas ready when MapLibre is already loaded', () => {
    const map = makeMap();
    map.loaded.mockReturnValue(true);
    mapLibreMock.state.map = map;

    const result = useMapLibreInit({ current: { nodeName: 'DIV' } } as never);

    expect(result.mapLoadedRef.current).toBe(true);
    expect(addEditorLayers).toHaveBeenCalledTimes(1);
    expect(map.canvas.dataset.mapReady).toBe('true');
  });

  it('adds the OpenStreetMap raster basemap beneath editor layers when selected', () => {
    settingsStoreMock.settings.basemap = 'osm';
    const map = makeMap();
    map.getLayer.mockImplementation((id: string) => (id === 'grid-line' ? { id } : undefined));
    map.on.mockImplementation((event: string, handler: () => void) => {
      if (event === 'load') handler();
      return map;
    });
    mapLibreMock.state.map = map;

    useMapLibreInit({ current: { nodeName: 'DIV' } } as never);

    expect(map.addSource).toHaveBeenCalledWith(
      'basemap-osm-source',
      expect.objectContaining({
        type: 'raster',
        tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
        attribution: '© OpenStreetMap contributors',
      }),
    );
    expect(map.addLayer).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'basemap-osm', type: 'raster', source: 'basemap-osm-source' }),
      'grid-line',
    );
  });

  it('applies the current 2D camera on load and when view3D is off', () => {
    const map = makeMap();
    map.on.mockImplementation((event: string, handler: () => void) => {
      if (event === 'load') handler();
      return map;
    });
    mapLibreMock.state.map = map;

    useMapLibreInit({ current: { nodeName: 'DIV' } } as never);

    expect(map.jumpTo).toHaveBeenCalledWith({ pitch: 0, bearing: 0 });
    expect(map.easeTo).toHaveBeenCalledWith({ pitch: 0, bearing: 0, duration: 450 });
  });

  it('starts pitched when a remount happens with 3D enabled', () => {
    sceneToolStoreMock.tools.view3D = true;
    const map = makeMap();
    map.on.mockImplementation((event: string, handler: () => void) => {
      if (event === 'load') handler();
      return map;
    });
    mapLibreMock.state.map = map;

    useMapLibreInit({ current: { nodeName: 'DIV' } } as never);

    expect(map.jumpTo).toHaveBeenCalledWith({ pitch: 55, bearing: -20 });
    expect(map.easeTo).toHaveBeenCalledWith({ pitch: 55, bearing: -20, duration: 450 });
  });

  it('does not create a map when the container ref is empty', () => {
    useMapLibreInit({ current: null } as never);

    expect(mapLibreMock.Map).not.toHaveBeenCalled();
  });
});
