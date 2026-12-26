---
title: 具体实例逐步教程（4 张地图 + 5 个场景）
description: '把地图与场景配方落成可照着操作的实例教程：4 张代表地图与 5 个代表场景，含按钮 testid、坐标、批量实体属性、Map Metadata、表单树补全与导出验证。'
---

# 具体实例逐步教程（4 张地图 + 5 个场景）

[从空白手绘官方地图（0.25 m 下采样）](./draw-map-from-blank.md) 与 [从空白复刻场景](./reproduce-scenarios-from-blank.md) 说明通用流程；本页把流程落到可照着操作的实例：每一步点击哪个按钮（附 `data-testid`）、选什么选项、点击哪些坐标、填写哪些 Inspector / 批量属性 / 表单树字段、导出后核对什么。

全部 16 张地图索引见 [全部地图重绘索引](./retrace-maps/index.md)；全部 380 个场景索引见 [全部场景复刻索引](./retrace-scenarios/index.md)。每个实例末尾可跳转到逐实体完整步骤页；本页只列代表性实体。

## 阅读前约定

- 所有坐标都是 **WGS84 `(经度, 纬度)`**，取自配方（`tests/e2e/fixtures/draw-recipes/` 或 `.tmp/retrace-targets/` 的 `draw.json` / `attributes.json`）。每个坐标对应一次「鼠标左键按下 + 抬起」，**不要拖动、不要双击**；屏幕距离小于 3 px 的连续点会被自动跳过。
- 提交绘制的统一按键是 **Enter**（`drawBezier` / `drawPolygon` / `drawPolyline` 都从绘制态回到 `Idle`）。
- 大图按实体或小片区域放大到 0.25 m 级精度再点；小图和 Local ENU 小坐标图可以整图 `fitBounds`。
- 状态栏 `status-entity-count` 统计**全部实体**：画出的 lane / 多边形 / 线状实体之外，工具还会自动派生边界、采样和 Overlap，因此 `Entities` 通常大于手动画的个数。
- 地图验证口径：**非几何字段严格相等，几何以米制数值偏差报告**；场景验证口径：导出 JSON 与原始 source JSON 严格深比较，且归一化语义 / raw extras 一致。详见 [精确复刻与验证](./exact-retrace-and-verification.md)。
- 完整逐实体坐标：
  - 地图：`docs/guide/retrace-maps/<name>.md`（教程）与 `/retrace-steps/maps/<name>.md`（完整点击清单）；
  - 场景：`docs/guide/retrace-scenarios/<setId>.md`（按场景集组织的步骤）。

### 常用按钮与 testid 速查

| 用途                | 界面位置                                     | `data-testid`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 阶段切换            | 顶部 `1 Drawing` / `2 Scene`                 | `mode-drawing`、`mode-scene`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| File 菜单           | 菜单栏                                       | `menu-file`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 导出/导入地图       | `File → Export Apollo Map (.txt)` / `Import` | `menuitem-exportApolloText`、`menuitem-importApollo`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 新建/导出场景       | `File → New Scenario` / `Export`             | `menuitem-newScenario`、`menuitem-exportScenario`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 新建场景对话框      | 格式单选 + 创建                              | `new-scenario-dialog`、`new-scenario-format-{classic,openscenario}`、`new-scenario-create`                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 坐标系弹窗          | `Choose Coordinate System`                   | 按钮 `Custom PROJ`、输入框 `#custom-proj`、`projection-resolved-value`、按钮 `Use this projection`                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 地图元素按钮        | ToolStrip                                    | `element-lane`、`element-stopSign`、`element-signal`、`element-crosswalk`、`element-junction`、`element-parkingSpace`、`element-area`                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 绘制工具            | ToolStrip                                    | `draw-tool-lane-drawBezier`、`draw-tool-<element>-drawPolygon`、`draw-tool-<element>-drawPolyline`、`draw-keep-tool-toggle`                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 车道选项            | ToolStrip（选中 Lane 后出现）                | `lane-option-controls`、`lane-direction-select`、`lane-count-select`、`lane-width-select`                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 场景工具            | Scene 模式 ToolStrip                         | `scene-tool-setEgoStart`、`scene-tool-setEgoEnd`、`scene-tool-addWaypoint`、`scene-tool-placeVehicle`、`scene-tool-placePedestrian`、`scene-tool-placeBicycle`、`scene-tool-placeStatic`、`scene-tool-placeTrafficLight`、`scene-tool-drawTrajectory`                                                                                                                                                                                                                                                                                                            |
| 图层面板            | Activity Bar → Layers                        | `activity-layers`、`layer-tree`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Inspector           | 右侧面板                                     | `workspace-panel-inspector`、`inspector-panel`、`inspector-entity-id`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Toolbox             | `View → Toolbox`                             | `workspace-panel-toolbox`、`toolbox-map-attributes`、`map-attributes-dialog`、`map-attributes-type`、`map-attributes-input`、`map-attributes-apply`、`map-attributes-cancel`、`map-attributes-error`、`map-attributes-status`                                                                                                                                                                                                                                                                                                                                    |
| 批量属性示例        | Toolbox → Entity attributes                  | 见 [Toolbox 下采样与实体属性](./map-downsampling-and-attributes.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Map Metadata        | Inspector 的 Map Metadata / Outline          | `metadata-header-{version,date,district,generation,rev_major,rev_minor,vendor}`、`metadata-header-projection` 与 `metadata-bounds-{left,top,right,bottom}`（仅空白/新建地图）、`metadata-edit-projection`（导入/OpenDRIVE 地图）、`metadata-include-editor-meta`                                                                                                                                                                                                                                                                                                 |
| 场景侧栏            | Activity Bar → Scenarios                     | `activity-scenarios`、`scenario-summary`、`scenario-title`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Properties / 表单树 | Scenarios 侧栏 → Properties → Form           | `scenario-properties`、`scenario-properties-form`、`scenario-properties-search`、`scenario-properties-expand-all`、`scenario-input-<path>`、`scenario-select-<path>`、`scenario-checkbox-<path>`、`scenario-any-<path>`、`scenario-add-field-<parent>`、`scenario-unknown-form-<parent>`、`scenario-unknown-key-<parent>`、`scenario-unknown-add-<parent>`、`scenario-array-add-<path>`、`scenario-array-remove-<path>-<i>`、`scenario-remove-<path>`、`scenario-oneof-select-<path>`、`scenario-block-add-<path>`、`scenario-init-<path>`、`scenario-grading-*` |
| 状态栏              | 底部                                         | `status-app-mode`、`status-editor-mode`、`status-entity-count`、`status-apollo-map`、`status-apollo-filename`                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

---

## 一、地图实例

### 地图实例 1：`demo`（1 lane + 1 stopSign，最小端到端）

| 项       | 值                                                                                                                                  |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 源文件   | `assets/map_data/demo/base_map.txt`（文本格式）                                                                                     |
| 投影     | `+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`（UTM 10N）                                                         |
| 抽稀     | 0.25 m：lane 783 → 8 点；line 3 → 2 点                                                                                              |
| 源计数   | lane 1 / stopSign 1 / overlap 1 / road 0                                                                                            |
| 视野     | 西南 `(-122.02436001, 37.40882190)`，东北 `(-122.02379395, 37.40984434)`                                                            |
| 目标文件 | `.tmp/retrace-targets/demo/{base_map.txt,draw.json,attributes.json}`（或 fixture `tests/e2e/fixtures/draw-recipes/maps/demo.json`） |
| 完整步骤 | [教程](./retrace-maps/demo.md) · [逐实体点击清单](/retrace-steps/maps/demo.md)                                                      |

#### 第一步：准备空白工作区并对准视野

1. 打开空白工作区，确认状态栏 `status-app-mode` 为 `Drawing`、`status-entity-count` 为 `0`。
2. 关闭网格吸附：设置里 `snapEnabled=false`、`gridEnabled=false`。
3. 把视野缩放到 bounds 覆盖的区域（手动拖拽/滚轮，或 `map.fitBounds(bounds, { padding: 40, animate: false, maxZoom: 19 })`）。区域中心约 `(-122.0241, 37.4093)`。

#### 第二步：画 `lane_1`（8 个锚点）

1. 点击 ToolStrip 的 **Lane**（`element-lane`），等待 `lane-option-controls` 出现。
2. 设置：`lane-direction-select = oneWay`、`lane-count-select = 1`、`lane-width-select = 3.50`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）；确认 `status-editor-mode` 变为 `Draw: Bezier`。
4. 按顺序逐个单击下面 8 个锚点（不拖不双击）：

```text
(-122.02379395, 37.40882190)
(-122.02430061, 37.40892954)
(-122.02432520, 37.40894043)
(-122.02434377, 37.40895395)
(-122.02436001, 37.40898300)
(-122.02435986, 37.40900002)
(-122.02434509, 37.40904882)
(-122.02406208, 37.40984434)
```

5. 按 **Enter** 提交；`status-editor-mode` 回到 `Idle`，`status-entity-count` 应 ≥ 1。

#### 第三步：画 `stopSign_1`（2 个端点）

1. 点击 **Stop Sign**（`element-stopSign`）→ **Draw Polyline**（`draw-tool-stopSign-drawPolyline`）。
2. 依次单击 2 个端点：

```text
(-122.02408508, 37.40983746)
(-122.02404707, 37.40982876)
```

3. 按 **Enter** 提交。此时 `status-entity-count` 至少为 2（lane + stopSign），源地图还含 1 个自动派生的 overlap，通常显示 3。

#### 第四步：设置非几何属性与 Header

1. 打开 Toolbox → **Entity attributes…**（`toolbox-map-attributes`）。
2. 选择 `lane`，粘贴表头与 1 行目标属性（ID、`type=CITY_DRIVING`、`turn=NO_TURN`、`direction=FORWARD`、`speedLimit=4.5`、空的邻接/Overlap 列表等；目标值见 `attributes.json`），点击 **Apply attributes**，确认状态区显示应用行数。
3. 选择 `stopSign`，应用目标行（ID 与 `type`）；选择 `overlap`，应用目标 Overlap 行（或保留派生 Overlap，按 `attributes.json` 决定）。
4. 打开 Map Metadata，填写目标 Header 字段、投影 `+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs` 与 bounds（空白/新建地图可编辑；导入/OpenDRIVE 地图的投影与 bounds 只读，改用 Source Info 的 **Edit** 按钮切换 CRS）；取消勾选 **Include editor metadata**。

#### 第五步：导出并验证

1. 菜单 `File → Export Apollo Map (.txt)`（`menu-file` → `menuitem-exportApolloText`）。Map Metadata 已设置投影，直接下载 `apollo-map-<14位时间戳>.txt`。
2. 保存为 `.tmp/retrace-exports/maps/demo.txt`，运行 `node scripts/exact-map-cli.mjs verify`。
3. 预期：非几何字段 `diffs=0`、实体集合相等、`geometryMissing=0`；几何偏差记录在 `geometryMaxDeltaMeters` / `geometryMeanDeltaMeters` 与 `geometryDiffs` 中。

### 地图实例 2：`ParkingLot_V1.0`（41 lane + 56 parkingSpace + road 分组）

| 项       | 值                                                                                                   |
| -------- | ---------------------------------------------------------------------------------------------------- |
| 源文件   | `assets/map_data/ParkingLot_V1.0/base_map.bin`                                                       |
| 投影     | `+proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs`（Local ENU）       |
| 抽稀     | 0.25 m：lane 1479 → 145 点；polygon 224 → 224 点                                                     |
| 源计数   | lane 41 / road 41 / parkingSpace 56 / overlap 60                                                     |
| 视野     | 西南 `(-0.00027630, -0.00023690)`，东北 `(0.00027899, 0.00059210)`                                   |
| 完整步骤 | [教程](./retrace-maps/ParkingLot_V1.0.md) · [逐实体点击清单](/retrace-steps/maps/ParkingLot_V1.0.md) |

> 本图是 **Local ENU**（tmerc 原点 `0,0`）：米制坐标转成经纬度后数值只有 `1e-4` 量级（1 m ≈ 9e-6°）。整图仅约 60 m × 90 m，可以一次 `fitBounds` 后连续画完。

#### 第一步：准备空白工作区并对准视野

1. 打开空白工作区：`Drawing`、`Entities: 0`；关闭吸附/网格。
2. 把视野对准 bounds。此时界面上会看到 4 条横向通道、2 条纵向通道和成排的停车位。

#### 第二步：画 41 条车道（全部 3.75 m、单车道、单向）

- 选项对 41 条 lane 完全一致：`lane-direction-select = oneWay`、`lane-count-select = 1`、`lane-width-select = 3.75`。
- 每条重复：`element-lane` → **Draw Bezier** → 单击锚点 → **Enter**。工具按顺序自动命名 `lane_1…lane_41`。
- 代表性 lane 坐标（完整 41 条见 [逐实体点击清单](/retrace-steps/maps/ParkingLot_V1.0.md)）：

`lane_1`（2 点，横向主通道）：

```text
(0.00014529, 0.00002849)
(-0.00017034, 0.00002817)
```

#### 第三步：画 56 个停车位（`parkingSpace`）

- 选择 **Parking Space**（`element-parkingSpace`）→ **Draw Polygon** → 按配方 `polygons[i].points` 顺序单击 4 个顶点 → **Enter**。
- `parkingSpace` 保持 4 点开放环；不要点闭合重复点。

#### 第四步：用批量属性设置 ID、道路分组与 Overlap

1. Toolbox → **Entity attributes…**：
   - `lane`：粘贴 41 行目标属性（ID、type/turn/direction/speedLimit、拓扑与 Overlap 引用；需要时带边界类型/虚拟标志列）；
   - `parkingSpace`：粘贴 56 行（ID、`heading`、`overlapIds`）；
   - `road`：粘贴 41 行，每行用 `sections`（如 `section_1:lane_1` 或多 lane 列表）创建道路，可选 `boundaryEdgeTypes` 指定 outer/hole 边类型；
   - `overlap`：粘贴目标 Overlap 行（`objects`、`regionIds`，可选 `regionPolygons`）；该表会替换完整 Overlap 集合。
2. 每批应用后确认状态区显示的应用行数；若解析出错，按 `map-attributes-error` 的行号修正。
3. 也可在 Inspector 中逐实体核对 road sections、lane ID 列表、边界边类型与 Overlap 对象/region。

#### 第五步：导出并验证

1. Map Metadata 填写 Header 与 bounds（空白/新建地图可编辑；导入/OpenDRIVE 地图投影/bounds 只读，使用 Source Info 的 **Edit** 切换 CRS）；无 Header 投影时保持 Local ENU 并在导出弹窗选择该投影；取消 Include editor metadata。
2. `File → Export Apollo Map (.txt)` → 保存 `.tmp/retrace-exports/maps/ParkingLot_V1.0.txt`。
3. `node scripts/exact-map-cli.mjs verify`：非几何字段（含 41 条 road 与 lane 分组）严格相等，几何偏差见报告。

### 地图实例 3：`Junction_V1.0`（lanes + crosswalks + signals + roads）

| 项       | 值                                                                                               |
| -------- | ------------------------------------------------------------------------------------------------ |
| 源文件   | `assets/map_data/Junction_V1.0/base_map.bin`                                                     |
| 投影     | Local ENU tmerc                                                                                  |
| 抽稀     | 0.25 m：lane 26976 → 1252 点                                                                     |
| 源计数   | lane 251 / road 232 / crosswalk 28 / signal 21 / overlap 248                                     |
| 完整步骤 | [教程](./retrace-maps/Junction_V1.0.md) · [逐实体点击清单](/retrace-steps/maps/Junction_V1.0.md) |

#### 步骤

1. **准备**：空白工作区、关闭吸附/网格，`fitBounds` 对准整图。
2. **画 251 条车道**：`element-lane` → `Draw Bezier`（oneWay / count 1 / 宽度按配方），每条按锚点单击后 `Enter`；建议按实体取景。
3. **画 28 个 crosswalk**：`element-crosswalk` → `Draw Polygon` → 顶点单击 → `Enter`。
4. **画 21 条 signal**：`element-signal` → `Draw Polyline` → stop line 端点 → `Enter`；模板会生成 boundary 与 subsignals。
5. **批量属性**：
   - `lane`：251 行（ID、拓扑、邻居、turn/speedLimit、边界类型等）；
   - `crosswalk`：28 行（ID、overlapIds）；
   - `signal`：21 行（ID、type、signInfo、subsignals 含位置、overlapIds）；多 stop line 可在 Inspector 的 stop line 曲线列表补充；
   - `road`：232 行（sections + 可选 boundaryEdgeTypes）；
   - `overlap`：目标 Overlap 行（含 region 多边形时带 `regionPolygons` 列）。
6. **Header / 导出 / 验证**：Map Metadata 填 Header 与 bounds，导出 `.tmp/retrace-exports/maps/Junction_V1.0.txt`，运行 `verify`。

### 地图实例 4：`Xh_2026_contest`（大型竞速图：分批、逐实体取景与退化车道）

| 项       | 值                                                                                                   |
| -------- | ---------------------------------------------------------------------------------------------------- |
| 源文件   | `assets/map_data/Xh_2026_contest/base_map.bin`                                                       |
| 投影     | UTM 50N（`+proj=utm +zone=50 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`）                          |
| 抽稀     | 0.25 m：lane 44293 → 1794 点                                                                         |
| 源计数   | lane 560（其中 8 条退化）/ road 439 / polygon 87 / line 32 / overlap 618                             |
| 完整步骤 | [教程](./retrace-maps/Xh_2026_contest.md) · [逐实体点击清单](/retrace-steps/maps/Xh_2026_contest.md) |

#### 步骤

1. **准备**：空白工作区、关闭吸附/网格；整图约 1.3 km × 0.9 km，不能整图落点，需逐实体放大取景。
2. **画 552 条可绘制车道**：`element-lane` → `Draw Bezier`；每条 lane 单独 `fitBounds`（maxZoom 22）后按锚点单击并 `Enter`。
3. **退化车道**：8 条长度小于 0.55 m 的 lane 无法用真实鼠标点出异点。精确流水线用 2 m 的 dummy 线段绘制占位，随后由 `lane` 属性表恢复目标 ID 与属性；手工可跳过并在验证时由 `fallbacks` 记录。
4. **画 87 个多边形与 32 条线**：按元素分组（crosswalk / junction / signal / stopSign 等）绘制。
5. **批量属性**：`lane`（552 行）、各多边形/线类型、`road`（439 行，sections + 边界边类型）、`overlap`（618 行，带 region 多边形时使用 `regionPolygons`）。
6. **Header / 导出 / 验证**：Map Metadata 写 UTM 50N 投影、Header 与 bounds（或导入地图时通过 Source Info 的 **Edit** 切换投影），取消 Include editor metadata；导出并 `verify`。

---

## 二、场景实例

场景实例统一流程：`Scene` → `File → New Scenario` → 选择格式 → 选投影 → `fitBounds` → 工具点击 + Inspector 精确回填 → 表单树补全元信息/未建模字段（未知字段通过受控的未知字段表单添加；空键、保留原型键与冲突键会被拒绝）→ `File → Export Scenario` → 严格复检。

### 场景实例 A：classic 16 障碍物场景（3 km 范围）

| 项        | 值                                                                                 |
| --------- | ---------------------------------------------------------------------------------- |
| 场景      | `665f4cd8d151dbe34bb51fc9__643e932deebb29325678d3ca`                               |
| 格式/地图 | `classic`；`apollo_virutal_map`（typo）→ `apollo_virtual_map`，投影 UTM 49N        |
| 规模      | 障碍物 16 / 红绿灯 1 / 事件 0 / 轨迹顶点 15 / 主车航点 0                           |
| 完整步骤  | [场景集 665f4cd8d151dbe34bb51fc9](./retrace-scenarios/665f4cd8d151dbe34bb51fc9.md) |

1. **新建**：`Scene` → `File → New Scenario` → **Apollo Classic** → Create → Custom PROJ 粘贴 UTM 49N 字符串 → Use this projection。
2. **视野**：对准 bounds；3 km 范围下画布点击精度不足 0.25 m，所有放置点都通过 Inspector 数值字段回填。
3. **Ego**：`Set Ego Start` 点击 start 附近（`(113.45210019, 23.18333837)`），Inspector 填 `X=751007.5429`、`Y=2565930.8935`、`Heading=-2.0876849`；`Set Ego End` 点击 end 附近（`(113.45180821, 23.18169443)`），填 `X=750980.7121`、`Y=2565748.2860`；`Initial speed=2`。
4. **16 个障碍物**：按配方顺序放置（工具按 kind 选 `Place Vehicle` / `Place Pedestrian` / `Place Static Obstacle`），在 `ScenarioObstacleForm` 填 `Name`、`Apollo ID`、`Type`/`Category`、`X/Y/Heading`、`Length/Width/Height`、`Initial speed`；有轨迹时在 `TrajectoryEditor` 逐点填 `X/Y`（如行人 `1286` 2 个顶点、速度 0.32；车辆 `4485` 9 个顶点）。
5. **红绿灯**：`Place Traffic Light` 点击位置，Inspector 填 `Signal ID=451089194`、`X/Y/Z`、`Color=RED`、`Trigger=TIME` 与对应 `triggerValue`，按配方 `stateGroup` 配相位。
6. **表单树补全**：Properties → Form，补全 `meta`（`id`、`mapId`、`mapDir=modules/map/data/apollo_virutal_map`、`tags`、`descriptionEn`、`authorName`、`simulatorTime`）与 `rawExtras`（`createTime`、`descriptionEnTokens`、`time` 等）；无 heading 的源字段通过表单树删除或规范化处理。
7. **导出并核对**：`File → Export Scenario` → 接受导出名 → 严格复检要求 `semanticDiffs`、`rawExtraDiffs`、`jsonDiffs`、`authoredModelDiffs` 全为空。

### 场景实例 B：简单 OpenSCENARIO（ParkingLot：Ego 航点/停车点 + 3 障碍物）

| 项        | 值                                                                                 |
| --------- | ---------------------------------------------------------------------------------- |
| 场景      | `66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221`                               |
| 格式/地图 | `openscenario`；`ParkingLot_V1.0` → Local ENU tmerc                                |
| 规模      | 障碍物 3 / 红绿灯 0 / 事件 0 / 轨迹顶点 3 / 主车航点 2 / 停车点                    |
| 完整步骤  | [场景集 66c44a85f35ff86b467afeb7](./retrace-scenarios/66c44a85f35ff86b467afeb7.md) |

1. **新建**：`Scene` → `File → New Scenario` → **OpenSCENARIO** → Create → Custom PROJ 填 Local ENU tmerc 字符串。
2. **视野**：西南 `(-0.00027630, -0.00023690)` 附近的局部 ENU 范围（配方 `bounds`）；`maxZoom=19` 时裸点击误差 ≤ 0.25 m。
3. **Ego**：start `(-22.14368, 19.52796, h=0.028294)`，end `(-9.81346, 14.78137)`；waypoints 两次 `Add Ego Waypoint` 分别点 start/end 附近；Inspector 回填精确 X/Y/Heading；`Initial speed=3`、`Initial acceleration=2`；`Parking` 点 **Add parking point** 后填 `X=-9.97713`、`Y=14.72682`。
4. **障碍物**：
   - `1127`（vehicle/car）：位置 `(-12.54264, 15.16977, h=1.55934)`，尺寸 6×2.4×1.5，轨迹 1 点；
   - `3419`（staticObstacle）：`(-10.18387, 10.97206, h=-3.13639)`，尺寸 5×2×2，轨迹 1 点；
   - `3599`（vehicle/car）：`(-7.57820, 15.39395, h=1.58831)`，尺寸 6×2.4×1.5，轨迹 1 点。
5. **表单树补全**：`meta`（`id=66b0414b0e2266274500a221`、`mapId=66a8695fab7a80893fc6f993`、`mapDir=modules/map/data/ParkingLot_V1.0`、`descriptionEn=相邻车位有车，后有障碍物`、`authorName=apollo_2785043470`、`simulatorTime=300`、`tags`）与 `rawExtras`（`createTime`、`descriptionEnTokens`、`time`、`gradingConfigInfo`）。
6. **导出并核对**：`File → Export Scenario`；严格复检 0 差异。

### 场景实例 C：复杂 OpenSCENARIO（san_mateo：轨迹 + 动态事件 + 4 红绿灯）

| 项        | 值                                                                                 |
| --------- | ---------------------------------------------------------------------------------- |
| 场景      | `66c44a177f5c5f42a774527a__66bf11487e05ad0018901885`                               |
| 格式/地图 | `openscenario`；`san_mateo` → UTM 10N                                              |
| 规模      | 障碍物 1 / 红绿灯 4 / 事件 1 / 轨迹顶点 2 / 主车航点 0                             |
| 完整步骤  | [场景集 66c44a177f5c5f42a774527a](./retrace-scenarios/66c44a177f5c5f42a774527a.md) |

1. **新建**：OpenSCENARIO → Custom PROJ 填 UTM 10N。
2. **视野**：对准配方 bounds（约 430 m × 555 m 路口区域）。
3. **Ego**：start `(559691.9150, 4157430.7232, h=-2.3887062)`，end `(559598.4793, 4157345.1616)`，`Initial speed=8`。
4. **障碍物 `3937`**：位置 `X=559645.1781`、`Y=4157423.7543`、`h=-0.8617045`，尺寸 5.5×2.5×2，`Initial speed=7`；轨迹 2 点：`(559645.1781, 4157423.7543, v=7)`、`(559683.8390, 4157379.5404, v=10)`。
5. **事件**：`distance / lessOrEqual / 0.5`，触发点 `(559683.8390, 4157379.5404)`，`euclidianDistance`、`none`、`any`、refs=`[3937]`；动作 `speed / linear / distance / 0`、`targetSpeed=0`；名称 `dce65e19-4906-47cb-be27-f0a062d1fd2c`。
6. **4 个红绿灯**：`1169` `(559654.8952, 4157374.6353, z=0)` TIME 2；`1170` `(559643.3125, 4157387.3750)` TIME 2；`1171` `(559639.4758, 4157391.5438)` TIME 4；`1415` `(559654.5351, 4157374.8148)` TIME 3；均为 initial RED、initialKeepTime=0、stateGroup `[GREEN keepTime=0 blink=false]`。
7. **表单树补全**：`meta`（`id=66bf11487e05ad0018901885`、`mapId=5bbc51fbb0c50c067225fedf`、`mapDir=modules/map/data/san_mateo`、`descriptionEn` 等）与 `rawExtras`（`descriptionEnTokens`、`number`、`time`、`detectDistance`、`gradingConfigInfo`）。
8. **导出并核对**：严格复检 0 差异。

### 场景实例 D：轨迹 + 事件丰富场景（san_mateo：3 车 × 3 事件）

| 项        | 值                                                                                 |
| --------- | ---------------------------------------------------------------------------------- |
| 场景      | `66c44a177f5c5f42a774527a__66bf11487e05ad001890187d`                               |
| 格式/地图 | `openscenario`；`san_mateo` → UTM 10N                                              |
| 规模      | 障碍物 3 / 红绿灯 0 / 事件 3 / 轨迹顶点 9 / 主车航点 0                             |
| 完整步骤  | [场景集 66c44a177f5c5f42a774527a](./retrace-scenarios/66c44a177f5c5f42a774527a.md) |

1. **新建**：OpenSCENARIO → UTM 10N；视野对准 `(-122.32453338, 37.56163011)`–`(-122.32338112, 37.56245510)`。
2. **Ego**：start `(559733.5353, 4157465.4191)`（源无 heading，表单树保持删除 `h`），end `(559684.6840, 4157423.7445)`，`Initial speed=5`。
3. **3 个障碍物**（`5283`、`5371`、`5447`）：在 `ScenarioObstacleForm` 填位置/朝向/尺寸/`Initial speed`；在 `TrajectoryEditor` 逐点填 3 个顶点（`5283` 顶点 1/2 坐标相同用于原地减速，v=8/4/4；另外两车全 v=5）；在 `EventsEditor` 各加 1 个 distance 触发 + speed 动作事件，`triggeringEntityRefs` 指向本车，动作均为 `speed / absolute / 0 / linear / distance / 0`。
4. **表单树补全**：`meta`（`id=66bf11487e05ad001890187d`、`mapId=5bbc51fbb0c50c067225fedf`、`mapDir=modules/map/data/san_mateo`、`type=worldsim`、`tags`、`simulatorTime=120`）与 `rawExtras`（`top.time`、`number=10086`、`descriptionEnTokens`、`gradingConfigInfo`）；保持删除源中不存在的 `descriptionEn` / `authorName`，删除 Ego start 的 `h` 键，设置 `roadNetwork.logicFile.filepath=modules/map/data/san_mateo` 与 `storyboard.stopTrigger` 时间 = 120。
5. **导出并核对**：障碍物 3、事件 3、轨迹顶点 9、红绿灯 0；严格复检 0 差异。

### 场景实例 E：多红绿灯场景（sunnyvale：2 障碍 + 6 红绿灯 + 2 事件）

| 项        | 值                                                                                 |
| --------- | ---------------------------------------------------------------------------------- |
| 场景      | `66c44a177f5c5f42a774527a__66bf11487e05ad00189018cc`                               |
| 格式/地图 | `openscenario`；`sunnyvale` → UTM 10N                                              |
| 规模      | 障碍物 2 / 红绿灯 6 / 事件 2 / 轨迹顶点 8 / 主车航点 0                             |
| 完整步骤  | [场景集 66c44a177f5c5f42a774527a](./retrace-scenarios/66c44a177f5c5f42a774527a.md) |

1. **新建**：OpenSCENARIO → UTM 10N；视野对准 `(-122.01568519, 37.40990778)`–`(-122.01341907, 37.41207974)`。
2. **Ego**：start `(587129.2148, 4140925.4612)`（源无 heading），end `(587279.4331, 4140996.8399)`；初始速度保留默认。
3. **2 个障碍物**：
   - `5166`：`X=587158.3711`、`Y=4140920.3546`、`h=-0.133194`，尺寸 5.5×2.5×2，速度 5，轨迹 5 点（每点 v=5）；事件 `distance / lessOrEqual / 0.5`，触发点 `(587141.2234, 4140941.2357)`，refs=`[5166]`，动作 `speed / absolute / 0 / linear / distance / 0`。
   - `5200`：`X=587234.7408`、`Y=4140820.9458`、`h=1.274308`，尺寸 5.5×2.5×2，速度 5，轨迹 3 点（每点 v=5）；事件触发点 `(587287.2447, 4141024.0097)`，refs=`[5200]`。
4. **6 个红绿灯**：

   | Signal ID | 位置 (X, Y)                   | Trigger  | triggerValue | Timing scheme                  |
   | --------- | ----------------------------- | -------- | ------------ | ------------------------------ |
   | 1049      | `(587275.6552, 4140916.0475)` | DISTANCE | 0            | `GREEN keepTime=0 blink=false` |
   | 1052      | `(587231.6213, 4140915.0869)` | DISTANCE | 0            | `GREEN keepTime=0 blink=false` |
   | 15688     | `(587269.5631, 4140888.4449)` | TIME     | 12           | `GREEN keepTime=25`            |
   | 15689     | `(587271.1460, 4140892.8088)` | TIME     | 12           | `GREEN keepTime=25`            |
   | 15729     | `(587275.9390, 4140891.5197)` | TIME     | 12           | `GREEN keepTime=25`            |
   | 15730     | `(587267.1939, 4140879.7144)` | TIME     | 12           | `GREEN keepTime=25`            |

   前两盏灯带 `initialBlink=false`、`initialKeepTime=0` 与相位 `blink=false`；后四盏源数据只有 `initialColor`、`triggerType`、`triggerValue`、`stateGroup`，其余字段保持未设置。均 `Color=RED`，`Z` 按配方填写。

5. **表单树补全**：`meta`（`id=66bf11487e05ad00189018cc`、`mapId=78d8a51623dc50f4ca7583af`、`mapDir=modules/map/data/sunnyvale`、`type=worldsim`、`tags`、`descriptionEn`、`authorName=cuikaixin`、`simulatorTime=120`）与 `rawExtras`（`top.time`、`number=68`、`descriptionEnTokens`、`gradingConfigInfo` 含 `baseGradeConfigFile` 与 `deselectDefaultMetric` 列表、`detectDistance=100`）；删除 Ego start 的 `h`，设置 `roadNetwork.logicFile.filepath=modules/map/data/sunnyvale` 与 `storyboard.stopTrigger` 时间 = 120。
6. **导出并核对**：障碍物 2（轨迹 5+3 点、事件各 1 个）、红绿灯 6、`meta` / `rawExtras` 一致；严格复检 0 差异。

---

## 三、验收数字速查

### 地图

| 地图              | 投影      | 可绘制实体（lane/poly/line） | 源计数要点                                               | 验证要求                                                            | 完整步骤                                                                         |
| ----------------- | --------- | ---------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `demo`            | UTM 10N   | 1 / 0 / 1                    | lane 1、stopSign 1、overlap 1、road 0                    | 非几何 `diffs=0`、实体集合相等、`geometryMissing=0`；几何偏差见报告 | [/retrace-steps/maps/demo.md](/retrace-steps/maps/demo.md)                       |
| `ParkingLot_V1.0` | Local ENU | 41 / 56 / 0                  | lane 41、road 41、parkingSpace 56、overlap 60            | 同上（含 41 条 road 与 lane 分组严格相等）                          | [/retrace-steps/maps/ParkingLot_V1.0.md](/retrace-steps/maps/ParkingLot_V1.0.md) |
| `Junction_V1.0`   | Local ENU | 251 / 28 / 21                | lane 251、road 232、crosswalk 28、signal 21、overlap 248 | 同上                                                                | [/retrace-steps/maps/Junction_V1.0.md](/retrace-steps/maps/Junction_V1.0.md)     |
| `Xh_2026_contest` | UTM 50N   | 552 / 87 / 32（退化 8 lane） | lane 560（含 8 条退化）、road 439、overlap 618           | 同上；退化 lane 由 dummy 绘制 + 属性表恢复 ID/属性                  | [/retrace-steps/maps/Xh_2026_contest.md](/retrace-steps/maps/Xh_2026_contest.md) |

### 场景

| 实例 | 场景 ID（后缀）                                              | 格式         | 地图               | 障碍 / 红绿灯 / 事件 / 轨迹点 / 航点 |
| ---- | ------------------------------------------------------------ | ------------ | ------------------ | -----------------------------------: |
| A    | `643e932deebb29325678d3ca`（set `665f4cd8d151dbe34bb51fc9`） | classic      | apollo_virtual_map |                  16 / 1 / 0 / 15 / 0 |
| B    | `66b0414b0e2266274500a221`（set `66c44a85f35ff86b467afeb7`） | openscenario | ParkingLot_V1.0    |                    3 / 0 / 0 / 3 / 2 |
| C    | `66bf11487e05ad0018901885`（set `66c44a177f5c5f42a774527a`） | openscenario | san_mateo          |                    1 / 4 / 1 / 2 / 0 |
| D    | `66bf11487e05ad001890187d`（set `66c44a177f5c5f42a774527a`） | openscenario | san_mateo          |                    3 / 0 / 3 / 9 / 0 |
| E    | `66bf11487e05ad00189018cc`（set `66c44a177f5c5f42a774527a`） | openscenario | sunnyvale          |                    2 / 6 / 2 / 8 / 0 |

场景验证统一要求：`semanticDiffs`、`rawExtraDiffs`、`jsonDiffs`、`authoredModelDiffs` 全部为空。

---

## 四、运行对应的自动化

```bash
# 构建 + 预览
pnpm build:web
pnpm exec vite preview --host 127.0.0.1 --port 4460 --strictPort &

# 地图：真实 Toolbox 生成目标 → 配方/属性表 → 纯 UI 复刻 → 验证
BUILD_RETRACE_TARGET_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium
node scripts/exact-map-cli.mjs build-recipes
EXACT_RETRACE_MAP=demo,ParkingLot_V1.0,Junction_V1.0,Xh_2026_contest \
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium
node scripts/exact-map-cli.mjs verify --map demo,ParkingLot_V1.0,Junction_V1.0,Xh_2026_contest

# 场景代表用例（classic + 简单 OSC + 复杂 OSC）
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts --project=chromium
```

> `exact-retrace-maps.spec.ts` 需要对应地图的 `.tmp/retrace-targets/<map>/` 已生成目标与配方；场景代表用例使用 `tests/e2e/fixtures/draw-recipes/scenarios/` 中的配方。完整环境变量与产物路径见 [精确复刻与验证](./exact-retrace-and-verification.md)。

## 五、相关文档

- [精确复刻与验证](./exact-retrace-and-verification.md)
- [Toolbox 下采样与实体属性](./map-downsampling-and-attributes.md)
- [从空白手绘官方地图（0.25 m 下采样）](./draw-map-from-blank.md)
- [逐实体重绘步骤清单](./draw-map-from-blank-steps.md)
- [全部地图重绘索引（16 张）](./retrace-maps/index.md)
- [从空白复刻场景（全部场景集）](./reproduce-scenarios-from-blank.md)
- [全部场景复刻索引（380 个）](./retrace-scenarios/index.md)
- [绘制工具总览](./drawing-tools.md) · [车道绘制](./drawing-lanes.md) · [坐标系与投影](./coordinate-system.md) · [导出概览](./export.md) · [导入概览](./import.md)
