import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useApolloMapStore } from '@/stores/apolloMapStore';
import { useOpenDriveStore } from '@/stores/openDriveStore';
import { useProjDialogStore } from '@/stores/projDialogStore';
import { useScenarioStore } from '@/stores/scenarioStore';
import { useUIStore } from '@/stores/uiStore';
import { UNTITLED_SCENARIO_FILENAME, makeBlankScenario } from '@/io/scenario/factory';
import {
  closeCurrentScenario,
  describeLoadedMap,
  describeScenarioMapDeclaration,
  ensureScenarioDocument,
  ensureScenarioProjection,
  loadScenarioFromFile,
  newScenarioFromUI,
  referenceMapStatus,
} from '../scenarioController';

const fileIOMock = vi.hoisted(() => ({
  pickFile: vi.fn(),
  downloadBlob: vi.fn(),
}));

vi.mock('@/io/fileIO', () => fileIOMock);

const MAP_PROJ = '+proj=utm +zone=50';

function openRaw(id = 'scenario-open') {
  return {
    id,
    scenario: {
      autoCarInfo: { start: { x: 1, y: 2 }, end: { x: 3, y: 4 } },
      entities: { scenarioObjects: [] },
      storyboard: { init: { actions: { privates: [] } } },
    },
  };
}

function scenarioFile(name: string, body: string) {
  const textSpy = vi.fn(async () => body);
  const file = new File([body], name, { type: 'application/json' });
  Object.defineProperty(file, 'text', { value: textSpy, configurable: true });
  return { file, textSpy };
}

function seedMapProj(projString = MAP_PROJ) {
  useApolloMapStore
    .getState()
    .setImported({ filename: 'base_map.bin', counts: {}, projString, importedAt: 1 }, null);
}

function seedLoadedMap(
  filename = 'Xh_2026_contest.bin',
  header: Record<string, unknown> | null = null,
  projString = MAP_PROJ,
) {
  useApolloMapStore
    .getState()
    .setImported({ filename, counts: {}, projString, importedAt: 1 }, null, header);
}

function resetStores() {
  useScenarioStore.setState({
    current: null,
    projString: null,
    selectedObstacleUid: null,
    selectedTrafficLightUid: null,
    selectedKind: null,
    notice: null,
  });
  useScenarioStore.temporal.getState().clear();
  useApolloMapStore.getState().clear();
  useOpenDriveStore.getState().clear();
  useProjDialogStore.setState({ pending: false, resolver: null });
  useUIStore.setState({ appMode: 'drawing' });
}

beforeEach(() => {
  vi.clearAllMocks();
  resetStores();
});

afterEach(() => {
  vi.restoreAllMocks();
  resetStores();
});

describe('ensureScenarioDocument', () => {
  it('creates a clean untitled openscenario when none is open, without prompting or switching mode', async () => {
    const requestSpy = vi
      .spyOn(useProjDialogStore.getState(), 'request')
      .mockResolvedValue('dialog-proj');

    await expect(ensureScenarioDocument()).resolves.toBe(true);

    expect(requestSpy).not.toHaveBeenCalled();
    const state = useScenarioStore.getState();
    expect(state.current).toMatchObject({
      filename: UNTITLED_SCENARIO_FILENAME,
      dirty: false,
      doc: { format: 'openscenario' },
    });
    expect(useUIStore.getState().appMode).toBe('drawing');
  });

  it('inherits the loaded map projection', async () => {
    seedMapProj();

    await ensureScenarioDocument();

    expect(useScenarioStore.getState().projString).toBe(MAP_PROJ);
  });

  it('seeds mapId and logicFile.filepath from the loaded Apollo map', async () => {
    seedLoadedMap('Xh_2026_contest.bin', {
      version: 'xh_2026_contest-6',
      mapId: '69d51ffd0e41e1217f2fda19',
    });

    await ensureScenarioDocument();

    const doc = useScenarioStore.getState().current!.doc;
    expect(doc.meta.mapDir).toBe('modules/map/data/Xh_2026_contest');
    expect(doc.meta.mapId).toBe('69d51ffd0e41e1217f2fda19');
    expect(doc.raw.mapId).toBe('69d51ffd0e41e1217f2fda19');
    const scenario = doc.raw.scenario as {
      roadNetwork?: { logicFile?: { filepath?: string } };
    };
    expect(scenario.roadNetwork?.logicFile?.filepath).toBe('modules/map/data/Xh_2026_contest');
  });

  it('derives mapDir from header.version bytes for a generic base_map.bin import', async () => {
    seedLoadedMap('base_map.bin', {
      version: new TextEncoder().encode('xh_2026_contest-6'),
      editor_meta: { mapId: '69d51ffd0e41e1217f2fda19' },
    });

    await ensureScenarioDocument();

    const doc = useScenarioStore.getState().current!.doc;
    expect(doc.meta.mapDir).toBe('modules/map/data/xh_2026_contest');
    expect(doc.meta.mapId).toBe('69d51ffd0e41e1217f2fda19');
  });

  it('seeds the reference map binding from an OpenDRIVE sidecar', async () => {
    useOpenDriveStore.getState().setLoaded({
      document: null,
      resolver: null,
      filename: 'test_map.xodr',
      projString: MAP_PROJ,
      diagnostics: [],
    });

    await ensureScenarioDocument();

    const state = useScenarioStore.getState();
    const doc = state.current!.doc;
    expect(state.projString).toBe(MAP_PROJ);
    expect(doc.meta.mapDir).toBe('modules/map/data/test_map');
    expect(doc.meta.mapId).toBeUndefined();
    expect(doc.raw.mapId).toBe('');
  });

  it('is a no-op when a scenario is already open', async () => {
    const doc = makeBlankScenario('classic', { mapDir: 'keep', mapId: 'keep-id' });
    useScenarioStore.setState({
      current: { key: 'keep', filename: 'keep.json', doc, dirty: true },
    });
    seedLoadedMap('Other_Map.bin', { mapId: 'other-id' });

    await expect(ensureScenarioDocument()).resolves.toBe(true);

    const current = useScenarioStore.getState().current!;
    expect(current).toMatchObject({
      key: 'keep',
      filename: 'keep.json',
      dirty: true,
    });
    expect(current.doc.meta).toMatchObject({ mapDir: 'keep', mapId: 'keep-id' });
    expect((current.doc.raw.scenario as { mapDir?: string }).mapDir).toBe('keep');
    expect(current.doc.raw.mapId).toBe('keep-id');
  });

  it('prefers the loaded map projection over a stale scenario projection', async () => {
    useScenarioStore.getState().setProjString('stale-proj');
    seedLoadedMap();

    await ensureScenarioDocument();

    expect(useScenarioStore.getState().projString).toBe(MAP_PROJ);
  });
});

describe('ensureScenarioProjection', () => {
  it('passes through an existing scenario projection without opening the dialog', async () => {
    const requestSpy = vi.spyOn(useProjDialogStore.getState(), 'request');
    useScenarioStore.getState().setProjString('stored-proj');

    await expect(ensureScenarioProjection()).resolves.toBe(true);

    expect(requestSpy).not.toHaveBeenCalled();
    expect(useScenarioStore.getState().projString).toBe('stored-proj');
  });

  it('falls back to the loaded map projection without opening the dialog', async () => {
    const requestSpy = vi.spyOn(useProjDialogStore.getState(), 'request');
    seedMapProj();

    await expect(ensureScenarioProjection()).resolves.toBe(true);

    expect(requestSpy).not.toHaveBeenCalled();
    expect(useScenarioStore.getState().projString).toBe(MAP_PROJ);
  });

  it('requests the projection dialog when no map projection is available', async () => {
    const requestSpy = vi
      .spyOn(useProjDialogStore.getState(), 'request')
      .mockResolvedValue('dialog-proj');

    await expect(ensureScenarioProjection()).resolves.toBe(true);

    expect(requestSpy).toHaveBeenCalledTimes(1);
    expect(useScenarioStore.getState().projString).toBe('dialog-proj');
  });

  it('returns false and leaves the projection unset when the dialog is cancelled', async () => {
    vi.spyOn(useProjDialogStore.getState(), 'request').mockResolvedValue(null);

    await expect(ensureScenarioProjection()).resolves.toBe(false);

    expect(useScenarioStore.getState().projString).toBeNull();
  });
});

describe('loadScenarioFromFile', () => {
  it('loads a scenario, sets its projection, and switches to scene mode', async () => {
    seedMapProj();
    const { file } = scenarioFile('valid.json', JSON.stringify(openRaw('valid-load')));

    const result = await loadScenarioFromFile(file);

    expect(result).toMatchObject({ ok: true, filename: 'valid.json', diagnostics: 0 });
    const state = useScenarioStore.getState();
    expect(state.projString).toBe(MAP_PROJ);
    expect(state.current).toMatchObject({
      filename: 'valid.json',
      dirty: false,
      doc: { format: 'openscenario', meta: { id: 'valid-load' } },
    });
    expect(useUIStore.getState().appMode).toBe('scene');
  });

  it('returns a failure without replacing the scenario or switching mode on malformed JSON', async () => {
    seedMapProj();
    const { file } = scenarioFile('malformed.json', '{');

    const result = await loadScenarioFromFile(file);

    expect(result).toMatchObject({ ok: false, filename: 'malformed.json', diagnostics: 0 });
    expect(result?.failure?.reason).toEqual(expect.any(String));
    expect(useScenarioStore.getState().current).toBeNull();
    expect(useUIStore.getState().appMode).toBe('drawing');
  });

  it('does not overwrite a loaded scenario declared map binding', async () => {
    seedLoadedMap('Other_Map.bin', { mapId: 'loaded-id' });
    const raw = openRaw('authored-load') as Record<string, unknown>;
    raw.mapId = 'authored-map-id';
    (raw.scenario as Record<string, unknown>).roadNetwork = {
      logicFile: { filepath: 'modules/map/data/Authored_Map' },
    };
    const { file } = scenarioFile('authored.json', JSON.stringify(raw));

    await expect(loadScenarioFromFile(file)).resolves.toMatchObject({ ok: true });

    const doc = useScenarioStore.getState().current!.doc;
    expect(doc.meta.mapDir).toBe('modules/map/data/Authored_Map');
    expect(doc.meta.mapId).toBe('authored-map-id');
    expect(doc.raw.mapId).toBe('authored-map-id');
  });

  it('uses the loaded map projection over a stale scenario projection when switching scenarios', async () => {
    useScenarioStore.getState().setProjString('stale-proj');
    seedLoadedMap();
    const { file } = scenarioFile('valid.json', JSON.stringify(openRaw('switch-proj')));

    await expect(loadScenarioFromFile(file)).resolves.toMatchObject({ ok: true });

    expect(useScenarioStore.getState().projString).toBe(MAP_PROJ);
  });

  it('prompts for a projection instead of reusing the previous scenario projection without a map', async () => {
    useScenarioStore.getState().setProjString('stale-proj');
    const requestSpy = vi
      .spyOn(useProjDialogStore.getState(), 'request')
      .mockResolvedValue('dialog-proj');
    const { file } = scenarioFile('valid.json', JSON.stringify(openRaw('no-map-proj')));

    await expect(loadScenarioFromFile(file)).resolves.toMatchObject({ ok: true });

    expect(requestSpy).toHaveBeenCalledTimes(1);
    expect(useScenarioStore.getState().projString).toBe('dialog-proj');
  });
});

describe('newScenarioFromUI / closeCurrentScenario mode transitions', () => {
  it('switches to scene mode when a new scenario is created', async () => {
    useScenarioStore.getState().setProjString(MAP_PROJ);

    await expect(newScenarioFromUI('openscenario')).resolves.toBe(true);

    expect(useScenarioStore.getState().current).not.toBeNull();
    expect(useUIStore.getState().appMode).toBe('scene');
  });

  it('seeds mapId and mapDir when creating an explicit new OpenSCENARIO with a loaded map', async () => {
    seedLoadedMap('Xh_2026_contest.bin', {
      version: 'xh_2026_contest-6',
      mapId: '69d51ffd0e41e1217f2fda19',
    });

    await expect(newScenarioFromUI('openscenario')).resolves.toBe(true);

    const doc = useScenarioStore.getState().current!.doc;
    expect(doc.meta.mapDir).toBe('modules/map/data/Xh_2026_contest');
    expect(doc.meta.mapId).toBe('69d51ffd0e41e1217f2fda19');
    const scenario = doc.raw.scenario as {
      roadNetwork?: { logicFile?: { filepath?: string } };
    };
    expect(scenario.roadNetwork?.logicFile?.filepath).toBe('modules/map/data/Xh_2026_contest');
  });

  it('seeds mapDir on classic new scenarios and prefers the loaded map projection', async () => {
    useScenarioStore.getState().setProjString('stale-proj');
    seedLoadedMap('Xh_2026_contest.bin', { version: 'xh_2026_contest-6' });

    await expect(newScenarioFromUI('classic')).resolves.toBe(true);

    const state = useScenarioStore.getState();
    const doc = state.current!.doc;
    expect(state.projString).toBe(MAP_PROJ);
    expect(doc.meta.mapDir).toBe('modules/map/data/Xh_2026_contest');
    expect((doc.raw.scenario as { mapDir?: string }).mapDir).toBe(
      'modules/map/data/Xh_2026_contest',
    );
  });

  it('switches back to drawing mode when the scenario is closed in scene mode', () => {
    useScenarioStore.getState().openScenario({
      key: 'close-me',
      filename: 'close-me.json',
      doc: makeBlankScenario('openscenario'),
    });
    useUIStore.setState({ appMode: 'scene' });

    expect(closeCurrentScenario()).toBe(true);

    expect(useScenarioStore.getState().current).toBeNull();
    expect(useUIStore.getState().appMode).toBe('drawing');
  });
});

describe('reference map binding helpers', () => {
  it('describes a loaded map from header version bytes and editor meta mapId', () => {
    const loaded = describeLoadedMap(
      { filename: 'base_map.bin', counts: {}, projString: MAP_PROJ, importedAt: 1 },
      {
        version: new TextEncoder().encode('xh_2026_contest-6'),
        editor_meta: { mapId: '69d51ffd0e41e1217f2fda19' },
      },
      null,
    );

    expect(loaded).toEqual({
      filename: 'base_map.bin',
      names: ['xh_2026_contest'],
      mapId: '69d51ffd0e41e1217f2fda19',
    });
  });

  it('prefers a non-generic imported filename over header.version', () => {
    const loaded = describeLoadedMap(
      { filename: 'My_Map.bin', counts: {}, projString: MAP_PROJ, importedAt: 1 },
      { version: '1.4' },
      null,
    );

    expect(loaded?.names).toEqual(['My_Map']);
  });

  it('falls back to the generic filename base when header.version is numeric', () => {
    const loaded = describeLoadedMap(
      { filename: 'base_map.bin', counts: {}, projString: MAP_PROJ, importedAt: 1 },
      { version: '1.4' },
      null,
    );

    expect(loaded?.names).toEqual(['base_map']);
  });

  it('describes declared map bindings from OpenSCENARIO and classic raw fields', () => {
    const os = makeBlankScenario('openscenario', {
      mapDir: 'modules/map/data/Xh_2026_contest',
      mapId: '69d51ffd0e41e1217f2fda19',
    });
    const classic = makeBlankScenario('classic', { mapDir: 'modules/map/data/Classic_Map' });

    expect(describeScenarioMapDeclaration(os)).toEqual({
      mapDir: 'modules/map/data/Xh_2026_contest',
      mapId: '69d51ffd0e41e1217f2fda19',
    });
    expect(describeScenarioMapDeclaration(classic)).toEqual({
      mapDir: 'modules/map/data/Classic_Map',
      mapId: null,
    });
    expect(describeScenarioMapDeclaration(makeBlankScenario('openscenario'))).toBeNull();
  });

  it('compares declared and loaded maps by name case-insensitively and by mapId', () => {
    const loadedBaseMap = describeLoadedMap(
      { filename: 'base_map.bin', counts: {}, projString: MAP_PROJ, importedAt: 1 },
      { version: 'xh_2026_contest-6' },
      null,
    );
    const loadedOtherMap = describeLoadedMap(
      { filename: 'base_map.bin', counts: {}, projString: MAP_PROJ, importedAt: 1 },
      { version: 'xh_2025_gs_contest' },
      null,
    );
    const declared = { mapDir: 'modules/map/data/Xh_2026_contest', mapId: null };

    expect(referenceMapStatus(null, null)).toBe('undeclared');
    expect(referenceMapStatus(loadedBaseMap, null)).toBe('undeclared');
    expect(referenceMapStatus(null, declared)).toBe('unloaded');
    expect(referenceMapStatus(loadedBaseMap, declared)).toBe('match');
    expect(referenceMapStatus(loadedOtherMap, declared)).toBe('mismatch');
  });

  it('treats mapId as authoritative when both sides declare one', () => {
    const loadedById = describeLoadedMap(
      { filename: 'other_name.bin', counts: {}, projString: MAP_PROJ, importedAt: 1 },
      { mapId: 'ABC123' },
      null,
    );
    const loadedConflictingId = describeLoadedMap(
      { filename: 'Xh_2026_contest.bin', counts: {}, projString: MAP_PROJ, importedAt: 1 },
      { mapId: 'different-id' },
      null,
    );
    const declared = { mapDir: 'modules/map/data/Xh_2026_contest', mapId: 'abc123' };

    expect(referenceMapStatus(loadedById, declared)).toBe('match');
    expect(referenceMapStatus(loadedConflictingId, declared)).toBe('mismatch');
  });

  it('flags a projection mismatch even when the map identity matches', () => {
    const loaded = describeLoadedMap(
      { filename: 'base_map.bin', counts: {}, projString: MAP_PROJ, importedAt: 1 },
      { version: 'xh_2026_contest-6' },
      null,
    );
    const declared = { mapDir: 'modules/map/data/Xh_2026_contest', mapId: null };

    expect(
      referenceMapStatus(loaded, declared, {
        scenarioProjString: '+proj=utm +zone=50',
        loadedProjString: '+proj=utm +zone=10',
      }),
    ).toBe('mismatch');
    expect(
      referenceMapStatus(loaded, declared, {
        scenarioProjString: '+proj=utm +zone=50',
        loadedProjString: '+proj=utm +zone=50',
      }),
    ).toBe('match');
  });

  it('uses map bounds to verify identity when the imported filename is a generic base_map', () => {
    const loaded = describeLoadedMap(
      { filename: 'base_map.bin', counts: {}, projString: MAP_PROJ, importedAt: 1 },
      { version: '1.4' },
      null,
    );
    const declared = { mapDir: 'modules/map/data/san_mateo', mapId: null };
    const mapBounds: [[number, number], [number, number]] = [
      [-122.4, 37.4],
      [-122.0, 37.7],
    ];

    expect(loaded?.names).toEqual(['base_map']);
    expect(referenceMapStatus(loaded, declared)).toBe('unknown');
    expect(
      referenceMapStatus(loaded, declared, {
        scenarioBounds: [
          [-122.3, 37.5],
          [-122.2, 37.6],
        ],
        mapBounds,
      }),
    ).toBe('match');
    expect(
      referenceMapStatus(loaded, declared, {
        scenarioBounds: [
          [-117.0, 37.5],
          [-116.9, 37.6],
        ],
        mapBounds,
      }),
    ).toBe('mismatch');
  });
});
