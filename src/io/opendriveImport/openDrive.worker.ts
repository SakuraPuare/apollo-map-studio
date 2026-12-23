/// <reference lib="webworker" />
import { convertOpenDriveText } from './convert';
import type {
  OpenDriveImportErrorResponse,
  OpenDriveImportRequest,
  OpenDriveImportResponse,
} from './protocol';

declare const self: DedicatedWorkerGlobalScope;

self.onmessage = (event: MessageEvent<OpenDriveImportRequest>) => {
  const request = event.data;
  if (request.type !== 'IMPORT_XODR') return;
  try {
    const result = convertOpenDriveText(request.text, request.projString);
    const response: OpenDriveImportResponse = {
      type: 'IMPORT_RESULT',
      requestId: request.requestId,
      result,
    };
    self.postMessage(response);
  } catch (error) {
    const response: OpenDriveImportErrorResponse = {
      type: 'ERROR',
      requestId: request.requestId,
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    };
    self.postMessage(response);
  }
};
