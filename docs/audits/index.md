---
title: 验证报告索引
description: Apollo Map Studio 的验证与能力评估报告入口，收录新资产能力审计、复刻验证记录，以及当前纯 UI 复刻与严格验证方法的说明。
---

# 验证报告 / Audits

本目录收录面向验收、能力评估与保真度验证的正式记录。当前验证方法为**纯 UI 输入**：

- 地图几何由真实界面绘制，非几何字段通过 Inspector 表单与 Toolbox 批量实体属性表写入；
- 场景通过语义表单、ScenarioPropertiesEditor 表单树与未知字段的逐字段 JSON 编辑完成；
- 不导入目标快照，也不粘贴整份 Raw JSON 模板；
- 验证器对非几何字段做严格比对，对几何坐标报告数值偏差。

::: warning 历史报告状态
下列带日期的历史复刻报告记录了早期基于精确地图快照与场景 Raw JSON 模板的流程及其结果，仅作为历史基线保留。当前纯 UI 流程的最终结果见 [全量纯 UI 复刻结果（2026-12-26）](./2026-12-26-pure-ui-retrace-results.md)。
:::

| 文档                                                                             | 内容                                                                                                                                               | 状态               |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| [全量纯 UI 复刻结果（2026-12-26）](./2026-12-26-pure-ui-retrace-results.md)      | 当前纯 UI 流程最终验收：16/16 地图 `nonGeometryDiffs=0`、实体集相等、几何缺失 0 并报告米制几何偏差；380/380 场景导出严格语义校验通过。             | 当前有效           |
| [新资产能力审计（2026-12-25）](./2026-12-25-new-assets-capability-audit.md)      | commit `ecc1689` 新增 10 张地图、11 个 2026CCF_决赛场景与 4 张既有地图元数据刷新：逐项能力判定、已落地修复、round-trip 结果与已知限制。            | 当前有效           |
| [从空白重绘 / 复刻全量结果（2026-12-25）](./2026-12-25-blank-retrace-results.md) | 第一轮几何/实体级重绘记录：16 张地图（0.25 m 下采样配方）与 20 个场景集 / 380 个场景的耗时、限制与复现命令；未校验道路分组、拓扑、属性与 overlap。 | 已取代（历史方法） |
| [全量精确复刻结果（2026-12-25）](./2026-12-25-exact-retrace-results.md)          | 快照辅助的逐字段精确复刻历史基线：16 张地图与 380 个场景与 0.25 m 下采样目标深度比对，并录制全部操作；依赖精确快照导入与 Raw JSON 模板。           | 已取代（历史方法） |

## 相关指南

- [精确复刻与验证指南](/guide/exact-retrace-and-verification) — 当前纯 UI 复刻流程、命令、环境变量与验收步骤。
- [地图下采样与批量属性编辑](/guide/map-downsampling-and-attributes) — Toolbox 0.25 m 下采样、`preserveDerived` 语义、批量实体属性表与 Inspector 控件。
- [精确复刻管线架构](/architecture/exact-retrace-pipeline) — 目标构建、真实 UI 绘制、属性补全、严格比较器与媒体流水线。
- [操作录屏](/guide/operation-videos) 与 [操作录屏画廊](/guide/retrace-gallery) — 操作录制、动画 WebP 转换与画廊。
- [exact-map-cli](/reference/exact-map-cli) 与 [复刻脚本参考](/reference/retrace-scripts) — 命令行参数与默认路径。
- [MapAttributesDialog](/api/components/map-attributes-dialog) — 批量实体属性对话框的接口与 TSV 格式。

## 英文入口

- [Verification Reports Index](/en/audits/)
