import { useEffect, useRef, useState } from 'react';
import { create } from 'zustand';
import { useTranslation } from '@/i18n';
import { useMapStore } from '@/store/mapStore';
import {
  MAP_ATTRIBUTES_TYPES,
  headerHintForType,
  isMapAttributesType,
  type MapAttributesType,
} from '@/core/elements/attributes/spec';

interface MapAttributesDialogState {
  open: boolean;
  type: MapAttributesType;
  text: string;
  error: string | null;
  status: string | null;
  openDialog(): void;
  closeDialog(): void;
  setType(type: MapAttributesType): void;
  setText(text: string): void;
  setError(error: string | null): void;
  setStatus(status: string | null): void;
}

/**
 * Modal state for bulk non-geometry entity attribute edits. The dialog pastes
 * TSV rows and delegates to `mapStore.applyBulkAttributes`, which applies the
 * whole batch (attributes, id renames, road/overlap creation) atomically.
 */
export const useMapAttributesDialogStore = create<MapAttributesDialogState>((set) => ({
  open: false,
  type: 'lane',
  text: '',
  error: null,
  status: null,

  openDialog() {
    set({ open: true, error: null, status: null });
  },

  closeDialog() {
    set({ open: false, text: '', error: null, status: null });
  },

  setType(type) {
    set({ type, error: null, status: null });
  },

  setText(text) {
    set({ text, error: null, status: null });
  },

  setError(error) {
    set({ error });
  },

  setStatus(status) {
    set({ status });
  },
}));

export function MapAttributesDialog() {
  const open = useMapAttributesDialogStore((s) => s.open);
  if (!open) return null;
  return <MapAttributesDialogBody />;
}

function MapAttributesDialogBody() {
  const { t } = useTranslation();
  const type = useMapAttributesDialogStore((s) => s.type);
  const error = useMapAttributesDialogStore((s) => s.error);
  const status = useMapAttributesDialogStore((s) => s.status);
  const closeDialog = useMapAttributesDialogStore((s) => s.closeDialog);
  const setType = useMapAttributesDialogStore((s) => s.setType);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // Large TSV batches are normally supplied through the file input; the
  // textarea stays uncontrolled so small manual edits do not re-render the
  // modal on every keystroke.
  const initialText = useMapAttributesDialogStore.getState().text;
  const [loadedFile, setLoadedFile] = useState<{ name: string; text: string } | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  const apply = () => {
    const store = useMapAttributesDialogStore.getState();
    const tsv = loadedFile?.text ?? textareaRef.current?.value ?? store.text;
    const result = useMapStore.getState().applyBulkAttributes(store.type, tsv);
    if (!result.ok) {
      store.setStatus(null);
      store.setError(result.error);
      return;
    }
    store.setError(null);
    store.setStatus(`${t('panels.toolbox.attributes.applied')} (${result.applied})`);
  };

  const hint = headerHintForType(type);

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="map-attributes-dialog-title"
      data-testid="map-attributes-dialog"
      className="hidden open:flex fixed inset-0 m-0 h-full w-full max-w-none max-h-none items-center justify-center border-0 bg-transparent p-0 text-inherit backdrop:bg-transparent"
      onCancel={(event) => {
        event.preventDefault();
        closeDialog();
      }}
    >
      <button
        type="button"
        tabIndex={-1}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={closeDialog}
        aria-label={t('panels.toolbox.attributes.cancel')}
      />
      <div className="relative flex max-h-[88dvh] w-[calc(100%-1rem)] max-w-2xl flex-col overflow-hidden rounded-xl border border-white/10 bg-zinc-900 shadow-2xl">
        <div className="border-b border-white/10 px-4 py-3">
          <h2 id="map-attributes-dialog-title" className="text-sm font-semibold text-zinc-100">
            {t('panels.toolbox.attributes.title')}
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">{t('panels.toolbox.attributes.hint')}</p>
        </div>
        <div className="flex flex-col gap-2 p-4">
          <label
            htmlFor="map-attributes-type-select"
            className="text-[11px] font-medium text-zinc-300"
          >
            {t('panels.toolbox.attributes.type')}
          </label>
          <select
            id="map-attributes-type-select"
            data-testid="map-attributes-type"
            value={type}
            onChange={(event) => {
              const next = event.target.value;
              if (isMapAttributesType(next)) setType(next);
            }}
            className="w-full rounded border border-white/10 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-200"
          >
            {MAP_ATTRIBUTES_TYPES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <label
            htmlFor="map-attributes-input"
            className="mt-1 break-all font-mono text-[11px] text-zinc-500"
          >
            {hint}
          </label>
          <label
            className="text-[11px] font-medium text-zinc-300"
            htmlFor="map-attributes-file-input"
          >
            {t('panels.toolbox.attributes.file')}
          </label>
          <input
            id="map-attributes-file-input"
            data-testid="map-attributes-file"
            type="file"
            accept=".tsv,.txt,text/tab-separated-values,text/plain"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              void file.text().then((text) => {
                setLoadedFile({ name: file.name, text });
                useMapAttributesDialogStore.getState().setError(null);
              });
            }}
            className="w-full text-[11px] text-zinc-300 file:mr-2 file:rounded file:border-0 file:bg-white/10 file:px-2 file:py-1 file:text-[11px] file:text-zinc-200"
          />
          {loadedFile && (
            <div
              data-testid="map-attributes-file-name"
              className="break-all font-mono text-[10px] text-zinc-400"
            >
              {loadedFile.name}
            </div>
          )}
          <textarea
            id="map-attributes-input"
            data-testid="map-attributes-input"
            ref={textareaRef}
            defaultValue={initialText}
            onInput={() => {
              if (loadedFile) setLoadedFile(null);
            }}
            rows={10}
            spellCheck={false}
            placeholder={hint}
            className="w-full resize-y rounded border border-white/10 bg-zinc-950 px-2 py-1.5 font-mono text-[11px] leading-4 text-zinc-200 placeholder:text-zinc-600"
          />
          {error && (
            <div
              role="alert"
              data-testid="map-attributes-error"
              className="break-words rounded border border-red-400/20 bg-red-400/10 px-2.5 py-1.5 text-[11px] leading-4 text-red-200"
            >
              <div>{t('panels.toolbox.attributes.error')}</div>
              <div className="mt-0.5 font-mono">{error}</div>
            </div>
          )}
          {status && !error && (
            <div
              role="status"
              data-testid="map-attributes-status"
              className="break-words rounded border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1.5 text-[11px] leading-4 text-emerald-200"
            >
              {status}
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2 border-t border-white/10 px-4 py-3">
          <button
            type="button"
            onClick={closeDialog}
            data-testid="map-attributes-cancel"
            className="rounded border border-white/10 px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10"
          >
            {t('panels.toolbox.attributes.cancel')}
          </button>
          <button
            type="button"
            onClick={apply}
            data-testid="map-attributes-apply"
            className="rounded bg-cyan-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-cyan-500"
          >
            {t('panels.toolbox.attributes.apply')}
          </button>
        </div>
      </div>
    </dialog>
  );
}
