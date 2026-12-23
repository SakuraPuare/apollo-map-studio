import { nanoid } from 'nanoid';
import {
  downloadScenarioDocument,
  pickScenarioFiles,
  readScenarioFile,
  type ScenarioFileFailure,
} from './scenarioFileIO';
import { useScenarioStore, type LoadedScenario } from '@/store/scenarioStore';
import { useApolloMapStore } from '@/store/apolloMapStore';
import { useProjDialogStore } from '@/store/projDialogStore';
import type { ScenarioFormat } from '@/types/scenario';

export interface LoadScenariosResult {
  loaded: number;
  failed: ScenarioFileFailure[];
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

  const settled = await Promise.all(files.map(loadScenarioFile));
  const result: LoadScenariosResult = {
    loaded: 0,
    failed: [],
  };
  for (const item of settled) {
    if ('entry' in item) {
      store.addLoaded(item.entry);
      result.loaded++;
    } else {
      result.failed.push(item.failed);
    }
  }
  return result;
}

type LoadScenarioFileResult = { entry: LoadedScenario } | { failed: ScenarioFileFailure };

async function loadScenarioFile(file: File): Promise<LoadScenarioFileResult> {
  const parsed = await readScenarioFile(file);
  if ('failed' in parsed) return parsed;
  return { entry: { key: nanoid(), filename: file.name, doc: parsed.doc } };
}

/** 解析渲染投影：优先用已加载地图的，缺失则请求用户选择。 */
async function resolveProjString(): Promise<string | null> {
  const existing = useScenarioStore.getState().projString;
  if (existing) return existing;
  const mapProj = useApolloMapStore.getState().info?.projString;
  if (mapProj) return mapProj;
  return useProjDialogStore.getState().request();
}

/** 把当前激活场景序列化并触发下载（保存）。文件名沿用来源名。 */
export function saveActiveScenario(): boolean {
  const state = useScenarioStore.getState();
  const entry = state.loaded.find((l) => l.key === state.activeKey);
  if (!entry) return false;
  downloadScenarioDocument(entry.filename, entry.doc);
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
