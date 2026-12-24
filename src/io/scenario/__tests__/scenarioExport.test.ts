import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useApolloMapStore } from '@/store/apolloMapStore';
import { useScenarioStore } from '@/store/scenarioStore';
import { makeBlankScenario } from '../factory';
import { saveCurrentScenario } from '../scenarioController';

const fileIOMock = vi.hoisted(() => ({ downloadBlob: vi.fn(), pickFile: vi.fn() }));
const mapIOMock = vi.hoisted(() => ({
  exportApolloBin: vi.fn(async () => {}),
  pickAndImportApollo: vi.fn(),
}));

vi.mock('@/io/fileIO', () => fileIOMock);
vi.mock('@/application/mapIO', () => mapIOMock);

function seedScenario() {
  const doc = makeBlankScenario('openscenario', {
    mapDir: 'modules/map/data/old',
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
  it('uses the prompted name for the file, scenario name, logicFile path, and exports the map too', async () => {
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

  it('cancels without downloading when the prompt is dismissed', () => {
    vi.stubGlobal('window', { prompt: vi.fn(() => null) });

    expect(saveCurrentScenario()).toBe(false);
    expect(fileIOMock.downloadBlob).not.toHaveBeenCalled();
    expect(mapIOMock.exportApolloBin).not.toHaveBeenCalled();
  });
});
