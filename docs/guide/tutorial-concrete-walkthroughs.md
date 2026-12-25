---
title: 具体实例逐步教程（4 张地图 + 5 个场景）
description: 把地图/场景配方落成可以照着点的实例教程：4 张代表地图（demo、ParkingLot_V1.0、Junction_V1.0、Xh_2026_contest）与 5 个代表场景（classic 16 障碍物、简单/复杂 OpenSCENARIO、轨迹+事件、6 红绿灯），含按钮 testid、选项、坐标、Raw 补丁与导出验收。
---

# 具体实例逐步教程（4 张地图 + 5 个场景）

> [从空白手绘官方地图（0.25 m）](./draw-map-from-blank.md) 与 [从空白复刻场景](./reproduce-scenarios-from-blank.md) 讲了通用流程；
> 本页把流程落到**可以照着点**的实例上：每一步点什么按钮（附 `data-testid`）、选什么选项、点哪些坐标、填哪些 Inspector/Raw 字段、导出后核对什么数字。
>
> 全部 16 张地图的目录见 [全部地图重绘索引](./retrace-maps/index.md)；全部 380 个场景见 [全部场景复刻索引](./retrace-scenarios/index.md)。
> 每个实例末尾都能跳到对应的逐实体完整步骤页，本页只列**代表性实体**，不会把几百行坐标全部搬进来。

## 阅读前约定

- 所有坐标都是 **WGS84 `(经度, 纬度)`**，直接取自配方 JSON（`tests/e2e/fixtures/draw-recipes/`）。每个坐标对应一次「鼠标左键按下 + 抬起」，**不要拖动、不要双击**；屏幕距离小于 3px 的连续点会被自动跳过。
- 提交绘制的统一按键是 **Enter**（`drawBezier` / `drawPolygon` / `drawPolyline` 都从绘制态回到 `Idle`）。
- 大图按实体或小片区域放大到 0.25 m 级精度再点；小图和 Local ENU 小坐标图可以整图 fitBounds。
- 状态栏 `status-entity-count` 统计的是**全部实体**：画出来的 lane / 多边形 / 线状实体之外，工具还会自动派生边界、采样和 overlap，所以 `Entities` 通常**大于**你手动画的个数。
- 完整逐实体坐标（每个锚点一行）在：
  - 地图：`docs/guide/retrace-maps/<name>.md`（教程）与 `/retrace-steps/maps/<name>.md`（完整点击清单）；
  - 场景：`docs/guide/retrace-scenarios/<setId>.md`（按场景集组织的第 1–7 步）。
- 配方与导出文件路径：配方在 `tests/e2e/fixtures/draw-recipes/{maps,scenarios}/`；自动化导出产物在 `.tmp/draw-recipes/exported/`，报告在 `.tmp/draw-recipes/reports/`。

### 常用按钮与 testid 速查

| 用途           | 界面位置                      | `data-testid`                                                                                                                                                                                                                                         |
| -------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 阶段切换       | 顶部 `1 Drawing` / `2 Scene`  | `mode-drawing`、`mode-scene`                                                                                                                                                                                                                          |
| File 菜单      | 菜单栏                        | `menu-file`                                                                                                                                                                                                                                           |
| 导出/导入地图  | `File → Export base_map txt`  | `menuitem-exportApolloText`、`menuitem-importApollo`                                                                                                                                                                                                  |
| 新建/导出场景  | `File → New Scenario/Export`  | `menuitem-newScenario`、`menuitem-exportScenario`                                                                                                                                                                                                     |
| 新建场景对话框 | 格式单选 + 创建               | `new-scenario-dialog`、`new-scenario-format-{classic,openscenario}`、`new-scenario-create`                                                                                                                                                            |
| 坐标系弹窗     | `Choose Coordinate System`    | 对话框按钮 `Custom PROJ`、输入框 `#custom-proj`、`projection-resolved-value`、按钮 `Use this projection`                                                                                                                                              |
| 地图元素按钮   | ToolStrip                     | `element-lane`、`element-stopSign`、`element-signal`、`element-crosswalk`、`element-junction`、`element-parkingSpace`、`element-area`                                                                                                                 |
| 绘制工具       | ToolStrip                     | `draw-tool-lane-drawBezier`、`draw-tool-<element>-drawPolygon`、`draw-tool-<element>-drawPolyline`                                                                                                                                                    |
| 车道选项       | ToolStrip（选中 Lane 后出现） | `lane-option-controls`、`lane-direction-select`、`lane-count-select`、`lane-width-select`                                                                                                                                                             |
| 场景工具       | Scene 模式 ToolStrip          | `scene-tool-setEgoStart`、`scene-tool-setEgoEnd`、`scene-tool-addWaypoint`、`scene-tool-placeVehicle`、`scene-tool-placePedestrian`、`scene-tool-placeBicycle`、`scene-tool-placeStatic`、`scene-tool-placeTrafficLight`、`scene-tool-drawTrajectory` |
| 图层面板       | Activity Bar → Layers         | `activity-layers`、`layer-tree`                                                                                                                                                                                                                       |
| Inspector      | 右侧面板                      | `workspace-panel-inspector`、`inspector-panel`、`inspector-entity-id`                                                                                                                                                                                 |
| 场景侧栏       | Activity Bar → Scenarios      | `activity-scenarios`、`scenario-summary`、`scenario-title`                                                                                                                                                                                            |
| Properties/Raw | Scenarios 侧栏 → Properties   | `scenario-properties`、`scenario-raw-editor`、`scenario-raw-input`、`scenario-raw-apply`、`scenario-raw-error`                                                                                                                                        |
| 状态栏         | 底部                          | `status-app-mode`、`status-editor-mode`、`status-entity-count`、`status-apollo-map`、`status-apollo-filename`                                                                                                                                         |

---

## 一、地图实例

### 地图实例 1：`demo`（1 lane + 1 stopSign，最小端到端）

| 项       | 值                                                                             |
| -------- | ------------------------------------------------------------------------------ |
| 源文件   | `assets/map_data/demo/base_map.txt`（文本格式）                                |
| 投影     | `+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`（UTM 10N）    |
| 抽稀     | 0.25 m：lane 783 → 8 点；line 3 → 2 点                                         |
| 源计数   | lane 1 / stopSign 1 / overlap 1 / road 0                                       |
| 视野     | 西南 `(-122.02436001, 37.40882190)`，东北 `(-122.02379395, 37.40984434)`       |
| 配方     | `tests/e2e/fixtures/draw-recipes/maps/demo.json`                               |
| 完整步骤 | [教程](./retrace-maps/demo.md) · [逐实体点击清单](/retrace-steps/maps/demo.md) |

#### 第一步：准备空白工作区并对准视野

1. 打开空白工作区，确认状态栏 `status-app-mode` 为 `Drawing`、`status-entity-count` 为 `0`。
2. 关闭网格吸附，避免 0.25 m 级锚点被改写：设置里 `snapEnabled=false`、`gridEnabled=false`（自动化在首次导航前写入 `localStorage` 的 `apollo-map-studio:snapEnabled` / `gridEnabled`）。
3. 把视野缩放到配方 bounds 覆盖的区域（手动拖拽/滚轮，或自动化 `map.fitBounds(bounds, { padding: 40, animate: false, maxZoom: 19 })`）。目标区域中心约 `(-122.0241, 37.4093)`。

#### 第二步：画 `lane_1`（8 个锚点）

1. 点击 ToolStrip 的 **Lane**（`element-lane`），等待 `lane-option-controls` 出现。
2. 在下拉里设置：`lane-direction-select` = `oneWay`（界面显示 One-way）、`lane-count-select` = `1`、`lane-width-select` = `3.50`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）；确认 `status-editor-mode` 变成 `Draw: Bezier`。
4. 按顺序逐个单击下面 8 个锚点（每个点只按一下，不拖不双击）：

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
6. 属性提示：配方记录的 lane 属性是 `type=CITY_DRIVING`、`direction=FORWARD`、`turn=NO_TURN`、`speedLimit=4.5`。当前 E2E 只保证几何与宽度，直接画出来的 lane 会被工具推断成 `turn=RIGHT_TURN`、`speedLimit=16.67`；需要逐字段一致时，在 LayerTree 选中 `lane_1`，用 Inspector 改 `turn` / `speedLimit`。

#### 第三步：画 `stopSign_1`（2 个端点）

1. 点击 **Stop Sign**（`element-stopSign`）→ **Draw Polyline**（`draw-tool-stopSign-drawPolyline`）。
2. 依次单击 2 个端点（即官方 stop line 两端）：

```text
(-122.02408508, 37.40983746)
(-122.02404707, 37.40982876)
```

3. 按 **Enter** 提交。此时 `status-entity-count` 至少为 2（lane + stopSign）；源地图还含 1 个由工具自动派生的 overlap，通常显示 3。

#### 第四步：导出并回读验收

1. 菜单 `File → Export base_map txt`（`menu-file` → `menuitem-exportApolloText`）。
2. 在 **Choose Coordinate System** 对话框点击 **Custom PROJ**，在 `#custom-proj` 粘贴 `+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`；确认 `projection-resolved-value` 不是 `—`，点击 **Use this projection**。
3. 浏览器下载 `apollo-map-<14位时间戳>.txt`。
4. 菜单 `File → Import Apollo Map`（`menuitem-importApollo`）重新导入刚导出的 txt。
5. 预期结果：`status-apollo-filename` 显示该文件名；`status-apollo-map` 包含 **`lane=1 road=0`**（源计数还有 `stopSign=1 overlap=1`）。实测导出 lane 中心线为 7 段 × 48 采样 + 1 = 337 点，与配方折线最大偏差 0.166 m；stop line 最大偏差 0.197 m，均在 0.25 m 内。

### 地图实例 2：`ParkingLot_V1.0`（41 lane + 56 parkingSpace + road 分组）

| 项       | 值                                                                                                   |
| -------- | ---------------------------------------------------------------------------------------------------- |
| 源文件   | `assets/map_data/ParkingLot_V1.0/base_map.bin`                                                       |
| 投影     | `+proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs`（Local ENU）       |
| 抽稀     | 0.25 m：lane 1479 → 145 点；polygon 224 → 224 点                                                     |
| 源计数   | lane 41 / road 41 / parkingSpace 56 / overlap 60（UI 实测派生 Overlaps 62）                          |
| 视野     | 西南 `(-0.00027630, -0.00023690)`，东北 `(0.00027899, 0.00059210)`                                   |
| 配方     | `tests/e2e/fixtures/draw-recipes/maps/ParkingLot_V1.0.json`                                          |
| 完整步骤 | [教程](./retrace-maps/ParkingLot_V1.0.md) · [逐实体点击清单](/retrace-steps/maps/ParkingLot_V1.0.md) |

> 本图是 **Local ENU**（tmerc 原点 `0,0`）：米制坐标转成经纬度后数值只有 `1e-4` 量级（1 m ≈ 9e-6°）。整图仅约 60 m × 90 m，可以一次 fitBounds 后连续画完。

#### 第一步：准备空白工作区并对准视野

1. 打开空白工作区：`Drawing`、`Entities: 0`；关闭吸附/网格。
2. 把视野对准 bounds：西南 `(-0.00027630, -0.00023690)`，东北 `(0.00027899, 0.00059210)`。此时界面上会看到 4 条横向通道、2 条纵向通道和成排的停车位。

#### 第二步：画 41 条车道（全部 3.75 m、单车道、单向）

- 选项对 41 条 lane 完全一致：`lane-direction-select` = `oneWay`、`lane-count-select` = `1`、`lane-width-select` = `3.75`。
- 每条重复：`element-lane` → **Draw Bezier** → 单击锚点 → **Enter**。工具按顺序自动命名 `lane_1…lane_41`。
- 代表性 lane 坐标（完整 41 条见 [逐实体点击清单](/retrace-steps/maps/ParkingLot_V1.0.md)）：

`lane_1`（2 点，横向主通道）：

```text
(0.00014529, 0.00002849)
(-0.00017034, 0.00002817)
```

`lane_11`（6 点，右上角弯道入口）：

```text
(0.00014533, -0.00000734)
(0.00020641, -0.00000256)
(0.00024896, 0.00001290)
(0.00026200, 0.00002390)
(0.00027196, 0.00003914)
(0.00027899, 0.00007752)
```

`lane_15`（2 点，右侧纵向）、`lane_21`（2 点，左侧纵向）、`lane_35`（2 点，左上方出口）：

```text
lane_15: (0.00024507, 0.00007765) (0.00024324, -0.00005827)
lane_21: (-0.00024296, 0.00006657) (-0.00024307, 0.00012862)
lane_35: (-0.00027424, 0.00048279) (-0.00027510, 0.00025480)
```

`lane_41`（8 点，左上角弯道）：

```text
(-0.00012236, 0.00059060)
(-0.00019284, 0.00058397)
(-0.00021768, 0.00057647)
(-0.00023943, 0.00056476)
(-0.00025411, 0.00055113)
(-0.00026543, 0.00053250)
(-0.00027198, 0.00051013)
(-0.00027424, 0.00048279)
```

画完后图层面板 `Lanes` 应为 41，状态栏 `Entities` 至少 41（并有少量派生 overlap）。

#### 第三步：画 56 个停车位（`parkingSpace`）

1. 点击 **Parking Space**（`element-parkingSpace`）→ **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
2. 每个车位按配方顺序点 **4 个顶点**再按 **Enter**。`parkingSpace` 保持 4 点**开放环**：**不要**再点一次第一个点闭合；工具也不会自动补闭合点。
3. 代表坐标：

`parkingSpace_1`：

```text
(-0.00014604, -0.00007931)
(-0.00012362, -0.00007946)
(-0.00012327, -0.00002516)
(-0.00014572, -0.00002501)
```

`parkingSpace_21`：

```text
(-0.00014614, -0.00014484)
(-0.00012371, -0.00014498)
(-0.00012336, -0.00009068)
(-0.00014582, -0.00009054)
```

`parkingSpace_56`：

```text
(0.00011474, 0.00004456)
(0.00013716, 0.00004441)
(0.00013752, 0.00009871)
(0.00011506, 0.00009886)
```

4. 画完 56 个后，图层面板应为 `Lanes 41`、`Parking Spaces 56`，自动派生 `Overlaps 62`，状态栏 **`Entities: 159`**。

#### 第四步：创建 Road 并把 lane 拖进 section（分组示例）

- 打开 Layers 面板（`activity-layers` → `layer-tree`）。本图 41 条 road 都是**单 section、单 lane**，一一对应：
  - 点击图层树顶部 **Road** 按钮 41 次，生成 `road_1…road_41`（每次点击后按钮名称匹配 `/^Road$/`）。
  - 把 `lane_k` 行拖到 `road_k` 的 section 行上（树里展开 `Road` 组与 `road_k`，section 行 testid 形如 `layer-tree-node-section-road_k`）；投放后 lane 成为该 section 子节点，road boundary 自动由成员 lane 派生。
- 多 lane / 多 section 的规则见下方地图实例 3 与 [从空白手绘官方地图 §3 第 6 步](./draw-map-from-blank.md)：多 section 要在 Road Inspector 里点 **Add section** 再拖入。
- ⚠️ 自动化默认只画几何（`DRAW_MAP_ROADS=0`，导出回读是 `road=0`）；手动按上面分组后可得到 `road=41`。自动拖拽在 react-arborist 虚拟树上不稳定，属于 opt-in（`DRAW_MAP_ROADS=1`），见 [已知限制](./draw-map-from-blank.md#_6-已知限制与误差)。

#### 第五步：导出并回读验收

1. `File → Export base_map txt` → **Custom PROJ**，粘贴 `+proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs` → **Use this projection**。
2. `File → Import Apollo Map` 导入下载的 txt。
3. 预期状态栏：
   - 只画几何（未分组）：**`lane=41 road=0`**；实测图层树 `Lanes 41`、`Parking Spaces 56`、`Overlaps 62`、`Entities: 159`。
   - 已做 road 分组：**`lane=41 road=41`**。
4. 实测导出产物参考：`.tmp/draw-recipes/exported/ParkingLot_V1.0-retraced.txt`；自动化命令见页面末尾。

### 地图实例 3：`Junction_V1.0`（lanes + crosswalks + signals + road 示例）

| 项       | 值                                                                                               |
| -------- | ------------------------------------------------------------------------------------------------ |
| 源文件   | `assets/map_data/Junction_V1.0/base_map.bin`                                                     |
| 投影     | `+proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs`（Local ENU）   |
| 抽稀     | 0.25 m：lane 26976 → 1252 点；polygon 140 → 112 点；line 42 → 42 点                              |
| 源计数   | lane 251 / road 232 / crosswalk 28 / signal 21 / overlap 248                                     |
| 视野     | 西南 `(0.00008582, -0.00347059)`，东北 `(0.00503296, 0.00152316)`                                |
| 配方     | `tests/e2e/fixtures/draw-recipes/maps/Junction_V1.0.json`                                        |
| 完整步骤 | [教程](./retrace-maps/Junction_V1.0.md) · [逐实体点击清单](/retrace-steps/maps/Junction_V1.0.md) |

> 这是一张 251 lane 的中大型路口图（约 430 m × 555 m）。可以按「lane → crosswalk → signal → road」批量推进；单条 lane 画之前把视野缩到该 lane 所在位置（0.25 m 精度在整图比例尺下不够）。逐条 lane 的宽度/锚点数/所属 road 表见 [教程](./retrace-maps/Junction_V1.0.md)。

#### 第一步：准备空白工作区并对准视野

1. 空白工作区：`Drawing`、`Entities: 0`；关闭吸附/网格。
2. 对准 bounds：西南 `(0.00008582, -0.00347059)`，东北 `(0.00503296, 0.00152316)`；中心约 `(0.00256, -0.00097)`。
3. 建议分片：先用整图视野确认四个路口区域，再按下面各步缩放到目标 lane 的锚点包围盒（padding 40–80px）后落点。

#### 第二步：画 251 条车道

- 宽度分布：`3.25 m × 2`、`3.50 m × 113`、`3.75 m × 136`；方向全部 `FORWARD`（工具里选 `oneWay`、`1` 车道，宽度选对应预设：`3.25` / `3.50` / `3.75`）。
- 每条操作同上：`element-lane` → 选宽度 → **Draw Bezier** → 按顺序单击锚点 → **Enter**。
- 代表 lane：

`lane_1`（宽 3.50 m，2 点，直线段）：

```text
(0.00028062, -0.00000215)
(0.00117775, -0.00000186)
```

`lane_9`（宽 3.75 m，7 点，右转引导弯）：

```text
(0.00133663, -0.00012355)
(0.00134354, -0.00006918)
(0.00135249, -0.00004852)
(0.00136535, -0.00003201)
(0.00138231, -0.00001947)
(0.00140355, -0.00001076)
(0.00145830, -0.00000413)
```

`lane_11`（宽 3.75 m，9 点，另一条弯道）：

```text
(0.00133663, -0.00012355)
(0.00133413, -0.00008357)
(0.00132733, -0.00005256)
(0.00131598, -0.00002675)
(0.00129985, -0.00000596)
(0.00127873, 0.00001001)
(0.00124972, 0.00002213)
(0.00121741, 0.00002860)
(0.00117774, 0.00003082)
```

- 后面的 road 分组会用到 `lane_36`、`lane_37`（宽 3.50 m，2 点）：

```text
lane_36: (0.00326044, 0.00002806) (0.00280834, 0.00003035)
lane_37: (0.00326060, 0.00006054) (0.00280851, 0.00006287)
```

- 251 条画完后图层面板 `Lanes 251`，`Entities ≥ 251`（另有自动派生 overlap）。

#### 第三步：画 28 个 crosswalk

1. `element-crosswalk` → **Draw Polygon**（`draw-tool-crosswalk-drawPolygon`）。
2. 每个 crosswalk 依次点 4 个顶点 → **Enter**。crosswalk 等区域元素**自动闭合**（首尾重复由工具补），不要再点回起点。
3. 代表坐标：

`crosswalk_1`：

```text
(0.00145829, -0.00002676)
(0.00143258, -0.00002705)
(0.00143171, 0.00005089)
(0.00145741, 0.00005118)
```

`crosswalk_2`：

```text
(0.00127350, -0.00009750)
(0.00127328, -0.00012276)
(0.00136910, -0.00012358)
(0.00136931, -0.00009833)
```

4. 完成后图层面板 `Crosswalks 28`。

#### 第四步：画 21 条 signal

1. `element-signal` → **Draw Polyline**（`draw-tool-signal-drawPolyline`）。
2. 每条 signal 点 2 个端点（官方 stop line 两端）→ **Enter**。提交后工具按模板自动生成 boundary + subsignals（默认 `MIX_3_HORIZONTAL`）。
3. 代表坐标：

`signal_1`：

```text
(0.00146325, 0.00000942)
(0.00146209, 0.00004912)
```

`signal_2`：

```text
(0.00117201, 0.00001677)
(0.00117259, -0.00002058)
```

4. 完成后图层面板 `Signals 21`。
5. ⚠️ 保真限制：一条 signal 若有多条 stop line，配方/步骤只保留第一条重绘。

#### 第五步：创建 232 条 Road 并分组（含多 lane 示例）

- 打开 Layers 面板；按顺序点击 **Road** 按钮 232 次，生成 `road_1…road_232`；本图所有 road 都是单 section（`sections` 里只有一段），多 lane 时把多条 lane 拖进同一个 section。
- 代表分组（编号与配方一致，配方 `sections[][]` 存的是 **0 起始** lane 下标，转成界面 ID 要 +1）：
  - `road_1`：section_1 ← `lane_1`
  - `road_35`：section_1 ← `lane_38`、`lane_35`（同一 section 两个 lane）
  - `road_36`：section_1 ← `lane_37`、`lane_36`
  - `road_41`：section_1 ← `lane_45`、`lane_43`
- 操作：展开 `Road` → 展开 `road_k` → 把对应 `lane_i` 行拖到 section 行；如需新增 section，选中该 road，在 Inspector 点 **Add section**。
- 说明：完整 232 条分组见 [逐实体点击清单](/retrace-steps/maps/Junction_V1.0.md) 文末「Road 分组」。自动化默认不建 road；`DRAW_MAP_ROADS=1` 为 opt-in。

#### 第六步：导出并回读验收

1. `File → Export base_map txt` → **Custom PROJ** 粘贴 Local ENU 投影字符串 → **Use this projection**。
2. `File → Import Apollo Map` 重新导入。
3. 预期状态：
   - 可绘制实体总数 = 251 lane + 28 crosswalk + 21 signal = **300**，状态栏 `Entities` 应 ≥ 300；另有自动派生 overlap（源计数 248，UI 派生数不必完全相等）。
   - 回导计数（只画几何）：**`lane=251 road=0`**；完成 road 分组后：**`lane=251 road=232`**。
4. 保真限制：signal 子灯位置/官方 boundary 不复刻；road boundary 由成员 lane 自动派生；多 stop line 的 signal 仅重绘第一条。

### 地图实例 4：`Xh_2026_contest`（560 lane 大型竞速图：分批、逐实体取景与退化车道）

| 项       | 值                                                                                                                                                                                      |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 源文件   | `assets/map_data/Xh_2026_contest/base_map.bin`                                                                                                                                          |
| 投影     | `+proj=utm +zone=50 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`（UTM 50N）                                                                                                             |
| 抽稀     | 0.25 m：lane 44293 → 1794 点；polygon 397 → 353 点；line 64 → 64 点                                                                                                                     |
| 源计数   | lane 560（可绘制 **552**，退化 8）/ road 439 / polygon 87（crosswalk 34、junction 9、parkingSpace 43、area 1）/ line 32（signal 24、stopSign 1、yieldSign 1、speedBump 6）/ overlap 618 |
| 视野     | 西南 `(116.09935618, 40.08515106)`，东北 `(116.11414100, 40.09329208)`                                                                                                                  |
| 配方     | `tests/e2e/fixtures/draw-recipes/maps/Xh_2026_contest.json`                                                                                                                             |
| 完整步骤 | [教程](./retrace-maps/Xh_2026_contest.md) · [逐实体点击清单](/retrace-steps/maps/Xh_2026_contest.md)                                                                                    |

> ⚠️ **编号说明**：`/retrace-steps/maps/Xh_2026_contest.md` 里的多边形/线状实体用**全局序号**命名（如 `junction_35` = 第 35 个多边形、`parkingSpace_44` = 第 44 个多边形、`signal_2` = 第 2 条线）；UI 画出来时会按类型从 1 自动命名（`junction_1`、`parkingSpace_1`、`signal_1`…）。复刻按**坐标和类型**对齐，不要求 ID 与源一致。

#### 第一步：准备空白工作区并建立「逐实体取景」节奏

1. 空白工作区：`Drawing`、`Entities: 0`；关闭吸附/网格。
2. 整图范围约 **1.3 km × 0.9 km**。在这个比例尺下 1 屏幕像素远大于 0.25 m 容差，**不能**用整图视野点锚点；必须对每个实体（或每个小片区块）单独放大：
   - 自动化的做法：每画一个实体前调用 `map.project(lonLat)` 并保证相机覆盖该实体所有锚点；
   - 手动做法：从完整步骤页取到该实体所有锚点的 `(lon, lat)`，用滚轮/拖拽把这片范围放到画布中央（约 150–250 m 窗口，或缩放到 zoom 18–19 再点）；2 点直线 lane 可以按区块连续画，弯道/17 点 lane 单独取景。
3. 示例取景：
   - `lane_1`/`lane_2`：经度 `116.09936–116.100`、纬度 `40.09099` 附近（西侧横向一对）；
   - `lane_3`/`lane_4`：`(116.10704, 40.09023–40.09099)`（中部南北向）；
   - `lane_5`：`(116.10709, 40.08698–40.08708)`（南部小块）；
   - 长弯道 `lane_515`：覆盖 `(116.09977–116.10069, 40.09130–40.09300)`，需要单独取景。

#### 第二步：按批画 552 条可绘制车道

- 推荐批量顺序：**先 lane（560 顺序里跳过 8 条退化）→ 再 polygon（按 recipe 顺序 crosswalk → junction → parkingSpace → area）→ 再 line（stopSign → signal → yieldSign → speedBump）→ 最后 road**。每段内部保持配方顺序，方便对着完整步骤页勾进度。
- 选项：全部 `oneWay`、1 车道；宽度分布 `3.75 m × 556`、`3.50 m × 2`、`3.00 m × 2`（后两组在 recipe 的 lane 列表里各 2 条，画之前看该 lane 的 `widthMeters`）。
- 每条：`element-lane` → 选 `3.75` 等宽度 → **Draw Bezier** → 单击锚点 → **Enter**。
- 代表 lane：

`lane_1`（2 点）：

```text
(116.09935820, 40.09099605)
(116.09950082, 40.09099765)
```

`lane_14`（5 点，弯道）：

```text
(116.10716235, 40.08690525)
(116.10713215, 40.08690892)
(116.10711100, 40.08692176)
(116.10709923, 40.08694301)
(116.10709412, 40.08697660)
```

`lane_515`（17 点，本图最长的弯道之一）：

```text
(116.09977025, 40.09129989)
(116.09977089, 40.09152720)
(116.09977848, 40.09173931)
(116.09979262, 40.09192675)
(116.09981395, 40.09209976)
(116.09984217, 40.09225433)
(116.09987724, 40.09239137)
(116.09992021, 40.09251453)
(116.09997027, 40.09262121)
(116.10002737, 40.09271240)
(116.10009308, 40.09279073)
(116.10016784, 40.09285623)
(116.10025018, 40.09290801)
(116.10034215, 40.09294795)
(116.10044654, 40.09297692)
(116.10056186, 40.09299444)
(116.10069071, 40.09300130)
```

- 画完应有图层面板 `Lanes 552`。

#### 第三步：退化车道（跳过 8 条，不要硬点）

- 源地图有 8 条 lane 长度 **< 5 cm**，低于 UI 的点击/校验分辨率。配方里它们标记 `"degenerate": true`，完整步骤页写作「退化车道：源长度 < 5 cm，重绘时跳过」：
  - `lane_404`、`lane_405`、`lane_406`、`lane_407`
  - `lane_416`、`lane_417`、`lane_418`、`lane_419`
- 如果硬点，两个锚点在屏幕上重合，会被 3px 去重折叠成单点，无法提交或被 guard 拒绝。**直接跳过**即可。
- 因此：可绘制 552 条；导出回读预期是 **`lane=552`**（不是 560）。源计数 560 = 552 可绘制 + 8 退化。

#### 第四步：画 87 个多边形

按 recipe 顺序分 4 批：

1. **crosswalk × 34**：`element-crosswalk` → **Draw Polygon**（`draw-tool-crosswalk-drawPolygon`），4 点 → Enter，自动闭合。代表 `crosswalk_1`（`polygons[0]`）：

```text
(116.10377610, 40.09117516)
(116.10382999, 40.09117558)
(116.10383205, 40.09101832)
(116.10377817, 40.09101790)
```

2. **junction × 9**：`element-junction` → **Draw Polygon**（`draw-tool-junction-drawPolygon`），按顶点点击 → Enter（自动闭合）。代表 `junction_35`（`polygons[34]`，5 点）：

```text
(116.11372034, 40.09296347)
(116.11333735, 40.09296070)
(116.11332864, 40.09326814)
(116.11371874, 40.09326972)
(116.11372289, 40.09304943)
```

3. **parkingSpace × 43**：`element-parkingSpace` → **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`），4 点开放环 → Enter，**不要点回起点**。代表 `parkingSpace_44`（`polygons[43]`）：

```text
(116.10800320, 40.08696449)
(116.10800377, 40.08693298)
(116.10792751, 40.08693216)
(116.10792694, 40.08696369)
```

4. **area × 1**：`element-area` → **Draw Polygon**（`draw-tool-area-drawPolygon`），5 点 → Enter（自动闭合）。`area_87`（`polygons[86]`）：

```text
(116.10263250, 40.08950742)
(116.10342899, 40.08951573)
(116.10343890, 40.08886654)
(116.10262837, 40.08886775)
(116.10262967, 40.08951061)
```

完成后图层 `Crosswalks 34`、`Junctions 9`、`Parking Spaces 43`、`Areas 1`。

#### 第五步：画 32 条线状实体

按 recipe 的 `lines[]` 顺序：`stopSign` → 24 条 `signal` → `yieldSign` → 6 条 `speedBump`。每条都是 2 点，用 `element-<type>` → **Draw Polyline**（`draw-tool-<type>-drawPolyline`）→ 2 点 → Enter。

| 类型      | 数量 | 工具 testid         | 代表性实体（配方下标）        | 坐标                                                      |
| --------- | ---: | ------------------- | ----------------------------- | --------------------------------------------------------- |
| stopSign  |    1 | `element-stopSign`  | `stopSign_1`（`lines[0]`）    | `(116.11361296, 40.08567100) (116.11349460, 40.08567010)` |
| signal    |   24 | `element-signal`    | `signal_2`（`lines[1]`）      | `(116.10708880, 40.09291350) (116.10697855, 40.09291266)` |
| yieldSign |    1 | `element-yieldSign` | `yieldSign_26`（`lines[25]`） | `(116.10732970, 40.09315842) (116.10732892, 40.09311104)` |
| speedBump |    6 | `element-speedBump` | `speedBump_27`（`lines[26]`） | `(116.09974203, 40.08764007) (116.09985947, 40.08763978)` |

完成后图层 `Stop Signs 1`、`Signals 24`、`Yield Signs 1`、`Speed Bumps 6`。signal 提交后自动生成 boundary + subsignals；stopSign 生成 stopLines。

#### 第六步：创建 439 条 Road 并分组

- Layers 面板点 **Road** 439 次（`road_1…road_439`）；本图所有 road 都是单 section，最多一个 section 里 3 条 lane。代表分组：
  - `road_1`：section_1 ← `lane_1`、`lane_66`
  - `road_2`：section_1 ← `lane_2`、`lane_69`
  - `road_32`：section_1 ← `lane_37`、`lane_40`、`lane_41`
  - `road_33`：section_1 ← `lane_38`、`lane_45`
- 把对应 `lane_i` 行拖到 section 行即可；完整分组见 [逐实体点击清单](/retrace-steps/maps/Xh_2026_contest.md) 文末「Road 分组」。注意 `.tmp` 自动化默认跳过 road 分组（导出 `road=0`），手动可做到 `road=439`。

#### 第七步：导出并回读验收

1. `File → Export base_map txt` → **Custom PROJ** 粘贴 `+proj=utm +zone=50 +ellps=WGS84 +datum=WGS84 +units=m +no_defs` → **Use this projection**。
2. `File → Import Apollo Map` 导入导出文件。
3. 预期状态：
   - 可绘制实体总数 = 552 lane + 87 polygon + 32 line = **671**；状态栏 `Entities` 应 ≥ 671（另有自动派生 overlap，源计数 618）。
   - 回导计数（只画几何）：**`lane=552 road=0`**；完成 road 分组：**`lane=552 road=439`**。
   - 图层计数：`Lanes 552`、`Crosswalks 34`、`Junctions 9`、`Parking Spaces 43`、`Areas 1`、`Signals 24`、`Stop Signs 1`、`Yield Signs 1`、`Speed Bumps 6`。
4. 产物参考：`.tmp/draw-recipes/exported/Xh_2026_contest-retraced.txt`、`.tmp/draw-recipes/reports/maps/Xh_2026_contest.json`。

---

## 二、场景实例

场景复刻的统一节奏（详细通用规则见 [从空白复刻场景](./reproduce-scenarios-from-blank.md)）：

- **第 1 步**：`File → New Scenario` 选格式 → 坐标系弹窗选「与场景引用地图一致的投影」；
- **第 2 步**：把视野对准配方 `bounds`（手动缩放，或 `fitBounds(bounds, { padding: 40, animate: false, maxZoom: 19 })`）；
- **第 3 步**：放 Ego（Start/End/Waypoints → Inspector 数值回填）；
- **第 4 步**：放障碍物（工具放置 → Inspector 回填全部字段 → TrajectoryEditor / EventsEditor）；
- **第 5 步**：放红绿灯（Signal ID / X,Y,Z / 初始状态 / Trigger / Timing scheme）；
- **第 6 步**：Raw 编辑器补 `meta` 与 `rawExtras`；
- **第 7 步**：`File → Export Scenario` → 重新解析导出 JSON，比对归一化语义（位置容差 0.25 m）。

> 通用提醒：
>
> - 画布裸点击只能到像素精度，大范围场景（如 3 km 的 classic）**必须**在放置后把 Inspector 的 `X` / `Y` / `Heading (rad)` 填成配方精确值。
> - 障碍物的 `Heading` 在源数据中不存在时（配方 notes 里写 `*-heading-absent`），放置工具会默认写 0；要完全匹配源结构，在 Raw 编辑器里删掉对应 `heading`/`h` 键（第 6 步会点明哪些场景需要）。
> - OpenSCENARIO 的障碍物多出 `Name`（可编辑）`Category`（如 `car`）和 `Dynamic events`；classic 的 `Name` 是只读（跟随 Apollo ID），多出 `Trigger` / `Trigger value`，没有动态事件编辑器。
> - 轨迹编辑器里：OpenSCENARIO 顶点速度字段是 `Point N velocity v`，classic 是 `Point N speed`。
> - 多条轨迹顶点靠得很近（包括前两个顶点坐标相同）时，用 **Inspector → Add vertex** 逐点填比 `Draw Trajectory` 更稳；`Draw Trajectory` 需要避开浏览器的 500 ms 双击窗口（自动化在相邻屏幕点 < 8px 时等待 650 ms）。

### 场景实例 A：classic 16 障碍物场景（3 km 范围）

- 场景：`6662d8cc9f41feb59565ec6b__643e932deebb29325678d3ca`
- 源文件：`assets/scenario_sets/6662d8cc9f41feb59565ec6b/scenarios/643e932deebb29325678d3ca.json`
- 配方：`tests/e2e/fixtures/draw-recipes/scenarios/6662d8cc9f41feb59565ec6b__643e932deebb29325678d3ca.json`
- 格式/地图：`classic`；声明 `modules/map/data/apollo_virutal_map`（语料拼写错误）→ 按 `apollo_virtual_map` 取投影 **UTM 49N**
- 投影：`+proj=utm +zone=49 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`
- 规模：障碍物 16 / 红绿灯 1 / 事件 0 / 轨迹顶点 15 / 主车航点 0
- 完整步骤：[场景集 6662d8cc9f41feb59565ec6b](./retrace-scenarios/6662d8cc9f41feb59565ec6b.md)

#### 第一步：新建空白场景

1. 切到 **Scene** 模式（`mode-scene`）→ `File → New Scenario`（`menu-file` → `menuitem-newScenario`）。
2. 在 `new-scenario-dialog` 选 **Apollo Classic**（`new-scenario-format-classic`）→ 点击 **Create**（`new-scenario-create`）。
3. 坐标系弹窗 **Choose Coordinate System** → **Custom PROJ** → `#custom-proj` 粘贴 `+proj=utm +zone=49 +ellps=WGS84 +datum=WGS84 +units=m +no_defs` → **Use this projection**。
4. 确认 `status-app-mode` 为 `Scene`、`scenario-title` 为 `untitled-classic.json`，Scenarios 侧栏（`activity-scenarios`）`scenario-summary` 显示 `Obstacles 0`、`Traffic lights 0`。

#### 第二步：视野对准 bounds

- 西南 `(113.44976699, 23.16235238)`，东北 `(113.48395599, 23.18496200)`。范围约 3 km，整图视野点击误差可达数米，后面每个实体都要在 Inspector 数值回填。

#### 第三步：放置主车（Ego）

1. 点击 **Set Ego Start**（`scene-tool-setEgoStart`），在画布上点击配方位置 `(113.45210019, 23.18333837)`；在 Inspector `Start (world meters)` 填 `X=751007.5429`、`Y=2565930.8935`、`Heading (rad)=-2.0876849`。
2. 点击 **Set Ego End**（`scene-tool-setEgoEnd`），点击 `(113.45180821, 23.18169443)`；在 `End (world meters)` 填 `X=750980.7121`、`Y=2565748.2860`。
3. 无航点。
4. `Movement`：`Initial speed (m/s)=2`；`Initial acceleration` 配方未给出，保留默认 0。

#### 第四步：放置 16 个障碍物

工具映射：vehicle → **Place Vehicle**（`scene-tool-placeVehicle`）；pedestrian → **Place Pedestrian**（`scene-tool-placePedestrian`）；staticObstacle → **Place Static Obstacle**（`scene-tool-placeStatic`）。

classic 的 Inspector 流程：点击放置后，`Name` 为只读（自动来自 Apollo ID）；依次填 `Type`、`Apollo ID`、`X`、`Y`、`Heading (rad)`（仅当配方有 heading 时）、`Length/Width/Height`、`Initial speed (m/s)`；再把 `Trigger` 设为配方值（非 `NA` 时填 `Trigger value`）；有轨迹时在 `Trajectory vertices (world meters)` 点 **Add vertex** 逐点填 `X`/`Y`/`speed`。全部 16 个障碍物的关键字段：

| #   | Name/Apollo ID | Type           | 点击 lonLat（约）             | X           | Y            | Heading    | L×W×H       | v   | Trigger      | 轨迹/事件 |
| --- | -------------- | -------------- | ----------------------------- | ----------- | ------------ | ---------- | ----------- | --- | ------------ | --------- |
| 1   | 1286           | pedestrian     | `(113.45191830, 23.18225126)` | 750990.9463 | 2565810.1573 | 3.1319729  | 1×1×1.8     | 1   | DISTANCE 100 | 2 点      |
| 2   | 1392           | staticObstacle | `(113.45423865, 23.16560981)` | 751259.6626 | 2563970.7450 | —（源无）  | 0.2×0.2×0.5 | 0   | NA           | —         |
| 3   | 4253           | staticObstacle | `(113.45459030, 23.16560558)` | 751295.6872 | 2563970.8835 | —（源无）  | 0.2×0.2×0.5 | 0   | NA           | —         |
| 4   | 4485           | vehicle        | `(113.48223132, 23.17572496)` | 754107.6196 | 2565139.8627 | —（源无）  | 5×2×1.5     | 12  | DISTANCE 40  | 9 点      |
| 5   | 5090           | vehicle        | `(113.45631592, 23.16558469)` | 751472.4670 | 2563971.5514 | 0.0235251  | 5×2×1.5     | 8   | DISTANCE 25  | 4 点      |
| 6   | 5541           | staticObstacle | `(113.45465308, 23.16560447)` | 751302.1195 | 2563970.8694 | —（源无）  | 0.2×0.2×0.5 | 0   | NA           | —         |
| 7   | 6297           | staticObstacle | `(113.45494736, 23.16557584)` | 751332.3138 | 2563968.2058 | —（源无）  | 0.2×0.2×0.5 | 0   | NA           | —         |
| 8   | 6474           | staticObstacle | `(113.45439829, 23.16561121)` | 751276.0113 | 2563971.1756 | —（源无）  | 0.2×0.2×0.5 | 0   | NA           | —         |
| 9   | 6943           | staticObstacle | `(113.45431804, 23.16561008)` | 751267.7938 | 2563970.9123 | —（源无）  | 0.2×0.2×0.5 | 0   | NA           | —         |
| 10  | 8116           | staticObstacle | `(113.45415969, 23.16560788)` | 751251.5797 | 2563970.3953 | —（源无）  | 0.2×0.2×0.5 | 0   | NA           | —         |
| 11  | 8383           | staticObstacle | `(113.45478940, 23.16560063)` | 751316.0890 | 2563970.6794 | —（源无）  | 0.2×0.2×0.5 | 0   | NA           | —         |
| 12  | 8485           | staticObstacle | `(113.45452761, 23.16561068)` | 751289.2572 | 2563971.3405 | —（源无）  | 0.2×0.2×0.5 | 0   | NA           | —         |
| 13  | 8586           | staticObstacle | `(113.45446467, 23.16561150)` | 751282.8092 | 2563971.3231 | —（源无）  | 0.2×0.2×0.5 | 0   | NA           | —         |
| 14  | 8882           | staticObstacle | `(113.45407549, 23.16559983)` | 751242.9702 | 2563969.3576 | —（源无）  | 0.2×0.2×0.5 | 0   | NA           | —         |
| 15  | 9073           | vehicle        | `(113.46789468, 23.16348865)` | 752662.3212 | 2563759.4258 | -1.5707963 | 5×2×1.5     | 0   | NA           | —         |
| 16  | 9946           | staticObstacle | `(113.45486083, 23.16559470)` | 751323.4153 | 2563970.1457 | —（源无）  | 0.2×0.2×0.5 | 0   | NA           | —         |

三个动态障碍物的完整轨迹（`TrajectoryEditor` 逐点 `Add vertex` → 填 `X`、`Y`、`speed`）：

- **1286**（2 点，speed 均为 0.32）：
  - 顶点 1：`X=750984.9828`，`Y=2565810.2079`，`speed=0.32`
  - 顶点 2：`X=750964.9712`，`Y=2565810.4507`，`speed=0.32`
- **4485**（9 点）：

| 顶点 | X           | Y            | speed |
| ---- | ----------- | ------------ | ----- |
| 1    | 754108.0663 | 2565194.6781 | 11    |
| 2    | 754109.5502 | 2565288.0389 | 11    |
| 3    | 754108.3467 | 2565330.5386 | 11    |
| 4    | 754105.5074 | 2565373.4335 | 6.9   |
| 5    | 754101.9506 | 2565418.7722 | 6.9   |
| 6    | 754096.0642 | 2565457.7562 | 6.9   |
| 7    | 754085.3024 | 2565513.0936 | 6.9   |
| 8    | 754075.0073 | 2565562.5299 | 3     |
| 9    | 754069.7147 | 2565586.9073 | 0     |

- **5090**（4 点，speed 均为 3）：

| 顶点 | X           | Y            | speed |
| ---- | ----------- | ------------ | ----- |
| 1    | 751592.3870 | 2563970.4960 | 3     |
| 2    | 751727.3013 | 2563969.3961 | 3     |
| 3    | 751827.3671 | 2563968.6688 | 3     |
| 4    | 751882.5671 | 2563967.6742 | 3     |

- classic 无 EventsEditor（事件数 0）；`moving` 是只读派生：有 ≥2 个轨迹顶点自动为 `Yes`。
- 放完后 `scenario-summary` 应显示 `Obstacles 16`。

#### 第五步：放置红绿灯（1 个）

1. 点击 **Place Traffic Light**（`scene-tool-placeTrafficLight`），点击 `(113.46852180, 23.18378556)`。
2. Inspector 填：`Signal ID=451089194`；`X=752688.4097`，`Y=2566008.8764`；`Color=RED`；`Trigger=DISTANCE`；`Trigger value=30`。
3. `Timing scheme`：默认 1 行相位，点 **Add phase** 补到 2 行：
   - 第 1 行：`Phase 1 color=RED`，`Phase 1 keep seconds=25`
   - 第 2 行：`Phase 2 color=GREEN`，`Phase 2 keep seconds=20`
4. 确认 `scenario-summary` 显示 `Traffic lights 1`。

#### 第六步：补全元信息与未建模字段（Raw 编辑器）

1. 打开 Scenarios 侧栏（`activity-scenarios`）→ 滚动到 Properties（`scenario-properties`）。
2. 点击 **JSON** 切到 Raw（`scenario-raw-editor` 可见；`scenario-raw-input` 是编辑器输入区）。
3. 把下面 `meta` 与 `rawExtras` 合并进当前 `doc.raw`：

```json
{
  "meta": {
    "id": "643e932deebb29325678d3ca",
    "mapId": "6b6ce49f1809b513825ef23f",
    "mapDir": "modules/map/data/apollo_virutal_map",
    "type": "worldsim",
    "tags": [
      "Straight Road",
      "Traveling straight in a through lane",
      "Unknown or no obstacle",
      "Pedestrian",
      "Motor Vehicle",
      "nudge static obstacle"
    ],
    "descriptionEn": "百度星火自动驾驶大赛",
    "authorName": "xiaoxinyu",
    "simulatorTime": 100
  },
  "rawExtras": {
    "top": {
      "time": "Tue Apr 18 2023 12:55:09 GMT+0000 (Coordinated Universal Time)",
      "createTime": "Tue Apr 18 2023 12:55:09 GMT+0000 (Coordinated Universal Time)",
      "descriptionEnTokens": ["xh-contest-全场景", "百度星火自动驾驶大赛全场景"]
    },
    "scenario": {
      "baseGradeConfigFile": "grading_system/conf/grading_metrics_default.conf",
      "deselectDefaultMetric": ["Checkpoint"]
    }
  }
}
```

- 映射关系（classic）：`meta` 的 `id`/`type`/`mapId`/`tags`/`descriptionEn`/`authorName` 写到 `doc.raw` 顶层；`mapDir`、`simulatorTime` 写到 `scenario.mapDir`、`scenario.simulatorTime`；`rawExtras.top` 合并进顶层，`rawExtras.scenario` 合并进 `scenario` 对象。
- 本场景带 `obstacle-position-heading-absent`：`1392`/`4253`/`4485` 等无 heading 的障碍物，放置工具会写 `heading: 0`；要严格匹配源结构，在 Raw 里删掉这些障碍物 `startPosition` 下的 `heading`/`h` 键（所有带 `—（源无）` 的行）。

4. 点击 **Apply**（`scenario-raw-apply`），确认 `scenario-raw-error` 不存在；再切回 **Form**。

#### 第七步：导出并核对

1. 菜单 `File → Export Scenario`（`menu-file` → `menuitem-exportScenario`），在弹窗里输入文件名 `6662d8cc9f41feb59565ec6b__643e932deebb29325678d3ca`。
2. 重新解析导出的 JSON，核对：
   - 计数：障碍物 16、红绿灯 1、事件 0、轨迹顶点 15、主车航点 0；
   - 归一化语义逐项与配方一致（ego start/end/速度、每个障碍物 kind/name/apolloId/dims/position/轨迹、红绿灯 signalId/location/stateGroup、meta 与 rawExtras）；
   - 位置容差 0.25 m；本场景 3 km 范围裸点击误差可达 8.10 m，因此所有放置点都必须经过 Inspector 数值回填（`placementErrors[].refined = true`）。
3. 已知分类：该场景是 `apollo_virutal_map` 拼写错误的 20 个场景之一，投影按 `apollo_virtual_map` 取 UTM 49N。

### 场景实例 B：简单 OpenSCENARIO（ParkingLot：Ego 航点/停车点 + 3 障碍物）

- 场景：`66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221`
- 源文件：`assets/scenario_sets/66c44a85f35ff86b467afeb7/scenarios/66b0414b0e2266274500a221.json`
- 配方：`tests/e2e/fixtures/draw-recipes/scenarios/66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221.json`
- 格式/地图：`openscenario`；引用 `ParkingLot_V1.0` → **Local ENU tmerc**
- 投影：`+proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs`
- 规模：障碍物 3（2 vehicle + 1 staticObstacle）/ 红绿灯 0 / 事件 0 / 轨迹顶点 3（每个障碍物 1 点）/ 主车航点 2；带停车点（notes: `ego-parking-point`）
- 完整步骤：[场景集 66c44a85f35ff86b467afeb7](./retrace-scenarios/66c44a85f35ff86b467afeb7.md)

#### 第一步：新建空白场景

1. `mode-scene` → `File → New Scenario`（`menuitem-newScenario`）。
2. 在 `new-scenario-dialog` 选 **OpenSCENARIO**（`new-scenario-format-openscenario`）→ **Create**（`new-scenario-create`）。
3. 坐标系弹窗 **Custom PROJ** 粘贴 `+proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs` → **Use this projection**。
4. 确认 `scenario-title` 为 `untitled-openscenario.json`、`scenario-summary` 显示 `Obstacles 0`、`Traffic lights 0`。

#### 第二步：视野对准 bounds

- 西南 `(-0.00037858, -0.00008165)`，东北 `(0.00011159, 0.00035748)`。Local ENU 小坐标；配方使用 `maxZoom=19`，裸点击误差即可 ≤ 0.25 m（实测最大 0.156 m）。

#### 第三步：放置主车（Ego）——含 2 个航点与停车点

1. 点击 **Set Ego Start**（`scene-tool-setEgoStart`），点击 `(-0.00019892, 0.00017660)`；在 Inspector `Start (world meters)` 填 `X=-22.1437`、`Y=19.5280`、`Heading (rad)=0.028294`。
2. 重新 fit 一次视野（放置 start 后场景图层会自动聚焦到单点，视野会变），点击 **Set Ego End**（`scene-tool-setEgoEnd`）点击 `(-0.00008816, 0.00013368)`；在 `End (world meters)` 填 `X=-9.8135`、`Y=14.7814`。
3. 添加 2 个航点（每个：先重新 fit，再 **Add Ego Waypoint**（`scene-tool-addWaypoint`）点击 → 在 Inspector 填对应行 `Point N X` / `Point N Y`）：
   - waypoint 1：`(-0.00019892, 0.00017660)` → `X=-22.1437`、`Y=19.5280`
   - waypoint 2：`(-0.00008816, 0.00013368)` → `X=-9.8135`、`Y=14.7814`
     （本场景航点与起终点重合。）
4. `Movement`：`Initial speed (m/s)=3`、`Initial acceleration=2`。
5. `Parking point` 区：点 **Add parking point**，填 `Parking point X=-9.9771`、`Parking point Y=14.7268`。

#### 第四步：放置 3 个障碍物

OpenSCENARIO 的 Inspector 流程：放置后填 `Name`、`Type`、`Category`（vehicle 选 `car`）、`Apollo ID`、`X`/`Y`/`Heading (rad)`、`Length/Width/Height`、`Initial speed (m/s)`；轨迹 1 点时在 `Trajectory vertices (world meters)` 点一次 **Add vertex** 再填 `Point 1 X` / `Point 1 Y` / `Point 1 heading`（每点的 `v` 字段本场景未给出，不填）。

1. **1127**（vehicle / car）：工具 **Place Vehicle**（`scene-tool-placeVehicle`）点击 `(-0.00011267, 0.00013719)`；Inspector：`Name=1127`、`Type=vehicle`、`Category=car`、`Apollo ID=1127`、`X=-12.5426`、`Y=15.1698`、`Heading (rad)=1.559342`、尺寸 `6×2.4×1.5`、`Initial speed=0`；`Add vertex` 1 次：`X=-12.5426`、`Y=15.1698`、`heading=1.559342`。
2. **3419**（staticObstacle）：工具 **Place Static Obstacle**（`scene-tool-placeStatic`）点击 `(-0.00009148, 0.00009923)`；`Name=3419`、`Type=staticObstacle`、`Apollo ID=3419`、`X=-10.1839`、`Y=10.9721`、`Heading (rad)=-3.136390`、尺寸 `5×2×2`、`Initial speed=0`；轨迹 1 点：`X=-10.1839`、`Y=10.9721`、`heading=-3.136390`（Note：轨迹编辑器里 staticObstacle 也允许 1 个顶点）。
3. **3599**（vehicle / car）：**Place Vehicle** 点击 `(-0.00006808, 0.00013922)`；`Name=3599`、`Type=vehicle`、`Category=car`、`Apollo ID=3599`、`X=-7.5782`、`Y=15.3940`、`Heading (rad)=1.588308`、尺寸 `6×2.4×1.5`、`Initial speed=0`；轨迹 1 点：`X=-7.5782`、`Y=15.3940`、`heading=1.588308`。
4. 放完后 `scenario-summary` 显示 `Obstacles 3`。

#### 第五步：红绿灯

- 无（`trafficLights: []`），跳过；`scenario-summary` 保持 `Traffic lights 0`。

#### 第六步：补全元信息与未建模字段（Raw 编辑器）

在 Scenarios 侧栏 → Properties → **JSON**（`scenario-raw-editor`）把以下内容合并进 `doc.raw` → **Apply**：

```json
{
  "meta": {
    "id": "66b0414b0e2266274500a221",
    "mapId": "66a8695fab7a80893fc6f993",
    "mapDir": "modules/map/data/ParkingLot_V1.0",
    "type": "worldsim",
    "tags": ["Straight Road", "Open space", "Motor Vehicle", "Static obstacle"],
    "descriptionEn": "相邻车位有车，后有障碍物",
    "authorName": "apollo_2785043470",
    "simulatorTime": 300
  },
  "rawExtras": {
    "top": {
      "time": "Thu Aug 08 2024 12:50:26 GMT+0000 (Coordinated Universal Time)",
      "createTime": "Mon Aug 05 2024 03:04:43 GMT+0000 (Coordinated Universal Time)",
      "descriptionEnTokens": ["[Parking]_左侧垂直车位泊入3"]
    },
    "scenario": {
      "gradingConfigInfo": {
        "baseGradeConfigFile": "grading_system/conf/grading_metrics_default.conf",
        "deselectDefaultMetric": ["OnRoad", "Checkpoint"]
      }
    }
  }
}
```

- 映射关系（OpenSCENARIO）：`meta` 元信息写顶层（`id`/`type`/`mapId`/`tags`/`descriptionEn`/`authorName`）；`scenario.roadNetwork.logicFile.filepath` 设为 `mapDir`（`modules/map/data/ParkingLot_V1.0`）；`scenario.storyboard.stopTrigger` 的 `simulationTimeCondition.value` 设为 `simulatorTime`（300）；`rawExtras.top` 合并进顶层，`rawExtras.scenario` 合并进 `scenario` 对象。
- 确认 `scenario-raw-error` 不存在，再切回 **Form**。

#### 第七步：导出并核对

1. `File → Export Scenario`（`menuitem-exportScenario`），输入文件名 `66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221`。
2. 重新解析导出 JSON，核对：障碍物 3（每个各 1 个轨迹顶点）、红绿灯 0、事件 0、主车航点 2、`parkingPoint` 存在；`meta` 与 `rawExtras` 一致；位置误差 ≤ 0.25 m（本场景裸点击最大 0.156 m，无需额外回填）。

### 场景实例 C：复杂 OpenSCENARIO（san_mateo：轨迹 + 动态事件 + 4 红绿灯）

- 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad0018901885`
- 源文件：`assets/scenario_sets/66c44a177f5c5f42a774527a/scenarios/66bf11487e05ad0018901885.json`
- 配方：`tests/e2e/fixtures/draw-recipes/scenarios/66c44a177f5c5f42a774527a__66bf11487e05ad0018901885.json`
- 格式/地图：`openscenario`；引用 `san_mateo` → **UTM 10N**
- 投影：`+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`
- 规模：障碍物 1 / 红绿灯 4 / 事件 1 / 轨迹顶点 2 / 主车航点 0
- 完整步骤：[场景集 66c44a177f5c5f42a774527a](./retrace-scenarios/66c44a177f5c5f42a774527a.md)

#### 第一步：新建空白场景

1. `mode-scene` → `File → New Scenario` → 选 **OpenSCENARIO** → **Create**。
2. 坐标系弹窗 **Custom PROJ** 粘贴 `+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs` → **Use this projection**。

#### 第二步：视野对准 bounds

- 西南 `(-122.32541431, 37.56102227)`，东北 `(-122.32389333, 37.56214530)`。

#### 第三步：放置主车（Ego）

1. **Set Ego Start** 点击 `(-122.32412140, 37.56196634)`；Inspector 填 `X=559691.9150`、`Y=4157430.7232`、`Heading (rad)=-2.388706`。
2. 重新 fit → **Set Ego End** 点击 `(-122.32518624, 37.56120123)`；Inspector 填 `X=559598.4793`、`Y=4157345.1616`。
3. 无航点；`Movement`：`Initial speed (m/s)=8`，加速度保留默认 0。

#### 第四步：放置障碍物 `3937`（轨迹 2 点 + 事件 1 个）

1. **Place Vehicle** 点击 `(-122.32465113, 37.56190656)`；Inspector：`Name=3937`、`Type=vehicle`、`Category=car`、`Apollo ID=3937`、`X=559645.1781`、`Y=4157423.7543`、`Heading (rad)=-0.861705`、尺寸 `5.5×2.5×2`、`Initial speed (m/s)=7`。
2. 轨迹（`Trajectory vertices (world meters)`，`Add vertex` 2 次）：

| 顶点 | X           | Y            | heading     | velocity v |
| ---- | ----------- | ------------ | ----------- | ---------- |
| 1    | 559645.1781 | 4157423.7543 | -0.861705   | 7          |
| 2    | 559683.8390 | 4157379.5404 | （不填/无） | 10         |

3. 动态事件（`Dynamic events` 区点 **Add event** 1 次）：
   - `Event name`：`dce65e19-4906-47cb-be27-f0a062d1fd2c`
   - `Trigger type`=`distance`；`Trigger rule`=`lessOrEqual`；`Trigger value=0.5`
   - `Trigger position X=559683.8390`、`Trigger position Y=4157379.5404`
   - `Condition edge`=`none`；`Triggering entities rule`=`any`；勾选 `Triggering entity 3937`
   - `Relative distance type`=`euclidianDistance`
   - 动作：`Action type`=`speed`；`Target speed mode`=`absolute`；`Target speed=0`；`Dynamics shape`=`linear`；`Dynamics dimension`=`distance`；`Dynamics value=0`
4. 确认 `scenario-summary` 显示 `Obstacles 1`。

#### 第五步：放置 4 个红绿灯

逐个：**Place Traffic Light** 点击表格里的 lonLat → Inspector 填 `Signal ID`、`X`、`Y`、`Z`、`Color`、`Initial blink`、`Initial keep time (s)`、`Trigger`、`Trigger value`；`Timing scheme` 保留 1 行 `GREEN`（keepTime=0，blink=false）。

| Signal ID | 点击 lonLat                    | X           | Y            | Z   | Color | Trigger | triggerValue | Timing scheme                  |
| --------- | ------------------------------ | ----------- | ------------ | --- | ----- | ------- | ------------ | ------------------------------ |
| 1169      | `(-122.32454511, 37.56146322)` | 559654.8952 | 4157374.6353 | 0   | RED   | TIME    | 2            | `GREEN keepTime=0 blink=false` |
| 1170      | `(-122.32467521, 37.56157880)` | 559643.3125 | 4157387.3750 | 0   | RED   | TIME    | 2            | `GREEN keepTime=0 blink=false` |
| 1171      | `(-122.32471831, 37.56161662)` | 559639.4758 | 4157391.5438 | 0   | RED   | TIME    | 4            | `GREEN keepTime=0 blink=false` |
| 1415      | `(-122.32454917, 37.56146486)` | 559654.5351 | 4157374.8148 | 0   | RED   | TIME    | 3            | `GREEN keepTime=0 blink=false` |

- 四个灯的 `Initial blink` 均为 `false`、`Initial keep time (s)` 均为 `0`；只有 1 行相位，不要残留额外相位行（切换灯时表单按实体 uid 重挂载，不会带着上一盏灯的状态）。
- 放完后 `scenario-summary` 显示 `Traffic lights 4`。

#### 第六步：补全元信息与未建模字段（Raw 编辑器）

Properties → **JSON** 合并以下内容 → **Apply**：

```json
{
  "meta": {
    "id": "66bf11487e05ad0018901885",
    "mapId": "5bbc51fbb0c50c067225fedf",
    "mapDir": "modules/map/data/san_mateo",
    "type": "worldsim",
    "tags": [
      "Intersection",
      "Four-Way Intersection",
      "Traveling straight through an intersection",
      "Motor Vehicle"
    ],
    "simulatorTime": 30
  },
  "rawExtras": {
    "top": {
      "time": "Wed Oct 02 2019 17:35:20 GMT+0000 (UTC)",
      "number": 10094,
      "descriptionEnTokens": [
        "Go Straight (Four-Way Intersection)",
        "Motor Vehicle (Right Side of the Intersection) [Go Straight, Faster than the Ego-Car]"
      ]
    },
    "scenario": {
      "gradingConfigInfo": {
        "baseGradeConfigFile": "grading_system/conf/grading_metrics_worldsim.conf",
        "deselectDefaultMetric": [
          "CrosswalkYieldToPedestrians",
          "BrakeTap",
          "RunStopSign",
          "Checkpoint"
        ]
      },
      "detectDistance": 100
    }
  }
}
```

- 本场景 `meta` 没有 `descriptionEn` / `authorName`：源 JSON 里没有这两个键，Raw 里应保持删除（不要留空字符串）。
- 同时设 `scenario.roadNetwork.logicFile.filepath = "modules/map/data/san_mateo"`，`storyboard.stopTrigger` 的 simulationTime 条件值 = 30。

#### 第七步：导出并核对

1. `File → Export Scenario` 输入 `66c44a177f5c5f42a774527a__66bf11487e05ad0018901885`。
2. 重新解析导出 JSON，核对：障碍物 1（轨迹 2 点含 `v=7/10`）、事件 1（distance/lessOrEqual/0.5 + speed/linear/distance/0）、红绿灯 4（signalId、位置、初始 RED、TIME 触发 2/2/4/3、单相位 GREEN keepTime=0）、`meta` + `rawExtras` 一致。

### 场景实例 D：轨迹 + 事件丰富场景（san_mateo：3 车 × 3 事件）

- 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad001890187d`
- 源文件：`assets/scenario_sets/66c44a177f5c5f42a774527a/scenarios/66bf11487e05ad001890187d.json`
- 配方：`tests/e2e/fixtures/draw-recipes/scenarios/66c44a177f5c5f42a774527a__66bf11487e05ad001890187d.json`
- 格式/地图：`openscenario`；引用 `san_mateo` → **UTM 10N**（投影同上）
- 规模：障碍物 3 / 红绿灯 0 / 事件 3 / 轨迹顶点 9 / 主车航点 0；notes：`ego-start-heading-absent`
- 完整步骤：[场景集 66c44a177f5c5f42a774527a](./retrace-scenarios/66c44a177f5c5f42a774527a.md)

#### 第一步：新建空白场景

1. `mode-scene` → `File → New Scenario` → 选 **OpenSCENARIO** → **Create**。
2. 坐标系弹窗 **Custom PROJ** 粘贴 `+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs` → **Use this projection**。

#### 第二步：视野对准 bounds

- 西南 `(-122.32453338, 37.56163011)`，东北 `(-122.32338112, 37.56245510)`。

#### 第三步：放置主车（Ego）

1. **Set Ego Start** 点击 `(-122.32364735, 37.56227636)`；Inspector 填 `X=559733.5353`、`Y=4157465.4191`。⚠️ 源数据 `ego.start` **无 heading**，不要把工具默认值 0 当作精确值（Raw 修正见第 6 步）。
2. 重新 fit → **Set Ego End** 点击 `(-122.32420384, 37.56190391)`；Inspector 填 `X=559684.6840`、`Y=4157423.7445`。
3. 无航点；`Movement`：`Initial speed (m/s)=5`。

#### 第四步：放置 3 个障碍物（均已带轨迹 + 事件）

统一模板：**Place Vehicle** 点击 longitude/latitude → Inspector 填 `Name`、`Type=vehicle`、`Category=car`、`Apollo ID`、`X`/`Y`/`Heading (rad)`、`Length/Width/Height`、`Initial speed (m/s)` → 轨迹逐点 `Add vertex`（填 `X`/`Y`/`heading`/`velocity v`）→ `Dynamic events` 点 **Add event** 填事件。

**1) 5283**（点击 `(-122.32386899, 37.56212443)`；`X=559714.0820`、`Y=4157448.4229`、`Heading=-2.412197`，尺寸 `5.5×2.5×2`，`Initial speed=8`）：

| 顶点 | X           | Y            | heading     | velocity v |
| ---- | ----------- | ------------ | ----------- | ---------- |
| 1    | 559714.0820 | 4157448.4229 | -2.412197   | 8          |
| 2    | 559714.0820 | 4157448.4229 | （无/不填） | 4          |
| 3    | 559675.7977 | 4157416.3975 | （无/不填） | 4          |

- 事件 `31dc8c90-1654-4bb6-8d93-f4e4c9273f32`：`Trigger type=distance`、`Trigger rule=lessOrEqual`、`Trigger value=0.5`、`Trigger position X=559675.7977`、`Trigger position Y=4157416.3975`、`Condition edge=none`、`Triggering entities rule=any`、勾选 `Triggering entity 5283`、`Relative distance type=euclidianDistance`；动作 `Action type=speed`、`Target speed mode=absolute`、`Target speed=0`、`Dynamics shape=linear`、`Dynamics dimension=distance`、`Dynamics value=0`。
- 注意：顶点 1 与顶点 2 坐标完全相同（原地减速），用 `Add vertex` 数值填写最稳。

**2) 5371**（点击 `(-122.32360924, 37.56227075)`；`X=559736.9055`、`Y=4157464.8209`、`Heading=-2.401990`，尺寸 `5.5×2.2×2`，`Initial speed=5`）：

| 顶点 | X           | Y            | heading     | velocity v |
| ---- | ----------- | ------------ | ----------- | ---------- |
| 1    | 559736.9055 | 4157464.8209 | -2.401990   | 5          |
| 2    | 559713.7447 | 4157443.9762 | （无/不填） | 5          |
| 3    | 559676.5494 | 4157413.1581 | （无/不填） | 5          |

- 事件 `ce7f0782-f56e-4101-ad8a-2cb0ea3d7376`：`distance / lessOrEqual / 0.5`，触发点 `(559676.5494, 4157413.1581)`，`none`、`any`、refs=`[5371]`、`euclidianDistance`；动作同为 `speed / absolute / 0 / linear / distance / 0`。

**3) 5447**（点击 `(-122.32368941, 37.56221496)`；`X=559729.8691`、`Y=4157458.5805`、`Heading=-2.412308`，尺寸 `5.5×2.2×2`，`Initial speed=5`）：

| 顶点 | X           | Y            | heading     | velocity v |
| ---- | ----------- | ------------ | ----------- | ---------- |
| 1    | 559729.8691 | 4157458.5805 | -2.412308   | 5          |
| 2    | 559711.3801 | 4157441.8721 | （无/不填） | 5          |
| 3    | 559676.5494 | 4157413.1581 | （无/不填） | 5          |

- 事件 `9afcb693-9562-41e3-9db9-f27e4fbb03d0`：`distance / lessOrEqual / 0.5`，触发点 `(559676.5494, 4157413.1581)`，`none`、`any`、refs=`[5447]`、`euclidianDistance`；动作同上。

放完后 `scenario-summary` 显示 `Obstacles 3`。

#### 第五步：红绿灯

- 无（`trafficLights: []`），跳过。

#### 第六步：补全元信息与未建模字段（Raw 编辑器）

Properties → **JSON** 合并以下内容 → **Apply**：

```json
{
  "meta": {
    "id": "66bf11487e05ad001890187d",
    "mapId": "5bbc51fbb0c50c067225fedf",
    "mapDir": "modules/map/data/san_mateo",
    "type": "worldsim",
    "tags": ["Traveling straight in a through lane", "Motor Vehicle"],
    "simulatorTime": 120
  },
  "rawExtras": {
    "top": {
      "time": "Fri Apr 19 2019 14:31:42 GMT-0700 (PDT)",
      "number": 10086,
      "descriptionEnTokens": [
        "Go Straight (Through Lane)",
        "Motor Vehicle (Front) [Go Straight, Slower than the Ego-Car]",
        "Motor Vehicle (Left) [Go Straight, Slower than the Ego-Car]",
        "Motor Vehicle (Left) [Go Straight, Slower than the Ego-Car]"
      ]
    },
    "scenario": {
      "gradingConfigInfo": {
        "baseGradeConfigFile": "grading_system/conf/grading_metrics_worldsim.conf"
      }
    }
  }
}
```

- 本场景 `meta` 也没有 `descriptionEn` / `authorName`（保持删除）。
- 修正「Ego start heading 缺席」：`scenario.storyboard.init.actions` 里 Ego 的 `teleportAction.position.worldPosition` 不要带 `h` 键；若 UI 写了 0，在 Raw 中删掉 `h`（以及 classic 路径下的 `startPosition.heading`）。
- 同时设 `roadNetwork.logicFile.filepath = "modules/map/data/san_mateo"`、`stopTrigger` 时间 = 120。

#### 第七步：导出并核对

1. `File → Export Scenario` 输入 `66c44a177f5c5f42a774527a__66bf11487e05ad001890187d`。
2. 重新解析导出 JSON 核对：障碍物 3、事件 3、轨迹顶点 9（每车 3 点，5283 顶点 v 为 8/4/4，另外两车全 5）、红绿灯 0；事件触发点与 `triggeringEntityRefs` 各自指向本车；位置/朝向与配方一致。

### 场景实例 E：多红绿灯场景（sunnyvale：2 障碍 + 6 红绿灯 + 2 事件）

- 场景：`66c44a177f5c5f42a774527a__66bf11487e05ad00189018cc`
- 源文件：`assets/scenario_sets/66c44a177f5c5f42a774527a/scenarios/66bf11487e05ad00189018cc.json`
- 配方：`tests/e2e/fixtures/draw-recipes/scenarios/66c44a177f5c5f42a774527a__66bf11487e05ad00189018cc.json`
- 格式/地图：`openscenario`；引用 `sunnyvale` → **UTM 10N**
- 投影：`+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`
- 规模：障碍物 2 / 红绿灯 6 / 事件 2 / 轨迹顶点 8 / 主车航点 0；notes：`ego-start-heading-absent`
- 完整步骤：[场景集 66c44a177f5c5f42a774527a](./retrace-scenarios/66c44a177f5c5f42a774527a.md)

#### 第一步：新建空白场景

1. `mode-scene` → `File → New Scenario` → 选 **OpenSCENARIO** → **Create**。
2. 坐标系弹窗 **Custom PROJ** 粘贴 `+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs` → **Use this projection**。

#### 第二步：视野对准 bounds

- 西南 `(-122.01568519, 37.40990778)`，东北 `(-122.01341907, 37.41207974)`。

#### 第三步：放置主车（Ego）

1. **Set Ego Start** 点击 `(-122.01544454, 37.41102809)`；Inspector 填 `X=587129.2148`、`Y=4140925.4612`（源数据 `ego.start` 无 heading，见第 6 步 Raw 处理）。
2. 重新 fit → **Set Ego End** 点击 `(-122.01373888, 37.41165725)`；Inspector 填 `X=587279.4331`、`Y=4140996.8399`。
3. 无航点；配方未指定初始速度/加速度，`Movement` 保留默认值。

#### 第四步：放置 2 个障碍物（轨迹 + 事件）

**1) 5166**：**Place Vehicle** 点击 `(-122.01511572, 37.41097933)`；Inspector：`Name=5166`、`Type=vehicle`、`Category=car`、`Apollo ID=5166`、`X=587158.3711`、`Y=4140920.3546`、`Heading (rad)=-0.133194`、尺寸 `5.5×2.5×2`、`Initial speed=5`。轨迹 5 点（每点 `velocity v=5`）：

| 顶点 | X           | Y            | heading     | velocity v |
| ---- | ----------- | ------------ | ----------- | ---------- |
| 1    | 587158.3711 | 4140920.3546 | -0.133194   | 5          |
| 2    | 587241.9414 | 4140900.7466 | （无/不填） | 5          |
| 3    | 587248.0336 | 4140907.1460 | （无/不填） | 5          |
| 4    | 587243.7260 | 4140915.4409 | （无/不填） | 5          |
| 5    | 587141.2234 | 4140941.2357 | （无/不填） | 5          |

- 事件 `609fcca1-7492-48e9-83a2-d363b44f3f78`：`distance / lessOrEqual / 0.5`，触发点 `(587141.2234, 4140941.2357)`，`Condition edge=none`、`Triggering entities rule=any`、refs=`[5166]`、`euclidianDistance`；动作 `speed / absolute / 0 / linear / distance / 0`。

**2) 5200**：**Place Vehicle** 点击 `(-122.01426461, 37.41007622)`；Inspector：`Name=5200`、`Type=vehicle`、`Category=car`、`Apollo ID=5200`、`X=587234.7408`、`Y=4140820.9458`、`Heading (rad)=1.274308`、尺寸 `5.5×2.5×2`、`Initial speed=5`。轨迹 3 点（每点 `velocity v=5`）：

| 顶点 | X           | Y            | heading     | velocity v |
| ---- | ----------- | ------------ | ----------- | ---------- |
| 1    | 587234.7408 | 4140820.9458 | 1.274308    | 5          |
| 2    | 587283.1122 | 4141011.3195 | （无/不填） | 5          |
| 3    | 587287.2447 | 4141024.0097 | （无/不填） | 5          |

- 事件 `945ec24d-fefb-4e38-9e6e-260ffcbe1fb8`：`distance / lessOrEqual / 0.5`，触发点 `(587287.2447, 4141024.0097)`，refs=`[5200]`，其余同上。

放完后 `scenario-summary` 显示 `Obstacles 2`。

#### 第五步：放置 6 个红绿灯（含 2 种 stateGroup）

统一流程：**Place Traffic Light** 点击 lonLat → Inspector 填 `Signal ID`、`X`/`Y`、`Z`（表里有的填 0）、`Color=RED`；按配方设 `Trigger` + `Trigger value`；按表格配 `Timing scheme`（**Add phase** / **Remove phase N** 调整行数，再填 `Phase N color` / `Phase N keep seconds` / `Phase N blink`）。

| Signal ID | 点击 lonLat                    | X           | Y            | Z   | Color | Trigger  | triggerValue | Initial blink | Initial keep time | Timing scheme                  |
| --------- | ------------------------------ | ----------- | ------------ | --- | ----- | -------- | ------------ | ------------- | ----------------- | ------------------------------ |
| 1049      | `(-122.01379111, 37.41092946)` | 587275.6552 | 4140916.0475 | 0   | RED   | DISTANCE | 0            | false         | 0                 | `GREEN keepTime=0 blink=false` |
| 1052      | `(-122.01428873, 37.41092496)` | 587231.6213 | 4140915.0869 | 0   | RED   | DISTANCE | 0            | false         | 0                 | `GREEN keepTime=0 blink=false` |
| 15688     | `(-122.01386320, 37.41068127)` | 587269.5631 | 4140888.4449 | —   | RED   | TIME     | 12           | （源无）      | （源无）          | `GREEN keepTime=25`            |
| 15689     | `(-122.01384480, 37.41072045)` | 587271.1460 | 4140892.8088 | —   | RED   | TIME     | 12           | （源无）      | （源无）          | `GREEN keepTime=25`            |
| 15729     | `(-122.01379080, 37.41070838)` | 587275.9390 | 4140891.5197 | —   | RED   | TIME     | 12           | （源无）      | （源无）          | `GREEN keepTime=25`            |
| 15730     | `(-122.01389100, 37.41060281)` | 587267.1939 | 4140879.7144 | —   | RED   | TIME     | 12           | （源无）      | （源无）          | `GREEN keepTime=25`            |

- 前两盏灯带 `initialBlink=false`、`initialKeepTime=0` 与相位 `blink=false`（在 UI 里勾选/取消一次再回到 false 以写入显式字段）；后四盏灯源数据只有 `initialColor`、`triggerType`、`triggerValue`、`stateGroup`，`z`/`initialBlink`/`initialKeepTime`/相位 `blink` 都不带（保持未设置比硬填 0 更贴近源；仅当需要显式字段时补）。后四盏灯的相位 `keepTime=25`，前两盏为 `0`。
- 放完后 `scenario-summary` 显示 `Traffic lights 6`。

#### 第六步：补全元信息与未建模字段（Raw 编辑器）

Properties → **JSON** 合并以下内容 → **Apply**：

```json
{
  "meta": {
    "id": "66bf11487e05ad00189018cc",
    "mapId": "78d8a51623dc50f4ca7583af",
    "mapDir": "modules/map/data/sunnyvale",
    "type": "worldsim",
    "tags": ["Intersection", "Left turn at an intersection", "Motor Vehicle"],
    "descriptionEn": "Autonomous car turns left at an intersection with traffic lights. The vehicle traveling in the same direction makes a U-turn. The vehicle coming from the right of the cross traffic goes straight.",
    "authorName": "cuikaixin",
    "simulatorTime": 120
  },
  "rawExtras": {
    "top": {
      "time": "Tue Jul 05 2022 07:45:02 GMT+0000 (Coordinated Universal Time)",
      "number": 68,
      "descriptionEnTokens": [
        "Turn Left (Intersection w/ Lights)",
        "Vehicle [Same Direction] U-turn",
        "Vehicle (Right Cross) [Go Straight]"
      ]
    },
    "scenario": {
      "gradingConfigInfo": {
        "baseGradeConfigFile": "grading_system/conf/grading_metrics_worldsim.conf",
        "deselectDefaultMetric": [
          "CrosswalkYieldToPedestrians",
          "BrakeTap",
          "RunStopSign",
          "Checkpoint"
        ]
      },
      "detectDistance": 100
    }
  }
}
```

- 同时处理 `ego-start-heading-absent`：删除 Ego `teleportAction.position.worldPosition` 下源数据没有的 `h` 键。
- 设 `roadNetwork.logicFile.filepath = "modules/map/data/sunnyvale"`、`storyboard.stopTrigger` 时间 = 120。

#### 第七步：导出并核对

1. `File → Export Scenario` 输入 `66c44a177f5c5f42a774527a__66bf11487e05ad00189018cc`。
2. 重新解析导出 JSON 核对：障碍物 2（轨迹 5 + 3 点、事件各 1 个）、红绿灯 6（signalId 与位置、1049/1052 为 `DISTANCE + triggerValue 0`，其余 4 盏为 `TIME + triggerValue 12`）、前两盏相位 `GREEN keepTime=0` 与后四盏 `GREEN keepTime=25` 不串行、`meta` / `rawExtras` 一致。

---

## 三、验收数字速查

### 地图

| 地图              | 投影      | 可绘制实体（lane/poly/line） | 源计数要点                                                  | 导出回读（仅几何） | 导出回读（含 road 分组） | 完整步骤                                                                         |
| ----------------- | --------- | ---------------------------- | ----------------------------------------------------------- | ------------------ | ------------------------ | -------------------------------------------------------------------------------- |
| `demo`            | UTM 10N   | 1 / 0 / 1                    | lane 1、stopSign 1、overlap 1、road 0                       | `lane=1 road=0`    | 同左（road 0）           | [/retrace-steps/maps/demo.md](/retrace-steps/maps/demo.md)                       |
| `ParkingLot_V1.0` | Local ENU | 41 / 56 / 0                  | lane 41、road 41、parkingSpace 56、overlap 60（UI 派生 62） | `lane=41 road=0`   | `lane=41 road=41`        | [/retrace-steps/maps/ParkingLot_V1.0.md](/retrace-steps/maps/ParkingLot_V1.0.md) |
| `Junction_V1.0`   | Local ENU | 251 / 28 / 21                | lane 251、road 232、crosswalk 28、signal 21、overlap 248    | `lane=251 road=0`  | `lane=251 road=232`      | [/retrace-steps/maps/Junction_V1.0.md](/retrace-steps/maps/Junction_V1.0.md)     |
| `Xh_2026_contest` | UTM 50N   | 552 / 87 / 32（退化 8 lane） | lane 560（560−8 退化）、road 439、overlap 618               | `lane=552 road=0`  | `lane=552 road=439`      | [/retrace-steps/maps/Xh_2026_contest.md](/retrace-steps/maps/Xh_2026_contest.md) |

### 场景

| 实例 | 场景 ID（后缀）                                              | 格式         | 地图               | 障碍 / 红绿灯 / 事件 / 轨迹点 / 航点 |
| ---- | ------------------------------------------------------------ | ------------ | ------------------ | -----------------------------------: |
| A    | `643e932deebb29325678d3ca`（set `6662d8cc9f41feb59565ec6b`） | classic      | apollo_virtual_map |                  16 / 1 / 0 / 15 / 0 |
| B    | `66b0414b0e2266274500a221`（set `66c44a85f35ff86b467afeb7`） | openscenario | ParkingLot_V1.0    |                    3 / 0 / 0 / 3 / 2 |
| C    | `66bf11487e05ad0018901885`（set `66c44a177f5c5f42a774527a`） | openscenario | san_mateo          |                    1 / 4 / 1 / 2 / 0 |
| D    | `66bf11487e05ad001890187d`（set `66c44a177f5c5f42a774527a`） | openscenario | san_mateo          |                    3 / 0 / 3 / 9 / 0 |
| E    | `66bf11487e05ad00189018cc`（set `66c44a177f5c5f42a774527a`） | openscenario | sunnyvale          |                    2 / 6 / 2 / 8 / 0 |

---

## 四、运行对应的自动化

```bash
# 地图实例（真实 UI：空白工作区 → 逐实体点击 → 导出 → 回读）
DRAW_RETRACE_MAP=demo PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> \
  pnpm exec playwright test tests/e2e/draw-map-from-blank.spec.ts --project=chromium -g "demo:"

DRAW_RETRACE_MAP=ParkingLot_V1.0 PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> \
  pnpm exec playwright test tests/e2e/draw-map-all-from-blank.spec.ts --project=chromium -g "ParkingLot_V1.0:"

DRAW_RETRACE_MAP=Junction_V1.0 PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> \
  pnpm exec playwright test tests/e2e/draw-map-medium-from-blank.spec.ts --project=chromium -g "Junction_V1.0:"

DRAW_RETRACE_MAP=Xh_2026_contest PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> \
  pnpm exec playwright test tests/e2e/draw-map-all-from-blank.spec.ts --project=chromium -g "Xh_2026_contest:"

# 场景代表用例（classic + 简单 OSC + 复杂 OSC）
pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts --project=chromium
```

> 说明：`draw-map-all-from-blank.spec.ts` 是通用真实 UI 重绘（支持任意配方 map、写出 `.tmp/draw-recipes/reports/maps/<name>.json`）；`draw-map-medium-from-blank.spec.ts` 是中小图（Junction 所在层级）。`DRAW_MAP_SKIP_EXPORT=1` / `DRAW_MAP_SKIP_REIMPORT=1` 可跳过导出/回读阶段。Junction 属于较重的图（251 lane），建议独立长超时任务运行。

## 五、相关文档

- [从空白手绘官方地图（0.25 m）](./draw-map-from-blank.md)
- [逐实体重绘步骤清单](./draw-map-from-blank-steps.md)
- [全部地图重绘索引（16 张）](./retrace-maps/index.md)
- [从空白复刻场景（全部场景集）](./reproduce-scenarios-from-blank.md)
- [全部场景复刻索引（380 个）](./retrace-scenarios/index.md)
- [绘制工具总览](./drawing-tools.md) · [车道绘制](./drawing-lanes.md) · [坐标系与投影](./coordinate-system.md) · [导出概览](./export.md) · [导入概览](./import.md)
