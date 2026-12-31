import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { createApolloEntity } from '@/core/geometry/apolloCompile';
import { useApolloMapStore } from '@/stores/apolloMapStore';
import { useMapStore } from '@/stores/mapStore';
import { useProjDialogStore } from '@/stores/projDialogStore';
import { useTaskProgressStore } from '@/stores/taskProgressStore';
import { ApolloIOBridge, type ApolloIOWorkerPort } from '../apolloIOBridge';
import { createMapIO } from '../mapIO';
import { decodeMapBin } from '../proto/binCodec';
import { decodeMapText } from '../proto/textCodec';
import { entityCounts, readHeaderProjString } from '../proto/adapter';
import { LOCAL_ENU_PROJ, UTM_PRESETS, makeProjection } from '../proto/projection';
import type { ApolloIORequest, ApolloIOResponse } from '../apolloIOProtocol';
import type { MapEntity } from '@/types/entities';

const fileIOMock = vi.hoisted(() => ({
  pickFile: vi.fn(),
  readFileAsBytes: vi.fn(),
  downloadBlob: vi.fn(),
}));

vi.mock('../fileIO', () => fileIOMock);

const BIN_FIXTURE = path.resolve(
  import.meta.dirname,
  '../__fixtures__/apollo/borregas_ave/base_map.bin',
);
const TXT_FIXTURE = path.resolve(import.meta.dirname, '../__fixtures__/apollo/demo/base_map.txt');
const INVALID_FIXTURE = path.resolve(
  import.meta.dirname,
  '../__fixtures__/apollo/invalid/not_apollo_map.json',
);
const ASSETS_DEMO = path.resolve(import.meta.dirname, '../../../assets/map_data/demo');
const STRAIGHT_ROAD_BIN = path.resolve(
  import.meta.dirname,
  '../../../assets/map_data/Straight_Road_V1.0/base_map.bin',
);
const DEMO_ROUTING_TXT = path.join(ASSETS_DEMO, 'routing_map.txt');

function hasAsset(file: string): boolean {
  if (!existsSync(file)) return false;
  const head = readFileSync(file).subarray(0, 32);
  return !new TextDecoder().decode(head).startsWith('version https://git-lfs');
}

const BIN_ENTITY_COUNTS = {
  crosswalk: 6,
  junction: 2,
  lane: 60,
  road: 37,
  signal: 15,
  stopSign: 2,
};

type WorkerMessageHandler = (event: MessageEvent<ApolloIORequest>) => void;

let workerOnMessage: WorkerMessageHandler | null = null;
let workerMessageListeners = new Set<WorkerMessageHandler>();
let activePort: LoopbackWorker | null = null;
let workerReady: Promise<void> | null = null;

class LoopbackWorker implements ApolloIOWorkerPort {
  onmessage: ((event: MessageEvent<ApolloIOResponse>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;

  postMessage(request: ApolloIORequest): void {
    queueMicrotask(() => {
      if (!workerOnMessage) {
        this.onerror?.({ message: 'Apollo IO worker handler is not installed.' } as ErrorEvent);
        return;
      }
      const event = { data: request } as MessageEvent<ApolloIORequest>;
      // Real workers deliver a message to `self.onmessage` and to every
      // registered `message` listener (the projection prompt awaits one).
      workerOnMessage(event);
      for (const handler of [...workerMessageListeners]) handler(event);
    });
  }

  terminate(): void {
    if (activePort === this) activePort = null;
  }
}

function installWorkerSelf(): void {
  workerMessageListeners = new Set<WorkerMessageHandler>();
  const fakeSelf = {
    postMessage(response: ApolloIOResponse) {
      activePort?.onmessage?.({
        data: structuredClone(response),
      } as MessageEvent<ApolloIOResponse>);
    },
    addEventListener(type: string, handler: WorkerMessageHandler) {
      if (type === 'message') workerMessageListeners.add(handler);
    },
    removeEventListener(type: string, handler: WorkerMessageHandler) {
      if (type === 'message') workerMessageListeners.delete(handler);
    },
    set onmessage(handler: WorkerMessageHandler) {
      workerOnMessage = handler;
    },
  };
  vi.stubGlobal('self', fakeSelf);
}

async function ensureWorkerLoaded(): Promise<void> {
  if (!workerReady) {
    installWorkerSelf();
    workerReady = import('../apolloIO.worker').then(() => {
      if (!workerOnMessage) {
        throw new Error('apolloIO.worker did not register self.onmessage');
      }
    });
  }
  await workerReady;
}

function fixtureFile(name: string, bytes: Uint8Array): File {
  return new File([bytes.slice()], name);
}

function readFixture(filePath: string): Uint8Array {
  return new Uint8Array(readFileSync(filePath));
}

function entityTypeCounts(entities: Iterable<MapEntity>): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const entity of entities) counts[entity.entityType] = (counts[entity.entityType] ?? 0) + 1;
  return counts;
}

function resetStores(): void {
  useApolloMapStore.getState().clear();
  useMapStore.setState({ entities: new Map() });
  useMapStore.temporal.getState().clear();
  useTaskProgressStore.setState({ activeTask: null });
  useProjDialogStore.setState({
    pending: false,
    resolver: null,
    request: vi.fn().mockResolvedValue(UTM_PRESETS.beijing),
  });
}

async function createLiveMapIO() {
  await ensureWorkerLoaded();
  const bridge = new ApolloIOBridge(() => {
    const port = new LoopbackWorker();
    activePort = port;
    return port;
  });
  return { bridge, mapIO: createMapIO({ bridge }) };
}

beforeEach(() => {
  vi.clearAllMocks();
  resetStores();
});

afterEach(async () => {
  resetStores();
  if (activePort && workerOnMessage) {
    workerOnMessage({
      data: { type: 'CLEAR', requestId: 'cleanup' },
    } as MessageEvent<ApolloIORequest>);
  }
});

describe('mapIO live worker integration', () => {
  it('imports the borregas binary fixture through the real worker and stores entities', async () => {
    const { mapIO } = await createLiveMapIO();
    const bytes = readFixture(BIN_FIXTURE);
    const file = fixtureFile('base_map.bin', bytes);
    fileIOMock.pickFile.mockResolvedValue(file);
    fileIOMock.readFileAsBytes.mockResolvedValue(bytes);

    const info = await mapIO.pickAndImportApollo();

    expect(info).toMatchObject({
      source: 'imported',
      filename: 'base_map.bin',
    });
    expect(info?.projString).toContain('+proj=utm');
    expect(useApolloMapStore.getState().lastError).toBeNull();
    expect(useApolloMapStore.getState().header).toBeTruthy();
    expect(useApolloMapStore.getState().bounds).toBeTruthy();
    expect(entityTypeCounts(useMapStore.getState().entities.values())).toMatchObject(
      BIN_ENTITY_COUNTS,
    );
    expect(useTaskProgressStore.getState().activeTask).toBeNull();
  });

  it('exports an imported map as bin and text, then reimports the binary without losing lanes', async () => {
    const { mapIO } = await createLiveMapIO();
    const bytes = readFixture(BIN_FIXTURE);
    fileIOMock.pickFile.mockResolvedValue(fixtureFile('base_map.bin', bytes));
    fileIOMock.readFileAsBytes.mockResolvedValue(bytes);

    const imported = await mapIO.pickAndImportApollo();
    expect(imported).toBeTruthy();

    const downloaded: Array<{ blob: Blob; filename: string }> = [];
    fileIOMock.downloadBlob.mockImplementation((blob: Blob, filename: string) => {
      downloaded.push({ blob, filename });
    });

    await mapIO.exportApolloBin();
    await mapIO.exportApolloText();

    expect(downloaded).toHaveLength(2);
    expect(downloaded[0]!.filename).toMatch(/^base_map-\d{14}\.bin$/);
    expect(downloaded[1]!.filename).toMatch(/^base_map-\d{14}\.txt$/);

    const exportedBin = new Uint8Array(await downloaded[0]!.blob.arrayBuffer());
    const decodedBin = await decodeMapBin(exportedBin);
    expect(entityCounts(decodedBin).lane).toBe(60);
    expect(readHeaderProjString(decodedBin)).toBe(imported!.projString);

    const exportedText = await downloaded[1]!.blob.text();
    const decodedText = await decodeMapText(exportedText);
    expect(entityCounts(decodedText).lane).toBe(60);

    fileIOMock.pickFile.mockResolvedValue(fixtureFile('roundtrip.bin', exportedBin));
    fileIOMock.readFileAsBytes.mockResolvedValue(exportedBin);
    const reimported = await mapIO.pickAndImportApollo();

    expect(reimported?.filename).toBe('roundtrip.bin');
    expect(entityTypeCounts(useMapStore.getState().entities.values()).lane).toBe(60);
    expect(useApolloMapStore.getState().lastError).toBeNull();
  });

  it('imports the demo text fixture at Sunnyvale after correcting the mismatched tmerc header', async () => {
    const { mapIO } = await createLiveMapIO();
    const bytes = readFixture(TXT_FIXTURE);
    fileIOMock.pickFile.mockResolvedValue(fixtureFile('base_map.txt', bytes));
    fileIOMock.readFileAsBytes.mockResolvedValue(bytes);

    const info = await mapIO.pickAndImportApollo();

    expect(info).toMatchObject({
      source: 'imported',
      filename: 'base_map.txt',
    });
    // The demo header declares a Sunnyvale tmerc but stores UTM 10N meters.
    expect(info?.projString).toBe(UTM_PRESETS.sunnyvale);
    const bounds = useApolloMapStore.getState().bounds;
    expect(bounds).toBeTruthy();
    const [[west, south], [east, north]] = bounds!;
    expect(west).toBeGreaterThan(-122.1);
    expect(east).toBeLessThan(-121.9);
    expect(south).toBeGreaterThan(37.3);
    expect(north).toBeLessThan(37.5);
    expect(entityTypeCounts(useMapStore.getState().entities.values())).toMatchObject({
      lane: 1,
      stopSign: 1,
    });
  });

  it('corrects the demo header on export and omits editor_meta for an untouched import', async () => {
    const { mapIO } = await createLiveMapIO();
    const bytes = readFixture(TXT_FIXTURE);
    fileIOMock.pickFile.mockResolvedValue(fixtureFile('base_map.txt', bytes));
    fileIOMock.readFileAsBytes.mockResolvedValue(bytes);
    await mapIO.pickAndImportApollo();

    const downloaded: Blob[] = [];
    fileIOMock.downloadBlob.mockImplementation((blob: Blob) => {
      downloaded.push(blob);
    });
    await mapIO.exportApolloBin();

    const exported = await decodeMapBin(new Uint8Array(await downloaded[0]!.arrayBuffer()));
    expect(readHeaderProjString(exported)).toBe(UTM_PRESETS.sunnyvale);
    const exportedRecord = exported as Record<string, unknown>;
    expect(exportedRecord.editor_meta).toBeUndefined();
    expect(entityCounts(exported).lane).toBe(1);
  });

  it.runIf(hasAsset(DEMO_ROUTING_TXT))(
    'rejects demo routing_map.txt with a clear error and keeps the current map',
    async () => {
      const { mapIO } = await createLiveMapIO();
      const baseBytes = readFixture(TXT_FIXTURE);
      fileIOMock.pickFile.mockResolvedValue(fixtureFile('base_map.txt', baseBytes));
      fileIOMock.readFileAsBytes.mockResolvedValue(baseBytes);
      await mapIO.pickAndImportApollo();

      const routingBytes = readFixture(DEMO_ROUTING_TXT);
      fileIOMock.pickFile.mockResolvedValue(fixtureFile('routing_map.txt', routingBytes));
      fileIOMock.readFileAsBytes.mockResolvedValue(routingBytes);
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      try {
        await expect(mapIO.pickAndImportApollo()).resolves.toBeNull();
        expect(useApolloMapStore.getState().lastError).toMatch(/Not an Apollo HD Map text proto/);
        expect(entityTypeCounts(useMapStore.getState().entities.values())).toMatchObject({
          lane: 1,
          stopSign: 1,
        });
      } finally {
        errorSpy.mockRestore();
      }
    },
  );

  it.runIf(hasAsset(TXT_FIXTURE))(
    'exports routing_map as text proto through the bridge',
    async () => {
      const { bridge, mapIO } = await createLiveMapIO();
      const baseBytes = readFixture(TXT_FIXTURE);
      fileIOMock.pickFile.mockResolvedValue(fixtureFile('base_map.txt', baseBytes));
      fileIOMock.readFileAsBytes.mockResolvedValue(baseBytes);
      const imported = await mapIO.pickAndImportApollo();
      const entities = Array.from(useMapStore.getState().entities.values());
      const bytes = await bridge.exportText(entities, imported!.projString, undefined, {
        baseMapSource: 'cached',
        variant: 'routing',
      });
      const text = new TextDecoder().decode(bytes);
      expect(text).toContain(`hdmap_version: "03/10/17_22.46.20"`);
      expect(text).toContain('node {');
    },
  );

  it.runIf(hasAsset(STRAIGHT_ROAD_BIN))(
    'imports a projection-less local-ENU map with the local suggestion and exports it without injecting header projection or bounds',
    async () => {
      const { mapIO } = await createLiveMapIO();
      const importRequest = vi.fn(
        (options?: { initialValue?: string | null; suggestionReason?: string | null }) =>
          Promise.resolve(options?.initialValue ?? null),
      );
      useProjDialogStore.setState({ request: importRequest });
      const bytes = readFixture(STRAIGHT_ROAD_BIN);
      fileIOMock.pickFile.mockResolvedValue(fixtureFile('base_map.bin', bytes));
      fileIOMock.readFileAsBytes.mockResolvedValue(bytes);

      const info = await mapIO.pickAndImportApollo();

      expect(info?.projString).toBe(LOCAL_ENU_PROJ);
      expect(importRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          initialValue: LOCAL_ENU_PROJ,
          suggestionReason: 'local-coordinates',
        }),
      );
      const importedDecoded = await decodeMapBin(bytes);
      const importedHeader = importedDecoded.header as Record<string, unknown>;
      expect(importedHeader.projection).toBeUndefined();

      const downloaded: Blob[] = [];
      fileIOMock.downloadBlob.mockImplementation((blob: Blob) => {
        downloaded.push(blob);
      });
      await mapIO.exportApolloBin();

      const exported = await decodeMapBin(new Uint8Array(await downloaded[0]!.arrayBuffer()));
      const exportedRecord = exported as Record<string, unknown>;
      const header = exported.header as Record<string, unknown>;
      expect(header.projection).toBeUndefined();
      expect(header.left).toBeUndefined();
      expect(header.bottom).toBeUndefined();
      expect(header.right).toBeUndefined();
      expect(header.top).toBeUndefined();
      expect(exportedRecord.editor_meta).toBeUndefined();
      expect(Object.keys(header).sort()).toEqual(Object.keys(importedHeader).sort());
      expect(entityCounts(exported).lane).toBe(entityCounts(importedDecoded).lane);
    },
  );

  it('records an import error when the selected file is not an Apollo map', async () => {
    const { mapIO } = await createLiveMapIO();
    const bytes = readFixture(INVALID_FIXTURE);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    fileIOMock.pickFile.mockResolvedValue(fixtureFile('not_apollo_map.json', bytes));
    fileIOMock.readFileAsBytes.mockResolvedValue(bytes);

    try {
      await expect(mapIO.pickAndImportApollo()).resolves.toBeNull();
      expect(useApolloMapStore.getState().lastError).toMatch(
        /^Unsupported file: not_apollo_map\.json/,
      );
      expect(useMapStore.getState().entities.size).toBe(0);
      expect(useTaskProgressStore.getState().activeTask).toBeNull();
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('exports a newly drawn map from a blank base after the projection prompt', async () => {
    const { mapIO } = await createLiveMapIO();
    const lane = createApolloEntity(
      'lane',
      'drawCatmullRom',
      [
        [116.4, 39.9],
        [116.401, 39.9004],
        [116.402, 39.9001],
      ],
      [],
    );
    useMapStore.getState().addEntity(lane);

    const downloaded: Blob[] = [];
    fileIOMock.downloadBlob.mockImplementation((blob: Blob) => {
      downloaded.push(blob);
    });

    await mapIO.exportApolloBin();

    expect(useProjDialogStore.getState().request).toHaveBeenCalled();
    expect(downloaded).toHaveLength(1);
    const exported = new Uint8Array(await downloaded[0]!.arrayBuffer());
    const decoded = await decodeMapBin(exported);
    expect(entityCounts(decoded).lane).toBe(1);
    // Blank exports must not fabricate header projection or bounds the author
    // never set in the metadata form.
    expect(decoded.header).toBeUndefined();
    expect(useApolloMapStore.getState().header).toBeNull();
    expect(useApolloMapStore.getState().info).toMatchObject({
      source: 'created',
      filename: 'apollo-map',
      projString: UTM_PRESETS.beijing,
    });
  });

  it('uses the edited header projection and matching coordinates on later created-map exports', async () => {
    const { mapIO } = await createLiveMapIO();
    const lane = createApolloEntity(
      'lane',
      'drawCatmullRom',
      [
        [116.4, 39.9],
        [116.401, 39.9004],
        [116.402, 39.9001],
      ],
      [],
    );
    useMapStore.getState().addEntity(lane);

    const downloaded: Blob[] = [];
    fileIOMock.downloadBlob.mockImplementation((blob: Blob) => {
      downloaded.push(blob);
    });

    await mapIO.exportApolloBin();
    const first = await decodeMapBin(new Uint8Array(await downloaded[0]!.arrayBuffer()));
    expect(first.header).toBeUndefined();
    expect(useApolloMapStore.getState().header).toBeNull();
    expect(useApolloMapStore.getState().info).toMatchObject({
      source: 'created',
      projString: UTM_PRESETS.beijing,
    });

    useApolloMapStore.getState().updateHeaderField('projection', UTM_PRESETS.sunnyvale);
    await mapIO.exportApolloBin();

    expect(useProjDialogStore.getState().request).toHaveBeenCalledTimes(1);
    expect(downloaded).toHaveLength(2);
    const second = await decodeMapBin(new Uint8Array(await downloaded[1]!.arrayBuffer()));
    expect(second.header).toEqual({ projection: { proj: UTM_PRESETS.sunnyvale } });
    const exportedProjection = readHeaderProjString(second);
    expect(exportedProjection).toBe(UTM_PRESETS.sunnyvale);
    const lanes = second.lane as Array<{
      central_curve?: {
        segment?: Array<{ line_segment?: { point?: Array<{ x: number; y: number }> } }>;
      };
    }>;
    const point = lanes[0]?.central_curve?.segment?.[0]?.line_segment?.point?.[0];
    expect(point).toBeTruthy();
    const lonLat = makeProjection(exportedProjection!).toLonLat({ x: point!.x, y: point!.y });
    expect(lonLat.x).toBeCloseTo(116.4, 5);
    expect(lonLat.y).toBeCloseTo(39.9, 5);
    expect(useApolloMapStore.getState().info).toMatchObject({
      source: 'created',
      projString: UTM_PRESETS.sunnyvale,
    });
  });

  it('exports explicit blank-map header fields without recomputing bounds or adding editor_meta', async () => {
    const { mapIO } = await createLiveMapIO();
    const lane = createApolloEntity(
      'lane',
      'drawBezier',
      [],
      [
        { point: [116.4, 39.9], handleIn: null, handleOut: null },
        { point: [116.401, 39.9], handleIn: null, handleOut: null },
      ],
    );
    useMapStore.getState().addEntity(lane);
    const store = useApolloMapStore.getState();
    store.updateHeaderField('version', 'blank-v1');
    store.updateHeaderField('projection', UTM_PRESETS.beijing);
    store.updateHeaderField('left', 100.25);
    store.updateHeaderField('top', 200.5);
    store.updateHeaderField('right', 300.75);
    store.updateHeaderField('bottom', 400.125);
    store.setIncludeEditorMeta(false);

    const downloaded: Blob[] = [];
    fileIOMock.downloadBlob.mockImplementation((blob: Blob) => {
      downloaded.push(blob);
    });

    await mapIO.exportApolloBin();

    // Explicit projection skips the projection prompt.
    expect(useProjDialogStore.getState().request).not.toHaveBeenCalled();
    expect(downloaded).toHaveLength(1);
    const decoded = await decodeMapBin(new Uint8Array(await downloaded[0]!.arrayBuffer()));
    const header = decoded.header as Record<string, unknown>;
    expect(new TextDecoder().decode(header.version as Uint8Array)).toBe('blank-v1');
    expect(header.projection).toEqual({ proj: UTM_PRESETS.beijing });
    expect(header.left).toBe(100.25);
    expect(header.top).toBe(200.5);
    expect(header.right).toBe(300.75);
    expect(header.bottom).toBe(400.125);
    expect(decoded.editor_meta).toBeUndefined();
  });

  it('omits editor_meta when includeEditorMeta is false for an imported map', async () => {
    const { mapIO } = await createLiveMapIO();
    const bytes = readFixture(BIN_FIXTURE);
    fileIOMock.pickFile.mockResolvedValue(fixtureFile('base_map.bin', bytes));
    fileIOMock.readFileAsBytes.mockResolvedValue(bytes);
    await mapIO.pickAndImportApollo();
    useApolloMapStore.getState().setIncludeEditorMeta(false);

    const downloaded: Blob[] = [];
    fileIOMock.downloadBlob.mockImplementation((blob: Blob) => {
      downloaded.push(blob);
    });
    await mapIO.exportApolloBin();

    const exported = await decodeMapBin(new Uint8Array(await downloaded[0]!.arrayBuffer()));
    const exportedRecord = exported as Record<string, unknown>;
    expect(exportedRecord.editor_meta).toBeUndefined();
  });
});
