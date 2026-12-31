---
title: Reference 总览
description: 'Apollo Map Studio Reference 章节入口：协议、类型、枚举、性能预算、CI、设计令牌与精确复刻工具参考。'
---

# Reference 总览

Reference 章节是 Apollo Map Studio 的权威检索表，记录字段、类型、枚举、常量、报告 schema
与脚本参数的精确含义。概念讲解与操作步骤位于 [Guide](/guide/getting-started)，设计动机位于
[Architecture](/architecture/overview)，函数级调用位于 [API](/api/)。

::: tip 本章节约定

- 数值、类型与字段定义以源文件为准，页面中标注来源路径。
- Reference 描述当前主分支状态，不记录临时实验或未发布行为。
- 每个中文页面都有对应的 [English mirror](/en/reference/) 镜像，修改时需同步更新。
  :::

## 快速查表

| 需求                                         | 页面                                                                              |
| -------------------------------------------- | --------------------------------------------------------------------------------- |
| 查找项目术语与 Apollo 概念                   | [Glossary 术语表](/reference/glossary)                                            |
| 核对 Apollo 文本/二进制字段                  | [Proto Schema](/reference/proto-schema) + [Apollo Types](/reference/apollo-types) |
| 查找枚举下拉选项与 proto 数值映射            | [Enum Mappings](/reference/enum-mappings)                                         |
| 了解性能预算与 bench 门禁                    | [Benchmark Budgets](/reference/benchmark-budgets)                                 |
| 排查 CI job / workflow                       | [CI Pipeline](/reference/ci-pipeline)                                             |
| 选择语义色 token                             | [Color Palette](/reference/color-palette)                                         |
| 核对字体、间距、圆角、阴影 token             | [Design Tokens](/reference/design-tokens)                                         |
| 生成绘制配方 / 校验地图导出 / 解读精确性报告 | [exact-map-cli 参考](./exact-map-cli.md)                                          |
| 录制复刻视频 / 转 WebP / 生成复刻画廊        | [retrace 脚本参考](./retrace-scripts.md)                                          |

## 页面索引

| 页面                                              | 内容                                                                                                                                                                                                | 适用场景                                                              |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| [Glossary 术语表](/reference/glossary)            | base_map、Cold/Hot Layer、FSM、Junction Graph、MapEntity、Anti-corruption Layer、RBush、MGRS、UTM 等术语。                                                                                          | 阅读架构文档、排查字段语义。                                          |
| [Proto Schema](/reference/proto-schema)           | `src/proto/` 下全部 `.proto` 文件，包括 `basic_msgs/geometry.proto`、`map_msgs/*.proto`、`editor/editor_meta.proto` 的 message 与字段。                                                             | 校对 Apollo 二进制 round-trip、设计新元素时确认字段编号。             |
| [Apollo Types](/reference/apollo-types)           | `src/types/apollo.ts` 中每个 `export` 的 TypeScript 类型与接口。                                                                                                                                    | 代码内类型查找、编写 Inspector 表单前确认字段名。                     |
| [Enum Mappings](/reference/enum-mappings)         | `src/utils/enumLabels.ts` 中所有枚举：proto 数值 ↔ 字符串字面量 ↔ 可读标签。                                                                                                                        | UI 显示语义对照、生成下拉菜单选项。                                   |
| [Benchmark Budgets](/reference/benchmark-budgets) | `scripts/bench-budgets.json` 中每条 bench 名称、p99 上限、所在文件与衡量目标。                                                                                                                      | 调查 CI perf 失败、制定性能优化目标。                                 |
| [CI Pipeline](/reference/ci-pipeline)             | `.github/workflows/ci.yml` 与 `docs-preview.yml` 的 job、step、env 与 trigger。                                                                                                                     | 排查 CI 失败、增加新 job、理解 release 流程。                         |
| [Color Palette](/reference/color-palette)         | `src/index.css` 中的 `ams-*` 色彩 token，含语义角色与暗色版本。                                                                                                                                     | 编写新组件时挑选语义色、保证视觉一致性。                              |
| [Design Tokens](/reference/design-tokens)         | 字体（Syne / JetBrains Mono）、间距、圆角、阴影、动效 token，并交叉链接色彩 token。                                                                                                                 | 新增视觉规范、对齐设计语言。                                          |
| [exact-map-cli 参考](./exact-map-cli.md)          | `scripts/exact-map-cli.mjs` 的 `build-recipes` / `verify` / `target-summary` 子命令、参数默认值、目标/导出/报告布局、`draw.json` / `attributes.json` schema、严格非几何比较与几何偏差规则、退出码。 | 生成配方与属性表、校验地图导出、排查差异、解读 `map-exactness.json`。 |
| [retrace 脚本参考](./retrace-scripts.md)          | `record-exact-videos.mjs`、`convert-retrace-media.mjs`、`build-retrace-gallery.mjs` 的全部参数/环境变量、录制布局、续跑/并行、ffmpeg 要求与输出布局。                                               | 录制全量操作视频、转动画 WebP、生成复刻画廊与校验报告。               |

## 章节边界

| 内容                  | Reference     | Architecture | API            |
| --------------------- | ------------- | ------------ | -------------- |
| 字段精确定义          | 收录          | 引用         | —              |
| 设计动机 / 为什么     | —             | 收录         | —              |
| 函数签名 / 调用方式   | —             | —            | 收录           |
| 流程图                | 必要时        | 主要位置     | —              |
| 行号 / 源码引用       | 收录          | 按需         | 收录           |
| 性能数据与报告 schema | 收录          | —            | —              |
| 示例代码              | 类型/工具用法 | 系统级示例   | 函数/hook 调用 |

## 阅读路径

### 新加入的工程师

1. [Glossary 术语表](/reference/glossary) — 熟悉项目与 Apollo 名词。
2. [Apollo Types](/reference/apollo-types) — 获取 TypeScript 类型全景。
3. [Proto Schema](/reference/proto-schema) — 对照 wire 字节定义。
4. [架构总览](/architecture/overview) — 进入架构章节。

### 数据保真与协议对接

1. [Proto Schema](/reference/proto-schema) — 以 `.proto` 为准。
2. [Apollo Types](/reference/apollo-types) — 检查 TypeScript 是否遗漏 `optional`。
3. [Enum Mappings](/reference/enum-mappings) — 校验枚举 round-trip。
4. [导出引擎](/architecture/export-engine) 与 [Worker 协议](/architecture/worker-protocol) — 了解实现细节。

### 精确复刻与校验

1. [exact-map-cli 参考](./exact-map-cli.md) — 子命令、容差、报告字段。
2. [retrace 脚本参考](./retrace-scripts.md) — 录屏、媒体转换与画廊。
3. [精确复刻流水线](/architecture/exact-retrace-pipeline) — 不变量与失败模式。

### 性能与工程化

1. [Benchmark Budgets](/reference/benchmark-budgets) — 性能护栏。
2. [CI Pipeline](/reference/ci-pipeline) — 失败定位。
3. [冷热分层](/architecture/cold-hot-layers) — 性能模型。

### UI 与设计系统

1. [Color Palette](/reference/color-palette) — 色彩语义。
2. [Design Tokens](/reference/design-tokens) — 字体、间距、圆角、阴影。
3. [设计令牌（架构视角）](/architecture/design-tokens) — Tailwind 4 `@theme` 注入机制。

## 维护约定

1. 编辑前先阅读对应源文件，确认字段名、类型与行号。
2. 中文页改动同步镜像到 [/en/reference/](/en/reference/) 同名页面。
3. 保留可点击的源码引用（例如 `src/utils/enumLabels.ts:47-55`）。
4. Reference 只描述当前主分支行为，不记录临时实验或未发布计划。
5. 本地运行 `pnpm docs:build` 检查死链与编译错误。

## 源文件反查表

| 源文件变更                             | 需要同步更新                                                                                                                |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `src/proto/**/*.proto`                 | [Proto Schema](/reference/proto-schema)、[Apollo Types](/reference/apollo-types)、[Enum Mappings](/reference/enum-mappings) |
| `src/types/apollo.ts`                  | [Apollo Types](/reference/apollo-types)、[Enum Mappings](/reference/enum-mappings)                                          |
| `src/utils/enumLabels.ts`              | [Enum Mappings](/reference/enum-mappings)                                                                                   |
| `scripts/bench-budgets.json`           | [Benchmark Budgets](/reference/benchmark-budgets)                                                                           |
| `.github/workflows/*.yml`              | [CI Pipeline](/reference/ci-pipeline)                                                                                       |
| `scripts/exact/**`、精确复刻脚本与测试 | [exact-map-cli 参考](./exact-map-cli.md)、[retrace 脚本参考](./retrace-scripts.md)                                          |
| `src/index.css`（`@theme`）            | [Color Palette](/reference/color-palette)、[Design Tokens](/reference/design-tokens)                                        |
| 新增或重命名术语                       | [Glossary](/reference/glossary)                                                                                             |

## 页面模板

```markdown
## 新增枚举：FooType

来源：`src/proto/map_msgs/map_foo.proto:42-50`、`src/types/foo.ts:18-22`、
`src/utils/enumLabels.ts:160-165`。

| Proto # | TS 字面量 | UI Label |
| ------- | --------- | -------- |
| 0       | `UNKNOWN` | Unknown  |
| 1       | `BAR`     | Bar      |
| 2       | `BAZ`     | Baz      |
```

## 快速链接

- 仓库：<https://github.com/SakuraPuare/apollo-map-studio>
- 中文 Reference：[/reference/](/reference/)
- 英文 Reference：[/en/reference/](/en/reference/)
- Apollo HD Map 协议：<https://github.com/ApolloAuto/apollo>
- 文档站通过 `docs-preview.yml` 部署到 GitHub Pages；问题反馈请使用 `docs:reference` label。
