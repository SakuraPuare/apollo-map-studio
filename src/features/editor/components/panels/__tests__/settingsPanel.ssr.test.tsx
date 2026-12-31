import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FaGear } from 'react-icons/fa6';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLocale } from '@/i18n';
import { useSettingsStore } from '@/stores/settingsStore';
import { registerBuiltinSettingsTabs } from '../builtinSettingsTabs';
import { SettingsPanel } from '../SettingsPanel';
import {
  getSettingsTabs,
  registerSettingsTab,
  type SettingsStoreSnapshot,
  type SettingsTabDef,
} from '../settingsRegistry';

registerBuiltinSettingsTabs();

const initialSettingsState = useSettingsStore.getState();
const builtinGeneralTab = getRequiredTab('general');

function getRequiredTab(id: string): SettingsTabDef {
  const tab = getSettingsTabs().find((candidate) => candidate.id === id);
  if (!tab) throw new Error(`settings tab not found: ${id}`);
  return tab;
}

function render(node: React.ReactElement) {
  return renderToStaticMarkup(node);
}

function mockClientStoreSnapshot() {
  vi.spyOn(React, 'useSyncExternalStore').mockImplementation(((
    _subscribe: unknown,
    getSnapshot: () => unknown,
  ) => getSnapshot()) as typeof React.useSyncExternalStore);
}

function registerSsrTab() {
  registerSettingsTab({
    id: 'general',
    labelKey: 'workspace.view.search',
    icon: FaGear,
    sections: [
      {
        id: 'primary',
        titleKey: 'workspace.view.layers',
        noteKey: 'workspace.loading.settings',
        entries: [
          {
            kind: 'number',
            id: 'formattedNumber',
            labelKey: 'workspace.view.timeline',
            min: -5,
            max: 50,
            step: 0.5,
            value: (settings: SettingsStoreSnapshot) => settings.historyLimit,
            commit: () => {},
            format: (value: number) => value.toFixed(1),
            rangeLabelKey: 'workspace.view.outline',
          },
          {
            kind: 'number',
            id: 'defaultRangeNumber',
            labelKey: 'workspace.loading.search',
            min: 0,
            max: 10,
            value: (settings: SettingsStoreSnapshot) => settings.mapZoom,
            commit: () => {},
          },
          {
            kind: 'boolean',
            id: 'customBoolean',
            labelKey: 'workspace.view.toolbox',
            value: (settings: SettingsStoreSnapshot) => settings.gridEnabled,
            commit: () => {},
          },
          {
            kind: 'select',
            id: 'customSelect',
            labelKey: 'workspace.view.inspector',
            options: [
              { value: 'SOLID_WHITE', label: 'Solid White' },
              { value: 'DOTTED_YELLOW', label: 'Dotted Yellow' },
            ],
            value: (settings: SettingsStoreSnapshot) => settings.laneBoundaryType,
            commit: () => {},
          },
        ],
      },
      {
        id: 'actions',
        titleKey: 'workspace.view.scenarios',
        entries: [
          {
            kind: 'action',
            id: 'dangerAction',
            labelKey: 'workspace.view.mapEditor',
            tone: 'danger',
            run: () => {},
          },
        ],
      },
    ],
  });
}

beforeEach(() => {
  registerSettingsTab(builtinGeneralTab);
  useSettingsStore.setState(initialSettingsState, true);
  useSettingsStore.setState({
    historyLimit: 37,
    gridEnabled: true,
    laneBoundaryType: 'DOTTED_YELLOW',
  });
  mockClientStoreSnapshot();
});

afterEach(() => {
  vi.restoreAllMocks();
  registerSettingsTab(builtinGeneralTab);
  useSettingsStore.setState(initialSettingsState, true);
  setLocale('en');
});

describe('SettingsPanel SSR registry rendering', () => {
  it('renders the language selector in the general tab', () => {
    const html = render(<SettingsPanel open onClose={() => {}} />);

    expect(html).toMatch(/<select[^>]*id="setting-language"/);
    expect(html).toContain('English');
    expect(html).toContain('简体中文');
    expect(html).toContain('Language');
  });

  it('renders built-in settings labels in the active locale', () => {
    setLocale('zh-CN');

    const html = render(<SettingsPanel open onClose={() => {}} />);

    expect(html).toContain('设置');
    expect(html).toContain('通用');
    expect(html).toContain('语言');
    expect(html).toContain('历史记录上限');
    expect(html).toContain('范围：10-1000');
  });

  it('renders alternate registry sections and number, boolean, select, and action controls', () => {
    expect(render(<SettingsPanel open={false} onClose={() => {}} />)).toBe('');

    registerSsrTab();

    const html = render(<SettingsPanel open onClose={() => {}} />);

    expect(html).toContain('Search');
    expect(html).toContain('Layers');
    expect(html).toContain('Loading settings...');
    expect(html).toContain('Scenarios');
    expect(html).not.toContain('Undo History');

    expect(html).toContain('Timeline');
    expect(html).toContain('value="37.0"');
    expect(html).toContain('min="-5"');
    expect(html).toContain('max="50"');
    expect(html).toContain('step="0.5"');
    expect(html).toContain('Map Properties');
    expect(html).toContain('Loading search...');
    expect(html).toContain('Range: 0-10');

    expect(html).toContain('Toolbox');
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('checked=""');

    expect(html).toContain('Inspector');
    expect(html).toContain('Solid White');
    expect(html).toContain('Dotted Yellow');
    expect(html).toMatch(/<select[^>]*id="setting-customSelect"/);

    expect(html).toContain('Map Editor');
    expect(html).toContain('border-red-400/20');
  });
});
