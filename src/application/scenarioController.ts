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
import { useScenarioStore, type ScenarioSession } from '@/stores/scenarioStore';
import { useApolloMapStore } from '@/stores/apolloMapStore';
import { useMapStore } from '@/stores/mapStore';
import { useOpenDriveStore } from '@/stores/openDriveStore';
import { useProjDialogStore } from '@/stores/projDialogStore';
import { useUIStore } from '@/stores/uiStore';
import { areProjectionsEquivalent } from '@/io/proto/projection';
import type { ApolloMapHeader, ApolloMapImportInfo } from '@/types/apollo';
import type { ScenarioDoc, ScenarioFormat } from '@/types/scenario';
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

/** 已加载地图的身份信息（展示名、可匹配的地图名候选、header/info 中的 mapId）。 */
export interface LoadedMapIdentity {
  /** 导入时的源文件名（UI 展示用）。 */
  filename: string;
  /** 可用来匹配 `logicFile.filepath` 末段的地图名候选（去扩展名）。 */
  names: string[];
  /** 地图 header/info 中声明的 mapId（若存在）。 */
  mapId: string | null;
}

/** 场景 raw 中声明的参考地图绑定。 */
export interface ScenarioMapDeclaration {
  /** `roadNetwork.logicFile.filepath`（或 classic `mapDir`）。 */
  mapDir: string | null;
  /** 场景顶层 `mapId`。 */
  mapId: string | null;
}

export type ReferenceMapStatus = 'undeclared' | 'unloaded' | 'match' | 'mismatch' | 'unknown';

export interface ReferenceMapMatchContext {
  /** Active scenario render projection. */
  scenarioProjString?: string | null;
  /** Loaded map projection (Apollo info or OpenDRIVE sidecar). */
  loadedProjString?: string | null;
  /** Scenario WGS84 bounds, when the scenario has any geometry. */
  scenarioBounds?: [[number, number], [number, number]] | null;
  /** Loaded map WGS84 bounds. */
  mapBounds?: [[number, number], [number, number]] | null;
}

export interface ReferenceMapBinding {
  mapDir?: string;
  mapId?: string;
}

const MAP_ID_KEYS = ['mapId', 'map_id', 'mapid'] as const;
const GENERIC_MAP_FILENAMES: Record<string, true> = {
  base_map: true,
  routing_map: true,
  sim_map: true,
};
const MAP_DATA_PREFIX = 'modules/map/data';

/** 把 header 字段（string / Uint8Array / Buffer / ArrayBuffer）解成非空字符串。 */
function headerText(value: unknown): string | null {
  if (typeof value === 'string') {
    const text = value.trim();
    return text.length > 0 ? text : null;
  }
  if (value instanceof Uint8Array || value instanceof ArrayBuffer) {
    try {
      const bytes = value instanceof Uint8Array ? value : new Uint8Array(value);
      const text = new TextDecoder().decode(bytes).trim();
      return text.length > 0 ? text : null;
    } catch {
      return null;
    }
  }
  return null;
}

/** 取路径末段并去掉 Apollo 地图文件扩展名（base_map.bin / map.pb.txt / map.xodr）。 */
function mapFileBaseName(path: string): string {
  const leaf = path.split(/[\\/]/).filter(Boolean).pop() ?? '';
  return leaf.replace(/\.(?:pb\.txt|bin|txt|xodr)$/i, '').trim();
}

/**
 * header.version 是 Apollo 地图常见的目录名来源（如 `xh_2026_contest-6`）；
 * 去掉代次后缀，并拒绝 `1.4` 这类纯版本号。
 */
function headerVersionMapName(value: unknown): string | null {
  const version = headerText(value);
  if (!version) return null;
  const name = version.replace(/-\d+$/, '').trim();
  return /[A-Za-z]/.test(name) ? name : null;
}

function findMapId(record: unknown): string | null {
  if (!isRecord(record)) return null;
  for (const key of MAP_ID_KEYS) {
    const id = headerText(record[key]);
    if (id) return id;
  }
  const editorMeta = isRecord(record.editor_meta)
    ? record.editor_meta
    : isRecord(record.editorMeta)
      ? record.editorMeta
      : null;
  if (editorMeta) {
    for (const key of MAP_ID_KEYS) {
      const id = headerText(editorMeta[key]);
      if (id) return id;
    }
  }
  return null;
}

/**
 * 从已加载地图推导身份信息：文件名去扩展名 + header.version 去代次后缀作为
 * 地图名候选（文件名是 `base_map.bin` 等通用名时优先 header.version），
 * mapId 取 header / info 中的 mapId 字段（Apollo 官方 map header 无 mapId，
 * 此时为 null）。
 */
export function describeLoadedMap(
  info: ApolloMapImportInfo | null | undefined,
  header: ApolloMapHeader | null | undefined,
  openDriveFilename: string | null | undefined,
): LoadedMapIdentity | null {
  const filename = isNonEmptyString(info?.filename)
    ? info.filename
    : isNonEmptyString(openDriveFilename)
      ? openDriveFilename
      : null;
  if (!filename) return null;
  const fileBase = mapFileBaseName(filename);
  const versionBase = headerVersionMapName(header?.version);
  const names: string[] = [];
  if (fileBase && !GENERIC_MAP_FILENAMES[fileBase.toLowerCase()]) names.push(fileBase);
  if (versionBase && !names.some((name) => name.toLowerCase() === versionBase.toLowerCase())) {
    names.push(versionBase);
  }
  if (names.length === 0 && fileBase) names.push(fileBase);
  const mapId = findMapId(header) ?? findMapId(info);
  return { filename, names, mapId };
}

function readRawMapDir(
  format: ScenarioFormat,
  scenario: Record<string, unknown> | null,
): string | null {
  if (!scenario) return null;
  if (format === 'classic') return headerText(scenario.mapDir);
  const roadNetwork = isRecord(scenario.roadNetwork) ? scenario.roadNetwork : null;
  const logicFile = roadNetwork && isRecord(roadNetwork.logicFile) ? roadNetwork.logicFile : null;
  return logicFile ? headerText(logicFile.filepath) : null;
}

/** 读取场景 raw 中声明的参考地图（logicFile.filepath / mapDir / mapId）。 */
export function describeScenarioMapDeclaration(
  doc: ScenarioDoc | null | undefined,
): ScenarioMapDeclaration | null {
  if (!doc) return null;
  const rawScenario = isRecord(doc.raw.scenario) ? doc.raw.scenario : null;
  const mapDir = headerText(doc.meta?.mapDir) ?? readRawMapDir(doc.format, rawScenario);
  const mapId = headerText(doc.meta?.mapId) ?? headerText(doc.raw.mapId);
  if (!mapDir && !mapId) return null;
  return { mapDir, mapId };
}

function projectionsEquivalent(
  a: string | null | undefined,
  b: string | null | undefined,
): boolean | null {
  if (!a || !b) return null;
  try {
    return areProjectionsEquivalent(a, b);
  } catch {
    return false;
  }
}

function scenarioBoundsInsideMap(
  scenarioBounds: [[number, number], [number, number]] | null | undefined,
  mapBounds: [[number, number], [number, number]] | null | undefined,
): boolean | null {
  if (!scenarioBounds || !mapBounds) return null;
  const [[sw, ss], [se, sn]] = mapBounds;
  const span = Math.max(se - sw, sn - ss);
  const margin = Math.max(0.001, span * 0.05);
  const [[w, s], [e, n]] = scenarioBounds;
  return w >= sw - margin && e <= se + margin && s >= ss - margin && n <= sn + margin;
}

function declaredMapIdentityStatus(
  loaded: LoadedMapIdentity,
  declared: ScenarioMapDeclaration,
): 'match' | 'mismatch' | null {
  if (declared.mapId && loaded.mapId) {
    return declared.mapId.toLowerCase() === loaded.mapId.toLowerCase() ? 'match' : 'mismatch';
  }
  const declaredBase = declared.mapDir ? mapFileBaseName(declared.mapDir).toLowerCase() : '';
  const specificNames = loaded.names.filter((name) => !GENERIC_MAP_FILENAMES[name.toLowerCase()]);
  if (!declaredBase || specificNames.length === 0) return null;
  return specificNames.some((name) => name.toLowerCase() === declaredBase) ? 'match' : 'mismatch';
}

/**
 * 比较场景声明的地图与当前已加载地图：
 * 1. 双方都有投影时必须等价（否则即使同名也画在不同位置）；
 * 2. 有 mapId / 具体地图名时按身份比较（generic base_map.bin 回退名不算身份）；
 * 3. 身份未知（或同名但无法确认）时用场景/地图 WGS84 包围盒判断场景是否落在当前地图内。
 */
export function referenceMapStatus(
  loaded: LoadedMapIdentity | null | undefined,
  declared: ScenarioMapDeclaration | null | undefined,
  context?: ReferenceMapMatchContext,
): ReferenceMapStatus {
  if (!declared) return 'undeclared';
  if (!loaded) return 'unloaded';

  if (projectionsEquivalent(context?.scenarioProjString, context?.loadedProjString) === false) {
    return 'mismatch';
  }

  const identity = declaredMapIdentityStatus(loaded, declared);
  const geometry = scenarioBoundsInsideMap(context?.scenarioBounds, context?.mapBounds);
  if (identity === 'mismatch' || geometry === false) return 'mismatch';
  if (identity === 'match' || geometry === true) return 'match';
  return 'unknown';
}

/** 新场景的参考地图绑定：由已加载 Apollo/OpenDRIVE 地图推导。 */
export function deriveReferenceMapBinding(): ReferenceMapBinding {
  const apollo = useApolloMapStore.getState();
  const openDrive = useOpenDriveStore.getState();
  const loaded = describeLoadedMap(apollo.info, apollo.header, openDrive.filename);
  if (!loaded) return {};
  const binding: ReferenceMapBinding = {};
  const base = loaded.names[0];
  if (base) binding.mapDir = `${MAP_DATA_PREFIX}/${base}`;
  if (loaded.mapId) binding.mapId = loaded.mapId;
  return binding;
}

/**
 * scene 模式是隐式文档：没有当前场景时自动创建一份干净的未命名 OpenSCENARIO
 * （不弹投影选择、不切 appMode）。已有当前场景时无操作。
 */
export async function ensureScenarioDocument(): Promise<boolean> {
  if (useScenarioStore.getState().current) return true;
  const proj =
    useApolloMapStore.getState().info?.projString ??
    useOpenDriveStore.getState().projString ??
    useScenarioStore.getState().projString ??
    null;
  const store = useScenarioStore.getState();
  if (proj) store.setProjString(proj);
  store.openScenario({
    key: nanoid(),
    filename: UNTITLED_SCENARIO_FILENAME,
    doc: makeBlankScenario('openscenario', deriveReferenceMapBinding()),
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
 *   1. 已导入地图的 projString（apolloMapStore.info / openDriveStore）
 *      —— 最常见，场景与地图同 CRS；
 *   2. 否则弹 ProjPickerDialog 让用户选（projDialogStore）。已有场景的投影
 *      不沿用：新场景可能属于另一张地图/另一套 CRS。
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

/**
 * 解析渲染投影：已加载地图的 CRS 优先（切换地图后不会沿用上一份场景的旧投影），
 * 否则请求用户选择。未加载地图时不沿用上一份场景的投影——不同场景可能属于
 * 不同 CRS，沿用旧值会把新场景画到错误位置。
 */
async function resolveProjString(reuseExistingScenarioProjection = false): Promise<string | null> {
  const mapProj =
    useApolloMapStore.getState().info?.projString ?? useOpenDriveStore.getState().projString;
  if (mapProj) return mapProj;
  if (reuseExistingScenarioProjection) {
    const existing = useScenarioStore.getState().projString;
    if (existing) return existing;
  }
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
  const proj = await resolveProjString(true);
  if (!proj) return false; // user cancelled projection picker
  const store = useScenarioStore.getState();
  store.setProjString(proj);
  store.newScenario(format, deriveReferenceMapBinding());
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
