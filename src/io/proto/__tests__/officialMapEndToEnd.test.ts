import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MAP_DATA_ROOT, hasMapBin, resolveMapBin } from './mapDataPaths';
import { apolloMapFromLonLat, apolloMapToLonLat, readHeaderProjString } from '../adapter';
import { decodeMapBin, encodeMapBin } from '../binCodec';
import { apolloMapToEntities, entitiesToApolloMap } from '../entityBridge';
import { buildRoutingGraph, decodeRoutingGraphBin, encodeRoutingGraphBin } from '../routingMap';
import { buildSimMap } from '../simMap';
import { UTM_PRESETS } from '../projection';

function officialMaps(): string[] {
  if (!MAP_DATA_ROOT || !hasMapBin('sunnyvale_loop')) return [];
  return readdirSync(MAP_DATA_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => hasMapBin(name));
}

const MAPS = officialMaps();

describe.skipIf(MAPS.length === 0)('official map end-to-end acceptance', () => {
  it('exports base/sim/routing artifacts that decode back into valid Apollo structures', async () => {
    for (const mapName of MAPS) {
      const bytes = readFileSync(resolveMapBin(mapName));
      const enuMap = await decodeMapBin(new Uint8Array(bytes));
      const lanes = (enuMap.lane as unknown[] | undefined) ?? [];
      const roads = (enuMap.road as unknown[] | undefined) ?? [];

      // sim_map: same Map schema, lane samples cleared and curves simplified.
      const simMap = buildSimMap(enuMap);
      const simRoundtrip = await decodeMapBin(await encodeMapBin(simMap));
      expect((simRoundtrip.lane as unknown[]).length).toBe(lanes.length);
      for (const lane of (simRoundtrip.lane as Record<string, unknown>[]).slice(0, 20)) {
        expect(lane.left_sample ?? []).toEqual([]);
        expect(lane.right_sample ?? []).toEqual([]);
      }

      // routing_map: Graph proto with a non-empty node/edge topology.
      const graph = buildRoutingGraph(enuMap);
      const graphRoundtrip = await decodeRoutingGraphBin(await encodeRoutingGraphBin(graph));
      expect((graphRoundtrip.node as unknown[]).length).toBeGreaterThan(0);
      expect((graphRoundtrip.edge as unknown[]).length).toBeGreaterThan(0);

      // base_map bridge roundtrip: all entities survive import -> export.
      const projString = readHeaderProjString(enuMap) ?? UTM_PRESETS.beijing;
      const { map: lonLatMap } = await apolloMapToLonLat(enuMap, projString);
      const entities = apolloMapToEntities(lonLatMap);
      const merged = entitiesToApolloMap(lonLatMap, entities);
      const { map: exportedEnu } = await apolloMapFromLonLat(merged, projString);
      const exported = await decodeMapBin(await encodeMapBin(exportedEnu));
      expect((exported.lane as unknown[]).length).toBe(lanes.length);
      expect((exported.road as unknown[]).length).toBe(roads.length);
    }
  }, 420_000);
});
