import { FaGear, FaLocationCrosshairs, FaMap, FaRoad } from 'react-icons/fa6';
import {
  LOCALE_LABELS,
  SUPPORTED_LOCALES,
  getLocale,
  setLocale,
  t,
  type Locale,
  type TranslationKey,
} from '@/i18n';
import { clearAllSavedLayouts } from '@/components/layout/WorkspaceLayout/dockviewLayout';
import { BASEMAP_PRESETS, type BasemapId } from '@/config/mapConstants';
import {
  LANE_BOUNDARY_TYPE_OPTIONS,
  MAX_BASEMAP_OPACITY,
  MIN_BASEMAP_OPACITY,
  MAX_CLICK_THRESHOLD,
  MAX_HIT_BBOX_PADDING,
  MAX_HIT_TEST_RADIUS,
  MAX_HISTORY_LIMIT,
  MAX_LANE_ARROW_SIZE,
  MAX_LANE_ARROW_SPACING,
  MAX_LANE_HALF_WIDTH,
  MAX_LANE_LINE_WIDTH,
  MAX_LANE_SPEED_LIMIT,
  MAX_MAP_CENTER_LAT,
  MAX_MAP_CENTER_LNG,
  MAX_MAP_ZOOM,
  MAX_OPACITY,
  MAX_SNAP_RADIUS,
  MIN_CLICK_THRESHOLD,
  MIN_HIT_BBOX_PADDING,
  MIN_HIT_TEST_RADIUS,
  MIN_HISTORY_LIMIT,
  MIN_LANE_ARROW_SIZE,
  MIN_LANE_ARROW_SPACING,
  MIN_LANE_HALF_WIDTH,
  MIN_LANE_LINE_WIDTH,
  MIN_LANE_SPEED_LIMIT,
  MIN_MAP_CENTER_LAT,
  MIN_MAP_CENTER_LNG,
  MIN_MAP_ZOOM,
  MIN_OPACITY,
  MIN_SNAP_RADIUS,
  type SettingsActions,
  type SettingsState,
} from '@/store/settingsStore';
import { useUIStore } from '@/store/uiStore';
import type { BoundaryLineType } from '@/types/apollo';
import {
  registerSettingsTab,
  type NumberSettingEntryDef,
  type SettingsEntryDef,
  type SettingsSectionDef,
  type SettingsStoreSnapshot,
} from './settingsRegistry';

let registered = false;

function formatNumber(value: number): string {
  return String(value);
}

function formatMpsAsKph(value: number): string {
  return String(Math.round(value * 3.6));
}

function commitKphAsMps(settings: SettingsStoreSnapshot, value: number) {
  settings.setLaneSpeedLimit(value / 3.6);
}

function resetWorkspaceLayout() {
  try {
    clearAllSavedLayouts();
  } catch {
    /* ignore */
  }
  window.location.reload();
}

export function registerBuiltinSettingsTabs(): void {
  if (registered) return;
  registered = true;
  registerGeneralSettingsTab();
  registerMapSettingsTab();
  registerEditingSettingsTab();
  registerRenderingSettingsTab();
}

function registerGeneralSettingsTab() {
  registerSettingsTab({
    id: 'general',
    labelKey: 'settings.tab.general',
    icon: FaGear,
    sections: [
      {
        id: 'interface',
        titleKey: 'settings.section.interface.title',
        entries: [
          {
            kind: 'select',
            id: 'language',
            labelKey: 'settings.language',
            options: SUPPORTED_LOCALES.map((locale) => ({
              value: locale,
              label: LOCALE_LABELS[locale],
            })),
            value: () => getLocale(),
            commit: (_settings, value) => setLocale(value as Locale),
          },
        ],
      },
      {
        id: 'undo',
        titleKey: 'settings.section.undo.title',
        noteKey: 'settings.section.undo.note',
        entries: [
          {
            kind: 'number',
            id: 'historyLimit',
            labelKey: 'settings.entry.historyLimit',
            min: MIN_HISTORY_LIMIT,
            max: MAX_HISTORY_LIMIT,
            value: (settings) => settings.historyLimit,
            commit: (settings, value) => settings.setHistoryLimit(value),
          },
        ],
      },
      {
        id: 'layout',
        titleKey: 'settings.section.layout.title',
        entries: [
          {
            kind: 'action',
            id: 'resetWorkspaceLayout',
            labelKey: 'settings.entry.resetLayout',
            run: resetWorkspaceLayout,
          },
        ],
      },
    ],
  });
}

function registerMapSettingsTab() {
  registerSettingsTab({
    id: 'map',
    labelKey: 'settings.tab.map',
    icon: FaMap,
    sections: [
      {
        id: 'viewport',
        titleKey: 'settings.section.viewport.title',
        noteKey: 'settings.section.viewport.note',
        entries: [
          {
            kind: 'number',
            id: 'mapCenterLng',
            labelKey: 'settings.entry.mapCenterLng',
            min: MIN_MAP_CENTER_LNG,
            max: MAX_MAP_CENTER_LNG,
            value: (settings) => settings.mapCenterLng,
            commit: (settings, value) => settings.setMapCenter(value, settings.mapCenterLat),
            format: formatNumber,
          },
          {
            kind: 'number',
            id: 'mapCenterLat',
            labelKey: 'settings.entry.mapCenterLat',
            min: MIN_MAP_CENTER_LAT,
            max: MAX_MAP_CENTER_LAT,
            value: (settings) => settings.mapCenterLat,
            commit: (settings, value) => settings.setMapCenter(settings.mapCenterLng, value),
            format: formatNumber,
          },
          {
            kind: 'number',
            id: 'mapZoom',
            labelKey: 'settings.entry.mapZoom',
            min: MIN_MAP_ZOOM,
            max: MAX_MAP_ZOOM,
            value: (settings) => settings.mapZoom,
            commit: (settings, value) => settings.setMapZoom(value),
            format: formatNumber,
          },
        ],
      },
      {
        id: 'map-tools',
        titleKey: 'settings.section.mapTools.title',
        entries: [
          {
            kind: 'select',
            id: 'basemap',
            labelKey: 'settings.entry.basemap',
            options: [
              { value: 'blank', labelKey: 'settings.option.basemap.blank' },
              { value: 'osm', labelKey: 'settings.option.basemap.osm' },
              { value: 'amap', labelKey: 'settings.option.basemap.amap' },
              { value: 'tencent', labelKey: 'settings.option.basemap.tencent' },
              { value: 'carto-light', labelKey: 'settings.option.basemap.cartoLight' },
              { value: 'carto-dark', labelKey: 'settings.option.basemap.cartoDark' },
              { value: 'esri-satellite', labelKey: 'settings.option.basemap.esriSatellite' },
              { value: 'esri-hybrid', labelKey: 'settings.option.basemap.esriHybrid' },
            ],
            value: (settings) => settings.basemap,
            commit: (settings, value) => settings.setBasemap(value as BasemapId),
            hint: (settings) => {
              const preset = BASEMAP_PRESETS[settings.basemap];
              if (preset.datum === 'none') return t('settings.basemap.offlineBlank');
              const attribution = t('settings.basemap.attribution', {
                attribution: preset.attribution,
              });
              const offset =
                preset.datum === 'gcj02'
                  ? t('settings.basemap.offsetGcj02')
                  : t('settings.basemap.offsetWgs84');
              return `${attribution} · ${offset}`;
            },
          },
          {
            kind: 'number',
            id: 'basemapOpacity',
            labelKey: 'settings.entry.basemapOpacity',
            min: MIN_BASEMAP_OPACITY,
            max: MAX_BASEMAP_OPACITY,
            step: 5,
            slider: true,
            value: (settings) => settings.basemapOpacity,
            commit: (settings, value) => settings.setBasemapOpacity(value),
            format: (value) => `${Math.round(value)}%`,
          },
          {
            kind: 'boolean',
            id: 'gridEnabled',
            labelKey: 'settings.entry.gridEnabled',
            value: (settings) => settings.gridEnabled,
            commit: (_settings, value) => useUIStore.getState().setGridEnabled(value),
          },
          {
            kind: 'boolean',
            id: 'snapEnabled',
            labelKey: 'settings.entry.snapEnabled',
            value: (settings) => settings.snapEnabled,
            commit: (_settings, value) => useUIStore.getState().setSnapEnabled(value),
          },
        ],
      },
    ],
  });
}

function registerEditingSettingsTab() {
  registerSettingsTab({
    id: 'editing',
    labelKey: 'settings.tab.editing',
    icon: FaRoad,
    sections: [
      drawingSection(),
      laneDefaultsSection(),
      {
        id: 'interaction',
        titleKey: 'settings.section.interaction.title',
        entries: interactionEntries(),
      },
    ],
  });
}

function drawingSection(): SettingsSectionDef {
  return {
    id: 'drawing',
    titleKey: 'settings.section.drawing.title',
    noteKey: 'settings.section.drawing.note',
    entries: [
      {
        kind: 'boolean',
        id: 'drawKeepTool',
        labelKey: 'settings.entry.drawKeepTool',
        value: (settings: SettingsState & SettingsActions) => settings.drawKeepTool,
        commit: (_settings: SettingsState & SettingsActions, value: boolean) =>
          useUIStore.getState().setDrawKeepTool(value),
      },
    ],
  };
}

function laneDefaultsSection(): SettingsSectionDef {
  return {
    id: 'lane',
    titleKey: 'settings.section.lane.title',
    entries: [
      {
        kind: 'number',
        id: 'laneHalfWidth',
        labelKey: 'settings.entry.laneHalfWidth',
        min: MIN_LANE_HALF_WIDTH,
        max: MAX_LANE_HALF_WIDTH,
        step: 0.25,
        value: (settings: SettingsState & SettingsActions) => settings.laneHalfWidth,
        commit: (settings: SettingsState & SettingsActions, value: number) =>
          settings.setLaneHalfWidth(value),
        format: formatNumber,
      },
      {
        kind: 'number',
        id: 'laneSpeedLimit',
        labelKey: 'settings.entry.laneSpeedLimit',
        min: MIN_LANE_SPEED_LIMIT * 3.6,
        max: MAX_LANE_SPEED_LIMIT * 3.6,
        step: 5,
        value: (settings: SettingsState & SettingsActions) => settings.laneSpeedLimit,
        commit: commitKphAsMps,
        format: formatMpsAsKph,
      },
      {
        kind: 'select',
        id: 'laneBoundaryType',
        labelKey: 'settings.entry.laneBoundaryType',
        enumCategory: 'boundaryType',
        options: LANE_BOUNDARY_TYPE_OPTIONS.map((value) => ({ value })),
        value: (settings: SettingsState & SettingsActions) => settings.laneBoundaryType,
        commit: (settings: SettingsState & SettingsActions, value: string) =>
          settings.setLaneBoundaryType(value as BoundaryLineType),
      },
    ],
  };
}

function interactionEntries(): SettingsEntryDef[] {
  return [
    {
      kind: 'number',
      id: 'snapRadius',
      labelKey: 'settings.entry.snapRadius',
      min: MIN_SNAP_RADIUS,
      max: MAX_SNAP_RADIUS,
      value: (settings: SettingsState & SettingsActions) => settings.snapRadius,
      commit: (settings: SettingsState & SettingsActions, value: number) =>
        settings.setSnapRadius(value),
    },
    {
      kind: 'number',
      id: 'clickThreshold',
      labelKey: 'settings.entry.clickThreshold',
      min: MIN_CLICK_THRESHOLD,
      max: MAX_CLICK_THRESHOLD,
      value: (settings: SettingsState & SettingsActions) => settings.clickThreshold,
      commit: (settings: SettingsState & SettingsActions, value: number) =>
        settings.setClickThreshold(value),
    },
    {
      kind: 'number',
      id: 'hitBboxPadding',
      labelKey: 'settings.entry.hitBboxPadding',
      min: MIN_HIT_BBOX_PADDING,
      max: MAX_HIT_BBOX_PADDING,
      value: (settings: SettingsState & SettingsActions) => settings.hitBboxPadding,
      commit: (settings: SettingsState & SettingsActions, value: number) =>
        settings.setHitBboxPadding(value),
    },
    {
      kind: 'number',
      id: 'hitTestRadius',
      labelKey: 'settings.entry.hitTestRadius',
      min: MIN_HIT_TEST_RADIUS,
      max: MAX_HIT_TEST_RADIUS,
      value: (settings: SettingsState & SettingsActions) => settings.hitTestRadius,
      commit: (settings: SettingsState & SettingsActions, value: number) =>
        settings.setHitTestRadius(value),
    },
  ];
}

function registerRenderingSettingsTab() {
  registerSettingsTab({
    id: 'rendering',
    labelKey: 'settings.tab.rendering',
    icon: FaLocationCrosshairs,
    sections: [
      {
        id: 'lane-symbols',
        titleKey: 'settings.section.laneSymbols.title',
        entries: laneSymbolEntries(),
      },
      {
        id: 'lane-visuals',
        titleKey: 'settings.section.laneGeometry.title',
        entries: laneVisualEntries(),
      },
    ],
  });
}

function laneSymbolEntries(): SettingsEntryDef[] {
  return [
    {
      kind: 'number',
      id: 'laneArrowSize',
      labelKey: 'settings.entry.laneArrowSize',
      min: MIN_LANE_ARROW_SIZE,
      max: MAX_LANE_ARROW_SIZE,
      value: (settings: SettingsState & SettingsActions) => settings.laneArrowSize,
      commit: (settings: SettingsState & SettingsActions, value: number) =>
        settings.setLaneArrowSize(value),
      format: formatNumber,
    },
    {
      kind: 'number',
      id: 'laneArrowSpacing',
      labelKey: 'settings.entry.laneArrowSpacing',
      min: MIN_LANE_ARROW_SPACING,
      max: MAX_LANE_ARROW_SPACING,
      step: 10,
      value: (settings: SettingsState & SettingsActions) => settings.laneArrowSpacing,
      commit: (settings: SettingsState & SettingsActions, value: number) =>
        settings.setLaneArrowSpacing(value),
    },
    {
      kind: 'number',
      id: 'laneArrowOpacity',
      labelKey: 'settings.entry.laneArrowOpacity',
      min: MIN_OPACITY,
      max: MAX_OPACITY,
      step: 0.05,
      value: (settings: SettingsState & SettingsActions) => settings.laneArrowOpacity,
      commit: (settings: SettingsState & SettingsActions, value: number) =>
        settings.setLaneArrowOpacity(value),
      format: formatNumber,
    },
  ];
}

function laneVisualEntries(): SettingsEntryDef[] {
  return [
    renderNumber(
      'laneFillOpacity',
      'settings.entry.laneFillOpacity',
      MIN_OPACITY,
      MAX_OPACITY,
      0.05,
    ),
    renderNumber(
      'laneEdgeLineWidth',
      'settings.entry.laneEdgeLineWidth',
      MIN_LANE_LINE_WIDTH,
      MAX_LANE_LINE_WIDTH,
      0.25,
    ),
    renderNumber(
      'laneEdgeLineOpacity',
      'settings.entry.laneEdgeLineOpacity',
      MIN_OPACITY,
      MAX_OPACITY,
      0.05,
    ),
    renderNumber(
      'laneCenterLineWidth',
      'settings.entry.laneCenterLineWidth',
      MIN_LANE_LINE_WIDTH,
      MAX_LANE_LINE_WIDTH,
      0.25,
    ),
    renderNumber(
      'laneCenterLineOpacity',
      'settings.entry.laneCenterLineOpacity',
      MIN_OPACITY,
      MAX_OPACITY,
      0.05,
    ),
  ];
}

function renderNumber(
  id:
    | 'laneFillOpacity'
    | 'laneEdgeLineWidth'
    | 'laneEdgeLineOpacity'
    | 'laneCenterLineWidth'
    | 'laneCenterLineOpacity',
  labelKey: TranslationKey,
  min: number,
  max: number,
  step: number,
): NumberSettingEntryDef {
  const setter = {
    laneFillOpacity: 'setLaneFillOpacity',
    laneEdgeLineWidth: 'setLaneEdgeLineWidth',
    laneEdgeLineOpacity: 'setLaneEdgeLineOpacity',
    laneCenterLineWidth: 'setLaneCenterLineWidth',
    laneCenterLineOpacity: 'setLaneCenterLineOpacity',
  } as const;
  return {
    kind: 'number',
    id,
    labelKey,
    min,
    max,
    step,
    value: (settings: SettingsState & SettingsActions) => settings[id],
    commit: (settings: SettingsState & SettingsActions, value: number) =>
      settings[setter[id]](value),
    format: formatNumber,
  };
}
