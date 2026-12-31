import { describe, expect, it, vi } from 'vitest';
import type * as MapIOModule from '@/io/mapIO';

vi.mock('@/io/mapIO', async (importOriginal) => {
  const actual = await importOriginal<typeof MapIOModule>();
  return { ...actual, importFile: vi.fn().mockResolvedValue(null) };
});

const scenarioControllerMock = vi.hoisted(() => ({
  loadScenarioFromFile: vi.fn(),
  formatScenarioLoadMessage: vi.fn(() => 'scenario loaded'),
}));

vi.mock('@/application/scenarioController', () => scenarioControllerMock);

import { importFile } from '@/io/mapIO';
import { useScenarioStore } from '@/stores/scenarioStore';
import { loadScenarioFromFile } from '@/application/scenarioController';
import { installFileDropImport } from '../useFileDropImport';
import {
  importDroppedFiles,
  selectDroppedImportFile,
} from '../../features/editor/hooks/useMapImportDrop';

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

  it('prefers the first supported map file over a scenario file', () => {
    const bin = makeFile('base_map.bin');
    const files = [makeFile('scene.json'), bin];

    expect(selectDroppedImportFile(files)).toBe(bin);
  });

  it('selects a scenario file when no map file is present', () => {
    const scene = makeFile('scene.json');
    const files = [makeFile('notes.pdf'), scene, makeFile('other.xosc')];

    expect(selectDroppedImportFile(files)).toBe(scene);
  });

  it('falls back to the first file so unsupported drops surface an error', () => {
    const pdf = makeFile('notes.pdf');

    expect(selectDroppedImportFile([pdf])).toBe(pdf);
    expect(selectDroppedImportFile([])).toBeNull();
  });

  it('routes the selected dropped map file through mapIO.importFile', async () => {
    vi.mocked(importFile).mockClear();
    vi.mocked(loadScenarioFromFile).mockClear();
    const bin = makeFile('base_map.bin');

    await importDroppedFiles([makeFile('notes.pdf'), bin]);

    expect(importFile).toHaveBeenCalledWith(bin);
    expect(loadScenarioFromFile).not.toHaveBeenCalled();
  });

  it('routes a dropped .json scenario to loadScenarioFromFile and sets the notice', async () => {
    vi.mocked(importFile).mockClear();
    vi.mocked(loadScenarioFromFile).mockReset().mockResolvedValue({
      ok: true,
      filename: 'scene.json',
      diagnostics: 0,
    });
    useScenarioStore.getState().setNotice(null);
    const scene = makeFile('scene.json');

    await expect(importDroppedFiles([scene])).resolves.toBeNull();

    expect(loadScenarioFromFile).toHaveBeenCalledWith(scene);
    expect(importFile).not.toHaveBeenCalled();
    expect(useScenarioStore.getState().notice).toBe('scenario loaded');
  });

  it('routes a dropped .xosc scenario to loadScenarioFromFile', async () => {
    vi.mocked(importFile).mockClear();
    vi.mocked(loadScenarioFromFile)
      .mockReset()
      .mockResolvedValue({
        ok: false,
        filename: 'scene.xosc',
        diagnostics: 0,
        failure: { filename: 'scene.xosc', reason: 'bad xml' },
      });
    const scene = makeFile('scene.xosc');

    await importDroppedFiles([scene]);

    expect(loadScenarioFromFile).toHaveBeenCalledWith(scene);
    expect(importFile).not.toHaveBeenCalled();
  });

  it('does not import when the scenario load was cancelled', async () => {
    vi.mocked(importFile).mockClear();
    vi.mocked(loadScenarioFromFile).mockReset().mockResolvedValue(null);
    useScenarioStore.getState().setNotice(null);
    const scene = makeFile('scene.json');

    await expect(importDroppedFiles([scene])).resolves.toBeNull();

    expect(loadScenarioFromFile).toHaveBeenCalledWith(scene);
    expect(importFile).not.toHaveBeenCalled();
    expect(useScenarioStore.getState().notice).toBeNull();
  });

  it('resolves null without importing when nothing was dropped', async () => {
    vi.mocked(importFile).mockClear();
    vi.mocked(loadScenarioFromFile).mockClear();

    await expect(importDroppedFiles([])).resolves.toBeNull();
    expect(importFile).not.toHaveBeenCalled();
    expect(loadScenarioFromFile).not.toHaveBeenCalled();
  });
});
