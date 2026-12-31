import { useEffect, useRef, useState } from 'react';
import {
  FaBookOpen,
  FaCheck,
  FaCopy,
  FaKey,
  FaShield,
  FaTriangleExclamation,
  FaXmark,
} from 'react-icons/fa6';
import { useTranslation, type TranslationKey } from '@/i18n';
import { appBridge, type AppRuntimeInfo } from '@/api/app-bridge';
import {
  formatLicenseExpirySummary,
  formatLocalDateTime,
  getLicenseStatusLabel,
} from '@/features/license/lib/licenseDisplay';
import { useNow } from '@/hooks/useNow';
import { useLicenseStore } from '@/stores/licenseStore';

interface AboutDialogProps {
  open: boolean;
  onClose: () => void;
}

const LOADING_RUNTIME_INFO: AppRuntimeInfo = {
  name: 'Apollo Map Studio',
  productName: 'Apollo Map Studio',
  version: '...',
  platform: '...',
  runtime: 'web',
  docsAvailable: false,
  versions: {},
};

type VersionRowId = 'version' | 'runtime' | 'platform' | 'chrome' | 'electron' | 'node';

interface VersionRowDef {
  id: VersionRowId;
  labelKey: TranslationKey;
  value?: string;
}

function getVersionRows(
  runtimeInfo: AppRuntimeInfo,
  translate: (key: TranslationKey) => string,
): Array<VersionRowDef & { value: string }> {
  const rows: VersionRowDef[] = [
    { id: 'version', labelKey: 'dialogs.about.version', value: `v${runtimeInfo.version}` },
    {
      id: 'runtime',
      labelKey: 'dialogs.about.runtime',
      value:
        runtimeInfo.runtime === 'desktop'
          ? translate('dialogs.about.runtimeDesktop')
          : translate('dialogs.about.runtimeWeb'),
    },
    { id: 'platform', labelKey: 'dialogs.about.platform', value: runtimeInfo.platform },
    { id: 'chrome', labelKey: 'dialogs.about.chrome', value: runtimeInfo.versions.chrome },
    { id: 'electron', labelKey: 'dialogs.about.electron', value: runtimeInfo.versions.electron },
    { id: 'node', labelKey: 'dialogs.about.node', value: runtimeInfo.versions.node },
  ];
  return rows.filter((row): row is VersionRowDef & { value: string } => Boolean(row.value));
}

function VersionDetails({ runtimeInfo }: { runtimeInfo: AppRuntimeInfo }) {
  const { t } = useTranslation();
  const versionRows = getVersionRows(runtimeInfo, t);

  return (
    <section className="px-4 py-4 sm:px-5">
      <dl className="divide-y divide-white/10 border border-white/10 rounded bg-zinc-950/50">
        {versionRows.map((row) => (
          <div
            key={row.id}
            className="grid grid-cols-1 gap-1 px-3 py-2 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-3"
            data-testid={`about-version-row-${row.id}`}
          >
            <dt className="text-[11px] uppercase tracking-wider text-zinc-500">
              {t(row.labelKey)}
            </dt>
            <dd
              className="text-xs text-zinc-200 font-mono break-all"
              data-testid={`about-version-value-${row.id}`}
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function LicenseDetails() {
  const { t } = useTranslation();
  const state = useLicenseStore((s) => s.state);
  const initialized = useLicenseStore((s) => s.initialized);
  const promptActivation = useLicenseStore((s) => s.promptActivation);
  const now = useNow();
  const [copied, setCopied] = useState(false);
  const blocked = !state.canEdit;
  const StatusIcon = blocked ? FaTriangleExclamation : FaShield;
  const summary = formatLicenseExpirySummary(state, now);

  const copyMachineCode = async () => {
    try {
      await navigator.clipboard.writeText(state.machineCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="px-4 pb-4 sm:px-5">
      <div className="rounded border border-white/10 bg-zinc-950/50">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3 py-2 sm:gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <StatusIcon className={`size-3.5 ${blocked ? 'text-amber-300' : 'text-emerald-300'}`} />
            <div className="min-w-0">
              <h3 className="text-xs font-medium text-zinc-200">
                {t('dialogs.about.licenseSection')}
              </h3>
              <p className="truncate text-[11px] text-zinc-500">
                {initialized ? summary : t('dialogs.about.checkingLicense')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={promptActivation}
            className="inline-flex shrink-0 items-center gap-1.5 rounded border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs text-cyan-200 hover:bg-cyan-500/20"
          >
            <FaKey className="size-3" />
            {state.status === 'activated'
              ? t('dialogs.about.manageLicense')
              : t('dialogs.about.activate')}
          </button>
        </div>

        <dl className="divide-y divide-white/10">
          <LicenseRow
            id="status"
            labelKey="dialogs.about.status"
            value={getLicenseStatusLabel(state)}
          />
          <LicenseRow
            id="access"
            labelKey="dialogs.about.access"
            value={state.canEdit ? t('dialogs.about.editingEnabled') : t('dialogs.about.readOnly')}
          />
          <LicenseRow id="trial-expiry" labelKey="dialogs.about.trialExpiry" value={summary} />
          {state.license ? (
            <>
              <LicenseRow
                id="license-name"
                labelKey="dialogs.about.licenseName"
                value={state.license.name || t('dialogs.about.unnamedLicense')}
              />
              <LicenseRow
                id="license-id"
                labelKey="dialogs.about.licenseId"
                value={state.license.id}
                mono
              />
              <LicenseRow
                id="issued"
                labelKey="dialogs.about.issued"
                value={formatLocalDateTime(state.license.issued)}
              />
            </>
          ) : null}
          <div
            className="grid grid-cols-1 gap-2 px-3 py-2 sm:grid-cols-[8rem_minmax(0,1fr)_max-content] sm:items-center sm:gap-3"
            data-testid="about-license-row-device-code"
          >
            <dt className="text-[11px] uppercase tracking-wider text-zinc-500">
              {t('dialogs.about.deviceCode')}
            </dt>
            <dd
              className="min-w-0 break-all font-mono text-xs text-zinc-200"
              data-testid="about-license-value-device-code"
            >
              {state.machineCode || t('dialogs.about.checking')}
            </dd>
            <button
              type="button"
              onClick={() => void copyMachineCode()}
              disabled={!state.machineCode}
              aria-label={t('dialogs.about.copyDeviceCode')}
              data-testid="about-copy-device-code"
              className="inline-flex w-fit items-center gap-1 rounded border border-white/10 px-2 py-1 text-[11px] text-zinc-300 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {copied ? <FaCheck className="size-3" /> : <FaCopy className="size-3" />}
              {copied ? t('common.copied') : t('common.copy')}
            </button>
          </div>
        </dl>
      </div>
    </section>
  );
}

function LicenseRow({
  id,
  labelKey,
  value,
  mono = false,
}: {
  id: string;
  labelKey: TranslationKey;
  value: string;
  mono?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div
      className="grid grid-cols-1 gap-1 px-3 py-2 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-3"
      data-testid={`about-license-row-${id}`}
    >
      <dt className="text-[11px] uppercase tracking-wider text-zinc-500">{t(labelKey)}</dt>
      <dd
        className={`break-all text-xs text-zinc-200 ${mono ? 'font-mono' : ''}`}
        data-testid={`about-license-value-${id}`}
      >
        {value}
      </dd>
    </div>
  );
}

function AboutFooter({ onClose }: Pick<AboutDialogProps, 'onClose'>) {
  const { t } = useTranslation();
  return (
    <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 px-4 py-3 border-t border-white/10 bg-zinc-950/50 sm:px-5">
      <button
        type="button"
        onClick={() => void appBridge.openHelp()}
        className="px-3 py-1.5 text-xs rounded border border-white/10 text-zinc-300 hover:bg-white/10 inline-flex items-center gap-2"
        data-testid="about-help"
      >
        <FaBookOpen className="size-3" />
        {t('dialogs.about.help')}
      </button>
      <button
        type="button"
        onClick={onClose}
        className="px-3 py-1.5 text-xs rounded bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/30"
        data-testid="about-close-footer"
      >
        {t('common.close')}
      </button>
    </footer>
  );
}

export function AboutDialog({ open, onClose }: AboutDialogProps) {
  const { t } = useTranslation();
  const [info, setInfo] = useState<AppRuntimeInfo | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Fetching runtime info over the desktop IPC bridge is external I/O; the
  // dialog's `open` prop is the lifecycle trigger, not an event being handled.
  /* eslint-disable react-you-might-not-need-an-effect/no-event-handler -- async app runtime-info fetch on dialog open */
  useEffect(() => {
    if (!open) return;
    void appBridge.getAppInfo().then(setInfo);
  }, [open]);
  /* eslint-enable react-you-might-not-need-an-effect/no-event-handler */

  useEffect(() => {
    if (!open) return undefined;
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const timer = setTimeout(() => dialogRef.current?.focus(), 50);
    return () => clearTimeout(timer);
  }, [open]);

  if (!open) return null;

  const runtimeInfo = info ?? LOADING_RUNTIME_INFO;

  return (
    <dialog
      ref={dialogRef}
      className="hidden open:flex fixed inset-0 m-0 h-full w-full max-w-none max-h-none items-center justify-center border-0 bg-transparent p-0 text-inherit backdrop:bg-transparent"
      tabIndex={-1}
      aria-labelledby="about-dialog-title"
      data-testid="about-dialog"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <button
        type="button"
        tabIndex={-1}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-label={t('dialogs.about.closeDialog')}
      />
      <div className="relative flex max-h-[88dvh] w-[calc(100%-1rem)] max-w-2xl flex-col overflow-hidden rounded-lg border border-white/10 bg-zinc-900 shadow-2xl">
        <header className="flex shrink-0 items-center justify-between gap-2 px-4 py-3 border-b border-white/10 sm:px-5">
          <div className="min-w-0">
            <h2 id="about-dialog-title" className="truncate text-sm font-medium text-zinc-200">
              {runtimeInfo.productName}
            </h2>
            <p className="text-[11px] text-zinc-500">{t('dialogs.about.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 p-1 hover:bg-white/10 rounded text-zinc-500 hover:text-zinc-300"
            aria-label={t('common.close')}
            data-testid="about-close-header"
          >
            <FaXmark className="size-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <VersionDetails runtimeInfo={runtimeInfo} />
          <LicenseDetails />
        </div>
        <AboutFooter onClose={onClose} />
      </div>
    </dialog>
  );
}
