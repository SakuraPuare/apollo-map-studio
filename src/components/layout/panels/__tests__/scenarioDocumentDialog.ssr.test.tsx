import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeBlankScenario } from '@/io/scenario/factory';
import { useScenarioStore } from '@/store/scenarioStore';
import { ScenarioDocumentDialog } from '../scenarioDocumentEditor/ScenarioDocumentDialog';

function mockClientStoreSnapshot() {
  vi.spyOn(React, 'useSyncExternalStore').mockImplementation(((
    _subscribe: unknown,
    getSnapshot: () => unknown,
  ) => getSnapshot()) as typeof React.useSyncExternalStore);
}

function seedScenario() {
  const doc = makeBlankScenario('openscenario', { mapDir: 'maps/demo', simulatorTime: 30 });
  doc.raw = { ...doc.raw, id: 'doc-1', descriptionEnTokens: ['测试场景'] };
  useScenarioStore.setState({
    current: { key: 'doc-1', filename: 'doc-1.json', doc, dirty: true },
    selectedKind: null,
    selectedObstacleUid: null,
    selectedTrafficLightUid: null,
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

describe('ScenarioDocumentDialog SSR rendering', () => {
  it('renders the wide dialog shell with title, mode toggle, search, and form editor', () => {
    const html = renderToStaticMarkup(<ScenarioDocumentDialog open onClose={vi.fn()} />);

    expect(html).toContain('data-testid="scenario-document-dialog"');
    expect(html).toContain('Scenario Document');
    expect(html).toContain('data-testid="scenario-document-title"');
    expect(html).toContain('测试场景');
    expect(html).toContain('doc-1.json');
    expect(html).toContain('aria-label="Editor mode"');
    expect(html).toContain('aria-label="Search fields"');
    expect(html).toContain('Expand all');
    expect(html).toContain('data-testid="scenario-document-editor"');
    expect(html).toContain('data-testid="scenario-validation"');
  });

  it('renders nothing while closed', () => {
    expect(renderToStaticMarkup(<ScenarioDocumentDialog open={false} onClose={vi.fn()} />)).toBe(
      '',
    );
  });
});
