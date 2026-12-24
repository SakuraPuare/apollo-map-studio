import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FaChevronDown,
  FaChevronUp,
  FaCode,
  FaListUl,
  FaMagnifyingGlass,
  FaXmark,
} from 'react-icons/fa6';
import { clsx } from 'clsx';
import { useTranslation } from '@/i18n';
import { validateApolloScenarioFile } from '@/io/scenario/schema';
import { scenarioDisplayTitle } from '@/io/scenario/display';
import { useScenarioStore } from '@/store/scenarioStore';
import { ScenarioDocumentEditor } from './ScenarioDocumentEditor';
import { ScenarioRawJsonEditor } from './ScenarioRawJsonEditor';

export function ScenarioDocumentDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return <ScenarioDocumentDialogBody onClose={onClose} />;
}

function ScenarioDocumentDialogBody({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const current = useScenarioStore((s) => s.current);
  const setDocumentValue = useScenarioStore((s) => s.setDocumentValue);
  const deleteDocumentValue = useScenarioStore((s) => s.deleteDocumentValue);
  const replaceDocumentRaw = useScenarioStore((s) => s.replaceDocumentRaw);
  const [mode, setMode] = useState<'form' | 'raw'>('form');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [treeVersion, setTreeVersion] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  const raw = current?.doc.raw;
  const diagnostics = useMemo(() => (raw ? validateApolloScenarioFile(raw) : []), [raw]);

  if (!current || !raw) return null;

  const title = scenarioDisplayTitle(raw, current.filename);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="scenario-document-dialog-title"
      data-testid="scenario-document-dialog"
      className="hidden open:flex fixed inset-0 m-0 h-full w-full max-w-none max-h-none items-center justify-center border-0 bg-transparent p-0 text-inherit backdrop:bg-transparent"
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
        aria-label={t('scenario.editor.dismiss')}
      />
      <div className="relative flex h-[min(52rem,90vh)] w-[min(72rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border border-white/10 bg-zinc-900 shadow-2xl">
        <header className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-2.5">
          <div className="min-w-0 flex-1">
            <div
              id="scenario-document-dialog-title"
              className="truncate text-sm font-medium text-zinc-100"
            >
              {t('scenario.editor.dialogTitle')} ·{' '}
              <span data-testid="scenario-document-title" className="text-cyan-300">
                {title}
              </span>
            </div>
            <div className="mt-0.5 truncate text-[10px] text-zinc-500">
              {current.filename} · {t('scenario.editor.validation', { count: diagnostics.length })}
            </div>
          </div>
          <div
            role="group"
            aria-label={t('scenario.editor.modeAria')}
            className="flex shrink-0 items-center overflow-hidden rounded border border-white/10 text-[11px]"
          >
            <button
              type="button"
              aria-pressed={mode === 'form'}
              onClick={() => setMode('form')}
              className={clsx(
                'flex items-center gap-1 px-2 py-1',
                mode === 'form' ? 'bg-cyan-500/20 text-cyan-200' : 'text-zinc-400 hover:bg-white/5',
              )}
            >
              <FaListUl className="size-2.5" aria-hidden="true" />
              {t('scenario.editor.mode.form')}
            </button>
            <button
              type="button"
              aria-pressed={mode === 'raw'}
              onClick={() => setMode('raw')}
              className={clsx(
                'flex items-center gap-1 border-l border-white/10 px-2 py-1',
                mode === 'raw' ? 'bg-cyan-500/20 text-cyan-200' : 'text-zinc-400 hover:bg-white/5',
              )}
            >
              <FaCode className="size-2.5" aria-hidden="true" />
              {t('scenario.editor.mode.raw')}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('scenario.editor.close')}
            className="shrink-0 rounded p-1 text-zinc-500 transition-colors hover:bg-white/10 hover:text-zinc-300"
          >
            <FaXmark className="size-4" />
          </button>
        </header>

        {mode === 'form' && (
          <div className="flex shrink-0 items-center gap-2 border-b border-white/10 px-4 py-2">
            <label className="relative min-w-0 flex-1">
              <FaMagnifyingGlass
                className="pointer-events-none absolute left-2 top-1/2 size-3 -translate-y-1/2 text-zinc-500"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label={t('scenario.editor.searchAria')}
                placeholder={t('scenario.editor.searchPlaceholder')}
                className="w-full rounded border border-white/10 bg-zinc-950/60 py-1 pl-7 pr-2 text-[11px] text-zinc-200 focus:border-cyan-500/50 focus:outline-none"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                setExpanded((value) => !value);
                setTreeVersion((value) => value + 1);
              }}
              className="flex shrink-0 items-center gap-1 rounded border border-white/10 px-2 py-1 text-[10px] text-zinc-300 hover:bg-white/10"
            >
              {expanded ? (
                <FaChevronUp className="size-2.5" aria-hidden="true" />
              ) : (
                <FaChevronDown className="size-2.5" aria-hidden="true" />
              )}
              {expanded ? t('scenario.editor.collapseAll') : t('scenario.editor.expandAll')}
            </button>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-hidden">
          {mode === 'form' ? (
            <ScenarioDocumentEditor
              key={treeVersion}
              raw={raw}
              onSetValue={setDocumentValue}
              onDeleteValue={deleteDocumentValue}
              searchQuery={search}
              defaultExpandDepth={expanded ? Number.MAX_SAFE_INTEGER : 1}
            />
          ) : (
            <ScenarioRawJsonEditor raw={raw} onApply={replaceDocumentRaw} />
          )}
        </div>
      </div>
    </dialog>
  );
}
