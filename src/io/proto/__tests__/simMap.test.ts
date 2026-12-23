import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { decodeMapBin } from '../binCodec';
import { buildSimMap, downsampleCurve } from '../simMap';
import { hasMapBin, resolveMapBin } from './mapDataPaths';

interface CurveSegmentShape {
  line_segment: { point: Array<{ x: number; y: number }> };
  [key: string]: unknown;
}

interface CurveShape {
  segment: CurveSegmentShape[];
  [key: string]: unknown;
}

function curve(points: Array<{ x: number; y: number }>): CurveShape {
  return { segment: [{ line_segment: { point: points } }] };
}

describe('sim_map generator', () => {
  it('clears lane samples and downsamples curves by distance', () => {
    const points = Array.from({ length: 60 }, (_item, index) => ({ x: index * 0.2, y: 0 }));
    const map = {
      header: { version: '1.0' },
      lane: [
        {
          id: { id: 'lane_1' },
          central_curve: curve(points),
          left_boundary: { curve: curve(points), length: 12 },
          right_boundary: { curve: curve(points), length: 12 },
          left_sample: [{ s: 0, width: 1.5 }],
          right_sample: [{ s: 0, width: 1.5 }],
          left_road_sample: [{ s: 0, width: 2 }],
          right_road_sample: [{ s: 0, width: 2 }],
        },
      ],
    };
    const sim = buildSimMap(map) as {
      header: unknown;
      lane: Array<Record<string, unknown> & { central_curve: CurveShape }>;
    };
    expect(sim.header).toEqual(map.header);
    expect(sim.lane[0]!.left_sample).toBeUndefined();
    expect(sim.lane[0]!.right_sample).toBeUndefined();
    expect(sim.lane[0]!.left_road_sample).toBeUndefined();
    expect(sim.lane[0]!.right_road_sample).toBeUndefined();
    const downsampled = sim.lane[0]!.central_curve.segment[0]!.line_segment.point;
    expect(downsampled.length).toBeLessThan(points.length);
    expect(downsampled[0]).toEqual(points[0]);
    expect(downsampled[downsampled.length - 1]).toEqual(points[points.length - 1]);
  });

  it('keeps short curves intact and supports angle-first sampling', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
    ];
    expect(downsampleCurve(curve(points)).segment?.[0]?.line_segment?.point).toHaveLength(3);
    const angled = downsampleCurve(curve(points), { angleThreshold: (1 / 180) * Math.PI });
    expect(angled.segment?.[0]?.line_segment?.point).toHaveLength(2);
  });

  it.runIf(hasMapBin('sunnyvale_loop') && hasMapBin('sunnyvale_loop', 'sim_map.bin'))(
    'matches official sim_map lane 868 point count',
    { timeout: 120_000 },
    async () => {
      const base = (await decodeMapBin(
        new Uint8Array(readFileSync(resolveMapBin('sunnyvale_loop'))),
      )) as Record<string, unknown>;
      const official = (await decodeMapBin(
        new Uint8Array(readFileSync(resolveMapBin('sunnyvale_loop', 'sim_map.bin'))),
      )) as { lane: Array<{ id?: { id?: string }; central_curve?: CurveShape }> };
      const sim = buildSimMap(base) as {
        lane: Array<{ id?: { id?: string }; central_curve?: CurveShape }>;
      };
      const officialLane = official.lane.find((lane) => lane.id?.id === '868_1_-1');
      const ourLane = sim.lane.find((lane) => lane.id?.id === '868_1_-1');
      expect(ourLane?.central_curve?.segment?.[0]?.line_segment?.point).toHaveLength(
        officialLane?.central_curve?.segment?.[0]?.line_segment?.point?.length ?? -1,
      );
    },
  );
});
