import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useApolloMapStore } from '@/stores/apolloMapStore';
import { useLicenseStore } from '@/stores/licenseStore';
import { useMapStore } from '@/stores/mapStore';
import { useTaskProgressStore } from '@/stores/taskProgressStore';
import { resetSharedSpatialIndex } from '@/core/elements/overlap';
import { clearLaneArcLengthCache } from '@/core/elements/overlap/computeLaneS';
import type { LicenseState } from '@/api/license-bridge';
import type { CrosswalkEntity } from '@/types/apollo';
import type { MapEntity, PolylineEntity } from '@/types/entities';
import type { ApolloImportWorkerResult } from '@/io/apolloIOBridge';

const fileIOMock = vi.hoisted(() => ({
  pickFile: vi.fn(),
  readFileAsBytes: vi.fn(),
  downloadBlob: vi.fn(),
}));

vi.mock('@/io/fileIO', () => fileIOMock);

const editableLicenseState: LicenseState = {
  status: 'trial',
  canEdit: true,
  machineCode: '',
  trialStart: 0,
  trialEnd: 0,
  daysRemaining: 7,
  hoursRemaining: 7 * 24,
  license: null,
  checkedAt: 0,
  reason: '',
};

const readOnlyLicenseState: LicenseState = {
  ...editableLicenseState,
  status: 'expired_trial',
  canEdit: false,
  daysRemaining: 0,
  hoursRemaining: 0,
  reason: 'trial expired',
};

function crosswalk(id = 'cw_1'): CrosswalkEntity {
  return {
    id,
    entityType: 'crosswalk',
    polygon: {
      points: [
        { x: 116.4, y: 39.9 },
        { x: 116.401, y: 39.9 },
        { x: 116.401, y: 39.901 },
        { x: 116.4, y: 39.901 },
      ],
    },
    overlapIds: [],
  };
}

function polyline(id = 'polyline_1'): PolylineEntity {
  return {
    id,
    entityType: 'polyline',
    points: [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
    ],
  };
}

function importResult(
  filename: string,
  entities: MapEntity[],
  overrides: Partial<ApolloImportWorkerResult> = {},
): ApolloImportWorkerResult {
  return {
    info: {
      filename,
      counts: { crosswalk: entities.length },
      projString: '+proj=utm +zone=10',
      importedAt: 1_700_000_000_000,
    },
    header: { version: 'shard-header' },
    bounds: [
      [1, 2],
      [3, 4],
    ],
    entities,
    stats: { decodeMs: 1, projectMs: 2, bridgeMs: 3, topologyMs: 0, overlapMs: 0, totalMs: 6 },
    ...overrides,
  };
}

function fakeBridge() {
  return {
    importBin: vi.fn(),
    importText: vi.fn(),
    exportBin: vi.fn(),
    exportText: vi.fn(),
  };
}

function resetStores() {
  useApolloMapStore.getState().clear();
  useMapStore.setState({ entities: new Map() });
  useMapStore.temporal.getState().clear();
  useTaskProgressStore.setState({ activeTask: null });
  resetSharedSpatialIndex();
  clearLaneArcLengthCache();
  useLicenseStore.setState({
    state: editableLicenseState,
    initialized: true,
    promptActivation: () => {},
  });
}

function file(name: string): File {
  return { name } as File;
}

async function createIO(bridge: ReturnType<typeof fakeBridge>) {
  const { createMapIO } = await import('../mapIO');
  return createMapIO({ bridge });
}

beforeEach(() => {
  vi.clearAllMocks();
  resetStores();
  fileIOMock.readFileAsBytes.mockResolvedValue(new Uint8Array([1, 2, 3]));
});

afterEach(() => {
  resetStores();
});

describe('mapIO.mergeMapFiles', () => {
  it('decodes text and bin files through the worker bridge and appends entities in order', async () => {
    const bridge = fakeBridge();
    const mapIO = await createIO(bridge);
    const cw = crosswalk('cw_1');
    const pl = polyline('pl_1');
    bridge.importText.mockResolvedValue(importResult('a.txt', [cw]));
    bridge.importBin.mockResolvedValue(importResult('b.bin', [pl]));

    const result = await mapIO.mergeMapFiles([file('a.txt'), file('b.bin')]);

    expect(bridge.importText).toHaveBeenCalledTimes(1);
    expect(bridge.importText.mock.calls[0]?.[0]).toBe('a.txt');
    expect(bridge.importBin).toHaveBeenCalledTimes(1);
    expect(bridge.importBin.mock.calls[0]?.[0]).toBe('b.bin');
    expect(result).toEqual({ merged: 2, entities: 2, files: 2, skipped: 0 });
    const entities = useMapStore.getState().entities;
    expect(Array.from(entities.keys())).toEqual(['cw_1', 'pl_1']);
    expect(entities.get('cw_1')).toBe(cw);
    expect(entities.get('pl_1')).toBe(pl);
    // Shard headers/bounds/import info never overwrite the current map context.
    expect(useApolloMapStore.getState().header).toBeNull();
    expect(useApolloMapStore.getState().bounds).toBeNull();
    expect(useApolloMapStore.getState().info).toBeNull();
    expect(useTaskProgressStore.getState().activeTask).toBeNull();
  });

  it('appends to an existing map, skipping identical duplicates', async () => {
    const bridge = fakeBridge();
    const mapIO = await createIO(bridge);
    const existing = crosswalk('cw_1');
    const added = polyline('pl_1');
    useMapStore.setState({ entities: new Map([['cw_1', existing]]) });
    bridge.importText.mockResolvedValue(importResult('shard.txt', [existing, added]));

    const result = await mapIO.mergeMapFiles([file('shard.txt')]);

    expect(result).toEqual({ merged: 1, entities: 2, files: 1, skipped: 1 });
    expect(useMapStore.getState().entities.get('cw_1')).toBe(existing);
    expect(useMapStore.getState().entities.get('pl_1')).toBe(added);
  });

  it('rejects conflicting duplicate ids atomically before writing the store', async () => {
    const bridge = fakeBridge();
    const mapIO = await createIO(bridge);
    const existing = crosswalk('cw_1');
    const conflicting = crosswalk('cw_1');
    conflicting.polygon.points[0] = { x: 1, y: 2 };
    useMapStore.setState({ entities: new Map([['cw_1', existing]]) });
    const before = useMapStore.getState().entities;
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    bridge.importText.mockResolvedValue(importResult('shard.txt', [polyline('pl_1'), conflicting]));

    try {
      await expect(mapIO.mergeMapFiles([file('shard.txt')])).rejects.toThrow(
        'Duplicate entity id "cw_1" already exists in the current map.',
      );
      expect(useMapStore.getState().entities).toBe(before);
      expect(useMapStore.getState().entities.has('pl_1')).toBe(false);
      expect(useTaskProgressStore.getState().activeTask).toBeNull();
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('rejects conflicting duplicate ids across input files and unsupported files', async () => {
    const bridge = fakeBridge();
    const mapIO = await createIO(bridge);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const first = crosswalk('cw_1');
    const second = crosswalk('cw_1');
    second.polygon.points[0] = { x: 9, y: 9 };
    bridge.importText
      .mockResolvedValueOnce(importResult('a.txt', [first]))
      .mockResolvedValueOnce(importResult('b.txt', [second]));

    try {
      await expect(mapIO.mergeMapFiles([file('a.txt'), file('b.txt')])).rejects.toThrow(
        'Duplicate entity id "cw_1" in b.txt.',
      );
      expect(useMapStore.getState().entities.size).toBe(0);

      await expect(mapIO.mergeMapFiles([file('map.xodr')])).rejects.toThrow(/Unsupported file/);
      expect(bridge.importText).toHaveBeenCalledTimes(2);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('rejects an empty file list and read-only merges without mutating the map', async () => {
    const bridge = fakeBridge();
    const mapIO = await createIO(bridge);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    useLicenseStore.setState({ state: readOnlyLicenseState });
    bridge.importText.mockResolvedValue(importResult('a.txt', [crosswalk('cw_1')]));

    try {
      await expect(mapIO.mergeMapFiles([])).rejects.toThrow('No map files provided to merge.');
      await expect(mapIO.mergeMapFiles([file('a.txt')])).rejects.toThrow(
        'Editing is disabled in read-only mode.',
      );
      expect(useMapStore.getState().entities.size).toBe(0);
      expect(useTaskProgressStore.getState().activeTask).toBeNull();
    } finally {
      errorSpy.mockRestore();
    }
  });
});
