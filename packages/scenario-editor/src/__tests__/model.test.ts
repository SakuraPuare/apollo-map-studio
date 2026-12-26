import { describe, expect, it } from 'vitest';
import { serializeScenario } from '@/io/scenario/serialize';
import {
  buildScenarioSavePayload,
  copyMapBytes,
  createBlankScenarioDoc,
  createScenarioDocForProps,
  mapImportFilename,
  resolveScenarioFormat,
  scenarioSessionFilename,
} from '../model';
import { editorStrings, normalizeEditorLocale } from '../strings';

const classicRaw = {
  id: 'classic-1',
  mapId: 'map-1',
  scenario: {
    mapDir: '',
    agent: [],
    trafficLights: [],
    simulatorTime: 42,
    start: { x: 0, y: 0 },
    end: { x: 10, y: 0 },
  },
};

const openScenarioRaw = {
  id: 'os-1',
  mapId: 'map-1',
  scenario: {
    roadNetwork: { logicFile: { filepath: '' }, trafficLights: [] },
    entities: { scenarioObjects: [] },
    storyboard: {
      init: { actions: { privates: [] } },
      stories: [],
      stopTrigger: {
        conditionGroups: [
          {
            conditions: [
              {
                conditionEdge: 'none',
                name: 'end',
                byValueCondition: {
                  simulationTimeCondition: { rule: 'greaterOrEqual', value: 12 },
                },
              },
            ],
          },
        ],
      },
    },
    autoCarInfo: { routingRequest: { waypoint: [] } },
  },
};

describe('resolveScenarioFormat', () => {
  it('uses an explicit scenario format before content detection', () => {
    expect(resolveScenarioFormat({ raw: openScenarioRaw, format: 'classic' })).toBe('classic');
    expect(resolveScenarioFormat({ raw: classicRaw, format: 'openscenario' })).toBe('openscenario');
  });

  it('detects classic and openscenario raw payloads', () => {
    expect(resolveScenarioFormat({ raw: classicRaw })).toBe('classic');
    expect(resolveScenarioFormat({ raw: openScenarioRaw })).toBe('openscenario');
  });

  it('falls back to defaultFormat and then openscenario', () => {
    expect(resolveScenarioFormat(null, 'classic')).toBe('classic');
    expect(resolveScenarioFormat({ raw: { notScenario: true } }, 'classic')).toBe('classic');
    expect(resolveScenarioFormat(null, undefined)).toBe('openscenario');
    expect(resolveScenarioFormat(null, 'bogus')).toBe('openscenario');
  });
});

describe('createScenarioDocForProps', () => {
  it('creates a blank openscenario doc by default when scenario is absent', () => {
    const result = createScenarioDocForProps({
      scenario: null,
      context: { mapId: 'map-1', mapDir: 'modules/map/data/map-1' },
    });
    expect(result.failed).toBe(false);
    expect(result.format).toBe('openscenario');
    expect(result.doc.format).toBe('openscenario');
    expect(result.doc.obstacles).toEqual([]);
    expect(result.doc.ego.start).toBeUndefined();
    const scenario = (result.doc.raw as { scenario: Record<string, unknown> }).scenario;
    expect(scenario.roadNetwork).toBeTruthy();
    expect((scenario.roadNetwork as { logicFile: { filepath: string } }).logicFile.filepath).toBe(
      'modules/map/data/map-1',
    );
  });

  it('honors defaultFormat for a blank classic scenario', () => {
    const result = createScenarioDocForProps({ scenario: null, defaultFormat: 'classic' });
    expect(result.format).toBe('classic');
    expect(result.doc.format).toBe('classic');
    const scenario = (result.doc.raw as { scenario: Record<string, unknown> }).scenario;
    expect(Array.isArray(scenario.agent)).toBe(true);
    expect(scenario.trafficLights).toEqual([]);
  });

  it('parses a supplied classic scenario raw', () => {
    const result = createScenarioDocForProps({
      scenario: { name: 'Classic demo', raw: classicRaw, format: 'classic' },
    });
    expect(result.failed).toBe(false);
    expect(result.format).toBe('classic');
    expect(result.doc.meta.id).toBe('classic-1');
    expect(result.doc.meta.simulatorTime).toBe(42);
    expect(result.doc.ego.end).toEqual({ x: 10, y: 0 });
  });

  it('parses a supplied openscenario scenario raw', () => {
    const result = createScenarioDocForProps({
      scenario: { name: 'OS demo', raw: openScenarioRaw, format: 'openscenario' },
    });
    expect(result.failed).toBe(false);
    expect(result.format).toBe('openscenario');
    expect(result.doc.meta.id).toBe('os-1');
    expect(result.doc.meta.simulatorTime).toBe(12);
  });

  it('falls back to a blank doc and reports failure for unparseable raw', () => {
    const result = createScenarioDocForProps({
      scenario: { name: 'Broken', raw: { nope: true }, format: 'classic' },
    });
    expect(result.failed).toBe(true);
    expect(result.format).toBe('classic');
    expect(result.doc.format).toBe('classic');
    expect(result.doc.obstacles).toEqual([]);
  });
});

describe('buildScenarioSavePayload', () => {
  it('serializes the openscenario doc and trims name/description', () => {
    const doc = createBlankScenarioDoc('openscenario', {
      mapId: 'map-1',
      mapDir: 'modules/map/data/map-1',
    });
    const payload = buildScenarioSavePayload({
      name: '  My scenario  ',
      description: '  A demo  ',
      doc,
    });
    expect(payload.name).toBe('My scenario');
    expect(payload.description).toBe('A demo');
    expect(payload.format).toBe('openscenario');
    expect(payload.raw).toEqual(serializeScenario(doc));
  });

  it('omits an empty description and preserves the classic format', () => {
    const doc = createBlankScenarioDoc('classic');
    const payload = buildScenarioSavePayload({ name: 'Classic', description: '   ', doc });
    expect(payload.format).toBe('classic');
    expect(Object.prototype.hasOwnProperty.call(payload, 'description')).toBe(false);
    expect(payload.raw).toEqual(serializeScenario(doc));
  });

  it('reflects edits made to the normalized document in raw', () => {
    const doc = createBlankScenarioDoc('openscenario');
    doc.ego.start = { x: 1, y: 2 };
    doc.ego.end = { x: 3, y: 4 };
    const payload = buildScenarioSavePayload({ name: 'Edited', doc });
    const scenario = (payload.raw as { scenario: Record<string, unknown> }).scenario;
    const autoCar = scenario.autoCarInfo as {
      start?: { x: number; y: number };
      end?: { x: number; y: number };
    };
    expect(autoCar.start).toMatchObject({ x: 1, y: 2 });
    expect(autoCar.end).toMatchObject({ x: 3, y: 4 });
  });
});

describe('map and session helpers', () => {
  it('builds a safe import filename from the map name and format', () => {
    expect(mapImportFilename({ name: 'sunnyvale', format: 'bin' })).toBe('sunnyvale.bin');
    expect(mapImportFilename({ name: 'demo.base_map.txt', format: 'txt' })).toBe(
      'demo.base_map.txt',
    );
    expect(mapImportFilename({ name: '  ', format: 'bin' })).toBe('base_map.bin');
    expect(mapImportFilename({ name: 'a/b c', format: 'txt' })).toBe('a_b_c.txt');
  });

  it('copies base_map bytes so worker transfer cannot detach caller data', () => {
    const source = new Uint8Array([1, 2, 3, 4]);
    const copy = copyMapBytes({ baseMap: source });
    expect(Array.from(copy)).toEqual([1, 2, 3, 4]);
    expect(copy).not.toBe(source);
    copy[0] = 9;
    expect(source[0]).toBe(1);

    const buffer = new ArrayBuffer(3);
    new Uint8Array(buffer).set([7, 8, 9]);
    const fromBuffer = copyMapBytes({ baseMap: buffer });
    expect(Array.from(fromBuffer)).toEqual([7, 8, 9]);
    expect(fromBuffer.buffer).not.toBe(buffer);
  });

  it('names scenario sessions from the provided name or format', () => {
    expect(scenarioSessionFilename('Demo', 'classic')).toBe('Demo.json');
    expect(scenarioSessionFilename('demo.xosc', 'classic')).toBe('demo.xosc');
    expect(scenarioSessionFilename('  ', 'openscenario')).toBe('untitled-openscenario.json');
  });
});

describe('locale helpers', () => {
  it('normalizes zh/en locales and exposes localized labels', () => {
    expect(normalizeEditorLocale('zh', 'en')).toBe('zh');
    expect(normalizeEditorLocale('zh-CN', 'en')).toBe('zh');
    expect(normalizeEditorLocale('en-US', 'zh-CN')).toBe('en');
    expect(normalizeEditorLocale(undefined, 'zh-CN')).toBe('zh');
    expect(editorStrings('en').save).toBe('Save');
    expect(editorStrings('zh').save).toBe('保存');
  });

  it('exposes localized 3D view and trafficFlow labels', () => {
    expect(editorStrings('zh').view3D).toBe('3D 视角');
    expect(editorStrings('zh').trafficFlowLabel).toBe('跟随交通流 (trafficFlow)');
    expect(editorStrings('en').view3D).toBe('3D view');
    expect(editorStrings('en').trafficFlowLabel).toContain('trafficFlow');
  });
});
