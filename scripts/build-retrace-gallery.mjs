#!/usr/bin/env node
/**
 * Build the all-operations retrace gallery page from raw recording metadata and
 * converted animated WebP sidecars.
 *
 * Inputs:
 *   .tmp/retrace-videos-raw/<op>/<op>.json      per-operation raw metadata (optional manifest.json)
 *   docs/public/retrace-media/<op>.json         conversion sidecar written by convert-retrace-media.mjs
 *   docs/public/retrace-media/<op>.webp         converted animated WebP
 *   .tmp/retrace-reports/*-exactness.json       optional verification report(s) (also --verification)
 *
 * Output:
 *   docs/guide/retrace-gallery.md               generated VitePress page (zh)
 *
 * Usage (from the repo root):
 *   node scripts/build-retrace-gallery.mjs
 *   node scripts/build-retrace-gallery.mjs --verification .tmp/retrace-reports/map-exactness.json
 *
 * Options:
 *   --videos-dir <dir>        raw recordings root (default .tmp/retrace-videos-raw)
 *   --media-dir <dir>         converted WebP dir (default docs/public/retrace-media)
 *   --out <file>              generated markdown (default docs/guide/retrace-gallery.md)
 *   --verification <path>     verification report file or dir (repeatable; default auto-detect)
 *   --no-verification         ignore verification reports
 *   --media-url-prefix <url>  URL prefix for WebPs in markdown (default /retrace-media)
 *   --help
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');

const DEFAULT_OPTIONS = {
  videosDir: '.tmp/retrace-videos-raw',
  mediaDir: 'docs/public/retrace-media',
  out: 'docs/guide/retrace-gallery.md',
  verification: [],
  noVerification: false,
  mediaUrlPrefix: '/retrace-media',
};

const STATUS_KEYS = new Set([
  'status',
  'result',
  'verdict',
  'state',
  'outcome',
  'passed',
  'pass',
  'ok',
  'exact',
  'exactness',
  'matched',
  'identical',
  'match',
  'same',
  'clean',
  'verified',
]);

const DETAIL_KEYS = [
  'diff',
  'diffs',
  'diffCount',
  'totalDiffs',
  'diffCounts',
  'diffSummary',
  'pathDiffs',
  'maxDelta',
  'differences',
  'semanticDiffs',
  'rawExtraDiffs',
  'jsonDiffs',
  'jsonDiff',
  'entityDiff',
  'entityDiffs',
  'missing',
  'missingEntities',
  'extra',
  'extraEntities',
  'changed',
  'changedEntities',
  'geometryDiff',
  'attributeDiff',
  'details',
  'summary',
  'notes',
  'note',
  'message',
];

const RECORD_HINT_KEYS = [
  'name',
  'operation',
  'op',
  'map',
  'mapName',
  'scenario',
  'scenarioId',
  'recipe',
  'id',
  'status',
  'passed',
  'pass',
  'exact',
  'exactness',
  'verdict',
  'result',
  'diffs',
  'diff',
  'ok',
  'matched',
  'identical',
];

const SECTION_KEYS = [
  'maps',
  'map',
  'scenarios',
  'scenario',
  'results',
  'entries',
  'operations',
  'items',
  'records',
  'exactness',
  'verification',
];

const DEFAULT_VERIFICATION_FILES = [
  '.tmp/retrace-reports/map-exactness.json',
  '.tmp/retrace-reports/scenario-exactness.json',
  '.tmp/retrace-reports/scenarios-exactness.json',
  '.tmp/retrace-reports/maps-exactness.json',
  '.tmp/retrace-reports/exactness.json',
  '.tmp/retrace-reports/verification.json',
];

function usage() {
  return [
    'Usage: node scripts/build-retrace-gallery.mjs [options]',
    '',
    '  --videos-dir <dir>        raw recordings root (default .tmp/retrace-videos-raw)',
    '  --media-dir <dir>         converted WebP dir (default docs/public/retrace-media)',
    '  --out <file>              generated markdown (default docs/guide/retrace-gallery.md)',
    '  --verification <path>     verification report file or dir (repeatable)',
    '  --no-verification         ignore verification reports',
    '  --media-url-prefix <url>  URL prefix for WebPs in markdown (default /retrace-media)',
    '  --help',
  ].join('\n');
}

function parseArgv(argv) {
  const options = { ...DEFAULT_OPTIONS, help: false };
  const takeValue = (index, flag) => {
    const next = argv[index + 1];
    if (next === undefined || next.startsWith('--')) throw new Error(`${flag} requires a value`);
    return next;
  };
  const addVerification = (value) => {
    options.verification.push(
      ...value
        .split(/[,\s]+/)
        .map((item) => item.trim())
        .filter(Boolean),
    );
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const [flag, inlineValue] =
      arg.startsWith('--') && arg.includes('=')
        ? [arg.slice(0, arg.indexOf('=')), arg.slice(arg.indexOf('=') + 1)]
        : [arg, undefined];
    const value = () => {
      if (inlineValue !== undefined) return inlineValue;
      const next = takeValue(index, flag);
      index += 1;
      return next;
    };

    if (flag === '--help' || flag === '-h') options.help = true;
    else if (flag === '--videos-dir') options.videosDir = value();
    else if (flag === '--media-dir') options.mediaDir = value();
    else if (flag === '--out') options.out = value();
    else if (flag === '--verification') addVerification(value());
    else if (flag === '--no-verification') options.noVerification = true;
    else if (flag === '--media-url-prefix') options.mediaUrlPrefix = value();
    else throw new Error(`Unknown option: ${arg}`);
  }

  options.mediaUrlPrefix = options.mediaUrlPrefix.replace(/\/+$/, '');
  return options;
}

function resolveFromRoot(value) {
  return path.isAbsolute(value) ? value : path.resolve(REPO_ROOT, value);
}

function toRepoRelative(filePath) {
  const rel = path.relative(REPO_ROOT, filePath);
  if (rel && !rel.startsWith('..') && !path.isAbsolute(rel)) return rel.split(path.sep).join('/');
  return filePath;
}

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    console.warn(
      `[retrace-gallery] warning: failed to parse ${toRepoRelative(filePath)}: ${String(error)}`,
    );
    return null;
  }
}

function asObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
}

function firstString(...values) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return null;
}

function firstNumber(...values) {
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim()) {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return null;
}

function inferKind(name) {
  if (name.startsWith('map-')) return 'map';
  if (name.startsWith('scenario-')) return 'scenario';
  if (name.startsWith('clip-')) return 'clip';
  return 'other';
}

function inferMapName(name) {
  return name.startsWith('map-') ? name.slice(4) : null;
}

function inferScenarioName(name) {
  return name.startsWith('scenario-') ? name.slice(9) : null;
}

// ─── input collection ─────────────────────────────────────────────────────

function collectRawMetadata(videosDir) {
  const found = new Map();
  if (!fs.existsSync(videosDir)) return found;

  const manifestPath = path.join(videosDir, 'manifest.json');
  const manifest = fs.existsSync(manifestPath) ? readJson(manifestPath) : null;
  const manifestEntries = Array.isArray(manifest)
    ? manifest
    : Array.isArray(manifest?.operations)
      ? manifest.operations
      : Array.isArray(manifest?.videos)
        ? manifest.videos
        : [];
  const manifestByName = new Map();
  for (const entry of manifestEntries) {
    if (!entry || typeof entry !== 'object') continue;
    const derived =
      entry.name ??
      (typeof entry.video?.file === 'string'
        ? path.basename(entry.video.file, path.extname(entry.video.file))
        : null);
    if (derived) manifestByName.set(String(derived), entry);
  }

  const remember = (name, meta, metaPath, dirName, webmPath) => {
    const existing = found.get(name) ?? {};
    const manifestEntry =
      manifestByName.get(name) ?? (dirName ? manifestByName.get(dirName) : null);
    found.set(name, {
      name,
      dirName: dirName ?? existing.dirName ?? name,
      meta: { ...(manifestEntry ?? {}), ...(existing.meta ?? {}), ...(meta ?? {}) },
      metaPath: metaPath ?? existing.metaPath ?? null,
      webmPath: webmPath ?? existing.webmPath ?? null,
    });
  };

  for (const dirent of fs
    .readdirSync(videosDir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))) {
    if (dirent.isDirectory()) {
      const dirName = dirent.name;
      const dir = path.join(videosDir, dirName);
      const jsonCandidates = [
        path.join(dir, `${dirName}.json`),
        ...fs
          .readdirSync(dir)
          .filter((file) => file.toLowerCase().endsWith('.json'))
          .sort()
          .map((file) => path.join(dir, file)),
      ];
      let meta = null;
      let metaPath = null;
      for (const candidate of new Set(jsonCandidates)) {
        if (!fs.existsSync(candidate)) continue;
        meta = readJson(candidate);
        if (meta) {
          metaPath = candidate;
          break;
        }
      }
      const webmPath = fs.existsSync(path.join(dir, `${dirName}.webm`))
        ? path.join(dir, `${dirName}.webm`)
        : null;
      const name = typeof meta?.name === 'string' && meta.name ? meta.name : dirName;
      remember(name, meta, metaPath, dirName, webmPath);
    }
  }

  // Root-level JSON is only per-operation metadata for flat `<op>.webm` files or
  // known operations; unrelated report/manifest JSON (e.g. map-exactness.json) is ignored.
  for (const dirent of fs
    .readdirSync(videosDir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))) {
    if (!dirent.isFile() || !dirent.name.toLowerCase().endsWith('.json')) continue;
    if (dirent.name === 'manifest.json') continue;
    const base = path.basename(dirent.name, path.extname(dirent.name));
    const flatWebm = path.join(videosDir, `${base}.webm`);
    const meta = readJson(path.join(videosDir, dirent.name));
    if (!asObject(meta)) continue;
    const name = typeof meta.name === 'string' && meta.name ? meta.name : base;
    if (!fs.existsSync(flatWebm) && !found.has(base) && !found.has(name)) continue;
    remember(
      name,
      meta,
      path.join(videosDir, dirent.name),
      base,
      fs.existsSync(flatWebm) ? flatWebm : null,
    );
  }

  // Manifest entries without a per-operation JSON still contribute metadata.
  for (const [name, entry] of manifestByName) {
    if (found.has(name)) continue;
    found.set(name, {
      name,
      dirName: name,
      meta: { ...entry },
      metaPath: manifestPath,
      webmPath: null,
    });
  }

  return found;
}

function collectMedia(mediaDir) {
  const found = new Map();
  if (!fs.existsSync(mediaDir)) return found;

  const files = fs.readdirSync(mediaDir).sort();
  for (const file of files) {
    if (!file.toLowerCase().endsWith('.json') || file === 'manifest.json') continue;
    const sidecarPath = path.join(mediaDir, file);
    const sidecar = readJson(sidecarPath);
    if (!asObject(sidecar)) continue;
    const name =
      typeof sidecar.name === 'string' && sidecar.name
        ? sidecar.name
        : path.basename(file, '.json');
    const webpPath = path.join(mediaDir, `${name}.webp`);
    found.set(name, {
      name,
      sidecar,
      sidecarPath,
      webpPath,
      webpExists: fs.existsSync(webpPath) && fs.statSync(webpPath).size > 0,
    });
  }
  for (const file of files) {
    if (!file.toLowerCase().endsWith('.webp')) continue;
    const name = path.basename(file, path.extname(file));
    if (found.has(name)) continue;
    const webpPath = path.join(mediaDir, file);
    found.set(name, {
      name,
      sidecar: null,
      sidecarPath: null,
      webpPath,
      webpExists: fs.statSync(webpPath).size > 0,
    });
  }
  return found;
}

// ─── verification parsing ─────────────────────────────────────────────────

function classifyStatusString(raw) {
  const value = raw.trim().toLowerCase();
  if (!value) return null;
  if (
    [
      'pass',
      'passed',
      'ok',
      'exact',
      'match',
      'matched',
      'identical',
      'clean',
      'equal',
      'success',
      'succeeded',
      'verified',
      'good',
      'true',
      'yes',
    ].includes(value)
  ) {
    return 'pass';
  }
  if (
    [
      'fail',
      'failed',
      'diff',
      'diffs',
      'mismatch',
      'mismatched',
      'changed',
      'not-exact',
      'inexact',
      'error',
      'different',
      'false',
      'no',
      'bad',
    ].includes(value)
  ) {
    return 'fail';
  }
  return raw.trim();
}

function statusFromRecord(record, depth = 0) {
  if (record == null || depth > 4) return null;
  if (typeof record === 'boolean') return record ? 'pass' : 'fail';
  if (typeof record === 'string') return classifyStatusString(record);
  if (Array.isArray(record)) return record.length === 0 ? 'pass' : 'fail';
  if (typeof record !== 'object') return null;

  let fallback = null;
  const consider = (value) => {
    const status =
      typeof value === 'string' ? classifyStatusString(value) : statusFromRecord(value, depth + 1);
    if (status === 'pass' || status === 'fail') return status;
    if (!fallback && status) fallback = status;
    return null;
  };

  for (const key of ['status', 'result', 'verdict', 'state', 'outcome']) {
    if (key in record) {
      const status = consider(record[key]);
      if (status) return status;
    }
  }
  for (const key of [
    'passed',
    'pass',
    'ok',
    'exact',
    'matched',
    'identical',
    'match',
    'same',
    'clean',
    'verified',
  ]) {
    if (!(key in record)) continue;
    const value = record[key];
    if (typeof value === 'boolean') return value ? 'pass' : 'fail';
    const status = consider(value);
    if (status) return status;
  }
  for (const key of ['exactness', 'verification', 'verify']) {
    if (record[key] && typeof record[key] === 'object') {
      const status = consider(record[key]);
      if (status) return status;
    }
  }
  if (Array.isArray(record.diffs)) return record.diffs.length === 0 ? 'pass' : 'fail';
  for (const key of ['diffCount', 'totalDiffs']) {
    if (typeof record[key] === 'number') return record[key] === 0 ? 'pass' : 'fail';
  }
  return fallback;
}

function describeExactnessValue(value, label = '') {
  let status = statusFromRecord(value);
  const items = [];
  let sawCount = false;
  let anyNonZero = false;

  const walk = (current, currentLabel) => {
    if (current == null) return;
    if (Array.isArray(current)) {
      sawCount = true;
      items.push(`${currentLabel}=${current.length}`);
      if (current.length > 0) anyNonZero = true;
      return;
    }
    if (typeof current === 'object') {
      const keys = Object.keys(current);
      if (keys.length === 0) {
        sawCount = true;
        items.push(`${currentLabel}=0`);
        return;
      }
      for (const key of keys) {
        if (
          [
            'name',
            'operation',
            'op',
            'map',
            'mapName',
            'scenario',
            'scenarioId',
            'recipe',
            'id',
            'kind',
            'source',
            'file',
            'path',
            'checkedAt',
            'generatedAt',
            'timestamp',
            'durationMs',
            'elapsedMs',
            'exitCode',
          ].includes(key)
        ) {
          continue;
        }
        if (STATUS_KEYS.has(key)) {
          const nextStatus = statusFromRecord({ [key]: current[key] });
          if (!status && nextStatus) status = nextStatus;
          continue;
        }
        walk(current[key], currentLabel ? `${currentLabel}.${key}` : key);
      }
      return;
    }
    if (typeof current === 'number') {
      sawCount = true;
      if (current !== 0) anyNonZero = true;
      items.push(`${currentLabel}=${current}`);
      return;
    }
    if (typeof current === 'boolean') {
      items.push(`${currentLabel}=${current}`);
      if (current === false && /(exact|match|identical|clean|ok|pass)/i.test(currentLabel))
        anyNonZero = true;
      if (current === true && /(diff|mismatch|missing|extra|changed)/i.test(currentLabel))
        anyNonZero = true;
      return;
    }
    if (typeof current === 'string') {
      items.push(`${currentLabel}=${truncate(current, 80)}`);
    }
  };

  walk(value, label);
  if (!status && sawCount) status = anyNonZero ? 'fail' : 'pass';
  return { status, items: dedupe(items) };
}

function exactnessFromReportRecord(record) {
  const status = statusFromRecord(record);
  const items = [];
  let derived = null;
  const add = (value, label) => {
    const described = describeExactnessValue(value, label);
    items.push(...described.items);
    if (described.status && !derived) derived = described.status;
  };
  const selected = new Set(DETAIL_KEYS.filter((key) => record[key] != null));
  for (const key of Object.keys(record)) {
    if (/diff/i.test(key) && !STATUS_KEYS.has(key) && record[key] != null) selected.add(key);
  }
  for (const key of selected) add(record[key], key);
  if (selected.size === 0) {
    for (const [key, value] of Object.entries(record)) {
      if (STATUS_KEYS.has(key) || !/(diff|missing|extra|changed|mismatch)/i.test(key)) continue;
      add(value, key);
    }
  }
  return { status: status ?? derived, items: dedupe(items) };
}

function parseVerificationReport(json, file) {
  const entries = [];
  const base = path.basename(file).toLowerCase();
  const kindHint = base.includes('scenario') ? 'scenario' : base.includes('map') ? 'map' : null;

  const push = (record, fallbackKey, hint, scalar = false) => {
    let entryRecord;
    if (scalar) {
      if (!fallbackKey) return;
      entryRecord = { name: fallbackKey, status: record };
    } else if (asObject(record)) {
      entryRecord = { ...record };
    } else {
      return;
    }
    const rawKey =
      entryRecord.name ??
      entryRecord.operation ??
      entryRecord.op ??
      entryRecord.map ??
      entryRecord.mapName ??
      entryRecord.scenario ??
      entryRecord.scenarioId ??
      entryRecord.recipe ??
      entryRecord.id ??
      fallbackKey;
    if (rawKey == null || rawKey === '') return;
    const key = String(rawKey);

    let kind = entryRecord.kind;
    if (kind !== 'map' && kind !== 'scenario') {
      kind =
        entryRecord.map || entryRecord.mapName
          ? 'map'
          : entryRecord.scenario || entryRecord.scenarioId
            ? 'scenario'
            : hint;
    }

    const exact = exactnessFromReportRecord(entryRecord);
    const aliases = new Set([key]);
    if (kind === 'map') aliases.add(`map-${key}`);
    if (kind === 'scenario') {
      aliases.add(`scenario-${key}`);
      const parts = key.split('__');
      for (const part of parts) if (part) aliases.add(part);
      if (parts.length > 1) aliases.add(`scenario-${parts[parts.length - 1]}`);
    }
    entries.push({
      key,
      kind,
      aliases: [...aliases],
      status: exact.status,
      items: exact.items,
      record: entryRecord,
      source: toRepoRelative(file),
    });
  };

  const visit = (value, hint) => {
    if (value == null) return;
    if (Array.isArray(value)) {
      for (const item of value) push(item, null, hint);
      return;
    }
    if (!asObject(value)) return;
    const recordish = RECORD_HINT_KEYS.some((key) => key in value);
    if (recordish) {
      push(value, null, hint);
      return;
    }
    for (const [key, child] of Object.entries(value)) {
      if (asObject(child)) {
        push(
          { ...child, name: child.name ?? child.operation ?? child.map ?? child.scenario ?? key },
          key,
          hint,
        );
      } else {
        push(child, key, hint, true);
      }
    }
  };

  if (Array.isArray(json)) {
    visit(json, kindHint);
    return entries;
  }
  if (!asObject(json)) return entries;

  let visitedSection = false;
  for (const key of SECTION_KEYS) {
    if (!(key in json)) continue;
    visitedSection = true;
    const hint = /scenario/.test(key) ? 'scenario' : /map/.test(key) ? 'map' : kindHint;
    visit(json[key], hint);
  }
  if (!visitedSection) visit(json, kindHint);
  return entries;
}

function discoverVerificationFiles(options) {
  if (options.noVerification) return [];
  const files = [];
  const addFile = (filePath) => {
    if (!fs.existsSync(filePath)) return;
    if (fs.statSync(filePath).isDirectory()) {
      for (const file of fs.readdirSync(filePath).sort()) {
        if (file.toLowerCase().endsWith('.json')) files.push(path.join(filePath, file));
      }
      return;
    }
    files.push(filePath);
  };

  if (options.verification.length > 0) {
    for (const item of options.verification) {
      const resolved = resolveFromRoot(item);
      if (!fs.existsSync(resolved)) {
        console.warn(`[retrace-gallery] warning: verification report not found: ${item}`);
        continue;
      }
      addFile(resolved);
    }
  } else {
    for (const candidate of DEFAULT_VERIFICATION_FILES) {
      const resolved = resolveFromRoot(candidate);
      if (fs.existsSync(resolved)) files.push(resolved);
    }
    const reportsDir = resolveFromRoot('.tmp/retrace-reports');
    if (fs.existsSync(reportsDir) && fs.statSync(reportsDir).isDirectory()) {
      for (const file of fs.readdirSync(reportsDir).sort()) {
        if (!/\.json$/i.test(file)) continue;
        if (!/(exact|verif|diff)/i.test(file)) continue;
        files.push(path.join(reportsDir, file));
      }
    }
  }
  return [...new Set(files)];
}

function loadVerification(files) {
  const entries = [];
  const reports = [];
  for (const file of files) {
    const json = readJson(file);
    if (json == null) continue;
    const parsed = parseVerificationReport(json, file);
    const generatedAt = asObject(json)
      ? firstString(json.generatedAt, json.createdAt, json.timestamp)
      : null;
    const summary = asObject(json) ? asObject(json.summary) : null;
    reports.push({
      file: toRepoRelative(file),
      generatedAt,
      count: parsed.length,
      summary,
    });
    entries.push(...parsed);
  }
  const byAlias = new Map();
  for (const entry of entries) {
    for (const alias of entry.aliases) {
      const key = alias.toLowerCase();
      if (!byAlias.has(key)) byAlias.set(key, []);
      byAlias.get(key).push(entry);
    }
  }
  return { entries, reports, byAlias };
}

function findVerification(lookup, entry) {
  const keys = [entry.name, entry.map, entry.scenario]
    .filter(Boolean)
    .map((value) => String(value).toLowerCase());
  if (entry.scenario) {
    for (const part of entry.scenario.split('__')) {
      if (part) keys.push(part.toLowerCase());
    }
  }
  for (const key of keys) {
    const candidates = lookup.get(key);
    if (!candidates || candidates.length === 0) continue;
    const sameKind = candidates.find((candidate) => candidate.kind === entry.kind);
    return sameKind ?? candidates[0];
  }
  return null;
}

// ─── entry normalization ──────────────────────────────────────────────────

function exactnessFromMetadata(meta) {
  if (!asObject(meta)) return null;
  const sources = [];
  const pushSource = (label, value) => {
    const record = asObject(value);
    if (record && asObject(record.counts) && record.details != null) {
      // record-exact writes `diff: { counts: {...}, details: {...} }`; counts are enough.
      sources.push([`${label}.counts`, record.counts]);
      const statusRecord = {};
      for (const key of [
        'status',
        'result',
        'verdict',
        'exact',
        'exactness',
        'passed',
        'pass',
        'ok',
      ]) {
        if (record[key] != null) statusRecord[key] = record[key];
      }
      if (Object.keys(statusRecord).length > 0) sources.push([`${label}.status`, statusRecord]);
      return;
    }
    sources.push([label, value]);
  };
  for (const key of [
    'exactness',
    'exact',
    'verify',
    'verification',
    'diff',
    'diffs',
    'diffSummary',
  ]) {
    if (meta[key] != null) pushSource(key, meta[key]);
  }
  const result = asObject(meta.result);
  if (result) {
    for (const key of [
      'exactness',
      'exact',
      'verify',
      'verification',
      'diff',
      'diffs',
      'diffSummary',
      'semanticDiffs',
      'rawExtraDiffs',
      'missing',
      'extra',
      'changed',
      'entityDiff',
      'geometryDiff',
      'attributeDiff',
    ]) {
      if (result[key] != null) pushSource(`result.${key}`, result[key]);
    }
    for (const [key, value] of Object.entries(result)) {
      if (!/diff/i.test(key) || value == null) continue;
      if (
        [
          'diff',
          'diffs',
          'diffSummary',
          'semanticDiffs',
          'rawExtraDiffs',
          'jsonDiffs',
          'jsonDiff',
          'entityDiff',
          'geometryDiff',
          'attributeDiff',
        ].includes(key)
      ) {
        continue;
      }
      pushSource(`result.${key}`, value);
    }
  }
  const report = asObject(meta.report);
  if (report) {
    for (const key of DETAIL_KEYS)
      if (report[key] != null) sources.push([`report.${key}`, report[key]]);
  }
  if (sources.length === 0) return null;

  const items = [];
  let status = null;
  for (const [label, value] of sources) {
    const described = describeExactnessValue(value, label);
    items.push(...described.items);
    if (described.status === 'fail') status = 'fail';
    else if (described.status === 'pass' && !status) status = 'pass';
    else if (described.status && !status) status = described.status;
  }
  if (!status && items.length === 0) return null;
  return { status, items: dedupe(items), source: 'metadata', reportPath: null };
}

function resolveExactness(entry, lookup) {
  const fromMeta = exactnessFromMetadata(entry.rawMeta);
  const report = lookup ? findVerification(lookup, entry) : null;
  if (report) {
    const status = report.status ?? fromMeta?.status ?? null;
    const items = report.items.length > 0 ? report.items : (fromMeta?.items ?? []);
    return { status, items, source: 'report', reportPath: report.source };
  }
  return fromMeta;
}

function extractExport(meta) {
  const result = asObject(meta.result);
  const merged = {};
  const candidates = [
    meta.export,
    meta.exported,
    meta.exportInfo,
    meta.exportResult,
    result?.export,
    result?.exported,
    result?.exportInfo,
    result?.exportResult,
  ];
  for (const candidate of candidates) {
    if (candidate == null) continue;
    if (asObject(candidate)) Object.assign(merged, candidate);
    else if (typeof candidate === 'number' && merged.bytes == null) merged.bytes = candidate;
    else if (typeof candidate === 'string' && merged.status == null) merged.status = candidate;
  }
  const bytes = firstNumber(
    merged.bytes,
    merged.size,
    merged.byteSize,
    meta.exportBytes,
    result?.exportBytes,
    result?.exported?.bytes,
    result?.exported?.size,
  );
  const filename = firstString(
    merged.filename,
    merged.file,
    merged.name,
    merged.path,
    meta.exportFilename,
    result?.exported?.filename,
    result?.exported?.file,
    result?.exported?.name,
  );
  const status = firstString(
    merged.status,
    merged.result,
    merged.state,
    merged.verdict,
    merged.outcome,
    meta.exportStatus,
    result?.exportStatus,
    result?.exported?.status,
  );
  const reimportStatus = firstString(
    meta.reimportStatus,
    result?.reimportStatus,
    merged.reimportStatus,
  );
  const lines = firstNumber(
    merged.lines,
    merged.lineCount,
    meta.exportLines,
    result?.exported?.lines,
  );
  if (bytes == null && !filename && !status && !reimportStatus && lines == null) return null;
  return { bytes, filename, status, reimportStatus, lines };
}

function extractScale(meta, kind) {
  const recipe = asObject(meta.recipe) ?? {};
  const counts = asObject(recipe.counts) ?? {};
  const entries = [];
  const push = (label, ...values) => {
    const value = firstNumber(...values);
    if (value != null) entries.push([label, value]);
  };
  if (kind === 'map') {
    push('lane', recipe.lanes, recipe.drawableLanes, counts.lane, counts.lanes);
    push('road', recipe.roads, counts.road, counts.roads);
    push('polygon', recipe.polygons, counts.polygon, counts.polygons);
    push('line', recipe.lines, counts.line, counts.lines);
  } else if (kind === 'scenario') {
    push('障碍物', recipe.obstacles, counts.obstacles);
    push('红绿灯', recipe.trafficLights, counts.trafficLights);
    push('事件', recipe.events, counts.events);
    push('轨迹顶点', recipe.trajectoryVertices, counts.trajectoryVertices);
    push('航点', recipe.waypoints, counts.waypoints);
  }
  if (entries.length === 0 && Object.keys(counts).length > 0) {
    for (const [key, value] of Object.entries(counts).slice(0, 8)) {
      if (typeof value === 'number') entries.push([key, value]);
    }
  }
  // New exact-retrace metadata has no recipe: maps report targetCounts/drawn,
  // scenarios report placed counts under result.counts.
  const result = asObject(meta.result);
  if (entries.length === 0 && result) {
    if (kind === 'map') {
      const targetCounts = asObject(result.targetCounts) ?? asObject(result.counts);
      const drawn = asObject(result.drawn);
      push('lane', targetCounts?.lane, targetCounts?.lanes, drawn?.lanes);
      push('road', targetCounts?.road, targetCounts?.roads);
      push('polygon', targetCounts?.polygon, targetCounts?.polygons, drawn?.polygons);
      push('line', targetCounts?.line, targetCounts?.lines, drawn?.lines);
    } else if (kind === 'scenario') {
      const placed = asObject(result.counts);
      if (placed) {
        push('已放置障碍物', placed.placedObstacles);
        push('已放置红绿灯', placed.placedTrafficLights);
      }
    }
  }
  return entries;
}

function buildEntries({ rawMap, mediaMap, verification, videosDirRel, mediaUrlPrefix }) {
  const names = [...new Set([...rawMap.keys(), ...mediaMap.keys()])].sort((a, b) =>
    a.localeCompare(b),
  );
  const prefix = mediaUrlPrefix.replace(/\/+$/, '');
  const entries = [];

  for (const name of names) {
    const rawInfo = rawMap.get(name) ?? null;
    const mediaInfo = mediaMap.get(name) ?? null;
    const sidecar = mediaInfo?.sidecar ?? null;
    const sourceMeta = asObject(sidecar?.source) ?? {};
    const rawMeta = { ...sourceMeta, ...(rawInfo?.meta ?? {}) };

    const kind = rawMeta.kind ?? sidecar?.kind ?? inferKind(name);
    const recipe = asObject(rawMeta.recipe) ?? {};
    const map =
      kind === 'map'
        ? firstString(rawMeta.map, rawMeta.mapName, sidecar?.map, inferMapName(name))
        : null;
    const scenario =
      kind === 'scenario'
        ? firstString(
            rawMeta.scenario,
            rawMeta.scenarioId,
            recipe.name,
            sidecar?.scenario,
            inferScenarioName(name),
          )
        : null;
    const scenarioSet = scenario?.includes('__')
      ? scenario.split('__')[0]
      : firstString(rawMeta.set, rawMeta.setId, rawMeta.scenarioSet);
    const recipeMap = firstString(
      rawMeta.mapName,
      recipe.map,
      recipe.mapName,
      sidecar?.mapRef,
      rawMeta.mapRef,
    );
    const format = firstString(rawMeta.format, recipe.format, sidecar?.format);
    const title = firstString(rawMeta.title, rawMeta.description);
    const status = firstString(rawMeta.status, sourceMeta.status);
    const error = firstString(rawMeta.error, sourceMeta.error);
    const webpExists = Boolean(mediaInfo?.webpExists);
    const mediaBytes = sidecar?.bytes ?? (webpExists ? fs.statSync(mediaInfo.webpPath).size : null);
    const rawDuration =
      firstNumber(sidecar?.rawDuration) ??
      (() => {
        const durationMs = firstNumber(
          rawMeta.durationMs,
          rawMeta.video?.durationMs,
          rawMeta.recording?.durationMs,
        );
        return durationMs != null ? durationMs / 1000 : null;
      })();
    const duration = firstNumber(sidecar?.duration);
    const rawPath =
      firstString(sidecar?.rawPath) ??
      (rawInfo?.webmPath
        ? toRepoRelative(rawInfo.webmPath)
        : `${videosDirRel}/${rawInfo?.dirName ?? name}/${name}.webm`);

    const entry = {
      name,
      kind,
      map,
      scenario,
      scenarioSet,
      recipeMap,
      format,
      title,
      status,
      error,
      webpExists,
      mediaUrl: prefix ? `${prefix}/${name}.webp` : `${name}.webp`,
      mediaBytes,
      width: firstNumber(sidecar?.width),
      height: firstNumber(sidecar?.height),
      fps: firstNumber(sidecar?.fps, sidecar?.playFps),
      frames: firstNumber(sidecar?.frames),
      duration,
      rawDuration,
      timeLapse:
        sidecar?.timeLapse === true ||
        (rawDuration != null && duration != null && duration < rawDuration - 0.5),
      rawPath,
      rawMeta,
      exportInfo: extractExport(rawMeta),
      scale: extractScale(rawMeta, kind),
    };
    entry.exactness = resolveExactness(entry, verification?.byAlias ?? null);
    entries.push(entry);
  }

  return entries;
}

// ─── markdown rendering ───────────────────────────────────────────────────

function dedupe(items) {
  return [...new Set(items)];
}

function truncate(value, max = 120) {
  const text = String(value).replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(0, max - 1))}…`;
}

function inlineCode(value) {
  const text = String(value);
  if (text.includes('`')) {
    const ticks = text.includes('``') ? '```' : '``';
    return `${ticks} ${text} ${ticks}`;
  }
  return `\`${text}\``;
}

function formatBytesHuman(bytes) {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes)) return '—';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${Math.round(bytes)} B`;
}

function formatBytes(bytes) {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes)) return '—';
  const exact = `${Math.round(bytes).toLocaleString('en-US')} B`;
  if (bytes >= 1024) return `${exact}（${formatBytesHuman(bytes)}）`;
  return exact;
}

function formatDuration(seconds) {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds)) return '—';
  if (seconds >= 3600) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds - hours * 3600) / 60);
    return `${hours}h${minutes}m`;
  }
  if (seconds >= 60) {
    const minutes = Math.floor(seconds / 60);
    const rest = seconds - minutes * 60;
    return `${minutes}m${rest.toFixed(1)}s`;
  }
  return `${seconds.toFixed(1)}s`;
}

function formatCount(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value.toLocaleString('en-US') : '—';
}

function altText(label) {
  const cleaned = String(label)
    .replace(/[_*`[\]()\\!]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || '操作录屏';
}

function markdownImage(entry) {
  const label = entry.kind === 'map' ? (entry.map ?? entry.name) : (entry.scenario ?? entry.name);
  return `![${altText(`${label} 操作录屏`)}](${entry.mediaUrl})`;
}

function describeExactnessLine(entry) {
  if (!entry.exactness) return '精确性：未验证（未提供元数据 diff 或验证报告）';
  const { status, items } = entry.exactness;
  const statusText = status ?? '未知';
  const details = items.length > 0 ? `；${truncate(items.join(' · '), 180)}` : '';
  return `精确性：${statusText}${details}`;
}

function renderEntry(entry, headingLevel) {
  const hashes = '#'.repeat(headingLevel);
  const lines = [];
  lines.push(`${hashes} ${inlineCode(entry.name)}`, '');

  if (entry.webpExists) {
    lines.push(markdownImage(entry), '');
  }

  const parts = [inlineCode(entry.name)];
  if (entry.kind === 'map') {
    parts.push(`地图：${inlineCode(entry.map ?? entry.name)}`);
  } else if (entry.kind === 'scenario') {
    parts.push(`场景：${inlineCode(entry.scenario ?? entry.name)}`);
    if (entry.scenarioSet) parts.push(`场景集：${inlineCode(entry.scenarioSet)}`);
    if (entry.format) parts.push(`格式：${inlineCode(entry.format)}`);
  }
  if (entry.status) parts.push(`状态：${entry.status}`);
  lines.push(`- 操作：${parts.join(' · ')}`);

  if (entry.kind === 'scenario' && entry.recipeMap) {
    lines.push(`- 引用地图：${inlineCode(entry.recipeMap)}`);
  }
  if (entry.scale.length > 0) {
    const scaleLabel = entry.kind === 'map' ? '配方规模' : '规模';
    lines.push(
      `- ${scaleLabel}：${entry.scale.map(([label, value]) => `${label} ${formatCount(value)}`).join(' · ')}`,
    );
  }

  if (entry.duration != null || entry.rawDuration != null) {
    const raw = formatDuration(entry.rawDuration);
    const short = formatDuration(entry.duration);
    const meta = [];
    if (entry.fps != null) meta.push(`${entry.fps} fps`);
    if (entry.width != null && entry.height != null) meta.push(`${entry.width}×${entry.height}`);
    if (entry.timeLapse) meta.push('time-lapse');
    const suffix = meta.length > 0 ? `（${meta.join('，')}）` : '';
    lines.push(`- 时长：原始 ${raw} → 缩略 ${short}${suffix}`);
  }

  if (entry.webpExists) {
    const mediaBits = [];
    if (entry.width != null && entry.height != null)
      mediaBits.push(`${entry.width}×${entry.height}`);
    if (entry.mediaBytes != null) mediaBits.push(formatBytesHuman(entry.mediaBytes));
    lines.push(
      `- 缩略图：${inlineCode(entry.mediaUrl)}${mediaBits.length > 0 ? `（${mediaBits.join('，')}）` : ''}`,
    );
  } else {
    lines.push('- 缩略图：未生成（先运行 `pnpm media:retrace`）');
  }

  const exportInfo = entry.exportInfo;
  if (exportInfo) {
    const exportBits = [];
    if (exportInfo.filename) exportBits.push(inlineCode(exportInfo.filename));
    if (exportInfo.bytes != null) exportBits.push(formatBytes(exportInfo.bytes));
    if (exportInfo.status) exportBits.push(`状态 ${exportInfo.status}`);
    if (exportInfo.lines != null) exportBits.push(`${formatCount(exportInfo.lines)} 行`);
    if (exportBits.length > 0) lines.push(`- 导出：${exportBits.join(' · ')}`);
    if (exportInfo.reimportStatus) lines.push(`- 回读：${inlineCode(exportInfo.reimportStatus)}`);
  }

  lines.push(`- ${describeExactnessLine(entry)}`);

  if (entry.error) {
    lines.push(`- 错误：${inlineCode(truncate(entry.error, 200))}`);
  }
  lines.push(`- 原始视频：本地 ${inlineCode(entry.rawPath)}（不入 git）`);
  lines.push('');
  return lines;
}

function tallyExactness(entries) {
  const stats = { pass: 0, fail: 0, unknown: 0, total: entries.length };
  for (const entry of entries) {
    const status = entry.exactness?.status ?? null;
    if (status === 'pass') stats.pass += 1;
    else if (status === 'fail') stats.fail += 1;
    else stats.unknown += 1;
  }
  return stats;
}

function renderGallery({ entries, verification, videosDirRel, mediaDirRel, mediaUrlPrefix }) {
  const maps = entries.filter((entry) => entry.kind === 'map');
  const scenarios = entries.filter((entry) => entry.kind === 'scenario');
  const others = entries.filter((entry) => entry.kind !== 'map' && entry.kind !== 'scenario');

  maps.sort((a, b) => (a.map ?? a.name).localeCompare(b.map ?? b.name));
  scenarios.sort((a, b) => {
    const setCompare = (a.scenarioSet ?? '').localeCompare(b.scenarioSet ?? '');
    return setCompare !== 0
      ? setCompare
      : (a.scenario ?? a.name).localeCompare(b.scenario ?? b.name);
  });
  others.sort((a, b) => a.name.localeCompare(b.name));

  const converted = entries.filter((entry) => entry.webpExists);
  const mediaBytes = converted.reduce((sum, entry) => sum + (entry.mediaBytes ?? 0), 0);
  const rawSeconds = entries.reduce((sum, entry) => sum + (entry.rawDuration ?? 0), 0);
  const shortSeconds = entries.reduce((sum, entry) => sum + (entry.duration ?? 0), 0);
  const mapExact = tallyExactness(maps);
  const scenarioExact = tallyExactness(scenarios);
  const otherExact = tallyExactness(others);

  const lines = [];
  lines.push('---');
  lines.push('title: 操作录屏画廊（全部脚本）');
  lines.push(
    'description: 全部地图与场景复刻操作的真实 UI 录屏缩略图（动画 WebP）画廊，含原始/缩略时长、导出结果与精确性验证状态。',
  );
  lines.push('---', '');
  lines.push('<!-- 本页由 scripts/build-retrace-gallery.mjs 自动生成，请勿手动编辑。 -->', '');
  lines.push('# 操作录屏画廊（全部脚本）', '');
  lines.push(
    `这里汇总全部操作的真实 UI 录屏缩略图（动画 WebP）：每张地图（\`map-<mapName>\`）与每个场景配方（\`scenario-<recipeName>\`）各一条。原始 WebM 只保留在本机 ${inlineCode(`${videosDirRel}/<op>/<op>.webm`)}（不入 git）；文档站点只引用转换后的 ${inlineCode(`${mediaDirRel}/<op>.webp`)}。录制、转换与校验流程见 [操作录屏（每个操作一段视频）](/guide/operation-videos)。`,
    '',
  );

  lines.push('## 概览', '');
  const kindBits = [`地图 ${maps.length}`, `场景 ${scenarios.length}`];
  if (others.length > 0) kindBits.push(`其他 ${others.length}`);
  lines.push(`- 操作总数：${entries.length}（${kindBits.join(' · ')}）`);
  lines.push(`- 缩略图：${converted.length} / ${entries.length} 已生成`);
  if (converted.length > 0) lines.push(`- 缩略图合计：${formatBytes(mediaBytes)}`);
  lines.push(
    `- 时长：原始合计 ${formatDuration(rawSeconds)} → 缩略合计 ${formatDuration(shortSeconds)}`,
  );
  lines.push(
    `- 精确性验证：地图 ${mapExact.pass + mapExact.fail} / ${mapExact.total} 已验证（pass ${mapExact.pass} · fail ${mapExact.fail} · 未验证 ${mapExact.unknown}）；场景 ${scenarioExact.pass + scenarioExact.fail} / ${scenarioExact.total} 已验证（pass ${scenarioExact.pass} · fail ${scenarioExact.fail} · 未验证 ${scenarioExact.unknown}）`,
  );
  if (others.length > 0) {
    lines.push(
      `- 其他操作精确性：${otherExact.pass + otherExact.fail} / ${otherExact.total} 已验证（pass ${otherExact.pass} · fail ${otherExact.fail} · 未验证 ${otherExact.unknown}）`,
    );
  }
  if (verification.reports.length > 0) {
    lines.push(
      `- 验证报告：${verification.reports.map((report) => inlineCode(report.file)).join('、')}`,
    );
  } else {
    lines.push(
      '- 验证报告：未提供独立验证报告（读取原始元数据中的 diff 字段；可用 `--verification` 注入）',
    );
  }
  lines.push(`- 原始录屏目录：${inlineCode(videosDirRel)}（仅本机保留，不入 git）`);
  lines.push(
    `- 缩略图目录：${inlineCode(mediaDirRel)}（提交到仓库，供本站静态引用 ${inlineCode(mediaUrlPrefix ? `${mediaUrlPrefix}/` : mediaDirRel)}）`,
  );
  lines.push('');

  lines.push('## 精确性验证', '');
  lines.push(
    '精确性取自原始元数据的 diff 字段（如 `semanticDiffs` / `rawExtraDiffs` / `exactness`），以及可选的验证报告（默认自动发现 `.tmp/retrace-reports/*-exactness.json`，或用 `--verification` 指定）。未验证表示既没有 diff 字段也没有对应验证记录。',
    '',
  );
  lines.push(
    `- 地图：pass ${mapExact.pass} · fail ${mapExact.fail} · 未验证 ${mapExact.unknown}（共 ${mapExact.total}）`,
  );
  lines.push(
    `- 场景：pass ${scenarioExact.pass} · fail ${scenarioExact.fail} · 未验证 ${scenarioExact.unknown}（共 ${scenarioExact.total}）`,
  );
  if (others.length > 0) {
    lines.push(
      `- 其他：pass ${otherExact.pass} · fail ${otherExact.fail} · 未验证 ${otherExact.unknown}（共 ${otherExact.total}）`,
    );
  }
  for (const report of verification.reports) {
    const bits = [inlineCode(report.file)];
    if (report.generatedAt) bits.push(`生成于 ${inlineCode(report.generatedAt)}`);
    bits.push(`${report.count} 条记录`);
    lines.push(`- 报告：${bits.join(' · ')}`);
  }
  const failures = entries.filter((entry) => entry.exactness?.status === 'fail');
  if (failures.length > 0) {
    lines.push('- 失败项：');
    for (const entry of failures) {
      const details = entry.exactness?.items?.length
        ? `（${truncate(entry.exactness.items.join(' · '), 140)}）`
        : '';
      lines.push(`  - ${inlineCode(entry.name)}${details}`);
    }
  }
  lines.push('');

  if (entries.length === 0) {
    lines.push('## 暂无录屏数据', '');
    lines.push(
      `未在 ${inlineCode(videosDirRel)} 或 ${inlineCode(mediaDirRel)} 找到任何操作录屏/缩略图。完成录制后依次运行：`,
      '',
    );
    lines.push('```bash', 'pnpm media:retrace', 'pnpm gallery:retrace', '```', '');
  }

  if (maps.length > 0) {
    lines.push(`## 地图（${maps.length}）`, '');
    for (const entry of maps) lines.push(...renderEntry(entry, 3));
  }

  if (scenarios.length > 0) {
    lines.push(`## 场景（${scenarios.length}）`, '');
    const bySet = new Map();
    for (const entry of scenarios) {
      const setId = entry.scenarioSet ?? '未分组';
      if (!bySet.has(setId)) bySet.set(setId, []);
      bySet.get(setId).push(entry);
    }
    for (const [setId, setEntries] of bySet) {
      lines.push(`### 场景集 ${inlineCode(setId)}（${setEntries.length}）`, '');
      for (const entry of setEntries) lines.push(...renderEntry(entry, 4));
    }
  }

  if (others.length > 0) {
    lines.push(`## 其他操作（${others.length}）`, '');
    for (const entry of others) lines.push(...renderEntry(entry, 3));
  }

  lines.push('## 重新生成', '');
  lines.push('```bash');
  lines.push('# 1. 把原始 WebM 转成动画 WebP（需要带 libwebp_anim 的 ffmpeg，或 img2webp 回退）');
  lines.push('pnpm media:retrace');
  lines.push('');
  lines.push('# 2. 读取原始元数据、sidecar 与可选验证报告，重写本页');
  lines.push('pnpm gallery:retrace');
  lines.push('```', '');
  lines.push(
    `- 转换脚本（\`scripts/convert-retrace-media.mjs\`）支持断点续跑：默认跳过已转换且比源 WebM 新的输出，\`--force\` 强制重转，\`--only <op>\` 只转指定操作；输出 \`${mediaDirRel}/<op>.webp\` 与同名 \`.json\` sidecar。`,
  );
  lines.push(
    '- 原始 WebM 与原始元数据都留在 `.tmp/`（已 gitignore），不要提交；提交到仓库的只有 `docs/public/retrace-media/*.webp`、同名 sidecar 与本页 Markdown。',
  );
  lines.push('');
  return `${lines.join('\n').replace(/\n{3,}/g, '\n\n')}`;
}

async function main() {
  let options;
  try {
    options = parseArgv(process.argv.slice(2));
  } catch (error) {
    console.error(`[retrace-gallery] ${error.message}\n${usage()}`);
    process.exitCode = 2;
    return;
  }
  if (options.help) {
    console.log(usage());
    return;
  }

  const videosDir = resolveFromRoot(options.videosDir);
  const mediaDir = resolveFromRoot(options.mediaDir);
  const outFile = resolveFromRoot(options.out);
  const videosDirRel = toRepoRelative(videosDir);
  const mediaDirRel = toRepoRelative(mediaDir);

  const rawMap = collectRawMetadata(videosDir);
  const mediaMap = collectMedia(mediaDir);
  const verificationFiles = discoverVerificationFiles(options);
  const verification = loadVerification(verificationFiles);
  const entries = buildEntries({
    rawMap,
    mediaMap,
    verification,
    videosDirRel,
    mediaUrlPrefix: options.mediaUrlPrefix,
  });

  const markdown = renderGallery({
    entries,
    verification,
    videosDirRel,
    mediaDirRel,
    mediaUrlPrefix: options.mediaUrlPrefix,
  });
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, markdown);

  const converted = entries.filter((entry) => entry.webpExists).length;
  const warnings = [];
  if (!fs.existsSync(videosDir)) warnings.push(`raw dir missing: ${videosDirRel}`);
  if (!fs.existsSync(mediaDir)) warnings.push(`media dir missing: ${mediaDirRel}`);
  if (entries.length > converted)
    warnings.push(`${entries.length - converted} operation(s) without WebP`);
  console.log(
    `[retrace-gallery] wrote ${toRepoRelative(outFile)}: operations=${entries.length} ` +
      `(maps=${entries.filter((entry) => entry.kind === 'map').length}, ` +
      `scenarios=${entries.filter((entry) => entry.kind === 'scenario').length}, ` +
      `other=${entries.filter((entry) => entry.kind !== 'map' && entry.kind !== 'scenario').length}), ` +
      `webp=${converted}/${entries.length}, verificationReports=${verification.reports.length}` +
      (warnings.length > 0 ? ` [${warnings.join('; ')}]` : ''),
  );
}

await main();
