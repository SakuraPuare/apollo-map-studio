/* eslint-disable no-console */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { decodeMapText } from '@/io/proto/textCodec';
import { compareProtoTrees, type CompareDiff } from './compare';
import { buildTargetRecipe, type TargetMeta } from './recipes';

const DEFAULT_TARGET_DIR = '.tmp/retrace-targets';
const DEFAULT_EXPORT_DIR = '.tmp/retrace-exports/maps';
const DEFAULT_REPORT = '.tmp/retrace-reports/map-exactness.json';

const MAP_ARRAY_FIELDS = [
  'crosswalk',
  'junction',
  'lane',
  'stop_sign',
  'signal',
  'yield',
  'overlap',
  'clear_area',
  'speed_bump',
  'road',
  'parking_space',
  'pnc_junction',
  'rsu',
  'ad_area',
  'barrier_gate',
] as const;

interface CliOptions {
  command: string;
  maps: string[] | null;
  targetDir: string;
  exportDir: string;
  report: string;
  absEpsilon: number;
  relEpsilon: number;
  maxDiffs: number;
}

interface TargetEntry {
  name: string;
  dir: string;
  txtPath: string;
}

interface MapTreeSummary {
  counts: Record<string, number>;
  hasHeader: boolean;
  hasEditorMeta: boolean;
  topLevelKeys: string[];
}

interface VerifyMapReport {
  map: string;
  targetFile: string;
  exportFile: string;
  exact: boolean;
  error?: string;
  diffs: number;
  maxDelta: number;
  truncated?: boolean;
  numericComparisons?: number;
  leafComparisons?: number;
  pathDiffs: CompareDiff[];
  target?: MapTreeSummary;
  export?: MapTreeSummary;
  timingsMs: number;
}

function parseArgs(argv: string[]): CliOptions {
  let command = '';
  let maps: string[] | null = null;
  let targetDir = DEFAULT_TARGET_DIR;
  let exportDir = DEFAULT_EXPORT_DIR;
  let report = DEFAULT_REPORT;
  let absEpsilon = 1e-5;
  let relEpsilon = 1e-12;
  let maxDiffs = 50;

  const takeValue = (flag: string, index: number): [string, number] => {
    const value = argv[index + 1];
    if (value === undefined) throw new Error(`Missing value for ${flag}`);
    return [value, index + 1];
  };
  const addMaps = (value: string): void => {
    const names = value
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean);
    maps = [...(maps ?? []), ...names];
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]!;
    if (arg === '--map') {
      const [value, next] = takeValue(arg, index);
      addMaps(value);
      index = next;
    } else if (arg.startsWith('--map=')) {
      addMaps(arg.slice('--map='.length));
    } else if (arg === '--target-dir') {
      const [value, next] = takeValue(arg, index);
      targetDir = value;
      index = next;
    } else if (arg.startsWith('--target-dir=')) {
      targetDir = arg.slice('--target-dir='.length);
    } else if (arg === '--export-dir') {
      const [value, next] = takeValue(arg, index);
      exportDir = value;
      index = next;
    } else if (arg.startsWith('--export-dir=')) {
      exportDir = arg.slice('--export-dir='.length);
    } else if (arg === '--report') {
      const [value, next] = takeValue(arg, index);
      report = value;
      index = next;
    } else if (arg.startsWith('--report=')) {
      report = arg.slice('--report='.length);
    } else if (arg === '--abs-epsilon') {
      const [value, next] = takeValue(arg, index);
      absEpsilon = Number(value);
      index = next;
    } else if (arg.startsWith('--abs-epsilon=')) {
      absEpsilon = Number(arg.slice('--abs-epsilon='.length));
    } else if (arg === '--rel-epsilon') {
      const [value, next] = takeValue(arg, index);
      relEpsilon = Number(value);
      index = next;
    } else if (arg.startsWith('--rel-epsilon=')) {
      relEpsilon = Number(arg.slice('--rel-epsilon='.length));
    } else if (arg === '--max-diffs') {
      const [value, next] = takeValue(arg, index);
      maxDiffs = Number(value);
      index = next;
    } else if (arg.startsWith('--max-diffs=')) {
      maxDiffs = Number(arg.slice('--max-diffs='.length));
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}`);
    } else if (!command) {
      command = arg;
    } else {
      throw new Error(`Unexpected argument: ${arg}`);
    }
  }

  if (!command) {
    throw new Error('Missing command. Expected: build-recipes | verify | target-summary');
  }
  if (!Number.isFinite(absEpsilon) || absEpsilon < 0) {
    throw new Error(`--abs-epsilon must be a finite non-negative number, got ${absEpsilon}`);
  }
  if (!Number.isFinite(relEpsilon) || relEpsilon < 0) {
    throw new Error(`--rel-epsilon must be a finite non-negative number, got ${relEpsilon}`);
  }
  if (!Number.isInteger(maxDiffs) || maxDiffs < 0) {
    throw new Error(`--max-diffs must be a non-negative integer, got ${maxDiffs}`);
  }
  return { command, maps, targetDir, exportDir, report, absEpsilon, relEpsilon, maxDiffs };
}

function discoverTargets(root: string): TargetEntry[] {
  if (!existsSync(root)) return [];
  const entries: TargetEntry[] = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = path.join(root, entry.name);
    const txtPath = path.join(dir, 'base_map.txt');
    if (existsSync(txtPath)) entries.push({ name: entry.name, dir, txtPath });
  }
  return entries.sort((a, b) => a.name.localeCompare(b.name));
}

function selectTargets(root: string, maps: string[] | null): TargetEntry[] {
  const targets = discoverTargets(root);
  if (!maps || maps.length === 0) return targets;
  const wanted = new Set(maps);
  const missing = maps.filter((name) => !targets.some((target) => target.name === name));
  if (missing.length > 0) {
    const available = targets.map((target) => target.name).join(', ') || '(none)';
    throw new Error(
      `Target map(s) not found under ${root}: ${missing.join(', ')}. Available: ${available}`,
    );
  }
  return targets.filter((target) => wanted.has(target.name));
}

function displayPath(filePath: string): string {
  return path.relative(process.cwd(), filePath).split(path.sep).join('/');
}

function summarizeDecodedMap(obj: Record<string, unknown>): MapTreeSummary {
  const counts: Record<string, number> = {};
  for (const field of MAP_ARRAY_FIELDS) {
    const value = obj[field];
    if (Array.isArray(value) && value.length > 0) counts[field] = value.length;
  }
  return {
    counts,
    hasHeader: obj.header !== undefined,
    hasEditorMeta: obj.editor_meta !== undefined,
    topLevelKeys: Object.keys(obj),
  };
}

async function runBuildRecipes(options: CliOptions): Promise<number> {
  const targets = selectTargets(options.targetDir, options.maps);
  if (targets.length === 0) {
    console.error(`No target maps with base_map.txt found under ${options.targetDir}`);
    return 1;
  }
  for (const target of targets) {
    const started = Date.now();
    const { recipe, meta } = await buildTargetRecipe(target.name, target.txtPath, {
      cwd: process.cwd(),
    });
    writeFileSync(path.join(target.dir, 'draw.json'), JSON.stringify(recipe));
    writeFileSync(path.join(target.dir, 'target-meta.json'), JSON.stringify(meta, null, 2));
    const elapsed = ((Date.now() - started) / 1000).toFixed(1);
    console.log(
      `[exact-recipe] ${target.name}: lanes=${meta.recipe.lanes} ` +
        `(drawable=${meta.recipe.drawableLanes}, degenerate=${meta.recipe.degenerateLanes}) ` +
        `roads=${meta.recipe.roads} polygons=${meta.recipe.polygons} lines=${meta.recipe.lines} ` +
        `bytes=${meta.bytes} (${elapsed}s)`,
    );
  }
  console.log(`[exact-recipe] wrote ${targets.length} recipe(s) under ${options.targetDir}`);
  return 0;
}

async function runTargetSummary(options: CliOptions): Promise<number> {
  const targets = selectTargets(options.targetDir, options.maps);
  if (targets.length === 0) {
    console.error(`No target maps with base_map.txt found under ${options.targetDir}`);
    return 1;
  }
  for (const target of targets) {
    const metaPath = path.join(target.dir, 'target-meta.json');
    let meta: TargetMeta;
    if (existsSync(metaPath)) {
      const parsed: TargetMeta = JSON.parse(readFileSync(metaPath, 'utf8'));
      meta = parsed;
    } else {
      meta = (await buildTargetRecipe(target.name, target.txtPath, { cwd: process.cwd() })).meta;
    }
    console.log(
      `[target-summary] ${target.name}: bytes=${meta.bytes} lanes=${meta.recipe.lanes} ` +
        `drawable=${meta.recipe.drawableLanes} degenerate=${meta.recipe.degenerateLanes} ` +
        `roads=${meta.recipe.roads} polygons=${meta.recipe.polygons} lines=${meta.recipe.lines} ` +
        `counts=${JSON.stringify(meta.counts)}`,
    );
  }
  return 0;
}

async function runVerify(options: CliOptions): Promise<number> {
  const targets = selectTargets(options.targetDir, options.maps);
  if (targets.length === 0) {
    console.error(`No target maps with base_map.txt found under ${options.targetDir}`);
    return 1;
  }
  const reports: VerifyMapReport[] = [];
  let failed = 0;

  for (const target of targets) {
    const started = Date.now();
    const targetFile = displayPath(target.txtPath);
    const exportPath = path.join(options.exportDir, `${target.name}.txt`);
    const exportFile = displayPath(exportPath);
    if (!existsSync(exportPath)) {
      failed += 1;
      reports.push({
        map: target.name,
        targetFile,
        exportFile,
        exact: false,
        error: `missing export file: ${exportFile}`,
        diffs: 1,
        maxDelta: 0,
        pathDiffs: [],
        timingsMs: Date.now() - started,
      });
      console.log(`[map-verify] ${target.name}: exact=false diffs=1 maxDelta=0 (missing export)`);
      continue;
    }
    try {
      const targetMap = await decodeMapText(readFileSync(target.txtPath, 'utf8'));
      const exportMap = await decodeMapText(readFileSync(exportPath, 'utf8'));
      const comparison = compareProtoTrees(targetMap, exportMap, {
        absEpsilon: options.absEpsilon,
        relEpsilon: options.relEpsilon,
        maxDiffs: options.maxDiffs,
      });
      const exact = comparison.equal;
      if (!exact) failed += 1;
      reports.push({
        map: target.name,
        targetFile,
        exportFile,
        exact,
        diffs: comparison.diffCount,
        maxDelta: comparison.maxDelta,
        truncated: comparison.truncated,
        numericComparisons: comparison.numericComparisons,
        leafComparisons: comparison.leafComparisons,
        pathDiffs: comparison.diffs,
        target: summarizeDecodedMap(targetMap),
        export: summarizeDecodedMap(exportMap),
        timingsMs: Date.now() - started,
      });
      console.log(
        `[map-verify] ${target.name}: exact=${exact} diffs=${comparison.diffCount} maxDelta=${comparison.maxDelta}`,
      );
      if (!exact) {
        for (const diff of comparison.diffs.slice(0, 5)) {
          const deltaSuffix = diff.delta !== undefined ? ` delta=${diff.delta}` : '';
          console.log(
            `  - [${diff.kind}] ${diff.path}: expected=${diff.expected} actual=${diff.actual}${deltaSuffix}`,
          );
        }
        if (comparison.diffCount > 5) {
          console.log(`  … ${comparison.diffCount - 5} more diff(s) in report`);
        }
      }
    } catch (error) {
      failed += 1;
      const message = error instanceof Error ? error.message : String(error);
      reports.push({
        map: target.name,
        targetFile,
        exportFile,
        exact: false,
        error: message,
        diffs: 1,
        maxDelta: 0,
        pathDiffs: [],
        timingsMs: Date.now() - started,
      });
      console.log(`[map-verify] ${target.name}: exact=false error=${message}`);
    }
  }

  const summary = {
    total: reports.length,
    exact: reports.filter((report) => report.exact).length,
    failed,
  };
  const reportPath = path.resolve(process.cwd(), options.report);
  mkdirSync(path.dirname(reportPath), { recursive: true });
  writeFileSync(
    reportPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        targetDir: options.targetDir,
        exportDir: options.exportDir,
        tolerances: { absEpsilon: options.absEpsilon, relEpsilon: options.relEpsilon },
        summary,
        maps: reports,
      },
      null,
      2,
    ),
  );
  console.log(
    `[map-verify] summary: total=${summary.total} exact=${summary.exact} failed=${summary.failed} ` +
      `report=${displayPath(reportPath)}`,
  );
  return failed > 0 ? 1 : 0;
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  let code: number;
  if (options.command === 'build-recipes') code = await runBuildRecipes(options);
  else if (options.command === 'verify') code = await runVerify(options);
  else if (options.command === 'target-summary') code = await runTargetSummary(options);
  else {
    throw new Error(
      `Unknown command "${options.command}". Expected: build-recipes | verify | target-summary`,
    );
  }
  process.exitCode = code;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
