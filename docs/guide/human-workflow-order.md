---
title: 人类工作流顺序（Human-Centric Authoring Order）
description: '按真实用户的绘制与编排顺序重绘地图与场景：地图先主干道、连接车道、拓扑/边界、道路分组、小元素；场景先 Ego 路线、动态障碍/轨迹、静态障碍、红绿灯、元信息与未建模字段。'
---

# 人类工作流顺序（Human-Centric Authoring Order）

按配方数组顺序逐个绘制并不符合人的工作习惯：人会先搭主干道骨架，再补连接/匝道，再整理道路分组与边界，最后处理停车场、斑马线、信号灯等小元素；场景则先确定自车路线，再处理动态车辆与轨迹，然后静态障碍、红绿灯，最后补元信息与未建模字段。

本页把这种**以人为中心的顺序**固化成可执行的 helper 与 E2E，用于手工流程、UX 评估与顺序验证。当前精确复刻流水线在几何绘制后通过 Toolbox 的 **Entity attributes…** 批量表设置道路分组、边界类型、Overlap 与全部非几何字段（见 [精确复刻与验证](./exact-retrace-and-verification.md)），因此道路拖拽不是精确验收的必需步骤；但下文的阶段顺序仍是手工重绘的推荐路径。

实现文件：

- `tests/e2e/helpers/humanOrderDraw.ts`：地图/场景顺序规划、真实 UI 绘制与导出校验；
- `tests/e2e/human-order-retrace.spec.ts`：4 张地图 + 2 个场景的自动化用例。

## 1. 地图：人的绘制顺序

| 阶段                 | 做什么                                                                                                                      | 为什么排在这里                                                        |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| 1. `main-lanes`      | 先画**主路/主干道车道**（多车道或最长的道路）                                                                               | 搭骨架、定视野；后续连接和分组有参照物                                |
| 2. `connector-lanes` | 再画**连接车道 / 剩余车道**（按长度降序）                                                                                   | 主干道画完再补匝道、转弯、短连接段                                    |
| 3. `topology-check`  | 通过 **Lane Inspector 的 Successors 字段**手工连接一对本应相接的车道，并验证 Inspector 出现可点击 lane chip                 | 拓扑在车道画完后确认；Inspector 是稳定、可验证的真实 UI 路径          |
| 4. `boundaries`      | 用 **Boundary Brush** 在一条“孤立”车道边缘刷 `Curb`，Inspector 验证边界类型                                                 | 边界是车道级属性；刷在确定不会被相邻车道抢命中点的边缘                |
| 5. `road-grouping`   | 通过图层树 `+ Road` 与 Road Inspector `Add section` 建道路/路段骨架                                                         | 分组是“车道画完之后”的整理动作；车道拖入 section 为 opt-in（见 §1.4） |
| 6. `small-elements`  | 停车场 → 斑马线 → junction/pncJunction → clearArea/area → `signal` → `stopSign` → `yieldSign` → `speedBump` → `barrierGate` | 小元素最后点，避免大量小实体干扰主路绘制和拾取                        |
| 7. 导出 + 回读       | 导出 Apollo text，校验实体块、拓扑引用与 derive 结果，再重新导入                                                            | 与精确流水线相同的验收面：实体计数、引用与导出内容                    |

### 1.1 主干道 / 连接车道的确定性启发式

`planHumanMapOrder(recipe)` 的规则（全部有稳定 tie-breaker，输出可复现）：

1. 以 `recipe.roads` 的 section 成员关系把 lane 归属到 road；
2. 计算每条 road 的 `laneCount` 与 `totalLength`（成员 lane 折线长度之和）；
3. road 满足任一条件即算**主干道**：
   - `laneCount >= 2`（多车道道路），或
   - `totalLength >= maxRoadTotalLength * 0.6`（最长道路的 60%）；
4. 主干道排序：`laneCount desc → totalLength desc → 原 road 索引 asc`；
5. 主干道内部 lane：`length desc → 原 lane 索引 asc`；
6. 其余 lane（连接/剩余）：`length desc → 原 lane 索引 asc`；
7. **没有 road 的地图**（如 `demo`）：把长度 ≥ 最长 lane × 0.6 的 lane 当作主干道（`demo` 只有 1 条 lane）。

顺序调整后，lane ID 仍按**绘制顺序**分配为 `lane_1..lane_N`。helper 同时生成 `remappedRecipe`：把每条 road 的 `sections` 里的原 lane 索引映射到新的 `lane_N`，供道路分组使用。

### 1.2 拓扑验证：真实 UI 连接 + 导出引用检查

- 画完 lane 后，`chooseTopologyPair(plan)` 在前 12 条新车 lane 中选一对在配方里端点重合（≤ 0.25 m）的 `(from, to)`；
- 通过图层树选中 `lane_from`，在 Inspector 的 `Successors` 输入框写入 `lane_to` 并回车；
- 断言 Inspector 的 `Successors` 出现 `button[title="lane_to"]`（可点击引用）；
- 导出后用 `parseExportedLaneTopology` 校验：
  - 所有 `successor_id` / `predecessor_id` 都指向存在的 lane；
  - `lane_from → lane_to` 真的出现在导出文本里；
  - 引用的 lane ID 集合大小等于画出的 lane 数。

不要求自动派生的 pred/succ 数量与理论值精确相等：逐条绘制时每条 lane 单独取景，同一世界坐标在不同视图下点击取整后的经纬度可能不同，端点量化不一致会导致自动派生数量少于配方理论值。因此断言的是：

- 无重合端点的地图（`demo`）：导出必须真的是 `0` 条 pred/succ，Inspector 也显示 `none`；
- 有重合端点的地图：导出拓扑总数 > 0，手动 Inspector 连接的那一条必须存活；
- 每条引用的 lane ID 必须存在。

在精确复刻流水线中，目标拓扑引用由 `lane` 属性表写入并严格比较；本节的自动派生验证只用于纯手绘路径。

### 1.3 Boundary Brush 的孤立边缘启发式

Boundary Brush 按“离点击点最近的 lane boundary，8 m 内命中”选择目标（`findLaneBoundaryPaintHit`）。密集平行车道中直接点某条车道边缘可能刷到隔壁车道，因此 helper：

- 对每条 lane 的中段取左右边界点（沿切线法向偏移 `widthMeters / 2`）；
- 计算该点到其他所有 lane 中心线的最近距离；
- 要求 `nearestOtherLaneMeters > widthMeters / 2 + 3 m`；
- 命中后断言 Inspector `entity-id` 是预期 `lane_N`，且对应 `leftBoundaryType` / `rightBoundaryType` 变为 `CURB`。

若整张图没有满足条件的边缘，phase 记录 `skippedReason` 而不失败。

### 1.4 道路分组：骨架自动 + 车道拖拽 opt-in

虚拟化图层树里的 **lane → section 拖拽**在长列表 / 跨视口滚动时不稳定（命中测试与 dnd-kit 自动滚动竞态）。因此 helper 分两层：

- **默认**：`createRoadSkeleton` 逐条点击图层树 `+ Road`，必要时在 Road Inspector 点 `Add section`，然后滚回树顶断言 `Roads N` 组计数 = 配方 road 数；导出/回读验证 `road=M` 成立。
- **opt-in**：`assignRoadLanes: true`（测试里 `HUMAN_ORDER_ASSIGN_ROADS=1`）才调用 `drawRoadsFromRecipe(remappedRecipe)`，把每条 lane 拖进对应 section。

手工操作时，用户先画完 lane → 建 road/section → 从图层树把 lane 拖进 section。当前精确复刻流水线改用 `road` 属性表（`sectionId:lane1,lane2;...`）创建道路并指定成员与边界边类型，避免虚拟树拖拽，同时通过严格比较验证分组。

### 1.5 小元素顺序

`POLYGON_PHASE_ORDER`：

```text
parkingSpace → crosswalk → junction → pncJunction → clearArea → area
```

`LINE_PHASE_ORDER`：

```text
signal → stopSign → yieldSign → speedBump → barrierGate
```

同类型内部保持配方原顺序。导出后用 `countTopLevelBlocks` 统计顶层 protobuf 块（`parking_space {`、`crosswalk {`、`signal {`、`stop_sign {`…），逐类与配方数量比对。

## 2. 场景：人的编排顺序

目标顺序：

```text
自车路线（start/end/waypoints/parking/初始速度）
  → 动态车辆 / 带轨迹障碍
  → 静态障碍 / 行人 / 自行车
  → 红绿灯
  → 元信息 / raw extras / 扩展块 / 未知字段（ScenarioPropertiesEditor 表单树 + 受控未知字段表单）
```

`authorScenarioFromRecipe` 本身已是“自车 → 障碍 → 红绿灯 → 表单树补全”，障碍按 `recipe.obstacles` 数组顺序创建。`authorScenarioInHumanOrder` 的包装：

1. `planHumanScenarioOrder(recipe)` 重新排序 `recipe.obstacles`：
   - **动态** = `moving || trajectory.length > 0`；排序：`kind(vehicle < bicycle < pedestrian < static) → trajectory 长度 desc → name`；
   - **静态** = 其余；排序：`kind(staticObstacle/miscObject < pedestrian < bicycle < vehicle) → name`；
2. 生成 `orderedRecipe`（其他字段不变），调用 `authorScenarioFromRecipe(page, orderedRecipe)`；
3. 应用按创建顺序输出 `scenario.entities.scenarioObjects`，因此 diff 必须对比 `orderedRecipe`；
4. `authorScenarioInHumanOrder` 再解析导出的 `scenarioObjects[].name`，断言导出顺序等于计划顺序。

### 2.1 事件阶段

当前 `authorObstacle` 内部先写轨迹再 `authorEvents`，事件仍内联在所属障碍的编辑阶段。`authorScenarioInHumanOrder` 在报告中记录 `humanOrder.eventsInline`，并在文档/报告中说明。若需要把事件统一放到红绿灯之后补全，可为 `scenarioReplay.ts` 增加 additive option（`eventPhase: 'inline' | 'afterLights'`），在红绿灯循环之后、表单树补全之前逐个选择障碍并调用 `authorEvents`；该选项未改变默认行为。

## 3. 运行方式

启动预览服务后，通过环境变量选择地图与开关：

```bash
pnpm build:web
pnpm exec vite preview --host 127.0.0.1 --port 4460 --strictPort &

PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/human-order-retrace.spec.ts --project=chromium --reporter=line
```

可选开关：

| 环境变量                                   | 作用                                             |
| ------------------------------------------ | ------------------------------------------------ |
| `HUMAN_ORDER_MAPS=demo,Straight_Road_V1.0` | 只生成这些地图用例（不设则 4 张全生成）          |
| `HUMAN_ORDER_SKIP_TOPOLOGY_INSPECTOR=1`    | 跳过 Inspector 拓扑连接步骤（仅调试用）          |
| `HUMAN_ORDER_ASSIGN_ROADS=1`               | 打开虚拟图层树的 lane→section 拖拽（已知不稳定） |

产物：

- 报告：`.tmp/draw-recipes/reports/human-order/<map>.json`、`scenario-simple.json`、`scenario-complex.json`；
- 导出文本：`.tmp/draw-recipes/exported/human-order/<map>-human.txt`；
- 截图：`.tmp/draw-recipes/screenshots/human-order/<map>.png`。

并行运行时，各进程使用独立预览端口与独立输出目录。

## 4. 验收断言

每张地图：

- `status-entity-count` ≥ lane + road + polygon + line；
- 若存在满足孤立条件的 lane 边缘，Boundary Brush 必须真实刷到预期 lane（无合格边缘时跳过不失败）；
- 导出文件名匹配 `apollo-map-\d{14}.txt`，包含 lane 块；
- 顶层块计数与配方一致（`parking_space` / `crosswalk` / `signal` / `stop_sign` 等）；
- lane ID 集合数量等于可画 lane 数，所有 pred/succ 引用存在；
- 重新导入后状态栏文本包含 `lane=N road=M`；
- 报告写出 `passed: true` 与各阶段耗时。

场景：

- 导出障碍顺序与计划顺序一致；
- 归一化语义与 raw extras diff 为空；严格验证要求 `jsonDiffs` 也为空。

## 5. 观察与 UX 缺口

以下是在实现人类顺序流程时直接观察到的交互缺口，可作为错误注入与 UX 评估的输入：

1. **拓扑依赖端点量化**：逐条绘制后，同一世界坐标的端点未必得到相同 `endpointKey`，自动 pred/succ 会静默缺失；用户需要手动 Connect Lanes 或 Inspector 写 Successors。恢复路径：选中 lane → Inspector 补 Successors → 导出检查引用。
2. **虚拟图层树拖拽不稳定**：长道路列表下 lane→section 拖拽会因 dnd-kit 自动滚动/虚拟行重算而丢 drop；建 road 后树还会滚离顶部。批量 `road` 属性表提供了稳定的替代路径。
3. **Boundary Brush 在密集车道中可能刷到隔壁**：8 m 命中半径 + 最近 boundary 选择在相邻车道间距小时有歧义；需要 Undo 或重新刷，或在 Inspector / `lane` 属性表中设置边界类型。
4. **场景事件与障碍耦合**：没有独立的“事件阶段”，用户想最后统一补事件只能逐个选障碍；批量编辑与事件阶段化可以降低来回选择/误选风险。
5. **阶段校验不可见**：最终导出前缺少拓扑/分组汇总；若增加阶段汇总（如 Topology 缺 12 条）可降低错误发现延迟。

## 6. 相关文档

- [精确复刻与验证](./exact-retrace-and-verification.md)
- [Toolbox 下采样与实体属性](./map-downsampling-and-attributes.md)
- [从空白手绘官方地图（0.25 m 下采样）](./draw-map-from-blank.md)
- [从空白复刻场景](./reproduce-scenarios-from-blank.md)
- [操作录屏](./operation-videos.md) · [操作录屏画廊](./retrace-gallery.md)
- [错误频率与恢复评估](./error-frequency-and-recovery.md)
