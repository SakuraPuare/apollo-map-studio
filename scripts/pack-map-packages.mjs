#!/usr/bin/env node
/**
 * Pack @apollo-map-studio/core, @apollo-map-studio/viewer and
 * @apollo-map-studio/scenario-editor into publishable tarballs for GitHub
 * Release assets.
 *
 * Usage: node scripts/pack-map-packages.mjs [--no-build] [--tag <release-tag>]
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

const DEFAULT_TAG = 'packages-v0.2.0';
const DEFAULT_REPO = 'SakuraPuare/apollo-map-studio';
const CORE_NAME = '@apollo-map-studio/core';

const PACKAGES = [
  {
    dir: 'core',
    name: CORE_NAME,
    requiredFiles: ['dist/index.js', 'dist/index.d.ts'],
  },
  {
    dir: 'viewer',
    name: '@apollo-map-studio/viewer',
    requiredFiles: ['dist/index.js', 'dist/index.d.ts'],
  },
  {
    dir: 'scenario-editor',
    name: '@apollo-map-studio/scenario-editor',
    requiredFiles: ['dist/index.js', 'dist/index.d.ts', 'dist/style.css'],
  },
];

const LIFECYCLE_SCRIPTS = new Set([
  'preinstall',
  'install',
  'postinstall',
  'prepare',
  'prepack',
  'postpack',
  'prepublish',
  'prepublishOnly',
  'publish',
  'postpublish',
]);

class CliError extends Error {}

function fail(message) {
  throw new CliError(message);
}

function usage() {
  return [
    'Usage: node scripts/pack-map-packages.mjs [options]',
    '',
    'Builds packages/core, packages/viewer and packages/scenario-editor, stages only their publishable files,',
    'rewrites package.json for standalone consumption, and writes tarballs to dist-packages/.',
    '',
    'Options:',
    '  --no-build       Skip the pnpm package builds and pack existing dist/ output',
    '  --tag <tag>      GitHub Release tag used in the viewer core dependency URL',
    `                   (default: $PACKAGE_RELEASE_TAG or "${DEFAULT_TAG}")`,
    '  -h, --help       Show this help',
    '',
    'Environment:',
    `  PACKAGE_RELEASE_TAG  Default for --tag (default: ${DEFAULT_TAG})`,
    `  PACKAGE_REPO         GitHub repository owner/name (default: ${DEFAULT_REPO})`,
  ].join('\n');
}

function parseArgs(argv) {
  const options = {
    build: true,
    tag: process.env.PACKAGE_RELEASE_TAG?.trim() || DEFAULT_TAG,
    repo: process.env.PACKAGE_REPO?.trim() || DEFAULT_REPO,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--no-build') {
      options.build = false;
    } else if (arg === '--tag') {
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) {
        fail('--tag requires a value');
      }
      options.tag = value;
      index += 1;
    } else if (arg.startsWith('--tag=')) {
      const value = arg.slice('--tag='.length);
      if (!value) {
        fail('--tag requires a value');
      }
      options.tag = value;
    } else if (arg === '--help' || arg === '-h') {
      console.log(usage());
      process.exit(0);
    } else {
      fail(`Unknown argument: ${arg}\nRun with --help for usage.`);
    }
  }

  if (!/^[A-Za-z0-9._-]+$/.test(options.tag)) {
    fail(`Invalid release tag "${options.tag}" (allowed: letters, digits, ".", "_", "-")`);
  }
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(options.repo)) {
    fail(`Invalid PACKAGE_REPO "${options.repo}" (expected owner/name)`);
  }

  return options;
}

function platformCommand(command) {
  return process.platform === 'win32' ? `${command}.cmd` : command;
}

function runCommand(command, args, cwd, { capture = false } = {}) {
  const result = spawnSync(command, args, {
    cwd,
    env: process.env,
    shell: process.platform === 'win32',
    stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });

  if (result.error) {
    fail(`Failed to launch "${command}": ${result.error.message}`);
  }
  if (result.status !== 0) {
    if (capture) {
      if (result.stdout) process.stderr.write(result.stdout);
      if (result.stderr) process.stderr.write(result.stderr);
    }
    fail(`${command} ${args.join(' ')} exited with code ${result.status ?? 'null'} (cwd: ${cwd})`);
  }
  return result.stdout ?? '';
}

function readManifest(pkg) {
  const sourceDir = path.join(repoRoot, 'packages', pkg.dir);
  const manifestPath = path.join(sourceDir, 'package.json');
  if (!existsSync(manifestPath)) {
    fail(`Missing package manifest: ${manifestPath}`);
  }
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  } catch (error) {
    fail(`Cannot parse ${manifestPath}: ${error.message}`);
  }
  if (manifest.name !== pkg.name) {
    fail(`${manifestPath} has name "${manifest.name}", expected "${pkg.name}"`);
  }
  if (typeof manifest.version !== 'string' || manifest.version.trim() === '') {
    fail(`${manifestPath} is missing a valid "version"`);
  }
  return { sourceDir, manifest };
}

function validateBuildOutputs(pkg, sourceDir) {
  for (const relativeFile of pkg.requiredFiles) {
    const filePath = path.join(sourceDir, relativeFile);
    if (!existsSync(filePath) || !statSync(filePath).isFile()) {
      fail(
        `Missing required build output for ${pkg.name}: ${filePath}\n` +
          'Run the package builds first (or omit --no-build).',
      );
    }
  }
}

function buildPackages() {
  for (const pkg of PACKAGES) {
    const manifestPath = path.join(repoRoot, 'packages', pkg.dir, 'package.json');
    if (!existsSync(manifestPath)) {
      fail(`Cannot build ${pkg.name}: missing ${manifestPath}`);
    }
    console.log(`\n> Building ${pkg.name}`);
    runCommand(platformCommand('pnpm'), ['--filter', pkg.name, 'build'], repoRoot);
  }
}

function stripWorkspaceReferences(manifest, pkgName) {
  const dependencyFields = [
    'dependencies',
    'optionalDependencies',
    'peerDependencies',
    'devDependencies',
  ];
  for (const field of dependencyFields) {
    const entries = manifest[field];
    if (!entries || typeof entries !== 'object') continue;
    for (const [dependency, spec] of Object.entries(entries)) {
      if (typeof spec === 'string' && spec.startsWith('workspace:')) {
        fail(`Unresolved workspace protocol in ${pkgName}: ${field}.${dependency} = "${spec}"`);
      }
    }
  }
}

function releaseTarballUrl(options, pkgName, version) {
  const unscopedName = pkgName.startsWith('@') ? pkgName.split('/')[1] : pkgName;
  return `https://github.com/${options.repo}/releases/download/${options.tag}/apollo-map-studio-${unscopedName}-${version}.tgz`;
}

function prepareStagedManifest(manifest, pkg, options, packageVersions) {
  const staged = structuredClone(manifest);

  // Publication manifest: drop dev-only and workspace-dependent fields.
  delete staged.devDependencies;
  delete staged.pnpm;
  delete staged.scripts;
  if (manifest.scripts && typeof manifest.scripts === 'object') {
    const scripts = {};
    for (const [name, command] of Object.entries(manifest.scripts)) {
      if (LIFECYCLE_SCRIPTS.has(name) || typeof command !== 'string') continue;
      if (/\bworkspace:/.test(command) || /\bpnpm\b/.test(command)) continue;
      scripts[name] = command;
    }
    if (Object.keys(scripts).length > 0) staged.scripts = scripts;
  }

  // Only publishable files are staged; keep "files" aligned with the tarball contents.
  const files = Array.isArray(manifest.files)
    ? manifest.files.filter((entry) => typeof entry === 'string' && entry.trim() !== '')
    : [];
  const cleanedFiles = files.filter((entry) => {
    const normalized = entry.replace(/^\.\//, '').replace(/\/+$/, '');
    return !/^(src|test|tests|__tests__|e2e|electron-e2e)(\/|$)/.test(normalized);
  });
  if (
    !cleanedFiles.some((entry) => {
      const normalized = entry.replace(/^\.\//, '').replace(/\/+$/, '');
      return normalized === 'dist' || normalized.startsWith('dist/');
    })
  ) {
    cleanedFiles.unshift('dist');
  }
  staged.files = cleanedFiles;

  const dependencies = staged.dependencies;
  if (dependencies && typeof dependencies === 'object') {
    for (const [dependency, spec] of Object.entries(dependencies)) {
      if (typeof spec !== 'string' || !spec.startsWith('workspace:')) continue;
      const version = packageVersions.get(dependency);
      if (!version) {
        fail(
          `${pkg.name} depends on workspace package "${dependency}" which is not packed by this script`,
        );
      }
      dependencies[dependency] = releaseTarballUrl(options, dependency, version);
    }
  }

  if (pkg.dir === 'viewer') {
    if (
      !dependencies ||
      typeof dependencies !== 'object' ||
      !Object.prototype.hasOwnProperty.call(dependencies, CORE_NAME)
    ) {
      fail(
        `${pkg.name} package.json must declare "${CORE_NAME}" in dependencies ` +
          'to replace it with the release tarball URL',
      );
    }
    if (!packageVersions.get(CORE_NAME)) {
      fail('Cannot rewrite viewer core dependency: core package version is unknown');
    }
  }

  stripWorkspaceReferences(staged, pkg.name);
  return staged;
}

function validateExportTargets(stagedManifest, stageDir, pkgName) {
  const targets = [];
  const collect = (value) => {
    if (typeof value === 'string') {
      targets.push(value);
    } else if (Array.isArray(value)) {
      for (const item of value) collect(item);
    } else if (value && typeof value === 'object') {
      for (const item of Object.values(value)) collect(item);
    }
  };

  for (const field of ['main', 'module', 'types', 'typings']) {
    if (typeof stagedManifest[field] === 'string') collect(stagedManifest[field]);
  }
  if (stagedManifest.exports !== undefined) collect(stagedManifest.exports);

  for (const target of targets) {
    if (typeof target !== 'string' || target.includes('*')) continue;
    if (!target.startsWith('./') && !target.startsWith('dist/')) continue;
    const relativeTarget = target.replace(/^\.\//, '');
    const targetPath = path.join(stageDir, relativeTarget);
    if (!existsSync(targetPath)) {
      fail(
        `Staged ${pkgName} package.json points ${target} to a file that is missing from the tarball`,
      );
    }
  }
}

function stagePackage(pkg, sourceDir, manifest, stageRoot, options, packageVersions) {
  const stageDir = path.join(stageRoot, pkg.dir);
  mkdirSync(stageDir, { recursive: true });

  cpSync(path.join(sourceDir, 'dist'), path.join(stageDir, 'dist'), {
    recursive: true,
    dereference: true,
  });

  for (const fileName of ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'README.md', 'README']) {
    const candidate = path.join(sourceDir, fileName);
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      copyFileSync(candidate, path.join(stageDir, fileName));
    }
  }
  const hasLicense = readdirSync(stageDir).some((entry) =>
    entry.toUpperCase().startsWith('LICENSE'),
  );
  if (!hasLicense) {
    const rootLicense = path.join(repoRoot, 'LICENSE');
    if (existsSync(rootLicense) && statSync(rootLicense).isFile()) {
      copyFileSync(rootLicense, path.join(stageDir, 'LICENSE'));
    }
  }

  const stagedManifest = prepareStagedManifest(manifest, pkg, options, packageVersions);
  validateExportTargets(stagedManifest, stageDir, pkg.name);
  writeFileSync(
    path.join(stageDir, 'package.json'),
    `${JSON.stringify(stagedManifest, null, 2)}\n`,
    'utf8',
  );

  return { pkg, manifest, stageDir };
}

function packPackage(staged, outDir) {
  const { pkg, manifest, stageDir } = staged;
  const unscopedName = pkg.name.startsWith('@') ? pkg.name.split('/')[1] : pkg.name;
  const expectedFileName = `apollo-map-studio-${unscopedName}-${manifest.version}.tgz`;

  console.log(`\n> Packing ${pkg.name}@${manifest.version}`);
  runCommand(platformCommand('npm'), ['pack'], stageDir);

  const expectedPath = path.join(stageDir, expectedFileName);
  let packedPath = expectedPath;
  if (!existsSync(expectedPath)) {
    const tarballs = readdirSync(stageDir).filter((entry) => entry.endsWith('.tgz'));
    if (tarballs.length !== 1) {
      fail(
        `npm pack in ${stageDir} did not produce ${expectedFileName} ` +
          `(found: ${tarballs.length > 0 ? tarballs.join(', ') : 'none'})`,
      );
    }
    packedPath = path.join(stageDir, tarballs[0]);
  }

  const destination = path.join(outDir, expectedFileName);
  // copyFileSync + rmSync instead of renameSync: the stage dir may live on another filesystem.
  copyFileSync(packedPath, destination);
  rmSync(packedPath, { force: true });

  return { pkg, manifest, stageDir, fileName: expectedFileName, filePath: destination };
}

function listTarball(tarballPath) {
  const output = runCommand(platformCommand('tar'), ['-tzf', tarballPath], repoRoot, {
    capture: true,
  });
  return output
    .split(/\r?\n/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function readTarballManifest(tarballPath) {
  const output = runCommand(
    platformCommand('tar'),
    ['-x', '-z', '-O', '-f', tarballPath, 'package/package.json'],
    repoRoot,
    { capture: true },
  );
  try {
    return JSON.parse(output);
  } catch (error) {
    fail(
      `Cannot parse packaged package.json inside ${path.basename(tarballPath)}: ${error.message}`,
    );
  }
}

function validateTarball(entry, options, packageVersions) {
  const { pkg, fileName, filePath } = entry;
  const entries = listTarball(filePath);

  const requiredEntries = [
    'package/package.json',
    ...pkg.requiredFiles.map((file) => `package/${file}`),
  ];
  for (const required of requiredEntries) {
    if (!entries.includes(required)) {
      fail(`Tarball ${fileName} is missing required entry ${required}`);
    }
  }

  const forbiddenPrefixes = [
    'package/src/',
    'package/test/',
    'package/tests/',
    'package/node_modules/',
  ];
  for (const forbidden of forbiddenPrefixes) {
    const offending = entries.find(
      (item) => item === forbidden.slice(0, -1) || item.startsWith(forbidden),
    );
    if (offending) {
      fail(`Tarball ${fileName} unexpectedly contains ${offending}`);
    }
  }

  const packagedManifest = readTarballManifest(filePath);
  if (packagedManifest.devDependencies !== undefined) {
    fail(`Tarball ${fileName} still contains devDependencies`);
  }
  if (JSON.stringify(packagedManifest).includes('workspace:')) {
    fail(`Tarball ${fileName} still contains a workspace: reference`);
  }
  for (const pkgPath of pkg.requiredPrefixes ?? []) {
    const expectedPrefix = `package/${pkgPath.replace(/^\.\//, '')}`;
    if (!entries.some((item) => item.startsWith(expectedPrefix))) {
      fail(`Tarball ${fileName} is missing required entry prefix ${expectedPrefix}`);
    }
  }

  const sourceDependencies = entry.manifest.dependencies ?? {};
  for (const [dependency, spec] of Object.entries(sourceDependencies)) {
    if (typeof spec !== 'string' || !spec.startsWith('workspace:')) continue;
    const version = packageVersions.get(dependency);
    const expectedUrl = version ? releaseTarballUrl(options, dependency, version) : null;
    const actual = packagedManifest.dependencies?.[dependency];
    if (!expectedUrl || actual !== expectedUrl) {
      fail(
        `Tarball ${fileName} dependency "${dependency}" is "${actual}", expected "${expectedUrl}"`,
      );
    }
  }
  if (pkg.dir === 'viewer') {
    const coreVersion = packageVersions.get(CORE_NAME);
    const expectedUrl = coreVersion ? releaseTarballUrl(options, CORE_NAME, coreVersion) : null;
    const actual = packagedManifest.dependencies?.[CORE_NAME];
    if (!expectedUrl || actual !== expectedUrl) {
      fail(
        `Tarball ${fileName} dependency "${CORE_NAME}" is "${actual}", expected "${expectedUrl}"`,
      );
    }
  }
}

function sha256File(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

function cleanOutputDir(outDir) {
  mkdirSync(outDir, { recursive: true });
  for (const entry of readdirSync(outDir)) {
    if (entry.endsWith('.tgz')) {
      rmSync(path.join(outDir, entry), { force: true });
    }
  }
}

function main() {
  const options = parseArgs(process.argv.slice(2));

  console.log(`Repository:  ${options.repo}`);
  console.log(`Release tag: ${options.tag}`);

  if (options.build) {
    buildPackages();
  } else {
    console.log('\nSkipping package builds (--no-build).');
  }

  const packageStates = PACKAGES.map((pkg) => {
    const state = readManifest(pkg);
    validateBuildOutputs(pkg, state.sourceDir);
    return { pkg, ...state };
  });

  const packageVersions = new Map(
    packageStates.map((state) => [state.pkg.name, state.manifest.version]),
  );
  const coreVersion = packageVersions.get(CORE_NAME);
  for (const state of packageStates) {
    const version = state.manifest.version;
    if (version !== coreVersion) {
      console.warn(
        `\nWARNING: ${CORE_NAME} is ${coreVersion} but ${state.pkg.name} is ${version}. ` +
          'Release dependency URLs fetch the core version; bump package versions together.',
      );
    }
  }

  const outDir = path.join(repoRoot, 'dist-packages');
  cleanOutputDir(outDir);

  const stageRoot = mkdtempSync(path.join(os.tmpdir(), 'map-packages-'));
  try {
    const packedEntries = [];
    for (const state of packageStates) {
      const staged = stagePackage(
        state.pkg,
        state.sourceDir,
        state.manifest,
        stageRoot,
        options,
        packageVersions,
      );
      const packed = packPackage(staged, outDir);
      validateTarball(packed, options, packageVersions);
      packedEntries.push({ ...packed, sha256: sha256File(packed.filePath) });
    }

    console.log('\nPacked packages:');
    for (const entry of packedEntries) {
      console.log(`- ${entry.fileName}`);
      console.log(`  path:   ${entry.filePath}`);
      console.log(`  sha256: ${entry.sha256}`);
    }
  } finally {
    rmSync(stageRoot, { recursive: true, force: true });
  }
}

try {
  main();
} catch (error) {
  if (error instanceof CliError) {
    console.error(`\nERROR: ${error.message}`);
    process.exit(1);
  }
  throw error;
}
