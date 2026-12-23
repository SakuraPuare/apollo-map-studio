import React from 'react';
import type * as JsxDevRuntime from 'react/jsx-dev-runtime';
import type * as JsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GRADING_CONDITION_TYPE_KEYS } from '@/io/scenario/schema';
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

function gradingDoc(): Record<string, unknown> {
  return {
    id: 'grading-1',
    scenario: {
      name: 'grading',
      gradingConfigInfo: {
        gradeConfig: {
          metric: [
            {
              name: 'logical',
              condition: {
                logicalCondition: {
                  operatorType: 'AND',
                  subCondition: [
                    {
                      speedCondition: {
                        name: 'speed',
                        minSpeed: 0,
                        maxSpeed: 10,
                      },
                    },
                  ],
                },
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

describe('ScenarioDocumentEditor grading conditions', () => {
  it('lists all 39 grading condition variants in the condition selector', () => {
    renderForCapture(
      <ScenarioDocumentEditor raw={gradingDoc()} onSetValue={vi.fn()} onDeleteValue={vi.fn()} />,
    );

    const conditionSelect = capturedByTestId(
      'scenario-oneof-select-scenario.gradingConfigInfo.gradeConfig.metric[0].condition',
    );
    expect(conditionSelect.props.value).toBe('logicalCondition');

    const variantSet = new Set(GRADING_CONDITION_TYPE_KEYS);
    const optionValues = new Set<string>();
    for (const element of jsxCapture.elements) {
      if (element.type !== 'option') continue;
      const value = element.props.value;
      if (typeof value === 'string' && variantSet.has(value)) optionValues.add(value);
    }
    expect(optionValues.size).toBe(39);
  });

  it('edits recursive logical condition fields and adds a nested condition', () => {
    const onSetValue = vi.fn();
    renderForCapture(
      <ScenarioDocumentEditor raw={gradingDoc()} onSetValue={onSetValue} onDeleteValue={vi.fn()} />,
    );

    const operatorSelect = capturedByTestId(
      'scenario-select-scenario.gradingConfigInfo.gradeConfig.metric[0].condition.logicalCondition.operatorType',
    );
    changeCapturedSelect(operatorSelect, 'OR');
    expect(onSetValue).toHaveBeenLastCalledWith(
      [
        'scenario',
        'gradingConfigInfo',
        'gradeConfig',
        'metric',
        0,
        'condition',
        'logicalCondition',
        'operatorType',
      ],
      'OR',
    );

    const nestedSelect = capturedByTestId(
      'scenario-oneof-select-scenario.gradingConfigInfo.gradeConfig.metric[0].condition.logicalCondition.subCondition[0]',
    );
    changeCapturedSelect(nestedSelect, 'checkpointCondition');
    expect(onSetValue).toHaveBeenLastCalledWith(
      [
        'scenario',
        'gradingConfigInfo',
        'gradeConfig',
        'metric',
        0,
        'condition',
        'logicalCondition',
        'subCondition',
        0,
      ],
      { checkpointCondition: { useScore: false, requiredPass: true } },
    );

    clickCapturedButton(
      capturedByTestId(
        'scenario-array-add-scenario.gradingConfigInfo.gradeConfig.metric[0].condition.logicalCondition.subCondition',
      ),
    );
    expect(onSetValue).toHaveBeenLastCalledWith(
      [
        'scenario',
        'gradingConfigInfo',
        'gradeConfig',
        'metric',
        0,
        'condition',
        'logicalCondition',
        'subCondition',
      ],
      [{ speedCondition: { name: 'speed', minSpeed: 0, maxSpeed: 10 } }, { logicalCondition: {} }],
    );
  });

  it('renders nested checkpoint conditions recursively and edits their variants', () => {
    const raw = {
      id: 'checkpoint-1',
      scenario: {
        gradingConfigInfo: {
          gradeConfig: {
            metric: [
              {
                name: 'cp',
                condition: {
                  checkpointCondition: {
                    checkpoint: [
                      {
                        logicalCondition: {
                          operatorType: 'AND',
                          subCondition: [{ speedCondition: {} }],
                        },
                      },
                    ],
                    requiredPass: true,
                  },
                },
              },
            ],
          },
        },
      },
    };
    const onSetValue = vi.fn();
    renderForCapture(
      <ScenarioDocumentEditor raw={raw} onSetValue={onSetValue} onDeleteValue={vi.fn()} />,
    );

    const checkpointSelect = capturedByTestId(
      'scenario-oneof-select-scenario.gradingConfigInfo.gradeConfig.metric[0].condition.checkpointCondition.checkpoint[0]',
    );
    expect(checkpointSelect.props.value).toBe('logicalCondition');

    const nestedSpeedSelect = capturedByTestId(
      'scenario-oneof-select-scenario.gradingConfigInfo.gradeConfig.metric[0].condition.checkpointCondition.checkpoint[0].logicalCondition.subCondition[0]',
    );
    changeCapturedSelect(nestedSpeedSelect, 'ttcCondition');
    expect(onSetValue).toHaveBeenLastCalledWith(
      [
        'scenario',
        'gradingConfigInfo',
        'gradeConfig',
        'metric',
        0,
        'condition',
        'checkpointCondition',
        'checkpoint',
        0,
        'logicalCondition',
        'subCondition',
        0,
      ],
      { ttcCondition: expect.objectContaining({ name: 'ttc', time: 3 }) },
    );
  });
});
