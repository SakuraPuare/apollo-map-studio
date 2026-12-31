---
title: 精确复刻流水线
description: '从空白工作区通过纯 UI 复刻下采样地图与场景的端到端架构：目标生成、preserveDerived 不变量、批量属性、严格非几何比对与几何偏差、场景表单树编写、录屏与媒体流水线。'
---

# 精确复刻流水线

本页说明「从空白工作区完全通过真实 UI 重画一张地图或一个场景，并证明导出结果与源目标一致」的工程架构与不变量。

两类验证对象的契约不同：

- **地图**：实体按 `entityType + id` 匹配（与数组顺序无关）；所有**非几何字段**（`header`、`editor_meta` 存在性、实体属性、拓扑、道路分组、Overlap 成员等）严格相等；**几何**按米为单位报告数值偏差，几何缺失计为失败。该契约同时覆盖像素量化的真实鼠标绘制与逐字段一致性。
- **场景**：导出 JSON 与原始 source JSON 深度相等（`abs 1e-6 / rel 1e-12`，数组顺序敏感），并分别校验语义字段与 raw-only 扩展字段。

操作流程见 [精确复刻与校验](../guide/exact-retrace-and-verification.md)，工具参数见
[exact-map-cli 参考](../reference/exact-map-cli.md) 与 [retrace 脚本参考](../reference/retrace-scripts.md)。

## 1. 总览

```mermaid
flowchart TB
  subgraph Target["1. 目标生成（真实 UI）"]
    SRC[原始 base_map.bin/txt] --> IMPORT[File → Import Apollo]
    IMPORT --> TB[Toolbox: tolerance 0.25<br/>Apply simplification]
    TB --> EXPORT1[File → Export Apollo Map .txt]
    EXPORT1 --> BASE[.tmp/retrace-targets/&lt;map&gt;/base_map.txt<br/>+ target-report.json]
  end

  subgraph Recipe["2. 目标派生"]
    BASE --> CLI1[exact-map-cli build-recipes]
    CLI1 --> DRAW[draw.json<br/>几何绘制配方]
    CLI1 --> ATTR[attributes.json<br/>非几何属性表]
    CLI1 --> META[target-meta.json]
  end

  subgraph MapRetrace["3. 地图复刻（纯 UI）"]
    DRAW --> BLANK[空白工作区]
    ATTR --> BULK[Toolbox → Entity attributes<br/>TSV 批量应用]
    BLANK --> FAST[drawGeometryFast<br/>sticky draw + 真实鼠标 + Enter]
    FAST --> BULK
    BULK --> HEADER[Metadata 表单<br/>header / projection / bounds<br/>关闭 Include editor metadata]
    HEADER --> EXPORT2[File → Export Apollo Map .txt]
    EXPORT2 --> OUTMAP[.tmp/retrace-exports/maps/&lt;map&gt;.txt]
  end

  subgraph VerifyMap["4. 严格校验"]
    OUTMAP --> CLI2[exact-map-cli verify<br/>compareExactMapTrees]
    BASE --> CLI2
    CLI2 --> REPORT[.tmp/retrace-reports/map-exactness.json]
  end

  subgraph Scenario["场景流水线（纯 UI）"]
    SREC[场景 recipe] --> NEW[File → New Scenario<br/>选择格式与 Custom PROJ]
    NEW --> ENTITIES[画布工具 + Inspector<br/>ego / 障碍物 / 信号灯]
    ENTITIES --> FORM[ScenarioPropertiesEditor 表单树<br/>扩展区块 / grading / 未知字段逐项 JSON]
    FORM --> EXPORT3[File → Export Scenario]
    EXPORT3 --> OUTSCN[.tmp/draw-recipes/exported/scenarios/&lt;name&gt;.json]
    SRCJSON[原始 source JSON] --> DIFF[语义 / raw extras / 完整 JSON 深比较]
    OUTSCN --> DIFF
  end

  subgraph Media["5. 录屏 / WebP / 画廊"]
    REC[record-exact-videos.mjs] --> RAW[.tmp/retrace-videos-raw]
    RAW --> CONV[convert-retrace-media.mjs] --> WEBP[docs/public/retrace-media]
    WEBP --> GAL[build-retrace-gallery.mjs] --> GALLERY[docs/guide/retrace-gallery.md]
    REPORT --> GAL
  end

  OUTMAP -. 录制.-> REC
  OUTSCN -. 录制.-> REC
```

核心设计原则：

1. **真实 UI 完成全部编辑**。几何由真实画布点击绘制，非几何字段由 Toolbox 批量属性对话框、Inspector 表单、Metadata 表单以及场景属性表单树写入。精确复刻不导入目标快照，也不粘贴整份 JSON 模板。
2. **几何与非几何分层验证**。鼠标点击天然带有屏幕像素量化误差，因此几何以「米」为单位量化偏差；身份、属性、拓扑、Overlap 与 header 不允许漂移，由严格比较器逐字段把关。
3. **同一套 UI 同时服务人工编辑与自动化验证**。E2E 使用的 testid、表单控件与 store 动作就是用户可用的功能，不存在只供测试使用的旁路。

## 2. Canonical 0.25 m 目标生成

目标由 `tests/e2e/build-retrace-targets.spec.ts` 通过真实 UI 生成，产物为
`.tmp/retrace-targets/<map>/{base_map.txt, target-report.json}`。

- **选择**：`BUILD_RETRACE_TARGET_ALL=1` 选择全部 fixture 地图；
  `BUILD_RETRACE_TARGET_MAP=map1,map2` 选择子集；都未设置时测试跳过。
  fixture 元数据来自 `tests/e2e/fixtures/draw-recipes/maps/*.json`。
- **导入**：`setRealFilePicker(page, true)` + `page.waitForEvent('filechooser')` +
  `File → Import Apollo`，大 `.bin`/`.txt` 从磁盘直接读入，不经过 CDP 传字节。
- **投影**：无 header 的地图导入时出现 `Choose Coordinate System` 对话框，按 fixture
  的 `projection` 选择（`chooseProjection`）。
- **等待导入完成**：状态栏文件名等于源文件名，并显示 `lane=<n> road=<n>` 计数。
- **Toolbox 下采样**：通过 `View → Toolbox` 打开面板；容差输入框
  `input[type="number"][aria-label="Tolerance (m)"]` 为默认 `0.25`；等待 `Points`
  指标 > 0 且 `Apply simplification` 可用后点击。结果文本必须匹配
  `Updated [\d,]+ entities, points [\d,]+ → [\d,]+` 或
  `No road or lane points to simplify`；`Tool execution failed` / `Map changed` /
  `Editing temporarily unavailable` 视为失败。
- **导出**：`File → Export Apollo Map (.txt)`。带投影/header 的导入地图不会再次弹出投影
  对话框。下载 blob 由 `readBlobTextToFile` 以 4 MiB 分块读取并流式落盘为
  `base_map.txt.tmp`，同时按顶层 `field {` 统计块数量（`raw`、`counts`、`hasHeader`、
  `hasEditorMeta`）；校验写入字节数等于 blob 大小后原子重命名为 `base_map.txt`。
- **失效处理**：重新生成目标会删除旧 `draw.json`、`attributes.json` 与
  `target-meta.json`，必须重新执行 `exact-map-cli build-recipes`。
- **报告**：写出 `target-report.json`（字段见
  [exact-map-cli 参考](../reference/exact-map-cli.md)）。spec 断言目标导出包含
  `header` 块。
- **长耗时约定**：目标生成属于长耗时操作，遵循
  [长耗时操作设计规范](./long-running-tasks.md)；Toolbox 使用 `useTaskProgressStore`
  汇报进度，E2E 单测超时 2 小时，导入/简化等待上限 10 分钟。

### 2.1 preserveDerived：下采样只减点，不重算派生

这是目标能够代表原图的核心不变量。

`Toolbox simplify` 对 lane/road 曲线执行 RDP 下采样后，如果走常规批量写回
`applyMapMutationAsync`，会重算 lane 边界/采样、lane 拓扑、Overlap 与 road boundary。
即使点集没有变化，这些派生字段也可能按新几何重算，导致目标在地图计数、ID、道路分组、
拓扑与 Overlap 上漂移，不再与原始地图保持「仅几何下采样」的对应关系。

实现约束：

1. `src/core/toolbox/geometryTools.ts` 的 `simplifyLane` 只简化 `centralCurve`、
   `leftBoundary.curve`、`rightBoundary.curve`，保留 `leftSamples` / `rightSamples` /
   `topology` 等字段原样返回；`simplifyRoad` 只简化 section 边界外环/孔洞的点，不重建 road
   结构。`simplifyCurve` / `simplifySegment` 在段变化时更新该段的 `startPosition`、`length`、
   `heading`、`s`（以及后续段的累计 `s`），但不派生 lane 边界或采样。
2. `src/features/editor/components/panels/ToolboxPanel.tsx` 的 `runSimplify` 在
   `simplifyRoadGeometryAsync` 之后调用
   `applyEntitiesAsync(result.changes, { preserveDerived: true, onProgress })`。
3. `src/store/mapStore.ts` 的 `applyEntitiesAsync(..., { preserveDerived: true })`
   先计算 upserts，直接写入新的 `entities` Map，然后只重置共享空间索引、lane arc-length
   缓存与 lane topology 缓存，跳过 derive 管线。普通 `applyEntitiesAsync` 仍走异步 mutation
   管线并在提交前检查 `get().entities !== current` 返回 `'stale'`。

不变量：**Toolbox 下采样只改变 lane/road 曲线点数与必要段元数据，实体集合、ID、拓扑、
Overlap、采样宽度、属性与道路分组保持不变**。因此下采样目标与原图实体计数一致。

> `重算派生字段`（`runRederive`）与 `重算 Overlap`（`runOverlap`）不传
> `preserveDerived`，保持完整重算语义。同样，`RoadForm` 的边界编辑与 section/laneIds
> 编辑显式传 `preserveDerived: true`，避免 road-boundary reconcile 覆盖用户刚编辑的
> outer/hole 边。

## 3. 目标派生：`draw.json`、`attributes.json` 与 `target-meta.json`

`scripts/exact/recipes.ts` 把已下采样目标解码为三份派生产物，由
`exact-map-cli build-recipes` 写出：

| 产物               | 内容                                                                                                             |
| ------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `draw.json`        | tolerance=0 的几何绘制配方（lane/polygon/line/road 分组、lane 宽度与方向、包围盒、统计）                         |
| `attributes.json`  | 非几何属性表（`header`、`lanes`、`roads`、`overlaps`、`signals`、`other`），供批量属性对话框与 Metadata 表单使用 |
| `target-meta.json` | 目标统计（字节数、各类实体数、可绘/退化 lane 数、点数统计）                                                      |

构建方式：

- `buildTargetRecipe(name, targetFileAbs)` 读取 `base_map.txt`，调用 `decodeMapText`；
- 投影优先取 header 的 PROJ 字符串（`readHeaderProjString` + `resolveImportProjection`），
  无 header 时用 `sampleMapPointCoordinates` + `suggestProjectionForHeaderlessMap`；
- 依次执行 `apolloMapToLonLat` 与 `apolloMapToEntities`，从解码后的目标与桥接实体同时生成
  几何配方与属性表；
- `attributes.lanes[i]` 与 `draw.json.lanes[i]`、`attributes.roads[i]` 与
  `draw.json.roads[i]` 保持相同顺序，因此批量属性按位置写回时与绘制实体一一对应。

### 3.1 几何绘制配方

- **lane**：取 `centralCurve` 全部点，仅去除连续重复点，不再二次简化。宽度由左右采样平均值
  得到并吸附到预设 `[2.5, 2.75, 3.0, 3.25, 3.5, 3.75]`（仅影响绘制视觉；真实宽度由属性表与
  采样字段恢复）。估算长度 < 0.55 m 或点数 < 2 标记 `degenerate: true`。
- **road**：`sections` 映射到 `lanes` 索引，保留可选 `junctionId`。
- **polygon**：`junction / pncJunction / parkingSpace / crosswalk / clearArea / area`，去除
  连续重复点与闭合末点；`parkingSpace` 至少 4 点，其他至少 3 点。
- **line**：`signal / stopSign / yieldSign / speedBump / barrierGate`，取 `stopLines`
  或 `position` 的第一条 curve，去除连续重复点，至少 2 点。
- 顶层还包含 `bounds`、`counts`、`stats`、`projection`、`toleranceMeters: 0`、
  `targetFile` 等字段。

绘制配方只提供让真实 UI 可操作的几何骨架；道路、Overlap、拓扑与全部属性由下一步的 UI
属性写入恢复。

### 3.2 非几何属性表（`attributes.json`）

- `header`：`version / date / district / generation / rev_major / rev_minor / vendor`
  （字节字段按 latin1 解码为字符串）、`projection.proj`、`left / top / right / bottom`；
  仅包含目标中出现的字段。
- `lanes`：`id / type / turn / direction / speedLimit? / junctionId / predecessorIds /
successorIds / leftNeighborForwardIds / rightNeighborForwardIds /
leftNeighborReverseIds / rightNeighborReverseIds / selfReverseLaneIds / overlapIds /
leftBoundaryTypes / rightBoundaryTypes / leftVirtual? / rightVirtual?`。
- `roads`：`id / type? / junctionId / sections[]`；每个 section 包含 `id`、过滤到配方
  lane 集合内的 `laneIds`，以及可选的 `boundaryEdgeTypes`（`outer` 与 `holes` 每条边的
  `type` 枚举名）。
- `overlaps`：`id / objects[]`（lane 对象带 `laneOverlapInfo`，crosswalk 对象带
  `regionOverlapId`）/ `regionOverlapIds` / 可选 `regionOverlaps[]`（仅当存在非空多边形时
  写出，包含 `id` 与 `polygons[].points`）。
- `signals`：`id / type / signInfo / subsignals[]`（`id / type / location?`）/ `overlapIds`。
- `other`：其余实体类型的 `entityType / id / type? / heading? / junctionId? / name? /
overlapIds`。

## 4. 纯 UI 地图复刻

入口为 `tests/e2e/helpers/exactMapRetrace.ts` 的 `runExactMapRetrace`，由
`tests/e2e/exact-retrace-maps.spec.ts` 按 `EXACT_RETRACE_MAP` 或 `EXACT_RETRACE_ALL=1`
驱动。目标目录必须同时存在 `draw.json`、`attributes.json` 与 `base_map.txt`。

### 4.1 快速真实 UI 绘制

实现在 `tests/e2e/helpers/blankMapDraw.ts` 的 `drawGeometryFast`：

1. **空白初始化**：`installBlankDrawInit` 通过 `addInitScript` 关闭 snap/grid、重置视图中心
   与 lane 默认值；`openBlankWorkspace` 打开 `/`，确认 `status-app-mode=Drawing`、
   `status-entity-count=0` 且 MapLibre canvas 尺寸有效。`fitRecipe` 以 `recipe.bounds`
   调整视野。
2. **sticky draw**：打开 `draw-keep-tool-toggle`（`aria-pressed=true`），提交一个实体后
   工具保持激活。
3. **按元素批处理**：lane 设置 `direction=oneWay`、`count=1` 与宽度预设后选
   `draw-tool-lane-drawBezier`；polygon 与 line 按 `element` 分组，每组切换一次元素与绘制
   工具。
4. **逐实体绘制**：
   - `projectFastEntity` 把经纬度投影到屏幕；实体离屏或屏幕跨度 < 140 px / > 700 px 时先
     `fitBounds(bbox + 15% padding, { padding: 70, animate: false, maxZoom: 22 })`；
   - 记录模式下相机始终对当前实体取景（`padding: 120`、`maxZoom: 20`），保持上下文可见；
   - 真实鼠标 `page.mouse.click` 逐锚点点击；相邻点 < 5 px 时等待满 560 ms，避免 Chrome
     将点击标记为 `detail>=2` 而丢弃；
   - 按 `Enter` 提交，并轮询 `status-entity-count` 确认增长。
5. **退化与拒绝兜底**：`fallbackDegenerateLanes` 用可点击的哑元线段/多边形提交不可绘的
   退化 lane；`fallbackOnReject` 对一次提交失败重试更慢的点击与更紧的取景，仍失败则提交哑元
   图形。结果记录 `fallbacks` 与 `retried`。
6. **断言**：初始实体数必须为 0；`drawn.total` 必须等于目标可绘实体总数
   `expectedEntities`；状态栏实体计数不小于 `drawn.total`。

绘制阶段不追求像素级坐标精度，也不做逐点重试；几何偏差随后由校验器量化。

### 4.2 Toolbox 批量实体属性（`MapAttributesDialog`）

`MapAttributesDialog` 是 Toolbox 的批量非几何属性入口，按钮为
`data-testid="toolbox-map-attributes"`（「Entity attributes…」）。对话框是原生
`<dialog data-testid="map-attributes-dialog">`，包含：

- 实体类型下拉 `map-attributes-type`；
- 表头提示（当前类型的 TSV 列名）；
- 多行文本框 `map-attributes-input`；
- 应用/取消按钮 `map-attributes-apply` / `map-attributes-cancel`；
- 行级错误 `map-attributes-error` 与成功状态 `map-attributes-status`。

批量属性的模型与纯逻辑位于 `src/core/elements/attributes/`：`spec.ts` 声明支持类型、列集合与
每类型适用列（`OTHER_TYPE_SPECS`），`types.ts` 定义行结构，`parser.ts` 执行表驱动的 TSV 解析，
`apply.ts` 作为纯函数把行应用到实体 Map。`MapAttributesDialog` 只负责对话框状态与展示，并委托
`mapStore.applyBulkAttributes(type, tsv)`；后者调用 parser/apply，把整批作为一次原子、可撤销的
store 写入，不走 derive 管线，只重置空间索引、lane 拓扑与 arc-length 缓存。

解析器要求首行是 TSV 表头、后续为非空数据行；表头校验一次性检查列布局、重复列与每类型的
适用性，并预计算列索引，随后逐行按索引读取（不重建 record、不重复扫描表头）。任何表头/列数/
枚举/不适用列/重复 ID 错误都返回带行号的消息，且**解析或验证失败时地图完全不变**。

支持的实体类型：`lane / road / overlap / signal / stopSign / yieldSign / speedBump /
barrierGate / junction / parkingSpace / crosswalk / clearArea / pncJunction / area /
parkingLot / rsu / polygon / polyline / bezier / arc / rect / catmullRom / speedControl`。
其中 `polygon / polyline / bezier / arc / rect / catmullRom / speedControl` 是**仅重命名**类型
（`OTHER_TYPE_SPECS` 的字段表为空）：表头只允许 `id`，任何标量列都会被解析器以「不适用列」
拒绝，而不在校验后静默忽略。

列与编码：

| 类型      | 必需列                                                                                                                                                                                                              | 可选尾列                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `lane`    | `id, type, turn, direction, speedLimit, junctionId, predecessorIds, successorIds, leftNeighborForwardIds, rightNeighborForwardIds, leftNeighborReverseIds, rightNeighborReverseIds, selfReverseLaneIds, overlapIds` | `leftBoundaryTypes, rightBoundaryTypes, leftVirtual, rightVirtual` |
| `road`    | `id, type, junctionId, sections`                                                                                                                                                                                    | `boundaryEdgeTypes`                                                |
| `overlap` | `id, objects, regionIds`                                                                                                                                                                                            | `regionPolygons`                                                   |
| `signal`  | `id, type, signInfo, subsignals`                                                                                                                                                                                    | `overlapIds`                                                       |
| 其他      | `id` 加该类型适用列；列集由 `OTHER_TYPE_SPECS` 声明（见下表后说明）                                                                                                                                                 | —                                                                  |

其他类型适用列：

- `stopSign` / `junction`：`type`（枚举可选）、`overlapIds`；
- `barrierGate`：`type`（枚举必填）、`overlapIds`；
- `parkingSpace`：`heading`（必填）、`overlapIds`；
- `area`：`type`（枚举必填）、`name`、`overlapIds`；
- `rsu`：`junctionId`、`overlapIds`；
- `yieldSign / speedBump / crosswalk / clearArea / pncJunction / parkingLot`：`overlapIds`；
- `polygon / polyline / bezier / arc / rect / catmullRom / speedControl`：仅 `id`。

编码约定：

- ID 列表用 `,` 分隔；空单元格表示空列表。
- 边界类型条目用 `|` 分隔，每条为 `s:类型+类型` 或省略 `s` 的 `类型+类型`；类型取
  `UNKNOWN / DOTTED_YELLOW / DOTTED_WHITE / SOLID_YELLOW / SOLID_WHITE / DOUBLE_YELLOW / CURB`。
- `leftVirtual` / `rightVirtual`：`true` / `false` / 空单元格（清除可选字段）；列缺失表示保留原值。
- road `sections` 形如 `sectionId:lane1,lane2;sectionId2:lane3`。
- road `boundaryEdgeTypes` 形如 `sectionId:outer:TYPE,TYPE|hole0:TYPE;...`；边类型为
  `UNKNOWN / NORMAL / LEFT_BOUNDARY / RIGHT_BOUNDARY`，数量必须与派生边界边数一致，否则整批失败。
- overlap `objects` 用 `|` 分隔：`lane:id:startS:endS:isMerge:regionId`、
  `crosswalk:id:regionId` 或 `type:id`；空字段可省略。
- `regionPolygons` 按 `regionIds` 顺序用 `;` 分隔区域，区域内用 `^` 分隔 polygon，polygon
  内用 `+` 分隔点，点为 `x:y` 或 `x:y:z`；空单元格保留已有 polygon。
- signal `subsignals` 用 `,` 分隔，每项为 `id:type` 或 `id:type:x:y[:z]`。
- signal `signInfo` 用 `,` 分隔，当前只接受 `NO_RIGHT_TURN_ON_RED`（可为空列表）。

写回语义：

- `lane` / `signal` 以及除 `rsu` 外的其他类型按现有实体的插入顺序**位置写回**并更新属性；
  行数超过现有实体数时报错（先绘制再写属性）。ID 变更在同一次应用末尾统一提交给核心
  `renameEntityIds`：它对整批映射的**最终 id 集合**做校验（交换 `a↔b` 与链式 `a→b, b→c` 均可
  成功），通过 `planDerivedIdRenamesBatch` 一次性规划派生 Overlap / region id，并在单次遍历中
  重写全部引用；任何重命名被拒绝时整批失败并按发起行号报错，输入地图保持不变。
- `rsu` 在缺少对应实体时可以按属性行直接创建；其余没有现有实体的类型要求先绘制几何。
- 仅重命名类型（`polygon / polyline / bezier / arc / rect / catmullRom / speedControl`）通过
  同一位置写回流程更新 ID；不匹配的标量列由解析器预先拒绝。
- `road` 按 ID 创建或替换，保留同 ID section 的已有 boundary 并调用
  `reconcileRoadBoundariesForRoadIds`，随后应用可选边类型覆盖。
- `overlap` 行描述完整的 Overlap 集合：未出现在本批中的既有 Overlap 会被删除，并从参与实体的
  `overlapIds` 中清理引用；同 ID region 的 polygon 在未给出覆盖时保留。

E2E 编排（`exactMapRetrace.ts`）：

1. 绘制阶段可能自动派生 Overlap。若目标 `attributes.overlaps` 为空且存在派生 Overlap，先通过
   Layers 面板逐项删除；否则由 Overlap 属性批次整体替换。
2. **临时 ID 阶段**：测绘生成的 `lane_1` 等 ID 可能与目标的 `lane_0` 冲突。先按位置把
   lane/signal/未被跳过且需要重命名的其他实体重命名为无冲突临时 ID，并清空引用字段。
3. **目标阶段**：依次应用 lane、signal、其他实体、road、overlap 的 TSV 批次，每次校验
   `applied` 行数与状态文本。
4. 校验应用后的实体计数等于
   `drawn + roads + overlaps + createdRsu`；几何缺失、画布未绘制且不能仅靠属性创建的类型
   （例如没有绘制实体的 `junction` 等，`rsu` 除外）记入 `skippedOther`。

### 4.3 Metadata 表单与导出选项

Outline 面板的 `MapMetadataForm`（通过 `view:outline` 打开）提供：

- header 文本字段：`version / date / district / generation / rev_major / rev_minor /
vendor`，testid 为 `metadata-header-<field>`；所有地图类型均可编辑；
- 投影输入 `metadata-header-projection` 与边界输入 `metadata-bounds-left|top|right|bottom`：
  仅空白地图（`info === null`）与 `source: 'created'` 的已绘制地图可编辑；
- `metadata-include-editor-meta` 复选框（`Include editor metadata`）。

导入地图（`source: 'imported'`）与 OpenDRIVE 地图（`source: 'opendrive'`）的投影和 bounds
由导入/投影管线维护：`MapMetadataForm` 隐藏投影输入并将 bounds 显示为只读行，Source Info 仍
保留投影摘要与 `Edit` 按钮（`switchMapProjection`）；`apolloMapStore.updateHeaderField` 对
这些地图忽略投影/bounds 写入。空白/created 地图的投影编辑会同步更新
`info.projString`（若 `info` 已存在）与 `header.projection.proj`，保证坐标转换与
`Header.projection` 来自同一值。

导出管线与 `apolloMapStore.includeEditorMeta` / `header` 的交互：

- `includeEditorMeta` 默认 `true`；关闭时导出不写 `editor_meta`（也不写 entity sources），
  复刻地图通常关闭以匹配没有 `editor_meta` 的目标。
- 空白地图与 created 地图（`baseMapSource: 'blank'`）导出走 `applyBlankHeaderPatch`：
  **只写出 Metadata 表单中显式设置的 header 字段**，不伪造投影也不重算 bounds。空白/created
  地图声明了 header 投影时，导出把同一声明同时作为坐标转换投影（`projString`）并写入
  `Header.projection`；`info === null` 的空白地图未声明投影时才弹出
  `Choose Coordinate System`，该选择仅用于坐标转换，不写入 header；`info` 已存在的 created
  地图未声明 header 投影时沿用 `info.projString` 转换且不补造 header projection。首次导出后
  `rememberCreatedExport` 只保留既有 header，不会事后补造 header。
- 导入地图（`source: 'imported'`）导出走 `baseMapSource: 'cached'`、
  `pickEditableHeaderPatch(..., { includeProjectionAndBounds: false })` 与
  `applyHeaderPatch`：文本元数据可改，投影与几何 bounds 由导入管线维护，坐标转换使用
  `info.projString`；editable patch 不允许改写投影/bounds。
- OpenDRIVE 地图导出使用 blank base；其 header 投影/bounds 由导入时写入，Metadata 表单隐藏
  投影/bounds 输入，导出沿用导入写入的 header 投影/bounds（若 header 声明存在则与转换投影
  `projString` 共用该声明，缺省回退 `info.projString`）。
- 既有 `editor_meta` 的写入由 `includeEditorMeta` 控制；`editor_meta` 存在性仍是非几何严格
  比较的一部分。

复刻 E2E 从空白工作区开始（created/blank 地图，投影与 bounds 可编辑），通过
`metadata-header-*`、`metadata-bounds-*` 写入目标 `attributes.header` 的全部字段，确认
`metadata-include-editor-meta` 未勾选，然后执行 `File → Export Apollo Map (.txt)`。
导出下载由 `waitForDownloadedText` 读取 blob 文本，写出
`.tmp/retrace-exports/maps/<map>.txt`；若导出时意外出现投影对话框则直接失败。

`EXACT_MAP_DRAW_ONLY=map1,map2` 匹配的地图只执行第 4.1 节绘制，跳过属性、header、截图与导出。

逐地图报告写出到 `.tmp/retrace-reports/exact-maps/<map>.json`，主要字段：

- `map / passed / error / generatedAt`
- `target { dir, draw, attributes, baseMap }`、`mapInfo { projection, bounds, roads }`
- `targetCounts`、`drawable`、`expectedEntities`
- `drawn`、`skippedDegenerate`、`skippedUnsupported`、`skippedRejected`、`fallbacks`、`retried`
- `draw`、`attributesTarget`、`attributesApplied`、`removedDerived`、`skippedOther`
- `header { actions, includeEditorMeta }`
- `timings { drawMs, attributesMs, headerMs, exportMs, totalMs, msPerEntity, entitiesPerSecond }`
- `entityCount { initial, afterDraw, afterAttributes }`
- `export { path, filename, bytes }`、`exportBytes`、`exportPath`
- `screenshot`、`statusText`、`statusFilename`

### 4.4 Inspector 表单覆盖

除批量属性外，人工编辑与场景/地图精修所需的 Inspector 表单覆盖了以下字段：

- lane：基础属性、`overlapIds`、`leftBoundary/rightBoundary` 曲线、`leftSamples /
rightSamples / leftRoadSamples / rightRoadSamples`、边界类型与虚拟边标记；
- road：section 增删、section id、laneIds（可拖拽/重命名引用）、`junctionId`、outer/hole
  boundary edge 的逐点编辑与增删；
- overlap：对象列表、对象 `regionOverlapId`、region id 增删、region polygon 逐点编辑与增删；
- signal：信号类型、stopLines 曲线、subsignals id/type/location、signInfo 与
  `overlapIds`；stopSign / yieldSign / speedBump / barrierGate 等提供 stopLine/position
  曲线编辑；
- header：Metadata 表单的 header 文本字段、空白/created 地图可编辑的投影与 bounds（imported /
  OpenDRIVE 地图只读），以及 `includeEditorMeta`。

共享的几何点编辑器（`geometryPointsEditor.tsx` / `geometryPointsModel.ts`）统一处理
增删点、坐标编辑、多曲线列表与 polygon 环编辑。

## 5. 严格比较器

### 5.1 地图：严格非几何 + 几何偏差

`verify` 由 `scripts/exact/cli.ts` 驱动，调用 `scripts/exact/compare.ts` 的
`compareExactMapTrees`，几何度量在 `scripts/exact/geometry.ts`。该契约与旧的逐字段对象树
比较相比做了显式分层：

1. **顶层非实体字段**（`header`、`editor_meta`、其他非 repeated bucket 字段等）用
   `compareProtoTrees` 严格比较，数值容差 CLI 默认 `abs 1e-6 / rel 1e-12`。
2. **实体集合**：每个实体 bucket 按 `entityType + id` 建立索引（与数组顺序无关）。缺失、
   多余、重复 ID 或无 ID 的条目计入 `entitySetDiffs` 并使 `entitySetEqual=false`。
3. **实体非几何字段**：对匹配实体先用 `stripEntityGeometry` 去掉几何槽位，再以
   `compareProtoTrees` 严格比较剩余字段，差异计入 `nonGeometryDiffs` 与 `pathDiffs`。
4. **几何偏差**：`compareEntityGeometry` 单独比较几何槽位，按投影坐标的欧氏距离（单位米）
   统计 `geometryMaxDeltaMeters`、`geometryMeanDeltaMeters`、`geometryComparisons` 与
   `geometryPointComparisons`。几何存在性缺失计入 `geometryMissing`，并写入
   `geometryDiffs`（`kind: 'missing'`）。

几何覆盖范围：

- lane：`central_curve`、`left_boundary.curve`、`right_boundary.curve`（点对折线双向距离）、
  `length` / 边界 `length`、`left_sample / right_sample / left_road_sample /
right_road_sample`（按 `s` 比较宽度剖面）；曲线段元数据 `s / start_position / heading /
length`（缺失时按几何合成后比较）；
- road：section boundary 的 outer/hole 各边 curve；
- overlap：`region_overlap[].polygon`；
- signal：`boundary` 多边形、`stop_line` 曲线、`subsignal.location`；
- polygon 实体（junction / pncJunction / parkingSpace / crosswalk / clearArea / area /
  barrierGate）：`polygon`；barrierGate / stopSign / yieldSign 的 `stop_line`；speedBump 的
  `position`。

判定公式：

```text
exact = nonGeometryDiffs == 0 && entitySetEqual && geometryMissing == 0
nonGeometryEqual = nonGeometryDiffs == 0 && entitySetEqual
diffs = nonGeometryDiffs + entitySetDiffs
```

几何数值偏差不直接判定 `exact=false`，而是作为「屏幕像素量化误差」的度量写入报告；只有核心
几何槽位缺失（任一侧缺少应有的曲线/多边形/点/curve-array）才失败；宽度采样按 `s` 剖面比较
（缺失采样以宽度 0 参与计算），可选标量元数据缺失时按几何合成后比较。CLI 打印 `exact / nonGeometryDiffs /
entitySetEqual / geometryMissing / geometryMaxDeltaMeters / geometryMeanDeltaMeters`，并写出
`.tmp/retrace-reports/map-exactness.json`（字段与报告 schema 见
[exact-map-cli 参考](../reference/exact-map-cli.md)）。

`compareProtoTrees` 的低层规则仍保留：对象键集合比较、数组顺序敏感、`Uint8Array` 逐字节
比较、`editor_meta` 按普通顶层字段比较、差异类型 `type / value / missing / extra / length /
bytes`、`maxDiffs` 截断与 `NaN`/`±0` 规则。

实现与性能特征（报告字段与 schema 不变）：

- `stripEntityGeometry` 按需浅拷贝受影响的容器并返回**只读视图**：未改动的嵌套值与数组与输入
  对象共享，不做深拷贝；
  几何数组条目（如 road boundary edge）保留 `{}` 占位以维持与几何比较器的索引对齐，纯几何的
  可选容器折叠删除。
- `parseCurve` 对每个原始 curve 只解析一次，缓存展平点与逐段点，供点到折线距离、曲线段元数据
  与派生长度共同复用。
- `comparePointSets` 先用 `pointSetsEqual` 对完全相同的点序列走快速路径；否则构建分段折线，
  当查询点数 ≥ 32 且线段数 ≥ 64 时建立均匀空间网格（BBox 预筛、按环扩展并用未搜索区域下界提前
  终止，超大线段单独处理），再计算双向点到折线最短距离。几何报告字段保持原样。

### 5.2 场景：语义 + raw extras + 完整 JSON 深比较

场景由 `tests/e2e/reproduce-scenarios-from-blank.spec.ts`（真实 UI 编写）与
`tests/e2e/verify-retrace-exports.spec.ts`（离线复核）覆盖，比较器在
`tests/e2e/helpers/scenarioReplay.ts` 与 `scenarioJsonDiff.ts`：

- `diffScenarioJson(expected, actual, { absEpsilon=1e-6, relEpsilon=1e-12 })`：递归 JSON
  深比较，忽略对象 key 顺序与格式，数组顺序严格；返回全部不匹配路径。数值判定为
  `|expected - actual| <= max(absEpsilon, relEpsilon * max(|expected|, |actual|))`；
  NaN 与 NaN 相等，`-0` 与 `0` 相等。
- `diffScenarioSemantics(recipe, exportedRaw, tolerance)`：解析导出为 `ScenarioDoc`，逐项比较
  `format / meta / ego / obstacles / trafficLights`（数量、顺序、点坐标、尺寸、速度、事件
  触发/动作、轨迹顶点、信号灯状态组等）。
- `diffScenarioRawExtras(recipe, exportedRaw)`：比较 recipe 记录的顶层与 `scenario` 内
  raw-only 额外字段是否原样恢复（键排序的稳定 JSON 比较）。
- `authoredModelDiffs`：`modeledScenarioView` 仅保留 `format / ego / obstacles /
trafficLights` 并忽略 `uid` / `ref`，以完整 JSON diff 比较 UI 编写值与源值。
- `jsonDiffs`：源 JSON（按 recipe 顺序重排后）与最终导出 JSON 的完整深比较。

`ScenarioReplayReport` 包含 `semanticDiffs / rawExtraDiffs / jsonDiffs / authoredModelDiffs /
formOps / placementErrors / timings / counts`。

## 6. 场景纯 UI 编写

场景 recipe 位于 `tests/e2e/fixtures/draw-recipes/scenarios/`（缺失时回退
`.tmp/draw-recipes/scenarios/`），由 `scripts/build-scenario-recipes.mjs` 从
`assets/scenario_sets/**` 抽取。recipe 包含 `format / map / projection / bounds / meta /
ego / obstacles / trafficLights / rawExtras / counts`，`source.path` 指向原始 source JSON。

`authorScenarioFromRecipe` 的编写顺序：

1. **创建场景**：`openBlankScenarioWorkspace` → `File → New Scenario` →
   `new-scenario-format-<format>` → 创建；弹出 `Choose Coordinate System` 时按
   `recipe.projection` 填写 Custom PROJ；`fitScenarioBounds` 调整视野。
2. **OpenSCENARIO 结构骨架**：若源 storyboard 有 stories，先通过表单树初始化不含 `events`
   的 story / act / maneuverGroup 骨架，后续语义事件编辑器会追加到同一分组。
3. **语义实体**：
   - `authorEgo`：起点、终点、waypoints、停车点、速度、加速度；通过画布点击放置，再用
     Inspector 数值字段精修；
   - `authorObstacle`：放置工具 + Inspector 属性 + 轨迹顶点编辑器 + 动态事件/触发条件/动作；
   - `authorTrafficLight`：位置、初始颜色、blink/keepTime、相位组、触发条件。
     每次放置记录 `placementErrors`（原始点击误差与是否经 Inspector 精修）。
4. **剩余字段经表单树补齐**：`reconcileScenarioViaForm` 调用
   `ScenarioPropertiesEditor`（`scenario-properties-form`）：
   - 纯规划器 `planNextScenarioFormOp` 使用早退比较 `scenarioJsonEqual`（不分配差异路径数组），
     逐项返回 `setLeaf / setOneOfVariant / addField / deleteField / addArrayItem /
removeArrayItem`；
   - 缺失字段通过 `planMissingFieldOp` 处理：若目标路径已挂载 leaf 控件或逐字段 JSON 编辑框，
     返回 `setLeaf` 直接写值，否则返回 `addField`；
   - 表单探针（`createFormProbe`）缓存 `hasLeafControl` 查询；`reconcileScenarioViaForm` 在成功
     应用一条操作后优先用本地镜像 `applyScenarioFormOpToMirror` 推进，只在结构操作、镜像无法
     推进或失败时重新读取 live raw 并重建探针；循环在声称收敛时读取 live raw 做一次最终校验，
     若 `addField` 未实际创建字段则立即报错，避免重复重试同一添加操作；
   - 普通字段通过 `ScenarioFieldList` / `ScenarioFieldRow` 的类型化控件写入；
   - oneOf 字段通过 `scenario-oneof-select-*` 切换变体；
   - 扩展区块由专用组件呈现：`intelligentObstacleConfig`、`realisticPerceptionConfig`、
     `dynamicTrafficFlowConfig`（含 `spawnPoints` 编辑器），以及 OpenSCENARIO 的
     `gradingConfigInfo`（`baseGradeConfigFile`、`deselectDefaultMetric` 列表与其余字段）；
   - schema `any` 节点与 schema 外部未知字段通过 `ScenarioAnyEditor` 的**逐字段 JSON
     文本域**（`scenario-any-*`）编辑，未知字段可通过 `scenario-unknown-key-*` /
     `scenario-unknown-add-*` 添加；
   - 规划器循环直到 live raw 文档与源文档深度相等，操作数上限 `maxOps`（默认 4000），操作数
     记入报告的 `formOps`。
5. **导出**：`File → Export Scenario`，在命名对话框中确认文件名，读取下载 JSON 并写出到
   `.tmp/draw-recipes/exported/scenarios/<recipeName>.json`。
6. **验证**：导出 JSON 解析后先经过 `normalizeUiDocAgainstSource` 抹平少量已知模型/表单
   表示差异（放置工具默认 heading 0、空白场景默认速度/加速度 0、classic 单点轨迹
   `moving=true`、`triggerType=NA` 时隐藏的 `triggerValue`），随后断言
   `authoredModelDiffs / jsonDiffs / semanticDiffs / rawExtraDiffs` 全为空。
   除白名单外的任何 UI 值差异都必须修真实 UI 或 recipe，不能扩大归一化范围。

`patchScenarioViaForm` 是供错误恢复测试复用的公共入口：它先读取当前 live raw、解析格式、按
`normalizeUiDocAgainstSource` 归一化并断言 UI 已编写的 modeled 字段与 source 一致，再调用
`reconcileScenarioViaForm` 补齐元数据、raw-only 扩展与未知字段。

`ScenarioRawJsonEditor` 仍作为面板中的「Raw」手动编辑模式存在，但精确复刻流程不通过它粘贴
整份文档；元数据、raw-only 扩展与未知字段均通过表单树的专属区块或逐字段 JSON 控件完成。

离线复核 `verify-retrace-exports.spec.ts` 遍历 manifest，读取导出 JSON 与 source JSON，计算
`diffScenarioSemantics + diffScenarioRawExtras + diffScenarioJson`，任一非空即失败，并断言
通过数量等于 manifest 总数。

## 7. 并行运行

- **操作级并行**：`record-exact-videos.mjs --workers N` 让地图/场景录制操作并行执行；每次运行
  使用独立的 Playwright `--output` 目录（`.tmp/playwright-exact-results/<runId>`），但
  `--out` 需由调用方按运行隔离。
- **场景分片**：`DRAW_SCENARIO_SHARD=<i>/<total>` 按 `index % total === i - 1` 过滤 manifest；
  各分片使用独立进程与私有预览端口，导出目录共享（文件名按 recipe 唯一）。
- **地图绘制分片**：`EXACT_MAP_DRAW_ONLY=map1,map2` 可对若干地图只做真实 UI 绘制并记录
  耗时/兜底统计；`verify` 仍要求完整的 `<map>.txt` 导出，因此并行分片不能替代完整导出。
  如需加速大图，优先把不同地图分配给独立进程；单张地图的完整复刻在单个会话内完成。
- **服务复用**：调用方可以先启动 `vite preview` 并通过 `PLAYWRIGHT_BASE_URL` 或
  `--base-url` 传入；并发任务不要共用会被测试切换状态的同一页面/端口，除非给每个任务独立
  worker 与浏览器上下文。

## 8. 录屏与媒体流水线

- `tests/e2e/record-exact.spec.ts`（`RECORD_EXACT=1` 时启用）为每个操作录制 960×600 WebM：
  - 地图：记录步骤后直接调用 `runExactMapRetrace({ saveScreenshot: false })` 并断言
    `report.passed`；导航与初始化（`installBlankDrawInit` → `openBlankWorkspace` →
    `prepareRecordingView`）由 helper 内部完成，录制 spec 不再重复导航。
  - 场景：`installScenarioInit(page)` 后调用 `authorScenarioFromRecipe`，断言所有 diff 为空；
    `openBlankScenarioWorkspace` 内部完成 `openBlankWorkspace` 与 New Scenario 流程，避免重复
    导航。
  - 录制视图通过 View 菜单折叠左侧栏（`prepareRecordingView`，幂等）；`RECORD_EXACT=1` 下
    `openBlankScenarioWorkspace` 与 `assertSummaryContains` 对依赖侧栏的标题/汇总断言做可见性
    门控（侧栏隐藏时跳过），最终障碍物/信号灯数量通过 live raw bridge 复核。绘制相机始终跟随
    当前实体（`recordingView`，padding 120、maxZoom 20）；场景表单编写阶段按需重开侧栏，导出
    前再次折叠。
  - 结果与步骤写入 `<out>/<op>/<op>.json`，状态 `completed` / `failed`，包含 `recipe`、
    `export`、`diff`、`result`、`error`、`video` 元数据；场景 `diff` 记录
    `semanticDiffs / rawExtraDiffs / jsonDiffs / authoredModelDiffs`。
- `scripts/record-exact-videos.mjs`：从地图 recipe manifest 读取地图列表，`targetReady` 要求
  `draw.json`、`attributes.json` 与 `base_map.txt` 三者齐全；选择地图/场景、准备或复用预览
  服务器、注入 `RECORD_EXACT*` 环境变量、按 `--workers` 并行、`--resume` 跳过已有 WebM，并
  生成根 `manifest.json`。详见 [retrace 脚本参考](../reference/retrace-scripts.md)。
- `scripts/convert-retrace-media.mjs`（`pnpm media:retrace`）：把 WebM 转成动画 WebP，长操作
  压缩为约 12 s 的 time-lapse（≤8 fps，最多 `maxSeconds × 8` 帧），短操作保持时长（≤10 fps），
  最大宽度 480、质量 45；优先 `ffmpeg -encoders` 中存在 `libwebp_anim`，否则回退
  `ffmpeg` 抽帧 + `img2webp`；输出 `<op>.webp` 与同名 sidecar JSON，先写临时文件再原子 rename。
- `scripts/build-retrace-gallery.mjs`（`pnpm gallery:retrace`）：读取原始元数据、WebP
  sidecar 与验证报告（自动发现或 `--verification`），生成
  [操作录屏画廊](../guide/retrace-gallery.md)（`docs/guide/retrace-gallery.md`，由脚本维护）。

原始 WebM 与原始元数据保留在 `.tmp/`（gitignore），提交到仓库的只有
`docs/public/retrace-media/*.webp`、同名 sidecar 与生成的画廊 Markdown。

## 9. 失败模式与排查

| 现象 / 根因                         | 处理方式                                                                                                                                               |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Toolbox simplify 未保留派生         | 保持 `simplifyLane` 不重算派生，`ToolboxPanel` 传 `preserveDerived: true`；不要把该选项扩散到 rederive/overlap                                         |
| 目标重建后仍使用旧配方              | 目标导出会删除 `draw.json` / `attributes.json` / `target-meta.json`；重新生成后必须重跑 `exact-map-cli build-recipes`                                  |
| 空白/created 地图导出弹出投影对话框 | 在 Metadata 表单的 `metadata-header-projection` 填入目标 PROJ；imported/OpenDRIVE 地图投影只读，由导入管线写入或通过 Source Info 的 `Edit` 切换        |
| `editor_meta` 意外出现或缺失        | 目标与导出必须具有相同的 `editor_meta` 存在性；复刻时在 Metadata 表单取消勾选 `Include editor metadata`                                                |
| 绘制实体数少于目标                  | `drawGeometryFast` 的退化 lane 兜底与拒绝重试仍未提交实体；检查 `fallbacks` / `retried` / `skippedRejected` 与实体计数断言                             |
| 相邻锚点被识别为双击                | 相邻点 < 5 px 时等待 560 ms；不要缩短等待或改用程序化事件绕过真实鼠标                                                                                  |
| sticky tool 或模式漂移              | 提交后等一帧并复核 `status-editor-mode`；不一致时重新点击元素与工具                                                                                    |
| Toolbox 面板隐藏或懒加载            | 通过 `View` 菜单的 `view:toolbox` 打开；面板可能先被 toggle 关闭，需要时再次 toggle 并等待 `toolbox-map-attributes` 可见                               |
| 属性 TSV 解析失败                   | 对话框显示带行号错误且地图不变；按表头/枚举/列数/重复 ID/类型适用列（不适用列会明确拒绝）规则修正后重新应用                                            |
| 属性写回后实体计数不符              | 检查 lane/signal/其他类型行数是否等于已绘制实体数、road/overlap/rsu 创建数是否计入；位置写回要求先绘制实体再写属性                                     |
| 绘制自动派生的 Overlap 导致计数多出 | 目标无 Overlap 时先经 Layers 面板删除派生 Overlap；目标有 Overlap 时由 overlap 批次整体替换并清理未列出的旧 Overlap                                    |
| 需要几何的实体无法由属性创建        | 除 `rsu` 外，`junction` 等实体必须先在画布绘制；仅重命名类型只能改 `id`；未绘制类型会记入 `skippedOther` 并在最终校验暴露                              |
| 用文本相等替代对象树比较            | 文本格式、key 顺序与浮点序列化会造成误报，且只比几何会漏字段；使用 `decodeMapText` + `compareExactMapTrees` 并读取两类差异字段                         |
| 把几何偏差当成通过/失败阈值         | 几何偏差是量化指标；只有几何缺失使地图失败。检查 `geometryMaxDeltaMeters` / `geometryDiffs` 判断偏差是否合理                                           |
| 场景 source JSON 路径缺失           | `loadScenarioSourceRaw` 找不到 `recipe.source.path` 会失败；确认 `assets/scenario_sets/**` 源文件存在并重新生成 recipe                                 |
| 场景表单无法覆盖某字段              | schema `any` 或 schema 外部未知字段使用 `ScenarioAnyEditor` 的逐字段 JSON 控件；不要改用整份 Raw JSON 粘贴；规划器在 `addField` 未创建字段时会立即报错 |
| 场景默认值归一化被误当成真差异      | 仅允许 `normalizeUiDocAgainstSource` 中的已知差异；其他差异必须修真实 UI 或 recipe，不要扩大白名单                                                     |
| 场景放置点击误差过大                | 记录在 `placementErrors` 并通过 Inspector 数值字段精修；不要让未精修的超差放置进入导出                                                                 |
| ffmpeg 缺少 `libwebp_anim`          | 自检 `ffmpeg -hide_banner -encoders \| grep -i webp`；安装 WebP tools `img2webp` 或通过 `--ffmpeg` 指定带编码器的二进制                                |
| 画廊显示「未验证」或失败项          | 先运行 `exact-map-cli verify` 与场景离线复核生成报告，或在生成画廊时显式传 `--verification`                                                            |
| 把原始 WebM 提交进 git              | `.tmp/` 已 gitignore；只提交 `docs/public/retrace-media/*.webp`、sidecar 与生成的画廊页                                                                |

## 10. 文件地图

| 文件 / 目录                                                                    | 角色                                                                                                                               |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `tests/e2e/build-retrace-targets.spec.ts`                                      | 真实 UI 生成 0.25 m 下采样目标（import → Toolbox simplify → export）。                                                             |
| `tests/e2e/helpers/exactMapTargets.ts`                                         | fixture 元数据选择、blob 分块落盘与顶层块统计、格式化数字解析。                                                                    |
| `scripts/exact-map-cli.mjs`                                                    | CLI 包装器（esbuild + proto glob）。                                                                                               |
| `scripts/exact/cli.ts`                                                         | `build-recipes` / `target-summary` / `verify`。                                                                                    |
| `scripts/exact/recipes.ts`                                                     | 目标 → tolerance=0 绘制配方、属性表与元数据。                                                                                      |
| `scripts/exact/compare.ts`                                                     | `compareProtoTrees` 与 `compareExactMapTrees`（entityType+id 匹配、非几何严格、几何委派）。                                        |
| `scripts/exact/geometry.ts`                                                    | 几何偏差度量、几何槽位浅视图剥离、解析曲线复用与点集空间网格比较、缺失检测。                                                       |
| `scripts/__tests__/exact-map-compare.test.ts`                                  | 比较器与属性表单测。                                                                                                               |
| `src/core/toolbox/geometryTools.ts`                                            | `simplifyLane`（仅减点、保留派生）、`simplifyRoad`、`rederiveEditableGeometry` 等。                                                |
| `src/store/mapStore.ts`                                                        | `applyEntitiesAsync` 的 `preserveDerived` 分支、`applyBulkAttributes` 原子批量写回与缓存重置。                                     |
| `src/features/editor/components/panels/ToolboxPanel.tsx`                       | Toolbox 简化/重算/Overlap 操作与 Entity attributes 入口。                                                                          |
| `src/features/editor/components/panels/MapAttributesDialog.tsx`                | 批量实体属性 TSV 对话框（状态展示；委托 `mapStore.applyBulkAttributes`）。                                                         |
| `src/core/elements/attributes/spec.ts` / `types.ts` / `parser.ts` / `apply.ts` | 支持类型与列适用性声明、行类型、表驱动 TSV 解析与纯函数原子应用。                                                                  |
| `src/core/elements/renameEntityId.ts` / `renameDerivedIds.ts`                  | `renameEntityIds` 批量重命名（最终 id 集校验、单遍引用重写）与 `planDerivedIdRenamesBatch` 派生 id 规划。                          |
| `src/features/editor/components/panels/MapMetadataForm.tsx`                    | header 文本、空白/created 地图投影与 bounds 编辑、imported/OpenDRIVE 只读展示、`includeEditorMeta`。                               |
| `src/io/proto/headerPatch.ts`                                                  | `pickEditableHeaderPatch`、`applyHeaderPatch`、`applyBlankHeaderPatch`。                                                           |
| `src/features/editor/components/panels/InspectorForms/`                        | lane/road/overlap/signal/线形与多边形实体的几何与属性编辑表单。                                                                    |
| `src/features/scenario/components/scenarioDocumentEditor/`                     | `ScenarioPropertiesEditor` 表单树、扩展区块、grading 区块与逐字段 JSON 编辑器。                                                    |
| `tests/e2e/helpers/blankMapDraw.ts`                                            | 空白初始化、录制视图、`drawGeometryFast`（真实鼠标/sticky/取景/兜底）。                                                            |
| `tests/e2e/helpers/exactMapRetrace.ts`                                         | 单地图完整复刻编排、目标加载、批量属性/header/导出、报告写出、draw-only、`runExactMapRetrace`。                                    |
| `tests/e2e/exact-retrace-maps.spec.ts`                                         | 地图复刻 E2E（`EXACT_RETRACE_MAP` / `EXACT_RETRACE_ALL`）。                                                                        |
| `tests/e2e/helpers/scenarioReplay.ts`                                          | 场景真实 UI 编写、表单树规划对账（`planNextScenarioFormOp` / `patchScenarioViaForm`）、语义/raw 比较、`authorScenarioFromRecipe`。 |
| `tests/e2e/helpers/scenarioJsonDiff.ts`                                        | 严格 JSON 深比较（容差 `abs 1e-6 / rel 1e-12`）。                                                                                  |
| `tests/e2e/reproduce-scenarios-from-blank.spec.ts`                             | 场景复刻 E2E 与全量 sweep（`DRAW_ALL_SCENARIOS` / `DRAW_SCENARIO_ONLY` / `DRAW_SCENARIO_SHARD` / `DRAW_SCENARIO_RESUME`）。        |
| `tests/e2e/verify-retrace-exports.spec.ts`                                     | 离线校验已导出场景 JSON 与源 JSON。                                                                                                |
| `tests/e2e/verify-retrace-map-exports.spec.ts`                                 | `exact-map-cli verify` 的 Playwright 离线包装器。                                                                                  |
| `tests/e2e/record-exact.spec.ts`                                               | 逐操作录屏（960×600 WebM）与元数据落盘。                                                                                           |
| `scripts/record-exact-videos.mjs`                                              | 地图 manifest 选择与三文件目标就绪检查、录制调度、服务器、workers、resume、manifest。                                              |
| `scripts/convert-retrace-media.mjs`                                            | WebM → 动画 WebP + sidecar。                                                                                                       |
| `scripts/build-retrace-gallery.mjs`                                            | 生成 `docs/guide/retrace-gallery.md`。                                                                                             |
| `tests/e2e/fixtures/draw-recipes/maps/*.json`                                  | 地图 fixture 元数据（源文件、投影、计数）。                                                                                        |
| `tests/e2e/fixtures/draw-recipes/scenarios/*.json` + `manifest.json`           | 场景 recipe 与 manifest。                                                                                                          |
| `scripts/build-draw-recipes.mjs` / `scripts/build-scenario-recipes.mjs`        | 抽取/生成地图与场景 recipe。                                                                                                       |

## 11. 相关文档

- [精确复刻与校验](../guide/exact-retrace-and-verification.md)（操作指南）
- [地图下采样与实体属性](../guide/map-downsampling-and-attributes.md)（Toolbox 下采样与批量属性）
- [MapAttributesDialog API](../api/components/map-attributes-dialog.md)
- [Toolbox 几何工具 API](../api/core/toolbox-geometry-tools.md)
- [exact-map-cli 参考](../reference/exact-map-cli.md)
- [retrace 脚本参考](../reference/retrace-scripts.md)
- [操作录屏（每个操作一段视频）](../guide/operation-videos.md)
- [操作录屏画廊](../guide/retrace-gallery.md)
- [测试](../contributing/testing.md)
- [长耗时操作设计规范](./long-running-tasks.md)
