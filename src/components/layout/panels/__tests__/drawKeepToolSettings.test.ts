import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettingsStore } from '@/store/settingsStore';
import { useUIStore } from '@/store/uiStore';
import { registerBuiltinSettingsTabs } from '../builtinSettingsTabs';
import {
  getSettingsTabs,
  type BooleanSettingEntryDef,
  type SettingsStoreSnapshot,
} from '../settingsRegistry';

vi.mock('@/components/layout/WorkspaceLayout/dockviewLayout', () => ({
  clearAllSavedLayouts: vi.fn(),
}));

registerBuiltinSettingsTabs();

const initialUIState = useUIStore.getState();
const initialSettingsState = useSettingsStore.getState();

function drawKeepToolEntry(): BooleanSettingEntryDef {
  const entry = getSettingsTabs()
    .flatMap((tab) => tab.sections)
    .flatMap((section) => section.entries)
    .find((candidate) => candidate.id === 'drawKeepTool');
  if (!entry || entry.kind !== 'boolean') throw new Error('drawKeepTool entry not found');
  return entry;
}

function fakeSettings(overrides: Partial<SettingsStoreSnapshot> = {}): SettingsStoreSnapshot {
  return {
    ...useSettingsStore.getState(),
    setDrawKeepTool: vi.fn(),
    ...overrides,
  };
}

beforeEach(() => {
  useUIStore.setState(initialUIState, true);
  useSettingsStore.setState(initialSettingsState, true);
});

describe('drawKeepTool settings entry', () => {
  it('lives in the editing tab drawing section and defaults off', () => {
    const editing = getSettingsTabs().find((tab) => tab.id === 'editing');
    const section = editing?.sections.find((candidate) => candidate.id === 'drawing');
    expect(section?.titleKey).toBe('settings.section.drawing.title');
    expect(section?.noteKey).toBe('settings.section.drawing.note');
    expect(section?.entries.map((entry) => entry.id)).toContain('drawKeepTool');

    const entry = drawKeepToolEntry();
    expect(entry.labelKey).toBe('settings.entry.drawKeepTool');
    expect(entry.value(fakeSettings())).toBe(false);
    expect(entry.value(fakeSettings({ drawKeepTool: true }))).toBe(true);
  });

  it('commits through the UI store so both stores and persistence stay in sync', () => {
    const entry = drawKeepToolEntry();

    entry.commit(fakeSettings(), true);
    expect(useUIStore.getState().drawKeepTool).toBe(true);
    expect(useSettingsStore.getState().drawKeepTool).toBe(true);

    entry.commit(fakeSettings({ drawKeepTool: true }), false);
    expect(useUIStore.getState().drawKeepTool).toBe(false);
    expect(useSettingsStore.getState().drawKeepTool).toBe(false);
  });
});
