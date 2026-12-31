import { describe, expect, it } from 'vitest';
import { createApolloEntity } from '@/core/geometry/apolloCompile';
import type { LngLat } from '@/core/geometry/interpolate';
import type {
  AreaEntity,
  JunctionEntity,
  LaneEntity,
  PNCJunctionEntity,
  RoadEntity,
  SignalEntity,
} from '@/types/apollo';
import type { MapEntity } from '@/types/entities';
import { createSpatialState, type SpatialState } from '../spatialState';
import { groupFeaturesByEntity, featureGroupsForState } from '../spatialFeatures';
import { hitTest } from '../spatialHitTest';

function lineFeature(
  id: string | number | undefined,
  entityId: unknown,
  fallbackIndex: number,
): GeoJSON.Feature {
  return {
    type: 'Feature',
    id,
    properties: { id: entityId, role: 'shape', fallbackIndex },
    geometry: {
      type: 'LineString',
      coordinates: [
        [fallbackIndex, 0],
        [fallbackIndex + 1, 0],
      ],
    },
  };
}

function makeArea(id: string): AreaEntity {
  return {
    ...(createApolloEntity(
      'area',
      'drawPolygon',
      [
        [116.0, 30.0],
        [116.002, 30.0],
        [116.002, 30.002],
        [116.0, 30.002],
      ],
      [],
    ) as AreaEntity),
    id,
  };
}

function makeLane(id: string, points: LngLat[]): LaneEntity {
  return {
    ...(createApolloEntity('lane', 'drawPolyline', points, []) as LaneEntity),
    id,
  };
}

function makeSignal(id: string, points: LngLat[]): SignalEntity {
  return {
    ...(createApolloEntity('signal', 'drawPolyline', points, []) as SignalEntity),
    id,
  };
}

function makeJunction(id: string): JunctionEntity {
  return {
    ...(createApolloEntity(
      'junction',
      'drawPolygon',
      [
        [116.0, 30.0],
        [116.002, 30.0],
        [116.002, 30.002],
        [116.0, 30.002],
      ],
      [],
    ) as JunctionEntity),
    id,
  };
}

function makePncJunction(id: string): PNCJunctionEntity {
  return {
    ...(createApolloEntity(
      'pncJunction',
      'drawPolygon',
      [
        [116.0, 30.0],
        [116.002, 30.0],
        [116.002, 30.002],
        [116.0, 30.002],
      ],
      [],
    ) as PNCJunctionEntity),
    id,
  };
}

function makeRoad(id: string, points: LngLat[]): RoadEntity {
  return {
    id,
    entityType: 'road',
    junctionId: null,
    type: 'CITY_ROAD',
    sections: [
      {
        id: `${id}-s1`,
        laneIds: [],
        boundary: {
          outerPolygon: {
            edges: [
              {
                type: 'LEFT_BOUNDARY',
                curve: {
                  segments: [
                    {
                      lineSegment: {
                        points: points.map(([x, y]) => ({ x, y })),
                      },
                    },
                  ],
                },
              },
            ],
          },
          holes: [],
        },
      },
    ],
  };
}

function hitState(entities: MapEntity[]): SpatialState {
  const entityMap = new Map(entities.map((entity) => [entity.id, entity]));
  const state = createSpatialState();
  state.entityMap = entityMap;
  Object.assign(state.tree, {
    search: () =>
      entities.map((entity) => ({
        id: entity.id,
        entityType: entity.entityType,
        minX: 0,
        minY: 0,
        maxX: 0,
        maxY: 0,
      })),
  });
  return state;
}

function hitStateWithSearchResults(
  entities: MapEntity[],
  results: Array<{
    id: string;
    entityType: string;
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
  }>,
): SpatialState {
  const state = createSpatialState();
  state.entityMap = new Map(entities.map((entity) => [entity.id, entity]));
  Object.assign(state.tree, {
    search: () => results,
  });
  return state;
}

function featureOnlyState(
  featureCache: SpatialState['featureCache'],
  decorationCache: SpatialState['decorationCache'],
): SpatialState {
  const state = createSpatialState();
  state.featureCache = featureCache;
  state.decorationCache = decorationCache;
  return state;
}

describe('spatialFeatures helpers', () => {
  it('groups unkeyed features and rewrites duplicate feature ids within each group', () => {
    const features = [
      lineFeature('duplicate', 'lane_a', 0),
      lineFeature('duplicate', 'lane_a', 1),
      lineFeature(undefined, null, 2),
      lineFeature(undefined, undefined, 3),
    ];

    const groups = groupFeaturesByEntity(features);

    expect(groups.map((group) => group.id)).toEqual(['lane_a', '__unkeyed']);
    expect(groups[0]!.features.map((feature) => feature.id)).toEqual(['duplicate', 'duplicate:1']);
    expect(groups[1]!.features.map((feature) => feature.id)).toEqual([
      'feature:feature:0',
      'feature:feature:1',
    ]);
  });

  it('keeps unique source ids untouched and resolves duplicates per group deterministically', () => {
    const unique = [
      lineFeature('lane_a:shape', 'lane_a', 0),
      lineFeature('lane_a:left', 'lane_a', 1),
    ];
    const uniqueGroups = groupFeaturesByEntity(unique);
    expect(uniqueGroups[0]!.features.map((feature) => feature.id)).toEqual([
      'lane_a:shape',
      'lane_a:left',
    ]);
    expect(uniqueGroups[0]!.features[0]).toBe(unique[0]);

    const crossGroup = [
      lineFeature('dup', 'lane_a', 0),
      lineFeature('dup', 'lane_a', 1),
      lineFeature('dup', 'lane_b', 2),
      lineFeature('dup', 'lane_b', 3),
    ];
    const groups = groupFeaturesByEntity(crossGroup);
    expect(groups[0]!.features.map((feature) => feature.id)).toEqual(['dup', 'dup:1']);
    expect(groups[1]!.features.map((feature) => feature.id)).toEqual(['dup', 'dup:1']);
  });

  it('keeps cached lane decorations with feature groups and honors excludeId', () => {
    const base = lineFeature('lane_a:shape', 'lane_a', 0);
    const decoration = lineFeature('lane_a:left', 'lane_a', 1);
    const excluded = lineFeature('lane_b:shape', 'lane_b', 2);
    const state = featureOnlyState(
      new Map([
        ['lane_a', [base]],
        ['lane_b', [excluded]],
      ]),
      new Map([['lane_a', [decoration]]]),
    );

    const groups = featureGroupsForState(state, 'lane_b');

    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ id: 'lane_a' });
    expect(groups[0]!.features).toEqual([base, decoration]);
  });
});

describe('spatialHitTest', () => {
  it('orders hits by worker pick tier before distance', () => {
    const area = makeArea('area_1');
    const lane = makeLane('lane_1', [
      [116.0005, 30.001],
      [116.0015, 30.001],
    ]);
    const signal = makeSignal('signal_1', [
      [116.0005, 30.001],
      [116.0015, 30.001],
    ]);

    const hits = hitTest(hitState([area, lane, signal]), [116.001, 30.001], 0.01);

    expect(hits.map((hit) => hit.id)).toEqual(['signal_1', 'lane_1', 'area_1']);
    expect(hits.find((hit) => hit.id === 'area_1')!.distance).toBe(0);
  });

  it('prefers lane and junction/pncJunction over an overlapping road boundary', () => {
    const road = makeRoad('road_1', [
      [116.0005, 30.001],
      [116.0015, 30.001],
    ]);
    const lane = makeLane('lane_1', [
      [116.0005, 30.001],
      [116.0015, 30.001],
    ]);
    const junction = makeJunction('junction_1');
    const pnc = makePncJunction('pnc_1');

    const hits = hitTest(hitState([road, junction, pnc, lane]), [116.001, 30.001], 0.01);

    expect(hits.map((hit) => hit.id)).toEqual(['lane_1', 'junction_1', 'pnc_1', 'road_1']);
  });

  it('keeps an overlapping road clickable when no higher-priority entity is there', () => {
    const road = makeRoad('road_1', [
      [116.0005, 30.001],
      [116.0015, 30.001],
    ]);
    const farSignal = makeSignal('signal_far', [
      [116.05, 30.05],
      [116.051, 30.05],
    ]);

    const hits = hitTest(hitState([road, farSignal]), [116.001, 30.001], 0.001);

    expect(hits.map((hit) => hit.id)).toEqual(['road_1']);
  });

  it('breaks same-tier, same-distance ties deterministically by id', () => {
    const a = makeLane('lane_b', [
      [116.0005, 30.0],
      [116.0015, 30.0],
    ]);
    const b = makeLane('lane_a', [
      [116.0005, 30.0],
      [116.0015, 30.0],
    ]);

    const hits = hitTest(hitState([a, b]), [116.001, 30.0], 0.001);

    expect(hits.map((hit) => hit.id)).toEqual(['lane_a', 'lane_b']);
  });

  it('uses absolute radius values and skips tree candidates missing from entityMap', () => {
    const lane = makeLane('lane_1', [
      [116.0005, 30.0],
      [116.0015, 30.0],
    ]);
    const state = hitStateWithSearchResults(
      [lane],
      [
        { id: 'missing', entityType: 'lane', minX: 0, minY: 0, maxX: 0, maxY: 0 },
        { id: 'lane_1', entityType: 'lane', minX: 0, minY: 0, maxX: 0, maxY: 0 },
      ],
    );

    const hits = hitTest(state, [116.001, 30.0], -0.001);

    expect(hits).toEqual([{ id: 'lane_1', entityType: 'lane', distance: 0 }]);
  });

  it('groupFeaturesByEntity skips non-included entities when includeIds is provided', () => {
    const features = [
      lineFeature('f1', 'lane_a', 0),
      lineFeature('f1', 'lane_a', 1),
      lineFeature('f2', 'lane_helper', 2),
      lineFeature(undefined, null, 3),
    ];

    const filtered = groupFeaturesByEntity(features, new Set(['lane_a']));

    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.id).toBe('lane_a');
    expect(filtered[0]?.features.map((f) => f.id)).toEqual(['f1', 'f1:1']);
  });
});
