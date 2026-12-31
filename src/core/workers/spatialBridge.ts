import type { WorkerPublicRequest, WorkerRequest, WorkerResponse } from './protocol';
import { chunkArray } from '@/utils/chunking';

const DEFAULT_TIMEOUT = 120_000; // Full map-data cold-layer sync can exceed 10s on large maps.
const SYNC_ENTITY_CHUNK_SIZE = 2_000;

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
type WorkerRequestPayload = DistributiveOmit<WorkerPublicRequest, 'requestId'>;

type SyncProgressHandler = (progress: Extract<WorkerResponse, { type: 'SYNC_PROGRESS' }>) => void;

type PendingEntry = {
  resolve: (value: WorkerResponse) => void;
  reject: (reason: Error) => void;
  timer: ReturnType<typeof setTimeout>;
  chunks?: Extract<WorkerResponse, { type: 'COLD_GROUPS_CHUNK' }>[];
  onProgress?: SyncProgressHandler;
};

export class SpatialWorkerBridge {
  private worker: Worker;
  private pending = new Map<string, PendingEntry>();
  private counter = 0;
  private disposed = false;
  private latestStateRequestId: string | null = null;

  constructor() {
    this.worker = new Worker(new URL('./spatial.worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
      const msg = e.data;
      const { requestId } = msg;
      const entry = this.pending.get(requestId);
      if (entry) {
        if (msg.type === 'SYNC_PROGRESS') {
          entry.onProgress?.(msg);
          return;
        }
        if (msg.type === 'COLD_GROUPS_CHUNK') {
          entry.chunks ??= [];
          entry.chunks.push(msg);
          return;
        }
        clearTimeout(entry.timer);
        this.pending.delete(requestId);
        entry.resolve(this.mergeChunks(entry, msg));
      }
    };
    this.worker.onerror = (e) => {
      const err = new Error(`Worker error: ${e.message}`);
      this.pending.forEach(({ reject, timer }) => {
        clearTimeout(timer);
        reject(err);
      });
      this.pending.clear();
    };
  }

  send<T extends WorkerResponse>(
    request: WorkerRequestPayload,
    timeout = DEFAULT_TIMEOUT,
  ): Promise<T> {
    return this.sendInternal<T>(request, timeout);
  }

  /**
   * Like `send`, but requests SYNC_PROGRESS updates from the worker and
   * forwards them to `onProgress` without settling the request early.
   */
  sendWithProgress<T extends WorkerResponse>(
    request: Extract<WorkerRequestPayload, { type: 'SYNC' }>,
    onProgress: SyncProgressHandler,
    timeout = DEFAULT_TIMEOUT,
  ): Promise<T> {
    return this.sendInternal<T>({ ...request, progress: true }, timeout, onProgress);
  }

  private sendInternal<T extends WorkerResponse>(
    request: WorkerRequestPayload,
    timeout: number,
    onProgress?: SyncProgressHandler,
  ): Promise<T> {
    if (this.disposed) return Promise.reject(new Error('Worker disposed'));
    const requestId = `req_${++this.counter}`;
    const messagePromise = this.registerPending<T>(requestId, timeout, onProgress);
    if (request.type === 'SYNC' || request.type === 'INCREMENTAL') {
      this.markLatestStateRequest(requestId);
    }
    if (request.type === 'SYNC' && request.entities.length > SYNC_ENTITY_CHUNK_SIZE) {
      void this.postChunkedSync(requestId, request, onProgress).catch((error: unknown) => {
        this.rejectPending(requestId, error);
      });
    } else {
      this.worker.postMessage({ ...request, requestId });
    }
    return messagePromise;
  }

  private registerPending<T extends WorkerResponse>(
    requestId: string,
    timeout: number,
    onProgress?: SyncProgressHandler,
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(requestId);
        reject(new Error(`Worker request ${requestId} timed out after ${timeout}ms`));
      }, timeout);
      this.pending.set(requestId, {
        resolve: resolve as (value: WorkerResponse) => void,
        reject,
        timer,
        onProgress,
      });
    });
  }

  private async postChunkedSync(
    requestId: string,
    request: Extract<WorkerRequestPayload, { type: 'SYNC' }>,
    onProgress?: SyncProgressHandler,
  ): Promise<void> {
    const total = request.entities.length;
    this.worker.postMessage({
      type: 'SYNC_BEGIN',
      requestId,
      total,
      excludeId: request.excludeId,
      style: request.style,
      ...(request.progress ? { progress: true } : {}),
    } satisfies Extract<WorkerRequest, { type: 'SYNC_BEGIN' }>);

    const chunks = chunkArray(request.entities, SYNC_ENTITY_CHUNK_SIZE);
    const postChunk = async (): Promise<void> => {
      const next = chunks.next();
      if (next.done) {
        if (!this.isCurrentStateRequest(requestId)) {
          this.rejectPending(requestId, new Error(`Worker request ${requestId} superseded`));
          return;
        }
        this.worker.postMessage({
          type: 'SYNC_FINISH',
          requestId,
        } satisfies Extract<WorkerRequest, { type: 'SYNC_FINISH' }>);
        return;
      }
      if (!this.isCurrentStateRequest(requestId)) {
        this.rejectPending(requestId, new Error(`Worker request ${requestId} superseded`));
        return;
      }
      const { items, offset, nextOffset } = next.value;
      this.worker.postMessage({
        type: 'SYNC_CHUNK',
        requestId,
        entities: items,
        offset,
        total,
      } satisfies Extract<WorkerRequest, { type: 'SYNC_CHUNK' }>);
      onProgress?.({
        type: 'SYNC_PROGRESS',
        requestId,
        phase: 'send',
        processed: nextOffset,
        total,
        unit: 'entities',
      });
      await this.yieldToMain();
      await postChunk();
    };

    await Promise.resolve();
    await postChunk();
  }

  private isCurrentStateRequest(requestId: string): boolean {
    return !this.disposed && this.latestStateRequestId === requestId && this.pending.has(requestId);
  }

  private markLatestStateRequest(requestId: string): void {
    const previousRequestId = this.latestStateRequestId;
    this.latestStateRequestId = requestId;
    if (previousRequestId && previousRequestId !== requestId) {
      this.rejectPending(
        previousRequestId,
        new Error(`Worker request ${previousRequestId} superseded`),
      );
    }
  }

  private rejectPending(requestId: string, error: unknown): void {
    const entry = this.pending.get(requestId);
    if (!entry) return;
    clearTimeout(entry.timer);
    this.pending.delete(requestId);
    entry.reject(error instanceof Error ? error : new Error(String(error)));
  }

  private yieldToMain(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 0));
  }

  private mergeChunks(entry: PendingEntry, msg: WorkerResponse): WorkerResponse {
    if (msg.type !== 'COLD_READY' || !entry.chunks?.length) return msg;
    const chunks = entry.chunks.toSorted((a, b) => a.offset - b.offset);
    return {
      ...msg,
      groups: chunks.flatMap((chunk) => chunk.groups),
    };
  }

  dispose() {
    this.disposed = true;
    this.worker.terminate();
    this.pending.forEach(({ reject, timer }) => {
      clearTimeout(timer);
      reject(new Error('Worker terminated'));
    });
    this.pending.clear();
  }
}
