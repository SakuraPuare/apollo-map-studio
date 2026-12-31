import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useApolloMapStore } from '@/stores/apolloMapStore';
import { useMapStore } from '@/stores/mapStore';
import { useScenarioStore } from '@/stores/scenarioStore';
import { makeBlankScenario } from '../factory';
import { parseScenario } from '../parse';
import { saveCurrentScenario } from '../scenarioController';

const fileIOMock = vi.hoisted(() => ({ downloadBlob: vi.fn(), pickFile: vi.fn() }));
const mapIOMock = vi.hoisted(() => ({
  exportApolloBin: vi.fn(async () => {}),
  pickAndImportApollo: vi.fn(),
}));

vi.mock('@/io/fileIO', () => fileIOMock);
vi.mock('@/application/mapIO', () => mapIOMock);

type Raw = Record<string, unknown>;
type ScenarioRecord = Record<string, unknown>;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function seedScenario(
  format: 'openscenario' | 'classic',
  mutate?: (scenario: ScenarioRecord, raw: Raw) => void,
): void {
  const blank = makeBlankScenario(format, { simulatorTime: 50 });
  const raw = clone(blank.raw);
  const scenario = raw.scenario as ScenarioRecord;
  mutate?.(scenario, raw);
  const doc = parseScenario(raw);
  useScenarioStore.setState({
    current: { key: 'fidelity', filename: 'source.json', doc, dirty: true },
  });
}

async function exportedScenario(callIndex = 0): Promise<ScenarioRecord> {
  const blob = fileIOMock.downloadBlob.mock.calls[callIndex]![0] as Blob;
  const parsed = JSON.parse(await blob.text()) as { scenario: ScenarioRecord };
  return parsed.scenario;
}

function promptStub(answers: Array<string | null>) {
  const prompt = vi.fn();
  for (const answer of answers) prompt.mockReturnValueOnce(answer);
  vi.stubGlobal('window', { prompt });
  return prompt;
}

function resetStores(): void {
  useScenarioStore.setState({
    current: null,
    projString: null,
    selectedObstacleUid: null,
    selectedTrafficLightUid: null,
    selectedKind: null,
    notice: null,
  });
  useScenarioStore.temporal.getState().clear();
  useApolloMapStore.setState({ info: null });
  useMapStore.setState({ entities: new Map() });
  useMapStore.temporal.getState().clear();
}

beforeEach(() => {
  fileIOMock.downloadBlob.mockReset();
  fileIOMock.pickFile.mockReset();
  mapIOMock.exportApolloBin.mockClear();
  resetStores();
});

afterEach(() => {
  vi.unstubAllGlobals();
  resetStores();
});

describe('scenario export fidelity', () => {
  it('prompts for the filename with the display-title default, sanitizes it, and fills blank fields', async () => {
    seedScenario('openscenario', (_scenario, raw) => {
      raw.descriptionEnTokens = ['  Map Run  '];
    });
    const prompt = promptStub(['  planned/run  ']);

    expect(saveCurrentScenario()).toBe(true);

    expect(prompt).toHaveBeenCalledTimes(1);
    expect(prompt).toHaveBeenCalledWith(expect.any(String), 'Map Run');
    expect(fileIOMock.downloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'planned_run.json');
    const scenario = await exportedScenario();
    expect(scenario.name).toBe('planned_run');
    expect(scenario.roadNetwork).toMatchObject({
      logicFile: { filepath: 'modules/map/data/planned_run' },
    });
    expect(useScenarioStore.getState().current?.dirty).toBe(false);
  });

  it('falls back to the sanitized default filename when the prompt answer is blank', () => {
    seedScenario('openscenario', (_scenario, raw) => {
      raw.descriptionEnTokens = ['Corpus Title'];
    });
    promptStub(['   ']);

    expect(saveCurrentScenario()).toBe(true);

    expect(fileIOMock.downloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'Corpus Title.json');
  });

  it('preserves authored OS scenario name and logicFile filepath across repeated saves', async () => {
    seedScenario('openscenario', (scenario) => {
      scenario.name = 'Authored Scenario';
      (scenario.roadNetwork as ScenarioRecord).logicFile = {
        filepath: 'modules/map/data/authored_map',
      };
    });
    const prompt = promptStub(['renamed_once', 'renamed_twice']);

    expect(saveCurrentScenario()).toBe(true);
    expect(saveCurrentScenario()).toBe(true);

    expect(prompt).toHaveBeenCalledTimes(2);
    expect(fileIOMock.downloadBlob.mock.calls[0]![1]).toBe('renamed_once.json');
    expect(fileIOMock.downloadBlob.mock.calls[1]![1]).toBe('renamed_twice.json');
    for (const callIndex of [0, 1]) {
      const scenario = await exportedScenario(callIndex);
      expect(scenario.name).toBe('Authored Scenario');
      expect(scenario.roadNetwork).toMatchObject({
        logicFile: { filepath: 'modules/map/data/authored_map' },
      });
    }
  });

  it('preserves an authored OS scenario name while filling a missing logicFile object', async () => {
    seedScenario('openscenario', (scenario) => {
      scenario.name = 'Keep My Name';
      delete (scenario.roadNetwork as ScenarioRecord).logicFile;
    });
    promptStub(['filled_path']);

    expect(saveCurrentScenario()).toBe(true);

    const scenario = await exportedScenario();
    expect(scenario.name).toBe('Keep My Name');
    expect(scenario.roadNetwork).toMatchObject({
      logicFile: { filepath: 'modules/map/data/filled_path' },
    });
  });

  it('fills whitespace-only OS name and filepath while preserving non-empty authored values', async () => {
    seedScenario('openscenario', (scenario) => {
      scenario.name = '   ';
      (scenario.roadNetwork as ScenarioRecord).logicFile = { filepath: '  ' };
    });
    promptStub(['fresh']);

    expect(saveCurrentScenario()).toBe(true);

    const scenario = await exportedScenario();
    expect(scenario.name).toBe('fresh');
    expect(scenario.roadNetwork).toMatchObject({
      logicFile: { filepath: 'modules/map/data/fresh' },
    });
  });

  it('preserves authored classic scenario name and mapDir', async () => {
    seedScenario('classic', (scenario) => {
      scenario.name = 'Classic Authored';
      scenario.mapDir = 'modules/map/data/classic_authored';
    });
    promptStub(['classic_renamed']);

    expect(saveCurrentScenario()).toBe(true);

    expect(fileIOMock.downloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'classic_renamed.json');
    const scenario = await exportedScenario();
    expect(scenario.name).toBe('Classic Authored');
    expect(scenario.mapDir).toBe('modules/map/data/classic_authored');
  });

  it('fills a blank or whitespace classic mapDir and missing classic name', async () => {
    seedScenario('classic', (scenario) => {
      delete scenario.name;
      scenario.mapDir = '   ';
    });
    promptStub(['classic_blank']);

    expect(saveCurrentScenario()).toBe(true);

    const scenario = await exportedScenario();
    expect(scenario.name).toBe('classic_blank');
    expect(scenario.mapDir).toBe('modules/map/data/classic_blank');
  });

  it('fills classic mapDir when the scenario omits the mapDir field, preserving authored name', async () => {
    seedScenario('classic', (scenario) => {
      scenario.name = 'Classic Without MapDir';
      delete scenario.mapDir;
    });
    promptStub(['missing_map_dir']);

    expect(saveCurrentScenario()).toBe(true);

    const scenario = await exportedScenario();
    expect(scenario.name).toBe('Classic Without MapDir');
    expect(scenario.mapDir).toBe('modules/map/data/missing_map_dir');
  });

  it('does not download, export the map, or mutate the document when the prompt is cancelled', () => {
    seedScenario('openscenario');
    useApolloMapStore.getState().setImported(
      {
        filename: 'base_map.bin',
        counts: {},
        projString: '+proj=utm +zone=49',
        importedAt: 1,
      },
      null,
    );
    const prompt = promptStub([null]);

    expect(saveCurrentScenario()).toBe(false);

    expect(prompt).toHaveBeenCalledTimes(1);
    expect(fileIOMock.downloadBlob).not.toHaveBeenCalled();
    expect(mapIOMock.exportApolloBin).not.toHaveBeenCalled();
    const current = useScenarioStore.getState().current!;
    expect(current.dirty).toBe(true);
    const scenario = current.doc.raw.scenario as ScenarioRecord;
    expect(scenario.name).toBeUndefined();
    expect((scenario.roadNetwork as ScenarioRecord).logicFile).toMatchObject({ filepath: '' });
  });
});
