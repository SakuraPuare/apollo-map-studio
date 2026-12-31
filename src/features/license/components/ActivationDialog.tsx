import { useCallback, useEffect, useReducer, useRef, type RefObject } from 'react';
import { FaXmark, FaCopy, FaCheck, FaCircleExclamation } from 'react-icons/fa6';
import { useTranslation } from '@/i18n';
import { useModalDialog } from '@/hooks/useModalDialog';
import { licenseBridge, type LicenseState } from '@/api/license-bridge';
import { getLicenseStatusLabel } from '@/features/license/lib/licenseDisplay';
import { useLicenseStore } from '@/stores/licenseStore';

type LicenseInfo = NonNullable<LicenseState['license']>;

interface DialogState {
  open: boolean;
  code: string;
  busy: boolean;
  copied: boolean;
  error: string | null;
}

type DialogAction =
  | { type: 'SET_OPEN'; value: boolean }
  | { type: 'SET_CODE'; value: string }
  | { type: 'SET_BUSY'; value: boolean }
  | { type: 'SET_COPIED'; value: boolean }
  | { type: 'SET_ERROR'; value: string | null }
  | { type: 'RESET' };

function dialogReducer(state: DialogState, action: DialogAction): DialogState {
  switch (action.type) {
    case 'SET_OPEN':
      return { ...state, open: action.value };
    case 'SET_CODE':
      return { ...state, code: action.value };
    case 'SET_BUSY':
      return { ...state, busy: action.value };
    case 'SET_COPIED':
      return { ...state, copied: action.value };
    case 'SET_ERROR':
      return { ...state, error: action.value };
    case 'RESET':
      return { ...state, open: false, error: null, code: '' };
  }
}

const INITIAL_DIALOG_STATE: DialogState = {
  open: false,
  code: '',
  busy: false,
  copied: false,
  error: null,
};

interface ActivationActionsConfig {
  code: string;
  machineCode: string;
  setBusy: (busy: boolean) => void;
  setCode: (code: string) => void;
  setCopied: (copied: boolean) => void;
  setError: (error: string | null) => void;
  setLicenseState: (state: LicenseState) => void;
  setOpen: (open: boolean) => void;
}

function usePromptRegistration(
  registerPromptActivation: (fn: () => void) => void,
  setOpen: (open: boolean) => void,
  setError: (error: string | null) => void,
) {
  // The license store exposes an imperative prompt hook; registering the
  // dialog opener there is external-store wiring, not derived parent data.
  /* eslint-disable react-you-might-not-need-an-effect/no-pass-data-to-parent -- imperative license-store prompt registration */
  useEffect(() => {
    registerPromptActivation(() => {
      setOpen(true);
      setError(null);
    });
  }, [registerPromptActivation, setError, setOpen]);
  /* eslint-enable react-you-might-not-need-an-effect/no-pass-data-to-parent */
}

function useTextareaFocus(open: boolean, textareaRef: RefObject<HTMLTextAreaElement | null>) {
  useEffect(() => {
    if (!open) return undefined;
    const timer = setTimeout(() => textareaRef.current?.focus(), 50);
    return () => clearTimeout(timer);
  }, [open, textareaRef]);
}

function useActivationActions(config: ActivationActionsConfig) {
  const { t } = useTranslation();
  const { code, machineCode, setBusy, setCode, setCopied, setError, setLicenseState, setOpen } =
    config;

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(machineCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore - user can still select+copy
    }
  }, [machineCode, setCopied]);

  const handleActivate = useCallback(async () => {
    const trimmed = code.trim().replace(/\s+/g, '');
    if (!trimmed) {
      setError(t('license.activation.errorEmpty'));
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const result = await licenseBridge.activate(trimmed);
      setLicenseState(result.state);
      if (result.ok) {
        setCode('');
        setOpen(false);
      } else {
        setError(result.errorMessage ?? t('license.activation.errorFailed'));
      }
    } catch (e) {
      setError(t('license.activation.errorUnexpected', { message: (e as Error).message }));
    } finally {
      setBusy(false);
    }
  }, [code, setBusy, setCode, setError, setLicenseState, setOpen, t]);

  return { handleActivate, handleCopy };
}

/**
 * Activation dialog. Shows the machine code and accepts an activation token.
 * Submission round-trips to the main process for verification.
 */
export function ActivationDialog() {
  const [dlg, dispatch] = useReducer(dialogReducer, INITIAL_DIALOG_STATE);
  const { open, code, busy, copied, error } = dlg;
  const setOpen = useCallback((v: boolean) => dispatch({ type: 'SET_OPEN', value: v }), []);
  const setCode = useCallback((v: string) => dispatch({ type: 'SET_CODE', value: v }), []);
  const setBusy = useCallback((v: boolean) => dispatch({ type: 'SET_BUSY', value: v }), []);
  const setCopied = useCallback((v: boolean) => dispatch({ type: 'SET_COPIED', value: v }), []);
  const setError = useCallback((v: string | null) => dispatch({ type: 'SET_ERROR', value: v }), []);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const state = useLicenseStore((s) => s.state);
  const setLicenseState = useLicenseStore((s) => s.setState);
  const registerPromptActivation = useLicenseStore((s) => s.registerPromptActivation);

  const handleClose = useCallback(() => {
    if (busy) return;
    dispatch({ type: 'RESET' });
  }, [busy]);

  usePromptRegistration(registerPromptActivation, setOpen, setError);
  useTextareaFocus(open, textareaRef);

  const { handleActivate, handleCopy } = useActivationActions({
    code,
    machineCode: state.machineCode,
    setBusy,
    setCode,
    setCopied,
    setError,
    setLicenseState,
    setOpen,
  });

  if (!open) return null;

  return (
    <DialogFrame onClose={handleClose}>
      <ActivationHeader state={state} busy={busy} onClose={handleClose} />
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:px-5">
        <MachineCodeSection machineCode={state.machineCode} copied={copied} onCopy={handleCopy} />
        {state.status === 'activated' && state.license && (
          <ActivatedLicenseSection license={state.license} />
        )}
        <ActivationCodeSection
          textareaRef={textareaRef}
          code={code}
          busy={busy}
          error={error}
          onCodeChange={setCode}
        />
        <TamperNotice status={state.status} />
      </div>
      <ActivationFooter
        busy={busy}
        canActivate={code.trim().length > 0}
        onClose={handleClose}
        onActivate={handleActivate}
      />
    </DialogFrame>
  );
}

function DialogFrame({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  const { t } = useTranslation();
  const dialogRef = useModalDialog();

  return (
    <dialog
      ref={dialogRef}
      className="hidden open:flex fixed inset-0 m-0 h-full w-full max-w-none max-h-none items-center justify-center border-0 bg-transparent p-0 text-inherit backdrop:bg-transparent"
      aria-labelledby="activation-dialog-title"
      aria-describedby="activation-dialog-status"
      data-testid="activation-dialog"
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
        aria-label={t('license.activation.closeDialog')}
      />
      <div className="relative flex max-h-[88dvh] w-[calc(100%-1rem)] max-w-xl flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-2xl">
        {children}
      </div>
    </dialog>
  );
}

function ActivationHeader({
  state,
  busy,
  onClose,
}: {
  state: LicenseState;
  busy: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex shrink-0 items-center justify-between gap-2 px-4 py-3 border-b border-border sm:px-5">
      <div className="min-w-0">
        <h2 id="activation-dialog-title" className="truncate text-sm font-medium text-fg">
          {t('license.activation.title')}
        </h2>
        <p
          id="activation-dialog-status"
          className="text-fg-muted text-[11px] font-normal"
          data-testid="activation-status"
        >
          {t('license.activation.statusLine', {
            status: getLicenseStatusLabel(state),
            reason: state.reason,
          })}
        </p>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="shrink-0 p-1 hover:bg-surface-active rounded text-fg-muted hover:text-fg"
        disabled={busy}
        aria-label={t('license.activation.close')}
        data-testid="activation-close"
      >
        <FaXmark className="size-4" />
      </button>
    </div>
  );
}

function MachineCodeSection({
  machineCode,
  copied,
  onCopy,
}: {
  machineCode: string;
  copied: boolean;
  onCopy: () => void;
}) {
  const { t } = useTranslation();
  return (
    <section className="space-y-2">
      <span className="block text-xs uppercase tracking-wider text-fg-muted">
        {t('license.activation.machineSection')}
      </span>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <code
          className="min-w-0 flex-1 break-all rounded border border-border bg-bg px-3 py-2 font-mono text-sm text-primary select-all"
          data-testid="activation-machine-code"
        >
          {machineCode || '...'}
        </code>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex w-fit shrink-0 items-center gap-1 rounded border border-border px-3 py-2 text-xs text-fg hover:bg-surface-active sm:w-auto"
        >
          {copied ? <FaCheck className="size-3" /> : <FaCopy className="size-3" />}
          {copied ? t('common.copied') : t('common.copy')}
        </button>
      </div>
      <p className="text-[11px] text-fg-muted">{t('license.activation.machineHint')}</p>
    </section>
  );
}

function ActivatedLicenseSection({ license }: { license: LicenseInfo }) {
  const { t } = useTranslation();
  return (
    <section className="space-y-1 px-3 py-2 bg-success/10 border border-success/30 rounded">
      <p className="text-xs text-success">
        {t('license.activation.activated', {
          name: license.name || t('license.activation.unnamedLicense'),
        })}
      </p>
      <p className="break-all font-mono text-[11px] text-success/70" suppressHydrationWarning>
        {t('license.activation.meta', {
          id: license.id,
          expires:
            license.expires === 0
              ? t('license.activation.neverExpires')
              : new Date(license.expires).toLocaleString(),
        })}
      </p>
    </section>
  );
}

function ActivationCodeSection({
  textareaRef,
  code,
  busy,
  error,
  onCodeChange,
}: {
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  code: string;
  busy: boolean;
  error: string | null;
  onCodeChange: (code: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <section className="space-y-2">
      <label
        htmlFor="activation-code-input"
        className="block text-xs uppercase tracking-wider text-fg-muted"
      >
        {t('license.activation.pasteLabel')}
      </label>
      <textarea
        id="activation-code-input"
        ref={textareaRef}
        value={code}
        onChange={(e) => onCodeChange(e.target.value)}
        spellCheck={false}
        autoCorrect="off"
        autoCapitalize="off"
        rows={5}
        className="w-full px-3 py-2 bg-bg border border-border rounded font-mono text-xs text-fg placeholder:text-fg-disabled focus:border-primary focus:outline-none resize-none"
        placeholder="APMS1.eyJ2IjoxLCJsaWMiOiIuLi4ifQ...."
        disabled={busy}
        data-testid="activation-code-input"
      />
      {error && <ActivationError error={error} />}
    </section>
  );
}

function ActivationError({ error }: { error: string }) {
  return (
    <div className="flex items-start gap-2 px-3 py-2 bg-danger/10 border border-danger/30 rounded text-xs text-danger">
      <FaCircleExclamation className="size-3.5 mt-0.5 shrink-0" />
      <span>{error}</span>
    </div>
  );
}

function TamperNotice({ status }: { status: LicenseState['status'] }) {
  const { t } = useTranslation();
  if (status !== 'tampered') return null;
  return (
    <p className="text-[11px] text-warning/80 leading-relaxed">
      {t('license.activation.tamperNotice')}
    </p>
  );
}

function ActivationFooter({
  busy,
  canActivate,
  onClose,
  onActivate,
}: {
  busy: boolean;
  canActivate: boolean;
  onClose: () => void;
  onActivate: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border bg-bg/50 px-4 py-3 sm:px-5">
      <button
        type="button"
        onClick={onClose}
        className="shrink-0 px-3 py-1.5 text-xs rounded border border-border text-fg hover:bg-surface-active"
        disabled={busy}
      >
        {t('common.close')}
      </button>
      <button
        type="button"
        onClick={onActivate}
        disabled={busy || !canActivate}
        className="shrink-0 px-4 py-1.5 text-xs rounded bg-primary/20 text-primary border border-primary/40 hover:bg-primary/30 disabled:opacity-50 disabled:cursor-not-allowed"
        data-testid="activation-submit"
      >
        {busy ? t('license.activation.verifying') : t('license.activation.activate')}
      </button>
    </div>
  );
}
