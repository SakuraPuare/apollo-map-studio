import { beforeEach, describe, expect, it } from 'vitest';
import { applyMapProjection, switchMapProjection } from '../mapProjection';
import { useApolloMapStore } from '@/stores/apolloMapStore';
import { useScenarioStore } from '@/stores/scenarioStore';
import { useTaskProgressStore } from '@/stores/taskProgressStore';
import { useOpenDriveStore } from '@/stores/openDriveStore';
import { makeBlankScenario, makeObstacle, nextApolloId } from '@/io/scenario/factory';
import { makeProjection, UTM_PRESETS } from '@/io/proto/projection';
import { serializeScenario } from '@/io/scenario/serialize';
import { getValueAtPath } from '@/io/scenario/schema';
import type { ApolloMapBounds } from '@/types/apollo';

const BOUNDS: ApolloMapBounds = [
  [-122.02, 37.37],
  [-122.01, 37.38],
];

function reset() {
  useApolloMapStore.getState().clear();
  useScenarioStore.setState({
    current: null,
    projString: null,
    selectedObstacleUid: null,
    selectedTrafficLightUid: null,
    selectedKind: null,
    notice: null,
  });
  useScenarioStore.temporal.getState().clear();
  useOpenDriveStore.getState().clear();
  useTaskProgressStore.setState({ activeTask: null });
}

function seedMap() {
  useApolloMapStore.getState().setImported(
    {
      source: 'imported',
      filename: 'base_map.bin',
      counts: { lane: 2 },
      projString: UTM_PRESETS.sunnyvale,
      importedAt: 1000,
    },
    BOUNDS,
    { projection: { proj: UTM_PRESETS.sunnyvale }, left: 1, right: 2, top: 3, bottom: 4 },
  );
}

function seedScenario() {
  const doc = makeBlankScenario('openscenario', { mapDir: 'map' });
  useScenarioStore.setState({
    current: { key: 's1', filename: 's.json', doc, dirty: false },
    projString: UTM_PRESETS.sunnyvale,
  });
  const store = useScenarioStore.getState();
  store.setEgoPoint('start', { x: 586392.84003, y: 4140673.01232, h: 0.2 });
  store.addObstacle(
    makeObstacle(
      'vehicle',
      { x: 586400, y: 4140680 },
      nextApolloId(useScenarioStore.getState().current!.doc),
    ),
  );
}

beforeEach(reset);

describe('switchMapProjection', () => {
  it('moves map metadata, bounds and scenario coordinates to the new CRS', async () => {
    seedMap();
    seedScenario();
    const oldProj = makeProjection(UTM_PRESETS.sunnyvale);
    const oldStart = { x: 586392.84003, y: 4140673.01232 };

    const result = await switchMapProjection({
      requestProjection: async () => UTM_PRESETS.beijing,
    });

    expect(result).toBe(UTM_PRESETS.beijing);
    const apollo = useApolloMapStore.getState();
    expect(apollo.info?.projString).toBe(UTM_PRESETS.beijing);
    expect(apollo.header?.projection).toEqual({ proj: UTM_PRESETS.beijing });
    expect(typeof apollo.header?.left).toBe('number');
    expect(apollo.header?.left).not.toBe(1);

    const scenario = useScenarioStore.getState();
    expect(scenario.projString).toBe(UTM_PRESETS.beijing);
    expect(scenario.current?.dirty).toBe(true);
    const newStart = scenario.current!.doc.ego.start!;
    const newLonLat = makeProjection(UTM_PRESETS.beijing).toLonLat({
      x: newStart.x,
      y: newStart.y,
    });
    const oldLonLat = oldProj.toLonLat(oldStart);
    expect(newLonLat.x).toBeCloseTo(oldLonLat.x, 4);
    expect(newLonLat.y).toBeCloseTo(oldLonLat.y, 4);
    expect(newStart.x).not.toBeCloseTo(oldStart.x, 0);

    const raw = serializeScenario(scenario.current!.doc);
    expect(getValueAtPath(raw, ['scenario', 'autoCarInfo', 'start', 'x'])).toBeCloseTo(
      newStart.x,
      6,
    );
    const rawObstacle = (raw.scenario as Record<string, unknown>).storyboard as Record<
      string,
      unknown
    >;
    expect(rawObstacle).toBeTruthy();
  });

  it('returns null and leaves state untouched when the picker is cancelled', async () => {
    seedMap();
    const result = await switchMapProjection({
      requestProjection: async () => null,
    });
    expect(result).toBeNull();
    expect(useApolloMapStore.getState().info?.projString).toBe(UTM_PRESETS.sunnyvale);
    expect(useScenarioStore.getState().projString).toBeNull();
  });

  it('rejects an invalid custom projection without mutating map state', async () => {
    seedMap();
    const result = await switchMapProjection({
      requestProjection: async () => '+proj=does-not-exist',
    });
    expect(result).toBeNull();
    expect(useApolloMapStore.getState().info?.projString).toBe(UTM_PRESETS.sunnyvale);
    expect(useApolloMapStore.getState().lastError).toContain('Invalid projection');
  });

  it('is a no-op when the same projection is chosen', async () => {
    seedMap();
    const headerBefore = useApolloMapStore.getState().header;
    const result = await switchMapProjection({
      requestProjection: async () => UTM_PRESETS.sunnyvale,
    });
    expect(result).toBe(UTM_PRESETS.sunnyvale);
    expect(useApolloMapStore.getState().header).toBe(headerBefore);
  });

  it('updates only stored strings when the chosen projection is transform-equivalent', async () => {
    seedMap();
    seedScenario();
    useScenarioStore.getState().markCurrentSaved();
    const equivalent = '+proj=utm +zone=10 +ellps=WGS84 +units=m';
    const docBefore = useScenarioStore.getState().current!.doc;
    const startBefore = { ...docBefore.ego.start };

    const result = await switchMapProjection({
      requestProjection: async () => equivalent,
    });

    expect(result).toBe(equivalent);
    const apollo = useApolloMapStore.getState();
    expect(apollo.info?.projString).toBe(equivalent);
    expect(apollo.header?.projection).toEqual({ proj: equivalent });
    expect(apollo.header?.left).toBe(1);

    const scenario = useScenarioStore.getState();
    expect(scenario.projString).toBe(equivalent);
    expect(scenario.current?.doc).toBe(docBefore);
    expect(scenario.current?.doc.ego.start).toEqual(startBefore);
    expect(scenario.current?.dirty).toBe(false);
  });

  it('refuses to switch while a view-only task is running', async () => {
    seedMap();
    useTaskProgressStore.setState({
      activeTask: {
        id: 't',
        label: 'Loading',
        progress: 0.5,
        startedAt: Date.now(),
        visibleAfterMs: 0,
        blocksEditing: true,
      },
    });
    const result = await switchMapProjection({
      requestProjection: async () => UTM_PRESETS.beijing,
    });
    expect(result).toBeNull();
    expect(useApolloMapStore.getState().info?.projString).toBe(UTM_PRESETS.sunnyvale);
  });
});

describe('applyMapProjection', () => {
  it('reprojects the OpenDRIVE resolver into the new CRS', () => {
    seedMap();
    useOpenDriveStore.getState().setLoaded({
      document: null,
      filename: 'road.xodr',
      projString: UTM_PRESETS.sunnyvale,
      diagnostics: [],
      resolver: {
        hasRoad: () => true,
        hasLane: () => true,
        roadLength: () => 10,
        resolveRoadPosition: () => ({ x: 586392.84003, y: 4140673.01232, h: 0 }),
        resolveLanePosition: () => ({ x: 586392.84003, y: 4140673.01232, h: 0 }),
        worldToRoad: () => ({ roadId: 'r', s: 1, t: 0, heading: 0 }),
        worldToLane: () => ({ roadId: 'r', laneId: 1, s: 1, offset: 0, heading: 0 }),
      },
    });
    applyMapProjection(UTM_PRESETS.sunnyvale, UTM_PRESETS.beijing);
    const openDrive = useOpenDriveStore.getState();
    expect(openDrive.projString).toBe(UTM_PRESETS.beijing);
    const pose = openDrive.resolver!.resolveRoadPosition('r', 0, 0)!;
    const ll = makeProjection(UTM_PRESETS.beijing).toLonLat({ x: pose.x, y: pose.y });
    const expected = makeProjection(UTM_PRESETS.sunnyvale).toLonLat({
      x: 586392.84003,
      y: 4140673.01232,
    });
    expect(ll.x).toBeCloseTo(expected.x, 4);
    expect(ll.y).toBeCloseTo(expected.y, 4);
  });

  it('keeps the OpenDRIVE resolver instance for equivalent text changes', () => {
    seedMap();
    const resolver = {
      hasRoad: () => true,
      hasLane: () => true,
      roadLength: () => 10,
      resolveRoadPosition: () => ({ x: 586392.84003, y: 4140673.01232, h: 0 }),
      resolveLanePosition: () => ({ x: 586392.84003, y: 4140673.01232, h: 0 }),
      worldToRoad: () => ({ roadId: 'r', s: 1, t: 0, heading: 0 }),
      worldToLane: () => ({ roadId: 'r', laneId: 1, s: 1, offset: 0, heading: 0 }),
    };
    useOpenDriveStore.getState().setLoaded({
      document: null,
      filename: 'road.xodr',
      projString: UTM_PRESETS.sunnyvale,
      diagnostics: [],
      resolver,
    });
    const equivalent = '+proj=utm +zone=10 +ellps=WGS84 +units=m';
    applyMapProjection(UTM_PRESETS.sunnyvale, equivalent);
    const openDrive = useOpenDriveStore.getState();
    expect(openDrive.projString).toBe(equivalent);
    expect(openDrive.resolver).toBe(resolver);
  });
});
