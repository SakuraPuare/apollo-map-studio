import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { decodeMapBin } from '../binCodec';
import {
  buildRoutingGraph,
  decodeRoutingGraphBin,
  DEFAULT_ROUTING_CONFIG,
  encodeRoutingGraphBin,
} from '../routingMap';
import { hasMapBin, resolveMapBin } from './mapDataPaths';

function lane(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id: { id },
    central_curve: {
      segment: [
        {
          line_segment: {
            point: [
              { x: 0, y: 0 },
              { x: 10, y: 0 },
            ],
          },
          length: 10,
        },
      ],
    },
    length: 10,
    speed_limit: 10,
    type: 2,
    turn: 1,
    left_boundary: { length: 10, boundary_type: [{ s: 0, types: [2] }] },
    right_boundary: { length: 10, boundary_type: [{ s: 0, types: [4] }] },
    ...overrides,
  };
}

describe('routing_map generator', () => {
  it('builds nodes, successor edges and dotted-boundary lane-change edges', () => {
    const map = {
      header: { version: '1.0', district: 'test' },
      lane: [
        lane('lane_1', {
          successor_id: [{ id: 'lane_2' }],
          left_neighbor_forward_lane_id: [{ id: 'lane_3' }],
          junction_id: { id: 'j1' },
        }),
        lane('lane_2', { junction_id: { id: 'j1' } }),
        lane('lane_3', { junction_id: { id: 'j1' } }),
        lane('lane_4', { type: 4 }),
      ],
      road: [{ id: { id: 'road_1' }, section: [{ lane_id: [{ id: 'lane_1' }] }] }],
    };
    const graph = buildRoutingGraph(map, DEFAULT_ROUTING_CONFIG);
    expect(graph.hdmap_version).toBe('1.0');
    expect(graph.hdmap_district).toBe('test');
    expect(graph.node.map((node) => node.lane_id)).toEqual(['lane_1', 'lane_2', 'lane_3']);
    expect(graph.node[0]!.road_id).toBe('road_1');
    expect(graph.node[0]!.left_out).toEqual([{ start: { s: 0 }, end: { s: 10 } }]);
    expect(graph.node[0]!.right_out).toEqual([]);
    expect(graph.edge).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          from_lane_id: 'lane_1',
          to_lane_id: 'lane_2',
          direction_type: 0,
        }),
        expect.objectContaining({
          from_lane_id: 'lane_1',
          to_lane_id: 'lane_3',
          direction_type: 1,
        }),
      ]),
    );
    expect(graph.edge.some((edge) => edge.to_lane_id === 'lane_4')).toBe(false);
  });

  it('round-trips the Graph protobuf', async () => {
    const graph = buildRoutingGraph({ header: { version: '1.0' }, lane: [lane('lane_1')] });
    const bytes = await encodeRoutingGraphBin(graph);
    const decoded = await decodeRoutingGraphBin(bytes);
    expect(decoded.node).toHaveLength(1);
    expect(decoded.node[0]!.lane_id).toBe('lane_1');
  });

  it.runIf(hasMapBin('sunnyvale_loop') && hasMapBin('sunnyvale_loop', 'routing_map.bin'))(
    'matches official routing_map node set',
    { timeout: 120_000 },
    async () => {
      const base = (await decodeMapBin(
        new Uint8Array(readFileSync(resolveMapBin('sunnyvale_loop'))),
      )) as Record<string, unknown>;
      const official = await decodeRoutingGraphBin(
        new Uint8Array(readFileSync(resolveMapBin('sunnyvale_loop', 'routing_map.bin'))),
      );
      const graph = buildRoutingGraph(base);
      const officialIds = new Set(official.node.map((node) => node.lane_id));
      const ourIds = new Set(graph.node.map((node) => node.lane_id));
      expect(ourIds).toEqual(officialIds);
      expect(graph.edge.length).toBeGreaterThan(0);
    },
  );
});
