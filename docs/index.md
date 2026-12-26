---
layout: home

hero:
  name: Apollo Map Studio
  text: Apollo HD 地图编辑器
  tagline: 面向 Apollo 自动驾驶平台 base_map 的导入、可视化、几何编辑、拓扑派生、Overlap 重算与 protobuf 往返导出工具，支持 Web 与 Electron 桌面双端。
  image:
    src: /logo.svg
    alt: Apollo Map Studio
  actions:
    - theme: brand
      text: 快速开始
      link: /guide/getting-started
    - theme: alt
      text: 导入第一张地图
      link: /guide/import
    - theme: alt
      text: 架构总览
      link: /architecture/overview
    - theme: alt
      text: GitHub
      link: https://github.com/SakuraPuare/apollo-map-studio

features:
  - title: 完整的 Apollo 元素覆盖
    details: 支持 Lane、Junction、PNC Junction、ParkingSpace、Crosswalk、Signal、StopSign、SpeedBump、YieldSign、ClearArea、Boundary 与 Region 等全量 base_map 实体的可视化编辑；Inspector 表单覆盖边界类型、采样点、拓扑引用、Overlap 与地图元数据。

  - title: 绘制与几何编辑
    details: 提供折线、Catmull-Rom、Bezier、圆弧、旋转矩形与多边形工具，支持点击绘制、Enter 提交、控制点拖拽、吸附对齐与多选批量移动；数值化几何点编辑器支持逐点坐标编辑、增删点与闭合环处理。

  - title: 拓扑与 Overlap 派生
    details: 基于车道端点重合、几何相邻、反向孪生与路口多边形相交规则，自动重算 predecessor、successor、neighbor、self_reverse、junction_id 与 overlap_id；增量管线只重算受影响子集，并保留用户覆盖、官方 ID 与既有区间。

  - title: Apollo 往返 IO
    details: 支持 .bin、.txt、.pb.txt 三种 protobuf 编码的导入与导出，保留 header、投影、bounds 与未编辑字段；导出时可选择是否写入 editor_meta。

  - title: 工作台与 Inspector
    details: 由菜单栏、工具条、Activity Bar、可重置 Dockview 布局、Outline、Layer Tree、Search、Inspector、Timeline 与状态栏组成；面板可拖拽、停靠与浮动，属性表单覆盖 lane、road、junction、overlap、signal、停车位等实体。

  - title: 冷热分层渲染
    details: Cold Layer 在 Web Worker 中维护空间索引、装饰缓存与 RBush；Hot Layer 在主线程按帧重算实时预览；增量装饰只重渲受影响车道。

  - title: Web 与桌面双形态
    details: 开发期使用 Vite Dev Server 的 Web 编辑器；Electron 桌面壳支持 Linux AppImage、macOS DMG 与 Windows NSIS 打包，内置离线机器绑定授权与只读降级。

  - title: 场景编辑与回放
    details: 场景模式提供语义表单、ScenarioPropertiesEditor 表单树（含扩展块与评分配置）与未知字段的逐字段 JSON 编辑；支持车道跟随、静态障碍避让与触发动作回放。

  - title: 0.25 m 下采样与批量属性
    details: Toolbox 道路点下采样在保留拓扑、属性与 overlap 的前提下减少曲线点数；批量实体属性表以 TSV 编辑 lane、road、overlap、signal 与 line 等字段，并原子应用与整体撤销。

  - title: 纯 UI 复刻与严格验证
    details: 地图从空白工作区通过真实界面绘制几何，非几何字段通过 Inspector 与批量属性表写入；场景通过语义 UI 与表单树复刻。验证器对非几何字段做严格比对，并对几何坐标报告数值偏差。

  - title: 操作录屏与画廊
    details: 每个地图与场景操作均由 Playwright 通过真实 UI 录制，录制时收起左侧栏并让相机跟随当前实体；原始 WebM 经 ffmpeg 转为动画 WebP，并自动生成操作录屏画廊。

  - title: 完整 CI 流水线
    details: typecheck、ESLint、Prettier 与 Vitest 随每次改动运行；benchmark 与预算护栏按周期执行；文档构建检查死链与首页可达性。
---

<div class="vp-doc" style="max-width: 1152px; margin: 4rem auto 0; padding: 0 2rem;">

## 文档地图

按目标选择入口；完整页面清单见 [用户指南索引](/guide/)。

| 目标                          | 起点                                                                                                                                                     |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 第一次接触 / 全站指南索引     | [用户指南索引](/guide/) · [快速开始](/guide/getting-started)                                                                                             |
| 导入、编辑属性与导出 base_map | [导入地图](/guide/import) → [导入深度](/guide/importing) · [Inspector 面板](/guide/inspector) · [导出概览](/guide/export) → [导出深度](/guide/exporting) |
| 在地图上绘制车道与连接        | [绘制工具](/guide/drawing-tools) → [车道绘制](/guide/drawing-lanes) · [编辑与吸附](/guide/editing-and-snapping)                                          |
| 理解坐标系、拓扑与快捷键      | [坐标系统指南](/guide/coordinate-system) · [拓扑总览](/guide/topology) · [拓扑与路口](/guide/topology-and-junctions) · [快捷键参考](/guide/shortcuts)    |
| 0.25 m 下采样与批量属性编辑   | [地图下采样与批量属性](/guide/map-downsampling-and-attributes)                                                                                           |
| 从空白手绘官方地图            | [从空白手绘官方地图](/guide/draw-map-from-blank) · [逐实体重绘步骤](/guide/draw-map-from-blank-steps) · [全部地图重绘索引](/guide/retrace-maps/)         |
| 从空白复刻场景                | [从空白复刻场景](/guide/reproduce-scenarios-from-blank) · [全部场景复刻索引](/guide/retrace-scenarios/)                                                  |
| 精确复刻与严格验证            | [精确复刻与验证指南](/guide/exact-retrace-and-verification) · [验证报告索引](/audits/)                                                                   |
| 操作录屏与画廊                | [操作录屏](/guide/operation-videos) · [操作录屏画廊](/guide/retrace-gallery)                                                                             |
| 二次开发架构与源码            | [架构入口](/architecture/) · [架构总览](/architecture/overview) · [精确复刻管线](/architecture/exact-retrace-pipeline)                                   |
| API 与模块契约                | [API 总览](/api/) · [MapAttributesDialog](/api/components/map-attributes-dialog) · [Toolbox Geometry Tools](/api/core/toolbox-geometry-tools)            |
| 共享包与宿主接入              | [Map packages（core / viewer）](/packages)                                                                                                               |
| 参考查表与复刻工具            | [Reference 总览](/reference/) · [exact-map-cli](/reference/exact-map-cli) · [复刻脚本参考](/reference/retrace-scripts)                                   |
| 添加新动作 / 工具 / 元素      | [操作手册](/recipes/) · [新增动作](/recipes/adding-a-new-action)                                                                                         |
| 贡献代码、测试与 PR           | [贡献指南](/contributing/) · [开发环境](/contributing/development-setup) · [测试规范](/contributing/testing)                                             |
| 验证报告与能力审计            | [验证报告索引](/audits/)                                                                                                                                 |
| 视觉规范与设计令牌            | [设计入口](/design/)                                                                                                                                     |
| 专题设计规格                  | [设计规格](/superpowers/)                                                                                                                                |
| 桌面端激活授权                | [离线激活](/guide/license-activation)                                                                                                                    |

## 关键概念速查

- **base_map** — Apollo HD 地图的源数据格式，本工具的输入与输出基准。
- **MapEntity** — 编辑器内部的统一实体抽象，由 `entityOps` 屏蔽 Apollo proto 细节。
- **Cold / Hot Layer** — 已提交几何（冷）与正在拖动或绘制的几何（热）使用不同渲染管线。
- **FSM** — XState 5 有限状态机 `editorMachine`，是交互状态的单一来源。
- **Junction Graph** — 描述车道端点拓扑依赖的图结构，用于增量装饰重算。
- **Overlap** — 几何重叠元素之间的 N : N 引用关系，例如 lane × signal、lane × crosswalk。
- **Batch Attributes** — Toolbox 批量实体属性表，以 TSV 形式编辑非几何字段并按行原子应用。

## 版本与许可

- **当前版本**：`v1.0.0`
- **License**：[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)
- **English Documentation**：[English](/en/)
- **变更日志**：[Changelog](/changelog)

</div>
