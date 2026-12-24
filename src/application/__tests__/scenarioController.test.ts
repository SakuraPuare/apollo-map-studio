import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useApolloMapStore } from '@/store/apolloMapStore';
import { useOpenDriveStore } from '@/store/openDriveStore';
import { useProjDialogStore } from '@/store/projDialogStore';
import { useScenarioStore } from '@/store/scenarioStore';
import { useUIStore } from '@/store/uiStore';
import { UNTITLED_SCENARIO_FILENAME, makeBlankScenario } from '@/io/scenario/factory';
import {
  closeCurrentScenario,
  ensureScenarioDocument,
  ensureScenarioProjection,
  loadScenarioFromFile,
  newScenarioFromUI,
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

  it('is a no-op when a scenario is already open', async () => {
    const doc = makeBlankScenario('classic', { mapDir: 'keep' });
    useScenarioStore.setState({
      current: { key: 'keep', filename: 'keep.json', doc, dirty: true },
    });

    await expect(ensureScenarioDocument()).resolves.toBe(true);

    expect(useScenarioStore.getState().current).toMatchObject({
      key: 'keep',
      filename: 'keep.json',
      dirty: true,
    });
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
});

describe('newScenarioFromUI / closeCurrentScenario mode transitions', () => {
  it('switches to scene mode when a new scenario is created', async () => {
    useScenarioStore.getState().setProjString(MAP_PROJ);

    await expect(newScenarioFromUI('openscenario')).resolves.toBe(true);

    expect(useScenarioStore.getState().current).not.toBeNull();
    expect(useUIStore.getState().appMode).toBe('scene');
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
