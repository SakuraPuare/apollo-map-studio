---
title: 从空白重绘/复刻全量结果（2026-12-25，历史记录）
description: 早期 16 张地图（0.25 m 下采样配方）与 20 个场景集 / 380 个场景的几何/实体级重绘记录，作为复刻历史基线保留。
---

# 从空白重绘 / 复刻全量结果（2026-12-25）

::: warning 已取代的历史记录
本报告是第一轮**几何/实体级**结果，只校验几何与实体数量，不校验道路分组、拓扑、属性与 overlap，并使用早期的 Raw JSON 编辑方式。其后续报告 [全量精确复刻结果（2026-12-25）](./2026-12-25-exact-retrace-results) 同样基于快照辅助的历史方法；两者均已被当前纯 UI 复刻流程取代。当前流程与命令见 [精确复刻与验证指南](../guide/exact-retrace-and-verification)，最新报告状态见 [验证报告索引](./index)。
:::

> 执行环境：64C/62G 构建机，Chromium + SwiftShader WebGL，Playwright real-UI E2E，每个操作使用独立副本与隔离端口。
> 配方：`tests/e2e/fixtures/draw-recipes/{maps,scenarios}`；教程：[从空白手绘官方地图](../guide/draw-map-from-blank.md)、[实战走查教程](../guide/tutorial-concrete-walkthroughs.md)、[全部地图重绘索引](../guide/retrace-maps/index.md)、[全部场景复刻索引](../guide/retrace-scenarios/index.md)。

## 1. 地图重绘结果（16 张）

- 配方全部以 **0.25 m 容差**（RDP）生成并独立校验：`scripts/validate-draw-recipes.mjs` 通过 16/16，lane 最大偏差 0.24998 m、polygon 0.24970 m、line 0.15748 m。
- 统一执行命令：`DRAW_RETRACE_MAP=<name> PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> pnpm exec playwright test tests/e2e/draw-map-all-from-blank.spec.ts --project=chromium -g "<name>:"`。
- 每条 lane/多边形/线由真实鼠标逐锚点点击 + `Enter` 提交；每条 lane 按需放大到实体范围（per-entity framing）。历史流程中 `road` 分组不在自动化绘制路径内（配方与教程提供完整分组步骤），因此回导状态均为 `road=0`。

| 地图                         | 可绘制实体（lane/poly/line） | 退化跳过 |        耗时（draw → total） | 状态栏实体 |      导出 | 回导 / 结论                          |
| ---------------------------- | ---------------------------- | -------: | --------------------------: | ---------: | --------: | ------------------------------------ |
| `demo`                       | 1 / 0 / 1                    |        0 |               11.3s → 19.1s |          3 |  176.8 KB | `lane=1 road=0` · PASS               |
| `Straight_Road_V1.0`         | 26 / 0 / 0                   |        0 |               79.8s → 86.9s |         26 |   3.41 MB | `lane=26 road=0` · PASS              |
| `ParkingLot_V1.0`            | 41 / 56 / 0                  |        0 |             389.2s → 396.7s |        159 |   2.76 MB | `lane=41 road=0` · PASS              |
| `Curve_Road_V1.0`            | 81 / 0 / 0                   |        0 |             236.8s → 249.4s |         89 |  11.46 MB | `lane=81 road=0` · PASS              |
| `Junction_V1.0`              | 251 / 28 / 21                |        0 |               527.7s → 553s |        714 |  27.14 MB | `lane=251 road=0` · PASS             |
| `borregas_ave`               | 60 / 8 / 17                  |        0 |             174.9s → 184.0s |        344 |   3.60 MB | `lane=60 road=0` · PASS              |
| `apollo_virtual_map`         | 205 / 24 / 9                 |        0 |             552.4s → 563.5s |       1091 |  20.69 MB | `lane=205 road=0` · PASS             |
| `xh_2025_gs_contest`         | 223 / 67 / 8                 |        1 |             462.2s → 471.5s |        816 |  13.08 MB | `lane=223 road=0` · PASS             |
| `xh_2024_contest`            | 369 / 92 / 28                |        0 |             765.9s → 776.3s |       1475 |  19.11 MB | `lane=369 road=0` · PASS             |
| `xh_2025_contest`            | 435 / 91 / 30                |        0 |             869.8s → 882.2s |       1687 |  23.66 MB | `lane=435 road=0` · PASS             |
| `Xh_2026_contest`            | 552 / 87 / 32                |        8 |             842.7s → 857.8s |       1779 |  33.50 MB | `lane=552 road=0` · PASS             |
| `san_mateo`                  | 1305 / 257 / 160             |        0 |           3054.9s → 3068.6s |       6291 |  75.47 MB | 仅绘制+导出（回导跳过） · PASS       |
| `sunnyvale_loop`             | 3061 / 273 / 103             |        0 |           5418.6s → 5447.3s |       9647 | 176.93 MB | 跳过回导 · PASS（1.5h）              |
| `sunnyvale_big_loop`         | 3684 / 297 / 176             |        0 |           6756.5s → 6785.3s |      11759 | 200.65 MB | 跳过回导 · PASS（1.9h）              |
| `sunnyvale_with_two_offices` | 3688 / 307 / 176             |        0 |           6745.8s → 6777.0s |      11777 | 200.82 MB | 跳过回导 · PASS（1.9h）              |
| `sunnyvale`                  | 20769 / 2145 / 921           |       29 | 未完成（记录时 3.5k/23.8k） |          — |         — | 23,864 实体，仅绘制；预计 >4h 长任务 |

### 退化车道

源长度 <0.55 m 的车道低于编辑器 0.5 m 异点阈值（且 zoom 22 像素取整会把 0.506 m 压到 0.499 m），配方标记 `degenerate: true` 由自动化跳过；不影响其余几何。清单：`xh_2025_gs_contest` 1 条（lane 137，2.4 mm）、`Xh_2026_contest` 8 条（`lane_404–407`、`lane_416–419`）、`sunnyvale` 29 条。手工绘制时可在 Inspector 数值编辑器创建极小/合并车道，或按配方跳过并在属性/文档中注明。

## 2. 场景复刻结果（20 个场景集 / 380 个场景）

- 每个场景从 **Scene 模式 → File → New Scenario** 的空白场景开始：选择格式与 Custom PROJ → 画布工具放置 Ego/障碍物/红绿灯（真实鼠标点击）→ Inspector 精确回填（位置容差 0.25 m 级）→ 轨迹/事件/红绿灯相位编辑 → Raw JSON 编辑器补 `meta` / `rawExtras` → `File → Export Scenario` → 解析导出 JSON 与配方做归一化语义 + rawExtras 比对。
- 运行方式：`DRAW_ALL_SCENARIOS=1 DRAW_SCENARIO_ONLY=<setId 或场景名> PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts --project=chromium -g "corpus sweep"`。
- 结果：**380/380 场景导出 JSON 通过离线复检**（`tests/e2e/verify-retrace-exports.spec.ts` → `verified=380/380 failures=0`，逐场景比对归一化语义与 rawExtras，0 差异；详见 §3 复检）。全量在 25 个分片（20 个场景集，182 场景集拆 5 片、51 场景集拆 2 片）并行执行后补跑失败项与遗漏集，所有导出 JSON 均落盘。早期在高并发下出现的失败均为测试 harness 竞态（blob URL 1 s revoke、CodeMirror `fill` 超时、近距轨迹点双击提前提交），已分别通过测试桥接延迟清理、剪贴板粘贴、650 ms 间隔 + Inspector 补点修复。

### 逐场景集索引

每个场景的完整步骤（第 1 步新建 → 第 7 步导出）见 [全部场景复刻索引](../guide/retrace-scenarios/index.md)：

| 场景集                     | 场景数 | 格式         | 引用地图                                                     |
| -------------------------- | -----: | ------------ | ------------------------------------------------------------ |
| `64d33ca5cc88d03284295d74` |      4 | classic      | `apollo_virtual_map`                                         |
| `654cf9f68a0729bc098dd52a` |      7 | classic      | `apollo_virtual_map`                                         |
| `665f4cd8d151dbe34bb51fc9` |      7 | classic      | `apollo_virtual_map` / `xh_2024_contest` / `xh_2025_contest` |
| `6662d8cc9f41feb59565ec6b` |      1 | classic      | `apollo_virtual_map`                                         |
| `6686c2f60449d8896f961b87` |      1 | classic      | `apollo_virtual_map`                                         |
| `66a773b372c09bd84290a7bf` |      1 | classic      | `xh_2024_contest`                                            |
| `66c448eb7f5c5f38c0745279` |      9 | openscenario | `ParkingLot_V1.0` / `Straight_Road_V1.0`                     |
| `66c44a177f5c5f42a774527a` |    182 | openscenario | `san_mateo` / `Xh_2026_contest` 等                           |
| `66c44a85f35ff86b467afeb7` |     51 | openscenario | `ParkingLot_V1.0` / `Straight_Road_V1.0` 等                  |
| `67f33e951abf4bbcf2d417f0` |     16 | openscenario | `Xh_2026_contest`                                            |
| `6863ade7adf221787d78130f` |     15 | openscenario | `Xh_2026_contest`                                            |
| `6880c29dacb66478b25609c4` |      9 | openscenario | `Xh_2026_contest`                                            |
| `6899bd325f65e6046e51d837` |      5 | openscenario | `Xh_2026_contest`                                            |
| `68b03b60eb546c0c06507b8e` |     13 | openscenario | `Xh_2026_contest`                                            |
| `68ef8eb4463ca973b5483cc3` |      9 | openscenario | `Xh_2026_contest`                                            |
| `69d52dd10e41e17bc62fda1a` |     13 | openscenario | `Xh_2026_contest` / `san_mateo`                              |
| `6a338439bd154fbd1183667a` |      8 | openscenario | `Curve_Road_V1.0` / `Xh_2026_contest` / `san_mateo`          |
| `6a58a383f07459a25d698093` |     10 | openscenario | `Xh_2026_contest`                                            |
| `6a6c99a3abf06e2d1d590840` |      8 | openscenario | `Xh_2026_contest`                                            |
| `6a803b6888402142a8986548` |     11 | openscenario | `Xh_2026_contest`                                            |

## 3. 离线复检与测试代码修复

- **语义/rawExtras 复检**：`RETRACE_EXPORT_DIR=<dir> PLAYWRIGHT_BASE_URL=http://127.0.0.1:4400 pnpm exec playwright test tests/e2e/verify-retrace-exports.spec.ts --project=chromium` → `[verify-exports] verified=380/380 failures=0`（1 passed, 2.8s）。
- **地图辅助函数修复**：逐实体取景（短车道在全图缩放下不可点击）、近距锚点慢点击、退化车道跳过、60 s blob 清理、超时兜底。
- **场景辅助函数修复**：大 JSON 用剪贴板粘贴替代 CodeMirror `locator.fill`；近距轨迹顶点 650 ms 间隔 + Inspector `Add vertex` 补点；Raw 元信息缺失/事件字段保持；导出下载 blob 竞态修复。
- **操作录屏**：`tests/e2e/record-operations.spec.ts` + `scripts/record-retrace-videos.mjs`（`pnpm record:videos`）为每个地图、场景与短操作录制 WebM，见 [操作录屏](../guide/operation-videos.md)。在含全部交互改进的构建上录制了 13 个代表性操作：`map-demo` / `Straight` / `ParkingLot` / `Curve` / `Junction`、3 个代表场景（classic 16 障碍物、simple OSC、complex 轨迹+事件+4 灯）、5 个短操作（画 lane / 画 polygon / 放 obstacle / 编辑事件 / 导出回导）；**13 passed (14.2m)**，共 110 MB，输出到 `.tmp/retrace-videos/`（含 `manifest.json` 与本地 `index.html` 画廊）。`--all` 可录 16 张地图 + 380 个场景 + 5 个短操作。

## 4. 交互改进（基于 E2E 观察）

评估结论已并入以下改进项，原始评估日志不纳入版本库：

- **地图**：提交失败不再静默（`status-notice` 提示具体原因、保留草稿）；快速点击不再吞掉异点（输入去重 1px/50ms + 距离感知双击提交）；选中实体聚焦缩放上限 18→22；工具栏新增 **Fit map content**；新增「保持绘制工具」开关（Settings/工具栏图钉，提交后自动继续画下一条，默认关闭，撤销逻辑已适配空草稿）；LayerTree 支持多选拖拽批量移动车道/道路/RSU，并在失败时显示 `status-notice` 原因。
- **场景**：`NumRow`/`OptionalNumRow`/点/事件/相位数字输入改本地草稿（修复输入负号被吞/回弹、可选空值）；场景 undo 只记录文档编辑（选择/通知不污染历史、上限 500、撤销后清理悬挂选中）。
- **导出**：空白自建地图首次导出按绘制坐标建议 CRS（Local ENU / UTM zone），不再一律默认 UTM 50N。

## 5. 人工工作流顺序与错误率评估

- **人工工作流顺序**（[human-workflow-order](../guide/human-workflow-order.md)）：地图按「主干道/主路 → 连接车道 → 拓扑连接（Inspector Successors 手工验证）→ Boundary Brush 边界 → 道路/路段分组 → 停车位/斑马线/信号灯等小元素 → 导出回读」顺序执行；场景按「Ego 路线 → 动态车辆/轨迹 → 静态障碍/行人 → 红绿灯 → Raw 元信息」排序。已在 demo / Straight_Road_V1.0 / ParkingLot_V1.0 / Junction_V1.0 与 simple/complex OpenSCENARIO 上真实 UI 通过（`tests/e2e/human-order-retrace.spec.ts`）。
- **错误率与恢复评估**（[error-frequency-and-recovery](../guide/error-frequency-and-recovery.md)）：注入 24px 级误点、错工具、错误宽度、误删、双击提前提交、错误触发与错误动作等模拟误操作，再用 Ctrl+Z、Esc、Inspector 修正与重画恢复并核对导出语义。验证结果：map-demo 9/9、map-parkinglot-slice 9/9、scenario-classic 3/3 恢复成功；scenario-openscenario 因收尾提前停止为 7/8（未完成最终核对）。主要交互发现：误操作当时为静默处理；场景放置需 2 次 Ctrl+Z 才移除；新增事件 Ctrl+Z 未撤销（需 Delete）；Connect Lanes 无预览与确认且第二次点击立即改几何；双击 ≥2 锚点即提交。相关改进（status-notice、距离感知双击、撤销历史清理、sticky draw 开关等）已落地。

## 6. 限制与未覆盖（历史流程）

- 属性逐字段保真（lane turn/speedLimit/type、road 边界、signal 多 stop line）在当时仍需手工 Inspector 修正或 Raw 编辑；历史自动化默认只画几何/元素类型并导出回读。当前流程通过 Inspector 表单与批量实体属性表写入非几何字段。
- **road 分组**：配方提供完整 `roads[].sections[][]`，教程逐步说明；历史自动化默认不执行虚拟树拖拽（`DRAW_MAP_ROADS=1` opt-in）。
- 退化车道（<0.55 m）跳过，见 §1。
- 超大图：`sunnyvale`（20,798 lane / 23,864 实体）单次真实点击重绘预计 >4 小时，历史自动化以 `DRAW_MAP_SKIP_EXPORT=1` 长任务运行；其他超大图预计 1.5–2 小时。
- 时间轴/场景事件高级结构（多条件 AND/OR、act/story 触发）与部分仅存在于原始文档的字段在当时通过 Raw 编辑器保留，不在表单建模范围。
