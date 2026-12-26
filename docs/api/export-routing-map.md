---
title: Export / Routing Map
description: exportApolloRoutingBin / exportApolloRoutingText 与 src/io/proto/routingMap.ts — 构建 Apollo routing Graph（topo_creator 语义）并输出 routing_map.bin / routing_map.txt
---

# Export / Routing Map

`routing_map` 导出入口是 `src/application/mapIO.ts` 的 `exportApolloRoutingBin()` 与 `exportApolloRoutingText()`（`src/io/mapIO.ts` 兼容重导出；菜单动作 `exportApolloRoutingMap`）。它复用 `base_map` 导出的实体合并、Header 补丁、`editor_meta` 与坐标投影流程，随后在 worker 内以 `variant: 'routing'` 构建 Apollo routing Graph。

## 公开符号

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

`encodeRoutingGraphText` 位于 `src/io/proto/textCodec.ts`，用于文本 protobuf 输出。

## 导出流程

1. `currentExportContext()` 构造导出上下文；
2. `exportApolloRoutingBin` 调用 `bridge.exportBin(..., { baseMapSource, variant: 'routing', header?, includeEditorMeta? })`；`exportApolloRoutingText` 调用 `bridge.exportText(..., variant: 'routing', ...)`；
3. worker `runExport` 完成合并、Header 补丁、`editor_meta` 处理与 ENU 投影；
4. `variant === 'routing'` → `exportDerivedVariant`：
   - 进度 `Exporting routing_map` / `Building topology graph`（0.75）；
   - `buildRoutingGraph(enuMap)` 构建图；
   - 二进制走 `encodeRoutingGraphBin(graph)`；文本走 `encodeRoutingGraphText(graph)`；
5. `mapIO` 以固定文件名下载：`routing_map.bin` 或 `routing_map.txt`。

## `buildRoutingGraph` 语义

对应 Apollo `modules/routing/topo_creator/{graph_creator,node_creator,edge_creator}.cc`：

- **节点**：`CITY_DRIVING` lane；跳过无效 U-turn lane（按 `minTurnRadius` 判定）；节点字段包含 `lane_id`、`length`、`left_out` / `right_out`（边界可穿越区段）、`cost`、`central_curve`、`is_virtual`、`road_id`；
- **边**：
  - successor（FORWARD）边；
  - 左右相邻 lane 边（`left_neighbor_forward_lane_id` / `right_neighbor_forward_lane_id`），仅当对应边界类型允许穿越（虚线）时添加；
  - `direction_type` 取值：`EDGE_FORWARD = 0`、`EDGE_LEFT = 1`、`EDGE_RIGHT = 2`；
- **图头**：`hdmap_version` / `hdmap_district` 取自 `header.version` / `header.district`；
- **默认代价**（`DEFAULT_ROUTING_CONFIG`）：

| 字段                     | 默认值  |
| ------------------------ | ------- |
| `baseSpeed`              | `4.167` |
| `leftTurnPenalty`        | `50`    |
| `rightTurnPenalty`       | `20`    |
| `uturnPenalty`           | `100`   |
| `changePenalty`          | `500`   |
| `baseChangingLength`     | `50`    |
| `minLengthForLaneChange` | `1`     |
| `minTurnRadius`          | `4.8`   |

`encodeRoutingGraphBin` 通过 `getGraphType()` 加载 `apollo.routing.Graph` proto 类型编码；`decodeRoutingGraphBin` 为对应解码器（测试与校验使用）。

## 边界与注意事项

- 输入是投影后的 ENU Apollo Map；不修改输入对象；
- 无 lane 时输出空 `node` / `edge` 数组的 Graph；
- `editor_meta` 的保留/删除由 `includeEditorMeta` 决定（见 [io/header-patch](./io/header-patch.md) 与 [io/proto-editor-meta](./io/proto-editor-meta.md)）；
- Header 补丁与投影写回沿用 base 导出的规则（空白/created 底图不伪造 projection/bounds；缓存导入图在投影变更时写回 projection 与 bounds）；
- routing 图使用 `header.version` / `header.district`，这两个字段可通过 [MapOutline / MapMetadataForm](./components/map-outline.md) 编辑后再导出。

## 相关页面

- [Export / Base Map](./export-base-map.md)
- [Export / Sim Map](./export-sim-map.md)
- [io/map-io](./io/map-io.md)
- [io/apollo-io-bridge](./io/apollo-io-bridge.md)
- [io/apollo-io-protocol](./io/apollo-io-protocol.md)
- [proto-schema](./proto-schema.md)
