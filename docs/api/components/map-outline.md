---
title: MapOutline
description: 结构概要面板——按 Apollo 实体类型逐项计数，做孤儿/悬挂引用健康检查，并在底部嵌入可编辑的 Apollo 头部元数据与 bounds。
---

# MapOutline

> 源码：
>
> - `src/features/editor/components/panels/MapOutline.tsx`
> - `src/features/editor/components/panels/MapMetadataForm.tsx`（嵌入在底部）

## 用途与 UX 角色

`MapOutline` 是 Sidebar 的**只读概要**面板（`activeTab === 'explorer'`），让用户在导出前快速审核地图内容。它做三件事：

1. **总实体数** — 顶部一行 `Total entities: N`。
2. **按 Apollo 类型分组的计数**（17 类）— 仅显示 N>0 的类型。
3. **绘图原语计数** — `polyline / catmullRom / bezier / arc / rect / polygon` 合并为一项 "Drawing Primitives · Total"。
4. **健康检查**：
   - **Unparented Lanes** — lane 既无 `junctionId` 也未在任何 RoadSection 中
   - **Dangling junction_id** — `lane.junctionId` / `road.junctionId` / `rsu.junctionId` 引用的 junction 不存在
5. **MapMetadataForm**（底部嵌入）— 展示并编辑 `apollo.hdmap.Map.header` 的文本字段（version / date / district / generation / rev_major / rev_minor / vendor）、projection 与 bounds（left / top / right / bottom），以及导出 `editor_meta` 开关。可编辑范围取决于地图来源：导入 / OpenDRIVE 地图的 projection 与 bounds 为只读（CRS 通过投影切换流程修改），空白 / created 地图可直接编辑。

概要计数与健康检查为只读；底部元数据表单提供与地图来源匹配的 Header 编辑能力。

## Props 接口

`MapOutline` 不接受 props。

```ts
export function MapOutline(): JSX.Element;
```

## 内部状态

| 钩子                          | 用途                                                                   |
| ----------------------------- | ---------------------------------------------------------------------- |
| `useMapStore(s.entities)`     | 订阅整个实体 Map（依赖触发 useMemo 重算）                              |
| `useMemo(() => computeStats)` | 把 entities 流式扫描成 `OutlineStats`：apollo counts、绘图计数、孤儿数 |

`computeStats` 步骤（`MapOutline.tsx:64-100`）：

1. 第一遍扫描收集 RoadSection 中的 lane id 集合 `lanesInSection`。
2. 第二遍扫描每个 entity：
   - 绘图类型 → `drawingCount++`
   - 否则 → `apolloCounts.set(type, n+1)`
   - 对 lane / road / rsu 做 dangling-junction 检测

## 副作用

无 effect。该组件是纯派生视图。

## 渲染骨架

```jsx
<div className="h-full overflow-y-auto p-3 text-xs text-zinc-300 font-mono">
  <div className="mb-3 pb-2 border-b border-white/10">
    <div className="text-[10px] uppercase tracking-widest text-zinc-500 mb-1">Map Outline</div>
    <div className="text-zinc-400">Total entities: <span className="text-cyan-400">{n}</span></div>
  </div>
  {hasAnything ? (
    <>
      <Section title="Apollo HD-Map">{/* per-type rows */}</Section>
      {drawingCount > 0 && <Section title="Drawing Primitives"><Row label="Total" /></Section>}
      <Section title="Health"><Row label="Unparented Lanes" warn={…} /><Row label="Dangling junction_id" warn={…} /></Section>
    </>
  ) : <div>No entities yet.</div>}
  <MapMetadataForm />
</div>
```

`Section` 与 `Row` 是文件内的小组件：

- `Section` — 大写小标题 + 子项 `space-y-0.5` 容器。
- `Row` — `flex justify-between`，warn 时变 amber，否则 cyan。

## MapMetadataForm 嵌入

底部 `<MapMetadataForm />` 绑定 `useApolloMapStore` 的 `header` / `info` / `includeEditorMeta`。表单根据 `info` 与 `info.source` 切换可编辑范围：

| 地图状态                                     | 渲染区块与可编辑范围                                                                                                                                                |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 无 `info`（空白工作区）                      | `panels.metadata.noMetadata` 占位 + Edit Header Info（8 个字段，含 projection）+ Edit Map Bounds（4 个数值输入）+ `editor_meta` 开关                                |
| `info.source === 'created'`                  | Source Info（文件名、时间、`projString`、`metadata-edit-projection` 切换按钮）+ Edit Header Info（8 个字段，含 projection）+ Edit Map Bounds + `editor_meta` 开关   |
| `info.source === 'imported'` / `'opendrive'` | Source Info + Edit Header Info（仅 7 个文本字段，不含 projection）+ 只读 Map Bounds（6 位小数展示）+ `editor_meta` 开关；projection 通过 Source Info 的切换按钮修改 |

区块细节：

| 区块             | 内容与编辑行为                                                                                                                                                                                                                                                                         |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source Info      | 仅在 `info` 存在时渲染：文件名、导入时间（`formatDateTime`）、`info.projString` 与 `metadata-edit-projection` 按钮；按钮调用 `switchMapProjection` 打开 [ProjPickerDialog](./proj-picker-dialog.md) 切换 CRS                                                                           |
| Edit Header Info | `<Section>` 的文本/投影输入，testid `metadata-header-<field>`：created / 空白工作区含 7 个文本字段 + `projection`（8 个）；imported / OpenDRIVE 仅 7 个文本字段（projection 输入不渲染）；输入即调用 `apolloMapStore.updateHeaderField`，空值删除字段；末尾始终渲染 `editor_meta` 开关 |
| Edit Map Bounds  | 仅 created / 空白工作区渲染：4 个数值输入 `metadata-bounds-<field>`，支持中间态草稿（如 `-`、`116.`）；有限数值立即写回，空串删除字段；非有限草稿在 blur 时回退                                                                                                                        |
| Map Bounds       | 仅 imported / OpenDRIVE 渲染的只读数值展示：`left` / `top` / `right` / `bottom`（默认 6 位小数，缺失显示 `—`）                                                                                                                                                                         |
| Editor Meta      | 复选框 `metadata-include-editor-meta`（位于 Edit Header Info 内），绑定 `includeEditorMeta` / `setIncludeEditorMeta`，控制导出是否写入 `editor_meta`                                                                                                                                   |

说明：

- 表单不额外渲染重复的只读 Header Info / Bounds 展示区块；created 地图的文本字段与数值由可编辑输入直接呈现当前值。
- import / OpenDRIVE 地图的 projection 与 bounds 由导入与投影管线（`switchMapProjection`）独占：`updateHeaderField` 对这两类地图的 `projection` 与 bounds 编辑直接忽略（`MapMetadataForm` 也不渲染这些输入），文本字段仍可编辑。
- `parseHeader` 同时兼容 proto snake_case 与 camelCase（`rev_major` / `revMajor`、`rev_minor` / `revMinor`），字符串、数字与 `Uint8Array` 字节字段均转为展示值；无效/字节解码失败显示 `—`。
- `HeaderNumberInput` 用本地字符串草稿保持输入流畅，并在外部值变化时同步草稿。
- 导出时 created / 空白地图的 header 补丁包含 projection 与有限 bounds；imported 地图补丁只含文本字段（详见 [io/header-patch](../io/header-patch.md) 与 [apolloMapStore](../store/apollo-map-store.md)）。

## 性能注释

- **O(N) 扫描两次**：`computeStats` 显式做两次遍历。N 通常 ≤ 1e4，可忽略。
- **`useMemo`** 锁定在 `entities` 引用上——store 设置 `entities` 用 immutable Map，新引用会触发重算，旧引用复用结果。
- **不订阅 selectedEntityId**：与 LayerTree 不同，MapOutline 不关心选中状态，避免无谓重渲染。

## 已知缺口

- 无法点击某行跳转过滤（未来可考虑链接到 SearchPanel）；
- 概要统计行没有按图层可见性过滤——隐藏图层的实体仍然计入。

## 源码索引

| 关注点         | 文件位置                                                                       |
| -------------- | ------------------------------------------------------------------------------ |
| 组件主体       | `MapOutline.tsx`                                                               |
| `computeStats` | `MapOutline.tsx` / `panelData.ts`                                              |
| 元数据表单     | `MapMetadataForm.tsx`                                                          |
| 测试           | `src/features/editor/components/panels/__tests__/mapMetadataForm.ssr.test.tsx` |

## 跨页参考

- [WorkspaceLayout](./workspace-layout.md) → SidebarPanel → MapOutline（`activeTab='explorer'`）
- [LayerTree](./layer-tree.md) — 互补的可编辑视图
- [`apolloMapStore`](/api/store/apollo-map-store.md) — header / bounds / info / includeEditorMeta 来源
- [io/header-patch](../io/header-patch.md) — 导出时 Header 补丁字段与空白图语义
- [io/map-io](../io/map-io.md) — 导出上下文与投影切换
- [`mapStore`](/api/store/store-map) — `entities` 来源

## 英文镜像

[/en/api/components/map-outline](/en/api/components/map-outline)

## 与其他组件的协作

本组件位于 [WorkspaceLayout](./workspace-layout.md) 装配的 React 树中——大部分协作通过 store / context 完成，少量通过 props 直接传递。下表枚举可观察到的耦合点：

| 组件                                     | 协作方式                                                            |
| ---------------------------------------- | ------------------------------------------------------------------- |
| [WorkspaceLayout](./workspace-layout.md) | 直接 mount 并/或注入 `actorRef` / 调度 callback                     |
| [MapCanvas](./map-canvas.md)             | 通过 `mapStore.entities` 间接联动（修改后冷层 round-trip 重渲染）   |
| [LayerTree](./layer-tree.md)             | 通过 `mapStore` 共享实体状态                                        |
| [InspectorForms](./inspector-forms.md)   | 通过 `editorMachine.context.selectedEntityId` 同步选中实体          |
| [Action Registry](/api/core/)            | 共享同一份 `ACTION_DEFS`；新增交互通常加 action，而不是组件特化逻辑 |

::: tip 维护建议
当组件之间需要**直接 prop 传递**时，先问自己：能不能改放到 store？如果该数据被 ≥3 个组件读取，store 通常更合适；2 个之间则 props 更轻量。
:::

## 设计 Token 与样式约定

本组件遵循 [架构](/architecture/) "Design tokens" 章节的命名约定：

- 背景：`bg-ams-bg-base` / `bg-ams-surface-active` / `bg-ams-surface-hover`
- 文字：`text-ams-text-primary` / `text-ams-text-secondary` / `text-ams-text-muted` / `text-ams-text-disabled`
- 边界：`border-ams-border-subtle` / `border-ams-border-strong`
- 强调：`text-ams-accent` / `bg-ams-accent`

新增样式应优先复用以上 token。如果当前 token 不能精确表达意图，再扩展 `src/index.css` 的 `@theme` 块。

## 测试策略

| 测试类型                | 关注点                                                         |
| ----------------------- | -------------------------------------------------------------- |
| 单元（vitest）          | Pure 函数、reducer、derived selector                           |
| 组件（testing-library） | props → render output、用户交互 → 回调触发                     |
| 集成                    | 与 store 协同（mock 全局 store） / 与 actor 协同（mock actor） |
| E2E（Playwright）       | 跨组件流程（draw → undo → redo / import → 编辑 → export）      |

测试文件遵循 `__tests__/{component}.test.tsx` 命名约定，与组件同级。
