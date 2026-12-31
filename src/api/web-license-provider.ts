import { t } from '@/i18n';
import type { ActivationResult, LicenseState } from '../types/license';

const WEB_LICENSE_KEY = 'ams.webLicense.v1';
const WEB_TRIAL_DAYS = Number(import.meta.env.VITE_AMS_WEB_TRIAL_DAYS ?? 7);
const WEB_ACTIVATION_ENDPOINT = import.meta.env.VITE_AMS_WEB_LICENSE_ENDPOINT as string | undefined;

interface StoredWebLicense {
  trialStart: number;
  activation?: {
    license: NonNullable<LicenseState['license']>;
    expires: number;
    activatedAt: number;
  };
}

interface WebActivationResponse {
  ok: boolean;
  license?: NonNullable<LicenseState['license']>;
  expires?: number;
  errorCode?: ActivationResult['errorCode'];
  errorMessage?: string;
}

interface LoadedWebLicense {
  record: StoredWebLicense;
  needsWrite: boolean;
}

type WebLicenseListener = (state: LicenseState) => void;

const listeners = new Set<WebLicenseListener>();

function nowMs() {
  return Date.now();
}

function createInitialRecord(): StoredWebLicense {
  return { trialStart: nowMs() };
}

function readRecord(): LoadedWebLicense {
  try {
    const raw = localStorage.getItem(WEB_LICENSE_KEY);
    if (!raw) return { record: createInitialRecord(), needsWrite: true };
    const parsed = JSON.parse(raw) as Partial<StoredWebLicense>;
    if (typeof parsed.trialStart !== 'number') {
      return { record: createInitialRecord(), needsWrite: true };
    }
    return { record: parsed as StoredWebLicense, needsWrite: false };
  } catch {
    return { record: createInitialRecord(), needsWrite: true };
  }
}

function writeRecord(record: StoredWebLicense) {
  localStorage.setItem(WEB_LICENSE_KEY, JSON.stringify(record));
}

/**
 * Read the persisted record, writing localStorage only when a fresh record is
 * created (or a malformed one is healed). Repeated getState/poll reads no
 * longer rewrite storage every time.
 */
function ensureRecord(): StoredWebLicense {
  const { record, needsWrite } = readRecord();
  if (!needsWrite) return record;
  try {
    writeRecord(record);
  } catch {
    // Storage can be unavailable (private mode / quota). Keep the in-memory
    // record so the current session still has a coherent trial start.
  }
  return record;
}

function resolveState(record: StoredWebLicense): LicenseState {
  return buildActivatedState(record) ?? buildTrialState(record);
}

function notify(state: LicenseState): void {
  for (const listener of Array.from(listeners)) {
    try {
      listener(state);
    } catch {
      // A broken subscriber must not prevent activation from completing.
    }
  }
}

function machineCode(): string {
  return 'WEB-BROWSER';
}

function buildTrialState(record: StoredWebLicense, now = nowMs()): LicenseState {
  const trialEnd = record.trialStart + WEB_TRIAL_DAYS * 24 * 60 * 60 * 1000;
  const remainingMs = trialEnd - now;
  const hoursRemaining = Math.max(0, Math.ceil(remainingMs / (60 * 60 * 1000)));
  const expired = remainingMs <= 0;

  return {
    status: expired ? 'expired_trial' : 'trial',
    canEdit: !expired,
    machineCode: machineCode(),
    trialStart: record.trialStart,
    trialEnd,
    daysRemaining: expired ? 0 : Math.ceil(hoursRemaining / 24),
    hoursRemaining,
    license: null,
    checkedAt: now,
    reason: expired
      ? t('editor.webLicense.reason.trialExpired')
      : t('editor.webLicense.reason.trialManaged'),
  };
}

function buildActivatedState(record: StoredWebLicense, now = nowMs()): LicenseState | null {
  if (!record.activation) return null;
  const { activation } = record;
  const expires = activation.expires;
  const remainingMs = expires === 0 ? Number.POSITIVE_INFINITY : expires - now;
  const expired = expires !== 0 && remainingMs <= 0;
  const hoursRemaining =
    expires === 0 ? null : Math.max(0, Math.ceil(remainingMs / (60 * 60 * 1000)));

  return {
    status: expired ? 'expired_license' : 'activated',
    canEdit: !expired,
    machineCode: machineCode(),
    trialStart: record.trialStart,
    trialEnd: record.trialStart + WEB_TRIAL_DAYS * 24 * 60 * 60 * 1000,
    daysRemaining: hoursRemaining === null ? null : Math.ceil(hoursRemaining / 24),
    hoursRemaining,
    license: activation.license,
    checkedAt: now,
    reason: expired
      ? t('editor.webLicense.reason.licenseExpired')
      : t('editor.webLicense.reason.licenseActivated'),
  };
}

async function requestWebActivation(code: string): Promise<WebActivationResponse> {
  if (!WEB_ACTIVATION_ENDPOINT) {
    return {
      ok: false,
      errorCode: 'unknown',
      errorMessage: t('editor.webLicense.error.endpointMissing'),
    };
  }

  let response: Response;
  try {
    response = await fetch(WEB_ACTIVATION_ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code, machineCode: machineCode() }),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      errorCode: 'unknown',
      errorMessage: t('editor.webLicense.error.requestFailed', { message }),
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      errorCode: 'unknown',
      errorMessage: t('editor.webLicense.error.serverStatus', { status: response.status }),
    };
  }

  try {
    const body: unknown = await response.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return {
        ok: false,
        errorCode: 'unknown',
        errorMessage: t('editor.webLicense.error.invalidResponse'),
      };
    }
    return body as WebActivationResponse;
  } catch {
    return {
      ok: false,
      errorCode: 'unknown',
      errorMessage: t('editor.webLicense.error.invalidJson'),
    };
  }
}

export const webLicenseProvider = {
  getState(): Promise<LicenseState> {
    const record = ensureRecord();
    return Promise.resolve(resolveState(record));
  },

  getMachineCode(): Promise<string> {
    return Promise.resolve(machineCode());
  },

  async activate(code: string): Promise<ActivationResult> {
    const record = ensureRecord();
    const result = await requestWebActivation(code);
    if (!result.ok || !result.license) {
      return {
        ok: false,
        state: resolveState(record),
        errorCode: result.errorCode ?? 'unknown',
        errorMessage: result.errorMessage ?? t('editor.webLicense.error.activationFailed'),
      };
    }

    const expires = result.expires ?? result.license.expires;
    const next: StoredWebLicense = {
      ...record,
      activation: {
        license: { ...result.license, expires },
        expires,
        activatedAt: nowMs(),
      },
    };
    try {
      writeRecord(next);
    } catch {
      return {
        ok: false,
        state: resolveState(record),
        errorCode: 'storage_error',
        errorMessage: t('editor.webLicense.error.persistFailed'),
      };
    }
    const state = resolveState(next);
    notify(state);
    return { ok: true, state };
  },

  deactivate(): Promise<LicenseState> {
    const record = ensureRecord();
    const next: StoredWebLicense = { trialStart: record.trialStart };
    writeRecord(next);
    const state = resolveState(next);
    notify(state);
    return Promise.resolve(state);
  },

  onChange(handler: WebLicenseListener): () => void {
    listeners.add(handler);
    return () => {
      listeners.delete(handler);
    };
  },
};
