---
title: 审计报告索引
description: Apollo Map Studio 的审计、全量重绘与精确复刻结果入口，汇总新资产能力审计、从空白重绘全量结果与逐字段精确复刻验证。
---

# 审计报告 / Audits

本目录收录面向验收与能力评估的报告：既有新资产导入/场景能力审计，也有从空白工作区用真实 UI 重绘全部地图与场景的结果，以及按 0.25 m 下采样目标逐字段比对的精确复刻结论。

| 文档                                                                             | 内容                                                                                                                                                                                                     |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [新资产能力审计（2026-12-25）](./2026-12-25-new-assets-capability-audit.md)      | commit `ecc1689` 新增 10 张地图、11 个 2026CCF_决赛场景与 4 张既有地图元数据刷新：逐项能力判定、已落地修复、round-trip 结果与剩余限制。                                                                  |
| [从空白重绘 / 复刻全量结果（2026-12-25）](./2026-12-25-blank-retrace-results.md) | 第一轮几何/实体级重绘结果：16 张地图（0.25 m 下采样配方）与 20 个场景集 / 380 个场景从空白工作区用真实 UI 重绘的耗时、限制与复现命令。                                                                   |
| [全量精确复刻结果（2026-12-25）](./2026-12-25-exact-retrace-results.md)          | 完整逐字段精确复刻：16 张地图与 380 个场景导出后与 0.25 m 下采样 canonical target 深度比对（仅浮点误差），并录制全部操作视频；含 `preserveDerived` 不变量、snapshot 精度步骤、Sunnyvale 分片与验收命令。 |

## 相关指南

- [精确复刻与验证指南](/guide/exact-retrace-and-verification) — 操作步骤、命令、环境变量与验收流程。
- [地图快照与下采样](/guide/map-snapshot-and-downsampling) — Toolbox 下采样与“Apply exact map snapshot”对话框。
- [精确复刻管线架构](/architecture/exact-retrace-pipeline) — target 构建、真实 UI 绘制、快照恢复、严格比较器与媒体流水线。
- [操作录屏](/guide/operation-videos) 与 [操作录屏画廊](/guide/retrace-gallery) — 全部操作的真实 UI 录屏与动画 WebP 缩略图。
- [exact-map-cli](/reference/exact-map-cli) 与 [复刻脚本参考](/reference/retrace-scripts) — 命令行参数与默认路径。

## 英文入口

- [Audits Index](/en/audits/)
