import { beforeEach, describe, expect, it } from 'vitest';
import { useScenarioStore } from '../scenarioStore';
import type { ScenarioSession } from '../scenarioStore';
import { isRecord } from '@/io/scenario/detect';
import { parseScenario } from '@/io/scenario/parse';
import type { ScenarioDoc } from '@/types/scenario';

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

function seedScenario(doc: ScenarioDoc): void {
  const entry: ScenarioSession = { key: 'traffic-flow', filename: 'traffic-flow.json', doc };
  useScenarioStore.getState().openScenario(entry);
  useScenarioStore.temporal.getState().clear();
}

describe('scenarioStore: setTrafficFlow', () => {
  beforeEach(() => {
    useScenarioStore.setState({
      current: null,
      projString: null,
      selectedObstacleUid: null,
      selectedTrafficLightUid: null,
      selectedKind: null,
      notice: null,
    });
    useScenarioStore.temporal.getState().clear();
  });

  it('enables trafficFlow on a classic scenario, preserves fields, and undoes cleanly', () => {
    const raw = classicFixture();
    const rawScenario = requireRecord(raw.scenario);
    seedScenario(parseScenario(raw));
    useScenarioStore.getState().setTrafficFlow(true);

    const state = useScenarioStore.getState();
    const doc = state.current!.doc;
    const scenario = requireRecord(doc.raw.scenario);
    expect(scenario.trafficFlow).toBe(true);
    expect(state.current?.dirty).toBe(true);
    expect(doc.raw.name).toBe('Classic traffic flow demo');
    expect(doc.raw.customTopLevel).toEqual({ keep: 'classic' });
    expect(scenario.agent).toEqual(rawScenario.agent);
    expect(scenario.customScenarioFlag).toBe('keep');
    expect(scenario.trafficLights).toEqual([]);
    expect(doc.obstacles).toHaveLength(1);
    expect(doc.obstacles[0]!.name).toBe('5090');

    useScenarioStore.temporal.getState().undo();
    const undoneDoc = useScenarioStore.getState().current!.doc;
    const undoneScenario = requireRecord(undoneDoc.raw.scenario);
    expect(Object.prototype.hasOwnProperty.call(undoneScenario, 'trafficFlow')).toBe(false);
    expect(useScenarioStore.getState().current?.dirty).toBe(false);
    expect(undoneDoc.raw.customTopLevel).toEqual({ keep: 'classic' });
    expect(undoneScenario.customScenarioFlag).toBe('keep');
    expect(undoneScenario.agent).toEqual(rawScenario.agent);
  });

  it('enables trafficFlow on an openscenario scenario and preserves entities', () => {
    const raw = openScenarioFixture();
    const rawScenario = requireRecord(raw.scenario);
    seedScenario(parseScenario(raw));
    useScenarioStore.getState().setTrafficFlow(true);

    const state = useScenarioStore.getState();
    const doc = state.current!.doc;
    const scenario = requireRecord(doc.raw.scenario);
    expect(scenario.trafficFlow).toBe(true);
    expect(state.current?.dirty).toBe(true);
    expect(scenario.entities).toEqual(rawScenario.entities);
    expect(scenario.customScenarioFlag).toBe('keep');
    expect(doc.raw.name).toBe('OpenSCENARIO traffic flow demo');
    expect(doc.raw.customTopLevel).toEqual({ keep: 'openscenario' });
    expect(doc.obstacles).toHaveLength(1);

    useScenarioStore.temporal.getState().undo();
    const undone = useScenarioStore.getState();
    const undoneScenario = requireRecord(undone.current!.doc.raw.scenario);
    expect(Object.prototype.hasOwnProperty.call(undoneScenario, 'trafficFlow')).toBe(false);
    expect(undone.current?.dirty).toBe(false);
    expect(undoneScenario.entities).toEqual(rawScenario.entities);
  });

  it('removes trafficFlow when disabled while preserving other fields', () => {
    for (const fixture of [classicFixture, openScenarioFixture]) {
      const raw = fixture();
      requireRecord(raw.scenario).trafficFlow = true;
      seedScenario(parseScenario(raw));
      useScenarioStore.getState().setTrafficFlow(false);

      const state = useScenarioStore.getState();
      const scenario = requireRecord(state.current!.doc.raw.scenario);
      expect(Object.prototype.hasOwnProperty.call(scenario, 'trafficFlow')).toBe(false);
      expect(state.current?.dirty).toBe(true);
      expect(scenario.customScenarioFlag).toBe('keep');
      expect(state.current!.doc.raw.customTopLevel).toEqual(raw.customTopLevel);

      useScenarioStore.temporal.getState().undo();
      const restored = useScenarioStore.getState();
      const restoredScenario = requireRecord(restored.current!.doc.raw.scenario);
      expect(restoredScenario.trafficFlow).toBe(true);
      expect(restored.current?.dirty).toBe(false);
    }
  });

  it('does not dirty or record history when the requested state is already active', () => {
    seedScenario(parseScenario(classicFixture()));
    const rawBefore = useScenarioStore.getState().current!.doc.raw;

    useScenarioStore.getState().setTrafficFlow(false);
    expect(useScenarioStore.getState().current?.dirty).toBe(false);
    expect(useScenarioStore.getState().current!.doc.raw).toBe(rawBefore);
    expect(useScenarioStore.temporal.getState().pastStates).toHaveLength(0);

    useScenarioStore.getState().setTrafficFlow(true);
    expect(useScenarioStore.temporal.getState().pastStates).toHaveLength(1);
    const enabledRaw = useScenarioStore.getState().current!.doc.raw;

    useScenarioStore.getState().setTrafficFlow(true);
    expect(useScenarioStore.getState().current!.doc.raw).toBe(enabledRaw);
    expect(useScenarioStore.temporal.getState().pastStates).toHaveLength(1);
    expect(useScenarioStore.getState().current?.dirty).toBe(true);
  });
});
