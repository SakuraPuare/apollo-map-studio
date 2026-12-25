# 地图 `ParkingLot_V1.0` 逐实体重绘步骤（完整版）

- 源文件：`assets/map_data/ParkingLot_V1.0/base_map.bin`
- 投影：`+proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs`（Local ENU (tmerc 原点 0,0)）
- 实体：lane 41 / road 41 / polygon 56 / line 0
- 抽稀：lane 点 1479 → 145（容差 0.25 m）
- 配方：`tests/e2e/fixtures/draw-recipes/maps/ParkingLot_V1.0.json`

## 通用操作

1. 打开空白工作区（Drawing 模式，Entities: 0）。
2. 关闭吸附/网格（避免点位被吸附改写）。
3. 将视野对准 bounds：西南 (-0.00027630, -0.00023690)，东北 (0.00027899, 0.00059210)；大地图按实体逐个放大（见每条步骤）。
4. Lane：`element-lane` → 选宽度/方向/数量 → `draw-tool-lane-drawBezier` → 依次单击锚点 → `Enter`。
5. Polygon：`element-<type>` → `draw-tool-<type>-drawPolygon` → 依次单击顶点 → `Enter`。
6. Line：`element-<type>` → `draw-tool-<type>-drawPolyline` → 依次单击端点 → `Enter`。
7. 导出：`File → Export base_map txt` → Custom PROJ 粘贴上方投影 → Use this projection。
8. 回读：`File → Import Apollo Map` 导入导出 txt，核对状态栏 lane/road 计数。

## 车道（41）

### lane_1

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_1
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00014529, 0.00002849)
(-0.00017034, 0.00002817)
```

### lane_2

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_2
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00017037, -0.00000765)
(0.00014533, -0.00000734)
```

### lane_3

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_3
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00015217, -0.00016077)
(-0.00017158, -0.00016166)
```

### lane_4

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_4
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00017161, -0.00019670)
(0.00015227, -0.00019581)
```

### lane_5

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_5
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00017386, 0.00017979)
(0.00014459, 0.00018137)
```

### lane_6

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_6
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00014443, 0.00021545)
(-0.00017402, 0.00021388)
```

### lane_7

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_7
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00024324, -0.00005827)
(0.00024345, -0.00011586)
```

### lane_8

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_8
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00024490, 0.00012502)
(0.00024507, 0.00007765)
```

### lane_9

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_9
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00027735, -0.00011494)
(0.00027715, -0.00005827)
```

### lane_10

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_10
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00027899, 0.00007752)
(0.00027882, 0.00012514)
```

### lane_11

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_11
- 锚点（6 个，依次单击后 Enter）：
```text
(0.00014533, -0.00000734)
(0.00020641, -0.00000256)
(0.00024896, 0.00001290)
(0.00026200, 0.00002390)
(0.00027196, 0.00003914)
(0.00027899, 0.00007752)
```

### lane_12

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_12
- 锚点（5 个，依次单击后 Enter）：
```text
(0.00024507, 0.00007765)
(0.00023933, 0.00005421)
(0.00022274, 0.00004001)
(0.00019218, 0.00003139)
(0.00014529, 0.00002849)
```

### lane_13

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_13
- 锚点（6 个，依次单击后 Enter）：
```text
(0.00027882, 0.00012514)
(0.00027118, 0.00016687)
(0.00026107, 0.00018285)
(0.00024808, 0.00019436)
(0.00020642, 0.00021049)
(0.00014443, 0.00021545)
```

### lane_14

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_14
- 锚点（5 个，依次单击后 Enter）：
```text
(0.00014459, 0.00018137)
(0.00019028, 0.00017845)
(0.00022248, 0.00016815)
(0.00023967, 0.00015050)
(0.00024490, 0.00012502)
```

### lane_15

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_15
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00024507, 0.00007765)
(0.00024324, -0.00005827)
```

### lane_16

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_16
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00027715, -0.00005827)
(0.00027899, 0.00007752)
```

### lane_17

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_17
- 锚点（6 个，依次单击后 Enter）：
```text
(0.00027715, -0.00005827)
(0.00026944, -0.00001773)
(0.00025919, -0.00000228)
(0.00024594, 0.00000879)
(0.00020636, 0.00002351)
(0.00014529, 0.00002849)
```

### lane_18

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_18
- 锚点（5 个，依次单击后 Enter）：
```text
(0.00014533, -0.00000734)
(0.00019158, -0.00001032)
(0.00022140, -0.00001933)
(0.00023764, -0.00003427)
(0.00024324, -0.00005827)
```

### lane_19

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_19
- 锚点（6 个，依次单击后 Enter）：
```text
(0.00015227, -0.00019581)
(0.00020877, -0.00019130)
(0.00024856, -0.00017687)
(0.00026151, -0.00016589)
(0.00027035, -0.00015238)
(0.00027735, -0.00011494)
```

### lane_20

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_20
- 锚点（5 个，依次单击后 Enter）：
```text
(0.00024345, -0.00011586)
(0.00023904, -0.00013578)
(0.00022333, -0.00015001)
(0.00019603, -0.00015791)
(0.00015217, -0.00016077)
```

### lane_21

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_21
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00024296, 0.00006657)
(-0.00024307, 0.00012862)
```

### lane_22

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_22
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00027630, 0.00012842)
(-0.00027630, 0.00006657)
```

### lane_23

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_23
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00024239, -0.00005706)
(-0.00024296, 0.00006657)
```

### lane_24

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_24
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00027630, 0.00006657)
(-0.00027630, -0.00005753)
```

### lane_25

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_25
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00024263, -0.00011113)
(-0.00024239, -0.00005706)
```

### lane_26

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_26
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00027630, -0.00005753)
(-0.00027630, -0.00011122)
```

### lane_27

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_27
- 锚点（6 个，依次单击后 Enter）：
```text
(-0.00027630, -0.00011122)
(-0.00027048, -0.00015005)
(-0.00026219, -0.00016581)
(-0.00025169, -0.00017687)
(-0.00022079, -0.00019156)
(-0.00017161, -0.00019670)
```

### lane_28

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_28
- 锚点（5 个，依次单击后 Enter）：
```text
(-0.00017158, -0.00016166)
(-0.00020393, -0.00015882)
(-0.00022558, -0.00015001)
(-0.00023798, -0.00013505)
(-0.00024263, -0.00011113)
```

### lane_29

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_29
- 锚点（5 个，依次单击后 Enter）：
```text
(-0.00017402, 0.00021388)
(-0.00022271, 0.00020830)
(-0.00025301, 0.00019314)
(-0.00027033, 0.00016780)
(-0.00027630, 0.00012842)
```

### lane_30

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_30
- 锚点（5 个，依次单击后 Enter）：
```text
(-0.00024307, 0.00012862)
(-0.00023892, 0.00015276)
(-0.00022665, 0.00016795)
(-0.00020485, 0.00017690)
(-0.00017386, 0.00017979)
```

### lane_31

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_31
- 锚点（5 个，依次单击后 Enter）：
```text
(-0.00027630, 0.00006657)
(-0.00027023, 0.00003214)
(-0.00025194, 0.00000976)
(-0.00021911, -0.00000343)
(-0.00017037, -0.00000765)
```

### lane_32

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_32
- 锚点（5 个，依次单击后 Enter）：
```text
(-0.00017034, 0.00002817)
(-0.00020310, 0.00003021)
(-0.00022670, 0.00003730)
(-0.00023917, 0.00004940)
(-0.00024296, 0.00006657)
```

### lane_33

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_33
- 锚点（5 个，依次单击后 Enter）：
```text
(-0.00017034, 0.00002817)
(-0.00021987, 0.00002296)
(-0.00025102, 0.00000848)
(-0.00027010, -0.00001786)
(-0.00027630, -0.00005753)
```

### lane_34

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_34
- 锚点（5 个，依次单击后 Enter）：
```text
(-0.00024239, -0.00005706)
(-0.00023831, -0.00003419)
(-0.00022617, -0.00001956)
(-0.00020448, -0.00001074)
(-0.00017037, -0.00000765)
```

### lane_35

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_35
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00027424, 0.00048279)
(-0.00027510, 0.00025480)
```

### lane_36

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_36
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00027510, 0.00025480)
(-0.00027630, 0.00012842)
```

### lane_37

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_37
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00027265, 0.00020183)
(0.00027318, 0.00050490)
```

### lane_38

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_38
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00027899, 0.00007752)
(0.00027265, 0.00020183)
```

### lane_39

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_39
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00013791, 0.00059210)
(-0.00012236, 0.00059060)
```

### lane_40

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_40
- 锚点（6 个，依次单击后 Enter）：
```text
(0.00027318, 0.00050490)
(0.00026564, 0.00054529)
(0.00025543, 0.00056079)
(0.00024222, 0.00057195)
(0.00019959, 0.00058752)
(0.00013791, 0.00059210)
```

### lane_41

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_41
- 锚点（8 个，依次单击后 Enter）：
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

## 多边形（56）

### parkingSpace_1

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00014604, -0.00007931)
(-0.00012362, -0.00007946)
(-0.00012327, -0.00002516)
(-0.00014572, -0.00002501)
```

### parkingSpace_2

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00012359, -0.00007946)
(-0.00010116, -0.00007961)
(-0.00010081, -0.00002531)
(-0.00012327, -0.00002516)
```

### parkingSpace_3

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00010113, -0.00007961)
(-0.00007871, -0.00007976)
(-0.00007835, -0.00002546)
(-0.00010081, -0.00002531)
```

### parkingSpace_4

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00007867, -0.00007976)
(-0.00005625, -0.00007990)
(-0.00005589, -0.00002561)
(-0.00007835, -0.00002546)
```

### parkingSpace_5

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00005618, -0.00007969)
(-0.00003375, -0.00007984)
(-0.00003340, -0.00002554)
(-0.00005586, -0.00002539)
```

### parkingSpace_6

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00009228, 0.00004471)
(0.00011471, 0.00004456)
(0.00011506, 0.00009886)
(0.00009260, 0.00009901)
```

### parkingSpace_7

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00006956, 0.00004433)
(0.00009199, 0.00004418)
(0.00009234, 0.00009848)
(0.00006988, 0.00009863)
```

### parkingSpace_8

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00004737, 0.00004474)
(0.00006979, 0.00004459)
(0.00007015, 0.00009889)
(0.00004769, 0.00009904)
```

### parkingSpace_9

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00002438, 0.00004462)
(0.00004681, 0.00004447)
(0.00004716, 0.00009877)
(0.00002470, 0.00009892)
```

### parkingSpace_10

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00000193, 0.00004477)
(0.00002435, 0.00004462)
(0.00002470, 0.00009892)
(0.00000225, 0.00009907)
```

### parkingSpace_11

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00002427, -0.00002491)
(0.00000184, -0.00002485)
(0.00000169, -0.00007917)
(0.00002415, -0.00007923)
```

### parkingSpace_12

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00004672, -0.00002498)
(0.00002429, -0.00002491)
(0.00002414, -0.00007923)
(0.00004661, -0.00007929)
```

### parkingSpace_13

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00006918, -0.00002504)
(0.00004675, -0.00002498)
(0.00004660, -0.00007929)
(0.00006907, -0.00007936)
```

### parkingSpace_14

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00009164, -0.00002510)
(0.00006921, -0.00002504)
(0.00006906, -0.00007936)
(0.00009152, -0.00007942)
```

### parkingSpace_15

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00011410, -0.00002516)
(0.00009167, -0.00002510)
(0.00009152, -0.00007942)
(0.00011398, -0.00007948)
```

### parkingSpace_16

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00012472, 0.00009962)
(-0.00014715, 0.00009968)
(-0.00014730, 0.00004536)
(-0.00012484, 0.00004530)
```

### parkingSpace_17

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00010227, 0.00009955)
(-0.00012469, 0.00009962)
(-0.00012485, 0.00004530)
(-0.00010238, 0.00004524)
```

### parkingSpace_18

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00007981, 0.00009949)
(-0.00010224, 0.00009955)
(-0.00010239, 0.00004524)
(-0.00007992, 0.00004518)
```

### parkingSpace_19

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00005735, 0.00009943)
(-0.00007978, 0.00009949)
(-0.00007993, 0.00004518)
(-0.00005747, 0.00004511)
```

### parkingSpace_20

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00003489, 0.00009937)
(-0.00005732, 0.00009943)
(-0.00005747, 0.00004511)
(-0.00003501, 0.00004505)
```

### parkingSpace_21

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00014614, -0.00014484)
(-0.00012371, -0.00014498)
(-0.00012336, -0.00009068)
(-0.00014582, -0.00009054)
```

### parkingSpace_22

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00012368, -0.00014498)
(-0.00010126, -0.00014513)
(-0.00010090, -0.00009083)
(-0.00012336, -0.00009068)
```

### parkingSpace_23

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00010122, -0.00014513)
(-0.00007880, -0.00014528)
(-0.00007844, -0.00009098)
(-0.00010090, -0.00009083)
```

### parkingSpace_24

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00007876, -0.00014528)
(-0.00005634, -0.00014543)
(-0.00005599, -0.00009113)
(-0.00007844, -0.00009098)
```

### parkingSpace_25

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00005631, -0.00014543)
(-0.00003388, -0.00014557)
(-0.00003353, -0.00009128)
(-0.00005599, -0.00009113)
```

### parkingSpace_26

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00002411, -0.00009116)
(0.00000169, -0.00009110)
(0.00000153, -0.00014541)
(0.00002400, -0.00014548)
```

### parkingSpace_27

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00004657, -0.00009122)
(0.00002414, -0.00009116)
(0.00002399, -0.00014548)
(0.00004646, -0.00014554)
```

### parkingSpace_28

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00006903, -0.00009128)
(0.00004660, -0.00009122)
(0.00004645, -0.00014554)
(0.00006891, -0.00014560)
```

### parkingSpace_29

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00009149, -0.00009135)
(0.00006906, -0.00009128)
(0.00006891, -0.00014560)
(0.00009137, -0.00014566)
```

### parkingSpace_30

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00011395, -0.00009141)
(0.00009152, -0.00009135)
(0.00009136, -0.00014566)
(0.00011383, -0.00014573)
```

### parkingSpace_31

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00012455, 0.00016366)
(-0.00014698, 0.00016373)
(-0.00014714, 0.00010941)
(-0.00012467, 0.00010935)
```

### parkingSpace_32

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00010210, 0.00016360)
(-0.00012453, 0.00016366)
(-0.00012468, 0.00010935)
(-0.00010221, 0.00010928)
```

### parkingSpace_33

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00007964, 0.00016354)
(-0.00010207, 0.00016360)
(-0.00010222, 0.00010928)
(-0.00007975, 0.00010922)
```

### parkingSpace_34

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00005718, 0.00016348)
(-0.00007961, 0.00016354)
(-0.00007976, 0.00010922)
(-0.00005730, 0.00010916)
```

### parkingSpace_35

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00003472, 0.00016341)
(-0.00005715, 0.00016348)
(-0.00005730, 0.00010916)
(-0.00003484, 0.00010910)
```

### parkingSpace_36

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00000197, 0.00011039)
(0.00002439, 0.00011025)
(0.00002474, 0.00016454)
(0.00000229, 0.00016469)
```

### parkingSpace_37

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00002443, 0.00011024)
(0.00004685, 0.00011010)
(0.00004720, 0.00016440)
(0.00002474, 0.00016454)
```

### parkingSpace_38

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00004688, 0.00011010)
(0.00006931, 0.00010995)
(0.00006966, 0.00016425)
(0.00004720, 0.00016440)
```

### parkingSpace_39

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00006934, 0.00010995)
(0.00009176, 0.00010980)
(0.00009212, 0.00016410)
(0.00006966, 0.00016425)
```

### parkingSpace_40

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00009180, 0.00010980)
(0.00011422, 0.00010965)
(0.00011457, 0.00016395)
(0.00009212, 0.00016410)
```

### parkingSpace_41

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00011670, 0.00023012)
(-0.00011675, 0.00025271)
(-0.00017072, 0.00025258)
(-0.00017067, 0.00022996)
```

### parkingSpace_42

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00006280, 0.00023025)
(-0.00006286, 0.00025283)
(-0.00011682, 0.00025271)
(-0.00011677, 0.00023009)
```

### parkingSpace_43

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00000890, 0.00023037)
(-0.00000896, 0.00025296)
(-0.00006293, 0.00025283)
(-0.00006287, 0.00023021)
```

### parkingSpace_44

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00004499, 0.00023050)
(0.00004494, 0.00025308)
(-0.00000903, 0.00025296)
(-0.00000897, 0.00023034)
```

### parkingSpace_45

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00009889, 0.00023062)
(0.00009884, 0.00025321)
(0.00004487, 0.00025308)
(0.00004492, 0.00023046)
```

### parkingSpace_46

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00015279, 0.00023075)
(0.00015274, 0.00025333)
(0.00009877, 0.00025321)
(0.00009882, 0.00023059)
```

### parkingSpace_47

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00016797, -0.00021358)
(-0.00016802, -0.00023618)
(-0.00011404, -0.00023630)
(-0.00011399, -0.00021367)
```

### parkingSpace_48

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00011407, -0.00021370)
(-0.00011412, -0.00023630)
(-0.00006014, -0.00023642)
(-0.00006009, -0.00021379)
```

### parkingSpace_49

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00006017, -0.00021382)
(-0.00006022, -0.00023642)
(-0.00000624, -0.00023654)
(-0.00000619, -0.00021391)
```

### parkingSpace_50

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-0.00000628, -0.00021394)
(-0.00000633, -0.00023654)
(0.00004766, -0.00023666)
(0.00004771, -0.00021403)
```

### parkingSpace_51

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00004762, -0.00021407)
(0.00004757, -0.00023666)
(0.00010156, -0.00023678)
(0.00010161, -0.00021415)
```

### parkingSpace_52

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00010152, -0.00021419)
(0.00010147, -0.00023678)
(0.00015546, -0.00023690)
(0.00015551, -0.00021427)
```

### parkingSpace_53

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00013655, -0.00002523)
(0.00011413, -0.00002516)
(0.00011397, -0.00007948)
(0.00013644, -0.00007954)
```

### parkingSpace_54

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00013640, -0.00009147)
(0.00011397, -0.00009141)
(0.00011382, -0.00014573)
(0.00013629, -0.00014579)
```

### parkingSpace_55

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00011425, 0.00010965)
(0.00013668, 0.00010951)
(0.00013703, 0.00016380)
(0.00011457, 0.00016395)
```

### parkingSpace_56

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00011474, 0.00004456)
(0.00013716, 0.00004441)
(0.00013752, 0.00009871)
(0.00011506, 0.00009886)
```

## Road 分组（41）

在 LayerTree 中按顺序点击 `+ Road` 创建 `road_1…`，多 section 用 Inspector 的 Add section，然后把对应 lane 行拖进 section：

- road_1：section_1: [lane_1]
- road_2：section_1: [lane_2]
- road_3：section_1: [lane_3]
- road_4：section_1: [lane_4]
- road_5：section_1: [lane_5]
- road_6：section_1: [lane_6]
- road_7：section_1: [lane_7]
- road_8：section_1: [lane_8]
- road_9：section_1: [lane_9]
- road_10：section_1: [lane_10]
- road_11：section_1: [lane_11]
- road_12：section_1: [lane_12]
- road_13：section_1: [lane_13]
- road_14：section_1: [lane_14]
- road_15：section_1: [lane_15]
- road_16：section_1: [lane_16]
- road_17：section_1: [lane_17]
- road_18：section_1: [lane_18]
- road_19：section_1: [lane_19]
- road_20：section_1: [lane_20]
- road_21：section_1: [lane_21]
- road_22：section_1: [lane_22]
- road_23：section_1: [lane_23]
- road_24：section_1: [lane_24]
- road_25：section_1: [lane_25]
- road_26：section_1: [lane_26]
- road_27：section_1: [lane_27]
- road_28：section_1: [lane_28]
- road_29：section_1: [lane_29]
- road_30：section_1: [lane_30]
- road_31：section_1: [lane_31]
- road_32：section_1: [lane_32]
- road_33：section_1: [lane_33]
- road_34：section_1: [lane_34]
- road_35：section_1: [lane_35]
- road_36：section_1: [lane_36]
- road_37：section_1: [lane_37]
- road_38：section_1: [lane_38]
- road_39：section_1: [lane_39]
- road_40：section_1: [lane_40]
- road_41：section_1: [lane_41]
