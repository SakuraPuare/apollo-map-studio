---
title: Import / Apollo Base Map
description: src/application/mapIO.ts pickAndImportApollo / importFile — Apollo .bin / .pb.txt 与 OpenDRIVE .xodr 全流程导入
---

# Import / Apollo Base Map

编辑器不提供独立的 `parseBaseMap()` 函数。导入入口是 `src/application/mapIO.ts`（`src/io/mapIO.ts` 兼容重导出）的 `pickAndImportApollo` 与 `importFile`，通过 `apolloIOBridge` 将 protobuf 解码、投影、entity 桥接与 editor_meta 还原派发到 `apolloIO.worker`。

## 公开符号

```ts
// src/application/mapIO.ts
export function pickAndImportApollo(): Promise<ApolloMapImportInfo | null>;
export function importFile(file: File): Promise<ApolloMapImportInfo | null>;
export function isSupportedImportFileName(fileName: string): boolean;
```

返回 `null` 表示用户取消文件对话框、投影选择被取消，或导入失败；失败原因写入 `apolloMapStore.lastError`。

## 支持的文件与路由

- `.bin`、`.txt`、`.pb.txt`：Apollo Map protobuf（二进制或文本）；
- `.xodr`：OpenDRIVE，经 `src/io/opendriveImport/client.ts` 解析转换为 Apollo 实体，不经过 `apolloIO.worker`；
- `importFile(file)` 先检查后缀（`isSupportedImportFileName`），再按扩展名路由；`pickAndImportApollo` 仅负责打开 `pickFile` 选择器并调用 `importFile`。

## Apollo 文件完整流程

```mermaid
sequenceDiagram
  participant UI as MenuBar / Command Palette / Drop
  participant mapIO as src/application/mapIO.ts
  participant fileIO as src/io/fileIO.ts
  participant Bridge as apolloIOBridge
  participant Worker as apolloIO.worker
  participant Adapter as proto/adapter.ts
  participant EntityBridge as proto/entityBridge
  participant Store as mapStore + apolloMapStore

  UI->>mapIO: pickAndImportApollo()
  mapIO->>fileIO: pickFile('.bin,.txt,.pb.txt,.xodr,...')
  fileIO-->>mapIO: File | null
  alt cancelled
    mapIO-->>UI: null
  else Apollo file
    mapIO->>mapIO: beginTask('apollo-import', blocksEditing: true)
    mapIO->>fileIO: readFileAsBytes(file)
    fileIO-->>mapIO: Uint8Array
    alt .pb.txt or .txt
      mapIO->>Bridge: importText(filename, bytes, onProgress)
    else .bin
      mapIO->>Bridge: importBin(filename, bytes, onProgress)
    end
    Bridge->>Worker: IMPORT_BIN / IMPORT_TEXT (bytes transferred)
    Worker->>Worker: decodeMapBin / decodeMapText
    Worker->>Worker: readHeaderProjString + resolveImportProjection
    alt header missing projection
      Worker->>Bridge: NEEDS_PROJECTION { suggestion }
      Bridge->>UI: projectionPrompt(suggestion)
      UI-->>Bridge: chosen PROJ string or null
      Bridge->>Worker: RESOLVE_PROJECTION (or fallback suggestion)
    end
    Worker->>Adapter: apolloMapToLonLat(decodedEnu, projString)
    Worker->>EntityBridge: apolloMapToEntities(lonLatMap)
    Worker->>Worker: hydrateEntitySourcesFromEditorMeta(...)
    Worker->>Worker: computeApolloMapBounds
    Worker-->>Bridge: IMPORT_ENTITIES_CHUNK × N (2000/chunk)
    Worker-->>Bridge: IMPORT_RESULT { info, header, bounds, stats }
    Bridge->>Worker: ACK_IMPORT
    Bridge-->>mapIO: ApolloImportWorkerResult
    mapIO->>Store: useApolloMapStore.setImported(info, bounds, header)
    mapIO->>Store: useMapStore.replaceImportedEntities(entities)
    mapIO->>Store: useOpenDriveStore.clear()
    mapIO->>mapIO: endTask('apollo-import')
    mapIO-->>UI: ApolloMapImportInfo
  end
```

要点：

- **无全量 topology/overlap 重算**：导入 worker 直接由 `apolloMapToEntities` 产出实体，`ApolloImportStats.topologyMs` / `overlapMs` 为 `0`；`replaceImportedEntities` 为 lane 打上 `LANE_TOPOLOGY_OVERRIDE_PATH` 钉位，保留导入文件中的 authored topology；
- **缓存建立**：bridge 收到 `IMPORT_RESULT` 后立即向 worker 发送 `ACK_IMPORT`，worker 将解码后的 lon/lat raw map 缓存为 `cached` 底图，供后续导出使用；未 ACK 或 `CLEAR` 后缓存失效；
- **实体流式回传**：worker 每 2000 条实体发送一个 `IMPORT_ENTITIES_CHUNK`，bridge 累积并上报接收进度（0.9 → 0.95），最终 `IMPORT_RESULT` 返回元数据；
- **`editor_meta` 还原**：`hydrateEntitySourcesFromEditorMeta` 把 `editor_meta.entity.<type>:<id>` 中的 `geometrySource` / `userOverrides` 还原到实体（见 [io/proto-editor-meta](./io/proto-editor-meta.md)）。

## OpenDRIVE `.xodr`

`importFile` 对 `.xodr` 调用 `importOpenDriveFile`：

1. 读取文本并调用 `openDriveImport.importXml(text)`；
2. 若缺少 `header.geoReference` 或诊断包含 `invalid-projection` / `projection-missing`，弹出投影选择器并带投影重新解析；取消返回 `null`；
3. `mapStore.replaceImportedEntities([])` 后 `batchImport(result.entities)`，并清空 zundo 历史；
4. 写入 `useOpenDriveStore`（文档、resolver、文件名、投影、诊断）与 `useScenarioStore.setProjString`；
5. `apolloMapStore.setImported({ source: 'opendrive', ... }, bounds, { projection: { proj } })`。

## `ApolloImportStats`

worker 上报的子阶段耗时：

| 字段         | 含义                                                       |
| ------------ | ---------------------------------------------------------- |
| `decodeMs`   | protobuf decode 时间                                       |
| `projectMs`  | ENU → WGS84 投影时间                                       |
| `bridgeMs`   | `apolloMapToEntities` + editor_meta 还原 + bounds 计算时间 |
| `topologyMs` | 导入阶段不运行拓扑重算，固定为 `0`                         |
| `overlapMs`  | 导入阶段不运行 Overlap 重算，固定为 `0`                    |
| `totalMs`    | `runImport` 总时间                                         |

## 投影选择

`Header.projection.proj` 缺失时，worker 主动发送 `NEEDS_PROJECTION`，携带 `ApolloProjectionSuggestion`：

- worker 根据采样坐标量级推断默认投影：小坐标为 local ENU，UTM 量级为 UTM 50N（`reason: 'utm-default'`）；
- bridge 调用注入的 `projectionPrompt(suggestion)`；应用层默认实现打开 [ProjPickerDialog](./components/proj-picker-dialog.md)（`purpose: 'import'`）并预选建议值；
- 用户选择 → `RESOLVE_PROJECTION { projString }`；
- 用户取消（返回 `null`）→ bridge 使用 `suggestion?.projString ?? UTM_PRESETS.beijing` 作为 fallback 继续导入；
- bridge 对投影提示串行排队，避免多个导入并发弹出多个对话框。

带投影的 header 若为 `tmerc` 但原点与坐标量级不符（如模板声明的 Sunnyvale tmerc 配 UTM 坐标），`resolveImportProjection` 会回退到匹配的 UTM zone。

## 异常处理

- 文件选择取消 / 投影取消 → 返回 `null`（文件对话框取消不弹错误；OpenDRIVE 投影取消直接返回）；
- 不支持的后缀 → `setError(t('editor.mapIO.error.unsupportedFile', { filename }))` 并返回 `null`；
- decode 失败 / verify 失败 / 投影失败 → worker 发 `ERROR`，bridge reject，`mapIO` catch → `setError(t('editor.mapIO.error.importFailed', { message }))`；
- 超时 → bridge 内部 `DEFAULT_TIMEOUT_MS = 10 * 60_000`（10 分钟），超过则 reject；
- worker `onerror` → bridge 释放 worker 并 reject 所有 pending 请求。

## 相关页面

- [io/map-io](./io/map-io.md) — 导入/导出控制器与事务边界
- [io/apollo-io-bridge](./io/apollo-io-bridge.md)
- [io/apollo-io-protocol](./io/apollo-io-protocol.md)
- [io/proto-editor-meta](./io/proto-editor-meta.md)
- [ProjPickerDialog](./components/proj-picker-dialog.md)
- [apolloMapStore](./store/apollo-map-store.md)
