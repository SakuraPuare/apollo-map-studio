---
title: Store / Map
description: src/store/mapStore.ts — entities Map + zundo undo + cascade delete + topology + overlap reconcile
---

# Store / Map

`src/store/mapStore.ts` 是 Apollo Map Studio 的地图实体状态层。它把
Apollo HD-map 的 18 种实体类型与编辑器内部的 6 种基础绘制图形统一收口
到单一的 `Map<id, MapEntity>`，并把 zundo 撤销、级联引用清理、lane
拓扑重算、overlap reconcile 全部串在同一个 immer producer 里，形成
**一次 mutation = 一个 zundo 事务**的闭环。

## 模块边界

| Store            | 范围                                                             | 是否进 zundo                               |
| ---------------- | ---------------------------------------------------------------- | ------------------------------------------ |
| `mapStore`       | 实体表 (Map<id, MapEntity>)                                      | 是（`partialize: { entities }`）           |
| `apolloMapStore` | `header` / `bounds` / `info` / `lastError` / `includeEditorMeta` | 否（导入上下文与导出开关，与编辑历史解耦） |
| `uiStore`        | grid / snap / cursor / layerStates / currentZoom                 | 否（UX 偏好）                              |
| `settingsStore`  | historyLimit / mapZoom / laneHalfWidth                           | 否（用户偏好持久化到 localStorage）        |

## 类型签名

```ts
import { create } from 'zustand';
import type { MapEntity } from '@/types/entities';
import type { ParentTarget, ReparentResult } from '@/lib/entityOps';

interface MapState {
  entities: Map<string, MapEntity>;
}

interface MapActions {
  addEntity(entity: MapEntity): void;
  addEntities(entities: Iterable<MapEntity>): void;
  updateEntity(id: string, entity: MapEntity): void;
  updateEntities(changes: Iterable<readonly [string, MapEntity]>): number;
  applyEntitiesAsync(
    changes: Iterable<readonly [string, MapEntity]>,
    options?: { onProgress?: (fraction: number) => void; preserveDerived?: boolean },
  ): Promise<number | 'stale' | 'blocked'>;
  removeEntity(id: string): void;
  renameEntity(id: string, newId: string): RenameEntityResult;
  reparentEntity(childId: string, target: ParentTarget): ReparentResult;
  batchImport(entities: MapEntity[]): void;
  replaceImportedEntities(entities: MapEntity[]): void;
  replaceImportedEntityMap(entities: Map<string, MapEntity>): void;
  applyBulkAttributes(type: MapAttributesType, tsv: string): BulkAttributesApplyResult;
  recomputeOverlapsAsync(options?: {
    timeoutMs?: number;
    onProgress?: (progress: OverlapProgress) => void;
  }): Promise<{
    pairsTested: number;
    pairsMatched: number;
    overlapsCreated: number;
    overlapsRemoved: number;
    durationMs: number;
  } | null>;
}

type MapStore = MapState & MapActions;

export const useMapStore: import('zustand').UseBoundStore<MapStore> & {
  temporal: ReturnType<typeof import('zundo').temporal>;
};
```

> Source: `src/store/mapStore.ts`

## Actions

### `addEntity(entity: MapEntity): void`

把一个新实体写入 `entities` 并触发拓扑/overlap 增量 reconcile。

- 通过 `assertEditable('addEntity')` 检查只读授权状态；不通过则静默 return；
- 当 `entity.entityType` 是 `lane` 或 `junction` 时，触发
  `reconcileLaneTopologyIncremental`，把派生的 `pred / succ / junctionId`
  写回 dirty lane；
- 调用 `applyOverlapPatch(state, dirty)` 走 incremental overlap reconcile：
  - dirty 集 = 新实体 id ∪ topology 改写过的所有实体 id；
  - reconcile patch（changes + removedOverlapIds）原地写入 immer draft，
    与 topology 共享同一个 zundo 事务。

```ts
useMapStore.getState().addEntity({
  id: 'lane_42',
  entityType: 'lane',
  centralCurve: {
    segments: [/* ... */],
  },
  // ...
});
```

### `updateEntity(id: string, entity: MapEntity): void`

**幂等替换**：如果当前 `entities` 中没有 `id`，直接 return（不会变成
addEntity）。和 addEntity 共享同一套增量 reconcile 路径，但传入
`previousEntities = Map([[id, previous]])` 让 lane topology incremental
能拿到旧几何，正确剔除已经不再相邻的 lane。

```ts
const lane = useMapStore.getState().entities.get('lane_42');
if (lane) {
  useMapStore.getState().updateEntity(lane.id, {
    ...lane,
    type: 'CITY_DRIVING',
  });
}
```

### `removeEntity(id: string): void`

执行三步级联清理：

1. **空间邻居预收集**：在删除前用 `getSharedSpatialIndex().queryBBox()`
   抓出所有与 removed 实体共享 bbox 的 lane（即使他们没有显式持有
   `overlapId`）。这一步必须在 delete 之前做 —— delete 之后
   `bboxForEntity` 拿不到 removed 的几何。
2. **`cascadeDeleteRefsFull`**：把所有引用 removed id 的字段（lane.junctionId、
   road.section.laneIds、pncJunction.passages.\*Ids、overlap.objects 等）
   从其他实体里剥掉；如果 OverlapEntity 剥到只剩 < 2 参与者就整个删除（cascadeRemoved）。
3. **lane topology incremental + overlap reconcile**：dirty 集包括
   cleanups 的全部 id 加上空间邻居 lane id，让 reconcile 能正确
   重算被删除实体波及的 overlap 对子。

```ts
useMapStore.getState().removeEntity('junction_3');
```

### `reparentEntity(childId, target): ReparentResult`

通过 `entityOps.reparent` 让 lane / road / rsu 改换 parent
（junction / road / roadSection / 无 parent）。返回值包含 `changes`
（受影响实体的最终态）和可选的 `rejected`（人类可读的拒绝原因，
例如 target 类型不匹配）。

```ts
const result = useMapStore.getState().reparentEntity('lane_42', {
  kind: 'junction',
  id: 'junction_3',
});
if (result.rejected) {
  toast.error(result.rejected);
}
```

### `updateEntities(changes)` / `applyEntitiesAsync(changes, options?)`

- `updateEntities(changes)` 在一次 immer producer 中批量替换已有实体并运行拓扑 / Overlap / road-boundary 派生流水线；返回实际写入数量，只读时返回 `0`。
- `applyEntitiesAsync(changes, options?)` 是 Toolbox 与 RoadForm 等批量编辑使用的协作式版本：`preserveDerived: true` 时直接写入 upserts 并跳过派生流水线（保留手工边界/samples/topology/overlap），并重置三个全局缓存；默认路径运行完整派生流水线。返回值与进度细节见 [Store / mapStore](./store/map-store.md)。

### `applyBulkAttributes(type, tsv)`

Toolbox 批量实体属性的原子写入入口：只读检查 → `parseAttributesTsv` → `applyAttributeRows` → 成功才替换 `entities` 并重置缓存。后端实现位于 `src/core/elements/attributes/{spec,types,parser,apply}.ts`（无 barrel）；解析器按实体类型校验列适用性，应用层对所有行 id 变化执行一次 `renameEntityIds` 批量重命名。TSV 格式与应用语义见 [MapAttributesDialog](./components/map-attributes-dialog.md)，模块契约见 [core/elements-attributes](./core/elements-attributes.md)。

### `batchImport(entities: MapEntity[]): void`

**导入路径专用**：一次性写入所有实体 → 一次 `reconcileLaneTopology`
（full 模式）→ 一次 `reconcileOverlaps({ mode: 'full' })`，全部收口到
单个 zundo 事务。5 万实体规模下同步 reconcile 约 450ms，适合导入路径；
超大图可由调用方走 `recomputeOverlapsAsync` 异步通道。

不做 `assertEditable` 检查 —— 导入是替换式操作，不属于"编辑"。

### `replaceImportedEntities(entities: MapEntity[]): void`

将一组实体替换当前 entities 表，并清空 zundo 历史；同时为导入的 lane 打上 `LANE_TOPOLOGY_OVERRIDE_PATH` 钉位，保留导入文件中的 authored topology（如官方赛题地图的 `junction_id: null` 与单向 neighbor 数组）。内部调用 `replaceImportedEntityMap`。

### `replaceImportedEntityMap(entities: Map<string, MapEntity>): void`

底层接口：直接传入预构造的 Map<id, entity>，避免 caller 多一次 `Array.from + new Map`。
执行流程：

```ts
const temporal = useMapStore.temporal.getState();
temporal.pause();
try {
  set({ entities });
  temporal.clear();
} finally {
  temporal.resume();
}
resetSharedSpatialIndex();
```

### `recomputeOverlapsAsync(): Promise<stats | null>`

把 full overlap reconcile 派发到 `OverlapWorkerBridge`，主线程不被
阻塞。worker 持有 entities snapshot，完成后主线程一次性 apply。

返回值字段（来自 `ReconcilePatch.stats`）：

| 字段              | 类型     | 描述                                |
| ----------------- | -------- | ----------------------------------- |
| `pairsTested`     | `number` | 进入相交检测的 lane × neighbor 对数 |
| `pairsMatched`    | `number` | 实际产生 OverlapEntity 的对数       |
| `overlapsCreated` | `number` | diffWithExisting 阶段新增的 overlap |
| `overlapsRemoved` | `number` | diffWithExisting 阶段删除的 overlap |
| `durationMs`      | `number` | reconcile 主流程耗时（不含 IPC）    |

返回 `null` 表示 entities 为空，不发起 worker 调用。

### Temporal API（zundo）

```ts
useMapStore.temporal.getState().undo();
useMapStore.temporal.getState().redo();
useMapStore.temporal.getState().clear();
useMapStore.temporal.getState().pastStates;
useMapStore.temporal.getState().futureStates;
```

UI 入口务必走 `useActionDispatcher` 的 `undo/redo` —— dispatcher 会先
向 FSM 发 `CANCEL`，避免半途中绘点状态与 entities 回滚后失配（R1 闭环）。

## 关键不变量

1. **dirty 闭包**：addEntity/updateEntity/removeEntity 的 dirty 集必须
   涵盖几何变化的所有实体 id。少一个就会让 spatialIndex.syncDirty 漏
   刷新某个节点 → 下一次 reconcile 走旧 bbox 命中错误邻居。
2. **bbox 签名**：`SpatialIndex.bboxSig` 是几何变更的签名源。lane.junctionId
   这类非几何字段变更不会触发 R-tree mutation —— immer freeze 切换 ref
   时 bbox 不变 → 跳过 re-insert。
3. **assertEditable**：除 `batchImport` 外，所有 mutator 都先过授权检查。

## 测试入口

`src/store/__tests__/mapStore.test.ts` 覆盖 R1 undo cancel、incremental
reconcile drift、cascadeDeleteRefs corner case 等；批量属性测试位于
`src/features/editor/components/panels/__tests__/mapAttributesDialog.model.test.tsx`。

## 相关页面

- [Store / mapStore 详细参考](./store/map-store.md)
- [apolloMapStore](./store/apollo-map-store.md)
- [MapAttributesDialog](./components/map-attributes-dialog.md)
- [core/elements-attributes](./core/elements-attributes.md)
- [MapOutline / MapMetadataForm](./components/map-outline.md)
- [io/map-io](./io/map-io.md)
