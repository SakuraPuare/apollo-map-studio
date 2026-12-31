import { beforeEach, describe, expect, it } from 'vitest';
import { setLocale } from '@/i18n';
import { registerBuiltinSettingsTabs } from '../builtinSettingsTabs';
import { getSettingsTabs, type SelectSettingEntryDef } from '../settingsRegistry';
import { BASEMAP_OPTIONS } from '@/config/mapConstants';
import { useSettingsStore } from '@/stores/settingsStore';

function basemapEntry(): SelectSettingEntryDef {
  const mapTab = getSettingsTabs().find((tab) => tab.id === 'map')!;
  for (const section of mapTab.sections) {
    for (const entry of section.entries) {
      if (entry.kind === 'select' && entry.id === 'basemap') return entry;
    }
  }
  throw new Error('basemap setting entry missing');
}

beforeEach(() => {
  registerBuiltinSettingsTabs();
  setLocale('en');
  useSettingsStore.getState().setBasemap('blank');
});

describe('basemap settings entry', () => {
  it('exposes every basemap preset in the settings panel', () => {
    const entry = basemapEntry();
    expect(entry.options.map((option) => option.value)).toEqual([...BASEMAP_OPTIONS]);
    expect(entry.options.map((option) => option.value)).toEqual(
      expect.arrayContaining([
        'blank',
        'osm',
        'amap',
        'tencent',
        'carto-light',
        'carto-dark',
        'esri-satellite',
        'esri-hybrid',
      ]),
    );
  });

  it('provides a live basemap opacity slider in the map tab', () => {
    const mapTab = getSettingsTabs().find((tab) => tab.id === 'map')!;
    const entries = mapTab.sections.flatMap((section) => section.entries);
    const opacity = entries.find((entry) => entry.id === 'basemapOpacity');
    expect(opacity).toMatchObject({
      kind: 'number',
      slider: true,
      min: 0,
      max: 100,
    });
  });

  it('shows attribution and GCJ-02 offset hint for third-party China services', () => {
    const entry = basemapEntry();
    useSettingsStore.getState().setBasemap('amap');
    const hint = entry.hint?.(useSettingsStore.getState()) ?? '';
    expect(hint).toContain('高德地图');
    expect(hint).toContain('GCJ-02');
    expect(hint).toContain('100–700 m');

    useSettingsStore.getState().setBasemap('blank');
    expect(entry.hint?.(useSettingsStore.getState())).toContain('No tiles');
  });

  it('commits immediately through the settings store', () => {
    const entry = basemapEntry();
    entry.commit(useSettingsStore.getState(), 'tencent');
    expect(useSettingsStore.getState().basemap).toBe('tencent');
  });
});
