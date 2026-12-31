import React from 'react';
import type * as JsxDevRuntime from 'react/jsx-dev-runtime';
import type * as JsxRuntime from 'react/jsx-runtime';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { setLocale, t } from '@/i18n';
import { isRecord } from '@/io/scenario/detect';
import { makeObstacle } from '@/io/scenario/factory';
import { parseScenario } from '@/io/scenario/parse';
import { getValueAtPath } from '@/io/scenario/schema';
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

const NEW_SET = resolve(
  import.meta.dirname,
  '../../../../../assets/scenario_sets/6a803b6888402142a8986548/scenarios',
);

function loadAsset(file: string): Record<string, unknown> {
  return JSON.parse(readFileSync(resolve(NEW_SET, file), 'utf-8')) as Record<string, unknown>;
}

function renderForm(): string {
  jsxCapture.elements = [];
  const doc = activeDoc();
  const obstacle = doc.obstacles[0];
  if (!obstacle) throw new Error('expected obstacle');
  return renderToStaticMarkup(<ScenarioObstacleForm obstacle={obstacle} />);
}

function activeDoc(): ScenarioDoc {
  const doc = useScenarioStore.getState().current?.doc;
  if (!doc) throw new Error('expected active scenario');
  return doc;
}

function activeObstacle(): ScenarioObstacle {
  const obstacle = activeDoc().obstacles[0];
  if (!obstacle) throw new Error('expected obstacle');
  return obstacle;
}

function seedFromRaw(raw: Record<string, unknown>): ScenarioDoc {
  const doc = parseScenario(raw);
  useScenarioStore.setState({
    current: { key: 'obstacle-form-test', filename: 'scenario.json', doc, dirty: false },
    projString: null,
    selectedObstacleUid: doc.obstacles[0]?.uid ?? null,
    selectedTrafficLightUid: null,
    selectedKind: null,
    notice: null,
  });
  return doc;
}

function capturedInputByLabel(label: string): { props: Record<string, unknown> } {
  const input = jsxCapture.elements.find(
    (candidate) => candidate.type === 'input' && candidate.props['aria-label'] === label,
  );
  if (!input) throw new Error(`expected input labeled "${label}"`);
  return input;
}

function hasInputLabeled(label: string): boolean {
  return jsxCapture.elements.some(
    (candidate) => candidate.type === 'input' && candidate.props['aria-label'] === label,
  );
}

function changeCapturedInput(input: { props: Record<string, unknown> }, value: string): void {
  const onChange = input.props.onChange;
  if (typeof onChange !== 'function') throw new Error('expected input change handler');
  onChange({ target: { value } });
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

describe('ScenarioObstacleForm identity editing', () => {
  it('edits entity name and Apollo id with reference propagation', () => {
    const doc = seedFromRaw(loadAsset('69d520a3b58e96002b6da07b.json'));
    const originalPosition = { ...doc.obstacles[0]!.position };
    const originalTrajectory = structuredClone(doc.obstacles[0]!.trajectory);

    renderForm();
    expect(capturedInputByLabel(t('common.name')).props.value).toBe('1602');
    expect(capturedInputByLabel(t('scenario.field.apolloId')).props.value).toBe('3850');

    changeCapturedInput(capturedInputByLabel(t('common.name')), 'cone-a');
    const renamed = activeObstacle();
    expect(renamed.name).toBe('cone-a');
    expect(renamed.apolloId).toBe(3850);
    expect(renamed.position).toEqual(originalPosition);
    expect(renamed.trajectory).toEqual(originalTrajectory);
    expect(
      getValueAtPath(activeDoc().raw, ['scenario', 'entities', 'scenarioObjects', 0, 'name']),
    ).toBe('cone-a');
    expect(
      getValueAtPath(activeDoc().raw, [
        'scenario',
        'storyboard',
        'init',
        'actions',
        'privates',
        0,
        'entityRef',
        'entityRef',
      ]),
    ).toBe('cone-a');
    expect(
      getValueAtPath(activeDoc().raw, [
        'scenario',
        'storyboard',
        'stories',
        0,
        'acts',
        0,
        'maneuverGroups',
        0,
        'actors',
        'entityRefs',
        0,
        'entityRef',
      ]),
    ).toBe('cone-a');

    renderForm();
    expect(capturedInputByLabel(t('common.name')).props.value).toBe('cone-a');

    // 重名被拒绝，保持原名与引用不变。
    changeCapturedInput(capturedInputByLabel(t('common.name')), '6607');
    expect(activeObstacle().name).toBe('cone-a');

    renderForm();
    changeCapturedInput(capturedInputByLabel(t('scenario.field.apolloId')), '4242');
    expect(activeObstacle().apolloId).toBe(4242);
    expect(activeObstacle().name).toBe('cone-a');
    expect(
      getValueAtPath(activeDoc().raw, ['scenario', 'entities', 'scenarioObjects', 0, 'id']),
    ).toBe(4242);
  });

  it('keeps the classic entity name read-only derived from apolloId', () => {
    useScenarioStore.getState().newScenario('classic', { mapDir: 'm/c' });
    useScenarioStore.getState().addObstacle(makeObstacle('vehicle', { x: 1, y: 2 }, 1));

    renderForm();
    expect(hasInputLabeled(t('common.name'))).toBe(false);
    expect(capturedInputByLabel(t('scenario.field.apolloId')).props.value).toBe('1');

    changeCapturedInput(capturedInputByLabel(t('scenario.field.apolloId')), '77');
    expect(activeObstacle().apolloId).toBe(77);
    expect(activeObstacle().name).toBe('77');
    expect(getValueAtPath(activeDoc().raw, ['scenario', 'agent', 0, 'id'])).toBe(77);
    expect(getValueAtPath(activeDoc().raw, ['scenario', 'agent', 0, 'startPosition', 'x'])).toBe(1);
  });

  it('moves the single-vertex trajectory together with position edits from the form', () => {
    const doc = seedFromRaw(loadAsset('6880ae2cc034210021ff892e.json'));
    const originalX = doc.obstacles[0]!.position.x;
    const originalH = doc.obstacles[0]!.position.h ?? 0;

    renderForm();
    changeCapturedInput(capturedInputByLabel(t('scenario.field.x')), String(originalX + 3));
    const moved = activeObstacle();
    expect(moved.position.x).toBeCloseTo(originalX + 3, 10);
    expect(moved.trajectory[0]!.x).toBeCloseTo(originalX + 3, 10);
    expect(moved.trajectory[0]!.y).toBeCloseTo(moved.position.y, 10);
    expect(moved.trajectory[0]!.h).toBeCloseTo(originalH, 10);

    renderForm();
    changeCapturedInput(capturedInputByLabel(t('scenario.field.heading')), String(originalH + 0.5));
    const rotated = activeObstacle();
    expect(rotated.position.h).toBeCloseTo(originalH + 0.5, 10);
    expect(rotated.trajectory[0]!.h).toBeCloseTo(originalH + 0.5, 10);
    expect(rotated.trajectory[0]!.x).toBeCloseTo(originalX + 3, 10);
  });
});
