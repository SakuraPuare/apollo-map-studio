import { TriangleAlert, Shield, Clock, KeyRound } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { t, useTranslation } from '@/i18n';
import { useLicenseStore } from '@/stores/licenseStore';
import type { LicenseState } from '@/api/license-bridge';

const STATUS_TONE: Record<string, { bg: string; border: string; text: string; icon: LucideIcon }> =
  {
    activated: {
      bg: 'bg-success/10',
      border: 'border-success/30',
      text: 'text-success',
      icon: Shield,
    },
    trial: {
      bg: 'bg-primary/10',
      border: 'border-primary/30',
      text: 'text-primary',
      icon: Clock,
    },
    expired_trial: {
      bg: 'bg-warning/15',
      border: 'border-warning/40',
      text: 'text-warning',
      icon: TriangleAlert,
    },
    expired_license: {
      bg: 'bg-warning/15',
      border: 'border-warning/40',
      text: 'text-warning',
      icon: TriangleAlert,
    },
    tampered: {
      bg: 'bg-danger/15',
      border: 'border-danger/40',
      text: 'text-danger',
      icon: TriangleAlert,
    },
    machine_mismatch: {
      bg: 'bg-danger/15',
      border: 'border-danger/40',
      text: 'text-danger',
      icon: TriangleAlert,
    },
    invalid: {
      bg: 'bg-danger/15',
      border: 'border-danger/40',
      text: 'text-danger',
      icon: TriangleAlert,
    },
    not_started: {
      bg: 'bg-surface-active',
      border: 'border-border',
      text: 'text-fg',
      icon: Clock,
    },
  };

/**
 * Top-of-window banner. Trial mode shows quietly only when remaining time
 * is short; expired / tampered states render a hard-to-miss read-only
 * banner with an "Activate" button.
 */
function isActivatedExpiring(state: LicenseState): boolean {
  return state.status === 'activated' && state.daysRemaining !== null && state.daysRemaining <= 14;
}

function shouldHideBanner(state: LicenseState): boolean {
  if (state.status === 'trial') {
    return state.daysRemaining !== null && state.daysRemaining > 3;
  }
  if (state.status !== 'activated') return false;
  if (state.license?.expires === 0) return true;
  return state.daysRemaining === null || state.daysRemaining > 14;
}

function bannerMessage(state: LicenseState): string {
  switch (state.status) {
    case 'trial':
      return state.hoursRemaining !== null && state.hoursRemaining <= 24
        ? t('license.banner.trialEndsHours', { hours: state.hoursRemaining })
        : t('license.banner.trialDays', { days: state.daysRemaining ?? 0 });
    case 'activated':
      return state.daysRemaining !== null
        ? t('license.banner.licensedDays', { days: state.daysRemaining })
        : t('license.banner.licensedPerpetual');
    case 'expired_trial':
      return t('license.banner.expiredTrial');
    case 'expired_license':
      return t('license.banner.expiredLicense');
    case 'machine_mismatch':
      return t('license.banner.machineMismatch');
    case 'tampered':
      return t('license.banner.tampered');
    case 'invalid':
      return t('license.banner.invalid');
    case 'not_started':
      return t('license.banner.notStarted');
    default:
      return state.reason;
  }
}

function shouldShowAction(state: LicenseState): boolean {
  return !state.canEdit || state.status === 'trial' || isActivatedExpiring(state);
}

export function LicenseBanner() {
  useTranslation();
  const state = useLicenseStore((s) => s.state);
  const promptActivation = useLicenseStore((s) => s.promptActivation);

  if (shouldHideBanner(state)) return null;

  const tone = STATUS_TONE[state.status] ?? STATUS_TONE.trial!;
  const Icon = tone.icon;
  const message = bannerMessage(state);

  return (
    <div
      className={`flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-1.5 border-b ${tone.bg} ${tone.border} ${tone.text}`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 text-xs">
        <Icon className="size-3.5 shrink-0" />
        <span className="min-w-0 break-words">{message}</span>
      </div>
      {shouldShowAction(state) ? (
        <button
          type="button"
          onClick={() => promptActivation()}
          className="inline-flex shrink-0 items-center gap-1 px-2 py-0.5 text-[11px] rounded border border-border-strong hover:bg-surface-active"
        >
          <KeyRound className="size-3" />
          {state.status === 'activated'
            ? t('license.banner.manageLicense')
            : t('license.banner.activate')}
        </button>
      ) : null}
    </div>
  );
}
