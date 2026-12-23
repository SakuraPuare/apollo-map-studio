import { afterEach, describe, expect, it, vi } from 'vitest';
import { UTM_PRESETS } from '../proto/projection';
import {
  OpenDriveImportClient,
  createOpenDriveImportClient,
  convertOpenDriveText,
  type OpenDriveImportClientOptions,
} from '../opendriveImport/client';
import type {
  OpenDriveImportRequest,
  OpenDriveImportResponse,
  OpenDriveImportWorkerPort,
} from '../opendriveImport/protocol';

const SUNNYVALE = UTM_PRESETS.sunnyvale;
const BEIJING = UTM_PRESETS.beijing;

function minimalXodr(projString: string): string {
  return `<?xml version="1.0"?>
<OpenDRIVE>
  <header revMajor="1" revMinor="4">
    <geoReference><![CDATA[${projString}]]></geoReference>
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
}

class FakeWorker implements OpenDriveImportWorkerPort {
  onmessage: ((event: MessageEvent<OpenDriveImportResponse>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  messages: OpenDriveImportRequest[] = [];
  postMessage = vi.fn((request: OpenDriveImportRequest) => {
    this.messages.push(request);
  });
  terminate = vi.fn();

  emit(response: OpenDriveImportResponse): void {
    this.onmessage?.({ data: response } as MessageEvent<OpenDriveImportResponse>);
  }

  fail(message: string): void {
    this.onerror?.({ message } as ErrorEvent);
  }
}

function workerClient(options: Pick<OpenDriveImportClientOptions, 'convert' | 'timeoutMs'> = {}) {
  const workers: FakeWorker[] = [];
  const createWorker = vi.fn(() => {
    const worker = new FakeWorker();
    workers.push(worker);
    return worker;
  });
  const client = new OpenDriveImportClient({ createWorker, ...options });
  return { client, workers, createWorker };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('OpenDriveImportClient', () => {
  it('converts inline when no Worker runtime is available', async () => {
    const convert = vi.fn(convertOpenDriveText);
    const client = createOpenDriveImportClient({ createWorker: () => null, convert });

    const result = await client.importXml(minimalXodr(SUNNYVALE));

    expect(convert).toHaveBeenCalledWith(minimalXodr(SUNNYVALE), undefined);
    expect(result.document.roads).toHaveLength(1);
    expect(result.entities.length).toBeGreaterThan(0);
    expect(result.projString).toContain('+proj=');
  });

  it('routes concurrent worker replies by request id', async () => {
    const { client, workers, createWorker } = workerClient();
    const sunnyvale = client.importXml(minimalXodr(SUNNYVALE));
    const beijing = client.importXml(minimalXodr(BEIJING), BEIJING);

    expect(createWorker).toHaveBeenCalledTimes(1);
    expect(workers[0]!.messages).toHaveLength(2);
    const [first, second] = workers[0]!.messages;
    expect(first).toMatchObject({ type: 'IMPORT_XODR', text: minimalXodr(SUNNYVALE) });
    expect(second).toMatchObject({
      type: 'IMPORT_XODR',
      text: minimalXodr(BEIJING),
      projString: BEIJING,
    });

    workers[0]!.emit({
      type: 'IMPORT_RESULT',
      requestId: second!.requestId,
      result: convertOpenDriveText(minimalXodr(BEIJING), BEIJING),
    });
    workers[0]!.emit({
      type: 'IMPORT_RESULT',
      requestId: first!.requestId,
      result: convertOpenDriveText(minimalXodr(SUNNYVALE)),
    });

    const [firstResult, secondResult] = await Promise.all([sunnyvale, beijing]);
    expect(firstResult.projString).toContain('+zone=10');
    expect(secondResult.projString).toContain('+zone=50');
    expect(workers[0]!.terminate).not.toHaveBeenCalled();
  });

  it('propagates worker conversion errors without falling back inline', async () => {
    const convert = vi.fn(convertOpenDriveText);
    const { client, workers } = workerClient({ convert });
    const promise = client.importXml(minimalXodr(SUNNYVALE));
    const request = workers[0]!.messages[0]!;

    workers[0]!.emit({
      type: 'ERROR',
      requestId: request.requestId,
      message: 'malformed XML',
      stack: 'Error: malformed XML\n    at parseOpenDrive',
    });

    await expect(promise).rejects.toThrow('malformed XML');
    await expect(promise).rejects.toMatchObject({
      stack: expect.stringContaining('parseOpenDrive'),
    });
    expect(convert).not.toHaveBeenCalled();
    expect(workers[0]!.terminate).not.toHaveBeenCalled();
  });

  it('falls back to inline conversion when the worker emits an error event', async () => {
    const convert = vi.fn(convertOpenDriveText);
    const { client, workers } = workerClient({ convert });
    const promise = client.importXml(minimalXodr(SUNNYVALE));

    workers[0]!.fail('failed to load module');

    const result = await promise;
    expect(result.document.roads).toHaveLength(1);
    expect(convert).toHaveBeenCalledWith(minimalXodr(SUNNYVALE), undefined);
    expect(workers[0]!.terminate).toHaveBeenCalledTimes(1);

    const next = client.importXml(minimalXodr(BEIJING));
    expect(workers).toHaveLength(2);
    workers[1]!.emit({
      type: 'IMPORT_RESULT',
      requestId: workers[1]!.messages[0]!.requestId,
      result: convertOpenDriveText(minimalXodr(BEIJING)),
    });
    await expect(next).resolves.toMatchObject({ projString: expect.stringContaining('+proj=') });
  });

  it('falls back to inline conversion when the Worker constructor throws', async () => {
    const convert = vi.fn(convertOpenDriveText);
    const client = new OpenDriveImportClient({
      createWorker: () => {
        throw new Error('Worker blocked by CSP');
      },
      convert,
    });

    const result = await client.importXml(minimalXodr(SUNNYVALE));

    expect(convert).toHaveBeenCalledTimes(1);
    expect(result.entities.length).toBeGreaterThan(0);
  });

  it('terminates the worker and rejects in-flight requests', async () => {
    const { client, workers, createWorker } = workerClient();
    const first = client.importXml(minimalXodr(SUNNYVALE));
    const second = client.importXml(minimalXodr(BEIJING));

    client.terminate();

    expect(workers[0]!.terminate).toHaveBeenCalledTimes(1);
    await expect(first).rejects.toThrow('terminated');
    await expect(second).rejects.toThrow('terminated');

    const next = client.importXml(minimalXodr(SUNNYVALE));
    expect(createWorker).toHaveBeenCalledTimes(2);
    workers[1]!.emit({
      type: 'IMPORT_RESULT',
      requestId: workers[1]!.messages[0]!.requestId,
      result: convertOpenDriveText(minimalXodr(SUNNYVALE)),
    });
    await expect(next).resolves.toMatchObject({ document: { roads: expect.any(Array) } });
  });

  it('times out a stuck worker request', async () => {
    vi.useFakeTimers();
    const { client, workers } = workerClient({ timeoutMs: 1000 });
    const promise = client.importXml(minimalXodr(SUNNYVALE));
    const assertion = expect(promise).rejects.toThrow('timed out after 1000ms');

    vi.advanceTimersByTime(1000);
    await assertion;
    expect(workers[0]!.terminate).not.toHaveBeenCalled();
  });

  it('does not reject after the worker replies before the timeout', async () => {
    vi.useFakeTimers();
    const { client, workers } = workerClient();
    const promise = client.importXml(minimalXodr(SUNNYVALE));
    const request = workers[0]!.messages[0]!;
    workers[0]!.emit({
      type: 'IMPORT_RESULT',
      requestId: request.requestId,
      result: convertOpenDriveText(minimalXodr(SUNNYVALE)),
    });
    vi.advanceTimersByTime(1000);
    await expect(promise).resolves.toMatchObject({ projString: expect.stringContaining('+proj=') });
  });
});
