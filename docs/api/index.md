---
title: API 参考
description: Apollo Map Studio 模块级 API 索引：store / io / proto / geo / hooks 全景图与分层约束
---

# API 参考 / API Reference

本节是 Apollo Map Studio 的模块级 API 文档。每一页对应一个公开的源文件
或子目录，列出全部导出符号、TypeScript 完整签名、参数表、典型用法
和异常路径。

> 与 [Architecture](/architecture/) 配合阅读：架构文档讲分层约束和数据流，
> 本节讲每个模块的契约。

## 模块全景

```
┌─────────────────────────────────────────────────────────────┐
│ components/   ← UI: layout, panels, map (React 19)          │
├─────────────────────────────────────────────────────────────┤
│ hooks/        ← FSM 接线 / 事件路由 / cold·hot 层调度          │
├─────────────────────────────────────────────────────────────┤
│ store/        ← Zustand: mapStore + uiStore + zundo 撤销     │
├─────────────────────────────────────────────────────────────┤
│ lib/          ← entityOps adapter、geo helpers、schemas      │
├─────────────────────────────────────────────────────────────┤
│ core/         ← FSM、几何、worker、action registry            │
└─────────────────────────────────────────────────────────────┘
                  │
                  ↓
            io/proto/  ← Apollo HD-map 编解码 + ENU↔WGS84 投影
            io/        ← apollo IO worker bridge + file pickers
            proto/     ← *.proto schema 源（vite ?raw glob 加载）
```

进口规则：上层可以 import 下层，下层不能反向 import 上层。
`types/`、`config/` 是纯类型/常量，可被任意层引用。

## 顶层 API（必读）

| 模块                                                         | 源文件                                                                                            | 概览                                    |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | --------------------------------------- |
| [Store / Map](/api/store-map)                                | `src/store/mapStore.ts`                                                                           | entities Map + zundo undo + 级联        |
| [Store / UI](/api/store-ui)                                  | `src/store/uiStore.ts`                                                                            | grid / snap / layer / connect 模式      |
| [Geo / Projection](/api/geo-projection)                      | `src/utils/geo.ts` + `src/io/proto/projection.ts`                                                 | haversine + proj4 ENU↔WGS84             |
| [Geo / Lane Geometry](/api/geo-lane-geometry)                | `src/core/geometry/*`                                                                             | interpolate / topology / junctions      |
| [Geo / Overlap Calc](/api/geo-overlap-calc)                  | `src/core/elements/overlap/*`                                                                     | reconcile / R-tree / pairTable          |
| [Proto / Loader](/api/proto-loader)                          | `src/io/proto/loader.ts`                                                                          | protobufjs.Root 缓存 + glob ?raw        |
| [Proto / Codec](/api/proto-codec)                            | `src/io/proto/binCodec.ts` + `textCodec.ts`                                                       | bin / txt 编解码统一入口                |
| [Proto / Schema](/api/proto-schema)                          | `src/proto/**/*.proto`                                                                            | Apollo HD-map proto2 schema 索引        |
| [Export / Base Map](/api/export-base-map)                    | `src/application/mapIO.ts` + worker                                                               | exportApolloBin / Text → 文件下载       |
| [Export / Sim Map](/api/export-sim-map)                      | `src/io/proto/simMap.ts` + worker                                                                 | sim_map 下采样派生 + 导出               |
| [Export / Routing Map](/api/export-routing-map)              | `src/io/proto/routingMap.ts` + worker                                                             | routing_map 拓扑图派生 + 导出           |
| [Import / Parse Base Map](/api/import-parse-base-map)        | `src/application/mapIO.ts` + worker                                                               | pickAndImportApollo / importFile 全流程 |
| [MapAttributesDialog](./components/map-attributes-dialog.md) | `src/features/editor/components/panels/MapAttributesDialog.tsx` + `src/core/elements/attributes/` | Toolbox 批量实体属性 TSV 对话框         |
| [Toolbox geometry tools](./core/toolbox-geometry-tools.md)   | `src/core/toolbox/geometryTools.ts`                                                               | 下采样 / 派生重算 / 几何统计            |
| [Hooks index](/api/hooks)                                    | `src/hooks/*`                                                                                     | 事件路由 / 层调度 hooks 列表            |

## 下采样、批量属性与验证

以下页面覆盖地图/场景精确复刻的下采样、批量属性编辑与验收链路：

- [下采样与批量属性](../guide/map-downsampling-and-attributes.md) — 用户操作指南：下采样目标、批量实体属性与纯 UI 重绘
- [精确复刻与验收](../guide/exact-retrace-and-verification.md) — 全量地图 / 场景的复刻结果与逐字段验证
- [精确复刻管线](../architecture/exact-retrace-pipeline.md) — 数据流与模块分工（目标生成 → 纯 UI 绘制与属性编辑 → 导出深比较）

## IO 子目录

| 模块                                                    | 源文件                                         | 一行概述                          |
| ------------------------------------------------------- | ---------------------------------------------- | --------------------------------- |
| [io/map-io](/api/io/map-io)                             | `src/application/mapIO.ts` + `src/io/mapIO.ts` | Apollo / OpenDRIVE 导入导出控制器 |
| [io/apollo-io-bridge](/api/io/apollo-io-bridge)         | `src/io/apolloIOBridge.ts`                     | 主线程到 worker 的 Promise 网关   |
| [io/apollo-io-protocol](/api/io/apollo-io-protocol)     | `src/io/apolloIOProtocol.ts`                   | worker IPC 消息契约               |
| [io/file-io](/api/io/file-io)                           | `src/io/fileIO.ts`                             | `<input>` 选择器 + Blob 下载      |
| [io/proto-loader](/api/io/proto-loader)                 | `src/io/proto/loader.ts`                       | `protobufjs.Root` 缓存            |
| [io/proto-codec-bin](/api/io/proto-codec-bin)           | `src/io/proto/binCodec.ts`                     | `decodeMapBin` / `encodeMapBin`   |
| [io/proto-codec-text](/api/io/proto-codec-text)         | `src/io/proto/textCodec*`                      | 自研 protobuf text format 解析    |
| [io/proto-adapter](/api/io/proto-adapter)               | `src/io/proto/adapter.ts`                      | ENU↔WGS84 + header / counts       |
| [io/proto-projection](/api/io/proto-projection)         | `src/io/proto/projection.ts`                   | proj4 包装 + UTM presets          |
| [io/proto-entity-bridge](/api/io/proto-entity-bridge)   | `src/io/proto/entityBridge*`                   | proto ↔ MapEntity 双向桥          |
| [io/proto-apollo-geojson](/api/io/proto-apollo-geojson) | `src/io/proto/apolloGeoJson.ts`                | bounds 计算（导入预览用）         |
| [io/proto-editor-meta](/api/io/proto-editor-meta)       | `src/io/proto/editorMeta.ts`                   | 编辑器附加元数据透传              |
| [io/header-patch](/api/io/header-patch)                 | `src/io/proto/headerPatch.ts`                  | Header 编辑补丁与空白图导出语义   |

## 命名约定

- 公开符号一律使用 camelCase function / PascalCase type；
- 内部模块以 `__tests__` 或 `internal.ts` 结尾的不在 API 表面，可能在
  补丁版本中变更；
- 标记 `@internal` 的导出仅供同包内调用，不构成稳定 API；
- `_userOverrides` 等带下划线前缀的实体字段是「钉位标记」，由 reconcile
  pipeline 检查；UI 写入需谨慎。

## 阅读建议

- 改 store mutator → 先读 [store-map](/api/store-map) 与 [entityOps](/api/io/proto-entity-bridge)；
- 接 Apollo 新 proto 字段 → 先读 [proto-entity-bridge](/api/io/proto-entity-bridge)
  - [proto-schema](/api/proto-schema)；
- 调 overlap 误判 → 先读 [geo-overlap-calc](/api/geo-overlap-calc) 与
  `pairTable` 配对规则；
- 加新画图工具 → 先读 [hooks index](/api/hooks) 与 `core/fsm/editorMachine`。

## 导出变体

`export-base-map`、`export-sim-map` 与 `export-routing-map` 分别描述
`base_map`、`sim_map` 与 `routing_map` 三条导出路径；三者共享
`src/application/mapIO.ts` 的导出上下文与 `apolloIO.worker` 的
`BEGIN_EXPORT` / `FINISH_EXPORT` 协议，由 `BEGIN_EXPORT.variant` 选择。

## 全部 API 页面索引

下列目录列出 `docs/api/` 下的每一个页面（含兼容入口与历史别名），确保本页可达所有 API 文档；
新增 API 页面时请同步更新本索引与侧边栏。

### 顶层页面

- [store-map](./store-map.md) — `mapStore` 总览（中文）
- [store-ui](./store-ui.md) — `uiStore` 总览（中文）
- [geo-projection](./geo-projection.md) — 投影与 haversine
- [geo-lane-geometry](./geo-lane-geometry.md) — lane 几何总览
- [geo-overlap-calc](./geo-overlap-calc.md) — overlap 计算总览
- [proto-loader](./proto-loader.md) — protobuf loader
- [proto-codec](./proto-codec.md) — bin / txt codec
- [proto-schema](./proto-schema.md) — proto schema 索引
- [export-base-map](./export-base-map.md) — base_map 导出
- [export-sim-map](./export-sim-map.md) — sim_map 派生导出
- [export-routing-map](./export-routing-map.md) — routing_map 派生导出
- [import-parse-base-map](./import-parse-base-map.md) — 导入解析总览
- [electron](./electron.md) — Electron 集成总览
- [hooks](./hooks.md) — hooks 总览

### Components

- [components/index](./components/index.md)
- [components/activation-dialog](./components/activation-dialog.md)
- [components/activity-bar](./components/activity-bar.md)
- [components/command-palette](./components/command-palette.md)
- [components/inspector-forms](./components/inspector-forms.md)
- [components/lane-ref-list](./components/lane-ref-list.md)
- [components/layer-tree](./components/layer-tree.md)
- [components/license-banner](./components/license-banner.md)
- [components/map-canvas](./components/map-canvas.md)
- [components/map-outline](./components/map-outline.md)
- [components/map-attributes-dialog](./components/map-attributes-dialog.md)
- [components/scenario-properties-editor](./components/scenario-properties-editor.md)
- [components/menu-bar](./components/menu-bar.md)
- [components/proj-picker-dialog](./components/proj-picker-dialog.md)
- [components/search-panel](./components/search-panel.md)
- [components/settings-dialog](./components/settings-dialog.md) — 兼容入口（→ SettingsPanel）
- [components/settings-panel](./components/settings-panel.md)
- [components/status-bar](./components/status-bar.md)
- [components/task-progress-overlay](./components/task-progress-overlay.md)
- [components/timeline-panel](./components/timeline-panel.md)
- [components/tool-strip](./components/tool-strip.md)
- [components/workspace-layout](./components/workspace-layout.md)

### Config / Context

- [config/index](./config/index.md)
- [config/map-constants](./config/map-constants.md)
- [context/editor-context](./context/editor-context.md)

### Core

- [core/index](./core/index.md)
- [core/action-registry](./core/action-registry.md) — 兼容入口
- [core/actions-registry](./core/actions-registry.md) — 动作注册表
- [core/actions/index](./core/actions/index.md) — 兼容入口
- [core/actions/registry](./core/actions/registry.md) — 兼容入口（→ actions-registry）
- [core/cold-layer](./core/cold-layer.md) — 兼容入口（→ architecture/cold-hot-layers）
- [core/editor-machine](./core/editor-machine.md) — 兼容入口
- [core/elements](./core/elements.md) — 元素目录
- [core/elements-derive](./core/elements-derive.md) — 派生引擎
- [core/elements-overlap](./core/elements-overlap.md) — Overlap 重算
- [core/elements-attributes](./core/elements-attributes.md) — 批量属性 TSV 规格、解析与原子应用
- [core/elements/overlap](./core/elements/overlap.md) — 兼容入口
- [core/fsm-editor-machine](./core/fsm-editor-machine.md) — 编辑器状态机
- [core/fsm/index](./core/fsm/index.md) — 兼容入口
- [core/geometry-anchor-convert](./core/geometry-anchor-convert.md) — bezier anchor 双向转换
- [core/geometry-apollo-compile](./core/geometry-apollo-compile.md) — Apollo 几何编译
- [core/geometry-coords](./core/geometry-coords.md) — GeoPoint ↔ LngLat 转换
- [core/geometry-connect-lanes](./core/geometry-connect-lanes.md) — lane 端点连接
- [core/geometry-hit-test](./core/geometry-hit-test.md) — 命中检测
- [core/geometry-interpolate](./core/geometry-interpolate.md) — 曲线插值
- [core/geometry-lane-junctions](./core/geometry-lane-junctions.md) — 端点拼接 + 边界装饰
- [core/geometry-lane-topology](./core/geometry-lane-topology.md) — lane 拓扑重算
- [core/geometry-snap](./core/geometry-snap.md) — 吸附
- [core/geometry-validation](./core/geometry-validation.md) — 自交 / 相交校验
- [core/geometry/apollo-compile](./core/geometry/apollo-compile.md) — 兼容入口
- [core/geometry/coords](./core/geometry/coords.md) — 坐标转换辅助
- [core/geometry/interpolate](./core/geometry/interpolate.md) — 兼容入口
- [core/geometry/snap](./core/geometry/snap.md) — 兼容入口
- [core/spatial-bridge](./core/spatial-bridge.md) — SpatialWorkerBridge
- [core/toolbox-geometry-tools](./core/toolbox-geometry-tools.md) — Toolbox 下采样/派生重算/统计
- [core/worker-protocol](./core/worker-protocol.md) — worker 协议
- [core/workers-junction-graph](./core/workers-junction-graph.md) — 端点依赖图
- [core/workers-overlap](./core/workers-overlap.md) — overlap worker
- [core/workers-protocol](./core/workers-protocol.md) — worker 协议
- [core/workers-spatial](./core/workers-spatial.md) — spatial worker

### Electron

- [electron/index](./electron/index.md) — Electron API 入口
- [electron/license-crypto](./electron/license-crypto.md)
- [electron/license-machine-id](./electron/license-machine-id.md)
- [electron/license-manager](./electron/license-manager.md)
- [electron/license-storage](./electron/license-storage.md)
- [electron/license-time-guard](./electron/license-time-guard.md)
- [electron/main-process](./electron/main-process.md)
- [electron/preload](./electron/preload.md)

### Hooks

- [hooks/index](./hooks/index.md) — hooks API 入口
- [hooks/map-event-router-internals](./hooks/map-event-router-internals.md)
- [hooks/use-action-dispatcher](./hooks/use-action-dispatcher.md)
- [hooks/use-apollo-layer](./hooks/use-apollo-layer.md)
- [hooks/use-cold-layer](./hooks/use-cold-layer.md)
- [hooks/use-cursor-manager](./hooks/use-cursor-manager.md)
- [hooks/use-drag-pan](./hooks/use-drag-pan.md)
- [hooks/use-draw-commit](./hooks/use-draw-commit.md)
- [hooks/use-grid-layer](./hooks/use-grid-layer.md)
- [hooks/use-hot-layer](./hooks/use-hot-layer.md)
- [hooks/use-license](./hooks/use-license.md)
- [hooks/use-map](./hooks/use-map.md) — 兼容入口（指向拆分后的地图 hooks）
- [hooks/use-map-event-router](./hooks/use-map-event-router.md)
- [hooks/use-map-libre-init](./hooks/use-map-libre-init.md)
- [hooks/use-overlay-layer](./hooks/use-overlay-layer.md)

### IO

- [io/map-io](./io/map-io.md)
- [io/apollo-io-bridge](./io/apollo-io-bridge.md)
- [io/apollo-io-protocol](./io/apollo-io-protocol.md)
- [io/file-io](./io/file-io.md)
- [io/import-parse-base-map](./io/import-parse-base-map.md) — 兼容入口
- [io/proto-adapter](./io/proto-adapter.md)
- [io/proto-apollo-geojson](./io/proto-apollo-geojson.md)
- [io/proto-codec-bin](./io/proto-codec-bin.md)
- [io/proto-codec-text](./io/proto-codec-text.md)
- [io/proto-editor-meta](./io/proto-editor-meta.md)
- [io/header-patch](./io/header-patch.md)
- [io/proto-entity-bridge](./io/proto-entity-bridge.md)
- [io/proto-loader](./io/proto-loader.md)
- [io/proto-projection](./io/proto-projection.md)

### Lib

- [lib/index](./lib/index.md)
- [lib/editable-guard](./lib/editable-guard.md)
- [lib/entity-ops](./lib/entity-ops.md)
- [lib/enum-labels](./lib/enum-labels.md)
- [lib/geo](./lib/geo.md)
- [lib/geo-json-helpers](./lib/geo-json-helpers.md)
- [lib/id-generator](./lib/id-generator.md)
- [lib/license-bridge](./lib/license-bridge.md)
- [lib/map-icons](./lib/map-icons.md)
- [lib/schemas](./lib/schemas.md)

### Store

- [store/index](./store/index.md)
- [store/apollo-map-store](./store/apollo-map-store.md)
- [store/license-store](./store/license-store.md)
- [store/map-store](./store/map-store.md) — `applyEntitiesAsync` / `preserveDerived` / 缓存重置
- [store/proj-dialog-store](./store/proj-dialog-store.md)
- [store/settings-store](./store/settings-store.md)
- [store/store-map](./store/store-map.md) — 兼容入口
- [store/store-ui](./store/store-ui.md) — 兼容入口
- [store/task-progress-store](./store/task-progress-store.md)
- [store/ui-store](./store/ui-store.md)

### Types

- [types/apollo](./types/apollo.md)
- [types/editor](./types/editor.md)
- [types/entities](./types/entities.md)
- [types/inspector-schema](./types/inspector-schema.md)
