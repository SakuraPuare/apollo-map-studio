import { FaCode } from 'react-icons/fa6';
import { useTranslation } from '@/i18n';
import { useModalDialog } from '@/hooks/useModalDialog';
import { JsonCodeEditor } from './JsonCodeEditor';

interface ScenarioRawJsonFullscreenProps {
  draft: string;
  dirty: boolean;
  error: string | null;
  onChange: (value: string) => void;
  onFormat: () => void;
  onReset: () => void;
  onApply: () => boolean;
  onClose: () => void;
}

const TOOLBAR_BUTTON_CLASS =
  'rounded border border-border px-2.5 py-1 text-[11px] text-fg hover:bg-surface-active disabled:opacity-40';

/** 全窗口 JSON 编辑器：与面板内草稿共享状态，应用成功后关闭。 */
export function ScenarioRawJsonFullscreen({
  draft,
  dirty,
  error,
  onChange,
  onFormat,
  onReset,
  onApply,
  onClose,
}: ScenarioRawJsonFullscreenProps) {
  const { t } = useTranslation();
  const dialogRef = useModalDialog();

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="scenario-raw-fullscreen-title"
      data-testid="scenario-raw-fullscreen"
      className="hidden open:flex fixed inset-0 m-0 h-full w-full max-w-none max-h-none flex-col border-0 bg-bg p-0 text-inherit backdrop:bg-transparent"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="flex min-h-0 flex-1 flex-col">
        <header className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border bg-surface/70 px-3 py-2">
          <FaCode className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
          <h2
            id="scenario-raw-fullscreen-title"
            className="min-w-0 truncate text-xs font-medium text-fg"
          >
            {t('scenario.editor.dialogTitle')}
          </h2>
          {dirty && (
            <span className="shrink-0 text-[10px] text-warning">
              {t('scenario.editor.raw.dirty')}
            </span>
          )}
          <span className="min-w-0 flex-1" />
          <button type="button" onClick={onFormat} className={TOOLBAR_BUTTON_CLASS}>
            {t('scenario.editor.raw.format')}
          </button>
          <button
            type="button"
            onClick={onReset}
            disabled={!dirty}
            data-testid="scenario-raw-fullscreen-reset"
            className={TOOLBAR_BUTTON_CLASS}
          >
            {t('scenario.editor.raw.reset')}
          </button>
          <button
            type="button"
            onClick={onClose}
            data-testid="scenario-raw-fullscreen-close"
            className="rounded px-2.5 py-1 text-[11px] text-fg-secondary hover:bg-surface-active hover:text-fg"
          >
            {t('scenario.editor.close')}
          </button>
          <button
            type="button"
            data-testid="scenario-raw-fullscreen-apply"
            onClick={() => {
              if (onApply()) onClose();
            }}
            disabled={!dirty}
            className="shrink-0 rounded bg-primary px-2.5 py-1 text-[11px] font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-40"
          >
            {t('scenario.editor.raw.apply')}
          </button>
        </header>
        {error && (
          <div
            role="alert"
            data-testid="scenario-raw-fullscreen-error"
            className="shrink-0 border-b border-danger/30 bg-danger/10 px-3 py-1.5 text-[11px] text-danger"
          >
            {error}
          </div>
        )}
        <JsonCodeEditor
          value={draft}
          ariaLabel={t('scenario.editor.mode.raw')}
          testId="scenario-raw-fullscreen-input"
          onChange={onChange}
          onApplyShortcut={onApply}
          autoFocus
          className="min-h-0 flex-1 rounded-none border-0 bg-transparent focus-within:border-transparent"
        />
        <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-border bg-surface/70 px-3 py-1 text-[10px] text-fg-muted">
          <span className="min-w-0 truncate">{t('scenario.editor.raw.modalHint')}</span>
          <span className="shrink-0">{t('scenario.editor.mode.raw')}</span>
        </footer>
      </div>
    </dialog>
  );
}
