/**
 * Regression test: a freshly drawn signal must ship with Apollo-valid
 * boundary + subsignals so `signals_xml_parser.cc` accepts the round-tripped
 * .bin. Previously `createSignal` left both empty, which would cause Apollo
 * planning to reject the map with HDMAP_DATA_ERROR.
 */
import { describe, it, expect } from 'vitest';
import { createApolloEntity } from '../apolloCompile';
import type { LngLat } from '../interpolate';
import type { SignalEntity } from '@/types/apollo';

describe('createSignal factory: Apollo-valid boundary + subsignals', () => {
  // A short 2-point stop line, drawn east-west across an intersection.
  const stopLine: LngLat[] = [
    [116.407, 39.9042],
    [116.4078, 39.9042],
  ];

  it('drawPolyline creates an official-style MIX_3_HORIZONTAL signal with a 2-point stop line', () => {
    const entity = createApolloEntity('signal', 'drawPolyline', stopLine, []) as SignalEntity;

    // 1) Default type matches official Junction_V1.0 (all MIX_3_HORIZONTAL).
    expect(entity.entityType).toBe('signal');
    expect(entity.type).toBe('MIX_3_HORIZONTAL');

    // 2) 4-point boundary, official order [A_bottom, A_top, B_top, B_bottom],
    //    2.2 m wide (along the stop line) × 0.45 m high, z 5.00–5.45.
    expect(entity.boundary.points).toHaveLength(4);
    const pts = entity.boundary.points;
    expect(pts[0]!.z).toBeCloseTo(5.0, 6);
    expect(pts[1]!.z).toBeCloseTo(5.45, 6);
    expect(pts[2]!.z).toBeCloseTo(5.45, 6);
    expect(pts[3]!.z).toBeCloseTo(5.0, 6);
    // Wide axis spans east-west (along the stop line), y is constant.
    expect(pts[2]!.y).toBeCloseTo(pts[0]!.y, 9);
    expect(pts[2]!.x).toBeGreaterThan(pts[0]!.x);

    // 3) 3 subsignals, official convention: ids Subsignal_sub_N, UNKNOWN, no location.
    expect(entity.subsignals.map((s) => s.id)).toEqual([
      'Subsignal_sub_1',
      'Subsignal_sub_2',
      'Subsignal_sub_3',
    ]);
    for (const sub of entity.subsignals) {
      expect(sub.type).toBe('UNKNOWN_SUBSIGNAL');
      expect(sub.location).toBeUndefined();
    }

    // 4) The user's drawn stop line is intact and is a true 2-point straight line.
    expect(entity.stopLines).toHaveLength(1);
    const drawnPts = entity.stopLines[0]!.segments[0]!.lineSegment.points;
    expect(drawnPts).toHaveLength(2);
    expect(drawnPts[0]!.x).toBeCloseTo(stopLine[0]![0], 9);
    expect(drawnPts[0]!.y).toBeCloseTo(stopLine[0]![1], 9);
    expect(drawnPts[1]!.x).toBeCloseTo(stopLine[1]![0], 9);
    expect(drawnPts[1]!.y).toBeCloseTo(stopLine[1]![1], 9);
  });

  it('drawBezier stays supported for curved stop lines', () => {
    const anchors = [
      { point: stopLine[0]!, handleIn: null, handleOut: [116.4073, 39.9045] as LngLat },
      { point: stopLine[1]!, handleIn: [116.4075, 39.904] as LngLat, handleOut: null },
    ];
    const entity = createApolloEntity('signal', 'drawBezier', [], anchors) as SignalEntity;
    expect(entity.type).toBe('MIX_3_HORIZONTAL');
    expect(entity.boundary.points).toHaveLength(4);
    expect(entity.subsignals).toHaveLength(3);
    expect(entity.stopLines[0]!.segments[0]!.lineSegment.points.length).toBeGreaterThan(2);
  });
});
