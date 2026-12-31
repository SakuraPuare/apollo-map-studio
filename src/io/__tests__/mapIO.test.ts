import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { UTM_PRESETS } from '../proto/projection';
import { useApolloMapStore } from '@/stores/apolloMapStore';
import type { ApolloMapImportInfo } from '@/types/apollo';
import { useMapStore } from '@/stores/mapStore';
import { useOpenDriveStore } from '@/stores/openDriveStore';
import { useProjDialogStore } from '@/stores/projDialogStore';
import { useScenarioStore } from '@/stores/scenarioStore';
import { useTaskProgressStore } from '@/stores/taskProgressStore';
import type { ApolloImportWorkerResult } from '../apolloIOBridge';
import type { ApolloIOProgress } from '../apolloIOProtocol';
import type { CrosswalkEntity } from '@/types/apollo';
import type { MapEntity, PolylineEntity } from '@/types/entities';
import { isSupportedImportFileName } from '@/application/mapIO';

const fileIOMock = vi.hoisted(() => ({
  pickFile: vi.fn(),
  readFileAsBytes: vi.fn(),
  downloadBlob: vi.fn(),
}));

vi.mock('../fileIO', () => fileIOMock);

const now = new Date('2026-06-08T12:34:56.000Z');

function makeFile(name: string): File {
  return { name } as File;
}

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

function importInfo(filename = 'base_map.bin'): ApolloMapImportInfo {
  return {
    filename,
    counts: { crosswalk: 1 },
    projString: UTM_PRESETS.sunnyvale,
    importedAt: 1_700_000_000_000,
  };
}

function importResult(
  filename = 'base_map.bin',
  entities: MapEntity[] = [crosswalk()],
): ApolloImportWorkerResult {
  return {
    info: importInfo(filename),
    header: { projection: { proj: UTM_PRESETS.sunnyvale } },
    bounds: [
      [116.4, 39.9],
      [116.401, 39.901],
    ],
    entities,
    stats: {
      decodeMs: 1,
      projectMs: 2,
      bridgeMs: 3,
      topologyMs: 4,
      overlapMs: 5,
      totalMs: 15,
    },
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
  useOpenDriveStore.getState().clear();
  useScenarioStore.setState({ projString: null });
  useTaskProgressStore.setState({ activeTask: null });
  useProjDialogStore.setState({
    pending: false,
    resolver: null,
    request: vi.fn().mockResolvedValue(null),
  });
}

interface FakeBridge {
  importBin: Mock;
  importText: Mock;
  exportBin: Mock;
  exportText: Mock;
}

async function importMapIOModule(bridge: FakeBridge) {
  const { createMapIO } = await import('../mapIO');
  return createMapIO({ bridge });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
  vi.clearAllMocks();
  resetStores();
  fileIOMock.readFileAsBytes.mockResolvedValue(new Uint8Array([1, 2, 3]));
});

afterEach(() => {
  vi.useRealTimers();
  resetStores();
});

describe('mapIO import flow', () => {
  it('returns null without starting a task when the picker is cancelled', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);
    fileIOMock.pickFile.mockResolvedValue(null);

    await expect(mapIO.pickAndImportApollo()).resolves.toBeNull();

    expect(bridge.importBin).not.toHaveBeenCalled();
    expect(bridge.importText).not.toHaveBeenCalled();
    expect(useTaskProgressStore.getState().activeTask).toBeNull();
  });

  it('imports .bin files through the binary worker path and writes stores', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);
    fileIOMock.pickFile.mockResolvedValue(makeFile('base_map.bin'));
    bridge.importBin.mockImplementation(
      async (_filename: string, _bytes: Uint8Array, onProgress?: (p: ApolloIOProgress) => void) => {
        onProgress?.({ label: 'Importing', detail: 'halfway', progress: 0.5 });
        expect(useTaskProgressStore.getState().activeTask).toMatchObject({
          id: 'apollo-import',
          label: 'Importing',
          detail: 'halfway',
          progress: 0.5,
        });
        return importResult('base_map.bin');
      },
    );

    const info = await mapIO.pickAndImportApollo();

    expect(fileIOMock.pickFile).toHaveBeenCalledWith(
      '.bin,.txt,.pb.txt,.xodr,application/octet-stream,text/plain,application/xml,text/xml',
    );
    expect(fileIOMock.readFileAsBytes).toHaveBeenCalledWith({ name: 'base_map.bin' });
    expect(bridge.importBin).toHaveBeenCalledWith(
      'base_map.bin',
      new Uint8Array([1, 2, 3]),
      expect.any(Function),
    );
    expect(bridge.importText).not.toHaveBeenCalled();
    expect(info).toMatchObject({ filename: 'base_map.bin', source: 'imported' });
    expect(useApolloMapStore.getState()).toMatchObject({
      info: expect.objectContaining({ source: 'imported', filename: 'base_map.bin' }),
      bounds: [
        [116.4, 39.9],
        [116.401, 39.901],
      ],
      lastError: null,
    });
    expect([...useMapStore.getState().entities.keys()]).toEqual(['cw_1']);
    expect(useTaskProgressStore.getState().activeTask).toBeNull();
  });

  it('imports .txt and .pb.txt files through the text worker path', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);
    bridge.importText.mockResolvedValue(importResult('base_map.pb.txt'));

    fileIOMock.pickFile.mockResolvedValue(makeFile('base_map.pb.txt'));
    await expect(mapIO.pickAndImportApollo()).resolves.toMatchObject({
      filename: 'base_map.pb.txt',
      source: 'imported',
    });
    expect(bridge.importText).toHaveBeenCalledWith(
      'base_map.pb.txt',
      expect.any(Uint8Array),
      expect.any(Function),
    );

    fileIOMock.pickFile.mockResolvedValue(makeFile('base_map.txt'));
    bridge.importText.mockResolvedValue(importResult('base_map.txt'));
    await expect(mapIO.pickAndImportApollo()).resolves.toMatchObject({
      filename: 'base_map.txt',
      source: 'imported',
    });
    expect(bridge.importText).toHaveBeenCalledTimes(2);
    expect(bridge.importBin).not.toHaveBeenCalled();
  });

  it('records import errors and still ends the task', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    fileIOMock.pickFile.mockResolvedValue(makeFile('bad.bin'));
    bridge.importBin.mockRejectedValue(new Error('decode failed'));

    await expect(mapIO.pickAndImportApollo()).resolves.toBeNull();

    expect(useApolloMapStore.getState().lastError).toBe('Import failed: decode failed');
    expect(useTaskProgressStore.getState().activeTask).toBeNull();
    expect(errorSpy).toHaveBeenCalledWith('[mapIO] import failed', expect.any(Error));
    errorSpy.mockRestore();
  });

  it('imports .xodr maps via OpenDRIVE conversion and exports them from a blank base map', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);
    const xodr = `<?xml version="1.0"?>
<OpenDRIVE>
  <header revMajor="1" revMinor="4">
    <geoReference><![CDATA[${UTM_PRESETS.sunnyvale}]]></geoReference>
  </header>
  <road id="1" length="20" junction="-1" rule="RHT">
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="20"><line/></geometry>
    </planView>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left><lane id="1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane></left>
        <right><lane id="-1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane></right>
      </laneSection>
    </lanes>
  </road>
</OpenDRIVE>`;
    const file = new File([xodr], 'test.xodr', { type: 'application/xml' });
    fileIOMock.pickFile.mockResolvedValue(file);

    const info = await mapIO.pickAndImportApollo();

    expect(info).toMatchObject({ source: 'opendrive', filename: 'test.xodr' });
    expect(info?.projString).toContain('+proj=');
    expect(useOpenDriveStore.getState().resolver).toBeTruthy();
    expect(useOpenDriveStore.getState().document?.roads).toHaveLength(1);
    expect(useScenarioStore.getState().projString).toBe(info?.projString);
    const lanes = [...useMapStore.getState().entities.values()].filter(
      (entity) => entity.entityType === 'lane',
    );
    expect(lanes).toHaveLength(2);

    bridge.exportBin.mockResolvedValue(new Uint8Array([1]));
    await mapIO.exportApolloBin();
    expect(bridge.exportBin).toHaveBeenCalledWith(
      expect.any(Array),
      info?.projString,
      expect.any(Function),
      {
        baseMapSource: 'blank',
        header: { projection: { proj: info?.projString } },
      },
    );
  });

  it('keeps stores unchanged when reading the selected import file fails', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    fileIOMock.pickFile.mockResolvedValue(makeFile('unreadable.bin'));
    fileIOMock.readFileAsBytes.mockRejectedValue(new Error('read failed'));
    useMapStore.setState({ entities: new Map([[crosswalk().id, crosswalk()]]) });

    await expect(mapIO.pickAndImportApollo()).resolves.toBeNull();

    expect(bridge.importBin).not.toHaveBeenCalled();
    expect(useApolloMapStore.getState().lastError).toBe('Import failed: read failed');
    expect([...useMapStore.getState().entities.keys()]).toEqual(['cw_1']);
    expect(useTaskProgressStore.getState().activeTask).toBeNull();
    errorSpy.mockRestore();
  });
});

describe('mapIO importFile (drag-drop entry)', () => {
  it('imports an Apollo file directly without opening the picker', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);
    bridge.importBin.mockResolvedValue(importResult('dropped.bin'));

    const info = await mapIO.importFile(makeFile('dropped.bin'));

    expect(fileIOMock.pickFile).not.toHaveBeenCalled();
    expect(bridge.importBin).toHaveBeenCalledWith(
      'dropped.bin',
      new Uint8Array([1, 2, 3]),
      expect.any(Function),
    );
    expect(info).toMatchObject({ filename: 'dropped.bin', source: 'imported' });
  });

  it('routes dropped .txt and .pb.txt files to the text worker path', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);
    bridge.importText.mockResolvedValue(importResult('dropped.txt'));

    await expect(mapIO.importFile(makeFile('dropped.txt'))).resolves.toMatchObject({
      filename: 'dropped.txt',
      source: 'imported',
    });
    expect(bridge.importText).toHaveBeenCalledWith(
      'dropped.txt',
      new Uint8Array([1, 2, 3]),
      expect.any(Function),
    );
    expect(bridge.importBin).not.toHaveBeenCalled();
  });

  it('rejects an unsupported dropped file with a status error and no task', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);

    await expect(mapIO.importFile(makeFile('notes.pdf'))).resolves.toBeNull();

    expect(fileIOMock.pickFile).not.toHaveBeenCalled();
    expect(fileIOMock.readFileAsBytes).not.toHaveBeenCalled();
    expect(bridge.importBin).not.toHaveBeenCalled();
    expect(useTaskProgressStore.getState().activeTask).toBeNull();
    expect(useApolloMapStore.getState().lastError).toBe(
      'Unsupported file: notes.pdf. Use an Apollo .bin/.txt/.pb.txt or OpenDRIVE .xodr map.',
    );
  });

  it('routes dropped .xodr files through OpenDRIVE conversion', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);
    const xodr = `<?xml version="1.0"?>
<OpenDRIVE>
  <header revMajor="1" revMinor="4">
    <geoReference><![CDATA[${UTM_PRESETS.sunnyvale}]]></geoReference>
  </header>
  <road id="1" length="20" junction="-1" rule="RHT">
    <planView>
      <geometry s="0" x="0" y="0" hdg="0" length="20"><line/></geometry>
    </planView>
    <lanes>
      <laneSection s="0">
        <center><lane id="0" type="none"/></center>
        <left><lane id="1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane></left>
        <right><lane id="-1" type="driving"><width sOffset="0" a="3" b="0" c="0" d="0"/></lane></right>
      </laneSection>
    </lanes>
  </road>
</OpenDRIVE>`;

    const info = await mapIO.importFile(
      new File([xodr], 'dropped.xodr', { type: 'application/xml' }),
    );

    expect(info).toMatchObject({ source: 'opendrive', filename: 'dropped.xodr' });
    expect(bridge.importBin).not.toHaveBeenCalled();
    expect(bridge.importText).not.toHaveBeenCalled();
  });

  it('accepts only supported map filename suffixes', () => {
    expect(isSupportedImportFileName('base_map.bin')).toBe(true);
    expect(isSupportedImportFileName('BASE_MAP.BIN')).toBe(true);
    expect(isSupportedImportFileName('base_map.txt')).toBe(true);
    expect(isSupportedImportFileName('base_map.pb.txt')).toBe(true);
    expect(isSupportedImportFileName('map.xodr')).toBe(true);
    expect(isSupportedImportFileName('notes.pdf')).toBe(false);
    expect(isSupportedImportFileName('bin')).toBe(false);
  });
});

describe('mapIO export flow', () => {
  it('exports sim_map and routing_map variants with fixed filenames', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);
    bridge.exportBin.mockResolvedValue(new Uint8Array([1, 2, 3]));
    useApolloMapStore
      .getState()
      .setImported({ ...importInfo('base_map.bin'), source: 'imported' }, null, {
        projection: { proj: UTM_PRESETS.sunnyvale },
      });
    useMapStore.setState({ entities: new Map([[crosswalk().id, crosswalk()]]) });

    await mapIO.exportApolloSimBin();
    expect(bridge.exportBin).toHaveBeenLastCalledWith(
      [crosswalk()],
      UTM_PRESETS.sunnyvale,
      expect.any(Function),
      { baseMapSource: 'cached', variant: 'sim' },
    );
    expect(fileIOMock.downloadBlob).toHaveBeenLastCalledWith(expect.any(Blob), 'sim_map.bin');

    await mapIO.exportApolloRoutingBin();
    expect(bridge.exportBin).toHaveBeenLastCalledWith(
      [crosswalk()],
      UTM_PRESETS.sunnyvale,
      expect.any(Function),
      { baseMapSource: 'cached', variant: 'routing' },
    );
    expect(fileIOMock.downloadBlob).toHaveBeenLastCalledWith(expect.any(Blob), 'routing_map.bin');
  });

  it('exports routing_map as text proto with a fixed filename', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);
    bridge.exportText.mockResolvedValue(new Uint8Array([123, 10]));
    useApolloMapStore
      .getState()
      .setImported({ ...importInfo('base_map.bin'), source: 'imported' }, null, {
        projection: { proj: UTM_PRESETS.sunnyvale },
      });
    useMapStore.setState({ entities: new Map([[crosswalk().id, crosswalk()]]) });

    await mapIO.exportApolloRoutingText();

    expect(bridge.exportText).toHaveBeenLastCalledWith(
      [crosswalk()],
      UTM_PRESETS.sunnyvale,
      expect.any(Function),
      { baseMapSource: 'cached', variant: 'routing' },
    );
    expect(fileIOMock.downloadBlob).toHaveBeenLastCalledWith(expect.any(Blob), 'routing_map.txt');
    expect(useTaskProgressStore.getState().activeTask).toBeNull();
  });
  it('does not export when there is no import context and no Apollo entity', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);
    useMapStore.setState({ entities: new Map([[polyline().id, polyline()]]) });

    await mapIO.exportApolloBin();

    expect(bridge.exportBin).not.toHaveBeenCalled();
    expect(fileIOMock.downloadBlob).not.toHaveBeenCalled();
    expect(useApolloMapStore.getState().lastError).toBe(
      'Nothing to export - draw or import Apollo map elements first.',
    );
  });

  it('exports imported maps from cached base data and downloads a defensive copy', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);
    const sourceBytes = new Uint8Array([9, 8, 7]);
    bridge.exportBin.mockImplementation(
      async (_entities, _proj, onProgress?: (p: ApolloIOProgress) => void) => {
        onProgress?.({ label: 'Exporting', detail: 'encoding', progress: 0.8 });
        expect(useTaskProgressStore.getState().activeTask).toMatchObject({
          id: 'apollo-export',
          label: 'Exporting',
          detail: 'encoding',
          progress: 0.8,
        });
        return sourceBytes;
      },
    );
    useApolloMapStore
      .getState()
      .setImported({ ...importInfo('base_map.bin'), source: 'imported' }, null, {
        projection: { proj: UTM_PRESETS.sunnyvale },
      });
    useMapStore.setState({ entities: new Map([[crosswalk().id, crosswalk()]]) });

    await mapIO.exportApolloBin();

    expect(bridge.exportBin).toHaveBeenCalledWith(
      [crosswalk()],
      UTM_PRESETS.sunnyvale,
      expect.any(Function),
      { baseMapSource: 'cached' },
    );
    expect(fileIOMock.downloadBlob).toHaveBeenCalledWith(
      expect.any(Blob),
      'base_map-20260608123456.bin',
    );
    const downloadedBlob = fileIOMock.downloadBlob.mock.calls[0]![0] as Blob;
    await expect(downloadedBlob.arrayBuffer()).resolves.toEqual(sourceBytes.buffer);
    sourceBytes[0] = 1;
    const defensiveCopy = new Uint8Array(await downloadedBlob.arrayBuffer());
    expect([...defensiveCopy]).toEqual([9, 8, 7]);
    expect(useTaskProgressStore.getState().activeTask).toBeNull();
  });

  it('strips .pb.txt as a full suffix when suggesting export filenames', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);
    bridge.exportText.mockResolvedValue(new Uint8Array([123, 10]));
    useApolloMapStore
      .getState()
      .setImported({ ...importInfo('base_map.pb.txt'), source: 'imported' }, null, {
        projection: { proj: UTM_PRESETS.sunnyvale },
      });
    useMapStore.setState({ entities: new Map([[crosswalk().id, crosswalk()]]) });

    await mapIO.exportApolloText();

    expect(fileIOMock.downloadBlob).toHaveBeenCalledWith(
      expect.any(Blob),
      'base_map-20260608123456.txt',
    );
  });

  it('prompts for projection and remembers metadata when exporting a newly drawn map', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);
    bridge.exportText.mockResolvedValue(new Uint8Array([123, 10]));
    useProjDialogStore.setState({ request: vi.fn().mockResolvedValue(UTM_PRESETS.beijing) });
    useMapStore.setState({ entities: new Map([[crosswalk().id, crosswalk()]]) });

    await mapIO.exportApolloText();

    expect(bridge.exportText).toHaveBeenCalledWith(
      [crosswalk()],
      UTM_PRESETS.beijing,
      expect.any(Function),
      { baseMapSource: 'blank' },
    );
    expect(fileIOMock.downloadBlob).toHaveBeenCalledWith(
      expect.any(Blob),
      'apollo-map-20260608123456.txt',
    );
    expect(useApolloMapStore.getState().info).toMatchObject({
      source: 'created',
      filename: 'apollo-map',
      counts: { crosswalk: 1 },
      projString: UTM_PRESETS.beijing,
    });
    // A headerless blank export deliberately omits the header; remembering the
    // created context must not backfill a fabricated projection/bounds header.
    expect(useApolloMapStore.getState().header).toBeNull();
  });

  it('reuses the edited header projection and bounds for later created-map exports', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);
    bridge.exportText.mockResolvedValue(new Uint8Array([123, 10]));
    bridge.exportBin.mockResolvedValue(new Uint8Array([1, 2, 3]));
    const request = vi.fn().mockResolvedValue(UTM_PRESETS.beijing);
    useProjDialogStore.setState({ request });
    useMapStore.setState({ entities: new Map([[crosswalk().id, crosswalk()]]) });

    await mapIO.exportApolloText();
    expect(request).toHaveBeenCalledTimes(1);
    expect(useApolloMapStore.getState().header).toBeNull();

    const store = useApolloMapStore.getState();
    store.updateHeaderField('projection', UTM_PRESETS.sunnyvale);
    store.updateHeaderField('left', 12.5);

    await mapIO.exportApolloBin();

    expect(request).toHaveBeenCalledTimes(1);
    expect(bridge.exportBin).toHaveBeenCalledWith(
      [crosswalk()],
      UTM_PRESETS.sunnyvale,
      expect.any(Function),
      {
        baseMapSource: 'blank',
        header: { projection: { proj: UTM_PRESETS.sunnyvale }, left: 12.5 },
      },
    );
    expect(useApolloMapStore.getState().info).toMatchObject({
      source: 'created',
      projString: UTM_PRESETS.sunnyvale,
    });
  });

  it('keeps headerless created exports idempotent and remembers only author header fields', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);
    bridge.exportText.mockResolvedValue(new Uint8Array([123, 10]));
    const request = vi.fn().mockResolvedValue(UTM_PRESETS.beijing);
    useProjDialogStore.setState({ request });
    useApolloMapStore.getState().updateHeaderField('version', 'draft-v1');
    useMapStore.setState({ entities: new Map([[crosswalk().id, crosswalk()]]) });

    await mapIO.exportApolloText();
    await mapIO.exportApolloText();

    expect(request).toHaveBeenCalledTimes(1);
    expect(bridge.exportText).toHaveBeenNthCalledWith(
      1,
      [crosswalk()],
      UTM_PRESETS.beijing,
      expect.any(Function),
      { baseMapSource: 'blank', header: { version: 'draft-v1' } },
    );
    expect(bridge.exportText).toHaveBeenNthCalledWith(
      2,
      [crosswalk()],
      UTM_PRESETS.beijing,
      expect.any(Function),
      { baseMapSource: 'blank', header: { version: 'draft-v1' } },
    );
    expect(useApolloMapStore.getState().header).toEqual({ version: 'draft-v1' });
  });

  it('exports explicit blank-map header without prompting and forwards includeEditorMeta=false', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);
    bridge.exportText.mockResolvedValue(new Uint8Array([123, 10]));
    const request = vi.fn().mockResolvedValue(UTM_PRESETS.beijing);
    useProjDialogStore.setState({ request });
    const store = useApolloMapStore.getState();
    store.updateHeaderField('projection', UTM_PRESETS.sunnyvale);
    store.updateHeaderField('left', 1);
    store.setIncludeEditorMeta(false);
    useMapStore.setState({ entities: new Map([[crosswalk().id, crosswalk()]]) });

    await mapIO.exportApolloText();

    expect(request).not.toHaveBeenCalled();
    expect(bridge.exportText).toHaveBeenCalledWith(
      [crosswalk()],
      UTM_PRESETS.sunnyvale,
      expect.any(Function),
      {
        baseMapSource: 'blank',
        header: { projection: { proj: UTM_PRESETS.sunnyvale }, left: 1 },
        includeEditorMeta: false,
      },
    );
    expect(useApolloMapStore.getState().header).toEqual({
      projection: { proj: UTM_PRESETS.sunnyvale },
      left: 1,
    });
  });

  it('cancels created-map export when projection selection is cancelled', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);
    useProjDialogStore.setState({ request: vi.fn().mockResolvedValue(null) });
    useMapStore.setState({ entities: new Map([[crosswalk().id, crosswalk()]]) });

    await mapIO.exportApolloBin();

    expect(bridge.exportBin).not.toHaveBeenCalled();
    expect(fileIOMock.downloadBlob).not.toHaveBeenCalled();
    expect(useTaskProgressStore.getState().activeTask).toBeNull();
  });

  it('records export errors and still ends the task', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    useApolloMapStore
      .getState()
      .setImported({ ...importInfo('base_map.bin'), source: 'imported' }, null, null);
    useMapStore.setState({ entities: new Map([[crosswalk().id, crosswalk()]]) });
    bridge.exportBin.mockRejectedValue(new Error('encode failed'));

    await mapIO.exportApolloBin();

    expect(useApolloMapStore.getState().lastError).toBe('Export failed: encode failed');
    expect(fileIOMock.downloadBlob).not.toHaveBeenCalled();
    expect(useTaskProgressStore.getState().activeTask).toBeNull();
    expect(errorSpy).toHaveBeenCalledWith('[mapIO] export failed', expect.any(Error));
    errorSpy.mockRestore();
  });

  it('records download failures without remembering a newly created map export', async () => {
    const bridge = fakeBridge();
    const mapIO = await importMapIOModule(bridge);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    bridge.exportText.mockResolvedValue(new Uint8Array([123, 10]));
    fileIOMock.downloadBlob.mockImplementation(() => {
      throw new Error('download failed');
    });
    useProjDialogStore.setState({ request: vi.fn().mockResolvedValue(UTM_PRESETS.beijing) });
    useMapStore.setState({ entities: new Map([[crosswalk().id, crosswalk()]]) });

    await mapIO.exportApolloText();

    expect(bridge.exportText).toHaveBeenCalledWith(
      [crosswalk()],
      UTM_PRESETS.beijing,
      expect.any(Function),
      { baseMapSource: 'blank' },
    );
    expect(useApolloMapStore.getState().lastError).toBe('Export failed: download failed');
    expect(useApolloMapStore.getState().info).toBeNull();
    expect(useTaskProgressStore.getState().activeTask).toBeNull();
    expect(errorSpy).toHaveBeenCalledWith('[mapIO] export failed', expect.any(Error));
    errorSpy.mockRestore();
  });
});
