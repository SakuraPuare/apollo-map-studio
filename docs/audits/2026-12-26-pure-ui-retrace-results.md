---
title: 全量纯 UI 复刻结果（2026-12-26）
description: 16 张地图与 380 个场景在无快照、无整份 Raw JSON 模板约束下，从空白工作区纯 UI 绘制/编写的最终验证结果。
---

# 全量纯 UI 复刻结果（2026-12-26）

本报告是当前 **纯 UI 复刻** 流程的最终验收记录，取代早期依赖「Apply exact map snapshot」与 Raw JSON 模板的历史报告。

## 1. 方法与约束

- **目标地图**：用 Toolbox 的真实 UI 把原始地图下采样到 0.25 m（`preserveDerived`），产出 `base_map.txt`、`draw.json`、`attributes.json`。
- **地图几何**：在空白工作区用真实鼠标逐条绘制 lane / polygon / line；lane 使用 `Draw Polyline` 精确折线工具保留官方顶点（不做曲线重采样），停止线等线要素通过画布折线工具创建。
- **地图非几何与多曲线停止线**：通过 Toolbox 的 **Entity attributes…** 批量 TSV 表单、Inspector 表单与 Map Metadata 表单写入；多停止线信号通过 signal 表的可选 `stopLines` 列一次性补全（`^` 分曲线、`+` 分顶点）。不使用目标快照、不导入目标地图文件。
- **场景**：每个场景从空白场景开始，通过画布工具、Inspector、ScenarioPropertiesEditor 表单树与受控未知字段表单编写；不粘贴整份 Raw JSON 模板。
- **验真口径**：
  - 非几何字段严格相等（`nonGeometryDiffs = 0`）；实体集合按 `entityType + id` 匹配相等（`entitySetDiffs = 0`）；两侧几何均存在（`geometryMissing = 0`）。
  - 几何坐标按米制数值偏差报告最大/平均偏差（`geometryMaxDeltaMeters` / `geometryMeanDeltaMeters`）；该指标覆盖绘制的中心线/多边形/停止线，以及编辑器根据绘制几何派生的边界与采样配置，因此派生采样密度差异会放大最大值。

## 2. 地图验证结果（16/16）

统一验证命令（在 `develop` 构建机的 `~/ams-pure-ui-test` 副本）：

```bash
node scripts/exact-map-cli.mjs verify \
  --target-dir .tmp/retrace-targets \
  --export-dir .tmp/retrace-exports/maps \
  --report .tmp/retrace-reports/map-exactness-pure-ui.json
```

**结果：16/16 `exact=true`，`nonGeometryDiffs=0`，`entitySetDiffs=0`，`geometryMissing=0`。**

| 地图                         | exact | 非几何差异 | 实体集差异 | 几何缺失 | 实体数 | 几何最大偏差 (m) | 几何平均偏差 (m) |
| ---------------------------- | ----: | ---------: | ---------: | -------: | -----: | ---------------: | ---------------: |
| `apollo_virtual_map`         |  true |          0 |          0 |        0 |  1,300 |            93.36 |             3.03 |
| `borregas_ave`               |  true |          0 |          0 |        0 |    265 |            49.22 |             1.04 |
| `Curve_Road_V1.0`            |  true |          0 |          0 |        0 |    159 |           211.61 |             0.27 |
| `demo`                       |  true |          0 |          0 |        0 |      3 |             1.75 |             0.03 |
| `Junction_V1.0`              |  true |          0 |          0 |        0 |    780 |           229.52 |             0.57 |
| `ParkingLot_V1.0`            |  true |          0 |          0 |        0 |    198 |            26.41 |             0.16 |
| `san_mateo`                  |  true |          0 |          0 |        0 |  7,604 |            54.58 |             3.05 |
| `Straight_Road_V1.0`         |  true |          0 |          0 |        0 |     48 |            55.47 |             0.73 |
| `sunnyvale`                  |  true |          0 |          0 |        0 | 95,720 |            98.12 |             2.21 |
| `sunnyvale_big_loop`         |  true |          0 |          0 |        0 | 14,477 |           147.23 |             3.21 |
| `sunnyvale_loop`             |  true |          0 |          0 |        0 | 11,742 |            59.78 |             0.41 |
| `sunnyvale_with_two_offices` |  true |          0 |          0 |        0 | 14,699 |            82.78 |             3.25 |
| `xh_2024_contest`            |  true |          0 |          0 |        0 |  1,432 |            40.35 |             0.26 |
| `xh_2025_contest`            |  true |          0 |          0 |        0 |  1,506 |            43.43 |             0.75 |
| `xh_2025_gs_contest`         |  true |          0 |          0 |        0 |    710 |            62.74 |             1.05 |
| `Xh_2026_contest`            |  true |          0 |          0 |        0 |  1,736 |           253.03 |             0.73 |

说明：

- 大图（`san_mateo`、三个 `sunnyvale_*_loop`/two_offices 与 `sunnyvale`）用 4–16 个并行分片在真实 UI 中绘制，再通过 **Toolbox → Merge map files** 合并分片导出，随后通过真实 UI 应用道路、Overlap、Header 并导出。
- `sunnyvale` 分 16 片绘制；最终合并与属性应用在 64C/62G 构建机完成，导出文件为纯 UI 结果。
- 早期历史记录中的 16 张地图目标定义与 0.25 m 下采样不变；当前报告只记录纯 UI 流程的验证数据。

## 3. 场景验证结果（380/380）

```bash
RETRACE_EXPORT_DIR=.tmp/draw-recipes/exported/scenarios \
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4480 \
pnpm exec playwright test tests/e2e/verify-retrace-exports.spec.ts --project=chromium
```

**结果：`[verify-exports] verified=380/380 failures=0`。**

- 20 个场景集、380 个场景全部从空白场景通过 UI 编写并导出。
- 校验器对源场景 JSON 与导出 JSON 做严格语义与 `rawExtras` 比对，0 失败。
- 操作录像与 WebP 画廊见 [操作录屏](../guide/operation-videos) 与 [操作录屏画廊](../guide/retrace-gallery)。

## 4. 最终版本录屏与画廊（2026-12-26 重录）

- 原始 WebM：**412** 条（380 个场景 + 15 张常规地图 + 16 个 `sunnyvale` 分片 + 1 条最终 UI 合并），约 **4.96 GB**，原始时长合计约 **29h10m**，位置 `.tmp/retrace-videos-raw/`（仅本机，不入 git）。
- 动画 WebP：**412/412** 转换成功（`libwebp_anim`，480×300，长操作压缩为约 12 秒 time-lapse），合计约 **36.87 MB**（sidecar JSON 约 1.63 MB），位于 `docs/public/retrace-media/`。
- 画廊：[操作录屏画廊](../guide/retrace-gallery.md)（412 条目；地图 32/32、场景 380/380 精确性全部 pass）。
- `sunnyvale` 分片逐条录制 `map-sunnyvale-s0..s15`，最终合并录为 `map-sunnyvale`；该重录使用最终 `Draw Polyline`、`stopLines` 属性表和 16 分片 UI 合并流程。

## 5. 复现入口

- 方法与命令：[精确复刻与验证](../guide/exact-retrace-and-verification)
- 下采样与批量属性表：[地图下采样与批量属性编辑](../guide/map-downsampling-and-attributes)
- 架构说明：[精确复刻管线架构](../architecture/exact-retrace-pipeline)
- CLI 参考：[exact-map-cli](../reference/exact-map-cli)
