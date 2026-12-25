# 地图 `Straight_Road_V1.0` 逐实体重绘步骤（完整版）

- 源文件：`assets/map_data/Straight_Road_V1.0/base_map.bin`
- 投影：`+proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs`（Local ENU (tmerc 原点 0,0)）
- 实体：lane 26 / road 22 / polygon 0 / line 0
- 抽稀：lane 点 4248 → 157（容差 0.25 m）
- 配方：`tests/e2e/fixtures/draw-recipes/maps/Straight_Road_V1.0.json`

## 通用操作

1. 打开空白工作区（Drawing 模式，Entities: 0）。
2. 关闭吸附/网格（避免点位被吸附改写）。
3. 将视野对准 bounds：西南 (-0.00036944, 0.00002965)，东北 (0.00202239, 0.00232025)；大地图按实体逐个放大（见每条步骤）。
4. Lane：`element-lane` → 选宽度/方向/数量 → `draw-tool-lane-drawBezier` → 依次单击锚点 → `Enter`。
5. Polygon：`element-<type>` → `draw-tool-<type>-drawPolygon` → 依次单击顶点 → `Enter`。
6. Line：`element-<type>` → `draw-tool-<type>-drawPolyline` → 依次单击端点 → `Enter`。
7. 导出：`File → Export base_map txt` → Custom PROJ 粘贴上方投影 → Use this projection。
8. 回读：`File → Import Apollo Map` 导入导出 txt，核对状态栏 lane/road 计数。

## 车道（26）

### lane_1

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_1
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00009936, 0.00002965)
(0.00168946, 0.00002978)
```

### lane_2

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_2
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00168946, 0.00006197)
(-0.00009936, 0.00006184)
```

### lane_3

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_3
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00036573, 0.00202610)
(-0.00036944, 0.00021754)
```

### lane_4

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_4
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00030523, 0.00021741)
(-0.00030152, 0.00202597)
```

### lane_5

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_4
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00027312, 0.00021725)
(-0.00026942, 0.00202590)
```

### lane_6

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_3
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00033363, 0.00202603)
(-0.00033733, 0.00021748)
```

### lane_7

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_5
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00009098, 0.00227732)
(0.00170685, 0.00228804)
```

### lane_8

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_5
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00009098, 0.00224511)
(0.00170704, 0.00225583)
```

### lane_9

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_6
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00170666, 0.00232025)
(-0.00009117, 0.00230953)
```

### lane_10

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_7
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00202142, 0.00205620)
(0.00202239, 0.00023802)
```

### lane_11

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_8
- 锚点（9 个，依次单击后 Enter）：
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

### lane_12

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_9
- 锚点（9 个，依次单击后 Enter）：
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

### lane_13

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_10
- 锚点（9 个，依次单击后 Enter）：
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

### lane_14

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_11
- 锚点（9 个，依次单击后 Enter）：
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

### lane_15

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_12
- 锚点（9 个，依次单击后 Enter）：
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

### lane_16

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_13
- 锚点（9 个，依次单击后 Enter）：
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

### lane_17

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_14
- 锚点（9 个，依次单击后 Enter）：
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

### lane_18

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_15
- 锚点（9 个，依次单击后 Enter）：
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

### lane_19

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_16
- 锚点（9 个，依次单击后 Enter）：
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

### lane_20

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_17
- 锚点（9 个，依次单击后 Enter）：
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

### lane_21

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_17
- 锚点（9 个，依次单击后 Enter）：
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

### lane_22

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_18
- 锚点（9 个，依次单击后 Enter）：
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

### lane_23

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_19
- 锚点（9 个，依次单击后 Enter）：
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

### lane_24

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_20
- 锚点（9 个，依次单击后 Enter）：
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

### lane_25

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_21
- 锚点（9 个，依次单击后 Enter）：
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

### lane_26

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_22
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00202239, 0.00023802)
(0.00202142, 0.00205620)
```

## Road 分组（22）

在 LayerTree 中按顺序点击 `+ Road` 创建 `road_1…`，多 section 用 Inspector 的 Add section，然后把对应 lane 行拖进 section：

- road_1：section_1: [lane_1]
- road_2：section_1: [lane_2]
- road_3：section_1: [lane_3, lane_6]
- road_4：section_1: [lane_5, lane_4]
- road_5：section_1: [lane_8, lane_7]
- road_6：section_1: [lane_9]
- road_7：section_1: [lane_10]
- road_8：section_1: [lane_11]
- road_9：section_1: [lane_12]
- road_10：section_1: [lane_13]
- road_11：section_1: [lane_14]
- road_12：section_1: [lane_15]
- road_13：section_1: [lane_16]
- road_14：section_1: [lane_17]
- road_15：section_1: [lane_18]
- road_16：section_1: [lane_19]
- road_17：section_1: [lane_20, lane_21]
- road_18：section_1: [lane_22]
- road_19：section_1: [lane_23]
- road_20：section_1: [lane_24]
- road_21：section_1: [lane_25]
- road_22：section_1: [lane_26]
