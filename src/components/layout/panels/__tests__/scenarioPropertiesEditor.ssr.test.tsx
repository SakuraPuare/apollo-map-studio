import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isRecord } from '@/io/scenario/detect';
import { makeBlankScenario } from '@/io/scenario/factory';
import { scenarioDurationPath } from '@/io/scenario/scenarioDurationPath';
import { useScenarioStore } from '@/store/scenarioStore';
import { ScenarioPropertiesEditor } from '../scenarioDocumentEditor/ScenarioPropertiesEditor';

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
  useScenarioStore.setState({
    current: { key: 'doc-1', filename: 'doc-1.json', doc },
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
  it('renders scenario body fields flat with duration and hides wrapper/export-managed fields', () => {
    const html = renderToStaticMarkup(<ScenarioPropertiesEditor />);

    expect(html).toContain('data-testid="scenario-properties"');
    expect(html).toContain('Scenario Properties');
    expect(html).toContain('aria-label="Duration (s)"');
    expect(html).toContain('data-testid="scenario-field-scenario.roadNetwork"');
    expect(html).toContain('data-testid="scenario-field-scenario.roadNetwork.trafficLights"');
    expect(html).not.toContain('data-testid="scenario-field-scenario.roadNetwork.logicFile"');
    expect(html).not.toContain('data-testid="scenario-field-id"');
    expect(html).not.toContain('data-testid="scenario-field-authorName"');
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
