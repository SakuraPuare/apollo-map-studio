---
title: io / header-patch
description: src/io/proto/headerPatch.ts — 统一可编辑字段表（editableHeaderFields/writeHeaderField）、Header 补丁提取、导入/缓存图合并与空白图精确写入语义
---

# io / header-patch

> 源码：`src/io/proto/headerPatch.ts`

`headerPatch.ts` 把 `apolloMapStore.header` 中的用户编辑转换为 Apollo `Map.header` 的导出补丁，并区分**缓存底图（导入图）**与**空白底图（blank map）**两种 Header 语义。pick 与 apply 共用同一份字段表与写入函数，避免“允许提取的字段”与“实际可写字段”漂移。

## 公开符号

```ts
export function pickEditableHeaderPatch(
  header: Record<string, unknown> | null | undefined,
  options?: { includeProjectionAndBounds?: boolean },
): Record<string, unknown> | null;

export function applyHeaderPatch(
  map: Record<string, unknown>,
  patch: Record<string, unknown> | null | undefined,
): void;

export function applyBlankHeaderPatch(
  map: Record<string, unknown>,
  patch: Record<string, unknown> | null | undefined,
): void;
```

内部共享逻辑（不导出）：

```ts
const TEXT_FIELDS = [
  'version',
  'date',
  'district',
  'generation',
  'rev_major',
  'rev_minor',
  'vendor',
] as const;

const BOUNDS_FIELDS = ['left', 'top', 'right', 'bottom'] as const;

type EditableHeaderField =
  (typeof TEXT_FIELDS)[number] | 'projection' | (typeof BOUNDS_FIELDS)[number];

function editableHeaderFields(
  source: Record<string, unknown> | null | undefined,
  options?: { includeProjectionAndBounds?: boolean },
): Array<[EditableHeaderField, unknown]>;

function writeHeaderField(
  header: Record<string, unknown>,
  field: EditableHeaderField,
  value: unknown,
): void;
```

`editableHeaderFields` 是唯一的字段筛选入口：文本字段在 `source[field] !== undefined` 时保留；当 `includeProjectionAndBounds !== false` 时追加普通对象形态的 `projection` 与有限数值 bounds。`writeHeaderField` 是唯一的字段写入入口：

- `projection`：值为普通对象时浅拷贝写入 `header.projection`（非对象忽略）；
- `left` / `top` / `right` / `bottom`：仅有限数字写入（其他值忽略）；
- 文本字段：`undefined` 跳过；`null` 或 `''` 删除该字段；`Uint8Array` 原样写入；其他值按 UTF-8 编码为 `Uint8Array` 写入（匹配 proto bytes 字段）；
- 不触碰 Header 上的未知扩展字段。

## `pickEditableHeaderPatch(header, options?)`

从 store 的 `header` 副本提取允许导出的字段，返回补丁对象或 `null`：

- 文本字段：所有 `!== undefined` 的值保留（`null` 也会保留，供 apply 删除字段）；
- 当 `includeProjectionAndBounds !== false`（默认 `true`）时：`projection`（普通对象）浅拷贝；`left` / `top` / `right` / `bottom` 中的有限数值；
- 没有任何可提取字段时返回 `null`。

`application/mapIO.ts` 调用约定：

- **导入图**（`info.source === 'imported'`）：`pickEditableHeaderPatch(header, { includeProjectionAndBounds: false })`。导入图的 `projection` 与 bounds 由导入/投影管线管理，不通过元数据表单或 Header 补丁覆盖；
- **created / OpenDRIVE / 空白工作区**：`pickEditableHeaderPatch(header)`，包含作者显式设置的 `projection` 与有限 bounds（OpenDRIVE 的 header projection 来自导入/投影切换；created 与空白工作区可在元数据表单直接编辑）。

## `applyHeaderPatch(map, patch)`

把补丁写入 `map.header`：

- 用 `editableHeaderFields(patch)` 提取补丁字段；没有可写字段时直接返回（不会仅因 map 缺少 header 就创建空对象；有可写字段且 map 无 header 时创建 `{}` 再写入）；
- 文本字段经 `writeHeaderField` 编码/删除；
- `projection` 若为普通对象则浅拷贝写入；`left` / `top` / `right` / `bottom` 的有限数值写入；
- **缓存导入图**的补丁由 `mapIO` 排除 projection/bounds，因此 apply 只更新文本字段，投影/边界仍由投影管线维护；**空白/cached 之外**的补丁若携带 projection/bounds（created / OpenDRIVE 导出），apply 会按同一字段表写入它们。

## `applyBlankHeaderPatch(map, patch)`

用于空白底图导出，语义是**精确替换**：

1. 构造新的 `header` 对象；
2. 用 `editableHeaderFields(patch)` + `writeHeaderField` 写入且仅写入补丁携带的字段（文本、projection 对象、有限 bounds）；
3. 若结果 `header` 有键则赋给 `map.header`，否则 `delete map.header`。

因此空白底图导出只包含作者在元数据表单中显式设置的字段：不会伪造 `projection`，不会重算 bounds，也不会残留旧 header 字段；空 patch / `null` 会移除整个 header。

## 导出流水线中的使用

`src/io/apolloIO.worker.ts` 的 `runExport` 在合并实体后：

```ts
const { baseMap, shouldCacheBlankMap } = resolveBaseMap(baseMapSource, projString);
const merged = entitiesToApolloMap(baseMap, entities);

if (shouldCacheBlankMap) {
  applyBlankHeaderPatch(merged, header);
} else {
  applyHeaderPatch(merged, header);
}

if (includeEditorMeta === false) {
  delete merged.editor_meta;
} else {
  writeEntitySourcesToEditorMeta(merged, entities);
}
```

随后投影坐标到 ENU，并按 `shouldCacheBlankMap` 处理 Header：

- **空白底图（`shouldCacheBlankMap === true`）**：Header 已在 `merged` 上由 `applyBlankHeaderPatch` 精确写入；投影后**不会**再次调用 `applyBlankHeaderPatch`，也不会写入 `projection.proj` 或重算 bounds（`projectionChanged` 只在非空白底图上计算）。坐标投影使用的 `projString` 来自 `mapIO` 的声明投影或导出时选择的投影；若作者未在表单中声明 projection，导出的 Header 保持无 projection（不捏造）。
- **缓存导入图（`shouldCacheBlankMap === false`）**：
  - 若源 Header 本就没有 `projection`、以 local-ENU 默认投影导入且导出投影未变化，则保留 headerless（不注入 `projection` / bounds）；
  - 若投影发生变化（`projectionChanged`，且 `!shouldCacheBlankMap`），通过 `writeExportedProjectionHeader` 写入 `projection.proj`，并重算、写入 bounds；
  - 未变化时保持导入的 Header 与未知扩展字段。

`includeEditorMeta === false` 时 worker 删除 `merged.editor_meta` 且不调用 `writeEntitySourcesToEditorMeta`；默认 `true` 时写入实体来源语义与 `_userOverrides`（见 [io/proto-editor-meta](./proto-editor-meta.md)）。

## 与元数据表单/Store 的关系

- `MapMetadataForm` 的编辑回调写入 [`apolloMapStore`](../store/apollo-map-store.md) 的 `header`；导入 / OpenDRIVE 地图的 projection 与 bounds 输入为只读（CRS 通过 `metadata-edit-projection` → `switchMapProjection` 修改），created / 空白工作区可编辑。
- `mapIO.currentExportContext` 将 `header` 转为补丁并通过 `exportBin` / `exportText` 的 `options.header` 传给 worker；created / OpenDRIVE 地图还会读取 header 声明的投影作为坐标转换 CRS 并同步 `info.projString`；`rememberCreatedExport` 只保留现有 header，不补写 projection/bounds。
- 空白工作区在元数据表单声明了 `projection.proj` 时，`currentExportContext` 直接使用该投影导出；否则才弹出投影选择器（仅用于坐标转换，不把选择结果写回 Header）。

## 相关页面

- [Export / Base Map](../export-base-map.md)
- [Export / Sim Map](../export-sim-map.md)
- [Export / Routing Map](../export-routing-map.md)
- [io/map-io](./map-io.md)
- [apolloMapStore](../store/apollo-map-store.md)
- [MapOutline / MapMetadataForm](../components/map-outline.md)
- [io/proto-editor-meta](./proto-editor-meta.md)
