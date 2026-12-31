import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useApolloMapStore } from '@/stores/apolloMapStore';
import { useScenarioStore } from '@/stores/scenarioStore';
import { makeBlankScenario } from '../factory';
import { saveCurrentScenario } from '../scenarioController';

const fileIOMock = vi.hoisted(() => ({ downloadBlob: vi.fn(), pickFile: vi.fn() }));
const mapIOMock = vi.hoisted(() => ({
  exportApolloBin: vi.fn(async () => {}),
  pickAndImportApollo: vi.fn(),
}));

vi.mock('@/io/fileIO', () => fileIOMock);
vi.mock('@/application/mapIO', () => mapIOMock);

function seedScenario(opts?: { mapDir?: string }) {
  const doc = makeBlankScenario('openscenario', {
    mapDir: opts?.mapDir ?? '',
    simulatorTime: 50,
  });
  useScenarioStore.setState({
    current: { key: 'k', filename: 'old.json', doc, dirty: true },
  });
}

beforeEach(() => {
  fileIOMock.downloadBlob.mockReset();
  mapIOMock.exportApolloBin.mockClear();
  seedScenario();
});

afterEach(() => {
  vi.unstubAllGlobals();
  useScenarioStore.setState({ current: null });
  useApolloMapStore.setState({ info: null });
});

describe('scenario export naming', () => {
  it('fills a blank scenario name and empty logicFile path with the prompted name', async () => {
    vi.stubGlobal('window', { prompt: vi.fn(() => 'Xh_2026_contest') });
    useApolloMapStore
      .getState()
      .setImported(
        { filename: 'base_map.bin', counts: {}, projString: '+proj=utm +zone=49', importedAt: 1 },
        null,
      );

    expect(saveCurrentScenario()).toBe(true);

    expect(fileIOMock.downloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'Xh_2026_contest.json');
    const blob = fileIOMock.downloadBlob.mock.calls[0]![0] as Blob;
    const exported = JSON.parse(await blob.text()) as {
      scenario: { name?: string; roadNetwork: { logicFile: { filepath: string } } };
    };
    expect(exported.scenario.name).toBe('Xh_2026_contest');
    expect(exported.scenario.roadNetwork.logicFile.filepath).toBe(
      'modules/map/data/Xh_2026_contest',
    );
    expect(mapIOMock.exportApolloBin).toHaveBeenCalledTimes(1);
    expect(useScenarioStore.getState().current?.dirty).toBe(false);
  });

  it('preserves an authored scenario name and OS logicFile filepath while using the prompted filename', async () => {
    seedScenario({ mapDir: 'modules/map/data/authored_map' });
    const current = useScenarioStore.getState().current!;
    current.doc.raw.scenario = {
      ...(current.doc.raw.scenario as Record<string, unknown>),
      name: 'Authored Scenario',
    };
    vi.stubGlobal('window', { prompt: vi.fn(() => 'renamed') });

    expect(saveCurrentScenario()).toBe(true);

    expect(fileIOMock.downloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'renamed.json');
    const blob = fileIOMock.downloadBlob.mock.calls[0]![0] as Blob;
    const exported = JSON.parse(await blob.text()) as {
      scenario: { name?: string; roadNetwork: { logicFile: { filepath: string } } };
    };
    expect(exported.scenario.name).toBe('Authored Scenario');
    expect(exported.scenario.roadNetwork.logicFile.filepath).toBe('modules/map/data/authored_map');
  });

  it('preserves a classic authored mapDir while filling a blank one', async () => {
    vi.stubGlobal('window', { prompt: vi.fn(() => 'classic_renamed') });

    const classic = makeBlankScenario('classic', { mapDir: 'modules/map/data/classic_authored' });
    useScenarioStore.setState({
      current: { key: 'c', filename: 'classic.json', doc: classic, dirty: true },
    });
    expect(saveCurrentScenario()).toBe(true);
    let blob = fileIOMock.downloadBlob.mock.calls[0]![0] as Blob;
    let exported = JSON.parse(await blob.text()) as {
      scenario: { mapDir?: string; name?: string };
    };
    expect(exported.scenario.mapDir).toBe('modules/map/data/classic_authored');
    expect(exported.scenario.name).toBeUndefined();

    fileIOMock.downloadBlob.mockClear();
    const blankClassic = makeBlankScenario('classic');
    useScenarioStore.setState({
      current: { key: 'c2', filename: 'classic2.json', doc: blankClassic, dirty: true },
    });
    expect(saveCurrentScenario()).toBe(true);
    blob = fileIOMock.downloadBlob.mock.calls[0]![0] as Blob;
    exported = JSON.parse(await blob.text()) as {
      scenario: { mapDir?: string; name?: string };
    };
    expect(exported.scenario.mapDir).toBe('modules/map/data/classic_renamed');
    expect(exported.scenario.name).toBe('classic_renamed');
  });

  it('does not add scenario.name when an authored OS logicFile filepath is preserved', async () => {
    seedScenario({ mapDir: 'modules/map/data/authored_map' });
    vi.stubGlobal('window', { prompt: vi.fn(() => 'renamed') });

    expect(saveCurrentScenario()).toBe(true);

    const blob = fileIOMock.downloadBlob.mock.calls[0]![0] as Blob;
    const exported = JSON.parse(await blob.text()) as {
      scenario: { name?: string; roadNetwork: { logicFile: { filepath: string } } };
    };
    expect(exported.scenario.name).toBeUndefined();
    expect(exported.scenario.roadNetwork.logicFile.filepath).toBe('modules/map/data/authored_map');
  });

  it('cancels without downloading when the prompt is dismissed', () => {
    vi.stubGlobal('window', { prompt: vi.fn(() => null) });

    expect(saveCurrentScenario()).toBe(false);
    expect(fileIOMock.downloadBlob).not.toHaveBeenCalled();
    expect(mapIOMock.exportApolloBin).not.toHaveBeenCalled();
  });
});
