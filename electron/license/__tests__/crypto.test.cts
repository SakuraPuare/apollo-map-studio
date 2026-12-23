import { createPrivateKey, randomBytes, sign as edSign } from 'node:crypto';
import assert from 'node:assert/strict';
import Module, { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';

import { b64url, parseToken, safeEqual, verifyToken } from '../crypto.cjs';
import type { LicensePayload } from '../types.cjs';

type ModuleWithLoad = typeof Module & {
  _load(request: string, parent: NodeJS.Module | null, isMain: boolean): unknown;
};

const VALID_MACHINE = 'A6N0-SMBW-ENSG-SDGT';
const ISSUED = Date.parse('2026-05-05T00:00:00.000Z');
const loadCjs = createRequire(__filename);
const cryptoPath = loadCjs.resolve(path.resolve(__dirname, '..', 'crypto.cjs'));
const moduleWithLoad = Module as ModuleWithLoad;

const FIXTURE_PUBLIC_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEANhJ5DZIbWNPgm/b3QfOOmdqnJoU7GHtLQ4ve3b8tI2I=
-----END PUBLIC KEY-----
`;
const FIXTURE_PRIVATE_KEY_PEM = `-----BEGIN PRIVATE KEY-----
MC4CAQAwBQYDK2VwBCIEIEJ4L7s2lXHep/Slj9tN44LNRveYxS83AtScGMQ9mNuH
-----END PRIVATE KEY-----
`;

function tokenFor(payload: Record<string, unknown>, sig = randomBytes(64)): string {
  const fullPayload = {
    v: 1,
    lic: 'LIC-SECURITY-001',
    machine: VALID_MACHINE,
    issued: ISSUED,
    expires: ISSUED + 365 * 24 * 60 * 60 * 1000,
    nonce: '0123456789abcdef0123456789abcdef',
    ...payload,
  };
  return `APMS1.${b64url(Buffer.from(JSON.stringify(fullPayload), 'utf8'))}.${b64url(sig)}`;
}

function fixturePayload(overrides: Partial<LicensePayload> = {}): LicensePayload {
  return {
    v: 1,
    lic: 'LIC-FIXTURE-001',
    machine: VALID_MACHINE,
    issued: ISSUED,
    expires: ISSUED + 365 * 24 * 60 * 60 * 1000,
    nonce: '0123456789abcdef0123456789abcdef',
    name: 'Fixture User',
    features: ['draw', 'export'],
    ...overrides,
  };
}

test('license token parser accepts well-formed payloads but verifyToken rejects unsigned tokens', () => {
  const parsed = parseToken(tokenFor({}));

  assert.equal(parsed?.payload.lic, 'LIC-SECURITY-001');
  assert.equal(parsed ? verifyToken(parsed) : true, false);
});

test('license token parser verifies tokens signed by a fixture Ed25519 key', () => {
  const originalLoad = moduleWithLoad._load;
  moduleWithLoad._load = function patchedLoad(
    request: string,
    parent: NodeJS.Module | null,
    isMain: boolean,
  ) {
    if (request === './public-key.cjs') {
      return {
        APP_PEPPER: 'apms.test.fixture-pepper',
        LICENSE_PUBLIC_KEY_PEM: FIXTURE_PUBLIC_KEY_PEM,
        TOKEN_PREFIX: 'APMS1',
      };
    }
    return originalLoad.call(this, request, parent, isMain);
  };

  try {
    delete loadCjs.cache[cryptoPath];
    const crypto = loadCjs(cryptoPath) as typeof import('../crypto.cjs');
    const payload = fixturePayload();
    const body = crypto.b64url(Buffer.from(JSON.stringify(payload), 'utf8'));
    const privateKey = createPrivateKey({ key: FIXTURE_PRIVATE_KEY_PEM, format: 'pem' });
    const signature = crypto.b64url(edSign(null, Buffer.from(body, 'utf8'), privateKey));
    const token = `APMS1.${body}.${signature}`;
    const parsed = crypto.parseToken(token);

    assert.deepEqual(parsed?.payload, payload);
    assert.equal(parsed ? crypto.verifyToken(parsed) : false, true);

    const [, , sigB64] = token.split('.');
    assert.ok(sigB64, 'fixture token includes a signature segment');
    const tamperedPayload = fixturePayload({ name: 'Tampered User' });
    const tamperedToken = `APMS1.${crypto.b64url(
      Buffer.from(JSON.stringify(tamperedPayload), 'utf8'),
    )}.${sigB64}`;
    const tampered = crypto.parseToken(tamperedToken);

    assert.notEqual(tampered, null);
    assert.equal(tampered ? crypto.verifyToken(tampered) : true, false);
  } finally {
    moduleWithLoad._load = originalLoad;
    delete loadCjs.cache[cryptoPath];
  }
});

test('license token parser rejects non-canonical machine codes', () => {
  assert.equal(parseToken(tokenFor({ machine: 'WEB-BROWSER' })), null);
  assert.equal(parseToken(tokenFor({ machine: 'A6N0-SMBW-ENSG-SDG!' })), null);
});

test('license token parser rejects invalid expiry windows', () => {
  assert.equal(parseToken(tokenFor({ expires: -1 })), null);
  assert.equal(parseToken(tokenFor({ expires: Number.NaN })), null);
  assert.equal(parseToken(tokenFor({ expires: ISSUED })), null);
  assert.equal(parseToken(tokenFor({ expires: ISSUED - 1 })), null);
  assert.notEqual(parseToken(tokenFor({ expires: 0 })), null);
});

test('license token parser rejects oversized or unsafe optional fields', () => {
  assert.equal(parseToken(tokenFor({ lic: '' })), null);
  assert.equal(parseToken(tokenFor({ nonce: '../not-a-nonce' })), null);
  assert.equal(parseToken(tokenFor({ name: 'x'.repeat(257) })), null);
  assert.equal(parseToken(tokenFor({ name: null })), null);
  assert.equal(parseToken(tokenFor({ name: 123 })), null);
  assert.equal(parseToken(tokenFor({ name: {} })), null);
  assert.notEqual(parseToken(tokenFor({ features: ['draw', 'export'] })), null);
  assert.equal(parseToken(tokenFor({ features: ['draw', '../../escape'] })), null);
  assert.equal(
    parseToken(tokenFor({ features: Array.from({ length: 65 }, (_, i) => `f${i}`) })),
    null,
  );
});

test('verifyToken rejects malformed framing and signatures with the wrong length', () => {
  assert.equal(parseToken('APMS1.not-json.signature'), null);
  assert.equal(parseToken(`APMS1.${b64url(Buffer.from('{}'))}.sig!nature`), null);
  assert.equal(parseToken(`APMS1.${b64url(Buffer.from('{}'))}.sig=nature`), null);

  const parsed = parseToken(tokenFor({}, randomBytes(63)));
  assert.notEqual(parsed, null);
  assert.equal(parsed ? verifyToken(parsed) : true, false);
});

test('parseToken rejects future token prefixes until the signing input is migrated', () => {
  const token = tokenFor({});
  const futurePrefixToken = token.replace(/^APMS1\./, 'APMS2.');

  assert.notEqual(parseToken(token), null);
  assert.equal(parseToken(futurePrefixToken), null);
});

test('safeEqual returns false instead of throwing for different UTF-8 byte lengths', () => {
  assert.equal(safeEqual('a', 'é'), false);
  assert.equal(safeEqual('é', 'é'), true);
});
