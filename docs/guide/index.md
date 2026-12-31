---
title: 用户指南索引
description: Apollo Map Studio 用户指南入口与全站地图，覆盖入门、绘制、Inspector 属性编辑、拓扑、导入导出、下采样与批量属性、精确复刻验证、操作录屏与故障排查。
---

# 用户指南

本指南面向 Apollo Map Studio（AMS）的使用者：高精地图标注工程师、自动驾驶仿真工程师与路测车队运维人员。指南解释界面上的按钮、快捷键与工作流；实现细节见 [架构](/architecture/)、[API](/api/) 与 [参考](/reference/)。

::: tip 阅读顺序建议
首次使用建议按 **入门 → 绘制 → 属性 → 拓扑 → 导入导出 → 设置与快捷键 → 故障排查** 阅读。熟悉 QGIS 或 Photoshop 的读者可直接跳到 [菜单栏与工具条](./menubar-and-toolstrip.md) 与 [Inspector](./inspector.md)。
:::

## 快速开始

1. 运行 `pnpm dev` 启动编辑器。
2. 通过 `File → Import Apollo Map...` 导入一份 `.bin` 或 `.txt` 地图。
3. 选中一条 lane，在 Inspector 中修改属性，然后执行 `⌘S` 导出。

遇到问题时先查阅 [故障排查](./troubleshooting.md)。首次安装与桌面端配置见 [安装与启动](./installation.md)。

## 全站地图

下表按任务整理全部指南页面。英文页面位于 `docs/en/guide/`，两套文档保持相同的信息结构；侧边栏顶部可切换语言。

| 分类                  | 页面                                                               | 适合解决的问题                                                                           |
| --------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| **入门**              | [快速开始](./getting-started.md)                                   | 启动应用、认识工作区、完成一次导入与导出                                                 |
|                       | [安装与启动](./installation.md)                                    | 准备 Node、pnpm、Vite、Electron 与桌面打包环境                                           |
|                       | [离线激活](./license-activation.md)                                | 桌面端离线激活、机器码、过期与只读状态                                                   |
| **工作台**            | [菜单栏与工具条](./menubar-and-toolstrip.md)                       | 定位导入、导出、绘制与视图切换入口                                                       |
|                       | [Activity Bar 与面板](./activity-bar-and-panels.md)                | 使用 Layer Tree、Search、Inspector、Timeline 等侧边面板                                  |
|                       | [命令面板](./command-palette.md)                                   | 通过 `⌘K` / `Ctrl+K` 搜索并执行动作                                                      |
|                       | [设置](./settings.md)                                              | 调整地图中心、缩放、车道半宽、历史步数与渲染参数                                         |
| **绘制与几何**        | [绘制工具总览](./drawing-tools.md)                                 | 选择折线、Catmull-Rom、贝塞尔、圆弧、矩形、多边形工具                                    |
|                       | [车道绘制](./drawing-lanes.md)                                     | 从中心线创建 Lane，理解边界、半宽、邻接与路口关系                                        |
|                       | [编辑与吸附](./editing-and-snapping.md)                            | 移动点位、吸附端点、撤销重做并保持拓扑一致                                               |
|                       | [坐标系与投影](./coordinate-system.md)                             | 处理 WGS84、UTM、Apollo ENU 与 PROJ.4 配置                                               |
| **拓扑与元素**        | [拓扑总览](./topology.md)                                          | 理解 predecessor、successor、neighbor、self_reverse 的派生逻辑                           |
|                       | [拓扑与路口](./topology-and-junctions.md)                          | 处理路口多边形、车道端点、Junction 与 PNC Junction                                       |
|                       | [地图元素清单](./map-elements.md)                                  | 查看 Lane、Junction、Signal、Crosswalk 等元素的用途                                      |
| **Inspector 与属性**  | [Inspector 面板](./inspector.md)                                   | 编辑实体属性、边界类型、限速、拓扑引用与 Overlap 区间                                    |
|                       | [图层树](./layer-tree.md)                                          | 按实体类型浏览、选择、定位和组织地图元素                                                 |
| **0.25 m 复刻与验证** | [从空白手绘官方地图](./draw-map-from-blank.md)                     | 用 Toolbox 下采样目标与真实 UI 重绘地图几何，并写入非几何属性                            |
|                       | [地图下采样与批量属性编辑](./map-downsampling-and-attributes.md)   | Toolbox 道路点下采样、`preserveDerived` 语义、批量实体属性表（TSV）与 Inspector 控件总览 |
|                       | [精确复刻与验证指南](./exact-retrace-and-verification.md)          | 纯 UI 复刻流程：目标生成、真实 UI 绘制、非几何属性补全、严格验证与分片运行               |
|                       | [逐实体重绘步骤清单](./draw-map-from-blank-steps.md)               | demo / Straight / Parking / Curve 的逐实体按钮与坐标                                     |
|                       | [实战走查教程（地图 + 场景）](./tutorial-concrete-walkthroughs.md) | 4 张地图与 5 个场景的完整步骤与坐标                                                      |
|                       | [人工工作流顺序（先大后小）](./human-workflow-order.md)            | 地图先主路、连接、边界、小元素；场景先 Ego、动态、静态、灯与事件                         |
|                       | [错误率与恢复评估](./error-frequency-and-recovery.md)              | 模拟误点、错工具与提前提交，评估撤销与恢复路径                                           |
|                       | [全部地图重绘索引（16 张）](./retrace-maps/index.md)               | 全部地图的教程、配方与逐实体点击清单                                                     |
|                       | [从空白复刻场景](./reproduce-scenarios-from-blank.md)              | 新建空白场景、放置障碍与主车、配置红绿灯与事件、导出核对                                 |
|                       | [全部场景复刻索引（380 个）](./retrace-scenarios/index.md)         | 20 个场景集的逐场景步骤                                                                  |
|                       | [操作录屏](./operation-videos.md)                                  | Playwright 真实 UI 录屏、WebM 转动画 WebP 与画廊生成流水线                               |
|                       | [操作录屏画廊](./retrace-gallery.md)                               | 全部操作的动画 WebP 缩略图与验证状态                                                     |
| **导入导出**          | [导入概览](./import.md)                                            | 选择 `.bin`、`.txt`、`.pb.txt` 文件并完成首次导入                                        |
|                       | [导入深度](./importing.md)                                         | 投影补全、header 保留、类型恢复与导入失败排查                                            |
|                       | [导出概览](./export.md)                                            | 保存 base_map 二进制或文本格式，理解文件命名与选项                                       |
|                       | [导出深度](./exporting.md)                                         | 导出前的拓扑、Overlap、header、editor_meta 与 protobuf 处理                              |
| **快捷键与排错**      | [快捷键参考](./shortcuts.md)                                       | 全部快捷键、平台映射、场景模式快捷键与冲突处理                                           |
|                       | [快捷键别名](./keyboard-shortcuts.md)                              | 从 Photoshop、QGIS、VS Code 等工具迁移操作习惯                                           |
|                       | [故障排查](./troubleshooting.md)                                   | 定位 Worker、投影、撤销、许可证、导入导出与桌面包问题                                    |
| **验证与设计**        | [验证报告索引](/audits/)                                           | 能力审计、复刻验证方法与历史基线                                                         |
|                       | [设计入口](/design/)                                               | 设计令牌、配色板与工作台布局                                                             |

## 学习路径

### 路径 A：从零构建一张高精地图（约 2 小时）

```mermaid
flowchart LR
  A[Getting Started] --> B[安装与激活]
  B --> C[绘制车道<br/>Drawing Lanes]
  C --> D[设置宽度与类型<br/>Inspector]
  D --> E[创建路口<br/>Junctions]
  E --> F[导出 base_map.bin]
  F --> G[在 Apollo 中验证]
```

| 步骤          | 文档                                                 | 预计耗时 |
| ------------- | ---------------------------------------------------- | -------- |
| 1. 启动       | [快速开始](./getting-started.md)                     | 5 min    |
| 2. 激活许可证 | [离线激活](./license-activation.md)                  | 5 min    |
| 3. 学习元素   | [地图元素清单](./map-elements.md)                    | 15 min   |
| 4. 绘制       | [车道绘制](./drawing-lanes.md)                       | 30 min   |
| 5. 编辑属性   | [Inspector](./inspector.md)                          | 20 min   |
| 6. 拓扑       | [拓扑总览](./topology.md)                            | 20 min   |
| 7. 导出       | [导出概览](./export.md) → [导出深度](./exporting.md) | 15 min   |

### 路径 B：在已有地图上做局部修改（约 30 分钟）

1. 通过 [导入概览](./import.md) 与 [导入深度](./importing.md) 导入现有 `base_map.bin`。
2. 使用 [图层树](./layer-tree.md) 与 [Activity Bar 与面板](./activity-bar-and-panels.md#search) 定位目标实体。
3. 使用 [编辑与吸附](./editing-and-snapping.md) 修改控制点。
4. 在 [Inspector](./inspector.md) 中校正字段。
5. 通过 [导出概览](./export.md) 保留原 header，并按需重算 overlap。

### 路径 C：只读浏览（约 10 分钟）

熟悉 [菜单栏与工具条](./menubar-and-toolstrip.md)、[Activity Bar 与面板](./activity-bar-and-panels.md) 与 [命令面板](./command-palette.md) 即可。试用状态足以读图，无需激活码。

## 持久化配置

下表汇总指南中涉及的持久化键，便于在 `localStorage` 损坏或迁移机器时清理。所有键都带 `apollo-map-studio:` 前缀，由 `src/store/settingsStore.ts` 与 `WorkspaceLayout/dockviewLayout.ts` 写入。

| 键 / Key                                          | 写入位置                            | 类型   | 说明                       |
| ------------------------------------------------- | ----------------------------------- | ------ | -------------------------- |
| `apollo-map-studio:historyLimit`                  | `settingsStore.setHistoryLimit`     | number | zundo 撤销栈深度           |
| `apollo-map-studio:mapCenterLng` / `mapCenterLat` | `settingsStore.setMapCenter`        | number | 初始 MapLibre 经纬度中心   |
| `apollo-map-studio:mapZoom`                       | `settingsStore.setMapZoom`          | number | 初始缩放级别               |
| `apollo-map-studio:laneHalfWidth`                 | `settingsStore.setLaneHalfWidth`    | number | 默认 lane 半宽（m）        |
| `apollo-map-studio:laneArrowSpacing`              | `settingsStore.setLaneArrowSpacing` | number | 箭头符号间距（px）         |
| `apollo-map-studio:layout:drawing`                | `WorkspaceLayout/dockviewLayout.ts` | JSON   | 绘图模式 dockview 布局快照 |
| `apollo-map-studio:layout:scene`                  | 同上                                | JSON   | 场景模式布局快照           |
| `apollo-map-studio:sidebar:view`                  | `SidebarContext`                    | string | 上次激活的侧边栏视图 id    |

::: warning 桌面端许可证
桌面端（Electron）还会在用户数据目录下写入 `license.json` 与 `machine.bind`。激活信息不进入 `localStorage`。详情见 [离线激活](./license-activation.md)。
:::

## 设计原则

以下原则摘自项目 [DESIGN.md](https://github.com/SakuraPuare/apollo-map-studio/blob/main/DESIGN.md)，是理解交互行为的基础：

1. **参数化优先（Parametric first）** — 控制点、宽度、转弯类型是数据真相；GeoJSON 是渲染中间产物。
2. **冷热分离（Cold/hot split）** — 已提交实体由 Worker 编译；正在拖拽的几何由主线程 `setData` 渲染。
3. **FSM 单控制器** — 鼠标与键盘事件先经过 `editorMachine`，再分发到具体行为。
4. **防腐适配（R2）** — UI 层不直接导入 `apollo.proto`，统一通过 `src/core/entityOps.ts`。

## 相关文档

- [架构](/architecture/) — 分层架构、FSM、Worker 与状态管理
- [精确复刻管线架构](/architecture/exact-retrace-pipeline) — 下采样目标、纯 UI 复刻、严格比较器与媒体流水线
- [设计](/design/) — 视觉规范、`ams-*` 设计令牌与字体
- [参考](/reference/) — 类型、函数与协议级参考
- [exact-map-cli](/reference/exact-map-cli) 与 [复刻脚本参考](/reference/retrace-scripts) — 复刻命令行与媒体脚本
- [验证报告](/audits/) — 能力审计与复刻验证记录
- [设计规格](/superpowers/) — 专题设计规格
- [更新日志](/changelog) — 版本历史

## 文档使用建议

指南按用户任务组织，而不是按源码目录组织。

| 场景                 | 建议页面                                                                        |
| -------------------- | ------------------------------------------------------------------------------- |
| 不确定某个按钮作用   | 先看 [菜单栏与工具条](./menubar-and-toolstrip.md)，再看对应面板页面             |
| 导入后地图位置异常   | 查阅 [坐标系与投影](./coordinate-system.md) 与 [故障排查](./troubleshooting.md) |
| 编辑后拓扑不符合预期 | 查阅 [拓扑总览](./topology.md) 与 [拓扑与路口](./topology-and-junctions.md)     |
| 批量修改实体属性     | 查阅 [地图下采样与批量属性编辑](./map-downsampling-and-attributes.md)           |
| 准备交付 Apollo      | 先看 [导出概览](./export.md)，再看 [导出深度](./exporting.md)                   |

## 双语文档

中文站点位于 `/`，英文站点位于 `/en/`。两套文档保持相同的信息结构，并按语言习惯调整标题和表达方式。

| 入口                 | 说明                       |
| -------------------- | -------------------------- |
| [中文首页](/)        | 中文文档入口               |
| [English Home](/en/) | 英文文档入口               |
| 顶部语言切换         | 在同一主题下切换中英文站点 |
| 相对链接             | 同目录页面使用相对链接跳转 |

## 反馈渠道

| 类型     | 渠道                                |
| -------- | ----------------------------------- |
| 文档错误 | GitHub Issue with `docs:bug`        |
| 文档建议 | GitHub Discussion                   |
| 代码缺陷 | GitHub Issue with `bug`             |
| 安全问题 | 私信 maintainer                     |
| 商务合作 | `regulatory.whitefish.gdns@mask.me` |

## VitePress 站点结构

```
docs/
├── .vitepress/
│   ├── config.ts            ← nav / locales / markdown / build 配置
│   └── sidebars.ts          ← 侧边栏定义
├── api/                     ← 中文 API 文档
├── architecture/            ← 架构文档
├── audits/                  ← 验证报告
├── design/                  ← 视觉规范入口
├── guide/                   ← 中文用户指南（本目录）
├── reference/               ← 中文参考手册
├── recipes/                 ← 操作手册
├── contributing/            ← 贡献指南
├── superpowers/             ← 专题设计规格
└── en/                      ← 英文镜像
```

`vitepress build` 输出到 `docs/.vitepress/dist`；CI 在 `.github/workflows/docs.yml` 中部署到 GitHub Pages。

## 文档贡献

新增或修改指南时，从读者任务出发：先说明场景，再给步骤，最后补充字段含义和排错线索。引用源码时保持简短，仅作为验证入口。

1. 在中文和英文目录中同步更新同名页面。
2. 在 `docs/.vitepress/sidebars.ts` 中补齐侧边栏入口，必要时更新 `docs/.vitepress/config.ts` 的导航。
3. 用 `pnpm docs:dev` 预览页面结构。
4. 运行 `pnpm exec vitest run docs/.vitepress` 检查首页可达性，并用 `pnpm docs:build` 检查死链。

## 术语表

| 术语             | 含义                                                    |
| ---------------- | ------------------------------------------------------- |
| FSM              | 有限状态机，本项目特指 `editorMachine`                  |
| zundo            | Zustand 的 undo middleware                              |
| Action Registry  | 单一 ActionDef 数据源，驱动菜单、工具条、命令面板与键位 |
| Cold layer       | 已提交实体的 GeoJSON 渲染图层（Worker 编译）            |
| Hot layer        | 实时绘制中的临时几何图层（主线程 `setData`）            |
| ENU              | East-North-Up，Apollo 内部 2D 坐标                      |
| WGS84            | 经纬度（地球表面）                                      |
| PROJ.4           | 投影字符串规范                                          |
| Overlap          | 多个实体相交的约束 entity                               |
| Batch Attributes | Toolbox 批量实体属性表，以 TSV 编辑非几何字段           |

## 兼容性

| 模块                | 最小版本                  |
| ------------------- | ------------------------- |
| Chrome              | 130                       |
| Edge                | 130                       |
| Firefox             | 130                       |
| Safari              | 18                        |
| Electron            | 41                        |
| Apollo HD-map proto | 1.x（与 Apollo 9.0 兼容） |
| 推荐 Node 版本      | Node 22 LTS               |
| 推荐 pnpm           | 9.x                       |

## 命名规范

- 文件名小写并使用短横线：`menubar-and-toolstrip.md`
- 标题保持双语或与当前语言一致
- 章节标题面向任务，便于站内搜索
- 表格列名使用简洁名词（`Symptom / Cause / Fix`）
