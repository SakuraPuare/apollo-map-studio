---
title: Toolbox 下采样与实体属性
description: '使用 Toolbox 的 0.25 m 道路点下采样与「实体属性」批量 TSV 面板设置非几何字段，并了解 Inspector 表单与 Map Metadata 的覆盖范围、校验规则和撤销行为。'
---

# Toolbox 下采样与实体属性

Toolbox 面板提供三类能力：

1. **道路点下采样**（0.25 m Ramer–Douglas–Peucker）：压缩 lane 与 road 的曲线点数，同时保留实体、ID、拓扑、采样、Overlap 与道路分组。
2. **几何维护**：重新派生派生字段，或重新计算 Overlap。
3. **实体属性**（`Entity attributes…` / `实体属性…`）：通过 TSV 批量设置某一类实体的非几何属性，包括 ID 重命名、道路/Overlap 创建与引用级联。解析与应用的纯实现位于 `src/core/elements/attributes/`（`spec.ts` / `parser.ts` / `apply.ts` / `types.ts`），对话框只负责收集 TSV 与展示结果。

完整的从空白复刻流程见 [精确复刻与验证](./exact-retrace-and-verification.md)；逐实体手工教程见 [从空白手绘官方地图](./draw-map-from-blank.md)。

## 1. 打开 Toolbox

两种入口等价：

- 菜单 **View → Toolbox**（Action id `view:toolbox`）；
- 命令面板（`⌘K` / `Ctrl+K`）搜索 Toolbox。

Toolbox 停靠在 Inspector 下方（`data-testid="workspace-panel-toolbox"`，默认关闭）。各区段如下：

| 区段                      | 内容                                                                                        | 主要 testid / 文案                  |
| ------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------- |
| 顶部统计                  | `Entities` / `Curves` / `Points`（只统计 lane 与 road 曲线；lane 计中心线 + 左右边界 3 条） | 面板标题 `Toolbox`                  |
| Road point simplification | 容差滑杆 + 数值框 + **Apply simplification**                                                | 数值框 `aria-label="Tolerance (m)"` |
| Geometric maintenance     | **Recompute derived fields**、**Recompute Overlap**                                         | —                                   |
| Entity attributes         | **Entity attributes…**                                                                      | `toolbox-map-attributes`            |

渲染任务进行中或只读许可下，Toolbox 显示提示并禁用全部工具按钮；运行期间任务条显示进度。Toolbox 操作没有注册快捷键，见 [快捷键参考](./shortcuts.md)。

## 2. 道路点下采样（0.25 m）

### 2.1 界面操作

1. 导入原始地图（`File → Import Apollo Map`）。无 Header 投影的地图会弹出 **Choose Coordinate System**，按源地图选择投影（见 §2.4）。
2. 打开 Toolbox，确认 `Tolerance (m)` 为 **`0.25`**（默认值）。
   - 滑杆范围 `0.01`–`5`，步长 `0.01`；数值框范围 `0.01`–`100`，步长 `0.05`。
   - 容差必须大于 `0`，否则按钮禁用；非正值不会产生几何变化。
3. 点击 **Apply simplification**，等待结果条：
   - 成功：`Updated N entities, points A → B`；
   - 无需变化：`No road or lane points to simplify`；
   - 失败或锁定：`Tool execution failed` / `Map changed` / `Editing temporarily unavailable`。
4. 导出目标：`File → Export Apollo Map (.txt)`。导入过的地图缓存了 Header 与投影，不会再弹投影对话框。

验证下采样结果时，A/B 是 Toolbox 顶部 `Points` 指标的前后全局值（只计 lane 与 road 曲线点），`N` 是被替换的实体数。

### 2.2 下采样语义（preserveDerived）

`simplifyRoadGeometry` / `simplifyRoadGeometryAsync`（`src/core/toolbox/geometryTools.ts`）在局部米制平面上执行 RDP 抽稀：

- 只处理 **lane** 与 **road**：
  - lane：`centralCurve`、`leftBoundary.curve`、`rightBoundary.curve`；
  - road：每个 section 的 `boundary.outerPolygon` 与 `holes` 中每条 edge 的 `curve`。
- 只删除到保留弦垂直距离小于等于容差的点；首尾点总是保留。
- 受影响 segment 会按需重算 `startPosition` / `length` / `heading` / `s`，但不会新建或删除 segment。
- 多边形（junction / parkingSpace / …）和线状实体（signal / stopSign / …）不参与。

Toolbox 的 `runSimplify` 通过 `applyEntitiesAsync(result.changes, { preserveDerived: true })` 写入结果：直接替换 upsert 的实体，跳过拓扑、Overlap 与道路边界 reconcile，只重置空间索引、弧长与拓扑缓存。因此：

| 保持不变                                                 | 被改变                                                         |
| -------------------------------------------------------- | -------------------------------------------------------------- |
| 实体数量与 ID                                            | lane 中心线/左右边界曲线点数                                   |
| 道路分组（road / section / lane 成员关系）               | road boundary 边曲线点数                                       |
| 拓扑（predecessor / successor / neighbor）               | 受影响 segment 的 `length` / `heading` / `s` / `startPosition` |
| lane 采样（leftSamples / rightSamples 等）与变宽 profile | —                                                              |
| Overlap 实体（数量 / ID / region / 属性）                | —                                                              |
| lane 宽度、方向、类型、turn、speedLimit 等属性           | —                                                              |
| Header 与 bounds（Toolbox 本身不修改）                   | —                                                              |

因此下采样后的实体计数与 ID 保持不变，不会因为重新派生而增删实体或改写 Overlap。

### 2.3 自动生成 canonical 目标

重绘流水线要求目标来自真实 Toolbox UI，而不是离线脚本：

```bash
# 全部 16 张 fixture 地图
BUILD_RETRACE_TARGET_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium

# 指定地图
BUILD_RETRACE_TARGET_MAP=demo,borregas_ave PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium
```

产物：

- `.tmp/retrace-targets/<map>/base_map.txt`：0.25 m 下采样的 canonical 目标；
- `.tmp/retrace-targets/<map>/target-report.json`：简化前后点数、字节数、计数；
- 重新生成目标会删除旧的 `draw.json` / `attributes.json` / `target-meta.json`，需重新执行 `node scripts/exact-map-cli.mjs build-recipes`。

自动化通过真实 UI 完成导入、选择投影（无 Header 地图）、Toolbox 0.25 m 简化与导出，并断言导出包含 `header {`。

### 2.4 Header、bounds 与投影

下采样本身不改 Header 与 bounds；导入阶段决定投影规范化：

| 场景                                                         | 导入行为                                                                                                   | 导出行为                                                                                                   |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 有合法 Header 投影                                           | 直接使用                                                                                                   | 导出投影与 Header 一致时保持缓存 Header                                                                    |
| `demo` 声明 tmerc 与坐标不符                                 | `resolveImportProjection` 按原点经度回退为 **UTM 10N**                                                     | 写回 canonical Header 投影 UTM 10N 与 bounds                                                               |
| 无 Header 投影（`Straight_Road_V1.0`、`ParkingLot_V1.0` 等） | 弹 **Choose Coordinate System**；小坐标建议 **Local ENU**（`+proj=tmerc +lat_0=0 +lon_0=0 ...`），否则 UTM | 保持 Local ENU 默认且未改投影时导出保持无 `Header.projection`/bounds；切换到其他 CRS 时写入新投影与 bounds |

`demo` 的 Header 修正发生在导入阶段，因此目标 `base_map.txt` 的 Header 是 UTM 10N，与原始 `demo/base_map.txt` 的 tmerc Header 不同是预期行为。选错无 Header 地图的投影会使所有坐标整体偏移，导致后续比对失败。

Header 字段、投影与 bounds 在 Inspector 的 **Map Metadata** 表单中按地图来源显示为可编辑或只读，见 §4.2。

## 3. 批量实体属性（Entity attributes…）

### 3.1 对话框与通用规则

入口：Toolbox → **Entity attributes…**（`data-testid="toolbox-map-attributes"`）。对话框带以下 testid：

| testid                     | 含义                                                       |
| -------------------------- | ---------------------------------------------------------- |
| `map-attributes-dialog`    | 原生 `<dialog role="dialog" aria-modal="true">`            |
| `map-attributes-type`      | 实体类型下拉（一次只处理一种类型）                         |
| `map-attributes-input`     | TSV 文本框；上方提示显示所选类型的完整表头                 |
| `map-attributes-file`      | TSV 文件选择；加载后文件内容优先于文本框，适合大批量属性表 |
| `map-attributes-file-name` | 已加载文件名（仅文件加载后渲染）                           |
| `map-attributes-apply`     | 应用按钮                                                   |
| `map-attributes-cancel`    | 取消按钮（遮罩与 `Esc` 等价）                              |
| `map-attributes-error`     | 解析/校验错误（`role="alert"`）                            |
| `map-attributes-status`    | 成功状态（`role="status"`，显示应用行数）                  |

规则：

- 一次应用只编辑下拉中选定的**一种**实体类型；混合类型会被拒绝。
- 大批量 TSV 推荐用文件选择加载（`.tsv` / `.txt`）：文件读取后直接参与应用，不会把整份文本灌进 DOM 文本框；手动在文本框输入时则以文本框内容为准。
- 第一条非空行是 TSV 表头，后续非空行是数据行；空行忽略；每个单元格去首尾空白；字段以 Tab 分隔。
- 解析是完全纯净的：任何一行出错都会整体拒绝，地图不会被部分修改。
- 成功时整个批次作为一个可撤销的 store 事务提交；状态区显示 `Entity attributes applied. (N)` / `已应用实体属性。 (N)`。
- `Ctrl/Cmd+Z` 撤销整个批次（不是逐行撤销）。
- 只读模式或编辑锁定时拒绝写入。

实体类型下拉包含：`lane`、`road`、`overlap`、`signal`、`stopSign`、`yieldSign`、`speedBump`、`barrierGate`、`junction`、`parkingSpace`、`crosswalk`、`clearArea`、`pncJunction`、`area`、`parkingLot`、`rsu`、`polygon`、`polyline`、`bezier`、`arc`、`rect`、`catmullRom`、`speedControl`。

### 3.2 `lane` 行

完整表头（必须严格为下列列的前缀）：

```text
id	type	turn	direction	speedLimit	junctionId	predecessorIds	successorIds	leftNeighborForwardIds	rightNeighborForwardIds	leftNeighborReverseIds	rightNeighborReverseIds	selfReverseLaneIds	overlapIds	leftBoundaryTypes	rightBoundaryTypes	leftVirtual	rightVirtual
```

| 列                                         | 格式与语义                                                                                                     |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `id`                                       | 目标实体 ID；与现有 ID 不同时触发批量重命名，并级联改写全地图引用                                              |
| `type`                                     | `NONE` / `CITY_DRIVING` / `BIKING` / `SIDEWALK` / `PARKING` / `SHOULDER` / `SHARED`                            |
| `turn`                                     | `NO_TURN` / `LEFT_TURN` / `RIGHT_TURN` / `U_TURN`                                                              |
| `direction`                                | `FORWARD` / `BACKWARD` / `BIDIRECTION`                                                                         |
| `speedLimit`                               | 有限数值；空单元格会删除可选 `speedLimit`                                                                      |
| `junctionId`                               | 空单元格表示 `null`                                                                                            |
| 各类 `*Ids` / `overlapIds`                 | 逗号分隔的 ID 列表（空单元格 = 空列表）                                                                        |
| `leftBoundaryTypes` / `rightBoundaryTypes` | 竖线 `\|` 分隔条目，每条为 `s:type1+type2` 或 `type1+type2`（省略 `s`）；`+` 分隔多个边界类型；空单元格 = `[]` |
| `leftVirtual` / `rightVirtual`             | `true` / `false`；空单元格清除可选的 `virtual` 字段                                                            |

边界类型枚举：`UNKNOWN`、`DOTTED_YELLOW`、`DOTTED_WHITE`、`SOLID_YELLOW`、`SOLID_WHITE`、`DOUBLE_YELLOW`、`CURB`。

语义：

- **按位置匹配现有 lane**：第 1 行对应地图中第 1 条现有 lane，依次类推，而不是按 `id` 查找。
- 数据行数不能超过现有 lane 数；超出时报告类似 `Line N: lane row M exceeds the K existing lane(s); draw them first.` 的错误。
- 可选边界列必须按顺序作为尾列出现，可只追加其中前 1–4 列；未出现的列保留每条 lane 现有的边界类型与 `virtual` 元数据；出现的列中空单元格表示显式清空（边界类型为 `[]`，`virtual` 删除）。
- 几何（中心线、边界曲线、采样）不在 TSV 中，由 Inspector 编辑。

### 3.3 `road` 行

表头：`id	type	junctionId	sections`，可选尾列 `boundaryEdgeTypes`。

| 列                  | 格式与语义                                                                                                                              |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                | 道路 ID                                                                                                                                 |
| `type`              | 可选：`UNKNOWN_ROAD` / `HIGHWAY` / `CITY_ROAD` / `PARK`；空单元格不写入 `type`                                                          |
| `junctionId`        | 空单元格表示 `null`                                                                                                                     |
| `sections`          | 必填；`sectionId:lane1,lane2;sectionId2:...`；至少一个 section，section ID 不能重复，lane 列表可为空                                    |
| `boundaryEdgeTypes` | 可选；`sectionId:outer:type,type\|hole0:type,type;sectionId2:...`；边类型枚举 `UNKNOWN` / `NORMAL` / `LEFT_BOUNDARY` / `RIGHT_BOUNDARY` |

语义：

- 道路行可以**创建或替换**道路（`id` 已存在但不是 road 时报错）。
- 已有 section 的 `boundary` 会按 section ID（找不到时按位置）保留，然后对新写入的道路显式重新派生 road boundary；section 没有 lane 时不生成边界。
- `boundaryEdgeTypes` 在派生之后按边覆盖类型；若指定的类型数量与派生出的 outer/hole 边数不一致会报错，例如 `outer has 4 edge(s) but 2 type(s) specified`。空类型列表或省略该列时保留派生类型。

### 3.4 `overlap` 行

表头：`id	objects	regionIds`，可选尾列 `regionPolygons`。

`objects` 使用 `|` 分隔，每个对象格式：

| 对象类型      | 写法                                                                                                                                                                 |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lane`        | `lane:objectId:startS:endS:isMerge:regionOverlapId`（尾部字段可省略，空字段不写入）                                                                                  |
| `crosswalk`   | `crosswalk:objectId[:regionOverlapId]`                                                                                                                               |
| 简单对象类型  | `type:objectId`；支持 `signal` / `stopSign` / `junction` / `yieldSign` / `clearArea` / `speedBump` / `parkingSpace` / `pncJunction` / `rsu` / `area` / `barrierGate` |
| 其他/未知类型 | `type:objectId`，按 `unknown` 变体保留                                                                                                                               |

`regionIds` 是逗号分隔的区域 ID 列表（不能重复）。`regionPolygons` 按 `regionIds` 顺序对齐，用 `;` 分隔区域、`^` 分隔多边形、`+` 分隔顶点、每个顶点为 `x:y` 或 `x:y:z`；区域数量必须与 `regionIds` 一致。

语义：

- **整表替换**：Overlap 行描述完整的 Overlap 集合。应用后，凡未出现在 TSV 中的现有 Overlap 会被删除，并从所有参与者的 `overlapIds` 中移除引用；行内列出的 Overlap 创建或替换对应实体并保留 `_userOverrides`。任一碰撞或解析错误都会原子回滚，不删除任何现有 Overlap。
- 每个 region 的多边形：如果提供 `regionPolygons` 则按 `regionIds` 顺序替换；省略该列或整列为空时，按 region ID 保留现有多边形；给出该列后，空区域文本表示该区域无多边形。

### 3.5 `signal` 行

表头：`id	type	signInfo	subsignals`，可选尾列 `overlapIds` 与 `stopLines`（可按顺序出现 `overlapIds`、`stopLines` 中的一个或两个）。

| 列           | 格式与语义                                                                                                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`       | `UNKNOWN_SIGNAL` / `MIX_2_HORIZONTAL` / `MIX_2_VERTICAL` / `MIX_3_HORIZONTAL` / `MIX_3_VERTICAL` / `SINGLE`                                                                                                                           |
| `signInfo`   | 逗号分隔，仅 `NO_RIGHT_TURN_ON_RED`（空单元格 = `[]`；`None` 不可写，写入会被拒绝）                                                                                                                                                   |
| `subsignals` | 逗号分隔条目：`id:type[:x:y[:z]]`（仅允许 2/4/5 段；缺 y 会报错）；子灯类型为 `UNKNOWN_SUBSIGNAL` / `CIRCLE` / `ARROW_LEFT` / `ARROW_FORWARD` / `ARROW_RIGHT` / `ARROW_LEFT_AND_FORWARD` / `ARROW_RIGHT_AND_FORWARD` / `ARROW_U_TURN` |
| `overlapIds` | 可选；表头省略该列时保留现有 `overlapIds`，包含该列时以单元格替换（空单元格 = `[]`）                                                                                                                                                  |
| `stopLines`  | 可选；`^` 分隔曲线、`+` 分隔顶点、每个顶点为 `x:y` 或 `x:y:z`（与 `regionPolygons` 同一写法）；空单元格或省略该列时保留现有 `stopLines`。用于为多进口信号补全多条停止线，或通过属性表一次性写入精确几何                               |

语义：

- 与 lane 一样**按现有 signal 顺序逐行匹配**，数据行数不能超过现有 signal 数。
- 子灯位置：显式 `x:y[:z]` 优先；省略坐标时按子灯 ID 匹配现有位置，匹配不到则回退到同一位置槽位，因此仅重命名子灯 ID 不会丢失位置。
- signal 行默认保留现有 `boundary` 与 `stopLines` 几何；仅在提供非空 `stopLines` 单元格时替换停止线曲线，同时更新属性、子灯列表与可选的 `overlapIds`。

### 3.6 其他实体类型

除上述四类外，表头必须包含 `id`；列可取顺序任意、可为该类型允许列的子集，但不得重复、不得是未知列，也不得使用**不适用于所选类型**的列（否则解析报错）。每行按位置上对应同类型现有实体（`rsu` 例外，可在超出已有数量时按行创建）。

| 类型                                                                                 | 允许的列（除 `id` 外）       | 字段语义                                                                                                                    |
| ------------------------------------------------------------------------------------ | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `stopSign` / `junction`                                                              | `type`、`overlapIds`         | `type` 空单元格清除可选 type；合法枚举见 stop sign / junction 类型                                                          |
| `barrierGate`                                                                        | `type`、`overlapIds`         | 包含 `type` 列时必填：`ROD` / `FENCE` / `ADVERTISING` / `TELESCOPIC` / `OTHER`                                              |
| `parkingSpace`                                                                       | `heading`、`overlapIds`      | 包含 `heading` 列时必填有限数值                                                                                             |
| `area`                                                                               | `type`、`name`、`overlapIds` | 包含 `type` 列时必填：`Driveable` / `UnDriveable` / `Custom1`–`Custom3`；`name` 空单元格清除可选名称，`""` 写入显式空字符串 |
| `rsu`                                                                                | `junctionId`、`overlapIds`   | `junctionId` 空单元格 = `null`；行数超过现有 RSU 时可创建新 RSU                                                             |
| `yieldSign` / `speedBump` / `crosswalk` / `clearArea` / `pncJunction` / `parkingLot` | `overlapIds`                 | 需要先绘制几何；提供 `overlapIds` 列时替换                                                                                  |
| `polygon` / `polyline` / `bezier` / `arc` / `rect`                                   | 无（仅 `id`）                | 仅支持 ID 重命名（rename-only）；几何与端点由 Inspector 编辑                                                                |
| `catmullRom` / `speedControl`                                                        | 无（仅 `id`）                | 仅支持 ID 重命名；`speedControl` 的 `name` / `speedLimit` 由其几何表单（Inspector）管理，不在批量属性表中                   |

示例错误：

- `stopSign` 表头带入 `heading`：`Line 1: column "heading" is not applicable to stopSign (allowed columns: id, type, overlapIds).`
- 未知列：`Line 1: unknown column "bogus" for crosswalk (allowed: id, overlapIds).`

其余几何类型（`crosswalk`、`clearArea`、`pncJunction`、`parkingLot` 等）需要先通过绘制工具建立几何，属性表不能创建几何；行数超过现有数量时会报错（`... requires geometry and cannot be created from attributes only; draw it first.`）。`overlapIds` 列为空时写入空列表；省略该列时保留现有 `overlapIds`。

### 3.7 两阶段重命名

批量属性表中的 `id` 变更会调用实体重命名，并级联更新拓扑、road section、Overlap、PNC passage、junction 绑定等全地图引用。如果直接把绘制得到的默认 ID（`lane_1`、`junction_1`）重命名为目标 ID，可能与地图中已经存在的目标引用发生碰撞，并在级联改写时误改后续尚未应用的目标引用。推荐两阶段做法（精确复刻流水线即采用此顺序）：

1. **临时重命名**：先用同一类型属性表把现有实体按位置重命名为不会与目标 ID 冲突的临时 ID（如 `__ams_tmp_lane_1`），同时清空邻接/前驱后继/`junctionId`/`overlapIds` 等引用列，避免级联改写其它实体引用。
2. **应用目标表**：再用目标 ID 与全部引用字段应用最终行，完成一次级联重命名与属性写入。批量重命名按最终映射校验并一次性应用，支持交换（`A→B`、`B→A`）与链式重命名。

不要把这一流程用于编辑已有、已被其它实体引用的 ID，除非确认临时 ID 不会碰撞。

### 3.8 校验与错误

解析器与 store 校验均为原子性：任何失败都保持地图不变。典型错误：

- 表头不匹配：`Line 1: invalid header for lane; expected ...`；
- 列不适用于所选类型：`Line 1: column "heading" is not applicable to stopSign (allowed columns: id, type, overlapIds).`；
- 未知列：`Line 1: unknown column "bogus" for crosswalk (allowed: id, overlapIds).`；
- 枚举非法：`Line N: invalid turn "X" (expected one of: ...)`（例如 signal 的 `invalid signInfo "None"`）；
- 列数不匹配：`Line 2: expected 4 columns, got 2.`；
- 数值非法：`Line N: invalid speedLimit "abc" (expected a finite number)`；
- ID 冲突：`Line N: id "x" already exists as junction.`；
- 批量应用顺序错误（例如 rename 被拒、行数超过现有实体数、道路 section 无边界等）。

错误显示在 `role="alert"` 的 `map-attributes-error` 区块，成功显示在 `map-attributes-status`。

### 3.9 撤销

`applyBulkAttributes` 与普通编辑一样纳入 zundo 历史，因此整次批量应用（包括所有重命名与级联引用修改）只占一个撤销步。应用后会清空空间索引、lane 拓扑与弧长缓存，避免按 ID 缓存的派生结果污染后续派生。

### 3.10 TSV 示例

以下示例均包含表头与一行数据（实际单元格以 Tab 分隔）：

```text
# lane（核心列；可选边界列追加在末尾）
id	type	turn	direction	speedLimit	junctionId	predecessorIds	successorIds	leftNeighborForwardIds	rightNeighborForwardIds	leftNeighborReverseIds	rightNeighborReverseIds	selfReverseLaneIds	overlapIds
lane_1	CITY_DRIVING	LEFT_TURN	FORWARD	4.5	junction_1	lane_0	lane_2						overlap_1,overlap_2


# road
id	type	junctionId	sections	boundaryEdgeTypes
road_1	CITY_ROAD	junction_1	sec_1:lane_1,lane_2;sec_2:lane_3	sec_1:outer:LEFT_BOUNDARY,NORMAL,RIGHT_BOUNDARY,NORMAL|hole0:NORMAL,NORMAL,NORMAL,NORMAL

# overlap
id	objects	regionIds	regionPolygons
overlap_1	lane:lane_1:0:25:false:region_0|crosswalk:crosswalk_1:region_0	region_0	0:0+10:0+10:10+0:10

# signal
id	type	signInfo	subsignals	overlapIds
signal_1	MIX_3_HORIZONTAL	NO_RIGHT_TURN_ON_RED	sub_1:CIRCLE:559654.5:4157374.6:0,sub_2:ARROW_FORWARD:559655:4157375	signal_overlap_1

# other（parkingSpace / stopSign / rename-only）
id	heading	overlapIds
parking_1	-1.57	overlap_10
id	type	overlapIds
stop_1	FOUR_WAY	stop_overlap_1
id
catmullRom_1
```

可选边界列内容示例：`leftBoundaryTypes` 单元格为 `1:SOLID_WHITE|2:DOTTED_YELLOW`，`leftVirtual` 单元格为 `true`；四个可选列需按顺序追加到完整 lane 表头末尾。

## 4. Inspector 与 Map Metadata 表单

### 4.1 实体表单覆盖范围

Inspector（`workspace-panel-inspector`）提供每个实体的完整非 TSV 编辑能力，与批量属性表互补：

| 实体                                                                             | Inspector 控件                                                                                                                                                                                                                           |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lane`                                                                           | 属性（type / turn / direction / speedLimit 等）、ID、Overlap IDs、中心线点编辑器、左右边界曲线点编辑器、`leftSamples` / `rightSamples` / `leftRoadSamples` / `rightRoadSamples` 的逐采样 `s` / `width` 增删改、左右/反向邻居与自反向字段 |
| `road`                                                                           | sections 列表（增删 section、修改 section ID、增删 lane ID）、`junctionId`、road boundary 的 outer 边与 hole 增删、每条边的 `type` 下拉、按边增删                                                                                        |
| `overlap`                                                                        | 对象列表（类型、对象 ID、`startS` / `endS` / `isMerge` / `regionOverlapId` 增删改）、region 列表（region ID、多边形增删与点编辑器、pin/unpin 冻结区域多边形）                                                                            |
| `signal`                                                                         | type、signInfo、subsignals（子灯 ID、类型、location X/Y/Z）、`overlapIds`、停止线/边界曲线编辑器、`Regenerate from stop line`                                                                                                            |
| `stopSign` / `yieldSign` / `barrierGate`                                         | type（barrierGate 必填）、overlapIds、stopLines / position 曲线的点编辑器、多边形点编辑器（barrierGate）                                                                                                                                 |
| `junction` / `parkingSpace` / `area` / `crosswalk` / `clearArea` / `pncJunction` | 属性字段、ID、overlapIds、多边形/顶点编辑器；`parkingSpace` 含 heading；`area` 含 name；`pncJunction` 含 passage groups                                                                                                                  |
| `rsu` / `speedControl`                                                           | junctionId / name / speedLimit、overlapIds 等                                                                                                                                                                                            |

所有几何点编辑器支持逐点 X/Y（以及必要的分段/边界）数值修改与增删顶点；`EntityIdField` 可重命名实体并级联更新引用。

### 4.2 Map Metadata（Header、投影、bounds 与编辑器元数据）

未选中实体时显示 Map Metadata 面板（`MapMetadataForm`）。可编辑范围取决于当前地图来源：

| 地图来源                                     | Header 文本字段                                                                               | 投影                                                                                            | bounds                                              | Include editor metadata          |
| -------------------------------------------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------- |
| 空白/无地图（`info == null`）                | 可编辑                                                                                        | 可编辑（`metadata-header-projection`）                                                          | 可编辑（`metadata-bounds-<left/top/right/bottom>`） | 可切换                           |
| 新建地图（`info.source === 'created'`）      | 可编辑                                                                                        | 可编辑                                                                                          | 可编辑                                              | 可切换                           |
| 导入 Apollo Map / OpenDRIVE（其他 `source`） | 可编辑：`version` / `date` / `district` / `generation` / `rev_major` / `rev_minor` / `vendor` | 只读展示；通过 **Edit** 按钮（`metadata-edit-projection`）调用 `switchMapProjection()` 切换 CRS | 只读展示（`Map Bounds` 区）                         | 可切换（在 Edit Header Info 中） |

说明：

- **Header 文本字段**（`data-testid="metadata-header-<field>"`）：`version`、`date`、`district`、`generation`、`rev_major`、`rev_minor`、`vendor`；空白/新建地图还可编辑 `projection`（`metadata-header-projection`）。清空文本字段会删除对应 Header 字段。
- **Bounds**（`data-testid="metadata-bounds-<field>"`）：仅在空白/新建（created）地图显示为可编辑数字输入（`left` / `top` / `right` / `bottom`，清空表示不写该值）；导入/OpenDRIVE 地图只读显示。
- **Edit projection**：导入/OpenDRIVE 地图的 Source Info 区展示当前坐标投影与 **Edit** 按钮（`metadata-edit-projection`）。点击后经投影选择器调用 `switchMapProjection()`：原子更新 map Header 的 `projection` 与 bounds（按新 CRS 投影 WGS84 边界）、场景世界坐标与 OpenDRIVE resolver，导出时把缓存底图与实体投影到新 CRS。仅文本等价变化（`+no_defs`、参数顺序、`+ellps=WGS84` 与 `+datum=WGS84` 等）只改写 PROJ 字符串，不改几何/坐标。导入时选错 CRS 无法靠切换还原原始 ENU 坐标，应使用正确 CRS 重新导入源文件。
- **Include editor metadata**（`data-testid="metadata-include-editor-meta"`）：位于 Edit Header Info 中，空白/新建与导入/OpenDRIVE 地图均可切换；勾选时导出会在实体上写出编辑器几何来源元数据，取消勾选可得到与官方地图一致的「无 `editor_meta`」导出。
- Store 的 `updateHeaderField` 对导入/OpenDRIVE 地图忽略 `projection` 与 bounds 写入；仅 Header 文本字段生效。

字段修改会即时更新 UI store 中的 Header，并在导出时写入 Apollo Map 文本。

## 5. 相关文档

- [精确复刻与验证](./exact-retrace-and-verification.md)
- [从空白手绘官方地图（0.25 m 下采样）](./draw-map-from-blank.md)
- [从空白复刻场景](./reproduce-scenarios-from-blank.md)
- [操作录屏](./operation-videos.md) · [操作录屏画廊](./retrace-gallery.md)
- [精确复刻流水线（架构）](../architecture/exact-retrace-pipeline.md)
- [`exact-map-cli` 参考](../reference/exact-map-cli.md)
- [MapAttributesDialog（API）](../api/components/map-attributes-dialog.md)
- [Toolbox geometry tools（API）](../api/core/toolbox-geometry-tools.md)
- [快捷键参考](./shortcuts.md)
