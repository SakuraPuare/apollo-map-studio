import { nanoid } from 'nanoid';
import { exportApolloBin } from '@/application/mapIO';
import { deepClone, isRecord } from '@/io/scenario/detect';
import { scenarioDisplayTitle } from '@/io/scenario/display';
import {
  downloadScenarioDocument,
  pickScenarioFile,
  readScenarioFile,
  type ScenarioFileFailure,
} from '@/io/scenario/scenarioFileIO';
import { UNTITLED_SCENARIO_FILENAME, makeBlankScenario } from '@/io/scenario/factory';
import { useScenarioStore, type ScenarioSession } from '@/store/scenarioStore';
import { useApolloMapStore } from '@/store/apolloMapStore';
import { useMapStore } from '@/store/mapStore';
import { useOpenDriveStore } from '@/store/openDriveStore';
import { useProjDialogStore } from '@/store/projDialogStore';
import { useUIStore } from '@/store/uiStore';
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
 * scene 模式是隐式文档：没有当前场景时自动创建一份干净的未命名 OpenSCENARIO
 * （不弹投影选择、不切 appMode）。已有当前场景时无操作。
 */
export async function ensureScenarioDocument(): Promise<boolean> {
  if (useScenarioStore.getState().current) return true;
  const proj =
    useScenarioStore.getState().projString ??
    useApolloMapStore.getState().info?.projString ??
    useOpenDriveStore.getState().projString ??
    null;
  const store = useScenarioStore.getState();
  if (proj) store.setProjString(proj);
  store.openScenario({
    key: nanoid(),
    filename: UNTITLED_SCENARIO_FILENAME,
    doc: makeBlankScenario('openscenario'),
    dirty: false,
  });
  useScenarioStore.temporal.getState().clear();
  return true;
}

/**
 * 确保场景有渲染投影：已有场景投影直接通过；否则沿用已加载地图的投影，
 * 仍缺失时弹 ProjPickerDialog。用户取消返回 false。
 */
export async function ensureScenarioProjection(): Promise<boolean> {
  if (useScenarioStore.getState().projString) return true;
  const proj =
    useApolloMapStore.getState().info?.projString ??
    useOpenDriveStore.getState().projString ??
    (await useProjDialogStore.getState().request());
  if (!proj) return false;
  useScenarioStore.getState().setProjString(proj);
  return true;
}

/**
 * 读取并加载单个场景文件，替换当前场景，成功后切到 scene 模式。
 *
 * 投影来源（决定 x/y 米如何投到 lngLat 渲染）：
 *   1. 已有场景投影 / 已导入地图的 projString（apolloMapStore.info / openDriveStore）
 *      —— 最常见，场景与地图同 CRS；
 *   2. 否则弹 ProjPickerDialog 让用户选（projDialogStore）。
 */
export async function loadScenarioFromFile(file: File): Promise<LoadScenarioResult | null> {
  if (!confirmDiscardDirtyScenario('panels.scenarioBrowser.confirm.replaceDirty')) return null;

  const proj = await resolveProjString();
  if (!proj) return null; // user cancelled projection picker
  useScenarioStore.getState().setProjString(proj);

  const readOptions: ScenarioReadOptions = {
    resolver: useOpenDriveStore.getState().resolver ?? undefined,
    projString: proj,
  };
  const parsed = await readScenarioFile(file, readOptions);
  if ('failed' in parsed) {
    return { ok: false, filename: parsed.failed.filename, diagnostics: 0, failure: parsed.failed };
  }

  const store = useScenarioStore.getState();
  store.setProjString(proj);
  const entry: ScenarioSession = {
    key: nanoid(),
    filename: file.name,
    doc: parsed.doc,
    diagnostics: parsed.diagnostics,
    sourceKind: parsed.sourceKind,
  };
  store.openScenario(entry);
  useScenarioStore.temporal.getState().clear();
  useUIStore.getState().setAppMode('scene');
  return { ok: true, filename: file.name, diagnostics: parsed.diagnostics.length };
}

/** 打开文件选择器并加载选中的场景文件（取消返回 null）。 */
export async function loadScenarioFromPicker(): Promise<LoadScenarioResult | null> {
  const file = await pickScenarioFile();
  if (!file) return null;
  return loadScenarioFromFile(file);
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
  const openDriveProj = useOpenDriveStore.getState().projString;
  if (openDriveProj) return openDriveProj;
  return useProjDialogStore.getState().request();
}

/** Sanitize a user-entered export name for filenames and Apollo map directories. */
function sanitizeExportName(name: string): string {
  return name
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/^\.+|\.+$/g, '');
}

function defaultExportName(entry: ScenarioSession): string {
  const title = scenarioDisplayTitle(entry.doc.raw, entry.filename);
  return sanitizeExportName(title.replace(/\.(json|xosc|xml)$/i, '')) || 'scenario';
}

/** Ask for the shared scenario/map name; falls back to the default without a window. */
function askExportName(defaultName: string): string | null {
  if (typeof window === 'undefined' || typeof window.prompt !== 'function') return defaultName;
  const answer = window.prompt(
    translateText('panels.scenarioBrowser.exportNamePrompt'),
    defaultName,
  );
  if (answer === null) return null;
  return sanitizeExportName(answer) || defaultName;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Fill fields that the user does not author in the form: the scenario name and
 * the map directory path that Apollo resolves `roadNetwork.logicFile.filepath`
 * (or classic `mapDir`) against. Authored non-empty values are preserved.
 */
function patchRawForExport(raw: Record<string, unknown>, name: string): Record<string, unknown> {
  const next = deepClone(raw);
  const scenario = isRecord(next.scenario) ? next.scenario : null;
  if (!scenario) return next;
  const mapDir = `modules/map/data/${name}`;
  let mapPathMissing = false;
  if (isRecord(scenario.roadNetwork)) {
    const roadNetwork = scenario.roadNetwork;
    const logicFile = isRecord(roadNetwork.logicFile) ? roadNetwork.logicFile : {};
    if (!isNonEmptyString(logicFile.filepath)) {
      logicFile.filepath = mapDir;
      mapPathMissing = true;
    }
    roadNetwork.logicFile = logicFile;
  }
  // Classic scenarios identified by agent/start with no roadNetwork; fill
  // `mapDir` even when the key is absent (OS fills a missing logicFile object).
  const isClassic = !isRecord(scenario.roadNetwork) && ('agent' in scenario || 'start' in scenario);
  if ((isClassic || 'mapDir' in scenario) && !isNonEmptyString(scenario.mapDir)) {
    scenario.mapDir = mapDir;
    mapPathMissing = true;
  }
  // Only auto-fill scenario.name when we also auto-filled a missing map path
  // (blank/new scenarios); authored map paths must not gain optional metadata.
  if (mapPathMissing && !isNonEmptyString(scenario.name)) scenario.name = name;
  return next;
}

function hasExportableMap(): boolean {
  return useMapStore.getState().entities.size > 0 || Boolean(useApolloMapStore.getState().info);
}

/**
 * 把当前场景序列化并触发下载（保存），同时导出当前地图。
 * 导出前让用户填写场景/地图名称，用于文件名与 `logicFile.filepath`；
 * 来自 .xosc/.xml 的条目统一导出为 .json。
 */
export function saveCurrentScenario(): boolean {
  const state = useScenarioStore.getState();
  const entry = state.current;
  if (!entry) return false;
  const name = askExportName(defaultExportName(entry));
  if (!name) return false;
  state.replaceDocumentRaw(patchRawForExport(entry.doc.raw, name), entry.doc.format);
  const updated = useScenarioStore.getState().current;
  if (!updated) return false;
  downloadScenarioDocument(`${name}.json`, updated.doc);
  useScenarioStore.getState().markCurrentSaved();
  if (hasExportableMap()) void exportApolloBin();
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
  useUIStore.getState().setAppMode('scene');
  return true;
}

/** 关闭当前场景（有未保存改动时先确认）。 */
export function closeCurrentScenario(): boolean {
  if (!useScenarioStore.getState().current) return false;
  if (!confirmDiscardDirtyScenario('panels.scenarioBrowser.confirm.closeDirty')) return false;
  useScenarioStore.getState().closeScenario();
  useScenarioStore.temporal.getState().clear();
  if (useUIStore.getState().appMode === 'scene') useUIStore.getState().setAppMode('drawing');
  return true;
}
