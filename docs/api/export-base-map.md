---
title: Export / Base Map
description: src/application/mapIO.ts + apolloIOBridge — exportApolloBin / exportApolloText 走 worker 的 base_map 导出流水线，含 headerPatch、includeEditorMeta 与投影写回
---

# Export / Base Map

编辑器不提供独立的 `buildBaseMap()` 函数。`base_map` 导出入口是 `src/application/mapIO.ts`（`src/io/mapIO.ts` 兼容重导出）的 `exportApolloBin` / `exportApolloText`，通过 `apolloIOBridge` 将实体分块发送到 `apolloIO.worker.ts`，在 worker 内完成实体合并、Header 补丁、`editor_meta` 写入、坐标投影与 protobuf 编码。

## 公开符号

```ts
// src/application/mapIO.ts（src/io/mapIO.ts 重导出）
export function exportApolloBin(): Promise<void>;
export function exportApolloText(): Promise<void>;

// 派生变体（详见对应页面）
export function exportApolloSimBin(): Promise<void>;
export function exportApolloRoutingBin(): Promise<void>;
export function exportApolloRoutingText(): Promise<void>;
```

`apolloIOBridge` 侧签名：

```ts
exportBin(
  entities: MapEntity[],
  projString: string,
  onProgress?: (progress: ApolloIOProgress) => void,
  options?: ApolloExportOptions,
): Promise<Uint8Array>;

exportText(
  entities: MapEntity[],
  projString: string,
  onProgress?: (progress: ApolloIOProgress) => void,
  options?: ApolloExportOptions,
): Promise<Uint8Array>;

export interface ApolloExportOptions {
  baseMapSource?: 'cached' | 'blank';
  variant?: 'base' | 'sim' | 'routing';
  header?: ApolloMapHeader | null;
  includeEditorMeta?: boolean;
}
```

导出上下文由 `currentExportContext()` 从 `useMapStore` / `useApolloMapStore` 构造（实体、`projString`、`baseMapSource`、`header`、`includeEditorMeta`）。若既无导入上下文也没有可导出的 Apollo 图元，写入 `editor.mapIO.error.nothingToExport` 错误并返回，不弹出保存对话框。

## 流程

```mermaid
sequenceDiagram
  participant UI as MenuBar / Command Palette
  participant mapIO as src/application/mapIO.ts
  participant Bridge as apolloIOBridge
  participant Worker as apolloIO.worker
  participant Adapter as proto/adapter.ts
  participant Codec as proto/binCodec.ts
  participant File as Browser download

  UI->>mapIO: exportApolloBin()
  mapIO->>mapIO: currentExportContext()
  mapIO->>mapIO: beginTask('apollo-export')
  mapIO->>Bridge: exportBin(entities, projString, onProgress, options)
  Bridge->>Worker: BEGIN_EXPORT { format, baseMapSource, variant, projString, header, includeEditorMeta, total }
  Bridge->>Worker: EXPORT_ENTITIES_CHUNK × N (2000/chunk)
  Bridge->>Worker: FINISH_EXPORT
  Worker->>Worker: resolveBaseMap + entitiesToApolloMap(baseMap, entities)
  Worker->>Worker: applyBlankHeaderPatch (blank) or applyHeaderPatch (cached)
  Worker->>Worker: delete editor_meta or writeEntitySourcesToEditorMeta
  Worker->>Adapter: apolloMapFromLonLat(merged, projString)
  Worker->>Worker: writeExportedProjectionHeader + bounds (cached map, when projection changed)
  Worker->>Codec: encodeMapBin(enuMap)
  Codec-->>Worker: Uint8Array
  Worker-->>Bridge: EXPORT_BIN_RESULT (transferable)
  Bridge-->>mapIO: Uint8Array
  mapIO->>File: downloadBlob(blob, suggestedFilename)
  mapIO->>mapIO: endTask('apollo-export')
```

### Worker 端 `runExport` 要点

1. **底图选择**：`resolveBaseMap(baseMapSource, projString)` 返回 `{ baseMap, shouldCacheBlankMap }`。`baseMapSource === 'cached'` 要求 worker 已缓存导入的 lon/lat raw map（由导入完成后的 `ACK_IMPORT` 建立），否则报 `No imported Apollo map is cached in the IO worker.`。`blank` 使用空白 Apollo Map（`shouldCacheBlankMap === true`）。
2. **实体合并**：`entitiesToApolloMap(baseMap, entities)` 将可编辑实体写回 Apollo Map。
3. **Header 补丁**（共享 [io/header-patch](./io/header-patch.md) 的字段表）：
   - 空白底图（`shouldCacheBlankMap`）：`applyBlankHeaderPatch(merged, header)` 精确替换 Header，只写入元数据表单显式设置的字段，不捏造 projection 或 bounds；
   - 缓存底图（导入图）：`applyHeaderPatch(merged, header)`；mapIO 传入的补丁只含文本字段（`includeProjectionAndBounds: false`），projection 与 bounds 由投影管线维护。
   - created / OpenDRIVE 地图走空白底图：其补丁可携带声明 `projection` 与有限 bounds；
4. **`editor_meta`**：`includeEditorMeta === false` 时删除 `merged.editor_meta` 且不写实体来源；否则 `writeEntitySourcesToEditorMeta(merged, entities)` 写入实体来源语义与 `_userOverrides`。
5. **投影**：`apolloMapFromLonLat(merged, projString)` 转回目标 CRS 的 ENU 坐标。
6. **Header 投影写回**：
   - 空白底图：Header 已在 `merged` 上精确写入；投影后不再修改 Header，不写入 `projection.proj`，也不重算 bounds（`projectionChanged` 仅在 `!shouldCacheBlankMap` 时计算）。若作者未在表单中声明 projection（例如仅在导出时经选择器选投影用于坐标转换），导出的 Header 保持无 projection；
   - 缓存导入图：若源 Header 无投影、以 local-ENU 默认投影导入且导出投影未变化，则保持 headerless（不注入 projection/bounds）；否则在 `projectionChanged` 时写入 `projection.proj` 并重算 bounds；未变化时保持导入的 Header 与未知扩展字段；
   - `variant !== 'base'` 时转交 `exportDerivedVariant`（sim / routing），见 [Export / Sim Map](./export-sim-map.md) 与 [Export / Routing Map](./export-routing-map.md)。
7. **编码**：`encodeMapBin(enuMap)` 或 `encodeMapText(enuMap)`，结果通过 `EXPORT_BIN_RESULT` / `EXPORT_TEXT_RESULT` 以 transferable 返回。

Header 补丁的精确字段与空白图语义见 [io/header-patch](./io/header-patch.md)；`editor_meta` 结构见 [io/proto-editor-meta](./io/proto-editor-meta.md)。base 变体导出成功后，`mapIO` 对空白底图上下文（`isCreatedMap`，即无 info / `created` / `opendrive`）执行 `rememberCreatedExport`：把 `info` 与**现有 header**（可能为 `null`）写回 `apolloMapStore.setImported`，不会为无 Header 的导出补造 projection/bounds；后续导出沿用声明 header 投影与有限 bounds。

## 返回的文件名

`base` 变体：`suggestedFilename(originalName, ext)` 形如 `<base>-YYYYMMDDHHmmss.<ext>`，保留原 base name（去掉 `.bin / .txt / .pb.txt`），便于导入再导出时区分版本。`sim` / `routing` 变体使用固定文件名（见对应页面）。

## 进度通知

`apolloIOBridge` 在分块发送实体时（每 2000 条一批）触发 `onProgress`：

```ts
{
  label: 'Exporting Apollo map',
  detail: 'Sending entities 4,000 / 12,345',
  progress: 0.05, // 0..1
}
```

worker 阶段继续上报合并/投影/编码进度；`mapIO` 把 `ApolloIOProgress` 写入 `useTaskProgressStore.updateTask`。`useTaskProgressStore` 在 `visibleAfterMs` 之后才显示任务 badge，避免快速操作闪烁。

## 异常路径

- 导出前 worker 校验失败 → `ERROR` 消息 → `mapIO` catch → `setError(t('editor.mapIO.error.exportFailed', { message }))` 并 `console.error`；
- 导入图导出时 worker 缓存为空 → `No imported Apollo map is cached in the IO worker.`；
- `FINISH_EXPORT` 收到的实体数量与 `total` 不一致 → `Apollo export received X entities; expected Y.`；
- 请求被取消（`CANCEL_EXPORT` / `CLEAR`）→ worker 抛出取消错误，bridge reject，调用方结束任务；
- 浏览器拒绝下载由 `downloadBlob` 的 `<a>` 触发，通常不会失败。

## 相关页面

- [io/map-io](./io/map-io.md) — 导出上下文与事务边界
- [io/header-patch](./io/header-patch.md)
- [io/proto-editor-meta](./io/proto-editor-meta.md)
- [io/apollo-io-bridge](./io/apollo-io-bridge.md)
- [io/apollo-io-protocol](./io/apollo-io-protocol.md)
- [Export / Sim Map](./export-sim-map.md)
- [Export / Routing Map](./export-routing-map.md)
- [apolloMapStore](./store/apollo-map-store.md)
