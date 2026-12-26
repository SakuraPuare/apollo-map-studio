---
title: apolloMapStore — Apollo 导入元数据与 Header 编辑
description: 保存 IO 导入元数据、header 副本、bounds 与 includeEditorMeta 导出开关，提供 Header 字段/投影编辑动作，供状态栏、元数据面板与 round-trip 导出复用。
---

# `apolloMapStore` — Apollo 导入元数据与 Header 编辑

> 源码：`src/store/apolloMapStore.ts` · 不参与撤销

## 用途

`apolloMapStore` 是一个不参与撤销的 Zustand 单例，负责：

1. 保存最近一次导入/创建的 Apollo HD Map 元数据（`filename`、`projString`、实体计数、来源 `source`），供状态栏、状态提示、再次导出预填名称与导出上下文使用。
2. 暂存导入时的 WGS84 边界与 `Map.header` 副本，供 `WorkspaceLayout` 在新地图加载后调用 `map.fitBounds`，以及 `MapMetadataForm` 展示与编辑。
3. 保存用户对 `Map.header` 的编辑：文本字段（version / date / district / generation / rev_major / rev_minor / vendor）对任意地图可编辑；`projection.proj` 与 bounds 仅在新建 / 空白工作区（无 `info` 或 `source === 'created'`）可编辑，导入 / OpenDRIVE 地图由导入与投影管线独占。导出时由 `pickEditableHeaderPatch` 提取为 `header` 选项传给 worker。
4. 保存 `includeEditorMeta` 导出开关（默认 `true`），控制导出是否写入 `editor_meta`（实体来源语义与 `_userOverrides`）。

该 store 不存储 `entities` 或完整 proto 树：实体由 `mapStore` 持有，完整 proto 树留在 IO worker 内，避免主线程结构化克隆大对象。

## 公共 API

| 符号                    | 类型      | 签名/形态                                 | 摘要                                                                                                                                                                                                           |
| ----------------------- | --------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useApolloMapStore`     | hook      | `() => ApolloMapState & ApolloMapActions` | Zustand store 订阅入口                                                                                                                                                                                         |
| `ApolloMapImportInfo`   | interface | 见下                                      | 导入/创建上下文；`source` 区分 `imported` / `created` / `opendrive`                                                                                                                                            |
| `ApolloMapBounds`       | type      | `[[number, number], [number, number]]`    | WGS84 `[[minLng, minLat], [maxLng, maxLat]]`                                                                                                                                                                   |
| `ApolloMapHeader`       | type      | `Record<string, unknown>`                 | `Map.header` 的浅拷贝                                                                                                                                                                                          |
| `ApolloMapHeaderField`  | type      | 12 个 Header 编辑字段的联合               | `version` / `date` / `district` / `generation` / `rev_major` / `rev_minor` / `vendor` / `projection` / `left` / `top` / `right` / `bottom`（projection/bounds 仅在无 `info` 或 `source === 'created'` 时生效） |
| `ApolloMapHeaderValue`  | type      | `string \| number \| null`                | Header 字段编辑值；`null`/空串表示删除                                                                                                                                                                         |
| `ApolloMapHeaderBounds` | interface | `{ left; bottom; right; top }`            | 投影切换时同步写回 header 的数值边界                                                                                                                                                                           |
| `setImported`           | action    | `(info, bounds, header?) => void`         | 写入导入元数据、bounds 与 header 副本                                                                                                                                                                          |
| `updateHeaderField`     | action    | `(field, value) => void`                  | 按地图来源编辑 Header 字段：文本字段任意来源，projection/bounds 仅空白工作区与 created                                                                                                                         |
| `updateProjection`      | action    | `(projString, bounds?) => void`           | 切换 CRS 并同步 `info.projString` 与 header                                                                                                                                                                    |
| `setIncludeEditorMeta`  | action    | `(include: boolean) => void`              | 控制导出是否写入 `editor_meta`                                                                                                                                                                                 |
| `clear`                 | action    | `() => void`                              | 重置所有字段为初始值（含 `includeEditorMeta: true`）                                                                                                                                                           |
| `setError`              | action    | `(message: string \| null) => void`       | 记录最近一次 IO 错误                                                                                                                                                                                           |

### `interface ApolloMapImportInfo`

```ts
export interface ApolloMapImportInfo {
  /** imported = Apollo map file, opendrive = .xodr conversion, created = drawn map. */
  source?: 'imported' | 'created' | 'opendrive';
  /** Source filename, used as the suggested name for re-export. */
  filename: string;
  /** Per-entity counts surfaced for the status bar / toast. */
  counts: Record<string, number>;
  /** PROJ.4 string actually used to project ENU → lon/lat. */
  projString: string;
  /** Imported-at timestamp (ms epoch). */
  importedAt: number;
}
```

`source` 决定导出行为与元数据可编辑性：

- `imported`：使用 worker 缓存的导入 raw map 作为 base map（`baseMapSource: 'cached'`）。元数据表单只允许覆盖文本字段；`projection` 与 bounds 由导入/投影管线管理，`updateHeaderField` 对这两类字段的编辑直接忽略，导出补丁同样不包含它们；
- `created`：空白底图（`baseMapSource: 'blank'`），文本字段、`projection` 与 bounds 均可在元数据表单直接编辑；`updateHeaderField('projection', raw)` 同时同步 `info.projString`；导出补丁包含 projection 与有限 bounds；
- `opendrive`：空白底图（`baseMapSource: 'blank'`），但元数据表单将 projection 与 bounds 视为只读（与导入图一致；CRS 通过 `switchMapProjection` 修改）；文本字段可编辑；导出补丁可携带 `info.projString` / `updateProjection` 写入 header 的 projection 与有限 bounds。

## State

| 字段                | 类型                          | 初值   | 用途                                                   |
| ------------------- | ----------------------------- | ------ | ------------------------------------------------------ |
| `header`            | `ApolloMapHeader \| null`     | `null` | `Map.header` 的浅副本，供元数据面板展示与编辑          |
| `bounds`            | `ApolloMapBounds \| null`     | `null` | 导入期间预计算的 WGS84 包围盒，用于视口 fit            |
| `info`              | `ApolloMapImportInfo \| null` | `null` | 最近一次导入/创建元数据                                |
| `lastError`         | `string \| null`              | `null` | 最近一次 IO 失败的人类可读信息                         |
| `includeEditorMeta` | `boolean`                     | `true` | 导出是否写入 `editor_meta`；`false` 时导出会删除该字段 |

## 动作

### `setImported(info, bounds, header?)`

导入/创建路径专用。`mapIO` 在 worker 完成解码后写入实体与元数据：`mapStore.replaceImportedEntities` 负责实体，本 store 仅接收元数据、bounds 与 header 副本。清除 `lastError`。`header` 缺省为 `null`。

```ts
useApolloMapStore.getState().setImported(
  { source: 'imported', filename, counts, projString, importedAt: Date.now() },
  [
    [bbox.minLng, bbox.minLat],
    [bbox.maxLng, bbox.maxLat],
  ],
  header,
);
```

### `updateHeaderField(field, value)`

`MapMetadataForm` 的编辑回调。入口先判断几何字段是否可编辑：

```ts
const geometryEditable = state.info === null || state.info.source === 'created';
if ((field === 'projection' || BOUNDS_FIELDS[field]) && !geometryEditable) return state;
```

即**只有无 `info` 的空白工作区或 `source === 'created'` 的地图**才能通过本动作修改 `projection` 与 bounds；`imported` / `opendrive` 地图调用这两类字段时直接原样返回 state。

可编辑时按字段类型处理：

- `projection`：将值转为 trim 后字符串写入 `header.projection.proj`；空值只删除 `proj`，若 `projection` 仍有其他键则保留其余键，否则删除整个 `projection`。写入非空投影时：
  - 若存在 `info`（`created`），同步更新 `info.projString = raw`；
  - 若 `info === null`（空白工作区），只改 `header`。
  - 清空/删除 `proj` 时**不**改写 `info.projString`（保留当前 CRS 字符串，避免丢失导出投影来源）；
- 数值边界字段（`left` / `top` / `right` / `bottom`）：非有限数忽略；`null` 表示删除；有限数写入；
- 文本字段（`version` / `date` / `district` / `generation` / `rev_major` / `rev_minor` / `vendor`）：`null` 或 trim 后空串删除字段，否则写入原字符串；这些字段对所有来源均可编辑。

注意：仅修改字符串投影名不会重投影几何；需要整体切换 CRS 时使用 `switchMapProjection`（见下）。`MapMetadataForm` 对 imported / opendrive 地图根本不渲染 projection 与 bounds 输入（只读展示），store 层的 gate 保证同语义。

### `updateProjection(projString, bounds?)`

供 `application/mapProjection.ts` 的 `applyMapProjection` 在整体切换 CRS 后调用（来源不限，imported / created / opendrive 均允许）：

- 仅当 `info` 存在时生效；
- 写入 `header.projection.proj = projString`；
- 若传入 `bounds`，同步写 `header.left` / `bottom` / `right` / `top`；
- 更新 `info.projString`，供后续导出使用新 CRS。

### `setIncludeEditorMeta(include)`

设置导出是否保留 `editor_meta`。`MapMetadataForm` 的复选框 `metadata-include-editor-meta` 直接绑定该动作；`mapIO.currentExportContext` 读取该值并在为 `false` 时向 worker 传递 `includeEditorMeta: false`，worker 删除 `merged.editor_meta` 且不再写实体来源。

### `clear()` / `setError(message)`

- `clear()`：`File → New Map` / 切换文件时调用，清空 `header` / `bounds` / `info` / `lastError` 并恢复 `includeEditorMeta: true`。不触发 `mapStore.clear`，由调用方编排。
- `setError(message)`：把 IO 失败摘要写入 `lastError`；状态栏在下次导入成功或 `clear()` 前持续展示。

## 与导出/投影的协作

- `src/application/mapIO.ts` 是 `setImported` / `setError` 的主要写入方；`currentExportContext` 读取 `header`、`info`、`includeEditorMeta`：
  - `source === 'imported'` 时使用 `info.projString`、`baseMapSource: 'cached'` 与 `pickEditableHeaderPatch(header, { includeProjectionAndBounds: false })`；
  - `created` / `opendrive`（`!imported`）时从 `header.projection.proj` 读取声明投影（`readHeaderProjString`），存在则用之并更新返回的 `info.projString`，否则用 `info.projString`；`baseMapSource: 'blank'`，header 补丁包含 projection 与有限 bounds；
  - 无 `info` 时从 header 读声明投影；没有则弹投影选择器（仅用于转换坐标，不写回 Header）；成功导出 base 后 `rememberCreatedExport` 只保留现有 header，不捏造 header / projection / bounds。
- `src/application/mapProjection.ts` 的 `switchMapProjection` / `applyMapProjection` 负责跨 CRS 切换：更新 scenario 坐标、OpenDRIVE resolver、bounds 与 `apolloMapStore` 的 `info.projString` / `header`。
- `src/io/proto/headerPatch.ts` 的 `pickEditableHeaderPatch` / `applyHeaderPatch` / `applyBlankHeaderPatch` 共享同一 `editableHeaderFields` + `writeHeaderField` 字段表：文本字段始终可写入；投影与有限 bounds 只在补丁携带时写入（imported 补丁由 mapIO 排除）。详见 [io/header-patch](../io/header-patch.md)。
- `src/io/apolloIO.worker.ts` 在导出时：空白底图（`shouldCacheBlankMap`）调用 `applyBlankHeaderPatch` 精确写入作者设置的字段，不捏造 projection 或重算 bounds；缓存底图调用 `applyHeaderPatch` 并保留无投影导入图的 headerless 语义；若缓存导入图投影变更则写投影 + bounds。`includeEditorMeta === false` 时删除 `editor_meta`。

## 调用方

- `src/application/mapIO.ts` — 导入/导出上下文与 `setImported` / `setError`
- `src/application/mapProjection.ts` — `updateProjection`
- `src/components/layout/StatusBar.tsx` — 读取 `info.filename`、`lastError`、`info.counts`
- `src/components/layout/WorkspaceLayout.tsx` — 读取 `bounds` 触发 `map.fitBounds`
- `src/components/layout/panels/MapMetadataForm.tsx` — 读取/编辑 `header`、`info`、`includeEditorMeta`
- `src/components/menu/FileMenu.tsx` — 读取 `info.filename` / `projString` 复用为导出参数

## 参见

- [mapStore](./map-store.md) — 实体级别的 zundo store
- [MapOutline](../components/map-outline.md) — 内嵌 `MapMetadataForm` 的展示与编辑入口
- [projDialogStore](./proj-dialog-store.md) — 投影选择弹窗 store
- [taskProgressStore](./task-progress-store.md) — 导入/导出进度展示
- [io/map-io](../io/map-io.md) — 导入导出控制器
- [io/header-patch](../io/header-patch.md) — Header 编辑补丁与空白图导出语义
