import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UTM_PRESETS } from '../proto/projection';
import { useApolloMapStore } from '@/stores/apolloMapStore';
import { useMapStore } from '@/stores/mapStore';
import { useOpenDriveStore } from '@/stores/openDriveStore';
import { useProjDialogStore } from '@/stores/projDialogStore';
import { useScenarioStore } from '@/stores/scenarioStore';
import { useTaskProgressStore } from '@/stores/taskProgressStore';
import { convertOpenDriveText } from '../opendriveImport/client';
import type { OpenDriveImportPort } from '../mapIO';

const fileIOMock = vi.hoisted(() => ({
  pickFile: vi.fn(),
  readFileAsBytes: vi.fn(),
  downloadBlob: vi.fn(),
}));

vi.mock('../fileIO', () => fileIOMock);

const SUNNYVALE = UTM_PRESETS.sunnyvale;
const BEIJING = UTM_PRESETS.beijing;

function xodrWithGeoReference(geoReference: string | null): string {
  const header =
    geoReference === null ? '' : `<geoReference><![CDATA[${geoReference}]]></geoReference>`;
  return `<?xml version="1.0"?>
<OpenDRIVE>
  <header revMajor="1" revMinor="4">${header}</header>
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

function fakeBridge() {
  return {
    importBin: vi.fn(),
    importText: vi.fn(),
    exportBin: vi.fn(),
    exportText: vi.fn(),
  };
}

function createRecordingImport() {
  const calls: Array<{ text: string; projString?: string }> = [];
  const port: OpenDriveImportPort = {
    importXml: vi.fn(async (text: string, projString?: string) => {
      calls.push({ text, projString });
      return convertOpenDriveText(text, projString);
    }),
  };
  return { calls, port };
}

function fakeFile(name: string, text: string): File {
  return new File([text], name, { type: 'application/xml' });
}

beforeEach(() => {
  fileIOMock.pickFile.mockReset();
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
});

async function importMapIO(openDriveImport: OpenDriveImportPort) {
  const { createMapIO } = await import('../mapIO');
  return createMapIO({ bridge: fakeBridge(), openDriveImport });
}

describe('mapIO OpenDRIVE projection prompt flow', () => {
  it('imports with a valid header geoReference without prompting', async () => {
    const { calls, port } = createRecordingImport();
    const mapIO = await importMapIO(port);
    fileIOMock.pickFile.mockResolvedValue(fakeFile('valid.xodr', xodrWithGeoReference(SUNNYVALE)));

    const info = await mapIO.pickAndImportApollo();

    expect(useProjDialogStore.getState().request).not.toHaveBeenCalled();
    expect(calls).toHaveLength(1);
    expect(calls[0]!.projString).toBeUndefined();
    expect(info).toMatchObject({ source: 'opendrive', filename: 'valid.xodr' });
    expect(useOpenDriveStore.getState().document?.roads).toHaveLength(1);
    expect(useOpenDriveStore.getState().resolver).toBeTruthy();
    expect(useScenarioStore.getState().projString).toBe(info?.projString);
    expect(useApolloMapStore.getState().info?.source).toBe('opendrive');
  });

  it('prompts and retries when header geoReference is missing', async () => {
    const { calls, port } = createRecordingImport();
    const mapIO = await importMapIO(port);
    const request = vi.fn().mockResolvedValue(SUNNYVALE);
    useProjDialogStore.setState({ request });
    fileIOMock.pickFile.mockResolvedValue(fakeFile('missing.xodr', xodrWithGeoReference(null)));

    const info = await mapIO.pickAndImportApollo();

    expect(request).toHaveBeenCalledTimes(1);
    expect(calls).toHaveLength(2);
    expect(calls[0]!.projString).toBeUndefined();
    expect(calls[1]!.projString).toBe(SUNNYVALE);
    expect(info?.projString).toBe(SUNNYVALE);
    expect(useOpenDriveStore.getState().projString).toBe(SUNNYVALE);
    expect(useScenarioStore.getState().projString).toBe(SUNNYVALE);
  });

  it('prompts and retries when header geoReference is invalid', async () => {
    const { calls, port } = createRecordingImport();
    const mapIO = await importMapIO(port);
    const request = vi.fn().mockResolvedValue(SUNNYVALE);
    useProjDialogStore.setState({ request });
    fileIOMock.pickFile.mockResolvedValue(
      fakeFile('invalid.xodr', xodrWithGeoReference('not-a-proj-string')),
    );

    const info = await mapIO.pickAndImportApollo();

    expect(request).toHaveBeenCalledTimes(1);
    expect(calls).toHaveLength(2);
    expect(calls[1]!.projString).toBe(SUNNYVALE);
    expect(info?.projString).toBe(SUNNYVALE);
    expect(useOpenDriveStore.getState().document?.roads).toHaveLength(1);
  });

  it('leaves stores unchanged when the projection prompt is cancelled', async () => {
    const { calls, port } = createRecordingImport();
    const mapIO = await importMapIO(port);
    const request = vi.fn().mockResolvedValue(null);
    useProjDialogStore.setState({ request });
    fileIOMock.pickFile.mockResolvedValue(fakeFile('missing.xodr', xodrWithGeoReference(null)));

    const info = await mapIO.pickAndImportApollo();

    expect(info).toBeNull();
    expect(request).toHaveBeenCalledTimes(1);
    expect(calls).toHaveLength(1);
    expect(useOpenDriveStore.getState().document).toBeNull();
    expect(useMapStore.getState().entities.size).toBe(0);
    expect(useTaskProgressStore.getState().activeTask).toBeNull();
  });

  it('uses the picked projection only once even for a different valid header', async () => {
    const { calls, port } = createRecordingImport();
    const mapIO = await importMapIO(port);
    const request = vi.fn().mockResolvedValue(BEIJING);
    useProjDialogStore.setState({ request });
    fileIOMock.pickFile.mockResolvedValue(fakeFile('valid.xodr', xodrWithGeoReference(SUNNYVALE)));

    const info = await mapIO.pickAndImportApollo();

    expect(request).not.toHaveBeenCalled();
    expect(calls).toHaveLength(1);
    expect(info?.projString).toContain('+proj=');
    expect(info?.projString).not.toBe(BEIJING);
  });
});
