---
title: elements/attributes — 批量属性核心后端
description: src/core/elements/attributes/{spec,types,parser,apply}.ts — 批量非几何属性 TSV 的类型/列规格、解析与原子应用契约（无 barrel，供 mapStore 与 MapAttributesDialog 消费）。
---

# `elements/attributes` — 批量属性核心后端

> 源码：`src/core/elements/attributes/`
>
> - `spec.ts` — 实体类型、TSV 列常量、按实体类型声明的列适用性、枚举来源、表头提示
> - `types.ts` — 解析后的行结构与结果类型
> - `parser.ts` — `parseAttributesTsv` 纯解析与校验
> - `apply.ts` — `applyAttributeRows` 纯原子应用

该子模块位于 `core/` 层，是 Toolbox 批量实体属性功能的后端：它只依赖 `@/lib/schemas`（枚举 option 数组）、`@/types/*` 与 `@/core/elements/{renameEntityId,roadBoundary}`，不依赖 store、hooks 或组件。没有 barrel 文件；调用方按具体路径 import：

- `src/store/mapStore.ts` 使用 `parseAttributesTsv`、`applyAttributeRows` 与 `MapAttributesType`；
- `src/features/editor/components/panels/MapAttributesDialog.tsx` 使用 `MAP_ATTRIBUTES_TYPES`、`isMapAttributesType`、`headerHintForType`。

面向用户的 TSV 格式说明见 [MapAttributesDialog](../components/map-attributes-dialog.md)；写入入口见 [`mapStore.applyBulkAttributes`](../store/map-store.md)。

## `spec.ts`

```ts
export type BoundaryEdgeType = BoundaryEdge['type'];
export type MapAttributesType = (typeof MAP_ATTRIBUTES_TYPES)[number];
export type OtherAttributeEntityType = Exclude<
  MapAttributesType,
  'lane' | 'road' | 'overlap' | 'signal'
>;

export const MAP_ATTRIBUTES_TYPES = [
  'lane', 'road', 'overlap', 'signal', 'stopSign', 'yieldSign',
  'speedBump', 'barrierGate', 'junction', 'parkingSpace', 'crosswalk',
  'clearArea', 'pncJunction', 'area', 'parkingLot', 'rsu',
  'polygon', 'polyline', 'bezier', 'arc', 'rect', 'catmullRom', 'speedControl',
] as const;

// 列常量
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

// 其他类型的列适用性
export type OtherFieldSpec =
  | { readonly column: 'type'; readonly enumValues: readonly string[]; readonly required: boolean }
  | { readonly column: 'heading' }
  | { readonly column: 'junctionId' }
  | { readonly column: 'name' }
  | { readonly column: 'overlapIds' };
export interface OtherTypeSpec {
  readonly fields: readonly OtherFieldSpec[];
}
export const OTHER_TYPE_SPECS: Record<OtherAttributeEntityType, OtherTypeSpec>;

// overlap 对象与 road 边界枚举
export type SimpleOverlapObjectType;
export const SIMPLE_OVERLAP_OBJECT_TYPES: readonly SimpleOverlapObjectType[];
export const ROAD_EDGE_TYPES: readonly BoundaryEdgeType[];

// 辅助
export function isMapAttributesType(value: string): value is MapAttributesType;
export function headerHintForType(type: MapAttributesType): string;
```

### 按实体类型的列适用性

`OTHER_TYPE_SPECS` 是其他类型唯一的事实源：parser 依据它校验表头并只解析适用列，apply 依据解析结果写入；不适用于所选类型的标量列会被 parser 拒绝，而不是被静默忽略。`OTHER_COLUMNS` 汇总其他类型可能出现的全部标量列（`id` / `type` / `heading` / `junctionId` / `name` / `overlapIds`），parser 用它在“不适用于该类型”与“未知列”两类错误之间区分。

| 实体类型                                                                             | 适用列（除必填 `id` 外）                     |
| ------------------------------------------------------------------------------------ | -------------------------------------------- |
| `stopSign`                                                                           | `type`（可选）、`overlapIds`                 |
| `junction`                                                                           | `type`（可选）、`overlapIds`                 |
| `barrierGate`                                                                        | `type`（列存在时必填）、`overlapIds`         |
| `parkingSpace`                                                                       | `heading`、`overlapIds`                      |
| `area`                                                                               | `type`（列存在时必填）、`name`、`overlapIds` |
| `rsu`                                                                                | `junctionId`、`overlapIds`                   |
| `yieldSign` / `speedBump` / `crosswalk` / `clearArea` / `pncJunction` / `parkingLot` | `overlapIds`                                 |
| `polygon` / `polyline` / `bezier` / `arc` / `rect` / `catmullRom` / `speedControl`   | 无（仅 `id`，rename-only）                   |

`type` 的枚举数组直接复用 `src/utils/schemas.ts` 的 option 数组：`stopSignTypeOptions`、`junctionTypeOptions`、`barrierGateTypeOptions`、`areaTypeOptions`；核心类型的枚举同样来自对应 option 数组（`laneTypeOptions`、`laneTurnOptions`、`laneDirectionOptions`、`boundaryTypeOptions`、`roadTypeOptions`、`signalTypeOptions`、`signInfoTypeOptions`、`subsignalTypeOptions`）。其中 `signInfoTypeOptions` 仅包含 `'NO_RIGHT_TURN_ON_RED'`——`None` 不是可写 TSV 值（缺少条目即表示无 signInfo）。

`headerHintForType(type)`：`lane` / `road` / `overlap` / `signal` 返回各自 full columns 以 tab 连接；其他类型返回 `['id', ...spec.fields.map(column)].join('\t')`（rename-only 类型返回 `id`）。

## `types.ts`

```ts
export interface LaneAttributeRow {
  kind: 'lane';
  line: number;
  id: string;
  type: LaneType;
  turn: LaneTurn;
  direction: LaneDirection;
  speedLimit?: number;
  junctionId: string | null;
  predecessorIds: string[];
  successorIds: string[];
  leftNeighborForwardIds: string[];
  rightNeighborForwardIds: string[];
  leftNeighborReverseIds: string[];
  rightNeighborReverseIds: string[];
  selfReverseLaneIds: string[];
  overlapIds: string[];
  // 可选尾列：未出现 = 保留现有元数据；空单元格语义见 MapAttributesDialog
  leftBoundaryTypes?: LaneBoundaryTypeEntry[];
  rightBoundaryTypes?: LaneBoundaryTypeEntry[];
  leftVirtual?: boolean | null;
  rightVirtual?: boolean | null;
}

export interface RoadSectionRow {
  id: string;
  laneIds: string[];
}
export interface RoadBoundaryEdgeTypesRow {
  sectionId: string;
  outer?: BoundaryEdgeType[];
  holes: Record<number, BoundaryEdgeType[]>;
}
export interface RoadAttributeRow {
  kind: 'road';
  line: number;
  id: string;
  type?: RoadType;
  junctionId: string | null;
  sections: RoadSectionRow[];
  boundaryEdgeTypes?: RoadBoundaryEdgeTypesRow[];
}

export interface OverlapAttributeRow {
  kind: 'overlap';
  line: number;
  id: string;
  objects: ObjectOverlapInfo[];
  regionIds: string[];
  regionPolygons?: ApolloPolygon[][];
}

export interface SignalSubsignalRow {
  id: string;
  type: SubsignalType;
  location?: GeoPoint;
}
export interface SignalAttributeRow {
  kind: 'signal';
  line: number;
  id: string;
  type: SignalType;
  signInfo: SignInfoType[];
  subsignals: SignalSubsignalRow[];
  overlapIds?: string[];
}

export interface OtherAttributeFields {
  type?: string | null;
  heading?: number;
  junctionId?: string | null;
  name?: string | null;
  overlapIds?: string[];
}
export interface OtherAttributeRow {
  kind: 'other';
  line: number;
  entityType: OtherAttributeEntityType;
  id: string;
  fields: OtherAttributeFields;
}

export type AttributeRow =
  | LaneAttributeRow
  | RoadAttributeRow
  | OverlapAttributeRow
  | SignalAttributeRow
  | OtherAttributeRow;

export interface ParsedAttributes {
  ok: true;
  rows: AttributeRow[];
}
export interface AttributesParseError {
  ok: false;
  error: string;
}
export type ParseAttributesResult = ParsedAttributes | AttributesParseError;
```

## `parser.ts`

```ts
export function parseAttributesTsv(type: MapAttributesType, text: string): ParseAttributesResult;
```

纯函数，不触碰 store。解析流程：

1. 规范化换行（`\r\n` / `\r` → `\n`），跳过空行，按 tab 拆分并 trim 单元格；记录每个非空行的原始行号。
2. 表头校验：
   - `lane` / `road` / `overlap` / `signal`：必须严格等于对应 `*_COLUMNS` 前缀（可选尾列按 `*_FULL_COLUMNS` 顺序）；
   - 其他类型：必须包含 `id`，其余列必须是 `OTHER_TYPE_SPECS[type]` 声明的适用列（可任意顺序、子集），不得重复；适用于其他类型的列但不在本类型 spec 中时报 `column "<c>" is not applicable to <type>`；未知列报 `unknown column`。
3. 列索引只构建一次，后续行从索引读取；其他类型建一次 `OtherColumns` 布局。
4. 数据行：无数据行报 `TSV has no data rows.`；列数必须等于表头列数；解析时按 `OTHER_TYPE_SPECS` 只读取适用字段；同表重复 `id` 报错（含首次出现行号）。
5. 所有表头/行错误统一以 `Line N: …` 形式返回 `{ ok: false, error }`；解析失败不改动任何状态。

典型错误：

- `TSV is empty: a header row is required.`
- `TSV has no data rows.`
- `Line 1: invalid header for road; expected "…" optionally followed by "…", got "…".`
- `Line 1: column "heading" is not applicable to stopSign (allowed columns: id, type, overlapIds).`
- `Line 1: unknown column "bogus" for rsu (allowed: id, junctionId, overlapIds).`
- `Line 1: header contains duplicate columns.`
- `Line N: expected X columns, got Y.`
- `Line N: invalid type "WRONG" (expected one of: …)`
- `Line N: invalid signInfo "None" (expected one of: NO_RIGHT_TURN_ON_RED)`
- `Line N: duplicate id "r1" (first seen on line M).`

各类型的列格式与单元格语法见 [MapAttributesDialog](../components/map-attributes-dialog.md)。

## `apply.ts`

```ts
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

- **输入**：`rows` 必须是非空、由 `parseAttributesTsv` 按单一类型产出的行数组（调用方保证同 kind）；`applyAttributeRows` 以 `rows[0].kind` 选择分支，不再重复校验混合 kind。
- **不可变**：在 `new Map(current)` 副本上工作；任何校验/应用/重命名失败返回 `{ ok: false }`，不修改 `current`。
- **位置更新**：`lane` / `signal` / `other` 按 store 插入顺序匹配现有实体；行数超过现有实体数时，除可无几何创建的 `rsu` 外均带行号报错。`Rename-only` 类型（绘图原语与 `speedControl`）只解析 `id` 列，因此只执行重命名，不会新建实体。
- **重命名批处理**：所有行的 `id` 变化收集为 `PendingRename[]`，最后一次性调用 `renameEntityIds(next, mapping)`；支持交换与链式重命名，按最终映射校验冲突；失败时错误带发起行号（`Line N: cannot rename "old" to "new": …`）。
- **road**：按 id 创建或替换；section 边界优先按相同 `section.id`（`previousById`）继承，否则按索引；随后 `reconcileRoadBoundariesForRoadIds(next, roadIds)` 派生边界，再应用 `boundaryEdgeTypes` 覆盖并校验边数/hole。
- **overlap**：按 id 创建或替换；未列出的现有 overlap 被删除并从参与者 `overlapIds` 移除引用；现存 `regionOverlaps` 按 region id 建立 `previousRegions`（仅 id 匹配），提供 `regionPolygons` 时替换多边形；保留 `_userOverrides`。
- **other**：`stopSign` / `junction` / `barrierGate` / `parkingSpace` / `area` / `rsu` 按解析字段更新；`overlapIds` 列存在时替换（相同列表返回原引用）；`rsu` 可在现有实体之外按行创建（`junctionId`/`overlapIds` 默认空），重复 id 报错；其他类型缺几何时报 `Line N: <type> requires geometry and cannot be created from attributes only; draw it first.`。
- **结果形状**：`AttributeMutationSuccess` 仅返回 `{ ok, applied, entities }`（不返回 `changedIds`）；store 写入后自行重置共享空间索引、lane 拓扑缓存与 lane 弧长缓存。

## 消费者与测试

- `src/store/mapStore.ts`：`createAttributesActions.applyBulkAttributes(type, tsv)` → parser → apply → 写入 `entities` + 重置缓存；只读守卫在此层返回错误。
- `src/features/editor/components/panels/MapAttributesDialog.tsx`：类型下拉与表头提示使用 `spec.ts` 常量，提交走 `mapStore.applyBulkAttributes`。
- 测试：`src/features/editor/components/panels/__tests__/mapAttributesDialog.model.test.tsx`（解析、列适用性拒绝、全部类型应用、swap/chain 重命名、原子失败、只读拦截）。

## 相关页面

- [MapAttributesDialog](../components/map-attributes-dialog.md) — 对话框、TSV 全格式与 testid
- [`mapStore`](../store/map-store.md) — `applyBulkAttributes` 与缓存重置
- [core 层概览](./index.md)
- [lib/schemas](../lib/schemas.md) — 枚举 option 数组来源
- [core/elements](./elements.md) — 元素目录与实体类型注册表；批量重命名所依赖的引用级联位于 `core/elements/renameEntityId`
