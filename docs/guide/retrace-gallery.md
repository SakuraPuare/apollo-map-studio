---
title: 操作录屏画廊（全部脚本）
description: 全部地图与场景复刻操作的真实 UI 录屏缩略图（动画 WebP）画廊，含原始/缩略时长、导出结果与精确性验证状态。
---

<!-- 本页由 scripts/build-retrace-gallery.mjs 自动生成，请勿手动编辑。 -->

# 操作录屏画廊（全部脚本）

这里汇总全部操作的真实 UI 录屏缩略图（动画 WebP）：每张地图（`map-<mapName>`）与每个场景配方（`scenario-<recipeName>`）各一条。原始 WebM 只保留在本机 `.tmp/retrace-videos-raw/<op>/<op>.webm`（不入 git）；文档站点只引用转换后的 `docs/public/retrace-media/<op>.webp`。录制、转换与校验流程见 [操作录屏（每个操作一段视频）](/guide/operation-videos)。

## 概览

- 操作总数：412（地图 32 · 场景 380）
- 缩略图：412 / 412 已生成
- 缩略图合计：38,665,886 B（36.87 MB）
- 时长：原始合计 29h10m → 缩略合计 1h21m
- 精确性验证：地图 32 / 32 已验证（pass 32 · fail 0 · 未验证 0）；场景 380 / 380 已验证（pass 380 · fail 0 · 未验证 0）
- 验证报告：`.tmp/retrace-reports/map-exactness-pure-ui.json`
- 原始录屏目录：`.tmp/retrace-videos-raw`（仅本机保留，不入 git）
- 缩略图目录：`docs/public/retrace-media`（提交到仓库，供本站静态引用 `/retrace-media/`）

## 精确性验证

精确性取自原始元数据的 diff 字段（如 `semanticDiffs` / `rawExtraDiffs` / `exactness`），以及可选的验证报告（默认自动发现 `.tmp/retrace-reports/*-exactness.json`，或用 `--verification` 指定）。未验证表示既没有 diff 字段也没有对应验证记录。

- 地图：pass 32 · fail 0 · 未验证 0（共 32）
- 场景：pass 380 · fail 0 · 未验证 0（共 380）
- 报告：`.tmp/retrace-reports/map-exactness-pure-ui.json` · 生成于 `2026-12-26T04:44:49.611Z` · 16 条记录

## 地图（32）

### `map-apollo_virtual_map`

![apollo virtual map 操作录屏](/retrace-media/map-apollo_virtual_map.webp)

- 操作：`map-apollo_virtual_map` · 地图：`apollo_virtual_map` · 状态：completed
- 配方规模：lane 205 · road 145 · polygon 24 · line 9
- 时长：原始 8m13.9s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-apollo_virtual_map.webp`（480×300，175.6 KB）
- 导出：`apollo-map-20261226031158.txt` · 2,405,051 B（2.29 MB）
- 精确性：pass；diffs=0 · pathDiffs=0 · maxDelta=0 · nonGeometryDiffs=0 · entitySetDiffs=0 · geometryDiffs=50
- 原始视频：本地 `.tmp/retrace-videos-raw/map-apollo_virtual_map/map-apollo_virtual_map.webm`（不入 git）

### `map-borregas_ave`

![borregas ave 操作录屏](/retrace-media/map-borregas_ave.webp)

- 操作：`map-borregas_ave` · 地图：`borregas_ave` · 状态：completed
- 配方规模：lane 60 · road 37 · polygon 8 · line 17
- 时长：原始 2m19.0s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-borregas_ave.webp`（480×300，258.5 KB）
- 导出：`apollo-map-20261226030605.txt` · 344,252 B（336.2 KB）
- 精确性：pass；diffs=0 · pathDiffs=0 · maxDelta=0 · nonGeometryDiffs=0 · entitySetDiffs=0 · geometryDiffs=50
- 原始视频：本地 `.tmp/retrace-videos-raw/map-borregas_ave/map-borregas_ave.webm`（不入 git）

### `map-Curve_Road_V1.0`

![Curve Road V1.0 操作录屏](/retrace-media/map-Curve_Road_V1.0.webp)

- 操作：`map-Curve_Road_V1.0` · 地图：`Curve_Road_V1.0` · 状态：completed
- 配方规模：lane 81 · road 78 · polygon 0 · line 0
- 时长：原始 2m52.5s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-Curve_Road_V1.0.webp`（480×300，117.7 KB）
- 导出：`apollo-map-20261226030638.txt` · 597,585 B（583.6 KB）
- 精确性：pass；diffs=0 · pathDiffs=0 · maxDelta=0 · nonGeometryDiffs=0 · entitySetDiffs=0 · geometryDiffs=50
- 原始视频：本地 `.tmp/retrace-videos-raw/map-Curve_Road_V1.0/map-Curve_Road_V1.0.webm`（不入 git）

### `map-demo`

![demo 操作录屏](/retrace-media/map-demo.webp)

- 操作：`map-demo` · 地图：`demo` · 状态：completed
- 配方规模：lane 1 · road 0 · polygon 0 · line 1
- 时长：原始 23.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-demo.webp`（480×300，59.7 KB）
- 导出：`apollo-map-20261226030409.txt` · 6,469 B（6.3 KB）
- 精确性：pass；diffs=0 · pathDiffs=0 · maxDelta=0 · nonGeometryDiffs=0 · entitySetDiffs=0 · geometryDiffs=23
- 原始视频：本地 `.tmp/retrace-videos-raw/map-demo/map-demo.webm`（不入 git）

### `map-Junction_V1.0`

![Junction V1.0 操作录屏](/retrace-media/map-Junction_V1.0.webp)

- 操作：`map-Junction_V1.0` · 地图：`Junction_V1.0` · 状态：completed
- 配方规模：lane 251 · road 232 · polygon 28 · line 21
- 时长：原始 7m37.1s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-Junction_V1.0.webp`（480×300，192.8 KB）
- 导出：`apollo-map-20261226031122.txt` · 1,941,654 B（1.85 MB）
- 精确性：pass；diffs=0 · pathDiffs=0 · maxDelta=0 · nonGeometryDiffs=0 · entitySetDiffs=0 · geometryDiffs=50
- 原始视频：本地 `.tmp/retrace-videos-raw/map-Junction_V1.0/map-Junction_V1.0.webm`（不入 git）

### `map-ParkingLot_V1.0`

![ParkingLot V1.0 操作录屏](/retrace-media/map-ParkingLot_V1.0.webp)

- 操作：`map-ParkingLot_V1.0` · 地图：`ParkingLot_V1.0` · 状态：completed
- 配方规模：lane 41 · road 41 · polygon 56 · line 0
- 时长：原始 2m38.4s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-ParkingLot_V1.0.webp`（480×300，179.4 KB）
- 导出：`apollo-map-20261226030624.txt` · 253,787 B（247.8 KB）
- 精确性：pass；diffs=0 · pathDiffs=0 · maxDelta=0 · nonGeometryDiffs=0 · entitySetDiffs=0 · geometryDiffs=50
- 原始视频：本地 `.tmp/retrace-videos-raw/map-ParkingLot_V1.0/map-ParkingLot_V1.0.webm`（不入 git）

### `map-san_mateo`

![san mateo 操作录屏](/retrace-media/map-san_mateo.webp)

- 操作：`map-san_mateo` · 地图：`san_mateo` · 状态：completed
- 配方规模：lane 1,305 · road 943 · polygon 257 · line 160
- 时长：原始 31m38.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-san_mateo.webp`（480×300，140.2 KB）
- 导出：`apollo-map-20261226033802.txt` · 9,488,638 B（9.05 MB）
- 精确性：pass；diffs=0 · pathDiffs=0 · maxDelta=0 · nonGeometryDiffs=0 · entitySetDiffs=0 · geometryDiffs=50
- 原始视频：本地 `.tmp/retrace-videos-raw/map-san_mateo/map-san_mateo.webm`（不入 git）

### `map-Straight_Road_V1.0`

![Straight Road V1.0 操作录屏](/retrace-media/map-Straight_Road_V1.0.webp)

- 操作：`map-Straight_Road_V1.0` · 地图：`Straight_Road_V1.0` · 状态：completed
- 配方规模：lane 26 · road 22 · polygon 0 · line 0
- 时长：原始 1m1.3s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-Straight_Road_V1.0.webp`（480×300，81.5 KB）
- 导出：`apollo-map-20261226030447.txt` · 173,735 B（169.7 KB）
- 精确性：pass；diffs=0 · pathDiffs=0 · maxDelta=0 · nonGeometryDiffs=0 · entitySetDiffs=0 · geometryDiffs=50
- 原始视频：本地 `.tmp/retrace-videos-raw/map-Straight_Road_V1.0/map-Straight_Road_V1.0.webm`（不入 git）

### `map-sunnyvale`

![sunnyvale 操作录屏](/retrace-media/map-sunnyvale.webp)

- 操作：`map-sunnyvale` · 地图：`sunnyvale` · 状态：completed
- 时长：原始 1m9.6s → 缩略 11.5s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-sunnyvale.webp`（480×300，36.8 KB）
- 导出：`apollo-map-20261226033614.txt` · 117,211,370 B（111.78 MB）
- 精确性：pass；diffs=0 · pathDiffs=0 · maxDelta=0 · nonGeometryDiffs=0 · entitySetDiffs=0 · geometryDiffs=50
- 原始视频：本地 `.tmp/retrace-videos-raw/map-sunnyvale/map-sunnyvale.webm`（不入 git）

### `map-sunnyvale_big_loop`

![sunnyvale big loop 操作录屏](/retrace-media/map-sunnyvale_big_loop.webp)

- 操作：`map-sunnyvale_big_loop` · 地图：`sunnyvale_big_loop` · 状态：completed
- 配方规模：lane 3,684 · road 2,277 · polygon 297 · line 176
- 时长：原始 42m45.3s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-sunnyvale_big_loop.webp`（480×300，84.0 KB）
- 导出：`apollo-map-20261226044225.txt` · 18,127,807 B（17.29 MB）
- 精确性：pass；diffs=0 · pathDiffs=0 · maxDelta=0 · nonGeometryDiffs=0 · entitySetDiffs=0 · geometryDiffs=50
- 原始视频：本地 `.tmp/retrace-videos-raw/map-sunnyvale_big_loop/map-sunnyvale_big_loop.webm`（不入 git）

### `map-sunnyvale_loop`

![sunnyvale loop 操作录屏](/retrace-media/map-sunnyvale_loop.webp)

- 操作：`map-sunnyvale_loop` · 地图：`sunnyvale_loop` · 状态：completed
- 配方规模：lane 3,061 · road 1,780 · polygon 273 · line 103
- 时长：原始 37m14.3s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-sunnyvale_loop.webp`（480×300，101.2 KB）
- 导出：`apollo-map-20261226043655.txt` · 15,059,035 B（14.36 MB）
- 精确性：pass；diffs=0 · pathDiffs=0 · maxDelta=0 · nonGeometryDiffs=0 · entitySetDiffs=0 · geometryDiffs=50
- 原始视频：本地 `.tmp/retrace-videos-raw/map-sunnyvale_loop/map-sunnyvale_loop.webm`（不入 git）

### `map-sunnyvale_with_two_offices`

![sunnyvale with two offices 操作录屏](/retrace-media/map-sunnyvale_with_two_offices.webp)

- 操作：`map-sunnyvale_with_two_offices` · 地图：`sunnyvale_with_two_offices` · 状态：completed
- 配方规模：lane 3,688 · road 2,281 · polygon 307 · line 176
- 时长：原始 43m5.7s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-sunnyvale_with_two_offices.webp`（480×300，123.6 KB）
- 导出：`apollo-map-20261226044246.txt` · 18,221,782 B（17.38 MB）
- 精确性：pass；diffs=0 · pathDiffs=0 · maxDelta=0 · nonGeometryDiffs=0 · entitySetDiffs=0 · geometryDiffs=50
- 原始视频：本地 `.tmp/retrace-videos-raw/map-sunnyvale_with_two_offices/map-sunnyvale_with_two_offices.webm`（不入 git）

### `map-sunnyvale-s0`

![sunnyvale-s0 操作录屏](/retrace-media/map-sunnyvale-s0.webp)

- 操作：`map-sunnyvale-s0` · 地图：`sunnyvale-s0` · 状态：completed
- 配方规模：lane 1,299 · polygon 134 · line 57
- 时长：原始 26m7.8s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-sunnyvale-s0.webp`（480×300，66.2 KB）
- 导出：`apollo-map-20261226032957.txt` · 4,026,396 B（3.84 MB）
- 精确性：pass；exactness.note=parallel shard of sunnyvale; full target export verified via map-sunnyvale
- 原始视频：本地 `.tmp/retrace-videos-raw/map-sunnyvale-s0/map-sunnyvale-s0.webm`（不入 git）

### `map-sunnyvale-s1`

![sunnyvale-s1 操作录屏](/retrace-media/map-sunnyvale-s1.webp)

- 操作：`map-sunnyvale-s1` · 地图：`sunnyvale-s1` · 状态：completed
- 配方规模：lane 1,300 · polygon 134 · line 58
- 时长：原始 27m22.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-sunnyvale-s1.webp`（480×300，62.3 KB）
- 导出：`apollo-map-20261226033113.txt` · 4,149,802 B（3.96 MB）
- 精确性：pass；exactness.note=parallel shard of sunnyvale; full target export verified via map-sunnyvale
- 原始视频：本地 `.tmp/retrace-videos-raw/map-sunnyvale-s1/map-sunnyvale-s1.webm`（不入 git）

### `map-sunnyvale-s10`

![sunnyvale-s10 操作录屏](/retrace-media/map-sunnyvale-s10.webp)

- 操作：`map-sunnyvale-s10` · 地图：`sunnyvale-s10` · 状态：completed
- 配方规模：lane 1,300 · polygon 134 · line 58
- 时长：原始 25m22.2s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-sunnyvale-s10.webp`（480×300，56.5 KB）
- 导出：`apollo-map-20261226032911.txt` · 4,091,990 B（3.90 MB）
- 精确性：pass；exactness.note=parallel shard of sunnyvale; full target export verified via map-sunnyvale
- 原始视频：本地 `.tmp/retrace-videos-raw/map-sunnyvale-s10/map-sunnyvale-s10.webm`（不入 git）

### `map-sunnyvale-s11`

![sunnyvale-s11 操作录屏](/retrace-media/map-sunnyvale-s11.webp)

- 操作：`map-sunnyvale-s11` · 地图：`sunnyvale-s11` · 状态：completed
- 配方规模：lane 1,300 · polygon 134 · line 57
- 时长：原始 24m36.8s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-sunnyvale-s11.webp`（480×300，45.3 KB）
- 导出：`apollo-map-20261226032826.txt` · 4,104,921 B（3.91 MB）
- 精确性：pass；exactness.note=parallel shard of sunnyvale; full target export verified via map-sunnyvale
- 原始视频：本地 `.tmp/retrace-videos-raw/map-sunnyvale-s11/map-sunnyvale-s11.webm`（不入 git）

### `map-sunnyvale-s12`

![sunnyvale-s12 操作录屏](/retrace-media/map-sunnyvale-s12.webp)

- 操作：`map-sunnyvale-s12` · 地图：`sunnyvale-s12` · 状态：completed
- 配方规模：lane 1,300 · polygon 134 · line 58
- 时长：原始 28m42.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-sunnyvale-s12.webp`（480×300，51.7 KB）
- 导出：`apollo-map-20261226033232.txt` · 4,211,247 B（4.02 MB）
- 精确性：pass；exactness.note=parallel shard of sunnyvale; full target export verified via map-sunnyvale
- 原始视频：本地 `.tmp/retrace-videos-raw/map-sunnyvale-s12/map-sunnyvale-s12.webm`（不入 git）

### `map-sunnyvale-s13`

![sunnyvale-s13 操作录屏](/retrace-media/map-sunnyvale-s13.webp)

- 操作：`map-sunnyvale-s13` · 地图：`sunnyvale-s13` · 状态：completed
- 配方规模：lane 1,300 · polygon 134 · line 57
- 时长：原始 28m32.9s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-sunnyvale-s13.webp`（480×300，54.0 KB）
- 导出：`apollo-map-20261226033223.txt` · 4,184,783 B（3.99 MB）
- 精确性：pass；exactness.note=parallel shard of sunnyvale; full target export verified via map-sunnyvale
- 原始视频：本地 `.tmp/retrace-videos-raw/map-sunnyvale-s13/map-sunnyvale-s13.webm`（不入 git）

### `map-sunnyvale-s14`

![sunnyvale-s14 操作录屏](/retrace-media/map-sunnyvale-s14.webp)

- 操作：`map-sunnyvale-s14` · 地图：`sunnyvale-s14` · 状态：completed
- 配方规模：lane 1,300 · polygon 134 · line 58
- 时长：原始 27m23.6s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-sunnyvale-s14.webp`（480×300，62.3 KB）
- 导出：`apollo-map-20261226033114.txt` · 4,159,656 B（3.97 MB）
- 精确性：pass；exactness.note=parallel shard of sunnyvale; full target export verified via map-sunnyvale
- 原始视频：本地 `.tmp/retrace-videos-raw/map-sunnyvale-s14/map-sunnyvale-s14.webm`（不入 git）

### `map-sunnyvale-s15`

![sunnyvale-s15 操作录屏](/retrace-media/map-sunnyvale-s15.webp)

- 操作：`map-sunnyvale-s15` · 地图：`sunnyvale-s15` · 状态：completed
- 配方规模：lane 1,300 · polygon 135 · line 58
- 时长：原始 26m39.9s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-sunnyvale-s15.webp`（480×300，58.5 KB）
- 导出：`apollo-map-20261226033029.txt` · 4,060,604 B（3.87 MB）
- 精确性：pass；exactness.note=parallel shard of sunnyvale; full target export verified via map-sunnyvale
- 原始视频：本地 `.tmp/retrace-videos-raw/map-sunnyvale-s15/map-sunnyvale-s15.webm`（不入 git）

### `map-sunnyvale-s2`

![sunnyvale-s2 操作录屏](/retrace-media/map-sunnyvale-s2.webp)

- 操作：`map-sunnyvale-s2` · 地图：`sunnyvale-s2` · 状态：completed
- 配方规模：lane 1,300 · polygon 134 · line 57
- 时长：原始 29m30.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-sunnyvale-s2.webp`（480×300，63.5 KB）
- 导出：`apollo-map-20261226033321.txt` · 4,327,869 B（4.13 MB）
- 精确性：pass；exactness.note=parallel shard of sunnyvale; full target export verified via map-sunnyvale
- 原始视频：本地 `.tmp/retrace-videos-raw/map-sunnyvale-s2/map-sunnyvale-s2.webm`（不入 git）

### `map-sunnyvale-s3`

![sunnyvale-s3 操作录屏](/retrace-media/map-sunnyvale-s3.webp)

- 操作：`map-sunnyvale-s3` · 地图：`sunnyvale-s3` · 状态：completed
- 配方规模：lane 1,300 · polygon 134 · line 58
- 时长：原始 31m10.2s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-sunnyvale-s3.webp`（480×300，60.1 KB）
- 导出：`apollo-map-20261226033500.txt` · 4,284,978 B（4.09 MB）
- 精确性：pass；exactness.note=parallel shard of sunnyvale; full target export verified via map-sunnyvale
- 原始视频：本地 `.tmp/retrace-videos-raw/map-sunnyvale-s3/map-sunnyvale-s3.webm`（不入 git）

### `map-sunnyvale-s4`

![sunnyvale-s4 操作录屏](/retrace-media/map-sunnyvale-s4.webp)

- 操作：`map-sunnyvale-s4` · 地图：`sunnyvale-s4` · 状态：completed
- 配方规模：lane 1,300 · polygon 134 · line 57
- 时长：原始 30m11.7s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-sunnyvale-s4.webp`（480×300，57.0 KB）
- 导出：`apollo-map-20261226033402.txt` · 4,334,948 B（4.13 MB）
- 精确性：pass；exactness.note=parallel shard of sunnyvale; full target export verified via map-sunnyvale
- 原始视频：本地 `.tmp/retrace-videos-raw/map-sunnyvale-s4/map-sunnyvale-s4.webm`（不入 git）

### `map-sunnyvale-s5`

![sunnyvale-s5 操作录屏](/retrace-media/map-sunnyvale-s5.webp)

- 操作：`map-sunnyvale-s5` · 地图：`sunnyvale-s5` · 状态：completed
- 配方规模：lane 1,300 · polygon 134 · line 58
- 时长：原始 28m28.9s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-sunnyvale-s5.webp`（480×300，57.2 KB）
- 导出：`apollo-map-20261226033219.txt` · 4,405,522 B（4.20 MB）
- 精确性：pass；exactness.note=parallel shard of sunnyvale; full target export verified via map-sunnyvale
- 原始视频：本地 `.tmp/retrace-videos-raw/map-sunnyvale-s5/map-sunnyvale-s5.webm`（不入 git）

### `map-sunnyvale-s6`

![sunnyvale-s6 操作录屏](/retrace-media/map-sunnyvale-s6.webp)

- 操作：`map-sunnyvale-s6` · 地图：`sunnyvale-s6` · 状态：completed
- 配方规模：lane 1,300 · polygon 134 · line 57
- 时长：原始 29m47.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-sunnyvale-s6.webp`（480×300，64.6 KB）
- 导出：`apollo-map-20261226033337.txt` · 4,356,918 B（4.16 MB）
- 精确性：pass；exactness.note=parallel shard of sunnyvale; full target export verified via map-sunnyvale
- 原始视频：本地 `.tmp/retrace-videos-raw/map-sunnyvale-s6/map-sunnyvale-s6.webm`（不入 git）

### `map-sunnyvale-s7`

![sunnyvale-s7 操作录屏](/retrace-media/map-sunnyvale-s7.webp)

- 操作：`map-sunnyvale-s7` · 地图：`sunnyvale-s7` · 状态：completed
- 配方规模：lane 1,300 · polygon 134 · line 58
- 时长：原始 30m51.8s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-sunnyvale-s7.webp`（480×300，55.5 KB）
- 导出：`apollo-map-20261226033443.txt` · 4,330,415 B（4.13 MB）
- 精确性：pass；exactness.note=parallel shard of sunnyvale; full target export verified via map-sunnyvale
- 原始视频：本地 `.tmp/retrace-videos-raw/map-sunnyvale-s7/map-sunnyvale-s7.webm`（不入 git）

### `map-sunnyvale-s8`

![sunnyvale-s8 操作录屏](/retrace-media/map-sunnyvale-s8.webp)

- 操作：`map-sunnyvale-s8` · 地图：`sunnyvale-s8` · 状态：completed
- 配方规模：lane 1,299 · polygon 134 · line 58
- 时长：原始 29m23.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-sunnyvale-s8.webp`（480×300，63.8 KB）
- 导出：`apollo-map-20261226033313.txt` · 4,310,090 B（4.11 MB）
- 精确性：pass；exactness.note=parallel shard of sunnyvale; full target export verified via map-sunnyvale
- 原始视频：本地 `.tmp/retrace-videos-raw/map-sunnyvale-s8/map-sunnyvale-s8.webm`（不入 git）

### `map-sunnyvale-s9`

![sunnyvale-s9 操作录屏](/retrace-media/map-sunnyvale-s9.webp)

- 操作：`map-sunnyvale-s9` · 地图：`sunnyvale-s9` · 状态：completed
- 配方规模：lane 1,300 · polygon 134 · line 57
- 时长：原始 26m28.1s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-sunnyvale-s9.webp`（480×300，57.2 KB）
- 导出：`apollo-map-20261226033018.txt` · 4,263,225 B（4.07 MB）
- 精确性：pass；exactness.note=parallel shard of sunnyvale; full target export verified via map-sunnyvale
- 原始视频：本地 `.tmp/retrace-videos-raw/map-sunnyvale-s9/map-sunnyvale-s9.webm`（不入 git）

### `map-xh_2024_contest`

![xh 2024 contest 操作录屏](/retrace-media/map-xh_2024_contest.webp)

- 操作：`map-xh_2024_contest` · 地图：`xh_2024_contest` · 状态：completed
- 配方规模：lane 369 · road 369 · polygon 92 · line 28
- 时长：原始 10m52.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-xh_2024_contest.webp`（480×300，155.4 KB）
- 导出：`apollo-map-20261226031500.txt` · 2,346,550 B（2.24 MB）
- 精确性：pass；diffs=0 · pathDiffs=0 · maxDelta=0 · nonGeometryDiffs=0 · entitySetDiffs=0 · geometryDiffs=50
- 原始视频：本地 `.tmp/retrace-videos-raw/map-xh_2024_contest/map-xh_2024_contest.webm`（不入 git）

### `map-xh_2025_contest`

![xh 2025 contest 操作录屏](/retrace-media/map-xh_2025_contest.webp)

- 操作：`map-xh_2025_contest` · 地图：`xh_2025_contest` · 状态：completed
- 配方规模：lane 435 · road 349 · polygon 91 · line 30
- 时长：原始 13m10.1s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-xh_2025_contest.webp`（480×300，148.7 KB）
- 导出：`apollo-map-20261226031756.txt` · 2,385,993 B（2.28 MB）
- 精确性：pass；diffs=0 · pathDiffs=0 · maxDelta=0 · nonGeometryDiffs=0 · entitySetDiffs=0 · geometryDiffs=50
- 原始视频：本地 `.tmp/retrace-videos-raw/map-xh_2025_contest/map-xh_2025_contest.webm`（不入 git）

### `map-xh_2025_gs_contest`

![xh 2025 gs contest 操作录屏](/retrace-media/map-xh_2025_gs_contest.webp)

- 操作：`map-xh_2025_gs_contest` · 地图：`xh_2025_gs_contest` · 状态：completed
- 配方规模：lane 224 · road 131 · polygon 67 · line 8
- 时长：原始 6m3.8s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-xh_2025_gs_contest.webp`（480×300，182.9 KB）
- 导出：`apollo-map-20261226030949.txt` · 1,125,748 B（1.07 MB）
- 精确性：pass；diffs=0 · pathDiffs=0 · maxDelta=0 · nonGeometryDiffs=0 · entitySetDiffs=0 · geometryDiffs=50
- 原始视频：本地 `.tmp/retrace-videos-raw/map-xh_2025_gs_contest/map-xh_2025_gs_contest.webm`（不入 git）

### `map-Xh_2026_contest`

![Xh 2026 contest 操作录屏](/retrace-media/map-Xh_2026_contest.webp)

- 操作：`map-Xh_2026_contest` · 地图：`Xh_2026_contest` · 状态：completed
- 配方规模：lane 560 · road 439 · polygon 87 · line 32
- 时长：原始 13m55.8s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/map-Xh_2026_contest.webp`（480×300，151.5 KB）
- 导出：`apollo-map-20261226032000.txt` · 2,995,853 B（2.86 MB）
- 精确性：pass；diffs=0 · pathDiffs=0 · maxDelta=0 · nonGeometryDiffs=0 · entitySetDiffs=0 · geometryDiffs=50
- 原始视频：本地 `.tmp/retrace-videos-raw/map-Xh_2026_contest/map-Xh_2026_contest.webm`（不入 git）

## 场景（380）

### 场景集 `64d33ca5cc88d03284295d74`（4）

#### `scenario-64d33ca5cc88d03284295d74__64c8f4120dac19a843fd4c99`

![64d33ca5cc88d03284295d74 64c8f4120dac19a843fd4c99 操作录屏](/retrace-media/scenario-64d33ca5cc88d03284295d74__64c8f4120dac19a843fd4c99.webp)

- 操作：`scenario-64d33ca5cc88d03284295d74__64c8f4120dac19a843fd4c99` · 场景：`64d33ca5cc88d03284295d74__64c8f4120dac19a843fd4c99` · 场景集：`64d33ca5cc88d03284295d74` · 格式：`classic` · 状态：completed
- 引用地图：`apollo_virtual_map`
- 规模：障碍物 1 · 红绿灯 1 · 事件 0 · 轨迹顶点 1 · 航点 0
- 时长：原始 1m52.8s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-64d33ca5cc88d03284295d74__64c8f4120dac19a843fd4c99.webp`（480×300，65.2 KB）
- 导出：`64d33ca5cc88d03284295d74__64c8f4120dac19a843fd4c99.json` · 2,163 B（2.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-64d33ca5cc88d03284295d74__64c8f4120dac19a843fd4c99/scenario-64d33ca5cc88d03284295d74__64c8f4120dac19a843fd4c99.webm`（不入 git）

#### `scenario-64d33ca5cc88d03284295d74__64c8f47f0dac19a843fd4c9a`

![64d33ca5cc88d03284295d74 64c8f47f0dac19a843fd4c9a 操作录屏](/retrace-media/scenario-64d33ca5cc88d03284295d74__64c8f47f0dac19a843fd4c9a.webp)

- 操作：`scenario-64d33ca5cc88d03284295d74__64c8f47f0dac19a843fd4c9a` · 场景：`64d33ca5cc88d03284295d74__64c8f47f0dac19a843fd4c9a` · 场景集：`64d33ca5cc88d03284295d74` · 格式：`classic` · 状态：completed
- 引用地图：`apollo_virtual_map`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 58.2s → 缩略 11.4s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-64d33ca5cc88d03284295d74__64c8f47f0dac19a843fd4c9a.webp`（480×300，56.0 KB）
- 导出：`64d33ca5cc88d03284295d74__64c8f47f0dac19a843fd4c9a.json` · 1,389 B（1.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-64d33ca5cc88d03284295d74__64c8f47f0dac19a843fd4c9a/scenario-64d33ca5cc88d03284295d74__64c8f47f0dac19a843fd4c9a.webm`（不入 git）

#### `scenario-64d33ca5cc88d03284295d74__64c8f5820dac19a843fd4c9c`

![64d33ca5cc88d03284295d74 64c8f5820dac19a843fd4c9c 操作录屏](/retrace-media/scenario-64d33ca5cc88d03284295d74__64c8f5820dac19a843fd4c9c.webp)

- 操作：`scenario-64d33ca5cc88d03284295d74__64c8f5820dac19a843fd4c9c` · 场景：`64d33ca5cc88d03284295d74__64c8f5820dac19a843fd4c9c` · 场景集：`64d33ca5cc88d03284295d74` · 格式：`classic` · 状态：completed
- 引用地图：`apollo_virtual_map`
- 规模：障碍物 2 · 红绿灯 0 · 事件 0 · 轨迹顶点 14 · 航点 0
- 时长：原始 3m3.6s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-64d33ca5cc88d03284295d74__64c8f5820dac19a843fd4c9c.webp`（480×300，102.4 KB）
- 导出：`64d33ca5cc88d03284295d74__64c8f5820dac19a843fd4c9c.json` · 3,257 B（3.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-64d33ca5cc88d03284295d74__64c8f5820dac19a843fd4c9c/scenario-64d33ca5cc88d03284295d74__64c8f5820dac19a843fd4c9c.webm`（不入 git）

#### `scenario-64d33ca5cc88d03284295d74__64cb2166edeb83159751dcac`

![64d33ca5cc88d03284295d74 64cb2166edeb83159751dcac 操作录屏](/retrace-media/scenario-64d33ca5cc88d03284295d74__64cb2166edeb83159751dcac.webp)

- 操作：`scenario-64d33ca5cc88d03284295d74__64cb2166edeb83159751dcac` · 场景：`64d33ca5cc88d03284295d74__64cb2166edeb83159751dcac` · 场景集：`64d33ca5cc88d03284295d74` · 格式：`classic` · 状态：completed
- 引用地图：`apollo_virtual_map`
- 规模：障碍物 1 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 1m44.2s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-64d33ca5cc88d03284295d74__64cb2166edeb83159751dcac.webp`（480×300，60.8 KB）
- 导出：`64d33ca5cc88d03284295d74__64cb2166edeb83159751dcac.json` · 1,773 B（1.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-64d33ca5cc88d03284295d74__64cb2166edeb83159751dcac/scenario-64d33ca5cc88d03284295d74__64cb2166edeb83159751dcac.webm`（不入 git）

### 场景集 `654cf9f68a0729bc098dd52a`（7）

#### `scenario-654cf9f68a0729bc098dd52a__65030adf6104de36c73ae835`

![654cf9f68a0729bc098dd52a 65030adf6104de36c73ae835 操作录屏](/retrace-media/scenario-654cf9f68a0729bc098dd52a__65030adf6104de36c73ae835.webp)

- 操作：`scenario-654cf9f68a0729bc098dd52a__65030adf6104de36c73ae835` · 场景：`654cf9f68a0729bc098dd52a__65030adf6104de36c73ae835` · 场景集：`654cf9f68a0729bc098dd52a` · 格式：`classic` · 状态：completed
- 引用地图：`apollo_virtual_map`
- 规模：障碍物 2 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 1m40.3s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-654cf9f68a0729bc098dd52a__65030adf6104de36c73ae835.webp`（480×300，60.4 KB）
- 导出：`654cf9f68a0729bc098dd52a__65030adf6104de36c73ae835.json` · 1,585 B（1.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-654cf9f68a0729bc098dd52a__65030adf6104de36c73ae835/scenario-654cf9f68a0729bc098dd52a__65030adf6104de36c73ae835.webm`（不入 git）

#### `scenario-654cf9f68a0729bc098dd52a__650d803d8a84fb8e29b711bb`

![654cf9f68a0729bc098dd52a 650d803d8a84fb8e29b711bb 操作录屏](/retrace-media/scenario-654cf9f68a0729bc098dd52a__650d803d8a84fb8e29b711bb.webp)

- 操作：`scenario-654cf9f68a0729bc098dd52a__650d803d8a84fb8e29b711bb` · 场景：`654cf9f68a0729bc098dd52a__650d803d8a84fb8e29b711bb` · 场景集：`654cf9f68a0729bc098dd52a` · 格式：`classic` · 状态：completed
- 引用地图：`apollo_virtual_map`
- 规模：障碍物 2 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 1m38.9s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-654cf9f68a0729bc098dd52a__650d803d8a84fb8e29b711bb.webp`（480×300，60.1 KB）
- 导出：`654cf9f68a0729bc098dd52a__650d803d8a84fb8e29b711bb.json` · 1,663 B（1.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-654cf9f68a0729bc098dd52a__650d803d8a84fb8e29b711bb/scenario-654cf9f68a0729bc098dd52a__650d803d8a84fb8e29b711bb.webm`（不入 git）

#### `scenario-654cf9f68a0729bc098dd52a__650d80788a84fb8e29b711bc`

![654cf9f68a0729bc098dd52a 650d80788a84fb8e29b711bc 操作录屏](/retrace-media/scenario-654cf9f68a0729bc098dd52a__650d80788a84fb8e29b711bc.webp)

- 操作：`scenario-654cf9f68a0729bc098dd52a__650d80788a84fb8e29b711bc` · 场景：`654cf9f68a0729bc098dd52a__650d80788a84fb8e29b711bc` · 场景集：`654cf9f68a0729bc098dd52a` · 格式：`classic` · 状态：completed
- 引用地图：`apollo_virtual_map`
- 规模：障碍物 0 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 24.9s → 缩略 11.1s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-654cf9f68a0729bc098dd52a__650d80788a84fb8e29b711bc.webp`（480×300，63.3 KB）
- 导出：`654cf9f68a0729bc098dd52a__650d80788a84fb8e29b711bc.json` · 956 B
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-654cf9f68a0729bc098dd52a__650d80788a84fb8e29b711bc/scenario-654cf9f68a0729bc098dd52a__650d80788a84fb8e29b711bc.webm`（不入 git）

#### `scenario-654cf9f68a0729bc098dd52a__650d80b48a84fb8e29b711bd`

![654cf9f68a0729bc098dd52a 650d80b48a84fb8e29b711bd 操作录屏](/retrace-media/scenario-654cf9f68a0729bc098dd52a__650d80b48a84fb8e29b711bd.webp)

- 操作：`scenario-654cf9f68a0729bc098dd52a__650d80b48a84fb8e29b711bd` · 场景：`654cf9f68a0729bc098dd52a__650d80b48a84fb8e29b711bd` · 场景集：`654cf9f68a0729bc098dd52a` · 格式：`classic` · 状态：completed
- 引用地图：`apollo_virtual_map`
- 规模：障碍物 5 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 2m28.6s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-654cf9f68a0729bc098dd52a__650d80b48a84fb8e29b711bd.webp`（480×300，66.0 KB）
- 导出：`654cf9f68a0729bc098dd52a__650d80b48a84fb8e29b711bd.json` · 2,749 B（2.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-654cf9f68a0729bc098dd52a__650d80b48a84fb8e29b711bd/scenario-654cf9f68a0729bc098dd52a__650d80b48a84fb8e29b711bd.webm`（不入 git）

#### `scenario-654cf9f68a0729bc098dd52a__650d80fb8a84fb8e29b711be`

![654cf9f68a0729bc098dd52a 650d80fb8a84fb8e29b711be 操作录屏](/retrace-media/scenario-654cf9f68a0729bc098dd52a__650d80fb8a84fb8e29b711be.webp)

- 操作：`scenario-654cf9f68a0729bc098dd52a__650d80fb8a84fb8e29b711be` · 场景：`654cf9f68a0729bc098dd52a__650d80fb8a84fb8e29b711be` · 场景集：`654cf9f68a0729bc098dd52a` · 格式：`classic` · 状态：completed
- 引用地图：`apollo_virtual_map`
- 规模：障碍物 2 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 48.7s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-654cf9f68a0729bc098dd52a__650d80fb8a84fb8e29b711be.webp`（480×300，64.0 KB）
- 导出：`654cf9f68a0729bc098dd52a__650d80fb8a84fb8e29b711be.json` · 1,611 B（1.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-654cf9f68a0729bc098dd52a__650d80fb8a84fb8e29b711be/scenario-654cf9f68a0729bc098dd52a__650d80fb8a84fb8e29b711be.webm`（不入 git）

#### `scenario-654cf9f68a0729bc098dd52a__650d813a8a84fb8e29b711bf`

![654cf9f68a0729bc098dd52a 650d813a8a84fb8e29b711bf 操作录屏](/retrace-media/scenario-654cf9f68a0729bc098dd52a__650d813a8a84fb8e29b711bf.webp)

- 操作：`scenario-654cf9f68a0729bc098dd52a__650d813a8a84fb8e29b711bf` · 场景：`654cf9f68a0729bc098dd52a__650d813a8a84fb8e29b711bf` · 场景集：`654cf9f68a0729bc098dd52a` · 格式：`classic` · 状态：completed
- 引用地图：`apollo_virtual_map`
- 规模：障碍物 2 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 1m47.2s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-654cf9f68a0729bc098dd52a__650d813a8a84fb8e29b711bf.webp`（480×300，60.2 KB）
- 导出：`654cf9f68a0729bc098dd52a__650d813a8a84fb8e29b711bf.json` · 1,611 B（1.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-654cf9f68a0729bc098dd52a__650d813a8a84fb8e29b711bf/scenario-654cf9f68a0729bc098dd52a__650d813a8a84fb8e29b711bf.webm`（不入 git）

#### `scenario-654cf9f68a0729bc098dd52a__650d817f8a84fb8e29b711c0`

![654cf9f68a0729bc098dd52a 650d817f8a84fb8e29b711c0 操作录屏](/retrace-media/scenario-654cf9f68a0729bc098dd52a__650d817f8a84fb8e29b711c0.webp)

- 操作：`scenario-654cf9f68a0729bc098dd52a__650d817f8a84fb8e29b711c0` · 场景：`654cf9f68a0729bc098dd52a__650d817f8a84fb8e29b711c0` · 场景集：`654cf9f68a0729bc098dd52a` · 格式：`classic` · 状态：completed
- 引用地图：`apollo_virtual_map`
- 规模：障碍物 2 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 1m44.0s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-654cf9f68a0729bc098dd52a__650d817f8a84fb8e29b711c0.webp`（480×300，55.6 KB）
- 导出：`654cf9f68a0729bc098dd52a__650d817f8a84fb8e29b711c0.json` · 1,612 B（1.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-654cf9f68a0729bc098dd52a__650d817f8a84fb8e29b711c0/scenario-654cf9f68a0729bc098dd52a__650d817f8a84fb8e29b711c0.webm`（不入 git）

### 场景集 `665f4cd8d151dbe34bb51fc9`（7）

#### `scenario-665f4cd8d151dbe34bb51fc9__63a2da0976f2263b443b1e07`

![665f4cd8d151dbe34bb51fc9 63a2da0976f2263b443b1e07 操作录屏](/retrace-media/scenario-665f4cd8d151dbe34bb51fc9__63a2da0976f2263b443b1e07.webp)

- 操作：`scenario-665f4cd8d151dbe34bb51fc9__63a2da0976f2263b443b1e07` · 场景：`665f4cd8d151dbe34bb51fc9__63a2da0976f2263b443b1e07` · 场景集：`665f4cd8d151dbe34bb51fc9` · 格式：`classic` · 状态：completed
- 引用地图：`apollo_virtual_map`
- 规模：障碍物 0 · 红绿灯 4 · 事件 0 · 轨迹顶点 0 · 航点 4
- 时长：原始 2m33.7s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-665f4cd8d151dbe34bb51fc9__63a2da0976f2263b443b1e07.webp`（480×300，93.8 KB）
- 导出：`665f4cd8d151dbe34bb51fc9__63a2da0976f2263b443b1e07.json` · 3,851 B（3.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-665f4cd8d151dbe34bb51fc9__63a2da0976f2263b443b1e07/scenario-665f4cd8d151dbe34bb51fc9__63a2da0976f2263b443b1e07.webm`（不入 git）

#### `scenario-665f4cd8d151dbe34bb51fc9__63bc45abddf4350248c723c0`

![665f4cd8d151dbe34bb51fc9 63bc45abddf4350248c723c0 操作录屏](/retrace-media/scenario-665f4cd8d151dbe34bb51fc9__63bc45abddf4350248c723c0.webp)

- 操作：`scenario-665f4cd8d151dbe34bb51fc9__63bc45abddf4350248c723c0` · 场景：`665f4cd8d151dbe34bb51fc9__63bc45abddf4350248c723c0` · 场景集：`665f4cd8d151dbe34bb51fc9` · 格式：`classic` · 状态：completed
- 引用地图：`apollo_virtual_map`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 4 · 航点 0
- 时长：原始 1m14.6s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-665f4cd8d151dbe34bb51fc9__63bc45abddf4350248c723c0.webp`（480×300，86.4 KB）
- 导出：`665f4cd8d151dbe34bb51fc9__63bc45abddf4350248c723c0.json` · 2,516 B（2.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-665f4cd8d151dbe34bb51fc9__63bc45abddf4350248c723c0/scenario-665f4cd8d151dbe34bb51fc9__63bc45abddf4350248c723c0.webm`（不入 git）

#### `scenario-665f4cd8d151dbe34bb51fc9__6412b6bf8fa7cc6f93812c5b`

![665f4cd8d151dbe34bb51fc9 6412b6bf8fa7cc6f93812c5b 操作录屏](/retrace-media/scenario-665f4cd8d151dbe34bb51fc9__6412b6bf8fa7cc6f93812c5b.webp)

- 操作：`scenario-665f4cd8d151dbe34bb51fc9__6412b6bf8fa7cc6f93812c5b` · 场景：`665f4cd8d151dbe34bb51fc9__6412b6bf8fa7cc6f93812c5b` · 场景集：`665f4cd8d151dbe34bb51fc9` · 格式：`classic` · 状态：completed
- 引用地图：`apollo_virtual_map`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 0
- 时长：原始 52.4s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-665f4cd8d151dbe34bb51fc9__6412b6bf8fa7cc6f93812c5b.webp`（480×300，75.0 KB）
- 导出：`665f4cd8d151dbe34bb51fc9__6412b6bf8fa7cc6f93812c5b.json` · 1,898 B（1.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-665f4cd8d151dbe34bb51fc9__6412b6bf8fa7cc6f93812c5b/scenario-665f4cd8d151dbe34bb51fc9__6412b6bf8fa7cc6f93812c5b.webm`（不入 git）

#### `scenario-665f4cd8d151dbe34bb51fc9__6412b6eacfda7c3d37685188`

![665f4cd8d151dbe34bb51fc9 6412b6eacfda7c3d37685188 操作录屏](/retrace-media/scenario-665f4cd8d151dbe34bb51fc9__6412b6eacfda7c3d37685188.webp)

- 操作：`scenario-665f4cd8d151dbe34bb51fc9__6412b6eacfda7c3d37685188` · 场景：`665f4cd8d151dbe34bb51fc9__6412b6eacfda7c3d37685188` · 场景集：`665f4cd8d151dbe34bb51fc9` · 格式：`classic` · 状态：completed
- 引用地图：`apollo_virtual_map`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 1m4.8s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-665f4cd8d151dbe34bb51fc9__6412b6eacfda7c3d37685188.webp`（480×300，67.1 KB）
- 导出：`665f4cd8d151dbe34bb51fc9__6412b6eacfda7c3d37685188.json` · 1,618 B（1.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-665f4cd8d151dbe34bb51fc9__6412b6eacfda7c3d37685188/scenario-665f4cd8d151dbe34bb51fc9__6412b6eacfda7c3d37685188.webm`（不入 git）

#### `scenario-665f4cd8d151dbe34bb51fc9__643e932deebb29325678d3ca`

![665f4cd8d151dbe34bb51fc9 643e932deebb29325678d3ca 操作录屏](/retrace-media/scenario-665f4cd8d151dbe34bb51fc9__643e932deebb29325678d3ca.webp)

- 操作：`scenario-665f4cd8d151dbe34bb51fc9__643e932deebb29325678d3ca` · 场景：`665f4cd8d151dbe34bb51fc9__643e932deebb29325678d3ca` · 场景集：`665f4cd8d151dbe34bb51fc9` · 格式：`classic` · 状态：completed
- 引用地图：`apollo_virtual_map`
- 规模：障碍物 16 · 红绿灯 1 · 事件 0 · 轨迹顶点 15 · 航点 0
- 时长：原始 3m52.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-665f4cd8d151dbe34bb51fc9__643e932deebb29325678d3ca.webp`（480×300，117.1 KB）
- 导出：`665f4cd8d151dbe34bb51fc9__643e932deebb29325678d3ca.json` · 8,640 B（8.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-665f4cd8d151dbe34bb51fc9__643e932deebb29325678d3ca/scenario-665f4cd8d151dbe34bb51fc9__643e932deebb29325678d3ca.webm`（不入 git）

#### `scenario-665f4cd8d151dbe34bb51fc9__6477374fc3480dbe79552358`

![665f4cd8d151dbe34bb51fc9 6477374fc3480dbe79552358 操作录屏](/retrace-media/scenario-665f4cd8d151dbe34bb51fc9__6477374fc3480dbe79552358.webp)

- 操作：`scenario-665f4cd8d151dbe34bb51fc9__6477374fc3480dbe79552358` · 场景：`665f4cd8d151dbe34bb51fc9__6477374fc3480dbe79552358` · 场景集：`665f4cd8d151dbe34bb51fc9` · 格式：`classic` · 状态：completed
- 引用地图：`apollo_virtual_map`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 2m10.8s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-665f4cd8d151dbe34bb51fc9__6477374fc3480dbe79552358.webp`（480×300，64.6 KB）
- 导出：`665f4cd8d151dbe34bb51fc9__6477374fc3480dbe79552358.json` · 1,930 B（1.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-665f4cd8d151dbe34bb51fc9__6477374fc3480dbe79552358/scenario-665f4cd8d151dbe34bb51fc9__6477374fc3480dbe79552358.webm`（不入 git）

#### `scenario-665f4cd8d151dbe34bb51fc9__64773bc7c3480dbe79552359`

![665f4cd8d151dbe34bb51fc9 64773bc7c3480dbe79552359 操作录屏](/retrace-media/scenario-665f4cd8d151dbe34bb51fc9__64773bc7c3480dbe79552359.webp)

- 操作：`scenario-665f4cd8d151dbe34bb51fc9__64773bc7c3480dbe79552359` · 场景：`665f4cd8d151dbe34bb51fc9__64773bc7c3480dbe79552359` · 场景集：`665f4cd8d151dbe34bb51fc9` · 格式：`classic` · 状态：completed
- 引用地图：`apollo_virtual_map`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 9 · 航点 0
- 时长：原始 2m16.6s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-665f4cd8d151dbe34bb51fc9__64773bc7c3480dbe79552359.webp`（480×300，112.1 KB）
- 导出：`665f4cd8d151dbe34bb51fc9__64773bc7c3480dbe79552359.json` · 2,463 B（2.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-665f4cd8d151dbe34bb51fc9__64773bc7c3480dbe79552359/scenario-665f4cd8d151dbe34bb51fc9__64773bc7c3480dbe79552359.webm`（不入 git）

### 场景集 `6662d8cc9f41feb59565ec6b`（1）

#### `scenario-6662d8cc9f41feb59565ec6b__643e932deebb29325678d3ca`

![6662d8cc9f41feb59565ec6b 643e932deebb29325678d3ca 操作录屏](/retrace-media/scenario-6662d8cc9f41feb59565ec6b__643e932deebb29325678d3ca.webp)

- 操作：`scenario-6662d8cc9f41feb59565ec6b__643e932deebb29325678d3ca` · 场景：`6662d8cc9f41feb59565ec6b__643e932deebb29325678d3ca` · 场景集：`6662d8cc9f41feb59565ec6b` · 格式：`classic` · 状态：completed
- 引用地图：`apollo_virtual_map`
- 规模：障碍物 16 · 红绿灯 1 · 事件 0 · 轨迹顶点 15 · 航点 0
- 时长：原始 3m41.1s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6662d8cc9f41feb59565ec6b__643e932deebb29325678d3ca.webp`（480×300，120.0 KB）
- 导出：`6662d8cc9f41feb59565ec6b__643e932deebb29325678d3ca.json` · 8,640 B（8.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6662d8cc9f41feb59565ec6b__643e932deebb29325678d3ca/scenario-6662d8cc9f41feb59565ec6b__643e932deebb29325678d3ca.webm`（不入 git）

### 场景集 `6686c2f60449d8896f961b87`（1）

#### `scenario-6686c2f60449d8896f961b87__6683bf919656de95598a53d0`

![6686c2f60449d8896f961b87 6683bf919656de95598a53d0 操作录屏](/retrace-media/scenario-6686c2f60449d8896f961b87__6683bf919656de95598a53d0.webp)

- 操作：`scenario-6686c2f60449d8896f961b87__6683bf919656de95598a53d0` · 场景：`6686c2f60449d8896f961b87__6683bf919656de95598a53d0` · 场景集：`6686c2f60449d8896f961b87` · 格式：`classic` · 状态：completed
- 引用地图：`xh_2024_contest`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 1m27.6s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6686c2f60449d8896f961b87__6683bf919656de95598a53d0.webp`（480×300，53.4 KB）
- 导出：`6686c2f60449d8896f961b87__6683bf919656de95598a53d0.json` · 1,387 B（1.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6686c2f60449d8896f961b87__6683bf919656de95598a53d0/scenario-6686c2f60449d8896f961b87__6683bf919656de95598a53d0.webm`（不入 git）

### 场景集 `66a773b372c09bd84290a7bf`（1）

#### `scenario-66a773b372c09bd84290a7bf__66137c333857f44bf9e81bc6`

![66a773b372c09bd84290a7bf 66137c333857f44bf9e81bc6 操作录屏](/retrace-media/scenario-66a773b372c09bd84290a7bf__66137c333857f44bf9e81bc6.webp)

- 操作：`scenario-66a773b372c09bd84290a7bf__66137c333857f44bf9e81bc6` · 场景：`66a773b372c09bd84290a7bf__66137c333857f44bf9e81bc6` · 场景集：`66a773b372c09bd84290a7bf` · 格式：`classic` · 状态：completed
- 引用地图：`xh_2024_contest`
- 规模：障碍物 2 · 红绿灯 0 · 事件 0 · 轨迹顶点 5 · 航点 0
- 时长：原始 2m30.8s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66a773b372c09bd84290a7bf__66137c333857f44bf9e81bc6.webp`（480×300，92.7 KB）
- 导出：`66a773b372c09bd84290a7bf__66137c333857f44bf9e81bc6.json` · 2,944 B（2.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66a773b372c09bd84290a7bf__66137c333857f44bf9e81bc6/scenario-66a773b372c09bd84290a7bf__66137c333857f44bf9e81bc6.webm`（不入 git）

### 场景集 `66c448eb7f5c5f38c0745279`（9）

#### `scenario-66c448eb7f5c5f38c0745279__66aa0e6fab7a80091ac6fa32`

![66c448eb7f5c5f38c0745279 66aa0e6fab7a80091ac6fa32 操作录屏](/retrace-media/scenario-66c448eb7f5c5f38c0745279__66aa0e6fab7a80091ac6fa32.webp)

- 操作：`scenario-66c448eb7f5c5f38c0745279__66aa0e6fab7a80091ac6fa32` · 场景：`66c448eb7f5c5f38c0745279__66aa0e6fab7a80091ac6fa32` · 场景集：`66c448eb7f5c5f38c0745279` · 格式：`openscenario` · 状态：completed
- 引用地图：`ParkingLot_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 3 · 航点 2
- 时长：原始 2m19.9s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c448eb7f5c5f38c0745279__66aa0e6fab7a80091ac6fa32.webp`（480×300，82.7 KB）
- 导出：`66c448eb7f5c5f38c0745279__66aa0e6fab7a80091ac6fa32.json` · 5,805 B（5.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c448eb7f5c5f38c0745279__66aa0e6fab7a80091ac6fa32/scenario-66c448eb7f5c5f38c0745279__66aa0e6fab7a80091ac6fa32.webm`（不入 git）

#### `scenario-66c448eb7f5c5f38c0745279__66ab02aaab7a8024c4c6fb15`

![66c448eb7f5c5f38c0745279 66ab02aaab7a8024c4c6fb15 操作录屏](/retrace-media/scenario-66c448eb7f5c5f38c0745279__66ab02aaab7a8024c4c6fb15.webp)

- 操作：`scenario-66c448eb7f5c5f38c0745279__66ab02aaab7a8024c4c6fb15` · 场景：`66c448eb7f5c5f38c0745279__66ab02aaab7a8024c4c6fb15` · 场景集：`66c448eb7f5c5f38c0745279` · 格式：`openscenario` · 状态：completed
- 引用地图：`ParkingLot_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 2 · 航点 2
- 时长：原始 2m41.7s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c448eb7f5c5f38c0745279__66ab02aaab7a8024c4c6fb15.webp`（480×300，85.7 KB）
- 导出：`66c448eb7f5c5f38c0745279__66ab02aaab7a8024c4c6fb15.json` · 7,555 B（7.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c448eb7f5c5f38c0745279__66ab02aaab7a8024c4c6fb15/scenario-66c448eb7f5c5f38c0745279__66ab02aaab7a8024c4c6fb15.webm`（不入 git）

#### `scenario-66c448eb7f5c5f38c0745279__66ab2944ab7a80202ac6fb64`

![66c448eb7f5c5f38c0745279 66ab2944ab7a80202ac6fb64 操作录屏](/retrace-media/scenario-66c448eb7f5c5f38c0745279__66ab2944ab7a80202ac6fb64.webp)

- 操作：`scenario-66c448eb7f5c5f38c0745279__66ab2944ab7a80202ac6fb64` · 场景：`66c448eb7f5c5f38c0745279__66ab2944ab7a80202ac6fb64` · 场景集：`66c448eb7f5c5f38c0745279` · 格式：`openscenario` · 状态：completed
- 引用地图：`ParkingLot_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 2 · 航点 2
- 时长：原始 2m33.5s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c448eb7f5c5f38c0745279__66ab2944ab7a80202ac6fb64.webp`（480×300，88.9 KB）
- 导出：`66c448eb7f5c5f38c0745279__66ab2944ab7a80202ac6fb64.json` · 7,560 B（7.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c448eb7f5c5f38c0745279__66ab2944ab7a80202ac6fb64/scenario-66c448eb7f5c5f38c0745279__66ab2944ab7a80202ac6fb64.webm`（不入 git）

#### `scenario-66c448eb7f5c5f38c0745279__66ab3768ab7a807413c6fb8c`

![66c448eb7f5c5f38c0745279 66ab3768ab7a807413c6fb8c 操作录屏](/retrace-media/scenario-66c448eb7f5c5f38c0745279__66ab3768ab7a807413c6fb8c.webp)

- 操作：`scenario-66c448eb7f5c5f38c0745279__66ab3768ab7a807413c6fb8c` · 场景：`66c448eb7f5c5f38c0745279__66ab3768ab7a807413c6fb8c` · 场景集：`66c448eb7f5c5f38c0745279` · 格式：`openscenario` · 状态：completed
- 引用地图：`ParkingLot_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 2
- 时长：原始 2m7.0s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c448eb7f5c5f38c0745279__66ab3768ab7a807413c6fb8c.webp`（480×300，80.9 KB）
- 导出：`66c448eb7f5c5f38c0745279__66ab3768ab7a807413c6fb8c.json` · 5,418 B（5.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c448eb7f5c5f38c0745279__66ab3768ab7a807413c6fb8c/scenario-66c448eb7f5c5f38c0745279__66ab3768ab7a807413c6fb8c.webm`（不入 git）

#### `scenario-66c448eb7f5c5f38c0745279__66b038150e2266631f00a21b`

![66c448eb7f5c5f38c0745279 66b038150e2266631f00a21b 操作录屏](/retrace-media/scenario-66c448eb7f5c5f38c0745279__66b038150e2266631f00a21b.webp)

- 操作：`scenario-66c448eb7f5c5f38c0745279__66b038150e2266631f00a21b` · 场景：`66c448eb7f5c5f38c0745279__66b038150e2266631f00a21b` · 场景集：`66c448eb7f5c5f38c0745279` · 格式：`openscenario` · 状态：completed
- 引用地图：`ParkingLot_V1.0`
- 规模：障碍物 2 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 2
- 时长：原始 3m6.9s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c448eb7f5c5f38c0745279__66b038150e2266631f00a21b.webp`（480×300，70.5 KB）
- 导出：`66c448eb7f5c5f38c0745279__66b038150e2266631f00a21b.json` · 7,776 B（7.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c448eb7f5c5f38c0745279__66b038150e2266631f00a21b/scenario-66c448eb7f5c5f38c0745279__66b038150e2266631f00a21b.webm`（不入 git）

#### `scenario-66c448eb7f5c5f38c0745279__66b0414b0e2266274500a221`

![66c448eb7f5c5f38c0745279 66b0414b0e2266274500a221 操作录屏](/retrace-media/scenario-66c448eb7f5c5f38c0745279__66b0414b0e2266274500a221.webp)

- 操作：`scenario-66c448eb7f5c5f38c0745279__66b0414b0e2266274500a221` · 场景：`66c448eb7f5c5f38c0745279__66b0414b0e2266274500a221` · 场景集：`66c448eb7f5c5f38c0745279` · 格式：`openscenario` · 状态：completed
- 引用地图：`ParkingLot_V1.0`
- 规模：障碍物 3 · 红绿灯 0 · 事件 0 · 轨迹顶点 3 · 航点 2
- 时长：原始 4m31.1s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c448eb7f5c5f38c0745279__66b0414b0e2266274500a221.webp`（480×300，73.9 KB）
- 导出：`66c448eb7f5c5f38c0745279__66b0414b0e2266274500a221.json` · 10,479 B（10.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c448eb7f5c5f38c0745279__66b0414b0e2266274500a221/scenario-66c448eb7f5c5f38c0745279__66b0414b0e2266274500a221.webm`（不入 git）

#### `scenario-66c448eb7f5c5f38c0745279__66bf11487e05ad00189018eb`

![66c448eb7f5c5f38c0745279 66bf11487e05ad00189018eb 操作录屏](/retrace-media/scenario-66c448eb7f5c5f38c0745279__66bf11487e05ad00189018eb.webp)

- 操作：`scenario-66c448eb7f5c5f38c0745279__66bf11487e05ad00189018eb` · 场景：`66c448eb7f5c5f38c0745279__66bf11487e05ad00189018eb` · 场景集：`66c448eb7f5c5f38c0745279` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 3m37.7s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c448eb7f5c5f38c0745279__66bf11487e05ad00189018eb.webp`（480×300，95.2 KB）
- 导出：`66c448eb7f5c5f38c0745279__66bf11487e05ad00189018eb.json` · 9,347 B（9.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c448eb7f5c5f38c0745279__66bf11487e05ad00189018eb/scenario-66c448eb7f5c5f38c0745279__66bf11487e05ad00189018eb.webm`（不入 git）

#### `scenario-66c448eb7f5c5f38c0745279__66bf11487e05ad00189018ec`

![66c448eb7f5c5f38c0745279 66bf11487e05ad00189018ec 操作录屏](/retrace-media/scenario-66c448eb7f5c5f38c0745279__66bf11487e05ad00189018ec.webp)

- 操作：`scenario-66c448eb7f5c5f38c0745279__66bf11487e05ad00189018ec` · 场景：`66c448eb7f5c5f38c0745279__66bf11487e05ad00189018ec` · 场景集：`66c448eb7f5c5f38c0745279` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 2 · 红绿灯 0 · 事件 3 · 轨迹顶点 5 · 航点 0
- 时长：原始 6m31.8s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c448eb7f5c5f38c0745279__66bf11487e05ad00189018ec.webp`（480×300，117.0 KB）
- 导出：`66c448eb7f5c5f38c0745279__66bf11487e05ad00189018ec.json` · 17,303 B（16.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c448eb7f5c5f38c0745279__66bf11487e05ad00189018ec/scenario-66c448eb7f5c5f38c0745279__66bf11487e05ad00189018ec.webm`（不入 git）

#### `scenario-66c448eb7f5c5f38c0745279__66bf11487e05ad00189018ef`

![66c448eb7f5c5f38c0745279 66bf11487e05ad00189018ef 操作录屏](/retrace-media/scenario-66c448eb7f5c5f38c0745279__66bf11487e05ad00189018ef.webp)

- 操作：`scenario-66c448eb7f5c5f38c0745279__66bf11487e05ad00189018ef` · 场景：`66c448eb7f5c5f38c0745279__66bf11487e05ad00189018ef` · 场景集：`66c448eb7f5c5f38c0745279` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 2m15.2s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c448eb7f5c5f38c0745279__66bf11487e05ad00189018ef.webp`（480×300，58.5 KB）
- 导出：`66c448eb7f5c5f38c0745279__66bf11487e05ad00189018ef.json` · 3,269 B（3.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c448eb7f5c5f38c0745279__66bf11487e05ad00189018ef/scenario-66c448eb7f5c5f38c0745279__66bf11487e05ad00189018ef.webm`（不入 git）

### 场景集 `66c44a177f5c5f42a774527a`（182）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901830`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901830 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901830.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901830` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901830` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 2 · 航点 0
- 时长：原始 3m32.6s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901830.webp`（480×300，85.1 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901830.json` · 7,725 B（7.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901830/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901830.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901831`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901831 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901831.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901831` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901831` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 0 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 1m4.0s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901831.webp`（480×300，63.3 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901831.json` · 1,316 B（1.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901831/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901831.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901833`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901833 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901833.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901833` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901833` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 2m23.0s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901833.webp`（480×300，59.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901833.json` · 3,051 B（3.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901833/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901833.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901834`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901834 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901834.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901834` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901834` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 6 · 航点 0
- 时长：原始 4m51.2s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901834.webp`（480×300，103.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901834.json` · 9,405 B（9.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901834/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901834.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901835`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901835 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901835.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901835` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901835` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 4m45.6s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901835.webp`（480×300，90.0 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901835.json` · 8,161 B（8.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901835/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901835.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901836`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901836 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901836.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901836` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901836` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 6 · 航点 0
- 时长：原始 4m4.9s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901836.webp`（480×300，101.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901836.json` · 9,398 B（9.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901836/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901836.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901837`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901837 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901837.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901837` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901837` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 6 · 航点 0
- 时长：原始 1m58.2s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901837.webp`（480×300，101.7 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901837.json` · 9,408 B（9.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901837/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901837.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901838`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901838 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901838.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901838` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901838` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m44.3s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901838.webp`（480×300，94.3 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901838.json` · 8,162 B（8.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901838/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901838.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901839`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901839 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901839.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901839` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901839` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 2 · 航点 0
- 时长：原始 3m55.3s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901839.webp`（480×300，87.3 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901839.json` · 7,727 B（7.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901839/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901839.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183b`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890183b 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183b.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183b` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890183b` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 4 · 航点 2
- 时长：原始 4m35.5s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183b.webp`（480×300，93.0 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890183b.json` · 8,820 B（8.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183b/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183b.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183c`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890183c 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183c.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183c` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890183c` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 4m18.5s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183c.webp`（480×300，95.7 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890183c.json` · 8,996 B（8.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183c/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183c.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183d`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890183d 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183d.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183d` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890183d` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 4m26.2s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183d.webp`（480×300，92.0 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890183d.json` · 9,104 B（8.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183d/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183d.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183e`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890183e 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183e.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183e` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890183e` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 4 · 航点 0
- 时长：原始 1m41.6s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183e.webp`（480×300，98.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890183e.json` · 8,567 B（8.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183e/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183e.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183f`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890183f 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183f.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183f` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890183f` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 4 · 航点 0
- 时长：原始 1m40.8s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183f.webp`（480×300，97.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890183f.json` · 8,577 B（8.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183f/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890183f.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901840`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901840 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901840.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901840` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901840` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 3m41.3s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901840.webp`（480×300，86.5 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901840.json` · 8,165 B（8.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901840/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901840.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901841`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901841 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901841.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901841` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901841` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 0 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 1m7.3s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901841.webp`（480×300，60.5 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901841.json` · 1,336 B（1.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901841/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901841.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901842`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901842 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901842.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901842` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901842` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 4m37.0s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901842.webp`（480×300，95.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901842.json` · 9,101 B（8.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901842/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901842.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901843`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901843 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901843.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901843` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901843` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 2 · 航点 0
- 时长：原始 1m22.5s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901843.webp`（480×300，90.2 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901843.json` · 7,850 B（7.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901843/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901843.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901844`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901844 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901844.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901844` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901844` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 1m28.7s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901844.webp`（480×300，98.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901844.json` · 9,006 B（8.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901844/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901844.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901845`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901845 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901845.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901845` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901845` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 6 · 航点 0
- 时长：原始 1m41.7s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901845.webp`（480×300，101.6 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901845.json` · 9,423 B（9.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901845/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901845.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901846`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901846 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901846.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901846` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901846` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 2m10.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901846.webp`（480×300，92.7 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901846.json` · 9,346 B（9.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901846/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901846.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901847`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901847 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901847.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901847` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901847` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 3m49.6s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901847.webp`（480×300，95.9 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901847.json` · 9,014 B（8.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901847/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901847.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901848`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901848 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901848.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901848` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901848` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 4 · 航点 0
- 时长：原始 3m39.4s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901848.webp`（480×300，92.1 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901848.json` · 8,600 B（8.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901848/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901848.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901849`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901849 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901849.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901849` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901849` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 2 · 轨迹顶点 5 · 航点 0
- 时长：原始 2m20.7s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901849.webp`（480×300，105.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901849.json` · 10,830 B（10.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901849/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901849.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184a`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890184a 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184a.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184a` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890184a` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 2 · 轨迹顶点 4 · 航点 0
- 时长：原始 1m57.6s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184a.webp`（480×300，98.1 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890184a.json` · 11,197 B（10.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184a/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184a.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184b`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890184b 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184b.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184b` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890184b` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 4 · 航点 0
- 时长：原始 1m44.7s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184b.webp`（480×300，94.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890184b.json` · 8,602 B（8.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184b/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184b.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184c`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890184c 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184c.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184c` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890184c` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 10 · 航点 0
- 时长：原始 2m41.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184c.webp`（480×300，117.1 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890184c.json` · 16,805 B（16.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184c/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184c.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184d`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890184d 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184d.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184d` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890184d` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 7 · 航点 0
- 时长：原始 1m2.1s → 缩略 11.5s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184d.webp`（480×300，116.6 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890184d.json` · 15,214 B（14.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184d/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184d.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184e`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890184e 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184e.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184e` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890184e` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 7 · 航点 0
- 时长：原始 3m6.2s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184e.webp`（480×300，114.1 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890184e.json` · 15,667 B（15.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184e/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184e.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184f`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890184f 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184f.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184f` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890184f` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 9 · 航点 0
- 时长：原始 2m12.0s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184f.webp`（480×300，117.1 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890184f.json` · 16,193 B（15.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184f/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890184f.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901850`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901850 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901850.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901850` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901850` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 3 · 轨迹顶点 13 · 航点 0
- 时长：原始 2m34.4s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901850.webp`（480×300，125.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901850.json` · 19,671 B（19.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901850/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901850.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901851`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901851 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901851.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901851` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901851` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 3 · 轨迹顶点 15 · 航点 0
- 时长：原始 2m39.9s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901851.webp`（480×300，125.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901851.json` · 20,489 B（20.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901851/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901851.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901852`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901852 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901852.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901852` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901852` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 3 · 轨迹顶点 11 · 航点 0
- 时长：原始 2m59.2s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901852.webp`（480×300，122.6 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901852.json` · 18,829 B（18.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901852/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901852.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901853`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901853 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901853.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901853` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901853` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 3 · 红绿灯 0 · 事件 4 · 轨迹顶点 16 · 航点 0
- 时长：原始 4m5.6s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901853.webp`（480×300，126.9 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901853.json` · 27,239 B（26.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901853/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901853.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901854`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901854 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901854.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901854` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901854` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 3 · 红绿灯 0 · 事件 3 · 轨迹顶点 6 · 航点 0
- 时长：原始 3m12.3s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901854.webp`（480×300，117.2 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901854.json` · 20,160 B（19.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901854/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901854.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901855`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901855 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901855.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901855` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901855` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 4 · 航点 0
- 时长：原始 1m27.5s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901855.webp`（480×300，95.6 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901855.json` · 8,593 B（8.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901855/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901855.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901856`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901856 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901856.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901856` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901856` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 1m41.1s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901856.webp`（480×300，98.5 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901856.json` · 8,972 B（8.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901856/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901856.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901857`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901857 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901857.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901857` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901857` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 4 · 航点 0
- 时长：原始 1m28.3s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901857.webp`（480×300，96.0 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901857.json` · 8,714 B（8.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901857/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901857.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901859`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901859 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901859.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901859` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901859` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 2m7.6s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901859.webp`（480×300，96.2 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901859.json` · 9,355 B（9.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901859/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901859.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185a`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890185a 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185a.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185a` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890185a` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 9 · 航点 0
- 时长：原始 2m22.5s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185a.webp`（480×300，119.3 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890185a.json` · 16,075 B（15.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185a/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185a.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185b`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890185b 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185b.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185b` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890185b` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 6 · 航点 0
- 时长：原始 2m19.2s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185b.webp`（480×300，112.0 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890185b.json` · 14,722 B（14.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185b/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185b.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185c`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890185c 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185c.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185c` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890185c` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 4 · 红绿灯 0 · 事件 2 · 轨迹顶点 4 · 航点 0
- 时长：原始 2m38.7s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185c.webp`（480×300，110.2 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890185c.json` · 16,954 B（16.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185c/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185c.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185e`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890185e 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185e.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185e` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890185e` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 1m55.8s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185e.webp`（480×300，102.9 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890185e.json` · 10,571 B（10.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185e/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185e.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185f`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890185f 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185f.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185f` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890185f` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 9 · 航点 2
- 时长：原始 2m24.5s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185f.webp`（480×300，120.1 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890185f.json` · 16,035 B（15.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185f/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890185f.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901860`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901860 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901860.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901860` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901860` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 4 · 航点 0
- 时长：原始 1m49.8s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901860.webp`（480×300，97.0 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901860.json` · 8,918 B（8.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901860/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901860.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901861`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901861 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901861.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901861` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901861` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 6 · 航点 0
- 时长：原始 2m7.2s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901861.webp`（480×300，102.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901861.json` · 9,882 B（9.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901861/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901861.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901862`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901862 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901862.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901862` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901862` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 49.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901862.webp`（480×300，57.5 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901862.json` · 2,925 B（2.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901862/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901862.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901863`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901863 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901863.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901863` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901863` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 10 · 航点 0
- 时长：原始 2m39.5s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901863.webp`（480×300，122.3 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901863.json` · 16,537 B（16.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901863/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901863.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901864`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901864 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901864.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901864` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901864` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 10 · 航点 0
- 时长：原始 2m25.8s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901864.webp`（480×300，120.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901864.json` · 16,544 B（16.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901864/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901864.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901865`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901865 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901865.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901865` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901865` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 10 · 航点 0
- 时长：原始 2m25.9s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901865.webp`（480×300，117.9 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901865.json` · 16,573 B（16.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901865/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901865.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901866`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901866 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901866.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901866` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901866` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 2 · 航点 0
- 时长：原始 1m27.7s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901866.webp`（480×300，90.5 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901866.json` · 7,735 B（7.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901866/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901866.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901867`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901867 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901867.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901867` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901867` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 3 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 1m18.4s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901867.webp`（480×300，68.2 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901867.json` · 6,137 B（6.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901867/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901867.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901868`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901868 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901868.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901868` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901868` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 2 · 轨迹顶点 2 · 航点 0
- 时长：原始 1m36.1s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901868.webp`（480×300，92.9 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901868.json` · 10,474 B（10.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901868/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901868.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901869`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901869 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901869.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901869` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901869` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 4 · 红绿灯 0 · 事件 4 · 轨迹顶点 8 · 航点 0
- 时长：原始 3m39.9s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901869.webp`（480×300，120.3 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901869.json` · 26,359 B（25.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901869/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901869.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186a`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890186a 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186a.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186a` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890186a` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 3 · 轨迹顶点 8 · 航点 0
- 时长：原始 2m22.2s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186a.webp`（480×300，117.9 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890186a.json` · 17,551 B（17.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186a/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186a.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186b`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890186b 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186b.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186b` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890186b` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 4 · 航点 0
- 时长：原始 2m0.0s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186b.webp`（480×300，100.3 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890186b.json` · 11,916 B（11.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186b/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186b.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186c`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890186c 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186c.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186c` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890186c` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 6 · 航点 0
- 时长：原始 1m41.1s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186c.webp`（480×300，103.2 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890186c.json` · 9,518 B（9.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186c/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186c.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186d`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890186d 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186d.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186d` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890186d` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 1m52.6s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186d.webp`（480×300，102.9 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890186d.json` · 10,656 B（10.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186d/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186d.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186e`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890186e 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186e.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186e` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890186e` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 8 · 航点 0
- 时长：原始 1m52.7s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186e.webp`（480×300，118.2 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890186e.json` · 15,753 B（15.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186e/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186e.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186f`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890186f 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186f.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186f` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890186f` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 3 · 红绿灯 0 · 事件 3 · 轨迹顶点 9 · 航点 0
- 时长：原始 3m11.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186f.webp`（480×300，119.9 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890186f.json` · 21,532 B（21.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186f/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890186f.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901870`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901870 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901870.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901870` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901870` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 11 · 航点 0
- 时长：原始 2m30.8s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901870.webp`（480×300，120.5 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901870.json` · 16,921 B（16.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901870/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901870.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901871`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901871 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901871.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901871` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901871` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 2 · 轨迹顶点 2 · 航点 0
- 时长：原始 1m31.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901871.webp`（480×300，88.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901871.json` · 9,668 B（9.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901871/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901871.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901872`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901872 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901872.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901872` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901872` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 6 · 航点 0
- 时长：原始 1m21.9s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901872.webp`（480×300，102.5 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901872.json` · 9,422 B（9.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901872/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901872.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901873`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901873 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901873.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901873` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901873` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 4 · 航点 0
- 时长：原始 1m26.8s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901873.webp`（480×300，91.6 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901873.json` · 8,594 B（8.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901873/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901873.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901874`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901874 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901874.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901874` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901874` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 4 · 航点 0
- 时长：原始 1m32.5s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901874.webp`（480×300，96.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901874.json` · 8,714 B（8.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901874/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901874.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901875`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901875 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901875.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901875` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901875` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 1m49.6s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901875.webp`（480×300，98.1 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901875.json` · 9,336 B（9.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901875/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901875.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901876`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901876 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901876.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901876` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901876` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m15.0s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901876.webp`（480×300，90.5 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901876.json` · 8,263 B（8.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901876/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901876.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901877`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901877 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901877.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901877` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901877` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m27.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901877.webp`（480×300，95.6 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901877.json` · 8,306 B（8.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901877/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901877.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901878`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901878 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901878.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901878` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901878` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 4 · 航点 0
- 时长：原始 1m20.6s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901878.webp`（480×300，98.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901878.json` · 8,721 B（8.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901878/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901878.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901879`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901879 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901879.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901879` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901879` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 1m34.1s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901879.webp`（480×300，100.0 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901879.json` · 9,105 B（8.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901879/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901879.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187a`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890187a 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187a.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187a` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890187a` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 4 · 航点 0
- 时长：原始 1m27.2s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187a.webp`（480×300，98.2 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890187a.json` · 8,719 B（8.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187a/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187a.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187b`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890187b 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187b.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187b` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890187b` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 6 · 航点 0
- 时长：原始 2m41.5s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187b.webp`（480×300，106.5 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890187b.json` · 15,194 B（14.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187b/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187b.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187c`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890187c 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187c.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187c` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890187c` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 6 · 航点 0
- 时长：原始 2m11.8s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187c.webp`（480×300，112.0 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890187c.json` · 14,749 B（14.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187c/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187c.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187d`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890187d 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187d.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187d` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890187d` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 3 · 红绿灯 0 · 事件 3 · 轨迹顶点 9 · 航点 0
- 时长：原始 3m8.7s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187d.webp`（480×300，131.2 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890187d.json` · 21,381 B（20.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187d/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187d.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187e`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890187e 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187e.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187e` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890187e` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 9 · 航点 0
- 时长：原始 2m59.8s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187e.webp`（480×300，117.3 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890187e.json` · 16,345 B（16.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187e/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187e.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187f`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890187f 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187f.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187f` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890187f` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 4 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 1m55.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187f.webp`（480×300，73.9 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890187f.json` · 4,433 B（4.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187f/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890187f.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901880`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901880 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901880.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901880` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901880` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 1 · 事件 1 · 轨迹顶点 6 · 航点 0
- 时长：原始 2m0.3s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901880.webp`（480×300，108.5 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901880.json` · 10,249 B（10.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901880/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901880.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901881`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901881 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901881.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901881` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901881` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 2 · 轨迹顶点 3 · 航点 2
- 时长：原始 1m57.1s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901881.webp`（480×300，100.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901881.json` · 10,424 B（10.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901881/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901881.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901882`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901882 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901882.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901882` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901882` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 7 · 航点 0
- 时长：原始 1m43.8s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901882.webp`（480×300，98.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901882.json` · 9,978 B（9.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901882/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901882.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901883`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901883 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901883.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901883` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901883` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 1 · 事件 1 · 轨迹顶点 6 · 航点 0
- 时长：原始 2m12.0s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901883.webp`（480×300，101.7 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901883.json` · 9,868 B（9.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901883/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901883.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901884`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901884 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901884.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901884` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901884` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 3 · 事件 2 · 轨迹顶点 4 · 航点 0
- 时长：原始 3m20.1s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901884.webp`（480×300，105.2 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901884.json` · 15,537 B（15.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901884/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901884.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901885`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901885 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901885.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901885` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901885` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 4 · 事件 1 · 轨迹顶点 2 · 航点 0
- 时长：原始 2m51.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901885.webp`（480×300，91.1 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901885.json` · 10,153 B（9.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901885/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901885.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901886`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901886 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901886.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901886` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901886` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 3 · 事件 1 · 轨迹顶点 2 · 航点 0
- 时长：原始 2m21.2s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901886.webp`（480×300，90.6 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901886.json` · 9,366 B（9.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901886/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901886.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901887`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901887 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901887.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901887` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901887` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 1 · 事件 2 · 轨迹顶点 4 · 航点 0
- 时长：原始 2m32.3s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901887.webp`（480×300，111.6 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901887.json` · 14,582 B（14.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901887/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901887.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901888`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901888 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901888.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901888` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901888` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 4 · 红绿灯 2 · 事件 7 · 轨迹顶点 8 · 航点 0
- 时长：原始 6m33.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901888.webp`（480×300，121.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901888.json` · 32,862 B（32.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901888/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901888.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901889`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901889 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901889.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901889` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901889` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 3 · 红绿灯 2 · 事件 4 · 轨迹顶点 24 · 航点 0
- 时长：原始 6m32.6s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901889.webp`（480×300，126.9 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901889.json` · 30,427 B（29.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901889/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901889.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188a`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890188a 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188a.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188a` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890188a` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 1 · 事件 1 · 轨迹顶点 4 · 航点 0
- 时长：原始 2m8.1s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188a.webp`（480×300，98.0 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890188a.json` · 9,281 B（9.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188a/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188a.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188b`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890188b 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188b.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188b` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890188b` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 2m1.4s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188b.webp`（480×300，99.7 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890188b.json` · 9,276 B（9.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188b/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188b.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188c`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890188c 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188c.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188c` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890188c` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 2 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m33.3s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188c.webp`（480×300，90.2 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890188c.json` · 10,091 B（9.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188c/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188c.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188f`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890188f 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188f.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188f` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890188f` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 57.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188f.webp`（480×300，60.6 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890188f.json` · 3,094 B（3.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188f/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890188f.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901890`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901890 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901890.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901890` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901890` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 57.8s → 缩略 11.4s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901890.webp`（480×300，58.5 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901890.json` · 3,073 B（3.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901890/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901890.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901891`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901891 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901891.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901891` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901891` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 2 · 航点 0
- 时长：原始 1m25.9s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901891.webp`（480×300，87.6 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901891.json` · 7,899 B（7.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901891/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901891.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901893`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901893 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901893.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901893` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901893` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m29.0s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901893.webp`（480×300，89.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901893.json` · 8,304 B（8.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901893/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901893.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901894`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901894 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901894.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901894` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901894` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 2 · 轨迹顶点 4 · 航点 0
- 时长：原始 2m33.7s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901894.webp`（480×300，91.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901894.json` · 11,354 B（11.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901894/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901894.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901896`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901896 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901896.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901896` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901896` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 2 · 轨迹顶点 3 · 航点 0
- 时长：原始 2m21.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901896.webp`（480×300，88.2 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901896.json` · 10,912 B（10.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901896/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901896.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901897`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901897 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901897.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901897` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901897` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 2 · 红绿灯 2 · 事件 2 · 轨迹顶点 13 · 航点 0
- 时长：原始 4m8.1s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901897.webp`（480×300，119.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901897.json` · 18,853 B（18.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901897/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901897.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901899`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901899 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901899.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901899` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901899` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 10 · 航点 0
- 时长：原始 3m6.6s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901899.webp`（480×300，102.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901899.json` · 11,372 B（11.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901899/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901899.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189a`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890189a 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189a.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189a` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890189a` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 6 · 航点 0
- 时长：原始 3m26.3s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189a.webp`（480×300，111.6 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890189a.json` · 14,912 B（14.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189a/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189a.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189b`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890189b 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189b.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189b` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890189b` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 6 · 航点 0
- 时长：原始 3m27.6s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189b.webp`（480×300，109.1 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890189b.json` · 14,900 B（14.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189b/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189b.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189c`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890189c 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189c.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189c` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890189c` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 4 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 2m29.7s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189c.webp`（480×300，70.3 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890189c.json` · 4,224 B（4.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189c/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189c.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189d`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890189d 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189d.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189d` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890189d` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 2m25.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189d.webp`（480×300，95.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890189d.json` · 9,238 B（9.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189d/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189d.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189e`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890189e 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189e.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189e` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890189e` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 2m24.9s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189e.webp`（480×300，79.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890189e.json` · 8,301 B（8.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189e/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189e.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189f`

![66c44a177f5c5f42a774527a 66bf11487e05ad001890189f 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189f.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189f` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890189f` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 3m1.4s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189f.webp`（480×300，88.7 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad001890189f.json` · 9,233 B（9.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189f/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad001890189f.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a0`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018a0 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a0.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a0` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018a0` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 2m50.8s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a0.webp`（480×300，95.1 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018a0.json` · 9,135 B（8.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a0/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a0.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a1`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018a1 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a1.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a1` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018a1` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 2m30.5s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a1.webp`（480×300，91.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018a1.json` · 8,368 B（8.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a1/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a1.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a4`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018a4 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a4.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a4` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018a4` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 4 · 航点 0
- 时长：原始 2m38.6s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a4.webp`（480×300，96.6 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018a4.json` · 8,712 B（8.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a4/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a4.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a5`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018a5 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a5.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a5` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018a5` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 1m10.6s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a5.webp`（480×300，62.3 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018a5.json` · 2,048 B（2.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a5/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a5.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a7`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018a7 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a7.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a7` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018a7` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 0 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 52.6s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a7.webp`（480×300，60.3 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018a7.json` · 1,443 B（1.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a7/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a7.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a8`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018a8 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a8.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a8` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018a8` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 0 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 49.6s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a8.webp`（480×300，60.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018a8.json` · 1,441 B（1.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a8/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018a8.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018aa`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018aa 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018aa.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018aa` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018aa` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 2 · 航点 0
- 时长：原始 2m0.1s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018aa.webp`（480×300，87.3 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018aa.json` · 7,869 B（7.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018aa/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018aa.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ab`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018ab 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ab.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ab` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018ab` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 6 · 航点 0
- 时长：原始 2m6.7s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ab.webp`（480×300，112.5 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018ab.json` · 14,906 B（14.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ab/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ab.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ac`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018ac 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ac.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ac` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018ac` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 50.0s → 缩略 11.3s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ac.webp`（480×300，60.6 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018ac.json` · 3,085 B（3.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ac/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ac.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ae`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018ae 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ae.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ae` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018ae` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 50.5s → 缩略 11.4s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ae.webp`（480×300，62.6 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018ae.json` · 3,066 B（3.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ae/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ae.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018af`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018af 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018af.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018af` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018af` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m36.2s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018af.webp`（480×300，90.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018af.json` · 8,302 B（8.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018af/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018af.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b0`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018b0 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b0.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b0` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018b0` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 2 · 航点 0
- 时长：原始 1m56.3s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b0.webp`（480×300，89.1 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018b0.json` · 7,873 B（7.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b0/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b0.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b2`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018b2 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b2.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b2` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018b2` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 58.8s → 缩略 11.5s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b2.webp`（480×300，58.7 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018b2.json` · 3,064 B（3.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b2/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b2.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b3`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018b3 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b3.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b3` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018b3` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 1 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 2m18.4s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b3.webp`（480×300，96.7 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018b3.json` · 9,714 B（9.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b3/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b3.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b4`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018b4 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b4.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b4` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018b4` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 0 · 红绿灯 5 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 1m11.3s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b4.webp`（480×300，82.0 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018b4.json` · 2,911 B（2.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b4/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b4.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b5`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018b5 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b5.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b5` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018b5` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 2 · 轨迹顶点 4 · 航点 0
- 时长：原始 2m12.2s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b5.webp`（480×300，99.9 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018b5.json` · 11,373 B（11.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b5/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b5.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b6`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018b6 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b6.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b6` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018b6` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 4 · 事件 1 · 轨迹顶点 4 · 航点 0
- 时长：原始 2m27.5s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b6.webp`（480×300，102.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018b6.json` · 10,565 B（10.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b6/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b6.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b8`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018b8 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b8.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b8` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018b8` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 2 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m42.4s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b8.webp`（480×300，93.5 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018b8.json` · 10,223 B（10.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b8/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b8.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b9`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018b9 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b9.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b9` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018b9` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 1m57.2s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b9.webp`（480×300，96.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018b9.json` · 9,149 B（8.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b9/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018b9.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ba`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018ba 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ba.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ba` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018ba` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 4 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 2m4.5s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ba.webp`（480×300，104.6 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018ba.json` · 10,088 B（9.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ba/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ba.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bb`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018bb 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bb.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bb` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018bb` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 1 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 1m46.8s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bb.webp`（480×300，103.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018bb.json` · 9,734 B（9.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bb/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bb.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bc`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018bc 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bc.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bc` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018bc` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 6 · 航点 0
- 时长：原始 1m36.9s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bc.webp`（480×300，98.3 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018bc.json` · 9,603 B（9.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bc/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bc.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bd`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018bd 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bd.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bd` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018bd` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 8 · 航点 0
- 时长：原始 1m55.5s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bd.webp`（480×300，106.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018bd.json` · 10,388 B（10.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bd/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bd.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018be`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018be 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018be.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018be` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018be` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 4 · 航点 0
- 时长：原始 1m41.3s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018be.webp`（480×300，97.2 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018be.json` · 8,745 B（8.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018be/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018be.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bf`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018bf 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bf.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bf` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018bf` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 5 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 2m13.9s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bf.webp`（480×300，106.9 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018bf.json` · 10,573 B（10.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bf/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018bf.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c0`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018c0 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c0.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c0` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018c0` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m21.7s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c0.webp`（480×300，93.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018c0.json` · 8,327 B（8.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c0/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c0.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c1`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018c1 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c1.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c1` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018c1` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m30.2s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c1.webp`（480×300，89.2 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018c1.json` · 8,288 B（8.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c1/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c1.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c2`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018c2 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c2.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c2` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018c2` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 1m23.1s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c2.webp`（480×300，99.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018c2.json` · 9,154 B（8.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c2/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c2.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c3`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018c3 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c3.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c3` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018c3` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 4 · 航点 0
- 时长：原始 1m16.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c3.webp`（480×300，92.5 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018c3.json` · 8,799 B（8.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c3/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c3.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c4`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018c4 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c4.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c4` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018c4` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 1m17.8s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c4.webp`（480×300，96.6 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018c4.json` · 9,110 B（8.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c4/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c4.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c6`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018c6 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c6.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c6` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018c6` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 2 · 事件 1 · 轨迹顶点 10 · 航点 0
- 时长：原始 2m24.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c6.webp`（480×300，111.7 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018c6.json` · 12,409 B（12.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c6/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c6.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c7`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018c7 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c7.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c7` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018c7` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 1m19.6s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c7.webp`（480×300，98.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018c7.json` · 9,100 B（8.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c7/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c7.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c8`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018c8 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c8.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c8` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018c8` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 4 · 航点 0
- 时长：原始 1m25.6s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c8.webp`（480×300，96.5 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018c8.json` · 8,703 B（8.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c8/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c8.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c9`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018c9 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c9.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c9` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018c9` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 4 · 事件 1 · 轨迹顶点 8 · 航点 0
- 时长：原始 2m54.1s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c9.webp`（480×300，107.9 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018c9.json` · 12,283 B（12.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c9/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018c9.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ca`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018ca 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ca.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ca` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018ca` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 4 · 航点 0
- 时长：原始 1m24.2s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ca.webp`（480×300，94.9 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018ca.json` · 8,708 B（8.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ca/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ca.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cb`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018cb 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cb.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cb` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018cb` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 4 · 航点 0
- 时长：原始 1m38.4s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cb.webp`（480×300，91.5 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018cb.json` · 8,708 B（8.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cb/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cb.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cc`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018cc 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cc.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cc` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018cc` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 2 · 红绿灯 6 · 事件 2 · 轨迹顶点 8 · 航点 0
- 时长：原始 3m19.8s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cc.webp`（480×300，123.5 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018cc.json` · 18,723 B（18.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cc/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cc.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cd`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018cd 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cd.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cd` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018cd` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 2 · 红绿灯 2 · 事件 2 · 轨迹顶点 7 · 航点 0
- 时长：原始 3m6.7s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cd.webp`（480×300，112.0 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018cd.json` · 16,257 B（15.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cd/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cd.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ce`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018ce 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ce.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ce` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018ce` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 8 · 航点 0
- 时长：原始 3m0.3s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ce.webp`（480×300，116.7 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018ce.json` · 15,752 B（15.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ce/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ce.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cf`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018cf 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cf.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cf` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018cf` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 6 · 航点 0
- 时长：原始 2m25.5s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cf.webp`（480×300，112.6 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018cf.json` · 14,923 B（14.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cf/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018cf.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d0`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018d0 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d0.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d0` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018d0` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 2 · 红绿灯 2 · 事件 2 · 轨迹顶点 9 · 航点 0
- 时长：原始 3m39.2s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d0.webp`（480×300，118.1 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018d0.json` · 17,248 B（16.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d0/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d0.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d1`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018d1 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d1.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d1` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018d1` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 2 · 红绿灯 2 · 事件 2 · 轨迹顶点 11 · 航点 0
- 时长：原始 3m41.6s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d1.webp`（480×300，120.5 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018d1.json` · 18,104 B（17.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d1/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d1.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d2`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018d2 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d2.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d2` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018d2` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m55.2s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d2.webp`（480×300，89.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018d2.json` · 8,291 B（8.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d2/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d2.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d3`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018d3 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d3.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d3` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018d3` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 7 · 航点 0
- 时长：原始 1m53.8s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d3.webp`（480×300，105.2 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018d3.json` · 9,935 B（9.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d3/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d3.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d4`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018d4 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d4.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d4` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018d4` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 1 · 事件 1 · 轨迹顶点 14 · 航点 0
- 时长：原始 2m11.2s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d4.webp`（480×300，117.9 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018d4.json` · 13,500 B（13.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d4/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d4.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d5`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018d5 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d5.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d5` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018d5` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 2 · 事件 1 · 轨迹顶点 2 · 航点 0
- 时长：原始 59.5s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d5.webp`（480×300，89.0 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018d5.json` · 8,948 B（8.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d5/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d5.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d6`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018d6 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d6.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d6` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018d6` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 2 · 事件 1 · 轨迹顶点 2 · 航点 0
- 时长：原始 1m46.7s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d6.webp`（480×300，90.7 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018d6.json` · 9,000 B（8.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d6/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d6.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d8`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018d8 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d8.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d8` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018d8` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 1 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m38.5s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d8.webp`（480×300，92.9 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018d8.json` · 8,894 B（8.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d8/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d8.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d9`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018d9 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d9.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d9` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018d9` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 1 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m40.4s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d9.webp`（480×300，94.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018d9.json` · 8,908 B（8.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d9/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018d9.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018da`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018da 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018da.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018da` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018da` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 6 · 航点 0
- 时长：原始 1m58.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018da.webp`（480×300，105.0 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018da.json` · 9,542 B（9.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018da/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018da.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018db`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018db 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018db.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018db` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018db` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 7 · 航点 0
- 时长：原始 1m45.1s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018db.webp`（480×300，103.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018db.json` · 9,969 B（9.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018db/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018db.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018dc`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018dc 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018dc.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018dc` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018dc` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m32.3s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018dc.webp`（480×300，86.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018dc.json` · 8,308 B（8.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018dc/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018dc.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018de`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018de 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018de.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018de` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018de` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m33.4s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018de.webp`（480×300，92.7 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018de.json` · 8,318 B（8.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018de/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018de.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018df`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018df 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018df.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018df` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018df` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m20.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018df.webp`（480×300，93.6 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018df.json` · 8,320 B（8.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018df/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018df.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e0`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018e0 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e0.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e0` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018e0` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 1 · 事件 2 · 轨迹顶点 6 · 航点 0
- 时长：原始 2m1.0s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e0.webp`（480×300，103.7 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018e0.json` · 12,114 B（11.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e0/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e0.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e1`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018e1 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e1.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e1` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018e1` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m29.5s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e1.webp`（480×300，87.0 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018e1.json` · 8,301 B（8.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e1/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e1.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e2`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018e2 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e2.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e2` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018e2` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m16.6s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e2.webp`（480×300，95.7 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018e2.json` · 8,319 B（8.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e2/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e2.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e3`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018e3 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e3.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e3` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018e3` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m35.7s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e3.webp`（480×300，95.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018e3.json` · 8,302 B（8.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e3/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e3.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e4`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018e4 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e4.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e4` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018e4` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 4 · 航点 0
- 时长：原始 1m27.7s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e4.webp`（480×300，95.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018e4.json` · 8,745 B（8.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e4/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e4.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e5`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018e5 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e5.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e5` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018e5` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m41.7s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e5.webp`（480×300，87.9 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018e5.json` · 8,268 B（8.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e5/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e5.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e6`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018e6 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e6.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e6` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018e6` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 6 · 航点 0
- 时长：原始 1m36.2s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e6.webp`（480×300，100.2 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018e6.json` · 9,589 B（9.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e6/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e6.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e8`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018e8 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e8.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e8` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018e8` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 0 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 34.2s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e8.webp`（480×300，65.2 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018e8.json` · 1,411 B（1.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e8/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e8.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e9`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018e9 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e9.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e9` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018e9` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m24.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e9.webp`（480×300，92.8 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018e9.json` · 8,270 B（8.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e9/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018e9.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ea`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018ea 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ea.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ea` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018ea` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 1 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m49.8s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ea.webp`（480×300，98.0 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018ea.json` · 8,864 B（8.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ea/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ea.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018eb`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018eb 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018eb.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018eb` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018eb` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 1m36.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018eb.webp`（480×300，97.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018eb.json` · 9,347 B（9.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018eb/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018eb.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ec`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018ec 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ec.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ec` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018ec` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 2 · 红绿灯 0 · 事件 3 · 轨迹顶点 5 · 航点 0
- 时长：原始 2m46.5s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ec.webp`（480×300，112.0 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018ec.json` · 17,303 B（16.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ec/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ec.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ef`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018ef 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ef.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ef` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018ef` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 57.8s → 缩略 11.4s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ef.webp`（480×300，62.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018ef.json` · 3,269 B（3.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ef/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ef.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018f3`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018f3 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018f3.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018f3` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018f3` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 4 · 航点 0
- 时长：原始 1m29.5s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018f3.webp`（480×300，95.5 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018f3.json` · 13,809 B（13.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018f3/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018f3.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018f4`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018f4 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018f4.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018f4` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018f4` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 1m36.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018f4.webp`（480×300，64.2 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018f4.json` · 4,045 B（4.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018f4/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018f4.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018f5`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018f5 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018f5.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018f5` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018f5` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 1m34.0s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018f5.webp`（480×300，66.1 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018f5.json` · 4,045 B（4.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018f5/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018f5.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fa`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018fa 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fa.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fa` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018fa` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 43.9s → 缩略 11.5s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fa.webp`（480×300，58.7 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018fa.json` · 3,163 B（3.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fa/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fa.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fb`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018fb 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fb.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fb` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018fb` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m32.6s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fb.webp`（480×300，92.6 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018fb.json` · 8,367 B（8.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fb/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fb.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fc`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018fc 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fc.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fc` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018fc` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 50.3s → 缩略 11.3s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fc.webp`（480×300，61.5 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018fc.json` · 3,133 B（3.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fc/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fc.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fd`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018fd 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fd.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fd` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018fd` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 5 · 航点 0
- 时长：原始 1m33.2s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fd.webp`（480×300，101.6 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018fd.json` · 9,178 B（9.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fd/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fd.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fe`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018fe 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fe.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fe` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018fe` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`san_mateo`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 6 · 航点 2
- 时长：原始 1m45.6s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fe.webp`（480×300，97.7 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018fe.json` · 9,697 B（9.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fe/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018fe.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ff`

![66c44a177f5c5f42a774527a 66bf11487e05ad00189018ff 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ff.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ff` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018ff` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 0 · 红绿灯 4 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 46.3s → 缩略 11.3s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ff.webp`（480×300，75.5 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018ff.json` · 3,299 B（3.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ff/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad00189018ff.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901904`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901904 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901904.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901904` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901904` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 0 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 29.2s → 缩略 11.5s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901904.webp`（480×300，58.6 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901904.json` · 1,608 B（1.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901904/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901904.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901905`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901905 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901905.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901905` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901905` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 0 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 0
- 时长：原始 29.8s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901905.webp`（480×300，64.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901905.json` · 1,593 B（1.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901905/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901905.webm`（不入 git）

#### `scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901907`

![66c44a177f5c5f42a774527a 66bf11487e05ad0018901907 操作录屏](/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901907.webp)

- 操作：`scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901907` · 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901907` · 场景集：`66c44a177f5c5f42a774527a` · 格式：`openscenario` · 状态：completed
- 引用地图：`sunnyvale`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 3 · 航点 0
- 时长：原始 1m55.5s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901907.webp`（480×300，89.4 KB）
- 导出：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901907.json` · 8,457 B（8.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901907/scenario-66c44a177f5c5f42a774527a__66bf11487e05ad0018901907.webm`（不入 git）

### 场景集 `66c44a85f35ff86b467afeb7`（51）

#### `scenario-66c44a85f35ff86b467afeb7__66a9f205ab7a804ed1c6f9de`

![66c44a85f35ff86b467afeb7 66a9f205ab7a804ed1c6f9de 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66a9f205ab7a804ed1c6f9de.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66a9f205ab7a804ed1c6f9de` · 场景：`66c44a85f35ff86b467afeb7__66a9f205ab7a804ed1c6f9de` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m7.8s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66a9f205ab7a804ed1c6f9de.webp`（480×300，71.1 KB）
- 导出：`66c44a85f35ff86b467afeb7__66a9f205ab7a804ed1c6f9de.json` · 5,074 B（5.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66a9f205ab7a804ed1c6f9de/scenario-66c44a85f35ff86b467afeb7__66a9f205ab7a804ed1c6f9de.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66a9f897ab7a803524c6f9e8`

![66c44a85f35ff86b467afeb7 66a9f897ab7a803524c6f9e8 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66a9f897ab7a803524c6f9e8.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66a9f897ab7a803524c6f9e8` · 场景：`66c44a85f35ff86b467afeb7__66a9f897ab7a803524c6f9e8` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 2 · 红绿灯 1 · 事件 2 · 轨迹顶点 4 · 航点 2
- 时长：原始 2m14.4s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66a9f897ab7a803524c6f9e8.webp`（480×300，100.3 KB）
- 导出：`66c44a85f35ff86b467afeb7__66a9f897ab7a803524c6f9e8.json` · 12,646 B（12.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66a9f897ab7a803524c6f9e8/scenario-66c44a85f35ff86b467afeb7__66a9f897ab7a803524c6f9e8.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66a9fabdab7a803c1bc6f9ed`

![66c44a85f35ff86b467afeb7 66a9fabdab7a803c1bc6f9ed 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66a9fabdab7a803c1bc6f9ed.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66a9fabdab7a803c1bc6f9ed` · 场景：`66c44a85f35ff86b467afeb7__66a9fabdab7a803c1bc6f9ed` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m30.2s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66a9fabdab7a803c1bc6f9ed.webp`（480×300，77.1 KB）
- 导出：`66c44a85f35ff86b467afeb7__66a9fabdab7a803c1bc6f9ed.json` · 7,013 B（6.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66a9fabdab7a803c1bc6f9ed/scenario-66c44a85f35ff86b467afeb7__66a9fabdab7a803c1bc6f9ed.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66a9fc96ab7a806503c6f9f2`

![66c44a85f35ff86b467afeb7 66a9fc96ab7a806503c6f9f2 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66a9fc96ab7a806503c6f9f2.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66a9fc96ab7a806503c6f9f2` · 场景：`66c44a85f35ff86b467afeb7__66a9fc96ab7a806503c6f9f2` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m4.8s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66a9fc96ab7a806503c6f9f2.webp`（480×300，69.8 KB）
- 导出：`66c44a85f35ff86b467afeb7__66a9fc96ab7a806503c6f9f2.json` · 5,074 B（5.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66a9fc96ab7a806503c6f9f2/scenario-66c44a85f35ff86b467afeb7__66a9fc96ab7a806503c6f9f2.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66aa01abab7a807433c6fa0a`

![66c44a85f35ff86b467afeb7 66aa01abab7a807433c6fa0a 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa01abab7a807433c6fa0a.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66aa01abab7a807433c6fa0a` · 场景：`66c44a85f35ff86b467afeb7__66aa01abab7a807433c6fa0a` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m26.4s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa01abab7a807433c6fa0a.webp`（480×300，80.0 KB）
- 导出：`66c44a85f35ff86b467afeb7__66aa01abab7a807433c6fa0a.json` · 6,983 B（6.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66aa01abab7a807433c6fa0a/scenario-66c44a85f35ff86b467afeb7__66aa01abab7a807433c6fa0a.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66aa0e6fab7a80091ac6fa32`

![66c44a85f35ff86b467afeb7 66aa0e6fab7a80091ac6fa32 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa0e6fab7a80091ac6fa32.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66aa0e6fab7a80091ac6fa32` · 场景：`66c44a85f35ff86b467afeb7__66aa0e6fab7a80091ac6fa32` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`ParkingLot_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 3 · 航点 2
- 时长：原始 1m27.5s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa0e6fab7a80091ac6fa32.webp`（480×300，87.8 KB）
- 导出：`66c44a85f35ff86b467afeb7__66aa0e6fab7a80091ac6fa32.json` · 5,805 B（5.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66aa0e6fab7a80091ac6fa32/scenario-66c44a85f35ff86b467afeb7__66aa0e6fab7a80091ac6fa32.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66aa11b8ab7a807c44c6fa46`

![66c44a85f35ff86b467afeb7 66aa11b8ab7a807c44c6fa46 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa11b8ab7a807c44c6fa46.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66aa11b8ab7a807c44c6fa46` · 场景：`66c44a85f35ff86b467afeb7__66aa11b8ab7a807c44c6fa46` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 49.3s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa11b8ab7a807c44c6fa46.webp`（480×300，74.4 KB）
- 导出：`66c44a85f35ff86b467afeb7__66aa11b8ab7a807c44c6fa46.json` · 2,703 B（2.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66aa11b8ab7a807c44c6fa46/scenario-66c44a85f35ff86b467afeb7__66aa11b8ab7a807c44c6fa46.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66aa1547ab7a801b40c6fa68`

![66c44a85f35ff86b467afeb7 66aa1547ab7a801b40c6fa68 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa1547ab7a801b40c6fa68.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66aa1547ab7a801b40c6fa68` · 场景：`66c44a85f35ff86b467afeb7__66aa1547ab7a801b40c6fa68` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Straight_Road_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m12.3s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa1547ab7a801b40c6fa68.webp`（480×300，80.5 KB）
- 导出：`66c44a85f35ff86b467afeb7__66aa1547ab7a801b40c6fa68.json` · 7,145 B（7.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66aa1547ab7a801b40c6fa68/scenario-66c44a85f35ff86b467afeb7__66aa1547ab7a801b40c6fa68.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66aa16fbab7a804826c6fa86`

![66c44a85f35ff86b467afeb7 66aa16fbab7a804826c6fa86 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa16fbab7a804826c6fa86.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66aa16fbab7a804826c6fa86` · 场景：`66c44a85f35ff86b467afeb7__66aa16fbab7a804826c6fa86` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Straight_Road_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 1 · 航点 3
- 时长：原始 1m30.7s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa16fbab7a804826c6fa86.webp`（480×300，83.9 KB）
- 导出：`66c44a85f35ff86b467afeb7__66aa16fbab7a804826c6fa86.json` · 7,287 B（7.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66aa16fbab7a804826c6fa86/scenario-66c44a85f35ff86b467afeb7__66aa16fbab7a804826c6fa86.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66aa1a4aab7a803ad0c6fa8d`

![66c44a85f35ff86b467afeb7 66aa1a4aab7a803ad0c6fa8d 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa1a4aab7a803ad0c6fa8d.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66aa1a4aab7a803ad0c6fa8d` · 场景：`66c44a85f35ff86b467afeb7__66aa1a4aab7a803ad0c6fa8d` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Curve_Road_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m35.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa1a4aab7a803ad0c6fa8d.webp`（480×300，83.9 KB）
- 导出：`66c44a85f35ff86b467afeb7__66aa1a4aab7a803ad0c6fa8d.json` · 7,019 B（6.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66aa1a4aab7a803ad0c6fa8d/scenario-66c44a85f35ff86b467afeb7__66aa1a4aab7a803ad0c6fa8d.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66aa1deeab7a8025f4c6fa95`

![66c44a85f35ff86b467afeb7 66aa1deeab7a8025f4c6fa95 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa1deeab7a8025f4c6fa95.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66aa1deeab7a8025f4c6fa95` · 场景：`66c44a85f35ff86b467afeb7__66aa1deeab7a8025f4c6fa95` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 3 · 航点 2
- 时长：原始 1m55.7s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa1deeab7a8025f4c6fa95.webp`（480×300，96.4 KB）
- 导出：`66c44a85f35ff86b467afeb7__66aa1deeab7a8025f4c6fa95.json` · 12,141 B（11.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66aa1deeab7a8025f4c6fa95/scenario-66c44a85f35ff86b467afeb7__66aa1deeab7a8025f4c6fa95.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66aa2174ab7a80013ec6fa9c`

![66c44a85f35ff86b467afeb7 66aa2174ab7a80013ec6fa9c 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa2174ab7a80013ec6fa9c.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66aa2174ab7a80013ec6fa9c` · 场景：`66c44a85f35ff86b467afeb7__66aa2174ab7a80013ec6fa9c` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Straight_Road_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m21.9s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa2174ab7a80013ec6fa9c.webp`（480×300，77.1 KB）
- 导出：`66c44a85f35ff86b467afeb7__66aa2174ab7a80013ec6fa9c.json` · 8,036 B（7.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66aa2174ab7a80013ec6fa9c/scenario-66c44a85f35ff86b467afeb7__66aa2174ab7a80013ec6fa9c.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66aa29cbab7a80850cc6faae`

![66c44a85f35ff86b467afeb7 66aa29cbab7a80850cc6faae 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa29cbab7a80850cc6faae.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66aa29cbab7a80850cc6faae` · 场景：`66c44a85f35ff86b467afeb7__66aa29cbab7a80850cc6faae` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 3
- 时长：原始 1m11.9s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa29cbab7a80850cc6faae.webp`（480×300，91.8 KB）
- 导出：`66c44a85f35ff86b467afeb7__66aa29cbab7a80850cc6faae.json` · 5,460 B（5.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66aa29cbab7a80850cc6faae/scenario-66c44a85f35ff86b467afeb7__66aa29cbab7a80850cc6faae.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66aa2a85ab7a804addc6fab0`

![66c44a85f35ff86b467afeb7 66aa2a85ab7a804addc6fab0 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa2a85ab7a804addc6fab0.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66aa2a85ab7a804addc6fab0` · 场景：`66c44a85f35ff86b467afeb7__66aa2a85ab7a804addc6fab0` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 2
- 时长：原始 1m15.8s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa2a85ab7a804addc6fab0.webp`（480×300，80.9 KB）
- 导出：`66c44a85f35ff86b467afeb7__66aa2a85ab7a804addc6fab0.json` · 5,400 B（5.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66aa2a85ab7a804addc6fab0/scenario-66c44a85f35ff86b467afeb7__66aa2a85ab7a804addc6fab0.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66aa3371ab7a8071eac6fac3`

![66c44a85f35ff86b467afeb7 66aa3371ab7a8071eac6fac3 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa3371ab7a8071eac6fac3.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66aa3371ab7a8071eac6fac3` · 场景：`66c44a85f35ff86b467afeb7__66aa3371ab7a8071eac6fac3` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Straight_Road_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 2 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m26.1s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aa3371ab7a8071eac6fac3.webp`（480×300，77.6 KB）
- 导出：`66c44a85f35ff86b467afeb7__66aa3371ab7a8071eac6fac3.json` · 9,999 B（9.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66aa3371ab7a8071eac6fac3/scenario-66c44a85f35ff86b467afeb7__66aa3371ab7a8071eac6fac3.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66aaf795ab7a80e22cc6faec`

![66c44a85f35ff86b467afeb7 66aaf795ab7a80e22cc6faec 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aaf795ab7a80e22cc6faec.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66aaf795ab7a80e22cc6faec` · 场景：`66c44a85f35ff86b467afeb7__66aaf795ab7a80e22cc6faec` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Straight_Road_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 2 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m34.7s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aaf795ab7a80e22cc6faec.webp`（480×300，83.0 KB）
- 导出：`66c44a85f35ff86b467afeb7__66aaf795ab7a80e22cc6faec.json` · 9,810 B（9.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66aaf795ab7a80e22cc6faec/scenario-66c44a85f35ff86b467afeb7__66aaf795ab7a80e22cc6faec.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66aaf89fab7a807b47c6faed`

![66c44a85f35ff86b467afeb7 66aaf89fab7a807b47c6faed 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aaf89fab7a807b47c6faed.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66aaf89fab7a807b47c6faed` · 场景：`66c44a85f35ff86b467afeb7__66aaf89fab7a807b47c6faed` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 2
- 时长：原始 1m7.5s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aaf89fab7a807b47c6faed.webp`（480×300，84.9 KB）
- 导出：`66c44a85f35ff86b467afeb7__66aaf89fab7a807b47c6faed.json` · 5,276 B（5.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66aaf89fab7a807b47c6faed/scenario-66c44a85f35ff86b467afeb7__66aaf89fab7a807b47c6faed.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66aaf8e5ab7a804985c6faf0`

![66c44a85f35ff86b467afeb7 66aaf8e5ab7a804985c6faf0 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aaf8e5ab7a804985c6faf0.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66aaf8e5ab7a804985c6faf0` · 场景：`66c44a85f35ff86b467afeb7__66aaf8e5ab7a804985c6faf0` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Straight_Road_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m26.1s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aaf8e5ab7a804985c6faf0.webp`（480×300，78.2 KB）
- 导出：`66c44a85f35ff86b467afeb7__66aaf8e5ab7a804985c6faf0.json` · 8,035 B（7.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66aaf8e5ab7a804985c6faf0/scenario-66c44a85f35ff86b467afeb7__66aaf8e5ab7a804985c6faf0.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66aafb40ab7a803d83c6faf6`

![66c44a85f35ff86b467afeb7 66aafb40ab7a803d83c6faf6 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aafb40ab7a803d83c6faf6.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66aafb40ab7a803d83c6faf6` · 场景：`66c44a85f35ff86b467afeb7__66aafb40ab7a803d83c6faf6` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Curve_Road_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m13.2s → 缩略 11.5s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aafb40ab7a803d83c6faf6.webp`（480×300，79.3 KB）
- 导出：`66c44a85f35ff86b467afeb7__66aafb40ab7a803d83c6faf6.json` · 7,086 B（6.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66aafb40ab7a803d83c6faf6/scenario-66c44a85f35ff86b467afeb7__66aafb40ab7a803d83c6faf6.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66aafb94ab7a80ed44c6faf8`

![66c44a85f35ff86b467afeb7 66aafb94ab7a80ed44c6faf8 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aafb94ab7a80ed44c6faf8.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66aafb94ab7a80ed44c6faf8` · 场景：`66c44a85f35ff86b467afeb7__66aafb94ab7a80ed44c6faf8` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Straight_Road_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 1 · 航点 2
- 时长：原始 43.5s → 缩略 11.4s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aafb94ab7a80ed44c6faf8.webp`（480×300，79.8 KB）
- 导出：`66c44a85f35ff86b467afeb7__66aafb94ab7a80ed44c6faf8.json` · 8,093 B（7.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66aafb94ab7a80ed44c6faf8/scenario-66c44a85f35ff86b467afeb7__66aafb94ab7a80ed44c6faf8.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66aaff6aab7a80587bc6fb08`

![66c44a85f35ff86b467afeb7 66aaff6aab7a80587bc6fb08 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aaff6aab7a80587bc6fb08.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66aaff6aab7a80587bc6fb08` · 场景：`66c44a85f35ff86b467afeb7__66aaff6aab7a80587bc6fb08` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Straight_Road_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 2 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m24.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66aaff6aab7a80587bc6fb08.webp`（480×300，77.8 KB）
- 导出：`66c44a85f35ff86b467afeb7__66aaff6aab7a80587bc6fb08.json` · 9,034 B（8.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66aaff6aab7a80587bc6fb08/scenario-66c44a85f35ff86b467afeb7__66aaff6aab7a80587bc6fb08.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66ab0014ab7a80ff91c6fb0c`

![66c44a85f35ff86b467afeb7 66ab0014ab7a80ff91c6fb0c 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab0014ab7a80ff91c6fb0c.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66ab0014ab7a80ff91c6fb0c` · 场景：`66c44a85f35ff86b467afeb7__66ab0014ab7a80ff91c6fb0c` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Curve_Road_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 2 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m30.1s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab0014ab7a80ff91c6fb0c.webp`（480×300，80.5 KB）
- 导出：`66c44a85f35ff86b467afeb7__66ab0014ab7a80ff91c6fb0c.json` · 8,995 B（8.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66ab0014ab7a80ff91c6fb0c/scenario-66c44a85f35ff86b467afeb7__66ab0014ab7a80ff91c6fb0c.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66ab02aaab7a8024c4c6fb15`

![66c44a85f35ff86b467afeb7 66ab02aaab7a8024c4c6fb15 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab02aaab7a8024c4c6fb15.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66ab02aaab7a8024c4c6fb15` · 场景：`66c44a85f35ff86b467afeb7__66ab02aaab7a8024c4c6fb15` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`ParkingLot_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 2 · 航点 2
- 时长：原始 1m39.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab02aaab7a8024c4c6fb15.webp`（480×300，88.9 KB）
- 导出：`66c44a85f35ff86b467afeb7__66ab02aaab7a8024c4c6fb15.json` · 7,555 B（7.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66ab02aaab7a8024c4c6fb15/scenario-66c44a85f35ff86b467afeb7__66ab02aaab7a8024c4c6fb15.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66ab0676ab7a805adcc6fb24`

![66c44a85f35ff86b467afeb7 66ab0676ab7a805adcc6fb24 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab0676ab7a805adcc6fb24.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66ab0676ab7a805adcc6fb24` · 场景：`66c44a85f35ff86b467afeb7__66ab0676ab7a805adcc6fb24` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 2
- 时长：原始 1m7.6s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab0676ab7a805adcc6fb24.webp`（480×300，83.4 KB）
- 导出：`66c44a85f35ff86b467afeb7__66ab0676ab7a805adcc6fb24.json` · 5,338 B（5.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66ab0676ab7a805adcc6fb24/scenario-66c44a85f35ff86b467afeb7__66ab0676ab7a805adcc6fb24.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66ab09dfab7a8022e0c6fb2d`

![66c44a85f35ff86b467afeb7 66ab09dfab7a8022e0c6fb2d 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab09dfab7a8022e0c6fb2d.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66ab09dfab7a8022e0c6fb2d` · 场景：`66c44a85f35ff86b467afeb7__66ab09dfab7a8022e0c6fb2d` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 2
- 时长：原始 1m10.8s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab09dfab7a8022e0c6fb2d.webp`（480×300，78.2 KB）
- 导出：`66c44a85f35ff86b467afeb7__66ab09dfab7a8022e0c6fb2d.json` · 5,354 B（5.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66ab09dfab7a8022e0c6fb2d/scenario-66c44a85f35ff86b467afeb7__66ab09dfab7a8022e0c6fb2d.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66ab0b95ab7a801b4fc6fb32`

![66c44a85f35ff86b467afeb7 66ab0b95ab7a801b4fc6fb32 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab0b95ab7a801b4fc6fb32.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66ab0b95ab7a801b4fc6fb32` · 场景：`66c44a85f35ff86b467afeb7__66ab0b95ab7a801b4fc6fb32` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 2
- 时长：原始 1m14.9s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab0b95ab7a801b4fc6fb32.webp`（480×300，86.3 KB）
- 导出：`66c44a85f35ff86b467afeb7__66ab0b95ab7a801b4fc6fb32.json` · 5,315 B（5.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66ab0b95ab7a801b4fc6fb32/scenario-66c44a85f35ff86b467afeb7__66ab0b95ab7a801b4fc6fb32.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66ab1162ab7a80ce58c6fb39`

![66c44a85f35ff86b467afeb7 66ab1162ab7a80ce58c6fb39 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab1162ab7a80ce58c6fb39.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66ab1162ab7a80ce58c6fb39` · 场景：`66c44a85f35ff86b467afeb7__66ab1162ab7a80ce58c6fb39` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Straight_Road_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 2 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m28.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab1162ab7a80ce58c6fb39.webp`（480×300，80.8 KB）
- 导出：`66c44a85f35ff86b467afeb7__66ab1162ab7a80ce58c6fb39.json` · 9,031 B（8.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66ab1162ab7a80ce58c6fb39/scenario-66c44a85f35ff86b467afeb7__66ab1162ab7a80ce58c6fb39.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66ab125aab7a800441c6fb3b`

![66c44a85f35ff86b467afeb7 66ab125aab7a800441c6fb3b 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab125aab7a800441c6fb3b.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66ab125aab7a800441c6fb3b` · 场景：`66c44a85f35ff86b467afeb7__66ab125aab7a800441c6fb3b` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Straight_Road_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 2 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m22.4s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab125aab7a800441c6fb3b.webp`（480×300，79.1 KB）
- 导出：`66c44a85f35ff86b467afeb7__66ab125aab7a800441c6fb3b.json` · 9,024 B（8.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66ab125aab7a800441c6fb3b/scenario-66c44a85f35ff86b467afeb7__66ab125aab7a800441c6fb3b.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66ab1a00ab7a8062a7c6fb4c`

![66c44a85f35ff86b467afeb7 66ab1a00ab7a8062a7c6fb4c 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab1a00ab7a8062a7c6fb4c.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66ab1a00ab7a8062a7c6fb4c` · 场景：`66c44a85f35ff86b467afeb7__66ab1a00ab7a8062a7c6fb4c` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 47.4s → 缩略 11.5s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab1a00ab7a8062a7c6fb4c.webp`（480×300，75.1 KB）
- 导出：`66c44a85f35ff86b467afeb7__66ab1a00ab7a8062a7c6fb4c.json` · 2,703 B（2.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66ab1a00ab7a8062a7c6fb4c/scenario-66c44a85f35ff86b467afeb7__66ab1a00ab7a8062a7c6fb4c.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66ab1ad4ab7a806bd6c6fb4e`

![66c44a85f35ff86b467afeb7 66ab1ad4ab7a806bd6c6fb4e 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab1ad4ab7a806bd6c6fb4e.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66ab1ad4ab7a806bd6c6fb4e` · 场景：`66c44a85f35ff86b467afeb7__66ab1ad4ab7a806bd6c6fb4e` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`apollo_virtual_map`
- 规模：障碍物 1 · 红绿灯 0 · 事件 2 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m18.4s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab1ad4ab7a806bd6c6fb4e.webp`（480×300，81.8 KB）
- 导出：`66c44a85f35ff86b467afeb7__66ab1ad4ab7a806bd6c6fb4e.json` · 8,985 B（8.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66ab1ad4ab7a806bd6c6fb4e/scenario-66c44a85f35ff86b467afeb7__66ab1ad4ab7a806bd6c6fb4e.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66ab1b61ab7a80ced5c6fb50`

![66c44a85f35ff86b467afeb7 66ab1b61ab7a80ced5c6fb50 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab1b61ab7a80ced5c6fb50.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66ab1b61ab7a80ced5c6fb50` · 场景：`66c44a85f35ff86b467afeb7__66ab1b61ab7a80ced5c6fb50` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 45.3s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab1b61ab7a80ced5c6fb50.webp`（480×300，73.1 KB）
- 导出：`66c44a85f35ff86b467afeb7__66ab1b61ab7a80ced5c6fb50.json` · 2,703 B（2.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66ab1b61ab7a80ced5c6fb50/scenario-66c44a85f35ff86b467afeb7__66ab1b61ab7a80ced5c6fb50.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66ab23b6ab7a80e925c6fb5a`

![66c44a85f35ff86b467afeb7 66ab23b6ab7a80e925c6fb5a 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab23b6ab7a80e925c6fb5a.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66ab23b6ab7a80e925c6fb5a` · 场景：`66c44a85f35ff86b467afeb7__66ab23b6ab7a80e925c6fb5a` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 2
- 时长：原始 1m4.1s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab23b6ab7a80e925c6fb5a.webp`（480×300，79.9 KB）
- 导出：`66c44a85f35ff86b467afeb7__66ab23b6ab7a80e925c6fb5a.json` · 5,362 B（5.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66ab23b6ab7a80e925c6fb5a/scenario-66c44a85f35ff86b467afeb7__66ab23b6ab7a80e925c6fb5a.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66ab2944ab7a80202ac6fb64`

![66c44a85f35ff86b467afeb7 66ab2944ab7a80202ac6fb64 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab2944ab7a80202ac6fb64.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66ab2944ab7a80202ac6fb64` · 场景：`66c44a85f35ff86b467afeb7__66ab2944ab7a80202ac6fb64` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`ParkingLot_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 2 · 航点 2
- 时长：原始 1m26.0s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab2944ab7a80202ac6fb64.webp`（480×300，87.7 KB）
- 导出：`66c44a85f35ff86b467afeb7__66ab2944ab7a80202ac6fb64.json` · 7,560 B（7.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66ab2944ab7a80202ac6fb64/scenario-66c44a85f35ff86b467afeb7__66ab2944ab7a80202ac6fb64.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66ab2b18ab7a804b1dc6fb70`

![66c44a85f35ff86b467afeb7 66ab2b18ab7a804b1dc6fb70 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab2b18ab7a804b1dc6fb70.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66ab2b18ab7a804b1dc6fb70` · 场景：`66c44a85f35ff86b467afeb7__66ab2b18ab7a804b1dc6fb70` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 2
- 时长：原始 1m1.8s → 缩略 11.4s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab2b18ab7a804b1dc6fb70.webp`（480×300，82.9 KB）
- 导出：`66c44a85f35ff86b467afeb7__66ab2b18ab7a804b1dc6fb70.json` · 5,357 B（5.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66ab2b18ab7a804b1dc6fb70/scenario-66c44a85f35ff86b467afeb7__66ab2b18ab7a804b1dc6fb70.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66ab3768ab7a807413c6fb8c`

![66c44a85f35ff86b467afeb7 66ab3768ab7a807413c6fb8c 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab3768ab7a807413c6fb8c.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66ab3768ab7a807413c6fb8c` · 场景：`66c44a85f35ff86b467afeb7__66ab3768ab7a807413c6fb8c` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`ParkingLot_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 2
- 时长：原始 1m15.6s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab3768ab7a807413c6fb8c.webp`（480×300，81.5 KB）
- 导出：`66c44a85f35ff86b467afeb7__66ab3768ab7a807413c6fb8c.json` · 5,418 B（5.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66ab3768ab7a807413c6fb8c/scenario-66c44a85f35ff86b467afeb7__66ab3768ab7a807413c6fb8c.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66ab4c88ab7a80750dc6fbb0`

![66c44a85f35ff86b467afeb7 66ab4c88ab7a80750dc6fbb0 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab4c88ab7a80750dc6fbb0.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66ab4c88ab7a80750dc6fbb0` · 场景：`66c44a85f35ff86b467afeb7__66ab4c88ab7a80750dc6fbb0` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 42.2s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab4c88ab7a80750dc6fbb0.webp`（480×300，74.9 KB）
- 导出：`66c44a85f35ff86b467afeb7__66ab4c88ab7a80750dc6fbb0.json` · 2,709 B（2.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66ab4c88ab7a80750dc6fbb0/scenario-66c44a85f35ff86b467afeb7__66ab4c88ab7a80750dc6fbb0.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66ab4cb6ab7a804beac6fbb1`

![66c44a85f35ff86b467afeb7 66ab4cb6ab7a804beac6fbb1 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab4cb6ab7a804beac6fbb1.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66ab4cb6ab7a804beac6fbb1` · 场景：`66c44a85f35ff86b467afeb7__66ab4cb6ab7a804beac6fbb1` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 45.2s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66ab4cb6ab7a804beac6fbb1.webp`（480×300，72.1 KB）
- 导出：`66c44a85f35ff86b467afeb7__66ab4cb6ab7a804beac6fbb1.json` · 2,709 B（2.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66ab4cb6ab7a804beac6fbb1/scenario-66c44a85f35ff86b467afeb7__66ab4cb6ab7a804beac6fbb1.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66b038150e2266631f00a21b`

![66c44a85f35ff86b467afeb7 66b038150e2266631f00a21b 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b038150e2266631f00a21b.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66b038150e2266631f00a21b` · 场景：`66c44a85f35ff86b467afeb7__66b038150e2266631f00a21b` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`ParkingLot_V1.0`
- 规模：障碍物 2 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 2
- 时长：原始 1m30.3s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b038150e2266631f00a21b.webp`（480×300，76.5 KB）
- 导出：`66c44a85f35ff86b467afeb7__66b038150e2266631f00a21b.json` · 7,776 B（7.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66b038150e2266631f00a21b/scenario-66c44a85f35ff86b467afeb7__66b038150e2266631f00a21b.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221`

![66c44a85f35ff86b467afeb7 66b0414b0e2266274500a221 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221` · 场景：`66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`ParkingLot_V1.0`
- 规模：障碍物 3 · 红绿灯 0 · 事件 0 · 轨迹顶点 3 · 航点 2
- 时长：原始 1m54.7s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221.webp`（480×300，82.4 KB）
- 导出：`66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221.json` · 10,479 B（10.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221/scenario-66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66b342bb1ac4da65fa5db5fe`

![66c44a85f35ff86b467afeb7 66b342bb1ac4da65fa5db5fe 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b342bb1ac4da65fa5db5fe.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66b342bb1ac4da65fa5db5fe` · 场景：`66c44a85f35ff86b467afeb7__66b342bb1ac4da65fa5db5fe` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Straight_Road_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 2
- 时长：原始 1m13.4s → 缩略 11.5s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b342bb1ac4da65fa5db5fe.webp`（480×300，80.4 KB）
- 导出：`66c44a85f35ff86b467afeb7__66b342bb1ac4da65fa5db5fe.json` · 5,363 B（5.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66b342bb1ac4da65fa5db5fe/scenario-66c44a85f35ff86b467afeb7__66b342bb1ac4da65fa5db5fe.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66b343561ac4da46335db600`

![66c44a85f35ff86b467afeb7 66b343561ac4da46335db600 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b343561ac4da46335db600.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66b343561ac4da46335db600` · 场景：`66c44a85f35ff86b467afeb7__66b343561ac4da46335db600` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Straight_Road_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 2
- 时长：原始 1m14.1s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b343561ac4da46335db600.webp`（480×300，82.9 KB）
- 导出：`66c44a85f35ff86b467afeb7__66b343561ac4da46335db600.json` · 5,350 B（5.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66b343561ac4da46335db600/scenario-66c44a85f35ff86b467afeb7__66b343561ac4da46335db600.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66b346cc1ac4da6c165db60f`

![66c44a85f35ff86b467afeb7 66b346cc1ac4da6c165db60f 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b346cc1ac4da6c165db60f.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66b346cc1ac4da6c165db60f` · 场景：`66c44a85f35ff86b467afeb7__66b346cc1ac4da6c165db60f` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 1 · 航点 2
- 时长：原始 52.6s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b346cc1ac4da6c165db60f.webp`（480×300，70.9 KB）
- 导出：`66c44a85f35ff86b467afeb7__66b346cc1ac4da6c165db60f.json` · 4,982 B（4.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66b346cc1ac4da6c165db60f/scenario-66c44a85f35ff86b467afeb7__66b346cc1ac4da6c165db60f.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66b97a448f3b3b6f2fb08be8`

![66c44a85f35ff86b467afeb7 66b97a448f3b3b6f2fb08be8 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b97a448f3b3b6f2fb08be8.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66b97a448f3b3b6f2fb08be8` · 场景：`66c44a85f35ff86b467afeb7__66b97a448f3b3b6f2fb08be8` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 35.6s → 缩略 11.1s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b97a448f3b3b6f2fb08be8.webp`（480×300，70.7 KB）
- 导出：`66c44a85f35ff86b467afeb7__66b97a448f3b3b6f2fb08be8.json` · 2,733 B（2.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66b97a448f3b3b6f2fb08be8/scenario-66c44a85f35ff86b467afeb7__66b97a448f3b3b6f2fb08be8.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66b97b428f3b3b3e59b08bea`

![66c44a85f35ff86b467afeb7 66b97b428f3b3b3e59b08bea 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b97b428f3b3b3e59b08bea.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66b97b428f3b3b3e59b08bea` · 场景：`66c44a85f35ff86b467afeb7__66b97b428f3b3b3e59b08bea` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 39.9s → 缩略 11.4s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b97b428f3b3b3e59b08bea.webp`（480×300，73.7 KB）
- 导出：`66c44a85f35ff86b467afeb7__66b97b428f3b3b3e59b08bea.json` · 2,733 B（2.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66b97b428f3b3b3e59b08bea/scenario-66c44a85f35ff86b467afeb7__66b97b428f3b3b3e59b08bea.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66b983df8f3b3b1d91b08bfe`

![66c44a85f35ff86b467afeb7 66b983df8f3b3b1d91b08bfe 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b983df8f3b3b1d91b08bfe.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66b983df8f3b3b1d91b08bfe` · 场景：`66c44a85f35ff86b467afeb7__66b983df8f3b3b1d91b08bfe` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 3 · 红绿灯 0 · 事件 0 · 轨迹顶点 21 · 航点 2
- 时长：原始 2m12.5s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b983df8f3b3b1d91b08bfe.webp`（480×300，126.0 KB）
- 导出：`66c44a85f35ff86b467afeb7__66b983df8f3b3b1d91b08bfe.json` · 17,069 B（16.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66b983df8f3b3b1d91b08bfe/scenario-66c44a85f35ff86b467afeb7__66b983df8f3b3b1d91b08bfe.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66b9a8968f3b3be1edb08c0c`

![66c44a85f35ff86b467afeb7 66b9a8968f3b3be1edb08c0c 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b9a8968f3b3be1edb08c0c.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66b9a8968f3b3be1edb08c0c` · 场景：`66c44a85f35ff86b467afeb7__66b9a8968f3b3be1edb08c0c` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 2 · 红绿灯 0 · 事件 2 · 轨迹顶点 7 · 航点 2
- 时长：原始 2m17.6s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b9a8968f3b3be1edb08c0c.webp`（480×300，110.4 KB）
- 导出：`66c44a85f35ff86b467afeb7__66b9a8968f3b3be1edb08c0c.json` · 14,981 B（14.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66b9a8968f3b3be1edb08c0c/scenario-66c44a85f35ff86b467afeb7__66b9a8968f3b3be1edb08c0c.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66b9c5238451887dabe8017d`

![66c44a85f35ff86b467afeb7 66b9c5238451887dabe8017d 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b9c5238451887dabe8017d.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66b9c5238451887dabe8017d` · 场景：`66c44a85f35ff86b467afeb7__66b9c5238451887dabe8017d` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Straight_Road_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 3
- 时长：原始 1m16.7s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b9c5238451887dabe8017d.webp`（480×300，89.8 KB）
- 导出：`66c44a85f35ff86b467afeb7__66b9c5238451887dabe8017d.json` · 5,527 B（5.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66b9c5238451887dabe8017d/scenario-66c44a85f35ff86b467afeb7__66b9c5238451887dabe8017d.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66b9c5c08451889f47e8017f`

![66c44a85f35ff86b467afeb7 66b9c5c08451889f47e8017f 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b9c5c08451889f47e8017f.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66b9c5c08451889f47e8017f` · 场景：`66c44a85f35ff86b467afeb7__66b9c5c08451889f47e8017f` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Curve_Road_V1.0`
- 规模：障碍物 8 · 红绿灯 0 · 事件 2 · 轨迹顶点 11 · 航点 2
- 时长：原始 3m50.8s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b9c5c08451889f47e8017f.webp`（480×300，109.0 KB）
- 导出：`66c44a85f35ff86b467afeb7__66b9c5c08451889f47e8017f.json` · 28,914 B（28.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66b9c5c08451889f47e8017f/scenario-66c44a85f35ff86b467afeb7__66b9c5c08451889f47e8017f.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66b9c71b845188d9c9e8019c`

![66c44a85f35ff86b467afeb7 66b9c71b845188d9c9e8019c 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b9c71b845188d9c9e8019c.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66b9c71b845188d9c9e8019c` · 场景：`66c44a85f35ff86b467afeb7__66b9c71b845188d9c9e8019c` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Curve_Road_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 4 · 航点 6
- 时长：原始 1m30.4s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66b9c71b845188d9c9e8019c.webp`（480×300，107.6 KB）
- 导出：`66c44a85f35ff86b467afeb7__66b9c71b845188d9c9e8019c.json` · 8,597 B（8.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66b9c71b845188d9c9e8019c/scenario-66c44a85f35ff86b467afeb7__66b9c71b845188d9c9e8019c.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66bacd69845188bf2ae8020b`

![66c44a85f35ff86b467afeb7 66bacd69845188bf2ae8020b 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66bacd69845188bf2ae8020b.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66bacd69845188bf2ae8020b` · 场景：`66c44a85f35ff86b467afeb7__66bacd69845188bf2ae8020b` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Junction_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 2 · 轨迹顶点 15 · 航点 2
- 时长：原始 2m25.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66bacd69845188bf2ae8020b.webp`（480×300，111.7 KB）
- 导出：`66c44a85f35ff86b467afeb7__66bacd69845188bf2ae8020b.json` · 14,913 B（14.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66bacd69845188bf2ae8020b/scenario-66c44a85f35ff86b467afeb7__66bacd69845188bf2ae8020b.webm`（不入 git）

#### `scenario-66c44a85f35ff86b467afeb7__66bacecc8451880b56e80212`

![66c44a85f35ff86b467afeb7 66bacecc8451880b56e80212 操作录屏](/retrace-media/scenario-66c44a85f35ff86b467afeb7__66bacecc8451880b56e80212.webp)

- 操作：`scenario-66c44a85f35ff86b467afeb7__66bacecc8451880b56e80212` · 场景：`66c44a85f35ff86b467afeb7__66bacecc8451880b56e80212` · 场景集：`66c44a85f35ff86b467afeb7` · 格式：`openscenario` · 状态：completed
- 引用地图：`Straight_Road_V1.0`
- 规模：障碍物 1 · 红绿灯 0 · 事件 2 · 轨迹顶点 6 · 航点 2
- 时长：原始 1m45.6s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-66c44a85f35ff86b467afeb7__66bacecc8451880b56e80212.webp`（480×300，102.5 KB）
- 导出：`66c44a85f35ff86b467afeb7__66bacecc8451880b56e80212.json` · 11,600 B（11.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-66c44a85f35ff86b467afeb7__66bacecc8451880b56e80212/scenario-66c44a85f35ff86b467afeb7__66bacecc8451880b56e80212.webm`（不入 git）

### 场景集 `67f33e951abf4bbcf2d417f0`（16）

#### `scenario-67f33e951abf4bbcf2d417f0__67d938f854cb7763ce6083c2`

![67f33e951abf4bbcf2d417f0 67d938f854cb7763ce6083c2 操作录屏](/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67d938f854cb7763ce6083c2.webp)

- 操作：`scenario-67f33e951abf4bbcf2d417f0__67d938f854cb7763ce6083c2` · 场景：`67f33e951abf4bbcf2d417f0__67d938f854cb7763ce6083c2` · 场景集：`67f33e951abf4bbcf2d417f0` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 0 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 35.1s → 缩略 11.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67d938f854cb7763ce6083c2.webp`（480×300，73.9 KB）
- 导出：`67f33e951abf4bbcf2d417f0__67d938f854cb7763ce6083c2.json` · 1,984 B（1.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-67f33e951abf4bbcf2d417f0__67d938f854cb7763ce6083c2/scenario-67f33e951abf4bbcf2d417f0__67d938f854cb7763ce6083c2.webm`（不入 git）

#### `scenario-67f33e951abf4bbcf2d417f0__67d9397854cb7770116083c3`

![67f33e951abf4bbcf2d417f0 67d9397854cb7770116083c3 操作录屏](/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67d9397854cb7770116083c3.webp)

- 操作：`scenario-67f33e951abf4bbcf2d417f0__67d9397854cb7770116083c3` · 场景：`67f33e951abf4bbcf2d417f0__67d9397854cb7770116083c3` · 场景集：`67f33e951abf4bbcf2d417f0` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 39.6s → 缩略 11.3s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67d9397854cb7770116083c3.webp`（480×300，74.2 KB）
- 导出：`67f33e951abf4bbcf2d417f0__67d9397854cb7770116083c3.json` · 2,511 B（2.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-67f33e951abf4bbcf2d417f0__67d9397854cb7770116083c3/scenario-67f33e951abf4bbcf2d417f0__67d9397854cb7770116083c3.webm`（不入 git）

#### `scenario-67f33e951abf4bbcf2d417f0__67d939d154cb7754386083c4`

![67f33e951abf4bbcf2d417f0 67d939d154cb7754386083c4 操作录屏](/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67d939d154cb7754386083c4.webp)

- 操作：`scenario-67f33e951abf4bbcf2d417f0__67d939d154cb7754386083c4` · 场景：`67f33e951abf4bbcf2d417f0__67d939d154cb7754386083c4` · 场景集：`67f33e951abf4bbcf2d417f0` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 43.2s → 缩略 11.3s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67d939d154cb7754386083c4.webp`（480×300，77.6 KB）
- 导出：`67f33e951abf4bbcf2d417f0__67d939d154cb7754386083c4.json` · 2,420 B（2.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-67f33e951abf4bbcf2d417f0__67d939d154cb7754386083c4/scenario-67f33e951abf4bbcf2d417f0__67d939d154cb7754386083c4.webm`（不入 git）

#### `scenario-67f33e951abf4bbcf2d417f0__67d93a3862b4726a078e9848`

![67f33e951abf4bbcf2d417f0 67d93a3862b4726a078e9848 操作录屏](/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67d93a3862b4726a078e9848.webp)

- 操作：`scenario-67f33e951abf4bbcf2d417f0__67d93a3862b4726a078e9848` · 场景：`67f33e951abf4bbcf2d417f0__67d93a3862b4726a078e9848` · 场景集：`67f33e951abf4bbcf2d417f0` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 1 · 红绿灯 1 · 事件 0 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m13.6s → 缩略 11.5s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67d93a3862b4726a078e9848.webp`（480×300，74.6 KB）
- 导出：`67f33e951abf4bbcf2d417f0__67d93a3862b4726a078e9848.json` · 5,253 B（5.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-67f33e951abf4bbcf2d417f0__67d93a3862b4726a078e9848/scenario-67f33e951abf4bbcf2d417f0__67d93a3862b4726a078e9848.webm`（不入 git）

#### `scenario-67f33e951abf4bbcf2d417f0__67d954bd061ec922b3f7e57b`

![67f33e951abf4bbcf2d417f0 67d954bd061ec922b3f7e57b 操作录屏](/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67d954bd061ec922b3f7e57b.webp)

- 操作：`scenario-67f33e951abf4bbcf2d417f0__67d954bd061ec922b3f7e57b` · 场景：`67f33e951abf4bbcf2d417f0__67d954bd061ec922b3f7e57b` · 场景集：`67f33e951abf4bbcf2d417f0` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 8 · 红绿灯 0 · 事件 0 · 轨迹顶点 8 · 航点 2
- 时长：原始 3m43.3s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67d954bd061ec922b3f7e57b.webp`（480×300，85.3 KB）
- 导出：`67f33e951abf4bbcf2d417f0__67d954bd061ec922b3f7e57b.json` · 23,539 B（23.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-67f33e951abf4bbcf2d417f0__67d954bd061ec922b3f7e57b/scenario-67f33e951abf4bbcf2d417f0__67d954bd061ec922b3f7e57b.webm`（不入 git）

#### `scenario-67f33e951abf4bbcf2d417f0__67e26ede62b47208f68e984c`

![67f33e951abf4bbcf2d417f0 67e26ede62b47208f68e984c 操作录屏](/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67e26ede62b47208f68e984c.webp)

- 操作：`scenario-67f33e951abf4bbcf2d417f0__67e26ede62b47208f68e984c` · 场景：`67f33e951abf4bbcf2d417f0__67e26ede62b47208f68e984c` · 场景集：`67f33e951abf4bbcf2d417f0` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 1 · 红绿灯 0 · 事件 1 · 轨迹顶点 2 · 航点 2
- 时长：原始 1m25.2s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67e26ede62b47208f68e984c.webp`（480×300，86.3 KB）
- 导出：`67f33e951abf4bbcf2d417f0__67e26ede62b47208f68e984c.json` · 8,168 B（8.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-67f33e951abf4bbcf2d417f0__67e26ede62b47208f68e984c/scenario-67f33e951abf4bbcf2d417f0__67e26ede62b47208f68e984c.webm`（不入 git）

#### `scenario-67f33e951abf4bbcf2d417f0__67e3e89262b472fc8b8e9851`

![67f33e951abf4bbcf2d417f0 67e3e89262b472fc8b8e9851 操作录屏](/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67e3e89262b472fc8b8e9851.webp)

- 操作：`scenario-67f33e951abf4bbcf2d417f0__67e3e89262b472fc8b8e9851` · 场景：`67f33e951abf4bbcf2d417f0__67e3e89262b472fc8b8e9851` · 场景集：`67f33e951abf4bbcf2d417f0` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 1 · 红绿灯 0 · 事件 3 · 轨迹顶点 2 · 航点 2
- 时长：原始 2m6.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67e3e89262b472fc8b8e9851.webp`（480×300，98.1 KB）
- 导出：`67f33e951abf4bbcf2d417f0__67e3e89262b472fc8b8e9851.json` · 13,897 B（13.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-67f33e951abf4bbcf2d417f0__67e3e89262b472fc8b8e9851/scenario-67f33e951abf4bbcf2d417f0__67e3e89262b472fc8b8e9851.webm`（不入 git）

#### `scenario-67f33e951abf4bbcf2d417f0__67e4bc95cf6d730104b25ec1`

![67f33e951abf4bbcf2d417f0 67e4bc95cf6d730104b25ec1 操作录屏](/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67e4bc95cf6d730104b25ec1.webp)

- 操作：`scenario-67f33e951abf4bbcf2d417f0__67e4bc95cf6d730104b25ec1` · 场景：`67f33e951abf4bbcf2d417f0__67e4bc95cf6d730104b25ec1` · 场景集：`67f33e951abf4bbcf2d417f0` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 1 · 红绿灯 1 · 事件 1 · 轨迹顶点 2 · 航点 2
- 时长：原始 1m33.2s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67e4bc95cf6d730104b25ec1.webp`（480×300，88.3 KB）
- 导出：`67f33e951abf4bbcf2d417f0__67e4bc95cf6d730104b25ec1.json` · 8,459 B（8.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-67f33e951abf4bbcf2d417f0__67e4bc95cf6d730104b25ec1/scenario-67f33e951abf4bbcf2d417f0__67e4bc95cf6d730104b25ec1.webm`（不入 git）

#### `scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb0`

![67f33e951abf4bbcf2d417f0 67eb977e19cedf00250bbcb0 操作录屏](/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb0.webp)

- 操作：`scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb0` · 场景：`67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb0` · 场景集：`67f33e951abf4bbcf2d417f0` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 6 · 红绿灯 0 · 事件 0 · 轨迹顶点 6 · 航点 2
- 时长：原始 2m41.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb0.webp`（480×300，81.5 KB）
- 导出：`67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb0.json` · 18,264 B（17.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb0/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb0.webm`（不入 git）

#### `scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb1`

![67f33e951abf4bbcf2d417f0 67eb977e19cedf00250bbcb1 操作录屏](/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb1.webp)

- 操作：`scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb1` · 场景：`67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb1` · 场景集：`67f33e951abf4bbcf2d417f0` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 10 · 红绿灯 0 · 事件 0 · 轨迹顶点 10 · 航点 2
- 时长：原始 3m51.2s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb1.webp`（480×300，92.3 KB）
- 导出：`67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb1.json` · 29,091 B（28.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb1/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb1.webm`（不入 git）

#### `scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb2`

![67f33e951abf4bbcf2d417f0 67eb977e19cedf00250bbcb2 操作录屏](/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb2.webp)

- 操作：`scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb2` · 场景：`67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb2` · 场景集：`67f33e951abf4bbcf2d417f0` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 6 · 红绿灯 0 · 事件 0 · 轨迹顶点 6 · 航点 2
- 时长：原始 2m46.2s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb2.webp`（480×300，84.9 KB）
- 导出：`67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb2.json` · 18,238 B（17.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb2/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb2.webm`（不入 git）

#### `scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb3`

![67f33e951abf4bbcf2d417f0 67eb977e19cedf00250bbcb3 操作录屏](/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb3.webp)

- 操作：`scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb3` · 场景：`67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb3` · 场景集：`67f33e951abf4bbcf2d417f0` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 6 · 红绿灯 0 · 事件 0 · 轨迹顶点 6 · 航点 2
- 时长：原始 2m45.9s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb3.webp`（480×300，81.5 KB）
- 导出：`67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb3.json` · 18,236 B（17.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb3/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb3.webm`（不入 git）

#### `scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb4`

![67f33e951abf4bbcf2d417f0 67eb977e19cedf00250bbcb4 操作录屏](/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb4.webp)

- 操作：`scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb4` · 场景：`67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb4` · 场景集：`67f33e951abf4bbcf2d417f0` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 16 · 红绿灯 0 · 事件 0 · 轨迹顶点 16 · 航点 2
- 时长：原始 6m12.8s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb4.webp`（480×300，97.7 KB）
- 导出：`67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb4.json` · 43,837 B（42.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb4/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb4.webm`（不入 git）

#### `scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb5`

![67f33e951abf4bbcf2d417f0 67eb977e19cedf00250bbcb5 操作录屏](/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb5.webp)

- 操作：`scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb5` · 场景：`67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb5` · 场景集：`67f33e951abf4bbcf2d417f0` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 14 · 红绿灯 0 · 事件 0 · 轨迹顶点 14 · 航点 2
- 时长：原始 5m33.2s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb5.webp`（480×300，93.0 KB）
- 导出：`67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb5.json` · 39,150 B（38.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb5/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb5.webm`（不入 git）

#### `scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb6`

![67f33e951abf4bbcf2d417f0 67eb977e19cedf00250bbcb6 操作录屏](/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb6.webp)

- 操作：`scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb6` · 场景：`67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb6` · 场景集：`67f33e951abf4bbcf2d417f0` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 17 · 红绿灯 0 · 事件 0 · 轨迹顶点 17 · 航点 2
- 时长：原始 6m37.1s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb6.webp`（480×300，98.0 KB）
- 导出：`67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb6.json` · 47,121 B（46.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb6/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb6.webm`（不入 git）

#### `scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb7`

![67f33e951abf4bbcf2d417f0 67eb977e19cedf00250bbcb7 操作录屏](/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb7.webp)

- 操作：`scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb7` · 场景：`67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb7` · 场景集：`67f33e951abf4bbcf2d417f0` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 15 · 红绿灯 0 · 事件 0 · 轨迹顶点 15 · 航点 2
- 时长：原始 4m56.3s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb7.webp`（480×300，95.8 KB）
- 导出：`67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb7.json` · 41,792 B（40.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb7/scenario-67f33e951abf4bbcf2d417f0__67eb977e19cedf00250bbcb7.webm`（不入 git）

### 场景集 `6863ade7adf221787d78130f`（15）

#### `scenario-6863ade7adf221787d78130f__67d9397854cb7770116083c3`

![6863ade7adf221787d78130f 67d9397854cb7770116083c3 操作录屏](/retrace-media/scenario-6863ade7adf221787d78130f__67d9397854cb7770116083c3.webp)

- 操作：`scenario-6863ade7adf221787d78130f__67d9397854cb7770116083c3` · 场景：`6863ade7adf221787d78130f__67d9397854cb7770116083c3` · 场景集：`6863ade7adf221787d78130f` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 41.8s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6863ade7adf221787d78130f__67d9397854cb7770116083c3.webp`（480×300，75.7 KB）
- 导出：`6863ade7adf221787d78130f__67d9397854cb7770116083c3.json` · 2,511 B（2.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6863ade7adf221787d78130f__67d9397854cb7770116083c3/scenario-6863ade7adf221787d78130f__67d9397854cb7770116083c3.webm`（不入 git）

#### `scenario-6863ade7adf221787d78130f__67d939d154cb7754386083c4`

![6863ade7adf221787d78130f 67d939d154cb7754386083c4 操作录屏](/retrace-media/scenario-6863ade7adf221787d78130f__67d939d154cb7754386083c4.webp)

- 操作：`scenario-6863ade7adf221787d78130f__67d939d154cb7754386083c4` · 场景：`6863ade7adf221787d78130f__67d939d154cb7754386083c4` · 场景集：`6863ade7adf221787d78130f` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 39.8s → 缩略 11.4s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6863ade7adf221787d78130f__67d939d154cb7754386083c4.webp`（480×300，73.9 KB）
- 导出：`6863ade7adf221787d78130f__67d939d154cb7754386083c4.json` · 2,420 B（2.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6863ade7adf221787d78130f__67d939d154cb7754386083c4/scenario-6863ade7adf221787d78130f__67d939d154cb7754386083c4.webm`（不入 git）

#### `scenario-6863ade7adf221787d78130f__67d93a3862b4726a078e9848`

![6863ade7adf221787d78130f 67d93a3862b4726a078e9848 操作录屏](/retrace-media/scenario-6863ade7adf221787d78130f__67d93a3862b4726a078e9848.webp)

- 操作：`scenario-6863ade7adf221787d78130f__67d93a3862b4726a078e9848` · 场景：`6863ade7adf221787d78130f__67d93a3862b4726a078e9848` · 场景集：`6863ade7adf221787d78130f` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 1 · 红绿灯 1 · 事件 0 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m15.5s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6863ade7adf221787d78130f__67d93a3862b4726a078e9848.webp`（480×300，78.3 KB）
- 导出：`6863ade7adf221787d78130f__67d93a3862b4726a078e9848.json` · 5,253 B（5.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6863ade7adf221787d78130f__67d93a3862b4726a078e9848/scenario-6863ade7adf221787d78130f__67d93a3862b4726a078e9848.webm`（不入 git）

#### `scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb0`

![6863ade7adf221787d78130f 67eb977e19cedf00250bbcb0 操作录屏](/retrace-media/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb0.webp)

- 操作：`scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb0` · 场景：`6863ade7adf221787d78130f__67eb977e19cedf00250bbcb0` · 场景集：`6863ade7adf221787d78130f` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 6 · 红绿灯 0 · 事件 0 · 轨迹顶点 6 · 航点 2
- 时长：原始 2m47.9s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb0.webp`（480×300，85.2 KB）
- 导出：`6863ade7adf221787d78130f__67eb977e19cedf00250bbcb0.json` · 18,264 B（17.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb0/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb0.webm`（不入 git）

#### `scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb1`

![6863ade7adf221787d78130f 67eb977e19cedf00250bbcb1 操作录屏](/retrace-media/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb1.webp)

- 操作：`scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb1` · 场景：`6863ade7adf221787d78130f__67eb977e19cedf00250bbcb1` · 场景集：`6863ade7adf221787d78130f` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 10 · 红绿灯 0 · 事件 0 · 轨迹顶点 10 · 航点 2
- 时长：原始 4m27.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb1.webp`（480×300，90.1 KB）
- 导出：`6863ade7adf221787d78130f__67eb977e19cedf00250bbcb1.json` · 29,091 B（28.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb1/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb1.webm`（不入 git）

#### `scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb2`

![6863ade7adf221787d78130f 67eb977e19cedf00250bbcb2 操作录屏](/retrace-media/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb2.webp)

- 操作：`scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb2` · 场景：`6863ade7adf221787d78130f__67eb977e19cedf00250bbcb2` · 场景集：`6863ade7adf221787d78130f` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 6 · 红绿灯 0 · 事件 0 · 轨迹顶点 6 · 航点 2
- 时长：原始 3m3.9s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb2.webp`（480×300，84.5 KB）
- 导出：`6863ade7adf221787d78130f__67eb977e19cedf00250bbcb2.json` · 18,238 B（17.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb2/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb2.webm`（不入 git）

#### `scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb3`

![6863ade7adf221787d78130f 67eb977e19cedf00250bbcb3 操作录屏](/retrace-media/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb3.webp)

- 操作：`scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb3` · 场景：`6863ade7adf221787d78130f__67eb977e19cedf00250bbcb3` · 场景集：`6863ade7adf221787d78130f` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 6 · 红绿灯 0 · 事件 0 · 轨迹顶点 6 · 航点 2
- 时长：原始 2m40.3s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb3.webp`（480×300，79.8 KB）
- 导出：`6863ade7adf221787d78130f__67eb977e19cedf00250bbcb3.json` · 18,236 B（17.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb3/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb3.webm`（不入 git）

#### `scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb4`

![6863ade7adf221787d78130f 67eb977e19cedf00250bbcb4 操作录屏](/retrace-media/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb4.webp)

- 操作：`scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb4` · 场景：`6863ade7adf221787d78130f__67eb977e19cedf00250bbcb4` · 场景集：`6863ade7adf221787d78130f` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 16 · 红绿灯 0 · 事件 0 · 轨迹顶点 16 · 航点 2
- 时长：原始 5m36.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb4.webp`（480×300，97.5 KB）
- 导出：`6863ade7adf221787d78130f__67eb977e19cedf00250bbcb4.json` · 43,837 B（42.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb4/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb4.webm`（不入 git）

#### `scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb5`

![6863ade7adf221787d78130f 67eb977e19cedf00250bbcb5 操作录屏](/retrace-media/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb5.webp)

- 操作：`scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb5` · 场景：`6863ade7adf221787d78130f__67eb977e19cedf00250bbcb5` · 场景集：`6863ade7adf221787d78130f` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 14 · 红绿灯 0 · 事件 0 · 轨迹顶点 14 · 航点 2
- 时长：原始 5m11.8s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb5.webp`（480×300，98.8 KB）
- 导出：`6863ade7adf221787d78130f__67eb977e19cedf00250bbcb5.json` · 39,150 B（38.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb5/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb5.webm`（不入 git）

#### `scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb6`

![6863ade7adf221787d78130f 67eb977e19cedf00250bbcb6 操作录屏](/retrace-media/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb6.webp)

- 操作：`scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb6` · 场景：`6863ade7adf221787d78130f__67eb977e19cedf00250bbcb6` · 场景集：`6863ade7adf221787d78130f` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 17 · 红绿灯 0 · 事件 0 · 轨迹顶点 17 · 航点 2
- 时长：原始 6m9.8s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb6.webp`（480×300，98.7 KB）
- 导出：`6863ade7adf221787d78130f__67eb977e19cedf00250bbcb6.json` · 47,121 B（46.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb6/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb6.webm`（不入 git）

#### `scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb7`

![6863ade7adf221787d78130f 67eb977e19cedf00250bbcb7 操作录屏](/retrace-media/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb7.webp)

- 操作：`scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb7` · 场景：`6863ade7adf221787d78130f__67eb977e19cedf00250bbcb7` · 场景集：`6863ade7adf221787d78130f` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 15 · 红绿灯 0 · 事件 0 · 轨迹顶点 15 · 航点 2
- 时长：原始 5m2.6s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb7.webp`（480×300，98.8 KB）
- 导出：`6863ade7adf221787d78130f__67eb977e19cedf00250bbcb7.json` · 41,792 B（40.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb7/scenario-6863ade7adf221787d78130f__67eb977e19cedf00250bbcb7.webm`（不入 git）

#### `scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c58`

![6863ade7adf221787d78130f 685e64353e25c0006aff1c58 操作录屏](/retrace-media/scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c58.webp)

- 操作：`scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c58` · 场景：`6863ade7adf221787d78130f__685e64353e25c0006aff1c58` · 场景集：`6863ade7adf221787d78130f` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 8 · 红绿灯 0 · 事件 0 · 轨迹顶点 8 · 航点 2
- 时长：原始 3m19.6s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c58.webp`（480×300，87.9 KB）
- 导出：`6863ade7adf221787d78130f__685e64353e25c0006aff1c58.json` · 23,616 B（23.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c58/scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c58.webm`（不入 git）

#### `scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c59`

![6863ade7adf221787d78130f 685e64353e25c0006aff1c59 操作录屏](/retrace-media/scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c59.webp)

- 操作：`scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c59` · 场景：`6863ade7adf221787d78130f__685e64353e25c0006aff1c59` · 场景集：`6863ade7adf221787d78130f` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 10 · 红绿灯 0 · 事件 0 · 轨迹顶点 10 · 航点 2
- 时长：原始 3m50.9s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c59.webp`（480×300，91.3 KB）
- 导出：`6863ade7adf221787d78130f__685e64353e25c0006aff1c59.json` · 29,007 B（28.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c59/scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c59.webm`（不入 git）

#### `scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c5a`

![6863ade7adf221787d78130f 685e64353e25c0006aff1c5a 操作录屏](/retrace-media/scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c5a.webp)

- 操作：`scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c5a` · 场景：`6863ade7adf221787d78130f__685e64353e25c0006aff1c5a` · 场景集：`6863ade7adf221787d78130f` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 10 · 红绿灯 0 · 事件 0 · 轨迹顶点 10 · 航点 2
- 时长：原始 4m12.6s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c5a.webp`（480×300，89.6 KB）
- 导出：`6863ade7adf221787d78130f__685e64353e25c0006aff1c5a.json` · 28,649 B（28.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c5a/scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c5a.webm`（不入 git）

#### `scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c5b`

![6863ade7adf221787d78130f 685e64353e25c0006aff1c5b 操作录屏](/retrace-media/scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c5b.webp)

- 操作：`scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c5b` · 场景：`6863ade7adf221787d78130f__685e64353e25c0006aff1c5b` · 场景集：`6863ade7adf221787d78130f` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 7 · 红绿灯 0 · 事件 0 · 轨迹顶点 7 · 航点 2
- 时长：原始 3m6.2s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c5b.webp`（480×300，84.3 KB）
- 导出：`6863ade7adf221787d78130f__685e64353e25c0006aff1c5b.json` · 20,757 B（20.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c5b/scenario-6863ade7adf221787d78130f__685e64353e25c0006aff1c5b.webm`（不入 git）

### 场景集 `6880c29dacb66478b25609c4`（9）

#### `scenario-6880c29dacb66478b25609c4__687f5007426fdb27e445b857`

![6880c29dacb66478b25609c4 687f5007426fdb27e445b857 操作录屏](/retrace-media/scenario-6880c29dacb66478b25609c4__687f5007426fdb27e445b857.webp)

- 操作：`scenario-6880c29dacb66478b25609c4__687f5007426fdb27e445b857` · 场景：`6880c29dacb66478b25609c4__687f5007426fdb27e445b857` · 场景集：`6880c29dacb66478b25609c4` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 19 · 红绿灯 0 · 事件 0 · 轨迹顶点 19 · 航点 2
- 时长：原始 7m16.8s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6880c29dacb66478b25609c4__687f5007426fdb27e445b857.webp`（480×300，110.6 KB）
- 导出：`6880c29dacb66478b25609c4__687f5007426fdb27e445b857.json` · 53,015 B（51.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6880c29dacb66478b25609c4__687f5007426fdb27e445b857/scenario-6880c29dacb66478b25609c4__687f5007426fdb27e445b857.webm`（不入 git）

#### `scenario-6880c29dacb66478b25609c4__68807f68acb664b1d65609c2`

![6880c29dacb66478b25609c4 68807f68acb664b1d65609c2 操作录屏](/retrace-media/scenario-6880c29dacb66478b25609c4__68807f68acb664b1d65609c2.webp)

- 操作：`scenario-6880c29dacb66478b25609c4__68807f68acb664b1d65609c2` · 场景：`6880c29dacb66478b25609c4__68807f68acb664b1d65609c2` · 场景集：`6880c29dacb66478b25609c4` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 16 · 红绿灯 1 · 事件 1 · 轨迹顶点 23 · 航点 2
- 时长：原始 7m32.2s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6880c29dacb66478b25609c4__68807f68acb664b1d65609c2.webp`（480×300，101.4 KB）
- 导出：`6880c29dacb66478b25609c4__68807f68acb664b1d65609c2.json` · 51,507 B（50.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6880c29dacb66478b25609c4__68807f68acb664b1d65609c2/scenario-6880c29dacb66478b25609c4__68807f68acb664b1d65609c2.webm`（不入 git）

#### `scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff892e`

![6880c29dacb66478b25609c4 6880ae2cc034210021ff892e 操作录屏](/retrace-media/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff892e.webp)

- 操作：`scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff892e` · 场景：`6880c29dacb66478b25609c4__6880ae2cc034210021ff892e` · 场景集：`6880c29dacb66478b25609c4` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 24 · 红绿灯 0 · 事件 0 · 轨迹顶点 24 · 航点 2
- 时长：原始 6m45.1s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff892e.webp`（480×300，104.4 KB）
- 导出：`6880c29dacb66478b25609c4__6880ae2cc034210021ff892e.json` · 65,305 B（63.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff892e/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff892e.webm`（不入 git）

#### `scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff892f`

![6880c29dacb66478b25609c4 6880ae2cc034210021ff892f 操作录屏](/retrace-media/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff892f.webp)

- 操作：`scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff892f` · 场景：`6880c29dacb66478b25609c4__6880ae2cc034210021ff892f` · 场景集：`6880c29dacb66478b25609c4` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 24 · 红绿灯 0 · 事件 0 · 轨迹顶点 24 · 航点 2
- 时长：原始 7m0.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff892f.webp`（480×300，102.2 KB）
- 导出：`6880c29dacb66478b25609c4__6880ae2cc034210021ff892f.json` · 65,281 B（63.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff892f/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff892f.webm`（不入 git）

#### `scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8930`

![6880c29dacb66478b25609c4 6880ae2cc034210021ff8930 操作录屏](/retrace-media/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8930.webp)

- 操作：`scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8930` · 场景：`6880c29dacb66478b25609c4__6880ae2cc034210021ff8930` · 场景集：`6880c29dacb66478b25609c4` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 24 · 红绿灯 0 · 事件 0 · 轨迹顶点 24 · 航点 2
- 时长：原始 7m51.3s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8930.webp`（480×300，107.7 KB）
- 导出：`6880c29dacb66478b25609c4__6880ae2cc034210021ff8930.json` · 65,751 B（64.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8930/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8930.webm`（不入 git）

#### `scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8931`

![6880c29dacb66478b25609c4 6880ae2cc034210021ff8931 操作录屏](/retrace-media/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8931.webp)

- 操作：`scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8931` · 场景：`6880c29dacb66478b25609c4__6880ae2cc034210021ff8931` · 场景集：`6880c29dacb66478b25609c4` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 36 · 红绿灯 0 · 事件 0 · 轨迹顶点 36 · 航点 2
- 时长：原始 12m24.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8931.webp`（480×300，106.2 KB）
- 导出：`6880c29dacb66478b25609c4__6880ae2cc034210021ff8931.json` · 96,716 B（94.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8931/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8931.webm`（不入 git）

#### `scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8932`

![6880c29dacb66478b25609c4 6880ae2cc034210021ff8932 操作录屏](/retrace-media/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8932.webp)

- 操作：`scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8932` · 场景：`6880c29dacb66478b25609c4__6880ae2cc034210021ff8932` · 场景集：`6880c29dacb66478b25609c4` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 36 · 红绿灯 0 · 事件 0 · 轨迹顶点 36 · 航点 2
- 时长：原始 11m34.3s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8932.webp`（480×300，107.9 KB）
- 导出：`6880c29dacb66478b25609c4__6880ae2cc034210021ff8932.json` · 96,655 B（94.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8932/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8932.webm`（不入 git）

#### `scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8934`

![6880c29dacb66478b25609c4 6880ae2cc034210021ff8934 操作录屏](/retrace-media/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8934.webp)

- 操作：`scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8934` · 场景：`6880c29dacb66478b25609c4__6880ae2cc034210021ff8934` · 场景集：`6880c29dacb66478b25609c4` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 6 · 红绿灯 0 · 事件 0 · 轨迹顶点 6 · 航点 2
- 时长：原始 2m9.2s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8934.webp`（480×300，85.5 KB）
- 导出：`6880c29dacb66478b25609c4__6880ae2cc034210021ff8934.json` · 18,382 B（18.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8934/scenario-6880c29dacb66478b25609c4__6880ae2cc034210021ff8934.webm`（不入 git）

#### `scenario-6880c29dacb66478b25609c4__688f5dfedce6562bf223a577`

![6880c29dacb66478b25609c4 688f5dfedce6562bf223a577 操作录屏](/retrace-media/scenario-6880c29dacb66478b25609c4__688f5dfedce6562bf223a577.webp)

- 操作：`scenario-6880c29dacb66478b25609c4__688f5dfedce6562bf223a577` · 场景：`6880c29dacb66478b25609c4__688f5dfedce6562bf223a577` · 场景集：`6880c29dacb66478b25609c4` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 2 · 红绿灯 3 · 事件 0 · 轨迹顶点 2 · 航点 2
- 时长：原始 1m36.2s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6880c29dacb66478b25609c4__688f5dfedce6562bf223a577.webp`（480×300，86.1 KB）
- 导出：`6880c29dacb66478b25609c4__688f5dfedce6562bf223a577.json` · 8,691 B（8.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6880c29dacb66478b25609c4__688f5dfedce6562bf223a577/scenario-6880c29dacb66478b25609c4__688f5dfedce6562bf223a577.webm`（不入 git）

### 场景集 `6899bd325f65e6046e51d837`（5）

#### `scenario-6899bd325f65e6046e51d837__67eb977e19cedf00250bbcb2`

![6899bd325f65e6046e51d837 67eb977e19cedf00250bbcb2 操作录屏](/retrace-media/scenario-6899bd325f65e6046e51d837__67eb977e19cedf00250bbcb2.webp)

- 操作：`scenario-6899bd325f65e6046e51d837__67eb977e19cedf00250bbcb2` · 场景：`6899bd325f65e6046e51d837__67eb977e19cedf00250bbcb2` · 场景集：`6899bd325f65e6046e51d837` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 6 · 红绿灯 0 · 事件 0 · 轨迹顶点 6 · 航点 2
- 时长：原始 2m36.8s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6899bd325f65e6046e51d837__67eb977e19cedf00250bbcb2.webp`（480×300，82.1 KB）
- 导出：`6899bd325f65e6046e51d837__67eb977e19cedf00250bbcb2.json` · 18,238 B（17.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6899bd325f65e6046e51d837__67eb977e19cedf00250bbcb2/scenario-6899bd325f65e6046e51d837__67eb977e19cedf00250bbcb2.webm`（不入 git）

#### `scenario-6899bd325f65e6046e51d837__685e64353e25c0006aff1c5a`

![6899bd325f65e6046e51d837 685e64353e25c0006aff1c5a 操作录屏](/retrace-media/scenario-6899bd325f65e6046e51d837__685e64353e25c0006aff1c5a.webp)

- 操作：`scenario-6899bd325f65e6046e51d837__685e64353e25c0006aff1c5a` · 场景：`6899bd325f65e6046e51d837__685e64353e25c0006aff1c5a` · 场景集：`6899bd325f65e6046e51d837` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 10 · 红绿灯 0 · 事件 0 · 轨迹顶点 10 · 航点 2
- 时长：原始 3m51.8s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6899bd325f65e6046e51d837__685e64353e25c0006aff1c5a.webp`（480×300，85.3 KB）
- 导出：`6899bd325f65e6046e51d837__685e64353e25c0006aff1c5a.json` · 28,649 B（28.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6899bd325f65e6046e51d837__685e64353e25c0006aff1c5a/scenario-6899bd325f65e6046e51d837__685e64353e25c0006aff1c5a.webm`（不入 git）

#### `scenario-6899bd325f65e6046e51d837__685e64353e25c0006aff1c5b`

![6899bd325f65e6046e51d837 685e64353e25c0006aff1c5b 操作录屏](/retrace-media/scenario-6899bd325f65e6046e51d837__685e64353e25c0006aff1c5b.webp)

- 操作：`scenario-6899bd325f65e6046e51d837__685e64353e25c0006aff1c5b` · 场景：`6899bd325f65e6046e51d837__685e64353e25c0006aff1c5b` · 场景集：`6899bd325f65e6046e51d837` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 7 · 红绿灯 0 · 事件 0 · 轨迹顶点 7 · 航点 2
- 时长：原始 2m54.2s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6899bd325f65e6046e51d837__685e64353e25c0006aff1c5b.webp`（480×300，80.5 KB）
- 导出：`6899bd325f65e6046e51d837__685e64353e25c0006aff1c5b.json` · 20,757 B（20.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6899bd325f65e6046e51d837__685e64353e25c0006aff1c5b/scenario-6899bd325f65e6046e51d837__685e64353e25c0006aff1c5b.webm`（不入 git）

#### `scenario-6899bd325f65e6046e51d837__6899bab5007073bfcbc210ba`

![6899bd325f65e6046e51d837 6899bab5007073bfcbc210ba 操作录屏](/retrace-media/scenario-6899bd325f65e6046e51d837__6899bab5007073bfcbc210ba.webp)

- 操作：`scenario-6899bd325f65e6046e51d837__6899bab5007073bfcbc210ba` · 场景：`6899bd325f65e6046e51d837__6899bab5007073bfcbc210ba` · 场景集：`6899bd325f65e6046e51d837` · 格式：`openscenario` · 状态：completed
- 引用地图：`apollo_virtual_map`
- 规模：障碍物 1 · 红绿灯 0 · 事件 0 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m0.5s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6899bd325f65e6046e51d837__6899bab5007073bfcbc210ba.webp`（480×300，75.9 KB）
- 导出：`6899bd325f65e6046e51d837__6899bab5007073bfcbc210ba.json` · 4,901 B（4.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6899bd325f65e6046e51d837__6899bab5007073bfcbc210ba/scenario-6899bd325f65e6046e51d837__6899bab5007073bfcbc210ba.webm`（不入 git）

#### `scenario-6899bd325f65e6046e51d837__6899bbbdbe1c0a29bed01593`

![6899bd325f65e6046e51d837 6899bbbdbe1c0a29bed01593 操作录屏](/retrace-media/scenario-6899bd325f65e6046e51d837__6899bbbdbe1c0a29bed01593.webp)

- 操作：`scenario-6899bd325f65e6046e51d837__6899bbbdbe1c0a29bed01593` · 场景：`6899bd325f65e6046e51d837__6899bbbdbe1c0a29bed01593` · 场景集：`6899bd325f65e6046e51d837` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 24 · 红绿灯 0 · 事件 0 · 轨迹顶点 24 · 航点 2
- 时长：原始 7m8.2s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6899bd325f65e6046e51d837__6899bbbdbe1c0a29bed01593.webp`（480×300，106.8 KB）
- 导出：`6899bd325f65e6046e51d837__6899bbbdbe1c0a29bed01593.json` · 65,753 B（64.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6899bd325f65e6046e51d837__6899bbbdbe1c0a29bed01593/scenario-6899bd325f65e6046e51d837__6899bbbdbe1c0a29bed01593.webm`（不入 git）

### 场景集 `68b03b60eb546c0c06507b8e`（13）

#### `scenario-68b03b60eb546c0c06507b8e__67d938f854cb7763ce6083c2`

![68b03b60eb546c0c06507b8e 67d938f854cb7763ce6083c2 操作录屏](/retrace-media/scenario-68b03b60eb546c0c06507b8e__67d938f854cb7763ce6083c2.webp)

- 操作：`scenario-68b03b60eb546c0c06507b8e__67d938f854cb7763ce6083c2` · 场景：`68b03b60eb546c0c06507b8e__67d938f854cb7763ce6083c2` · 场景集：`68b03b60eb546c0c06507b8e` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 0 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 30.9s → 缩略 10.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68b03b60eb546c0c06507b8e__67d938f854cb7763ce6083c2.webp`（480×300，71.5 KB）
- 导出：`68b03b60eb546c0c06507b8e__67d938f854cb7763ce6083c2.json` · 1,984 B（1.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68b03b60eb546c0c06507b8e__67d938f854cb7763ce6083c2/scenario-68b03b60eb546c0c06507b8e__67d938f854cb7763ce6083c2.webm`（不入 git）

#### `scenario-68b03b60eb546c0c06507b8e__67d9397854cb7770116083c3`

![68b03b60eb546c0c06507b8e 67d9397854cb7770116083c3 操作录屏](/retrace-media/scenario-68b03b60eb546c0c06507b8e__67d9397854cb7770116083c3.webp)

- 操作：`scenario-68b03b60eb546c0c06507b8e__67d9397854cb7770116083c3` · 场景：`68b03b60eb546c0c06507b8e__67d9397854cb7770116083c3` · 场景集：`68b03b60eb546c0c06507b8e` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 40.8s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68b03b60eb546c0c06507b8e__67d9397854cb7770116083c3.webp`（480×300，76.2 KB）
- 导出：`68b03b60eb546c0c06507b8e__67d9397854cb7770116083c3.json` · 2,511 B（2.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68b03b60eb546c0c06507b8e__67d9397854cb7770116083c3/scenario-68b03b60eb546c0c06507b8e__67d9397854cb7770116083c3.webm`（不入 git）

#### `scenario-68b03b60eb546c0c06507b8e__67d939d154cb7754386083c4`

![68b03b60eb546c0c06507b8e 67d939d154cb7754386083c4 操作录屏](/retrace-media/scenario-68b03b60eb546c0c06507b8e__67d939d154cb7754386083c4.webp)

- 操作：`scenario-68b03b60eb546c0c06507b8e__67d939d154cb7754386083c4` · 场景：`68b03b60eb546c0c06507b8e__67d939d154cb7754386083c4` · 场景集：`68b03b60eb546c0c06507b8e` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 36.3s → 缩略 11.4s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68b03b60eb546c0c06507b8e__67d939d154cb7754386083c4.webp`（480×300，74.5 KB）
- 导出：`68b03b60eb546c0c06507b8e__67d939d154cb7754386083c4.json` · 2,420 B（2.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68b03b60eb546c0c06507b8e__67d939d154cb7754386083c4/scenario-68b03b60eb546c0c06507b8e__67d939d154cb7754386083c4.webm`（不入 git）

#### `scenario-68b03b60eb546c0c06507b8e__67d93a3862b4726a078e9848`

![68b03b60eb546c0c06507b8e 67d93a3862b4726a078e9848 操作录屏](/retrace-media/scenario-68b03b60eb546c0c06507b8e__67d93a3862b4726a078e9848.webp)

- 操作：`scenario-68b03b60eb546c0c06507b8e__67d93a3862b4726a078e9848` · 场景：`68b03b60eb546c0c06507b8e__67d93a3862b4726a078e9848` · 场景集：`68b03b60eb546c0c06507b8e` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 1 · 红绿灯 1 · 事件 0 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m0.2s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68b03b60eb546c0c06507b8e__67d93a3862b4726a078e9848.webp`（480×300，78.3 KB）
- 导出：`68b03b60eb546c0c06507b8e__67d93a3862b4726a078e9848.json` · 5,253 B（5.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68b03b60eb546c0c06507b8e__67d93a3862b4726a078e9848/scenario-68b03b60eb546c0c06507b8e__67d93a3862b4726a078e9848.webm`（不入 git）

#### `scenario-68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb2`

![68b03b60eb546c0c06507b8e 67eb977e19cedf00250bbcb2 操作录屏](/retrace-media/scenario-68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb2.webp)

- 操作：`scenario-68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb2` · 场景：`68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb2` · 场景集：`68b03b60eb546c0c06507b8e` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 6 · 红绿灯 0 · 事件 0 · 轨迹顶点 6 · 航点 2
- 时长：原始 2m39.3s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb2.webp`（480×300，87.6 KB）
- 导出：`68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb2.json` · 18,238 B（17.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb2/scenario-68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb2.webm`（不入 git）

#### `scenario-68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb4`

![68b03b60eb546c0c06507b8e 67eb977e19cedf00250bbcb4 操作录屏](/retrace-media/scenario-68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb4.webp)

- 操作：`scenario-68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb4` · 场景：`68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb4` · 场景集：`68b03b60eb546c0c06507b8e` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 16 · 红绿灯 0 · 事件 0 · 轨迹顶点 16 · 航点 2
- 时长：原始 5m16.3s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb4.webp`（480×300，98.7 KB）
- 导出：`68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb4.json` · 43,837 B（42.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb4/scenario-68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb4.webm`（不入 git）

#### `scenario-68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb6`

![68b03b60eb546c0c06507b8e 67eb977e19cedf00250bbcb6 操作录屏](/retrace-media/scenario-68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb6.webp)

- 操作：`scenario-68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb6` · 场景：`68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb6` · 场景集：`68b03b60eb546c0c06507b8e` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 17 · 红绿灯 0 · 事件 0 · 轨迹顶点 17 · 航点 2
- 时长：原始 5m49.6s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb6.webp`（480×300，92.4 KB）
- 导出：`68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb6.json` · 47,121 B（46.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb6/scenario-68b03b60eb546c0c06507b8e__67eb977e19cedf00250bbcb6.webm`（不入 git）

#### `scenario-68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c59`

![68b03b60eb546c0c06507b8e 685e64353e25c0006aff1c59 操作录屏](/retrace-media/scenario-68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c59.webp)

- 操作：`scenario-68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c59` · 场景：`68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c59` · 场景集：`68b03b60eb546c0c06507b8e` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 10 · 红绿灯 0 · 事件 0 · 轨迹顶点 10 · 航点 2
- 时长：原始 3m45.7s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c59.webp`（480×300，91.7 KB）
- 导出：`68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c59.json` · 29,007 B（28.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c59/scenario-68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c59.webm`（不入 git）

#### `scenario-68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c5a`

![68b03b60eb546c0c06507b8e 685e64353e25c0006aff1c5a 操作录屏](/retrace-media/scenario-68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c5a.webp)

- 操作：`scenario-68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c5a` · 场景：`68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c5a` · 场景集：`68b03b60eb546c0c06507b8e` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 10 · 红绿灯 0 · 事件 0 · 轨迹顶点 10 · 航点 2
- 时长：原始 3m48.8s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c5a.webp`（480×300，86.8 KB）
- 导出：`68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c5a.json` · 28,649 B（28.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c5a/scenario-68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c5a.webm`（不入 git）

#### `scenario-68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c5b`

![68b03b60eb546c0c06507b8e 685e64353e25c0006aff1c5b 操作录屏](/retrace-media/scenario-68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c5b.webp)

- 操作：`scenario-68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c5b` · 场景：`68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c5b` · 场景集：`68b03b60eb546c0c06507b8e` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 7 · 红绿灯 0 · 事件 0 · 轨迹顶点 7 · 航点 2
- 时长：原始 3m0.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c5b.webp`（480×300，84.8 KB）
- 导出：`68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c5b.json` · 20,757 B（20.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c5b/scenario-68b03b60eb546c0c06507b8e__685e64353e25c0006aff1c5b.webm`（不入 git）

#### `scenario-68b03b60eb546c0c06507b8e__6880ae2cc034210021ff8932`

![68b03b60eb546c0c06507b8e 6880ae2cc034210021ff8932 操作录屏](/retrace-media/scenario-68b03b60eb546c0c06507b8e__6880ae2cc034210021ff8932.webp)

- 操作：`scenario-68b03b60eb546c0c06507b8e__6880ae2cc034210021ff8932` · 场景：`68b03b60eb546c0c06507b8e__6880ae2cc034210021ff8932` · 场景集：`68b03b60eb546c0c06507b8e` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 36 · 红绿灯 0 · 事件 0 · 轨迹顶点 36 · 航点 2
- 时长：原始 11m40.5s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68b03b60eb546c0c06507b8e__6880ae2cc034210021ff8932.webp`（480×300，109.2 KB）
- 导出：`68b03b60eb546c0c06507b8e__6880ae2cc034210021ff8932.json` · 96,655 B（94.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68b03b60eb546c0c06507b8e__6880ae2cc034210021ff8932/scenario-68b03b60eb546c0c06507b8e__6880ae2cc034210021ff8932.webm`（不入 git）

#### `scenario-68b03b60eb546c0c06507b8e__68ad6be6be1c0a45a1d01594`

![68b03b60eb546c0c06507b8e 68ad6be6be1c0a45a1d01594 操作录屏](/retrace-media/scenario-68b03b60eb546c0c06507b8e__68ad6be6be1c0a45a1d01594.webp)

- 操作：`scenario-68b03b60eb546c0c06507b8e__68ad6be6be1c0a45a1d01594` · 场景：`68b03b60eb546c0c06507b8e__68ad6be6be1c0a45a1d01594` · 场景集：`68b03b60eb546c0c06507b8e` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 8 · 红绿灯 0 · 事件 0 · 轨迹顶点 8 · 航点 2
- 时长：原始 2m54.7s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68b03b60eb546c0c06507b8e__68ad6be6be1c0a45a1d01594.webp`（480×300，86.8 KB）
- 导出：`68b03b60eb546c0c06507b8e__68ad6be6be1c0a45a1d01594.json` · 23,547 B（23.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68b03b60eb546c0c06507b8e__68ad6be6be1c0a45a1d01594/scenario-68b03b60eb546c0c06507b8e__68ad6be6be1c0a45a1d01594.webm`（不入 git）

#### `scenario-68b03b60eb546c0c06507b8e__68ad6f5beb546c941c507b8d`

![68b03b60eb546c0c06507b8e 68ad6f5beb546c941c507b8d 操作录屏](/retrace-media/scenario-68b03b60eb546c0c06507b8e__68ad6f5beb546c941c507b8d.webp)

- 操作：`scenario-68b03b60eb546c0c06507b8e__68ad6f5beb546c941c507b8d` · 场景：`68b03b60eb546c0c06507b8e__68ad6f5beb546c941c507b8d` · 场景集：`68b03b60eb546c0c06507b8e` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 10 · 红绿灯 0 · 事件 0 · 轨迹顶点 10 · 航点 2
- 时长：原始 3m32.4s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68b03b60eb546c0c06507b8e__68ad6f5beb546c941c507b8d.webp`（480×300，90.8 KB）
- 导出：`68b03b60eb546c0c06507b8e__68ad6f5beb546c941c507b8d.json` · 28,902 B（28.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68b03b60eb546c0c06507b8e__68ad6f5beb546c941c507b8d/scenario-68b03b60eb546c0c06507b8e__68ad6f5beb546c941c507b8d.webm`（不入 git）

### 场景集 `68ef8eb4463ca973b5483cc3`（9）

#### `scenario-68ef8eb4463ca973b5483cc3__67d938f854cb7763ce6083c2`

![68ef8eb4463ca973b5483cc3 67d938f854cb7763ce6083c2 操作录屏](/retrace-media/scenario-68ef8eb4463ca973b5483cc3__67d938f854cb7763ce6083c2.webp)

- 操作：`scenario-68ef8eb4463ca973b5483cc3__67d938f854cb7763ce6083c2` · 场景：`68ef8eb4463ca973b5483cc3__67d938f854cb7763ce6083c2` · 场景集：`68ef8eb4463ca973b5483cc3` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 0 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 34.3s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68ef8eb4463ca973b5483cc3__67d938f854cb7763ce6083c2.webp`（480×300，71.2 KB）
- 导出：`68ef8eb4463ca973b5483cc3__67d938f854cb7763ce6083c2.json` · 1,984 B（1.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68ef8eb4463ca973b5483cc3__67d938f854cb7763ce6083c2/scenario-68ef8eb4463ca973b5483cc3__67d938f854cb7763ce6083c2.webm`（不入 git）

#### `scenario-68ef8eb4463ca973b5483cc3__687f5007426fdb27e445b857`

![68ef8eb4463ca973b5483cc3 687f5007426fdb27e445b857 操作录屏](/retrace-media/scenario-68ef8eb4463ca973b5483cc3__687f5007426fdb27e445b857.webp)

- 操作：`scenario-68ef8eb4463ca973b5483cc3__687f5007426fdb27e445b857` · 场景：`68ef8eb4463ca973b5483cc3__687f5007426fdb27e445b857` · 场景集：`68ef8eb4463ca973b5483cc3` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 19 · 红绿灯 0 · 事件 0 · 轨迹顶点 19 · 航点 2
- 时长：原始 6m36.7s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68ef8eb4463ca973b5483cc3__687f5007426fdb27e445b857.webp`（480×300，107.2 KB）
- 导出：`68ef8eb4463ca973b5483cc3__687f5007426fdb27e445b857.json` · 53,015 B（51.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68ef8eb4463ca973b5483cc3__687f5007426fdb27e445b857/scenario-68ef8eb4463ca973b5483cc3__687f5007426fdb27e445b857.webm`（不入 git）

#### `scenario-68ef8eb4463ca973b5483cc3__68807f68acb664b1d65609c2`

![68ef8eb4463ca973b5483cc3 68807f68acb664b1d65609c2 操作录屏](/retrace-media/scenario-68ef8eb4463ca973b5483cc3__68807f68acb664b1d65609c2.webp)

- 操作：`scenario-68ef8eb4463ca973b5483cc3__68807f68acb664b1d65609c2` · 场景：`68ef8eb4463ca973b5483cc3__68807f68acb664b1d65609c2` · 场景集：`68ef8eb4463ca973b5483cc3` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 16 · 红绿灯 1 · 事件 1 · 轨迹顶点 23 · 航点 2
- 时长：原始 7m13.6s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68ef8eb4463ca973b5483cc3__68807f68acb664b1d65609c2.webp`（480×300，106.6 KB）
- 导出：`68ef8eb4463ca973b5483cc3__68807f68acb664b1d65609c2.json` · 51,507 B（50.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68ef8eb4463ca973b5483cc3__68807f68acb664b1d65609c2/scenario-68ef8eb4463ca973b5483cc3__68807f68acb664b1d65609c2.webm`（不入 git）

#### `scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff892e`

![68ef8eb4463ca973b5483cc3 6880ae2cc034210021ff892e 操作录屏](/retrace-media/scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff892e.webp)

- 操作：`scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff892e` · 场景：`68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff892e` · 场景集：`68ef8eb4463ca973b5483cc3` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 24 · 红绿灯 0 · 事件 0 · 轨迹顶点 24 · 航点 2
- 时长：原始 6m32.6s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff892e.webp`（480×300，102.3 KB）
- 导出：`68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff892e.json` · 65,305 B（63.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff892e/scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff892e.webm`（不入 git）

#### `scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff892f`

![68ef8eb4463ca973b5483cc3 6880ae2cc034210021ff892f 操作录屏](/retrace-media/scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff892f.webp)

- 操作：`scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff892f` · 场景：`68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff892f` · 场景集：`68ef8eb4463ca973b5483cc3` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 24 · 红绿灯 0 · 事件 0 · 轨迹顶点 24 · 航点 2
- 时长：原始 6m42.8s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff892f.webp`（480×300，103.2 KB）
- 导出：`68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff892f.json` · 65,281 B（63.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff892f/scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff892f.webm`（不入 git）

#### `scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8930`

![68ef8eb4463ca973b5483cc3 6880ae2cc034210021ff8930 操作录屏](/retrace-media/scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8930.webp)

- 操作：`scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8930` · 场景：`68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8930` · 场景集：`68ef8eb4463ca973b5483cc3` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 24 · 红绿灯 0 · 事件 0 · 轨迹顶点 24 · 航点 2
- 时长：原始 8m4.8s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8930.webp`（480×300，109.9 KB）
- 导出：`68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8930.json` · 65,751 B（64.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8930/scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8930.webm`（不入 git）

#### `scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8932`

![68ef8eb4463ca973b5483cc3 6880ae2cc034210021ff8932 操作录屏](/retrace-media/scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8932.webp)

- 操作：`scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8932` · 场景：`68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8932` · 场景集：`68ef8eb4463ca973b5483cc3` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 36 · 红绿灯 0 · 事件 0 · 轨迹顶点 36 · 航点 2
- 时长：原始 11m44.5s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8932.webp`（480×300，107.6 KB）
- 导出：`68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8932.json` · 96,655 B（94.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8932/scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8932.webm`（不入 git）

#### `scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8934`

![68ef8eb4463ca973b5483cc3 6880ae2cc034210021ff8934 操作录屏](/retrace-media/scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8934.webp)

- 操作：`scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8934` · 场景：`68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8934` · 场景集：`68ef8eb4463ca973b5483cc3` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 6 · 红绿灯 0 · 事件 0 · 轨迹顶点 6 · 航点 2
- 时长：原始 2m21.5s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8934.webp`（480×300，85.8 KB）
- 导出：`68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8934.json` · 18,382 B（18.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8934/scenario-68ef8eb4463ca973b5483cc3__6880ae2cc034210021ff8934.webm`（不入 git）

#### `scenario-68ef8eb4463ca973b5483cc3__68ef895597b3f90026a6fe67`

![68ef8eb4463ca973b5483cc3 68ef895597b3f90026a6fe67 操作录屏](/retrace-media/scenario-68ef8eb4463ca973b5483cc3__68ef895597b3f90026a6fe67.webp)

- 操作：`scenario-68ef8eb4463ca973b5483cc3__68ef895597b3f90026a6fe67` · 场景：`68ef8eb4463ca973b5483cc3__68ef895597b3f90026a6fe67` · 场景集：`68ef8eb4463ca973b5483cc3` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 61 · 红绿灯 0 · 事件 0 · 轨迹顶点 61 · 航点 2
- 时长：原始 23m16.6s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-68ef8eb4463ca973b5483cc3__68ef895597b3f90026a6fe67.webp`（480×300，113.5 KB）
- 导出：`68ef8eb4463ca973b5483cc3__68ef895597b3f90026a6fe67.json` · 164,151 B（160.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-68ef8eb4463ca973b5483cc3__68ef895597b3f90026a6fe67/scenario-68ef8eb4463ca973b5483cc3__68ef895597b3f90026a6fe67.webm`（不入 git）

### 场景集 `69d52dd10e41e17bc62fda1a`（13）

#### `scenario-69d52dd10e41e17bc62fda1a__69d420a3b58e96002b6da084`

![69d52dd10e41e17bc62fda1a 69d420a3b58e96002b6da084 操作录屏](/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d420a3b58e96002b6da084.webp)

- 操作：`scenario-69d52dd10e41e17bc62fda1a__69d420a3b58e96002b6da084` · 场景：`69d52dd10e41e17bc62fda1a__69d420a3b58e96002b6da084` · 场景集：`69d52dd10e41e17bc62fda1a` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 36.0s → 缩略 11.4s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d420a3b58e96002b6da084.webp`（480×300，70.6 KB）
- 导出：`69d52dd10e41e17bc62fda1a__69d420a3b58e96002b6da084.json` · 2,509 B（2.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-69d52dd10e41e17bc62fda1a__69d420a3b58e96002b6da084/scenario-69d52dd10e41e17bc62fda1a__69d420a3b58e96002b6da084.webm`（不入 git）

#### `scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da079`

![69d52dd10e41e17bc62fda1a 69d520a3b58e96002b6da079 操作录屏](/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da079.webp)

- 操作：`scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da079` · 场景：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da079` · 场景集：`69d52dd10e41e17bc62fda1a` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 14 · 红绿灯 0 · 事件 0 · 轨迹顶点 14 · 航点 0
- 时长：原始 4m27.3s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da079.webp`（480×300，98.8 KB）
- 导出：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da079.json` · 39,715 B（38.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da079/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da079.webm`（不入 git）

#### `scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07a`

![69d52dd10e41e17bc62fda1a 69d520a3b58e96002b6da07a 操作录屏](/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07a.webp)

- 操作：`scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07a` · 场景：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07a` · 场景集：`69d52dd10e41e17bc62fda1a` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 24 · 红绿灯 0 · 事件 0 · 轨迹顶点 24 · 航点 0
- 时长：原始 7m40.1s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07a.webp`（480×300，98.6 KB）
- 导出：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07a.json` · 66,255 B（64.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07a/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07a.webm`（不入 git）

#### `scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07b`

![69d52dd10e41e17bc62fda1a 69d520a3b58e96002b6da07b 操作录屏](/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07b.webp)

- 操作：`scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07b` · 场景：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07b` · 场景集：`69d52dd10e41e17bc62fda1a` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 3 · 红绿灯 0 · 事件 0 · 轨迹顶点 3 · 航点 2
- 时长：原始 1m29.5s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07b.webp`（480×300，79.3 KB）
- 导出：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07b.json` · 10,974 B（10.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07b/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07b.webm`（不入 git）

#### `scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07c`

![69d52dd10e41e17bc62fda1a 69d520a3b58e96002b6da07c 操作录屏](/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07c.webp)

- 操作：`scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07c` · 场景：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07c` · 场景集：`69d52dd10e41e17bc62fda1a` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 3 · 红绿灯 0 · 事件 0 · 轨迹顶点 3 · 航点 2
- 时长：原始 1m40.2s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07c.webp`（480×300，80.9 KB）
- 导出：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07c.json` · 11,579 B（11.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07c/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07c.webm`（不入 git）

#### `scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07d`

![69d52dd10e41e17bc62fda1a 69d520a3b58e96002b6da07d 操作录屏](/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07d.webp)

- 操作：`scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07d` · 场景：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07d` · 场景集：`69d52dd10e41e17bc62fda1a` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 54.0s → 缩略 11.3s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07d.webp`（480×300，77.3 KB）
- 导出：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07d.json` · 3,389 B（3.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07d/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07d.webm`（不入 git）

#### `scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07e`

![69d52dd10e41e17bc62fda1a 69d520a3b58e96002b6da07e 操作录屏](/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07e.webp)

- 操作：`scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07e` · 场景：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07e` · 场景集：`69d52dd10e41e17bc62fda1a` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 36 · 红绿灯 0 · 事件 0 · 轨迹顶点 36 · 航点 2
- 时长：原始 15m24.5s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07e.webp`（480×300，111.4 KB）
- 导出：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07e.json` · 98,399 B（96.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07e/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07e.webm`（不入 git）

#### `scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07f`

![69d52dd10e41e17bc62fda1a 69d520a3b58e96002b6da07f 操作录屏](/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07f.webp)

- 操作：`scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07f` · 场景：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07f` · 场景集：`69d52dd10e41e17bc62fda1a` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 36 · 红绿灯 0 · 事件 0 · 轨迹顶点 36 · 航点 2
- 时长：原始 14m44.2s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07f.webp`（480×300，112.1 KB）
- 导出：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07f.json` · 98,399 B（96.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07f/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da07f.webm`（不入 git）

#### `scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da080`

![69d52dd10e41e17bc62fda1a 69d520a3b58e96002b6da080 操作录屏](/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da080.webp)

- 操作：`scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da080` · 场景：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da080` · 场景集：`69d52dd10e41e17bc62fda1a` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 0 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 3
- 时长：原始 2m48.7s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da080.webp`（480×300，100.7 KB）
- 导出：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da080.json` · 5,741 B（5.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da080/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da080.webm`（不入 git）

#### `scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da081`

![69d52dd10e41e17bc62fda1a 69d520a3b58e96002b6da081 操作录屏](/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da081.webp)

- 操作：`scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da081` · 场景：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da081` · 场景集：`69d52dd10e41e17bc62fda1a` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 2 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 3
- 时长：原始 1m18.0s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da081.webp`（480×300，81.3 KB）
- 导出：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da081.json` · 8,444 B（8.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da081/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da081.webm`（不入 git）

#### `scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da082`

![69d52dd10e41e17bc62fda1a 69d520a3b58e96002b6da082 操作录屏](/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da082.webp)

- 操作：`scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da082` · 场景：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da082` · 场景集：`69d52dd10e41e17bc62fda1a` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 3 · 红绿灯 0 · 事件 0 · 轨迹顶点 3 · 航点 3
- 时长：原始 1m40.4s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da082.webp`（480×300，80.3 KB）
- 导出：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da082.json` · 11,080 B（10.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da082/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da082.webm`（不入 git）

#### `scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da083`

![69d52dd10e41e17bc62fda1a 69d520a3b58e96002b6da083 操作录屏](/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da083.webp)

- 操作：`scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da083` · 场景：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da083` · 场景集：`69d52dd10e41e17bc62fda1a` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 39.3s → 缩略 11.3s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da083.webp`（480×300，70.0 KB）
- 导出：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da083.json` · 2,509 B（2.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da083/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da083.webm`（不入 git）

#### `scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da084`

![69d52dd10e41e17bc62fda1a 69d520a3b58e96002b6da084 操作录屏](/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da084.webp)

- 操作：`scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da084` · 场景：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da084` · 场景集：`69d52dd10e41e17bc62fda1a` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 37.8s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da084.webp`（480×300，75.2 KB）
- 导出：`69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da084.json` · 2,418 B（2.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da084/scenario-69d52dd10e41e17bc62fda1a__69d520a3b58e96002b6da084.webm`（不入 git）

### 场景集 `6a338439bd154fbd1183667a`（8）

#### `scenario-6a338439bd154fbd1183667a__67d93a3862b4726a078e9848`

![6a338439bd154fbd1183667a 67d93a3862b4726a078e9848 操作录屏](/retrace-media/scenario-6a338439bd154fbd1183667a__67d93a3862b4726a078e9848.webp)

- 操作：`scenario-6a338439bd154fbd1183667a__67d93a3862b4726a078e9848` · 场景：`6a338439bd154fbd1183667a__67d93a3862b4726a078e9848` · 场景集：`6a338439bd154fbd1183667a` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 1 · 红绿灯 1 · 事件 0 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m2.8s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a338439bd154fbd1183667a__67d93a3862b4726a078e9848.webp`（480×300，75.2 KB）
- 导出：`6a338439bd154fbd1183667a__67d93a3862b4726a078e9848.json` · 5,237 B（5.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a338439bd154fbd1183667a__67d93a3862b4726a078e9848/scenario-6a338439bd154fbd1183667a__67d93a3862b4726a078e9848.webm`（不入 git）

#### `scenario-6a338439bd154fbd1183667a__69d420a3b58e96002b6da084`

![6a338439bd154fbd1183667a 69d420a3b58e96002b6da084 操作录屏](/retrace-media/scenario-6a338439bd154fbd1183667a__69d420a3b58e96002b6da084.webp)

- 操作：`scenario-6a338439bd154fbd1183667a__69d420a3b58e96002b6da084` · 场景：`6a338439bd154fbd1183667a__69d420a3b58e96002b6da084` · 场景集：`6a338439bd154fbd1183667a` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 40.4s → 缩略 11.5s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a338439bd154fbd1183667a__69d420a3b58e96002b6da084.webp`（480×300，70.4 KB）
- 导出：`6a338439bd154fbd1183667a__69d420a3b58e96002b6da084.json` · 2,497 B（2.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a338439bd154fbd1183667a__69d420a3b58e96002b6da084/scenario-6a338439bd154fbd1183667a__69d420a3b58e96002b6da084.webm`（不入 git）

#### `scenario-6a338439bd154fbd1183667a__69d520a3b58e96002b6da07a`

![6a338439bd154fbd1183667a 69d520a3b58e96002b6da07a 操作录屏](/retrace-media/scenario-6a338439bd154fbd1183667a__69d520a3b58e96002b6da07a.webp)

- 操作：`scenario-6a338439bd154fbd1183667a__69d520a3b58e96002b6da07a` · 场景：`6a338439bd154fbd1183667a__69d520a3b58e96002b6da07a` · 场景集：`6a338439bd154fbd1183667a` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 24 · 红绿灯 0 · 事件 0 · 轨迹顶点 24 · 航点 0
- 时长：原始 8m12.5s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a338439bd154fbd1183667a__69d520a3b58e96002b6da07a.webp`（480×300，100.6 KB）
- 导出：`6a338439bd154fbd1183667a__69d520a3b58e96002b6da07a.json` · 66,266 B（64.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a338439bd154fbd1183667a__69d520a3b58e96002b6da07a/scenario-6a338439bd154fbd1183667a__69d520a3b58e96002b6da07a.webm`（不入 git）

#### `scenario-6a338439bd154fbd1183667a__69d520a3b58e96002b6da07b`

![6a338439bd154fbd1183667a 69d520a3b58e96002b6da07b 操作录屏](/retrace-media/scenario-6a338439bd154fbd1183667a__69d520a3b58e96002b6da07b.webp)

- 操作：`scenario-6a338439bd154fbd1183667a__69d520a3b58e96002b6da07b` · 场景：`6a338439bd154fbd1183667a__69d520a3b58e96002b6da07b` · 场景集：`6a338439bd154fbd1183667a` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 3 · 红绿灯 0 · 事件 0 · 轨迹顶点 3 · 航点 2
- 时长：原始 1m36.8s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a338439bd154fbd1183667a__69d520a3b58e96002b6da07b.webp`（480×300，77.0 KB）
- 导出：`6a338439bd154fbd1183667a__69d520a3b58e96002b6da07b.json` · 10,979 B（10.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a338439bd154fbd1183667a__69d520a3b58e96002b6da07b/scenario-6a338439bd154fbd1183667a__69d520a3b58e96002b6da07b.webm`（不入 git）

#### `scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca12d`

![6a338439bd154fbd1183667a 6a31693721269e001ddca12d 操作录屏](/retrace-media/scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca12d.webp)

- 操作：`scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca12d` · 场景：`6a338439bd154fbd1183667a__6a31693721269e001ddca12d` · 场景集：`6a338439bd154fbd1183667a` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 38 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 2
- 时长：原始 15m4.2s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca12d.webp`（480×300，94.8 KB）
- 导出：`6a338439bd154fbd1183667a__6a31693721269e001ddca12d.json` · 50,556 B（49.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca12d/scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca12d.webm`（不入 git）

#### `scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca12e`

![6a338439bd154fbd1183667a 6a31693721269e001ddca12e 操作录屏](/retrace-media/scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca12e.webp)

- 操作：`scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca12e` · 场景：`6a338439bd154fbd1183667a__6a31693721269e001ddca12e` · 场景集：`6a338439bd154fbd1183667a` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 38 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 2
- 时长：原始 15m26.5s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca12e.webp`（480×300，95.5 KB）
- 导出：`6a338439bd154fbd1183667a__6a31693721269e001ddca12e.json` · 50,590 B（49.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca12e/scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca12e.webm`（不入 git）

#### `scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca12f`

![6a338439bd154fbd1183667a 6a31693721269e001ddca12f 操作录屏](/retrace-media/scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca12f.webp)

- 操作：`scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca12f` · 场景：`6a338439bd154fbd1183667a__6a31693721269e001ddca12f` · 场景集：`6a338439bd154fbd1183667a` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 3 · 红绿灯 0 · 事件 0 · 轨迹顶点 3 · 航点 3
- 时长：原始 1m44.6s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca12f.webp`（480×300，81.5 KB）
- 导出：`6a338439bd154fbd1183667a__6a31693721269e001ddca12f.json` · 11,400 B（11.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca12f/scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca12f.webm`（不入 git）

#### `scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca130`

![6a338439bd154fbd1183667a 6a31693721269e001ddca130 操作录屏](/retrace-media/scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca130.webp)

- 操作：`scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca130` · 场景：`6a338439bd154fbd1183667a__6a31693721269e001ddca130` · 场景集：`6a338439bd154fbd1183667a` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 8 · 红绿灯 0 · 事件 0 · 轨迹顶点 8 · 航点 3
- 时长：原始 3m12.5s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca130.webp`（480×300，95.1 KB）
- 导出：`6a338439bd154fbd1183667a__6a31693721269e001ddca130.json` · 24,643 B（24.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca130/scenario-6a338439bd154fbd1183667a__6a31693721269e001ddca130.webm`（不入 git）

### 场景集 `6a58a383f07459a25d698093`（10）

#### `scenario-6a58a383f07459a25d698093__67d9397854cb7770116083c3`

![6a58a383f07459a25d698093 67d9397854cb7770116083c3 操作录屏](/retrace-media/scenario-6a58a383f07459a25d698093__67d9397854cb7770116083c3.webp)

- 操作：`scenario-6a58a383f07459a25d698093__67d9397854cb7770116083c3` · 场景：`6a58a383f07459a25d698093__67d9397854cb7770116083c3` · 场景集：`6a58a383f07459a25d698093` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 42.7s → 缩略 11.1s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a58a383f07459a25d698093__67d9397854cb7770116083c3.webp`（480×300，73.4 KB）
- 导出：`6a58a383f07459a25d698093__67d9397854cb7770116083c3.json` · 2,513 B（2.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a58a383f07459a25d698093__67d9397854cb7770116083c3/scenario-6a58a383f07459a25d698093__67d9397854cb7770116083c3.webm`（不入 git）

#### `scenario-6a58a383f07459a25d698093__67d93a3862b4726a078e9848`

![6a58a383f07459a25d698093 67d93a3862b4726a078e9848 操作录屏](/retrace-media/scenario-6a58a383f07459a25d698093__67d93a3862b4726a078e9848.webp)

- 操作：`scenario-6a58a383f07459a25d698093__67d93a3862b4726a078e9848` · 场景：`6a58a383f07459a25d698093__67d93a3862b4726a078e9848` · 场景集：`6a58a383f07459a25d698093` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 1 · 红绿灯 1 · 事件 0 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m4.0s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a58a383f07459a25d698093__67d93a3862b4726a078e9848.webp`（480×300，76.2 KB）
- 导出：`6a58a383f07459a25d698093__67d93a3862b4726a078e9848.json` · 5,238 B（5.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a58a383f07459a25d698093__67d93a3862b4726a078e9848/scenario-6a58a383f07459a25d698093__67d93a3862b4726a078e9848.webm`（不入 git）

#### `scenario-6a58a383f07459a25d698093__6880ae2cc034210021ff892e`

![6a58a383f07459a25d698093 6880ae2cc034210021ff892e 操作录屏](/retrace-media/scenario-6a58a383f07459a25d698093__6880ae2cc034210021ff892e.webp)

- 操作：`scenario-6a58a383f07459a25d698093__6880ae2cc034210021ff892e` · 场景：`6a58a383f07459a25d698093__6880ae2cc034210021ff892e` · 场景集：`6a58a383f07459a25d698093` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 24 · 红绿灯 0 · 事件 0 · 轨迹顶点 24 · 航点 2
- 时长：原始 7m19.2s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a58a383f07459a25d698093__6880ae2cc034210021ff892e.webp`（480×300，99.8 KB）
- 导出：`6a58a383f07459a25d698093__6880ae2cc034210021ff892e.json` · 66,131 B（64.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a58a383f07459a25d698093__6880ae2cc034210021ff892e/scenario-6a58a383f07459a25d698093__6880ae2cc034210021ff892e.webm`（不入 git）

#### `scenario-6a58a383f07459a25d698093__6880ae2cc034210021ff892f`

![6a58a383f07459a25d698093 6880ae2cc034210021ff892f 操作录屏](/retrace-media/scenario-6a58a383f07459a25d698093__6880ae2cc034210021ff892f.webp)

- 操作：`scenario-6a58a383f07459a25d698093__6880ae2cc034210021ff892f` · 场景：`6a58a383f07459a25d698093__6880ae2cc034210021ff892f` · 场景集：`6a58a383f07459a25d698093` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 24 · 红绿灯 0 · 事件 0 · 轨迹顶点 24 · 航点 2
- 时长：原始 7m59.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a58a383f07459a25d698093__6880ae2cc034210021ff892f.webp`（480×300，99.2 KB）
- 导出：`6a58a383f07459a25d698093__6880ae2cc034210021ff892f.json` · 66,107 B（64.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a58a383f07459a25d698093__6880ae2cc034210021ff892f/scenario-6a58a383f07459a25d698093__6880ae2cc034210021ff892f.webm`（不入 git）

#### `scenario-6a58a383f07459a25d698093__6880ae2cc034210021ff8930`

![6a58a383f07459a25d698093 6880ae2cc034210021ff8930 操作录屏](/retrace-media/scenario-6a58a383f07459a25d698093__6880ae2cc034210021ff8930.webp)

- 操作：`scenario-6a58a383f07459a25d698093__6880ae2cc034210021ff8930` · 场景：`6a58a383f07459a25d698093__6880ae2cc034210021ff8930` · 场景集：`6a58a383f07459a25d698093` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 24 · 红绿灯 0 · 事件 0 · 轨迹顶点 24 · 航点 2
- 时长：原始 10m4.7s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a58a383f07459a25d698093__6880ae2cc034210021ff8930.webp`（480×300，112.6 KB）
- 导出：`6a58a383f07459a25d698093__6880ae2cc034210021ff8930.json` · 66,577 B（65.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a58a383f07459a25d698093__6880ae2cc034210021ff8930/scenario-6a58a383f07459a25d698093__6880ae2cc034210021ff8930.webm`（不入 git）

#### `scenario-6a58a383f07459a25d698093__69d520a3b58e96002b6da07b`

![6a58a383f07459a25d698093 69d520a3b58e96002b6da07b 操作录屏](/retrace-media/scenario-6a58a383f07459a25d698093__69d520a3b58e96002b6da07b.webp)

- 操作：`scenario-6a58a383f07459a25d698093__69d520a3b58e96002b6da07b` · 场景：`6a58a383f07459a25d698093__69d520a3b58e96002b6da07b` · 场景集：`6a58a383f07459a25d698093` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 3 · 红绿灯 0 · 事件 0 · 轨迹顶点 3 · 航点 2
- 时长：原始 1m30.5s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a58a383f07459a25d698093__69d520a3b58e96002b6da07b.webp`（480×300，80.0 KB）
- 导出：`6a58a383f07459a25d698093__69d520a3b58e96002b6da07b.json` · 10,978 B（10.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a58a383f07459a25d698093__69d520a3b58e96002b6da07b/scenario-6a58a383f07459a25d698093__69d520a3b58e96002b6da07b.webm`（不入 git）

#### `scenario-6a58a383f07459a25d698093__69d520a3b58e96002b6da07c`

![6a58a383f07459a25d698093 69d520a3b58e96002b6da07c 操作录屏](/retrace-media/scenario-6a58a383f07459a25d698093__69d520a3b58e96002b6da07c.webp)

- 操作：`scenario-6a58a383f07459a25d698093__69d520a3b58e96002b6da07c` · 场景：`6a58a383f07459a25d698093__69d520a3b58e96002b6da07c` · 场景集：`6a58a383f07459a25d698093` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 3 · 红绿灯 0 · 事件 0 · 轨迹顶点 3 · 航点 2
- 时长：原始 1m34.0s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a58a383f07459a25d698093__69d520a3b58e96002b6da07c.webp`（480×300，81.7 KB）
- 导出：`6a58a383f07459a25d698093__69d520a3b58e96002b6da07c.json` · 11,583 B（11.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a58a383f07459a25d698093__69d520a3b58e96002b6da07c/scenario-6a58a383f07459a25d698093__69d520a3b58e96002b6da07c.webm`（不入 git）

#### `scenario-6a58a383f07459a25d698093__69d520a3b58e96002b6da080`

![6a58a383f07459a25d698093 69d520a3b58e96002b6da080 操作录屏](/retrace-media/scenario-6a58a383f07459a25d698093__69d520a3b58e96002b6da080.webp)

- 操作：`scenario-6a58a383f07459a25d698093__69d520a3b58e96002b6da080` · 场景：`6a58a383f07459a25d698093__69d520a3b58e96002b6da080` · 场景集：`6a58a383f07459a25d698093` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 0 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 3
- 时长：原始 2m47.7s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a58a383f07459a25d698093__69d520a3b58e96002b6da080.webp`（480×300，101.8 KB）
- 导出：`6a58a383f07459a25d698093__69d520a3b58e96002b6da080.json` · 5,745 B（5.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a58a383f07459a25d698093__69d520a3b58e96002b6da080/scenario-6a58a383f07459a25d698093__69d520a3b58e96002b6da080.webm`（不入 git）

#### `scenario-6a58a383f07459a25d698093__6a31693721269e001ddca12d`

![6a58a383f07459a25d698093 6a31693721269e001ddca12d 操作录屏](/retrace-media/scenario-6a58a383f07459a25d698093__6a31693721269e001ddca12d.webp)

- 操作：`scenario-6a58a383f07459a25d698093__6a31693721269e001ddca12d` · 场景：`6a58a383f07459a25d698093__6a31693721269e001ddca12d` · 场景集：`6a58a383f07459a25d698093` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 38 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 2
- 时长：原始 14m26.3s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a58a383f07459a25d698093__6a31693721269e001ddca12d.webp`（480×300，89.3 KB）
- 导出：`6a58a383f07459a25d698093__6a31693721269e001ddca12d.json` · 50,557 B（49.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a58a383f07459a25d698093__6a31693721269e001ddca12d/scenario-6a58a383f07459a25d698093__6a31693721269e001ddca12d.webm`（不入 git）

#### `scenario-6a58a383f07459a25d698093__6a31693721269e001ddca12e`

![6a58a383f07459a25d698093 6a31693721269e001ddca12e 操作录屏](/retrace-media/scenario-6a58a383f07459a25d698093__6a31693721269e001ddca12e.webp)

- 操作：`scenario-6a58a383f07459a25d698093__6a31693721269e001ddca12e` · 场景：`6a58a383f07459a25d698093__6a31693721269e001ddca12e` · 场景集：`6a58a383f07459a25d698093` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 38 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 2
- 时长：原始 14m24.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a58a383f07459a25d698093__6a31693721269e001ddca12e.webp`（480×300，93.8 KB）
- 导出：`6a58a383f07459a25d698093__6a31693721269e001ddca12e.json` · 50,591 B（49.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a58a383f07459a25d698093__6a31693721269e001ddca12e/scenario-6a58a383f07459a25d698093__6a31693721269e001ddca12e.webm`（不入 git）

### 场景集 `6a6c99a3abf06e2d1d590840`（8）

#### `scenario-6a6c99a3abf06e2d1d590840__67d938f854cb7763ce6083c2`

![6a6c99a3abf06e2d1d590840 67d938f854cb7763ce6083c2 操作录屏](/retrace-media/scenario-6a6c99a3abf06e2d1d590840__67d938f854cb7763ce6083c2.webp)

- 操作：`scenario-6a6c99a3abf06e2d1d590840__67d938f854cb7763ce6083c2` · 场景：`6a6c99a3abf06e2d1d590840__67d938f854cb7763ce6083c2` · 场景集：`6a6c99a3abf06e2d1d590840` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 0 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 30.1s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a6c99a3abf06e2d1d590840__67d938f854cb7763ce6083c2.webp`（480×300，74.3 KB）
- 导出：`6a6c99a3abf06e2d1d590840__67d938f854cb7763ce6083c2.json` · 1,971 B（1.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a6c99a3abf06e2d1d590840__67d938f854cb7763ce6083c2/scenario-6a6c99a3abf06e2d1d590840__67d938f854cb7763ce6083c2.webm`（不入 git）

#### `scenario-6a6c99a3abf06e2d1d590840__67e4bc95cf6d730104b25ec1`

![6a6c99a3abf06e2d1d590840 67e4bc95cf6d730104b25ec1 操作录屏](/retrace-media/scenario-6a6c99a3abf06e2d1d590840__67e4bc95cf6d730104b25ec1.webp)

- 操作：`scenario-6a6c99a3abf06e2d1d590840__67e4bc95cf6d730104b25ec1` · 场景：`6a6c99a3abf06e2d1d590840__67e4bc95cf6d730104b25ec1` · 场景集：`6a6c99a3abf06e2d1d590840` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_contest`
- 规模：障碍物 1 · 红绿灯 1 · 事件 1 · 轨迹顶点 2 · 航点 2
- 时长：原始 1m30.0s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a6c99a3abf06e2d1d590840__67e4bc95cf6d730104b25ec1.webp`（480×300，84.1 KB）
- 导出：`6a6c99a3abf06e2d1d590840__67e4bc95cf6d730104b25ec1.json` · 8,447 B（8.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a6c99a3abf06e2d1d590840__67e4bc95cf6d730104b25ec1/scenario-6a6c99a3abf06e2d1d590840__67e4bc95cf6d730104b25ec1.webm`（不入 git）

#### `scenario-6a6c99a3abf06e2d1d590840__69d420a3b58e96002b6da084`

![6a6c99a3abf06e2d1d590840 69d420a3b58e96002b6da084 操作录屏](/retrace-media/scenario-6a6c99a3abf06e2d1d590840__69d420a3b58e96002b6da084.webp)

- 操作：`scenario-6a6c99a3abf06e2d1d590840__69d420a3b58e96002b6da084` · 场景：`6a6c99a3abf06e2d1d590840__69d420a3b58e96002b6da084` · 场景集：`6a6c99a3abf06e2d1d590840` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 35.8s → 缩略 11.3s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a6c99a3abf06e2d1d590840__69d420a3b58e96002b6da084.webp`（480×300，71.2 KB）
- 导出：`6a6c99a3abf06e2d1d590840__69d420a3b58e96002b6da084.json` · 2,513 B（2.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a6c99a3abf06e2d1d590840__69d420a3b58e96002b6da084/scenario-6a6c99a3abf06e2d1d590840__69d420a3b58e96002b6da084.webm`（不入 git）

#### `scenario-6a6c99a3abf06e2d1d590840__6a699aefabf06e2936590839`

![6a6c99a3abf06e2d1d590840 6a699aefabf06e2936590839 操作录屏](/retrace-media/scenario-6a6c99a3abf06e2d1d590840__6a699aefabf06e2936590839.webp)

- 操作：`scenario-6a6c99a3abf06e2d1d590840__6a699aefabf06e2936590839` · 场景：`6a6c99a3abf06e2d1d590840__6a699aefabf06e2936590839` · 场景集：`6a6c99a3abf06e2d1d590840` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 7 · 红绿灯 0 · 事件 1 · 轨迹顶点 9 · 航点 2
- 时长：原始 3m24.1s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a6c99a3abf06e2d1d590840__6a699aefabf06e2936590839.webp`（480×300，101.4 KB）
- 导出：`6a6c99a3abf06e2d1d590840__6a699aefabf06e2936590839.json` · 23,758 B（23.2 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a6c99a3abf06e2d1d590840__6a699aefabf06e2936590839/scenario-6a6c99a3abf06e2d1d590840__6a699aefabf06e2936590839.webm`（不入 git）

#### `scenario-6a6c99a3abf06e2d1d590840__6a699d15395ab133a4433b3a`

![6a6c99a3abf06e2d1d590840 6a699d15395ab133a4433b3a 操作录屏](/retrace-media/scenario-6a6c99a3abf06e2d1d590840__6a699d15395ab133a4433b3a.webp)

- 操作：`scenario-6a6c99a3abf06e2d1d590840__6a699d15395ab133a4433b3a` · 场景：`6a6c99a3abf06e2d1d590840__6a699d15395ab133a4433b3a` · 场景集：`6a6c99a3abf06e2d1d590840` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 7 · 红绿灯 0 · 事件 1 · 轨迹顶点 8 · 航点 2
- 时长：原始 3m33.7s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a6c99a3abf06e2d1d590840__6a699d15395ab133a4433b3a.webp`（480×300，99.2 KB）
- 导出：`6a6c99a3abf06e2d1d590840__6a699d15395ab133a4433b3a.json` · 24,162 B（23.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a6c99a3abf06e2d1d590840__6a699d15395ab133a4433b3a/scenario-6a6c99a3abf06e2d1d590840__6a699d15395ab133a4433b3a.webm`（不入 git）

#### `scenario-6a6c99a3abf06e2d1d590840__6a6c3d8babf06e0e5f59083c`

![6a6c99a3abf06e2d1d590840 6a6c3d8babf06e0e5f59083c 操作录屏](/retrace-media/scenario-6a6c99a3abf06e2d1d590840__6a6c3d8babf06e0e5f59083c.webp)

- 操作：`scenario-6a6c99a3abf06e2d1d590840__6a6c3d8babf06e0e5f59083c` · 场景：`6a6c99a3abf06e2d1d590840__6a6c3d8babf06e0e5f59083c` · 场景集：`6a6c99a3abf06e2d1d590840` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 0 · 红绿灯 0 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 35.5s → 缩略 11.1s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a6c99a3abf06e2d1d590840__6a6c3d8babf06e0e5f59083c.webp`（480×300，69.7 KB）
- 导出：`6a6c99a3abf06e2d1d590840__6a6c3d8babf06e0e5f59083c.json` · 1,987 B（1.9 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a6c99a3abf06e2d1d590840__6a6c3d8babf06e0e5f59083c/scenario-6a6c99a3abf06e2d1d590840__6a6c3d8babf06e0e5f59083c.webm`（不入 git）

#### `scenario-6a6c99a3abf06e2d1d590840__6a6c3ea5abf06e7b4a59083d`

![6a6c99a3abf06e2d1d590840 6a6c3ea5abf06e7b4a59083d 操作录屏](/retrace-media/scenario-6a6c99a3abf06e2d1d590840__6a6c3ea5abf06e7b4a59083d.webp)

- 操作：`scenario-6a6c99a3abf06e2d1d590840__6a6c3ea5abf06e7b4a59083d` · 场景：`6a6c99a3abf06e2d1d590840__6a6c3ea5abf06e7b4a59083d` · 场景集：`6a6c99a3abf06e2d1d590840` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 44.8s → 缩略 11.8s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a6c99a3abf06e2d1d590840__6a6c3ea5abf06e7b4a59083d.webp`（480×300，68.6 KB）
- 导出：`6a6c99a3abf06e2d1d590840__6a6c3ea5abf06e7b4a59083d.json` · 2,524 B（2.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a6c99a3abf06e2d1d590840__6a6c3ea5abf06e7b4a59083d/scenario-6a6c99a3abf06e2d1d590840__6a6c3ea5abf06e7b4a59083d.webm`（不入 git）

#### `scenario-6a6c99a3abf06e2d1d590840__6a6c3f21abf06e3f1359083e`

![6a6c99a3abf06e2d1d590840 6a6c3f21abf06e3f1359083e 操作录屏](/retrace-media/scenario-6a6c99a3abf06e2d1d590840__6a6c3f21abf06e3f1359083e.webp)

- 操作：`scenario-6a6c99a3abf06e2d1d590840__6a6c3f21abf06e3f1359083e` · 场景：`6a6c99a3abf06e2d1d590840__6a6c3f21abf06e3f1359083e` · 场景集：`6a6c99a3abf06e2d1d590840` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 43.4s → 缩略 11.4s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a6c99a3abf06e2d1d590840__6a6c3f21abf06e3f1359083e.webp`（480×300，69.5 KB）
- 导出：`6a6c99a3abf06e2d1d590840__6a6c3f21abf06e3f1359083e.json` · 2,512 B（2.5 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a6c99a3abf06e2d1d590840__6a6c3f21abf06e3f1359083e/scenario-6a6c99a3abf06e2d1d590840__6a6c3f21abf06e3f1359083e.webm`（不入 git）

### 场景集 `6a803b6888402142a8986548`（11）

#### `scenario-6a803b6888402142a8986548__67d9397854cb7770116083c3`

![6a803b6888402142a8986548 67d9397854cb7770116083c3 操作录屏](/retrace-media/scenario-6a803b6888402142a8986548__67d9397854cb7770116083c3.webp)

- 操作：`scenario-6a803b6888402142a8986548__67d9397854cb7770116083c3` · 场景：`6a803b6888402142a8986548__67d9397854cb7770116083c3` · 场景集：`6a803b6888402142a8986548` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 0 · 红绿灯 1 · 事件 0 · 轨迹顶点 0 · 航点 2
- 时长：原始 43.8s → 缩略 11.5s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a803b6888402142a8986548__67d9397854cb7770116083c3.webp`（480×300，71.8 KB）
- 导出：`6a803b6888402142a8986548__67d9397854cb7770116083c3.json` · 2,498 B（2.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a803b6888402142a8986548__67d9397854cb7770116083c3/scenario-6a803b6888402142a8986548__67d9397854cb7770116083c3.webm`（不入 git）

#### `scenario-6a803b6888402142a8986548__67d93a3862b4726a078e9848`

![6a803b6888402142a8986548 67d93a3862b4726a078e9848 操作录屏](/retrace-media/scenario-6a803b6888402142a8986548__67d93a3862b4726a078e9848.webp)

- 操作：`scenario-6a803b6888402142a8986548__67d93a3862b4726a078e9848` · 场景：`6a803b6888402142a8986548__67d93a3862b4726a078e9848` · 场景集：`6a803b6888402142a8986548` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 1 · 红绿灯 1 · 事件 0 · 轨迹顶点 1 · 航点 2
- 时长：原始 1m6.3s → 缩略 11.6s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a803b6888402142a8986548__67d93a3862b4726a078e9848.webp`（480×300，73.8 KB）
- 导出：`6a803b6888402142a8986548__67d93a3862b4726a078e9848.json` · 5,238 B（5.1 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a803b6888402142a8986548__67d93a3862b4726a078e9848/scenario-6a803b6888402142a8986548__67d93a3862b4726a078e9848.webm`（不入 git）

#### `scenario-6a803b6888402142a8986548__687f5007426fdb27e445b857`

![6a803b6888402142a8986548 687f5007426fdb27e445b857 操作录屏](/retrace-media/scenario-6a803b6888402142a8986548__687f5007426fdb27e445b857.webp)

- 操作：`scenario-6a803b6888402142a8986548__687f5007426fdb27e445b857` · 场景：`6a803b6888402142a8986548__687f5007426fdb27e445b857` · 场景集：`6a803b6888402142a8986548` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 19 · 红绿灯 0 · 事件 0 · 轨迹顶点 19 · 航点 2
- 时长：原始 8m50.4s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a803b6888402142a8986548__687f5007426fdb27e445b857.webp`（480×300，100.6 KB）
- 导出：`6a803b6888402142a8986548__687f5007426fdb27e445b857.json` · 53,016 B（51.8 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a803b6888402142a8986548__687f5007426fdb27e445b857/scenario-6a803b6888402142a8986548__687f5007426fdb27e445b857.webm`（不入 git）

#### `scenario-6a803b6888402142a8986548__68807f68acb664b1d65609c2`

![6a803b6888402142a8986548 68807f68acb664b1d65609c2 操作录屏](/retrace-media/scenario-6a803b6888402142a8986548__68807f68acb664b1d65609c2.webp)

- 操作：`scenario-6a803b6888402142a8986548__68807f68acb664b1d65609c2` · 场景：`6a803b6888402142a8986548__68807f68acb664b1d65609c2` · 场景集：`6a803b6888402142a8986548` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 16 · 红绿灯 1 · 事件 1 · 轨迹顶点 23 · 航点 2
- 时长：原始 8m53.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a803b6888402142a8986548__68807f68acb664b1d65609c2.webp`（480×300，104.5 KB）
- 导出：`6a803b6888402142a8986548__68807f68acb664b1d65609c2.json` · 51,508 B（50.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a803b6888402142a8986548__68807f68acb664b1d65609c2/scenario-6a803b6888402142a8986548__68807f68acb664b1d65609c2.webm`（不入 git）

#### `scenario-6a803b6888402142a8986548__6880ae2cc034210021ff892e`

![6a803b6888402142a8986548 6880ae2cc034210021ff892e 操作录屏](/retrace-media/scenario-6a803b6888402142a8986548__6880ae2cc034210021ff892e.webp)

- 操作：`scenario-6a803b6888402142a8986548__6880ae2cc034210021ff892e` · 场景：`6a803b6888402142a8986548__6880ae2cc034210021ff892e` · 场景集：`6a803b6888402142a8986548` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 24 · 红绿灯 0 · 事件 0 · 轨迹顶点 24 · 航点 2
- 时长：原始 8m5.2s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a803b6888402142a8986548__6880ae2cc034210021ff892e.webp`（480×300，99.0 KB）
- 导出：`6a803b6888402142a8986548__6880ae2cc034210021ff892e.json` · 66,131 B（64.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a803b6888402142a8986548__6880ae2cc034210021ff892e/scenario-6a803b6888402142a8986548__6880ae2cc034210021ff892e.webm`（不入 git）

#### `scenario-6a803b6888402142a8986548__6880ae2cc034210021ff892f`

![6a803b6888402142a8986548 6880ae2cc034210021ff892f 操作录屏](/retrace-media/scenario-6a803b6888402142a8986548__6880ae2cc034210021ff892f.webp)

- 操作：`scenario-6a803b6888402142a8986548__6880ae2cc034210021ff892f` · 场景：`6a803b6888402142a8986548__6880ae2cc034210021ff892f` · 场景集：`6a803b6888402142a8986548` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 24 · 红绿灯 0 · 事件 0 · 轨迹顶点 24 · 航点 2
- 时长：原始 8m12.9s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a803b6888402142a8986548__6880ae2cc034210021ff892f.webp`（480×300，99.6 KB）
- 导出：`6a803b6888402142a8986548__6880ae2cc034210021ff892f.json` · 66,107 B（64.6 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a803b6888402142a8986548__6880ae2cc034210021ff892f/scenario-6a803b6888402142a8986548__6880ae2cc034210021ff892f.webm`（不入 git）

#### `scenario-6a803b6888402142a8986548__6880ae2cc034210021ff8930`

![6a803b6888402142a8986548 6880ae2cc034210021ff8930 操作录屏](/retrace-media/scenario-6a803b6888402142a8986548__6880ae2cc034210021ff8930.webp)

- 操作：`scenario-6a803b6888402142a8986548__6880ae2cc034210021ff8930` · 场景：`6a803b6888402142a8986548__6880ae2cc034210021ff8930` · 场景集：`6a803b6888402142a8986548` · 格式：`openscenario` · 状态：completed
- 引用地图：`xh_2025_gs_contest`
- 规模：障碍物 24 · 红绿灯 0 · 事件 0 · 轨迹顶点 24 · 航点 2
- 时长：原始 8m44.1s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a803b6888402142a8986548__6880ae2cc034210021ff8930.webp`（480×300，104.9 KB）
- 导出：`6a803b6888402142a8986548__6880ae2cc034210021ff8930.json` · 66,577 B（65.0 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a803b6888402142a8986548__6880ae2cc034210021ff8930/scenario-6a803b6888402142a8986548__6880ae2cc034210021ff8930.webm`（不入 git）

#### `scenario-6a803b6888402142a8986548__69d520a3b58e96002b6da07b`

![6a803b6888402142a8986548 69d520a3b58e96002b6da07b 操作录屏](/retrace-media/scenario-6a803b6888402142a8986548__69d520a3b58e96002b6da07b.webp)

- 操作：`scenario-6a803b6888402142a8986548__69d520a3b58e96002b6da07b` · 场景：`6a803b6888402142a8986548__69d520a3b58e96002b6da07b` · 场景集：`6a803b6888402142a8986548` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 3 · 红绿灯 0 · 事件 0 · 轨迹顶点 3 · 航点 2
- 时长：原始 2m55.1s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a803b6888402142a8986548__69d520a3b58e96002b6da07b.webp`（480×300，77.8 KB）
- 导出：`6a803b6888402142a8986548__69d520a3b58e96002b6da07b.json` · 10,978 B（10.7 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a803b6888402142a8986548__69d520a3b58e96002b6da07b/scenario-6a803b6888402142a8986548__69d520a3b58e96002b6da07b.webm`（不入 git）

#### `scenario-6a803b6888402142a8986548__69d520a3b58e96002b6da07c`

![6a803b6888402142a8986548 69d520a3b58e96002b6da07c 操作录屏](/retrace-media/scenario-6a803b6888402142a8986548__69d520a3b58e96002b6da07c.webp)

- 操作：`scenario-6a803b6888402142a8986548__69d520a3b58e96002b6da07c` · 场景：`6a803b6888402142a8986548__69d520a3b58e96002b6da07c` · 场景集：`6a803b6888402142a8986548` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 3 · 红绿灯 0 · 事件 0 · 轨迹顶点 3 · 航点 2
- 时长：原始 3m13.6s → 缩略 11.9s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a803b6888402142a8986548__69d520a3b58e96002b6da07c.webp`（480×300，80.9 KB）
- 导出：`6a803b6888402142a8986548__69d520a3b58e96002b6da07c.json` · 11,583 B（11.3 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a803b6888402142a8986548__69d520a3b58e96002b6da07c/scenario-6a803b6888402142a8986548__69d520a3b58e96002b6da07c.webm`（不入 git）

#### `scenario-6a803b6888402142a8986548__6a31693721269e001ddca12d`

![6a803b6888402142a8986548 6a31693721269e001ddca12d 操作录屏](/retrace-media/scenario-6a803b6888402142a8986548__6a31693721269e001ddca12d.webp)

- 操作：`scenario-6a803b6888402142a8986548__6a31693721269e001ddca12d` · 场景：`6a803b6888402142a8986548__6a31693721269e001ddca12d` · 场景集：`6a803b6888402142a8986548` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 38 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 2
- 时长：原始 10m42.0s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a803b6888402142a8986548__6a31693721269e001ddca12d.webp`（480×300，85.2 KB）
- 导出：`6a803b6888402142a8986548__6a31693721269e001ddca12d.json` · 50,557 B（49.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a803b6888402142a8986548__6a31693721269e001ddca12d/scenario-6a803b6888402142a8986548__6a31693721269e001ddca12d.webm`（不入 git）

#### `scenario-6a803b6888402142a8986548__6a31693721269e001ddca12e`

![6a803b6888402142a8986548 6a31693721269e001ddca12e 操作录屏](/retrace-media/scenario-6a803b6888402142a8986548__6a31693721269e001ddca12e.webp)

- 操作：`scenario-6a803b6888402142a8986548__6a31693721269e001ddca12e` · 场景：`6a803b6888402142a8986548__6a31693721269e001ddca12e` · 场景集：`6a803b6888402142a8986548` · 格式：`openscenario` · 状态：completed
- 引用地图：`Xh_2026_contest`
- 规模：障碍物 38 · 红绿灯 0 · 事件 0 · 轨迹顶点 2 · 航点 2
- 时长：原始 9m22.3s → 缩略 12.0s（8 fps，480×300，time-lapse）
- 缩略图：`/retrace-media/scenario-6a803b6888402142a8986548__6a31693721269e001ddca12e.webp`（480×300，88.0 KB）
- 导出：`6a803b6888402142a8986548__6a31693721269e001ddca12e.json` · 50,591 B（49.4 KB）
- 精确性：pass；diff.counts.semanticDiffs=0 · diff.counts.rawExtraDiffs=0 · diff.counts.jsonDiffs=0 · diff.counts.authoredModelDiffs=0
- 原始视频：本地 `.tmp/retrace-videos-raw/scenario-6a803b6888402142a8986548__6a31693721269e001ddca12e/scenario-6a803b6888402142a8986548__6a31693721269e001ddca12e.webm`（不入 git）

## 重新生成

```bash
# 1. 把原始 WebM 转成动画 WebP（需要带 libwebp_anim 的 ffmpeg，或 img2webp 回退）
pnpm media:retrace

# 2. 读取原始元数据、sidecar 与可选验证报告，重写本页
pnpm gallery:retrace
```

- 转换脚本（`scripts/convert-retrace-media.mjs`）支持断点续跑：默认跳过已转换且比源 WebM 新的输出，`--force` 强制重转，`--only <op>` 只转指定操作；输出 `docs/public/retrace-media/<op>.webp` 与同名 `.json` sidecar。
- 原始 WebM 与原始元数据都留在 `.tmp/`（已 gitignore），不要提交；提交到仓库的只有 `docs/public/retrace-media/*.webp`、同名 sidecar 与本页 Markdown。
