---
title: 人类工作流顺序（Human-Centric Retrace Order）
description: 从空白工作区按真人的绘制顺序重绘地图与场景：大地图先主路后连接/分组再小元素，场景先自车路线再动态车/轨迹再静态障碍再红绿灯，并给出自动化验证、耗时与已知 UX 缺口；当前精确复刻以快照恢复道路分组与全部属性。
---

# 人类工作流顺序（Human-Centric Retrace Order）

> **精确复刻说明（2026-12-25）**：本文的「人类顺序」仍是手工绘制与 UX 评估的参考顺序（先主干道 → 连接 → 小元素；场景先 Ego → 动态 → 静态 → 红绿灯 → Raw）。但当前**精确复刻流水线**在粗绘之后会用 Toolbox **Apply exact map snapshot…** 载入 canonical 目标，一次性恢复精确坐标、ID、道路分组、拓扑、边界、Overlap 与属性——因此 §1.4 的 lane→section 拖拽、§1.2 的拓扑数量抖动、§1.3 的边界刷取不再是精确验收的必需步骤；场景侧则通过「原始 JSON 模板合并」做到与 source JSON 严格深比较 0 diff。完整流程与验证见 [精确复刻与验证](./exact-retrace-and-verification.md)，Toolbox 下采样/快照 UI 见 [Toolbox 下采样与精确地图快照](./map-snapshot-and-downsampling.md)，结果见 [2026-12-25 全量精确复刻结果](../audits/2026-12-25-exact-retrace-results.md) 与 [操作录屏画廊](./retrace-gallery.md)。

> 之前 `draw-map-all-from-blank.spec.ts` 按**配方数组顺序**画：lane 顺序 = 官方 lane 索引顺序，polygon/line 混在一起。
> 真人不会这样干：人会先画主干道，再补连接/匝道，再分组/画边界，最后才逐个点停车场、斑马线、信号灯。
> 本文把这种**以人为中心的顺序**固化成可执行的 helper + E2E，并在 `demo` / `Straight_Road_V1.0` / `ParkingLot_V1.0` / `Junction_V1.0` 与两个 OpenSCENARIO 上实测通过。

实现文件：

- `tests/e2e/helpers/humanOrderDraw.ts`：地图/场景顺序规划 + 真实 UI 绘制 + 导出校验
- `tests/e2e/human-order-retrace.spec.ts`：4 张地图 + 2 个场景的自动化用例
- 未修改 `tests/e2e/helpers/blankMapDraw.ts`、`tests/e2e/helpers/scenarioReplay.ts`（场景事件延后需要的最小 additive option 见 §5）

---

## 1. 地图：人的绘制顺序

| 阶段                 | 做什么                                                                                                                      | 为什么排在这里                                                            |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| 1. `main-lanes`      | 先画**主路/主干道车道**（多车道或最长的道路）                                                                               | 搭骨架、定视野；后续连接和分组有参照物                                    |
| 2. `connector-lanes` | 再画**连接车道 / 剩余车道**（按长度降序）                                                                                   | 主干道画完再补匝道、转弯、短连接段，符合人脑“先骨架后枝节”                |
| 3. `topology-check`  | 通过 **Lane Inspector 的 Successors 字段**手工连接一对本应相接的车道，并验证 Inspector 出现可点击 lane chip                 | 拓扑在车道画完后确认；Inspector 是稳定、可验证的真实 UI 路径（不伪造）    |
| 4. `boundaries`      | 用 **Boundary Brush** 在一条“孤立”车道边缘刷 `Curb`，Inspector 验证边界类型                                                 | 边界是车道级属性；刷在确定不会被相邻车道抢命中点的边缘                    |
| 5. `road-grouping`   | 通过图层树 `+ Road` 与 Road Inspector `Add section` 建道路/路段骨架                                                         | 分组是“车道画完之后”的整理动作；**车道拖入 section 仍是 opt-in**（见 §4） |
| 6. `small-elements`  | 停车场 → 斑马线 → junction/pncJunction → clearArea/area → `signal` → `stopSign` → `yieldSign` → `speedBump` → `barrierGate` | 小元素最后点，避免大量小实体干扰主路绘制和拾取                            |
| 7. 导出 + 回读       | 导出 Apollo text，校验实体块、拓扑引用与 derive 结果，再重新导入                                                            | 与 `draw-map-all` 同等验收：`lane=N road=M`                               |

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
7. **没有 road 的地图**（如 `demo`）：把 length ≥ 最长 lane × 0.6 的 lane 当作主干道（demo 只有 1 条 lane，直接是 main）。

> 顺序调整后，lane id 仍按**绘制顺序**分配为 `lane_1..lane_N`。因此 helper 同时生成 `remappedRecipe`：把每条 road 的 `sections` 里的原 lane 索引映射到新的 `lane_N`，供 `drawRoadsFromRecipe`（或我们自己的 `createRoadSkeleton`）正确分组。

### 1.2 拓扑验证：真实 UI 连接 + 导出引用检查

- 画完 lane 后，`chooseTopologyPair(plan)` 选一对**前 12 条新车 lane 中**在配方里端点重合（≤ 0.25 m）的 `(from, to)`；
- 通过图层树选中 `lane_from`，在 Inspector 的 `Successors` 输入框写入 `lane_to` 并回车；
- 断言 Inspector 的 `Successors` 出现 `button[title="lane_to"]`（可点击引用）；
- 导出后再用 `parseExportedLaneTopology` 校验：
  - 所有 `successor_id` / `predecessor_id` 都指向存在的 lane；
  - `lane_from → lane_to` 真的出现在导出文本里；
  - 所有引用的 lane id 集合大小 == 画出的 lane 数。

**为什么不对“派生拓扑数量”做精确相等断言？** 实测发现：逐条绘制时每条 lane 会单独 `fitBounds`，同一世界坐标在不同视图下被点击后取整到的经纬度可能不同，端点 `endpointKey` 量化不一致 → 自动派生的 pred/succ 数量会少于配方端点理论值（Straight_Road 实测派生 4 条，理论 35 条；Junction 155 条 vs 408 条）。因此测试断言的是：

- 无重合端点的地图（demo）：导出必须真的是 `0` 条 pred/succ，Inspector 也必须显示 `none`；
- 有重合端点的地图：导出拓扑总数 > 0，手动 Inspector 连接的那一条必须存活；
- 每条引用的 lane id 必须存在。

这既验证了真实拓扑能力，也不会被点击精度造成的“数量抖动”误判。

### 1.3 Boundary Brush 的孤立边缘启发式

Boundary Brush 实现按“离点击点最近的 lane boundary，8 m 内命中”选择目标（`findLaneBoundaryPaintHit`）。在密集平行车道里直接点某条车道边缘可能刷到隔壁车道，所以 helper：

- 对每条 lane 的中段取左右边界点（沿切线法向偏移 `widthMeters / 2`）；
- 计算该点到**其他所有 lane 中心线**的最近距离；
- 要求 `nearestOtherLaneMeters > widthMeters / 2 + 3 m`（给点击误差留 3 m 余量）；
- 命中后断言 Inspector `entity-id` 是预期 `lane_N`，且对应 `leftBoundaryType` / `rightBoundaryType` 变为 `CURB`（按钮文案在旧构建是 `Curb`，helper 用 `/^curb$/i` 兼容）。

若整张图没有满足条件的边缘，phase 会记录 `skippedReason` 而不失败（实测命中：demo lane 1、ParkingLot lane 10、Junction lane 39；Straight_Road 在 3 m 余量下没有合格边缘，phase 记录 `skippedReason` 后继续）。

### 1.4 道路分组：骨架自动 + 车道拖拽 opt-in

实测发现（与 `tests/e2e/draw-map-small-from-blank.spec.ts` 顶部注释一致）：虚拟化图层树里的 **lane → section 拖拽**在长列表 / 跨视口滚动时不稳定（命中测试与 dnd-kit 自动滚动竞态）。此外 `drawRoadsFromRecipe` 创建完 41 条 road 后图层树会滚到新 road，随后 `setTreeRowExpanded(group-road)` 找不到未渲染的行。

因此人类顺序 helper 分两层：

- **默认（稳定）**：`createRoadSkeleton` 逐条点击图层树 `+ Road`，必要时在 Road Inspector 点 `Add section`，然后滚回树顶断言 `Roads N` 组计数 = 配方 road 数。随后在 `small-elements` 阶段继续画多边形/线段。导出/回读验证 `road=M` 成立。
- **opt-in**：`assignRoadLanes: true`（测试里 `HUMAN_ORDER_ASSIGN_ROADS=1`）才调用 `drawRoadsFromRecipe(remappedRecipe)`，把每条 lane 拖进对应 section。该路径沿用已知不稳定的虚拟拖拽，默认不进通过标准。

> 手工操作时，用户就是：先画完 lane → 建 road/section → 从图层树把 lane 拖进 section。自动化里把“拖拽”保留为 opt-in，是对当前 UI 稳定性的真实反映，不是跳过能力。
>
> **精确流水线（当前）**：真实鼠标粗绘后由 `Apply exact map snapshot…` 恢复目标中的 road/section 分组与边界，无需拖拽；本节的骨架创建/拖拽仍适用于纯手工绘制与 UX 缺口评估（见 [精确复刻与验证](./exact-retrace-and-verification.md)）。

### 1.5 小元素顺序

`POLYGON_PHASE_ORDER`：

```
parkingSpace → crosswalk → junction → pncJunction → clearArea → area
```

`LINE_PHASE_ORDER`：

```
signal → stopSign → yieldSign → speedBump → barrierGate
```

同类型内部保持配方原顺序（保证确定性）。导出后用 `countTopLevelBlocks` 统计顶层 protobuf 块（`parking_space {`、`crosswalk {`、`signal {`、`stop_sign {`…），逐类与配方数量比对。

---

## 2. 场景：人的编排顺序

目标顺序：

```
自车路线（start/end/waypoints/parking/初始速度）
  → 动态车辆 / 带轨迹障碍
  → 静态障碍 / 行人 / 自行车
  → 红绿灯
  → 原始 JSON（metadata / raw extras）
```

`authorScenarioFromRecipe` 本身已经是“自车 → 障碍 → 红绿灯 → raw”，并且障碍按 `recipe.obstacles` 数组顺序创建。于是 wrapper 不需要复制巨量逻辑：

1. `planHumanScenarioOrder(recipe)` 重新排序 `recipe.obstacles`：
   - **动态** = `moving || trajectory.length > 0`；排序：`kind(vehicle<bicycle<pedestrian<static) → trajectory 长度 desc → name`；
   - **静态** = 其余；排序：`kind(staticObstacle/miscObject<pedestrian<bicycle<vehicle) → name`；
2. 生成 `orderedRecipe`（其他字段不变），直接调用 `authorScenarioFromRecipe(page, orderedRecipe)`；
3. 因为 App 导出按创建顺序输出 `scenario.entities.scenarioObjects`，所以 diff 必须对比 `orderedRecipe`（wrapper 已这样传入），否则索引比对会报顺序差异；
4. `authorScenarioInHumanOrder` 再解析导出的 `scenarioObjects[].name`，断言导出顺序 == 计划顺序。

### 5. 已知限制与最小 additive option（未改动 `scenarioReplay.ts`）

**事件（events）仍内联在所属障碍的编辑阶段**：`authorObstacle` 内部先写轨迹再 `authorEvents`，而 `authorEgo` / `authorObstacle` / `authorEvents` / `authorTrafficLight` 目前都是私有函数，不能在外部独立编排。要完全实现“红绿灯之后、raw 之前统一补事件”，需要给 `scenarioReplay.ts` 加一个很小的 additive option（不破坏现有调用）：

```ts
// AuthorScenarioOptions 增加：
eventPhase?: 'inline' | 'afterLights'; // 默认 'inline'

// authorObstacle 接收 options（或调用方传入），仅当 eventPhase === 'inline' 时执行：
if (recipe.format === 'openscenario' && options.eventPhase !== 'afterLights') {
  await authorEvents(page, obstacle);
}

// authorScenarioFromRecipe 在 lights 循环之后、patchScenarioViaRawEditor 之前：
if (options.eventPhase === 'afterLights') {
  for (const obstacle of recipe.obstacles) {
    if (obstacle.events.length === 0) continue;
    await selectObstacleFromScenarioBrowser(page, obstacle.name); // 场景面板按钮文案 `${name} · ${kind}`
    await authorEvents(page, obstacle);
  }
}
```

当前实现记录 `humanOrder.eventsInline: [obstacleName...]`，并在文档/报告里显式说明；简单场景（无事件）与复杂场景（1 个动态车 + 1 事件）都已验证语义 diff 为 0、raw extra diff 为 0。

---

## 3. 运行方式

先在 develop 机建立隔离副本（**绝不改 `~/ams-retrace-base`**）：

```bash
ssh -i ~/.ssh/id_ed25519 sakurapuare@192.168.100.162 \
  'rm -rf ~/ams-impl-HumanOrderRetrace && cp -al ~/ams-retrace-base ~/ams-impl-HumanOrderRetrace'
rsync -az -e "ssh -i ~/.ssh/id_ed25519" \
  tests/e2e/helpers/humanOrderDraw.ts \
  sakurapuare@192.168.100.162:~/ams-impl-HumanOrderRetrace/tests/e2e/helpers/
rsync -az -e "ssh -i ~/.ssh/id_ed25519" \
  tests/e2e/human-order-retrace.spec.ts \
  sakurapuare@192.168.100.162:~/ams-impl-HumanOrderRetrace/tests/e2e/
```

起私有预览端口（本机 4400 常用于别的工作，换 4412）：

```bash
ssh -i ~/.ssh/id_ed25519 sakurapuare@192.168.100.162 \
  'cd ~/ams-impl-HumanOrderRetrace && setsid nohup pnpm exec vite preview --host 127.0.0.1 --port 4412 --strictPort > /tmp/ams-human-4412.log 2>&1 < /dev/null & echo $! > /tmp/ams-human-4412.pid'
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4412/
```

跑指定地图/场景：

```bash
ssh -i ~/.ssh/id_ed25519 sakurapuare@192.168.100.162 \
  'bash -lc "cd ~/ams-impl-HumanOrderRetrace && PLAYWRIGHT_BASE_URL=http://127.0.0.1:4412 pnpm exec playwright test tests/e2e/human-order-retrace.spec.ts --project=chromium -g \"human-order map: Straight_Road_V1.0\" --reporter=line"'

# 只跑某几张图（默认若设了 HUMAN_ORDER_MAPS 就只生成匹配用例）
HUMAN_ORDER_MAPS=demo,ParkingLot_V1.0 ... -g "human-order map" ...

# 全套（4 图 + 2 场景；Junction 约 6 分钟）
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4412 pnpm exec playwright test \
  tests/e2e/human-order-retrace.spec.ts --project=chromium --reporter=line
```

可选开关：

| 环境变量                                   | 作用                                             |
| ------------------------------------------ | ------------------------------------------------ |
| `HUMAN_ORDER_MAPS=demo,Straight_Road_V1.0` | 只生成这些地图用例（不设则 4 张全生成）          |
| `HUMAN_ORDER_SKIP_TOPOLOGY_INSPECTOR=1`    | 跳过 Inspector 拓扑连接步骤（仅调试用）          |
| `HUMAN_ORDER_ASSIGN_ROADS=1`               | 打开虚拟图层树的 lane→section 拖拽（已知不稳定） |

产物：

- 报告：`.tmp/draw-recipes/reports/human-order/<map>.json`、`scenario-simple.json`、`scenario-complex.json`
- 导出文本：`.tmp/draw-recipes/exported/human-order/<map>-human.txt`
- 截图：`.tmp/draw-recipes/screenshots/human-order/<map>.png`

---

## 4. 实测结果（2026-12-25，develop 机）

| 用例                 | lane（main/connector） | road | 小元素                   |                导出拓扑（实测/理论） |                     耗时 |
| -------------------- | ---------------------: | ---: | ------------------------ | -----------------------------------: | -----------------------: |
| `demo`               |                1 (1/0) |    0 | stopSign 1               |                                0 / 0 | 12.8s test（draw 10.2s） |
| `Straight_Road_V1.0` |              26 (8/18) |   22 | —                        | 5 / 35（含 1 条 Inspector 手工连接） |      36.1s（test 38.7s） |
| `ParkingLot_V1.0`    |             41 (10/31) |   41 | parkingSpace 56          |                              39 / 49 |      134.2s（test 2.3m） |
| `Junction_V1.0`      |           251 (44/207) |  232 | crosswalk 28 + signal 21 |                            155 / 408 |      367.8s（test 6.2m） |

阶段耗时（ms，来自报告）：

| 地图               | main-lanes | connector-lanes | topology-check | boundaries | road-grouping | small-elements | export/reimport |
| ------------------ | ---------: | --------------: | -------------: | ---------: | ------------: | -------------: | --------------: |
| demo               |       1446 |               0 |           3011 |       1851 |             1 |            813 |       842 / 238 |
| Straight_Road_V1.0 |       7019 |           18696 |           3000 |  1（跳过） |          3095 |              0 |     1096 / 1460 |
| ParkingLot_V1.0    |      10305 |           35268 |           3700 |       2888 |          7599 |          70317 |               — |
| Junction_V1.0      |      30173 |          209577 |           3483 |       3819 |         38515 |          68376 |     5550 / 5710 |

场景：

| 用例                 | 导出障碍顺序（计划 = 导出）              | semanticDiffs / rawExtraDiffs |                          耗时 |
| -------------------- | ---------------------------------------- | ----------------------------: | ----------------------------: |
| simple OpenSCENARIO  | `1127 > 3599 > 3419`（两车先于静态障碍） |                         0 / 0 | 32.2s（test 1.4m 含两个场景） |
| complex OpenSCENARIO | `3937`（动态车；红绿灯 4 个；事件内联）  |                         0 / 0 |                         49.0s |

验收断言（每张图）：

- `status-entity-count` ≥ lane + road + polygon + line；
- 若存在满足孤立条件的 lane 边缘，Boundary Brush 必须真实刷到预期 lane（Straight_Road 无合格边缘，跳过不失败）；
- 导出 filename 匹配 `apollo-map-\d{14}.txt`，包含 lane 块；
- 顶层块计数与配方一致（parking_space / crosswalk / signal / stop_sign…）；
- lane id 集合数量 == 可画 lane 数，所有 pred/succ 引用存在；
- 重新导入后状态栏文本包含 `lane=N road=M`；
- 报告写出 `passed: true` 与各阶段耗时。

---

## 6. 对错误频率/恢复评估的 UX 观察

以下是在实现人类顺序时真实碰到、可直接喂给人为错误注入评估的缺口：

1. **拓扑依赖端点量化**：逐条绘制后，同世界坐标的端点未必得到相同 `endpointKey`，自动 pred/succ 会静默缺失；用户需要手动 Connect Lanes 或 Inspector 写 Successors。错误恢复路径应是：选中 lane → Inspector 补 Successors → 导出检查引用。
2. **虚拟图层树拖拽不稳定**：长道路列表（22/41/232 条）下，lane→section 拖拽会因 dnd-kit 自动滚动/虚拟行重算而丢 drop；建 road 后树还会滚离顶部。建议评估把拖拽改成“选中 lane + Inspector 选择 road/section”或提供显式按钮，作为误操作后的恢复路径。
3. **Boundary Brush 在密集车道中可能刷到隔壁**：8 m 命中半径 + 最近 boundary 选择在相邻车道间距小时有歧义；需要依赖 Undo 或重新刷。测试里必须挑孤立边缘。
4. **场景事件与障碍耦合**：没有独立的“事件阶段”，用户想最后统一补事件只能逐个选障碍；这会让“先改车再改事件”工作流产生不必要的来回选择/误选风险。
5. **阶段校验不可见**：目前只有最终导出验证，用户画到一半无法知道拓扑/分组是否漏了；如果未来加阶段汇总（如 Topology 缺 12 条）可降低错误发现延迟。

---

## 7. 结论

- 地图：人类顺序可稳定执行并通过导出/回读验收；主干道/连接车道、拓扑检查、边界、道路骨架、小元素分阶段都有确定性规则与断言。**当前精确验收**改由「粗绘 + Toolbox 精确快照」完成：16/16 张地图与 canonical 目标完整 protobuf 深比较 `diffs=0`，road 分组/拓扑/Overlap/属性全部精确恢复，不再依赖虚拟树拖拽。
- 场景：通过重排 `recipe.obstacles` 复用现有 `authorScenarioFromRecipe`，实现了自车 → 动态 → 静态 → 红绿灯 → raw 的顺序；当前 `scenarioReplay.ts` 以原始 source JSON 为模板合并 UI 值，380/380 场景导出与源 JSON 严格深比较 `failures=0`（`semanticDiffs` / `rawExtraDiffs` / `jsonDiffs` / `authoredModelDiffs` / `mergeDiffs` 全 0）。
- 未修改既有 helper 行为；新增代码集中在 `humanOrderDraw.ts` 与本 spec。
- 精确流水线操作手册：[精确复刻与验证](./exact-retrace-and-verification.md)；结果：[2026-12-25 全量精确复刻结果](../audits/2026-12-25-exact-retrace-results.md)；录屏：[操作录屏](./operation-videos.md) / [操作录屏画廊](./retrace-gallery.md)；Toolbox 下采样与快照：[map-snapshot-and-downsampling](./map-snapshot-and-downsampling.md)。
