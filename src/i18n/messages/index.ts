import type { Locale } from '../types';
import { actionsMessages } from './actions';
import { commonMessages } from './common';
import { dialogsMessages } from './dialogs';
import { editorMessages } from './editor';
import { elementsMessages } from './elements';
import { enumsMessages } from './enums';
import { inspectorMessages } from './inspector';
import { layoutMessages } from './layout';
import { licenseMessages } from './license';
import { panelsMessages } from './panels';
import { scenarioMessages } from './scenario';
import { settingsMessages } from './settings';
import { workspaceMessages } from './workspace';

export const en = {
  ...commonMessages.en,
  ...actionsMessages.en,
  ...workspaceMessages.en,
  ...elementsMessages.en,
  ...enumsMessages.en,
  ...layoutMessages.en,
  ...panelsMessages.en,
  ...settingsMessages.en,
  ...dialogsMessages.en,
  ...licenseMessages.en,
  ...inspectorMessages.en,
  ...scenarioMessages.en,
  ...editorMessages.en,
} as const;

export const zhCN = {
  ...commonMessages['zh-CN'],
  ...actionsMessages['zh-CN'],
  ...workspaceMessages['zh-CN'],
  ...elementsMessages['zh-CN'],
  ...enumsMessages['zh-CN'],
  ...layoutMessages['zh-CN'],
  ...panelsMessages['zh-CN'],
  ...settingsMessages['zh-CN'],
  ...dialogsMessages['zh-CN'],
  ...licenseMessages['zh-CN'],
  ...inspectorMessages['zh-CN'],
  ...scenarioMessages['zh-CN'],
  ...editorMessages['zh-CN'],
} as const;

export type TranslationKey = keyof typeof en;

const catalogs: Record<Locale, Record<TranslationKey, string>> = {
  en,
  'zh-CN': zhCN,
};

export function getCatalog(locale: Locale): Record<TranslationKey, string> {
  return catalogs[locale];
}
