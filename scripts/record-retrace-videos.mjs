#!/usr/bin/env node
/**
 * Record per-operation WebM videos of the retrace flows (real UI operations via Playwright).
 *
 * Outputs (default):
 *   .tmp/retrace-videos/<name>/<name>.webm    one video per map / scenario / short clip
 *   .tmp/retrace-videos/<name>/<name>.json    per-operation metadata
 *   .tmp/retrace-videos/manifest.json         aggregate manifest (all videos under the root)
 *
 * Usage (from the repo root):
 *   node scripts/record-retrace-videos.mjs --list
 *   node scripts/record-retrace-videos.mjs --names map-demo,clip-draw-lane --port 4401
 *   node scripts/record-retrace-videos.mjs --names scenario-66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221
 *   node scripts/record-retrace-videos.mjs --all --out .tmp/retrace-videos-all
 *
 * Options:
 *   --names <a,b|a b>   operation names, recipe names, or groups (maps/scenarios/clips/all).
 *                       Default: representative set (demo + Straight/Parking/Curve/Junction maps,
 *                       classic/simple/complex scenarios, and the five short clips).
 *   --all               full mode: every map recipe + every scenario recipe + clips (long!)
 *   --no-clips          exclude the short operation clips from default / --all selection
 *   --port <n>          preview port used when no base URL is given (default 4173)
 *   --base-url <url>    use an already-running server (default env PLAYWRIGHT_BASE_URL or
 *                       http://127.0.0.1:<port>; a preview is started automatically on <port>
 *                       when nothing is listening and dist/ exists)
 *   --out <dir>         output root (default .tmp/retrace-videos; relative to repo root)
 *   --build             run `pnpm build:web` before starting an auto-started preview
 *   --reporter <name>   Playwright reporter (default line)
 *   --list              print the operation names and exit
 *
 * Every Playwright run uses its own --output directory under
 * .tmp/playwright-video-results/<runId>/ so concurrent runs never clobber each other; the
 * directory is removed on success. Pass a distinct --out to keep parallel video roots apart.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const DEFAULT_OUT = '.tmp/retrace-videos';
const SPEC_PATH = 'tests/e2e/record-operations.spec.ts';

const CLASSIC_SCENARIO = '665f4cd8d151dbe34bb51fc9__643e932deebb29325678d3ca';
const SIMPLE_OPENSCENARIO = '66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221';
const COMPLEX_OPENSCENARIO = '66c44a177f5c5f42a774527a__66bf11487e05ad0018901885';

const ALL_MAP_NAMES = [
  'demo',
  'Straight_Road_V1.0',
  'ParkingLot_V1.0',
  'Curve_Road_V1.0',
  'Junction_V1.0',
  'borregas_ave',
  'xh_2025_gs_contest',
  'apollo_virtual_map',
  'xh_2024_contest',
  'xh_2025_contest',
  'Xh_2026_contest',
  'san_mateo',
  'sunnyvale_loop',
  'sunnyvale_big_loop',
  'sunnyvale_with_two_offices',
  'sunnyvale',
];

const REPRESENTATIVE_MAP_NAMES = [
  'demo',
  'Straight_Road_V1.0',
  'ParkingLot_V1.0',
  'Curve_Road_V1.0',
  'Junction_V1.0',
];

const REPRESENTATIVE_SCENARIO_NAMES = [CLASSIC_SCENARIO, SIMPLE_OPENSCENARIO, COMPLEX_OPENSCENARIO];

const CLIP_NAMES = [
  'clip-draw-lane',
  'clip-draw-polygon',
  'clip-place-obstacle',
  'clip-edit-event',
  'clip-export-reimport',
];

function usage() {
  return [
    'Usage: node scripts/record-retrace-videos.mjs [options]',
    '',
    '  --names <a,b>      operation names, recipe names, or groups (maps/scenarios/clips/all)',
    '  --all              full mode: all maps + all scenarios + clips (long)',
    '  --no-clips         exclude short operation clips',
    '  --port <n>         preview port (default 4173; auto-starts vite preview if needed)',
    '  --base-url <url>   reuse an existing server (also reads PLAYWRIGHT_BASE_URL)',
    '  --out <dir>        output root (default .tmp/retrace-videos)',
    '  --build            run `pnpm build:web` before auto-starting preview',
    '  --reporter <name>  Playwright reporter (default line)',
    '  --list             print available operation names and exit',
  ].join('\n');
}

function parsePort(raw) {
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid port: ${raw}`);
  }
  return port;
}

function parseArgv(argv) {
  const options = {
    names: [],
    all: false,
    list: false,
    help: false,
    clips: true,
    build: false,
    port: 4173,
    baseUrl: null,
    out: null,
    reporter: 'line',
  };
  const takeValue = (index, flag) => {
    const value = argv[index + 1];
    if (!value || value.startsWith('--')) throw new Error(`${flag} requires a value`);
    return value;
  };
  const addNames = (value) => {
    options.names.push(
      ...value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    );
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--all') {
      options.all = true;
    } else if (arg === '--list') {
      options.list = true;
    } else if (arg === '--no-clips') {
      options.clips = false;
    } else if (arg === '--build') {
      options.build = true;
    } else if (arg === '--names') {
      addNames(takeValue(index, arg));
      index += 1;
    } else if (arg.startsWith('--names=')) {
      addNames(arg.slice('--names='.length));
    } else if (arg === '--port') {
      options.port = parsePort(takeValue(index, arg));
      index += 1;
    } else if (arg.startsWith('--port=')) {
      options.port = parsePort(arg.slice('--port='.length));
    } else if (arg === '--base-url') {
      options.baseUrl = takeValue(index, arg);
      index += 1;
    } else if (arg.startsWith('--base-url=')) {
      options.baseUrl = arg.slice('--base-url='.length);
    } else if (arg === '--out') {
      options.out = takeValue(index, arg);
      index += 1;
    } else if (arg.startsWith('--out=')) {
      options.out = arg.slice('--out='.length);
    } else if (arg === '--reporter') {
      options.reporter = takeValue(index, arg);
      index += 1;
    } else if (arg.startsWith('--reporter=')) {
      options.reporter = arg.slice('--reporter='.length);
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}\n\n${usage()}`);
    } else {
      addNames(arg);
    }
  }
  return options;
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function loadScenarioNames() {
  const candidates = [
    path.join(REPO_ROOT, 'tests/e2e/fixtures/draw-recipes/scenarios/manifest.json'),
    path.join(REPO_ROOT, '.tmp/draw-recipes/scenarios/manifest.json'),
  ];
  const manifestPath = candidates.find((candidate) => fs.existsSync(candidate));
  if (manifestPath) {
    const entries = readJson(manifestPath);
    if (Array.isArray(entries)) {
      return entries.map((entry) => entry?.name).filter((name) => typeof name === 'string');
    }
  }
  const dir = path.join(REPO_ROOT, 'tests/e2e/fixtures/draw-recipes/scenarios');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith('.json') && file !== 'manifest.json')
    .map((file) => file.slice(0, -'.json'.length))
    .sort();
}

function scenarioGroupNames() {
  const fromManifest = loadScenarioNames();
  const known = new Set([...REPRESENTATIVE_SCENARIO_NAMES, ...fromManifest]);
  return [...known].filter((name) => fromManifest.length === 0 || fromManifest.includes(name));
}

function printList() {
  const scenarios = scenarioGroupNames();
  console.log('Representative default:');
  for (const map of REPRESENTATIVE_MAP_NAMES) console.log(`  map-${map}`);
  for (const scenario of REPRESENTATIVE_SCENARIO_NAMES) console.log(`  scenario-${scenario}`);
  for (const clip of CLIP_NAMES) console.log(`  ${clip}`);
  console.log(`\nAll maps (${ALL_MAP_NAMES.length}):`);
  for (const map of ALL_MAP_NAMES) console.log(`  map-${map}`);
  console.log(`\nAll scenarios (${scenarios.length}):`);
  for (const scenario of scenarios) console.log(`  scenario-${scenario}`);
  console.log(`\nClips (${CLIP_NAMES.length}):`);
  for (const clip of CLIP_NAMES) console.log(`  ${clip}`);
  console.log(`\nGroups: maps, scenarios, clips, all`);
  console.log('Recipe names (e.g. "demo", "<scenario recipe id>") are accepted as aliases.');
}

function validateNames(names) {
  if (names.length === 0) return;
  const scenarioNames = new Set(loadScenarioNames());
  const scenarioGroup = new Set(scenarioGroupNames());
  const known = new Set([
    'all',
    'maps',
    'scenarios',
    'clips',
    ...CLIP_NAMES,
    ...ALL_MAP_NAMES,
    ...ALL_MAP_NAMES.map((name) => `map-${name}`),
    ...REPRESENTATIVE_SCENARIO_NAMES,
    ...REPRESENTATIVE_SCENARIO_NAMES.map((name) => `scenario-${name}`),
    ...[...scenarioNames].map((name) => `scenario-${name}`),
    ...scenarioGroup,
  ]);
  const unknown = names.filter((name) => !known.has(name));
  if (unknown.length > 0) {
    throw new Error(
      `Unknown operation name(s): ${unknown.join(', ')}. Run --list to see valid names.`,
    );
  }
}

async function runCommand(command, args, cwd) {
  await new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, stdio: 'inherit', env: process.env });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} ${args.join(' ')} exited with code ${code}`));
    });
  });
}

async function probe(url, timeoutMs = 1500) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    return response.status < 500;
  } catch {
    return false;
  }
}

async function waitForServer(url, child, timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  let exited = false;
  let exitCode = null;
  child?.on('exit', (code) => {
    exited = true;
    exitCode = code;
  });
  while (Date.now() < deadline) {
    if (await probe(url)) return;
    if (exited || child?.exitCode !== null) {
      throw new Error(
        `vite preview exited early (code ${exitCode ?? child?.exitCode}) while serving ${url}`,
      );
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for preview server at ${url}`);
}

async function ensureServer(options) {
  const explicitBaseUrl = options.baseUrl ?? process.env.PLAYWRIGHT_BASE_URL?.trim() ?? null;
  if (explicitBaseUrl) {
    const baseUrl = explicitBaseUrl.replace(/\/+$/, '');
    if (!(await probe(baseUrl))) {
      throw new Error(
        `Server at ${baseUrl} is not reachable. Start a preview first or drop --base-url.`,
      );
    }
    return { baseUrl, stop: () => {} };
  }

  const baseUrl = `http://127.0.0.1:${options.port}`;
  if (await probe(baseUrl)) {
    console.log(`[record-videos] reusing preview server at ${baseUrl}`);
    return { baseUrl, stop: () => {} };
  }

  if (options.build) {
    console.log('[record-videos] pnpm build:web');
    await runCommand('pnpm', ['build:web'], REPO_ROOT);
  }
  const distIndex = path.join(REPO_ROOT, 'dist', 'index.html');
  if (!fs.existsSync(distIndex)) {
    throw new Error(
      `No preview server at ${baseUrl} and dist/index.html is missing. ` +
        'Run `pnpm build:web` (or pass --build) first.',
    );
  }

  const viteBin = path.join(REPO_ROOT, 'node_modules', '.bin', 'vite');
  const command = fs.existsSync(viteBin) ? viteBin : 'pnpm';
  const viteArgs = [
    'preview',
    '--host',
    '127.0.0.1',
    '--port',
    String(options.port),
    '--strictPort',
    // Vite 8 locks one preview process per project directory; another preview on a
    // different port of the same checkout is normal in this multi-agent workspace.
    '--bypass-lock',
  ];
  const args = fs.existsSync(viteBin) ? viteArgs : ['exec', 'vite', ...viteArgs];
  console.log(`[record-videos] starting preview on ${baseUrl}`);
  const child = spawn(command, args, {
    cwd: REPO_ROOT,
    env: process.env,
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  let previewStderr = '';
  child.stderr?.on('data', (chunk) => {
    previewStderr = `${previewStderr}${String(chunk)}`.slice(-2000);
  });
  let stopCalled = false;
  const stop = () => {
    if (stopCalled) return;
    stopCalled = true;
    try {
      child.kill('SIGTERM');
    } catch {
      // already gone
    }
  };
  process.on('exit', stop);
  try {
    await waitForServer(baseUrl, child);
  } catch (error) {
    stop();
    const detail = previewStderr.trim();
    throw new Error(
      `${error instanceof Error ? error.message : String(error)}${detail ? `\n${detail}` : ''}`,
      { cause: error },
    );
  }
  return { baseUrl, stop };
}

function scanVideos(outRoot) {
  if (!fs.existsSync(outRoot)) return [];
  const entries = [];
  for (const dirent of fs.readdirSync(outRoot, { withFileTypes: true })) {
    if (!dirent.isDirectory()) continue;
    const name = dirent.name;
    const videoPath = path.join(outRoot, name, `${name}.webm`);
    if (!fs.existsSync(videoPath)) continue;
    const stat = fs.statSync(videoPath);
    const metaPath = path.join(outRoot, name, `${name}.json`);
    let meta = {};
    if (fs.existsSync(metaPath)) {
      try {
        meta = readJson(metaPath);
      } catch (error) {
        meta = { warning: `metadata parse failed: ${String(error)}` };
      }
    }
    entries.push({
      ...meta,
      name,
      video: { ...(meta.video ?? {}), file: `${name}/${name}.webm`, bytes: stat.size },
      files: {
        video: `${name}/${name}.webm`,
        metadata: fs.existsSync(metaPath) ? `${name}/${name}.json` : null,
      },
    });
  }
  return entries.sort((left, right) => String(left.name).localeCompare(String(right.name)));
}

function writeManifest(outRoot, lastRun) {
  const operations = scanVideos(outRoot);
  const manifest = {
    generatedAt: new Date().toISOString(),
    root: outRoot,
    lastRun,
    count: operations.length,
    operations,
  };
  fs.mkdirSync(outRoot, { recursive: true });
  const manifestPath = path.join(outRoot, 'manifest.json');
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  return { manifestPath, operations };
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

function formatDuration(ms) {
  return `${(ms / 1000).toFixed(1)}s`;
}

async function main() {
  const options = parseArgv(process.argv.slice(2));
  if (options.help) {
    console.log(usage());
    return 0;
  }
  if (options.list) {
    printList();
    return 0;
  }

  validateNames(options.names);
  const outRoot = path.resolve(REPO_ROOT, options.out ?? DEFAULT_OUT);

  const server = await ensureServer(options);
  const runStartedAt = Date.now();
  const runId = `${new Date(runStartedAt)
    .toISOString()
    .replace(/[-:.TZ]/g, '')
    .slice(0, 14)}-${process.pid}`;
  const pwOutputDir = path.join(REPO_ROOT, '.tmp', 'playwright-video-results', runId);

  const env = { ...process.env };
  env.RECORD_VIDEOS = '1';
  env.RECORD_VIDEO_OUT = outRoot;
  env.PLAYWRIGHT_BASE_URL = server.baseUrl;
  if (options.all) env.RECORD_VIDEO_ALL = '1';
  else delete env.RECORD_VIDEO_ALL;
  if (!options.all && options.names.length > 0) env.RECORD_VIDEO_NAMES = options.names.join(',');
  else delete env.RECORD_VIDEO_NAMES;
  if (options.clips) delete env.RECORD_VIDEO_NO_CLIPS;
  else env.RECORD_VIDEO_NO_CLIPS = '1';

  const playwrightBin = path.join(REPO_ROOT, 'node_modules', '.bin', 'playwright');
  const command = fs.existsSync(playwrightBin) ? playwrightBin : 'pnpm';
  const args = fs.existsSync(playwrightBin) ? ['test'] : ['exec', 'playwright', 'test'];
  args.push(
    SPEC_PATH,
    '--project=chromium',
    '--workers=1',
    '--retries=0',
    `--output=${pwOutputDir}`,
    `--reporter=${options.reporter}`,
  );

  console.log(`[record-videos] base URL: ${server.baseUrl}`);
  console.log(`[record-videos] video output: ${outRoot}`);
  console.log(
    `[record-videos] selection: ${
      options.all
        ? 'all'
        : options.names.length > 0
          ? options.names.join(',')
          : 'representative default'
    }${options.clips ? '' : ' (clips disabled)'}`,
  );

  let exitCode;
  try {
    exitCode = await new Promise((resolve, reject) => {
      const child = spawn(command, args, {
        cwd: REPO_ROOT,
        env,
        stdio: 'inherit',
      });
      child.on('error', reject);
      child.on('exit', (code, signal) => {
        if (signal) resolve(1);
        else resolve(code ?? 1);
      });
    });
  } finally {
    server.stop();
  }

  const lastRun = {
    runId,
    baseURL: server.baseUrl,
    startedAt: new Date(runStartedAt).toISOString(),
    finishedAt: new Date().toISOString(),
    exitCode,
    selection: options.all ? 'all' : options.names.length > 0 ? options.names : 'representative',
    clips: options.clips,
  };
  const { manifestPath, operations } = writeManifest(outRoot, lastRun);
  const currentRun = operations.filter((entry) => {
    const recordedAt = Date.parse(String(entry.recordedAt ?? ''));
    return Number.isFinite(recordedAt) && recordedAt >= runStartedAt - 1000;
  });

  console.log(
    `\n[record-videos] ${currentRun.length} video(s) from this run; manifest: ${manifestPath} (${operations.length} total)`,
  );
  for (const entry of currentRun) {
    const duration = typeof entry.durationMs === 'number' ? formatDuration(entry.durationMs) : '?';
    const bytes = entry.video?.bytes ?? 0;
    console.log(
      `  ${String(entry.name).padEnd(56)} ${duration.padStart(7)}  ${formatBytes(bytes).padStart(9)}  ${path.join(outRoot, entry.video.file)}${entry.status && entry.status !== 'completed' ? `  [${entry.status}]` : ''}`,
    );
  }

  if (exitCode === 0) {
    fs.rmSync(pwOutputDir, { recursive: true, force: true });
    if (currentRun.length === 0) {
      console.error('[record-videos] Playwright passed but no videos were produced.');
      return 1;
    }
  } else {
    console.error(
      `[record-videos] Playwright failed (exit ${exitCode}); kept output at ${pwOutputDir}`,
    );
  }
  return exitCode;
}

try {
  const code = await main();
  process.exitCode = code;
} catch (error) {
  console.error(`[record-videos] ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
