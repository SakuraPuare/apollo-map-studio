#!/usr/bin/env node
/**
 * Record per-operation WebM videos of the exact retrace flows (real UI via Playwright).
 *
 * Maps: fast real-UI draw from a blank workspace → bulk entity attributes via Toolbox
 * (and header/projection/bounds via the metadata form) → exact export.
 * Scenarios: author from blank via real UI → export → semantic/raw/json diff checks.
 *
 * Outputs (default):
 *   .tmp/retrace-videos-raw/<op>/<op>.webm    one video per map / scenario
 *   .tmp/retrace-videos-raw/<op>/<op>.json    per-operation metadata
 *   .tmp/retrace-videos-raw/manifest.json     aggregate manifest (all videos under the root)
 *
 * Usage (from the repo root):
 *   node scripts/record-exact-videos.mjs --list
 *   node scripts/record-exact-videos.mjs --maps demo --scenarios none --port 4401
 *   node scripts/record-exact-videos.mjs --maps all --scenarios all --workers 3 --out .tmp/retrace-videos-raw
 *   node scripts/record-exact-videos.mjs --scenarios 665f4cd8d151dbe34bb51fc9__643e932deebb29325678d3ca
 *
 * Options:
 *   --maps <all|list|none>       map names (comma/space separated; "map-" prefix allowed).
 *   --scenarios <all|list|none>  scenario recipe ids/names (comma/space separated;
 *                                "scenario-" prefix allowed).
 *                                Default: both all when neither flag is given; passing only
 *                                one flag selects only that kind.
 *   --out <dir>                  output root (default .tmp/retrace-videos-raw; relative to repo root)
 *   --port <n>                   preview port used when no base URL is given (default 4173)
 *   --base-url <url>             use an already-running server (default env PLAYWRIGHT_BASE_URL or
 *                                http://127.0.0.1:<port>; a preview is started automatically on <port>
 *                                when nothing is listening and dist/ exists)
 *   --workers <n>                parallel Playwright workers (default 1; operations are independent)
 *   --resume                     skip operations whose WebM already exists under --out
 *   --build                      run `pnpm build:web` before starting an auto-started preview
 *   --reporter <name>            Playwright reporter (default line)
 *   --list                       print available maps/scenarios and target readiness, then exit
 *
 * Every Playwright run uses its own --output directory under
 * .tmp/playwright-exact-results/<runId>/ so concurrent runs never clobber each other; the
 * directory is removed on success. Pass a distinct --out to keep parallel video roots apart.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const DEFAULT_OUT = '.tmp/retrace-videos-raw';
const SPEC_PATH = 'tests/e2e/record-exact.spec.ts';
const TARGET_ROOT = path.join(REPO_ROOT, '.tmp/retrace-targets');
const MAP_RECIPE_MANIFEST = path.join(
  REPO_ROOT,
  'tests/e2e/fixtures/draw-recipes/maps/manifest.json',
);
// Every artifact `checkExactTarget` requires for a recorded map operation.
const REQUIRED_TARGET_FILES = ['draw.json', 'attributes.json', 'base_map.txt'];

function loadMapNames() {
  const entries = readJson(MAP_RECIPE_MANIFEST);
  if (!Array.isArray(entries)) return [];
  return entries.map((entry) => entry?.name).filter((name) => typeof name === 'string');
}

const ALL_MAP_NAMES = loadMapNames();

function usage() {
  return [
    'Usage: node scripts/record-exact-videos.mjs [options]',
    '',
    '  --maps <all|list|none>        map names (default all when neither flag is given)',
    '  --scenarios <all|list|none>   scenario recipe ids/names (same default)',
    '  --out <dir>                   output root (default .tmp/retrace-videos-raw)',
    '  --port <n>                    preview port (default 4173; auto-starts vite preview if needed)',
    '  --base-url <url>              reuse an existing server (also reads PLAYWRIGHT_BASE_URL)',
    '  --workers <n>                 parallel Playwright workers (default 1)',
    '  --resume                      skip operations whose WebM already exists',
    '  --build                       run `pnpm build:web` before auto-starting preview',
    '  --reporter <name>             Playwright reporter (default line)',
    '  --list                        print available maps/scenarios and exit',
  ].join('\n');
}

function parsePort(raw) {
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid port: ${raw}`);
  }
  return port;
}

function parseWorkers(raw) {
  const workers = Number(raw);
  if (!Number.isInteger(workers) || workers < 1 || workers > 64) {
    throw new Error(`Invalid workers: ${raw}`);
  }
  return workers;
}

function parseArgv(argv) {
  const options = {
    maps: null,
    scenarios: null,
    out: null,
    port: 4173,
    baseUrl: null,
    workers: 1,
    resume: false,
    build: false,
    reporter: 'line',
    list: false,
    help: false,
  };
  const takeValue = (index, flag) => {
    const value = argv[index + 1];
    if (value === undefined || value.startsWith('--')) {
      throw new Error(`${flag} requires a value`);
    }
    return value;
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--list') {
      options.list = true;
    } else if (arg === '--resume') {
      options.resume = true;
    } else if (arg === '--build') {
      options.build = true;
    } else if (arg === '--maps') {
      options.maps = takeValue(index, arg);
      index += 1;
    } else if (arg.startsWith('--maps=')) {
      options.maps = arg.slice('--maps='.length);
    } else if (arg === '--scenarios') {
      options.scenarios = takeValue(index, arg);
      index += 1;
    } else if (arg.startsWith('--scenarios=')) {
      options.scenarios = arg.slice('--scenarios='.length);
    } else if (arg === '--out') {
      options.out = takeValue(index, arg);
      index += 1;
    } else if (arg.startsWith('--out=')) {
      options.out = arg.slice('--out='.length);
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
    } else if (arg === '--workers') {
      options.workers = parseWorkers(takeValue(index, arg));
      index += 1;
    } else if (arg.startsWith('--workers=')) {
      options.workers = parseWorkers(arg.slice('--workers='.length));
    } else if (arg === '--reporter') {
      options.reporter = takeValue(index, arg);
      index += 1;
    } else if (arg.startsWith('--reporter=')) {
      options.reporter = arg.slice('--reporter='.length);
    } else {
      throw new Error(`Unknown argument: ${arg}\n\n${usage()}`);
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

function splitTokens(raw) {
  return String(raw ?? '')
    .split(/[,\s]+/)
    .map((token) => token.trim())
    .filter(Boolean);
}

function targetReady(mapName) {
  return REQUIRED_TARGET_FILES.every((file) =>
    fs.existsSync(path.join(TARGET_ROOT, mapName, file)),
  );
}

function resolveSelections(options) {
  const mapTokens = splitTokens(options.maps);
  const scenarioTokens = splitTokens(options.scenarios);
  const lower = (tokens) => tokens.map((token) => token.toLowerCase());

  let maps;
  if (mapTokens.length === 0 || lower(mapTokens).includes('none')) {
    maps = [];
  } else if (lower(mapTokens).includes('all')) {
    maps = [...ALL_MAP_NAMES];
  } else {
    const unknown = [];
    maps = [];
    for (const token of mapTokens) {
      const name = token.startsWith('map-') ? token.slice(4) : token;
      if (ALL_MAP_NAMES.includes(name) || targetReady(name)) maps.push(name);
      else unknown.push(token);
    }
    if (unknown.length > 0) {
      throw new Error(
        `Unknown map name(s): ${unknown.join(', ')}. Run --list to see valid map names.`,
      );
    }
    maps = [...new Set(maps)];
  }

  const allScenarios = loadScenarioNames();
  const knownScenarios = new Set(allScenarios);
  let scenarios;
  if (scenarioTokens.length === 0 || lower(scenarioTokens).includes('none')) {
    scenarios = [];
  } else if (lower(scenarioTokens).includes('all')) {
    scenarios = [...allScenarios];
  } else {
    const unknown = [];
    scenarios = [];
    for (const token of scenarioTokens) {
      const name = token.startsWith('scenario-') ? token.slice(9) : token;
      if (knownScenarios.has(name)) scenarios.push(name);
      else unknown.push(token);
    }
    if (unknown.length > 0) {
      throw new Error(
        `Unknown scenario name(s): ${unknown.join(', ')}. Run --list to see valid scenario ids.`,
      );
    }
    scenarios = [...new Set(scenarios)];
  }

  return {
    maps,
    scenarios,
    mapsEnv: lower(mapTokens).includes('all') ? 'all' : maps.length === 0 ? 'none' : maps.join(','),
    scenariosEnv: lower(scenarioTokens).includes('all')
      ? 'all'
      : scenarios.length === 0
        ? 'none'
        : scenarios.join(','),
  };
}

function printList() {
  console.log(`All maps (${ALL_MAP_NAMES.length}):`);
  for (const map of ALL_MAP_NAMES) {
    console.log(`  map-${map}${targetReady(map) ? '' : '  [target missing]'}`);
  }
  const scenarios = loadScenarioNames();
  console.log(`\nAll scenarios (${scenarios.length}):`);
  for (const scenario of scenarios) console.log(`  scenario-${scenario}`);
  console.log(
    '\nGroups: all, none. Map names and scenario ids are accepted with or without map-/scenario- prefix.',
  );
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
    console.log(`[record-exact] reusing preview server at ${baseUrl}`);
    return { baseUrl, stop: () => {} };
  }

  if (options.build) {
    console.log('[record-exact] pnpm build:web');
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
  console.log(`[record-exact] starting preview on ${baseUrl}`);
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

  // Default to everything only when neither flag is given; passing just one
  // selects only that kind (matching the "只选地图或场景" workflow).
  const mapsOption = options.maps ?? (options.scenarios === null ? 'all' : 'none');
  const scenariosOption = options.scenarios ?? (options.maps === null ? 'all' : 'none');
  const selection = resolveSelections({ maps: mapsOption, scenarios: scenariosOption });
  const expectedOps = [
    ...selection.maps.map((name) => `map-${name}`),
    ...selection.scenarios.map((name) => `scenario-${name}`),
  ];
  if (expectedOps.length === 0) {
    throw new Error(
      'No operations selected: pass --maps and/or --scenarios (all or a comma list).',
    );
  }
  const outRoot = path.resolve(REPO_ROOT, options.out ?? DEFAULT_OUT);

  const server = await ensureServer(options);
  const runStartedAt = Date.now();
  const runId = `${new Date(runStartedAt)
    .toISOString()
    .replace(/[-:.TZ]/g, '')
    .slice(0, 14)}-${process.pid}`;
  const pwOutputDir = path.join(REPO_ROOT, '.tmp', 'playwright-exact-results', runId);

  const env = { ...process.env };
  env.RECORD_EXACT = '1';
  env.RECORD_EXACT_OUT = outRoot;
  env.RECORD_EXACT_MAPS = selection.mapsEnv;
  env.RECORD_EXACT_SCENARIOS = selection.scenariosEnv;
  env.PLAYWRIGHT_BASE_URL = server.baseUrl;
  if (options.resume) env.RECORD_EXACT_RESUME = '1';
  else delete env.RECORD_EXACT_RESUME;

  const playwrightBin = path.join(REPO_ROOT, 'node_modules', '.bin', 'playwright');
  const command = fs.existsSync(playwrightBin) ? playwrightBin : 'pnpm';
  const args = fs.existsSync(playwrightBin) ? ['test'] : ['exec', 'playwright', 'test'];
  args.push(
    SPEC_PATH,
    '--project=chromium',
    `--workers=${options.workers}`,
    '--retries=0',
    `--output=${pwOutputDir}`,
    `--reporter=${options.reporter}`,
  );

  console.log(`[record-exact] base URL: ${server.baseUrl}`);
  console.log(`[record-exact] video output: ${outRoot}`);
  console.log(
    `[record-exact] selection: maps=${selection.maps.length} scenarios=${selection.scenarios.length} ` +
      `(workers=${options.workers}${options.resume ? ', resume' : ''})`,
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
    selection: {
      maps: selection.mapsEnv,
      scenarios: selection.scenariosEnv,
      mapsResolved: selection.maps,
      scenariosResolvedCount: selection.scenarios.length,
      expectedOperations: expectedOps.length,
    },
    workers: options.workers,
    resume: options.resume,
  };
  const { manifestPath, operations } = writeManifest(outRoot, lastRun);
  const currentRun = operations.filter((entry) => {
    const recordedAt = Date.parse(String(entry.recordedAt ?? ''));
    return Number.isFinite(recordedAt) && recordedAt >= runStartedAt - 1000;
  });

  console.log(
    `\n[record-exact] ${currentRun.length} video(s) from this run ` +
      `(${expectedOps.length} selected); manifest: ${manifestPath} (${operations.length} total)`,
  );
  for (const entry of currentRun) {
    const duration = typeof entry.durationMs === 'number' ? formatDuration(entry.durationMs) : '?';
    const bytes = entry.video?.bytes ?? 0;
    console.log(
      `  ${String(entry.name).padEnd(56)} ${duration.padStart(7)}  ${formatBytes(bytes).padStart(9)}  ${path.join(outRoot, entry.video.file)}${entry.status && entry.status !== 'completed' ? `  [${entry.status}]` : ''}`,
    );
  }
  const resumed = expectedOps.filter((name) =>
    fs.existsSync(path.join(outRoot, name, `${name}.webm`)),
  ).length;

  if (exitCode === 0) {
    fs.rmSync(pwOutputDir, { recursive: true, force: true });
    if (currentRun.length === 0) {
      if (options.resume && resumed > 0) {
        console.log(
          `[record-exact] resume: ${resumed}/${expectedOps.length} video(s) already exist.`,
        );
        return 0;
      }
      console.error('[record-exact] Playwright passed but no videos were produced.');
      return 1;
    }
    if (resumed < expectedOps.length) {
      console.log(
        `[record-exact] ${expectedOps.length - resumed} selected operation(s) have no video ` +
          '(skipped missing target or failed without metadata).',
      );
    }
  } else {
    console.error(
      `[record-exact] Playwright failed (exit ${exitCode}); kept output at ${pwOutputDir}`,
    );
  }
  return exitCode;
}

try {
  const code = await main();
  process.exitCode = code;
} catch (error) {
  console.error(`[record-exact] ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
