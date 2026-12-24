import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createApolloEntity } from '@/core/geometry/apolloCompile';
import { useApolloMapStore } from '@/store/apolloMapStore';
import { useMapStore } from '@/store/mapStore';
import { useProjDialogStore } from '@/store/projDialogStore';
import { useTaskProgressStore } from '@/store/taskProgressStore';
import { ApolloIOBridge, type ApolloIOWorkerPort } from '../apolloIOBridge';
import { createMapIO } from '../mapIO';
import { decodeMapBin } from '../proto/binCodec';
import { decodeMapText } from '../proto/textCodec';
import { entityCounts, readHeaderProjString } from '../proto/adapter';
import { UTM_PRESETS } from '../proto/projection';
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
      workerOnMessage({ data: request } as MessageEvent<ApolloIORequest>);
    });
  }

  terminate(): void {
    if (activePort === this) activePort = null;
  }
}

function installWorkerSelf(): void {
  const fakeSelf = {
    postMessage(response: ApolloIOResponse) {
      activePort?.onmessage?.({
        data: structuredClone(response),
      } as MessageEvent<ApolloIOResponse>);
    },
    addEventListener() {},
    removeEventListener() {},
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

  it('imports the demo text fixture through the real worker', async () => {
    const { mapIO } = await createLiveMapIO();
    const bytes = readFixture(TXT_FIXTURE);
    fileIOMock.pickFile.mockResolvedValue(fixtureFile('base_map.txt', bytes));
    fileIOMock.readFileAsBytes.mockResolvedValue(bytes);

    const info = await mapIO.pickAndImportApollo();

    expect(info).toMatchObject({
      source: 'imported',
      filename: 'base_map.txt',
    });
    expect(entityTypeCounts(useMapStore.getState().entities.values())).toMatchObject({
      lane: 1,
      stopSign: 1,
    });
  });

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
    expect(readHeaderProjString(decoded)).toBe(UTM_PRESETS.beijing);
    expect(useApolloMapStore.getState().info).toMatchObject({
      source: 'created',
      filename: 'apollo-map',
      projString: UTM_PRESETS.beijing,
    });
  });
});
