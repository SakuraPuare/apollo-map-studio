import { afterEach, describe, expect, it, vi } from 'vitest';
import { UTM_PRESETS } from '../proto/projection';
import type { OpenDriveImportRequest, OpenDriveImportResponse } from '../opendriveImport/protocol';

const SUNNYVALE = UTM_PRESETS.sunnyvale;

const MINIMAL_XODR = `<?xml version="1.0"?>
<OpenDRIVE>
  <header revMajor="1" revMinor="4">
    <geoReference><![CDATA[${SUNNYVALE}]]></geoReference>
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

interface FakeWorkerScope {
  onmessage: ((event: MessageEvent<OpenDriveImportRequest>) => void) | null;
  postMessage: (response: OpenDriveImportResponse) => void;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

async function loadWorkerScope() {
  const responses: OpenDriveImportResponse[] = [];
  const scope: FakeWorkerScope = {
    onmessage: null,
    postMessage: (response) => {
      responses.push(response);
    },
  };
  vi.stubGlobal('self', scope);
  // Dynamic import is required: the worker module binds `self.onmessage`
  // on evaluation, so it must load after the fake scope is installed.
  vi.resetModules();
  await import('../opendriveImport/openDrive.worker');
  return { scope, responses };
}

function dispatch(scope: FakeWorkerScope, request: OpenDriveImportRequest): void {
  scope.onmessage?.({ data: request } as MessageEvent<OpenDriveImportRequest>);
}

describe('openDrive.worker', () => {
  it('posts a structured-cloneable conversion result', async () => {
    const { scope, responses } = await loadWorkerScope();

    dispatch(scope, {
      type: 'IMPORT_XODR',
      requestId: 'req-1',
      text: MINIMAL_XODR,
    });

    expect(responses).toHaveLength(1);
    const response = responses[0]!;
    expect(response.type).toBe('IMPORT_RESULT');
    if (response.type !== 'IMPORT_RESULT') return;
    expect(response.requestId).toBe('req-1');
    expect(() => structuredClone(response.result)).not.toThrow();
    expect(response.result.document.roads).toHaveLength(1);
    expect(response.result.entities.length).toBeGreaterThan(0);
    expect(response.result.projString).toContain('+proj=');
    expect(response.result.diagnostics).toEqual(expect.any(Array));
  });

  it('posts an ERROR response with message and stack for malformed XML', async () => {
    const { scope, responses } = await loadWorkerScope();

    dispatch(scope, {
      type: 'IMPORT_XODR',
      requestId: 'req-bad',
      text: '<OpenDRIVE><road>',
    });

    expect(responses).toHaveLength(1);
    const response = responses[0]!;
    expect(response).toMatchObject({
      type: 'ERROR',
      requestId: 'req-bad',
      message: expect.stringContaining('malformed XML'),
      stack: expect.any(String),
    });
  });
});
