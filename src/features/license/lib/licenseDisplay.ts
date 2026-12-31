import { t } from '@/i18n';
import type { LicenseState } from '@/api/license-bridge';

const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function getLicenseStatusLabel(state: LicenseState): string {
  switch (state.status) {
    case 'activated':
      return t('license.status.activated');
    case 'trial':
      return t('license.status.trial');
    case 'expired_trial':
      return t('license.status.expiredTrial');
    case 'expired_license':
      return t('license.status.expiredLicense');
    case 'machine_mismatch':
      return t('license.status.machineMismatch');
    case 'tampered':
      return t('license.status.tampered');
    case 'invalid':
      return t('license.status.invalid');
    case 'not_started':
      return t('license.status.pending');
    default:
      return state.status;
  }
}

export function formatLicenseShortStatus(state: LicenseState): string {
  if (state.status === 'activated') return t('license.short.licensed');
  if (state.status === 'trial') {
    return t('license.short.trial', { days: state.daysRemaining ?? 0 });
  }
  return t('license.short.readOnly');
}

export function formatLocalDateTime(value: number | null | undefined): string {
  if (!value || !Number.isFinite(value)) return t('license.never');
  const date = new Date(value);
  return [
    `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`,
    `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`,
  ].join(' ');
}

export function formatCountdownMs(ms: number): string {
  const totalSeconds = Number.isFinite(ms) ? Math.max(0, Math.ceil(ms / SECOND_MS)) : 0;
  const days = Math.floor(totalSeconds / (DAY_MS / SECOND_MS));
  const hours = Math.floor((totalSeconds % (DAY_MS / SECOND_MS)) / (HOUR_MS / SECOND_MS));
  const minutes = Math.floor((totalSeconds % (HOUR_MS / SECOND_MS)) / (MINUTE_MS / SECOND_MS));
  const seconds = totalSeconds % (MINUTE_MS / SECOND_MS);
  const clock = `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;

  return days > 0 ? `${t('license.daysShort', { days })} ${clock}` : clock;
}

function getLicenseExpiryTime(state: LicenseState): number | null {
  if (state.status === 'activated' || state.status === 'expired_license') {
    const expires = state.license?.expires;
    return expires && expires > 0 ? expires : null;
  }

  return state.trialEnd > 0 ? state.trialEnd : null;
}

function formatCountdownUntil(expiresAt: number | null | undefined, now: number): string {
  if (!expiresAt) return '';
  return formatCountdownMs(expiresAt - now);
}

function hasLicenseExpired(state: LicenseState, now: number): boolean {
  const expiresAt = getLicenseExpiryTime(state);
  return (
    state.status === 'expired_trial' ||
    state.status === 'expired_license' ||
    Boolean(expiresAt && now >= expiresAt)
  );
}

export function formatLicenseExpirySummary(state: LicenseState, now: number): string {
  if (state.status === 'activated' && state.license?.expires === 0) {
    return t('license.perpetual');
  }

  const expiresAt = getLicenseExpiryTime(state);
  if (!expiresAt) return state.reason || t('license.noExpiryReported');

  const expiry = formatLocalDateTime(expiresAt);
  if (hasLicenseExpired(state, now)) return t('license.expiredAt', { date: expiry });

  return t('license.expiresAt', {
    date: expiry,
    countdown: formatCountdownUntil(expiresAt, now),
  });
}
