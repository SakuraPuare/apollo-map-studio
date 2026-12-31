import React from 'react';
import type * as JsxDevRuntime from 'react/jsx-dev-runtime';
import type * as JsxRuntime from 'react/jsx-runtime';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { setLocale, t } from '@/i18n';
import { makeEvent, makeObstacle, makeTrafficLight } from '@/io/scenario/factory';
import { useScenarioStore } from '@/stores/scenarioStore';
import type { ScenarioDoc } from '@/types/scenario';
import { ScenarioEgoForm } from '@/features/editor/components/panels/InspectorForms/ScenarioEgoForm';
import { ScenarioObstacleForm } from '@/features/editor/components/panels/InspectorForms/ScenarioObstacleForm';
import { ScenarioTrafficLightForm } from '@/features/editor/components/panels/InspectorForms/ScenarioTrafficLightForm';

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

function activeDoc(): ScenarioDoc {
  const doc = useScenarioStore.getState().current?.doc;
  if (!doc) throw new Error('expected active scenario');
  return doc;
}

function freshScenario(): void {
  useScenarioStore.setState({
    current: null,
    projString: null,
    selectedObstacleUid: null,
    selectedTrafficLightUid: null,
    selectedKind: null,
    notice: null,
  });
  useScenarioStore.temporal.getState().clear();
  useScenarioStore.getState().newScenario('openscenario', { mapDir: 'm/x' });
  useScenarioStore.temporal.getState().clear();
}

function renderForCapture(node: React.ReactElement): string {
  jsxCapture.elements = [];
  return renderToStaticMarkup(node);
}

function capturedInputByLabel(label: string): { props: Record<string, unknown> } {
  const input = jsxCapture.elements.find(
    (candidate) => candidate.type === 'input' && candidate.props['aria-label'] === label,
  );
  if (!input) throw new Error(`expected input labeled ${label}`);
  return input;
}

function changeInput(input: { props: Record<string, unknown> }, value: string): void {
  const onChange = input.props.onChange;
  if (typeof onChange !== 'function') throw new Error('expected input change handler');
  onChange({ target: { value } });
}

function blurInput(input: { props: Record<string, unknown> }): void {
  const onBlur = input.props.onBlur;
  if (typeof onBlur !== 'function') throw new Error('expected input blur handler');
  onBlur({ target: { value: '' } });
}

function pressKey(input: { props: Record<string, unknown> }, key: 'Enter' | 'Escape'): void {
  const onKeyDown = input.props.onKeyDown;
  if (typeof onKeyDown !== 'function') throw new Error('expected input keydown handler');
  onKeyDown({ key, preventDefault: vi.fn(), stopPropagation: vi.fn() });
}

function focusInput(input: { props: Record<string, unknown> }): void {
  const onFocus = input.props.onFocus;
  if (typeof onFocus === 'function') onFocus({});
}

function seedEgoPoint(role: 'start' | 'end', point: { x: number; y: number }): void {
  useScenarioStore.getState().setEgoPoint(role, point);
}

beforeEach(() => {
  vi.restoreAllMocks();
  setLocale('en');
  jsxCapture.elements = [];
  freshScenario();
});

describe('scenario numeric entry draft behavior', () => {
  it('keeps negative/decimal prefixes local and commits the exact final value across typing steps', () => {
    seedEgoPoint('start', { x: 0, y: 0 });
    useScenarioStore.temporal.getState().clear();
    renderForCapture(<ScenarioEgoForm ego={activeDoc().ego} />);
    const xInput = capturedInputByLabel('X');

    changeInput(xInput, '-');
    expect(activeDoc().ego.start?.x).toBe(0);
    changeInput(xInput, '-2');
    expect(activeDoc().ego.start?.x).toBe(-2);
    changeInput(xInput, '-2.');
    expect(activeDoc().ego.start?.x).toBe(-2);
    changeInput(xInput, '-2.0');
    expect(activeDoc().ego.start?.x).toBe(-2);
    changeInput(xInput, '-2.08');
    expect(activeDoc().ego.start?.x).toBe(-2.08);
    changeInput(xInput, '-2.087');
    expect(activeDoc().ego.start?.x).toBe(-2.087);

    changeInput(xInput, '12.');
    expect(activeDoc().ego.start?.x).toBe(-2.087);
    changeInput(xInput, '12.5');
    expect(activeDoc().ego.start?.x).toBe(12.5);
  });

  it('commits on blur/Enter and reverts invalid text or Escape', () => {
    seedEgoPoint('start', { x: 5, y: 6 });
    useScenarioStore.temporal.getState().clear();
    renderForCapture(<ScenarioEgoForm ego={activeDoc().ego} />);
    const xInput = capturedInputByLabel('X');
    focusInput(xInput);

    changeInput(xInput, '12.');
    expect(activeDoc().ego.start?.x).toBe(5);
    blurInput(xInput);
    expect(activeDoc().ego.start?.x).toBe(12);

    const yInput = capturedInputByLabel('Y');
    focusInput(yInput);
    changeInput(yInput, '4.');
    expect(activeDoc().ego.start?.y).toBe(6);
    pressKey(yInput, 'Enter');
    expect(activeDoc().ego.start?.y).toBe(4);

    changeInput(yInput, 'abc');
    expect(activeDoc().ego.start?.y).toBe(4);
    blurInput(yInput);
    expect(activeDoc().ego.start?.y).toBe(4);

    changeInput(xInput, '-');
    expect(activeDoc().ego.start?.x).toBe(12);
    pressKey(xInput, 'Escape');
    expect(activeDoc().ego.start?.x).toBe(5);
  });

  it('Escape restores the value from focus start after live-committed prefixes', () => {
    seedEgoPoint('start', { x: 5, y: 6 });
    useScenarioStore.temporal.getState().clear();
    renderForCapture(<ScenarioEgoForm ego={activeDoc().ego} />);
    const xInput = capturedInputByLabel('X');
    focusInput(xInput);

    changeInput(xInput, '7');
    expect(activeDoc().ego.start?.x).toBe(7);
    pressKey(xInput, 'Escape');
    expect(activeDoc().ego.start?.x).toBe(5);
  });

  it('commits empty optional point extras as undefined', () => {
    seedEgoPoint('start', { x: 5, y: 6 });
    seedEgoPoint('end', { x: 10, y: 20 });
    useScenarioStore.getState().setEgoWaypoints([
      { x: 5, y: 6, z: 2.75 },
      { x: 10, y: 20 },
    ]);
    useScenarioStore.temporal.getState().clear();
    renderForCapture(<ScenarioEgoForm ego={activeDoc().ego} />);
    const zInput = capturedInputByLabel(t('scenario.points.zAria', { index: 1 }));
    expect(zInput.props.value).toBe('2.75');

    changeInput(zInput, '');
    expect(activeDoc().ego.waypoints[0]?.z).toBeUndefined();
  });

  it('uses the draft field for event trigger, target speed, and traffic phase numbers', () => {
    const obstacle = makeObstacle('vehicle', { x: 1, y: 2 }, 1);
    useScenarioStore.getState().addObstacle(obstacle);
    useScenarioStore.getState().addEvent(obstacle.uid, makeEvent());
    const light = makeTrafficLight({ x: 7, y: 8 }, 'Signal_1');
    useScenarioStore.getState().addTrafficLight(light);
    useScenarioStore.temporal.getState().clear();

    renderForCapture(<ScenarioObstacleForm obstacle={activeDoc().obstacles[0]!} />);
    const triggerValue = capturedInputByLabel(t('scenario.events.triggerValue'));
    changeInput(triggerValue, '-');
    expect(activeDoc().obstacles[0]?.events[0]?.trigger?.value).toBe(5);
    changeInput(triggerValue, '-2.');
    expect(activeDoc().obstacles[0]?.events[0]?.trigger?.value).toBe(5);
    changeInput(triggerValue, '-2.5');
    expect(activeDoc().obstacles[0]?.events[0]?.trigger?.value).toBe(-2.5);

    renderForCapture(<ScenarioTrafficLightForm light={activeDoc().trafficLights[0]!} />);
    const phaseKeep = capturedInputByLabel(t('scenario.timing.phaseKeepSecondsAria', { index: 1 }));
    changeInput(phaseKeep, '12.');
    expect(activeDoc().trafficLights[0]?.stateGroup[0]?.keepTime).toBe(30);
    changeInput(phaseKeep, '12.5');
    expect(activeDoc().trafficLights[0]?.stateGroup[0]?.keepTime).toBe(12.5);
  });
});
