---
title: toolbox/geometryTools — 下采样 / 派生重算 / 几何统计
description: src/core/toolbox/geometryTools.ts 的导出契约：simplifyRoadGeometry(Async)、rederiveEditableGeometry(Async)、collectGeometryStats、RDP 下采样细节、segment 元数据与 s 偏移更新、8ms 协作切片、preserveDerived 联动与测试覆盖。
---

# `toolbox/geometryTools` — 下采样 / 派生重算 / 几何统计

> 源码：`src/core/toolbox/geometryTools.ts`
> barrel：`src/core/toolbox/index.ts`（重导出全部公开函数与类型）
> 测试：`src/core/toolbox/__tests__/geometryTools.test.ts`
> UI 调用方：`src/features/editor/components/panels/ToolboxPanel.tsx`
> 相关 UI：Toolbox 的几何维护入口（`ToolboxPanel`）；批量实体属性对话框见 [MapAttributesDialog](../components/map-attributes-dialog.md)

## Purpose & Invariants

`geometryTools` 是 Toolbox 面板的纯函数后端，负责三类几何维护：

1. **下采样（simplify）**：只减少 `lane` / `road` 曲线上的点，使用 Ramer–Douglas–Peucker（RDP）在米空间以 `toleranceMeters` 为阈值丢弃点；不新增实体、不删除实体、不增删 curve/edge/segment。
2. **派生字段重算（rederive）**：对 `hasDeriveRules(entityType)` 的实体调用 `applyDerive(entity, { cause: 'editGeometry', prev: entity })`，刷新 `lane.length` / `lane.turn` / parking heading 等派生值；不改变任何几何点。
3. **几何统计（stats）**：只统计 `lane` 与 `road`，给 Toolbox 顶部指标和结果条使用。

### 不变量

- **只处理 `lane` 与 `road`**：`polyline` / `catmullRom` / `bezier` / `arc` / `rect` / `polygon` 等编辑器草稿实体不参与下采样与统计；`junction` / `signal` / `crosswalk` / `overlap` 等也不参与。
- **简化不改派生**：`simplifyLane` 明确保留 authored samples、boundaries 与 topology，不调用 `applyDerive`、不重算 `lane.length` / `turn`、不重算左右边界、不触发 overlap / road-boundary reconcile。下采样后需要「只写回几何、不重派生」时必须由 store 的 `preserveDerived: true` 配合（见下）。
- **确定性同步/异步等价**：`*Async` 版本只增加协作让出与 `onProgress` 回调，产出的 `changes` / `before` / `after` 与同步版本一致（测试断言两者相等）。
- **无变化返回原引用**：任何未简化的 curve、segment、polygon、section、entity 都返回原对象引用，`changes` 只收发生变化的实体 id。
- **tolerance 非正则 no-op**：`toleranceMeters` 先经 `Math.max(0, …)`；`<= 0` 时立即返回空 `changes` 且 `after === before`。NaN 不由本模块守卫——调用方（Toolbox）先校验 `Number.isFinite` 且 `> 0`。

## 公开导出

所有符号经 `src/core/toolbox/index.ts` 重导出：

```ts
export interface SimplifyGeometryOptions {
  toleranceMeters: number;
}

export interface GeometryToolProgress {
  processed: number;
  total: number;
}

export interface CooperativeGeometryOptions {
  onProgress?: (progress: GeometryToolProgress) => void;
}

export interface GeometryToolStats {
  entityCount: number;
  curveCount: number;
  pointCount: number;
}

export interface GeometryToolResult {
  changes: Map<string, MapEntity>;
  before: GeometryToolStats;
  after: GeometryToolStats;
}

export function simplifyRoadGeometry(
  entities: ReadonlyMap<string, MapEntity>,
  options: SimplifyGeometryOptions,
): GeometryToolResult;

export function simplifyRoadGeometryAsync(
  entities: ReadonlyMap<string, MapEntity>,
  options: SimplifyGeometryOptions & CooperativeGeometryOptions,
): Promise<GeometryToolResult>;

export function rederiveEditableGeometry(
  entities: ReadonlyMap<string, MapEntity>,
): GeometryToolResult;

export function rederiveEditableGeometryAsync(
  entities: ReadonlyMap<string, MapEntity>,
  options?: CooperativeGeometryOptions,
): Promise<GeometryToolResult>;

export function collectGeometryStats(entities: ReadonlyMap<string, MapEntity>): GeometryToolStats;
```

### `simplifyRoadGeometry(entities, { toleranceMeters })`

同步下采样入口：

1. `toleranceMeters = Math.max(0, options.toleranceMeters)`；
2. `before = collectGeometryStats(entities)`；
3. 若 `toleranceMeters <= 0` 返回 `{ changes: new Map(), before, after: before }`；
4. 遍历 `entities.values()`，跳过非 `lane` / `road`；对每个实体产出 `simplifyEntityGeometry`，引用变化才写入 `changes`；
5. `after = statsAfterChanges(before, entities, changes)`，按变化实体的 before/after 差值原地修正统计。

### `simplifyRoadGeometryAsync(entities, { toleranceMeters, onProgress? })`

协作式异步入口，供 Toolbox 不阻塞主线程地处理大图：

- `toleranceMeters <= 0` 时仍报告一次进度 `{ processed: before.entityCount, total: before.entityCount }` 并返回空变化；
- 否则通过 `runCooperativeEntityWork` 只对 `lane` / `road` 计数与处理：
  - 先统计 `total`（可处理实体数），报告 `{ processed: 0, total }`；
  - 每处理一条实体后检查耗时，若距上次切片起点达到 `SLICE_BUDGET_MS = 8ms`，报告 `{ processed, total }` 并 `await yieldToMain()`，然后重置切片起点；
  - 结束时再报告 `{ processed: total, total }`；
- `yieldToMain()` 使用 `setTimeout(0)` 而非 `scheduler.yield()`：源码注释明确说明后者在紧循环中可能抢在 paint 前恢复，导致进度遮罩不可见；
- 结果与同步版的 `changes` / `before` / `after` 完全一致。

### `rederiveEditableGeometry(entities)` / `rederiveEditableGeometryAsync(entities, options?)`

遍历满足 `hasDeriveRules(entity.entityType)` 的实体，执行：

```ts
applyDerive(entity, { cause: 'editGeometry', prev: entity });
```

- 只把引用发生变化的实体写入 `changes`（无变化实体仍保持原引用，不进 `changes`）。
- 不修改点数量，因此 `before.pointCount === after.pointCount`；但 `lane.length`、`turn`、parking heading 等派生字段会被修正。
- 异步版同样按 `hasDeriveRules` 计数并 8ms 切片，`onProgress` 语义与 `simplifyRoadGeometryAsync` 一致。
- `applyDerive` 的规则与 `_userOverrides` 钉位语义见 [elements/derive](./elements-derive.md)。

### `collectGeometryStats(entities)`

返回仅针对 `lane` 与 `road` 的统计：

| 实体类型 | `entityCount` | `curveCount`                                                                              | `pointCount`                                                  |
| -------- | ------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `lane`   | `+1`          | `+3`（`centralCurve` + `leftBoundary.curve` + `rightBoundary.curve`）                     | 三个 curve 下所有 segment 的 `lineSegment.points.length` 之和 |
| `road`   | `+1`          | 各 section 中带 `boundary` 的 `outerPolygon.edges.length` + 每个 `hole.edges.length` 之和 | 上述边界多边形每条 `edge.curve` 的点数之和                    |
| 其他     | 不计          | 不计                                                                                      | 不计                                                          |

`road` 无 `boundary` 的 section 会被跳过（贡献 0）；`lane` 的 curve 为空/无 segment 时按 0 计。统计结果用于 Toolbox 顶部 `Entities / Curves / Points` 指标与结果条（`simplifyUpdated` 的 before → after 点数）。

## 下采样算法细节

### 点集简化：`simplifyPoints` + `rdpKeep`

- `points.length <= 2` 或 `tolerance <= 0` 直接返回原数组引用。
- 坐标换算到米：以点集平均纬度 `averageLat(points)` 计算 `cosLat = cos(avgLat * π / 180)`，`xs[i] = x * cosLat * DEG_TO_M`，`ys[i] = y * DEG_TO_M`，装入 `Float64Array`；`DEG_TO_M` 来自 `core/geometry/apolloCompile/projection`（`1 / 111320` 的度→米近似），不是重投影整个实体。
- `rdpKeep(xs, ys, toleranceMeters)` 使用**显式栈**迭代 RDP，避免长折线递归爆栈：
  - 端点恒保留；`toleranceSq = toleranceMeters²`；
  - 对每个区间找最大点到线段距离平方；距离使用 clamp 到 `[0,1]` 的投影点到线段参数，线段退化（首尾相同）时退回点距离；
  - 仅当 `distSq > toleranceSq` 时视为最大偏离（严格大于，等于阈值不强制保留）；找到后标记该点并把 `[start, idx]`、`[idx, end]` 压栈；
  - 无点超过阈值时 `furthestIndex = -1`，区间结束。
- 若 `keep` 中所有点都为 1（没有任何点被丢弃），返回原 points 数组引用以便上层判定 `changed = false`；否则按原顺序过滤出保留点的新数组。
- 复杂度：最坏 O(n²)（RDP 经典最坏）；每个 curve 分配两个 `Float64Array` + 一个 `Uint8Array`，对 2 万级点曲线通常几十毫秒～百毫秒量级，因此 Toolbox 走异步分片。

### lane 简化：`simplifyLane`

依次简化 3 条 curve：`centralCurve`、`leftBoundary.curve`、`rightBoundary.curve`：

- 只有曲线真的发生变化（`changed === true`）才替换对应 curve；三条都没变化时返回原 `lane` 引用。
- 返回的新 lane 只覆盖发生变化的 curve（`leftBoundary` / `rightBoundary` 不变时保留原子对象），**不更新** `lane.length`、`lane.turn`、`leftBoundary.length`、`rightBoundary.length`、samples 或 row 边界。
- 下采样只减少点数，保留作者写的 samples / boundaries / topology，而不是重新派生它们。

### road 简化：`simplifyRoad`

对每个 `section`：

- 无 `boundary` 的 section 原样返回；
- 分别简化 `boundary.outerPolygon` 和每个 `boundary.holes[i]`（`simplifyBoundaryPolygon` 逐个简化 `edges[k].curve`，只替换变化的 edge）；
- 只有 outer 或任意 hole 发生变化才创建新 section；所有 section 都没变化时返回原 `road` 引用；
- hole 单独变化也会触发整个 section/road 的新引用（测试 `updates road boundary summaries when only a hole polygon simplifies`）。

### curve / segment 元数据与 `s` 级联更新

`simplifyCurve(curve, tolerance)` 逐个处理 `curve.segments`，维护累计 `cumulativeS`：

| 字段                 | 仅当原字段 `!== undefined` 时更新     | 新值                                                                      |
| -------------------- | ------------------------------------- | ------------------------------------------------------------------------- |
| `lineSegment.points` | 总是（若点集变化）                    | 简化后的 `points`                                                         |
| `startPosition`      | `segment.startPosition !== undefined` | `points[0] ?? 原 startPosition`                                           |
| `length`             | `segment.length !== undefined`        | `polylineLengthMeters(simplifiedPoints)`                                  |
| `heading`            | `segment.heading !== undefined`       | `headingFromPoints(points, 原 heading)`；首尾投影相同/不足 2 点时回退原值 |
| `s`                  | `segment.s !== undefined`             | 当前 `cumulativeS`（前面所有 segment 简化后长度的累计）                   |

- 即使某 segment 的**点没有变化**，只要它前面有 segment 的 `changed` 为真、自身 `s !== undefined` 且 `s !== cumulativeS`，也会更新 `s` 并标记 `changed`（`segmentWithMaybeUpdatedS`），确保下游 segment 的弧长偏移不会因前段缩点而错位。
- `headingFromPoints` 用首尾点的平均纬度 `cosLat` 经 `projectPoint` 投到局部平面后 `atan2(dy, dx)`；因此水平线简化后 heading 仍为 0，斜线会按新端点重新计算（不是按任意中间点）。
- `cumulativeS` 的段长度：若本段点变化则用简化后 `polylineLengthMeters`，若未变化则用原始点集 `polylineLengthMeters`（数值不变）。
- curve 内任一 segment `changed` 时，整个 curve 替换为新 `{ segments }`；否则返回原 curve 引用。

## `preserveDerived` 联动（重要）

`geometryTools` 本身**不写 store**，它只返回 `changes`。Toolbox 的调用路径是：

```ts
// ToolboxPanel.tsx:333-365
const result = await simplifyRoadGeometryAsync(entities, { toleranceMeters, onProgress });
if (result.changes.size === 0) {
  /* 显示 noPointsToSimplify */
}
const changed = await useMapStore.getState().applyEntitiesAsync(result.changes, {
  preserveDerived: true,
  onProgress,
});
```

为什么必须带 `preserveDerived: true`：

- 普通 `applyEntitiesAsync` 会跑完整 `applyMapMutationAsync` 流水线：lane topology reconcile → overlap reconcile（incremental）→ road boundary reconcile → 失效变更 lane 缓存。对于下采样后的 lane/road 几何，这会重新派生边界/采样/拓扑并触发 overlap / road-boundary 变化的副作用，导致与下采样参考目标（canonical target）的实体计数、ID、道路分组、拓扑、overlap 出现差异。
- `preserveDerived: true` 分支只把 `changes`（已由上一步 `simplify*` 生成的新实体）直接写入 `entities`，跳过上述 topology / overlap / road-boundary 派生；同时**显式重置三个全局缓存**：
  - `resetSharedSpatialIndex()`（共享 RBush 空间索引重置）
  - `clearLaneArcLengthCache()`（lane 弧长缓存清空）
  - `resetLaneTopologyCache()`（lane 拓扑缓存重置）
- 该路径仍通过 `assertEditable('updateEntities')` 守卫，只读时返回 `'blocked'`；仍走一次 zundo 事务，可整体撤销；`onProgress` 只在写回后调用一次 `onProgress(1)`（无变化/空 batch 也调用 1）。
- Toolbox 的「Recompute derived fields」使用 `applyEntitiesAsync(result.changes, { onProgress })`，**不带** `preserveDerived`，因为它的目的就是重新派生；而「Apply simplification」必须带 `preserveDerived: true`。语义细节见 [`mapStore`](../store/map-store.md)。

## 进度与分片协作

两个 `*Async` 函数共享 `runCooperativeEntityWork`：

- `processed` / `total` 是**实体数**而非点数；
- 处理循环前会先遍历一次实体表计算 `total`；
- 每处理一个符合谓词的实体后才检查切片预算，预算耗尽即回调进度并 `await new Promise(resolve => setTimeout(resolve, 0))`；
- 进度回调顺序：`{0,total}` → 若干中间 `{processed,total}` → `{total,total}`；同步函数没有进度回调；
- Toolbox 将这 0..1 的分片进度映射到 taskProgressStore 的总进度：simplify 的几何计算占 `0.05..0.60`，store 写回占 `0.60..1.0`；rederive 的几何计算占 `0.05..0.55`，写回占 `0.55..1.0`；overlap 走 worker 并发 `0.05..0.95`。

## 示例

```ts
import {
  collectGeometryStats,
  simplifyRoadGeometry,
  simplifyRoadGeometryAsync,
} from '@/core/toolbox';
import { useMapStore } from '@/store/mapStore';

// 1. 同步调用：适合小图 / 测试
const entities = useMapStore.getState().entities;
const result = simplifyRoadGeometry(entities, { toleranceMeters: 0.25 });
console.log(result.before.pointCount, '→', result.after.pointCount);

// 2. Toolbox 语义：下采样后保留派生字段
await useMapStore.getState().applyEntitiesAsync(result.changes, {
  preserveDerived: true,
  onProgress: (fraction) => console.log('apply', fraction),
});

// 3. 大开图的分片下采样（带进度）
const asyncResult = await simplifyRoadGeometryAsync(useMapStore.getState().entities, {
  toleranceMeters: 0.25,
  onProgress: ({ processed, total }) => console.log(`${processed}/${total}`),
});
```

```ts
import { rederiveEditableGeometryAsync } from '@/core/toolbox';

// 修正导入/编辑后过期的派生字段（例如 stale lane.length = 999）
const derived = await rederiveEditableGeometryAsync(useMapStore.getState().entities, {
  onProgress: ({ processed, total }) => console.log(`${processed}/${total}`),
});
// Toolbox 的「Recompute derived fields」不带 preserveDerived：
await useMapStore.getState().applyEntitiesAsync(derived.changes);
```

```ts
// 统计仅覆盖 lane / road；草稿 polyline 不计入
const stats = collectGeometryStats(useMapStore.getState().entities);
// { entityCount, curveCount, pointCount }
```

## 边界与限制

- **只下采样不重建**：不增删 lane/road 的 segment 或 boundary edge，不改变实体数量；`curveCount` 在 simplify 后保持不变，`pointCount` 单调不增。
- **两段式处理**：lane 的三条 curve 独立简化；`lane.length` 等派生值不会因下采样自动更新（这是为保持 authored 数据的预期行为）。若确实需要刷新派生字段，请单独运行 `rederive*`。
- **`s` 偏移仅在前段变化时重算**：如果前段没有变化，后续段即使保留 `s` 与原值一致（因为前段长度未变）；如果首段变化，后续所有定义了 `s` 的 segment 都按新的累计长度重写 `s`（不论自身点是否变化）。
- **heading 重算依赖首尾点**：端点相同（退化/闭合）或点数 < 2 时保留原 `heading`。
- **不校验 NaN tolerance**：`Math.max(0, NaN)` 仍为 NaN，`toleranceMeters <= 0` 为 false；UI 层已用 `Number.isFinite(parsedTolerance) && parsedTolerance > 0` 守卫，纯函数调用方需自行保证有限正数。
- **统计不看 `overlap`**：`entityCount` 是 lane/road 数，不是地图全部实体数；Toolbox 顶部指标因此可能小于状态栏/大纲实体总数。
- **极长曲线内存**：每个 curve 临时分配 `Float64Array`×2 + `Uint8Array` 长度等于点数；超大图用 `*Async` 分片避免长时间阻塞主线程。

## 测试覆盖

测试文件 `src/core/toolbox/__tests__/geometryTools.test.ts`（vitest）：

| 用例                            | 断言点                                                                                                             |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| barrel 重导出                   | `src/core/toolbox` 导出与 `geometryTools` 同函数引用                                                               |
| tolerance 为 0 / 负数           | 空 changes，`after === before`                                                                                     |
| 统计只计 lane/road              | lane 记 1 实体 / 3 曲线 / 6 点；`polyline` 被忽略                                                                  |
| lane + road 下采样              | 2 实体变更；点数 12 → 8；lane centralCurve 与 road outerPolygon 点数从 3 → 2                                       |
| 阈值内保留必要点                | 10 m 偏移 2 m 的中间点在 tolerance 0.5 下不丢，无 changes                                                          |
| 2 点曲线 / 未支持实体不标记变更 | `changes.size === 0`，before/after 相同                                                                            |
| road hole 边界简化              | outer 与 hole 同时简化；hole 单独简化也会更新 section/road 引用并修正 after 统计                                   |
| segment 元数据与下游 `s`        | 多段 lane：首段 `startPosition` 更新为 `points[0]`、`length` 变小、`heading` 保持 0、第二段 `s` 重算为第一段新长度 |
| 退化端点 heading fallback       | 首尾相同保留原 heading 0                                                                                           |
| 非水平端点 heading 重算         | 简化后 heading > 0                                                                                                 |
| rederive 只改派生字段           | `lane.length` 999 → 约 20；前后 pointCount 不变                                                                    |
| 无 boundary 的 road             | 无 changes，统计 `{entityCount:1, curveCount:0, pointCount:0}`                                                     |
| `*Async` 与同步一致并报进度     | simplifyAsync / rederiveAsync 的 changes/before/after 与同步版相等；进度首项 `{0,total}`、末项 `{total,total}`     |

Toolbox 层测试（`src/features/editor/components/panels/__tests__/toolboxSearch.ssr.test.tsx`、`toolbox.e2e.spec.tsx`）额外验证：空地图/实体统计渲染、tolerance 输入与按钮禁用、简化后点数下降且实体数不变（实现走 `simplifyRoadGeometryAsync` + `applyEntitiesAsync(..., { preserveDerived: true })`）、只读 license 拦截写回、undo 恢复简化前 geometry stats，以及无变化时不触发 mutation。

## Toolbox 面板入口

`ToolboxPanel` 在同一面板中提供三类几何维护与批量属性入口：

- 简化 / 派生重算 / Overlap 重算按钮分别调用 `simplifyRoadGeometryAsync`、`rederiveEditableGeometryAsync` 与 `recomputeOverlapsAsync`；
- 实体属性按钮 `toolbox-map-attributes` 打开 [MapAttributesDialog](../components/map-attributes-dialog.md)，由 `mapStore.applyBulkAttributes(type, tsv)` 原子提交非几何属性（同样跳过派生流水线并重置三个全局缓存）；
- 只读许可或渲染阻塞时，Toolbox 按钮进入禁用态；store 侧仍由 `assertEditable` 守卫。

## 相关链接

- [core/ 层概览](./index.md)
- [elements/derive](./elements-derive.md) — `hasDeriveRules` / `applyDerive` 与 `_userOverrides` 钉位语义
- [`mapStore`](../store/map-store.md) — `applyEntitiesAsync`（含 `preserveDerived` 与缓存重置）、`updateEntities` 与 `applyBulkAttributes`
- [MapAttributesDialog](../components/map-attributes-dialog.md) — Toolbox 的批量实体属性对话框
- [下采样与批量属性](../../guide/map-downsampling-and-attributes.md) — 用户流程与操作指南
- [精确复刻与验收](../../guide/exact-retrace-and-verification.md) — 全量重绘/导出/比对结果
- [精确复刻管线](../../architecture/exact-retrace-pipeline.md) — 架构与数据流
- [英文镜像](/en/api/core/toolbox-geometry-tools)
