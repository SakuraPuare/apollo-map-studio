import { nanoid } from 'nanoid';
import {
  downloadScenarioDocument,
  pickScenarioFile,
  readScenarioFile,
  type ScenarioFileFailure,
} from '@/io/scenario/scenarioFileIO';
import { useScenarioStore, type ScenarioSession } from '@/store/scenarioStore';
import { useApolloMapStore } from '@/store/apolloMapStore';
import { useOpenDriveStore } from '@/store/openDriveStore';
import { useProjDialogStore } from '@/store/projDialogStore';
import type { ScenarioFormat } from '@/types/scenario';
import type { ScenarioReadOptions } from '@/io/scenario/scenarioFileIO';
import { t as translateText, type TranslationKey, type TranslationParams } from '@/i18n';

export interface LoadScenarioResult {
  ok: boolean;
  filename: string;
  diagnostics: number;
  failure?: ScenarioFileFailure;
}

type ConfirmMessageKey =
  'panels.scenarioBrowser.confirm.replaceDirty' | 'panels.scenarioBrowser.confirm.closeDirty';

/** 当前场景有未保存改动时请求确认；无 window（SSR/测试）时按可继续处理。 */
function confirmDiscardDirtyScenario(messageKey: ConfirmMessageKey): boolean {
  if (!useScenarioStore.getState().current?.dirty) return true;
  if (typeof window === 'undefined' || typeof window.confirm !== 'function') return true;
  return window.confirm(translateText(messageKey));
}

/**
 * 让用户选择单个场景 JSON / .xosc 文件并加载，替换当前场景。
 *
 * 投影来源（决定 x/y 米如何投到 lngLat 渲染）：
 *   1. 已导入地图的 projString（apolloMapStore.info）—— 最常见，场景与地图同 CRS；
 *   2. 否则弹 ProjPickerDialog 让用户选（projDialogStore）。
 *
 * 不读取本地目录（按用户要求）；纯文件选择器，桌面/Web 通用。
 */
export async function loadScenarioFromPicker(): Promise<LoadScenarioResult | null> {
  const file = await pickScenarioFile();
  if (!file) return null;
  if (!confirmDiscardDirtyScenario('panels.scenarioBrowser.confirm.replaceDirty')) return null;

  const proj = await resolveProjString();
  if (!proj) return null; // user cancelled projection picker

  const store = useScenarioStore.getState();
  store.setProjString(proj);

  const readOptions: ScenarioReadOptions = {
    resolver: useOpenDriveStore.getState().resolver ?? undefined,
    projString: proj,
  };
  const parsed = await readScenarioFile(file, readOptions);
  if ('failed' in parsed) {
    return { ok: false, filename: parsed.failed.filename, diagnostics: 0, failure: parsed.failed };
  }

  const entry: ScenarioSession = {
    key: nanoid(),
    filename: file.name,
    doc: parsed.doc,
    diagnostics: parsed.diagnostics,
    sourceKind: parsed.sourceKind,
  };
  store.openScenario(entry);
  useScenarioStore.temporal.getState().clear();
  return { ok: true, filename: file.name, diagnostics: parsed.diagnostics.length };
}

type ScenarioTranslate = (key: TranslationKey, params?: TranslationParams) => string;

/** 把一次加载结果拼成与 ScenarioBrowser 一致的状态文案。 */
export function formatScenarioLoadMessage(
  result: LoadScenarioResult,
  translate: ScenarioTranslate,
): string {
  if (!result.ok) {
    return translate('panels.scenarioBrowser.message.loadFailedOne', {
      filename: result.filename,
      reason: result.failure?.reason ?? translate('panels.scenarioBrowser.error.loadFailed'),
    });
  }
  const parts = [
    translate('panels.scenarioBrowser.message.loadedOne', { filename: result.filename }),
  ];
  if (result.diagnostics > 0) {
    parts.push(
      translate(
        result.diagnostics === 1
          ? 'panels.scenarioBrowser.message.diagnosticsOne'
          : 'panels.scenarioBrowser.message.diagnosticsMany',
        { diagnostics: result.diagnostics },
      ),
    );
  }
  return parts.join(translate('panels.scenarioBrowser.message.separator'));
}

/** 解析渲染投影：优先用已加载地图的，缺失则请求用户选择。 */
async function resolveProjString(): Promise<string | null> {
  const existing = useScenarioStore.getState().projString;
  if (existing) return existing;
  const mapProj = useApolloMapStore.getState().info?.projString;
  if (mapProj) return mapProj;
  return useProjDialogStore.getState().request();
}

/**
 * 把当前场景序列化并触发下载（保存）。Apollo scenario JSON 导出统一为 .json；
 * 来自 .xosc/.xml 的条目把扩展名改为 .json，避免把 JSON 写进 .xosc 文件。
 */
export function saveCurrentScenario(): boolean {
  const state = useScenarioStore.getState();
  const entry = state.current;
  if (!entry) return false;
  const filename = /\.(xosc|xml)$/i.test(entry.filename)
    ? entry.filename.replace(/\.(xosc|xml)$/i, '.json')
    : entry.filename;
  downloadScenarioDocument(filename, entry.doc);
  state.markCurrentSaved();
  return true;
}

/**
 * 新建一份空场景并替换当前场景。投影沿用已加载地图/已设投影，缺失则弹 ProjPickerDialog；
 * 用户取消则不创建。新建文档的 raw 是可 append 的合法骨架（见 factory）。
 */
export async function newScenarioFromUI(format: ScenarioFormat): Promise<boolean> {
  if (!confirmDiscardDirtyScenario('panels.scenarioBrowser.confirm.replaceDirty')) return false;
  const proj = await resolveProjString();
  if (!proj) return false; // user cancelled projection picker
  const store = useScenarioStore.getState();
  store.setProjString(proj);
  store.newScenario(format);
  useScenarioStore.temporal.getState().clear();
  return true;
}

/** 关闭当前场景（有未保存改动时先确认）。 */
export function closeCurrentScenario(): boolean {
  if (!useScenarioStore.getState().current) return false;
  if (!confirmDiscardDirtyScenario('panels.scenarioBrowser.confirm.closeDirty')) return false;
  useScenarioStore.getState().closeScenario();
  useScenarioStore.temporal.getState().clear();
  return true;
}
