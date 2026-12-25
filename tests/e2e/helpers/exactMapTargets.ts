import fs from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';

const FIXTURE_MAP_DIR = path.resolve(import.meta.dirname, '../fixtures/draw-recipes/maps');

/** Metadata for one map fixture under `tests/e2e/fixtures/draw-recipes/maps`. */
export interface FixtureMapMeta {
  name: string;
  sourceFile: string;
  format: 'bin' | 'txt';
  projection: string;
  counts: Record<string, number>;
}

/** Top-level proto block counts parsed from an exported Apollo text map. */
export interface TargetTopLevelBlocks {
  /** Counts keyed by raw protobuf field name (`lane`, `stop_sign`, `editor_meta`, ...). */
  raw: Record<string, number>;
  /** Entity counts keyed by the app's entity type names (`lane`, `stopSign`, `area`, ...). */
  counts: Record<string, number>;
  hasHeader: boolean;
  hasEditorMeta: boolean;
}

export interface WrittenTargetFile {
  bytes: number;
  blobSize: number;
  blocks: TargetTopLevelBlocks;
}

export interface TargetBuildReport {
  map: string;
  sourceFile: string;
  originalCounts: Record<string, number>;
  targetCounts: Record<string, number>;
  targetTopLevelBlocks: TargetTopLevelBlocks;
  pointsBefore: number | null;
  pointsAfter: number | null;
  updatedEntities: number | null;
  resultText: string;
  toolboxPointsBefore: number | null;
  toolboxPointsAfter: number | null;
  exportFilename: string;
  bytes: number;
  timings: {
    importMs: number;
    simplifyMs: number;
    exportMs: number;
    totalMs: number;
  };
}

const TOP_LEVEL_FIELD_TO_ENTITY: Record<string, string> = {
  crosswalk: 'crosswalk',
  junction: 'junction',
  lane: 'lane',
  stop_sign: 'stopSign',
  signal: 'signal',
  yield: 'yieldSign',
  overlap: 'overlap',
  clear_area: 'clearArea',
  speed_bump: 'speedBump',
  road: 'road',
  parking_space: 'parkingSpace',
  pnc_junction: 'pncJunction',
  rsu: 'rsu',
  ad_area: 'area',
  barrier_gate: 'barrierGate',
};

function summarizeTopLevel(raw: Record<string, number>): TargetTopLevelBlocks {
  const counts: Record<string, number> = {};
  for (const [field, count] of Object.entries(raw)) {
    const entity = TOP_LEVEL_FIELD_TO_ENTITY[field];
    if (entity && count > 0) counts[entity] = count;
  }
  return {
    raw: { ...raw },
    counts,
    hasHeader: (raw.header ?? 0) > 0,
    hasEditorMeta: (raw.editor_meta ?? 0) > 0,
  };
}

/** Load every committed map fixture (skips `manifest.json`), sorted by name. */
export function loadFixtureMapMetas(): FixtureMapMeta[] {
  return fs
    .readdirSync(FIXTURE_MAP_DIR)
    .filter((file) => file.endsWith('.json') && file !== 'manifest.json')
    .sort((a, b) => a.localeCompare(b))
    .map((file) => {
      const parsed = JSON.parse(
        fs.readFileSync(path.join(FIXTURE_MAP_DIR, file), 'utf8'),
      ) as FixtureMapMeta;
      if (parsed.name !== file.replace(/\.json$/, '')) {
        throw new Error(`Fixture ${file} has mismatched name "${parsed.name}"`);
      }
      return parsed;
    });
}

/**
 * Select maps from `BUILD_RETRACE_TARGET_MAP` (comma list) or
 * `BUILD_RETRACE_TARGET_ALL=1`; nothing selected means no tests.
 */
export function selectTargetMapMetas(env: NodeJS.ProcessEnv = process.env): FixtureMapMeta[] {
  const all = loadFixtureMapMetas();
  if (env.BUILD_RETRACE_TARGET_ALL === '1') return all;
  const names = (env.BUILD_RETRACE_TARGET_MAP ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);
  if (names.length === 0) return [];
  const selected: FixtureMapMeta[] = [];
  const seen = new Set<string>();
  for (const name of names) {
    if (seen.has(name)) continue;
    seen.add(name);
    const found = all.find((meta) => meta.name === name);
    if (!found) {
      throw new Error(
        `Unknown BUILD_RETRACE_TARGET_MAP entry "${name}". Available: ${all.map((meta) => meta.name).join(', ')}`,
      );
    }
    selected.push(found);
  }
  return selected;
}

declare global {
  interface Window {
    __retraceDownloadBlob?: Blob;
  }
}

/**
 * Stream a mocked download blob into a file on disk, chunked as base64 so large
 * exports (potentially >100 MB of text proto) never cross the CDP boundary in a
 * single evaluation. Also counts top-level `field {` blocks while decoding.
 */
export async function readBlobTextToFile(
  page: Page,
  href: string,
  destPath: string,
): Promise<WrittenTargetFile> {
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  const size = await page.evaluate((downloadHref) => {
    const registered = window.__amsE2E.blobByUrl?.get(downloadHref);
    if (!registered) return -1;
    // Keep a reference so the mock's delayed URL cleanup cannot race a long read.
    window.__retraceDownloadBlob = registered;
    return registered.size;
  }, href);
  if (size < 0) throw new Error(`Download blob for ${href} is not registered`);

  const CHUNK_BYTES = 4 * 1024 * 1024;
  const fd = fs.openSync(destPath, 'w');
  try {
    const decoder = new TextDecoder('utf-8');
    const rawCounts: Record<string, number> = {};
    let carry = '';
    let bytesWritten = 0;

    const scan = (text: string): void => {
      if (text.length === 0) return;
      const lines = (carry + text).split('\n');
      carry = lines.pop() ?? '';
      for (const rawLine of lines) {
        const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine;
        const match = /^([a-z_]+) \{$/.exec(line);
        if (match) rawCounts[match[1]!] = (rawCounts[match[1]!] ?? 0) + 1;
      }
    };

    for (let offset = 0; offset < size; offset += CHUNK_BYTES) {
      const length = Math.min(CHUNK_BYTES, size - offset);
      const base64 = await page.evaluate(
        async ({ downloadHref, start, span }) => {
          const blob = window.__retraceDownloadBlob ?? window.__amsE2E.blobByUrl?.get(downloadHref);
          if (!blob) throw new Error(`Download blob for ${downloadHref} is no longer available`);
          window.__retraceDownloadBlob = blob;
          const bytes = new Uint8Array(await blob.slice(start, start + span).arrayBuffer());
          // Build a binary string in bounded chunks so the spread never exceeds
          // V8's argument limit, then hand it to btoa for base64 transfer.
          let binary = '';
          const STEP = 0x8000;
          for (let i = 0; i < bytes.length; i += STEP) {
            binary += String.fromCharCode(...bytes.subarray(i, i + STEP));
          }
          return btoa(binary);
        },
        { downloadHref: href, start: offset, span: length },
      );
      const buffer = Buffer.from(base64, 'base64');
      let written = 0;
      while (written < buffer.length) {
        written += fs.writeSync(fd, buffer, written, buffer.length - written);
      }
      bytesWritten += buffer.length;
      scan(decoder.decode(buffer, { stream: true }));
    }

    scan(decoder.decode());
    if (carry.length > 0) {
      const line = carry.endsWith('\r') ? carry.slice(0, -1) : carry;
      const match = /^([a-z_]+) \{$/.exec(line);
      if (match) rawCounts[match[1]!] = (rawCounts[match[1]!] ?? 0) + 1;
    }

    return { bytes: bytesWritten, blobSize: size, blocks: summarizeTopLevel(rawCounts) };
  } finally {
    fs.closeSync(fd);
    await page.evaluate(() => {
      delete window.__retraceDownloadBlob;
    });
  }
}

/** Parse a comma-formatted integer from Toolbox result text (`12,345` -> 12345). */
export function parseFormattedInt(value: string | undefined): number | null {
  if (!value) return null;
  const parsed = Number(value.replace(/,/g, ''));
  return Number.isFinite(parsed) ? parsed : null;
}
