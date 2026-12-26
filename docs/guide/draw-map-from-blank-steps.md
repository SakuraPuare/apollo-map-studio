---
title: 从空白重绘步骤清单（逐实体）
description: 由 0.25 m 下采样配方自动生成的逐实体操作步骤：demo、Straight_Road_V1.0、ParkingLot_V1.0、Curve_Road_V1.0 的每一步按钮、锚点坐标与 road 分组。
---

# 从空白重绘步骤清单（逐实体）

> 本页由 `tests/e2e/fixtures/draw-recipes/maps/*.json` 配方自动生成。坐标均为 **WGS84 经度/纬度**（小数点后 8 位）；每个坐标对应一次「鼠标左键单击」（按下+抬起，不拖动）。
> 全部 16 张地图的教程与完整逐实体步骤见 [全部地图重绘索引](./retrace-maps/index.md)（`docs/public/retrace-steps/maps/` 提供逐实体下载）。
> 操作前请先阅读 [从空白手绘官方地图](./draw-map-from-blank.md)；自动化实现见 `tests/e2e/helpers/blankMapDraw.ts`。
>
> **Road 分组说明**：以下“创建 road + 拖拽 lane 到 section”步骤用于手动重绘；自动化精确复刻改用 Toolbox **Entity attributes…** 的 `road` 属性表一次性创建道路/section 并指定 lane 成员与边界边类型，不依赖虚拟图层树拖拽，见 [Toolbox 下采样与实体属性](./map-downsampling-and-attributes.md) 与 [精确复刻与验证](./exact-retrace-and-verification.md)。

## 通用约定

- **工具条按钮**：Lane → `element-lane`；工具按钮如 Bezier 为 `draw-tool-lane-drawBezier`；提交用 `Enter`。
- **车道选项**（选中 Lane 后出现在工具条）：方向 `One-way`、数量 `1`、宽度 `Lane width`（全宽，米）。
- **Layers 面板**：Activity Bar 的 Layers 图标；顶部 `Road` 按钮创建空 road（`road_1`…）；把 `lane_i` 行拖到 `road_k` 的 section 行即可分配。
- **导出**：`File → Export base_map txt` → **Choose Coordinate System** → **Custom PROJ** → 填下方投影 → **Use this projection**。
- **校验**：`File → Import Apollo Map` 重新导入导出的 txt，核对状态栏 lane/road 计数。

---

## 地图：`demo`

- 源文件：`assets/map_data/demo/base_map.txt`
- 投影：`+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`
- 实体：lane 1 / road 0 / 多边形 0 / 线状 1
- 抽稀：lane 点 783 → 8（容差 0.25 m）
- 配方：`tests/e2e/fixtures/draw-recipes/maps/demo.json`

### 准备

1. 打开空白工作区（`Drawing` 模式、`Entities: 0`）。
2. 把视野缩放到配方包围盒：西/南 (-122.02436001, 37.40882190)，东/北 (-122.02379395, 37.40984434)（自动化测试用 `map.fitBounds`）。

### 车道（lane）

#### 步骤 1：画 `lane_1`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 8 个锚点：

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

5. 按 **Enter** 提交（生成 `lane_1`，状态栏 Entities 增加；自动派生边界/overlap）。

### 线状元素

#### 步骤 2：画 `stopSign_1`

1. 点击 **Stop Sign** 元素按钮（`element-stopSign`）。
2. 点击 **Draw Polyline**（`draw-tool-stopSign-drawPolyline`）。
3. 依次单击 2 个点：

   ```text
   (-122.02408508, 37.40983746)
   (-122.02404707, 37.40982876)
   ```

4. 按 **Enter** 提交。

### 导出与回读

#### 步骤 3：导出 `demo`

1. 菜单 `File → Export base_map txt`。
2. 在 **Choose Coordinate System** 点击 **Custom PROJ**，粘贴：

   ```text
   +proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs
   ```

3. 点击 **Use this projection**，得到下载的 `apollo-map-*.txt`。
4. 菜单 `File → Import Apollo Map` 重新导入该文件。
5. 预期状态栏：`lane=1 road=0`。

---

## 地图：`Straight_Road_V1.0`

- 源文件：`assets/map_data/Straight_Road_V1.0/base_map.bin`
- 投影：`+proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs`
- 实体：lane 26 / road 22 / 多边形 0 / 线状 0
- 抽稀：lane 点 4248 → 157（容差 0.25 m）
- 配方：`tests/e2e/fixtures/draw-recipes/maps/Straight_Road_V1.0.json`

### 准备

1. 打开空白工作区（`Drawing` 模式、`Entities: 0`）。
2. 把视野缩放到配方包围盒：西/南 (-0.00036944, 0.00002965)，东/北 (0.00202239, 0.00232025)（自动化测试用 `map.fitBounds`）。

### 车道（lane）

#### 步骤 1：画 `lane_1`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00009936, 0.00002965)
   (0.00168946, 0.00002978)
   ```

5. 按 **Enter** 提交（生成 `lane_1`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_1`。

#### 步骤 2：画 `lane_2`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00168946, 0.00006197)
   (-0.00009936, 0.00006184)
   ```

5. 按 **Enter** 提交（生成 `lane_2`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_2`。

#### 步骤 3：画 `lane_3`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00036573, 0.00202610)
   (-0.00036944, 0.00021754)
   ```

5. 按 **Enter** 提交（生成 `lane_3`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_3`。

#### 步骤 4：画 `lane_4`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00030523, 0.00021741)
   (-0.00030152, 0.00202597)
   ```

5. 按 **Enter** 提交（生成 `lane_4`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_4`。

#### 步骤 5：画 `lane_5`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00027312, 0.00021725)
   (-0.00026942, 0.00202590)
   ```

5. 按 **Enter** 提交（生成 `lane_5`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_4`。

#### 步骤 6：画 `lane_6`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00033363, 0.00202603)
   (-0.00033733, 0.00021748)
   ```

5. 按 **Enter** 提交（生成 `lane_6`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_3`。

#### 步骤 7：画 `lane_7`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00009098, 0.00227732)
   (0.00170685, 0.00228804)
   ```

5. 按 **Enter** 提交（生成 `lane_7`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_5`。

#### 步骤 8：画 `lane_8`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00009098, 0.00224511)
   (0.00170704, 0.00225583)
   ```

5. 按 **Enter** 提交（生成 `lane_8`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_5`。

#### 步骤 9：画 `lane_9`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00170666, 0.00232025)
   (-0.00009117, 0.00230953)
   ```

5. 按 **Enter** 提交（生成 `lane_9`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_6`。

#### 步骤 10：画 `lane_10`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00202142, 0.00205620)
   (0.00202239, 0.00023802)
   ```

5. 按 **Enter** 提交（生成 `lane_10`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_7`。

#### 步骤 11：画 `lane_11`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (0.00170704, 0.00225583)
   (0.00178531, 0.00225346)
   (0.00185072, 0.00224531)
   (0.00190411, 0.00223138)
   (0.00194839, 0.00221039)
   (0.00198125, 0.00218291)
   (0.00200369, 0.00214894)
   (0.00201718, 0.00210613)
   (0.00202142, 0.00205620)
   ```

5. 按 **Enter** 提交（生成 `lane_11`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_8`。

#### 步骤 12：画 `lane_12`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (0.00170685, 0.00228804)
   (0.00178439, 0.00228522)
   (0.00184958, 0.00227570)
   (0.00190313, 0.00225940)
   (0.00194770, 0.00223479)
   (0.00197958, 0.00220426)
   (0.00200292, 0.00216448)
   (0.00201702, 0.00211416)
   (0.00202142, 0.00205620)
   ```

5. 按 **Enter** 提交（生成 `lane_12`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_9`。

#### 步骤 13：画 `lane_13`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (0.00202142, 0.00205620)
   (0.00201704, 0.00212140)
   (0.00200352, 0.00217694)
   (0.00198020, 0.00222307)
   (0.00194828, 0.00225843)
   (0.00190391, 0.00228679)
   (0.00185072, 0.00230565)
   (0.00178629, 0.00231674)
   (0.00170666, 0.00232025)
   ```

5. 按 **Enter** 提交（生成 `lane_13`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_10`。

#### 步骤 14：画 `lane_14`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (0.00168946, 0.00002978)
   (0.00177325, 0.00003275)
   (0.00184304, 0.00004166)
   (0.00189979, 0.00005654)
   (0.00194652, 0.00007868)
   (0.00198100, 0.00010749)
   (0.00200439, 0.00014299)
   (0.00201780, 0.00018522)
   (0.00202239, 0.00023802)
   ```

5. 按 **Enter** 提交（生成 `lane_14`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_11`。

#### 步骤 15：画 `lane_15`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (0.00202239, 0.00023802)
   (0.00201798, 0.00019316)
   (0.00200446, 0.00015650)
   (0.00198175, 0.00012717)
   (0.00194806, 0.00010324)
   (0.00190208, 0.00008473)
   (0.00184597, 0.00007222)
   (0.00177649, 0.00006463)
   (0.00168946, 0.00006197)
   ```

5. 按 **Enter** 提交（生成 `lane_15`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_12`。

#### 步骤 16：画 `lane_16`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00009936, 0.00006184)
   (-0.00014331, 0.00006415)
   (-0.00018024, 0.00007119)
   (-0.00020822, 0.00008193)
   (-0.00023264, 0.00009848)
   (-0.00025100, 0.00012024)
   (-0.00026365, 0.00014737)
   (-0.00027091, 0.00018003)
   (-0.00027312, 0.00021725)
   ```

5. 按 **Enter** 提交（生成 `lane_16`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_13`。

#### 步骤 17：画 `lane_17`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00009936, 0.00006184)
   (-0.00015193, 0.00006418)
   (-0.00019273, 0.00007054)
   (-0.00022903, 0.00008206)
   (-0.00025763, 0.00009847)
   (-0.00027903, 0.00011987)
   (-0.00029375, 0.00014634)
   (-0.00030231, 0.00017795)
   (-0.00030523, 0.00021741)
   ```

5. 按 **Enter** 提交（生成 `lane_17`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_14`。

#### 步骤 18：画 `lane_18`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00036944, 0.00021754)
   (-0.00036589, 0.00017111)
   (-0.00035444, 0.00013139)
   (-0.00033423, 0.00009832)
   (-0.00030642, 0.00007319)
   (-0.00026933, 0.00005382)
   (-0.00022225, 0.00004015)
   (-0.00016444, 0.00003212)
   (-0.00009936, 0.00002965)
   ```

5. 按 **Enter** 提交（生成 `lane_18`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_15`。

#### 步骤 19：画 `lane_19`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00033733, 0.00021748)
   (-0.00033395, 0.00016989)
   (-0.00032406, 0.00013182)
   (-0.00030711, 0.00009997)
   (-0.00028255, 0.00007420)
   (-0.00024985, 0.00005441)
   (-0.00020847, 0.00004047)
   (-0.00015786, 0.00003226)
   (-0.00009936, 0.00002965)
   ```

5. 按 **Enter** 提交（生成 `lane_19`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_16`。

#### 步骤 20：画 `lane_20`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00026942, 0.00202590)
   (-0.00026675, 0.00208065)
   (-0.00025889, 0.00212662)
   (-0.00024568, 0.00216431)
   (-0.00022696, 0.00219418)
   (-0.00020257, 0.00221672)
   (-0.00017234, 0.00223240)
   (-0.00013611, 0.00224169)
   (-0.00009098, 0.00224511)
   ```

5. 按 **Enter** 提交（生成 `lane_20`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_17`。

#### 步骤 21：画 `lane_21`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00030152, 0.00202597)
   (-0.00029843, 0.00208825)
   (-0.00028929, 0.00214069)
   (-0.00027390, 0.00218380)
   (-0.00025207, 0.00221808)
   (-0.00022357, 0.00224405)
   (-0.00018822, 0.00226223)
   (-0.00014292, 0.00227358)
   (-0.00009098, 0.00227732)
   ```

5. 按 **Enter** 提交（生成 `lane_21`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_17`。

#### 步骤 22：画 `lane_22`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00009117, 0.00230953)
   (-0.00015210, 0.00230513)
   (-0.00020368, 0.00229228)
   (-0.00024421, 0.00227171)
   (-0.00027686, 0.00224243)
   (-0.00030188, 0.00220387)
   (-0.00031952, 0.00215549)
   (-0.00033002, 0.00209673)
   (-0.00033363, 0.00202603)
   ```

5. 按 **Enter** 提交（生成 `lane_22`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_18`。

#### 步骤 23：画 `lane_23`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00009117, 0.00230953)
   (-0.00016093, 0.00230494)
   (-0.00021699, 0.00229261)
   (-0.00026348, 0.00227207)
   (-0.00030077, 0.00224289)
   (-0.00032927, 0.00220463)
   (-0.00034933, 0.00215688)
   (-0.00036177, 0.00209587)
   (-0.00036573, 0.00202610)
   ```

5. 按 **Enter** 提交（生成 `lane_23`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_19`。

#### 步骤 24：画 `lane_24`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00030152, 0.00202597)
   (-0.00029852, 0.00207961)
   (-0.00028954, 0.00212506)
   (-0.00027431, 0.00216265)
   (-0.00025251, 0.00219275)
   (-0.00022387, 0.00221569)
   (-0.00018808, 0.00223183)
   (-0.00014486, 0.00224151)
   (-0.00009098, 0.00224511)
   ```

5. 按 **Enter** 提交（生成 `lane_24`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_20`。

#### 步骤 25：画 `lane_25`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00026942, 0.00202590)
   (-0.00026672, 0.00208925)
   (-0.00025883, 0.00214215)
   (-0.00024567, 0.00218527)
   (-0.00022714, 0.00221926)
   (-0.00020314, 0.00224479)
   (-0.00017358, 0.00226252)
   (-0.00013580, 0.00227358)
   (-0.00009098, 0.00227732)
   ```

5. 按 **Enter** 提交（生成 `lane_25`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_21`。

#### 步骤 26：画 `lane_26`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00202239, 0.00023802)
   (0.00202142, 0.00205620)
   ```

5. 按 **Enter** 提交（生成 `lane_26`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_22`。

### Road 分组

#### 步骤 27：创建 `road_1` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_1`。
2. 展开 `Road` → `road_1`（及 section 1），把 `lane_1` 拖到该 section 行上。

#### 步骤 28：创建 `road_2` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_2`。
2. 展开 `Road` → `road_2`（及 section 1），把 `lane_2` 拖到该 section 行上。

#### 步骤 29：创建 `road_3` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_3`。
2. 展开 `Road` → `road_3`（及 section 1），把 `lane_3`、`lane_6` 拖到该 section 行上。

#### 步骤 30：创建 `road_4` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_4`。
2. 展开 `Road` → `road_4`（及 section 1），把 `lane_5`、`lane_4` 拖到该 section 行上。

#### 步骤 31：创建 `road_5` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_5`。
2. 展开 `Road` → `road_5`（及 section 1），把 `lane_8`、`lane_7` 拖到该 section 行上。

#### 步骤 32：创建 `road_6` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_6`。
2. 展开 `Road` → `road_6`（及 section 1），把 `lane_9` 拖到该 section 行上。

#### 步骤 33：创建 `road_7` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_7`。
2. 展开 `Road` → `road_7`（及 section 1），把 `lane_10` 拖到该 section 行上。

#### 步骤 34：创建 `road_8` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_8`。
2. 展开 `Road` → `road_8`（及 section 1），把 `lane_11` 拖到该 section 行上。

#### 步骤 35：创建 `road_9` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_9`。
2. 展开 `Road` → `road_9`（及 section 1），把 `lane_12` 拖到该 section 行上。

#### 步骤 36：创建 `road_10` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_10`。
2. 展开 `Road` → `road_10`（及 section 1），把 `lane_13` 拖到该 section 行上。

#### 步骤 37：创建 `road_11` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_11`。
2. 展开 `Road` → `road_11`（及 section 1），把 `lane_14` 拖到该 section 行上。

#### 步骤 38：创建 `road_12` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_12`。
2. 展开 `Road` → `road_12`（及 section 1），把 `lane_15` 拖到该 section 行上。

#### 步骤 39：创建 `road_13` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_13`。
2. 展开 `Road` → `road_13`（及 section 1），把 `lane_16` 拖到该 section 行上。

#### 步骤 40：创建 `road_14` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_14`。
2. 展开 `Road` → `road_14`（及 section 1），把 `lane_17` 拖到该 section 行上。

#### 步骤 41：创建 `road_15` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_15`。
2. 展开 `Road` → `road_15`（及 section 1），把 `lane_18` 拖到该 section 行上。

#### 步骤 42：创建 `road_16` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_16`。
2. 展开 `Road` → `road_16`（及 section 1），把 `lane_19` 拖到该 section 行上。

#### 步骤 43：创建 `road_17` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_17`。
2. 展开 `Road` → `road_17`（及 section 1），把 `lane_20`、`lane_21` 拖到该 section 行上。

#### 步骤 44：创建 `road_18` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_18`。
2. 展开 `Road` → `road_18`（及 section 1），把 `lane_22` 拖到该 section 行上。

#### 步骤 45：创建 `road_19` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_19`。
2. 展开 `Road` → `road_19`（及 section 1），把 `lane_23` 拖到该 section 行上。

#### 步骤 46：创建 `road_20` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_20`。
2. 展开 `Road` → `road_20`（及 section 1），把 `lane_24` 拖到该 section 行上。

#### 步骤 47：创建 `road_21` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_21`。
2. 展开 `Road` → `road_21`（及 section 1），把 `lane_25` 拖到该 section 行上。

#### 步骤 48：创建 `road_22` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_22`。
2. 展开 `Road` → `road_22`（及 section 1），把 `lane_26` 拖到该 section 行上。

### 导出与回读

#### 步骤 49：导出 `Straight_Road_V1.0`

1. 菜单 `File → Export base_map txt`。
2. 在 **Choose Coordinate System** 点击 **Custom PROJ**，粘贴：

   ```text
   +proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs
   ```

3. 点击 **Use this projection**，得到下载的 `apollo-map-*.txt`。
4. 菜单 `File → Import Apollo Map` 重新导入该文件。
5. 预期状态栏：`lane=26 road=22`。

---

## 地图：`ParkingLot_V1.0`

- 源文件：`assets/map_data/ParkingLot_V1.0/base_map.bin`
- 投影：`+proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs`
- 实体：lane 41 / road 41 / 多边形 56 / 线状 0
- 抽稀：lane 点 1479 → 145（容差 0.25 m）
- 配方：`tests/e2e/fixtures/draw-recipes/maps/ParkingLot_V1.0.json`

### 准备

1. 打开空白工作区（`Drawing` 模式、`Entities: 0`）。
2. 把视野缩放到配方包围盒：西/南 (-0.00027630, -0.00023690)，东/北 (0.00027899, 0.00059210)（自动化测试用 `map.fitBounds`）。

### 车道（lane）

#### 步骤 1：画 `lane_1`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00014529, 0.00002849)
   (-0.00017034, 0.00002817)
   ```

5. 按 **Enter** 提交（生成 `lane_1`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_1`。

#### 步骤 2：画 `lane_2`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00017037, -0.00000765)
   (0.00014533, -0.00000734)
   ```

5. 按 **Enter** 提交（生成 `lane_2`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_2`。

#### 步骤 3：画 `lane_3`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00015217, -0.00016077)
   (-0.00017158, -0.00016166)
   ```

5. 按 **Enter** 提交（生成 `lane_3`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_3`。

#### 步骤 4：画 `lane_4`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00017161, -0.00019670)
   (0.00015227, -0.00019581)
   ```

5. 按 **Enter** 提交（生成 `lane_4`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_4`。

#### 步骤 5：画 `lane_5`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00017386, 0.00017979)
   (0.00014459, 0.00018137)
   ```

5. 按 **Enter** 提交（生成 `lane_5`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_5`。

#### 步骤 6：画 `lane_6`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00014443, 0.00021545)
   (-0.00017402, 0.00021388)
   ```

5. 按 **Enter** 提交（生成 `lane_6`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_6`。

#### 步骤 7：画 `lane_7`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00024324, -0.00005827)
   (0.00024345, -0.00011586)
   ```

5. 按 **Enter** 提交（生成 `lane_7`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_7`。

#### 步骤 8：画 `lane_8`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00024490, 0.00012502)
   (0.00024507, 0.00007765)
   ```

5. 按 **Enter** 提交（生成 `lane_8`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_8`。

#### 步骤 9：画 `lane_9`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00027735, -0.00011494)
   (0.00027715, -0.00005827)
   ```

5. 按 **Enter** 提交（生成 `lane_9`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_9`。

#### 步骤 10：画 `lane_10`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00027899, 0.00007752)
   (0.00027882, 0.00012514)
   ```

5. 按 **Enter** 提交（生成 `lane_10`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_10`。

#### 步骤 11：画 `lane_11`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 6 个锚点：

   ```text
   (0.00014533, -0.00000734)
   (0.00020641, -0.00000256)
   (0.00024896, 0.00001290)
   (0.00026200, 0.00002390)
   (0.00027196, 0.00003914)
   (0.00027899, 0.00007752)
   ```

5. 按 **Enter** 提交（生成 `lane_11`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_11`。

#### 步骤 12：画 `lane_12`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 5 个锚点：

   ```text
   (0.00024507, 0.00007765)
   (0.00023933, 0.00005421)
   (0.00022274, 0.00004001)
   (0.00019218, 0.00003139)
   (0.00014529, 0.00002849)
   ```

5. 按 **Enter** 提交（生成 `lane_12`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_12`。

#### 步骤 13：画 `lane_13`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 6 个锚点：

   ```text
   (0.00027882, 0.00012514)
   (0.00027118, 0.00016687)
   (0.00026107, 0.00018285)
   (0.00024808, 0.00019436)
   (0.00020642, 0.00021049)
   (0.00014443, 0.00021545)
   ```

5. 按 **Enter** 提交（生成 `lane_13`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_13`。

#### 步骤 14：画 `lane_14`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 5 个锚点：

   ```text
   (0.00014459, 0.00018137)
   (0.00019028, 0.00017845)
   (0.00022248, 0.00016815)
   (0.00023967, 0.00015050)
   (0.00024490, 0.00012502)
   ```

5. 按 **Enter** 提交（生成 `lane_14`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_14`。

#### 步骤 15：画 `lane_15`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00024507, 0.00007765)
   (0.00024324, -0.00005827)
   ```

5. 按 **Enter** 提交（生成 `lane_15`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_15`。

#### 步骤 16：画 `lane_16`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00027715, -0.00005827)
   (0.00027899, 0.00007752)
   ```

5. 按 **Enter** 提交（生成 `lane_16`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_16`。

#### 步骤 17：画 `lane_17`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 6 个锚点：

   ```text
   (0.00027715, -0.00005827)
   (0.00026944, -0.00001773)
   (0.00025919, -0.00000228)
   (0.00024594, 0.00000879)
   (0.00020636, 0.00002351)
   (0.00014529, 0.00002849)
   ```

5. 按 **Enter** 提交（生成 `lane_17`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_17`。

#### 步骤 18：画 `lane_18`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 5 个锚点：

   ```text
   (0.00014533, -0.00000734)
   (0.00019158, -0.00001032)
   (0.00022140, -0.00001933)
   (0.00023764, -0.00003427)
   (0.00024324, -0.00005827)
   ```

5. 按 **Enter** 提交（生成 `lane_18`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_18`。

#### 步骤 19：画 `lane_19`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 6 个锚点：

   ```text
   (0.00015227, -0.00019581)
   (0.00020877, -0.00019130)
   (0.00024856, -0.00017687)
   (0.00026151, -0.00016589)
   (0.00027035, -0.00015238)
   (0.00027735, -0.00011494)
   ```

5. 按 **Enter** 提交（生成 `lane_19`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_19`。

#### 步骤 20：画 `lane_20`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 5 个锚点：

   ```text
   (0.00024345, -0.00011586)
   (0.00023904, -0.00013578)
   (0.00022333, -0.00015001)
   (0.00019603, -0.00015791)
   (0.00015217, -0.00016077)
   ```

5. 按 **Enter** 提交（生成 `lane_20`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_20`。

#### 步骤 21：画 `lane_21`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00024296, 0.00006657)
   (-0.00024307, 0.00012862)
   ```

5. 按 **Enter** 提交（生成 `lane_21`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_21`。

#### 步骤 22：画 `lane_22`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00027630, 0.00012842)
   (-0.00027630, 0.00006657)
   ```

5. 按 **Enter** 提交（生成 `lane_22`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_22`。

#### 步骤 23：画 `lane_23`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00024239, -0.00005706)
   (-0.00024296, 0.00006657)
   ```

5. 按 **Enter** 提交（生成 `lane_23`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_23`。

#### 步骤 24：画 `lane_24`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00027630, 0.00006657)
   (-0.00027630, -0.00005753)
   ```

5. 按 **Enter** 提交（生成 `lane_24`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_24`。

#### 步骤 25：画 `lane_25`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00024263, -0.00011113)
   (-0.00024239, -0.00005706)
   ```

5. 按 **Enter** 提交（生成 `lane_25`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_25`。

#### 步骤 26：画 `lane_26`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00027630, -0.00005753)
   (-0.00027630, -0.00011122)
   ```

5. 按 **Enter** 提交（生成 `lane_26`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_26`。

#### 步骤 27：画 `lane_27`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 6 个锚点：

   ```text
   (-0.00027630, -0.00011122)
   (-0.00027048, -0.00015005)
   (-0.00026219, -0.00016581)
   (-0.00025169, -0.00017687)
   (-0.00022079, -0.00019156)
   (-0.00017161, -0.00019670)
   ```

5. 按 **Enter** 提交（生成 `lane_27`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_27`。

#### 步骤 28：画 `lane_28`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 5 个锚点：

   ```text
   (-0.00017158, -0.00016166)
   (-0.00020393, -0.00015882)
   (-0.00022558, -0.00015001)
   (-0.00023798, -0.00013505)
   (-0.00024263, -0.00011113)
   ```

5. 按 **Enter** 提交（生成 `lane_28`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_28`。

#### 步骤 29：画 `lane_29`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 5 个锚点：

   ```text
   (-0.00017402, 0.00021388)
   (-0.00022271, 0.00020830)
   (-0.00025301, 0.00019314)
   (-0.00027033, 0.00016780)
   (-0.00027630, 0.00012842)
   ```

5. 按 **Enter** 提交（生成 `lane_29`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_29`。

#### 步骤 30：画 `lane_30`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 5 个锚点：

   ```text
   (-0.00024307, 0.00012862)
   (-0.00023892, 0.00015276)
   (-0.00022665, 0.00016795)
   (-0.00020485, 0.00017690)
   (-0.00017386, 0.00017979)
   ```

5. 按 **Enter** 提交（生成 `lane_30`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_30`。

#### 步骤 31：画 `lane_31`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 5 个锚点：

   ```text
   (-0.00027630, 0.00006657)
   (-0.00027023, 0.00003214)
   (-0.00025194, 0.00000976)
   (-0.00021911, -0.00000343)
   (-0.00017037, -0.00000765)
   ```

5. 按 **Enter** 提交（生成 `lane_31`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_31`。

#### 步骤 32：画 `lane_32`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 5 个锚点：

   ```text
   (-0.00017034, 0.00002817)
   (-0.00020310, 0.00003021)
   (-0.00022670, 0.00003730)
   (-0.00023917, 0.00004940)
   (-0.00024296, 0.00006657)
   ```

5. 按 **Enter** 提交（生成 `lane_32`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_32`。

#### 步骤 33：画 `lane_33`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 5 个锚点：

   ```text
   (-0.00017034, 0.00002817)
   (-0.00021987, 0.00002296)
   (-0.00025102, 0.00000848)
   (-0.00027010, -0.00001786)
   (-0.00027630, -0.00005753)
   ```

5. 按 **Enter** 提交（生成 `lane_33`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_33`。

#### 步骤 34：画 `lane_34`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 5 个锚点：

   ```text
   (-0.00024239, -0.00005706)
   (-0.00023831, -0.00003419)
   (-0.00022617, -0.00001956)
   (-0.00020448, -0.00001074)
   (-0.00017037, -0.00000765)
   ```

5. 按 **Enter** 提交（生成 `lane_34`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_34`。

#### 步骤 35：画 `lane_35`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00027424, 0.00048279)
   (-0.00027510, 0.00025480)
   ```

5. 按 **Enter** 提交（生成 `lane_35`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_35`。

#### 步骤 36：画 `lane_36`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00027510, 0.00025480)
   (-0.00027630, 0.00012842)
   ```

5. 按 **Enter** 提交（生成 `lane_36`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_36`。

#### 步骤 37：画 `lane_37`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00027265, 0.00020183)
   (0.00027318, 0.00050490)
   ```

5. 按 **Enter** 提交（生成 `lane_37`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_37`。

#### 步骤 38：画 `lane_38`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00027899, 0.00007752)
   (0.00027265, 0.00020183)
   ```

5. 按 **Enter** 提交（生成 `lane_38`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_38`。

#### 步骤 39：画 `lane_39`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00013791, 0.00059210)
   (-0.00012236, 0.00059060)
   ```

5. 按 **Enter** 提交（生成 `lane_39`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_39`。

#### 步骤 40：画 `lane_40`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 6 个锚点：

   ```text
   (0.00027318, 0.00050490)
   (0.00026564, 0.00054529)
   (0.00025543, 0.00056079)
   (0.00024222, 0.00057195)
   (0.00019959, 0.00058752)
   (0.00013791, 0.00059210)
   ```

5. 按 **Enter** 提交（生成 `lane_40`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_40`。

#### 步骤 41：画 `lane_41`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 8 个锚点：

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

5. 按 **Enter** 提交（生成 `lane_41`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_41`。

### 多边形元素

#### 步骤 42：画 `parkingSpace_1`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00014604, -0.00007931)
   (-0.00012362, -0.00007946)
   (-0.00012327, -0.00002516)
   (-0.00014572, -0.00002501)
   ```

4. 按 **Enter** 提交。

#### 步骤 43：画 `parkingSpace_2`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00012359, -0.00007946)
   (-0.00010116, -0.00007961)
   (-0.00010081, -0.00002531)
   (-0.00012327, -0.00002516)
   ```

4. 按 **Enter** 提交。

#### 步骤 44：画 `parkingSpace_3`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00010113, -0.00007961)
   (-0.00007871, -0.00007976)
   (-0.00007835, -0.00002546)
   (-0.00010081, -0.00002531)
   ```

4. 按 **Enter** 提交。

#### 步骤 45：画 `parkingSpace_4`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00007867, -0.00007976)
   (-0.00005625, -0.00007990)
   (-0.00005589, -0.00002561)
   (-0.00007835, -0.00002546)
   ```

4. 按 **Enter** 提交。

#### 步骤 46：画 `parkingSpace_5`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00005618, -0.00007969)
   (-0.00003375, -0.00007984)
   (-0.00003340, -0.00002554)
   (-0.00005586, -0.00002539)
   ```

4. 按 **Enter** 提交。

#### 步骤 47：画 `parkingSpace_6`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00009228, 0.00004471)
   (0.00011471, 0.00004456)
   (0.00011506, 0.00009886)
   (0.00009260, 0.00009901)
   ```

4. 按 **Enter** 提交。

#### 步骤 48：画 `parkingSpace_7`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00006956, 0.00004433)
   (0.00009199, 0.00004418)
   (0.00009234, 0.00009848)
   (0.00006988, 0.00009863)
   ```

4. 按 **Enter** 提交。

#### 步骤 49：画 `parkingSpace_8`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00004737, 0.00004474)
   (0.00006979, 0.00004459)
   (0.00007015, 0.00009889)
   (0.00004769, 0.00009904)
   ```

4. 按 **Enter** 提交。

#### 步骤 50：画 `parkingSpace_9`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00002438, 0.00004462)
   (0.00004681, 0.00004447)
   (0.00004716, 0.00009877)
   (0.00002470, 0.00009892)
   ```

4. 按 **Enter** 提交。

#### 步骤 51：画 `parkingSpace_10`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00000193, 0.00004477)
   (0.00002435, 0.00004462)
   (0.00002470, 0.00009892)
   (0.00000225, 0.00009907)
   ```

4. 按 **Enter** 提交。

#### 步骤 52：画 `parkingSpace_11`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00002427, -0.00002491)
   (0.00000184, -0.00002485)
   (0.00000169, -0.00007917)
   (0.00002415, -0.00007923)
   ```

4. 按 **Enter** 提交。

#### 步骤 53：画 `parkingSpace_12`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00004672, -0.00002498)
   (0.00002429, -0.00002491)
   (0.00002414, -0.00007923)
   (0.00004661, -0.00007929)
   ```

4. 按 **Enter** 提交。

#### 步骤 54：画 `parkingSpace_13`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00006918, -0.00002504)
   (0.00004675, -0.00002498)
   (0.00004660, -0.00007929)
   (0.00006907, -0.00007936)
   ```

4. 按 **Enter** 提交。

#### 步骤 55：画 `parkingSpace_14`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00009164, -0.00002510)
   (0.00006921, -0.00002504)
   (0.00006906, -0.00007936)
   (0.00009152, -0.00007942)
   ```

4. 按 **Enter** 提交。

#### 步骤 56：画 `parkingSpace_15`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00011410, -0.00002516)
   (0.00009167, -0.00002510)
   (0.00009152, -0.00007942)
   (0.00011398, -0.00007948)
   ```

4. 按 **Enter** 提交。

#### 步骤 57：画 `parkingSpace_16`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00012472, 0.00009962)
   (-0.00014715, 0.00009968)
   (-0.00014730, 0.00004536)
   (-0.00012484, 0.00004530)
   ```

4. 按 **Enter** 提交。

#### 步骤 58：画 `parkingSpace_17`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00010227, 0.00009955)
   (-0.00012469, 0.00009962)
   (-0.00012485, 0.00004530)
   (-0.00010238, 0.00004524)
   ```

4. 按 **Enter** 提交。

#### 步骤 59：画 `parkingSpace_18`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00007981, 0.00009949)
   (-0.00010224, 0.00009955)
   (-0.00010239, 0.00004524)
   (-0.00007992, 0.00004518)
   ```

4. 按 **Enter** 提交。

#### 步骤 60：画 `parkingSpace_19`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00005735, 0.00009943)
   (-0.00007978, 0.00009949)
   (-0.00007993, 0.00004518)
   (-0.00005747, 0.00004511)
   ```

4. 按 **Enter** 提交。

#### 步骤 61：画 `parkingSpace_20`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00003489, 0.00009937)
   (-0.00005732, 0.00009943)
   (-0.00005747, 0.00004511)
   (-0.00003501, 0.00004505)
   ```

4. 按 **Enter** 提交。

#### 步骤 62：画 `parkingSpace_21`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00014614, -0.00014484)
   (-0.00012371, -0.00014498)
   (-0.00012336, -0.00009068)
   (-0.00014582, -0.00009054)
   ```

4. 按 **Enter** 提交。

#### 步骤 63：画 `parkingSpace_22`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00012368, -0.00014498)
   (-0.00010126, -0.00014513)
   (-0.00010090, -0.00009083)
   (-0.00012336, -0.00009068)
   ```

4. 按 **Enter** 提交。

#### 步骤 64：画 `parkingSpace_23`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00010122, -0.00014513)
   (-0.00007880, -0.00014528)
   (-0.00007844, -0.00009098)
   (-0.00010090, -0.00009083)
   ```

4. 按 **Enter** 提交。

#### 步骤 65：画 `parkingSpace_24`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00007876, -0.00014528)
   (-0.00005634, -0.00014543)
   (-0.00005599, -0.00009113)
   (-0.00007844, -0.00009098)
   ```

4. 按 **Enter** 提交。

#### 步骤 66：画 `parkingSpace_25`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00005631, -0.00014543)
   (-0.00003388, -0.00014557)
   (-0.00003353, -0.00009128)
   (-0.00005599, -0.00009113)
   ```

4. 按 **Enter** 提交。

#### 步骤 67：画 `parkingSpace_26`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00002411, -0.00009116)
   (0.00000169, -0.00009110)
   (0.00000153, -0.00014541)
   (0.00002400, -0.00014548)
   ```

4. 按 **Enter** 提交。

#### 步骤 68：画 `parkingSpace_27`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00004657, -0.00009122)
   (0.00002414, -0.00009116)
   (0.00002399, -0.00014548)
   (0.00004646, -0.00014554)
   ```

4. 按 **Enter** 提交。

#### 步骤 69：画 `parkingSpace_28`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00006903, -0.00009128)
   (0.00004660, -0.00009122)
   (0.00004645, -0.00014554)
   (0.00006891, -0.00014560)
   ```

4. 按 **Enter** 提交。

#### 步骤 70：画 `parkingSpace_29`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00009149, -0.00009135)
   (0.00006906, -0.00009128)
   (0.00006891, -0.00014560)
   (0.00009137, -0.00014566)
   ```

4. 按 **Enter** 提交。

#### 步骤 71：画 `parkingSpace_30`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00011395, -0.00009141)
   (0.00009152, -0.00009135)
   (0.00009136, -0.00014566)
   (0.00011383, -0.00014573)
   ```

4. 按 **Enter** 提交。

#### 步骤 72：画 `parkingSpace_31`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00012455, 0.00016366)
   (-0.00014698, 0.00016373)
   (-0.00014714, 0.00010941)
   (-0.00012467, 0.00010935)
   ```

4. 按 **Enter** 提交。

#### 步骤 73：画 `parkingSpace_32`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00010210, 0.00016360)
   (-0.00012453, 0.00016366)
   (-0.00012468, 0.00010935)
   (-0.00010221, 0.00010928)
   ```

4. 按 **Enter** 提交。

#### 步骤 74：画 `parkingSpace_33`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00007964, 0.00016354)
   (-0.00010207, 0.00016360)
   (-0.00010222, 0.00010928)
   (-0.00007975, 0.00010922)
   ```

4. 按 **Enter** 提交。

#### 步骤 75：画 `parkingSpace_34`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00005718, 0.00016348)
   (-0.00007961, 0.00016354)
   (-0.00007976, 0.00010922)
   (-0.00005730, 0.00010916)
   ```

4. 按 **Enter** 提交。

#### 步骤 76：画 `parkingSpace_35`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00003472, 0.00016341)
   (-0.00005715, 0.00016348)
   (-0.00005730, 0.00010916)
   (-0.00003484, 0.00010910)
   ```

4. 按 **Enter** 提交。

#### 步骤 77：画 `parkingSpace_36`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00000197, 0.00011039)
   (0.00002439, 0.00011025)
   (0.00002474, 0.00016454)
   (0.00000229, 0.00016469)
   ```

4. 按 **Enter** 提交。

#### 步骤 78：画 `parkingSpace_37`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00002443, 0.00011024)
   (0.00004685, 0.00011010)
   (0.00004720, 0.00016440)
   (0.00002474, 0.00016454)
   ```

4. 按 **Enter** 提交。

#### 步骤 79：画 `parkingSpace_38`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00004688, 0.00011010)
   (0.00006931, 0.00010995)
   (0.00006966, 0.00016425)
   (0.00004720, 0.00016440)
   ```

4. 按 **Enter** 提交。

#### 步骤 80：画 `parkingSpace_39`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00006934, 0.00010995)
   (0.00009176, 0.00010980)
   (0.00009212, 0.00016410)
   (0.00006966, 0.00016425)
   ```

4. 按 **Enter** 提交。

#### 步骤 81：画 `parkingSpace_40`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00009180, 0.00010980)
   (0.00011422, 0.00010965)
   (0.00011457, 0.00016395)
   (0.00009212, 0.00016410)
   ```

4. 按 **Enter** 提交。

#### 步骤 82：画 `parkingSpace_41`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00011670, 0.00023012)
   (-0.00011675, 0.00025271)
   (-0.00017072, 0.00025258)
   (-0.00017067, 0.00022996)
   ```

4. 按 **Enter** 提交。

#### 步骤 83：画 `parkingSpace_42`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00006280, 0.00023025)
   (-0.00006286, 0.00025283)
   (-0.00011682, 0.00025271)
   (-0.00011677, 0.00023009)
   ```

4. 按 **Enter** 提交。

#### 步骤 84：画 `parkingSpace_43`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00000890, 0.00023037)
   (-0.00000896, 0.00025296)
   (-0.00006293, 0.00025283)
   (-0.00006287, 0.00023021)
   ```

4. 按 **Enter** 提交。

#### 步骤 85：画 `parkingSpace_44`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00004499, 0.00023050)
   (0.00004494, 0.00025308)
   (-0.00000903, 0.00025296)
   (-0.00000897, 0.00023034)
   ```

4. 按 **Enter** 提交。

#### 步骤 86：画 `parkingSpace_45`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00009889, 0.00023062)
   (0.00009884, 0.00025321)
   (0.00004487, 0.00025308)
   (0.00004492, 0.00023046)
   ```

4. 按 **Enter** 提交。

#### 步骤 87：画 `parkingSpace_46`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00015279, 0.00023075)
   (0.00015274, 0.00025333)
   (0.00009877, 0.00025321)
   (0.00009882, 0.00023059)
   ```

4. 按 **Enter** 提交。

#### 步骤 88：画 `parkingSpace_47`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00016797, -0.00021358)
   (-0.00016802, -0.00023618)
   (-0.00011404, -0.00023630)
   (-0.00011399, -0.00021367)
   ```

4. 按 **Enter** 提交。

#### 步骤 89：画 `parkingSpace_48`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00011407, -0.00021370)
   (-0.00011412, -0.00023630)
   (-0.00006014, -0.00023642)
   (-0.00006009, -0.00021379)
   ```

4. 按 **Enter** 提交。

#### 步骤 90：画 `parkingSpace_49`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00006017, -0.00021382)
   (-0.00006022, -0.00023642)
   (-0.00000624, -0.00023654)
   (-0.00000619, -0.00021391)
   ```

4. 按 **Enter** 提交。

#### 步骤 91：画 `parkingSpace_50`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (-0.00000628, -0.00021394)
   (-0.00000633, -0.00023654)
   (0.00004766, -0.00023666)
   (0.00004771, -0.00021403)
   ```

4. 按 **Enter** 提交。

#### 步骤 92：画 `parkingSpace_51`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00004762, -0.00021407)
   (0.00004757, -0.00023666)
   (0.00010156, -0.00023678)
   (0.00010161, -0.00021415)
   ```

4. 按 **Enter** 提交。

#### 步骤 93：画 `parkingSpace_52`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00010152, -0.00021419)
   (0.00010147, -0.00023678)
   (0.00015546, -0.00023690)
   (0.00015551, -0.00021427)
   ```

4. 按 **Enter** 提交。

#### 步骤 94：画 `parkingSpace_53`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00013655, -0.00002523)
   (0.00011413, -0.00002516)
   (0.00011397, -0.00007948)
   (0.00013644, -0.00007954)
   ```

4. 按 **Enter** 提交。

#### 步骤 95：画 `parkingSpace_54`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00013640, -0.00009147)
   (0.00011397, -0.00009141)
   (0.00011382, -0.00014573)
   (0.00013629, -0.00014579)
   ```

4. 按 **Enter** 提交。

#### 步骤 96：画 `parkingSpace_55`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00011425, 0.00010965)
   (0.00013668, 0.00010951)
   (0.00013703, 0.00016380)
   (0.00011457, 0.00016395)
   ```

4. 按 **Enter** 提交。

#### 步骤 97：画 `parkingSpace_56`

1. 点击 **Parking Space** 元素按钮（`element-parkingSpace`）。
2. 点击 **Draw Polygon**（`draw-tool-parkingSpace-drawPolygon`）。
3. 依次单击 4 个顶点（配方已去掉闭合重复点；`parkingSpace` 保持开放 4 点环）：

   ```text
   (0.00011474, 0.00004456)
   (0.00013716, 0.00004441)
   (0.00013752, 0.00009871)
   (0.00011506, 0.00009886)
   ```

4. 按 **Enter** 提交。

### Road 分组

#### 步骤 98：创建 `road_1` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_1`。
2. 展开 `Road` → `road_1`（及 section 1），把 `lane_1` 拖到该 section 行上。

#### 步骤 99：创建 `road_2` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_2`。
2. 展开 `Road` → `road_2`（及 section 1），把 `lane_2` 拖到该 section 行上。

#### 步骤 100：创建 `road_3` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_3`。
2. 展开 `Road` → `road_3`（及 section 1），把 `lane_3` 拖到该 section 行上。

#### 步骤 101：创建 `road_4` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_4`。
2. 展开 `Road` → `road_4`（及 section 1），把 `lane_4` 拖到该 section 行上。

#### 步骤 102：创建 `road_5` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_5`。
2. 展开 `Road` → `road_5`（及 section 1），把 `lane_5` 拖到该 section 行上。

#### 步骤 103：创建 `road_6` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_6`。
2. 展开 `Road` → `road_6`（及 section 1），把 `lane_6` 拖到该 section 行上。

#### 步骤 104：创建 `road_7` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_7`。
2. 展开 `Road` → `road_7`（及 section 1），把 `lane_7` 拖到该 section 行上。

#### 步骤 105：创建 `road_8` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_8`。
2. 展开 `Road` → `road_8`（及 section 1），把 `lane_8` 拖到该 section 行上。

#### 步骤 106：创建 `road_9` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_9`。
2. 展开 `Road` → `road_9`（及 section 1），把 `lane_9` 拖到该 section 行上。

#### 步骤 107：创建 `road_10` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_10`。
2. 展开 `Road` → `road_10`（及 section 1），把 `lane_10` 拖到该 section 行上。

#### 步骤 108：创建 `road_11` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_11`。
2. 展开 `Road` → `road_11`（及 section 1），把 `lane_11` 拖到该 section 行上。

#### 步骤 109：创建 `road_12` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_12`。
2. 展开 `Road` → `road_12`（及 section 1），把 `lane_12` 拖到该 section 行上。

#### 步骤 110：创建 `road_13` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_13`。
2. 展开 `Road` → `road_13`（及 section 1），把 `lane_13` 拖到该 section 行上。

#### 步骤 111：创建 `road_14` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_14`。
2. 展开 `Road` → `road_14`（及 section 1），把 `lane_14` 拖到该 section 行上。

#### 步骤 112：创建 `road_15` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_15`。
2. 展开 `Road` → `road_15`（及 section 1），把 `lane_15` 拖到该 section 行上。

#### 步骤 113：创建 `road_16` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_16`。
2. 展开 `Road` → `road_16`（及 section 1），把 `lane_16` 拖到该 section 行上。

#### 步骤 114：创建 `road_17` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_17`。
2. 展开 `Road` → `road_17`（及 section 1），把 `lane_17` 拖到该 section 行上。

#### 步骤 115：创建 `road_18` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_18`。
2. 展开 `Road` → `road_18`（及 section 1），把 `lane_18` 拖到该 section 行上。

#### 步骤 116：创建 `road_19` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_19`。
2. 展开 `Road` → `road_19`（及 section 1），把 `lane_19` 拖到该 section 行上。

#### 步骤 117：创建 `road_20` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_20`。
2. 展开 `Road` → `road_20`（及 section 1），把 `lane_20` 拖到该 section 行上。

#### 步骤 118：创建 `road_21` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_21`。
2. 展开 `Road` → `road_21`（及 section 1），把 `lane_21` 拖到该 section 行上。

#### 步骤 119：创建 `road_22` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_22`。
2. 展开 `Road` → `road_22`（及 section 1），把 `lane_22` 拖到该 section 行上。

#### 步骤 120：创建 `road_23` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_23`。
2. 展开 `Road` → `road_23`（及 section 1），把 `lane_23` 拖到该 section 行上。

#### 步骤 121：创建 `road_24` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_24`。
2. 展开 `Road` → `road_24`（及 section 1），把 `lane_24` 拖到该 section 行上。

#### 步骤 122：创建 `road_25` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_25`。
2. 展开 `Road` → `road_25`（及 section 1），把 `lane_25` 拖到该 section 行上。

#### 步骤 123：创建 `road_26` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_26`。
2. 展开 `Road` → `road_26`（及 section 1），把 `lane_26` 拖到该 section 行上。

#### 步骤 124：创建 `road_27` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_27`。
2. 展开 `Road` → `road_27`（及 section 1），把 `lane_27` 拖到该 section 行上。

#### 步骤 125：创建 `road_28` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_28`。
2. 展开 `Road` → `road_28`（及 section 1），把 `lane_28` 拖到该 section 行上。

#### 步骤 126：创建 `road_29` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_29`。
2. 展开 `Road` → `road_29`（及 section 1），把 `lane_29` 拖到该 section 行上。

#### 步骤 127：创建 `road_30` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_30`。
2. 展开 `Road` → `road_30`（及 section 1），把 `lane_30` 拖到该 section 行上。

#### 步骤 128：创建 `road_31` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_31`。
2. 展开 `Road` → `road_31`（及 section 1），把 `lane_31` 拖到该 section 行上。

#### 步骤 129：创建 `road_32` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_32`。
2. 展开 `Road` → `road_32`（及 section 1），把 `lane_32` 拖到该 section 行上。

#### 步骤 130：创建 `road_33` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_33`。
2. 展开 `Road` → `road_33`（及 section 1），把 `lane_33` 拖到该 section 行上。

#### 步骤 131：创建 `road_34` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_34`。
2. 展开 `Road` → `road_34`（及 section 1），把 `lane_34` 拖到该 section 行上。

#### 步骤 132：创建 `road_35` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_35`。
2. 展开 `Road` → `road_35`（及 section 1），把 `lane_35` 拖到该 section 行上。

#### 步骤 133：创建 `road_36` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_36`。
2. 展开 `Road` → `road_36`（及 section 1），把 `lane_36` 拖到该 section 行上。

#### 步骤 134：创建 `road_37` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_37`。
2. 展开 `Road` → `road_37`（及 section 1），把 `lane_37` 拖到该 section 行上。

#### 步骤 135：创建 `road_38` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_38`。
2. 展开 `Road` → `road_38`（及 section 1），把 `lane_38` 拖到该 section 行上。

#### 步骤 136：创建 `road_39` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_39`。
2. 展开 `Road` → `road_39`（及 section 1），把 `lane_39` 拖到该 section 行上。

#### 步骤 137：创建 `road_40` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_40`。
2. 展开 `Road` → `road_40`（及 section 1），把 `lane_40` 拖到该 section 行上。

#### 步骤 138：创建 `road_41` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_41`。
2. 展开 `Road` → `road_41`（及 section 1），把 `lane_41` 拖到该 section 行上。

### 导出与回读

#### 步骤 139：导出 `ParkingLot_V1.0`

1. 菜单 `File → Export base_map txt`。
2. 在 **Choose Coordinate System** 点击 **Custom PROJ**，粘贴：

   ```text
   +proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs
   ```

3. 点击 **Use this projection**，得到下载的 `apollo-map-*.txt`。
4. 菜单 `File → Import Apollo Map` 重新导入该文件。
5. 预期状态栏：`lane=41 road=41`。

---

## 地图：`Curve_Road_V1.0`

- 源文件：`assets/map_data/Curve_Road_V1.0/base_map.bin`
- 投影：`+proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs`
- 实体：lane 81 / road 78 / 多边形 0 / 线状 0
- 抽稀：lane 点 10043 → 537（容差 0.25 m）
- 配方：`tests/e2e/fixtures/draw-recipes/maps/Curve_Road_V1.0.json`

### 准备

1. 打开空白工作区（`Drawing` 模式、`Entities: 0`）。
2. 把视野缩放到配方包围盒：西/南 (-0.00163911, -0.00070990)，东/北 (0.00184967, 0.00086690)（自动化测试用 `map.fitBounds`）。

### 车道（lane）

#### 步骤 1：画 `lane_1`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00011688, 0.00006668)
   (0.00033264, 0.00006579)
   ```

5. 按 **Enter** 提交（生成 `lane_1`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_1`。

#### 步骤 2：画 `lane_2`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00033270, 0.00009779)
   (-0.00011644, 0.00009867)
   ```

5. 按 **Enter** 提交（生成 `lane_2`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_2`。

#### 步骤 3：画 `lane_3`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00025772, -0.00051400)
   (-0.00025874, -0.00006127)
   ```

5. 按 **Enter** 提交（生成 `lane_3`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_3`。

#### 步骤 4：画 `lane_4`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00028925, -0.00006141)
   (-0.00028823, -0.00051407)
   ```

5. 按 **Enter** 提交（生成 `lane_4`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_4`。

#### 步骤 5：画 `lane_5`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 8 个锚点：

   ```text
   (-0.00025874, -0.00006127)
   (-0.00025683, -0.00002977)
   (-0.00025076, -0.00000296)
   (-0.00024029, 0.00001928)
   (-0.00022514, 0.00003708)
   (-0.00020506, 0.00005058)
   (-0.00018255, 0.00005917)
   (-0.00011688, 0.00006668)
   ```

5. 按 **Enter** 提交（生成 `lane_5`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_5`。

#### 步骤 6：画 `lane_6`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00011644, 0.00009867)
   (-0.00015963, 0.00009642)
   (-0.00019607, 0.00008938)
   (-0.00022604, 0.00007736)
   (-0.00024809, 0.00006182)
   (-0.00026650, 0.00003977)
   (-0.00027930, 0.00001222)
   (-0.00028679, -0.00002100)
   (-0.00028925, -0.00006141)
   ```

5. 按 **Enter** 提交（生成 `lane_6`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_6`。

#### 步骤 7：画 `lane_7`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00043786, -0.00007188)
   (0.00044156, -0.00052541)
   ```

5. 按 **Enter** 提交（生成 `lane_7`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_7`。

#### 步骤 8：画 `lane_8`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00047303, -0.00052515)
   (0.00046933, -0.00007202)
   ```

5. 按 **Enter** 提交（生成 `lane_8`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_8`。

#### 步骤 9：画 `lane_9`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 6 个锚点：

   ```text
   (0.00033264, 0.00006579)
   (0.00040297, 0.00006356)
   (0.00041754, 0.00005921)
   (0.00042613, 0.00005207)
   (0.00043508, 0.00002175)
   (0.00043786, -0.00007188)
   ```

5. 按 **Enter** 提交（生成 `lane_9`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_9`。

#### 步骤 10：画 `lane_10`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 7 个锚点：

   ```text
   (0.00046933, -0.00007202)
   (0.00046520, 0.00003666)
   (0.00046024, 0.00006357)
   (0.00045166, 0.00008106)
   (0.00043986, 0.00009043)
   (0.00042112, 0.00009563)
   (0.00033270, 0.00009779)
   ```

5. 按 **Enter** 提交（生成 `lane_10`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_10`。

#### 步骤 11：画 `lane_11`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00045802, -0.00062868)
   (-0.00091678, -0.00062909)
   ```

5. 按 **Enter** 提交（生成 `lane_11`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_11`。

#### 步骤 12：画 `lane_12`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00091675, -0.00066101)
   (-0.00045800, -0.00066060)
   ```

5. 按 **Enter** 提交（生成 `lane_12`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_12`。

#### 步骤 13：画 `lane_13`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 8 个锚点：

   ```text
   (-0.00045800, -0.00066060)
   (-0.00035347, -0.00065415)
   (-0.00031953, -0.00064583)
   (-0.00029443, -0.00063314)
   (-0.00027694, -0.00061538)
   (-0.00026583, -0.00059184)
   (-0.00025955, -0.00055898)
   (-0.00025772, -0.00051400)
   ```

5. 按 **Enter** 提交（生成 `lane_13`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_13`。

#### 步骤 14：画 `lane_14`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 8 个锚点：

   ```text
   (-0.00028823, -0.00051407)
   (-0.00029033, -0.00054425)
   (-0.00029691, -0.00056927)
   (-0.00030885, -0.00058944)
   (-0.00032506, -0.00060383)
   (-0.00034707, -0.00061471)
   (-0.00037551, -0.00062232)
   (-0.00045802, -0.00062868)
   ```

5. 按 **Enter** 提交（生成 `lane_14`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_14`。

#### 步骤 15：画 `lane_15`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00106974, -0.00067667)
   (0.00061163, -0.00067745)
   ```

5. 按 **Enter** 提交（生成 `lane_15`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_15`。

#### 步骤 16：画 `lane_16`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00061169, -0.00070990)
   (0.00106979, -0.00070913)
   ```

5. 按 **Enter** 提交（生成 `lane_16`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_16`。

#### 步骤 17：画 `lane_17`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 7 个锚点：

   ```text
   (0.00061163, -0.00067745)
   (0.00051969, -0.00067569)
   (0.00050103, -0.00067161)
   (0.00048824, -0.00066324)
   (0.00048018, -0.00064905)
   (0.00047573, -0.00062747)
   (0.00047303, -0.00052515)
   ```

5. 按 **Enter** 提交（生成 `lane_17`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_17`。

#### 步骤 18：画 `lane_18`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 7 个锚点：

   ```text
   (0.00044156, -0.00052541)
   (0.00044185, -0.00064982)
   (0.00044597, -0.00067467)
   (0.00045420, -0.00068997)
   (0.00046998, -0.00070044)
   (0.00049470, -0.00070596)
   (0.00061169, -0.00070990)
   ```

5. 按 **Enter** 提交（生成 `lane_18`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_18`。

#### 步骤 19：画 `lane_19`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00138351, -0.00066153)
   (-0.00133893, -0.00066153)
   ```

5. 按 **Enter** 提交（生成 `lane_19`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_19`。

#### 步骤 20：画 `lane_20`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00133893, -0.00063053)
   (-0.00138351, -0.00063053)
   ```

5. 按 **Enter** 提交（生成 `lane_20`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_20`。

#### 步骤 21：画 `lane_21`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00160691, -0.00041145)
   (-0.00160691, -0.00036519)
   ```

5. 按 **Enter** 提交（生成 `lane_21`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_21`。

#### 步骤 22：画 `lane_22`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00163911, -0.00036519)
   (-0.00163911, -0.00041145)
   ```

5. 按 **Enter** 提交（生成 `lane_22`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_22`。

#### 步骤 23：画 `lane_23`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00111849, -0.00036436)
   (-0.00111826, -0.00041040)
   ```

5. 按 **Enter** 提交（生成 `lane_23`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_23`。

#### 步骤 24：画 `lane_24`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00108683, -0.00041023)
   (-0.00108706, -0.00036420)
   ```

5. 按 **Enter** 提交（生成 `lane_24`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_24`。

#### 步骤 25：画 `lane_25`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00138356, -0.00014353)
   (-0.00133670, -0.00014322)
   ```

5. 按 **Enter** 提交（生成 `lane_25`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_25`。

#### 步骤 26：画 `lane_26`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00133690, -0.00011148)
   (-0.00138376, -0.00011180)
   ```

5. 按 **Enter** 提交（生成 `lane_26`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_26`。

#### 步骤 27：画 `lane_27`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00111826, -0.00041040)
   (-0.00112130, -0.00046614)
   (-0.00113046, -0.00051048)
   (-0.00114726, -0.00054963)
   (-0.00116993, -0.00057898)
   (-0.00119956, -0.00060147)
   (-0.00123918, -0.00061821)
   (-0.00128413, -0.00062739)
   (-0.00133893, -0.00063053)
   ```

5. 按 **Enter** 提交（生成 `lane_27`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_27`。

#### 步骤 28：画 `lane_28`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00133893, -0.00066153)
   (-0.00127492, -0.00065776)
   (-0.00122372, -0.00064707)
   (-0.00117894, -0.00062786)
   (-0.00114520, -0.00060196)
   (-0.00111945, -0.00056820)
   (-0.00110052, -0.00052358)
   (-0.00109017, -0.00047272)
   (-0.00108683, -0.00041023)
   ```

5. 按 **Enter** 提交（生成 `lane_28`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_28`。

#### 步骤 29：画 `lane_29`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00108706, -0.00036420)
   (-0.00109110, -0.00029978)
   (-0.00110190, -0.00024832)
   (-0.00112110, -0.00020336)
   (-0.00114689, -0.00016955)
   (-0.00118042, -0.00014379)
   (-0.00122472, -0.00012493)
   (-0.00127518, -0.00011469)
   (-0.00133690, -0.00011148)
   ```

5. 按 **Enter** 提交（生成 `lane_29`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_29`。

#### 步骤 30：画 `lane_30`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00133670, -0.00014322)
   (-0.00128150, -0.00014620)
   (-0.00123761, -0.00015534)
   (-0.00119885, -0.00017221)
   (-0.00116980, -0.00019501)
   (-0.00114751, -0.00022489)
   (-0.00113172, -0.00026214)
   (-0.00112215, -0.00030706)
   (-0.00111849, -0.00036436)
   ```

5. 按 **Enter** 提交（生成 `lane_30`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_30`。

#### 步骤 31：画 `lane_31`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00138376, -0.00011180)
   (-0.00144803, -0.00011590)
   (-0.00150219, -0.00012747)
   (-0.00154668, -0.00014691)
   (-0.00158021, -0.00017284)
   (-0.00160585, -0.00020646)
   (-0.00162480, -0.00025079)
   (-0.00163574, -0.00030449)
   (-0.00163911, -0.00036519)
   ```

5. 按 **Enter** 提交（生成 `lane_31`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_31`。

#### 步骤 32：画 `lane_32`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00160691, -0.00036519)
   (-0.00160367, -0.00030973)
   (-0.00159451, -0.00026557)
   (-0.00157786, -0.00022649)
   (-0.00155547, -0.00019707)
   (-0.00152621, -0.00017437)
   (-0.00148708, -0.00015723)
   (-0.00143941, -0.00014706)
   (-0.00138356, -0.00014353)
   ```

5. 按 **Enter** 提交（生成 `lane_32`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_32`。

#### 步骤 33：画 `lane_33`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00138351, -0.00063053)
   (-0.00144027, -0.00062724)
   (-0.00148531, -0.00061800)
   (-0.00152499, -0.00060127)
   (-0.00155467, -0.00057886)
   (-0.00157740, -0.00054968)
   (-0.00159431, -0.00051078)
   (-0.00160362, -0.00046675)
   (-0.00160691, -0.00041145)
   ```

5. 按 **Enter** 提交（生成 `lane_33`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_33`。

#### 步骤 34：画 `lane_34`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00163911, -0.00041145)
   (-0.00163539, -0.00047417)
   (-0.00162480, -0.00052449)
   (-0.00160569, -0.00056866)
   (-0.00157981, -0.00060209)
   (-0.00154597, -0.00062779)
   (-0.00150107, -0.00064690)
   (-0.00144644, -0.00065802)
   (-0.00138351, -0.00066153)
   ```

5. 按 **Enter** 提交（生成 `lane_34`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_34`。

#### 步骤 35：画 `lane_35`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00091678, -0.00062909)
   (-0.00133893, -0.00063053)
   ```

5. 按 **Enter** 提交（生成 `lane_35`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_35`。

#### 步骤 36：画 `lane_36`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00133893, -0.00066153)
   (-0.00091675, -0.00066101)
   ```

5. 按 **Enter** 提交（生成 `lane_36`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_36`。

#### 步骤 37：画 `lane_37`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00138327, 0.00019334)
   (-0.00133694, 0.00019282)
   ```

5. 按 **Enter** 提交（生成 `lane_37`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_37`。

#### 步骤 38：画 `lane_38`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00120910, 0.00006362)
   (-0.00120857, 0.00001805)
   ```

5. 按 **Enter** 提交（生成 `lane_38`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_38`。

#### 步骤 39：画 `lane_39`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00117632, 0.00001843)
   (-0.00117684, 0.00006400)
   ```

5. 按 **Enter** 提交（生成 `lane_39`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_39`。

#### 步骤 40：画 `lane_40`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00151094, 0.00001808)
   (-0.00151052, 0.00006427)
   ```

5. 按 **Enter** 提交（生成 `lane_40`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_40`。

#### 步骤 41：画 `lane_41`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00154288, 0.00006457)
   (-0.00154330, 0.00001840)
   ```

5. 按 **Enter** 提交（生成 `lane_41`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_41`。

#### 步骤 42：画 `lane_42`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 7 个锚点：

   ```text
   (-0.00138376, -0.00011180)
   (-0.00144183, -0.00010464)
   (-0.00146495, -0.00009448)
   (-0.00148156, -0.00008135)
   (-0.00149434, -0.00006430)
   (-0.00150419, -0.00004060)
   (-0.00151094, 0.00001808)
   ```

5. 按 **Enter** 提交（生成 `lane_42`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_42`。

#### 步骤 43：画 `lane_43`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00154330, 0.00001840)
   (-0.00154119, -0.00002282)
   (-0.00153474, -0.00005494)
   (-0.00152257, -0.00008400)
   (-0.00150654, -0.00010533)
   (-0.00148567, -0.00012178)
   (-0.00145721, -0.00013435)
   (-0.00142259, -0.00014152)
   (-0.00138356, -0.00014353)
   ```

5. 按 **Enter** 提交（生成 `lane_43`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_43`。

#### 步骤 44：画 `lane_44`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 7 个锚点：

   ```text
   (-0.00120857, 0.00001805)
   (-0.00121533, -0.00004047)
   (-0.00122524, -0.00006381)
   (-0.00123814, -0.00008065)
   (-0.00125498, -0.00009368)
   (-0.00127849, -0.00010386)
   (-0.00133690, -0.00011148)
   ```

5. 按 **Enter** 提交（生成 `lane_44`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_44`。

#### 步骤 45：画 `lane_45`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00133670, -0.00014322)
   (-0.00129549, -0.00014051)
   (-0.00126350, -0.00013368)
   (-0.00123466, -0.00012125)
   (-0.00121357, -0.00010509)
   (-0.00119738, -0.00008419)
   (-0.00118510, -0.00005577)
   (-0.00117817, -0.00002124)
   (-0.00117632, 0.00001843)
   ```

5. 按 **Enter** 提交（生成 `lane_45`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_45`。

#### 步骤 46：画 `lane_46`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00133633, 0.00022455)
   (-0.00138291, 0.00022507)
   ```

5. 按 **Enter** 提交（生成 `lane_46`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_46`。

#### 步骤 47：画 `lane_47`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00117684, 0.00006400)
   (-0.00117966, 0.00010504)
   (-0.00118646, 0.00013685)
   (-0.00119879, 0.00016548)
   (-0.00121485, 0.00018643)
   (-0.00123569, 0.00020255)
   (-0.00126417, 0.00021493)
   (-0.00129579, 0.00022175)
   (-0.00133633, 0.00022455)
   ```

5. 按 **Enter** 提交（生成 `lane_47`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_47`。

#### 步骤 48：画 `lane_48`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 7 个锚点：

   ```text
   (-0.00133694, 0.00019282)
   (-0.00127866, 0.00018495)
   (-0.00125561, 0.00017473)
   (-0.00123910, 0.00016167)
   (-0.00122638, 0.00014474)
   (-0.00121649, 0.00012116)
   (-0.00120910, 0.00006362)
   ```

5. 按 **Enter** 提交（生成 `lane_48`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_48`。

#### 步骤 49：画 `lane_49`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00138291, 0.00022507)
   (-0.00142327, 0.00022308)
   (-0.00145473, 0.00021673)
   (-0.00148322, 0.00020463)
   (-0.00150419, 0.00018858)
   (-0.00152045, 0.00016757)
   (-0.00153301, 0.00013877)
   (-0.00154041, 0.00010356)
   (-0.00154288, 0.00006457)
   ```

5. 按 **Enter** 提交（生成 `lane_49`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_49`。

#### 步骤 50：画 `lane_50`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 7 个锚点：

   ```text
   (-0.00151052, 0.00006427)
   (-0.00150264, 0.00012404)
   (-0.00149239, 0.00014760)
   (-0.00147936, 0.00016441)
   (-0.00146255, 0.00017722)
   (-0.00143929, 0.00018697)
   (-0.00138327, 0.00019334)
   ```

5. 按 **Enter** 提交（生成 `lane_50`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_50`。

#### 步骤 51：画 `lane_51`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00181697, 0.00004955)
   (0.00181787, 0.00000130)
   ```

5. 按 **Enter** 提交（生成 `lane_51`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_51`。

#### 步骤 52：画 `lane_52`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00184967, 0.00000311)
   (0.00184881, 0.00005014)
   ```

5. 按 **Enter** 提交（生成 `lane_52`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_52`。

#### 步骤 53：画 `lane_53`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 17 个锚点：

   ```text
   (0.00106979, -0.00070913)
   (0.00117198, -0.00070636)
   (0.00126629, -0.00069835)
   (0.00135289, -0.00068503)
   (0.00142890, -0.00066717)
   (0.00150084, -0.00064322)
   (0.00156308, -0.00061502)
   (0.00162097, -0.00058015)
   (0.00167194, -0.00053960)
   (0.00171614, -0.00049330)
   (0.00175374, -0.00044117)
   (0.00178490, -0.00038313)
   (0.00180978, -0.00031911)
   (0.00182855, -0.00024904)
   (0.00184136, -0.00017284)
   (0.00184853, -0.00008701)
   (0.00184967, 0.00000311)
   ```

5. 按 **Enter** 提交（生成 `lane_53`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_53`。

#### 步骤 54：画 `lane_54`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 17 个锚点：

   ```text
   (0.00181787, 0.00000130)
   (0.00181669, -0.00008700)
   (0.00181001, -0.00016566)
   (0.00179711, -0.00024129)
   (0.00177886, -0.00030794)
   (0.00175469, -0.00036880)
   (0.00172444, -0.00042395)
   (0.00168797, -0.00047346)
   (0.00164702, -0.00051568)
   (0.00159788, -0.00055435)
   (0.00154450, -0.00058630)
   (0.00148482, -0.00061332)
   (0.00141569, -0.00063632)
   (0.00134272, -0.00065345)
   (0.00125942, -0.00066627)
   (0.00116863, -0.00067399)
   (0.00106974, -0.00067667)
   ```

5. 按 **Enter** 提交（生成 `lane_54`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_54`。

#### 步骤 55：画 `lane_55`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00051655, 0.00086619)
   (-0.00009716, 0.00086690)
   ```

5. 按 **Enter** 提交（生成 `lane_55`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_55`。

#### 步骤 56：画 `lane_56`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 17 个锚点：

   ```text
   (0.00184881, 0.00005014)
   (0.00184216, 0.00016167)
   (0.00182689, 0.00025995)
   (0.00180294, 0.00034843)
   (0.00176939, 0.00042976)
   (0.00172687, 0.00050214)
   (0.00167402, 0.00056782)
   (0.00161212, 0.00062536)
   (0.00153931, 0.00067663)
   (0.00145505, 0.00072169)
   (0.00135878, 0.00076057)
   (0.00124995, 0.00079331)
   (0.00113157, 0.00081928)
   (0.00099634, 0.00084001)
   (0.00085125, 0.00085439)
   (0.00069222, 0.00086310)
   (0.00051655, 0.00086619)
   ```

5. 按 **Enter** 提交（生成 `lane_56`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_56`。

#### 步骤 57：画 `lane_57`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00009720, 0.00083526)
   (0.00051489, 0.00083460)
   ```

5. 按 **Enter** 提交（生成 `lane_57`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_57`。

#### 步骤 58：画 `lane_58`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 17 个锚点：

   ```text
   (0.00051489, 0.00083460)
   (0.00068464, 0.00083172)
   (0.00084023, 0.00082343)
   (0.00098216, 0.00080971)
   (0.00111453, 0.00078988)
   (0.00123029, 0.00076503)
   (0.00133679, 0.00073368)
   (0.00143098, 0.00069644)
   (0.00151341, 0.00065327)
   (0.00158464, 0.00060415)
   (0.00164678, 0.00054736)
   (0.00169825, 0.00048420)
   (0.00173965, 0.00041463)
   (0.00177231, 0.00033640)
   (0.00179562, 0.00025132)
   (0.00181048, 0.00015676)
   (0.00181697, 0.00004955)
   ```

5. 按 **Enter** 提交（生成 `lane_58`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_58`。

#### 步骤 59：画 `lane_59`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 17 个锚点：

   ```text
   (-0.00009716, 0.00086690)
   (-0.00028865, 0.00086427)
   (-0.00046382, 0.00085593)
   (-0.00062325, 0.00084187)
   (-0.00076757, 0.00082208)
   (-0.00089738, 0.00079657)
   (-0.00101622, 0.00076440)
   (-0.00112104, 0.00072619)
   (-0.00121249, 0.00068193)
   (-0.00129124, 0.00063161)
   (-0.00135954, 0.00057368)
   (-0.00141585, 0.00050936)
   (-0.00146087, 0.00043865)
   (-0.00149608, 0.00035950)
   (-0.00152143, 0.00027138)
   (-0.00153697, 0.00017379)
   (-0.00154288, 0.00006457)
   ```

5. 按 **Enter** 提交（生成 `lane_59`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_59`。

#### 步骤 60：画 `lane_60`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 17 个锚点：

   ```text
   (-0.00151052, 0.00006427)
   (-0.00150467, 0.00017031)
   (-0.00148943, 0.00026411)
   (-0.00146462, 0.00034876)
   (-0.00143018, 0.00042475)
   (-0.00138614, 0.00049258)
   (-0.00133106, 0.00055430)
   (-0.00126422, 0.00060989)
   (-0.00118717, 0.00065813)
   (-0.00109766, 0.00070057)
   (-0.00099797, 0.00073629)
   (-0.00088195, 0.00076728)
   (-0.00075524, 0.00079186)
   (-0.00061429, 0.00081095)
   (-0.00045850, 0.00082455)
   (-0.00028728, 0.00083265)
   (-0.00009720, 0.00083526)
   ```

5. 按 **Enter** 提交（生成 `lane_60`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_60`。

#### 步骤 61：画 `lane_61`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00089467, 0.00043774)
   (-0.00057986, 0.00043544)
   ```

5. 按 **Enter** 提交（生成 `lane_61`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_61`。

#### 步骤 62：画 `lane_62`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00117684, 0.00006400)
   (-0.00117379, 0.00014611)
   (-0.00116253, 0.00021613)
   (-0.00114291, 0.00027498)
   (-0.00111330, 0.00032558)
   (-0.00107611, 0.00036447)
   (-0.00102781, 0.00039621)
   (-0.00096695, 0.00042073)
   (-0.00089467, 0.00043774)
   ```

5. 按 **Enter** 提交（生成 `lane_62`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_62`。

#### 步骤 63：画 `lane_63`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00057986, 0.00043544)
   (-0.00045957, 0.00042158)
   (-0.00039330, 0.00040753)
   (-0.00034727, 0.00038600)
   (-0.00033127, 0.00037176)
   (-0.00031866, 0.00035436)
   (-0.00030299, 0.00031266)
   (-0.00029433, 0.00024984)
   (-0.00028925, -0.00006141)
   ```

5. 按 **Enter** 提交（生成 `lane_63`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_63`。

#### 步骤 64：画 `lane_64`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (-0.00057803, 0.00046950)
   (-0.00089264, 0.00047238)
   ```

5. 按 **Enter** 提交（生成 `lane_64`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_64`。

#### 步骤 65：画 `lane_65`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00025874, -0.00006127)
   (-0.00026010, 0.00028362)
   (-0.00026825, 0.00034941)
   (-0.00028502, 0.00039438)
   (-0.00029886, 0.00041252)
   (-0.00031664, 0.00042698)
   (-0.00036601, 0.00044701)
   (-0.00044018, 0.00045914)
   (-0.00057803, 0.00046950)
   ```

5. 按 **Enter** 提交（生成 `lane_65`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_65`。

#### 步骤 66：画 `lane_66`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00089264, 0.00047238)
   (-0.00097240, 0.00045549)
   (-0.00104018, 0.00043002)
   (-0.00109427, 0.00039633)
   (-0.00113769, 0.00035252)
   (-0.00117067, 0.00029755)
   (-0.00119269, 0.00023327)
   (-0.00120544, 0.00015678)
   (-0.00120910, 0.00006362)
   ```

5. 按 **Enter** 提交（生成 `lane_66`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_66`。

#### 步骤 67：画 `lane_67`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00088489, 0.00046176)
   (0.00129721, 0.00045884)
   ```

5. 按 **Enter** 提交（生成 `lane_67`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_67`。

#### 步骤 68：画 `lane_68`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 12 个锚点：

   ```text
   (0.00129721, 0.00045884)
   (0.00142967, 0.00045191)
   (0.00153694, 0.00043366)
   (0.00162477, 0.00040363)
   (0.00166067, 0.00038476)
   (0.00169444, 0.00036144)
   (0.00172200, 0.00033653)
   (0.00174720, 0.00030666)
   (0.00176822, 0.00027334)
   (0.00178525, 0.00023651)
   (0.00180803, 0.00015208)
   (0.00181697, 0.00004955)
   ```

5. 按 **Enter** 提交（生成 `lane_68`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_68`。

#### 步骤 69：画 `lane_69`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 14 个锚点：

   ```text
   (0.00046933, -0.00007202)
   (0.00047444, 0.00006198)
   (0.00049153, 0.00017133)
   (0.00050507, 0.00022023)
   (0.00052187, 0.00026417)
   (0.00054195, 0.00030330)
   (0.00056533, 0.00033775)
   (0.00059203, 0.00036767)
   (0.00062207, 0.00039318)
   (0.00065549, 0.00041445)
   (0.00069472, 0.00043253)
   (0.00073517, 0.00044545)
   (0.00078193, 0.00045498)
   (0.00088489, 0.00046176)
   ```

5. 按 **Enter** 提交（生成 `lane_69`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_69`。

#### 步骤 70：画 `lane_70`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00129744, 0.00049149)
   (0.00088500, 0.00049440)
   ```

5. 按 **Enter** 提交（生成 `lane_70`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_70`。

#### 步骤 71：画 `lane_71`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 14 个锚点：

   ```text
   (0.00088500, 0.00049440)
   (0.00077249, 0.00048694)
   (0.00072254, 0.00047671)
   (0.00067917, 0.00046288)
   (0.00063727, 0.00044364)
   (0.00060145, 0.00042099)
   (0.00056926, 0.00039385)
   (0.00054066, 0.00036206)
   (0.00051562, 0.00032548)
   (0.00049413, 0.00028398)
   (0.00047614, 0.00023740)
   (0.00046164, 0.00018562)
   (0.00044332, 0.00006967)
   (0.00043786, -0.00007188)
   ```

5. 按 **Enter** 提交（生成 `lane_71`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_71`。

#### 步骤 72：画 `lane_72`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 14 个锚点：

   ```text
   (0.00184881, 0.00005014)
   (0.00183938, 0.00016029)
   (0.00182857, 0.00021037)
   (0.00181439, 0.00025366)
   (0.00179617, 0.00029311)
   (0.00177373, 0.00032878)
   (0.00174690, 0.00036075)
   (0.00171747, 0.00038750)
   (0.00168160, 0.00041243)
   (0.00164335, 0.00043268)
   (0.00160060, 0.00044984)
   (0.00155007, 0.00046476)
   (0.00143633, 0.00048421)
   (0.00129744, 0.00049149)
   ```

5. 按 **Enter** 提交（生成 `lane_72`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_72`。

#### 步骤 73：画 `lane_73`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00129767, 0.00052414)
   (0.00088523, 0.00052704)
   ```

5. 按 **Enter** 提交（生成 `lane_73`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_70`。

#### 步骤 74：画 `lane_74`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 14 个锚点：

   ```text
   (0.00184881, 0.00005014)
   (0.00183903, 0.00016942)
   (0.00182829, 0.00022207)
   (0.00181436, 0.00026762)
   (0.00179544, 0.00031151)
   (0.00177347, 0.00034894)
   (0.00174738, 0.00038253)
   (0.00171701, 0.00041236)
   (0.00168222, 0.00043850)
   (0.00164286, 0.00046102)
   (0.00159880, 0.00047999)
   (0.00154987, 0.00049548)
   (0.00143687, 0.00051631)
   (0.00129767, 0.00052414)
   ```

5. 按 **Enter** 提交（生成 `lane_74`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_73`。

#### 步骤 75：画 `lane_75`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 15 个锚点：

   ```text
   (0.00088523, 0.00052704)
   (0.00082600, 0.00052527)
   (0.00077386, 0.00051938)
   (0.00072300, 0.00050854)
   (0.00067874, 0.00049369)
   (0.00063829, 0.00047420)
   (0.00060162, 0.00044990)
   (0.00056870, 0.00042060)
   (0.00054105, 0.00038817)
   (0.00051539, 0.00034864)
   (0.00049455, 0.00030624)
   (0.00047606, 0.00025580)
   (0.00046196, 0.00020278)
   (0.00044312, 0.00007646)
   (0.00043786, -0.00007188)
   ```

5. 按 **Enter** 提交（生成 `lane_75`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_74`。

#### 步骤 76：画 `lane_76`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00129789, 0.00055680)
   (0.00088545, 0.00055968)
   ```

5. 按 **Enter** 提交（生成 `lane_76`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_70`。

#### 步骤 77：画 `lane_77`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 15 个锚点：

   ```text
   (0.00088545, 0.00055968)
   (0.00082543, 0.00055776)
   (0.00077248, 0.00055141)
   (0.00072347, 0.00054041)
   (0.00067839, 0.00052457)
   (0.00063722, 0.00050365)
   (0.00060182, 0.00047895)
   (0.00056992, 0.00044930)
   (0.00054149, 0.00041453)
   (0.00051653, 0.00037445)
   (0.00049502, 0.00032886)
   (0.00047695, 0.00027758)
   (0.00046232, 0.00022042)
   (0.00044329, 0.00008773)
   (0.00043786, -0.00007188)
   ```

5. 按 **Enter** 提交（生成 `lane_77`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_75`。

#### 步骤 78：画 `lane_78`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 14 个锚点：

   ```text
   (0.00184881, 0.00005014)
   (0.00183921, 0.00017519)
   (0.00182883, 0.00023048)
   (0.00181454, 0.00028107)
   (0.00179620, 0.00032706)
   (0.00177367, 0.00036854)
   (0.00174681, 0.00040562)
   (0.00171733, 0.00043667)
   (0.00168164, 0.00046545)
   (0.00164357, 0.00048885)
   (0.00159851, 0.00050970)
   (0.00154842, 0.00052661)
   (0.00143611, 0.00054859)
   (0.00129789, 0.00055680)
   ```

5. 按 **Enter** 提交（生成 `lane_78`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_76`。

#### 步骤 79：画 `lane_79`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 2 个锚点：

   ```text
   (0.00033277, 0.00012978)
   (-0.00011637, 0.00013066)
   ```

5. 按 **Enter** 提交（生成 `lane_79`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_2`。

#### 步骤 80：画 `lane_80`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.50 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 9 个锚点：

   ```text
   (-0.00011637, 0.00013066)
   (-0.00015859, 0.00012811)
   (-0.00019456, 0.00012004)
   (-0.00022445, 0.00010614)
   (-0.00024845, 0.00008606)
   (-0.00026675, 0.00005947)
   (-0.00027953, 0.00002604)
   (-0.00028697, -0.00001456)
   (-0.00028925, -0.00006141)
   ```

5. 按 **Enter** 提交（生成 `lane_80`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_77`。

#### 步骤 81：画 `lane_81`

1. 点击 **Lane** 元素按钮（`element-lane`）。
2. 设置车道选项：`Direction = One-way`、`Lanes = 1`、`Lane width = 3.75 m`。
3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）。
4. 依次单击 8 个锚点：

   ```text
   (0.00046933, -0.00007202)
   (0.00046348, 0.00003871)
   (0.00045611, 0.00007141)
   (0.00044542, 0.00009387)
   (0.00043011, 0.00011002)
   (0.00040712, 0.00012151)
   (0.00037651, 0.00012771)
   (0.00033277, 0.00012978)
   ```

5. 按 **Enter** 提交（生成 `lane_81`，状态栏 Entities 增加；自动派生边界/overlap）。
   - 记录：该车道属于 `road_78`。

### Road 分组

#### 步骤 82：创建 `road_1` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_1`。
2. 展开 `Road` → `road_1`（及 section 1），把 `lane_1` 拖到该 section 行上。

#### 步骤 83：创建 `road_2` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_2`。
2. 展开 `Road` → `road_2`（及 section 1），把 `lane_79`、`lane_2` 拖到该 section 行上。

#### 步骤 84：创建 `road_3` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_3`。
2. 展开 `Road` → `road_3`（及 section 1），把 `lane_3` 拖到该 section 行上。

#### 步骤 85：创建 `road_4` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_4`。
2. 展开 `Road` → `road_4`（及 section 1），把 `lane_4` 拖到该 section 行上。

#### 步骤 86：创建 `road_5` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_5`。
2. 展开 `Road` → `road_5`（及 section 1），把 `lane_5` 拖到该 section 行上。

#### 步骤 87：创建 `road_6` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_6`。
2. 展开 `Road` → `road_6`（及 section 1），把 `lane_6` 拖到该 section 行上。

#### 步骤 88：创建 `road_7` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_7`。
2. 展开 `Road` → `road_7`（及 section 1），把 `lane_7` 拖到该 section 行上。

#### 步骤 89：创建 `road_8` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_8`。
2. 展开 `Road` → `road_8`（及 section 1），把 `lane_8` 拖到该 section 行上。

#### 步骤 90：创建 `road_9` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_9`。
2. 展开 `Road` → `road_9`（及 section 1），把 `lane_9` 拖到该 section 行上。

#### 步骤 91：创建 `road_10` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_10`。
2. 展开 `Road` → `road_10`（及 section 1），把 `lane_10` 拖到该 section 行上。

#### 步骤 92：创建 `road_11` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_11`。
2. 展开 `Road` → `road_11`（及 section 1），把 `lane_11` 拖到该 section 行上。

#### 步骤 93：创建 `road_12` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_12`。
2. 展开 `Road` → `road_12`（及 section 1），把 `lane_12` 拖到该 section 行上。

#### 步骤 94：创建 `road_13` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_13`。
2. 展开 `Road` → `road_13`（及 section 1），把 `lane_13` 拖到该 section 行上。

#### 步骤 95：创建 `road_14` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_14`。
2. 展开 `Road` → `road_14`（及 section 1），把 `lane_14` 拖到该 section 行上。

#### 步骤 96：创建 `road_15` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_15`。
2. 展开 `Road` → `road_15`（及 section 1），把 `lane_15` 拖到该 section 行上。

#### 步骤 97：创建 `road_16` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_16`。
2. 展开 `Road` → `road_16`（及 section 1），把 `lane_16` 拖到该 section 行上。

#### 步骤 98：创建 `road_17` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_17`。
2. 展开 `Road` → `road_17`（及 section 1），把 `lane_17` 拖到该 section 行上。

#### 步骤 99：创建 `road_18` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_18`。
2. 展开 `Road` → `road_18`（及 section 1），把 `lane_18` 拖到该 section 行上。

#### 步骤 100：创建 `road_19` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_19`。
2. 展开 `Road` → `road_19`（及 section 1），把 `lane_19` 拖到该 section 行上。

#### 步骤 101：创建 `road_20` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_20`。
2. 展开 `Road` → `road_20`（及 section 1），把 `lane_20` 拖到该 section 行上。

#### 步骤 102：创建 `road_21` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_21`。
2. 展开 `Road` → `road_21`（及 section 1），把 `lane_21` 拖到该 section 行上。

#### 步骤 103：创建 `road_22` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_22`。
2. 展开 `Road` → `road_22`（及 section 1），把 `lane_22` 拖到该 section 行上。

#### 步骤 104：创建 `road_23` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_23`。
2. 展开 `Road` → `road_23`（及 section 1），把 `lane_23` 拖到该 section 行上。

#### 步骤 105：创建 `road_24` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_24`。
2. 展开 `Road` → `road_24`（及 section 1），把 `lane_24` 拖到该 section 行上。

#### 步骤 106：创建 `road_25` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_25`。
2. 展开 `Road` → `road_25`（及 section 1），把 `lane_25` 拖到该 section 行上。

#### 步骤 107：创建 `road_26` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_26`。
2. 展开 `Road` → `road_26`（及 section 1），把 `lane_26` 拖到该 section 行上。

#### 步骤 108：创建 `road_27` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_27`。
2. 展开 `Road` → `road_27`（及 section 1），把 `lane_27` 拖到该 section 行上。

#### 步骤 109：创建 `road_28` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_28`。
2. 展开 `Road` → `road_28`（及 section 1），把 `lane_28` 拖到该 section 行上。

#### 步骤 110：创建 `road_29` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_29`。
2. 展开 `Road` → `road_29`（及 section 1），把 `lane_29` 拖到该 section 行上。

#### 步骤 111：创建 `road_30` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_30`。
2. 展开 `Road` → `road_30`（及 section 1），把 `lane_30` 拖到该 section 行上。

#### 步骤 112：创建 `road_31` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_31`。
2. 展开 `Road` → `road_31`（及 section 1），把 `lane_31` 拖到该 section 行上。

#### 步骤 113：创建 `road_32` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_32`。
2. 展开 `Road` → `road_32`（及 section 1），把 `lane_32` 拖到该 section 行上。

#### 步骤 114：创建 `road_33` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_33`。
2. 展开 `Road` → `road_33`（及 section 1），把 `lane_33` 拖到该 section 行上。

#### 步骤 115：创建 `road_34` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_34`。
2. 展开 `Road` → `road_34`（及 section 1），把 `lane_34` 拖到该 section 行上。

#### 步骤 116：创建 `road_35` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_35`。
2. 展开 `Road` → `road_35`（及 section 1），把 `lane_35` 拖到该 section 行上。

#### 步骤 117：创建 `road_36` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_36`。
2. 展开 `Road` → `road_36`（及 section 1），把 `lane_36` 拖到该 section 行上。

#### 步骤 118：创建 `road_37` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_37`。
2. 展开 `Road` → `road_37`（及 section 1），把 `lane_37` 拖到该 section 行上。

#### 步骤 119：创建 `road_38` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_38`。
2. 展开 `Road` → `road_38`（及 section 1），把 `lane_38` 拖到该 section 行上。

#### 步骤 120：创建 `road_39` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_39`。
2. 展开 `Road` → `road_39`（及 section 1），把 `lane_39` 拖到该 section 行上。

#### 步骤 121：创建 `road_40` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_40`。
2. 展开 `Road` → `road_40`（及 section 1），把 `lane_40` 拖到该 section 行上。

#### 步骤 122：创建 `road_41` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_41`。
2. 展开 `Road` → `road_41`（及 section 1），把 `lane_41` 拖到该 section 行上。

#### 步骤 123：创建 `road_42` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_42`。
2. 展开 `Road` → `road_42`（及 section 1），把 `lane_42` 拖到该 section 行上。

#### 步骤 124：创建 `road_43` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_43`。
2. 展开 `Road` → `road_43`（及 section 1），把 `lane_43` 拖到该 section 行上。

#### 步骤 125：创建 `road_44` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_44`。
2. 展开 `Road` → `road_44`（及 section 1），把 `lane_44` 拖到该 section 行上。

#### 步骤 126：创建 `road_45` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_45`。
2. 展开 `Road` → `road_45`（及 section 1），把 `lane_45` 拖到该 section 行上。

#### 步骤 127：创建 `road_46` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_46`。
2. 展开 `Road` → `road_46`（及 section 1），把 `lane_46` 拖到该 section 行上。

#### 步骤 128：创建 `road_47` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_47`。
2. 展开 `Road` → `road_47`（及 section 1），把 `lane_47` 拖到该 section 行上。

#### 步骤 129：创建 `road_48` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_48`。
2. 展开 `Road` → `road_48`（及 section 1），把 `lane_48` 拖到该 section 行上。

#### 步骤 130：创建 `road_49` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_49`。
2. 展开 `Road` → `road_49`（及 section 1），把 `lane_49` 拖到该 section 行上。

#### 步骤 131：创建 `road_50` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_50`。
2. 展开 `Road` → `road_50`（及 section 1），把 `lane_50` 拖到该 section 行上。

#### 步骤 132：创建 `road_51` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_51`。
2. 展开 `Road` → `road_51`（及 section 1），把 `lane_51` 拖到该 section 行上。

#### 步骤 133：创建 `road_52` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_52`。
2. 展开 `Road` → `road_52`（及 section 1），把 `lane_52` 拖到该 section 行上。

#### 步骤 134：创建 `road_53` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_53`。
2. 展开 `Road` → `road_53`（及 section 1），把 `lane_53` 拖到该 section 行上。

#### 步骤 135：创建 `road_54` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_54`。
2. 展开 `Road` → `road_54`（及 section 1），把 `lane_54` 拖到该 section 行上。

#### 步骤 136：创建 `road_55` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_55`。
2. 展开 `Road` → `road_55`（及 section 1），把 `lane_55` 拖到该 section 行上。

#### 步骤 137：创建 `road_56` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_56`。
2. 展开 `Road` → `road_56`（及 section 1），把 `lane_56` 拖到该 section 行上。

#### 步骤 138：创建 `road_57` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_57`。
2. 展开 `Road` → `road_57`（及 section 1），把 `lane_57` 拖到该 section 行上。

#### 步骤 139：创建 `road_58` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_58`。
2. 展开 `Road` → `road_58`（及 section 1），把 `lane_58` 拖到该 section 行上。

#### 步骤 140：创建 `road_59` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_59`。
2. 展开 `Road` → `road_59`（及 section 1），把 `lane_59` 拖到该 section 行上。

#### 步骤 141：创建 `road_60` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_60`。
2. 展开 `Road` → `road_60`（及 section 1），把 `lane_60` 拖到该 section 行上。

#### 步骤 142：创建 `road_61` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_61`。
2. 展开 `Road` → `road_61`（及 section 1），把 `lane_61` 拖到该 section 行上。

#### 步骤 143：创建 `road_62` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_62`。
2. 展开 `Road` → `road_62`（及 section 1），把 `lane_62` 拖到该 section 行上。

#### 步骤 144：创建 `road_63` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_63`。
2. 展开 `Road` → `road_63`（及 section 1），把 `lane_63` 拖到该 section 行上。

#### 步骤 145：创建 `road_64` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_64`。
2. 展开 `Road` → `road_64`（及 section 1），把 `lane_64` 拖到该 section 行上。

#### 步骤 146：创建 `road_65` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_65`。
2. 展开 `Road` → `road_65`（及 section 1），把 `lane_65` 拖到该 section 行上。

#### 步骤 147：创建 `road_66` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_66`。
2. 展开 `Road` → `road_66`（及 section 1），把 `lane_66` 拖到该 section 行上。

#### 步骤 148：创建 `road_67` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_67`。
2. 展开 `Road` → `road_67`（及 section 1），把 `lane_67` 拖到该 section 行上。

#### 步骤 149：创建 `road_68` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_68`。
2. 展开 `Road` → `road_68`（及 section 1），把 `lane_68` 拖到该 section 行上。

#### 步骤 150：创建 `road_69` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_69`。
2. 展开 `Road` → `road_69`（及 section 1），把 `lane_69` 拖到该 section 行上。

#### 步骤 151：创建 `road_70` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_70`。
2. 展开 `Road` → `road_70`（及 section 1），把 `lane_73`、`lane_76`、`lane_70` 拖到该 section 行上。

#### 步骤 152：创建 `road_71` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_71`。
2. 展开 `Road` → `road_71`（及 section 1），把 `lane_71` 拖到该 section 行上。

#### 步骤 153：创建 `road_72` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_72`。
2. 展开 `Road` → `road_72`（及 section 1），把 `lane_72` 拖到该 section 行上。

#### 步骤 154：创建 `road_73` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_73`。
2. 展开 `Road` → `road_73`（及 section 1），把 `lane_74` 拖到该 section 行上。

#### 步骤 155：创建 `road_74` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_74`。
2. 展开 `Road` → `road_74`（及 section 1），把 `lane_75` 拖到该 section 行上。

#### 步骤 156：创建 `road_75` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_75`。
2. 展开 `Road` → `road_75`（及 section 1），把 `lane_77` 拖到该 section 行上。

#### 步骤 157：创建 `road_76` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_76`。
2. 展开 `Road` → `road_76`（及 section 1），把 `lane_78` 拖到该 section 行上。

#### 步骤 158：创建 `road_77` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_77`。
2. 展开 `Road` → `road_77`（及 section 1），把 `lane_80` 拖到该 section 行上。

#### 步骤 159：创建 `road_78` 并分配 lane

1. 打开 **Layers** 面板，点击顶部 **Road** 按钮（`New Road`），生成 `road_78`。
2. 展开 `Road` → `road_78`（及 section 1），把 `lane_81` 拖到该 section 行上。

### 导出与回读

#### 步骤 160：导出 `Curve_Road_V1.0`

1. 菜单 `File → Export base_map txt`。
2. 在 **Choose Coordinate System** 点击 **Custom PROJ**，粘贴：

   ```text
   +proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs
   ```

3. 点击 **Use this projection**，得到下载的 `apollo-map-*.txt`。
4. 菜单 `File → Import Apollo Map` 重新导入该文件。
5. 预期状态栏：`lane=81 road=78`。
