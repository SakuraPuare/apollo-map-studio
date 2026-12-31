import type { LucideIcon } from 'lucide-react';
import type { TranslationKey } from '@/i18n';
import type { EnumCategory } from '@/utils/enumLabels';
import type { SettingsActions, SettingsState } from '@/stores/settingsStore';

export type SettingsStoreSnapshot = SettingsState & SettingsActions;

export interface SettingsTabDef {
  id: string;
  labelKey: TranslationKey;
  icon: LucideIcon;
  sections: readonly SettingsSectionDef[];
}

export interface SettingsSectionDef {
  id: string;
  titleKey: TranslationKey;
  noteKey?: TranslationKey;
  entries: readonly SettingsEntryDef[];
}

export type SettingsEntryDef =
  NumberSettingEntryDef | BooleanSettingEntryDef | SelectSettingEntryDef | ActionSettingEntryDef;

export interface NumberSettingEntryDef {
  kind: 'number';
  id: string;
  labelKey: TranslationKey;
  min: number;
  max: number;
  step?: number;
  value: (settings: SettingsStoreSnapshot) => number;
  commit: (settings: SettingsStoreSnapshot, value: number) => void;
  format?: (value: number) => string;
  rangeLabelKey?: TranslationKey;
  /** Render a range slider that commits on every input change. */
  slider?: boolean;
}

export interface BooleanSettingEntryDef {
  kind: 'boolean';
  id: string;
  labelKey: TranslationKey;
  value: (settings: SettingsStoreSnapshot) => boolean;
  commit: (settings: SettingsStoreSnapshot, value: boolean) => void;
}

export interface SelectSettingEntryDef {
  kind: 'select';
  id: string;
  labelKey: TranslationKey;
  options: readonly SelectOptionDef[];
  enumCategory?: EnumCategory;
  value: (settings: SettingsStoreSnapshot) => string;
  commit: (settings: SettingsStoreSnapshot, value: string) => void;
  /** Optional helper text for the currently selected value (attribution, datum, ...). */
  hint?: (settings: SettingsStoreSnapshot) => string | null;
}

/** @public */
export interface SelectOptionDef {
  value: string;
  label?: string;
  labelKey?: TranslationKey;
}

export interface ActionSettingEntryDef {
  kind: 'action';
  id: string;
  labelKey: TranslationKey;
  tone?: 'default' | 'danger';
  run: () => void;
}

const registry: SettingsTabDef[] = [];

export function registerSettingsTab(def: SettingsTabDef): void {
  const existingIndex = registry.findIndex((tab) => tab.id === def.id);
  if (existingIndex >= 0) {
    registry[existingIndex] = def;
    return;
  }
  registry.push(def);
}

export function getSettingsTabs(): readonly SettingsTabDef[] {
  return registry;
}
