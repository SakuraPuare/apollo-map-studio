#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const root = process.cwd();
const outFile = path.join(root, '.tmp', 'scenario-recipes-cli.mjs');
mkdirSync(path.dirname(outFile), { recursive: true });

function collectProtoSources() {
  const sources = {};
  const base = path.join(root, 'src', 'proto');
  const visit = (dir) => {
    for (const entry of readdirSync(dir)) {
      const full = path.join(dir, entry);
      if (statSync(full).isDirectory()) visit(full);
      else if (entry.endsWith('.proto')) {
        const rel = path.relative(base, full).split(path.sep).join('/');
        sources[`/src/proto/${rel}`] = readFileSync(full, 'utf8');
      }
    }
  };
  visit(base);
  return sources;
}

const protoGlobPlugin = {
  name: 'proto-glob',
  setup(buildApi) {
    buildApi.onLoad({ filter: /src[\\/]io[\\/]proto[\\/]loader\.ts$/ }, (args) => {
      const text = readFileSync(args.path, 'utf8').replace(
        /import\.meta\.glob\(\s*'\/src\/proto\/\*\*\/\*\.proto'[\s\S]*?\)/,
        JSON.stringify(collectProtoSources()),
      );
      return { contents: text, loader: 'ts' };
    });
  },
};

await build({
  entryPoints: [path.join(root, 'scripts/draw-recipes/extract-scenarios.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  alias: { '@': path.join(root, 'src') },
  plugins: [protoGlobPlugin],
  outfile: outFile,
  logLevel: 'error',
  banner: {
    js: "import { createRequire as __amsCreateRequire } from 'node:module'; const require = __amsCreateRequire(import.meta.url);",
  },
});
const result = spawnSync(process.execPath, [outFile, ...process.argv.slice(2)], {
  stdio: 'inherit',
  cwd: root,
});
rmSync(outFile, { force: true });
process.exit(result.status ?? 1);
