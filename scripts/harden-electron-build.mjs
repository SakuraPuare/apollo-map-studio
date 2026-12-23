#!/usr/bin/env node
import { createCipheriv, createHash, randomBytes } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  encryptedPrefix,
  integrityModuleName,
  protectedModuleRelPaths,
} from './electron-hardening-shared.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function createHardeningContext(options = {}) {
  const repoRoot = options.repoRoot
    ? path.resolve(options.repoRoot)
    : path.resolve(__dirname, '..');
  const distElectronDir = options.distElectronDir
    ? path.resolve(options.distElectronDir)
    : path.join(repoRoot, 'dist-electron');
  const distDir = options.distDir ? path.resolve(options.distDir) : path.join(repoRoot, 'dist');
  const mainPath = path.join(distElectronDir, 'main.cjs');
  const integrityPath = path.join(distElectronDir, integrityModuleName);

  return { repoRoot, distElectronDir, distDir, mainPath, integrityPath };
}

function assertBuildOutput(context) {
  if (!existsSync(context.mainPath)) {
    throw new Error(
      'dist-electron/main.cjs is missing. Run `tsc -p tsconfig.electron.json` first.',
    );
  }
}

function toPosix(p) {
  return p.split(path.sep).join('/');
}

function walkFiles(rootDir) {
  if (!existsSync(rootDir)) return [];
  const out = [];
  const stack = [rootDir];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const abs = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(abs);
      } else if (entry.isFile()) {
        out.push(abs);
      }
    }
  }
  return out.sort();
}

function sha256File(absPath) {
  return createHash('sha256').update(readFileSync(absPath)).digest('hex');
}

function assertNoSourceMaps(context) {
  const files = [...walkFiles(context.distElectronDir), ...walkFiles(context.distDir)];
  const mapFiles = files.filter((file) => file.endsWith('.map'));
  if (mapFiles.length > 0) {
    throw new Error(`Release hardening refuses to ship sourcemaps:\n${mapFiles.join('\n')}`);
  }

  const jsFiles = files.filter((file) => /\.(?:cjs|mjs|js|html|css)$/.test(file));
  const sourceMapReferences = jsFiles.filter((file) =>
    readFileSync(file, 'utf8').includes('sourceMappingURL='),
  );
  if (sourceMapReferences.length > 0) {
    throw new Error(
      `Release hardening refuses to ship sourceMappingURL references:\n${sourceMapReferences.join('\n')}`,
    );
  }
}

function makeKeyParts(key) {
  const mask = randomBytes(key.length);
  const masked = Buffer.alloc(key.length);
  for (let i = 0; i < key.length; i += 1) masked[i] = key[i] ^ mask[i];
  return { mask: [...mask], masked: [...masked] };
}

function encryptModule(context, relPath, key) {
  const absPath = path.join(context.distElectronDir, relPath);
  if (!existsSync(absPath)) {
    throw new Error(`Protected Electron module is missing: ${relPath}`);
  }

  const source = readFileSync(absPath, 'utf8');
  if (source.startsWith(encryptedPrefix)) {
    throw new Error(`${relPath} is already hardened. Re-run the Electron TypeScript build first.`);
  }

  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(relPath, 'utf8'));
  const ciphertext = Buffer.concat([cipher.update(source, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  const sealed = Buffer.concat([iv, tag, ciphertext]).toString('base64');
  writeFileSync(absPath, `${encryptedPrefix}${sealed}\n`, 'utf8');
  return relPath;
}

function loaderBootstrap(protectedRelPaths, keyParts) {
  return `
;(() => {
  const fs = require('node:fs');
  const path = require('node:path');
  const Module = require('node:module');
  const crypto = require('node:crypto');
  const protectedModules = new Set(${JSON.stringify(protectedRelPaths)});
  const prefix = ${JSON.stringify(encryptedPrefix)};
  const mask = Buffer.from(${JSON.stringify(keyParts.mask)});
  const masked = Buffer.from(${JSON.stringify(keyParts.masked)});
  const key = Buffer.alloc(mask.length);
  for (let i = 0; i < mask.length; i += 1) key[i] = mask[i] ^ masked[i];
  const originalCjsLoader = Module._extensions['.cjs'] || Module._extensions['.js'];
  if (typeof originalCjsLoader !== 'function') {
    throw new Error('No CommonJS loader available for Electron hardened modules');
  }
  Module._extensions['.cjs'] = function hardenedCjsLoader(mod, filename) {
    const rel = path.relative(__dirname, filename).split(path.sep).join('/');
    if (!protectedModules.has(rel)) return originalCjsLoader(mod, filename);
    const raw = fs.readFileSync(filename, 'utf8');
    if (!raw.startsWith(prefix)) throw new Error('Protected Electron module is not sealed: ' + rel);
    const blob = Buffer.from(raw.slice(prefix.length).trim(), 'base64');
    const iv = blob.subarray(0, 12);
    const tag = blob.subarray(12, 28);
    const ciphertext = blob.subarray(28);
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAAD(Buffer.from(rel, 'utf8'));
    decipher.setAuthTag(tag);
    const source = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
    return mod._compile(source, filename);
  };
})();
;(() => {
  const integrity = require('./${integrityModuleName}');
  const appRoot = require('node:path').join(__dirname, '..');
  // Fail closed synchronously for tampered critical code (loader + sealed
  // modules), then verify the whole packaged tree asynchronously so startup
  // does not hash every renderer asset before the window can appear.
  integrity.verifyCritical(appRoot);
  setImmediate(() => {
    integrity.verifyAsync(appRoot).catch((error) => {
      const message = error && error.message ? error.message : String(error);
      console.error('[electron integrity] ' + message);
      process.exit(1);
    });
  });
})();
`;
}

function injectMainBootstrap(context, encryptedRelPaths, keyParts) {
  const original = readFileSync(context.mainPath, 'utf8');
  if (original.includes(integrityModuleName)) {
    throw new Error('dist-electron/main.cjs is already hardened. Re-run tsc before hardening.');
  }
  const bootstrap = loaderBootstrap(encryptedRelPaths, keyParts);
  writeFileSync(context.mainPath, `${bootstrap}\n${original}`, 'utf8');
}

function manifestFiles(context) {
  const files = [...walkFiles(context.distElectronDir), ...walkFiles(context.distDir)].filter(
    (absPath) => {
      if (absPath === context.integrityPath) return false;
      if (absPath.endsWith('.map')) return false;
      return statSync(absPath).isFile();
    },
  );

  const manifest = {};
  for (const absPath of files) {
    manifest[toPosix(path.relative(context.repoRoot, absPath))] = sha256File(absPath);
  }
  return manifest;
}

function writeIntegrityModule(context, manifest, criticalFiles) {
  const source = `'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const MANIFEST = Object.freeze(${JSON.stringify(manifest, null, 2)});
const CRITICAL_FILES = Object.freeze(${JSON.stringify(criticalFiles, null, 2)});

function sha256(absPath) {
  return crypto.createHash('sha256').update(fs.readFileSync(absPath)).digest('hex');
}

async function sha256Async(absPath) {
  return crypto.createHash('sha256').update(await fs.promises.readFile(absPath)).digest('hex');
}

function walkFiles(rootDir) {
  if (!fs.existsSync(rootDir)) return [];
  const out = [];
  const stack = [rootDir];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const abs = path.join(current, entry.name);
      if (entry.isDirectory()) stack.push(abs);
      else if (entry.isFile()) out.push(abs);
    }
  }
  return out.sort();
}

async function walkFilesAsync(rootDir) {
  if (!fs.existsSync(rootDir)) return [];
  const out = [];
  const stack = [rootDir];
  while (stack.length > 0) {
    const current = stack.pop();
    const entries = await fs.promises.readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      const abs = path.join(current, entry.name);
      if (entry.isDirectory()) stack.push(abs);
      else if (entry.isFile()) out.push(abs);
    }
  }
  return out.sort();
}

function toPosix(p) {
  return p.split(path.sep).join('/');
}

function manifestEligibleFiles(appRoot) {
  return [
    ...walkFiles(path.join(appRoot, 'dist-electron')),
    ...walkFiles(path.join(appRoot, 'dist')),
  ]
    .map((absPath) => toPosix(path.relative(appRoot, absPath)))
    .filter(
      (relPath) =>
        relPath !== 'dist-electron/${integrityModuleName}' && !relPath.endsWith('.map'),
    )
    .sort();
}

async function manifestEligibleFilesAsync(appRoot) {
  return [
    ...(await walkFilesAsync(path.join(appRoot, 'dist-electron'))),
    ...(await walkFilesAsync(path.join(appRoot, 'dist'))),
  ]
    .map((absPath) => toPosix(path.relative(appRoot, absPath)))
    .filter(
      (relPath) =>
        relPath !== 'dist-electron/${integrityModuleName}' && !relPath.endsWith('.map'),
    )
    .sort();
}

function assertManifestMatches(expected, actual) {
  const expectedSet = new Set(expected);
  const actualSet = new Set(actual);
  const missing = [...actual].filter((relPath) => !expectedSet.has(relPath));
  if (missing.length > 0) {
    throw new Error('Integrity manifest is missing packaged files:\\n' + missing.join('\\n'));
  }
  const stale = [...expectedSet].filter((relPath) => !actualSet.has(relPath));
  if (stale.length > 0) {
    throw new Error('Integrity manifest references missing packaged files:\\n' + stale.join('\\n'));
  }
}

function verifyOne(appRoot, relPath, expected) {
  const absPath = path.join(appRoot, relPath);
  if (!fs.existsSync(absPath)) {
    throw new Error('Packaged file is missing: ' + relPath);
  }
  const actual = sha256(absPath);
  if (actual !== expected) {
    throw new Error('Packaged file integrity mismatch: ' + relPath);
  }
}

async function verifyOneAsync(appRoot, relPath, expected) {
  let actual;
  try {
    actual = await sha256Async(path.join(appRoot, relPath));
  } catch {
    throw new Error('Packaged file is missing: ' + relPath);
  }
  if (actual !== expected) {
    throw new Error('Packaged file integrity mismatch: ' + relPath);
  }
}

function criticalEntry(relPath) {
  if (!Object.prototype.hasOwnProperty.call(MANIFEST, relPath)) {
    throw new Error('Integrity manifest has no entry for critical file: ' + relPath);
  }
  return MANIFEST[relPath];
}

function verifyCritical(appRoot) {
  for (const relPath of CRITICAL_FILES) {
    verifyOne(appRoot, relPath, criticalEntry(relPath));
  }
}

function verify(appRoot) {
  assertManifestMatches(Object.keys(MANIFEST), manifestEligibleFiles(appRoot));
  for (const [relPath, expected] of Object.entries(MANIFEST)) {
    verifyOne(appRoot, relPath, expected);
  }
}

async function verifyAsync(appRoot) {
  assertManifestMatches(Object.keys(MANIFEST), await manifestEligibleFilesAsync(appRoot));
  for (const [relPath, expected] of Object.entries(MANIFEST)) {
    await verifyOneAsync(appRoot, relPath, expected);
  }
}

module.exports = { CRITICAL_FILES, MANIFEST, verify, verifyAsync, verifyCritical };
`;
  writeFileSync(context.integrityPath, source, 'utf8');
}

export function hardenElectronBuild(options = {}) {
  const context = createHardeningContext(options);

  assertBuildOutput(context);
  assertNoSourceMaps(context);

  const key = randomBytes(32);
  const encryptedRelPaths = protectedModuleRelPaths.map((relPath) =>
    encryptModule(context, relPath, key),
  );
  const keyParts = makeKeyParts(key);

  injectMainBootstrap(context, encryptedRelPaths, keyParts);
  const manifest = manifestFiles(context);
  const criticalFiles = [
    'dist-electron/main.cjs',
    ...protectedModuleRelPaths.map((relPath) => `dist-electron/${relPath}`),
  ];
  writeIntegrityModule(context, manifest, criticalFiles);

  console.log(
    `[electron hardening] encrypted ${encryptedRelPaths.length} modules and wrote ${path.relative(
      context.repoRoot,
      context.integrityPath,
    )}`,
  );

  return {
    encryptedRelPaths,
    integrityPath: context.integrityPath,
    manifest,
  };
}

function main() {
  hardenElectronBuild();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}

export {
  createHardeningContext,
  encryptedPrefix,
  integrityModuleName,
  loaderBootstrap,
  manifestFiles,
  protectedModuleRelPaths,
};
