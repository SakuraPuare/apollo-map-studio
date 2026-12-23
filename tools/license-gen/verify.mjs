#!/usr/bin/env node
/**
 * Offline verifier — sanity-check a generated activation code against
 * the bundled public key without launching the desktop app.
 *
 *   node tools/license-gen/verify.mjs \
 *       --code "$(cat code.txt)" [--key tools/license-gen/keys/public.pem]
 *
 * If --key is omitted the script will read the embedded public key from
 * electron/license/public-key.cts so it tests the *exact* trust anchor
 * the shipped app will use.
 */

import { createPublicKey, verify as edVerify } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TOKEN_PREFIX = 'APMS1';
const EMBEDDED_PATH = path.resolve(__dirname, '..', '..', 'electron', 'license', 'public-key.cts');

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    const value = argv[i + 1];
    if (value === undefined || value.startsWith('--')) {
      out[key] = true;
      continue;
    }
    out[key] = value;
    i += 1;
  }
  return out;
}

function fromB64url(str) {
  if (!/^[A-Za-z0-9_-]+$/.test(str)) throw new Error('invalid base64url');
  const pad = (4 - (str.length % 4)) % 4;
  return Buffer.from(str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(pad), 'base64');
}

const MACHINE_CODE_RE = /^[A-Z0-9]{4}(-[A-Z0-9]{4}){3}$/;
const MAX_STRING_FIELD = 256;

function isValidPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return false;
  if (payload.v !== 1) return false;
  if (
    typeof payload.lic !== 'string' ||
    typeof payload.machine !== 'string' ||
    typeof payload.issued !== 'number' ||
    typeof payload.expires !== 'number' ||
    typeof payload.nonce !== 'string'
  ) {
    return false;
  }
  if (payload.lic.trim().length === 0 || payload.lic.length > MAX_STRING_FIELD) return false;
  if (!MACHINE_CODE_RE.test(payload.machine)) return false;
  if (!Number.isSafeInteger(payload.issued) || payload.issued < 0) return false;
  if (!Number.isSafeInteger(payload.expires) || payload.expires < 0) return false;
  if (payload.expires !== 0 && payload.expires <= payload.issued) return false;
  if (!/^[a-fA-F0-9]{16,128}$/.test(payload.nonce)) return false;
  if (
    payload.name !== undefined &&
    (typeof payload.name !== 'string' || payload.name.length > MAX_STRING_FIELD)
  ) {
    return false;
  }
  if (payload.features !== undefined) {
    if (!Array.isArray(payload.features) || payload.features.length > 64) return false;
    if (
      payload.features.some(
        (feature) =>
          typeof feature !== 'string' ||
          feature.length === 0 ||
          feature.length > 64 ||
          !/^[a-zA-Z0-9:_-]+$/.test(feature),
      )
    ) {
      return false;
    }
  }
  return true;
}

const args = parseArgs(process.argv.slice(2));
const code = (args.code ?? args.c ?? '').toString().trim();
if (!code) {
  console.error('usage: verify.mjs --code <APMS1.…>');
  process.exit(1);
}
const parts = code.split('.');
if (parts.length !== 3 || parts[0] !== TOKEN_PREFIX || !parts[1] || !parts[2]) {
  console.error('invalid token format');
  process.exit(2);
}

let publicPem;
try {
  if (args.key) {
    publicPem = readFileSync(path.resolve(args.key), 'utf8');
  } else {
    const src = readFileSync(EMBEDDED_PATH, 'utf8');
    const m = src.match(/LICENSE_PUBLIC_KEY_PEM = `([\s\S]*?)`/);
    if (!m) {
      console.error('cannot extract embedded key');
      process.exit(3);
    }
    publicPem = m[1];
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(3);
}
let publicKey;
try {
  publicKey = createPublicKey({ key: publicPem, format: 'pem' });
} catch (error) {
  console.error(`invalid public key: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(3);
}

const payload = (() => {
  try {
    return JSON.parse(fromB64url(parts[1]).toString('utf8'));
  } catch {
    return null;
  }
})();

const signatureValid = (() => {
  try {
    const signature = fromB64url(parts[2]);
    if (signature.length !== 64) return false;
    return edVerify(null, Buffer.from(parts[1], 'utf8'), publicKey, signature);
  } catch {
    return false;
  }
})();
const valid = signatureValid && isValidPayload(payload);
console.log(JSON.stringify({ valid, payload }, null, 2));
process.exit(valid ? 0 : 4);
