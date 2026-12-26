---
title: io / map-io
description: src/io/mapIO.ts 与 src/application/mapIO.ts — Apollo / OpenDRIVE 导入导出控制器（createMapIO / importFile / exportApollo*）
---

# io / map-io

> 源码：
>
> - `src/application/mapIO.ts`（控制器实现：store、弹窗、任务进度编排）
> - `src/io/mapIO.ts`（兼容门面，重导出同一组符号）

`src/io/mapIO.ts` 是兼容门面：它从 `@/application/mapIO` 重导出全部公开符号，使 `io/` 层不直接依赖 store/UI。实际编排位于 `src/application/mapIO.ts`，负责把文件选择/下载、`taskProgressStore`、`apolloIOBridge` worker 调用、`useMapStore` / `useApolloMapStore` / `useOpenDriveStore` / `useScenarioStore` 的状态同步组合成导入导出控制器。

## 公开符号

```ts
// src/io/mapIO.ts（与 src/application/mapIO.ts 相同）
export function createMapIO(deps?: MapIODeps): MapIO;

export function pickAndImportApollo(): Promise<ApolloMapImportInfo | null>;
export function importFile(file: File): Promise<ApolloMapImportInfo | null>;
export function isSupportedImportFileName(fileName: string): boolean;

export function exportApolloBin(): Promise<void>;
export function exportApolloText(): Promise<void>;
export function exportApolloRoutingText(): Promise<void>;
export function exportApolloSimBin(): Promise<void>;
export function exportApolloRoutingBin(): Promise<void>;

export interface MapIODeps {
  bridge?: ApolloIOBridgeLike;
  openDriveImport?: OpenDriveImportPort;
}

export interface MapIO {
  pickAndImportApollo(): Promise<ApolloMapImportInfo | null>;
  importFile(file: File): Promise<ApolloMapImportInfo | null>;
  exportApolloBin(): Promise<void>;
  exportApolloText(): Promise<void>;
  exportApolloRoutingText(): Promise<void>;
  exportApolloSimBin(): Promise<void>;
  exportApolloRoutingBin(): Promise<void>;
}
export type { OpenDriveImportPort };
```

`createMapIO(deps?)` 绑定注入的 bridge / OpenDRIVE 导入端口（默认使用模块单例 `apolloIOBridge` 与 `openDriveImportClient`）；模块级导出是 `createMapIO()` 的默认实例方法。测试通过注入 fake bridge 验证而不修改模块状态。

## 模块初始化：投影选择端口

`application/mapIO.ts` 在模块加载时调用：

```ts
setDefaultProjectionPrompt((suggestion) =>
  useProjDialogStore.getState().request({
    purpose: 'import',
    initialValue: suggestion?.projString ?? null,
    suggestionReason: suggestion?.reason ?? null,
  }),
);
```

`apolloIOBridge` 保持纯 IO 端口，只接收 worker 给出的 `ApolloProjectionSuggestion`（local ENU 或 UTM 默认）；`application` 层把它接到 [ProjPickerDialog](../components/proj-picker-dialog.md) 的 store。

## 导入

### 支持的文件

`IMPORT_FILE_ACCEPT` 与 `IMPORT_FILE_PATTERN`：

- 接受 `.bin`、`.txt`、`.pb.txt`、`.xodr`（以及对应 MIME）；
- `isSupportedImportFileName(fileName)` 按 `/\.(?:bin|pb\.txt|txt|xodr)$/i` 判断；
- `importFile(file)` 先校验后缀，再按 `.xodr` 路由到 OpenDRIVE 导入，否则走 Apollo worker 导入。

### `pickAndImportApollo()`

```ts
const file = await pickFile(IMPORT_FILE_ACCEPT);
if (!file) return null;
return importFileWith(bridge, openDriveImport, file);
```

`pickFile` 来自 `src/io/fileIO.ts`。菜单、命令面板与拖放共享 `importFile` 同一管线。

### Apollo `.bin` / `.pb.txt` / `.txt`

`importApolloFileWith` 流程：

1. `beginTask(TASK_IMPORT, label, file.name, true)`（`blocksEditing: true`，导入期间禁止编辑）；
2. 读取文件字节；`.pb.txt` / `.txt` 调用 `bridge.importText`，其余调用 `bridge.importBin`；
3. worker 完成解码、投影、实体桥接后返回 `ApolloImportWorkerResult`；
4. 构造 `info = { ...result.info, source: 'imported' }`；
5. 先 `useApolloMapStore.getState().setImported(info, result.bounds, result.header)`，再 `useMapStore.getState().replaceImportedEntities(result.entities)`，最后 `useOpenDriveStore.getState().clear()`；导入图后续导出使用 `info.projString` 与仅文本的 Header 补丁；
6. 失败时 `setError(t('editor.mapIO.error.importFailed', { message }))` 并返回 `null`；
7. `finally` 中 `endTask(TASK_IMPORT)`。

### OpenDRIVE `.xodr`

`importOpenDriveFile`：

1. 读取文本并调用 `openDriveImport.importXml(text)`；
2. 若结果缺少 `header.geoReference` 或存在 `invalid-projection` / `projection-missing` 诊断，则通过 `useProjDialogStore.getState().request()` 让用户选择投影并重新解析；用户取消返回 `null`；
3. `mapStore.replaceImportedEntities([])` 清空旧地图，`mapStore.batchImport(result.entities)` 写入转换结果，并清空 zundo 历史；
4. 写入 `useOpenDriveStore`（文档、resolver、文件名、投影、诊断）与 `useScenarioStore.setProjString`；
5. 构造 `info = { source: 'opendrive', filename, counts, projString, importedAt }`，调用 `setImported(info, result.bounds ?? null, { projection: { proj: result.projString } })`；
6. 失败路径与 Apollo 导入一致。

## 导出

### 导出上下文 `currentExportContext()`

从 `useApolloMapStore` 读取 `info`、`header`、`includeEditorMeta`，从 `useMapStore` 读取实体并过滤 `isApolloMapEntity`（仅 Apollo 图元，不含绘图原语）。`declaredProjection = readHeaderProjString({ header: header ?? undefined })?.trim() || null` 表示作者在元数据表单中声明的 header projection。

- **已有 `info`**：
  - `source === 'imported'`（导入图）：
    - `baseMapSource: 'cached'`，坐标转换投影固定使用 `info.projString`；
    - `header` 使用 `pickEditableHeaderPatch(header, { includeProjectionAndBounds: false })`（只含文本字段，projection/bounds 由投影管线维护）。
  - 其他来源（`opendrive` / `created`，`!imported`）：
    - `baseMapSource: 'blank'`；若 `declaredProjection` 存在则坐标投影使用该值并令返回上下文的 `info.projString = projString`，否则沿用 `info.projString`；
    - `header` 使用 `pickEditableHeaderPatch(header)`（包含声明 projection 与有限 bounds）；
    - `isCreatedMap: true`。
  - 所有来源均透传 `includeEditorMeta`（仅 `false` 时写入选项）。
- **无 `info`**：
  - 若没有可导出的 Apollo 图元，写入 `editor.mapIO.error.nothingToExport` 错误并返回 `null`；
  - 若元数据表单已声明 `header.projection.proj`（`declaredProjection`），直接使用该投影；否则通过 `suggestProjectionForExport` 给出建议并弹出 `useProjDialogStore.request(...)`；用户取消返回 `null`；
  - 构造 `source: 'created'` 的 `info`（`filename: 'apollo-map'`）与空白底图上下文，`header: pickEditableHeaderPatch(header)`（若作者已填 header 字段则包含 projection/有限 bounds；仅由选择器提供投影时 header 仍可无 projection）。

导出选项由 `exportOptionsFor(ctx, variant)` 组装：

```ts
{
  baseMapSource: ctx.baseMapSource,
  variant?: 'sim' | 'routing', // 仅派生变体
  header?: ctx.header,        // pickEditableHeaderPatch 的结果
  includeEditorMeta?: false,  // 仅当 store 中为 false 时传递
}
```

### 导出函数

| 函数                        | 变体      | 输出文件名                  | 说明                                                                     |
| --------------------------- | --------- | --------------------------- | ------------------------------------------------------------------------ |
| `exportApolloBin()`         | `base`    | `<base>-YYYYMMDDHHmmss.bin` | Apollo 二进制 protobuf                                                   |
| `exportApolloText()`        | `base`    | `<base>-YYYYMMDDHHmmss.txt` | Apollo text protobuf                                                     |
| `exportApolloSimBin()`      | `sim`     | `sim_map.bin`               | sim_map 下采样派生（[Export / Sim Map](../export-sim-map.md)）           |
| `exportApolloRoutingBin()`  | `routing` | `routing_map.bin`           | routing 拓扑图二进制（[Export / Routing Map](../export-routing-map.md)） |
| `exportApolloRoutingText()` | `routing` | `routing_map.txt`           | routing 拓扑图文本                                                       |

所有导出共享：

1. `currentExportContext()` 为空则直接返回；
2. `beginTask(TASK_EXPORT, label, filename, true)`；
3. 调用 `bridge.exportBin` / `bridge.exportText`，传入实体、`info.projString`、进度回调与 `exportOptionsFor`；
4. 用 `bytesToBlob` 包装返回的 `Uint8Array`（`Blob` 同步拷贝视图字节，不额外复制大 buffer），再 `downloadBlob`；
5. `base` 变体导出使用空白底图的上下文（`isCreatedMap`，即 `!imported`：无 info / `created` / `opendrive`）成功后调用 `rememberCreatedExport(ctx.info)`：只把 `info`（可能带同步后的 `projString`）与**现有 header**（`useApolloMapStore.getState().header`，可能为 `null`）写回 `apolloMapStore.setImported`，不构造或补写空白 map 的 header/projection/bounds；后续导出继续保留作者的 header 字段与 `source`；
6. 失败时写入 `editor.mapIO.error.exportFailed`，`finally` 结束任务。

进度通过 `reportProgress(taskId, progress)` 映射 `ApolloIOProgress` 到 `taskProgressStore.updateTask`（label / detail / progress / stage / processed / total / unit）。

## 文件名规范

`suggestedFilename(originalName, ext)`：

```ts
const base = originalName.replace(/\.(pb\.txt|bin|txt)$/i, '') || 'apollo-map';
const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
return `${base}-${stamp}.${ext}`;
```

时间戳为 14 位 `YYYYMMDDHHmmss`（UTC）。派生变体固定输出 `sim_map.bin` / `routing_map.bin` / `routing_map.txt`。

## 相关页面

- [Import / Apollo Base Map](../import-parse-base-map.md)
- [Export / Base Map](../export-base-map.md)
- [Export / Sim Map](../export-sim-map.md)
- [Export / Routing Map](../export-routing-map.md)
- [io/header-patch](./header-patch.md)
- [io/apollo-io-bridge](./apollo-io-bridge.md)
- [io/apollo-io-protocol](./apollo-io-protocol.md)
- [apolloMapStore](../store/apollo-map-store.md)
- [ProjPickerDialog](../components/proj-picker-dialog.md)
- [projDialogStore](../store/proj-dialog-store.md)
