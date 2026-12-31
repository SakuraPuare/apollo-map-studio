import { beforeEach, describe, expect, it } from 'vitest';
import { buildScenarioSavePayload } from '../model';
import { isRecord } from '@/io/scenario/detect';
import { readScenarioTrafficFlow, setScenarioTrafficFlow } from '@/io/scenario/trafficFlow';
import { parseScenario } from '@/io/scenario/parse';
import { useScenarioStore } from '@/stores/scenarioStore';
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
  useScenarioStore.getState().openScenario({
    key: 'traffic-flow',
    filename: 'traffic-flow.json',
    doc,
  });
  useScenarioStore.temporal.getState().clear();
}

describe('scenario-editor trafficFlow integration', () => {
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

  it('toggles trafficFlow for classic scenarios and reflects it in save payloads', () => {
    seedScenario(parseScenario(classicFixture()));

    const initialRaw = useScenarioStore.getState().current!.doc.raw;
    expect(readScenarioTrafficFlow(initialRaw)).toBe(false);

    useScenarioStore.getState().setTrafficFlow(true);
    const enabledState = useScenarioStore.getState();
    const enabledDoc = enabledState.current!.doc;
    expect(enabledState.current?.dirty).toBe(true);
    expect(readScenarioTrafficFlow(enabledDoc.raw)).toBe(true);

    const enabledPayload = buildScenarioSavePayload({
      name: 'Classic demo',
      description: 'Classic description',
      doc: enabledDoc,
    });
    const enabledScenario = requireRecord(enabledPayload.raw.scenario);
    expect(enabledPayload.name).toBe('Classic demo');
    expect(enabledPayload.description).toBe('Classic description');
    expect(enabledPayload.format).toBe('classic');
    expect(enabledScenario.trafficFlow).toBe(true);
    expect(readScenarioTrafficFlow(enabledPayload.raw)).toBe(true);
    expect(enabledScenario.customScenarioFlag).toBe('keep');
    expect(Array.isArray(enabledScenario.agent)).toBe(true);
    expect(enabledScenario.agent).toHaveLength(1);
    expect(enabledPayload.raw.name).toBe('Classic traffic flow demo');
    expect(enabledPayload.raw.customTopLevel).toEqual({ keep: 'classic' });

    useScenarioStore.getState().setTrafficFlow(false);
    const disabledState = useScenarioStore.getState();
    const disabledDoc = disabledState.current!.doc;
    expect(disabledState.current?.dirty).toBe(true);
    expect(readScenarioTrafficFlow(disabledDoc.raw)).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(disabledDoc.raw.scenario, 'trafficFlow')).toBe(
      false,
    );

    const disabledPayload = buildScenarioSavePayload({
      name: 'Classic demo',
      description: 'Classic description',
      doc: disabledDoc,
    });
    const disabledScenario = requireRecord(disabledPayload.raw.scenario);
    expect(Object.prototype.hasOwnProperty.call(disabledScenario, 'trafficFlow')).toBe(false);
    expect(readScenarioTrafficFlow(disabledPayload.raw)).toBe(false);
    expect(disabledPayload.name).toBe('Classic demo');
    expect(disabledPayload.description).toBe('Classic description');
    expect(disabledPayload.format).toBe('classic');
    expect(disabledScenario.customScenarioFlag).toBe('keep');
    expect(Array.isArray(disabledScenario.agent)).toBe(true);
    expect(disabledScenario.agent).toHaveLength(1);
    expect(disabledPayload.raw.name).toBe('Classic traffic flow demo');
    expect(disabledPayload.raw.customTopLevel).toEqual({ keep: 'classic' });
  });

  it('toggles trafficFlow for openscenario scenarios and reflects it in save payloads', () => {
    seedScenario(parseScenario(openScenarioFixture()));

    const initialRaw = useScenarioStore.getState().current!.doc.raw;
    expect(readScenarioTrafficFlow(initialRaw)).toBe(false);

    useScenarioStore.getState().setTrafficFlow(true);
    const enabledState = useScenarioStore.getState();
    const enabledDoc = enabledState.current!.doc;
    expect(enabledState.current?.dirty).toBe(true);
    expect(readScenarioTrafficFlow(enabledDoc.raw)).toBe(true);

    const enabledPayload = buildScenarioSavePayload({
      name: 'OS demo',
      description: 'OS description',
      doc: enabledDoc,
    });
    const enabledScenario = requireRecord(enabledPayload.raw.scenario);
    expect(enabledPayload.name).toBe('OS demo');
    expect(enabledPayload.description).toBe('OS description');
    expect(enabledPayload.format).toBe('openscenario');
    expect(enabledScenario.trafficFlow).toBe(true);
    expect(readScenarioTrafficFlow(enabledPayload.raw)).toBe(true);
    expect(enabledScenario.customScenarioFlag).toBe('keep');
    const enabledEntities = requireRecord(enabledScenario.entities);
    expect(Array.isArray(enabledEntities.scenarioObjects)).toBe(true);
    expect(enabledEntities.scenarioObjects).toHaveLength(1);
    expect(enabledPayload.raw.name).toBe('OpenSCENARIO traffic flow demo');
    expect(enabledPayload.raw.customTopLevel).toEqual({ keep: 'openscenario' });

    useScenarioStore.getState().setTrafficFlow(false);
    const disabledState = useScenarioStore.getState();
    const disabledDoc = disabledState.current!.doc;
    expect(disabledState.current?.dirty).toBe(true);
    expect(readScenarioTrafficFlow(disabledDoc.raw)).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(disabledDoc.raw.scenario, 'trafficFlow')).toBe(
      false,
    );

    const disabledPayload = buildScenarioSavePayload({
      name: 'OS demo',
      description: 'OS description',
      doc: disabledDoc,
    });
    const disabledScenario = requireRecord(disabledPayload.raw.scenario);
    expect(Object.prototype.hasOwnProperty.call(disabledScenario, 'trafficFlow')).toBe(false);
    expect(readScenarioTrafficFlow(disabledPayload.raw)).toBe(false);
    expect(disabledPayload.name).toBe('OS demo');
    expect(disabledPayload.description).toBe('OS description');
    expect(disabledPayload.format).toBe('openscenario');
    expect(disabledScenario.customScenarioFlag).toBe('keep');
    const disabledEntities = requireRecord(disabledScenario.entities);
    expect(Array.isArray(disabledEntities.scenarioObjects)).toBe(true);
    expect(disabledEntities.scenarioObjects).toHaveLength(1);
    expect(disabledPayload.raw.name).toBe('OpenSCENARIO traffic flow demo');
    expect(disabledPayload.raw.customTopLevel).toEqual({ keep: 'openscenario' });
  });

  it('applies the raw helpers directly on parsed scenario raws', () => {
    for (const fixture of [classicFixture, openScenarioFixture]) {
      const parsed = parseScenario(fixture());
      const raw = structuredClone(parsed.raw);
      expect(readScenarioTrafficFlow(raw)).toBe(false);
      expect(setScenarioTrafficFlow(raw, true)).toBe(true);
      expect(readScenarioTrafficFlow(raw)).toBe(true);
      expect(setScenarioTrafficFlow(raw, true)).toBe(false);
      expect(setScenarioTrafficFlow(raw, false)).toBe(true);
      expect(readScenarioTrafficFlow(raw)).toBe(false);
      const scenario = requireRecord(raw.scenario);
      expect(scenario.customScenarioFlag).toBe('keep');
      expect(raw.customTopLevel).toBeTruthy();
    }
  });
});
