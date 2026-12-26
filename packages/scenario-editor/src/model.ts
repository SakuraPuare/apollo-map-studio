import { detectScenarioFormat } from '@/io/scenario/detect';
import { makeBlankScenario } from '@/io/scenario/factory';
import { tryParseScenario } from '@/io/scenario/parse';
import { serializeScenario } from '@/io/scenario/serialize';
import type { ScenarioDoc, ScenarioFormat } from '@/types/scenario';
import type {
  ScenarioEditorMap,
  ScenarioEditorSavePayload,
  ScenarioEditorScenario,
} from './public-api';

export type EditorFormat = ScenarioFormat;

const DEFAULT_SCENARIO_FORMAT: EditorFormat = 'openscenario';

export interface BlankScenarioContext {
  mapId?: string;
  mapDir?: string;
}

export interface ScenarioDocFromPropsResult {
  doc: ScenarioDoc;
  format: EditorFormat;
  /** True when a scenario raw was supplied but could not be parsed. */
  failed: boolean;
}

function normalizeFormat(value: string | undefined | null): EditorFormat | null {
  return value === 'classic' || value === 'openscenario' ? value : null;
}

/** Resolve the scenario format from explicit prop, raw content, or the caller default. */
export function resolveScenarioFormat(
  scenario: Pick<ScenarioEditorScenario, 'raw' | 'format'> | null | undefined,
  defaultFormat?: string | null,
): EditorFormat {
  const explicit = normalizeFormat(scenario?.format);
  if (explicit) return explicit;
  const detected = detectScenarioFormat(scenario?.raw);
  if (detected) return detected;
  return normalizeFormat(defaultFormat) ?? DEFAULT_SCENARIO_FORMAT;
}

/** Create a blank scenario doc bound to the current map context. */
export function createBlankScenarioDoc(
  format: EditorFormat,
  context: BlankScenarioContext = {},
): ScenarioDoc {
  return makeBlankScenario(format, {
    ...(context.mapId ? { mapId: context.mapId } : {}),
    ...(context.mapDir ? { mapDir: context.mapDir } : {}),
  });
}

/**
 * Build the editor's initial document from props. A supplied scenario raw is
 * parsed as-is (classic or openscenario); unparseable input falls back to a
 * blank document of the resolved format and reports `failed: true`.
 */
export function createScenarioDocForProps(options: {
  scenario?: ScenarioEditorScenario | null;
  defaultFormat?: string | null;
  context?: BlankScenarioContext;
}): ScenarioDocFromPropsResult {
  const requested = normalizeFormat(options.defaultFormat) ?? DEFAULT_SCENARIO_FORMAT;
  if (options.scenario) {
    const parsed = tryParseScenario(options.scenario.raw);
    if (parsed) return { doc: parsed, format: parsed.format, failed: false };
    const format = resolveScenarioFormat(options.scenario, requested);
    return {
      doc: createBlankScenarioDoc(format, options.context),
      format,
      failed: true,
    };
  }
  return {
    doc: createBlankScenarioDoc(requested, options.context),
    format: requested,
    failed: false,
  };
}

/** Serialize the live editor doc into the backend save payload. */
export function buildScenarioSavePayload(options: {
  name: string;
  description?: string | null;
  doc: ScenarioDoc;
}): ScenarioEditorSavePayload {
  const name = options.name.trim();
  const description = options.description?.trim();
  const raw = serializeScenario(options.doc);
  return {
    name,
    ...(description ? { description } : {}),
    raw,
    format: options.doc.format,
  };
}

/** Stable fingerprint of the scenario document used for save/dirty comparisons. */
export function scenarioDocFingerprint(doc: ScenarioDoc): string {
  return JSON.stringify(serializeScenario(doc));
}

function sanitizeFileBase(value: string): string {
  const base = value
    .trim()
    .replace(/\.(?:pb\.txt|bin|txt)$/i, '')
    .replace(/[\\/:*?"<>|\s]+/g, '_')
    .replace(/^\.+|\.+$/g, '');
  return base || 'base_map';
}

/** Filename used when feeding base map bytes through the Apollo import path. */
export function mapImportFilename(map: Pick<ScenarioEditorMap, 'name' | 'format'>): string {
  const base = sanitizeFileBase(map.name || 'base_map');
  return `${base}.${map.format === 'txt' ? 'txt' : 'bin'}`;
}

/**
 * Copy map bytes before handing them to the import worker (the worker path
 * transfers the underlying ArrayBuffer, which would detach caller-owned data).
 */
export function copyMapBytes(map: Pick<ScenarioEditorMap, 'baseMap'>): Uint8Array {
  const source = map.baseMap instanceof Uint8Array ? map.baseMap : new Uint8Array(map.baseMap);
  const copy = new Uint8Array(source.byteLength);
  copy.set(source);
  return copy;
}

/** Plain filename for a scenario session entry. */
export function scenarioSessionFilename(
  name: string | null | undefined,
  format: EditorFormat,
): string {
  const base = name?.trim();
  if (!base) return `untitled-${format}.json`;
  const safe = base.replace(/[\\/:*?"<>|]+/g, '_');
  return /\.(json|xosc|xml)$/i.test(safe) ? safe : `${safe}.json`;
}
