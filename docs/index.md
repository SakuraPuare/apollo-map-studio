---
layout: home

hero:
  name: Apollo Map Studio
  text: Apollo HD 地图编辑器
  tagline: 面向 Apollo 自动驾驶平台 base_map 的导入、可视化、几何编辑、拓扑派生、Overlap 重算与二进制 / 文本 protobuf 导出工具，支持 Web 与 Electron 桌面双端。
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
  - icon: 🗺️
    title: 完整的 Apollo 元素覆盖
    details: 支持 Lane、Junction、PNC Junction、ParkingSpace、Crosswalk、Signal、StopSign、SpeedBump、YieldSign、ClearArea、Boundary 与 Region 等全量 base_map 实体的可视化编辑。

  - icon: ✏️
    title: 强大的绘制工具集
    details: 折线、Catmull-Rom、Bezier、圆弧、旋转矩形、多边形等几何工具一应俱全；点击绘制、双击/回车提交、控制点拖拽、Alt 键滑动切换、中心拖拽、多目标对齐与吸附无缝衔接。

  - icon: 🔗
    title: 拓扑自动派生
    details: 基于车道端点重合、几何相邻、反向孪生与 junction 多边形相交规则，自动重算 predecessor、successor、neighbor、self_reverse 与 junction_id；增量更新只重算受影响子集。

  - icon: 🧬
    title: Overlap 关系重算
    details: 导入、编辑与导出阶段按几何事实维护 overlap_id；lane 与 crosswalk 的 region overlap 支持在 Inspector 中钉住，避免误删。

  - icon: 📦
    title: Apollo 往返 IO
    details: 支持 .bin / .txt / .pb.txt 三种 protobuf 编码导入导出，保留导入 map 的 header、投影信息与未直接编辑字段，确保跨工具往返无损。

  - icon: 🪟
    title: Photoshop 风格工作台
    details: 由菜单栏、工具条、Activity Bar、可重置 Dockview 布局、Outline、Layer Tree、Search、Inspector、Timeline 与状态栏构成；面板可任意拖拽、停靠与浮动。

  - icon: ⚡
    title: 冷热分层渲染
    details: Cold Layer 在 Web Worker 中维护空间索引、装饰缓存与 RBush；Hot Layer 在主线程按帧重算实时绘制预览。Phase E 增量装饰只重渲受影响 lane。

  - icon: 🖥️
    title: Web 与桌面双形态
    details: 开发期使用 Vite Dev Server 的 Web 编辑器；通过 Electron 命令一键启动桌面壳，并跨平台打包 Linux AppImage、macOS DMG、Windows NSIS 安装包。

  - icon: 🔑
    title: 离线机器绑定授权
    details: 桌面构建内置离线激活流程，与机器指纹绑定；未处于可编辑授权态时编辑动作被 editableGuard 统一拦截。

  - icon: 🧠
    title: XState 5 有限状态机
    details: editorMachine 是编辑器交互的唯一真理源，覆盖 idle / drawing / editing 等状态，与 useDrawCommit、useActionDispatcher 共同保证 undo/redo 与 mid-draw cancel 的一致性。

  - icon: 🧱
    title: 严格分层与防腐
    details: components → hooks → store → lib → core 单向依赖；entityOps 防腐层屏蔽 Apollo proto v2 升级风险，UI 层只感知抽象的 MapEntity 概念。

  - icon: 🧪
    title: 完整 CI 流水线
    details: typecheck、ESLint、Prettier、Vitest 单测每次都跑；benchmark + budget guard 每 20 个 commit 跑一次。pre-commit 通过 husky + lint-staged 强约束。

  - icon: 🎯
    title: 精确 0.25 m 复刻与验证
    details: 用 Toolbox 下采样得到 0.25 m canonical target，从空白工作区用真实 UI 逐条绘制，再通过精确地图快照恢复被像素量化的坐标、ID、属性、拓扑与 overlap；导出后按严格 protobuf 深度比对（仅浮点误差），16/16 地图与 380/380 场景全部通过。

  - icon: 📐
    title: 地图快照与下采样
    details: Toolbox「道路点下采样」只减少曲线点数量并保留拓扑/属性/overlap（preserveDerived）；「Apply exact map snapshot…」对话框可将精确目标快照载入当前工作区，补齐 GUI 鼠标绘制无法达到的逐字段精度。

  - icon: 🎬
    title: 全量操作录屏与画廊
    details: 每张地图与每个场景复刻操作都由真实 UI 录制；403 段原始 WebM 仅在本机保留，文档站展示压缩后的动画 WebP 缩略图与精确性验证状态。
---

<div class="vp-doc" style="max-width: 1152px; margin: 4rem auto 0; padding: 0 2rem;">

## 文档地图

按你的目标找入口；完整页面清单也可从 [用户指南索引](/guide/) 进入。

| 你想做什么                    | 起点                                                                                                                                                     |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 第一次接触 / 全站指南索引     | [用户指南索引](/guide/) · [快速开始](/guide/getting-started)                                                                                             |
| 导入、编辑属性与导出 base_map | [导入地图](/guide/import) → [导入深度](/guide/importing) · [Inspector 面板](/guide/inspector) · [导出概览](/guide/export) → [导出深度](/guide/exporting) |
| 在地图上绘制车道与连接        | [绘制工具](/guide/drawing-tools) → [车道绘制](/guide/drawing-lanes) · [编辑与吸附](/guide/editing-and-snapping)                                          |
| 理解坐标系、拓扑与快捷键      | [坐标系统指南](/guide/coordinate-system) · [拓扑总览](/guide/topology) · [拓扑与路口](/guide/topology-and-junctions) · [快捷键参考](/guide/shortcuts)    |
| 0.25 m 下采样与精确地图快照   | [地图快照与下采样](/guide/map-snapshot-and-downsampling)                                                                                                 |
| 从空白手绘官方地图            | [从空白手绘官方地图](/guide/draw-map-from-blank) · [逐实体重绘步骤](/guide/draw-map-from-blank-steps) · [全部地图重绘索引](/guide/retrace-maps/)         |
| 从空白复刻场景                | [从空白复刻场景](/guide/reproduce-scenarios-from-blank) · [全部场景复刻索引](/guide/retrace-scenarios/)                                                  |
| 精确复刻与逐字段验证          | [精确复刻与验证指南](/guide/exact-retrace-and-verification) · [全量精确复刻结果](/audits/2026-12-25-exact-retrace-results)                               |
| 看操作录屏与回放              | [操作录屏](/guide/operation-videos) · [操作录屏画廊](/guide/retrace-gallery)                                                                             |
| 二次开发架构与源码            | [架构入口](/architecture/) · [架构总览](/architecture/overview) · [精确复刻管线](/architecture/exact-retrace-pipeline)                                   |
| API 与模块契约                | [API 总览](/api/) · [MapSnapshotDialog](/api/components/map-snapshot-dialog) · [Toolbox Geometry Tools](/api/core/toolbox-geometry-tools)                |
| 参考查表与复刻工具            | [Reference 总览](/reference/) · [exact-map-cli](/reference/exact-map-cli) · [复刻脚本参考](/reference/retrace-scripts)                                   |
| 添加新动作 / 工具 / 元素      | [操作手册](/recipes/) · [新增动作](/recipes/adding-a-new-action)                                                                                         |
| 贡献代码、测试与 PR           | [贡献指南](/contributing/) · [开发环境](/contributing/development-setup) · [测试规范](/contributing/testing)                                             |
| 审计报告与全量结果            | [审计报告索引](/audits/)                                                                                                                                 |
| 视觉规范与设计令牌            | [设计入口](/design/)                                                                                                                                     |
| 专题设计规格                  | [设计规格](/superpowers/)                                                                                                                                |
| 桌面端激活授权                | [离线激活](/guide/license-activation)                                                                                                                    |

## 关键概念速查

- **base_map** — Apollo HD 地图的源数据格式，本工具的输入与输出基准。
- **MapEntity** — 编辑器内部的统一实体抽象，由 `entityOps` 屏蔽 Apollo proto 细节。
- **Cold / Hot Layer** — 已提交几何（冷）与正在拖动 / 绘制的几何（热）分别用不同管线渲染。
- **FSM** — XState 5 有限状态机 `editorMachine`，是交互的唯一真理源。
- **Junction Graph** — 描述车道端点拓扑依赖的图结构，用于增量装饰重算。
- **Overlap** — 几何上重叠的元素之间的 N : N 引用关系，例如 lane × signal、lane × crosswalk。

## 项目阶段

- **当前版本**：`v1.0.0` — 已发布。
- **License**：[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)。
- **English Docs**：[English documentation](/en/) 。
- **变更日志**：[Changelog](/changelog)。

</div>
