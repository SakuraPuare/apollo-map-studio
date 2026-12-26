import { describe, expect, it } from 'vitest';

import { apolloMapToEntities } from '@/io/proto/entityBridge';
import { compareExactMapTrees, compareProtoTrees } from '../exact/compare';
import { stripEntityGeometry } from '../exact/geometry';
import { buildTargetAttributes } from '../exact/recipes';

describe('compareProtoTrees', () => {
  it('reports identical decoded maps as equal', () => {
    const map = {
      header: { version: new Uint8Array([1, 2, 3]), projection: { proj: '+proj=utm' } },
      lane: [
        {
          id: { id: 'lane_1' },
          central_curve: {
            segment: [
              {
                line_segment: {
                  point: [
                    { x: 10, y: 20 },
                    { x: 11, y: 21 },
                  ],
                },
              },
            ],
          },
        },
      ],
      road: [{ id: { id: 'road_1' }, sections: [{ lane_ids: [{ id: 'lane_1' }] }] }],
    };
    const result = compareProtoTrees(map, structuredClone(map));
    expect(result.equal).toBe(true);
    expect(result.diffCount).toBe(0);
    expect(result.diffs).toEqual([]);
    expect(result.maxDelta).toBe(0);
    expect(result.numericComparisons).toBeGreaterThan(0);
  });

  it('accepts numeric deltas within absolute tolerance and reports maxDelta', () => {
    const expected = { header: { left: 1 }, point: { x: 500000.123456 } };
    const actual = { header: { left: 1.000005 }, point: { x: 500000.123456 } };
    const within = compareProtoTrees(expected, actual);
    expect(within.equal).toBe(true);
    expect(within.diffCount).toBe(0);
    expect(within.maxDelta).toBeCloseTo(0.000005, 9);

    const outside = compareProtoTrees(expected, { ...actual, header: { left: 1.00002 } });
    expect(outside.equal).toBe(false);
    expect(outside.diffCount).toBe(1);
    expect(outside.diffs[0]).toMatchObject({
      path: 'header.left',
      kind: 'value',
      expected: '1',
      actual: '1.00002',
    });
    expect(outside.diffs[0]!.delta).toBeCloseTo(0.00002, 9);
  });

  it('applies relative tolerance and allows overriding both epsilons', () => {
    const expected = { x: 1_000_000_000 };
    const actual = { x: 1_000_000_000.0005 };
    expect(compareProtoTrees(expected, actual).equal).toBe(true);
    expect(compareProtoTrees(expected, actual, { relEpsilon: 0 }).equal).toBe(false);
    expect(compareProtoTrees({ x: 1 }, { x: 1.000005 }, { absEpsilon: 0 }).equal).toBe(false);
    expect(compareProtoTrees({ x: 1 }, { x: 1.000005 }, { absEpsilon: 1e-4 }).equal).toBe(true);
  });

  it('reports nested path and type mismatches', () => {
    const expected = {
      lane: [
        {
          central_curve: {
            segment: [{ line_segment: { point: [{ x: 1, y: 2 }] } }],
          },
        },
      ],
    };
    const actual = {
      lane: [
        {
          central_curve: {
            segment: [{ line_segment: { point: [{ x: '1', y: 2 }] } }],
          },
        },
      ],
    };
    const result = compareProtoTrees(expected, actual);
    expect(result.equal).toBe(false);
    expect(result.diffCount).toBe(1);
    expect(result.diffs[0]).toMatchObject({
      path: 'lane[0].central_curve.segment[0].line_segment.point[0].x',
      kind: 'type',
      expected: '1',
      actual: '"1"',
    });
  });

  it('treats an extra editor_meta block as a diff (and a missing one too)', () => {
    const target = {
      header: { projection: { proj: '+proj=utm' } },
      lane: [{ id: { id: 'lane_1' } }],
    };
    const withEditorMeta = {
      ...target,
      editor_meta: { version: '1', source: 'blank-retrace' },
    };
    const extra = compareProtoTrees(target, withEditorMeta);
    expect(extra.equal).toBe(false);
    expect(extra.diffCount).toBe(1);
    expect(extra.diffs[0]).toMatchObject({
      path: 'editor_meta',
      kind: 'extra',
      expected: '<missing>',
      actual: 'object(keys=2)',
    });

    const missing = compareProtoTrees(withEditorMeta, target);
    expect(missing.equal).toBe(false);
    expect(missing.diffs[0]).toMatchObject({
      path: 'editor_meta',
      kind: 'missing',
      expected: 'object(keys=2)',
      actual: '<missing>',
    });
  });

  it('reports array length and order differences', () => {
    const expected = { lane: [{ id: { id: 'a' } }, { id: { id: 'b' } }] };
    const reordered = { lane: [{ id: { id: 'b' } }, { id: { id: 'a' } }] };
    const order = compareProtoTrees(expected, reordered);
    expect(order.equal).toBe(false);
    expect(order.diffs.map((diff) => diff.path)).toEqual(['lane[0].id.id', 'lane[1].id.id']);

    const longer = { lane: [...expected.lane, { id: { id: 'c' } }] };
    const length = compareProtoTrees(expected, longer);
    expect(length.equal).toBe(false);
    expect(length.diffCount).toBe(1);
    expect(length.diffs[0]).toMatchObject({
      path: 'lane',
      kind: 'length',
      expected: 'array(len=2)',
      actual: 'array(len=3)',
    });
  });

  it('compares bytes fields strictly and reports the first differing byte', () => {
    const expected = { header: { version: new Uint8Array([3, 10, 17]) } };
    expect(
      compareProtoTrees(expected, { header: { version: new Uint8Array([3, 10, 17]) } }).equal,
    ).toBe(true);

    const different = compareProtoTrees(expected, {
      header: { version: new Uint8Array([3, 11, 17]) },
    });
    expect(different.equal).toBe(false);
    expect(different.diffs[0]).toMatchObject({
      path: 'header.version',
      kind: 'bytes',
      expected: 'bytes(len=3, firstDiff@1: 10)',
      actual: 'bytes(len=3, firstDiff@1: 11)',
    });

    const shorter = compareProtoTrees(expected, {
      header: { version: new Uint8Array([3, 10]) },
    });
    expect(shorter.diffs[0]).toMatchObject({
      path: 'header.version',
      kind: 'bytes',
      expected: 'bytes(len=3)',
      actual: 'bytes(len=2)',
    });
  });

  it('reports missing keys and caps stored path diffs', () => {
    const missing = compareProtoTrees({ header: { left: 1 } }, {});
    expect(missing.equal).toBe(false);
    expect(missing.diffs[0]).toMatchObject({
      path: 'header',
      kind: 'missing',
      expected: 'object(keys=1)',
      actual: '<missing>',
    });

    const expected = { lane: Array.from({ length: 10 }, (_, index) => ({ x: index })) };
    const actual = { lane: Array.from({ length: 10 }, (_, index) => ({ x: index + 1 })) };
    const capped = compareProtoTrees(expected, actual, { maxDiffs: 3 });
    expect(capped.equal).toBe(false);
    expect(capped.diffCount).toBe(10);
    expect(capped.diffs).toHaveLength(3);
    expect(capped.truncated).toBe(true);
    expect(capped.diffs.map((diff) => diff.path)).toEqual(['lane[0].x', 'lane[1].x', 'lane[2].x']);
  });
});

function makeMap() {
  return {
    header: {
      version: new Uint8Array([51, 46, 48]),
      projection: { proj: '+proj=tmerc +lat_0=37.4 +lon_0=-122.1' },
      left: 100,
      top: 200,
      right: 300,
      bottom: 0,
    },
    lane: [
      {
        id: { id: 'lane_1' },
        central_curve: {
          segment: [
            {
              line_segment: {
                point: [
                  { x: 0, y: 0 },
                  { x: 10, y: 0 },
                ],
              },
              s: 0,
              heading: 0,
              length: 10,
            },
          ],
        },
        left_boundary: {
          curve: {
            segment: [
              {
                line_segment: {
                  point: [
                    { x: 0, y: 1.75 },
                    { x: 10, y: 1.75 },
                  ],
                },
              },
            ],
          },
          length: 10,
          boundary_type: [{ s: 0, types: [4] }],
        },
        right_boundary: {
          curve: {
            segment: [
              {
                line_segment: {
                  point: [
                    { x: 0, y: -1.75 },
                    { x: 10, y: -1.75 },
                  ],
                },
              },
            ],
          },
          length: 10,
          virtual: true,
        },
        length: 10,
        speed_limit: 10,
        overlap_id: [{ id: 'overlap_1' }],
        predecessor_id: [{ id: 'lane_0' }],
        successor_id: [{ id: 'lane_2' }],
        left_neighbor_forward_lane_id: [{ id: 'lane_2' }],
        right_neighbor_forward_lane_id: [],
        type: 2,
        turn: 1,
        left_neighbor_reverse_lane_id: [],
        right_neighbor_reverse_lane_id: [],
        junction_id: { id: 'junction_1' },
        left_sample: [{ s: 0, width: 1.75 }],
        right_sample: [{ s: 0, width: 1.75 }],
        direction: 1,
        left_road_sample: [],
        right_road_sample: [],
        self_reverse_lane_id: [],
      },
      {
        id: { id: 'lane_2' },
        central_curve: {
          segment: [
            {
              line_segment: {
                point: [
                  { x: 0, y: 3.5 },
                  { x: 10, y: 3.5 },
                ],
              },
              s: 0,
              heading: 0,
              length: 10,
            },
          ],
        },
        left_boundary: {
          curve: {
            segment: [
              {
                line_segment: {
                  point: [
                    { x: 0, y: 5.25 },
                    { x: 10, y: 5.25 },
                  ],
                },
              },
            ],
          },
          length: 10,
          virtual: false,
        },
        right_boundary: {
          curve: {
            segment: [
              {
                line_segment: {
                  point: [
                    { x: 0, y: 1.75 },
                    { x: 10, y: 1.75 },
                  ],
                },
              },
            ],
          },
          length: 10,
        },
        length: 10,
        speed_limit: 10,
        overlap_id: [],
        predecessor_id: [{ id: 'lane_1' }],
        successor_id: [],
        left_neighbor_forward_lane_id: [],
        right_neighbor_forward_lane_id: [],
        type: 2,
        turn: 1,
        left_neighbor_reverse_lane_id: [],
        right_neighbor_reverse_lane_id: [],
        left_sample: [{ s: 0, width: 1.75 }],
        right_sample: [{ s: 0, width: 1.75 }],
        direction: 1,
        left_road_sample: [],
        right_road_sample: [],
        self_reverse_lane_id: [],
      },
    ],
    road: [
      {
        id: { id: 'road_1' },
        section: [
          {
            id: { id: 'section_1' },
            lane_id: [{ id: 'lane_1' }, { id: 'lane_2' }],
            boundary: {
              outer_polygon: {
                edge: [
                  {
                    curve: {
                      segment: [
                        {
                          line_segment: {
                            point: [
                              { x: 0, y: 5 },
                              { x: 10, y: 5 },
                            ],
                          },
                        },
                      ],
                    },
                    type: 1,
                  },
                ],
              },
              hole: [
                {
                  edge: [
                    {
                      curve: {
                        segment: [
                          {
                            line_segment: {
                              point: [
                                { x: 0, y: 4 },
                                { x: 1, y: 4 },
                              ],
                            },
                          },
                        ],
                      },
                      type: 3,
                    },
                  ],
                },
              ],
            },
          },
        ],
        junction_id: { id: 'junction_1' },
        type: 2,
      },
    ],
    overlap: [
      {
        id: { id: 'overlap_1' },
        object: [
          {
            id: { id: 'lane_1' },
            lane_overlap_info: {
              start_s: 1,
              end_s: 9,
              is_merge: false,
              region_overlap_id: { id: 'region_1' },
            },
          },
        ],
        region_overlap: [
          {
            id: { id: 'region_1' },
            polygon: [
              {
                point: [
                  { x: 1, y: 0 },
                  { x: 2, y: 0 },
                  { x: 2, y: 1 },
                  { x: 1, y: 1 },
                ],
              },
            ],
          },
        ],
      },
    ],
    signal: [
      {
        id: { id: 'signal_1' },
        boundary: {
          point: [
            { x: 0, y: 2 },
            { x: 1, y: 2 },
            { x: 1, y: 3 },
          ],
        },
        subsignal: [{ id: { id: 'sub_1' }, type: 2, location: { x: 0.5, y: 2.5 } }],
        overlap_id: [{ id: 'overlap_1' }],
        type: 6,
        stop_line: [
          {
            segment: [
              {
                line_segment: {
                  point: [
                    { x: 0, y: 2 },
                    { x: 1, y: 2 },
                  ],
                },
              },
            ],
          },
        ],
        sign_info: [{ type: 1 }],
      },
    ],
    junction: [
      {
        id: { id: 'junction_1' },
        polygon: {
          point: [
            { x: 0, y: 0 },
            { x: 1, y: 0 },
            { x: 1, y: 1 },
          ],
        },
        overlap_id: [{ id: 'overlap_1' }],
        type: 1,
      },
    ],
    parking_space: [
      {
        id: { id: 'parking_1' },
        polygon: {
          point: [
            { x: 3, y: 3 },
            { x: 4, y: 3 },
            { x: 4, y: 5 },
            { x: 3, y: 5 },
          ],
        },
        overlap_id: [],
        heading: 1.5,
      },
    ],
    stop_sign: [
      {
        id: { id: 'stop_1' },
        stop_line: [
          {
            segment: [
              {
                line_segment: {
                  point: [
                    { x: 5, y: 2 },
                    { x: 6, y: 2 },
                  ],
                },
              },
            ],
          },
        ],
        overlap_id: [],
        type: 4,
      },
    ],
    rsu: [{ id: { id: 'rsu_1' }, junction_id: { id: 'junction_1' }, overlap_id: [] }],
    ad_area: [
      {
        id: { id: 'area_1' },
        type: 1,
        polygon: {
          point: [
            { x: 6, y: 6 },
            { x: 7, y: 6 },
            { x: 7, y: 7 },
          ],
        },
        overlap_id: [],
        name: 'loading',
      },
    ],
  };
}

function asMap(value: unknown): Record<string, unknown> {
  return value as Record<string, unknown>;
}

function shiftPointX(value: unknown, delta: number): void {
  if (Array.isArray(value)) {
    for (const item of value) shiftPointX(item, delta);
    return;
  }
  if (!value || typeof value !== 'object') return;
  const record = value as Record<string, unknown>;
  if (typeof record.x === 'number' && typeof record.y === 'number') record.x += delta;
  for (const key of Object.keys(record)) {
    if (key === 'x' || key === 'y' || key === 'z') continue;
    shiftPointX(record[key], delta);
  }
}

describe('compareExactMapTrees', () => {
  it('passes an identical map with zero geometry deviation', () => {
    const map = makeMap();
    const result = compareExactMapTrees(asMap(map), asMap(structuredClone(map)));
    expect(result.exact).toBe(true);
    expect(result.nonGeometryEqual).toBe(true);
    expect(result.nonGeometryDiffs).toBe(0);
    expect(result.entitySetEqual).toBe(true);
    expect(result.entitySetDiffs).toBe(0);
    expect(result.geometryMissing).toBe(0);
    expect(result.geometryMaxDeltaMeters).toBe(0);
    expect(result.geometryMeanDeltaMeters).toBe(0);
    expect(result.geometryComparisons).toBeGreaterThan(0);
    expect(result.geometryDiffs).toEqual([]);
    expect(result.diffs).toEqual([]);
    expect(result.entityCounts).toEqual({ expected: 10, actual: 10, matched: 10 });
  });

  it('matches entities by type + id regardless of bucket order', () => {
    const map = makeMap();
    const reordered = structuredClone(map);
    reordered.lane.reverse();
    reordered.overlap.reverse();
    reordered.signal.reverse();
    const result = compareExactMapTrees(asMap(map), asMap(reordered));
    expect(result.exact).toBe(true);
    expect(result.nonGeometryDiffs).toBe(0);
    expect(result.geometryMaxDeltaMeters).toBe(0);
    expect(result.geometryMissing).toBe(0);
  });

  it('reports a coordinate shift as geometry deviation without failing non-geometry', () => {
    const map = makeMap();
    const shifted = structuredClone(map);
    shiftPointX(shifted, 0.5);
    const result = compareExactMapTrees(asMap(map), asMap(shifted));
    expect(result.exact).toBe(true);
    expect(result.nonGeometryEqual).toBe(true);
    expect(result.nonGeometryDiffs).toBe(0);
    expect(result.entitySetEqual).toBe(true);
    expect(result.geometryMissing).toBe(0);
    expect(result.geometryMaxDeltaMeters).toBeCloseTo(0.5, 5);
    expect(result.geometryMeanDeltaMeters).toBeGreaterThan(0);
    expect(result.geometryMeanDeltaMeters).toBeLessThanOrEqual(result.geometryMaxDeltaMeters);
    expect(result.geometryComparisons).toBeGreaterThan(0);
    expect(result.geometryDiffs.length).toBeGreaterThan(0);
  });

  it('keeps geometry-only road boundary edges positionally aligned', () => {
    const map = makeMap();
    const edge = map.road[0]!.section[0]!.boundary.outer_polygon.edge[0]!;
    map.road[0]!.section[0]!.boundary.outer_polygon.edge = [
      { curve: structuredClone(edge.curve) },
      { curve: structuredClone(edge.curve), type: 1 },
    ];
    const actual = structuredClone(map);
    actual.road[0]!.section[0]!.boundary.outer_polygon.edge = [
      { curve: structuredClone(edge.curve), type: 1 },
      { curve: structuredClone(edge.curve) },
    ];
    const result = compareExactMapTrees(asMap(map), asMap(actual));
    expect(result.exact).toBe(false);
    expect(result.geometryMissing).toBe(0);
    expect(result.geometryMaxDeltaMeters).toBe(0);
    expect(result.nonGeometryDiffs).toBe(2);
    expect(result.diffs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: 'road[road_1].section[0].boundary.outer_polygon.edge[0].type',
          kind: 'extra',
        }),
        expect.objectContaining({
          path: 'road[road_1].section[0].boundary.outer_polygon.edge[1].type',
          kind: 'missing',
        }),
      ]),
    );
  });

  it('matches brute-force curve deviation for dense curves and departs on shared points', () => {
    const pointCount = 120;
    const expected: TestPoint[] = [];
    const actual: TestPoint[] = [];
    for (let index = 0; index < pointCount; index += 1) {
      const t = index / (pointCount - 1);
      const x = t * 500;
      const y = Math.sin(t * Math.PI * 3) * 40;
      expected.push({ x, y });
      // First 70 points match exactly (zero-distance early exit), the rest drift.
      actual.push(
        index < 70
          ? { x, y }
          : {
              x: x + 0.3 + Math.sin(t * 50) * 0.05,
              y: y + 0.2 + Math.cos(t * 40) * 0.05,
            },
      );
    }
    const buildMap = (points: readonly TestPoint[]) =>
      asMap({
        lane: [
          {
            id: { id: 'lane_1' },
            central_curve: curveFromPoints(points),
            length: 500,
          },
        ],
      });
    const result = compareExactMapTrees(buildMap(expected), buildMap(actual));
    const reference = brutePointSetDeviation(expected, actual, false);
    // +5 segment-metadata measurements (s, start_position pair, heading, length)
    // and +1 explicit lane-length scalar, all zero.
    const measurementCount = pointCount * 2 + 6;
    expect(result.nonGeometryDiffs).toBe(0);
    expect(result.exact).toBe(true);
    expect(result.geometryMaxDeltaMeters).toBeCloseTo(reference.maxDelta, 9);
    expect(result.geometryPointComparisons).toBe(measurementCount);
    expect(result.geometryComparisons).toBe(6);
    expect(result.geometryMeanDeltaMeters).toBeCloseTo(reference.sumDelta / measurementCount, 9);

    const identical = compareExactMapTrees(buildMap(expected), structuredClone(buildMap(expected)));
    expect(identical.exact).toBe(true);
    expect(identical.geometryMaxDeltaMeters).toBe(0);
    expect(identical.geometryMeanDeltaMeters).toBe(0);
    expect(identical.geometryPointComparisons).toBe(measurementCount);
    expect(identical.geometryDiffs).toEqual([]);
  });

  it('matches brute-force closed polygon deviation for dense polygons', () => {
    const pointCount = 150;
    const expected: TestPoint[] = [];
    const actual: TestPoint[] = [];
    for (let index = 0; index < pointCount; index += 1) {
      const angle = (index / pointCount) * Math.PI * 2;
      const radius = 100 + Math.sin(angle * 7) * 5;
      expected.push({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
      actual.push({
        x: Math.cos(angle) * (radius + 0.25) + Math.sin(angle * 31) * 0.04,
        y: Math.sin(angle) * (radius + 0.25) + Math.cos(angle * 17) * 0.04,
      });
    }
    const buildMap = (points: readonly TestPoint[]) =>
      asMap({
        junction: [{ id: { id: 'junction_1' }, polygon: polygonFromPoints(points) }],
      });
    const result = compareExactMapTrees(buildMap(expected), buildMap(actual));
    const reference = brutePointSetDeviation(expected, actual, true);
    expect(result.nonGeometryDiffs).toBe(0);
    expect(result.geometryMissing).toBe(0);
    expect(result.geometryComparisons).toBe(1);
    expect(result.geometryPointComparisons).toBe(pointCount * 2);
    expect(result.geometryMaxDeltaMeters).toBeCloseTo(reference.maxDelta, 9);
    expect(result.geometryMeanDeltaMeters).toBeCloseTo(reference.sumDelta / (pointCount * 2), 9);
  });

  it('matches brute-force deviation for randomized dense curves and polygons', () => {
    let seed = 0x12345678;
    const nextRandom = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 0x100000000;
    };
    for (let iteration = 0; iteration < 6; iteration += 1) {
      const count = 70 + iteration * 17;
      const spread = iteration % 2 === 0 ? 1 : 500;
      const expected: TestPoint[] = [];
      const actual: TestPoint[] = [];
      let x = (nextRandom() - 0.5) * spread;
      let y = (nextRandom() - 0.5) * spread;
      for (let index = 0; index < count; index += 1) {
        // Mostly local steps keep segments inside a few grid cells; occasional
        // long jumps exercise the oversized-segment fallback.
        x += (nextRandom() - 0.5) * spread * 0.25 + (index % 23 === 22 ? spread * 2 : 0);
        y += (nextRandom() - 0.5) * spread * 0.25;
        const z = (nextRandom() - 0.5) * 2;
        expected.push({ x, y, z });
        // Mix shared points (zero-distance hits), small drift and far outliers.
        if (index < count / 3) actual.push({ x, y, z });
        else if (index % 11 === 0) actual.push({ x: x + spread * 0.1, y, z });
        else {
          actual.push({
            x: x + (nextRandom() - 0.5) * spread * 0.02,
            y: y + (nextRandom() - 0.5) * spread * 0.02,
            z,
          });
        }
      }
      const closed = iteration % 2 === 0;
      const buildMap = (points: readonly TestPoint[]) =>
        closed
          ? asMap({
              junction: [{ id: { id: 'junction_1' }, polygon: polygonFromPoints(points) }],
            })
          : asMap({
              lane: [
                {
                  id: { id: 'lane_1' },
                  central_curve: curveFromPoints(points),
                  length: 1,
                },
              ],
            });
      const result = compareExactMapTrees(buildMap(expected), buildMap(actual));
      const reference = brutePointSetDeviation(expected, actual, closed);
      const extraMeasurements = closed ? 0 : 6;
      const measurementCount = count * 2 + extraMeasurements;
      expect(result.geometryMaxDeltaMeters).toBeCloseTo(reference.maxDelta, 9);
      expect(result.geometryMeanDeltaMeters).toBeCloseTo(reference.sumDelta / measurementCount, 9);
      expect(result.geometryPointComparisons).toBe(measurementCount);
    }
  });

  it('matches brute-force deviation for short curves without the spatial grid', () => {
    const expected: TestPoint[] = [];
    const actual: TestPoint[] = [];
    for (let index = 0; index < 12; index += 1) {
      expected.push({ x: index * 3, y: Math.sin(index) * 2 });
      actual.push({ x: index * 3 + 0.1 * index, y: Math.cos(index * 0.5) + 0.2 });
    }
    const buildMap = (points: readonly TestPoint[]) =>
      asMap({
        lane: [
          {
            id: { id: 'lane_1' },
            central_curve: curveFromPoints(points),
            length: 1,
          },
        ],
      });
    const result = compareExactMapTrees(buildMap(expected), buildMap(actual));
    const reference = brutePointSetDeviation(expected, actual, false);
    expect(result.geometryMaxDeltaMeters).toBeCloseTo(reference.maxDelta, 9);
    expect(result.geometryMeanDeltaMeters).toBeCloseTo(
      reference.sumDelta / (expected.length + actual.length + 6),
      9,
    );
  });

  it('validates tolerance options at the entry points', () => {
    expect(() => compareExactMapTrees({}, {}, { absEpsilon: -1 })).toThrow(/absEpsilon/);
    expect(() => compareProtoTrees({}, {}, { relEpsilon: Number.NaN })).toThrow(/relEpsilon/);
  });

  it('fails when a lane property or topology reference changes', () => {
    const map = makeMap();
    const changedSpeed = structuredClone(map);
    changedSpeed.lane[0]!.speed_limit = 12;
    const speedResult = compareExactMapTrees(asMap(map), asMap(changedSpeed));
    expect(speedResult.exact).toBe(false);
    expect(speedResult.nonGeometryDiffs).toBe(1);
    expect(speedResult.diffs[0]).toMatchObject({
      path: 'lane[lane_1].speed_limit',
      kind: 'value',
    });

    const changedTopology = structuredClone(map);
    changedTopology.lane[0]!.predecessor_id = [{ id: 'lane_9' }];
    const topologyResult = compareExactMapTrees(asMap(map), asMap(changedTopology));
    expect(topologyResult.exact).toBe(false);
    expect(topologyResult.nonGeometryDiffs).toBe(1);
    expect(topologyResult.diffs[0]).toMatchObject({
      path: 'lane[lane_1].predecessor_id[0].id',
      kind: 'value',
    });

    const changedBoundaryType = structuredClone(map);
    changedBoundaryType.lane[0]!.left_boundary.boundary_type = [{ s: 0, types: [3] }];
    const boundaryTypeResult = compareExactMapTrees(asMap(map), asMap(changedBoundaryType));
    expect(boundaryTypeResult.exact).toBe(false);
    expect(boundaryTypeResult.nonGeometryDiffs).toBe(1);
    expect(boundaryTypeResult.diffs[0]).toMatchObject({
      path: 'lane[lane_1].left_boundary.boundary_type[0].types[0]',
      kind: 'value',
    });
  });

  it('fails when a road section, overlap, or header field changes', () => {
    const map = makeMap();

    const changedRoad = structuredClone(map);
    changedRoad.road[0]!.section[0]!.lane_id = [{ id: 'lane_1' }];
    const roadResult = compareExactMapTrees(asMap(map), asMap(changedRoad));
    expect(roadResult.exact).toBe(false);
    expect(roadResult.nonGeometryDiffs).toBe(1);
    expect(roadResult.diffs[0]).toMatchObject({
      path: 'road[road_1].section[0].lane_id',
      kind: 'length',
    });

    const changedOverlap = structuredClone(map);
    changedOverlap.overlap[0]!.object[0]!.lane_overlap_info!.start_s = 2;
    const overlapResult = compareExactMapTrees(asMap(map), asMap(changedOverlap));
    expect(overlapResult.exact).toBe(false);
    expect(overlapResult.nonGeometryDiffs).toBe(1);
    expect(overlapResult.diffs[0]).toMatchObject({
      path: 'overlap[overlap_1].object[0].lane_overlap_info.start_s',
      kind: 'value',
    });

    const changedOverlapId = structuredClone(map);
    changedOverlapId.overlap[0]!.region_overlap[0]!.id = { id: 'region_2' };
    const overlapIdResult = compareExactMapTrees(asMap(map), asMap(changedOverlapId));
    expect(overlapIdResult.exact).toBe(false);
    expect(overlapIdResult.nonGeometryDiffs).toBe(1);
    expect(overlapIdResult.diffs[0]).toMatchObject({
      path: 'overlap[overlap_1].region_overlap[0].id.id',
      kind: 'value',
    });

    const changedHeader = structuredClone(map);
    changedHeader.header.projection.proj = '+proj=utm +zone=10';
    const headerResult = compareExactMapTrees(asMap(map), asMap(changedHeader));
    expect(headerResult.exact).toBe(false);
    expect(headerResult.nonGeometryDiffs).toBe(1);
    expect(headerResult.diffs[0]).toMatchObject({
      path: 'header.projection.proj',
      kind: 'value',
    });
  });

  it('fails on missing or extra entities', () => {
    const map = makeMap();
    const missing = structuredClone(map);
    missing.lane.pop();
    const missingResult = compareExactMapTrees(asMap(map), asMap(missing));
    expect(missingResult.exact).toBe(false);
    expect(missingResult.entitySetEqual).toBe(false);
    expect(missingResult.entitySetDiffs).toBe(1);
    expect(missingResult.nonGeometryDiffs).toBe(0);
    expect(missingResult.geometryMissing).toBeGreaterThan(0);
    expect(missingResult.diffs[0]).toMatchObject({
      path: 'lane[lane_2]',
      kind: 'missing',
    });

    const extra = structuredClone(map);
    extra.lane.push({
      ...structuredClone(map.lane[1]!),
      id: { id: 'lane_3' },
    });
    const extraResult = compareExactMapTrees(asMap(map), asMap(extra));
    expect(extraResult.exact).toBe(false);
    expect(extraResult.entitySetEqual).toBe(false);
    expect(extraResult.entitySetDiffs).toBe(1);
    expect(extraResult.diffs[0]).toMatchObject({
      path: 'lane[lane_3]',
      kind: 'extra',
    });

    const wrongType = structuredClone(map);
    wrongType.lane.pop();
    wrongType.road.push({ id: { id: 'lane_2' }, section: [] });
    const wrongTypeResult = compareExactMapTrees(asMap(map), asMap(wrongType));
    expect(wrongTypeResult.exact).toBe(false);
    expect(wrongTypeResult.entitySetEqual).toBe(false);
    expect(wrongTypeResult.entitySetDiffs).toBe(2);
  });

  it('fails when geometry is missing on either side', () => {
    const map = makeMap();
    const missingCurve = structuredClone(map);
    const missingCurveLane = missingCurve.lane[0] as Record<string, unknown>;
    delete missingCurveLane.central_curve;
    const curveResult = compareExactMapTrees(asMap(map), asMap(missingCurve));
    expect(curveResult.exact).toBe(false);
    expect(curveResult.nonGeometryDiffs).toBe(0);
    expect(curveResult.geometryMissing).toBeGreaterThan(0);
    expect(curveResult.geometryDiffs.some((diff) => diff.kind === 'missing')).toBe(true);

    const missingStopLine = structuredClone(map);
    const missingStop = missingStopLine.stop_sign[0] as Record<string, unknown>;
    delete missingStop.stop_line;
    const stopLineResult = compareExactMapTrees(asMap(map), asMap(missingStopLine));
    expect(stopLineResult.exact).toBe(false);
    expect(stopLineResult.nonGeometryDiffs).toBe(0);
    expect(stopLineResult.geometryMissing).toBe(1);
  });

  it('derives absent lane length and sample profiles instead of failing', () => {
    const map = makeMap();
    const stripped = structuredClone(map);
    const strippedLane = stripped.lane[0] as Record<string, unknown>;
    delete strippedLane.length;
    stripped.lane[0]!.left_road_sample = [{ s: 0, width: 1.75 }];
    const result = compareExactMapTrees(asMap(map), asMap(stripped));
    expect(result.exact).toBe(true);
    expect(result.nonGeometryDiffs).toBe(0);
    expect(result.geometryMissing).toBe(0);
    expect(result.geometryMaxDeltaMeters).toBeCloseTo(1.75, 5);
  });

  it('interpolates lane width profiles at the union of sample positions', () => {
    const expected = makeMap();
    const actual = structuredClone(expected);
    expected.lane[0]!.left_sample = [
      { s: 0, width: 2 },
      { s: 10, width: 4 },
    ];
    actual.lane[0]!.left_sample = [
      { s: 10, width: 4 },
      { s: 2, width: 3 },
      { s: 0, width: 2 },
      { s: 5, width: 4 },
    ];
    const result = compareExactMapTrees(asMap(expected), asMap(actual));
    expect(result.exact).toBe(true);
    expect(result.nonGeometryDiffs).toBe(0);
    expect(result.geometryMaxDeltaMeters).toBeCloseTo(1, 9);
    expect(result.geometryDiffs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: 'lane[lane_1].left_sample',
          kind: 'samples',
          maxDeltaMeters: 1,
          meanDeltaMeters: 0.4,
        }),
      ]),
    );
  });

  it('folds curve segment metadata into geometry deviation', () => {
    const map = makeMap();
    const changed = structuredClone(map);
    changed.lane[0]!.central_curve.segment[0]!.heading = 0.001;
    const result = compareExactMapTrees(asMap(map), asMap(changed));
    expect(result.exact).toBe(true);
    expect(result.nonGeometryDiffs).toBe(0);
    expect(result.geometryMaxDeltaMeters).toBeCloseTo(0.001, 9);
    expect(result.geometryDiffs[0]).toMatchObject({
      path: 'lane[lane_1].central_curve.segment[0].heading',
      kind: 'scalar',
    });
  });

  it('uses a strict non-geometry numeric tolerance and allows overrides', () => {
    const map = makeMap();
    const tiny = structuredClone(map);
    tiny.header.left = 100.0000005;
    expect(compareExactMapTrees(asMap(map), asMap(tiny)).exact).toBe(true);

    const larger = structuredClone(map);
    larger.header.left = 100.000002;
    const failed = compareExactMapTrees(asMap(map), asMap(larger));
    expect(failed.exact).toBe(false);
    expect(failed.nonGeometryDiffs).toBe(1);
    expect(failed.diffs[0]).toMatchObject({ path: 'header.left', kind: 'value' });
    expect(compareExactMapTrees(asMap(map), asMap(larger), { absEpsilon: 1e-5 }).exact).toBe(true);
  });
});

describe('buildTargetAttributes', () => {
  it('emits non-geometry attributes in bridge entity order', () => {
    const decoded = makeMap();
    const entities = apolloMapToEntities(decoded);
    const attributes = buildTargetAttributes(asMap(decoded), entities);

    expect(attributes.header).toEqual({
      version: '3.0',
      projection: { proj: '+proj=tmerc +lat_0=37.4 +lon_0=-122.1' },
      left: 100,
      top: 200,
      right: 300,
      bottom: 0,
    });
    expect(attributes.lanes.map((lane) => lane.id)).toEqual(['lane_1', 'lane_2']);
    expect(attributes.lanes[0]).toMatchObject({
      id: 'lane_1',
      type: 'CITY_DRIVING',
      turn: 'NO_TURN',
      direction: 'FORWARD',
      speedLimit: 10,
      junctionId: 'junction_1',
      predecessorIds: ['lane_0'],
      successorIds: ['lane_2'],
      leftNeighborForwardIds: ['lane_2'],
      overlapIds: ['overlap_1'],
      leftBoundaryTypes: [{ s: 0, types: ['SOLID_WHITE'] }],
      rightBoundaryTypes: [],
      rightVirtual: true,
    });
    expect(attributes.lanes[0]).not.toHaveProperty('leftVirtual');
    expect(attributes.lanes[1]).toMatchObject({
      id: 'lane_2',
      leftBoundaryTypes: [],
      rightBoundaryTypes: [],
      leftVirtual: false,
    });
    expect(attributes.lanes[1]).not.toHaveProperty('rightVirtual');
    expect(attributes.roads).toEqual([
      {
        id: 'road_1',
        type: 'CITY_ROAD',
        junctionId: 'junction_1',
        sections: [
          {
            id: 'section_1',
            laneIds: ['lane_1', 'lane_2'],
            boundaryEdgeTypes: { outer: ['NORMAL'], holes: [['RIGHT_BOUNDARY']] },
          },
        ],
      },
    ]);
    expect(attributes.overlaps).toEqual([
      {
        id: 'overlap_1',
        objects: [
          {
            objectType: 'lane',
            objectId: 'lane_1',
            laneOverlapInfo: {
              startS: 1,
              endS: 9,
              isMerge: false,
              regionOverlapId: 'region_1',
            },
          },
        ],
        regionOverlapIds: ['region_1'],
        regionOverlaps: [
          {
            id: 'region_1',
            polygons: [
              {
                points: [
                  { x: 1, y: 0 },
                  { x: 2, y: 0 },
                  { x: 2, y: 1 },
                  { x: 1, y: 1 },
                ],
              },
            ],
          },
        ],
      },
    ]);
    expect(attributes.signals).toEqual([
      {
        id: 'signal_1',
        type: 'SINGLE',
        signInfo: [{ type: 'NO_RIGHT_TURN_ON_RED' }],
        subsignals: [{ id: 'sub_1', type: 'CIRCLE', location: { x: 0.5, y: 2.5 } }],
        stopLines: [
          {
            points: [
              { x: 0, y: 2 },
              { x: 1, y: 2 },
            ],
          },
        ],
        overlapIds: ['overlap_1'],
      },
    ]);
    expect(attributes.other).toEqual([
      { entityType: 'junction', id: 'junction_1', type: 'IN_ROAD', overlapIds: ['overlap_1'] },
      { entityType: 'stopSign', id: 'stop_1', type: 'FOUR_WAY', overlapIds: [] },
      { entityType: 'parkingSpace', id: 'parking_1', heading: 1.5, overlapIds: [] },
      { entityType: 'rsu', id: 'rsu_1', junctionId: 'junction_1', overlapIds: [] },
      { entityType: 'area', id: 'area_1', type: 'Driveable', name: 'loading', overlapIds: [] },
    ]);
  });

  it('omits optional road boundary, region polygon, and subsignal location fields', () => {
    const decoded = structuredClone(makeMap());
    delete (decoded.road[0]!.section[0] as Record<string, unknown>).boundary;
    decoded.overlap[0]!.region_overlap[0]!.polygon = [];
    delete (decoded.signal[0]!.subsignal[0] as Record<string, unknown>).location;
    const attributes = buildTargetAttributes(asMap(decoded), apolloMapToEntities(decoded));

    expect(attributes.roads[0]!.sections[0]).not.toHaveProperty('boundaryEdgeTypes');
    expect(attributes.overlaps[0]).not.toHaveProperty('regionOverlaps');
    expect(attributes.signals[0]!.subsignals[0]).not.toHaveProperty('location');
  });
});

type TestPoint = { x: number; y: number; z?: number };

function pointListValue(points: readonly TestPoint[]) {
  return points.map((point) =>
    point.z !== undefined ? { x: point.x, y: point.y, z: point.z } : { x: point.x, y: point.y },
  );
}

function curveFromPoints(points: readonly TestPoint[]) {
  // Explicit identical segment metadata keeps these tests measuring only the
  // point-to-polyline deviation.
  return {
    segment: [
      {
        line_segment: { point: pointListValue(points) },
        s: 0,
        heading: 0,
        length: 1,
        start_position: { x: 0, y: 0 },
      },
    ],
  };
}

function polygonFromPoints(points: readonly TestPoint[]) {
  return { point: pointListValue(points) };
}

function brutePolylineDistance(
  p: TestPoint,
  polyline: readonly TestPoint[],
  closed: boolean,
): number {
  const length = polyline.length;
  if (length === 0) return Infinity;
  const pz = p.z ?? 0;
  if (length === 1) {
    const only = polyline[0]!;
    return Math.hypot(p.x - only.x, p.y - only.y, pz - (only.z ?? 0));
  }
  let best = Infinity;
  const segmentCount = closed ? length : length - 1;
  for (let index = 0; index < segmentCount; index += 1) {
    const a = polyline[index]!;
    const b = polyline[(index + 1) % length]!;
    const az = a.z ?? 0;
    const bz = b.z ?? 0;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    let t = 0;
    if (lenSq > 0) {
      t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
    }
    const x = a.x + dx * t;
    const y = a.y + dy * t;
    const z = az + (bz - az) * t;
    const distance = Math.hypot(p.x - x, p.y - y, pz - z);
    if (distance < best) best = distance;
  }
  return best;
}

function brutePointSetDeviation(
  expected: readonly TestPoint[],
  actual: readonly TestPoint[],
  closed: boolean,
) {
  let maxDelta = 0;
  let sumDelta = 0;
  let measurements = 0;
  for (const point of expected) {
    const delta = brutePolylineDistance(point, actual, closed);
    if (!Number.isFinite(delta)) continue;
    if (delta > maxDelta) maxDelta = delta;
    sumDelta += delta;
    measurements += 1;
  }
  for (const point of actual) {
    const delta = brutePolylineDistance(point, expected, closed);
    if (!Number.isFinite(delta)) continue;
    if (delta > maxDelta) maxDelta = delta;
    sumDelta += delta;
    measurements += 1;
  }
  return { maxDelta, sumDelta, measurements };
}

describe('stripEntityGeometry', () => {
  it('returns shallow geometry-free views sharing untouched leaves', () => {
    const lane = makeMap().lane[0]!;
    const stripped = asMap(stripEntityGeometry('lane', lane));
    expect(stripped).not.toBe(lane);
    expect(stripped).not.toHaveProperty('central_curve');
    expect(stripped).not.toHaveProperty('length');
    expect(stripped).not.toHaveProperty('left_sample');
    expect(stripped).not.toHaveProperty('right_sample');
    expect(stripped.predecessor_id).toBe(lane.predecessor_id);
    expect(stripped.overlap_id).toBe(lane.overlap_id);
    const leftBoundary = asMap(stripped.left_boundary);
    expect(leftBoundary).not.toBe(lane.left_boundary);
    expect(leftBoundary).not.toHaveProperty('curve');
    expect(leftBoundary).not.toHaveProperty('length');
    expect(leftBoundary.boundary_type).toBe(lane.left_boundary.boundary_type);
    expect(stripped.right_boundary).toEqual({ virtual: true });
    // Curves are never cloned or mutated by the view.
    expect(lane.central_curve.segment[0]!.line_segment.point[0]).toEqual({ x: 0, y: 0 });
  });

  it('keeps geometry-only boundary edges and holes as positional placeholders', () => {
    const road = makeMap().road[0]!;
    const curve = structuredClone(road.section[0]!.boundary.outer_polygon.edge[0]!.curve);
    const stripped = asMap(stripEntityGeometry('road', road));
    const section = asMap(asMap(stripped.section)[0]);
    const boundary = asMap(section.boundary);
    const outerEdges = asMap(asMap(boundary.outer_polygon).edge);
    expect(outerEdges).toHaveLength(1);
    expect(outerEdges[0]).toEqual({ type: 1 });
    expect(asMap(boundary.hole)).toHaveLength(1);

    const synthetic = {
      id: { id: 'road_1' },
      section: [
        {
          id: { id: 'section_1' },
          boundary: {
            outer_polygon: { edge: [{ curve }, { curve, type: 1 }] },
            hole: [{ edge: [{ curve }] }],
          },
        },
      ],
    };
    const strippedSynthetic = asMap(stripEntityGeometry('road', synthetic));
    const syntheticBoundary = asMap(asMap(asMap(strippedSynthetic.section)[0]).boundary);
    expect(asMap(syntheticBoundary.outer_polygon).edge).toEqual([{}, { type: 1 }]);
    expect(syntheticBoundary.hole).toEqual([{ edge: [{}] }]);
  });
});
