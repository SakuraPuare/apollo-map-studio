import { useEffect, useRef } from 'react';
import { create } from 'zustand';
import { importFile } from '@/application/mapIO';
import { t, useTranslation } from '@/i18n';
import { useApolloMapStore } from '@/store/apolloMapStore';

const MAP_SNAPSHOT_ACCEPT = '.txt,.pb.txt,.bin';

interface MapSnapshotDialogState {
  open: boolean;
  selectedFile: File | null;
  error: string | null;
  busy: boolean;
  openDialog(): void;
  closeDialog(): void;
  setSelectedFile(file: File | null): void;
  setError(message: string | null): void;
  setBusy(busy: boolean): void;
}

/**
 * Modal that applies an exact Apollo Map snapshot through the shared
 * `importFile` pipeline. Used after drawing a coarse map from blank when the
 * exact target data (IDs, roads, topology, overlaps, properties) must replace
 * the pixel-quantized drawing.
 */
export const useMapSnapshotDialogStore = create<MapSnapshotDialogState>((set) => ({
  open: false,
  selectedFile: null,
  error: null,
  busy: false,

  openDialog() {
    set({ open: true, selectedFile: null, error: null, busy: false });
  },

  closeDialog() {
    set({ open: false, selectedFile: null, error: null, busy: false });
  },

  setSelectedFile(selectedFile) {
    set({ selectedFile, error: null });
  },

  setError(error) {
    set({ error });
  },

  setBusy(busy) {
    set({ busy });
  },
}));

async function applySnapshotFile(): Promise<void> {
  const state = useMapSnapshotDialogStore.getState();
  if (state.busy) return;
  if (!state.selectedFile) {
    state.setError(t('panels.toolbox.snapshot.errorNoFile'));
    return;
  }
  const file = state.selectedFile;
  state.setBusy(true);
  state.setError(null);
  try {
    const info = await importFile(file);
    if (info) {
      useMapSnapshotDialogStore.getState().closeDialog();
      return;
    }
    const lastError = useApolloMapStore.getState().lastError;
    useMapSnapshotDialogStore
      .getState()
      .setError(lastError ?? t('panels.toolbox.snapshot.errorImport'));
    useMapSnapshotDialogStore.getState().setBusy(false);
  } catch (cause) {
    useMapSnapshotDialogStore
      .getState()
      .setError(
        cause instanceof Error && cause.message
          ? cause.message
          : t('panels.toolbox.snapshot.errorImport'),
      );
    useMapSnapshotDialogStore.getState().setBusy(false);
  }
}

export function MapSnapshotDialog() {
  const open = useMapSnapshotDialogStore((s) => s.open);
  if (!open) return null;
  return <MapSnapshotDialogBody />;
}

function MapSnapshotDialogBody() {
  const { t } = useTranslation();
  const selectedFile = useMapSnapshotDialogStore((s) => s.selectedFile);
  const error = useMapSnapshotDialogStore((s) => s.error);
  const busy = useMapSnapshotDialogStore((s) => s.busy);
  const closeDialog = useMapSnapshotDialogStore((s) => s.closeDialog);
  const setSelectedFile = useMapSnapshotDialogStore((s) => s.setSelectedFile);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  const cancel = () => {
    if (!busy) closeDialog();
  };

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="map-snapshot-dialog-title"
      data-testid="map-snapshot-dialog"
      className="hidden open:flex fixed inset-0 m-0 h-full w-full max-w-none max-h-none items-center justify-center border-0 bg-transparent p-0 text-inherit backdrop:bg-transparent"
      onCancel={(event) => {
        event.preventDefault();
        cancel();
      }}
    >
      <button
        type="button"
        tabIndex={-1}
        disabled={busy}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={cancel}
        aria-label={t('panels.toolbox.snapshot.closeDialog')}
      />
      <div className="relative flex max-h-[88dvh] w-[calc(100%-1rem)] max-w-md flex-col overflow-hidden rounded-xl border border-white/10 bg-zinc-900 shadow-2xl">
        <div className="border-b border-white/10 px-4 py-3">
          <h2 id="map-snapshot-dialog-title" className="text-sm font-semibold text-zinc-100">
            {t('panels.toolbox.snapshot.title')}
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">{t('panels.toolbox.snapshot.hint')}</p>
        </div>
        <div className="flex flex-col gap-2 p-4">
          <label
            htmlFor="map-snapshot-file-input"
            className="text-[11px] font-medium text-zinc-300"
          >
            {t('panels.toolbox.snapshot.fileLabel')}
          </label>
          <input
            id="map-snapshot-file-input"
            type="file"
            data-testid="map-snapshot-file"
            accept={MAP_SNAPSHOT_ACCEPT}
            disabled={busy}
            onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
            className="block w-full min-w-0 rounded border border-white/10 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-300 file:mr-2 file:rounded file:border-0 file:bg-cyan-500/20 file:px-2 file:py-1 file:text-[11px] file:text-cyan-200"
          />
          {selectedFile && (
            <div className="truncate text-[11px] text-zinc-400" title={selectedFile.name}>
              {selectedFile.name}
            </div>
          )}
          {error && (
            <div
              role="alert"
              data-testid="map-snapshot-error"
              className="break-words rounded border border-red-400/20 bg-red-400/10 px-2.5 py-1.5 text-[11px] leading-4 text-red-200"
            >
              {error}
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2 border-t border-white/10 px-4 py-3">
          <button
            type="button"
            onClick={cancel}
            disabled={busy}
            data-testid="map-snapshot-cancel"
            className="rounded border border-white/10 px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t('panels.toolbox.snapshot.cancel')}
          </button>
          <button
            type="button"
            onClick={applySnapshotFile}
            disabled={busy}
            data-testid="map-snapshot-apply"
            className="rounded bg-cyan-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t('panels.toolbox.snapshot.apply')}
          </button>
        </div>
      </div>
    </dialog>
  );
}
