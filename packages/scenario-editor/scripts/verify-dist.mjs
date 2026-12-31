/* global console, process */
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const packageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT_SELECTOR = '[data-testid="apollo-scenario-editor"]';
const distDir = path.join(packageDir, 'dist');
const failures = [];

async function exists(file) {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}

async function requireFile(relative) {
  const file = path.join(distDir, relative);
  if (!(await exists(file))) {
    failures.push(`missing dist/${relative}`);
    return null;
  }
  const info = await stat(file);
  if (!info.isFile() || info.size === 0) {
    failures.push(`dist/${relative} is empty`);
    return null;
  }
  return file;
}

async function listFiles(dir, prefix = '') {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...(await listFiles(path.join(dir, entry.name), rel)));
    else out.push(rel);
  }
  return out;
}

const indexJs = await requireFile('index.js');
const indexDts = await requireFile('index.d.ts');
const styleCss = await requireFile('style.css');

if (indexJs) {
  const js = await readFile(indexJs, 'utf8');
  if (
    !/export\s*\{[^}]*\bScenarioEditor\b/.test(js) &&
    !/export\s*\{[^}]*ScenarioEditor\s+as\s+ScenarioEditor/.test(js)
  ) {
    failures.push('dist/index.js does not export ScenarioEditor');
  }
  if (!js.includes('apollo-scenario-editor')) {
    failures.push('dist/index.js does not contain the editor root marker');
  }
}

if (indexDts) {
  const dts = await readFile(indexDts, 'utf8');
  for (const symbol of [
    'ScenarioEditorMap',
    'ScenarioEditorScenario',
    'ScenarioEditorSavePayload',
    'ScenarioEditorProps',
    'ScenarioEditor',
  ]) {
    if (!dts.includes(symbol)) failures.push(`dist/index.d.ts is missing ${symbol}`);
  }
  if (!dts.includes('./style.css') && !dts.includes('style.css')) {
    // package.json exports carry the stylesheet path; d.ts does not need it.
  }
}

if (styleCss) {
  const css = await readFile(styleCss, 'utf8');
  if (!css.includes('[data-testid="apollo-scenario-editor"]')) {
    failures.push('dist/style.css is not scoped to the editor root');
  }
  if (/(^|\})\s*(html|body|:root)\s*[,{]/m.test(css)) {
    failures.push('dist/style.css contains unscoped html/body/:root selectors');
  }
  if (!css.includes(`:is(${ROOT_SELECTOR}, ${ROOT_SELECTOR} *)`)) {
    failures.push('dist/style.css is missing root-matching editor utilities');
  }
  if (/@layer\b/.test(css)) {
    failures.push(
      'dist/style.css still contains @layer blocks (host unlayered styles can override them)',
    );
  }
  if (!/\[data-testid="apollo-scenario-editor"\]\s+button/.test(css)) {
    failures.push('dist/style.css is missing scoped button reset');
  }
}

const files = await listFiles(distDir);
const assets = files.filter((file) => file.startsWith('assets/'));
if (assets.length === 0) {
  failures.push('dist/assets is empty (expected worker/asset files)');
}

if (failures.length > 0) {
  console.error('[scenario-editor] dist verification failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

const cssSize = (await stat(path.join(distDir, 'style.css'))).size;
const jsSize = (await stat(path.join(distDir, 'index.js'))).size;
console.log(
  `[scenario-editor] dist OK: ${files.length} files, index.js ${(jsSize / 1024).toFixed(1)} KiB, style.css ${(cssSize / 1024).toFixed(1)} KiB, assets: ${assets.length}`,
);
for (const asset of assets) console.log(`- dist/${asset}`);
