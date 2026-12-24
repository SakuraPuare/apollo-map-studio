import { useEffect, useRef, useState } from 'react';
import { useTranslation } from '@/i18n';
import { useNewScenarioDialogStore } from '@/store/newScenarioDialogStore';
import type { ScenarioFormat } from '@/types/scenario';

export function NewScenarioDialog() {
  const pending = useNewScenarioDialogStore((s) => s.pending);
  if (!pending) return null;
  return <NewScenarioDialogBody />;
}

function NewScenarioDialogBody() {
  const { t } = useTranslation();
  const resolve = useNewScenarioDialogStore((s) => s.resolve);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [format, setFormat] = useState<ScenarioFormat>('openscenario');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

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
      <div className="relative flex max-h-[88dvh] w-[calc(100%-1rem)] max-w-md flex-col overflow-hidden rounded-xl border border-white/10 bg-zinc-900 shadow-2xl">
        <div className="border-b border-white/10 px-4 py-3">
          <h2 id="new-scenario-dialog-title" className="text-sm font-semibold text-zinc-100">
            {t('dialogs.newScenario.title')}
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">{t('dialogs.newScenario.subtitle')}</p>
        </div>
        <div
          role="radiogroup"
          aria-labelledby="new-scenario-dialog-title"
          className="flex flex-col gap-2 p-4"
        >
          <label className="flex cursor-pointer items-center gap-2 rounded border border-white/10 px-3 py-2 text-xs text-zinc-200 hover:bg-white/5">
            <input
              type="radio"
              name="new-scenario-format"
              value="openscenario"
              checked={format === 'openscenario'}
              onChange={() => setFormat('openscenario')}
              data-testid="new-scenario-format-openscenario"
              className="accent-cyan-500"
            />
            {t('dialogs.newScenario.formatOpenScenario')}
          </label>
          <label className="flex cursor-pointer items-center gap-2 rounded border border-white/10 px-3 py-2 text-xs text-zinc-200 hover:bg-white/5">
            <input
              type="radio"
              name="new-scenario-format"
              value="classic"
              checked={format === 'classic'}
              onChange={() => setFormat('classic')}
              data-testid="new-scenario-format-classic"
              className="accent-cyan-500"
            />
            {t('dialogs.newScenario.formatClassic')}
          </label>
        </div>
        <div className="flex justify-end gap-2 border-t border-white/10 px-4 py-3">
          <button
            type="button"
            onClick={() => resolve(null)}
            data-testid="new-scenario-cancel"
            className="rounded border border-white/10 px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10"
          >
            {t('dialogs.newScenario.cancel')}
          </button>
          <button
            type="button"
            onClick={() => resolve(format)}
            data-testid="new-scenario-create"
            className="rounded bg-cyan-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-cyan-500"
          >
            {t('dialogs.newScenario.create')}
          </button>
        </div>
      </div>
    </dialog>
  );
}
