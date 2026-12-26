# 架构入口

架构章节的规范入口是 [架构总览](./overview.md)。本页提供按主题分组的文档导航，并保留指向
`/architecture/` 的旧链接与概览型交叉引用。

## 核心架构

- [架构总览](./overview.md) — 系统分层、关键数据流与模块地图。
- [分层架构](./layered-architecture.md) — `components → hooks → store → lib → core` 的依赖方向。
- [状态管理](./state-management.md) — Zustand store 所有权、zundo 历史栈与事务边界。
- [FSM 设计](./fsm-design.md) — 绘制状态机、guard 与 post-snapshot 提交协议。
- [Action Registry](./action-registry.md) — action 定义、分发与命令面板/快捷键映射。
- [Map Event Router](./map-event-router.md) — 画布事件派发与 FSM/store 协同。
- [场景选择与编辑手柄](./scene-selection.md) — 选中、悬停与手柄交互规则。

## 渲染与几何

- [渲染管线](./rendering.md) — MapLibre source 组织、冷热分层与帧调度。
- [冷热分层](./cold-hot-layers.md) — cold/hot layer 的数据流与增量更新。
- [空间索引](./spatial-index.md) — RBush 索引、worker 同步与命中测试。
- [几何引擎](./geometry-engine.md) — 曲线编译、投影、插值与校验。
- [Derive 引擎](./derive-engine.md) — 拓扑、边界与 Overlap 派生规则。
- [Overlap 派生](./overlap-derivation.md) — Overlap 计算与用户覆盖机制。
- [Junction Graph](./junction-graph.md) / [Junction Stitching](./junction-stitching.md) — 路口图与缝合算法。

## 数据与 I/O

- [导出引擎](./export-engine.md) — Apollo 文本/二进制导出、header 与 `editor_meta`。
- [Worker 协议](./worker-protocol.md) — 主线程与 spatial/overlap/IO worker 的消息协议。
- [Anti-corruption Layer](./anti-corruption.md) — proto 感知逻辑与编辑器实体之间的边界。
- [Inspector 系统](./inspector-system.md) / [Inspector Schema](./inspector-schema.md) — 表单 schema 与编辑控件。

## 工作区与工程化

- [工作区布局](./workspace-layout.md) — Dockview 面板、持久化与响应式布局。
- [长耗时操作设计规范](./long-running-tasks.md) — 进度、ETA、可取消与协作式分片。
- [测试策略](./testing-strategy.md) — 单测、E2E、bench 与回归约定。
- [构建与打包](./build-and-bundle.md) — Vite/Electron 构建与产物。
- [技术栈](./tech-stack.md) — 依赖选型与约束。
- [设计令牌](./design-tokens.md) — `ams-*` token 与主题注入。
- [License 系统](./license-system.md) — 激活、校验与离线时钟保护。
- [Electron 集成](./electron-integration.md) — 主进程、preload 与 IPC。

## 精确复刻

- [精确复刻流水线](./exact-retrace-pipeline.md) — 目标生成、`preserveDerived`、批量属性、严格非几何比对与几何偏差、场景表单树、录屏与媒体流水线。
- [长耗时操作设计规范](./long-running-tasks.md) — 目标生成、Toolbox 下采样与全量 Overlap 等耗时操作的约定。

## 兼容页面

以下页面保留用于旧链接与专题检索：

- [Layering](./layering.md)
- [Anti-corruption Layer（详版）](./anti-corruption-layer.md)
- [Cold Layer](./cold-layer.md)
- [Rendering Pipeline](./rendering-pipeline.md)
- [Entity Ops](./entityops.md)
