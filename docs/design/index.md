---
title: 设计入口
description: Apollo Map Studio 设计系统入口，汇总设计令牌、配色板、工作台布局与 Inspector 系统的视觉规范文档。
---

# 设计 / Design

设计章节描述 Apollo Map Studio 的视觉语言、工作台布局和设计令牌体系。令牌的注入机制与组件用法分别位于架构和参考章节。

## 视觉系统

| 主题           | 页面                                                      | 内容                                                     |
| -------------- | --------------------------------------------------------- | -------------------------------------------------------- |
| 设计令牌参考   | [design-tokens](../reference/design-tokens.md)            | 字体、字号、间距、圆角、阴影、动效与色彩令牌的定义与取值 |
| 配色板         | [color-palette](../reference/color-palette.md)            | `ams-*` 语义色、暗色变体与 Dockview 变量                 |
| 设计令牌架构   | [design-tokens（架构）](../architecture/design-tokens.md) | Tailwind 4 `@theme` 注入、令牌命名与消费方式             |
| 工作台布局     | [workspace-layout](../architecture/workspace-layout.md)   | 菜单栏、工具条、Activity Bar、Dockview 面板与状态栏结构  |
| Inspector 系统 | [inspector-system](../architecture/inspector-system.md)   | 属性表单的 schema、校验与布局约定                        |

## 设计原则

- **参数化优先** — 控制点、宽度与转弯类型是数据真相，GeoJSON 是渲染产物。
- **冷热分离** — 已提交几何由 Worker 编译，正在编辑的几何在主线程按帧渲染。
- **单一 FSM 控制器** — 交互事件统一经过 `editorMachine` 分发。
- **防腐适配** — UI 层不直接依赖 Apollo proto，统一通过 `entityOps` 访问。

## 相关文档

- [用户指南索引](/guide/) — 面向使用者的界面与工作流说明
- [架构入口](/architecture/) — 分层架构、渲染管线与状态管理
- [设计规格](/superpowers/) — 专题设计规格与验收基线
- [贡献指南](/contributing/) — 代码风格与提交约定
