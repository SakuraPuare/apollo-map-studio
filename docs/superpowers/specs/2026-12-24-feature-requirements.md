---
title: Apollo Map Studio 功能需求说明书（2026-12-24）
description: 面向用户视角的功能需求清单、FR 编号与验收基线。
---

# Apollo Map Studio 功能需求说明书

> 版本：2026-12-24  
> 范围：当前仓库已实现功能 + 官方地图复刻/编辑/导出闭环。  
> 配套测试用例：`docs/superpowers/specs/2026-12-24-feature-test-cases.md`

## 0. 文档目的

本文档从**面向用户的视角**描述 Apollo Map Studio 应该提供什么能力，作为：

1. 产品功能清单与范围基线；
2. UI 操作与字段验收依据；
3. 测试用例设计的输入（每条需求对应一个或多个 `FR-*` 编号）；
4. 后续判断“功能够不够、UI 操作够不够、是否需要补开发”的基准。

### 0.1 产品定位

Apollo Map Studio 是一个面向 **Apollo HD Map（高精地图）** 的浏览器/桌面端编辑器：

- 导入 Apollo `base_map`（`.bin` / `.txt` / `.pb.txt`）；
- 浏览、编辑、绘制、派生车道（lane）、道路（road）、路口（junction）、交通设施及场景（scenario）；
- 保持 Apollo proto 语义与可导出性；
- 生成 `base_map`、`sim_map`、`routing_map`；
- 支持 Electron 桌面端、离线许可、工时/文档集成。

### 0.2 用户角色

| 角色       | 主要诉求                                                  |
| ---------- | --------------------------------------------------------- |
| 地图编辑员 | 导入地图、绘制/修改元素、检查拓扑、导出可用地图           |
| 地图 QA    | 浏览结构、检查 orphan/overlap、场景回放、对照官方地图验收 |
| 场景作者   | 编辑 Apollo / OpenSCENARIO 场景文档、查看时间轴与诊断     |
| 桌面端用户 | 离线使用、本地文件导入导出、许可激活、查看离线文档        |
| 二次开发者 | 遵循 action/registry/derive/worker/IO 分层扩展新能力      |

### 0.3 术语

| 术语                   | 含义                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------- |
| Entity / 实体          | 编辑器中的地图对象，`MapEntity` 联合类型                                              |
| MapEntity vs Map docs  | 可编辑文档实体；`polyline/bezier/arc/rect/polygon/catmullRom` 等属于临时草图/绘制对象 |
| FR                     | Feature Requirement，功能需求编号                                                     |
| TC                     | Test Case，测试用例编号                                                               |
| ENU                    | 局部平面坐标系（Apollo 地图坐标）                                                     |
| WGS84 / LngLat         | 经纬度坐标                                                                            |
| PROJ.4                 | 地图投影参数串                                                                        |
| Cold layer / Hot layer | 静态地图要素渲染层 / 当前编辑高亮层                                                   |
| Derive                 | 自动派生规则（长度、boundary、topology、overlap、road boundary 等）                   |
| Overlap                | Apollo 中实体两两/区域相交关系                                                        |
| Scenario / Scene       | Apollo 场景或 OpenSCENARIO 文档，以及时间轴回放                                       |

---

## 1. 功能地图

| 域               | 编号  | 能力摘要                                                                          |
| ---------------- | ----- | --------------------------------------------------------------------------------- |
| 工作台与布局     | FR-01 | 启动、Activity Bar、Dockview、面板、菜单、工具条、状态栏                          |
| 文档与投影       | FR-02 | 当前地图文档、坐标系、投影选择、header 元数据                                     |
| 导入             | FR-03 | Apollo bin/txt、OpenDRIVE `.xodr`、进度、错误处理                                 |
| 元素与绘制       | FR-04 | 23 类实体描述、11 类可绘制元素、6 种绘制工具                                      |
| 编辑与交互       | FR-05 | 选择、顶点/手柄、整体拖拽、Bezier/矩形、吸附、连接、刷边、撤销/重做、剪贴板、锁定 |
| 拓扑与派生       | FR-06 | lane topology、junction、overlap、road boundary、用户覆盖                         |
| Inspector        | FR-07 | 各实体属性表单、校验、只读字段、PNC passage、Overlap pin                          |
| 图层树/大纲/搜索 | FR-08 | 结构树、父子关系拖拽、搜索、结构检查                                              |
| 场景与时间轴     | FR-09 | 场景新建/加载/导出、文档编辑器、诊断、时间轴回放                                  |
| 工具箱           | FR-10 | 统计、道路点下采样、重算派生、重算 overlap                                        |
| 设置与持久化     | FR-11 | 四个设置页、布局保存/重置、偏好保存                                               |
| 导出             | FR-12 | base_map / sim_map / routing_map、header patch、命名与进度                        |
| 命令与快捷键     | FR-13 | 动作注册表、菜单、命令面板、快捷键、可访问性                                      |
| 桌面端与许可     | FR-14 | Electron shell、文件对话框、离线许可、hardening、离线文档                         |
| 非功能需求       | FR-15 | 性能、正确性、可恢复性、兼容性、可测试性                                          |

---

## 2. 详细功能需求

### FR-01 工作台与布局

| 编号     | 需求                                                                              | 验收标准                                                                                                                                                           |
| -------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| FR-01-01 | 支持 Web 模式与 Electron 桌面模式启动                                             | `pnpm dev` 可打开工作台；`pnpm electron:dev` 可启动桌面壳；页面无关键错误                                                                                          |
| FR-01-02 | 顶部菜单栏提供 File / Edit / View / About 菜单                                    | 菜单项来自动作注册表；支持鼠标展开、点击外部关闭、快捷键展示                                                                                                       |
| FR-01-03 | 顶部阶段切换按“1 地图 → 2 场景”组织两种 `appMode`，并用圆点表示各阶段是否已有文档 | 点击切换生效；阶段编号/图标/hover 说明对应管线步骤；场景模式显示场景面板/时间轴；绘图模式显示元素绘制                                                              |
| FR-01-04 | 左侧 Activity Bar 提供 Outline / Layers / Search / Scenarios / Settings 入口      | 点击切换侧栏视图；Settings 以模态对话框打开；横向/纵向分组正确                                                                                                     |
| FR-01-05 | ToolStrip 提供：模式开关、可绘制元素槽、当前元素绘制工具槽、命令面板按钮、View 槽 | 选择元素后工具槽切换到该元素允许工具；默认工具正确；toggle 状态可见                                                                                                |
| FR-01-06 | Dockview 布局支持面板拖拽、调整大小、显示/隐藏和布局恢复                          | 可拖动/缩放面板；刷新后保留布局；View 菜单可切换 Inspector/Toolbox/Timeline/Outline 等                                                                             |
| FR-01-07 | 支持 Reset Layout 恢复默认布局                                                    | File/View 菜单或 Settings 中执行后清除保存布局并回到默认布局                                                                                                       |
| FR-01-08 | 底部 StatusBar 展示应用状态                                                       | 显示 appMode、编辑器模式（Idle/Selected/Dragging/Draw:*）、实体数量、导入文件与 lane/road 数量、许可状态、grid/snap、光标经纬度、缩放、桌面平台/窗口状态（桌面端） |
| FR-01-09 | 长任务展示 TaskProgressOverlay                                                    | 导入/导出显示任务标签、阶段 detail、进度；结束后自动关闭                                                                                                           |
| FR-01-10 | 提供 About 对话框与帮助文档入口                                                   | 可查看版本信息；可打开离线帮助/文档（桌面端本地路径，Web 端跳转/打开对应文档）                                                                                     |
| FR-01-11 | 提供 Command Palette 入口（菜单/按钮/快捷键 `⌘K`）                                | 打开对话框、搜索动作、回车执行、Esc 关闭                                                                                                                           |
| FR-01-12 | 侧栏视图、面板定义通过 workspace registry 注册，支持默认启用/隐藏、菜单顺序       | 运行时从注册表生成 View 菜单项与面板；重复注册忽略/安全                                                                                                            |

### FR-02 地图文档与坐标投影

| 编号     | 需求                                                                                                                                                             | 验收标准                                                                                                                 |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| FR-02-01 | 维护当前地图文档信息：filename、source（imported/created/opendrive）、counts、importedAt、projString                                                             | StatusBar/Outline 可看到当前文档；无文档时可新建/导入                                                                    |
| FR-02-02 | 坐标系支持 ENU ↔ WGS84 转换，使用 PROJ.4 投影串                                                                                                                  | 导入/导出转换结果稳定；Round-trip 误差在可接受范围                                                                       |
| FR-02-03 | 导入缺失/无效投影时弹 ProjPickerDialog                                                                                                                           | 支持输入 PROJ.4、选择 UTM 预设、Local ENU、推断 UTM zone；对话框预选并按坐标量级给出提示；取消时导入中止且不破坏当前文档 |
| FR-02-04 | OpenDRIVE 无可解析 geoReference/无效投影时使用弹窗选择；仍无效时使用 identity fallback 并生成诊断                                                                | 地图能加载；diagnostics 可见                                                                                             |
| FR-02-05 | 地图 Header 元数据可查看：version、date、projection、district、rev_major、rev_minor、bounds、vendor                                                              | Outline 的 MapMetadataForm 显示已解析值，无值为 `—`                                                                      |
| FR-02-06 | Header 可编辑文本字段：version、date、district、generation、rev_major、rev_minor、vendor                                                                         | 编辑后 store 更新；导出时写入对应 proto bytes 字段；清空字段时删除该字段                                                 |
| FR-02-07 | Header 的 projection 与 bounds 不由文本编辑覆盖                                                                                                                  | 导出后 projection/bounds 仍保持/计算正确                                                                                 |
| FR-02-08 | 空白地图创建需具备 projection（导出时选择）                                                                                                                      | 无导入地图但绘有元素时导出会要求选择投影；导出后记住为 created 文档                                                      |
| FR-02-09 | Header 无 projection 时按采样点坐标量级建议投影：坐标绝对值 ≤ 10 km 用 Local ENU（identity tmerc），否则 UTM 50N；ProjPicker 提供 Local ENU 方法页并显示建议提示 | 4 张 `*_V1.0` 本地米制图默认 Local ENU；xh 系列默认 UTM 50N；用户可改选                                                  |
| FR-02-10 | 已声明 tmerc 头与坐标不自洽时回退到原点所属 UTM zone                                                                                                             | `demo` 按 UTM 10N 落在 Sunnyvale（-122.0238°, 37.4088°），不再落到北极圈                                                 |
| FR-02-11 | 从无 projection 的 local-ENU 导入且未显式切换投影的地图，导出保持 header 无 projection/bounds；显式切换投影时才写入 projection 与 bounds                         | 本地米制图 round-trip 不注入 projection/bounds；切换投影后坐标可解释                                                     |

### FR-03 导入

| 编号     | 需求                                                                                     | 验收标准                                                                                                                                      |
| -------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-03-01 | 通过文件选择器导入 Apollo `.bin`、`.txt`、`.pb.txt`                                      | 选择文件后按后缀进入 bin 或 text 解码；成功后替换当前地图实体与文档信息                                                                       |
| FR-03-02 | 通过同一文件选择器导入 OpenDRIVE `.xodr`                                                 | 解析 XML、转换实体、写入 OpenDRIVE sidecar store、更新文档为 `source: 'opendrive'`                                                            |
| FR-03-03 | 导入过程显示任务进度                                                                     | 进度阶段至少包含：Decoding protobuf、Projecting coordinates、Building editable entities、Sending/Applying（Apollo）或 Importing OpenDRIVE map |
| FR-03-04 | 导入失败在文档 store、任务进度、StatusBar 错误条和控制台报错                             | 显示 `Import failed: ...`；StatusBar 出现可关闭错误条；不导致应用崩溃；原文档在失败时尽量保持                                                 |
| FR-03-05 | Apollo 导入保留官方 topology/overlap/header/未建模字段                                   | 导入→导出不强制全量重算；官方地图字段保真                                                                                                     |
| FR-03-06 | 支持跨类型同 ID 的官方地图                                                               | 如 road `"1"` 与 clear_area `"1"` 不覆盖；导出恢复原始 Apollo ID                                                                              |
| FR-03-07 | 导入后统计实体数量，按类型计数                                                           | counts 写入文档信息；StatusBar 显示 lane/road 数量                                                                                            |
| FR-03-08 | 导入后清除 OpenDRIVE sidecar（非 xodr 导入时）                                           | 旧 xodr resolver 不残留                                                                                                                       |
| FR-03-09 | 导入完成后可 Undo/Redo 历史重置或记录为一次操作                                          | 立即 Undo 不会破坏文档；行为与设计一致                                                                                                        |
| FR-03-10 | 导入大文件不阻塞主线程（Apollo）                                                         | 解码/投影/转换在 worker 内执行；UI 可显示进度                                                                                                 |
| FR-03-11 | 文本 proto 导入严格校验目标类型                                                          | 非 `apollo.hdmap.Map` 文本（routing Graph、Landmark、routing request）与空文件明确报错，不导入为空图、不覆盖当前地图                          |
| FR-03-12 | 导入地图保留 header 未建模字段与未知字段；`editor_meta` 的 `user_overrides` 随 .bin 往返 | 未编辑导出不新增空 `editor_meta`；导入→导出字段保真                                                                                           |

### FR-04 地图元素与绘制

#### 4.1 元素描述表

`src/core/elementDescriptors.ts` 是元素元数据的单一事实源。

| entityType                                            | 中文          | 可绘制                        | 几何    | 允许工具                      | 默认工具        | 绘制顺序 |
| ----------------------------------------------------- | ------------- | ----------------------------- | ------- | ----------------------------- | --------------- | -------: |
| road                                                  | 道路          | 否（LayerTree 创建）          | -       | -                             | -               |        - |
| junction                                              | 路口          | 是                            | polygon | drawRotatedRect / drawPolygon | drawPolygon     |       20 |
| lane                                                  | 车道          | 是                            | line    | drawBezier / drawArc          | drawBezier      |       10 |
| signal                                                | 信号灯        | 是                            | line    | drawPolyline / drawBezier     | drawPolyline    |       60 |
| crosswalk                                             | 人行横道      | 是                            | polygon | drawRotatedRect / drawPolygon | drawRotatedRect |       50 |
| stopSign                                              | 停车标志      | 是                            | line    | drawPolyline / drawBezier     | drawPolyline    |       70 |
| yieldSign                                             | 让行标志      | 是                            | line    | drawPolyline / drawBezier     | drawPolyline    |       90 |
| speedBump                                             | 减速带        | 是                            | line    | drawPolyline / drawBezier     | drawPolyline    |       80 |
| clearArea                                             | 禁停区        | 是                            | polygon | drawRotatedRect / drawPolygon | drawRotatedRect |      100 |
| parkingSpace                                          | 车位          | 是                            | polygon | drawRotatedRect / drawPolygon | drawRotatedRect |       40 |
| pncJunction                                           | PNC 路口      | 是                            | polygon | drawRotatedRect / drawPolygon | drawPolygon     |       30 |
| area                                                  | 区域          | 是                            | polygon | drawRotatedRect / drawPolygon | drawPolygon     |      120 |
| barrierGate                                           | 道闸          | 是                            | line    | drawPolyline / drawBezier     | drawPolyline    |      110 |
| rsu                                                   | RSU           | 否（LayerTree 创建）          | -       | -                             | -               |        - |
| parkingLot                                            | 停车场        | 否                            | -       | -                             | -               |        - |
| overlap                                               | Overlap       | 否（自动派生/导入）           | -       | -                             | -               |        - |
| speedControl                                          | 限速          | 否（仅注册/结构展示）         | -       | -                             | -               |        - |
| polyline / bezier / arc / rect / polygon / catmullRom | 草图/绘制对象 | 否（绘制过程/非 Apollo 导出） | -       | -                             | -               |        - |

#### 4.2 绘制工具

| 编号     | 需求                                                                                                                                                                                                   | 验收标准                                                                                                                         |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| FR-04-01 | `drawPolyline`：连续落点生成折线，双击/Enter 结束，Esc 取消                                                                                                                                            | 预览、落点、完成/取消状态与 FSM 一致                                                                                             |
| FR-04-02 | `drawBezier`：落锚点并支持贝塞尔手柄/平滑-尖角控制                                                                                                                                                     | 生成的曲线点与手柄正确；双击结束不丢末点                                                                                         |
| FR-04-03 | `drawArc`：按起/中/终点生成圆弧                                                                                                                                                                        | 圆弧方向、端点正确；切工具后旧预览清理                                                                                           |
| FR-04-04 | `drawRotatedRect`：拖拽生成旋转矩形，第三点决定长/短边方向                                                                                                                                             | 生成 polygon/rect 几何正确；可旋转、缩放                                                                                         |
| FR-04-05 | `drawPolygon`：连续顶点生成闭合多边形                                                                                                                                                                  | 双击/完成正确闭合；Esc 取消；不产生退化几何                                                                                      |
| FR-04-06 | `drawCatmullRom`：通过控制点生成平滑 CatmullRom 曲线                                                                                                                                                   | 曲线经过控制点顺序；可提交/取消                                                                                                  |
| FR-04-07 | 每个可绘制元素的允许工具由元素描述符约束                                                                                                                                                               | 不允许的工具不出现在 ToolStrip；切换元素后默认工具正确                                                                           |
| FR-04-08 | 绘制过程中含 preview/ DrawingForm fallback                                                                                                                                                             | 绘图中的临时实体可显示在 Inspector 的 DrawingForm；完成 commit 后转为真实实体                                                    |
| FR-04-09 | lane 绘制完成时自动派生 boundary/samples/length；默认边界类型为 `SOLID_WHITE`；curve segment 写入真实 `s/start_position/heading/length`                                                                | 新 lane 有非空左右 boundary、每中心线点 sample、合理长度与段元数据                                                               |
| FR-04-10 | polygon 类元素完成时按类型约定形成闭合/开放 polygon，boundary/属性按类型初始化                                                                                                                         | 各元素具体字段见 FR-04-11 ~ FR-04-22；闭合约定见 FR-04-27                                                                        |
| FR-04-11 | Lane：centerline + 宽度 +（可选）边界线类型；支持 neighbor twin/junction insertion（按现有交互）                                                                                                       | 绘制后 lane 出现在地图和 LayerTree；可被 Inspector 修改                                                                          |
| FR-04-12 | Junction：绘制路口多边形，自动识别/分配 junction lane 关系                                                                                                                                             | lane 可归属 junction；junction 可被 LayerTree 拖入/拖出                                                                          |
| FR-04-13 | PNC Junction：绘制 PNC 多边形，并支持 passage groups / passages 编辑                                                                                                                                   | PNCJunction inspector 可增删 passage group 与 passage 引用；导出结构合法                                                         |
| FR-04-14 | ParkingSpace：绘制车位多边形并支持 heading 编辑                                                                                                                                                        | heading 可输入/修改；polygon 几何保留                                                                                            |
| FR-04-15 | Crosswalk：绘制人行横道多边形                                                                                                                                                                          | 可绘制/选中/删除；overlap 自动派生                                                                                               |
| FR-04-16 | Signal：默认用 drawPolyline 绘制 2 点 stop line（Bezier 保留），按官方约定生成 boundary/subsignals；模板派生几何随 type/stop line 同步，自定义/导入几何不被覆盖；Inspector 可增删 stop line            | 新建 signal 的 boundary 尺寸/朝向/点序/z、`Subsignal_sub_N` 与无 location 对齐官方；改 type 不丢导入自定义几何；可增删 stop line |
| FR-04-17 | StopSign：绘制停车标志线状几何                                                                                                                                                                         | 可编辑 type；stop lines/overlaps 展示                                                                                            |
| FR-04-18 | YieldSign：绘制让行标志                                                                                                                                                                                | 可绘制/选中/删除；overlap 派生                                                                                                   |
| FR-04-19 | SpeedBump：绘制减速带                                                                                                                                                                                  | 可绘制/选中/删除；overlap 派生                                                                                                   |
| FR-04-20 | ClearArea：绘制禁停区                                                                                                                                                                                  | 可绘制/选中/删除；overlap 派生                                                                                                   |
| FR-04-21 | BarrierGate：绘制道闸                                                                                                                                                                                  | 可绘制/选中/删除；type/stop lines 展示                                                                                           |
| FR-04-22 | Area：绘制区域并编辑 type/name                                                                                                                                                                         | type/name 修改保留；overlap 派生                                                                                                 |
| FR-04-23 | Road：LayerTree 可创建空 road 与 section；lanes 拖入 section 后派生 outer boundary；RoadForm 可添加/删除空 section                                                                                     | 新建 road 出现在树；reparent lane 后 boundary 生成；空 section 可删除                                                            |
| FR-04-24 | RSU：LayerTree 可创建并拖入 Junction；Inspector 只读属性                                                                                                                                               | 创建/归属/删除可用                                                                                                               |
| FR-04-25 | Overlap：不提供手动绘制；随 lane/road/junction 等几何变化自动派生                                                                                                                                      | 添加与几何相交的实体后出现 overlap；Inspector 可查看/pin                                                                         |
| FR-04-26 | 草图元素/绘制中间对象不进入 Apollo 导出                                                                                                                                                                | 导出过滤非 Apollo 实体；下载/导出无草图污染                                                                                      |
| FR-04-27 | 线状元素（signal/stopSign/yieldSign/speedBump/barrierGate）默认 drawPolyline，Bezier 可选；polygon 环闭合按类型约定：junction/crosswalk/pncJunction/clearArea/area 闭合（首尾同点），parkingSpace 开放 | 新建 stop line 为 2 点直线；闭合多边形首尾同点、parkingSpace 4 点首≠尾；导出结构符合官方约定                                     |
| FR-04-28 | 地图实体 Inspector 提供数值几何点表：lane 中心线、polygon 类实体、line 类实体（stopSign/yieldSign/speedBump/barrierGate）可逐点编辑 x/y、增删点                                                        | 数值写入与画布拖拽走同一 `setAllEditPoints` 管线；闭合环自动处理；min points 约束生效                                            |

### FR-05 编辑、选择与交互

| 编号     | 需求                                                                                                                                                                   | 验收标准                                                                                                                               |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| FR-05-01 | 单击实体选中；点击空白取消选中；选中显示高亮/handle                                                                                                                    | 选中态与 Inspector/StatusBar 同步                                                                                                      |
| FR-05-02 | 拖拽顶点/控制点修改几何；非法索引/无操作时保持原对象；几何编辑保留逐点宽度剖面、镜像侧、2 点直边边界、`virtual`、多段 boundaryType 与真实段元数据；`turn` 仅创建时推断 | 几何与派生字段更新；无操作返回原引用；导入官方字段不被静默改写                                                                         |
| FR-05-03 | 拖拽整体平移实体；支持 polygon/rect 等整体移动                                                                                                                         | 坐标整体平移；不影响其他实体；撤销可恢复                                                                                               |
| FR-05-04 | Bezier 锚点支持尖角/平滑切换与手柄拖动                                                                                                                                 | 手柄/曲线变化正确                                                                                                                      |
| FR-05-05 | RotatedRect 支持旋转、缩放/拖角点；heading 更新                                                                                                                        | 矩形 polygon/heading 一致                                                                                                              |
| FR-05-06 | 吸附（Snap）：支持顶点、边/几何、网格等吸附目标                                                                                                                        | Snap 开关、吸附高亮、半径受设置控制；关闭后不吸附                                                                                      |
| FR-05-07 | 网格（Grid）开关与显示                                                                                                                                                 | `⌘G`/ToolStrip/StatusBar 切换；网格渲染开关一致                                                                                        |
| FR-05-08 | Connect Lanes 模式：连接 lane 端点/拓扑                                                                                                                                | 进入/退出模式；连接后 successor/predecessor 更新；可撤销                                                                               |
| FR-05-09 | Boundary Brush 模式：按 lane 边界类型刷写边界                                                                                                                          | 刷写后 boundaryType 更新；渲染/导出反映变化                                                                                            |
| FR-05-10 | 删除选中实体，级联清理引用/子实体；锁定层禁止删除                                                                                                                      | 删除后引用清理；相关 lane/topology/overlap/road boundary 更新                                                                          |
| FR-05-11 | 复制/粘贴选区（含 ID 重新生成/引用处理）                                                                                                                               | `⌘C`/`⌘V` 可用；粘贴实体可选中；不破坏原实体                                                                                           |
| FR-05-12 | Undo / Redo 支持地图编辑与场景动作                                                                                                                                     | `⌘Z`、`⇧⌘Z` 生效；历史深度受设置 `historyLimit` 控制；撤销后拓扑/overlap/boundary 一致                                                 |
| FR-05-13 | 层/组可见性与锁定控制                                                                                                                                                  | LayerTree 组 eye/lock 切换；隐藏层不参与渲染/可选性；锁定层禁止编辑/拖拽/删除                                                          |
| FR-05-14 | 图层拖拽 reparent：lane → junction/road section/unparented；road/junction/rsu 归属                                                                                     | 合法拖拽生效；非法目标拒绝/不改变；拖拽后树/派生字段刷新                                                                               |
| FR-05-15 | 键盘快捷键与上下文键位（Enter/Esc/Delete/Backspace/工具键）                                                                                                            | 快捷键参考表生效；输入框聚焦时不误触全局键；Esc 取消当前 draw/edit                                                                     |
| FR-05-16 | 交互模式通过 XState editor machine 驱动                                                                                                                                | 状态（idle/selected/editingPoint/draw*）与 StatusBar 一致；切换编辑状态正常                                                            |
| FR-05-17 | 编辑操作应通过统一 mutation pipeline 更新派生数据；按字段影响面分流（topology/overlap/laneGeometry/roadMembership）                                                    | 每次编辑后受影响派生层一致；纯属性编辑不触发 topology/overlap/road boundary 重算                                                       |
| FR-05-18 | 实体 ID 可在 Inspector 编辑（overlap 除外）；改名原子迁移 key 并级联拓扑/road section/overlap/PNC passage/junction 引用                                                | 空/非法/冲突 ID 拒绝并提示；一次改名一条 undo；派生 overlap/region id 仅在规范派生形式时同步改名，官方 `Overlap_*` 不改；选中跟随新 ID |
| FR-05-19 | 导入 lane 拓扑默认钉住（`junction_id: null`、单侧 neighbor 等），几何编辑/全量 reconcile 不改写；手动修改的拓扑字段写入 `_userOverrides` 并随 `editor_meta` 持久化     | 官方拓扑在编辑后保留；用户覆盖在导入导出后保留；会话级哨兵不落盘                                                                       |

### FR-06 拓扑、派生与 Overlap

| 编号     | 需求                                                                                                                                                                                                                                                                                                   | 验收标准                                                                                                      |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| FR-06-01 | lane derive：length、turn、boundaryType 初始值、boundaryGeometry                                                                                                                                                                                                                                       | 创建/编辑几何后字段正确                                                                                       |
| FR-06-02 | boundaryGeometry：由中心线和 sample 宽度生成左右 boundary、samples、boundary length；宽度编辑按比例缩放逐点剖面；保留镜像侧/2 点直边/`virtual`/多段 boundaryType（s 按长度缩放）；road samples 按剖面缩放                                                                                              | 支持变宽；编辑后不残留陈旧 samples；`offsetPolylineVariableDeg` 方向正确；导入官方结构不被拍平                |
| FR-06-03 | lane topology 派生：predecessor/successor、selfReverse、四类 neighbor、junctionId；仅在 lane/junction 几何或拓扑引用变化时重算                                                                                                                                                                         | 端点对齐/邻接/路口关系在增量编辑中更新；已有官方 topology 导入时保留并钉住；纯属性编辑不重算                  |
| FR-06-04 | lane junction stitching（路口缝合）按几何和边界规则处理                                                                                                                                                                                                                                                | 路口连接/端点平滑/trim 行为与设计一致；不破坏分叉                                                             |
| FR-06-05 | overlap 派生：基于实体几何/类型计算 lane/road 等重叠对象与 region overlap                                                                                                                                                                                                                              | 新增/编辑几何后 overlap 增删正确；支持增量 dirty 更新                                                         |
| FR-06-06 | overlap 支持 isMerge / region pin 等用户覆盖，不随自动派生覆盖                                                                                                                                                                                                                                         | Inspector 中 Pin/Release 生效；后续几何变化尊重 pin                                                           |
| FR-06-07 | road section boundary：按行驶方向分组，由最外侧 lane 的左右边界曲线生成 `LEFT_BOUNDARY` / `RIGHT_BOUNDARY` 两条外缘 edge                                                                                                                                                                               | lane 几何/成员变化后 boundary 更新；road 新 section 可生成边界；官方 2-edge 结构对齐                          |
| FR-06-08 | derive 规则支持 `_userOverrides` 字段锁（含 lane 拓扑字段），用户手动改过的字段不被后续派生覆盖；`user_overrides` 随 `editor_meta` 持久化                                                                                                                                                              | Inspector 修改后规则跳过对应 owns 字段；导入导出后覆盖保留                                                    |
| FR-06-09 | 工具箱可手动触发几何重算/Overlap 重算                                                                                                                                                                                                                                                                  | 结果有统计/提示；长任务 busy 状态与错误提示                                                                   |
| FR-06-10 | 导入官方地图保留原 topology/overlap（含非 lane pair、重复 pair、unsupported 旧 overlap）；编辑后的局部才重新派生                                                                                                                                                                                       | 导入→导出 round-trip 保持官方数据；局部编辑不整图重写；全量 reconcile 对官方图幂等                            |
| FR-06-11 | Overlap 派生保真：lane 索引用走廊 bbox、signal 等多原语 bbox 合并 boundary+stop_lines、parkingSpace 用走廊×多边形接触（新派生 0.5 m / 已有 pair 救援 4 m）、lane×lane 按路口内外规则、支持 junction×signal / crosswalk×junction / junction×stopSign；已有 pair 复用 ID 与 objects/region/start_s/end_s | 官方 overlap ID/数值在语义未变时保留；未变二次 reconcile 零变更；ParkingLot 60 对、Junction signal 对不再丢失 |

### FR-07 Inspector 属性面板

| 编号     | 需求                                                                                                                                                                                                                                                                | 验收标准                                                                                 |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| FR-07-01 | 选中实体后 Inspector 自动切换到对应实体表单；未支持类型走 DrawingForm                                                                                                                                                                                               | 切换实体表单无残留状态；只读/编辑字段正确                                                |
| FR-07-02 | 表单控件支持 number / select / text / checkbox / reference list / read-only value                                                                                                                                                                                   | 修改立即或提交后写回 store；错误校验不持久化非法值                                       |
| FR-07-03 | Lane 表单字段：Type、Turn、Direction、Speed Limit (m/s & km/h)、Left Width、Right Width、L/R Boundary、L/R Boundary Entries（JSON 整表）、L/R Virtual、Junction、Predecessors、Successors、L/R Neighbors (fwd/rev)、Self-Reverse；只读：Length、Overlaps；ID 可编辑 | 宽度按比例缩放剖面；boundary entries/virtual/拓扑可编辑并打覆盖标记；ID 可改名并级联引用 |
| FR-07-04 | Road 表单：Type、Sections 数、Total Lanes、Junction；Sections 列表与 Add/Remove 空 section                                                                                                                                                                          | Type 可保存；section 增删与 lane 数量展示正确                                            |
| FR-07-05 | Junction 表单：Type、Overlaps                                                                                                                                                                                                                                       | Type 可保存；overlaps 只读展示                                                           |
| FR-07-06 | PNCJunction 表单：Passage Groups 增删、Passage 增删、Lanes/Signals/Stop/Yield 引用增删；只读 ID/Vertices/Overlaps                                                                                                                                                   | 增删引用/组/passage 生效；导出结构正确                                                   |
| FR-07-07 | Signal 表单：Type、Stop Lines 列表（点数/长度/删除/添加）、Overlaps、Subsignals 列表（类型）、Sign Info、Regenerate 按钮；改 type 仅同步模板派生几何，自定义/导入几何保留                                                                                           | 编辑/添加/删除 stop line、改子灯类型与 sign info 生效；导入自定义几何不被覆盖            |
| FR-07-08 | StopSign 表单：Type、Stop Lines、Overlaps                                                                                                                                                                                                                           | Type 可保存；只读展示正确                                                                |
| FR-07-09 | Area：Type、Name、Overlaps                                                                                                                                                                                                                                          | Type/Name 可保存                                                                         |
| FR-07-10 | BarrierGate：Type、Stop Lines、Overlaps                                                                                                                                                                                                                             | Type 可保存                                                                              |
| FR-07-11 | ParkingSpace：Heading (°)、Overlaps                                                                                                                                                                                                                                 | heading 可在 -180..180 输入并保存                                                        |
| FR-07-12 | Crosswalk / SpeedBump / YieldSign / ClearArea / RSU 的只读属性表单正常显示                                                                                                                                                                                          | 无编辑入口时字段正确展示                                                                 |
| FR-07-13 | Overlap 表单：ID、Objects、Regions、Participants、Lane × Lane Semantics（isMerge pin）、Region Overlaps（pin）                                                                                                                                                      | 列表正确；pin/release 生效；不手动新增 overlap                                           |
| FR-07-14 | 表单校验基于 zod/react-hook-form；非法输入不写入 store                                                                                                                                                                                                              | 校验错误提示可读；未修改不触发写回                                                       |
| FR-07-15 | Layer locked 时表单整体禁用并显示锁定提示                                                                                                                                                                                                                           | `fieldset disabled` + 提示；字段不可修改                                                 |
| FR-07-16 | 所有主要地图实体（lane、road、signal、stopSign、pncJunction、area、barrierGate、junction、parkingSpace、crosswalk、speedBump、yieldSign、clearArea、rsu）显示可编辑 ID 行；overlap 保持派生只读                                                                     | 提交后实体 key 与全部引用迁移，Inspector 留在新 ID；冲突/空值报错                        |
| FR-07-17 | 地图实体表单提供数值几何点表（见 FR-04-28），闭合环按官方约定读写                                                                                                                                                                                                   | 数值编辑与画布拖拽结果一致；增删点遵守 min points                                        |

### FR-08 图层树、Outline 与搜索

| 编号     | 需求                                                                                                                         | 验收标准                                       |
| -------- | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| FR-08-01 | Layers 面板树结构：按 entityType 分组；junction 下挂 lane/road/rsu；road section 下挂 lane；未归属 lane/road 在顶层/未归属组 | 树节点层级/计数/展开折叠正确                   |
| FR-08-02 | 节点点击选中并聚焦地图视图（requestFocusEntity）                                                                             | 地图高亮与选中实体一致                         |
| FR-08-03 | 组节点支持显示/隐藏、锁定/解锁                                                                                               | 状态变化影响渲染/编辑；刷新树图标/提示正确     |
| FR-08-04 | 实体节点支持 Detach from parent、Delete entity                                                                               | 操作后归属/实体状态正确；锁定层禁用            |
| FR-08-05 | 拖拽 reparent 到合法目标（junction/road/roadSection/unparented）                                                             | 成功拖拽更新归属/派生；非法/锁定目标拒绝       |
| FR-08-06 | 提供 New Road、New RSU 创建入口                                                                                              | 创建空实体并选中；出现在对应组                 |
| FR-08-07 | Outline 显示地图/草图/检查统计、按类型分组计数、草图元素计数                                                                 | 与当前 entities 同步；空地图显示空状态         |
| FR-08-08 | Outline 结构检查：未归属 lane 数、失效 junction 引用数；无问题显示通过                                                       | 计数正确；警告状态显示                         |
| FR-08-09 | Search 按 entity id 或 type 子串搜索，显示匹配数和结果列表                                                                   | 输入即时过滤；点击结果选中并聚焦；无结果有提示 |
| FR-08-10 | Search 侧栏保持 query 状态；打开标签自动聚焦搜索框                                                                           | 切 tab 后查询保留/焦点符合约定                 |

### FR-09 场景（Scenario）与时间轴

| 编号     | 需求                                                                                                                                                                                                                                                                                                                                                              | 验收标准                                                                                                                                                                                                                 |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| FR-09-01 | 场景是场景模式下的隐式应用级文档：进入场景模式且无当前场景时自动创建干净的未命名 OpenSCENARIO（`untitled-openscenario.json`，未修改），投影继承已加载地图/OpenDRIVE（无地图时为空，不弹窗）；File → New Scenario 打开全局格式对话框（`openscenario` / `classic`）创建空场景替换当前场景并切到场景模式（有未保存改动时先确认；缺少投影时弹 ProjPickerDialog）      | 进入场景模式即出现未命名场景概览且无未保存标记，场景工具始终可用（无“先打开场景”禁用态）；新建对话框可选格式并显示 Scenarios 面板；新建后当前场景替换为空白文档并标记未保存；取消对话框/投影不创建；有未保存改动时先确认 |
| FR-09-02 | 通过 File → Open Scenario（单选文件选择器）或窗口拖放加载一个 Apollo 场景 JSON 或 OpenSCENARIO `.xosc`/`.xml`，替换当前场景并切到场景模式；首次缺少投影时先弹 ProjPickerDialog 并记住所选投影                                                                                                                                                                     | 选择器为单选；成功替换当前场景、切到场景模式并提示诊断数量；失败保留原场景并给出原因；取消选择器/投影不切模式也不提示；诊断可见；拖放 `.json`/`.xosc`/`.xml` 按场景加载（地图文件仍按地图导入）                          |
| FR-09-03 | Scenarios 侧栏为纯文档视图：只读参考地图栏（无 Import map 按钮）、操作提示、场景概览（标题优先场景描述，回退文件名、文件名、obstacle 数、traffic light 数、诊断数、来源类型、未保存标记）、属性编辑器与障碍物/红绿灯列表；不提供 Open/New/Export/格式选择等文件按钮；概览可关闭当前场景                                                                           | 概览与列表显示正确；关闭有未保存改动时先确认；关闭场景同时切回绘图阶段并隐藏 Scenarios 侧栏；再次进入场景模式自动创建新的干净未命名场景                                                                                  |
| FR-09-04 | 通过"编辑文档"打开宽幅场景文档对话框；支持 表单 / 原始 JSON 双模式切换                                                                                                                                                                                                                                                                                            | 对话框显示当前 raw 文档；表单与 JSON 模式可切换；关闭后返回场景面板                                                                                                                                                      |
| FR-09-05 | 文档编辑器支持嵌套 object/array/oneOf/enum/boolean/number/string 编辑与稳定 key；支持搜索与展开/折叠全部；原始 JSON 可格式化/应用；显示诊断/校验；扩展块（intelligentObstacleConfig / realisticPerceptionConfig / dynamicTrafficFlowConfig）与评分配置（baseGradeConfigFile / deselectDefaultMetric）提供专用区块、语料默认值一键添加、spawnPoints 与指标候选列表 | 编辑路径写回 raw；数组增删、嵌套对象正常；搜索过滤与折叠正常；数字支持负/-小数输入；oneOf 切换保留公共字段；扩展块/评分可一键补齐并编辑；诊断更新                                                                        |
| FR-09-06 | 场景保存/导出走全局入口：File 菜单 Export Scenario、命令面板、场景模式 `⌘S`（Scenarios 侧栏无 Export 按钮）；导出前提示场景/地图名称并下载 `<name>.json`                                                                                                                                                                                                          | 触发下载/导出并提示 `Exported current scenario and map`；无当前场景时提示 `No scenario to export`；导出后未保存标记清除                                                                                                  |
| FR-09-07 | 场景表单（Ego/Obstacle/TrafficLight/Events/Points）可编辑场景字段；障碍物支持 `miscObject` 与完整类别、`name`/`apolloId` 改名并同步引用（OS 名称非空唯一）、删除清理 storyboard、移动/旋转同步轨迹；事件支持 `relativeTargetSpeed`、`Ego` 参照、`triggeringEntities` rule/refs、条件 name/edge/delay、action name、多动作                                         | 表单修改回写场景文档；触发时间/速度/车道变更等字段生效；改名后 private/actor/event 引用同步；删除后无悬空 maneuverGroup/事件                                                                                             |
| FR-09-08 | 场景模式显示 Timeline 面板；轨道包含 Ego、Obstacle、Traffic Light 及关键帧                                                                                                                                                                                                                                                                                        | 轨道名称/颜色/关键帧时刻与场景文档一致                                                                                                                                                                                   |
| FR-09-09 | Timeline 播放控制：跳到前/后 1s、播放/暂停、停止、速度 0.25/0.5/1/2/4×、时间显示、时间尺与 playhead                                                                                                                                                                                                                                                               | 播放状态/速度/时间更新；playhead 与时间文本同步；不因每帧重渲染整树                                                                                                                                                      |
| FR-09-10 | 场景与地图共享 projString/OpenDRIVE resolver，可解析 xosc RoadPosition/LanePosition 等                                                                                                                                                                                                                                                                            | 带 OpenDRIVE resolver 的 xosc 位置解析短路/正确诊断                                                                                                                                                                      |
| FR-09-11 | 场景时间轴/文档编辑后，地图场景图层更新（ego/obstacle/traffic light）                                                                                                                                                                                                                                                                                             | 场景实体在地图上按当前时间显示；播放时位置变化                                                                                                                                                                           |
| FR-09-12 | 场景参考地图绑定：新场景/隐式未命名场景从已加载地图推导 `logicFile.filepath`（`modules/map/data/<name>`），header/info 带 mapId 时一并写入；Scenarios 侧栏显示声明地图与 match/mismatch/notLoaded 状态；渲染投影优先使用已加载地图 CRS                                                                                                                            | 加载地图后新建场景自动带绑定；导入场景显示声明与匹配状态；切换地图后投影不沿用旧值                                                                                                                                       |
| FR-09-13 | 场景引用完整性校验：悬空 entityRef（`Ego` 豁免）warning、重复实体名 error、重复 apolloId warning、空 `polyline.vertices` warning、`routingRequest` 首末航点与 `autoCarInfo.start/end` 不一致 warning（3 mm 容差）                                                                                                                                                 | 8930 的 106 m 偏差产生 warning；正常语料 0 diagnostics；不阻断编辑/导出                                                                                                                                                  |
| FR-09-14 | 场景回放：车道路由支持 successor 与相邻车道变道过渡，航点不一致时依次忽略并最终到 `autoCarInfo.end`；t=0 保持 `start.heading` 后平滑转向路径；静态障碍按真实盒尺寸判定阻挡，有相邻可行车道时规划避障绕行；单顶点静止 vehicle 保持作者位姿不吸附车道中心                                                                                                           | 69d 7c 经 U-turn 车道、8930 到 end、68807 事件触发、6a31 绕锥桶、892e 左转均通过回归；无可行间隙时保持原路线                                                                                                             |

### FR-10 工具箱

| 编号     | 需求                                                                  | 验收标准                                            |
| -------- | --------------------------------------------------------------------- | --------------------------------------------------- |
| FR-10-01 | 展示实体数、曲线数、点数统计                                          | 统计与当前 entities 同步                            |
| FR-10-02 | 道路点下采样：可输入/滑杆设置误差范围（米），执行后简化 road geometry | 容差必须为有限正数；结果提示成功/失败/统计；可撤销  |
| FR-10-03 | 重算派生字段：重新派生可编辑几何相关字段                              | 执行结果提示；长任务 busy 状态；不破坏锁定/用户覆盖 |
| FR-10-04 | 重算 Overlap：异步重算所有 overlap                                    | 执行期间按钮禁用/显示处理中；完成后结果提示         |
| FR-10-05 | 工具箱错误/警告/成功结果有不同样式与标题                              | 结果条展示 tone、标题、详情                         |

### FR-11 设置与持久化

| 编号     | 需求                                                                                                                                                                            | 验收标准                                        |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| FR-11-01 | Settings 为模态对话框，含 General / Map / Editing / Rendering 四个 tab                                                                                                          | tab 切换、关闭、Esc/外部关闭行为正确            |
| FR-11-02 | General：Undo History limit（有 min/max 校验）；Reset Layout to Default                                                                                                         | 修改后生效（按重启说明）；重置布局可用          |
| FR-11-03 | Map：Initial Viewport longitude/latitude/zoom；Grid enabled / Snap enabled 默认开关                                                                                             | 启动初始位置/缩放使用保存值；grid/snap 设置生效 |
| FR-11-04 | Editing：Lane Default half-width、default speed limit（km/h 与内部 m/s 互转）、default boundary type、Snap radius、Click drag threshold、Handle pick padding、Entity hit radius | 各字段范围限制与持久化正确；单位转换正确        |
| FR-11-05 | Rendering：Lane Arrow size/spacing/opacity、lane fill opacity、edge line width/opacity、center line width/opacity                                                               | 即时影响地图渲染；范围限制正确                  |
| FR-11-06 | 设置项通过 settings registry 注册，支持 tab/entry 类型 number/boolean/select/action                                                                                             | 新增设置项无需手写整页组件；SSR/测试稳定        |
| FR-11-07 | 布局和用户偏好持久化；应用重启恢复                                                                                                                                              | 刷新/重启后保留已保存设置与布局（按各字段说明） |
| FR-11-08 | 设置修改不破坏当前地图数据或撤销历史（除明确的 reset layout）                                                                                                                   | 修改渲染/编辑设置不修改 entities                |

### FR-12 导出

| 编号     | 需求                                                                                                                                                                     | 验收标准                                                                                                                               |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| FR-12-01 | 导出 `base_map.bin`（Apollo binary protobuf）                                                                                                                            | 文件下载；可被 Apollo proto 解码；实体/header 正确                                                                                     |
| FR-12-02 | 导出 `base_map.txt`（Apollo text protobuf）                                                                                                                              | 文件下载；文本可读/可解析；与 bin 结构等价                                                                                             |
| FR-12-03 | 导出 `sim_map.bin`                                                                                                                                                       | 文件名为 `sim_map.bin`；Map proto 合法；lane samples 清空、曲线降采样；header 保留                                                     |
| FR-12-04 | 导出 `routing_map.bin`                                                                                                                                                   | 文件名为 `routing_map.bin`；Graph proto 合法；节点/边符合 Apollo graph_creator 规则                                                    |
| FR-12-05 | 导出时应用可编辑 header patch；保留 projection/bounds；无 projection 的 local-ENU 导入且未切换投影时保持 header 无 projection/bounds                                     | version/date/district/generation/rev/vendor 写入 bytes；空字段删除；projection/bounds 不被旧 patch 覆盖；local-ENU 图不注入 projection |
| FR-12-06 | 导入地图导出时以缓存 raw map 为 base 保留未建模字段/topology/overlap；新建地图以 blank map 为 base                                                                       | 导入→导出保真；新建→导出为合法 Apollo map                                                                                              |
| FR-12-07 | 导出使用 worker，显示任务进度并处理错误                                                                                                                                  | 进度阶段显示；失败 `Export failed: ...`；不阻塞主线程                                                                                  |
| FR-12-08 | 导出文件名策略：base 带时间戳 `<base>-<timestamp>.<ext>`；sim/routing 固定 `sim_map.bin`/`routing_map.bin`                                                               | 文件名符合约定                                                                                                                         |
| FR-12-09 | 导出前校验/提示：无文档且无可导出实体提示 Nothing to export；新建地图需选择投影                                                                                          | 提示可读；取消投影则取消导出                                                                                                           |
| FR-12-10 | 导出后新建地图转为 created 文档并记住 header/bounds                                                                                                                      | 再次导出无需重复投影；StatusBar 反映文档                                                                                               |
| FR-12-11 | sim_map 算法：清空四类 sample；对 central/left/right curve 降采样（默认距离-only；可配置 angle threshold；普通 5m/急弯 1m）                                              | 与官方 sunnyvale_loop 语义对照通过；选项配置正确                                                                                       |
| FR-12-12 | routing_map 算法：CITY_DRIVING lane → node，跳过非 CITY_DRIVING/无效 U-turn；node cost/speed_limit/turn penalty；successor→FORWARD；可跨越边界→LEFT/RIGHT 及 change cost | 官方 sunnyvale_loop node 集合一致；encoder/decoder 可用                                                                                |
| FR-12-13 | 导出路由支持 header 版本/district                                                                                                                                        | routing_map 的 hdmap_version/hdmap_district 来自地图 header                                                                            |
| FR-12-14 | 不支持的能力有明确错误/说明                                                                                                                                              | 如 sim_map 暂无 text UI 入口；routing_map.txt 编码在 application/IO 层可用但菜单未暴露；不静默生成错误文件                             |

### FR-13 动作、菜单、命令面板、快捷键与可访问性

| 编号     | 需求                                                                                                                                                                                                                                                                                                                                                                            | 验收标准                                                                                                                                     |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-13-01 | Action Registry 提供 id/label/category/icon/shortcut/keybinding/menu/menuOrder/isToggle/uiSlot/drawTool/inCommandPalette 字段                                                                                                                                                                                                                                                   | 注册动作后菜单/命令面板/ToolStrip 自动反映                                                                                                   |
| FR-13-02 | File 菜单按阶段过滤：两阶段都有 Import Apollo Map / New Scenario / Open Scenario / Settings；绘图阶段另有 Export base bin/txt、Export sim_map、Export routing_map；场景阶段另有 Export Scenario（`⌘S`）。New/Open Scenario 为全局入口（Scenarios 侧栏不再有文件按钮），New Scenario 打开格式选择对话框（openscenario / classic），Open Scenario 首次缺投影时弹 ProjPickerDialog | 顺序/分隔线/快捷键展示正确；New/Open Scenario 成功后切到场景阶段并显示 Scenarios 面板；取消对话框/选择器/投影不切阶段；`⌘S` 导出当前阶段产物 |
| FR-13-03 | Edit 菜单：Undo、Redo、Copy、Paste、Delete、Connect Lanes、Boundary Brush 等                                                                                                                                                                                                                                                                                                    | 可执行/禁用状态与选中/锁定态匹配                                                                                                             |
| FR-13-04 | View/About 菜单：workspace view toggle、Reset Layout、Command Palette、About、Help                                                                                                                                                                                                                                                                                              | 菜单项与当前模式（drawing/scene）过滤正确                                                                                                    |
| FR-13-05 | ToolStrip 快捷键：H 默认模式、C Connect、V Boundary Brush、P/B/A/R/G 绘制工具                                                                                                                                                                                                                                                                                                   | 按键切换模式/工具；状态高亮同步                                                                                                              |
| FR-13-06 | 全局快捷键：⌘S 导出 bin、⇧⌘S 导出 txt、⌘Z/⇧⌘Z、⌘C/⌘V、Delete/Backspace、⌘G、⌘K、⌘,                                                                                                                                                                                                                                                                                              | 按键平台映射正确；输入框中不误触                                                                                                             |
| FR-13-07 | Command Palette 展示可搜索命令、分组/排序、toggle 状态、快捷键                                                                                                                                                                                                                                                                                                                  | 搜索匹配 label/category/快捷键；回车执行；toggle 显示                                                                                        |
| FR-13-08 | 键盘/焦点可访问性：dialog 用原生 `<dialog>`，按钮有 aria-label/title/role，fieldset 用于组，表单标签可关联                                                                                                                                                                                                                                                                      | 键盘 Tab/Enter/Esc 可操作；关键控件具备可读名称                                                                                              |
| FR-13-09 | 菜单/动作在绘图/场景模式按定义过滤                                                                                                                                                                                                                                                                                                                                              | 场景模式只显示适用动作；视图 toggle 状态正确                                                                                                 |

### FR-14 桌面端、许可证与安全

| 编号     | 需求                                                                                                                   | 验收标准                                                            |
| -------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| FR-14-01 | Electron 桌面壳支持无边框/标题栏集成、平台状态展示                                                                     | 桌面端窗口可拖拽/最小化/最大化/关闭；StatusBar 显示平台/window 状态 |
| FR-14-02 | 桌面端文件打开/保存通过系统对话框（如启用）；Web 端通过文件 picker + 下载                                              | 两平台导入/导出可用                                                 |
| FR-14-03 | License 状态机支持：trial、activated、expired_trial、expired_license、tampered、machine_mismatch、invalid、not_started | 状态显示与 canEdit 一致；过期/异常为只读                            |
| FR-14-04 | LicenseBanner 按状态显示提示/操作按钮（Activate/Manage license）                                                       | trial > 3 天隐藏；剩余 ≤3 天/激活临期/异常显示；文案正确            |
| FR-14-05 | ActivationDialog 显示机器码、复制机器码、输入/提交激活码、错误提示、关闭/取消                                          | 复制成功反馈；激活成功关闭并更新状态；失败显示错误                  |
| FR-14-06 | 只读模式阻止地图编辑（编辑入口/表单/快捷键）                                                                           | 失效许可状态下不能修改地图，但仍可浏览/导出？按设计；至少编辑被禁   |
| FR-14-07 | 离线激活 token 支持机器绑定/签名校验/到期时间/永久许可                                                                 | 非法/篡改/异机 token 被正确拒绝并进入对应状态                       |
| FR-14-08 | Electron hardening：完整性校验、许可证/敏感模块保护、无签名密钥时仍可本地构建验证                                      | hardening 脚本与 verify 通过；篡改可检出                            |
| FR-14-09 | 桌面端离线文档/帮助可本地打开                                                                                          | About/Help 在无网络下可用                                           |
| FR-14-10 | Desktop/Web 共用同一套 store/UI 逻辑，平台差异隔离在 bridge/adapter                                                    | 功能在 Web/Electron 下行为一致（除文件对话框/窗口 API）             |

### FR-15 非功能需求

| 编号     | 需求                                                                                                                              | 验收标准                                                                                                          |
| -------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| FR-15-01 | 大图性能：worker 解码/投影/编码；cold/hot 分层；空间索引；增量更新                                                                | 官方大地图导入/编辑不冻结主线程；关键交互延迟可接受；benchmark 预算通过                                           |
| FR-15-02 | 数据正确性：导入→导出 round-trip 保留官方 proto 字段（除明确允许的派生差异）；纯属性编辑与未变几何的全量 reconcile 不产生字段漂移 | 官方地图 278 个字段路径保真；空值/未建模字段不丢；官方 overlap ID/objects/region 与 lane 拓扑保留；reconcile 幂等 |
| FR-15-03 | 确定性：同输入几何派生结果稳定；ID 生成可预测/不冲突                                                                              | 重复操作/撤销重做后结果一致；测试可复现                                                                           |
| FR-15-04 | 错误隔离：导入/导出/worker/OpenDRIVE/scenario 失败给出错误提示，不崩溃、不损坏当前文档                                            | 错误路径测试通过；恢复后可继续编辑                                                                                |
| FR-15-05 | 撤销/重做与派生一致：undo 后 topology/overlap/road boundary/cache 不残留                                                          | 对应操作测试通过                                                                                                  |
| FR-15-06 | 可测试性：core/io 纯函数可单测；registry/worker/表单有单测；官方地图可验收                                                        | `pnpm test`/targeted tests 通过；architecture boundaries lint 通过                                                |
| FR-15-07 | 跨平台：macOS/Windows/Linux 桌面构建；浏览器主流；Node 22+ pnpm                                                                   | CI 三平台构建通过；Node 版本满足                                                                                  |
| FR-15-08 | 离线可用：无网络时核心编辑/导入/导出/许可/帮助可用                                                                                | 断网启动/编辑/导出不依赖外部服务                                                                                  |
| FR-15-09 | 持久化安全：布局/设置/许可存储与恢复符合平台约定；不泄露敏感信息                                                                  | 重启恢复正确；日志/导出不泄露激活码/密钥                                                                          |
| FR-15-10 | 可维护性：分层依赖边界、单一元素描述源、统一 mutation pipeline、统一 IO/Application 边界                                          | ESLint `no-restricted-imports` 通过；新增元素/动作遵循 registry                                                   |

---

## 3. 现有能力边界与已知限制

以下限制是当前实现边界，测试用例应覆盖“行为符合当前设计”，同时作为后续产品决策项。新资产（commit `ecc1689`）的逐图/逐场景审计与实现结果见 [2026-12-25 新资产能力审计](../../audits/2026-12-25-new-assets-capability-audit.md)。

1. **Road / section**：没有地图画布绘制工具与数值点编辑，只能 LayerTree 新建空 road/section，再把 lane 拖入 section 生成 boundary；section 仅空 section 可删除，暂不支持 rename/reorder/非空删除确认；road boundary 由最外侧 lane 自动派生 LEFT/RIGHT edge，不支持手工边类型/holes 或“保留原边界”开关。
2. **Lane 采样与宽度**：宽度字段按比例缩放逐点宽度剖面；没有逐点 sample / road sample 表格，不能手工新增或逐点编辑宽度剖面。
3. **Lane boundaryType / virtual**：支持枚举改写首段与 JSON 整表编辑、boundary brush；`virtual` 可编辑；多段边界类型按 s 随长度缩放保留。
4. **Header / 投影**：文本 metadata 可编辑；projection 通过 ProjPicker 切换，bounds 只读；local-ENU 导入保持无 projection；`metaInfo.json`、`current_start_point.txt` 等附属文件不读取也不生成。
5. **Overlap**：仍不支持手动创建/删除 overlap、编辑 participants/start_s/end_s 或 region 顶点；region polygon 仅 lane×crosswalk 自动派生并可 pin；已有 pair 的 ID/数值在语义未变时保留。
6. **sim_map / routing_map**：导出 UI 提供 base `.bin`/`.txt`、sim_map `.bin`、routing_map `.bin`；`routing_map.txt` 编码能力已在 application/IO 层实现但菜单未暴露；sim_map `.txt` 无 UI 入口；sim/routing 参数使用代码默认配置。
7. **OpenDRIVE**：支持 `.xodr` 导入及转换诊断；暂无 OpenDRIVE 导出。
8. **地图附属能力**：无地图 raw proto/JSON 字段编辑器；`parkingLot`/`speedControl` 为未支持类型；signal 子灯不能增删或编辑 location；拖动 lane 顶点会把多段中心线合并为单段。
9. **Scenario 高级结构**：时间轴只读；storyboard 仅建模首组首条件，不支持 AND/OR 多条件组、`speedCondition`、act/story 触发、event priority/maxExecutionCount；非 `worldPosition` 位置不在语义模型内；红绿灯 `UNKNOWN`/`BLACK` 折叠为 `RED`；轨迹顶点仅表单数值编辑；`gradeConfig` 内联指标仅表单/raw，仿真不评分；`scenario_set.json` 不读取，仍单文件打开；只导出 Apollo JSON（xosc 仅导入）。
10. **预览语义**：密集静态障碍且无相邻可行车道时 ego 仍会被挡停；源数据偏差（如 8930 end≠末航点）以 warning 提示但原样保留。
11. **导入方式**：当前通过文件选择器（Apollo/OpenDRIVE/场景），未提供地图文件拖放导入的独立交互。
12. **桌面端/许可**：离线激活与 hardening 需在 Electron 构建产物验证；Web 端无本地文件系统直写。

---

## 4. 变更约定

- 新增实体类型：先更新 `src/core/elementDescriptors.ts`，再补 factory/bridge/inspector/derive 规则与测试。
- 新增动作：放入 action registry，使用 `ActionId` 类型，并补菜单/命令面板/快捷键/测试。
- 新增写入操作：必须经过 `src/store/mapMutationPipeline.ts`，不得在组件内手写 topology/overlap/road boundary 更新；新增派生字段须在 `src/core/elements/topologyAffecting.ts` 声明其影响面，纯属性字段不得触发派生重算。
- 新增实体 ID 改名引用面：必须更新 `src/core/elements/renameEntityId.ts` 的引用遍历并补改名/撤销/冲突测试。
- 新增投影/导入启发式：须在 `src/io/proto/projection.ts` 与 `src/io/apolloIO.worker.ts` 同时处理，并验证 header 保真。
- 新增 IO/导入导出能力：协议放 `io/`，编排放 `application/`，测试用依赖注入 bridge/port。
- 需求编号稳定：后续拆细/变更需求时保留旧编号或新增后缀，不重排。
