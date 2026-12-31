import React from 'react';
import type * as JsxDevRuntime from 'react/jsx-dev-runtime';
import type * as JsxRuntime from 'react/jsx-runtime';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { setLocale, t } from '@/i18n';
import { makeBlankScenario } from '@/io/scenario/factory';
import { parseScenario } from '@/io/scenario/parse';
import { serializeScenario } from '@/io/scenario/serialize';
import { useScenarioStore } from '@/stores/scenarioStore';
import type { ScenarioDoc, ScenarioFormat } from '@/types/scenario';
import { ScenarioEgoForm } from '@/features/editor/components/panels/InspectorForms/ScenarioEgoForm';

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

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('expected object');
  }
  return value as Record<string, unknown>;
}

function activeDoc(): ScenarioDoc {
  const doc = useScenarioStore.getState().current?.doc;
  if (!doc) throw new Error('expected active scenario');
  return doc;
}

function seedConfigured(
  format: ScenarioFormat,
  configure: (doc: ScenarioDoc) => void,
): ScenarioDoc {
  const doc = makeBlankScenario(format);
  configure(doc);
  const seeded = parseScenario(serializeScenario(doc));
  useScenarioStore.setState({
    current: { key: 'scenario-ego-test', filename: 'scenario.json', doc: seeded, dirty: false },
    projString: null,
    selectedObstacleUid: null,
    selectedTrafficLightUid: null,
    selectedKind: null,
    notice: null,
  });
  useScenarioStore.temporal.getState().clear();
  return seeded;
}

function renderForCapture(node: React.ReactElement): string {
  jsxCapture.elements = [];
  return renderToStaticMarkup(node);
}

function renderEgoForm(): string {
  return renderForCapture(<ScenarioEgoForm ego={activeDoc().ego} />);
}

function capturedElements(
  type: string,
  predicate: (props: Record<string, unknown>) => boolean,
): Array<{ props: Record<string, unknown> }> {
  return jsxCapture.elements.filter(
    (candidate) => candidate.type === type && predicate(candidate.props),
  );
}

function capturedInputByLabel(label: string): { props: Record<string, unknown> } {
  const input = capturedElements('input', (props) => props['aria-label'] === label)[0];
  if (!input) throw new Error(`expected input labeled ${label}`);
  return input;
}

function textContent(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) return value.map(textContent).join('');
  if (React.isValidElement<{ children?: unknown }>(value)) {
    return textContent(value.props.children);
  }
  return '';
}

function capturedButtonByText(text: string): { props: Record<string, unknown> } {
  const button = capturedElements('button', (props) =>
    textContent(props.children).includes(text),
  )[0];
  if (!button) throw new Error(`expected button containing ${text}`);
  return button;
}

function changeCapturedInput(input: { props: Record<string, unknown> }, value: string): void {
  const onChange = input.props.onChange;
  if (typeof onChange !== 'function') throw new Error('expected input change handler');
  onChange({ target: { value } });
}

function clickCapturedButton(button: { props: Record<string, unknown> }): void {
  const onClick = button.props.onClick;
  if (typeof onClick !== 'function') throw new Error('expected button click handler');
  onClick();
}

function waypointPose(raw: Record<string, unknown>, index: number): Record<string, unknown> {
  const scenario = asRecord(raw.scenario);
  const aci = asRecord(scenario.autoCarInfo);
  const rr = asRecord(aci.routingRequest);
  const waypoints = rr.waypoint as Array<Record<string, unknown>>;
  const wp = waypoints[index];
  if (!wp) throw new Error(`expected waypoint ${index}`);
  return wp;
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

describe('ScenarioEgoForm waypoint h/z', () => {
  it('exposes h/z on waypoints and persists z to the raw pose', () => {
    seedConfigured('openscenario', (doc) => {
      doc.ego.start = { x: 1, y: 2, h: 0 };
      doc.ego.end = { x: 10, y: 20 };
      doc.ego.waypoints = [
        { x: 1, y: 2 },
        { x: 10, y: 20 },
      ];
    });

    const html = renderEgoForm();
    expect(html).toContain(t('scenario.points.headingAria', { index: 1 }));
    expect(html).toContain(t('scenario.points.zAria', { index: 1 }));
    expect(capturedInputByLabel(t('scenario.points.zAria', { index: 1 })).props.value).toBe('');

    changeCapturedInput(capturedInputByLabel(t('scenario.points.zAria', { index: 1 })), '2.75');

    expect(activeDoc().ego.waypoints[0]?.z).toBe(2.75);
    expect(waypointPose(activeDoc().raw, 0)).toEqual({
      pose: { x: 1, y: 2, z: 2.75 },
    });
    expect(waypointPose(activeDoc().raw, 1)).toEqual({ pose: { x: 10, y: 20 } });

    renderEgoForm();
    expect(capturedInputByLabel(t('scenario.points.zAria', { index: 1 })).props.value).toBe('2.75');

    changeCapturedInput(capturedInputByLabel(t('scenario.points.zAria', { index: 1 })), '');
    expect(activeDoc().ego.waypoints[0]?.z).toBeUndefined();
    expect(waypointPose(activeDoc().raw, 0)).toEqual({ pose: { x: 1, y: 2 } });
  });

  it('persists waypoint heading for classic routingRequest and leaves absent heading off other rows', () => {
    seedConfigured('classic', (doc) => {
      doc.ego.start = { x: 1, y: 2, h: 0 };
      doc.ego.end = { x: 10, y: 20 };
      doc.ego.waypoints = [
        { x: 1, y: 2 },
        { x: 10, y: 20 },
      ];
    });

    renderEgoForm();
    expect(capturedInputByLabel(t('scenario.points.headingAria', { index: 1 })).props.value).toBe(
      '',
    );

    changeCapturedInput(
      capturedInputByLabel(t('scenario.points.headingAria', { index: 1 })),
      '0.7',
    );

    const scenario = asRecord(activeDoc().raw.scenario);
    const rr = asRecord(scenario.routingRequest);
    const waypoints = rr.waypoint as Array<Record<string, unknown>>;
    expect(activeDoc().ego.waypoints[0]?.h).toBe(0.7);
    expect(waypoints[0]).toEqual({ pose: { x: 1, y: 2 }, heading: 0.7 });
    expect(waypoints[1]).toEqual({ pose: { x: 10, y: 20 } });

    renderEgoForm();
    changeCapturedInput(capturedInputByLabel(t('scenario.points.headingAria', { index: 1 })), '');
    expect(activeDoc().ego.waypoints[0]?.h).toBeUndefined();
    const afterClear = asRecord(asRecord(activeDoc().raw.scenario).routingRequest);
    expect((afterClear.waypoint as Array<Record<string, unknown>>)[0]).toEqual({
      pose: { x: 1, y: 2 },
    });
  });
});

describe('ScenarioEgoForm parking point h/z', () => {
  it('exposes optional h/z, writes them only when set, and preserves existing coordinates', () => {
    seedConfigured('openscenario', (doc) => {
      doc.ego.end = { x: 10, y: 20 };
      doc.ego.parkingPoint = { x: 25, y: 35 };
    });

    const html = renderEgoForm();
    expect(html).toContain(t('scenario.field.parkingHeading'));
    expect(html).toContain(t('scenario.field.parkingZ'));
    expect(capturedInputByLabel(t('scenario.field.parkingHeading')).props.value).toBe('');
    expect(capturedInputByLabel(t('scenario.field.parkingZ')).props.value).toBe('');

    changeCapturedInput(capturedInputByLabel(t('scenario.field.parkingHeading')), '0.4');
    changeCapturedInput(capturedInputByLabel(t('scenario.field.parkingZ')), '2.5');

    expect(activeDoc().ego.parkingPoint).toEqual({ x: 25, y: 35, h: 0.4, z: 2.5 });
    const aci = asRecord(asRecord(activeDoc().raw.scenario).autoCarInfo);
    expect(aci.parkingPoint).toEqual({ x: 25, y: 35, heading: 0.4, z: 2.5 });

    renderEgoForm();
    expect(capturedInputByLabel(t('scenario.field.parkingHeading')).props.value).toBe('0.4');
    expect(capturedInputByLabel(t('scenario.field.parkingZ')).props.value).toBe('2.5');

    changeCapturedInput(capturedInputByLabel(t('scenario.field.parkingHeading')), '');
    changeCapturedInput(capturedInputByLabel(t('scenario.field.parkingZ')), '');
    expect(activeDoc().ego.parkingPoint).toEqual({ x: 25, y: 35 });
    const clearedAci = asRecord(asRecord(activeDoc().raw.scenario).autoCarInfo);
    expect(clearedAci.parkingPoint).toEqual({ x: 25, y: 35 });
  });

  it('adds a parking point without emitting h/z raw keys when unset', () => {
    seedConfigured('openscenario', (doc) => {
      doc.ego.end = { x: 20, y: 30 };
    });

    renderEgoForm();
    clickCapturedButton(capturedButtonByText(t('scenario.points.addParkingPoint')));

    expect(activeDoc().ego.parkingPoint).toEqual({ x: 20, y: 30 });
    const aci = asRecord(asRecord(activeDoc().raw.scenario).autoCarInfo);
    expect(aci.parkingPoint).toEqual({ x: 20, y: 30 });
  });
});
