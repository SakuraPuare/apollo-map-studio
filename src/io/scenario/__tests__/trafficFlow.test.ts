import { describe, expect, it } from 'vitest';
import { isRecord } from '../detect';
import { parseScenario } from '../parse';
import { serializeScenario } from '../serialize';
import { TRAFFIC_FLOW_PATH, readScenarioTrafficFlow, setScenarioTrafficFlow } from '../trafficFlow';

function classicFixture(): Record<string, unknown> {
  return {
    id: 'classic-flow',
    mapId: 'map-1',
    name: 'Classic traffic flow demo',
    customTopLevel: { keep: 'classic' },
    scenario: {
      mapDir: 'modules/map/data/demo',
      start: { x: 0, y: 0, heading: 0 },
      end: { x: 10, y: 0 },
      simulatorTime: 30,
      customScenarioFlag: 'keep',
      agent: [
        {
          id: 5090,
          width: 2,
          length: 5,
          height: 1.5,
          type: 'VEHICLE',
          trackedPoint: [
            { x: 751, y: 2563, speed: 3 },
            { x: 752, y: 2564, speed: 3 },
          ],
          motiontype: 'TRACKED',
          startPosition: { x: 750, y: 2563, heading: 0.02, speed: 8 },
          startDistance: 25,
          triggerType: 'DISTANCE',
        },
      ],
      trafficLights: [],
    },
  };
}

function openScenarioFixture(): Record<string, unknown> {
  return {
    id: 'os-flow',
    mapId: 'map-1',
    name: 'OpenSCENARIO traffic flow demo',
    customTopLevel: { keep: 'openscenario' },
    scenario: {
      roadNetwork: { logicFile: { filepath: 'modules/map/data/demo' }, trafficLights: [] },
      entities: {
        scenarioObjects: [
          {
            name: '7001',
            id: 7001,
            entityObject: {
              vehicle: {
                vehicleCategory: 'car',
                boundingBox: { dimensions: { length: 4, width: 2, height: 1.6 } },
              },
            },
          },
        ],
      },
      storyboard: {
        init: {
          actions: {
            privates: [
              {
                entityRef: { entityRef: '7001' },
                privateActions: [
                  { teleportAction: { position: { worldPosition: { x: 1, y: 2, h: 0 } } } },
                ],
              },
            ],
          },
        },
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
      customScenarioFlag: 'keep',
    },
  };
}

function requireRecord(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) throw new Error('expected scenario record');
  return value;
}

describe('trafficFlow path and reader', () => {
  it('exposes the scenario.trafficFlow path', () => {
    expect(TRAFFIC_FLOW_PATH).toEqual(['scenario', 'trafficFlow']);
  });

  it('reads true only for an actual boolean true in classic and openscenario raws', () => {
    const classic = classicFixture();
    requireRecord(classic.scenario).trafficFlow = true;
    const open = openScenarioFixture();
    requireRecord(open.scenario).trafficFlow = true;

    expect(readScenarioTrafficFlow(classic)).toBe(true);
    expect(readScenarioTrafficFlow(open)).toBe(true);
  });

  it('returns false for missing, non-record, or non-boolean-true values', () => {
    for (const raw of [
      null,
      undefined,
      'scenario',
      42,
      [],
      {},
      { scenario: null },
      { scenario: [] },
      { scenario: { trafficFlow: false } },
      { scenario: { trafficFlow: 'true' } },
      { scenario: { trafficFlow: 1 } },
      { scenario: { trafficFlow: {} } },
    ]) {
      expect(readScenarioTrafficFlow(raw)).toBe(false);
    }
  });
});

describe('trafficFlow writer', () => {
  it('creates scenario when missing and sets trafficFlow true', () => {
    const raw: Record<string, unknown> = { id: 'x', customTopLevel: 1 };
    expect(setScenarioTrafficFlow(raw, true)).toBe(true);
    expect(raw).toEqual({ id: 'x', customTopLevel: 1, scenario: { trafficFlow: true } });
  });

  it('replaces a non-record scenario with a record when enabling', () => {
    for (const bad of [null, 'bad', 7, []]) {
      const raw: Record<string, unknown> = { scenario: bad, other: 'keep' };
      expect(setScenarioTrafficFlow(raw, true)).toBe(true);
      expect(raw).toEqual({ scenario: { trafficFlow: true }, other: 'keep' });
    }
  });

  it('updates a non-true trafficFlow to true without touching sibling fields', () => {
    for (const initial of [false, 'true', 1, null, {}]) {
      const raw = classicFixture();
      requireRecord(raw.scenario).trafficFlow = initial;
      const expected = structuredClone(raw);
      requireRecord(expected.scenario).trafficFlow = true;
      expect(setScenarioTrafficFlow(raw, true)).toBe(true);
      expect(raw).toEqual(expected);
    }
  });

  it('returns false when trafficFlow is already true and leaves the raw unchanged', () => {
    const raw = openScenarioFixture();
    requireRecord(raw.scenario).trafficFlow = true;
    const before = structuredClone(raw);
    expect(setScenarioTrafficFlow(raw, true)).toBe(false);
    expect(raw).toEqual(before);
  });

  it('removes trafficFlow when disabling and preserves all sibling fields', () => {
    for (const fixture of [classicFixture, openScenarioFixture]) {
      const raw = fixture();
      requireRecord(raw.scenario).trafficFlow = true;
      const expected = structuredClone(raw);
      const expectedScenario = requireRecord(expected.scenario);
      delete expectedScenario.trafficFlow;
      expect(setScenarioTrafficFlow(raw, false)).toBe(true);
      expect(raw).toEqual(expected);
      expect(Object.prototype.hasOwnProperty.call(raw.scenario, 'trafficFlow')).toBe(false);
    }
  });

  it('removes a falsy or wrong-typed trafficFlow own property when disabling', () => {
    const raw = classicFixture();
    requireRecord(raw.scenario).trafficFlow = false;
    expect(setScenarioTrafficFlow(raw, false)).toBe(true);
    expect(Object.prototype.hasOwnProperty.call(raw.scenario, 'trafficFlow')).toBe(false);
  });

  it('returns false when disabling an absent trafficFlow or non-record scenario', () => {
    const raw = classicFixture();
    expect(setScenarioTrafficFlow(raw, false)).toBe(false);
    expect(setScenarioTrafficFlow({ scenario: null }, false)).toBe(false);
    expect(setScenarioTrafficFlow({}, false)).toBe(false);
  });
});

describe('trafficFlow round-trip through parse and serialize', () => {
  it('keeps trafficFlow on classic and openscenario serialization', () => {
    for (const fixture of [classicFixture, openScenarioFixture]) {
      const raw = fixture();
      requireRecord(raw.scenario).trafficFlow = true;
      const out = serializeScenario(parseScenario(raw));
      const outScenario = requireRecord(out.scenario);
      expect(outScenario.trafficFlow).toBe(true);
      expect(readScenarioTrafficFlow(out)).toBe(true);
      expect(outScenario.customScenarioFlag).toBe('keep');
      expect(out.customTopLevel).toEqual(raw.customTopLevel);
    }
  });

  it('does not introduce trafficFlow when serializing a document without it', () => {
    for (const fixture of [classicFixture, openScenarioFixture]) {
      const out = serializeScenario(parseScenario(fixture()));
      expect(Object.prototype.hasOwnProperty.call(out.scenario, 'trafficFlow')).toBe(false);
      expect(readScenarioTrafficFlow(out)).toBe(false);
    }
  });

  it('preserves trafficFlow across normalized obstacle edits in both formats', () => {
    for (const fixture of [classicFixture, openScenarioFixture]) {
      const raw = fixture();
      requireRecord(raw.scenario).trafficFlow = true;
      const doc = parseScenario(raw);
      expect(doc.obstacles).toHaveLength(1);
      doc.obstacles[0]!.initialSpeed = 12;
      doc.obstacles[0]!.position = { x: 9, y: 8, h: 0.1 };
      const out = serializeScenario(doc);
      const outScenario = requireRecord(out.scenario);
      expect(outScenario.trafficFlow).toBe(true);
      expect(outScenario.customScenarioFlag).toBe('keep');
      expect(out.customTopLevel).toEqual(raw.customTopLevel);
    }
  });
});
