import { convertOpenDriveText } from './convert';
import type {
  OpenDriveImportRequest,
  OpenDriveImportResponse,
  OpenDriveImportResult,
  OpenDriveImportWorkerPort,
} from './protocol';

export { convertOpenDriveText };
export type { OpenDriveImportResult };

/** Main-thread port used by the application controller to import `.xodr` text. */
export interface OpenDriveImportPort {
  importXml(text: string, projString?: string): Promise<OpenDriveImportResult>;
}

export type OpenDriveImportWorkerFactory = () => OpenDriveImportWorkerPort | null;
export type OpenDriveTextConverter = (
  text: string,
  projString?: string,
) => OpenDriveImportResult | Promise<OpenDriveImportResult>;

export interface OpenDriveImportClientOptions {
  /** Worker factory; `null` forces the inline converter (Node/Vitest). */
  createWorker?: OpenDriveImportWorkerFactory;
  /** Inline converter used when no Worker exists or the Worker fails. */
  convert?: OpenDriveTextConverter;
  timeoutMs?: number;
}

interface PendingImport {
  text: string;
  projString?: string;
  resolve: (result: OpenDriveImportResult) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

const DEFAULT_TIMEOUT_MS = 120_000;

function defaultWorkerFactory(): OpenDriveImportWorkerPort | null {
  if (typeof Worker === 'undefined') return null;
  return new Worker(new URL('./openDrive.worker.ts', import.meta.url), { type: 'module' });
}

function errorFromWorkerMessage(msg: Extract<OpenDriveImportResponse, { type: 'ERROR' }>): Error {
  const error = new Error(msg.message);
  if (msg.stack) error.stack = msg.stack;
  return error;
}

/**
 * Off-main-thread OpenDRIVE importer. Parse + Apollo conversion run in a
 * dedicated Web Worker; when no Worker runtime exists (Node/Vitest) or the
 * Worker fails to start/crashes, the same conversion runs inline instead of
 * rejecting the import.
 */
export class OpenDriveImportClient implements OpenDriveImportPort {
  private worker: OpenDriveImportWorkerPort | null = null;
  private pending = new Map<string, PendingImport>();
  private counter = 0;
  private readonly createWorker: OpenDriveImportWorkerFactory;
  private readonly convert: OpenDriveTextConverter;
  private readonly timeoutMs: number;

  constructor(options: OpenDriveImportClientOptions = {}) {
    this.createWorker = options.createWorker ?? defaultWorkerFactory;
    this.convert = options.convert ?? convertOpenDriveText;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  importXml(text: string, projString?: string): Promise<OpenDriveImportResult> {
    let worker: OpenDriveImportWorkerPort | null;
    try {
      worker = this.ensureWorker();
    } catch {
      worker = null;
    }
    if (!worker) return this.convertInline(text, projString);

    const requestId = `xodr_${++this.counter}`;
    const postTarget = worker;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (!this.pending.delete(requestId)) return;
        reject(new Error(`OpenDRIVE import timed out after ${this.timeoutMs}ms`));
      }, this.timeoutMs);
      this.pending.set(requestId, { text, projString, resolve, reject, timer });
      const request: OpenDriveImportRequest = {
        type: 'IMPORT_XODR',
        requestId,
        text,
        projString,
      };
      try {
        postTarget.postMessage(request);
      } catch (error) {
        this.failWorker(postTarget, error);
      }
    });
  }

  /** Terminate the worker and reject in-flight imports; later calls may recreate it. */
  terminate(): void {
    this.disposeWorker();
    const error = new Error('OpenDRIVE import client terminated.');
    const pending = [...this.pending.values()];
    this.pending.clear();
    for (const entry of pending) entry.reject(error);
  }

  private ensureWorker(): OpenDriveImportWorkerPort | null {
    if (this.worker) return this.worker;
    const worker = this.createWorker();
    if (!worker) return null;
    this.worker = worker;
    worker.onmessage = (event) => this.handleMessage(event.data);
    worker.onerror = (event) =>
      this.failWorker(worker, new Error(`OpenDRIVE import worker error: ${event.message}`));
    return worker;
  }

  private handleMessage(msg: OpenDriveImportResponse): void {
    const entry = this.pending.get(msg.requestId);
    if (!entry) return;
    clearTimeout(entry.timer);
    this.pending.delete(msg.requestId);
    if (msg.type === 'IMPORT_RESULT') {
      entry.resolve(msg.result);
      return;
    }
    entry.reject(errorFromWorkerMessage(msg));
  }

  private convertInline(text: string, projString?: string): Promise<OpenDriveImportResult> {
    return Promise.resolve().then(() => this.convert(text, projString));
  }

  /**
   * Worker infrastructure failure (failed to load, crash, postMessage error):
   * fall back to main-thread conversion for every in-flight request.
   */
  private failWorker(worker: OpenDriveImportWorkerPort, _error: unknown): void {
    if (this.worker !== worker) return;
    this.disposeWorker();
    const pending = [...this.pending.values()];
    this.pending.clear();
    for (const entry of pending) {
      this.convertInline(entry.text, entry.projString).then(entry.resolve, entry.reject);
    }
  }

  private disposeWorker(): void {
    const worker = this.worker;
    this.worker = null;
    for (const entry of this.pending.values()) clearTimeout(entry.timer);
    if (!worker) return;
    worker.onmessage = null;
    worker.onerror = null;
    worker.terminate();
  }
}

export function createOpenDriveImportClient(
  options?: OpenDriveImportClientOptions,
): OpenDriveImportClient {
  return new OpenDriveImportClient(options);
}

export const openDriveImportClient = createOpenDriveImportClient();
