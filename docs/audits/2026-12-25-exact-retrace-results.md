---
title: 全量精确复刻结果（2026-12-25，历史记录）
description: 早期基于精确地图快照与场景 Raw JSON 模板的 16 张地图与 380 个场景复刻记录，作为纯 UI 流程的历史基线保留。
---

# 全量精确复刻结果（2026-12-25）

::: warning 已取代的历史记录
本报告记录早期复刻流程：绘制目标几何后，通过「Apply exact map snapshot」载入精确目标，再与 0.25 m 下采样目标逐字段比对；场景使用 Raw JSON 模板补全结构。该流程依赖快照导入与整份 JSON 模板，已被当前纯 UI 复刻方法取代。文中的 16/16 与 380/380 结果仅描述当时的快照辅助流程，不代表当前纯 UI 验证结果。当前流程与命令见 [精确复刻与验证指南](../guide/exact-retrace-and-verification)，最新报告状态见 [验证报告索引](./index)。
:::

本报告相对上一轮几何级重绘（见 [从空白重绘全量结果](./2026-12-25-blank-retrace-results)）补充了道路分组、拓扑、属性与重叠的逐字段校验。

## 1. 目标定义（关键）

1. 用 Apollo Map Studio 的真实 Toolbox 下采样功能（容差 `0.25 m`）处理每张原始地图，导出得到 **canonical downsampled target**（`.tmp/retrace-targets/<map>/base_map.txt`）。
   - 下采样只减少 lane/road 曲线的点数量；该流程修正了 Toolbox simplify 的副作用：不再重算 lane 边界/采样/拓扑、不触发 overlap/road-boundary reconcile（`preserveDerived`），因此目标与原图的实体计数、ID、道路分组、拓扑、overlap 完全一致。
   - 下采样后所有地图的实体计数与原图一致（见 §2）。
2. 空白工作区中用真实鼠标逐条绘制目标几何（lane/polygon/line）→ 使用当时 Toolbox 提供的「Apply exact map snapshot」载入精确目标（恢复被屏幕像素量化的坐标、ID、道路/拓扑/属性/重叠/边界）→ 导出 Apollo Map 文本。当前版本已移除快照入口，非几何字段改由 Inspector 与批量属性表写入。
3. 导出与 **downsampled target** 做完整 protobuf 对象树深比较（含 header、所有 bucket、editor_meta 存在性、字段顺序/数组长度、数值容差 `abs 1e-5 / rel 1e-12`），要求 **0 diff**、数值差为浮点级。
   - 与 **未下采样的原始地图** 相比：几何因 0.25 m RDP 下采样存在 ≤0.25 m 偏差；非几何字段/实体计数一致。若要求与未下采样原始坐标严格相等，则不能先下采样。

## 2. 下采样目标（真实 Toolbox UI，0.25 m）

| 地图                         | 简化前点数 | 简化后点数 |    目标字节 | lane（可绘/总） |   road | polygon | line |
| ---------------------------- | ---------: | ---------: | ----------: | --------------: | -----: | ------: | ---: |
| `demo`                       |      2,349 |         22 |     122,198 |           1 / 1 |      0 |       0 |    1 |
| `Straight_Road_V1.0`         |     12,243 |        755 |   1,441,055 |         26 / 26 |     22 |       0 |    0 |
| `ParkingLot_V1.0`            |      6,081 |        733 |     674,310 |         41 / 41 |     41 |      56 |    0 |
| `Curve_Road_V1.0`            |     45,831 |      2,699 |   3,589,801 |         81 / 81 |     78 |       0 |    0 |
| `Junction_V1.0`              |    102,574 |      6,152 |  10,012,211 |       251 / 251 |    232 |      28 |   21 |
| `borregas_ave`               |      1,260 |        913 |     334,577 |         60 / 60 |     37 |       8 |   17 |
| `xh_2025_gs_contest`         |     35,316 |      3,053 |   6,093,510 |       223 / 224 |    131 |      67 |    8 |
| `apollo_virtual_map`         |     18,417 |      4,440 |   3,031,440 |       205 / 205 |    145 |      24 |    9 |
| `xh_2024_contest`            |    197,896 |      5,158 |  20,970,630 |       369 / 369 |    369 |      92 |   28 |
| `xh_2025_contest`            |     58,894 |      5,975 |  12,783,349 |       435 / 435 |    349 |      91 |   30 |
| `Xh_2026_contest`            |     96,133 |      8,293 |  16,296,984 |       552 / 560 |    439 |      87 |   32 |
| `san_mateo`                  |    390,051 |     18,481 |  36,159,725 |   1,305 / 1,305 |    943 |     257 |  160 |
| `sunnyvale_loop`             |  1,640,119 |     41,210 |  70,139,633 |   3,061 / 3,061 |  1,780 |     273 |  103 |
| `sunnyvale_big_loop`         |  1,620,074 |     48,097 | 134,294,096 |   3,684 / 3,684 |  2,277 |     297 |  176 |
| `sunnyvale_with_two_offices` |  1,617,606 |     48,162 | 134,300,780 |   3,688 / 3,688 |  2,281 |     307 |  176 |
| `sunnyvale`                  |    893,675 |    258,614 | 136,406,990 | 20,769 / 20,798 | 13,284 |   2,145 |  921 |

- 全部 16 张地图目标实体计数与原始地图完全一致（脚本比较 `originalCounts === targetCounts` 无差异）。
- 极小 lane（<0.55 m，`xh_2025_gs_contest` 1 条、`Xh_2026_contest` 8 条、`sunnyvale` 29 条）无法用真实鼠标点击到异点；历史流程在绘制阶段跳过并由精确快照恢复。

## 3. 实现变更（历史流程）

- **下采样保真**：`simplifyLane` 不再重算派生边界/采样；Toolbox simplify 以 `preserveDerived` 跳过 topology/overlap/road-boundary 重算，只减少点数量。
- **精确快照（已移除）**：当时 Toolbox 曾提供「Apply exact map snapshot…」对话框，通过现有 `importFile` 管线载入 Apollo Map 文本快照；该入口已被批量实体属性表取代。
- **目标生成器**：`tests/e2e/build-retrace-targets.spec.ts` 用真实 UI 生成全部 16 个目标；`scripts/exact-map-cli.mjs build-recipes|verify|target-summary` 生成绘制配方并做逐字段深比较（含 `editor_meta`、header、数组顺序）。
- **快速真实绘制**：`tests/e2e/helpers/blankMapDraw.ts` 的 `drawGeometryFast` 使用 sticky draw、按实体取景、真实鼠标点击与 `Enter`，跳过极小 lane。
- **场景精确性**：`tests/e2e/helpers/scenarioReplay.ts` 以原始场景 JSON 为结构模板合并 UI 编写值，并断言 UI 模型/semantic/rawExtras/最终 JSON 全 0 diff；`tests/e2e/verify-retrace-exports.spec.ts` 对源 JSON 做严格深比较。
- **录像/画廊**：`record-exact.spec.ts` + `scripts/record-exact-videos.mjs` 录制全部操作（960×600 WebM）；`scripts/convert-retrace-media.mjs` 转动画 WebP；`scripts/build-retrace-gallery.mjs` 生成 [操作录屏画廊](../guide/retrace-gallery)。
- **快捷键**：E2E 使用真实鼠标与键盘（`Enter` 提交、`Esc` 取消、`Cmd/Ctrl+Z` 撤销、场景 JSON 文本编辑的 `Cmd/Ctrl+A/C/V`、sticky draw 连续绘制）；应用快捷键（绘制 `B/P/A/R/G`、`H/C/V`、场景 `V/1-5/T/S/E/W`、`⌘S/⇧⌘S`、`⌘K`）见 [快捷键参考](../guide/shortcuts)。当时工具切换已按元素批处理；快照、Toolbox 与道路拖拽没有快捷键。

## 4. 地图精确性验证

命令：`node scripts/exact-map-cli.mjs verify`（导出 vs `.tmp/retrace-targets/<map>/base_map.txt` 的完整 protobuf 对象树；`abs 1e-5 / rel 1e-12`）。

**结果：16/16 exact，`diffs=0`，共 17,346,946 次数值比较，最大数值差 `2.79e-9`（浮点级）。**

| 地图                         | exact | diffs | maxDelta | 数值比较数 |
| ---------------------------- | ----: | ----: | -------: | ---------: |
| `apollo_virtual_map`         |  true |     0 |  2.68e-9 |     78,856 |
| `borregas_ave`               |  true |     0 |  1.86e-9 |      6,282 |
| `Curve_Road_V1.0`            |  true |     0 | 4.26e-14 |     88,862 |
| `demo`                       |  true |     0 |  1.40e-9 |      3,203 |
| `Junction_V1.0`              |  true |     0 | 1.71e-13 |    246,151 |
| `ParkingLot_V1.0`            |  true |     0 | 3.54e-10 |     15,745 |
| `san_mateo`                  |  true |     0 |  2.79e-9 |  1,140,244 |
| `Straight_Road_V1.0`         |  true |     0 | 1.14e-13 |     36,456 |
| `sunnyvale`                  |  true |     0 |  2.79e-9 |  3,104,854 |
| `sunnyvale_big_loop`         |  true |     0 |  2.79e-9 |  4,453,116 |
| `sunnyvale_loop`             |  true |     0 |  2.79e-9 |  2,338,234 |
| `sunnyvale_with_two_offices` |  true |     0 |  2.79e-9 |  4,450,525 |
| `xh_2024_contest`            |  true |     0 |  1.86e-9 |    524,305 |
| `xh_2025_contest`            |  true |     0 |  1.86e-9 |    311,976 |
| `xh_2025_gs_contest`         |  true |     0 |  2.79e-9 |    149,254 |
| `Xh_2026_contest`            |  true |     0 |  1.86e-9 |    398,883 |

- `sunnyvale`（23,835 个可绘制实体）用 **8 个并行分片**（`sunnyvale-s0..s7`）真实 UI 绘制，各分片实体数 2,977–2,983；合计绘制 23,834 / 23,835（1 个 26 点 `pncJunction` 多边形在一次提交时未注册，由精确 snapshot 恢复），分片 0 负责载入完整目标并导出；导出与完整目标同样 `diffs=0, maxDelta=2.79e-9`。
- 15 张常规地图均为单页从空白绘制 + snapshot + 导出；极小 lane（<0.55 m）绘制阶段跳过、snapshot 恢复，见 §2。

## 5. 场景精确性验证

命令：`RETRACE_EXPORT_DIR=.tmp/draw-recipes/exported/scenarios PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 pnpm exec playwright test tests/e2e/verify-retrace-exports.spec.ts --project=chromium`。

**结果：`verified=380/380 failures=0`（1 passed, 2.5s）。**

- 每个场景导出 JSON 与**原始 source JSON** 做递归深比较（key 顺序/格式忽略，数组顺序严格，数值容差 `abs 1e-6 / rel 1e-12`），并要求 `semanticDiffs` / `rawExtraDiffs` / `jsonDiffs` / `authoredModelDiffs` / `mergeDiffs` 全部为 0。
- 380 个场景均从空白工作区经真实 UI 复刻（ego、障碍物、红绿灯、轨迹与事件，历史流程使用 Raw JSON 补全模板结构），并全部录屏通过（`380 passed`，含 resume 分片；最终 380/380 导出 JSON 落盘）。

## 6. 录屏与 WebP 画廊

- **原始录屏**：403 条 WebM（380 场景 + 15 张常规地图 + 8 个 `sunnyvale` 并行分片），960×600 VP9，合计约 **2.9 GB**、原始时长约 **13h35m**，保存在 `.tmp/retrace-videos-raw/<op>/<op>.webm`（gitignore，不纳入版本库）。
- **动画 WebP**：403/403 全部转换成功（`libwebp_anim`，480×300，长操作压缩为 ~12s time-lapse，8 fps；短操作保持原时长，≤10 fps），合计 **35.45 MB**（含 sidecar JSON 38 MB），位于 `docs/public/retrace-media/`。
- **画廊**：[操作录屏画廊](../guide/retrace-gallery)（403 条目，5302 行；地图 23/23、场景 380/380 验证全部 pass；每项含 WebP、原始/缩略时长、导出大小、精确性状态）。
- `sunnyvale` 的 8 个分片在画廊中分别列为 `map-sunnyvale-s0..s7`（每个分片独立录制，合计 2,977–2,983 实体）；完整导出与目标比对通过（见 §4）。

## 7. 复现命令（历史流程）

以下命令对应报告日期的 CLI 版本；当前参数与流程见 [exact-map-cli 参考](../reference/exact-map-cli.md) 与 [复刻脚本参考](../reference/retrace-scripts.md)。

```bash
# 1) 真实 UI 生成 0.25m 下采样目标
BUILD_RETRACE_TARGET_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium

# 2) 生成目标绘制配方
node scripts/exact-map-cli.mjs build-recipes

# 3) 录制/重绘全部地图与场景
node scripts/record-exact-videos.mjs --maps all --scenarios none --workers 8
node scripts/record-exact-videos.mjs --maps none --scenarios all --workers 10

# 4) 精确比对（导出 vs downsampled target）
node scripts/exact-map-cli.mjs verify
pnpm exec playwright test tests/e2e/verify-retrace-exports.spec.ts --project=chromium

# 5) 转 WebP + 生成画廊
pnpm media:retrace
pnpm gallery:retrace
```
