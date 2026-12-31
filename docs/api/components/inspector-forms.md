---
title: InspectorForms
description: '实体详情表单分发器——按 entityType 路由到 Apollo 实体表单，覆盖可编辑 ID、overlapIds、几何点编辑器、Lane 边界/samples、Road 边界边、Overlap 对象/区域多边形、Signal 子灯位置与简单/只读摘要表单。'
---

# InspectorForms

> 源码：
>
> - `src/features/editor/components/panels/InspectorForms.tsx`（dispatcher）
> - `src/features/editor/components/panels/InspectorForms/lane.tsx`（Lane → SchemaForm + 扩展编辑器）
> - `src/features/editor/components/panels/InspectorForms/road.tsx` + `roadFormModel.ts`
> - `src/features/editor/components/panels/InspectorForms/overlap.tsx` + `overlapModel.ts` + `overlapOverrides.ts`
> - `src/features/editor/components/panels/InspectorForms/signal.tsx` + `signalFormModel.ts`
> - `src/features/editor/components/panels/InspectorForms/geometryPointsEditor.tsx` + `geometryPointsModel.ts`
> - `src/features/editor/components/panels/InspectorForms/pncJunction.tsx` + `pncJunctionModel.ts`
> - `src/features/editor/components/panels/InspectorForms/entityIdField.tsx` + `entityIdFieldModel.ts`
> - `src/features/editor/components/panels/InspectorForms/simpleForms.tsx`（barrel）
> - `src/features/editor/components/panels/InspectorForms/{area,barrierGate,junction,parkingSpace,stopSign}.tsx`
> - `src/features/editor/components/panels/InspectorForms/readOnly.tsx`（摘要/几何编辑表单）
> - `src/features/editor/components/panels/InspectorForms/DrawingForm.tsx`（绘图原语兜底）
> - `src/features/editor/components/panels/InspectorForms/formSync.ts`（手写表单同步 hook）
> - `src/features/editor/components/panels/InspectorForms/resolver.ts`（zod resolver helper）
> - `src/features/editor/components/panels/SchemaForm.tsx`（schema-driven 通用表单）

## 用途

`InspectorForms` 提供 Inspector 面板选中实体后的表单视图：

1. **EntityForm 分发器**：按 `entity.entityType` 选择表单组件，并用 `fieldset[disabled]` 响应图层锁定（`isEntityTypeLocked`）。
2. **属性表单**：所有 Apollo 实体均提供可编辑 ID（`EntityIdField`）；带 `overlapIds` 的实体提供 `OverlapIdsField`。
3. **数值几何编辑器**：`MapGeometryPointsEditor` 按实体类型编辑中心线/多边形/线要素顶点；lane 额外提供左右边界曲线与四组 width samples。
4. **结构化子编辑器**：Road section / laneIds / junctionId / 边界 outer·hole 边；Overlap 参与者、region overlap 与多边形；Signal stopLines、subsignals（含 location x/y/z）与 signInfo；PNCJunction passage groups。
5. **SchemaForm**：通用 schema-driven 表单，目前由 `LaneForm` 使用。
6. **绘图原语与场景表单**：`DrawingForm` 处理 polyline / bezier / arc / rect / polygon / catmullRom 兜底；`ScenarioEgoForm` / `ScenarioObstacleForm` / `ScenarioTrafficLightForm` 处理场景实体。

所有 schema 验证与 entity↔form 转换通过 `@/types/inspectorSchema` + `@/lib/schemas`，proto 类型不直接出现在表单组件中。

## 组件组合树

```mermaid
flowchart TB
  EF[EntityForm dispatcher]
  EF -->|lane| LF[LaneForm]
  LF --> SF[SchemaForm]
  LF --> OIF[OverlapIdsField]
  LF --> GPE[MapGeometryPointsEditor]
  EF -->|road| RF[RoadForm]
  EF -->|signal| SIG[SignalForm]
  EF -->|overlap| OV[OverlapForm]
  EF -->|pncJunction| PNC[PNCJunctionForm]
  EF -->|junction / parkingSpace / stopSign / area / barrierGate| SFM[editable simple forms]
  EF -->|crosswalk / speedBump / yieldSign / clearArea / rsu / speedControl / parkingLot| RO[readOnly.tsx summary forms]
  EF -->|drawing primitives| DF[DrawingForm]
  GPE --> GPM[geometryPointsModel]
  RF --> RFM[roadFormModel]
  OV --> OVM[overlapModel]
  SIG --> SFM2[signalFormModel]
```

## EntityForm dispatcher

```ts
export function EntityForm({ entity }: { entity: MapEntity }): JSX.Element;
```

`FORM_RENDERERS` 覆盖：

| `entityType`                                                  | 表单组件                                                                   |
| ------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `lane`                                                        | `LaneForm`（`SchemaForm` + `OverlapIdsField` + `MapGeometryPointsEditor`） |
| `junction`                                                    | `JunctionForm`                                                             |
| `parkingSpace`                                                | `ParkingSpaceForm`                                                         |
| `signal`                                                      | `SignalForm`                                                               |
| `stopSign`                                                    | `StopSignForm`                                                             |
| `road`                                                        | `RoadForm`                                                                 |
| `pncJunction`                                                 | `PNCJunctionForm`                                                          |
| `overlap`                                                     | `OverlapForm`                                                              |
| `area`                                                        | `AreaForm`                                                                 |
| `barrierGate`                                                 | `BarrierGateForm`                                                          |
| `crosswalk`                                                   | `CrosswalkForm`                                                            |
| `speedBump`                                                   | `SpeedBumpForm`                                                            |
| `yieldSign`                                                   | `YieldSignForm`                                                            |
| `clearArea`                                                   | `ClearAreaForm`                                                            |
| `rsu`                                                         | `RSUForm`                                                                  |
| `parkingLot`                                                  | `ParkingLotForm`                                                           |
| `speedControl`                                                | `SpeedControlForm`                                                         |
| 其余（polyline / bezier / arc / rect / polygon / catmullRom） | `DrawingForm`                                                              |

`EntityForm` 外层 `<fieldset>` 在对应图层被锁定时设置 `disabled`、`aria-disabled` 与 `opacity-60`，并通过 `title` 显示 `inspector.layerLocked`。

## 通用字段与几何编辑器

### `EntityIdField`

```ts
export function EntityIdField({ entityId }: { entityId: string }): JSX.Element;
```

- 受控文本输入，**失焦或 Enter 提交**，每次重命名只产生一个 zundo 历史项。
- 提交走 `submitEntityIdChange` → `mapStore.renameEntity`（原子校验 + key 移动 + 引用级联）；成功后向 FSM 发送 `SELECT_ENTITY` 保持选中新 id。
- 失败时显示 `role="alert"` 错误；Esc 恢复当前 id。
- 所有实体表单（包括只读摘要表单与 PNCJunction / Overlap）都以它渲染 ID 行。

### `OverlapIdsField`

```ts
export function OverlapIdsField({ entity }: { entity: MapEntity }): JSX.Element;
```

- 逗号或空白分隔的 `overlapIds` 文本输入，`data-testid="map-overlap-ids"`。
- 本地草稿允许输入尾部逗号等中间态；解析去重后立即 `updateEntity` 写回。
- 实体没有 `overlapIds` 字段时渲染空列表且不写回。

### `GeometryPointsEditor` / `CurveListEditor`

```ts
export interface GeometryPointsView {
  kind: 'lane' | 'polygon' | 'line';
  points: GeoPoint[];
  minPoints: number;
  closed: boolean;
  curveCount: number;
}

export interface GeometryPointsEditorProps {
  view: GeometryPointsView;
  testIdPrefix?: string; // 默认 'map-geometry'
  label?: string;
  defaultOpen?: boolean;
  onChangePoint: (index: number, axis: 'x' | 'y', value: number) => void;
  onAddPoint: () => void;
  onRemovePoint: (index: number) => void;
}
export function GeometryPointsEditor(props: GeometryPointsEditorProps): JSX.Element;

export interface CurveListEditorProps {
  curves: readonly Curve[];
  testIdPrefix: string;
  label: string;
  defaultOpen?: boolean;
  onChangeCurvePoints: (curveIndex: number, points: GeoPoint[]) => void;
  onAddCurve: () => void;
  onRemoveCurve: (curveIndex: number) => void;
}
export function CurveListEditor(props: CurveListEditorProps): JSX.Element;

export function MapGeometryPointsEditor({ entity }: { entity: MapEntity }): JSX.Element | null;
```

`GeometryPointsEditor` 是 `<details>` 折叠容器，渲染 `#i` 行的 `x`/`y` 数值输入、删除按钮与添加顶点按钮；顶点数不大于 `minPoints` 时删除按钮禁用。

testid：

| testid                          | 说明                                      |
| ------------------------------- | ----------------------------------------- |
| `<prefix>-points`               | 折叠容器                                  |
| `<prefix>-point-<index>-<axis>` | 顶点坐标输入（`axis` 为 `x` / `y`）       |
| `<prefix>-remove-point-<index>` | 删除顶点按钮                              |
| `<prefix>-add-point`            | 添加顶点按钮                              |
| `<prefix>-list`                 | `CurveListEditor` 容器                    |
| `<prefix>-curve-<index>`        | 第 i 条 curve 卡片                        |
| `<prefix>-<index>-points`       | 该 curve 内的 `GeometryPointsEditor` 容器 |
| `<prefix>-remove-curve-<index>` | 删除第 i 条 curve                         |
| `<prefix>-add-curve`            | 添加 curve                                |

`MapGeometryPointsEditor` 读取当前实体类型对应的视图，并在每次提交前从 `useMapStore.getState()` 读取实时实体，避免连续编辑 x/y 时被旧 props 覆盖。不同实体使用的前缀：

| 实体/子结构                                  | testid 前缀                                                   |
| -------------------------------------------- | ------------------------------------------------------------- |
| 默认（lane 中心线、polygon/line 实体主几何） | `map-geometry`                                                |
| lane 左/右边界曲线                           | `lane-boundary-left` / `lane-boundary-right`                  |
| lane 左/右 samples                           | `lane-samples-left` / `lane-samples-right`                    |
| lane 左/右 road samples                      | `lane-samples-left-road` / `lane-samples-right-road`          |
| road 边界 outer 边                           | `road-boundary-<section>-outer-edge-<edge>`                   |
| road 边界 hole 边                            | `road-boundary-<section>-hole-<hole>-edge-<edge>`             |
| overlap region 多边形                        | `overlap-region-<region>-polygon-<polygon>`                   |
| signal stop lines                            | `signal-stop-lines`（curve 前缀 `signal-stop-lines-<index>`） |
| stopSign stop lines                          | `stop-sign-stop-lines`                                        |
| yieldSign stop lines                         | `yield-sign-stop-lines`                                       |
| barrierGate stop lines                       | `barrier-gate-stop-lines`                                     |
| speedBump position curves                    | `speed-bump-position`                                         |

lane samples 额外使用：`<prefix>-s-<index>`、`<prefix>-width-<index>`、`<prefix>-remove-<index>`、`<prefix>-add`。

### `geometryPointsModel`

```ts
export type GeometryPointsKind = 'lane' | 'polygon' | 'line';
export type LaneSide = 'left' | 'right';
export type LaneSampleKey = 'leftSamples' | 'rightSamples' | 'leftRoadSamples' | 'rightRoadSamples';

export function openPolygonPoints(points: readonly GeoPoint[]): GeoPoint[];
export function closePolygonPoints(points: readonly GeoPoint[]): GeoPoint[];
export function pointSignature(point: GeoPoint): string;
export function getLaneBoundaryPointsView(lane: LaneEntity, side: LaneSide): GeometryPointsView;
export function applyLaneBoundaryPoints(
  lane: LaneEntity,
  side: LaneSide,
  points: readonly GeoPoint[],
): LaneEntity;
export function getLaneSamples(lane: LaneEntity, key: LaneSampleKey): LaneSampleAssociation[];
export function applyLaneSamples(
  lane: LaneEntity,
  key: LaneSampleKey,
  samples: readonly LaneSampleAssociation[],
): LaneEntity;
export function addLaneSample(
  samples: readonly LaneSampleAssociation[],
  defaultWidth?: number,
): LaneSampleAssociation[];
export function removeLaneSample(
  samples: readonly LaneSampleAssociation[],
  index: number,
): LaneSampleAssociation[] | null;
export function getGeometryPointsView(entity: MapEntity): GeometryPointsView | null;
export function applyGeometryPoints(entity: MapEntity, points: readonly GeoPoint[]): MapEntity;
export function addGeometryPoint(view: Pick<GeometryPointsView, 'kind' | 'points'>): GeoPoint[];
export function removeGeometryPoint(
  points: readonly GeoPoint[],
  index: number,
  minPoints: number,
): GeoPoint[] | null;
export function replaceCurvePoints(
  curves: readonly Curve[],
  index: number,
  points: readonly GeoPoint[],
): Curve[] | null;
export function appendDefaultCurve(curves: readonly Curve[]): Curve[];
export function removeCurveAt(curves: readonly Curve[], index: number): Curve[] | null;
```

语义要点：

- **lane**：主视图编辑 `centralCurve` 顶点（至少 2 点），重建 segment 的 `startPosition` / `heading` / `length`，并经 `applyDerive` 重新派生未钉住的边界/samples；被 `_userOverrides` 钉住的边界或 samples 保持原值。
- **lane 边界**：`applyLaneBoundaryPoints` 用 `pointsToCurve` 重建边界曲线与 `length`，并把 `<side>Boundary.curve` / `.length` 加入 `_userOverrides`，后续中心线编辑不会覆盖手工边界。
- **lane samples**：`applyLaneSamples` 复制 `{s,width}` 列表并把 sample key 加入 `_userOverrides`；`addLaneSample` 按上一条间距延伸，空列表创建 `{s:0,width:默认半宽}`；`removeLaneSample` 允许删空列表。
- **polygon**：覆盖 junction / pncJunction / parkingSpace / crosswalk / clearArea / area / parkingLot / speedControl。编辑时暴露去重后的 distinct 顶点（闭合环去掉首尾重复），写回时按元素闭合约定调用 `closePolygonPoints`（parkingSpace 保持开放环），至少 3 点。
- **line**：覆盖 stopSign / yieldSign / speedBump / barrierGate 的首条 curve（stopLines / position；barrierGate 无 stopLine 时回退 polygon）。无 curve 时创建首条 curve 或 polygon；有 curve 时经 `setAllEditPoints` 写回。
- `addGeometryPoint`：polygon 在闭合边中点插入新顶点；line 沿末段方向延伸一个段长；空列表返回 `{x:0,y:0}`。
- `replaceCurvePoints` 对无变化返回 `null`；`appendDefaultCurve` 沿最后一条曲线方向追加 2 点直线；`removeCurveAt` 越界返回 `null`。

## LaneForm

```ts
export function LaneForm({ entity }: { entity: LaneEntity }): JSX.Element;
```

组合 `SchemaForm(LaneInspectorSchema)` + `OverlapIdsField` + `MapGeometryPointsEditor`。同时 re-export：

```ts
laneFormValuesFromEntity(entity); // 给 useDrawCommit / 测试使用
diffLaneFormAgainstEntity(form, entity);
shouldPersistLaneForm(form, entity);
```

`MapGeometryPointsEditor` 对 lane 渲染：中心线（`map-geometry`）、左右边界（`lane-boundary-left/right`，默认展开）与四组 samples（`lane-samples-*`，默认展开）。

## RoadForm

```ts
export function RoadForm({ entity }: { entity: RoadEntity }): JSX.Element;
```

`RoadForm` 由 react-hook-form 管理 `type`，其余结构编辑通过 `roadFormModel` 的纯函数并调用 `applyEntitiesAsync([[id, next]], { preserveDerived: true })` 写回，避免 road 边界派生覆盖手工编辑的 outer/hole 边与 laneIds 重命名。

`roadFormModel` 导出：

```ts
export const roadEdgeTypeOptions: readonly ['UNKNOWN', 'NORMAL', 'LEFT_BOUNDARY', 'RIGHT_BOUNDARY'];
export type RoadEdgeType = BoundaryEdge['type'];
export function roadFormValuesFromEntity(entity: RoadEntity): RoadFormValues;
export function applyRoadFormValuesToEntity(
  entity: RoadEntity,
  value: Partial<RoadFormValues>,
): RoadEntity | null;
export function updateRoadSectionId(road, sectionIndex, id): RoadEntity;
export function addRoadSection(road): RoadEntity;
export function removeRoadSection(road, sectionIndex): RoadEntity;
export function updateRoadSectionLaneId(road, sectionIndex, laneIndex, laneId): RoadEntity;
export function addRoadSectionLane(road, sectionIndex): RoadEntity;
export function removeRoadSectionLane(road, sectionIndex, laneIndex): RoadEntity;
export function updateRoadJunctionId(road, raw: string): RoadEntity;
export function ensureRoadSectionBoundary(road, sectionIndex): RoadEntity;
export function removeRoadSectionBoundary(road, sectionIndex): RoadEntity;
export function addRoadOuterEdge(road, sectionIndex): RoadEntity;
export function removeRoadOuterEdge(road, sectionIndex, edgeIndex): RoadEntity;
export function updateRoadOuterEdgeType(road, sectionIndex, edgeIndex, type): RoadEntity;
export function updateRoadOuterEdgePoints(road, sectionIndex, edgeIndex, points): RoadEntity;
export function addRoadHole(road, sectionIndex): RoadEntity;
export function removeRoadHole(road, sectionIndex, holeIndex): RoadEntity;
export function addRoadHoleEdge(road, sectionIndex, holeIndex): RoadEntity;
export function removeRoadHoleEdge(road, sectionIndex, holeIndex, edgeIndex): RoadEntity;
export function updateRoadHoleEdgeType(road, sectionIndex, holeIndex, edgeIndex, type): RoadEntity;
export function updateRoadHoleEdgePoints(
  road,
  sectionIndex,
  holeIndex,
  edgeIndex,
  points,
): RoadEntity;
```

UI testid：

| testid                                       | 说明                                               |
| -------------------------------------------- | -------------------------------------------------- |
| `road-section-<i>`                           | 第 i 个 section 卡片                               |
| `road-section-<i>-id`                        | section id 输入                                    |
| `road-section-<i>-remove`                    | 删除 section                                       |
| `road-section-<i>-lane-<j>`                  | 第 j 个 laneId 输入                                |
| `road-section-<i>-remove-lane-<j>`           | 删除 laneId                                        |
| `road-section-<i>-add-lane`                  | 追加空 laneId                                      |
| `road-add-section`                           | 添加 section（`nextSubId(SUB_PREFIX.section, …)`） |
| `road-junction-id`                           | junctionId 输入（空串写为 `null`）                 |
| `road-section-<i>-add-boundary`              | 创建空 boundary（outerPolygon 空边 + holes 空）    |
| `road-boundary-<i>`                          | boundary 容器                                      |
| `road-section-<i>-remove-boundary`           | 删除 section 的 boundary                           |
| `road-boundary-<i>-add-outer-edge`           | 追加 outer 边（默认 NORMAL 2 点直线）              |
| `road-boundary-<i>-add-hole`                 | 追加空 hole                                        |
| `road-boundary-<i>-hole-<h>`                 | 第 h 个 hole 容器                                  |
| `road-boundary-<i>-remove-hole-<h>`          | 删除 hole                                          |
| `road-boundary-<i>-hole-<h>-add-edge`        | 追加 hole 边                                       |
| `road-boundary-<i>-outer-edge-<e>-edge`      | outer 边编辑器容器                                 |
| `road-boundary-<i>-outer-edge-<e>-type`      | outer 边类型下拉                                   |
| `road-boundary-<i>-outer-edge-<e>-remove`    | 删除 outer 边                                      |
| `road-boundary-<i>-hole-<h>-edge-<e>-edge`   | hole 边编辑器容器                                  |
| `road-boundary-<i>-hole-<h>-edge-<e>-type`   | hole 边类型下拉                                    |
| `road-boundary-<i>-hole-<h>-edge-<e>-remove` | 删除 hole 边                                       |
| `road-boundary-<i>-outer-edge-<e>-points` 等 | 每条边内嵌 `GeometryPointsEditor`（前缀同容器）    |

## OverlapForm

```ts
export function OverlapForm({ entity }: { entity: OverlapEntity }): JSX.Element;
```

`OverlapForm` 包含四个区块：

1. **Participants**：参与者行（`overlap-object-<i>`），可改类型（`overlap-object-<i>-type`）、对象 id（`-id`）、lane 的 `startS` / `endS` / `regionOverlapId`、crosswalk 的 `regionOverlapId`，可删除（`-remove`）与添加（`overlap-add-object`）。
2. **Lane Semantics**：lane × lane 参与者 toggle `is_merge`（`overlap-object-<i>-is-merge`）；手工切换写入 `_userOverrides` 路径 `objects.<i>.laneOverlapInfo.isMerge` 并显示 pinned 状态，可释放覆盖恢复自动推断。
3. **Region Overlaps**（存在 region 时渲染）：region 几何 pin / release（`_userOverrides += 'regionOverlaps'`）；每个 region 卡片（`overlap-region-<i>`）显示摘要，支持修改 region id（`overlap-region-<i>-id`，同步更新引用该 id 的 lane/crosswalk 对象，冲突或空 id 忽略）、删除（`overlap-region-<i>-remove`）、添加多边形（`overlap-region-<i>-add-polygon`）、添加 region（`overlap-add-region`）。
4. **多边形编辑**：每个多边形卡片 `overlap-region-<i>-polygon-<j>`，含 `GeometryPointsEditor`（前缀相同）与删除按钮 `overlap-region-<i>-polygon-<j>-remove`；至少 3 个 distinct 顶点，闭合环按首尾重复写回。

`overlapModel` 导出：

```ts
export const overlapObjectTypeOptions: readonly [...];
export type OverlapObjectType = ObjectOverlapInfo['objectType'];
export function shortId(id: string): string;
export function describeObject(o: ObjectOverlapInfo): string;
export function makeOverlapObject(objectType: OverlapObjectType, objectId: string, regionOverlapId?: string): ObjectOverlapInfo;
export function addOverlapObject(entity: OverlapEntity): OverlapEntity;
export function changeOverlapObjectType(entity: OverlapEntity, index: number, objectType: OverlapObjectType): OverlapEntity;
export function updateOverlapObjectId(entity: OverlapEntity, index: number, raw: string): OverlapEntity;
export function updateLaneOverlapS(entity: OverlapEntity, index: number, field: 'startS' | 'endS', value: number | undefined): OverlapEntity;
export function updateLaneOverlapRegionId(entity: OverlapEntity, index: number, raw: string): OverlapEntity;
export function updateCrosswalkRegionId(entity: OverlapEntity, index: number, raw: string): OverlapEntity;
export function removeOverlapObject(entity: OverlapEntity, index: number): OverlapEntity;
export function applyLaneMergeOverride(entity: OverlapEntity, objectIndex: number, isMerge: boolean): OverlapEntity;
export function releaseLaneMergeOverride(entity: OverlapEntity, objectIndex: number): OverlapEntity;
export function pinRegionOverlaps(entity: OverlapEntity): OverlapEntity;
export function releaseRegionOverlaps(entity: OverlapEntity): OverlapEntity;
export function addRegionOverlap(entity: OverlapEntity): OverlapEntity;
export function updateRegionOverlapId(entity: OverlapEntity, regionIndex: number, rawId: string): OverlapEntity;
export function removeRegionOverlap(entity: OverlapEntity, regionIndex: number): OverlapEntity;
export function addRegionPolygon(entity: OverlapEntity, regionIndex: number): OverlapEntity;
export function removeRegionPolygon(entity: OverlapEntity, regionIndex: number, polygonIndex: number): OverlapEntity;
export function updateRegionPolygonPoints(entity: OverlapEntity, regionIndex: number, polygonIndex: number, points: readonly GeoPoint[]): OverlapEntity;
```

`overlapModel` 的 region 修改（id / 多边形 / 增删）都会自动写入 `REGION_OVERLAPS_OVERRIDE_PATH`，使后续 reconcile 保留手工几何。`removeOverlapObject` 会同步重映射 `_userOverrides` 中后续索引的 `isMerge` 路径。`overlapOverrides.ts` 提供 `withOverride` / `clearOverride` 与 `REGION_OVERLAPS_OVERRIDE_PATH`。

## SignalForm

```ts
export function SignalForm({ entity }: { entity: SignalEntity }): JSX.Element;
```

`SignalForm` 组合：

- 属性区：`EntityIdField`、`type` 下拉（`signalTypeOptions`）、overlap 计数与 `OverlapIdsField`。
- `CurveListEditor`（`signal-stop-lines`）：编辑 `stopLines` 的每条 curve 顶点，支持增删 curve。
- **Subsignals**：每行 `signal-subsignal-<i>`，含 id 输入（`-id`）、类型下拉（`-type`）、location 三轴数值输入（`signal-subsignal-<i>-location-<x|y|z>`；空串写为 `undefined`）与只读 `z` 摘要；提供「Regenerate from stop line」按钮调用 `regenerateSignalGeometry`。
- **SignInfo**：`signInfoTypeOptions` 复选列表（仅正向标记 `NO_RIGHT_TURN_ON_RED`；`None` 通过不勾选表示，不接受为可写选项）。

`signalFormModel` 导出：

```ts
export type SignInfoFlag = (typeof signInfoTypeOptions)[number];
export function signalFormValuesFromEntity(entity: SignalEntity): SignalFormValues;
export function applySignalFormValuesToEntity(
  entity: SignalEntity,
  value: Partial<SignalFormValues>,
): SignalEntity | null;
export function applySignalSubsignalTypeToEntity(
  entity: SignalEntity,
  index: number,
  type: SubsignalType,
): SignalEntity | null;
export function applySignalSubsignalIdToEntity(
  entity: SignalEntity,
  index: number,
  id: string,
): SignalEntity | null;
export type SubsignalLocationAxis = 'x' | 'y' | 'z';
export function applySignalSubsignalLocationToEntity(
  entity: SignalEntity,
  index: number,
  axis: SubsignalLocationAxis,
  value: number | undefined,
): SignalEntity | null;
export function updateSignalStopLinePoints(
  entity: SignalEntity,
  curveIndex: number,
  points: readonly GeoPoint[],
): SignalEntity | null;
export function addSignalStopLine(entity: SignalEntity): SignalEntity;
export function removeSignalStopLine(entity: SignalEntity, index: number): SignalEntity | null;
```

`addSignalStopLine` 基于实体锚点/朝向生成默认 stop line 并清除旧几何源；`removeSignalStopLine` 在删除最后一个 curve 时返回 `null`（调用方忽略写入）。

## 简单属性表单

`simpleForms.tsx` barrel 导出以下表单：

| 表单               | 文件               | 编辑字段与几何                                                                                           |
| ------------------ | ------------------ | -------------------------------------------------------------------------------------------------------- |
| `AreaForm`         | `area.tsx`         | `type`（`areaTypeOptions`）、`name`、`overlapIds`；`MapGeometryPointsEditor`                             |
| `BarrierGateForm`  | `barrierGate.tsx`  | `type`（`barrierGateTypeOptions`）、`overlapIds`、`stopLines`（`barrier-gate-stop-lines`）、几何点编辑器 |
| `JunctionForm`     | `junction.tsx`     | `type`（`junctionTypeOptions`）、`overlapIds`；几何点编辑器                                              |
| `ParkingSpaceForm` | `parkingSpace.tsx` | `heading`（-180..180）、`overlapIds`；开放环几何点编辑器                                                 |
| `StopSignForm`     | `stopSign.tsx`     | `type`（`stopSignTypeOptions`）、`overlapIds`、`stopLines`（`stop-sign-stop-lines`）、几何点编辑器       |
| `RoadForm`         | `road.tsx`         | 见 [RoadForm](#roadform)                                                                                 |
| `SignalForm`       | `signal.tsx`       | 见 [SignalForm](#signalform)                                                                             |

对应的 `*FormModel.ts`（`areaFormModel.ts`、`barrierGateFormModel.ts`、`junctionFormModel.ts`、`parkingSpaceFormModel.ts`、`stopSignFormModel.ts`）各自导出 `*FormValuesFromEntity` 与 `apply*FormValuesToEntity`，并通过 `useEntityForm` 同步。

## 摘要/几何编辑表单（`readOnly.tsx`）

`readOnly.tsx` 中的表单仍以摘要行展示只读属性，但已提供 ID 编辑、`overlapIds` 编辑及对应几何编辑：

| 表单               | 可编辑内容                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------- |
| `CrosswalkForm`    | ID、`overlapIds`、多边形顶点（`MapGeometryPointsEditor`）                                   |
| `SpeedBumpForm`    | ID、`overlapIds`、`position` curve 列表（`speed-bump-position`）、首条 curve 几何点         |
| `YieldSignForm`    | ID、`overlapIds`、`stopLines`（`yield-sign-stop-lines`）、首条 curve 几何点                 |
| `ClearAreaForm`    | ID、`overlapIds`、多边形顶点                                                                |
| `RSUForm`          | ID、`junctionId`（`rsu-junction-id`，空串写 `null`）、`overlapIds`（无几何）                |
| `SpeedControlForm` | ID、`name`（`speed-control-name`）、`speedLimit`（`speed-control-speed-limit`）、多边形顶点 |
| `ParkingLotForm`   | ID、`overlapIds`、多边形顶点（保持 authored 环闭合约定）                                    |

`SpeedControlForm` 与 `ParkingLotForm` 由 `EntityForm` 的 `FORM_RENDERERS` 直接分发。

## PNCJunctionForm

`pncJunction.tsx` 提供 passage group / passage 编辑：

- 属性区：`EntityIdField`、顶点计数、overlap 计数与 `OverlapIdsField`，以及 `MapGeometryPointsEditor`（多边形顶点）。
- `PassageGroupsSection`：每个 group 卡片（group id 输入 `pnc-group-<g>-id`、删除、添加 passage），每条 passage 含类型下拉与四类引用多选（lane / signal / stopSign / yieldSign）；passage id 输入 `pnc-group-<g>-passage-<p>-id`。
- 引用选择器是带搜索过滤的 combobox，候选来自 `collectPassageRefIds(entities)`；`filterPassageRefChoices` 支持按查询添加/过滤。
- 模型函数位于 `pncJunctionModel.ts`：`addPassageGroup`、`addPassageToGroup`、`removePassageFromGroup`、`removePassageGroup`、`collectPassageRefIds`、`filterPassageRefChoices`、`shortId`。

## DrawingForm 与场景表单

- `DrawingForm` 处理绘图原语：显示 ID 与顶点数（依次尝试 `points` / `anchors` / `polygon.points`）。
- `ScenarioEgoForm`、`ScenarioObstacleForm`、`ScenarioTrafficLightForm` 及 `scenarioPointEditors.tsx`、`scenarioEventsEditor.tsx`、`scenarioFormRows.tsx` 负责场景实体编辑；场景文档属性编辑见 [ScenarioPropertiesEditor](./scenario-properties-editor.md)。
- `MultiEntityForm` 处理多选实体（`data-testid="multi-inspector"` / `multi-inspector-mixed` / `multi-field-*`）。

## SchemaForm

`SchemaForm<TEntity, TFormValues>` 是 schema 驱动的表单：

1. `formValuesFromEntity(schema, entity)` 把实体转表单值。
2. `react-hook-form` 使用 `zodResolver(schema.validation)`，`mode: 'onChange'`。
3. 仅在 `entity.id` 变化时重 seed；同 id drift 通过 `diffFormAgainstEntity` cherry-pick。
4. `methods.watch(...)` 订阅并通过 `shouldPersistForm` 去重后调用 `applyFormValuesToEntity` + `mapStore.updateEntity`。
5. 按 `schema.sectionOrder` 分组渲染；`renderField` 支持 `number` 与 `enum`。

## 手写表单同步与 resolver

`formSync.ts` 提供 `useEntityForm` 与 `useEntityFormSync`，统一处理换实体 reset、同 id drift cherry-pick 与写 store 去重；`shouldSkipOptionalEnumWrite` 避免可选 enum 回退值误写。`resolver.ts` 导出 `zodResolverZ4` 包装，用于规避 `@hookform/resolvers/zod` 与 zod v4 的推断问题。

## 副作用与生命周期

```mermaid
sequenceDiagram
  participant Store as mapStore.entities
  participant Form as react-hook-form
  participant Watch as methods.watch
  participant Update as updateEntity
  Store->>Form: entity (props)
  Form->>Form: reset on entity.id change
  Form->>Form: cherry-pick same-id drift
  Form-->>Watch: change event
  Watch->>Watch: shouldPersistForm gate
  Watch->>Update: applyFormValuesToEntity → updateEntity
  Update->>Store: new immutable entities Map
  Store-->>Form: re-render with new entity
```

- 结构编辑（road / overlap / geometry points）直接读取 `useMapStore.getState()` 的实时实体并调用 `updateEntity`（road 走 `applyEntitiesAsync(..., { preserveDerived: true })`），不依赖旧 props 快照。
- `InspectorForms` 通过 `WorkspaceLayout/lazyPanels.tsx` 的 `LazyEntityForm` 懒加载。

## testid 与源码索引

| 关注点                 | 位置                                                                   |
| ---------------------- | ---------------------------------------------------------------------- |
| EntityForm dispatcher  | `InspectorForms.tsx`                                                   |
| Lane re-exports        | `InspectorForms.tsx`                                                   |
| LaneForm               | `InspectorForms/lane.tsx`                                              |
| Geometry points model  | `InspectorForms/geometryPointsModel.ts`                                |
| Geometry points editor | `InspectorForms/geometryPointsEditor.tsx`                              |
| Road form / model      | `InspectorForms/road.tsx` / `roadFormModel.ts`                         |
| Overlap form / model   | `InspectorForms/overlap.tsx` / `overlapModel.ts`                       |
| Signal form / model    | `InspectorForms/signal.tsx` / `signalFormModel.ts`                     |
| Simple forms           | `InspectorForms/{area,barrierGate,junction,parkingSpace,stopSign}.tsx` |
| Summary/geometry forms | `InspectorForms/readOnly.tsx`                                          |
| PNCJunction            | `InspectorForms/pncJunction.tsx` / `pncJunctionModel.ts`               |
| Entity ID              | `InspectorForms/entityIdField.tsx` / `entityIdFieldModel.ts`           |
| DrawingForm            | `InspectorForms/DrawingForm.tsx`                                       |
| Form sync              | `InspectorForms/formSync.ts`                                           |
| zodResolverZ4          | `InspectorForms/resolver.ts`                                           |
| Schema 定义            | `src/types/inspectorSchema.ts` / `src/utils/schemas.ts`                |

## 测试

| 文件                                                                                | 覆盖                                                                         |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `src/features/editor/components/panels/__tests__/geometryPointsEditor.ssr.test.tsx` | 顶点编辑、闭合约定、lane 中心线/边界/samples、overlapIds、line/polygon 表单  |
| `src/features/editor/components/panels/__tests__/inspectorForms.ssr.test.tsx`       | 全实体分发、ID 编辑、图层锁定、Signal/Overlap/PNCJunction/简单/摘要/场景表单 |
| `src/features/editor/components/panels/__tests__/inspectorForms.ssr.test.tsx`       | LaneForm schema 表单行为                                                     |
| `src/features/editor/components/panels/__tests__/overlapInspector.test.ts`          | Overlap 表单与 override 钉位                                                 |

## 跨页参考

- [WorkspaceLayout](./workspace-layout.md) → InspectorPanelContent → `LazyEntityForm`
- [`mapStore`](../store/map-store.md) — `updateEntity` / `renameEntity` / `applyEntitiesAsync`
- [`mapAttributesDialog`](./map-attributes-dialog.md) — 批量非几何属性编辑
- [LaneRefList](./lane-ref-list.md) — Inspector 中 lane id 跳转
- [ScenarioPropertiesEditor](./scenario-properties-editor.md) — 场景文档属性表单树
- [架构](/architecture/) — Anti-corruption layer 与表单校验约束

## 英文镜像

[/en/api/components/inspector-forms](/en/api/components/inspector-forms)
