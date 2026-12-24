import React from 'react';
import type * as JsxDevRuntime from 'react/jsx-dev-runtime';
import type * as JsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ScenarioDiagnosticsList } from '../scenarioDocumentEditor/ScenarioDiagnosticsList';
import { ScenarioDocumentEditor } from '../scenarioDocumentEditor/ScenarioDocumentEditor';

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

function sampleDoc(): Record<string, unknown> {
  return {
    id: 'scenario-1',
    authorName: 'alice',
    type: 'worldsim',
    mapId: 'map-1',
    tags: ['Curve', 'Static'],
    scenario: {
      name: 'test-scenario',
      mode: 'WORLDSIM',
      autoCarInfo: {
        start: { x: 1.5, y: 2.5, heading: 0.5 },
        end: { x: 3.5, y: 4.5 },
        routingRequest: {
          header: { moduleName: 'routing' },
          waypoint: [],
        },
      },
      intelligentObstacleConfig: {
        enabled: true,
        cruiseSpeedMin: 10,
        cruiseSpeedMax: 15,
      },
      gradingConfigInfo: {
        baseGradeConfigFile: 'grading_system/conf/grading_metrics_default.conf',
        gradeConfig: {
          metric: [
            {
              name: 'speed',
              condition: {
                speedCondition: { name: 'speed', minSpeed: 0, maxSpeed: 10, useScore: false },
              },
              isCritical: true,
            },
          ],
        },
      },
    },
  };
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
  onClick();
}

beforeEach(() => {
  vi.restoreAllMocks();
  jsxCapture.elements = [];
});

describe('ScenarioDocumentEditor SSR rendering', () => {
  it('renders the wrapper and top-level/scenario fields from raw', () => {
    const html = renderToStaticMarkup(
      <ScenarioDocumentEditor raw={sampleDoc()} onSetValue={vi.fn()} onDeleteValue={vi.fn()} />,
    );

    expect(html).toContain('data-testid="scenario-document-editor"');
    expect(html).toContain('data-testid="scenario-input-id"');
    expect(html).toContain('value="scenario-1"');
    expect(html).toContain('data-testid="scenario-input-scenario.autoCarInfo.start.x"');
    expect(html).toContain(
      'data-testid="scenario-input-scenario.intelligentObstacleConfig.cruiseSpeedMin"',
    );
    expect(html).toContain('data-testid="scenario-input-scenario.autoCarInfo.end.x"');
    expect(html).toContain('intelligentObstacleConfig');
    expect(html).toContain('scenario-select-scenario.mode');
    expect(html).toContain('data-testid="scenario-validation"');
  });

  it('emits correct paths and values for string, number, boolean, and enum edits', () => {
    const onSetValue = vi.fn();
    const onDeleteValue = vi.fn();
    renderForCapture(
      <ScenarioDocumentEditor
        raw={sampleDoc()}
        onSetValue={onSetValue}
        onDeleteValue={onDeleteValue}
      />,
    );

    changeCapturedInput(capturedByTestId('scenario-input-id'), 'scenario-2');
    expect(onSetValue).toHaveBeenLastCalledWith(['id'], 'scenario-2');

    changeCapturedInput(capturedByTestId('scenario-input-scenario.autoCarInfo.start.x'), '42.5');
    expect(onSetValue).toHaveBeenLastCalledWith(['scenario', 'autoCarInfo', 'start', 'x'], 42.5);

    changeCapturedInput(
      capturedByTestId('scenario-input-scenario.autoCarInfo.start.x'),
      'not-a-number',
    );
    expect(onSetValue).toHaveBeenCalledTimes(2);

    changeCapturedCheckbox(
      capturedByTestId('scenario-checkbox-scenario.intelligentObstacleConfig.enabled'),
      false,
    );
    expect(onSetValue).toHaveBeenLastCalledWith(
      ['scenario', 'intelligentObstacleConfig', 'enabled'],
      false,
    );

    changeCapturedSelect(capturedByTestId('scenario-select-scenario.mode'), 'LOGSIM');
    expect(onSetValue).toHaveBeenLastCalledWith(['scenario', 'mode'], 'LOGSIM');
    expect(onDeleteValue).not.toHaveBeenCalled();
  });

  it('switches oneOf variants by replacing the object with the selected variant default', () => {
    const onSetValue = vi.fn();
    renderForCapture(
      <ScenarioDocumentEditor raw={sampleDoc()} onSetValue={onSetValue} onDeleteValue={vi.fn()} />,
    );

    const conditionPath = [
      'scenario',
      'gradingConfigInfo',
      'gradeConfig',
      'metric',
      0,
      'condition',
    ];
    const conditionSelect = capturedByTestId(
      'scenario-oneof-select-scenario.gradingConfigInfo.gradeConfig.metric[0].condition',
    );
    expect(conditionSelect.props.value).toBe('speedCondition');

    changeCapturedSelect(conditionSelect, 'logicalCondition');
    expect(onSetValue).toHaveBeenLastCalledWith(conditionPath, { logicalCondition: {} });

    changeCapturedSelect(conditionSelect, 'speedCondition');
    expect(onSetValue).toHaveBeenLastCalledWith(conditionPath, {
      speedCondition: expect.objectContaining({
        name: 'speed',
        minSpeed: -0.5,
        maxSpeed: 1000,
      }),
    });
  });

  it('adds and removes array items and adds optional object fields', () => {
    const onSetValue = vi.fn();
    const onDeleteValue = vi.fn();
    renderForCapture(
      <ScenarioDocumentEditor
        raw={sampleDoc()}
        onSetValue={onSetValue}
        onDeleteValue={onDeleteValue}
      />,
    );

    clickCapturedButton(capturedByTestId('scenario-array-add-tags'));
    expect(onSetValue).toHaveBeenLastCalledWith(['tags'], ['Curve', 'Static', '']);

    clickCapturedButton(capturedByTestId('scenario-array-remove-tags-1'));
    expect(onDeleteValue).toHaveBeenLastCalledWith(['tags', 1]);

    changeCapturedSelect(capturedByTestId('scenario-add-field-$'), 'descriptionEn');
    expect(onSetValue).toHaveBeenLastCalledWith(['descriptionEn'], '');
  });

  it('parses valid JSON from any fields and never emits invalid JSON', () => {
    const onSetValue = vi.fn();
    renderForCapture(
      <ScenarioDocumentEditor raw={sampleDoc()} onSetValue={onSetValue} onDeleteValue={vi.fn()} />,
    );

    const anyInput = capturedByTestId('scenario-any-scenario.autoCarInfo.routingRequest.header');
    changeCapturedInput(anyInput, '{"moduleName":"planning","version":2}');
    expect(onSetValue).toHaveBeenLastCalledWith(
      ['scenario', 'autoCarInfo', 'routingRequest', 'header'],
      { moduleName: 'planning', version: 2 },
    );

    changeCapturedInput(anyInput, '{invalid');
    expect(onSetValue).toHaveBeenCalledTimes(1);
  });

  it('renders unknown keys as editable JSON fields with remove actions', () => {
    const onDeleteValue = vi.fn();
    const raw = sampleDoc();
    raw.legacyExtra = { keep: true };
    const onSetValue = vi.fn();
    renderForCapture(
      <ScenarioDocumentEditor raw={raw} onSetValue={onSetValue} onDeleteValue={onDeleteValue} />,
    );

    const anyInput = capturedByTestId('scenario-any-legacyExtra');
    changeCapturedInput(anyInput, '{"keep":false}');
    expect(onSetValue).toHaveBeenLastCalledWith(['legacyExtra'], { keep: false });

    clickCapturedButton(capturedByTestId('scenario-remove-legacyExtra'));
    expect(onDeleteValue).toHaveBeenLastCalledWith(['legacyExtra']);
  });
});

describe('ScenarioDiagnosticsList', () => {
  it('renders severity, code, path, and message for each diagnostic', () => {
    const html = renderToStaticMarkup(
      <ScenarioDiagnosticsList
        diagnostics={[
          {
            severity: 'error',
            code: 'type-mismatch',
            path: '$.id',
            message: 'Expected string, got number',
          },
          {
            severity: 'warning',
            code: 'unknown-key',
            path: '$.scenario.foo',
            message: 'Unknown field "foo"',
          },
        ]}
      />,
    );

    expect(html).toContain('data-testid="scenario-diagnostics"');
    expect(html).toContain('Error');
    expect(html).toContain('type-mismatch');
    expect(html).toContain('$.id');
    expect(html).toContain('Expected string, got number');
    expect(html).toContain('Warning');
    expect(html).toContain('unknown-key');
    expect(html).toContain('$.scenario.foo');
    expect(html).toContain('Unknown field &quot;foo&quot;');
  });

  it('renders an empty-state message when there are no diagnostics', () => {
    const html = renderToStaticMarkup(<ScenarioDiagnosticsList diagnostics={[]} />);
    expect(html).toContain('data-testid="scenario-diagnostics"');
    expect(html).toContain('No validation issues');
  });

  it('surfaces validateApolloScenarioFile diagnostics inside the editor', () => {
    const raw = sampleDoc();
    raw.id = 123;
    const html = renderToStaticMarkup(
      <ScenarioDocumentEditor raw={raw} onSetValue={vi.fn()} onDeleteValue={vi.fn()} />,
    );

    expect(html).toContain('data-testid="scenario-validation"');
    expect(html).toContain('type-mismatch');
    expect(html).toContain('$.id');
  });
});
