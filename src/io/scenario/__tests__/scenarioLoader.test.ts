import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useApolloMapStore } from '@/stores/apolloMapStore';
import { useProjDialogStore } from '@/stores/projDialogStore';
import { useScenarioStore } from '@/stores/scenarioStore';
import { parseScenario } from '../parse';
import {
  closeCurrentScenario,
  loadScenarioFromPicker,
  newScenarioFromUI,
  saveCurrentScenario,
} from '../scenarioController';

const fileIOMock = vi.hoisted(() => ({
  pickFile: vi.fn(),
  downloadBlob: vi.fn(),
}));

vi.mock('@/io/fileIO', () => fileIOMock);

type FakeFile = Pick<File, 'name' | 'size' | 'text'>;

function openRaw(id = 'scenario-loader-open') {
  return {
    id,
    scenario: {
      autoCarInfo: { start: { x: 1, y: 2 }, end: { x: 3, y: 4 } },
      entities: { scenarioObjects: [] },
      storyboard: { init: { actions: { privates: [] } } },
    },
  };
}

function textFile(name: string, body: string, size = body.length) {
  const textSpy = vi.fn(async () => body);
  return {
    file: { name, size, text: textSpy } satisfies FakeFile,
    textSpy,
  };
}

function jsonFile(name: string, json: unknown) {
  return textFile(name, JSON.stringify(json));
}

function seedMapProj(projString = '+proj=utm +zone=50') {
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
  useProjDialogStore.setState({ pending: false, resolver: null });
}

beforeEach(() => {
  vi.clearAllMocks();
  resetStores();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  resetStores();
});

describe('scenarioLoader: loadScenarioFromPicker', () => {
  it('returns null without resolving projection when the picker is cancelled', async () => {
    const requestSpy = vi.spyOn(useProjDialogStore.getState(), 'request').mockResolvedValue('proj');
    fileIOMock.pickFile.mockResolvedValue(null);

    await expect(loadScenarioFromPicker()).resolves.toBeNull();

    expect(fileIOMock.pickFile).toHaveBeenCalledWith(
      'application/json,.json,application/xml,.xosc,.xml,text/xml',
    );
    expect(requestSpy).not.toHaveBeenCalled();
    expect(useScenarioStore.getState().current).toBeNull();
  });

  it('cancels before reading the file when projection selection is cancelled', async () => {
    const picked = jsonFile('valid.json', openRaw('cancelled'));
    vi.spyOn(useProjDialogStore.getState(), 'request').mockResolvedValue(null);
    fileIOMock.pickFile.mockResolvedValue(picked.file);

    await expect(loadScenarioFromPicker()).resolves.toBeNull();

    expect(picked.textSpy).not.toHaveBeenCalled();
    expect(useScenarioStore.getState().current).toBeNull();
  });

  it('loads a recognized scenario and replaces the current one', async () => {
    useApolloMapStore.getState().setImported(
      {
        filename: 'base_map.bin',
        counts: {},
        projString: '+proj=utm +zone=50',
        importedAt: 1,
      },
      null,
    );
    useScenarioStore.getState().newScenario('openscenario', { mapDir: 'previous' });
    const previousKey = useScenarioStore.getState().current!.key;
    const valid = jsonFile('valid.json', openRaw('valid-load'));
    fileIOMock.pickFile.mockResolvedValue(valid.file);

    const result = await loadScenarioFromPicker();

    expect(result).toMatchObject({ ok: true, filename: 'valid.json', diagnostics: 0 });
    const state = useScenarioStore.getState();
    expect(state.projString).toBe('+proj=utm +zone=50');
    expect(state.current).toMatchObject({
      filename: 'valid.json',
      doc: { format: 'openscenario', meta: { id: 'valid-load' } },
      dirty: false,
    });
    expect(state.current!.key).not.toBe(previousKey);
  });

  it('reports malformed, unknown, and oversized files without replacing the current scenario', async () => {
    useApolloMapStore.getState().setImported(
      {
        filename: 'base_map.bin',
        counts: {},
        projString: '+proj=utm +zone=50',
        importedAt: 1,
      },
      null,
    );
    useScenarioStore.getState().newScenario('openscenario', { mapDir: 'keep' });
    const previousKey = useScenarioStore.getState().current!.key;

    const malformed = textFile('malformed.json', '{');
    fileIOMock.pickFile.mockResolvedValueOnce(malformed.file);
    const malformedResult = await loadScenarioFromPicker();
    expect(malformedResult).toMatchObject({ ok: false, filename: 'malformed.json' });
    expect(malformedResult?.failure?.reason).toEqual(expect.any(String));

    const unknown = jsonFile('unknown.json', { scenario: { nope: true } });
    fileIOMock.pickFile.mockResolvedValueOnce(unknown.file);
    const unknownResult = await loadScenarioFromPicker();
    expect(unknownResult).toMatchObject({ ok: false, filename: 'unknown.json' });
    expect(unknownResult?.failure?.reason).toBe('not a recognized scenario file');

    const huge = textFile('huge.json', JSON.stringify(openRaw('huge')), 17 * 1024 * 1024);
    fileIOMock.pickFile.mockResolvedValueOnce(huge.file);
    const hugeResult = await loadScenarioFromPicker();
    expect(hugeResult).toMatchObject({ ok: false, filename: 'huge.json' });
    expect(hugeResult?.failure?.reason).toBe('file too large (17.0 MB > 16 MB)');
    expect(huge.textSpy).not.toHaveBeenCalled();

    expect(useScenarioStore.getState().current!.key).toBe(previousKey);
  });

  it('imports .xosc through the OpenSCENARIO importer and records source metadata', async () => {
    seedMapProj('+proj=utm +zone=50');
    const xml = `<?xml version="1.0"?>
<OpenSCENARIO>
  <FileHeader revMajor="1" revMinor="0" author="" date="" description="xosc-test"/>
  <RoadNetwork><LogicFile filepath="modules/map/data/test_map"/></RoadNetwork>
  <Entities>
    <ScenarioObject name="hero">
      <Vehicle name="v" vehicleCategory="car">
        <BoundingBox><Dimensions length="4" width="2" height="1.5"/></BoundingBox>
      </Vehicle>
    </ScenarioObject>
  </Entities>
  <Storyboard>
    <Init><Actions>
      <Private entityRef="hero"><PrivateAction>
        <TeleportAction><Position><WorldPosition x="1" y="2" h="0"/></Position></TeleportAction>
      </PrivateAction></Private>
    </Actions></Init>
    <StopTrigger/>
  </Storyboard>
</OpenSCENARIO>`;
    fileIOMock.pickFile.mockResolvedValue(textFile('test.xosc', xml).file);

    const result = await loadScenarioFromPicker();

    expect(result).toMatchObject({ ok: true, filename: 'test.xosc' });
    expect(result?.diagnostics).toBeGreaterThan(0);
    const entry = useScenarioStore.getState().current!;
    expect(entry).toMatchObject({ filename: 'test.xosc', sourceKind: 'xosc' });
    expect(entry.doc.format).toBe('openscenario');
    expect(entry.doc.meta.mapDir).toBe('modules/map/data/test_map');
  });

  it('asks before replacing a dirty scenario and keeps it when declined', async () => {
    useScenarioStore.getState().newScenario('openscenario', { mapDir: 'dirty' });
    const dirtyKey = useScenarioStore.getState().current!.key;
    const confirm = vi.fn(() => false);
    vi.stubGlobal('window', { confirm });
    const picked = jsonFile('valid.json', openRaw('next'));
    fileIOMock.pickFile.mockResolvedValue(picked.file);

    await expect(loadScenarioFromPicker()).resolves.toBeNull();

    expect(confirm).toHaveBeenCalledTimes(1);
    expect(picked.textSpy).not.toHaveBeenCalled();
    expect(useScenarioStore.getState().current!.key).toBe(dirtyKey);
  });

  it('replaces a dirty scenario after confirmation', async () => {
    useScenarioStore.getState().newScenario('openscenario', { mapDir: 'dirty' });
    const confirm = vi.fn(() => true);
    vi.stubGlobal('window', { confirm });
    seedMapProj('+proj=utm +zone=50');
    const picked = jsonFile('valid.json', openRaw('next'));
    fileIOMock.pickFile.mockResolvedValue(picked.file);

    const result = await loadScenarioFromPicker();

    expect(confirm).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ ok: true, filename: 'valid.json' });
    expect(useScenarioStore.getState().current!.filename).toBe('valid.json');
  });

  it('prompts for a projection instead of reusing a stale scenario projection without a loaded map', async () => {
    const requestSpy = vi
      .spyOn(useProjDialogStore.getState(), 'request')
      .mockResolvedValue('dialog-proj');
    useScenarioStore.getState().setProjString('stored-proj');
    fileIOMock.pickFile.mockResolvedValue(jsonFile('valid.json', openRaw()).file);

    await expect(loadScenarioFromPicker()).resolves.toMatchObject({ ok: true });

    expect(requestSpy).toHaveBeenCalledTimes(1);
    expect(useScenarioStore.getState().projString).toBe('dialog-proj');
  });
});

describe('scenarioLoader: save/new/close flows', () => {
  it('returns false without a current scenario and downloads the current one when present', async () => {
    expect(saveCurrentScenario()).toBe(false);
    expect(fileIOMock.downloadBlob).not.toHaveBeenCalled();

    const doc = parseScenario(openRaw('save-me'));
    useScenarioStore
      .getState()
      .openScenario({ key: 'scenario-key', filename: 'save-me.json', doc });

    expect(saveCurrentScenario()).toBe(true);
    expect(fileIOMock.downloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'save-me.json');
    const blob = fileIOMock.downloadBlob.mock.calls[0]![0] as Blob;
    await expect(blob.text().then(JSON.parse)).resolves.toMatchObject({ id: 'save-me' });
  });

  it('saves xosc-sourced scenarios as .json Apollo scenario files', () => {
    const doc = parseScenario(openRaw('xosc-save'));
    useScenarioStore
      .getState()
      .openScenario({ key: 'xosc-key', filename: 'sample.xosc', doc, sourceKind: 'xosc' });

    expect(saveCurrentScenario()).toBe(true);
    expect(fileIOMock.downloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'sample.json');
  });

  it('creates a new scenario replacing the current one and cancels cleanly without projection', async () => {
    vi.spyOn(useProjDialogStore.getState(), 'request').mockResolvedValueOnce(null);
    await expect(newScenarioFromUI('openscenario')).resolves.toBe(false);
    expect(useScenarioStore.getState().current).toBeNull();

    useApolloMapStore.getState().setImported(
      {
        filename: 'base_map.bin',
        counts: {},
        projString: '+proj=utm +zone=49',
        importedAt: 1,
      },
      null,
    );

    useScenarioStore.getState().openScenario({
      key: 'previous',
      filename: 'previous.json',
      doc: parseScenario(openRaw('previous')),
    });
    await expect(newScenarioFromUI('classic')).resolves.toBe(true);

    const state = useScenarioStore.getState();
    expect(state.projString).toBe('+proj=utm +zone=49');
    expect(state.current).toMatchObject({
      filename: 'untitled-classic.json',
      doc: { format: 'classic' },
      dirty: true,
    });
    expect(state.current!.key).not.toBe('previous');
  });

  it('closes the current scenario and respects the dirty confirmation', () => {
    expect(closeCurrentScenario()).toBe(false);

    useScenarioStore.getState().newScenario('openscenario', { mapDir: 'dirty' });
    const confirm = vi.fn(() => false);
    vi.stubGlobal('window', { confirm });
    expect(closeCurrentScenario()).toBe(false);
    expect(useScenarioStore.getState().current).not.toBeNull();
    expect(confirm).toHaveBeenCalledTimes(1);

    confirm.mockReturnValue(true);
    expect(closeCurrentScenario()).toBe(true);
    expect(useScenarioStore.getState().current).toBeNull();
  });
});
