import { useState } from 'react';
import { useTranslation } from '@/i18n';
import { useModalDialog } from '@/hooks/useModalDialog';
import { useNewScenarioDialogStore } from '@/stores/newScenarioDialogStore';
import type { ScenarioFormat } from '@/types/scenario';

export function NewScenarioDialog() {
  const pending = useNewScenarioDialogStore((s) => s.pending);
  if (!pending) return null;
  return <NewScenarioDialogBody />;
}

function NewScenarioDialogBody() {
  const { t } = useTranslation();
  const resolve = useNewScenarioDialogStore((s) => s.resolve);
  const [format, setFormat] = useState<ScenarioFormat>('openscenario');
  const dialogRef = useModalDialog();

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="new-scenario-dialog-title"
      data-testid="new-scenario-dialog"
      className="hidden open:flex fixed inset-0 m-0 h-full w-full max-w-none max-h-none items-center justify-center border-0 bg-transparent p-0 text-inherit backdrop:bg-transparent"
      onCancel={(event) => {
        event.preventDefault();
        resolve(null);
      }}
    >
      <button
        type="button"
        tabIndex={-1}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => resolve(null)}
        aria-label={t('dialogs.newScenario.closeDialog')}
      />
      <div className="relative flex max-h-[88dvh] w-[calc(100%-1rem)] max-w-md flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-2xl">
        <div className="border-b border-border px-4 py-3">
          <h2 id="new-scenario-dialog-title" className="text-sm font-semibold text-fg">
            {t('dialogs.newScenario.title')}
          </h2>
          <p className="mt-0.5 text-xs text-fg-secondary">{t('dialogs.newScenario.subtitle')}</p>
        </div>
        <div
          role="radiogroup"
          aria-labelledby="new-scenario-dialog-title"
          className="flex flex-col gap-2 p-4"
        >
          <label className="flex cursor-pointer items-center gap-2 rounded border border-border px-3 py-2 text-xs text-fg hover:bg-surface-hover">
            <input
              type="radio"
              name="new-scenario-format"
              value="openscenario"
              checked={format === 'openscenario'}
              onChange={() => setFormat('openscenario')}
              data-testid="new-scenario-format-openscenario"
              className="accent-primary"
            />
            {t('dialogs.newScenario.formatOpenScenario')}
          </label>
          <label className="flex cursor-pointer items-center gap-2 rounded border border-border px-3 py-2 text-xs text-fg hover:bg-surface-hover">
            <input
              type="radio"
              name="new-scenario-format"
              value="classic"
              checked={format === 'classic'}
              onChange={() => setFormat('classic')}
              data-testid="new-scenario-format-classic"
              className="accent-primary"
            />
            {t('dialogs.newScenario.formatClassic')}
          </label>
        </div>
        <div className="flex justify-end gap-2 border-t border-border px-4 py-3">
          <button
            type="button"
            onClick={() => resolve(null)}
            data-testid="new-scenario-cancel"
            className="rounded border border-border px-3 py-1.5 text-xs text-fg hover:bg-surface-active"
          >
            {t('dialogs.newScenario.cancel')}
          </button>
          <button
            type="button"
            onClick={() => resolve(format)}
            data-testid="new-scenario-create"
            className="rounded bg-primary px-3 py-1.5 text-xs font-medium text-primary-fg hover:bg-primary-hover"
          >
            {t('dialogs.newScenario.create')}
          </button>
        </div>
      </div>
    </dialog>
  );
}
