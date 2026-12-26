---
title: Export / Routing Map
description: exportApolloRoutingBin / exportApolloRoutingText and src/io/proto/routingMap.ts — build an Apollo routing Graph (topo_creator semantics) and output routing_map.bin / routing_map.txt.
---

# Export / Routing Map

The `routing_map` export entries are `exportApolloRoutingBin()` and `exportApolloRoutingText()` in `src/application/mapIO.ts` (re-exported by `src/io/mapIO.ts`; menu action `exportApolloRoutingMap`). They reuse the `base_map` export flow for entity merging, header patch, `editor_meta`, and coordinate projection, then build an Apollo routing Graph inside the worker with `variant: 'routing'`.

## Public symbols

```ts
// src/application/mapIO.ts
export function exportApolloRoutingBin(): Promise<void>;
export function exportApolloRoutingText(): Promise<void>;
```

```ts
// src/io/proto/routingMap.ts
export interface RoutingConfig {
  baseSpeed: number;
  leftTurnPenalty: number;
  rightTurnPenalty: number;
  uturnPenalty: number;
  changePenalty: number;
  baseChangingLength: number;
  minLengthForLaneChange: number;
  minTurnRadius: number;
}

export const DEFAULT_ROUTING_CONFIG: RoutingConfig;

export function buildRoutingGraph(
  enuMap: Record<string, unknown>,
  config?: RoutingConfig,
): RoutingGraph;

export async function encodeRoutingGraphBin(graph: RoutingGraph): Promise<Uint8Array>;
export async function decodeRoutingGraphBin(bytes: Uint8Array): Promise<RoutingGraph>;
```

`encodeRoutingGraphText` lives in `src/io/proto/textCodec.ts` for text protobuf output.

## Export flow

1. `currentExportContext()` builds the export context;
2. `exportApolloRoutingBin` calls `bridge.exportBin(..., { baseMapSource, variant: 'routing', header?, includeEditorMeta? })`; `exportApolloRoutingText` calls `bridge.exportText(..., variant: 'routing', ...)`;
3. Worker `runExport` performs merging, header patch, `editor_meta` handling, and ENU projection;
4. `variant === 'routing'` → `exportDerivedVariant`:
   - Progress `Exporting routing_map` / `Building topology graph` (0.75);
   - `buildRoutingGraph(enuMap)` builds the graph;
   - Binary goes through `encodeRoutingGraphBin(graph)`; text goes through `encodeRoutingGraphText(graph)`;
5. `mapIO` downloads with the fixed filename `routing_map.bin` or `routing_map.txt`.

## `buildRoutingGraph` semantics

Corresponds to Apollo `modules/routing/topo_creator/{graph_creator,node_creator,edge_creator}.cc`:

- **Nodes**: `CITY_DRIVING` lanes; invalid U-turn lanes are skipped (per `minTurnRadius`); node fields include `lane_id`, `length`, `left_out` / `right_out` (boundary-crossable sections), `cost`, `central_curve`, `is_virtual`, `road_id`;
- **Edges**:
  - Successor (FORWARD) edges;
  - Left/right neighboring lane edges (`left_neighbor_forward_lane_id` / `right_neighbor_forward_lane_id`), added only when the corresponding boundary type allows crossing (dashed);
  - `direction_type` values: `EDGE_FORWARD = 0`, `EDGE_LEFT = 1`, `EDGE_RIGHT = 2`;
- **Graph header**: `hdmap_version` / `hdmap_district` come from `header.version` / `header.district`;
- **Default costs** (`DEFAULT_ROUTING_CONFIG`):

| Field                    | Default |
| ------------------------ | ------- |
| `baseSpeed`              | `4.167` |
| `leftTurnPenalty`        | `50`    |
| `rightTurnPenalty`       | `20`    |
| `uturnPenalty`           | `100`   |
| `changePenalty`          | `500`   |
| `baseChangingLength`     | `50`    |
| `minLengthForLaneChange` | `1`     |
| `minTurnRadius`          | `4.8`   |

`encodeRoutingGraphBin` loads the `apollo.routing.Graph` proto type through `getGraphType()` to encode; `decodeRoutingGraphBin` is the matching decoder (used by tests and verification).

## Boundaries and notes

- Input is a projected ENU Apollo Map; the input object is not mutated;
- With no lanes, the output Graph has empty `node` / `edge` arrays;
- `editor_meta` retention/removal is controlled by `includeEditorMeta` (see [io/header-patch](./io/header-patch.md) and [io/proto-editor-meta](./io/proto-editor-meta.md));
- The routing graph uses `header.version` / `header.district`, which can be edited through [MapOutline / MapMetadataForm](./components/map-outline.md) before export.

## Related pages

- [Export / Base Map](./export-base-map.md)
- [Export / Sim Map](./export-sim-map.md)
- [io/map-io](./io/map-io.md)
- [io/apollo-io-bridge](./io/apollo-io-bridge.md)
- [io/apollo-io-protocol](./io/apollo-io-protocol.md)
- [proto-schema](./proto-schema.md)
