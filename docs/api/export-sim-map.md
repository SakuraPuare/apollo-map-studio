---
title: Export / Sim Map
description: exportApolloSimBin 与 src/io/proto/simMap.ts — 按 Apollo sim_map_generator 语义下采样 lane 曲线并清除 samples，输出 sim_map.bin
---

# Export / Sim Map

`sim_map` 导出入口是 `src/application/mapIO.ts` 的 `exportApolloSimBin()`（`src/io/mapIO.ts` 兼容重导出；菜单动作 `exportApolloSimMap`）。它复用 `base_map` 导出的实体合并、Header 补丁、`editor_meta` 与坐标投影流程，随后在 worker 内以 `variant: 'sim'` 调用 `buildSimMap` 派生 `sim_map.bin`。

## 公开符号

```ts
// src/application/mapIO.ts
export function exportApolloSimBin(): Promise<void>;
```

```ts
// src/io/proto/simMap.ts
export interface SimMapOptions {
  /** Angle threshold in radians; 0 keeps every point before distance sampling. */
  angleThreshold?: number;
  downsampleDistance?: number;
  steepTurnDownsampleDistance?: number;
}

export function downsampleCurve(curve: RawCurve, options?: SimMapOptions): RawCurve;
export function buildSimMap(
  enuMap: Record<string, unknown>,
  options?: SimMapOptions,
): Record<string, unknown>;
```

## 导出流程

1. `currentExportContext()` 构造导出上下文（实体、`projString`、`baseMapSource`、`header`、`includeEditorMeta`）；
2. `apolloIOBridge.exportBin(entities, projString, onProgress, { baseMapSource, variant: 'sim', header?, includeEditorMeta? })`；
3. worker `runExport` 完成合并、Header 补丁、`editor_meta` 处理与 ENU 投影（与 [Export / Base Map](./export-base-map.md) 相同）；
4. `variant !== 'base'` → `exportDerivedVariant(requestId, enuMap, 'bin', 'sim')`：
   - 进度 `Exporting sim_map` / `Downsampling lane curves`（0.75）；
   - `buildSimMap(enuMap)` 派生 sim map；
   - `encodeMapBin(simMap)` 编码并返回 `EXPORT_BIN_RESULT`；
5. `mapIO` 以固定文件名 `sim_map.bin` 下载。

`exportApolloSimBin` 输出格式固定为二进制；`exportApolloText` 等文本入口不提供 sim 变体。

## `buildSimMap` 语义

对应 Apollo `modules/map/tools/sim_map_generator.cc`：

- 对每个 lane：
  - 删除 `left_sample` / `right_sample` / `left_road_sample` / `right_road_sample`；
  - 下采样 `central_curve`、`left_boundary.curve`、`right_boundary.curve`；
- 其他 map 字段与 `header` 原样保留；
- 输入坐标为投影后的 ENU 米制坐标。

### 曲线下采样

`downsampleCurve(curve, options)`：

- 只处理第一条 segment 的 `line_segment.point`；点少于 2 或缺少 segment 时原样返回；
- 可选角度阈值（`angleThreshold`，弧度；默认 `0` 即保留全部点）按路径转角累积筛选索引；
- 距离下采样：点数 `<= 4` 时保留全部点；否则按累计距离超过阈值取点；若首尾方向夹角判定为急转（`dot <= cos(80°)`）使用 `steepTurnDownsampleDistance`，否则 `downsampleDistance`；
- 默认阈值：`downsampleDistance = 5` 米，`steepTurnDownsampleDistance = 1` 米；
- 返回新 curve，仅替换第一条 segment 的 `line_segment.point`，其余 segment 保持原对象。

`downsampleCurve` 是纯函数，可用于单元测试或独立预处理。

## 边界与注意事项

- `buildSimMap` 不修改原始 `enuMap` 对象（浅拷贝 map 与 lane/boundary/curve），无 lane 时原样返回；
- 派生发生在坐标投影之后、`base_map` 编码之前；`sim_map.bin` 使用与 `base_map.bin` 相同的投影上下文；
- `editor_meta` 的保留/删除由 `includeEditorMeta` 决定，与 base 导出共享同一开关（见 [io/header-patch](./io/header-patch.md) 与 [io/proto-editor-meta](./io/proto-editor-meta.md)）。
- Header 补丁与投影选择沿用导出上下文：空白/created 底图在投影后不伪造 projection/bounds，缓存导入图在投影变更时写回 projection 与 bounds（详见 [Export / Base Map](./export-base-map.md) 与 [io/header-patch](./io/header-patch.md)）。

## 相关页面

- [Export / Base Map](./export-base-map.md)
- [Export / Routing Map](./export-routing-map.md)
- [io/map-io](./io/map-io.md)
- [io/apollo-io-bridge](./io/apollo-io-bridge.md)
- [io/apollo-io-protocol](./io/apollo-io-protocol.md)
