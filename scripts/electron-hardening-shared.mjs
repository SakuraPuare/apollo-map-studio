/**
 * Shared configuration for the Electron build hardening and verification
 * scripts. Keeping the sealed-module list and encryption prefix in one place
 * prevents the two scripts from drifting apart.
 */

export const encryptedPrefix = '/* APMS_ENC_V1 */\n';
export const integrityModuleName = 'ams-integrity.cjs';

export const protectedModuleRelPaths = [
  'access-guard-runtime.cjs',
  'license/crypto.cjs',
  'license/machine-id.cjs',
  'license/manager.cjs',
  'license/public-key.cjs',
  'license/replay-policy.cjs',
  'license/storage.cjs',
  'license/time-guard.cjs',
  'license/types.cjs',
];

export const plaintextMarkers = [
  'ACCESS_GUARD_BLOCKLIST',
  'LICENSE_PUBLIC_KEY_PEM',
  'function parseToken',
  'function verifyToken',
  'checkAccessGuardAccess',
  'class LicenseManager',
  'class LicenseStorage',
  'class TimeGuard',
  'isLicenseExpiryDowngrade',
  'collectSignals',
  'computeMachineCode',
];
