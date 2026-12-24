import { useEffect, useState } from 'react';

export type FileDropTarget = Pick<Window, 'addEventListener' | 'removeEventListener'>;

export interface FileDropImportHandlers {
  /** Fired when a file drag enters or leaves the window. */
  onDragActiveChange?: (active: boolean) => void;
  /** Fired on drop with the dropped file list. */
  onDropFiles?: (files: File[]) => void;
}

function hasFilePayload(event: DragEvent): boolean {
  const types = event.dataTransfer?.types;
  return types ? Array.from(types).includes('Files') : false;
}

/**
 * Install window-level HTML5 drag-and-drop file ingestion.
 *
 * Keeps the OS/file-drop concern free of import-pipeline knowledge: it only
 * tracks whether a file drag is active and hands dropped files to the caller.
 * `dragenter`/`dragleave` nest across child elements, so a depth counter keeps
 * the overlay from flickering while the pointer moves over descendants.
 */
export function installFileDropImport(
  target: FileDropTarget,
  handlers: FileDropImportHandlers,
): () => void {
  let depth = 0;
  let active = false;

  const setActive = (next: boolean) => {
    if (next === active) return;
    active = next;
    handlers.onDragActiveChange?.(active);
  };

  const reset = () => {
    depth = 0;
    setActive(false);
  };

  const onDragEnter = (event: DragEvent) => {
    if (!hasFilePayload(event)) return;
    event.preventDefault();
    depth += 1;
    setActive(true);
  };

  const onDragOver = (event: DragEvent) => {
    if (!hasFilePayload(event)) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
  };

  const onDragLeave = (event: DragEvent) => {
    if (!hasFilePayload(event)) return;
    depth = Math.max(0, depth - 1);
    if (depth === 0) setActive(false);
  };

  const onDrop = (event: DragEvent) => {
    if (!hasFilePayload(event)) return;
    event.preventDefault();
    reset();
    const files = event.dataTransfer?.files ? Array.from(event.dataTransfer.files) : [];
    if (files.length > 0) handlers.onDropFiles?.(files);
  };

  target.addEventListener('dragenter', onDragEnter);
  target.addEventListener('dragover', onDragOver);
  target.addEventListener('dragleave', onDragLeave);
  target.addEventListener('drop', onDrop);
  target.addEventListener('blur', reset);

  return () => {
    target.removeEventListener('dragenter', onDragEnter);
    target.removeEventListener('dragover', onDragOver);
    target.removeEventListener('dragleave', onDragLeave);
    target.removeEventListener('drop', onDrop);
    target.removeEventListener('blur', reset);
  };
}

/**
 * React adapter for `installFileDropImport`. `onDropFiles` must be stable
 * (memoize it) to avoid re-installing listeners every render.
 */
export function useFileDropImport(onDropFiles: (files: File[]) => void): boolean {
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    return installFileDropImport(window, {
      onDragActiveChange: setActive,
      onDropFiles,
    });
  }, [onDropFiles]);

  return active;
}
