---
title: io / proto-editor-meta
description: src/io/proto/editorMeta.ts — apollo.hdmap.Map.editor_meta 读写、实体几何来源/override 持久化与 includeEditorMeta 导出开关
---

# io / proto-editor-meta

`src/io/proto/editorMeta.ts` 提供对 Apollo Map 上 `editor_meta`（field number 1000）的读写。这是编辑器自定义的扩展字段，用于持久化编辑器语义：实体几何来源（绘制工具参数）、渲染几何类型（LineString / Polygon）与用户钉住的字段路径（`_userOverrides`）。Apollo runtime 不识别该字段，但 proto2 的未知字段保留语义会让它在 round-trip 时不丢失，因此同一份 `.bin` 既可由 Apollo 消费也可由编辑器读回。

## 公开符号

```ts
export type EditorGeometryKind = 'LINESTRING' | 'POLYGON';

export interface EditorMeta {
  /** Schema revision; bump on non-additive changes. */
  version: number;
  /** Per-entity overrides keyed by `<entityType>:<id>`. */
  entity: Record<string, EditorEntityMeta>;
}

export const EDITOR_META_VERSION = 1;

export function readEditorMeta(rawMap: Record<string, unknown>): EditorMeta;
export function writeEditorMeta(rawMap: Record<string, unknown>, meta: EditorMeta): void;
export function entityKey(entityType: string, id: string): string;

export function writeEntitySourcesToEditorMeta(
  rawMap: Record<string, unknown>,
  entities: readonly MapEntity[],
): void;

export function hydrateEntitySourcesFromEditorMeta(
  rawMap: Record<string, unknown>,
  entities: readonly MapEntity[],
): MapEntity[];
```

`EditorEntityMeta` 字段：

| 字段             | 类型                                                                      | 说明                                                       |
| ---------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `geometryKind`   | `'LINESTRING' \| 'POLYGON'`                                               | 强制编辑器按折线或闭合多边形渲染                           |
| `geometrySource` | `SourceDrawInfo \| { drawTool: 'drawRotatedRect'; rect: SourceRectInfo }` | 还原绘图工具控制柄（Bezier / Arc / CatmullRom / 旋转矩形） |
| `userOverrides`  | `string[]`                                                                | Inspector 中用户钉住的字段路径                             |

## 数据形态

wire 上使用 snake_case + 数字 enum（匹配 `keepCase: true`）：

```proto
message EditorMeta {
  optional uint32 version = 1;
  map<string, EditorEntityMeta> entity = 2;
}
message EditorEntityMeta {
  optional EditorGeometryKind geometry_kind = 1;
  optional GeometrySource geometry_source = 2;
  repeated string user_overrides = 3;
}
enum EditorGeometryKind {
  EDITOR_GEOMETRY_KIND_UNSPECIFIED = 0;
  LINESTRING = 1;
  POLYGON = 2;
}
```

`readEditorMeta` / `writeEditorMeta` 负责 snake_case + 数字 enum 与编辑器内部 camelCase + 字符串 enum 的互转。

## `readEditorMeta(rawMap)`

- `rawMap.editor_meta` 缺失时返回 `{ version: EDITOR_META_VERSION, entity: {} }`；
- `entity` 的键为 `entityType:id`；
- 解码 `geometry_kind` 数字 enum（未知值忽略）、`geometry_source`（draw tool / rect / bezier / arc / catmull_rom）与 `user_overrides`。

## `writeEditorMeta(rawMap, meta)`

- 过滤空 `EditorEntityMeta` 条目；
- **保留字段存在性**：若结果 `entity` 为空且源 map 原本没有 `editor_meta`，删除 `rawMap.editor_meta`（未修改的导入图导出保持 byte-identical，不凭空引入空块）；若源 map 已有 `editor_meta`（即使为空）则保留并写回 `version`；
- 编码时 `geometryKind` 未指定不写 `geometry_kind: 0`，保持 wire fidelity。

## `writeEntitySourcesToEditorMeta(rawMap, entities)`

导出时调用（`includeEditorMeta !== false`）：

1. 读取现有 `editor_meta`，先清除所有实体上的 `geometrySource` 与 `userOverrides`；
2. 遍历实体收集：
   - `collectGeometrySource(entity)`：从 `_sourceRect` / `_source` 提取绘制工具参数；
   - `collectUserOverrides(entity)`：去重、过滤空串，并**排除运行时 sentinel** `LANE_TOPOLOGY_OVERRIDE_PATH`（仅用于在本次运行中钉住 authored lane topology，不应写入 `editor_meta`）；
3. 写入 `meta.entity[entityKey(...)]`（保留已有 `geometryKind` 等字段）。

`hydrateEntitySourcesFromEditorMeta(rawMap, entities)` 在导入时调用：

- 按 `entityType:id` 匹配 `editor_meta.entity`；
- 还原 `_sourceRect` / `_source`（通过 `canHydrateSourceRect` / `canHydrateSourceDraw` 做实体类型守卫）；
- 仅对 `lane` / `parkingSpace` 还原 `_userOverrides`（`overlap` 的 override 由 overlap 自身处理）。

## `entityKey(entityType, id)`

```ts
return `${entityType}:${id}`;
```

避免不同类型同 id 冲突。

## `includeEditorMeta` 导出开关

`apolloMapStore.includeEditorMeta`（默认 `true`）由 [MapMetadataForm](../components/map-outline.md) 的复选框 `metadata-include-editor-meta` 控制，并通过 `mapIO` 传入 `BEGIN_EXPORT.includeEditorMeta`：

- `true`（默认）：worker 调用 `writeEntitySourcesToEditorMeta(merged, entities)` 写入实体来源与 override；
- `false`：worker 直接 `delete merged.editor_meta`，且不写实体来源，用于向 Apollo 工具链交付不携带编辑器私有元数据的文件。

## 典型工作流

```mermaid
sequenceDiagram
  participant App as 编辑器
  participant Map as raw Apollo Map
  participant Meta as editorMeta.ts

  App->>Meta: hydrateEntitySourcesFromEditorMeta(map, entities)
  Meta-->>App: entities with _source / _sourceRect / _userOverrides

  App->>Meta: writeEntitySourcesToEditorMeta(map, entities)
  Meta->>Map: rawMap.editor_meta = wire
  App->>App: encodeMapBin(map) → file
```

## 限制

- `EDITOR_META_VERSION` 当前为 `1`；新增非增量字段需要 bump 版本并提供 forward-compat 处理；
- Apollo runtime 不读取该字段；在 Apollo 模拟器中运行时忽略即可；
- `geometryKind` 与 `geometrySource` 仅对可绘制/可还原控制柄的实体类型生效，其余类型忽略。

## 相关页面

- [io/header-patch](./header-patch.md)
- [Export / Base Map](../export-base-map.md)
- [Import / Apollo Base Map](../import-parse-base-map.md)
- [apolloMapStore](../store/apollo-map-store.md)
- [MapOutline / MapMetadataForm](../components/map-outline.md)
