---
title: 全量代码审查与重构设计（2026-12-23）
description: Apollo Map Studio 的死代码、冗余校验、补丁与架构问题诊断、重构方案与分阶段计划。
---

# 全量代码审查与重构设计（2026-12-23）

范围：`src/`、`electron/`、`scripts/`、`tools/`。结论基于源码审查（模块分区并行），并已对照
`pnpm typecheck`、`pnpm test`、`pnpm lint`、`react-doctor` 当前全绿基线。

目标：删掉无效代码与历史包袱，理顺数据流和模块边界，优先消掉交互/导入/播放热路径上的
重复计算与大对象拷贝。

---

## 1. 问题诊断报告

### 1.1 无意义代码与死代码

| 位置                                                                        | 问题                                                                                                                                | 级别 |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ---- |
| `src/hooks/useApolloLayer.ts:14-232`                                        | 注册 10 个 source / 12 个 layer 后全部写 `EMPTY_FC`，Apollo 实体实际由 cold layer 渲染；约 150 行死配置仍进 bundle 和 MapLibre 样式 | P0   |
| `src/core/workers/spatialRequests.ts:91-104`                                | `handleSync` 调 `buildFeatureCollection` 后丢弃结果，又用 `featureGroupsForState` 从旧缓存重建；完整 SYNC 白算一次全量缝合          | P0   |
| `src/components/map/coldLayerConfig.ts:50-56`                               | `buildColdLayerFilter` 的 `hiddenEntityId` 分支两条路径都返回 `baseFilter`；每次选中/图层变化仍对 8 个图层 `setFilter`              | P0   |
| `src/hooks/useColdLayer.ts:242,298`                                         | 处理 `result.featureCollection` 的分支只有测试 mock 会命中，worker 从不返回该字段（`protocol.ts:52`）                               | P1   |
| `src/core/elements/derive/index.ts:61-79`                                   | `markUserOverride` / `clearUserOverride` 只有测试引用；inspector 另有一份 `overlapOverrides.ts` 重复实现                            | P1   |
| `src/core/geometry/connectLanes.ts:20-24,136-213`                           | `ConnectionMode` 列出 4 种模式，但 `planConnection` 只返回 `AendToBstart`，其余分支永远走不到                                       | P1   |
| `src/core/geometry/apolloCompile/offsetPolyline.ts:385`                     | `__offsetPolylineInternals` 测试后门导出进入生产模块                                                                                | P1   |
| `src/hooks/useColdLayer.ts:447`、`src/io/mapIO.ts:23`                       | `__coldLayerInternals` / `setApolloIOBridgeForTests` 测试 seam 污染生产 API                                                         | P1   |
| `src/types/apollo.ts:497-540`                                               | `_ApolloEntityType`、`MapProjection`、`MapHeader`、`_ApolloMapProto` 未导出/未使用                                                  | P1   |
| `src/store/scenarioStore.ts:145-152`                                        | 兼容旧调用别名 `select` 与 `selectObstacle` 重复                                                                                    | P1   |
| `src/store/uiStore.ts:106-107,238-243`                                      | `isLayerVisible` / `isLayerLocked` 仅测试使用，重复纯函数 `isEntityTypeVisible` / `isEntityTypeLocked`                              | P1   |
| `electron/license/crypto.cts:62`、`machine-id.cts:87`、`time-guard.cts:127` | `signToken`、`readPersistedHint`、`digestHex/signals`、`TimeGuard.reset` 只服务测试或从未运行                                       | P1   |
| `scripts/verify-electron-hardening.mjs:35`                                  | 校验标记写 `deriveMachineCode`，实际导出是 `computeMachineCode`，该检查永远不会命中                                                 | P1   |
| `src/components/layout/DesktopTitleBar.tsx:102-126`                         | `if (!desktop) return null` 之后仍对 `desktop` 做条件分支，`FaGlobe` 只用于死分支                                                   | P1   |

### 1.2 冗余或过度验证

| 位置                                                                                       | 问题                                                                                                                                                      | 级别 |
| ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| `src/core/workers/overlapBridge.ts:24-75`                                                  | 对同源、同协议、TypeScript 约束的 worker 响应逐项运行时校验；spatialBridge 信任响应，二者策略不一致；大图全量 reconcile 每项都过一遍校验器                | P0   |
| `src/core/mapEditingApi.ts:96-108,184-201`                                                 | `createDrawnEntity` 先按元素阈值 `normalizePolylineDrawPoints`，又调 `hasDrawableGeometry` 用默认 3m 阈值再归一化一次；合法性和实际建实体用的点集可能不同 | P1   |
| `src/hooks/useActionDispatcher.ts:45-53,325-327`                                           | 每次执行动作调用两次 `actionRequiresEdit`，每次又经 `getActionMap()` 重建全量 Map/数组                                                                    | P1   |
| `src/io/scenario/scenarioLoader.ts:69-73` + `parse.ts:27`                                  | `detectScenarioFormat` 在加载前和 parse 内部重复执行                                                                                                      | P1   |
| `src/io/scenario/detect.ts:35-38`                                                          | `structuredClone` 的 JSON 兜底在现代 Node/Electron/浏览器永不触发，且会静默改变 `undefined`/特殊值语义                                                    | P2   |
| `src/core/geometry/validation.ts:41-58`、`hitTest.ts:20-32`、`overlap/intersect.ts:83-100` | point-in-polygon / 线段相交 / 自交检查存在 4–5 份实现，阈值与去重语义已开始漂移                                                                           | P1   |
| `tools/license-gen/env.mjs:84-88`                                                          | `Buffer.from(..., 'base64').toString()` 对非法 base64 不抛错，`catch` 是死代码                                                                            | P2   |

### 1.3 补丁式更新 / 特判 / 历史包袱

| 位置                                                                  | 问题                                                                                                              | 级别 |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ---- |
| `src/core/geometry/apolloCompile/editPoints.ts:57-151`                | 读取曲线拼接所有 segment，写入只改 `segs[0].lineSegment.points`；多段导入曲线编辑会残留旧段甚至改坏数据           | P0   |
| `src/core/geometry/snap.ts:490-497`                                   | `collectSnapGuidePoints` 先跑完整 `collectCandidates`（构建所有边）再丢弃，只为取几个点                           | P1   |
| `src/core/workers/spatialFeatures.ts:5-37`                            | 源 featureId 省略 stop-line/position 索引产生重复 ID，下游用 O(n²) + 模块级可变 `seen` 补丁重写                   | P1   |
| `src/hooks/mapEventRouter/eventHandlers.ts:302-310` + `useDragPan.ts` | 同一份 dragPan 启停逻辑在 mousemove 与 hook 两处独立维护，事件热路径每帧读 store、查实体、`queryRenderedFeatures` | P1   |
| `src/components/layout/panels/MapMetadataForm.tsx:13-28,29-38`        | 长篇内部开发日志注释残留；同时兼容 `rev_major` / `revMajor` 两种 wire shape，真实契约不清                         | P1   |
| `src/components/layout/panels/InspectorForms/*.tsx`                   | 两套并行表单架构：`SchemaForm` 与 7 个手写 `useEntityFormSync` + `mutations` 表单，同步逻辑重复                   | P1   |
| `src/components/layout/panels/SettingsPanel.tsx:33-35,283-287`        | `getDraftKey` 只返回 `entry.id`；`open` 门控与上层条件挂载重复                                                    | P1   |
| `src/lib/web-license-provider.ts:48-52,131-165,177-179`               | 只读 `getState` 每次写 localStorage；`activate` 未捕获 fetch/JSON 异常；`onChange` 空实现                         | P1   |
| `src/core/geometry/laneJunctions/internal.ts:198-204`                 | `shouldTrimBoundaryOnStitch` 的 `_isStart` 参数未使用，调用处却分别算 start/end                                   | P2   |

### 1.4 不健康的架构与反常设计

| 位置                                                                                                                  | 问题                                                                                                                                                                                                | 级别   |
| --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| `src/core/geometry/apolloCompile/features.ts:5,11,127`                                                                | 纯几何 core import 了 `useSettingsStore` 和带 `react-icons` 的 `core/elements`；worker 里 settings store 是默认值，样式属性被烘进特征且改设置不生效，同时把 React 图标和 Zustand 拖进 worker bundle | P0     |
| `src/types/inspectorSchema.ts:56-58,260`                                                                              | `types/` 下的运行时模块 import React、UI 组件、zod、core；违反 types 纯类型层边界，形成 types → components 反向依赖                                                                                 | P1     |
| `src/io/apolloIOProtocol.ts:1`、`apolloIOBridge.ts:11`、`apolloIO.worker.ts:21`                                       | IO 协议类型从 `store/apolloMapStore` 导入，形成 io → store 依赖倒置；领域 wire 类型应由 types/io 拥有                                                                                               | P1     |
| `src/io/scenario/scenarioLoader.ts:2-7,30-46,89-111`                                                                  | 文件 IO 模块直接编排 stores 和投影对话框，纯 IO 与 UI 状态耦合，测试需 mock 多个 store                                                                                                              | P2     |
| `src/components/layout/panels/TimelinePanel.tsx:271`                                                                  | 面板根订阅 `currentTime`，播放每帧重渲染 TransportControls / TimeRuler / 全部 tracks / keyframes                                                                                                    | P0     |
| `src/components/map/MapCanvas.tsx:57` + `src/hooks/usePlaybackClock.ts:1-4`                                           | 时钟 hook 明确要求顶层挂载，却挂在 MapCanvas；Map 面板关闭/卸载会中断播放                                                                                                                           | P1     |
| `src/components/layout/panels/SettingsPanel.tsx:18`、`WorkspaceLayout.tsx:57`、`workspaceContributions/index.ts:6-16` | 模块 import 时触发注册与全量 glob，import 顺序控制副作用，难树摇/隔离测试，重复 resetModules 可双重注册                                                                                             | P1     |
| `electron/license/*` + `tools/license-gen/*`                                                                          | token 格式/解析/签名 3 处实现；IPC 通道常量 main/preload/manager 3 处复制；harden/verify 脚本共享常量与 walk 逻辑重复且已漂移                                                                       | P1     |
| `src/components/layout/panels/InspectorForms/{area,pncJunction,...}.tsx` + `LayerTree.tsx` + `LaneRefList.tsx`        | 组件文件同时导出大量纯函数/模型逻辑，破坏 fast-refresh 边界（本次 lint 已通过拆 `*Model.ts` / `model.ts` 修复，后续新增代码需沿用）                                                                 | 已处理 |
| `src/store/mapStore.ts:329`                                                                                           | 所有 action 都构造新 Map 后 `set({entities})`，`immer` 中间件纯属额外包装                                                                                                                           | P2     |

### 1.5 性能热点（按影响排序）

1. **场景播放逐帧重建 + 数值积分**（`io/scenario/scenarioSampler.ts:124-185,247-372`、`hooks/useScenarioLayer.ts:79-120`）
   - `sampleScenarioAt` 每帧为每个障碍物重建 profile；openScenario 轨迹调用 `integrateTimeForDistance`
     以 0.05s 步进上限 3600s（最坏每障碍物 72k 次/帧）；`sampleEgo` 每帧又调 `scenarioDuration` 重算全部 profile。
   - 每帧 `buildScenarioFeatures` 重建静态 trajectories/ego/vertices，然后只取 5 个动态 source。
2. **驼峰：大对象全量拷贝/重复序列化**
   - `io/apolloIO.worker.ts:164-168`：`structuredClone(header)` 后 `post()` 又结构化克隆一次。
   - `io/mapIO.ts:173-175,203-205`：导出前 `new Uint8Array` 再 copy 整个多 MB buffer。
   - `hooks/useColdLayer.ts:146-148,302-330`：每次编辑 `filterVisibleEntities` 后 `cloneEntities` 再 `diffEntities`，
     对全图做 3 次 O(N) 遍历。
3. **几何热路径重复计算**
   - `core/elements/overlap/computeLaneS.ts:38-47`：`getCenterline` 每次返回新数组，`cached.centerline === points`
     永不命中，弧长 prefix 每次重算。
   - `core/workers/spatialRequests.ts:152-173`：单实体增量编辑先构建全图 feature collection，再按 deltaIds 过滤。
   - `core/geometry/laneJunctions.ts:26-70,178-190`：incremental 仍克隆并缝合全图，显式边界 lane 仍展开两侧边界求 laneEndpoints。
   - `core/elements/overlap/pairTable.ts:161-270` + `reconcile.ts:79-95`：每对候选 4 次 flatten、2 次弧长、交叉检测做两遍。
   - `core/geometry/laneTopology.ts` / `laneTopologyIndex.ts:145-170`：incremental 每次重建整个拓扑和两棵 RBush。
   - `core/geometry/snap.ts:372-500`：每次 mousemove 遍历全部可见实体并重复展开 lane/rect/polygon 几何，再按半径过滤。
   - `core/geometry/apolloCompile/features.ts:119-330`：每条 lane 渲染后重复自交/相交检测与段环计算；stop-line 曲线转换两次。
4. **UI 交互热路径**
   - `TimelinePanel.tsx:271` 60fps 重渲染整棵轨道树。
   - `panelData.ts:73-88` / `SearchPanel.tsx:18-21`：每次按键对全部实体 `toLowerCase()` 两次。
   - `LayerTree.tsx:28` / `treeBuilder.ts:7-39`：每次实体 Map 变化（含拖拽）全量重建树。
   - `InspectorForms/pncJunction.tsx:22-87`：全图扫描 4 次 + 排序 + 每个 lane 一个 `<option>`。
5. **启动/构建开销**
   - `scripts/harden-electron-build.mjs:150,179-247`：启动时同步遍历并 SHA-256 全部打包文件；构建时 manifest 计算两遍。
   - `electron/access-guard-runtime.cts:83-143`：启动串行 shell `execSync` 探测 git 配置与机器指纹，且与 license/machine-id 重复探测。
6. **注册表/查找表无缓存**
   - `core/actions/registry/helpers.ts:12-53`、`core/workspaceViewRegistry.ts:133-190`、`hooks/useActionDispatcher.ts:377`：
     `getActionMap`/`getActionDefs`/菜单/快捷键/workspace view 每次调用都重建并排序。

---

## 2. 架构重构与精简方案

### 2.1 直接删除清单（低风险，先做）

- 删除 `useApolloLayer` 中 10 source / 12 layer 的死安装逻辑，只保留 fitBounds。
- 删除 `buildColdLayerFilter` 的 no-op 分支与 `useColdLayer` 的 selection filter 订阅；若产品需要
  “选中实体从冷层隐藏”，先定义目标语义再实现 `['!=', ['get','id'], hiddenEntityId]`。
- 删除 `COLD_READY.featureCollection` 字段及 `useColdLayer` 两条分支（worker 不产出）。
- 删除 `derive/index.ts` 的 `markUserOverride` / `clearUserOverride`，统一到 `overlapOverrides.ts`。
- 删除 `connectLanes` 未实现的 `ConnectionMode` 分支，或补齐实现；不要保留半死枚举。
- 删除测试后门导出（`__offsetPolylineInternals`、`__coldLayerInternals`、`setApolloIOBridgeForTests`），
  测试改为导入真实模块或测试专用 helper。
- 删除未使用的 `types/apollo.ts` 类型、`scenarioStore.select` 别名、`uiStore.isLayerVisible/Locked` action、
  `DesktopTitleBar` 死分支、`electron/license` 未用导出与参数、`verify-electron-hardening.mjs` 失效 marker。
- 删除 `snap.collectSnapGuidePoints` 中重复的 `collectCandidates` 调用，改为从候选结果直接抽点。
- 删除 `useColdLayer` 中测试专用副本（`groupFeaturesByEntity`/`flattenEntityFeatures` 等）或移到测试文件。

### 2.2 重新设计

#### A. 单一几何原语层（core/geometry/primitives）

把目前 4–5 份实现收敛为纯函数模块，供渲染、命中、overlap、topology、snap 共用：

- `segmentsIntersect` / `segmentsCross` / `polylineCrossings`
- `pointInPolygon`（去掉重复 `[...polygon, first]` 拷贝，支持闭环索引）
- `curveToPolyline`（统一 segment 边界去重语义）
- `bboxOfPoints` / `entityBounds`（单遍 min/max，不建临时数组）
- 单一 `DEG_PER_METER` 常量（来自 `config/mapConstants`）

原则：core 不 import store/components/react-icons；所有上层消费同一实现，避免语义漂移。

#### B. Spatial worker 流水线收敛

- `SpatialState` 是唯一事实来源：`syncEntities` 后生成一次 stitched `FeatureGroups`，`COLD_READY`
  直接返回这些 groups，不再丢弃 `buildFeatureCollection` 结果。
- INCREMENTAL 只对 `deltaIds` 及其 `LaneJunctionGraph.getDependents()` 做 collect/stitch/group，
  构建增量请求时禁止遍历全图。
- `applyLaneJunctions` 的 incremental 路径只克隆/缝合受影响 lane；`laneEndpointsFromEntity` 在
  explicit boundary 存在时先短路，不展开曲线。
- featureId 在源头包含 stop-line/segment/position 索引，删除下游 O(n²) 重写和模块级 `seen`。

#### C. 场景播放：静态/动态拆分 + profile 缓存

- `scenarioSampler` 提供按 `ScenarioDoc`/obstacle 缓存（WeakMap 或 store revision）的 MotionProfile：
  预计算 totalTime、累积距离表、分段速度；`distanceAtTime` 查表/二分而非每帧积分。
- `buildScenarioFeatures` 拆成 `buildScenarioStaticFeatures`（trajectory/ego 静态）与
  `buildScenarioDynamicFeatures`（posed 5 个动态 source）；播放循环只更新动态 source。
- `usePlaybackClock` 移到 `WorkspaceLayoutInner`；Timeline 只让 Playhead/time label 订阅 `currentTime`，
  TimeRuler/KeyframeTrack 做 memo。

#### D. 冷层/热层/事件所有权

- `useColdLayer` 删除 `cloneEntities`；`filterVisibleEntities` 返回的新 Map 直接作为 snapshot。
- 图层/样式设置变更只更新 paint/layout 属性，不触发全量 worker SYNC；需要重算的样式参数以
  serializable snapshot 随 worker request 传入，禁止 core 读 UI store。
- cursor 与 dragPan 各只有一个 owner：`useCursorManager` 统一派生 cursor，`useDragPan` 统一启停 dragPan；
  `eventHandlers` 不再直接写 `canvas.style.cursor`/`dragPan`。
- 复用 rAF 订阅生命周期（hot/overlay），抽取 `useFrameLayer`。

#### E. 边界与类型归属

- `types/` 只保留纯类型；`inspectorSchema` 移到 `components/.../inspectorSchemas`。
- Apollo IO wire types（`ApolloMapBounds`/`Header`/`ImportInfo`）移到 `types/apollo.ts` 或
  `io/apolloIOProtocol.ts`，store/io 反向依赖消除。
- `scenarioLoader` 拆成纯文件 IO（read/parse/serialize/download）与 store-facing controller。
- `mapStore` 去掉无用的 `immer` 包装（若后续改用 draft mutation 再加回）。

#### F. 注册表与 Electron/许可证契约

- action/workspace registry 缓存派生数组/Map + 版本号失效；`isWorkspaceViewActionId` 等 O(1)。
- Electron IPC 通道、hardening 常量/walk 逻辑、license token codec 各抽一份共享模块；
  CLI 与 Electron 共用解析/校验；修复 `gen-keys` README/原子写、`issue` 时间校验、`verify` payload 校验。
- hardening manifest 只算一次；启动校验只覆盖 sealed 关键模块或异步执行，不阻塞 main 启动。
- access-guard 复用 machine-id 低层探测，git 配置改单次 `execFileSync` 或异步。

### 2.3 目标数据流

```mermaid
flowchart LR
  UI[components] --> Hooks[hooks]
  Hooks --> Store[store]
  Hooks --> Core[core/geometry primitives]
  Store --> Core
  Core --> Worker[workers: spatial/overlap/io]
  Worker --> Bridge[bridges: delta groups / overlap changes]
  Bridge --> Hooks
  IO[io/proto/scenario] --> Core
  IO --> Store
```

约束：

- `core/` 只依赖 `types/`、`config/`、自身纯模块；禁止 store/components/react-icons。
- `types/` 纯类型；`io/` 领域协议类型归 io/types 所有。
- worker 协议只传增量 delta，不再传全量 Map/丢弃的全量 FeatureCollection。

---

## 3. 性能与资源优化清单

| #   | 领域        | 优化点                                                                                        | 预期收益                                                              | 风险 |
| --- | ----------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ---- |
| 1   | 计算        | scenario profile 缓存 + 查表/二分替代每帧数值积分（`scenarioSampler.ts`）                     | 播放每帧从 O(obstacles × 72k) 降到 O(obstacles log n)，消除长场景卡顿 | 中   |
| 2   | 计算/渲染   | 播放只更新动态 5 个 source，静态 collections 只算一次（`useScenarioLayer.ts`）                | 每帧 GeoJSON 构建量降一个量级                                         | 低   |
| 3   | 内存/拷贝   | `structuredClone(header)` 改为直接 post；导出直接 `new Blob([bytes])` 不二次 copy             | 大图导出省 1× 全量 buffer；header 少一次序列化                        | 低   |
| 4   | 内存/拷贝   | cold layer 去 `cloneEntities`，单遍 filter；`diffEntities` 只处理变化                         | 每次编辑少 1 次全图 Map 拷贝、少 1 次 O(N) 扫描                       | 低   |
| 5   | 带宽/IPC    | spatial worker SYNC 直接返回 stitched groups；INCREMENTAL 只传 delta 并用 junction graph 限域 | 消除全量重复构建/丢弃，单实体编辑从 O(N) 降到 O(affected)             | 中   |
| 6   | 计算        | overlap 弧长缓存按 `centralCurve` 引用失效；pair 检测复用 flatten/prefix/crossings            | 消除 overlap 热循环里的重复 haversine/intersection（估 2–4× 恢复）    | 中   |
| 7   | 计算        | lane topology incremental 持久化索引，只更新 dirty lane/junction                              | 顶点拖拽避免 O(N log N) 全量重建                                      | 高   |
| 8   | 计算        | snap 先按 bbox/spatial index 剪枝，复用已展开几何，标量投影替代 `{x,y}` 对象                  | mousemove 从全实体几何展开降为附近候选                                | 中   |
| 9   | 计算        | lane junction incremental 只 clone/stitch 受影响 lane；explicit boundary 短路                 | 编辑/撤销时 worker 增量成本随 affected 而非全图增长                   | 中   |
| 10  | 计算        | 几何原语合并 + lane fill/self-intersection 结果按实体引用缓存                                 | 渲染/校验少 4–5 次重复扫描                                            | 中   |
| 11  | 渲染/React  | Timeline 仅叶节点订阅 currentTime + memo                                                      | 播放期间 React 重渲染从 O(tracks+keyframes) 降到 O(1) 叶节点          | 低   |
| 12  | 渲染/React  | Search 预建小写索引；LayerTree 增量/选择器化；PNCJunction 单遍分桶 + 可搜索 combobox          | 按键/编辑/展开大图无长任务                                            | 低   |
| 13  | 内存/CPU    | `duplicateEntity` 显式按 entityType 翻译几何，去掉双次 structuredClone                        | 粘贴大 lane/road 分配减半，避免泛型遍历误改 metadata                  | 中   |
| 14  | 启动/构建   | hardening manifest 只算一次、启动只验关键模块或异步；access-guard 复用 machine-id 探测        | 桌面启动不再同步哈希整个 dist；构建时间下降                           | 中   |
| 15  | 查找/注册表 | action/workspace getters 缓存；菜单/快捷键数组冻结                                            | 每次菜单渲染/键盘分发不再重建排序数组                                 | 低   |
| 16  | 计算        | `inferLaneTurn` 只取端点附近点；derive 共享一次 centerline flatten；create 不重复 derive      | 每次顶点拖拽少全点投影与重复 length/turn                              | 低   |
| 17  | 计算        | 全量 overlap `applyOverlapIdsBack` 按需建 Set，不做无变化数组 sort/equals                     | 50k lane 全量 reconcile 少数万临时集合                                | 中   |
| 18  | 产物        | 拆分首屏 bundle（map/forms/dockview 已分块）；清理死渲染器与 worker 里的 react-icons/store    | worker 包体缩小，主线程样式设置重新生效                               | 中   |

验收基线：保持 `pnpm typecheck`、`pnpm test`、`pnpm lint`、`pnpm format:check`、
`pnpm build:web`、`pnpm docs:build`、`pnpm bench --reporter=json --outputFile=...` 与
`node scripts/check-bench-budget.mjs` 全绿；性能项用现有 bench 与新增针对性 bench（播放采样、
snap mousemove、cold delta、overlap full/incremental）做前后对比。

---

## 4. 分阶段实施计划

### Phase 0 — 基线与护栏（低风险）

- 记录当前 bench、CI、bundle 大小、50k 实体交互基线。
- 保留 bench budget；为即将优化路径补最小 bench/测试（scenario sampler、snap、overlap cache）。
- 验证点：CI 全绿，基线数字入库/记录。

### Phase 1 — 死代码与明显浪费清理（低风险，快速收益）

- 删除 §2.1 清单全部死代码/测试后门/失效校验标记。
- cold layer：删 no-op selection filter、`featureCollection` 分支、`cloneEntities`。
- IO：去掉 export 二次 copy、header 双 clone、`projection`/`detect` 重复检测。
- UI：Timeline 叶节点订阅 + memo；Search 小写索引；PNCJunction 单遍分桶 + Set；
  `DesktopTitleBar` 死分支；`MapMetadataForm` 清理旧注释/双 wire shape。
- 验证点：typecheck/test/lint/format/build/docs 全绿；交互手动冒烟（选中/拖拽/播放/搜索）。

### Phase 2 — 几何与 worker 热路径（中风险，核心收益）

- 修复 `computeLaneS` 缓存键；overlap pair 复用 flatten/prefix/crossings；`reconcile` 共享
  centerline/arcLength；`applyOverlapIdsBack` 按需建 Set。
- Spatial worker：SYNC 使用 stitched groups；INCREMENTAL 只处理 delta + junction dependents；
  featureId 源头唯一，删下游重写；`useColdLayer` 只消费 delta。
- `applyLaneJunctions` incremental 限域 + explicit boundary 短路；`laneEndpointsFromEntity` 修多段
  curve 写路径（editPoints）并补 round-trip 测试。
- 验证点：overlap/laneJunction/spatialBridge/coldLayer 单测与 bench 通过；5k/25k/50k 场景导入、
  编辑、导出冒烟；p99 不超预算。

### Phase 3 — UI/场景/架构边界（中风险）

- Scenario sampler profile 缓存 + 静态/动态特征拆分；`usePlaybackClock` 移顶层。
- 几何原语合并（point-in-polygon / segment intersection / flatten / bbox / 常量）；
  能力表统一（editPoints/hitTest/renderers/snap/overlap）。
- core 去 store/react-icons 依赖；worker 传 serializable style snapshot；删除 `types/inspectorSchema`
  运行时依赖并迁移；IO 协议类型归位；`scenarioLoader` 拆分纯 IO。
- cursor/dragPan 单 owner；注册表缓存；取消模块 import 副作用。
- 验证点：typecheck/test/lint/build/docs；worker 产物检查（无 react-icons/store）；播放/编辑 UI e2e。

### Phase 4 — Electron/许可证与工具链整合（中风险）

- IPC 通道契约、hardening 共享常量/walk、license token codec 三处合一。
- 修复 `gen-keys` 原子写与 README、`issue` 时间校验、`verify` payload 校验；
  删除 license 死导出/参数；`storage` nonce 与注释一致。
- hardening manifest 单次计算；启动校验关键模块/异步；access-guard 复用 machine-id 探测。
- 验证点：electron 单测 + `verify:electron-hardening` + 打包冒烟；许可证签发/激活/过期/回放测试。

### 回滚与监控

- 每个 Phase 独立 commit，单 Phase 内按主题再拆 commit；性能改动前后保留 bench JSON。
- 高风险项（topology incremental 持久化、worker 协议变更、几何原语合并）各自单独 PR/commit，
  可独立 revert；失败时回退到上一基线而不是叠加 workaround。
- 每次合并后跑 `pnpm typecheck && pnpm test && pnpm lint && pnpm format:check && pnpm build:web`。
