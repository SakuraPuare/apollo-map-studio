import React from 'react';
import type * as JsxDevRuntime from 'react/jsx-dev-runtime';
import type * as JsxRuntime from 'react/jsx-runtime';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { setLocale, t } from '@/i18n';
import { isRecord } from '@/io/scenario/detect';
import { makeObstacle } from '@/io/scenario/factory';
import { parseScenario } from '@/io/scenario/parse';
import { useScenarioStore } from '@/stores/scenarioStore';
import type { ScenarioDoc, ScenarioObstacle } from '@/types/scenario';
import { ScenarioObstacleForm } from '@/features/editor/components/panels/InspectorForms/ScenarioObstacleForm';

const jsxCapture = vi.hoisted(() => ({
  elements: [] as Array<{ type: unknown; props: Record<string, unknown> }>,
}));

function record(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) throw new Error('expected record');
  return value;
}

function recordCapturedElement(type: unknown, props: unknown): void {
  if (typeof type !== 'string' || typeof props !== 'object' || props === null) return;
  jsxCapture.elements.push({ type, props: record(props) });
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

function at<T = unknown>(root: unknown, ...path: Array<string | number>): T {
  let cur: unknown = root;
  for (const seg of path) {
    if (typeof seg === 'number') cur = (cur as unknown[])[seg];
    else cur = (cur as Record<string, unknown>)[seg];
  }
  return cur as T;
}

function osScenario(input: {
  objects: unknown[];
  privates?: unknown[];
  stories?: unknown[];
}): Record<string, unknown> {
  return {
    id: 'editor-test',
    type: 'worldsim',
    mapId: 'map-1',
    tags: [],
    scenario: {
      roadNetwork: { logicFile: { filepath: 'modules/map/data/test' } },
      entities: { scenarioObjects: input.objects },
      storyboard: {
        init: { actions: { privates: input.privates ?? [] } },
        stories: input.stories ?? [],
        stopTrigger: {
          conditionGroups: [
            {
              conditions: [
                {
                  conditionEdge: 'none',
                  name: 'end',
                  byValueCondition: {
                    simulationTimeCondition: { rule: 'greaterOrEqual', value: 100 },
                  },
                },
              ],
            },
          ],
        },
      },
      autoCarInfo: { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } },
    },
  };
}

function staticObject(name: string, id: number): Record<string, unknown> {
  return {
    name,
    id,
    entityObject: {
      unknownUnmovableObject: {
        boundingBox: { dimensions: { length: 2, width: 1, height: 1.5 } },
      },
    },
  };
}

function privateFor(name: string): Record<string, unknown> {
  return {
    entityRef: { entityRef: name },
    privateActions: [{ teleportAction: { position: { worldPosition: { x: 0, y: 0 } } } }],
  };
}

function eventWithRelativeTrigger(condition: Record<string, unknown>): Record<string, unknown> {
  return {
    name: 'event-1',
    actions: [
      {
        name: 'action-1',
        privateAction: {
          longitudinalAction: {
            speedAction: {
              speedActionDynamics: { dynamicsDimension: 'time', dynamicsShape: 'linear', value: 1 },
              speedActionTarget: { absoluteTargetSpeed: { value: 5 } },
            },
          },
        },
      },
    ],
    startTrigger: { conditionGroups: [{ conditions: [condition] }] },
  };
}

function relativeCondition(triggering: Record<string, unknown>): Record<string, unknown> {
  return {
    conditionEdge: 'none',
    name: 'reach',
    delay: 0.5,
    byEntityCondition: {
      triggeringEntities: triggering,
      entityCondition: {
        relativeDistanceCondition: {
          entityRef: { entityRef: 'Ego' },
          relativeDistanceType: 'euclidianDistance',
          rule: 'lessOrEqual',
          value: 10,
        },
      },
    },
  };
}

function activeDoc(): ScenarioDoc {
  const doc = useScenarioStore.getState().current?.doc;
  if (!doc) throw new Error('expected active scenario');
  return doc;
}

function obstacleNamed(name: string): ScenarioObstacle {
  const obstacle = activeDoc().obstacles.find((o) => o.name === name);
  if (!obstacle) throw new Error(`expected obstacle ${name}`);
  return obstacle;
}

function seedFromRaw(raw: Record<string, unknown>): ScenarioDoc {
  const doc = parseScenario(raw);
  useScenarioStore.setState({
    current: { key: 'editor-test', filename: 'scenario.json', doc, dirty: false },
    projString: null,
    selectedObstacleUid: doc.obstacles[0]?.uid ?? null,
    selectedTrafficLightUid: null,
    selectedKind: null,
    notice: null,
  });
  return doc;
}

function renderObstacle(name: string): string {
  jsxCapture.elements = [];
  return renderToStaticMarkup(<ScenarioObstacleForm obstacle={obstacleNamed(name)} />);
}

function capturedByLabel(
  type: 'input' | 'select',
  label: string,
): { props: Record<string, unknown> } {
  const hit = jsxCapture.elements.find(
    (candidate) => candidate.type === type && candidate.props['aria-label'] === label,
  );
  if (!hit) throw new Error(`expected ${type} labeled ${label}`);
  return hit;
}

function optionValues(): string[] {
  return jsxCapture.elements
    .filter((candidate) => candidate.type === 'option')
    .map((candidate) => candidate.props.value)
    .filter((value): value is string => typeof value === 'string');
}

function changeInput(input: { props: Record<string, unknown> }, value: string): void {
  const onChange = input.props.onChange;
  if (typeof onChange !== 'function') throw new Error('expected input change handler');
  onChange({ target: { value } });
}

function changeSelect(select: { props: Record<string, unknown> }, value: string): void {
  const onChange = select.props.onChange;
  if (typeof onChange !== 'function') throw new Error('expected select change handler');
  onChange({ target: { value } });
}

function changeCheckbox(input: { props: Record<string, unknown> }, checked: boolean): void {
  const onChange = input.props.onChange;
  if (typeof onChange !== 'function') throw new Error('expected checkbox change handler');
  onChange({ target: { checked } });
}

const CONDITION_PATH = [
  'scenario',
  'storyboard',
  'stories',
  0,
  'acts',
  0,
  'maneuverGroups',
  0,
  'maneuvers',
  0,
  'events',
  0,
  'startTrigger',
  'conditionGroups',
  0,
  'conditions',
  0,
] as const;

beforeEach(() => {
  vi.restoreAllMocks();
  setLocale('en');
  useScenarioStore.setState({
    current: null,
    projString: null,
    selectedObstacleUid: null,
    selectedTrafficLightUid: null,
    selectedKind: null,
    notice: null,
  });
  useScenarioStore.temporal.getState().clear();
  jsxCapture.elements = [];
});

describe('EventsEditor trigger metadata and triggering entities', () => {
  function seedTriggerScenario(): ScenarioDoc {
    return seedFromRaw(
      osScenario({
        objects: [staticObject('A', 1), staticObject('B', 2)],
        privates: [privateFor('A'), privateFor('B')],
        stories: [
          {
            acts: [
              {
                maneuverGroups: [
                  {
                    actors: { entityRefs: [{ entityRef: 'A' }] },
                    maneuvers: [
                      {
                        events: [
                          eventWithRelativeTrigger(
                            relativeCondition({
                              triggeringEntitiesRule: 'all',
                              entityRefs: [{ entityRef: 'A' }, { entityRef: 'B' }],
                            }),
                          ),
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      }),
    );
  }

  it('exposes condition name/edge/delay and triggering rule/refs, and edits them through the form', () => {
    seedTriggerScenario();
    renderObstacle('A');

    expect(capturedByLabel('input', t('scenario.events.conditionName')).props.value).toBe('reach');
    expect(capturedByLabel('select', t('scenario.events.conditionEdge')).props.value).toBe('none');
    expect(capturedByLabel('input', t('scenario.events.conditionDelay')).props.value).toBe('0.5');
    expect(capturedByLabel('select', t('scenario.events.triggeringEntitiesRule')).props.value).toBe(
      'all',
    );
    expect(
      capturedByLabel('input', t('scenario.events.triggeringEntityAria', { name: 'A' })).props
        .checked,
    ).toBe(true);
    expect(
      capturedByLabel('input', t('scenario.events.triggeringEntityAria', { name: 'B' })).props
        .checked,
    ).toBe(true);
    expect(
      capturedByLabel('input', t('scenario.events.triggeringEntityAria', { name: 'Ego' })).props
        .checked,
    ).toBe(false);

    changeSelect(capturedByLabel('select', t('scenario.events.triggeringEntitiesRule')), 'any');
    let trigger = obstacleNamed('A').events[0]!.trigger!;
    expect(trigger.triggeringEntitiesRule).toBe('any');
    expect(trigger.triggeringEntityRefs).toEqual(['A', 'B']);
    expect(
      at(activeDoc().raw, ...CONDITION_PATH, 'byEntityCondition', 'triggeringEntities'),
    ).toEqual({
      triggeringEntitiesRule: 'any',
      entityRefs: [{ entityRef: 'A' }, { entityRef: 'B' }],
    });

    renderObstacle('A');
    changeCheckbox(
      capturedByLabel('input', t('scenario.events.triggeringEntityAria', { name: 'Ego' })),
      true,
    );
    trigger = obstacleNamed('A').events[0]!.trigger!;
    expect(trigger.triggeringEntityRefs).toEqual(['A', 'B', 'Ego']);
    expect(
      at(activeDoc().raw, ...CONDITION_PATH, 'byEntityCondition', 'triggeringEntities'),
    ).toEqual({
      triggeringEntitiesRule: 'any',
      entityRefs: [{ entityRef: 'A' }, { entityRef: 'B' }, { entityRef: 'Ego' }],
    });

    // 依次取消 A、B、Ego：最后一个不能被取消（OS 要求至少一个 entityRef）
    for (const name of ['A', 'B']) {
      renderObstacle('A');
      changeCheckbox(
        capturedByLabel('input', t('scenario.events.triggeringEntityAria', { name })),
        false,
      );
    }
    renderObstacle('A');
    changeCheckbox(
      capturedByLabel('input', t('scenario.events.triggeringEntityAria', { name: 'Ego' })),
      false,
    );
    expect(obstacleNamed('A').events[0]!.trigger!.triggeringEntityRefs).toEqual(['Ego']);

    renderObstacle('A');
    changeInput(capturedByLabel('input', t('scenario.events.conditionName')), 'approach');
    renderObstacle('A');
    changeSelect(capturedByLabel('select', t('scenario.events.conditionEdge')), 'rising');
    renderObstacle('A');
    changeInput(capturedByLabel('input', t('scenario.events.conditionDelay')), '1.5');
    const cond = at<Record<string, unknown>>(activeDoc().raw, ...CONDITION_PATH);
    expect(cond.name).toBe('approach');
    expect(cond.conditionEdge).toBe('rising');
    expect(cond.delay).toBe(1.5);

    // 清空条件名 → 删除 raw name 键
    renderObstacle('A');
    changeInput(capturedByLabel('input', t('scenario.events.conditionName')), '');
    expect(at<Record<string, unknown>>(activeDoc().raw, ...CONDITION_PATH).name).toBeUndefined();
  });

  it('hides triggering entities for simulationTime triggers and seeds new relative triggers with Ego', () => {
    seedTriggerScenario();
    renderObstacle('A');
    changeSelect(capturedByLabel('select', t('scenario.events.triggerTypeAria')), 'simulationTime');
    renderObstacle('A');
    expect(
      jsxCapture.elements.some(
        (candidate) =>
          candidate.props['aria-label'] === t('scenario.events.triggeringEntitiesRule'),
      ),
    ).toBe(false);

    changeSelect(
      capturedByLabel('select', t('scenario.events.triggerTypeAria')),
      'relativeDistance',
    );
    renderObstacle('A');
    expect(capturedByLabel('select', t('scenario.events.triggeringEntitiesRule')).props.value).toBe(
      'any',
    );
    expect(
      capturedByLabel('input', t('scenario.events.triggeringEntityAria', { name: 'A' })).props
        .checked,
    ).toBe(true);
    expect(
      capturedByLabel('input', t('scenario.events.triggeringEntityAria', { name: 'Ego' })).props
        .checked,
    ).toBe(false);
  });
});

describe('ScenarioObstacleForm kind/category fidelity', () => {
  it('selects and preserves OS categories, keeps vehicle holder extras on vehicle↔bicycle, and resets on cross-family kind change', () => {
    seedFromRaw(
      osScenario({
        objects: [
          {
            name: 'truck1',
            id: 21,
            entityObject: {
              vehicle: {
                vehicleCategory: 'truck',
                mass: 12000,
                boundingBox: { dimensions: { length: 10, width: 2.5, height: 3.5 } },
              },
            },
          },
        ],
        privates: [privateFor('truck1')],
      }),
    );
    renderObstacle('truck1');

    const kindSelect = capturedByLabel('select', t('common.type'));
    expect(kindSelect.props.value).toBe('vehicle');
    expect(optionValues()).toContain('miscObject');
    expect(optionValues()).not.toContain('unknown');
    const categorySelect = capturedByLabel('select', t('scenario.field.category'));
    expect(categorySelect.props.value).toBe('truck');
    expect(optionValues()).toContain('van');

    changeSelect(categorySelect, 'van');
    expect(obstacleNamed('truck1')).toMatchObject({ kind: 'vehicle', category: 'van' });
    expect(
      at(
        activeDoc().raw,
        'scenario',
        'entities',
        'scenarioObjects',
        0,
        'entityObject',
        'vehicle',
        'vehicleCategory',
      ),
    ).toBe('van');

    renderObstacle('truck1');
    changeSelect(capturedByLabel('select', t('scenario.field.category')), 'bicycle');
    expect(obstacleNamed('truck1')).toMatchObject({ kind: 'bicycle', category: 'bicycle' });
    const vehicle = at<Record<string, unknown>>(
      activeDoc().raw,
      'scenario',
      'entities',
      'scenarioObjects',
      0,
      'entityObject',
      'vehicle',
    );
    expect(vehicle.vehicleCategory).toBe('bicycle');
    expect(vehicle.mass).toBe(12000);

    renderObstacle('truck1');
    changeSelect(capturedByLabel('select', t('common.type')), 'pedestrian');
    const pedestrian = obstacleNamed('truck1');
    expect(pedestrian).toMatchObject({ kind: 'pedestrian', category: 'pedestrian' });
    expect(
      at(
        activeDoc().raw,
        'scenario',
        'entities',
        'scenarioObjects',
        0,
        'entityObject',
        'pedestrian',
        'pedestrianCategory',
      ),
    ).toBe('pedestrian');
  });

  it('edits miscObject category/dims and switches to staticObstacle without losing raw structure', () => {
    seedFromRaw(
      osScenario({
        objects: [
          {
            name: 'barrier1',
            id: 11,
            entityObject: {
              miscObject: {
                miscObjectCategory: 'barrier',
                mass: 50,
                boundingBox: { dimensions: { length: 3, width: 0.5, height: 1 } },
              },
            },
          },
        ],
        privates: [privateFor('barrier1')],
      }),
    );
    renderObstacle('barrier1');
    expect(capturedByLabel('select', t('common.type')).props.value).toBe('miscObject');
    const categorySelect = capturedByLabel('select', t('scenario.field.category'));
    expect(categorySelect.props.value).toBe('barrier');
    expect(optionValues()).toContain('railing');

    changeSelect(categorySelect, 'railing');
    const misc = at<Record<string, unknown>>(
      activeDoc().raw,
      'scenario',
      'entities',
      'scenarioObjects',
      0,
      'entityObject',
      'miscObject',
    );
    expect(misc.miscObjectCategory).toBe('railing');
    expect(misc.mass).toBe(50);
    expect(misc.boundingBox).toEqual({ dimensions: { length: 3, width: 0.5, height: 1 } });

    renderObstacle('barrier1');
    changeSelect(capturedByLabel('select', t('common.type')), 'staticObstacle');
    const eo = at<Record<string, unknown>>(
      activeDoc().raw,
      'scenario',
      'entities',
      'scenarioObjects',
      0,
      'entityObject',
    );
    expect(Object.keys(eo)).toEqual(['unknownUnmovableObject']);
    renderObstacle('barrier1');
    expect(
      jsxCapture.elements.some(
        (candidate) => candidate.props['aria-label'] === t('scenario.field.category'),
      ),
    ).toBe(false);
  });

  it('keeps classic kind options free of miscObject and hides category', () => {
    useScenarioStore.getState().newScenario('classic', { mapDir: 'm/c' });
    useScenarioStore.getState().addObstacle(makeObstacle('vehicle', { x: 1, y: 2 }, 1));
    jsxCapture.elements = [];
    renderToStaticMarkup(<ScenarioObstacleForm obstacle={activeDoc().obstacles[0]!} />);
    capturedByLabel('select', t('common.type'));
    expect(optionValues()).toContain('unknown');
    expect(optionValues()).not.toContain('miscObject');
    expect(
      jsxCapture.elements.some(
        (candidate) => candidate.props['aria-label'] === t('scenario.field.category'),
      ),
    ).toBe(false);
  });
});
