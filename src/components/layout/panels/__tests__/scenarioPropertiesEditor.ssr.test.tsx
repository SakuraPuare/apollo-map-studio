import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isRecord } from '@/io/scenario/detect';
import { makeBlankScenario } from '@/io/scenario/factory';
import { scenarioDurationPath } from '@/io/scenario/scenarioDurationPath';
import { useScenarioStore } from '@/store/scenarioStore';
import { ScenarioPropertiesEditor } from '../scenarioDocumentEditor/ScenarioPropertiesEditor';

const WRAPPER_FIELD_TESTIDS = [
  'scenario-field-id',
  'scenario-field-authorName',
  'scenario-field-createTime',
  'scenario-field-descriptionEn',
  'scenario-field-descriptionEnTokens',
  'scenario-field-mapId',
  'scenario-field-number',
  'scenario-field-tags',
  'scenario-field-time',
  'scenario-field-type',
] as const;

function mockClientStoreSnapshot() {
  vi.spyOn(React, 'useSyncExternalStore').mockImplementation(((
    _subscribe: unknown,
    getSnapshot: () => unknown,
  ) => getSnapshot()) as typeof React.useSyncExternalStore);
}

function seedScenario() {
  const doc = makeBlankScenario('openscenario', {
    mapDir: 'modules/map/data/old',
    simulatorTime: 45,
  });
  doc.raw = {
    ...doc.raw,
    authorName: 'alice',
    createTime: '2026-01-01T00:00:00Z',
    descriptionEn: 'OpenSCENARIO test scenario',
    descriptionEnTokens: ['OpenSCENARIO'],
    number: 7,
    time: '2026-01-01T00:00:00Z',
  };
  useScenarioStore.setState({
    current: { key: 'doc-1', filename: 'doc-1.json', doc },
  });
}

function seedClassicScenario() {
  const doc = makeBlankScenario('classic', {
    mapDir: 'modules/map/data/classic',
    simulatorTime: 45,
  });
  useScenarioStore.setState({
    current: { key: 'doc-2', filename: 'doc-2.json', doc },
  });
}

beforeEach(() => {
  mockClientStoreSnapshot();
  seedScenario();
});

afterEach(() => {
  vi.restoreAllMocks();
  useScenarioStore.setState({ current: null });
});

describe('ScenarioPropertiesEditor SSR rendering', () => {
  it('renders all wrapper fields and OpenSCENARIO body fields including logicFile', () => {
    const html = renderToStaticMarkup(<ScenarioPropertiesEditor />);

    expect(html).toContain('data-testid="scenario-properties"');
    expect(html).toContain('Scenario Properties');
    expect(html).toContain('aria-label="Duration (s)"');
    for (const testId of WRAPPER_FIELD_TESTIDS) {
      expect(html).toContain(`data-testid="${testId}"`);
    }
    expect(html).toContain('data-testid="scenario-field-scenario.roadNetwork"');
    expect(html).toContain('data-testid="scenario-field-scenario.roadNetwork.trafficLights"');
    expect(html).toContain('data-testid="scenario-field-scenario.roadNetwork.logicFile"');
    expect(html).toContain('data-testid="scenario-input-scenario.roadNetwork.logicFile.filepath"');
    expect(html).toContain('value="modules/map/data/old"');
    expect(html).not.toContain('data-testid="scenario-field-scenario.mapDir"');
    expect(html).not.toContain('value="mapDir"');
    expect(html).not.toContain('data-testid="scenario-field-scenario.start"');
    expect(html).toContain('data-testid="scenario-validation"');
  });

  it('renders classic mapDir and classic body without OpenSCENARIO-only fields', () => {
    seedClassicScenario();
    const html = renderToStaticMarkup(<ScenarioPropertiesEditor />);

    expect(html).toContain('data-testid="scenario-field-scenario.mapDir"');
    expect(html).toContain('data-testid="scenario-input-scenario.mapDir"');
    expect(html).toContain('value="modules/map/data/classic"');
    expect(html).toContain('data-testid="scenario-field-scenario.start"');
    expect(html).toContain('data-testid="scenario-field-scenario.agent"');
    expect(html).toContain('data-testid="scenario-field-scenario.simulatorTime"');
    expect(html).toContain('value="45"');
    expect(html).not.toContain('data-testid="scenario-field-scenario.roadNetwork"');
    expect(html).not.toContain('data-testid="scenario-field-scenario.storyboard"');
    expect(html).not.toContain('value="roadNetwork"');
    expect(html).not.toContain('value="storyboard"');
    expect(html).not.toContain('value="autoCarInfo"');
    expect(html).not.toContain('value="entities"');
    expect(html).toContain('data-testid="scenario-validation"');
  });

  it('writes the duration through the stopTrigger condition path and updates meta', () => {
    const raw = useScenarioStore.getState().current!.doc.raw;
    useScenarioStore.getState().setDocumentValue(scenarioDurationPath(raw), 75);

    const doc = useScenarioStore.getState().current!.doc;
    expect(doc.meta.simulatorTime).toBe(75);
    const scenario = isRecord(doc.raw.scenario) ? doc.raw.scenario : null;
    const storyboard = scenario && isRecord(scenario.storyboard) ? scenario.storyboard : null;
    const stopTrigger =
      storyboard && isRecord(storyboard.stopTrigger) ? storyboard.stopTrigger : null;
    const groups =
      stopTrigger && Array.isArray(stopTrigger.conditionGroups) ? stopTrigger.conditionGroups : [];
    const group = isRecord(groups[0]) ? groups[0] : null;
    const conditions = group && Array.isArray(group.conditions) ? group.conditions : [];
    const condition = isRecord(conditions[0]) ? conditions[0] : null;
    const byValue =
      condition && isRecord(condition.byValueCondition) ? condition.byValueCondition : null;
    const simTime =
      byValue && isRecord(byValue.simulationTimeCondition) ? byValue.simulationTimeCondition : null;
    expect(simTime?.value).toBe(75);
  });
});
