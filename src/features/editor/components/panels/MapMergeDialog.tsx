import { create } from 'zustand';
import { useTranslation } from '@/i18n';
import { useModalDialog } from '@/hooks/useModalDialog';
import { mergeMapFiles } from '@/application/mapIO';

interface MapMergeDialogState {
  open: boolean;
  files: File[];
  status: string | null;
  error: string | null;
  busy: boolean;
  openDialog: () => void;
  closeDialog: () => void;
  setFiles: (files: File[]) => void;
  setStatus: (status: string | null) => void;
  setError: (error: string | null) => void;
  setBusy: (busy: boolean) => void;
}

/**
 * Modal state for merging exported Apollo map files into the current map. The
 * dialog collects files and delegates decoding/merging to `mapIO.mergeMapFiles`,
 * which appends entities while ignoring each file's header/bounds metadata.
 */
export const useMapMergeDialogStore = create<MapMergeDialogState>((set) => ({
  open: false,
  files: [],
  status: null,
  error: null,
  busy: false,

  openDialog() {
    set({ open: true, files: [], status: null, error: null, busy: false });
  },

  closeDialog() {
    set({ open: false, files: [], status: null, error: null, busy: false });
  },

  setFiles(files) {
    set({ files, error: null, status: null });
  },

  setStatus(status) {
    set({ status });
  },

  setError(error) {
    set({ error });
  },

  setBusy(busy) {
    set({ busy });
  },
}));

export function MapMergeDialog() {
  const open = useMapMergeDialogStore((s) => s.open);
  if (!open) return null;
  return <MapMergeDialogBody />;
}

function MapMergeDialogBody() {
  const { t } = useTranslation();
  const files = useMapMergeDialogStore((s) => s.files);
  const error = useMapMergeDialogStore((s) => s.error);
  const status = useMapMergeDialogStore((s) => s.status);
  const busy = useMapMergeDialogStore((s) => s.busy);
  const closeDialog = useMapMergeDialogStore((s) => s.closeDialog);
  const dialogRef = useModalDialog();

  const apply = async () => {
    const store = useMapMergeDialogStore.getState();
    if (store.busy || store.files.length === 0) return;
    store.setBusy(true);
    store.setError(null);
    store.setStatus(t('panels.toolbox.merge.merging', { count: store.files.length }));
    try {
      const result = await mergeMapFiles(store.files);
      const latest = useMapMergeDialogStore.getState();
      latest.setError(null);
      latest.setStatus(
        t('panels.toolbox.merge.status', {
          merged: result.merged,
          files: result.files,
          entities: result.entities,
        }),
      );
    } catch (mergeError) {
      const latest = useMapMergeDialogStore.getState();
      latest.setStatus(null);
      latest.setError(mergeError instanceof Error ? mergeError.message : String(mergeError));
    } finally {
      useMapMergeDialogStore.getState().setBusy(false);
    }
  };

  const close = () => {
    if (!useMapMergeDialogStore.getState().busy) closeDialog();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-modal="true"
      aria-labelledby="map-merge-dialog-title"
      data-testid="map-merge-dialog"
      className="hidden open:flex fixed inset-0 m-0 h-full w-full max-w-none max-h-none items-center justify-center border-0 bg-transparent p-0 text-inherit backdrop:bg-transparent"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <button
        type="button"
        tabIndex={-1}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={close}
        aria-label={t('panels.toolbox.merge.cancel')}
      />
      <div className="relative flex max-h-[88dvh] w-[calc(100%-1rem)] max-w-2xl flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-2xl">
        <div className="border-b border-border px-4 py-3">
          <h2 id="map-merge-dialog-title" className="text-sm font-semibold text-fg">
            {t('panels.toolbox.merge.title')}
          </h2>
          <p className="mt-0.5 text-xs text-fg-secondary">{t('panels.toolbox.merge.hint')}</p>
        </div>
        <div className="flex flex-col gap-2 p-4">
          <label htmlFor="map-merge-files-input" className="text-[11px] font-medium text-fg">
            {t('panels.toolbox.merge.files')}
          </label>
          <input
            id="map-merge-files-input"
            data-testid="map-merge-files"
            type="file"
            multiple
            accept=".txt,.pb.txt,.bin"
            disabled={busy}
            onChange={(event) => {
              useMapMergeDialogStore.getState().setFiles(Array.from(event.target.files ?? []));
            }}
            className="w-full rounded border border-border bg-bg px-2 py-1.5 text-xs text-fg file:mr-2 file:rounded file:border-0 file:bg-primary/20 file:px-2 file:py-1 file:text-primary"
          />
          {files.length > 0 && (
            <div
              data-testid="map-merge-file-list"
              className="break-all rounded border border-border-subtle bg-surface-hover px-2.5 py-1.5 text-[11px] leading-4 text-fg-secondary"
            >
              <div className="mb-1 text-fg">
                {t('panels.toolbox.merge.selected', { count: files.length })}
              </div>
              {files.map((file, index) => (
                <div key={`${file.name}-${index}`} className="font-mono">
                  {file.name}
                </div>
              ))}
            </div>
          )}
          {error && (
            <div
              role="alert"
              data-testid="map-merge-error"
              className="break-words rounded border border-danger/20 bg-danger/10 px-2.5 py-1.5 text-[11px] leading-4 text-danger"
            >
              <div>{t('panels.toolbox.merge.error')}</div>
              <div className="mt-0.5 font-mono">{error}</div>
            </div>
          )}
          {status && !error && (
            <div
              role="status"
              data-testid="map-merge-status"
              className="break-words rounded border border-success/20 bg-success/10 px-2.5 py-1.5 text-[11px] leading-4 text-success"
            >
              {status}
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2 border-t border-border px-4 py-3">
          <button
            type="button"
            onClick={close}
            disabled={busy}
            data-testid="map-merge-cancel"
            className="rounded border border-border px-3 py-1.5 text-xs text-fg hover:bg-surface-active disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t('panels.toolbox.merge.cancel')}
          </button>
          <button
            type="button"
            onClick={() => void apply()}
            disabled={busy || files.length === 0}
            data-testid="map-merge-apply"
            className="rounded bg-primary px-3 py-1.5 text-xs font-medium text-primary-fg hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t('panels.toolbox.merge.apply')}
          </button>
        </div>
      </div>
    </dialog>
  );
}
