import { describe, expect, it, vi } from 'vitest';
import type * as MapIOModule from '@/io/mapIO';

vi.mock('@/io/mapIO', async (importOriginal) => {
  const actual = await importOriginal<typeof MapIOModule>();
  return { ...actual, importFile: vi.fn().mockResolvedValue(null) };
});

import { importFile } from '@/io/mapIO';
import { installFileDropImport } from '../useFileDropImport';
import { importDroppedFiles, selectDroppedImportFile } from '../useMapImportDrop';

function makeFile(name: string): File {
  return { name } as File;
}

function createDropTarget() {
  const listeners = new Map<string, Set<(event: never) => void>>();
  const target = {
    addEventListener: (type: string, listener: (event: never) => void) => {
      const set = listeners.get(type) ?? new Set();
      set.add(listener);
      listeners.set(type, set);
    },
    removeEventListener: (type: string, listener: (event: never) => void) => {
      listeners.get(type)?.delete(listener);
    },
  };

  function fire(type: string, data: { types: string[]; files?: File[] }) {
    const event = {
      preventDefault: vi.fn(),
      dataTransfer: {
        types: data.types,
        files: data.files ?? [],
        dropEffect: 'none',
      },
    };
    for (const listener of listeners.get(type) ?? []) listener(event as never);
    return event;
  }

  return { target, fire, listeners };
}

describe('installFileDropImport', () => {
  it('ignores drags without a Files payload', () => {
    const { target, fire } = createDropTarget();
    const onDragActiveChange = vi.fn();
    const onDropFiles = vi.fn();
    const cleanup = installFileDropImport(target as never, { onDragActiveChange, onDropFiles });

    const enter = fire('dragenter', { types: ['text/plain'] });
    const drop = fire('drop', { types: ['text/plain'], files: [makeFile('a.bin')] });

    expect(enter.preventDefault).not.toHaveBeenCalled();
    expect(drop.preventDefault).not.toHaveBeenCalled();
    expect(onDragActiveChange).not.toHaveBeenCalled();
    expect(onDropFiles).not.toHaveBeenCalled();
    cleanup();
  });

  it('keeps the overlay active across nested dragenter/dragleave pairs', () => {
    const { target, fire } = createDropTarget();
    const onDragActiveChange = vi.fn();
    const cleanup = installFileDropImport(target as never, { onDragActiveChange });

    const enterOuter = fire('dragenter', { types: ['Files'] });
    fire('dragenter', { types: ['Files'] });
    const over = fire('dragover', { types: ['Files'] });
    fire('dragleave', { types: ['Files'] });

    expect(enterOuter.preventDefault).toHaveBeenCalled();
    expect(over.preventDefault).toHaveBeenCalled();
    expect(over.dataTransfer.dropEffect).toBe('copy');
    expect(onDragActiveChange).toHaveBeenLastCalledWith(true);

    fire('dragleave', { types: ['Files'] });
    expect(onDragActiveChange).toHaveBeenLastCalledWith(false);
    cleanup();
  });

  it('hands dropped files to the consumer and resets active state', () => {
    const { target, fire } = createDropTarget();
    const onDragActiveChange = vi.fn();
    const onDropFiles = vi.fn();
    const cleanup = installFileDropImport(target as never, { onDragActiveChange, onDropFiles });
    const file = makeFile('base_map.bin');

    fire('dragenter', { types: ['Files'] });
    const drop = fire('drop', { types: ['Files'], files: [file] });

    expect(drop.preventDefault).toHaveBeenCalled();
    expect(onDropFiles).toHaveBeenCalledWith([file]);
    expect(onDragActiveChange).toHaveBeenLastCalledWith(false);
    cleanup();
  });

  it('does not call the drop consumer when the file list is empty', () => {
    const { target, fire } = createDropTarget();
    const onDropFiles = vi.fn();
    const cleanup = installFileDropImport(target as never, { onDropFiles });

    fire('drop', { types: ['Files'], files: [] });

    expect(onDropFiles).not.toHaveBeenCalled();
    cleanup();
  });

  it('clears active state on window blur and removes every listener on cleanup', () => {
    const { target, fire, listeners } = createDropTarget();
    const onDragActiveChange = vi.fn();
    const cleanup = installFileDropImport(target as never, { onDragActiveChange });

    fire('dragenter', { types: ['Files'] });
    fire('blur', { types: [] });
    expect(onDragActiveChange).toHaveBeenLastCalledWith(false);

    cleanup();
    expect([...listeners.values()].every((set) => set.size === 0)).toBe(true);
  });
});

describe('selectDroppedImportFile / importDroppedFiles', () => {
  it('prefers the first supported map file when several files are dropped', () => {
    const bin = makeFile('base_map.bin');
    const files = [makeFile('notes.pdf'), bin, makeFile('other.xodr')];

    expect(selectDroppedImportFile(files)).toBe(bin);
  });

  it('falls back to the first file so unsupported drops surface an error', () => {
    const pdf = makeFile('notes.pdf');

    expect(selectDroppedImportFile([pdf])).toBe(pdf);
    expect(selectDroppedImportFile([])).toBeNull();
  });

  it('routes the selected dropped file through mapIO.importFile', async () => {
    vi.mocked(importFile).mockClear();
    const bin = makeFile('base_map.bin');

    await importDroppedFiles([makeFile('notes.pdf'), bin]);

    expect(importFile).toHaveBeenCalledWith(bin);
  });

  it('resolves null without importing when nothing was dropped', async () => {
    vi.mocked(importFile).mockClear();

    await expect(importDroppedFiles([])).resolves.toBeNull();
    expect(importFile).not.toHaveBeenCalled();
  });
});
