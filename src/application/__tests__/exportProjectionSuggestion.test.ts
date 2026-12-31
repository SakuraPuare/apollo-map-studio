import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useApolloMapStore } from '@/stores/apolloMapStore';
import { useMapStore } from '@/stores/mapStore';
import { useOpenDriveStore } from '@/stores/openDriveStore';
import { useProjDialogStore } from '@/stores/projDialogStore';
import { useScenarioStore } from '@/stores/scenarioStore';
import { useTaskProgressStore } from '@/stores/taskProgressStore';
import { LOCAL_ENU_PROJ, utmProjString, type PointXY } from '@/io/proto/projection';
import type { ApolloMapImportInfo } from '@/types/apollo';
import { suggestProjectionForExport } from '@/features/editor/components/dialogs/projPickerModel';
import type { CrosswalkEntity, MapEntity, PolylineEntity } from '@/types/entities';
import { createMapIO } from '../mapIO';

const fileIOMock = vi.hoisted(() => ({
  pickFile: vi.fn(),
  readFileAsBytes: vi.fn(),
  downloadBlob: vi.fn(),
}));

vi.mock('@/io/fileIO', () => fileIOMock);

const LOCAL_POINTS: PointXY[] = [
  { x: -0.0001, y: -0.0002 },
  { x: 0.0017, y: -0.0001 },
  { x: 0.0017, y: 0.0023 },
  { x: -0.0001, y: 0.0024 },
];
const SUNNYVALE_POINTS: PointXY[] = [
  { x: -122.02436, y: 37.40882 },
  { x: -122.02379, y: 37.40984 },
  { x: -122.0236, y: 37.4099 },
  { x: -122.0235, y: 37.4089 },
];
const SYDNEY_POINTS: PointXY[] = [
  { x: 151.208, y: -33.868 },
  { x: 151.209, y: -33.869 },
  { x: 151.21, y: -33.87 },
  { x: 151.211, y: -33.868 },
];

const UTM_10N = utmProjString(10, 'N');
const UTM_56S = utmProjString(56, 'S');

function crosswalkAt(points: PointXY[], id = 'cw_1'): CrosswalkEntity {
  return {
    id,
    entityType: 'crosswalk',
    polygon: { points },
    overlapIds: [],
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

const initialProjDialogState = useProjDialogStore.getState();

function resetStores() {
  useApolloMapStore.getState().clear();
  useMapStore.setState({ entities: new Map() });
  useMapStore.temporal.getState().clear();
  useOpenDriveStore.getState().clear();
  useScenarioStore.setState({ projString: null });
  useTaskProgressStore.setState({ activeTask: null });
  useProjDialogStore.setState({
    ...initialProjDialogState,
    pending: false,
    resolver: null,
    purpose: 'import',
    initialValue: null,
    suggestionReason: null,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  resetStores();
});

afterEach(() => {
  resetStores();
});

describe('suggestProjectionForExport', () => {
  it('suggests Local ENU for a map authored with local-ENU coordinates', () => {
    expect(suggestProjectionForExport([crosswalkAt(LOCAL_POINTS)])).toEqual({
      projString: LOCAL_ENU_PROJ,
      reason: 'local-coordinates',
    });
  });

  it('suggests the UTM zone implied by a UTM-scale map', () => {
    expect(suggestProjectionForExport([crosswalkAt(SUNNYVALE_POINTS)])).toEqual({
      projString: UTM_10N,
      reason: 'utm-zone',
    });
    expect(suggestProjectionForExport([crosswalkAt(SYDNEY_POINTS)])).toEqual({
      projString: UTM_56S,
      reason: 'utm-zone',
    });
  });

  it('samples drawing entities instead of Apollo geometry when present', () => {
    const polyline: PolylineEntity = {
      id: 'polyline_1',
      entityType: 'polyline',
      points: SUNNYVALE_POINTS,
    };
    expect(suggestProjectionForExport([polyline])).toEqual({
      projString: UTM_10N,
      reason: 'utm-zone',
    });
  });

  it('falls back to the historical UTM 50N default when there are no geometry points', () => {
    const overlap: MapEntity = {
      id: 'overlap_1',
      entityType: 'overlap',
      objects: [],
      regionOverlaps: [],
    };
    expect(suggestProjectionForExport([overlap])).toEqual({
      projString: utmProjString(50, 'N'),
      reason: 'utm-default',
    });
  });
});

describe('created-map export projection suggestion', () => {
  it('opens the picker with Local ENU preselected and a hint for a local map', async () => {
    const bridge = fakeBridge();
    const mapIO = createMapIO({ bridge });
    bridge.exportText.mockResolvedValue(new Uint8Array([123, 10]));
    const request = vi.fn().mockResolvedValue(LOCAL_ENU_PROJ);
    useProjDialogStore.setState({ request });
    const entity = crosswalkAt(LOCAL_POINTS);
    useMapStore.setState({ entities: new Map([[entity.id, entity]]) });

    await mapIO.exportApolloText();

    expect(request).toHaveBeenCalledWith({
      initialValue: LOCAL_ENU_PROJ,
      suggestionReason: 'local-coordinates',
    });
    expect(bridge.exportText).toHaveBeenCalledWith([entity], LOCAL_ENU_PROJ, expect.any(Function), {
      baseMapSource: 'blank',
    });
  });

  it('opens the picker with the derived UTM zone preselected for a georeferenced map', async () => {
    const bridge = fakeBridge();
    const mapIO = createMapIO({ bridge });
    bridge.exportText.mockResolvedValue(new Uint8Array([123, 10]));
    const request = vi.fn().mockResolvedValue(UTM_10N);
    useProjDialogStore.setState({ request });
    const entity = crosswalkAt(SUNNYVALE_POINTS);
    useMapStore.setState({ entities: new Map([[entity.id, entity]]) });

    await mapIO.exportApolloText();

    expect(request).toHaveBeenCalledWith({
      initialValue: UTM_10N,
      suggestionReason: 'utm-zone',
    });
    expect(bridge.exportText).toHaveBeenCalledWith([entity], UTM_10N, expect.any(Function), {
      baseMapSource: 'blank',
    });
  });

  it('remembers the picked projection so later exports do not prompt again', async () => {
    const bridge = fakeBridge();
    const mapIO = createMapIO({ bridge });
    bridge.exportText.mockResolvedValue(new Uint8Array([123, 10]));
    const request = vi.fn().mockResolvedValue(UTM_10N);
    useProjDialogStore.setState({ request });
    const entity = crosswalkAt(SUNNYVALE_POINTS);
    useMapStore.setState({ entities: new Map([[entity.id, entity]]) });

    await mapIO.exportApolloText();
    await mapIO.exportApolloText();

    expect(request).toHaveBeenCalledTimes(1);
    expect(bridge.exportText).toHaveBeenCalledTimes(2);
    expect(bridge.exportText).toHaveBeenLastCalledWith([entity], UTM_10N, expect.any(Function), {
      baseMapSource: 'blank',
    });
  });

  it('keeps the explicit projection of an already imported map without prompting', async () => {
    const bridge = fakeBridge();
    const mapIO = createMapIO({ bridge });
    bridge.exportBin.mockResolvedValue(new Uint8Array([1]));
    const info: ApolloMapImportInfo = {
      source: 'imported',
      filename: 'base_map.bin',
      counts: { crosswalk: 1 },
      projString: UTM_10N,
      importedAt: 1_700_000_000_000,
    };
    useApolloMapStore.getState().setImported(info, null, { projection: { proj: UTM_10N } });
    const request = vi.fn().mockResolvedValue(LOCAL_ENU_PROJ);
    useProjDialogStore.setState({ request });
    const entity = crosswalkAt(SUNNYVALE_POINTS);
    useMapStore.setState({ entities: new Map([[entity.id, entity]]) });

    await mapIO.exportApolloBin();

    expect(request).not.toHaveBeenCalled();
    expect(bridge.exportBin).toHaveBeenCalledWith([entity], UTM_10N, expect.any(Function), {
      baseMapSource: 'cached',
    });
  });

  it('still passes explicit initialValue and suggestionReason through the dialog store', async () => {
    const pending = useProjDialogStore.getState().request({
      purpose: 'import',
      initialValue: LOCAL_ENU_PROJ,
      suggestionReason: 'local-coordinates',
    });
    expect(useProjDialogStore.getState()).toMatchObject({
      pending: true,
      purpose: 'import',
      initialValue: LOCAL_ENU_PROJ,
      suggestionReason: 'local-coordinates',
    });

    useProjDialogStore.getState().resolve(LOCAL_ENU_PROJ);
    await expect(pending).resolves.toBe(LOCAL_ENU_PROJ);
    expect(useProjDialogStore.getState().pending).toBe(false);
  });
});
