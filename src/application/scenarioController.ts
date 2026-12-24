import { nanoid } from 'nanoid';
import {
  downloadScenarioDocument,
  pickScenarioFiles,
  readScenarioFile,
  type ScenarioFileFailure,
} from '@/io/scenario/scenarioFileIO';
import { useScenarioStore, type LoadedScenario } from '@/store/scenarioStore';
import { useApolloMapStore } from '@/store/apolloMapStore';
import { useOpenDriveStore } from '@/store/openDriveStore';
import { useProjDialogStore } from '@/store/projDialogStore';
import type { ScenarioFormat } from '@/types/scenario';
import type { ScenarioReadOptions } from '@/io/scenario/scenarioFileIO';
import type { TranslationKey, TranslationParams } from '@/i18n';

export interface LoadScenariosResult {
  loaded: number;
  failed: ScenarioFileFailure[];
  /** 加载/导入阶段产生的诊断总数（.xosc 导入、位置解析等）。 */
  diagnostics: number;
}

/**
 * 让用户选择一个或多个场景 JSON 文件并加载进 scenarioStore。
 *
 * 投影来源（决定 x/y 米如何投到 lngLat 渲染）：
 *   1. 已导入地图的 projString（apolloMapStore.info）—— 最常见，场景与地图同 CRS；
 *   2. 否则弹 ProjPickerDialog 让用户选（projDialogStore）。
 *
 * 不读取本地目录（按用户要求）；纯文件选择器，桌面/Web 通用。
 */
export async function loadScenariosFromPicker(): Promise<LoadScenariosResult | null> {
  const files = await pickScenarioFiles();
  if (files.length === 0) return null;

  const proj = await resolveProjString();
  if (!proj) return null; // user cancelled projection picker

  const store = useScenarioStore.getState();
  store.setProjString(proj);

  const readOptions: ScenarioReadOptions = {
    resolver: useOpenDriveStore.getState().resolver ?? undefined,
    projString: proj,
  };
  const settled = await Promise.all(files.map((file) => loadScenarioFile(file, readOptions)));
  const result: LoadScenariosResult = {
    loaded: 0,
    failed: [],
    diagnostics: 0,
  };
  for (const item of settled) {
    if ('entry' in item) {
      store.addLoaded(item.entry);
      result.loaded++;
      result.diagnostics += item.entry.diagnostics?.length ?? 0;
    } else {
      result.failed.push(item.failed);
    }
  }
  return result;
}

type ScenarioTranslate = (key: TranslationKey, params?: TranslationParams) => string;

/** 把一次导入结果拼成与 ScenarioBrowser 一致的状态文案。 */
export function formatLoadScenariosMessage(
  result: LoadScenariosResult,
  translate: ScenarioTranslate,
): string {
  const parts = [
    translate(
      result.loaded === 1
        ? 'panels.scenarioBrowser.message.loadedOne'
        : 'panels.scenarioBrowser.message.loadedMany',
      { loaded: result.loaded },
    ),
  ];
  if (result.failed.length > 0) {
    parts.push(
      translate(
        result.failed.length === 1
          ? 'panels.scenarioBrowser.message.failedOne'
          : 'panels.scenarioBrowser.message.failedMany',
        { failed: result.failed.length },
      ),
    );
  }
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

type LoadScenarioFileResult = { entry: LoadedScenario } | { failed: ScenarioFileFailure };

async function loadScenarioFile(
  file: File,
  options: ScenarioReadOptions,
): Promise<LoadScenarioFileResult> {
  const parsed = await readScenarioFile(file, options);
  if ('failed' in parsed) return parsed;
  return {
    entry: {
      key: nanoid(),
      filename: file.name,
      doc: parsed.doc,
      diagnostics: parsed.diagnostics,
      sourceKind: parsed.sourceKind,
    },
  };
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
 * 把当前激活场景序列化并触发下载（保存）。Apollo scenario JSON 导出统一为 .json；
 * 来自 .xosc/.xml 的条目把扩展名改为 .json，避免把 JSON 写进 .xosc 文件。
 */
export function saveActiveScenario(): boolean {
  const state = useScenarioStore.getState();
  const entry = state.loaded.find((l) => l.key === state.activeKey);
  if (!entry) return false;
  const filename = /\.(xosc|xml)$/i.test(entry.filename)
    ? entry.filename.replace(/\.(xosc|xml)$/i, '.json')
    : entry.filename;
  downloadScenarioDocument(filename, entry.doc);
  state.markActiveSaved();
  return true;
}

/**
 * 新建一份空场景并设为激活。投影沿用已加载地图/已设投影，缺失则弹 ProjPickerDialog；
 * 用户取消则不创建。新建文档的 raw 是可 append 的合法骨架（见 factory）。
 */
export async function newScenarioFromUI(format: ScenarioFormat): Promise<boolean> {
  const proj = await resolveProjString();
  if (!proj) return false; // user cancelled projection picker
  const store = useScenarioStore.getState();
  store.setProjString(proj);
  store.newScenario(format);
  return true;
}
