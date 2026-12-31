---
title: MapAttributesDialog
description: 'Toolbox 批量实体属性对话框——按实体类型粘贴 TSV，批量更新 lane / road / overlap / signal 及其他实体的非几何属性；含解析器、原子应用、列格式、错误语义与 testid。'
---

# MapAttributesDialog

> 源码：
>
> - `src/features/editor/components/panels/MapAttributesDialog.tsx`（对话框与 store；从 core spec 读取类型/列常量）
> - `src/core/elements/attributes/spec.ts`（实体类型、列常量、按类型列适用性）
> - `src/core/elements/attributes/types.ts`（解析行类型）
> - `src/core/elements/attributes/parser.ts`（TSV 解析）
> - `src/core/elements/attributes/apply.ts`（纯应用逻辑）
> - `src/features/editor/components/panels/ToolboxPanel.tsx`（入口按钮与挂载）

> 大批量属性表（例如整张地图的 Overlap 表）通过 `map-attributes-file` 文件选择加载：组件用 `File.text()` 读取后保存在本地状态，`Apply` 优先使用文件文本；文本框保持非受控，避免在每次输入时把大字符串写入 store 或触发重渲染。

## 用途

`MapAttributesDialog` 是 Toolbox 中的批量非几何属性编辑入口。用户先在几何画布或 Inspector 中创建实体，再按实体类型粘贴 TSV，一次事务更新全部选中类型实体的属性、ID 与引用。对话框本身不修改实体：它把 TSV 交给 `parseAttributesTsv` 校验，再交给 `useMapStore.applyBulkAttributes(type, text)` 原子提交。

设计约束：

- **一次只处理一种实体类型**：类型由对话框下拉框选择，`parseAttributesTsv` 只按该类型的列规格与适用性解析全部行；`applyAttributeRows` 按首行 `kind` 选择分支，要求输入为其非空单类型输出。
- **解析与应用分离**：`parseAttributesTsv` 是纯函数，不触碰 store，格式错误不会造成部分写入。
- **按类型校验列适用性**：parser 依据 `OTHER_TYPE_SPECS` 只接受所选类型真正支持的列；不适用于该类型的列会被拒绝而不是静默忽略。
- **原子提交**：`applyAttributeRows` 在实体 Map 的副本上工作，全部成功才返回新 Map；`mapStore.applyBulkAttributes` 只接受成功结果，写入一次 zundo 事务。
- **不重算几何**：批量属性写入跳过拓扑 / Overlap 推导流水线；仅对 road 行显式补齐/重算该 road 的 section 边界（`reconcileRoadBoundariesForRoadIds`），随后应用 `boundaryEdgeTypes` 覆盖。
- **遵守只读许可**：`applyBulkAttributes` 先执行 `assertEditable`；只读模式返回错误且不修改地图。

核心后端模块契约见 [core/elements-attributes](../core/elements-attributes.md)。

## 组件 API

```ts
export function MapAttributesDialog(): JSX.Element | null;

export const useMapAttributesDialogStore: UseBoundStore<MapAttributesDialogState>;
```

`MapAttributesDialog` 不接受 props。`open === false` 时返回 `null`；`open === true` 时挂载原生 `<dialog>` 并在 effect 中调用 `showModal()`。`ToolboxPanel` 常驻挂载 `<MapAttributesDialog />`。

### 对话框状态（store 形态）

| 字段            | 类型                | 初值     | 说明                               |
| --------------- | ------------------- | -------- | ---------------------------------- |
| `open`          | `boolean`           | `false`  | 对话框是否打开                     |
| `type`          | `MapAttributesType` | `'lane'` | 当前编辑的实体类型                 |
| `text`          | `string`            | `''`     | 用户粘贴的 TSV 文本                |
| `error`         | `string \| null`    | `null`   | 最近一次解析/应用错误原文          |
| `status`        | `string \| null`    | `null`   | 成功状态文案（应用数量）           |
| `openDialog()`  | `() => void`        | —        | 打开对话框并清空 `error`/`status`  |
| `closeDialog()` | `() => void`        | —        | 关闭并清空 `text`/`error`/`status` |
| `setType()`     | `(type) => void`    | —        | 切换类型并清空 `error`/`status`    |
| `setText()`     | `(text) => void`    | —        | 更新文本并清空 `error`/`status`    |
| `setError()`    | `(error) => void`   | —        | 写入错误消息                       |
| `setStatus()`   | `(status) => void`  | —        | 写入状态消息                       |

`openDialog` 不重置 `type` 与 `text`；`closeDialog` 不重置 `type`。

### 打开入口

Toolbox 面板的「Entity attributes」区块提供按钮，`testId="toolbox-map-attributes"`，标签来自 `panels.toolbox.attributes.open`，点击时调用 `useMapAttributesDialogStore.getState().openDialog()`。按钮在 `busyTool !== null` 或 `editLock !== null`（渲染中 / 只读许可）时禁用；对话框本身仍由 store 控制挂载。

## 对话框交互与 testid

`apply` 处理器按优先级取 TSV 文本（已加载文件 → 文本框当前值 → store 的 `text`）并调用：

```ts
const result = useMapStore.getState().applyBulkAttributes(store.type, store.text);
```

成功时清空 `error`，写入 `` `${t('panels.toolbox.attributes.applied')} (${result.applied})` ``；失败时清空 `status` 并写入 `result.error`。

| 选择器                                     | 说明                                                                                                        |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `[data-testid="map-attributes-dialog"]`    | 原生 `<dialog role="dialog" aria-modal="true">`，`aria-labelledby` 指向标题                                 |
| `#map-attributes-dialog-title`             | `<h2>` 标题，i18n key `panels.toolbox.attributes.title`                                                     |
| `[data-testid="map-attributes-type"]`      | `<select>`，选项为 `MAP_ATTRIBUTES_TYPES` 全量列表                                                          |
| `[data-testid="map-attributes-file"]`      | `<input type="file" accept=".tsv,.txt,text/tab-separated-values,text/plain">`，读取文件文本作为本次应用内容 |
| `[data-testid="map-attributes-file-name"]` | 已加载文件名，仅文件加载后渲染                                                                              |
| `[data-testid="map-attributes-input"]`     | `<textarea rows={10} spellCheck={false}>`，非受控文本框；`placeholder` 为当前类型表头提示                   |
| `[data-testid="map-attributes-error"]`     | `role="alert"` 错误块，仅 `error` 非空时渲染；同时显示翻译标题与原始错误                                    |
| `[data-testid="map-attributes-status"]`    | `role="status"` 成功块，仅 `status && !error` 时渲染                                                        |
| `[data-testid="map-attributes-cancel"]`    | 取消按钮；遮罩按钮使用相同 `aria-label`（`panels.toolbox.attributes.cancel`）                               |
| `[data-testid="map-attributes-apply"]`     | 应用按钮，调用 `applyBulkAttributes`                                                                        |

键盘行为：原生 `cancel` 事件（Esc）被 `preventDefault()` 后调用 `closeDialog()`；点击遮罩按钮也调用 `closeDialog()`。

相关 i18n key 位于 `src/i18n/messages/panels.ts`：

| key                                 | 英文文案                                                      |
| ----------------------------------- | ------------------------------------------------------------- |
| `panels.toolbox.section.attributes` | `Entity attributes`                                           |
| `panels.toolbox.attributes.open`    | `Entity attributes…`                                          |
| `panels.toolbox.attributes.title`   | `Apply entity attributes`                                     |
| `panels.toolbox.attributes.hint`    | `Set shared attributes on all entities of the selected type.` |
| `panels.toolbox.attributes.type`    | `Entity type`                                                 |
| `panels.toolbox.attributes.apply`   | `Apply attributes`                                            |
| `panels.toolbox.attributes.cancel`  | `Cancel`                                                      |
| `panels.toolbox.attributes.error`   | `Failed to apply entity attributes.`                          |
| `panels.toolbox.attributes.applied` | `Entity attributes applied.`                                  |

## 核心后端符号

批量属性核心后端位于 `src/core/elements/attributes/`，没有 barrel；调用方按模块路径 import。`spec.ts` 是类型、列常量与列适用性的事实源；`types.ts` 定义解析行；`parser.ts` 提供 `parseAttributesTsv`；`apply.ts` 提供 `applyAttributeRows`。

```ts
// spec.ts
export type BoundaryEdgeType = BoundaryEdge['type'];
export type MapAttributesType = (typeof MAP_ATTRIBUTES_TYPES)[number];
export type OtherAttributeEntityType = Exclude<
  MapAttributesType,
  'lane' | 'road' | 'overlap' | 'signal'
>;
export const MAP_ATTRIBUTES_TYPES: readonly MapAttributesType[];
export const LANE_COLUMNS;
export const LANE_BOUNDARY_COLUMNS;
export const LANE_FULL_COLUMNS;
export const ROAD_COLUMNS;
export const ROAD_BOUNDARY_COLUMNS;
export const ROAD_FULL_COLUMNS;
export const OVERLAP_COLUMNS;
export const OVERLAP_POLYGON_COLUMNS;
export const OVERLAP_FULL_COLUMNS;
export const SIGNAL_COLUMNS;
export const SIGNAL_OVERLAP_COLUMNS;
export const SIGNAL_FULL_COLUMNS;
export const OTHER_COLUMNS;
export type OtherFieldSpec;
export interface OtherTypeSpec {
  readonly fields: readonly OtherFieldSpec[];
}
export const OTHER_TYPE_SPECS: Record<OtherAttributeEntityType, OtherTypeSpec>;
export type SimpleOverlapObjectType;
export const SIMPLE_OVERLAP_OBJECT_TYPES: readonly SimpleOverlapObjectType[];
export const ROAD_EDGE_TYPES: readonly BoundaryEdgeType[];
export function isMapAttributesType(value: string): value is MapAttributesType;
export function headerHintForType(type: MapAttributesType): string;

// types.ts
export type {
  LaneAttributeRow,
  RoadSectionRow,
  RoadBoundaryEdgeTypesRow,
  RoadAttributeRow,
  OverlapAttributeRow,
  SignalSubsignalRow,
  SignalAttributeRow,
  OtherAttributeFields,
  OtherAttributeRow,
  AttributeRow,
  ParsedAttributes,
  AttributesParseError,
  ParseAttributesResult,
};

// parser.ts
export function parseAttributesTsv(type: MapAttributesType, text: string): ParseAttributesResult;

// apply.ts
export interface AttributeMutationSuccess {
  ok: true;
  applied: number;
  entities: Map<string, MapEntity>;
}
export interface AttributeMutationFailure {
  ok: false;
  error: string;
}
export type AttributeMutationResult = AttributeMutationSuccess | AttributeMutationFailure;
export function applyAttributeRows(
  current: ReadonlyMap<string, MapEntity>,
  rows: readonly AttributeRow[],
): AttributeMutationResult;
```

`MAP_ATTRIBUTES_TYPES` 顺序：

```
lane, road, overlap, signal, stopSign, yieldSign, speedBump,
barrierGate, junction, parkingSpace, crosswalk, clearArea,
pncJunction, area, parkingLot, rsu, polygon, polyline,
bezier, arc, rect, catmullRom, speedControl
```

除 `lane` / `road` / `overlap` / `signal` 外，其余类型都走 `OtherAttributeEntityType` 路径；`id` 列必填，表头允许列集合为 `id` + `OTHER_TYPE_SPECS[type].fields` 的列名。`catmullRom` 与 `speedControl` 为新增的 rename-only 类型。

### 返回类型

```ts
export type ParseAttributesResult =
  { ok: true; rows: AttributeRow[] } | { ok: false; error: string };

export type BulkAttributesApplyResult =
  { ok: true; applied: number } | { ok: false; error: string };

export type AttributeMutationResult =
  { ok: true; applied: number; entities: Map<string, MapEntity> } | { ok: false; error: string };
```

`AttributeRow` 为五类判别联合：`LaneAttributeRow`、`RoadAttributeRow`、`OverlapAttributeRow`、`SignalAttributeRow`、`OtherAttributeRow`，均带 `kind` 与源行号 `line`。`AttributeMutationSuccess` 仅返回 `{ ok, applied, entities }`。

## TSV 通用规则

- 以 `\r\n` / `\r` / `\n` 分行；空行跳过；单元格两端空白被 trim。
- 第一条非空行是表头；随后至少需要一条数据行，否则报 `TSV has no data rows.`。
- 每行列数必须等于表头列数，否则报 `Line N: expected X columns, got Y.`。
- 同一表内 `id` 不得重复，否则报 `Line N: duplicate id "…" (first seen on line M).`。
- 错误消息统一形如 `Line N: …`；解析错误不修改 store。
- 列表字段（如 `predecessorIds`、`overlapIds`）使用逗号分隔，空单元格解析为空列表。
- `lane` / `road` / `overlap` / `signal` 表头必须是各自核心列的有序前缀，可选尾列按顺序接在后面。
- 其他类型的表头必须包含 `id`，其余列只能取自该类型的适用列（顺序任意、可为子集、不得重复）。枚举值来自 `src/utils/schemas.ts` 的 option 数组（`laneTypeOptions` / `laneTurnOptions` / `laneDirectionOptions` / `boundaryTypeOptions` / `roadTypeOptions` / `signalTypeOptions` / `signInfoTypeOptions` / `subsignalTypeOptions` / `stopSignTypeOptions` / `junctionTypeOptions` / `barrierGateTypeOptions` / `areaTypeOptions`）。

## 各类型 TSV 格式

### lane

核心列（顺序固定）：

```
id  type  turn  direction  speedLimit  junctionId  predecessorIds  successorIds
leftNeighborForwardIds  rightNeighborForwardIds
leftNeighborReverseIds  rightNeighborReverseIds
selfReverseLaneIds  overlapIds
```

可选尾列（按序省略）：

```
leftBoundaryTypes  rightBoundaryTypes  leftVirtual  rightVirtual
```

- `type` 枚举：`NONE` / `CITY_DRIVING` / `BIKING` / `SIDEWALK` / `PARKING` / `SHOULDER` / `SHARED`。
- `turn` 枚举：`NO_TURN` / `LEFT_TURN` / `RIGHT_TURN` / `U_TURN`。
- `direction` 枚举：`FORWARD` / `BACKWARD` / `BIDIRECTION`。
- `speedLimit`：空单元格表示删除 `speedLimit`；否则必须为有限且 `>= 0` 的数。
- `junctionId`：空单元格表示 `null`。
- `*BoundaryTypes`：`|` 分隔条目，每条为 `s:type1+type2` 或省略 `s` 的 `type1+type2`；边界类型枚举为 `UNKNOWN` / `DOTTED_YELLOW` / `DOTTED_WHITE` / `SOLID_YELLOW` / `SOLID_WHITE` / `DOUBLE_YELLOW` / `CURB`。空单元格为 `[]`。
- `*Virtual`：`true` / `false` / 空；空单元格清除可选 `virtual` 字段（`null`）。
- 列省略表示保留对应现有元数据：表头不含某边界列时，`laneFromRow` 不覆盖该边界元数据；行内缺失的继承目标保持原值。

### road

核心列：`id  type  junctionId  sections`；可选尾列：`boundaryEdgeTypes`。

- `type` 可选；空单元格保持未设置；非空必须属于 `UNKNOWN_ROAD` / `HIGHWAY` / `CITY_ROAD` / `PARK`。
- `junctionId`：空单元格为 `null`。
- `sections`：`;` 分隔 section 条目，每条 `sectionId:laneId1,laneId2,…`；`sectionId` 不得为空或重复；至少一条 section。
- `boundaryEdgeTypes`：`;` 分隔 section 规格，每条 `sectionId:target:types|target:types`；
  - `target` 为 `outer` 或 `holeN`（`N` 为非负整数）；
  - `types` 为逗号分隔的 `UNKNOWN` / `NORMAL` / `LEFT_BOUNDARY` / `RIGHT_BOUNDARY`（`ROAD_EDGE_TYPES`）；
  - 省略类型或空类型列表保留该多边形派生的边类型；
  - section 内重复 target 或重复 section 规格会报错。

### overlap

核心列：`id  objects  regionIds`；可选尾列：`regionPolygons`。

- `objects`：`|` 分隔对象 token：
  - `lane:id[:startS:endS:isMerge:regionId]`（最多 6 段；空字段省略；`isMerge` 为 `true`/`false`）；
  - `crosswalk:id[:regionId]`；
  - `type:id`，其中 `type` 为 `SIMPLE_OVERLAP_OBJECT_TYPES` 中的 `signal` / `stopSign` / `junction` / `yieldSign` / `clearArea` / `speedBump` / `parkingSpace` / `pncJunction` / `rsu` / `area` / `barrierGate`；未知类型归入 `{ objectType: 'unknown', objectId }` 透传；
  - `objects` 至少一个条目。
- `regionIds`：逗号分隔且不得重复（可空）。
- `regionPolygons`：与 `regionIds` 顺序一一对齐；`;` 分隔 region，`^` 分隔多边形，`+` 分隔点，点为 `x:y` 或 `x:y:z`。数量不匹配、空多边形、空点或非有限坐标都会报错。该列省略或整格为空时保留现有 region 多边形（按 region id 匹配）；非空格子中的空 region 段表示该 region 的多边形列表为空。

### signal

核心列：`id  type  signInfo  subsignals`；可选尾列：`overlapIds`、`stopLines`（按顺序可选）。

- `type` 枚举：`UNKNOWN_SIGNAL` / `MIX_2_HORIZONTAL` / `MIX_2_VERTICAL` / `MIX_3_HORIZONTAL` / `MIX_3_VERTICAL` / `SINGLE`。
- `signInfo`：逗号分隔，枚举仅 **`NO_RIGHT_TURN_ON_RED`**（空为 `[]`）。`None` 不是可写 TSV 值；空单元格表示无 signInfo。
- `stopLines`：可选几何列；`^` 分隔曲线、`+` 分隔顶点、每个顶点为 `x:y` 或 `x:y:z`。单元格为空或列省略时保留现有 `stopLines`；非空时替换整组停止线曲线。
- `subsignals`：逗号分隔条目 `id:type[:x:y[:z]]`：
  - `type` 枚举：`UNKNOWN_SUBSIGNAL` / `CIRCLE` / `ARROW_LEFT` / `ARROW_FORWARD` / `ARROW_RIGHT` / `ARROW_LEFT_AND_FORWARD` / `ARROW_RIGHT_AND_FORWARD` / `ARROW_U_TURN`；
  - `id` 不得重复；
  - 显式坐标以 `location` 写入；省略坐标时保留现有几何（按 id 匹配，其次按位置槽位）。
- `overlapIds` 列存在时替换为行内列表；列省略时保留现有 `overlapIds`。

### 其他类型

表头必须包含 `id`；允许列由 `OTHER_TYPE_SPECS[type]` 决定，可任意顺序与子集，不得重复。`type` 枚举与必填性来自 `OTHER_TYPE_SPECS`：

| 类型                                                                                 | 适用列（除 `id` 外）                         | 语义                                                                                                   |
| ------------------------------------------------------------------------------------ | -------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `stopSign`                                                                           | `type`（可选）、`overlapIds`                 | `type` 空清除；枚举 `stopSignTypeOptions`                                                              |
| `junction`                                                                           | `type`（可选）、`overlapIds`                 | `type` 空清除；枚举 `junctionTypeOptions`                                                              |
| `barrierGate`                                                                        | `type`（列存在时必填）、`overlapIds`         | 列可省略以保留现有值；列存在且为空报 `type is required for barrierGate`；枚举 `barrierGateTypeOptions` |
| `parkingSpace`                                                                       | `heading`、`overlapIds`                      | `heading` 列存在时必填有限数（空报 `heading is required for parkingSpace`）                            |
| `area`                                                                               | `type`（列存在时必填）、`name`、`overlapIds` | 列可省略；列存在且为空报 `type is required for area`；`type` 枚举 `areaTypeOptions`；`name` 空清除     |
| `rsu`                                                                                | `junctionId`、`overlapIds`                   | `junctionId` 空为 `null`；可在缺几何时按行新建                                                         |
| `yieldSign` / `speedBump` / `crosswalk` / `clearArea` / `pncJunction` / `parkingLot` | `overlapIds`                                 | 仅可更新 `overlapIds`（空为 `[]`）                                                                     |
| `polygon` / `polyline` / `bezier` / `arc` / `rect` / `catmullRom` / `speedControl`   | 无（rename-only）                            | 表头只允许 `id`；仅重命名已有实体，不写属性、不创建新实体                                              |

对所选类型不适用的标量列（例如 `stopSign` 的 `heading`、`crosswalk` 的 `type`、`polyline` 的 `overlapIds`、`catmullRom`/`speedControl` 的 `name`）会在表头校验阶段被拒绝：

```
Line 1: column "heading" is not applicable to stopSign (allowed columns: id, type, overlapIds).
```

未知列报 `Line 1: unknown column "<name>" for <type> (allowed: …).`；缺 `id` 报 `header must include "id"`；重复列报 `header contains duplicate columns.`。

`headerHintForType(type)` 对其他类型返回 `id` 与适用列按 `OTHER_TYPE_SPECS[type].fields` 顺序的 tab 连接，例如：

- `stopSign` / `junction` / `barrierGate`：`id` + `type` + `overlapIds`
- `parkingSpace`：`id` `heading` `overlapIds`
- `area`：`id` `type` `name` `overlapIds`
- `rsu`：`id` `junctionId` `overlapIds`
- `yieldSign` / `speedBump` / `crosswalk` / `clearArea` / `pncJunction` / `parkingLot`：`id` `overlapIds`
- `polygon` / `polyline` / `bezier` / `arc` / `rect` / `catmullRom` / `speedControl`：`id`

## 应用语义

### lane / signal / other：按位置更新

- 目标集合是 store 中该 `entityType` 的现有实体，按 Map 插入顺序排列。
- 第 i 行更新第 i 个实体；行数超过现有实体数时报错（`Line N: … row M exceeds the N existing …`），需先创建几何。例外：`rsu` 可在现有实体之外按行创建。
- 行内 `id` 与实体旧 id 不同即视为重命名：所有行的重命名收集为 `PendingRename[]`，最终一次性调用 `renameEntityIds(next, mapping)`：
  - 按最终映射校验冲突，支持 swap（`a↔b`）与链式（`a→b, b→c`）重命名；
  - 失败时整批原子回滚并带发起行号报告（例如 `Line 2: cannot rename "lane_a" to "lane_c": id 'lane_c' already exists.`）。
- lane 行保留 `centralCurve`、左右边界曲线与 samples 几何，只更新属性、边界元数据列及引用列表；`speedLimit` 空值删除字段。
- signal 行保留 `boundary`；`stopLines` 仅在提供非空 `stopLines` 单元格时替换；`subsignals` 重新构造时按 id/槽位继承 `location`；`overlapIds` 列省略时保留原值。
- other 行对已有实体按上表更新；`rsu` 没有几何要求，可在超出已有数量时按行创建（`junctionId` 默认 `null`，`overlapIds` 默认 `[]`），并检查重复 id。其他类型缺少几何实体时报错（`… requires geometry and cannot be created from attributes only; draw it first.`）；rename-only 类型同样不能创建新实体。
- 所有数据行由 `parseAttributesTsv(type, text)` 按同一类型解析；`applyAttributeRows` 以首行 `kind` 选择分支，不做跨 kind 校验（调用方需传入同一类型的行）。

### road：按 id 创建或替换

- 行内 `id` 不存在时创建新 road；已存在但不是 road 时报错。
- 已存在 road 时按 id 替换；section 的 `boundary` 优先按相同 `section.id` 匹配，否则按相同索引继承。
- 应用行后对受影响 road 运行 `reconcileRoadBoundariesForRoadIds`，再逐条执行 `boundaryEdgeTypes` 覆盖：
  - road 或 section 不存在、无 boundary 却指定类型、边数与指定类型数不一致、hole 索引不存在时返回带行号的错误；
  - 空类型列表或未指定 target 保持派生类型；成功覆盖只替换 `edge.type`，保留曲线几何。

### overlap：整表替换

- 每个 overlap 行创建或替换对应 `OverlapEntity`；已存在但不是 overlap 时报错。
- TSV 描述**完整** overlap 集合：所有未在行中列出的现有 overlap 实体被删除，并从参与者的 `overlapIds` 中移除对应引用；行内列出的 overlap 保留其 `_userOverrides`。
- `regionOverlaps` 按 `regionIds` 顺序构造：每个 region 若提供对应 `regionPolygons` 则替换多边形，否则沿用相同 region id 的现有多边形。

### 原子性、撤销与缓存

- `mapStore.applyBulkAttributes(type, tsv)` 流程：只读检查 → `parseAttributesTsv` → `applyAttributeRows(get().entities, rows)` → 成功才 `set({ entities })`。
- `applyAttributeRows` 不修改输入 Map；任何错误返回 `{ ok: false }` 且 store 不变。
- 成功后重置三个全局缓存：`resetSharedSpatialIndex()`、`resetLaneTopologyCache()`、`clearLaneArcLengthCache()`。
- 写入是单个 zundo 事务：可一次撤销整个批次。
- 不会运行普通 topology / overlap 推导流水线；road 边界的重算仅限 `reconcileRoadBoundariesForRoadIds` 与显式 `boundaryEdgeTypes` 覆盖。

### 错误消息示例

| 情况                        | 错误消息                                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------------------- |
| 空文本                      | `TSV is empty: a header row is required.`                                                         |
| 表头错误                    | `Line 1: invalid header for lane; expected …`                                                     |
| 列数不匹配                  | `Line 2: expected 4 columns, got 2.`                                                              |
| 列不适用于类型              | `Line 1: column "heading" is not applicable to stopSign (allowed columns: id, type, overlapIds).` |
| 未知列                      | `Line 1: unknown column "bogus" for rsu (allowed: id, junctionId, overlapIds).`                   |
| 枚举非法                    | `Line 2: invalid type "WRONG" (expected one of: …)`                                               |
| signInfo 非法               | `Line 2: invalid signInfo "None" (expected one of: NO_RIGHT_TURN_ON_RED)`                         |
| 布尔非法                    | `Line 2: invalid leftVirtual "yes" (expected true, false, or empty)`                              |
| 边界条目非法                | `Line 2: invalid leftBoundaryTypes s "x" (expected a finite number)`                              |
| 行数超过现有实体            | `Line 2: lane row 2 exceeds the 1 existing lane(s); draw them first.`                             |
| 重命名冲突                  | `Line 2: cannot rename "lane_a" to "lane_c": id 'lane_c' already exists.`                         |
| 只读许可                    | `editing is disabled in read-only mode`                                                           |
| overlap polygons 数量不匹配 | `Line 2: regionPolygons has 2 region(s) but regionIds has 1.`                                     |
| road boundary 边数不匹配    | `Line 2: section "s0" outer has 2 edge(s) but 3 type(s) specified.`                               |

## 调用方与协作

- [`ToolboxPanel`](./index.md) 渲染入口按钮并常驻挂载对话框。
- [`mapStore`](../store/map-store.md) 暴露 `applyBulkAttributes(type, tsv)`，内部 import `@/core/elements/attributes/{parser,apply}`。
- 核心后端契约与模块划分见 [core/elements-attributes](../core/elements-attributes.md)。
- 非几何属性的单实体编辑见 [InspectorForms](./inspector-forms.md)；地图 `Header` 编辑见 [MapOutline](./map-outline.md)。
- 用户操作指南：[下采样与批量属性](../../guide/map-downsampling-and-attributes.md)。

## 测试

| 文件                                                                                 | 覆盖                                                                                                                       |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `src/features/editor/components/panels/__tests__/mapAttributesDialog.model.test.tsx` | TSV 解析、列适用性拒绝、全部类型格式（含 rename-only 与 `signInfo` 约束）、应用语义、swap/chain 重命名、原子失败、只读拦截 |
| `src/features/editor/components/panels/__tests__/mapAttributesDialog.ssr.test.tsx`   | 对话框 SSR 输出、testid、打开/关闭、应用成功/错误状态与只读路径                                                            |
