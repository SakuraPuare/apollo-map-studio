import React from 'react';
import type * as JsxDevRuntime from 'react/jsx-dev-runtime';
import type * as JsxRuntime from 'react/jsx-runtime';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { setLocale, t } from '@/i18n';
import { makeBlankScenario, makeObstacle } from '@/io/scenario/factory';
import { parseScenario } from '@/io/scenario/parse';
import { serializeScenario } from '@/io/scenario/serialize';
import { validateApolloScenarioFile } from '@/io/scenario/schema';
import { useScenarioStore } from '@/stores/scenarioStore';
import type {
  ScenarioDoc,
  ScenarioEvent,
  ScenarioFormat,
  ScenarioObstacle,
  ScenarioTrafficLight,
} from '@/types/scenario';
import { ScenarioEgoForm } from '@/features/editor/components/panels/InspectorForms/ScenarioEgoForm';
import { ScenarioObstacleForm } from '@/features/editor/components/panels/InspectorForms/ScenarioObstacleForm';
import { ScenarioTrafficLightForm } from '@/features/editor/components/panels/InspectorForms/ScenarioTrafficLightForm';

const jsxCapture = vi.hoisted(() => ({
  elements: [] as Array<{ type: unknown; props: Record<string, unknown> }>,
}));

function recordCapturedElement(type: unknown, props: unknown): void {
  if (typeof type !== 'string' || typeof props !== 'object' || props === null) return;
  jsxCapture.elements.push({ type, props: asRecord(props) });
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

function renderForCapture(node: React.ReactElement): string {
  jsxCapture.elements = [];
  return renderToStaticMarkup(node);
}

function activeDoc(): ScenarioDoc {
  const doc = useScenarioStore.getState().current?.doc;
  if (!doc) throw new Error('expected active scenario');
  return doc;
}

function activeObstacle(): ScenarioObstacle {
  const ob = activeDoc().obstacles[0];
  if (!ob) throw new Error('expected active obstacle');
  return ob;
}

function activeLight(): ScenarioTrafficLight {
  const light = activeDoc().trafficLights[0];
  if (!light) throw new Error('expected active traffic light');
  return light;
}

function seedFromRaw(raw: Record<string, unknown>): ScenarioDoc {
  const doc = parseScenario(raw);
  useScenarioStore.setState({
    current: { key: 'scenario-form-test', filename: 'scenario.json', doc, dirty: false },
    projString: null,
    selectedObstacleUid: doc.obstacles[0]?.uid ?? null,
    selectedTrafficLightUid: doc.trafficLights[0]?.uid ?? null,
    selectedKind: null,
    notice: null,
  });
  return doc;
}

function seedConfigured(
  format: ScenarioFormat,
  configure: (doc: ScenarioDoc) => void,
): ScenarioDoc {
  const doc = makeBlankScenario(format);
  configure(doc);
  return seedFromRaw(serializeScenario(doc));
}

function seedOpenObstacle(
  obstacle: Partial<ScenarioObstacle> = {},
  events: ScenarioEvent[] = [],
): ScenarioDoc {
  return seedConfigured('openscenario', (doc) => {
    const base = makeObstacle('vehicle', { x: 11, y: 12, h: 0.5 }, 1);
    doc.obstacles = [{ ...base, name: 'NPC_1', events, ...obstacle }];
  });
}

function blockingDiagnostics(raw: Record<string, unknown>) {
  return validateApolloScenarioFile(raw).filter(
    (d) => d.severity === 'error' || d.code === 'unknown-key',
  );
}

function capturedElement(
  type: string,
  predicate: (props: Record<string, unknown>) => boolean,
  occurrence = 0,
): { props: Record<string, unknown> } {
  const matches = jsxCapture.elements.filter(
    (candidate) => candidate.type === type && predicate(candidate.props),
  );
  const element = matches[occurrence];
  if (!element) throw new Error(`expected captured ${type} #${occurrence + 1}`);
  return element;
}

function capturedInputByLabel(label: string, occurrence = 0): { props: Record<string, unknown> } {
  return capturedElement('input', (props) => props['aria-label'] === label, occurrence);
}

function capturedSelectByLabel(label: string, occurrence = 0): { props: Record<string, unknown> } {
  return capturedElement('select', (props) => props['aria-label'] === label, occurrence);
}

function capturedButtonByText(text: string): { props: Record<string, unknown> } {
  return capturedElement('button', (props) => textContent(props.children).includes(text));
}

function capturedButtonByLabel(label: string): { props: Record<string, unknown> } {
  return capturedElement('button', (props) => props['aria-label'] === label);
}

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('expected object');
  }
  return value as Record<string, unknown>;
}

function textContent(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) return value.map(textContent).join('');
  if (React.isValidElement(value) && typeof value.props === 'object' && value.props !== null) {
    if ('children' in value.props) return textContent(value.props.children);
  }
  return '';
}

function changeCapturedInput(input: { props: Record<string, unknown> }, value: string) {
  const onChange = input.props.onChange;
  if (typeof onChange !== 'function') throw new Error('expected input change handler');
  onChange({ target: { value } });
}

function changeCapturedSelect(select: { props: Record<string, unknown> }, value: string) {
  const onChange = select.props.onChange;
  if (typeof onChange !== 'function') throw new Error('expected select change handler');
  onChange({ target: { value } });
}

function capturedSelectOptions(label: string, occurrence = 0): string[] {
  const select = capturedSelectByLabel(label, occurrence);
  const values: string[] = [];
  const visit = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }
    if (!React.isValidElement(node)) return;
    const props = node.props as { value?: unknown; children?: unknown };
    if (node.type === 'option') values.push(String(props.value ?? ''));
    visit(props.children);
  };
  visit(select.props.children);
  return values;
}

function toggleCapturedCheckbox(input: { props: Record<string, unknown> }, checked: boolean) {
  const onChange = input.props.onChange;
  if (typeof onChange !== 'function') throw new Error('expected checkbox change handler');
  onChange({ target: { checked } });
}

function clickCapturedButton(button: { props: Record<string, unknown> }) {
  const onClick = button.props.onClick;
  if (typeof onClick !== 'function') throw new Error('expected button click handler');
  onClick();
}

function renderTrafficLightForm(): string {
  return renderForCapture(<ScenarioTrafficLightForm light={activeLight()} />);
}

function renderObstacleForm(): string {
  return renderForCapture(<ScenarioObstacleForm obstacle={activeObstacle()} />);
}

function renderEgoForm(): string {
  return renderForCapture(<ScenarioEgoForm ego={activeDoc().ego} />);
}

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

describe('ScenarioTrafficLightForm completeness', () => {
  it('exposes and edits location z, initial blink/keepTime, phase blink, and clears trigger value on NA', () => {
    seedConfigured('openscenario', (doc) => {
      doc.trafficLights = [
        {
          uid: 'tl-1',
          signalId: 'Signal_1',
          location: { x: 100, y: 200, z: 30.5 },
          triggerType: 'DISTANCE',
          triggerValue: 12,
          initialColor: 'YELLOW',
          initialBlink: true,
          initialKeepTime: 7.25,
          stateGroup: [
            { color: 'RED', keepTime: 12, blink: false },
            { color: 'GREEN', keepTime: 8, blink: true },
          ],
          ref: null,
        },
      ];
    });

    const html = renderTrafficLightForm();
    expect(html).toContain(t('scenario.field.z'));
    expect(html).toContain(t('scenario.field.initialBlink'));
    expect(html).toContain(t('scenario.field.initialKeepTime'));
    expect(html).toContain(t('scenario.timing.phaseBlinkAria', { index: 1 }));
    expect(capturedInputByLabel(t('scenario.field.z')).props.value).toBe('30.5');
    expect(capturedInputByLabel(t('scenario.field.initialKeepTime')).props.value).toBe('7.25');
    expect(capturedInputByLabel(t('scenario.field.initialBlink')).props.checked).toBe(true);
    expect(
      capturedInputByLabel(t('scenario.timing.phaseBlinkAria', { index: 1 })).props.checked,
    ).toBe(false);
    expect(
      capturedInputByLabel(t('scenario.timing.phaseBlinkAria', { index: 2 })).props.checked,
    ).toBe(true);

    changeCapturedInput(capturedInputByLabel(t('scenario.field.z')), '33.5');
    expect(activeLight().location.z).toBe(33.5);
    renderTrafficLightForm();
    expect(capturedInputByLabel(t('scenario.field.z')).props.value).toBe('33.5');

    toggleCapturedCheckbox(capturedInputByLabel(t('scenario.field.initialBlink')), false);
    expect(activeLight().initialBlink).toBe(false);
    renderTrafficLightForm();
    expect(capturedInputByLabel(t('scenario.field.initialBlink')).props.checked).toBe(false);

    changeCapturedInput(capturedInputByLabel(t('scenario.field.initialKeepTime')), '9.5');
    expect(activeLight().initialKeepTime).toBe(9.5);
    renderTrafficLightForm();
    expect(capturedInputByLabel(t('scenario.field.initialKeepTime')).props.value).toBe('9.5');

    toggleCapturedCheckbox(
      capturedInputByLabel(t('scenario.timing.phaseBlinkAria', { index: 1 })),
      true,
    );
    expect(activeLight().stateGroup[0]?.blink).toBe(true);
    renderTrafficLightForm();
    expect(
      capturedInputByLabel(t('scenario.timing.phaseBlinkAria', { index: 1 })).props.checked,
    ).toBe(true);

    changeCapturedSelect(capturedSelectByLabel(t('scenario.field.trigger')), 'NA');
    expect(activeLight().triggerType).toBe('NA');
    expect(activeLight().triggerValue).toBeUndefined();
    const rawLights = asRecord(asRecord(activeDoc().raw.scenario).roadNetwork)
      .trafficLights as Array<Record<string, unknown>>;
    const rawLight = rawLights[0]!;
    expect(rawLight.location).toMatchObject({ z: 33.5 });
    expect(rawLight.initialState).toMatchObject({ blink: false, keepTime: 9.5 });
    const rawStates = rawLight.stateGroup as Array<Record<string, unknown>>;
    expect(rawStates[0]).toMatchObject({ blink: true });
    expect(rawLight).not.toHaveProperty('triggerValue');
  });
});

describe('ScenarioObstacleForm trajectory vertex editing', () => {
  it('exposes and edits OpenSCENARIO vertex h/v while preserving z through store and raw round-trip', () => {
    seedOpenObstacle({
      moving: true,
      trajectory: [
        { x: 11, y: 12, z: 3, h: 0.4, v: 5 },
        { x: 20, y: 22, z: 6, h: 0.7, v: 8 },
      ],
    });

    const html = renderObstacleForm();
    expect(html).toContain(t('scenario.points.headingAria', { index: 1 }));
    expect(html).toContain(t('scenario.points.vAria', { index: 1 }));
    expect(activeObstacle().trajectory[0]).toEqual({ x: 11, y: 12, z: 3, h: 0.4, v: 5 });
    expect(capturedInputByLabel(t('scenario.points.headingAria', { index: 1 })).props.value).toBe(
      '0.4',
    );
    expect(capturedInputByLabel(t('scenario.points.vAria', { index: 1 })).props.value).toBe('5');

    changeCapturedInput(capturedInputByLabel(t('scenario.points.xAria', { index: 1 })), '12');
    expect(activeObstacle().trajectory[0]).toEqual({ x: 12, y: 12, z: 3, h: 0.4, v: 5 });
    renderObstacleForm();

    changeCapturedInput(
      capturedInputByLabel(t('scenario.points.headingAria', { index: 1 })),
      '0.9',
    );
    expect(activeObstacle().trajectory[0]).toEqual({ x: 12, y: 12, z: 3, h: 0.9, v: 5 });
    renderObstacleForm();

    changeCapturedInput(capturedInputByLabel(t('scenario.points.vAria', { index: 1 })), '6.5');
    expect(activeObstacle().trajectory[0]).toEqual({ x: 12, y: 12, z: 3, h: 0.9, v: 6.5 });
    renderObstacleForm();

    const rawVertices = trajectoryVertices(activeDoc().raw);
    expect(rawVertices[0]).toMatchObject({
      position: { worldPosition: { x: 12, y: 12, z: 3, h: 0.9, v: 6.5 } },
    });

    clickCapturedButton(capturedButtonByText(t('scenario.points.addVertex')));
    expect(activeObstacle().trajectory).toHaveLength(3);
    expect(activeObstacle().trajectory[0]).toMatchObject({ z: 3, h: 0.9, v: 6.5 });
    const grownVertices = trajectoryVertices(activeDoc().raw);
    expect(grownVertices).toHaveLength(3);
    expect(grownVertices[0]).toMatchObject({
      position: { worldPosition: { z: 3, h: 0.9, v: 6.5 } },
    });
  });

  it('exposes and edits classic vertex speed/h while preserving both through store and raw', () => {
    seedConfigured('classic', (doc) => {
      const base = makeObstacle('vehicle', { x: 11, y: 12, h: 0.5 }, 1);
      doc.obstacles = [
        {
          ...base,
          moving: true,
          trajectory: [
            { x: 11, y: 12, h: 0.4, speed: 5 },
            { x: 20, y: 22, h: 0.7, speed: 8 },
          ],
        },
      ];
    });

    const html = renderObstacleForm();
    expect(html).toContain(t('scenario.points.speedAria', { index: 1 }));
    expect(html).toContain(t('scenario.points.headingAria', { index: 1 }));
    expect(activeObstacle().trajectory[0]).toEqual({ x: 11, y: 12, h: 0.4, speed: 5 });
    expect(capturedInputByLabel(t('scenario.points.speedAria', { index: 1 })).props.value).toBe(
      '5',
    );
    expect(capturedInputByLabel(t('scenario.points.headingAria', { index: 1 })).props.value).toBe(
      '0.4',
    );

    changeCapturedInput(capturedInputByLabel(t('scenario.points.speedAria', { index: 1 })), '7.5');
    expect(activeObstacle().trajectory[0]).toEqual({ x: 11, y: 12, h: 0.4, speed: 7.5 });
    renderObstacleForm();

    changeCapturedInput(
      capturedInputByLabel(t('scenario.points.headingAria', { index: 1 })),
      '0.8',
    );
    expect(activeObstacle().trajectory[0]).toEqual({ x: 11, y: 12, h: 0.8, speed: 7.5 });
    const tracked = classicTrackedPoints(activeDoc().raw);
    expect(tracked[0]).toMatchObject({ x: 11, y: 12, heading: 0.8, speed: 7.5 });

    clickCapturedButton(capturedButtonByText(t('scenario.points.addVertex')));
    expect(activeObstacle().trajectory).toHaveLength(3);
    const grown = classicTrackedPoints(activeDoc().raw);
    expect(grown).toHaveLength(3);
    expect(grown[0]).toMatchObject({ x: 11, y: 12, heading: 0.8, speed: 7.5 });
  });
});

function trajectoryVertices(raw: Record<string, unknown>): Array<Record<string, unknown>> {
  const scenario = asRecord(raw.scenario);
  const storyboard = asRecord(scenario.storyboard);
  const init = asRecord(storyboard.init);
  const actions = asRecord(init.actions);
  const privates = actions.privates as Array<Record<string, unknown>>;
  const privateActions = privates[0]!.privateActions as Array<Record<string, unknown>>;
  const routing = asRecord(privateActions.find((a) => a.routingAction)!.routingAction);
  const fta = asRecord(routing.followTrajectoryAction ?? {});
  const tr = asRecord(fta.trajectoryRef ?? {});
  const trajectory = asRecord(tr.trajectory ?? {});
  const shape = asRecord(trajectory.shape ?? {});
  const polyline = asRecord(shape.polyline ?? {});
  return polyline.vertices as Array<Record<string, unknown>>;
}

function classicTrackedPoints(raw: Record<string, unknown>): Array<Record<string, unknown>> {
  const scenario = asRecord(raw.scenario);
  const agents = scenario.agent as Array<Record<string, unknown>>;
  return agents[0]!.trackedPoint as Array<Record<string, unknown>>;
}

describe('ScenarioEgoForm completeness', () => {
  it('exposes and edits end heading and parking point through store and raw', () => {
    seedConfigured('openscenario', (doc) => {
      doc.ego = {
        start: { x: 1, y: 2, h: 0.25, z: 5 },
        end: { x: 20, y: 30, h: 1.2, z: 2.5 },
        waypoints: [{ x: 5, y: 6 }],
        parkingPoint: { x: 25, y: 35, z: 1 },
        startVelocity: 4.5,
        startAcceleration: 0.2,
      };
    });

    let html = renderEgoForm();
    expect(html).toContain(t('scenario.field.endHeading'));
    expect(html).toContain(t('scenario.section.parking'));
    expect(html).toContain(t('scenario.field.parkingX'));
    expect(html).toContain(t('scenario.field.parkingY'));
    expect(capturedInputByLabel(t('scenario.field.endHeading')).props.value).toBe('1.2');
    expect(capturedInputByLabel(t('scenario.field.parkingX')).props.value).toBe('25');
    expect(capturedInputByLabel(t('scenario.field.parkingY')).props.value).toBe('35');

    changeCapturedInput(capturedInputByLabel(t('scenario.field.endHeading')), '1.7');
    expect(activeDoc().ego.end!.h).toBe(1.7);
    renderEgoForm();
    expect(capturedInputByLabel(t('scenario.field.endHeading')).props.value).toBe('1.7');

    changeCapturedInput(capturedInputByLabel(t('scenario.field.parkingX')), '27');
    expect(activeDoc().ego.parkingPoint).toMatchObject({ x: 27, y: 35, z: 1 });
    renderEgoForm();

    changeCapturedInput(capturedInputByLabel(t('scenario.field.parkingY')), '37');
    expect(activeDoc().ego.parkingPoint).toMatchObject({ x: 27, y: 37, z: 1 });
    const autoCarInfo = asRecord(asRecord(activeDoc().raw.scenario).autoCarInfo);
    expect(autoCarInfo.end).toMatchObject({ heading: 1.7 });
    expect(autoCarInfo.parkingPoint).toMatchObject({ x: 27, y: 37 });

    renderEgoForm();
    clickCapturedButton(capturedButtonByText(t('scenario.points.removeParkingPoint')));
    expect(activeDoc().ego.parkingPoint).toBeUndefined();
    expect(asRecord(asRecord(activeDoc().raw.scenario).autoCarInfo)).not.toHaveProperty(
      'parkingPoint',
    );

    html = renderEgoForm();
    expect(html).toContain(t('scenario.points.addParkingPoint'));
    clickCapturedButton(capturedButtonByText(t('scenario.points.addParkingPoint')));
    expect(activeDoc().ego.parkingPoint).toEqual({ x: 20, y: 30 });
  });
});

describe('ScenarioObstacleForm classic trigger and events visibility', () => {
  it('shows classic trigger fields, hides EventsEditor, and edits trigger fields', () => {
    seedConfigured('classic', (doc) => {
      const base = makeObstacle('vehicle', { x: 11, y: 12, h: 0.5 }, 1);
      doc.obstacles = [
        {
          ...base,
          triggerType: 'DISTANCE',
          triggerValue: 30,
          trajectory: [
            { x: 11, y: 12, h: 0.4, speed: 5 },
            { x: 20, y: 22, h: 0.7, speed: 8 },
          ],
        },
      ];
    });

    const html = renderObstacleForm();
    expect(html).toContain(t('scenario.section.trigger'));
    expect(html).toContain(t('scenario.field.triggerValue'));
    expect(html).not.toContain(t('scenario.section.dynamicEvents'));
    expect(html).not.toContain(t('scenario.events.add'));
    expect(capturedSelectByLabel(t('scenario.field.trigger')).props.value).toBe('DISTANCE');
    expect(capturedInputByLabel(t('scenario.field.triggerValue')).props.value).toBe('30');

    changeCapturedSelect(capturedSelectByLabel(t('scenario.field.trigger')), 'TIME');
    expect(activeObstacle().triggerType).toBe('TIME');
    renderObstacleForm();
    expect(capturedSelectByLabel(t('scenario.field.trigger')).props.value).toBe('TIME');

    changeCapturedInput(capturedInputByLabel(t('scenario.field.triggerValue')), '45');
    expect(activeObstacle().triggerValue).toBe(45);
    let agent = classicAgent(activeDoc().raw);
    expect(agent).toMatchObject({ triggerType: 'TIME', startDistance: 45 });
    expect(blockingDiagnostics(activeDoc().raw)).toEqual([]);

    renderObstacleForm();
    changeCapturedSelect(capturedSelectByLabel(t('scenario.field.trigger')), 'NA');
    expect(activeObstacle().triggerType).toBe('NA');
    expect(activeObstacle().triggerValue).toBeUndefined();
    agent = classicAgent(activeDoc().raw);
    expect(agent).not.toHaveProperty('triggerType');
    expect(agent).not.toHaveProperty('startDistance');
    expect(blockingDiagnostics(activeDoc().raw)).toEqual([]);
  });
});

function classicAgent(raw: Record<string, unknown>): Record<string, unknown> {
  const scenario = asRecord(raw.scenario);
  const agents = scenario.agent as Array<Record<string, unknown>>;
  return agents[0]!;
}

describe('EventsEditor completeness', () => {
  it('exposes event name, trigger rule, action dynamics, and edits them through the store', () => {
    seedOpenObstacle(
      {
        moving: true,
        trajectory: [
          { x: 11, y: 12 },
          { x: 20, y: 22 },
        ],
      },
      [
        {
          uid: 'evt-1',
          name: 'slow-down',
          trigger: { kind: 'simulationTime', rule: 'greaterOrEqual', value: 5 },
          action: {
            kind: 'speed',
            targetSpeed: 8,
            dynamicsShape: 'linear',
            dynamicsDimension: 'time',
            dynamicsValue: 2,
          },
          ref: null,
        },
      ],
    );

    const html = renderObstacleForm();
    expect(html).toContain(t('scenario.events.name'));
    expect(html).toContain(t('scenario.events.triggerRule'));
    expect(html).toContain(t('scenario.events.dynamicsShape'));
    expect(html).toContain(t('scenario.events.dynamicsDimension'));
    expect(html).toContain(t('scenario.events.dynamicsValue'));
    expect(capturedInputByLabel(t('scenario.events.name')).props.value).toBe('slow-down');
    expect(capturedSelectByLabel(t('scenario.events.triggerRule')).props.value).toBe(
      'greaterOrEqual',
    );
    expect(capturedSelectByLabel(t('scenario.events.dynamicsShape')).props.value).toBe('linear');
    expect(capturedSelectByLabel(t('scenario.events.dynamicsDimension')).props.value).toBe('time');
    expect(capturedInputByLabel(t('scenario.events.dynamicsValue')).props.value).toBe('2');

    changeCapturedInput(capturedInputByLabel(t('scenario.events.name')), 'brake-now');
    expect(activeObstacle().events[0]?.name).toBe('brake-now');
    renderObstacleForm();
    expect(capturedInputByLabel(t('scenario.events.name')).props.value).toBe('brake-now');

    changeCapturedSelect(capturedSelectByLabel(t('scenario.events.triggerRule')), 'lessOrEqual');
    expect(activeObstacle().events[0]?.trigger).toMatchObject({ rule: 'lessOrEqual' });
    renderObstacleForm();

    changeCapturedInput(capturedInputByLabel(t('scenario.events.triggerValue')), '7.5');
    expect(activeObstacle().events[0]?.trigger).toMatchObject({ value: 7.5 });
    renderObstacleForm();

    changeCapturedInput(capturedInputByLabel(t('scenario.events.targetSpeed')), '3.5');
    expect(activeObstacle().events[0]?.action).toMatchObject({
      kind: 'speed',
      targetSpeed: 3.5,
    });
    renderObstacleForm();

    changeCapturedSelect(capturedSelectByLabel(t('scenario.events.dynamicsDimension')), 'distance');
    expect(activeObstacle().events[0]?.action).toMatchObject({ dynamicsDimension: 'distance' });
    renderObstacleForm();

    changeCapturedInput(capturedInputByLabel(t('scenario.events.dynamicsValue')), '4.5');
    expect(activeObstacle().events[0]?.action).toMatchObject({ dynamicsValue: 4.5 });
    expect(blockingDiagnostics(activeDoc().raw)).toEqual([]);
  });

  it('seeds required trigger/action target data for new events and validates cleanly', () => {
    seedConfigured('openscenario', (doc) => {
      const first = makeObstacle('vehicle', { x: 11, y: 12, h: 0.5 }, 1);
      const second = makeObstacle('vehicle', { x: 31, y: 32, h: 0.5 }, 2);
      doc.obstacles = [
        {
          ...first,
          name: 'NPC_1',
          moving: true,
          trajectory: [
            { x: 11, y: 12 },
            { x: 20, y: 22 },
          ],
        },
        {
          ...second,
          name: 'NPC_2',
          moving: true,
          trajectory: [
            { x: 31, y: 32 },
            { x: 40, y: 42 },
          ],
        },
      ];
    });

    let html = renderObstacleForm();
    expect(html).toContain(t('scenario.events.add'));
    clickCapturedButton(capturedButtonByText(t('scenario.events.add')));
    expect(activeObstacle().events).toHaveLength(1);
    renderObstacleForm();

    changeCapturedSelect(capturedSelectByLabel(t('scenario.events.triggerTypeAria')), 'distance');
    expect(activeObstacle().events[0]?.trigger).toMatchObject({
      kind: 'distance',
      position: { x: 0, y: 0 },
    });
    html = renderObstacleForm();
    expect(html).toContain(t('scenario.events.triggerPositionX'));
    expect(html).toContain(t('scenario.events.triggerPositionY'));

    changeCapturedInput(capturedInputByLabel(t('scenario.events.triggerPositionX')), '25');
    expect(activeObstacle().events[0]?.trigger).toMatchObject({ position: { x: 25, y: 0 } });
    renderObstacleForm();

    changeCapturedInput(capturedInputByLabel(t('scenario.events.triggerPositionY')), '30');
    expect(activeObstacle().events[0]?.trigger).toMatchObject({ position: { x: 25, y: 30 } });
    renderObstacleForm();
    expect(blockingDiagnostics(activeDoc().raw)).toEqual([]);

    changeCapturedSelect(
      capturedSelectByLabel(t('scenario.events.relativeDistanceType')),
      'euclidianDistance',
    );
    expect(activeObstacle().events[0]?.trigger).toMatchObject({
      relativeDistanceType: 'euclidianDistance',
    });
    renderObstacleForm();

    changeCapturedSelect(
      capturedSelectByLabel(t('scenario.events.triggerTypeAria')),
      'relativeDistance',
    );
    expect(activeObstacle().events[0]?.trigger).toMatchObject({
      kind: 'relativeDistance',
      targetRef: 'Ego',
    });
    html = renderObstacleForm();
    expect(html).toContain(t('scenario.events.triggerTargetRef'));
    expect(capturedSelectByLabel(t('scenario.events.triggerTargetRef')).props.value).toBe('Ego');
    expect(capturedSelectOptions(t('scenario.events.triggerTargetRef'))).toEqual([
      '',
      'Ego',
      'NPC_1',
      'NPC_2',
    ]);

    changeCapturedSelect(capturedSelectByLabel(t('scenario.events.triggerTargetRef')), 'NPC_2');
    expect(activeObstacle().events[0]?.trigger).toMatchObject({ targetRef: 'NPC_2' });
    renderObstacleForm();
    expect(blockingDiagnostics(activeDoc().raw)).toEqual([]);

    changeCapturedSelect(capturedSelectByLabel(t('scenario.events.actionTypeAria')), 'laneChange');
    expect(activeObstacle().events[0]?.action).toMatchObject({
      kind: 'laneChange',
      relativeTargetLane: 1,
      targetRef: 'NPC_1',
    });
    renderObstacleForm();
    expect(blockingDiagnostics(activeDoc().raw)).toEqual([]);
    expect(capturedSelectByLabel(t('scenario.events.targetRef')).props.value).toBe('NPC_1');
    expect(capturedSelectByLabel(t('scenario.events.triggerTargetRef')).props.value).toBe('NPC_2');

    changeCapturedSelect(capturedSelectByLabel(t('scenario.events.targetRef')), 'NPC_2');
    expect(activeObstacle().events[0]?.action).toMatchObject({ targetRef: 'NPC_2' });
    expect(activeObstacle().events[0]?.trigger).toMatchObject({ targetRef: 'NPC_2' });
    renderObstacleForm();

    changeCapturedInput(capturedInputByLabel(t('scenario.events.relativeTargetLaneAria')), '-2');
    expect(activeObstacle().events[0]?.action).toMatchObject({ relativeTargetLane: -2 });
    renderObstacleForm();

    changeCapturedSelect(capturedSelectByLabel(t('scenario.events.dynamicsDimension')), 'distance');
    expect(activeObstacle().events[0]?.action).toMatchObject({ dynamicsDimension: 'distance' });
    renderObstacleForm();

    changeCapturedInput(capturedInputByLabel(t('scenario.events.dynamicsValue')), '6');
    expect(activeObstacle().events[0]?.action).toMatchObject({ dynamicsValue: 6 });
    expect(blockingDiagnostics(activeDoc().raw)).toEqual([]);
  });

  it('renders and edits multi-actions while keeping the first action mirrored', () => {
    const speedAction = {
      kind: 'speed' as const,
      targetSpeed: 8,
      dynamicsShape: 'linear' as const,
      dynamicsDimension: 'time' as const,
      dynamicsValue: 2,
    };
    const laneAction = {
      kind: 'laneChange' as const,
      relativeTargetLane: 1,
      targetRef: 'NPC_2',
      dynamicsDimension: 'distance',
      dynamicsValue: 4,
    };
    seedOpenObstacle(
      {
        moving: true,
        trajectory: [
          { x: 11, y: 12 },
          { x: 20, y: 22 },
        ],
      },
      [
        {
          uid: 'evt-multi',
          name: 'multi-event',
          trigger: { kind: 'simulationTime', rule: 'greaterOrEqual', value: 3 },
          action: speedAction,
          actions: [speedAction, laneAction],
          ref: null,
        },
      ],
    );

    const html = renderObstacleForm();
    expect(html).toContain(t('scenario.events.actionTitle', { index: 2 }));
    expect(html).toContain(t('scenario.events.addAction'));
    expect(html).toContain(t('scenario.events.removeAction', { index: 2 }));
    expect(activeObstacle().events[0]?.actions?.map((a) => a.kind)).toEqual([
      'speed',
      'laneChange',
    ]);
    expect(capturedSelectByLabel(t('scenario.events.actionTypeAria'), 0).props.value).toBe('speed');
    expect(capturedSelectByLabel(t('scenario.events.actionTypeAria'), 1).props.value).toBe(
      'laneChange',
    );

    changeCapturedInput(capturedInputByLabel(t('scenario.events.targetSpeed')), '6.5');
    expect(activeObstacle().events[0]?.action).toMatchObject({
      kind: 'speed',
      targetSpeed: 6.5,
    });
    expect(activeObstacle().events[0]?.actions?.[1]).toMatchObject({
      kind: 'laneChange',
      relativeTargetLane: 1,
    });
    renderObstacleForm();

    changeCapturedInput(capturedInputByLabel(t('scenario.events.relativeTargetLaneAria')), '-3');
    expect(activeObstacle().events[0]?.actions?.[1]).toMatchObject({ relativeTargetLane: -3 });
    expect(activeObstacle().events[0]?.action).toMatchObject({
      kind: 'speed',
      targetSpeed: 6.5,
    });
    renderObstacleForm();

    clickCapturedButton(capturedButtonByText(t('scenario.events.addAction')));
    expect(activeObstacle().events[0]?.actions?.map((a) => a.kind)).toEqual([
      'speed',
      'laneChange',
      'speed',
    ]);
    expect(activeObstacle().events[0]?.action).toMatchObject({ kind: 'speed' });
    renderObstacleForm();

    clickCapturedButton(capturedButtonByLabel(t('scenario.events.removeAction', { index: 3 })));
    expect(activeObstacle().events[0]?.actions?.map((a) => a.kind)).toEqual([
      'speed',
      'laneChange',
    ]);
    renderObstacleForm();

    clickCapturedButton(capturedButtonByLabel(t('scenario.events.removeAction', { index: 2 })));
    expect(activeObstacle().events[0]?.actions).toBeUndefined();
    expect(activeObstacle().events[0]?.action).toMatchObject({ kind: 'speed' });
    expect(blockingDiagnostics(activeDoc().raw)).toEqual([]);
  });

  it('hand-authors a 68807-style event: relativeDistance to Ego + relativeTargetSpeed factor', () => {
    seedOpenObstacle({
      moving: true,
      trajectory: [
        { x: 11, y: 12 },
        { x: 20, y: 22 },
      ],
    });
    renderObstacleForm();
    clickCapturedButton(capturedButtonByText(t('scenario.events.add')));
    expect(activeObstacle().events).toHaveLength(1);
    expect(activeObstacle().events[0]?.ref).not.toBeNull();
    renderObstacleForm();

    changeCapturedSelect(
      capturedSelectByLabel(t('scenario.events.triggerTypeAria')),
      'relativeDistance',
    );
    expect(activeObstacle().events[0]?.trigger).toMatchObject({
      kind: 'relativeDistance',
      targetRef: 'Ego',
      rule: 'greaterOrEqual',
    });
    renderObstacleForm();
    expect(capturedSelectByLabel(t('scenario.events.triggerTargetRef')).props.value).toBe('Ego');
    expect(capturedSelectOptions(t('scenario.events.triggerTargetRef'))).toEqual([
      '',
      'Ego',
      'NPC_1',
    ]);

    changeCapturedSelect(capturedSelectByLabel(t('scenario.events.triggerRule')), 'lessOrEqual');
    renderObstacleForm();
    changeCapturedInput(capturedInputByLabel(t('scenario.events.triggerValue')), '50');
    renderObstacleForm();
    changeCapturedSelect(
      capturedSelectByLabel(t('scenario.events.relativeDistanceType')),
      'euclidianDistance',
    );
    renderObstacleForm();

    const eventName = '024e627a-85d7-4d01-8847-9957c828c337';
    changeCapturedInput(capturedInputByLabel(t('scenario.events.name')), eventName);
    renderObstacleForm();

    changeCapturedSelect(capturedSelectByLabel(t('scenario.events.speedTargetMode')), 'relative');
    expect(activeObstacle().events[0]?.action).toMatchObject({
      kind: 'speed',
      targetSpeed: 0,
      relativeTargetSpeed: { entityRef: 'Ego', valueType: 'factor', value: 1 },
    });
    renderObstacleForm();
    expect(() => capturedInputByLabel(t('scenario.events.targetSpeed'))).toThrow();
    expect(capturedSelectByLabel(t('scenario.events.relativeTargetRef')).props.value).toBe('Ego');
    expect(capturedSelectOptions(t('scenario.events.relativeTargetRef'))).toEqual(['Ego', 'NPC_1']);
    expect(capturedSelectByLabel(t('scenario.events.speedTargetValueType')).props.value).toBe(
      'factor',
    );
    expect(capturedInputByLabel(t('scenario.events.relativeTargetValue')).props.value).toBe('1');

    changeCapturedSelect(capturedSelectByLabel(t('scenario.events.speedTargetValueType')), 'delta');
    expect(activeObstacle().events[0]?.action).toMatchObject({
      relativeTargetSpeed: { entityRef: 'Ego', valueType: 'delta', value: 1 },
    });
    renderObstacleForm();
    changeCapturedSelect(
      capturedSelectByLabel(t('scenario.events.speedTargetValueType')),
      'factor',
    );
    renderObstacleForm();
    changeCapturedInput(capturedInputByLabel(t('scenario.events.relativeTargetValue')), '0.5');
    renderObstacleForm();
    changeCapturedSelect(capturedSelectByLabel(t('scenario.events.dynamicsDimension')), 'rate');
    renderObstacleForm();
    changeCapturedInput(capturedInputByLabel(t('scenario.events.dynamicsValue')), '2');
    renderObstacleForm();

    const actionName = 'f91d8ffd-eeb8-4858-8491-d88b4e9ad1fc';
    changeCapturedInput(
      capturedInputByLabel(t('scenario.events.actionNameAria', { index: 1 })),
      actionName,
    );
    renderObstacleForm();
    expect(
      capturedInputByLabel(t('scenario.events.actionNameAria', { index: 1 })).props.value,
    ).toBe(actionName);

    const rawEv = firstRawEvent(activeDoc().raw);
    expect(rawEv.name).toBe(eventName);
    const rawAction = rawEventActions(rawEv)[0]!;
    expect(rawAction.name).toBe(actionName);
    const rawSpeed = asRecord(
      asRecord(asRecord(rawAction.privateAction).longitudinalAction).speedAction,
    );
    expect(rawSpeed.speedActionDynamics).toEqual({
      dynamicsDimension: 'rate',
      dynamicsShape: 'linear',
      value: 2,
    });
    expect(rawSpeed.speedActionTarget).toEqual({
      relativeTargetSpeed: {
        entityRef: { entityRef: 'Ego' },
        speedTargetValueType: 'factor',
        value: 0.5,
      },
    });
    const cond = firstRawCondition(rawEv);
    expect(cond.conditionEdge).toBe('none');
    const byEntity = asRecord(cond.byEntityCondition);
    expect(byEntity.triggeringEntities).toEqual({
      triggeringEntitiesRule: 'any',
      entityRefs: [{ entityRef: 'NPC_1' }],
    });
    expect(byEntity.entityCondition).toEqual({
      relativeDistanceCondition: {
        entityRef: { entityRef: 'Ego' },
        relativeDistanceType: 'euclidianDistance',
        rule: 'lessOrEqual',
        value: 50,
      },
    });
    expect(blockingDiagnostics(activeDoc().raw)).toEqual([]);
  });

  it('edits an existing relativeTargetSpeed event without losing it and can switch back to absolute', () => {
    seedOpenObstacle(
      {
        moving: true,
        trajectory: [
          { x: 11, y: 12 },
          { x: 20, y: 22 },
        ],
      },
      [
        {
          uid: 'evt-rel',
          name: '024e627a-85d7-4d01-8847-9957c828c337',
          trigger: {
            kind: 'relativeDistance',
            rule: 'lessOrEqual',
            value: 50,
            targetRef: 'Ego',
            relativeDistanceType: 'euclidianDistance',
          },
          action: {
            kind: 'speed',
            targetSpeed: 0,
            relativeTargetSpeed: { entityRef: 'Ego', valueType: 'factor', value: 0.5 },
            dynamicsShape: 'linear',
            dynamicsDimension: 'rate',
            dynamicsValue: 2,
          },
          ref: null,
        },
      ],
    );

    renderObstacleForm();
    expect(capturedSelectByLabel(t('scenario.events.speedTargetMode')).props.value).toBe(
      'relative',
    );
    expect(capturedSelectByLabel(t('scenario.events.relativeTargetRef')).props.value).toBe('Ego');
    expect(capturedSelectByLabel(t('scenario.events.speedTargetValueType')).props.value).toBe(
      'factor',
    );
    expect(capturedInputByLabel(t('scenario.events.relativeTargetValue')).props.value).toBe('0.5');
    expect(() => capturedInputByLabel(t('scenario.events.targetSpeed'))).toThrow();

    changeCapturedInput(capturedInputByLabel(t('scenario.events.dynamicsValue')), '3');
    expect(activeObstacle().events[0]?.action).toMatchObject({
      kind: 'speed',
      relativeTargetSpeed: { entityRef: 'Ego', valueType: 'factor', value: 0.5 },
      dynamicsValue: 3,
    });
    renderObstacleForm();

    changeCapturedSelect(capturedSelectByLabel(t('scenario.events.relativeTargetRef')), 'NPC_1');
    expect(activeObstacle().events[0]?.action).toMatchObject({
      relativeTargetSpeed: { entityRef: 'NPC_1', valueType: 'factor', value: 0.5 },
    });
    renderObstacleForm();
    changeCapturedSelect(capturedSelectByLabel(t('scenario.events.speedTargetValueType')), 'delta');
    renderObstacleForm();
    changeCapturedInput(capturedInputByLabel(t('scenario.events.relativeTargetValue')), '0.75');
    renderObstacleForm();

    let rawAction = rawEventActions(firstRawEvent(activeDoc().raw))[0]!;
    expect(rawSpeedActionTarget(rawAction)).toEqual({
      relativeTargetSpeed: {
        entityRef: { entityRef: 'NPC_1' },
        speedTargetValueType: 'delta',
        value: 0.75,
      },
    });

    changeCapturedSelect(capturedSelectByLabel(t('scenario.events.speedTargetMode')), 'absolute');
    expect(activeObstacle().events[0]?.action).toMatchObject({ kind: 'speed', targetSpeed: 0 });
    expect(activeObstacle().events[0]?.action).not.toHaveProperty('relativeTargetSpeed');
    renderObstacleForm();
    expect(capturedInputByLabel(t('scenario.events.targetSpeed')).props.value).toBe('0');
    expect(() => capturedSelectByLabel(t('scenario.events.relativeTargetRef'))).toThrow();

    changeCapturedInput(capturedInputByLabel(t('scenario.events.targetSpeed')), '6');
    renderObstacleForm();
    rawAction = rawEventActions(firstRawEvent(activeDoc().raw))[0]!;
    expect(rawSpeedActionTarget(rawAction)).toEqual({ absoluteTargetSpeed: { value: 6 } });
    expect(blockingDiagnostics(activeDoc().raw)).toEqual([]);
  });

  it('offers Ego as a laneChange target reference and writes it into the raw entityRef', () => {
    seedOpenObstacle(
      {
        moving: true,
        trajectory: [
          { x: 11, y: 12 },
          { x: 20, y: 22 },
        ],
      },
      [
        {
          uid: 'evt-lane',
          name: 'lane-change',
          trigger: { kind: 'simulationTime', rule: 'greaterOrEqual', value: 5 },
          action: {
            kind: 'laneChange',
            relativeTargetLane: 1,
            targetRef: 'NPC_1',
            dynamicsDimension: 'distance',
            dynamicsValue: 4,
          },
          ref: null,
        },
      ],
    );

    renderObstacleForm();
    expect(capturedSelectOptions(t('scenario.events.targetRef'))).toEqual(['', 'Ego', 'NPC_1']);

    changeCapturedSelect(capturedSelectByLabel(t('scenario.events.targetRef')), 'Ego');
    expect(activeObstacle().events[0]?.action).toMatchObject({
      kind: 'laneChange',
      targetRef: 'Ego',
    });
    const rawAction = rawEventActions(firstRawEvent(activeDoc().raw))[0]!;
    const pw = asRecord(rawAction.privateAction);
    const lc = asRecord(asRecord(pw.lateralAction).laneChangeAction);
    expect(asRecord(lc.laneChangeTarget).relativeTargetLane).toMatchObject({
      entityRef: { entityRef: 'Ego' },
      value: 1,
    });
    expect(blockingDiagnostics(activeDoc().raw)).toEqual([]);
  });

  it('keeps UUID event/action names editable and intact through raw round-trip', () => {
    seedOpenObstacle(
      {
        moving: true,
        trajectory: [
          { x: 11, y: 12 },
          { x: 20, y: 22 },
        ],
      },
      [
        {
          uid: 'evt-names',
          name: '024e627a-85d7-4d01-8847-9957c828c337',
          trigger: { kind: 'simulationTime', rule: 'greaterOrEqual', value: 5 },
          action: {
            kind: 'speed',
            targetSpeed: 8,
            dynamicsShape: 'linear',
            dynamicsDimension: 'time',
            dynamicsValue: 2,
          },
          ref: null,
        },
      ],
    );
    const seededRaw = structuredClone(activeDoc().raw) as Record<string, unknown>;
    const seededEvent = firstRawEvent(seededRaw);
    seededEvent.name = '024e627a-85d7-4d01-8847-9957c828c337';
    rawEventActions(seededEvent)[0]!.name = 'f91d8ffd-eeb8-4858-8491-d88b4e9ad1fc';
    seedFromRaw(seededRaw);

    renderObstacleForm();
    expect(capturedInputByLabel(t('scenario.events.name')).props.value).toBe(
      '024e627a-85d7-4d01-8847-9957c828c337',
    );
    expect(
      capturedInputByLabel(t('scenario.events.actionNameAria', { index: 1 })).props.value,
    ).toBe('f91d8ffd-eeb8-4858-8491-d88b4e9ad1fc');

    changeCapturedInput(capturedInputByLabel(t('scenario.events.name')), 'renamed-event');
    expect(firstRawEvent(activeDoc().raw).name).toBe('renamed-event');
    expect(rawEventActions(firstRawEvent(activeDoc().raw))[0]!.name).toBe(
      'f91d8ffd-eeb8-4858-8491-d88b4e9ad1fc',
    );
    renderObstacleForm();

    changeCapturedInput(
      capturedInputByLabel(t('scenario.events.actionNameAria', { index: 1 })),
      'renamed-action',
    );
    expect(firstRawEvent(activeDoc().raw).name).toBe('renamed-event');
    expect(rawEventActions(firstRawEvent(activeDoc().raw))[0]!.name).toBe('renamed-action');
    renderObstacleForm();

    changeCapturedInput(capturedInputByLabel(t('scenario.events.triggerValue')), '9');
    expect(firstRawEvent(activeDoc().raw).name).toBe('renamed-event');
    expect(rawEventActions(firstRawEvent(activeDoc().raw))[0]!.name).toBe('renamed-action');
    renderObstacleForm();

    clickCapturedButton(capturedButtonByText(t('scenario.events.addAction')));
    expect(activeObstacle().events[0]?.actions).toHaveLength(2);
    renderObstacleForm();
    expect(rawEventActions(firstRawEvent(activeDoc().raw))[1]!.name).toBeTruthy();
    changeCapturedInput(
      capturedInputByLabel(t('scenario.events.actionNameAria', { index: 2 })),
      'second-action',
    );
    const actions = rawEventActions(firstRawEvent(activeDoc().raw));
    expect(actions[0]!.name).toBe('renamed-action');
    expect(actions[1]!.name).toBe('second-action');
    expect(firstRawEvent(activeDoc().raw).name).toBe('renamed-event');
    expect(blockingDiagnostics(activeDoc().raw)).toEqual([]);
  });
});

function firstRawEvent(raw: Record<string, unknown>): Record<string, unknown> {
  const scenario = asRecord(raw.scenario);
  const storyboard = asRecord(scenario.storyboard);
  const stories = storyboard.stories as Array<Record<string, unknown>>;
  const acts = asRecord(stories[0]).acts as Array<Record<string, unknown>>;
  const groups = asRecord(acts[0]).maneuverGroups as Array<Record<string, unknown>>;
  const maneuvers = asRecord(groups[0]).maneuvers as Array<Record<string, unknown>>;
  const events = asRecord(maneuvers[0]).events as Array<Record<string, unknown>>;
  return events[0]!;
}

function rawEventActions(rawEvent: Record<string, unknown>): Array<Record<string, unknown>> {
  const actions = rawEvent.actions;
  if (!Array.isArray(actions)) throw new Error('expected raw event actions array');
  return actions.map(asRecord);
}

function firstRawCondition(rawEvent: Record<string, unknown>): Record<string, unknown> {
  const trigger = asRecord(rawEvent.startTrigger);
  const groups = trigger.conditionGroups as Array<Record<string, unknown>>;
  const conditions = asRecord(groups[0]).conditions as Array<Record<string, unknown>>;
  return conditions[0]!;
}

function rawSpeedActionTarget(rawAction: Record<string, unknown>): Record<string, unknown> {
  const privateAction = asRecord(rawAction.privateAction);
  const longitudinal = asRecord(privateAction.longitudinalAction);
  const speedAction = asRecord(longitudinal.speedAction);
  return asRecord(speedAction.speedActionTarget);
}
