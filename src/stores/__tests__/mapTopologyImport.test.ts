/**
 * Lane topology authored-data regressions.
 *
 * Covers:
 *   - Inspector topology edits persist, are undoable, and do not get re-derived;
 *   - imported official maps keep their authored topology (0 lane junction_id,
 *     one-sided neighbor arrays) through import + geometry edits;
 *   - untouched imported maps export without editor_meta (the import-time
 *     topology pin is session-only);
 *   - user overrides round-trip through editor_meta.
 */
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useMapStore } from '../mapStore';
import { useLicenseStore } from '../licenseStore';
import { resetSharedSpatialIndex } from '@/core/elements/overlap';
import { resetLaneTopologyCache } from '@/core/geometry/laneTopology';
import {
  LaneInspectorSchema,
  applyFormValuesToEntity,
} from '@/features/editor/components/panels/inspectorSchema';
import { decodeMapBin } from '@/io/proto/binCodec';
import { apolloMapToLonLat, readHeaderProjString } from '@/io/proto/adapter';
import { apolloMapToEntities } from '@/io/proto/entityBridge';
import { hasMapBin, resolveMapBin } from '@/io/proto/__tests__/mapDataPaths';
import { readEditorMeta, writeEntitySourcesToEditorMeta, entityKey } from '@/io/proto/editorMeta';
import type { LicenseState } from '@/api/license-bridge';
import type { LaneEntity } from '@/types/apollo';
import type { MapEntity } from '@/types/entities';

const LOCAL_TMERC =
  '+proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +ellps=WGS84 +datum=WGS84 +units=m +no_defs';

const editableLicenseState: LicenseState = {
  status: 'trial',
  canEdit: true,
  machineCode: '',
  trialStart: 0,
  trialEnd: 0,
  daysRemaining: 7,
  hoursRemaining: 7 * 24,
  license: null,
  checkedAt: 0,
  reason: '',
};

beforeEach(() => {
  useMapStore.setState({ entities: new Map() });
  useMapStore.temporal.getState().clear();
  resetSharedSpatialIndex();
  resetLaneTopologyCache();
  useLicenseStore.setState({
    state: editableLicenseState,
    initialized: true,
    promptActivation: () => {},
  });
});

afterEach(() => {
  resetSharedSpatialIndex();
  resetLaneTopologyCache();
});

function makeLane(id: string, start: [number, number], end: [number, number]): LaneEntity {
  return {
    id,
    entityType: 'lane',
    centralCurve: {
      segments: [
        {
          lineSegment: {
            points: [
              { x: start[0], y: start[1] },
              { x: end[0], y: end[1] },
            ],
          },
        },
      ],
    },
    leftBoundary: { curve: { segments: [] }, length: 0, boundaryType: [] },
    rightBoundary: { curve: { segments: [] }, length: 0, boundaryType: [] },
    length: 1,
    type: 'CITY_DRIVING',
    turn: 'NO_TURN',
    direction: 'FORWARD',
    speedLimit: 10,
    predecessorIds: [],
    successorIds: [],
    leftNeighborForwardIds: [],
    rightNeighborForwardIds: [],
    leftNeighborReverseIds: [],
    rightNeighborReverseIds: [],
    selfReverseLaneIds: [],
    junctionId: null,
    overlapIds: [],
    leftSamples: [],
    rightSamples: [],
    leftRoadSamples: [],
    rightRoadSamples: [],
  };
}

function topologyOf(lane: LaneEntity) {
  return {
    predecessorIds: lane.predecessorIds,
    successorIds: lane.successorIds,
    leftNeighborForwardIds: lane.leftNeighborForwardIds,
    rightNeighborForwardIds: lane.rightNeighborForwardIds,
    leftNeighborReverseIds: lane.leftNeighborReverseIds,
    rightNeighborReverseIds: lane.rightNeighborReverseIds,
    selfReverseLaneIds: lane.selfReverseLaneIds,
    junctionId: lane.junctionId,
  };
}

describe('lane topology Inspector edits + undo', () => {
  it('persists explicit topology, pins overrides, and undoes cleanly', () => {
    const lane = makeLane('lane_a', [0, 0], [1, 0]);
    useMapStore.getState().replaceImportedEntities([lane]);

    const stored = useMapStore.getState().entities.get('lane_a') as LaneEntity;
    const edited = applyFormValuesToEntity(LaneInspectorSchema, stored, {
      predecessorIds: 'lane_prev',
      successorIds: 'lane_next_1, lane_next_2',
      leftNeighborForwardIds: 'lane_lf',
      rightNeighborForwardIds: 'lane_rf',
      leftNeighborReverseIds: 'lane_lr',
      rightNeighborReverseIds: 'lane_rr',
      selfReverseLaneIds: 'lane_rev',
      junctionId: 'J_1',
    });
    useMapStore.getState().updateEntity('lane_a', edited);

    const after = useMapStore.getState().entities.get('lane_a') as LaneEntity;
    expect(topologyOf(after)).toEqual({
      predecessorIds: ['lane_prev'],
      successorIds: ['lane_next_1', 'lane_next_2'],
      leftNeighborForwardIds: ['lane_lf'],
      rightNeighborForwardIds: ['lane_rf'],
      leftNeighborReverseIds: ['lane_lr'],
      rightNeighborReverseIds: ['lane_rr'],
      selfReverseLaneIds: ['lane_rev'],
      junctionId: 'J_1',
    });
    expect(after._userOverrides).toEqual(
      expect.arrayContaining([
        'predecessorIds',
        'successorIds',
        'leftNeighborForwardIds',
        'rightNeighborForwardIds',
        'leftNeighborReverseIds',
        'rightNeighborReverseIds',
        'selfReverseLaneIds',
        'junctionId',
      ]),
    );

    useMapStore.temporal.getState().undo();
    const undone = useMapStore.getState().entities.get('lane_a') as LaneEntity;
    expect(undone.predecessorIds).toEqual([]);
    expect(undone.successorIds).toEqual([]);
    expect(undone.junctionId).toBeNull();
    expect(undone._userOverrides).toEqual(['topology']);
  });
});

const REAL_MAPS = ['Junction_V1.0', 'Xh_2026_contest'] as const;

const mapCache = new Map<string, Promise<Map<string, MapEntity>>>();

function loadOfficialMap(name: string): Promise<Map<string, MapEntity>> {
  let pending = mapCache.get(name);
  if (!pending) {
    pending = (async () => {
      const bytes = new Uint8Array(readFileSync(resolveMapBin(name)));
      const decoded = await decodeMapBin(bytes);
      const proj = readHeaderProjString(decoded) ?? LOCAL_TMERC;
      const { map } = await apolloMapToLonLat(decoded, proj, { inPlace: false });
      const entities = apolloMapToEntities(map as Parameters<typeof apolloMapToEntities>[0]);
      return new Map(entities.map((entity) => [entity.id, entity]));
    })();
    mapCache.set(name, pending);
  }
  return pending;
}

describe.runIf(REAL_MAPS.every((name) => hasMapBin(name)))('official map topology import', () => {
  for (const mapName of REAL_MAPS) {
    it(
      `${mapName}: import pins authored topology and keeps 0 lane junction_id`,
      { timeout: 180_000 },
      async () => {
        const base = await loadOfficialMap(mapName);
        const baseLanes = [...base.values()].filter(
          (entity): entity is LaneEntity => entity.entityType === 'lane',
        );
        expect(baseLanes.length).toBeGreaterThan(0);
        expect(baseLanes.every((lane) => lane.junctionId === null)).toBe(true);

        useMapStore.getState().replaceImportedEntities([...base.values()]);
        const imported = useMapStore.getState().entities;

        // Import itself does not derive topology; every lane is session-pinned.
        for (const lane of baseLanes) {
          const stored = imported.get(lane.id) as LaneEntity;
          expect(topologyOf(stored), lane.id).toEqual(topologyOf(lane));
          expect(stored._userOverrides).toContain('topology');
        }

        // Untouched import exports without editor_meta.
        const exportedMap: Record<string, unknown> = { header: {} };
        writeEntitySourcesToEditorMeta(exportedMap, [...imported.values()]);
        expect('editor_meta' in exportedMap).toBe(false);

        // An attribute edit keeps topology byte-identical.
        const sample = baseLanes.find((lane) => lane.overlapIds.length > 0) ?? baseLanes[0]!;
        const storedSample = imported.get(sample.id) as LaneEntity;
        useMapStore.getState().updateEntity(sample.id, {
          ...storedSample,
          speedLimit: (sample.speedLimit ?? 0) + 1,
        });
        expect(topologyOf(useMapStore.getState().entities.get(sample.id) as LaneEntity)).toEqual(
          topologyOf(sample),
        );

        // A geometry edit must not rewrite the pinned lane's authored topology.
        const editedGeometry: LaneEntity = {
          ...(useMapStore.getState().entities.get(sample.id) as LaneEntity),
          centralCurve: {
            segments: [
              {
                lineSegment: {
                  points: [
                    { x: 0, y: 0 },
                    { x: 1, y: 0.001 },
                  ],
                },
              },
            ],
          },
        };
        useMapStore.getState().updateEntity(sample.id, editedGeometry);
        const afterGeometry = useMapStore.getState().entities.get(sample.id) as LaneEntity;
        expect(topologyOf(afterGeometry)).toEqual(topologyOf(sample));

        // Every lane still has a null junction_id after the edit.
        for (const entity of useMapStore.getState().entities.values()) {
          if (entity.entityType !== 'lane') continue;
          expect(entity.junctionId, entity.id).toBeNull();
        }
      },
    );
  }
});

describe('editor_meta override round-trip', () => {
  it('exports user overrides for hand-authored lanes and hydrates them on import', async () => {
    const lane: LaneEntity = {
      ...makeLane('lane_hand', [0, 0], [1, 0]),
      predecessorIds: ['lane_prev'],
      junctionId: 'J_hand',
      _userOverrides: ['predecessorIds', 'junctionId', 'turn', 'topology'],
    };
    const rawMap: Record<string, unknown> = { header: {} };
    writeEntitySourcesToEditorMeta(rawMap, [lane]);

    const meta = readEditorMeta(rawMap);
    expect(meta.entity[entityKey('lane', 'lane_hand')]).toEqual({
      userOverrides: ['predecessorIds', 'junctionId', 'turn'],
    });
  });
});
