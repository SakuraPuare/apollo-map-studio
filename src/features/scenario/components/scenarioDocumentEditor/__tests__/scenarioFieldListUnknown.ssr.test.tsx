import React from 'react';
import type * as JsxDevRuntime from 'react/jsx-dev-runtime';
import type * as JsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import type { SchemaNode } from '@/io/scenario/schema';
import { ScenarioDocumentEditor } from '../ScenarioDocumentEditor';
import { ScenarioUnknownFieldForm } from '../ScenarioUnknownFieldForm';
import { normalizeUnknownFieldKey, unknownKeysFor } from '../model';

const jsxCapture = vi.hoisted(() => ({
  elements: [] as Array<{ type: unknown; props: Record<string, unknown> }>,
}));

function recordCapturedElement(type: unknown, props: unknown): void {
  if (typeof props !== 'object' || props === null) return;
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
    mapId: 'map-1',
    type: 'worldsim',
    tags: [],
    scenario: {
      roadNetwork: { logicFile: { filepath: 'modules/map/data/test' }, trafficLights: [] },
      entities: { scenarioObjects: [] },
      storyboard: { init: { actions: { privates: [] } }, stories: [] },
      autoCarInfo: { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } },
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

function capturedUnknownForm(pathKey: string): {
  props: Record<string, unknown> & { onAdd: (key: string) => boolean };
} {
  const element = jsxCapture.elements.find(
    (candidate) =>
      candidate.type === ScenarioUnknownFieldForm && candidate.props.pathKey === pathKey,
  );
  const onAdd = element?.props.onAdd;
  if (!element || typeof onAdd !== 'function') {
    throw new Error(`expected ScenarioUnknownFieldForm for ${pathKey}`);
  }
  return { props: { ...element.props, onAdd: onAdd as (key: string) => boolean } };
}

function changeCapturedInput(input: { props: Record<string, unknown> }, value: string): void {
  const onChange = input.props.onChange;
  if (typeof onChange !== 'function') throw new Error('expected input change handler');
  onChange({ target: { value } });
}

function clickCapturedButton(button: { props: Record<string, unknown> }): void {
  const onClick = button.props.onClick;
  if (typeof onClick !== 'function') throw new Error('expected button click handler');
  onClick({ preventDefault: () => {}, stopPropagation: () => {} });
}

function submitUnknownForm(form: { props: Record<string, unknown> }): Mock {
  const onSubmit = form.props.onSubmit;
  if (typeof onSubmit !== 'function') throw new Error('expected form submit handler');
  const preventDefault = vi.fn();
  onSubmit({ preventDefault });
  return preventDefault;
}

beforeEach(() => {
  jsxCapture.elements = [];
});

describe('unknown-field key helpers', () => {
  const fields: Readonly<Record<string, SchemaNode>> = {
    id: { kind: 'string' },
    scenario: { kind: 'object', fields: {} },
  };

  it('rejects reserved, inherited, blank, schema, and existing keys', () => {
    const record: Record<string, unknown> = { id: 'x', existing: 1 };
    for (const key of [
      '__proto__',
      'constructor',
      'prototype',
      'toString',
      'hasOwnProperty',
      'valueOf',
      '   ',
      'id',
      'existing',
    ]) {
      expect(normalizeUnknownFieldKey(fields, record, key), key).toBeNull();
    }
    expect(normalizeUnknownFieldKey(fields, record, '  legacyExtra  ')).toBe('legacyExtra');
  });

  it('unknownKeysFor checks schema ownership and shows raw keys shadowing prototype names', () => {
    const record = { id: 'x', legacyExtra: 1, constructor: 'legacy', toString: 'legacy' };
    expect(unknownKeysFor(fields, record)).toEqual(['legacyExtra', 'constructor', 'toString']);
  });
});

describe('ScenarioFieldList unknown field controls', () => {
  it('renders the controlled unknown-field form and validates keys through the parent', () => {
    const onSetValue = vi.fn();
    const onDeleteValue = vi.fn();
    renderForCapture(
      <ScenarioDocumentEditor
        raw={sampleDoc()}
        onSetValue={onSetValue}
        onDeleteValue={onDeleteValue}
      />,
    );

    const form = capturedByTestId('scenario-unknown-form-$');
    expect(capturedByTestId('scenario-unknown-key-$').props).toMatchObject({
      name: 'unknownKey',
      value: '',
    });
    expect(capturedByTestId('scenario-unknown-add-$').props.type).toBe('submit');

    const preventDefault = submitUnknownForm(form);
    expect(preventDefault).toHaveBeenCalled();
    expect(onSetValue).not.toHaveBeenCalled();

    const { onAdd } = capturedUnknownForm('$').props;
    for (const key of [
      '',
      '   ',
      'id',
      'descriptionEn',
      '__proto__',
      'constructor',
      'prototype',
      'toString',
      'hasOwnProperty',
    ]) {
      expect(onAdd(key), key).toBe(false);
    }
    expect(onSetValue).not.toHaveBeenCalled();

    expect(onAdd('  legacyExtra  ')).toBe(true);
    expect(onSetValue).toHaveBeenLastCalledWith(['legacyExtra'], null);
  });

  it('rejects a key that is already present in the raw object', () => {
    const onSetValue = vi.fn();
    const raw = sampleDoc();
    raw.legacyExtra = { keep: true };
    renderForCapture(
      <ScenarioDocumentEditor raw={raw} onSetValue={onSetValue} onDeleteValue={vi.fn()} />,
    );

    expect(capturedUnknownForm('$').props.onAdd('legacyExtra')).toBe(false);
    expect(onSetValue).not.toHaveBeenCalled();
  });

  it('renders an added unknown key as an editable JSON field with a remove action', () => {
    const onSetValue = vi.fn();
    const onDeleteValue = vi.fn();
    const raw = sampleDoc();
    raw.legacyExtra = { keep: true };
    renderForCapture(
      <ScenarioDocumentEditor raw={raw} onSetValue={onSetValue} onDeleteValue={onDeleteValue} />,
    );

    const anyEditor = capturedByTestId('scenario-any-legacyExtra');
    changeCapturedInput(anyEditor, '{"keep":false}');
    expect(onSetValue).toHaveBeenLastCalledWith(['legacyExtra'], { keep: false });

    clickCapturedButton(capturedByTestId('scenario-remove-legacyExtra'));
    expect(onDeleteValue).toHaveBeenLastCalledWith(['legacyExtra']);
  });
});
