import React from 'react';
import type * as JsxDevRuntime from 'react/jsx-dev-runtime';
import type * as JsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isRecord } from '@/io/scenario/detect';
import { makeBlankScenario } from '@/io/scenario/factory';
import { parseScenario } from '@/io/scenario/parse';
import { serializeScenario } from '@/io/scenario/serialize';
import { validateApolloScenarioFile } from '@/io/scenario/schema';
import { scenarioDurationPath } from '@/io/scenario/scenarioDurationPath';
import { useScenarioStore } from '@/stores/scenarioStore';
import { ScenarioPropertiesEditor } from '../scenarioDocumentEditor/ScenarioPropertiesEditor';
import {
  ScenarioPropertiesEditorView,
  type ScenarioPropertiesEditorViewProps,
} from '../scenarioDocumentEditor/ScenarioPropertiesEditorView';

const jsxCapture = vi.hoisted(() => ({
  elements: [] as Array<{ type: unknown; props: Record<string, unknown> }>,
}));

function recordCapturedElement(type: unknown, props: unknown): void {
  if (typeof type !== 'string' || typeof props !== 'object' || props === null) return;
  jsxCapture.elements.push({ type, props: props as Record<string, unknown> });
}

vi.mock('react/jsx-runtime', async () => {
  const actual = await vi.importActual<typeof JsxRuntime>('react/jsx-runtime');

  const jsx: typeof actual.jsx = (type, props, key) => {
    recordCapturedElement(type, props);
    return actual.jsx(type, props, key);
  };
  const jsxs: typeof actual.jsxs = (type, props, key) => {
    recordCapturedElement(type, props);
    return actual.jsxs(type, props, key);
  };

  return { ...actual, jsx, jsxs };
});

vi.mock('react/jsx-dev-runtime', async () => {
  const actual = await vi.importActual<typeof JsxDevRuntime>('react/jsx-dev-runtime');

  const jsxDEV: typeof actual.jsxDEV = (...args) => {
    const [type, props] = args;
    recordCapturedElement(type, props);
    return actual.jsxDEV(...args);
  };

  return { ...actual, jsxDEV };
});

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

function seedExtensionScenario() {
  const doc = makeBlankScenario('openscenario', {
    mapDir: 'modules/map/data/ext',
    simulatorTime: 100,
  });
  const scenario = scenarioOf(doc.raw);
  doc.raw = {
    ...doc.raw,
    scenario: {
      ...scenario,
      intelligentObstacleConfig: { enabled: true, cruiseSpeedMin: 10, cruiseSpeedMax: 15 },
      realisticPerceptionConfig: {
        enabled: true,
        missDetection: { enabled: true, rate: 0.1, durationMin: 0.1, durationMax: 0.5 },
      },
      dynamicTrafficFlowConfig: {
        enabled: true,
        startId: 30000,
        idRange: 20000,
        spawnPoints: [
          {
            name: 'BatchRoute1',
            spawnX: 423827.6,
            spawnY: 4438470.1,
            spawnHeading: 0,
            densityMode: 'DISTANCE_SPACING',
            spawnIntervalS: 5,
            spawnDistanceM: 45,
            maxVehicles: 10,
            trajectoryLengthM: 500,
            endX: 424068.1,
            endY: 4438467.8,
            lateralThreshold: 2,
          },
        ],
      },
      gradingConfigInfo: {
        baseGradeConfigFile: 'grading_system/conf/grading_metrics_default.conf',
        deselectDefaultMetric: ['Checkpoint'],
      },
    },
  };
  useScenarioStore.setState({
    current: { key: 'doc-ext', filename: 'doc-ext.json', doc },
  });
}

function currentRaw(): Record<string, unknown> {
  const raw = useScenarioStore.getState().current?.doc.raw;
  if (!raw) throw new Error('expected active scenario');
  return raw;
}

function scenarioOf(raw: Record<string, unknown>): Record<string, unknown> {
  return isRecord(raw.scenario) ? raw.scenario : {};
}

function renderForCapture(node: React.ReactElement): string {
  jsxCapture.elements = [];
  return renderToStaticMarkup(node);
}

function capturedByTestId(testId: string): { props: Record<string, unknown> } {
  const element = jsxCapture.elements.find(
    (candidate) => candidate.props['data-testid'] === testId,
  );
  if (!element) throw new Error(`expected captured element with data-testid="${testId}"`);
  return element;
}

function changeCapturedInput(input: { props: Record<string, unknown> }, value: string) {
  const onChange = input.props.onChange;
  if (typeof onChange !== 'function') throw new Error('expected input change handler');
  onChange({ target: { value } });
}

function changeCapturedCheckbox(input: { props: Record<string, unknown> }, checked: boolean) {
  const onChange = input.props.onChange;
  if (typeof onChange !== 'function') throw new Error('expected checkbox change handler');
  onChange({ target: { checked } });
}

function changeCapturedSelect(select: { props: Record<string, unknown> }, value: string) {
  const onChange = select.props.onChange;
  if (typeof onChange !== 'function') throw new Error('expected select change handler');
  onChange({ target: { value } });
}

function clickCapturedButton(button: { props: Record<string, unknown> }) {
  const onClick = button.props.onClick;
  if (typeof onClick !== 'function') throw new Error('expected button click handler');
  onClick({ preventDefault: () => {}, stopPropagation: () => {} });
}

function renderView(overrides: Partial<ScenarioPropertiesEditorViewProps> = {}): string {
  return renderToStaticMarkup(
    <ScenarioPropertiesEditorView
      raw={currentRaw()}
      format="openscenario"
      simulatorTime={100}
      searchQuery=""
      expandMode="default"
      treeRevision={0}
      onSearchQueryChange={vi.fn()}
      onExpandAll={vi.fn()}
      onCollapseAll={vi.fn()}
      onSetDuration={vi.fn()}
      onSetValue={vi.fn()}
      onDeleteValue={vi.fn()}
      {...overrides}
    />,
  );
}

beforeEach(() => {
  mockClientStoreSnapshot();
  jsxCapture.elements = [];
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
    expect(html).not.toContain('data-testid="scenario-field-scenario.start"');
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

describe('ScenarioPropertiesEditor extension and grading sections', () => {
  it('renders dedicated sections and hides those blocks from the generic tree', () => {
    seedExtensionScenario();
    const html = renderToStaticMarkup(<ScenarioPropertiesEditor />);

    expect(html).toContain('data-testid="scenario-properties-search"');
    expect(html).toContain('data-testid="scenario-properties-expand-all"');
    expect(html).toContain('data-testid="scenario-properties-collapse-all"');
    for (const key of [
      'dynamicTrafficFlowConfig',
      'intelligentObstacleConfig',
      'realisticPerceptionConfig',
      'gradingConfigInfo',
    ]) {
      expect(html).toContain(`data-testid="scenario-section-scenario.${key}"`);
      expect(html).not.toContain(`data-testid="scenario-field-scenario.${key}"`);
    }
    expect(html).toContain(
      'data-testid="scenario-input-scenario.intelligentObstacleConfig.cruiseSpeedMin"',
    );
    expect(html).toContain(
      'data-testid="scenario-input-scenario.realisticPerceptionConfig.missDetection.rate"',
    );
    expect(html).toContain(
      'data-testid="scenario-input-scenario.dynamicTrafficFlowConfig.spawnPoints[0].spawnX"',
    );
    expect(html).toContain(
      'data-testid="scenario-input-scenario.gradingConfigInfo.baseGradeConfigFile"',
    );
    expect(html).toContain(
      'data-testid="scenario-input-scenario.gradingConfigInfo.deselectDefaultMetric[0]"',
    );
  });

  it('adds extension blocks from blank, edits them, and round-trips exactly', () => {
    renderForCapture(<ScenarioPropertiesEditor />);
    clickCapturedButton(capturedByTestId('scenario-block-add-scenario.intelligentObstacleConfig'));
    clickCapturedButton(capturedByTestId('scenario-block-add-scenario.realisticPerceptionConfig'));
    clickCapturedButton(capturedByTestId('scenario-block-add-scenario.dynamicTrafficFlowConfig'));
    clickCapturedButton(capturedByTestId('scenario-grading-add-checkpoint'));

    let scenario = scenarioOf(currentRaw());
    expect(scenario.intelligentObstacleConfig).toEqual({
      cruiseSpeedMin: 10,
      cruiseSpeedMax: 15,
      maxDeceleration: -3,
      safeDistanceMin: 7,
      safeDistanceMax: 10,
      detectionDistance: 50,
      enabled: true,
      maxAcceleration: 2,
      comfortDeceleration: 2,
      maxJerk: 5,
      laneWidth: 3.75,
    });
    expect(scenario.realisticPerceptionConfig).toEqual({
      enabled: true,
      missDetection: { enabled: true, rate: 0.05, durationMin: 0.1, durationMax: 0.5 },
      idSwitch: { enabled: true, rate: 0.1, intervalMin: 2, intervalMax: 8 },
      detectionRange: { enabled: true, rangeMin: 0, rangeMax: 100, fovAngle: 120 },
    });
    expect(scenario.dynamicTrafficFlowConfig).toEqual({
      enabled: true,
      spawnPoints: [],
      startId: 30000,
      idRange: 20000,
    });
    expect(scenario.gradingConfigInfo).toEqual({
      baseGradeConfigFile: 'grading_system/conf/grading_metrics_default.conf',
      deselectDefaultMetric: ['Checkpoint'],
    });

    renderForCapture(<ScenarioPropertiesEditor />);
    changeCapturedInput(
      capturedByTestId('scenario-input-scenario.intelligentObstacleConfig.cruiseSpeedMin'),
      '12',
    );
    changeCapturedCheckbox(
      capturedByTestId('scenario-checkbox-scenario.intelligentObstacleConfig.enabled'),
      false,
    );
    changeCapturedInput(
      capturedByTestId('scenario-input-scenario.realisticPerceptionConfig.missDetection.rate'),
      '0.2',
    );
    clickCapturedButton(
      capturedByTestId('scenario-array-add-scenario.dynamicTrafficFlowConfig.spawnPoints'),
    );

    renderForCapture(<ScenarioPropertiesEditor />);
    changeCapturedInput(
      capturedByTestId('scenario-input-scenario.dynamicTrafficFlowConfig.spawnPoints[0].spawnX'),
      '423827.61295840965',
    );
    changeCapturedInput(
      capturedByTestId(
        'scenario-input-scenario.dynamicTrafficFlowConfig.spawnPoints[0].densityMode',
      ),
      'TIME_SPACING',
    );
    changeCapturedInput(
      capturedByTestId('scenario-input-scenario.gradingConfigInfo.baseGradeConfigFile'),
      'grading_system/conf/grading_metrics_worldsim.conf',
    );
    changeCapturedSelect(capturedByTestId('scenario-grading-deselect-add'), 'OnRoad');

    renderForCapture(<ScenarioPropertiesEditor />);
    changeCapturedInput(
      capturedByTestId('scenario-input-scenario.gradingConfigInfo.deselectDefaultMetric[0]'),
      'BrakeTap',
    );
    clickCapturedButton(
      capturedByTestId('scenario-array-remove-scenario.gradingConfigInfo.deselectDefaultMetric-1'),
    );

    scenario = scenarioOf(currentRaw());
    expect(scenario.intelligentObstacleConfig).toMatchObject({
      enabled: false,
      cruiseSpeedMin: 12,
    });
    expect(scenario.realisticPerceptionConfig).toMatchObject({
      missDetection: { rate: 0.2 },
    });
    const trafficFlow = isRecord(scenario.dynamicTrafficFlowConfig)
      ? scenario.dynamicTrafficFlowConfig
      : {};
    const spawnPoints = Array.isArray(trafficFlow.spawnPoints) ? trafficFlow.spawnPoints : [];
    expect(spawnPoints).toHaveLength(1);
    expect(spawnPoints[0]).toMatchObject({
      name: 'SpawnPoint1',
      spawnX: 423827.61295840965,
      densityMode: 'TIME_SPACING',
    });
    expect(scenario.gradingConfigInfo).toEqual({
      baseGradeConfigFile: 'grading_system/conf/grading_metrics_worldsim.conf',
      deselectDefaultMetric: ['BrakeTap'],
    });

    const raw = currentRaw();
    expect(serializeScenario(parseScenario(raw))).toEqual(raw);
    expect(
      validateApolloScenarioFile(raw).filter((diagnostic) => diagnostic.severity === 'error'),
    ).toEqual([]);

    renderForCapture(<ScenarioPropertiesEditor />);
    clickCapturedButton(capturedByTestId('scenario-remove-scenario.intelligentObstacleConfig'));
    expect(scenarioOf(currentRaw()).intelligentObstacleConfig).toBeUndefined();
    const afterRemoveHtml = renderForCapture(<ScenarioPropertiesEditor />);
    expect(afterRemoveHtml).toContain(
      'data-testid="scenario-block-add-scenario.intelligentObstacleConfig"',
    );
  });
});

describe('ScenarioPropertiesEditorView search and collapse', () => {
  it('filters deep fields and dedicated sections by search query', () => {
    seedExtensionScenario();

    const spawnHtml = renderView({ searchQuery: 'spawnX' });
    expect(spawnHtml).toContain(
      'data-testid="scenario-input-scenario.dynamicTrafficFlowConfig.spawnPoints[0].spawnX"',
    );
    expect(spawnHtml).not.toContain('data-testid="scenario-input-id"');
    expect(spawnHtml).not.toContain('No matching fields');

    const stopTriggerHtml = renderView({ searchQuery: 'stopTrigger' });
    expect(stopTriggerHtml).toContain(
      'data-testid="scenario-field-scenario.storyboard.stopTrigger"',
    );
    expect(stopTriggerHtml).not.toContain('data-testid="scenario-input-id"');

    const gradingHtml = renderView({ searchQuery: 'deselectDefaultMetric' });
    expect(gradingHtml).toContain('data-testid="scenario-section-scenario.gradingConfigInfo"');
    expect(gradingHtml).toContain(
      'data-testid="scenario-input-scenario.gradingConfigInfo.deselectDefaultMetric[0]"',
    );

    seedScenario();
    const schemaMatchHtml = renderView({ searchQuery: 'deselectDefaultMetric' });
    expect(schemaMatchHtml).toContain('data-testid="scenario-section-scenario.gradingConfigInfo"');
    expect(schemaMatchHtml).not.toContain('No matching fields');

    const emptyHtml = renderView({ searchQuery: 'zzz-no-such-field' });
    expect(emptyHtml).toContain('No matching fields');
    expect(emptyHtml).not.toContain('data-testid="scenario-input-id"');
  });

  it('collapses and expands the tree according to expand mode', () => {
    seedExtensionScenario();
    const defaultHtml = renderView();
    expect(defaultHtml).toMatch(
      /<details\b[^>]*\bopen=""[^>]*data-testid="scenario-object-scenario"/,
    );
    expect(defaultHtml).toMatch(
      /<details\b[^>]*\bopen=""[^>]*data-testid="scenario-section-scenario\.gradingConfigInfo"/,
    );
    expect(defaultHtml).not.toMatch(
      /<details\b[^>]*\bopen=""[^>]*data-testid="scenario-object-scenario\.storyboard\.stopTrigger\.conditionGroups\[0\]"/,
    );

    const collapsedHtml = renderView({ expandMode: 'collapsed' });
    expect(collapsedHtml).not.toMatch(
      /<details\b[^>]*\bopen=""[^>]*data-testid="scenario-object-scenario"/,
    );
    expect(collapsedHtml).not.toMatch(
      /<details\b[^>]*\bopen=""[^>]*data-testid="scenario-section-scenario\.gradingConfigInfo"/,
    );
    expect(collapsedHtml).toContain(
      'data-testid="scenario-input-scenario.intelligentObstacleConfig.cruiseSpeedMin"',
    );

    const expandedHtml = renderView({ expandMode: 'expanded' });
    expect(expandedHtml).toMatch(
      /<details\b[^>]*\bopen=""[^>]*data-testid="scenario-object-scenario\.storyboard\.stopTrigger\.conditionGroups\[0\]"/,
    );
  });
});
