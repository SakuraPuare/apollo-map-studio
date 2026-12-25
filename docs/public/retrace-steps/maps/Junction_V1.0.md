# 地图 `Junction_V1.0` 逐实体重绘步骤（完整版）

- 源文件：`assets/map_data/Junction_V1.0/base_map.bin`
- 投影：`+proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs`（Local ENU (tmerc 原点 0,0)）
- 实体：lane 251 / road 232 / polygon 28 / line 21
- 抽稀：lane 点 26976 → 1252（容差 0.25 m）
- 配方：`tests/e2e/fixtures/draw-recipes/maps/Junction_V1.0.json`

## 通用操作

1. 打开空白工作区（Drawing 模式，Entities: 0）。
2. 关闭吸附/网格（避免点位被吸附改写）。
3. 将视野对准 bounds：西南 (0.00008582, -0.00347059)，东北 (0.00503296, 0.00152316)；大地图按实体逐个放大（见每条步骤）。
4. Lane：`element-lane` → 选宽度/方向/数量 → `draw-tool-lane-drawBezier` → 依次单击锚点 → `Enter`。
5. Polygon：`element-<type>` → `draw-tool-<type>-drawPolygon` → 依次单击顶点 → `Enter`。
6. Line：`element-<type>` → `draw-tool-<type>-drawPolyline` → 依次单击端点 → `Enter`。
7. 导出：`File → Export base_map txt` → Custom PROJ 粘贴上方投影 → Use this projection。
8. 回读：`File → Import Apollo Map` 导入导出 txt，核对状态栏 lane/road 计数。

## 车道（251）

### lane_1

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_1
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00028062, -0.00000215)
(0.00117775, -0.00000186)
```

### lane_2

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_2
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00117774, 0.00003082)
(0.00028061, 0.00003054)
```

### lane_3

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_3
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00191363, 0.00002774)
(0.00145830, 0.00002765)
```

### lane_4

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_4
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00145830, -0.00000413)
(0.00191363, -0.00000403)
```

### lane_5

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_5
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00130308, 0.00105438)
(0.00130160, 0.00014795)
```

### lane_6

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_6
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00133404, 0.00014790)
(0.00133551, 0.00105432)
```

### lane_7

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_7
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00130344, -0.00012357)
(0.00130394, -0.00102922)
```

### lane_8

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_8
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00133713, -0.00102920)
(0.00133663, -0.00012355)
```

### lane_9

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_9
- 锚点（7 个，依次单击后 Enter）：
```text
(0.00133663, -0.00012355)
(0.00134354, -0.00006918)
(0.00135249, -0.00004852)
(0.00136535, -0.00003201)
(0.00138231, -0.00001947)
(0.00140355, -0.00001076)
(0.00145830, -0.00000413)
```

### lane_10

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_10
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00133663, -0.00012355)
(0.00133404, 0.00014790)
```

### lane_11

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_11
- 锚点（9 个，依次单击后 Enter）：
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

### lane_12

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_12
- 锚点（7 个，依次单击后 Enter）：
```text
(0.00145830, 0.00002765)
(0.00140178, 0.00003448)
(0.00138035, 0.00004326)
(0.00136323, 0.00005581)
(0.00135023, 0.00007228)
(0.00134116, 0.00009283)
(0.00133404, 0.00014790)
```

### lane_13

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_13
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00145830, 0.00002765)
(0.00117774, 0.00003082)
```

### lane_14

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_14
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00145830, 0.00002765)
(0.00142024, 0.00002553)
(0.00138799, 0.00001907)
(0.00136132, 0.00000807)
(0.00133999, -0.00000767)
(0.00132377, -0.00002834)
(0.00131243, -0.00005414)
(0.00130573, -0.00008526)
(0.00130344, -0.00012357)
```

### lane_15

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_15
- 锚点（7 个，依次单击后 Enter）：
```text
(0.00117775, -0.00000186)
(0.00123673, -0.00000932)
(0.00125774, -0.00001833)
(0.00127454, -0.00003105)
(0.00128733, -0.00004764)
(0.00129629, -0.00006824)
(0.00130344, -0.00012357)
```

### lane_16

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_16
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00117775, -0.00000186)
(0.00145830, -0.00000413)
```

### lane_17

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_17
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00117775, -0.00000186)
(0.00121615, 0.00000024)
(0.00124867, 0.00000664)
(0.00127554, 0.00001752)
(0.00129703, 0.00003308)
(0.00131338, 0.00005350)
(0.00132483, 0.00007898)
(0.00133163, 0.00010970)
(0.00133404, 0.00014790)
```

### lane_18

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_18
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00130160, 0.00014795)
(0.00130344, -0.00012357)
```

### lane_19

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_19
- 锚点（7 个，依次单击后 Enter）：
```text
(0.00130160, 0.00014795)
(0.00129452, 0.00009469)
(0.00128543, 0.00007443)
(0.00127235, 0.00005821)
(0.00125509, 0.00004589)
(0.00123342, 0.00003732)
(0.00117774, 0.00003082)
```

### lane_20

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_20
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00130160, 0.00014795)
(0.00130406, 0.00010811)
(0.00131091, 0.00007728)
(0.00132241, 0.00005169)
(0.00133878, 0.00003115)
(0.00136024, 0.00001549)
(0.00138705, 0.00000451)
(0.00141941, -0.00000196)
(0.00145830, -0.00000413)
```

### lane_21

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_21
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00131640, -0.00193260)
(0.00131690, -0.00134057)
```

### lane_22

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_22
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00130394, -0.00102922)
(0.00131690, -0.00134057)
```

### lane_23

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_23
- 锚点（4 个，依次单击后 Enter）：
```text
(0.00131690, -0.00134057)
(0.00131940, -0.00125609)
(0.00133410, -0.00111868)
(0.00133713, -0.00102920)
```

### lane_24

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_24
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00118065, -0.00207663)
(0.00027762, -0.00207653)
```

### lane_25

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_25
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00145147, -0.00207579)
(0.00234990, -0.00207578)
```

### lane_26

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_26
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00131597, -0.00221190)
(0.00131781, -0.00311746)
```

### lane_27

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_27
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00131597, -0.00221190)
(0.00131400, -0.00217838)
(0.00130808, -0.00215000)
(0.00129801, -0.00212657)
(0.00128360, -0.00210789)
(0.00126655, -0.00209485)
(0.00124328, -0.00208467)
(0.00121506, -0.00207867)
(0.00118065, -0.00207663)
```

### lane_28

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_28
- 锚点（8 个，依次单击后 Enter）：
```text
(0.00131597, -0.00221190)
(0.00131783, -0.00217828)
(0.00132366, -0.00214978)
(0.00133368, -0.00212623)
(0.00134806, -0.00210742)
(0.00136701, -0.00209316)
(0.00139073, -0.00208326)
(0.00145147, -0.00207579)
```

### lane_29

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_29
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00131640, -0.00193260)
(0.00131857, -0.00197035)
(0.00132456, -0.00199946)
(0.00133453, -0.00202352)
(0.00134864, -0.00204276)
(0.00136706, -0.00205739)
(0.00138993, -0.00206763)
(0.00141743, -0.00207369)
(0.00145147, -0.00207579)
```

### lane_30

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_30
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00131640, -0.00193260)
(0.00131417, -0.00197053)
(0.00130815, -0.00199976)
(0.00129817, -0.00202394)
(0.00128406, -0.00204328)
(0.00126566, -0.00205800)
(0.00124282, -0.00206832)
(0.00121537, -0.00207445)
(0.00118065, -0.00207663)
```

### lane_31

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_31
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00131597, -0.00221190)
(0.00131640, -0.00193260)
```

### lane_32

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_32
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00145147, -0.00207579)
(0.00118065, -0.00207663)
```

### lane_33

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_33
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00235821, 0.00002783)
(0.00191363, 0.00002774)
```

### lane_34

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_34
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00191363, -0.00000403)
(0.00235822, -0.00000394)
```

### lane_35

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_35
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00280818, -0.00000216)
(0.00326028, -0.00000443)
```

### lane_36

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_36
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00326044, 0.00002806)
(0.00280834, 0.00003035)
```

### lane_37

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_36
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00326060, 0.00006054)
(0.00280851, 0.00006287)
```

### lane_38

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_35
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00280802, -0.00003468)
(0.00326012, -0.00003692)
```

### lane_39

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_37
- 锚点（4 个，依次单击后 Enter）：
```text
(0.00280851, 0.00006287)
(0.00267865, 0.00005786)
(0.00247956, 0.00003204)
(0.00235821, 0.00002783)
```

### lane_40

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_38
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00280834, 0.00003035)
(0.00235821, 0.00002783)
```

### lane_41

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_39
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00235822, -0.00000394)
(0.00280818, -0.00000216)
```

### lane_42

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_40
- 锚点（4 个，依次单击后 Enter）：
```text
(0.00235822, -0.00000394)
(0.00248737, -0.00000860)
(0.00268690, -0.00003069)
(0.00280802, -0.00003468)
```

### lane_43

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_41
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00349898, 0.00023728)
(0.00349766, 0.00114198)
```

### lane_44

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_42
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00346613, 0.00114193)
(0.00346746, 0.00023724)
```

### lane_45

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_41
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00353050, 0.00023733)
(0.00352918, 0.00114203)
```

### lane_46

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_42
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00343461, 0.00114188)
(0.00343593, 0.00023719)
```

### lane_47

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_43
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00370914, -0.00000445)
(0.00461101, -0.00000384)
```

### lane_48

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_44
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00461099, 0.00002695)
(0.00370912, 0.00002634)
```

### lane_49

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_44
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00461097, 0.00005773)
(0.00370910, 0.00005712)
```

### lane_50

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_43
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00370916, -0.00003523)
(0.00461103, -0.00003462)
```

### lane_51

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_45
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00350049, -0.00112467)
(0.00350118, -0.00021645)
```

### lane_52

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_46
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00346893, -0.00021643)
(0.00346823, -0.00112464)
```

### lane_53

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_46
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00343667, -0.00021640)
(0.00343597, -0.00112462)
```

### lane_54

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_45
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00353275, -0.00112469)
(0.00353344, -0.00021648)
```

### lane_55

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_47
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00350118, -0.00021645)
(0.00349898, 0.00023728)
```

### lane_56

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_48
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00350118, -0.00021645)
(0.00349784, -0.00015615)
(0.00348746, -0.00010507)
(0.00346970, -0.00006287)
(0.00344418, -0.00002917)
(0.00341277, -0.00000488)
(0.00337119, 0.00001339)
(0.00332081, 0.00002424)
(0.00326044, 0.00002806)
```

### lane_57

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_49
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00350118, -0.00021645)
(0.00349779, -0.00014758)
(0.00348731, -0.00008956)
(0.00346951, -0.00004185)
(0.00344412, -0.00000393)
(0.00341090, 0.00002474)
(0.00336958, 0.00004469)
(0.00331991, 0.00005644)
(0.00326060, 0.00006054)
```

### lane_58

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_50
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00353344, -0.00021648)
(0.00353605, -0.00017083)
(0.00354400, -0.00013234)
(0.00355752, -0.00010072)
(0.00357518, -0.00007737)
(0.00359802, -0.00005940)
(0.00362883, -0.00004571)
(0.00366620, -0.00003775)
(0.00370916, -0.00003523)
```

### lane_59

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_51
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00353344, -0.00021648)
(0.00353614, -0.00016230)
(0.00354349, -0.00011992)
(0.00355564, -0.00008480)
(0.00357424, -0.00005465)
(0.00359873, -0.00003201)
(0.00362925, -0.00001641)
(0.00366597, -0.00000738)
(0.00370914, -0.00000445)
```

### lane_60

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_52
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00370912, 0.00002634)
(0.00326044, 0.00002806)
```

### lane_61

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_53
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00370912, 0.00002634)
(0.00364951, 0.00002285)
(0.00359906, 0.00001222)
(0.00355741, -0.00000591)
(0.00352595, -0.00003015)
(0.00350039, -0.00006388)
(0.00348261, -0.00010617)
(0.00347224, -0.00015741)
(0.00346893, -0.00021643)
```

### lane_62

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_54
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00370912, 0.00002634)
(0.00364078, 0.00002276)
(0.00358328, 0.00001194)
(0.00353845, -0.00000514)
(0.00350053, -0.00003076)
(0.00347190, -0.00006437)
(0.00345207, -0.00010623)
(0.00344050, -0.00015660)
(0.00343667, -0.00021640)
```

### lane_63

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_55
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00370910, 0.00005712)
(0.00366445, 0.00005970)
(0.00362672, 0.00006770)
(0.00359563, 0.00008139)
(0.00357261, 0.00009931)
(0.00355481, 0.00012254)
(0.00354118, 0.00015394)
(0.00353316, 0.00019208)
(0.00353050, 0.00023733)
```

### lane_64

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_56
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00370910, 0.00005712)
(0.00365583, 0.00005978)
(0.00361115, 0.00006794)
(0.00357698, 0.00008061)
(0.00354763, 0.00009988)
(0.00352694, 0.00012317)
(0.00351130, 0.00015420)
(0.00350213, 0.00019160)
(0.00349898, 0.00023728)
```

### lane_65

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_57
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00343593, 0.00023719)
(0.00343334, 0.00019214)
(0.00342607, 0.00015687)
(0.00341266, 0.00012525)
(0.00339496, 0.00010192)
(0.00337195, 0.00008400)
(0.00334077, 0.00007044)
(0.00330286, 0.00006272)
(0.00326060, 0.00006054)
```

### lane_66

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_58
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00343593, 0.00023719)
(0.00343331, 0.00018350)
(0.00342593, 0.00014150)
(0.00341368, 0.00010669)
(0.00339489, 0.00007686)
(0.00337211, 0.00005587)
(0.00334172, 0.00004010)
(0.00330509, 0.00003097)
(0.00326044, 0.00002806)
```

### lane_67

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_59
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00346746, 0.00023724)
(0.00346893, -0.00021643)
```

### lane_68

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_60
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00346746, 0.00023724)
(0.00347098, 0.00017719)
(0.00348160, 0.00012637)
(0.00349967, 0.00008443)
(0.00352382, 0.00005275)
(0.00355740, 0.00002704)
(0.00359950, 0.00000918)
(0.00365047, -0.00000120)
(0.00370914, -0.00000445)
```

### lane_69

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_61
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00346746, 0.00023724)
(0.00347109, 0.00016871)
(0.00348194, 0.00011107)
(0.00349906, 0.00006615)
(0.00352470, 0.00002818)
(0.00355626, 0.00000092)
(0.00359770, -0.00001932)
(0.00364764, -0.00003120)
(0.00370916, -0.00003523)
```

### lane_70

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_62
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00326012, -0.00003692)
(0.00330465, -0.00003974)
(0.00334221, -0.00004795)
(0.00337306, -0.00006182)
(0.00339584, -0.00007990)
(0.00341336, -0.00010327)
(0.00342667, -0.00013483)
(0.00343434, -0.00017316)
(0.00343667, -0.00021640)
```

### lane_71

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_63
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00326012, -0.00003692)
(0.00331347, -0.00003986)
(0.00335521, -0.00004747)
(0.00338982, -0.00005991)
(0.00341952, -0.00007889)
(0.00344183, -0.00010384)
(0.00345720, -0.00013493)
(0.00346608, -0.00017234)
(0.00346893, -0.00021643)
```

### lane_72

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_64
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00326028, -0.00000443)
(0.00370914, -0.00000445)
```

### lane_73

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_65
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00326028, -0.00000443)
(0.00331972, -0.00000121)
(0.00337004, 0.00000932)
(0.00341158, 0.00002751)
(0.00344294, 0.00005194)
(0.00346708, 0.00008375)
(0.00348512, 0.00012597)
(0.00349564, 0.00017719)
(0.00349898, 0.00023728)
```

### lane_74

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_66
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00326028, -0.00000443)
(0.00332830, -0.00000116)
(0.00338556, 0.00000954)
(0.00343019, 0.00002670)
(0.00346791, 0.00005255)
(0.00349497, 0.00008444)
(0.00351502, 0.00012636)
(0.00352670, 0.00017690)
(0.00353050, 0.00023733)
```

### lane_75

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_67
- 锚点（4 个，依次单击后 Enter）：
```text
(0.00326028, -0.00000443)
(0.00338077, -0.00000839)
(0.00358260, -0.00003076)
(0.00370916, -0.00003523)
```

### lane_76

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_68
- 锚点（4 个，依次单击后 Enter）：
```text
(0.00350118, -0.00021645)
(0.00350459, -0.00009782)
(0.00352613, 0.00010532)
(0.00353050, 0.00023733)
```

### lane_77

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_69
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00370912, 0.00002634)
(0.00326060, 0.00006054)
```

### lane_78

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_70
- 锚点（4 个，依次单击后 Enter）：
```text
(0.00346746, 0.00023724)
(0.00346279, 0.00010429)
(0.00344036, -0.00009611)
(0.00343667, -0.00021640)
```

### lane_79

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_71
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00325130, -0.00205804)
(0.00281064, -0.00205834)
```

### lane_80

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_72
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00281066, -0.00208893)
(0.00325132, -0.00208864)
```

### lane_81

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_73
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00234990, -0.00207578)
(0.00281066, -0.00208893)
```

### lane_82

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_74
- 锚点（4 个，依次单击后 Enter）：
```text
(0.00281064, -0.00205834)
(0.00266967, -0.00206072)
(0.00246604, -0.00207336)
(0.00234990, -0.00207578)
```

### lane_83

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_75
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00347502, -0.00158381)
(0.00347628, -0.00179830)
```

### lane_84

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_76
- 锚点（4 个，依次单击后 Enter）：
```text
(0.00343597, -0.00112462)
(0.00344168, -0.00125476)
(0.00346994, -0.00145963)
(0.00347502, -0.00158381)
```

### lane_85

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_77
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00346823, -0.00112464)
(0.00347502, -0.00158381)
```

### lane_86

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_78
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00350702, -0.00179874)
(0.00350576, -0.00158330)
```

### lane_87

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_78
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00353776, -0.00179919)
(0.00353650, -0.00158289)
```

### lane_88

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_79
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00350576, -0.00158330)
(0.00350049, -0.00112467)
```

### lane_89

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_79
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00353650, -0.00158289)
(0.00353275, -0.00112469)
```

### lane_90

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_80
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00353821, -0.00314965)
(0.00353988, -0.00234876)
```

### lane_91

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_81
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00350763, -0.00234869)
(0.00350595, -0.00315022)
```

### lane_92

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_81
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00347537, -0.00234862)
(0.00347370, -0.00315078)
```

### lane_93

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_80
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00357047, -0.00314909)
(0.00357214, -0.00234883)
```

### lane_94

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_82
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00469698, -0.00206277)
(0.00379671, -0.00206010)
```

### lane_95

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_83
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00379662, -0.00209240)
(0.00469688, -0.00209508)
```

### lane_96

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_83
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00379653, -0.00212275)
(0.00469680, -0.00212543)
```

### lane_97

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_84
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00379671, -0.00206010)
(0.00373342, -0.00205573)
(0.00367976, -0.00204421)
(0.00363532, -0.00202514)
(0.00359972, -0.00199811)
(0.00357256, -0.00196270)
(0.00355344, -0.00191851)
(0.00354198, -0.00186513)
(0.00353776, -0.00179919)
```

### lane_98

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_85
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00379671, -0.00206010)
(0.00325130, -0.00205804)
```

### lane_99

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_86
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00379671, -0.00206010)
(0.00371715, -0.00206337)
(0.00364998, -0.00207536)
(0.00359462, -0.00209636)
(0.00355052, -0.00212664)
(0.00351711, -0.00216650)
(0.00349382, -0.00221622)
(0.00348010, -0.00227609)
(0.00347537, -0.00234862)
```

### lane_100

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_87
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00379671, -0.00206010)
(0.00372580, -0.00206331)
(0.00366564, -0.00207513)
(0.00361581, -0.00209594)
(0.00357592, -0.00212614)
(0.00354556, -0.00216612)
(0.00352433, -0.00221627)
(0.00351182, -0.00227697)
(0.00350763, -0.00234869)
```

### lane_101

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_88
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00379671, -0.00206010)
(0.00372508, -0.00205561)
(0.00366466, -0.00204385)
(0.00361492, -0.00202449)
(0.00357529, -0.00199723)
(0.00354524, -0.00196174)
(0.00352422, -0.00191771)
(0.00351167, -0.00186481)
(0.00350702, -0.00179874)
```

### lane_102

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_89
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00347628, -0.00179830)
(0.00347331, -0.00186347)
(0.00346346, -0.00191832)
(0.00344770, -0.00196097)
(0.00342387, -0.00199719)
(0.00339251, -0.00202452)
(0.00335341, -0.00204345)
(0.00330636, -0.00205447)
(0.00325130, -0.00205804)
```

### lane_103

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_90
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00347628, -0.00179830)
(0.00347537, -0.00234862)
```

### lane_104

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_91
- 锚点（4 个，依次单击后 Enter）：
```text
(0.00347628, -0.00179830)
(0.00348063, -0.00195126)
(0.00350328, -0.00219760)
(0.00350763, -0.00234869)
```

### lane_105

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_92
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00347628, -0.00179830)
(0.00348138, -0.00187234)
(0.00349532, -0.00193226)
(0.00351871, -0.00198206)
(0.00355215, -0.00202212)
(0.00359622, -0.00205281)
(0.00365152, -0.00207450)
(0.00371865, -0.00208758)
(0.00379662, -0.00209240)
```

### lane_106

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_93
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00347628, -0.00179830)
(0.00348111, -0.00187788)
(0.00349493, -0.00194531)
(0.00351821, -0.00200109)
(0.00355142, -0.00204573)
(0.00359503, -0.00207971)
(0.00364952, -0.00210354)
(0.00371535, -0.00211771)
(0.00379653, -0.00212275)
```

### lane_107

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_94
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00357214, -0.00234883)
(0.00357548, -0.00229233)
(0.00358547, -0.00224457)
(0.00360243, -0.00220523)
(0.00362495, -0.00217568)
(0.00365416, -0.00215294)
(0.00369298, -0.00213589)
(0.00374003, -0.00212594)
(0.00379653, -0.00212275)
```

### lane_108

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_95
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00357214, -0.00234883)
(0.00357562, -0.00228317)
(0.00358513, -0.00223106)
(0.00360088, -0.00218793)
(0.00362465, -0.00215147)
(0.00365591, -0.00212418)
(0.00369487, -0.00210557)
(0.00374177, -0.00209514)
(0.00379662, -0.00209240)
```

### lane_109

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_96
- 锚点（4 个，依次单击后 Enter）：
```text
(0.00353988, -0.00234876)
(0.00353535, -0.00219783)
(0.00351157, -0.00195154)
(0.00350702, -0.00179874)
```

### lane_110

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_97
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00353988, -0.00234876)
(0.00353776, -0.00179919)
```

### lane_111

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_98
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00325132, -0.00208864)
(0.00330601, -0.00209214)
(0.00335265, -0.00210306)
(0.00339145, -0.00212190)
(0.00342263, -0.00214915)
(0.00344639, -0.00218533)
(0.00346218, -0.00222798)
(0.00347217, -0.00228291)
(0.00347537, -0.00234862)
```

### lane_112

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_99
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00325132, -0.00208864)
(0.00331469, -0.00209228)
(0.00336840, -0.00210353)
(0.00341280, -0.00212276)
(0.00344824, -0.00215034)
(0.00347382, -0.00218440)
(0.00349288, -0.00222930)
(0.00350403, -0.00228365)
(0.00350763, -0.00234869)
```

### lane_113

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_100
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00325132, -0.00208864)
(0.00332263, -0.00208446)
(0.00338300, -0.00207173)
(0.00343281, -0.00205006)
(0.00347073, -0.00202083)
(0.00349983, -0.00198283)
(0.00352133, -0.00193297)
(0.00353384, -0.00187260)
(0.00353776, -0.00179919)
```

### lane_114

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_101
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00325132, -0.00208864)
(0.00331415, -0.00208461)
(0.00336765, -0.00207224)
(0.00341206, -0.00205102)
(0.00344766, -0.00202043)
(0.00347469, -0.00197994)
(0.00349263, -0.00193199)
(0.00350372, -0.00187075)
(0.00350702, -0.00179874)
```

### lane_115

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_102
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00325132, -0.00208864)
(0.00379662, -0.00209240)
```

### lane_116

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_103
- 锚点（4 个，依次单击后 Enter）：
```text
(0.00325132, -0.00208864)
(0.00340709, -0.00209366)
(0.00365115, -0.00211850)
(0.00379653, -0.00212275)
```

### lane_117

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_104
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00353988, -0.00234876)
(0.00353597, -0.00227719)
(0.00352364, -0.00221649)
(0.00350249, -0.00216627)
(0.00347212, -0.00212611)
(0.00343212, -0.00209561)
(0.00338209, -0.00207437)
(0.00332163, -0.00206198)
(0.00325130, -0.00205804)
```

### lane_118

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_105
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00013626, -0.00191112)
(0.00013454, -0.00137724)
```

### lane_119

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_106
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00013448, -0.00221002)
(0.00013560, -0.00271385)
```

### lane_120

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_107
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00027762, -0.00207653)
(0.00024122, -0.00207400)
(0.00021270, -0.00206695)
(0.00018891, -0.00205504)
(0.00016973, -0.00203795)
(0.00015500, -0.00201535)
(0.00014461, -0.00198692)
(0.00013841, -0.00195234)
(0.00013626, -0.00191112)
```

### lane_121

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_108
- 锚点（8 个，依次单击后 Enter）：
```text
(0.00027762, -0.00207653)
(0.00021273, -0.00208405)
(0.00018814, -0.00209369)
(0.00016847, -0.00210743)
(0.00015350, -0.00212542)
(0.00014301, -0.00214782)
(0.00013675, -0.00217476)
(0.00013448, -0.00221002)
```

### lane_122

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_109
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00013448, -0.00221002)
(0.00013626, -0.00191112)
```

### lane_123

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_110
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00013425, -0.00008906)
(0.00012492, -0.00084057)
```

### lane_124

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_111
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00015749, -0.00084130)
(0.00016683, -0.00008947)
```

### lane_125

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_112
- 锚点（3 个，依次单击后 Enter）：
```text
(0.00013454, -0.00137724)
(0.00015111, -0.00109779)
(0.00015749, -0.00084130)
```

### lane_126

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_113
- 锚点（3 个，依次单击后 Enter）：
```text
(0.00012492, -0.00084057)
(0.00012484, -0.00109810)
(0.00013454, -0.00137724)
```

### lane_127

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_114
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00016611, 0.00015048)
(0.00016450, 0.00069071)
```

### lane_128

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_115
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00013192, 0.00069061)
(0.00013354, 0.00014989)
```

### lane_129

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_116
- 锚点（7 个，依次单击后 Enter）：
```text
(0.00028061, 0.00003054)
(0.00022745, 0.00003770)
(0.00020743, 0.00004699)
(0.00019311, 0.00005867)
(0.00018196, 0.00007373)
(0.00017304, 0.00009490)
(0.00016611, 0.00015048)
```

### lane_130

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_117
- 锚点（8 个，依次单击后 Enter）：
```text
(0.00028061, 0.00003054)
(0.00021203, 0.00002322)
(0.00018891, 0.00001502)
(0.00016843, 0.00000217)
(0.00015439, -0.00001284)
(0.00014335, -0.00003348)
(0.00013676, -0.00005839)
(0.00013425, -0.00008906)
```

### lane_131

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_118
- 锚点（5 个，依次单击后 Enter）：
```text
(0.00016683, -0.00008947)
(0.00017374, -0.00004909)
(0.00019323, -0.00002288)
(0.00022751, -0.00000741)
(0.00028062, -0.00000215)
```

### lane_132

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_119
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00013354, 0.00014989)
(0.00013425, -0.00008906)
```

### lane_133

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_120
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00013354, 0.00014989)
(0.00013577, 0.00011179)
(0.00014236, 0.00007965)
(0.00015353, 0.00005321)
(0.00016782, 0.00003391)
(0.00018829, 0.00001767)
(0.00021394, 0.00000642)
(0.00024499, -0.00000011)
(0.00028062, -0.00000215)
```

### lane_134

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_121
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00016683, -0.00008947)
(0.00016611, 0.00015048)
```

### lane_135

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_122
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00492116, -0.00133568)
(0.00492430, -0.00180127)
```

### lane_136

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_123
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00491732, -0.00020678)
(0.00491722, -0.00042432)
```

### lane_137

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_124
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00491824, -0.00065936)
(0.00491992, -0.00104767)
```

### lane_138

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_125
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00495672, -0.00180127)
(0.00495358, -0.00133566)
```

### lane_139

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_125
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00498913, -0.00180104)
(0.00498599, -0.00133544)
```

### lane_140

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_126
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00494964, -0.00042418)
(0.00494974, -0.00020678)
```

### lane_141

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_126
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00498205, -0.00042419)
(0.00498216, -0.00020678)
```

### lane_142

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_123
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00488491, -0.00020678)
(0.00488480, -0.00042430)
```

### lane_143

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_127
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00495233, -0.00104767)
(0.00495066, -0.00065957)
```

### lane_144

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_128
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00497056, -0.00274546)
(0.00497091, -0.00236477)
```

### lane_145

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_129
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00493846, -0.00236323)
(0.00493811, -0.00274371)
```

### lane_146

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_130
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00469680, -0.00212543)
(0.00475746, -0.00212905)
(0.00480864, -0.00213976)
(0.00485072, -0.00215790)
(0.00488237, -0.00218205)
(0.00490663, -0.00221337)
(0.00492469, -0.00225481)
(0.00493516, -0.00230500)
(0.00493846, -0.00236323)
```

### lane_147

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_131
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00469688, -0.00209508)
(0.00475688, -0.00209902)
(0.00480778, -0.00211082)
(0.00484986, -0.00213097)
(0.00488178, -0.00215812)
(0.00490635, -0.00219360)
(0.00492463, -0.00224072)
(0.00493523, -0.00229815)
(0.00493846, -0.00236323)
```

### lane_148

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_132
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00469688, -0.00209508)
(0.00476295, -0.00209087)
(0.00481627, -0.00207833)
(0.00486066, -0.00205698)
(0.00489633, -0.00202632)
(0.00492354, -0.00198587)
(0.00494251, -0.00193512)
(0.00495349, -0.00187359)
(0.00495672, -0.00180127)
```

### lane_149

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_133
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00469688, -0.00209508)
(0.00477171, -0.00209078)
(0.00483197, -0.00207800)
(0.00488187, -0.00205636)
(0.00492178, -0.00202549)
(0.00495210, -0.00198504)
(0.00497318, -0.00193462)
(0.00498540, -0.00187388)
(0.00498913, -0.00180104)
```

### lane_150

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_134
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00497091, -0.00236477)
(0.00498913, -0.00180104)
```

### lane_151

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_135
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00497091, -0.00236477)
(0.00496708, -0.00228997)
(0.00495522, -0.00222681)
(0.00493503, -0.00217475)
(0.00490618, -0.00213329)
(0.00486836, -0.00210188)
(0.00482126, -0.00208001)
(0.00476454, -0.00206715)
(0.00469698, -0.00206277)
```

### lane_152

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_136
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00492430, -0.00180127)
(0.00492145, -0.00186599)
(0.00491182, -0.00192067)
(0.00489522, -0.00196573)
(0.00487145, -0.00200164)
(0.00484032, -0.00202885)
(0.00480164, -0.00204781)
(0.00475520, -0.00205896)
(0.00469698, -0.00206277)
```

### lane_153

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_137
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00492430, -0.00180127)
(0.00493846, -0.00236323)
```

### lane_154

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_138
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00497091, -0.00236477)
(0.00495672, -0.00180127)
```

### lane_155

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_139
- 锚点（4 个，依次单击后 Enter）：
```text
(0.00498599, -0.00133544)
(0.00498167, -0.00125862)
(0.00495779, -0.00113300)
(0.00495233, -0.00104767)
```

### lane_156

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_140
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00495358, -0.00133566)
(0.00495233, -0.00104767)
```

### lane_157

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_141
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00491992, -0.00104767)
(0.00492116, -0.00133568)
```

### lane_158

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_142
- 锚点（4 个，依次单击后 Enter）：
```text
(0.00495066, -0.00065957)
(0.00495538, -0.00059033)
(0.00497834, -0.00048682)
(0.00498205, -0.00042419)
```

### lane_159

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_143
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00495066, -0.00065957)
(0.00494964, -0.00042418)
```

### lane_160

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_144
- 锚点（4 个，依次单击后 Enter）：
```text
(0.00488480, -0.00042430)
(0.00488998, -0.00049355)
(0.00491416, -0.00059688)
(0.00491824, -0.00065936)
```

### lane_161

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_145
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00491722, -0.00042432)
(0.00491824, -0.00065936)
```

### lane_162

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_146
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00492337, 0.00069052)
(0.00492339, 0.00023012)
```

### lane_163

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_147
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00495539, 0.00023012)
(0.00495537, 0.00069052)
```

### lane_164

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_146
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00489139, 0.00069051)
(0.00489141, 0.00023012)
```

### lane_165

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_147
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00498737, 0.00023128)
(0.00498736, 0.00069052)
```

### lane_166

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_148
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00461103, -0.00003462)
(0.00467849, -0.00003692)
(0.00473834, -0.00004457)
(0.00478388, -0.00005662)
(0.00482204, -0.00007472)
(0.00485032, -0.00009824)
(0.00486962, -0.00012721)
(0.00488129, -0.00016399)
(0.00488491, -0.00020678)
```

### lane_167

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_149
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00461103, -0.00003462)
(0.00468676, -0.00003689)
(0.00475348, -0.00004440)
(0.00480429, -0.00005624)
(0.00484658, -0.00007390)
(0.00487792, -0.00009676)
(0.00490037, -0.00012663)
(0.00491307, -0.00016232)
(0.00491732, -0.00020678)
```

### lane_168

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_150
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00461101, -0.00000384)
(0.00469488, -0.00000065)
(0.00476872, 0.00000949)
(0.00482873, 0.00002667)
(0.00487587, 0.00005097)
(0.00491111, 0.00008244)
(0.00493639, 0.00012330)
(0.00495078, 0.00017225)
(0.00495539, 0.00023012)
```

### lane_169

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_151
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00461101, -0.00000384)
(0.00470702, -0.00000034)
(0.00478673, 0.00001005)
(0.00485129, 0.00002736)
(0.00490186, 0.00005162)
(0.00493957, 0.00008286)
(0.00496656, 0.00012311)
(0.00498204, 0.00017110)
(0.00498737, 0.00023128)
```

### lane_170

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_152
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00494974, -0.00020678)
(0.00495539, 0.00023012)
```

### lane_171

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_153
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00494974, -0.00020678)
(0.00494521, -0.00014893)
(0.00493080, -0.00009945)
(0.00490687, -0.00006004)
(0.00487203, -0.00002807)
(0.00482529, -0.00000347)
(0.00476901, 0.00001316)
(0.00469633, 0.00002362)
(0.00461099, 0.00002695)
```

### lane_172

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_154
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00494974, -0.00020678)
(0.00494494, -0.00014031)
(0.00493076, -0.00008616)
(0.00490639, -0.00004091)
(0.00487102, -0.00000440)
(0.00482385, 0.00002355)
(0.00476721, 0.00004236)
(0.00469466, 0.00005407)
(0.00461097, 0.00005773)
```

### lane_173

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_152
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00498216, -0.00020678)
(0.00498737, 0.00023128)
```

### lane_174

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_155
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00492339, 0.00023012)
(0.00491732, -0.00020678)
```

### lane_175

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_156
- 锚点（4 个，依次单击后 Enter）：
```text
(0.00492339, 0.00023012)
(0.00491902, 0.00011730)
(0.00489104, -0.00007582)
(0.00488491, -0.00020678)
```

### lane_176

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_157
- 锚点（4 个，依次单击后 Enter）：
```text
(0.00498216, -0.00020678)
(0.00497808, -0.00007834)
(0.00495853, 0.00011550)
(0.00495539, 0.00023012)
```

### lane_177

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_158
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00489141, 0.00023012)
(0.00488782, 0.00018785)
(0.00487632, 0.00015155)
(0.00485582, 0.00012122)
(0.00482733, 0.00009809)
(0.00478899, 0.00008019)
(0.00473989, 0.00006752)
(0.00468328, 0.00006036)
(0.00461097, 0.00005773)
```

### lane_178

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_159
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00489141, 0.00023012)
(0.00488749, 0.00017924)
(0.00487516, 0.00013589)
(0.00485497, 0.00010176)
(0.00482573, 0.00007415)
(0.00478669, 0.00005296)
(0.00474032, 0.00003880)
(0.00468012, 0.00002980)
(0.00461099, 0.00002695)
```

### lane_179

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_160
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00084047, -0.00340111)
(0.00039367, -0.00339736)
```

### lane_180

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_161
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00039454, -0.00343431)
(0.00083872, -0.00343803)
```

### lane_181

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_162
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00013560, -0.00271385)
(0.00013755, -0.00314264)
```

### lane_182

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_163
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00039367, -0.00339736)
(0.00032838, -0.00339306)
(0.00027617, -0.00338189)
(0.00023294, -0.00336343)
(0.00019830, -0.00333731)
(0.00017184, -0.00330317)
(0.00015236, -0.00325801)
(0.00014147, -0.00320621)
(0.00013755, -0.00314264)
```

### lane_183

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_164
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00013755, -0.00314264)
(0.00014166, -0.00321659)
(0.00015271, -0.00327577)
(0.00017219, -0.00332700)
(0.00019845, -0.00336570)
(0.00023255, -0.00339523)
(0.00027722, -0.00341700)
(0.00033124, -0.00342982)
(0.00039454, -0.00343431)
```

### lane_184

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_165
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00328929, -0.00342165)
(0.00159065, -0.00340740)
```

### lane_185

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_166
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00159005, -0.00344433)
(0.00328818, -0.00345858)
```

### lane_186

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_167
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00159065, -0.00340740)
(0.00084047, -0.00340111)
```

### lane_187

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_168
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00083872, -0.00343803)
(0.00159005, -0.00344433)
```

### lane_188

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_169
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00159065, -0.00340740)
(0.00152376, -0.00340293)
(0.00146701, -0.00339040)
(0.00142000, -0.00336930)
(0.00138236, -0.00333914)
(0.00135370, -0.00329942)
(0.00133364, -0.00324965)
(0.00132180, -0.00318932)
(0.00131781, -0.00311746)
```

### lane_189

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_170
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00131781, -0.00311746)
(0.00132180, -0.00319849)
(0.00133361, -0.00326667)
(0.00135350, -0.00332269)
(0.00138175, -0.00336722)
(0.00141863, -0.00340096)
(0.00146440, -0.00342459)
(0.00152219, -0.00343924)
(0.00159005, -0.00344433)
```

### lane_190

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_171
- 锚点（10 个，依次单击后 Enter）：
```text
(0.00131781, -0.00311746)
(0.00131124, -0.00319047)
(0.00129176, -0.00324891)
(0.00127663, -0.00327460)
(0.00125763, -0.00329794)
(0.00120924, -0.00333627)
(0.00114410, -0.00336577)
(0.00106068, -0.00338643)
(0.00096163, -0.00339792)
(0.00084047, -0.00340111)
```

### lane_191

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_172
- 锚点（11 个，依次单击后 Enter）：
```text
(0.00083872, -0.00343803)
(0.00095674, -0.00343449)
(0.00105908, -0.00342106)
(0.00114231, -0.00339765)
(0.00120774, -0.00336422)
(0.00123419, -0.00334373)
(0.00125668, -0.00332073)
(0.00127538, -0.00329520)
(0.00129139, -0.00326503)
(0.00131128, -0.00319846)
(0.00131781, -0.00311746)
```

### lane_192

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_173
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00471919, -0.00343365)
(0.00380467, -0.00342597)
```

### lane_193

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_174
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00380467, -0.00346291)
(0.00471944, -0.00347059)
```

### lane_194

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_175
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00380467, -0.00342597)
(0.00328929, -0.00342165)
```

### lane_195

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_176
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00328818, -0.00345858)
(0.00380467, -0.00346291)
```

### lane_196

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_177
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00380467, -0.00342597)
(0.00374440, -0.00342135)
(0.00369603, -0.00340904)
(0.00365592, -0.00338843)
(0.00362538, -0.00336082)
(0.00360061, -0.00332243)
(0.00358412, -0.00327701)
(0.00357377, -0.00321866)
(0.00357047, -0.00314909)
```

### lane_197

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_178
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00380467, -0.00342597)
(0.00373853, -0.00342158)
(0.00368256, -0.00340931)
(0.00363635, -0.00338872)
(0.00359953, -0.00335936)
(0.00357294, -0.00332307)
(0.00355326, -0.00327538)
(0.00354182, -0.00321763)
(0.00353821, -0.00314965)
```

### lane_198

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_179
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00350595, -0.00315022)
(0.00350267, -0.00321839)
(0.00349304, -0.00327562)
(0.00347693, -0.00332249)
(0.00345421, -0.00335958)
(0.00342474, -0.00338746)
(0.00338838, -0.00340672)
(0.00334222, -0.00341835)
(0.00328929, -0.00342165)
```

### lane_199

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_180
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00347370, -0.00315078)
(0.00347117, -0.00321588)
(0.00346319, -0.00327411)
(0.00344972, -0.00332149)
(0.00343071, -0.00335878)
(0.00340612, -0.00338669)
(0.00337383, -0.00340691)
(0.00333514, -0.00341827)
(0.00328929, -0.00342165)
```

### lane_200

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_181
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00328818, -0.00345858)
(0.00334939, -0.00345480)
(0.00340167, -0.00344189)
(0.00344520, -0.00341913)
(0.00347863, -0.00338774)
(0.00350563, -0.00334372)
(0.00352368, -0.00329084)
(0.00353449, -0.00322656)
(0.00353821, -0.00314965)
```

### lane_201

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_182
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00328818, -0.00345858)
(0.00335805, -0.00345470)
(0.00341742, -0.00344143)
(0.00346658, -0.00341820)
(0.00350421, -0.00338631)
(0.00353314, -0.00334441)
(0.00355364, -0.00329199)
(0.00356598, -0.00322860)
(0.00357047, -0.00314909)
```

### lane_202

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_183
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00493811, -0.00274371)
(0.00493678, -0.00324943)
```

### lane_203

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_184
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00496867, -0.00324952)
(0.00497056, -0.00274546)
```

### lane_204

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_185
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00471944, -0.00347059)
(0.00478295, -0.00346770)
(0.00483338, -0.00345850)
(0.00487517, -0.00344282)
(0.00491055, -0.00341884)
(0.00493578, -0.00338916)
(0.00495447, -0.00334985)
(0.00496485, -0.00330532)
(0.00496867, -0.00324952)
```

### lane_205

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_186
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00493678, -0.00324943)
(0.00493352, -0.00329624)
(0.00492442, -0.00333347)
(0.00490773, -0.00336660)
(0.00488526, -0.00339136)
(0.00485574, -0.00341031)
(0.00481879, -0.00342359)
(0.00477401, -0.00343132)
(0.00471919, -0.00343365)
```

### lane_206

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_187
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00310292, 0.00151385)
(0.00172899, 0.00152316)
```

### lane_207

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_188
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00172964, 0.00148605)
(0.00310223, 0.00147671)
```

### lane_208

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_189
- 锚点（11 个，依次单击后 Enter）：
```text
(0.00133551, 0.00105432)
(0.00134129, 0.00116162)
(0.00135855, 0.00125224)
(0.00138768, 0.00132691)
(0.00140683, 0.00135848)
(0.00142910, 0.00138634)
(0.00145455, 0.00141056)
(0.00148322, 0.00143125)
(0.00155045, 0.00146236)
(0.00163120, 0.00148039)
(0.00172964, 0.00148605)
```

### lane_209

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_190
- 锚点（13 个，依次单击后 Enter）：
```text
(0.00172899, 0.00152316)
(0.00162388, 0.00151719)
(0.00153453, 0.00149717)
(0.00149682, 0.00148219)
(0.00146263, 0.00146362)
(0.00143192, 0.00144138)
(0.00140463, 0.00141535)
(0.00138071, 0.00138546)
(0.00136010, 0.00135160)
(0.00134276, 0.00131368)
(0.00132862, 0.00127160)
(0.00130935, 0.00117103)
(0.00130308, 0.00105438)
```

### lane_210

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_191
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00310223, 0.00147671)
(0.00319307, 0.00147135)
(0.00326959, 0.00145635)
(0.00333247, 0.00143130)
(0.00338057, 0.00139747)
(0.00341871, 0.00135153)
(0.00344524, 0.00129433)
(0.00346081, 0.00122544)
(0.00346613, 0.00114193)
```

### lane_211

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_192
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00310223, 0.00147671)
(0.00318449, 0.00147150)
(0.00325408, 0.00145675)
(0.00331152, 0.00143194)
(0.00335733, 0.00139657)
(0.00339074, 0.00135237)
(0.00341529, 0.00129484)
(0.00342974, 0.00122523)
(0.00343461, 0.00114188)
```

### lane_212

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_193
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00349766, 0.00114198)
(0.00349184, 0.00123501)
(0.00347504, 0.00131103)
(0.00344655, 0.00137419)
(0.00340571, 0.00142499)
(0.00335181, 0.00146388)
(0.00328418, 0.00149134)
(0.00320213, 0.00150783)
(0.00310292, 0.00151385)
```

### lane_213

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_194
- 锚点（10 个，依次单击后 Enter）：
```text
(0.00352918, 0.00114203)
(0.00352311, 0.00123393)
(0.00350454, 0.00131199)
(0.00347392, 0.00137457)
(0.00345284, 0.00140223)
(0.00342995, 0.00142506)
(0.00337177, 0.00146385)
(0.00329855, 0.00149132)
(0.00320942, 0.00150786)
(0.00310292, 0.00151385)
```

### lane_214

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_195
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00459608, 0.00151681)
(0.00390006, 0.00151920)
```

### lane_215

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_196
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00490950, 0.00129322)
(0.00490960, 0.00106562)
```

### lane_216

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_197
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00390006, 0.00147612)
(0.00459593, 0.00147373)
```

### lane_217

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_198
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00494504, 0.00106369)
(0.00494499, 0.00129322)
```

### lane_218

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_199
- 锚点（4 个，依次单击后 Enter）：
```text
(0.00498736, 0.00069052)
(0.00498068, 0.00080204)
(0.00494987, 0.00096698)
(0.00494504, 0.00106369)
```

### lane_219

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_200
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00495537, 0.00069052)
(0.00494504, 0.00106369)
```

### lane_220

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_201
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00490960, 0.00106562)
(0.00492337, 0.00069052)
```

### lane_221

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_202
- 锚点（4 个，依次单击后 Enter）：
```text
(0.00490960, 0.00106562)
(0.00490688, 0.00095621)
(0.00489351, 0.00078884)
(0.00489139, 0.00069051)
```

### lane_222

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_203
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00494499, 0.00129322)
(0.00494018, 0.00134957)
(0.00492574, 0.00139562)
(0.00490045, 0.00143417)
(0.00486513, 0.00146398)
(0.00481776, 0.00148709)
(0.00475728, 0.00150357)
(0.00468260, 0.00151346)
(0.00459608, 0.00151681)
```

### lane_223

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_204
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00459593, 0.00147373)
(0.00467483, 0.00147095)
(0.00474039, 0.00146320)
(0.00479359, 0.00145047)
(0.00483756, 0.00143156)
(0.00486996, 0.00140705)
(0.00489195, 0.00137695)
(0.00490518, 0.00133910)
(0.00490950, 0.00129322)
```

### lane_224

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_205
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00310223, 0.00147671)
(0.00390006, 0.00147612)
```

### lane_225

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_206
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00390006, 0.00151920)
(0.00310292, 0.00151385)
```

### lane_226

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_207
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00352918, 0.00114203)
(0.00353440, 0.00122557)
(0.00355081, 0.00129643)
(0.00357775, 0.00135287)
(0.00361627, 0.00139827)
(0.00366700, 0.00143298)
(0.00373057, 0.00145731)
(0.00380761, 0.00147158)
(0.00390006, 0.00147612)
```

### lane_227

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=2.7778
- 所属 road：road_208
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00349766, 0.00114198)
(0.00350313, 0.00122450)
(0.00352039, 0.00129482)
(0.00355033, 0.00135321)
(0.00359191, 0.00139837)
(0.00364683, 0.00143300)
(0.00371588, 0.00145734)
(0.00379985, 0.00147163)
(0.00390006, 0.00147612)
```

### lane_228

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_209
- 锚点（11 个，依次单击后 Enter）：
```text
(0.00390006, 0.00151920)
(0.00379084, 0.00151398)
(0.00370199, 0.00149806)
(0.00362855, 0.00147115)
(0.00359629, 0.00145276)
(0.00356787, 0.00143129)
(0.00352351, 0.00138101)
(0.00350573, 0.00135027)
(0.00349137, 0.00131627)
(0.00347253, 0.00123833)
(0.00346613, 0.00114193)
```

### lane_229

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_210
- 锚点（12 个，依次单击后 Enter）：
```text
(0.00390006, 0.00151920)
(0.00378234, 0.00151396)
(0.00368675, 0.00149796)
(0.00360799, 0.00147098)
(0.00357464, 0.00145329)
(0.00354320, 0.00143119)
(0.00351774, 0.00140759)
(0.00349448, 0.00137909)
(0.00347641, 0.00134946)
(0.00346082, 0.00131443)
(0.00344120, 0.00123692)
(0.00343461, 0.00114188)
```

### lane_230

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_211
- 锚点（17 个，依次单击后 Enter）：
```text
(0.00172899, 0.00152316)
(0.00151688, 0.00152158)
(0.00132291, 0.00151384)
(0.00114641, 0.00149997)
(0.00098670, 0.00148002)
(0.00084311, 0.00145400)
(0.00071196, 0.00142108)
(0.00059631, 0.00138185)
(0.00049315, 0.00133517)
(0.00040666, 0.00128330)
(0.00033185, 0.00122373)
(0.00026890, 0.00115605)
(0.00021894, 0.00108163)
(0.00018037, 0.00099854)
(0.00015315, 0.00090634)
(0.00013709, 0.00080461)
(0.00013192, 0.00069061)
```

### lane_231

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_212
- 锚点（17 个，依次单击后 Enter）：
```text
(0.00016450, 0.00069071)
(0.00016957, 0.00080013)
(0.00018528, 0.00089754)
(0.00021193, 0.00098576)
(0.00024971, 0.00106523)
(0.00029869, 0.00113637)
(0.00036045, 0.00120106)
(0.00043390, 0.00125795)
(0.00051883, 0.00130745)
(0.00061763, 0.00135099)
(0.00073101, 0.00138853)
(0.00085972, 0.00142004)
(0.00100067, 0.00144491)
(0.00115757, 0.00146399)
(0.00133110, 0.00147722)
(0.00152194, 0.00148458)
(0.00172964, 0.00148605)
```

### lane_232

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_213
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00350595, -0.00315022)
(0.00350994, -0.00322663)
(0.00352251, -0.00329139)
(0.00354408, -0.00334500)
(0.00357506, -0.00338794)
(0.00361587, -0.00342071)
(0.00366691, -0.00344379)
(0.00372861, -0.00345768)
(0.00380467, -0.00346291)
```

### lane_233

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=2.7778
- 所属 road：road_214
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00347370, -0.00315078)
(0.00347839, -0.00322915)
(0.00349238, -0.00329275)
(0.00351624, -0.00334565)
(0.00355056, -0.00338822)
(0.00359589, -0.00342085)
(0.00365282, -0.00344391)
(0.00372191, -0.00345780)
(0.00380467, -0.00346291)
```

### lane_234

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=2.7778
- 所属 road：road_215
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00357214, -0.00234883)
(0.00357024, -0.00232583)
(0.00356446, -0.00230823)
(0.00355345, -0.00229407)
(0.00354024, -0.00228889)
(0.00352698, -0.00229300)
(0.00351580, -0.00230670)
(0.00350981, -0.00232478)
(0.00350763, -0.00234869)
```

### lane_235

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=2.7778
- 所属 road：road_216
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00492430, -0.00180127)
(0.00492626, -0.00182209)
(0.00493199, -0.00183765)
(0.00494283, -0.00184974)
(0.00495586, -0.00185370)
(0.00496902, -0.00184959)
(0.00498026, -0.00183747)
(0.00498649, -0.00182204)
(0.00498913, -0.00180104)
```

### lane_236

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_217
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00131690, -0.00134057)
(0.00131640, -0.00193260)
```

### lane_237

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_218
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00027762, -0.00207653)
(0.00118065, -0.00207663)
```

### lane_238

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_219
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00234990, -0.00207578)
(0.00145147, -0.00207579)
```

### lane_239

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_220
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00131781, -0.00311746)
(0.00131597, -0.00221190)
```

### lane_240

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_221
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00118065, -0.00207663)
(0.00121416, -0.00207855)
(0.00124253, -0.00208444)
(0.00126594, -0.00209449)
(0.00128462, -0.00210891)
(0.00129766, -0.00212596)
(0.00130784, -0.00214925)
(0.00131388, -0.00217748)
(0.00131597, -0.00221190)
```

### lane_241

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_222
- 锚点（8 个，依次单击后 Enter）：
```text
(0.00145147, -0.00207579)
(0.00141790, -0.00207772)
(0.00138948, -0.00208364)
(0.00136600, -0.00209374)
(0.00134727, -0.00210821)
(0.00133310, -0.00212725)
(0.00132329, -0.00215104)
(0.00131597, -0.00221190)
```

### lane_242

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_223
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00145147, -0.00207579)
(0.00141623, -0.00207352)
(0.00138892, -0.00206730)
(0.00136623, -0.00205689)
(0.00134799, -0.00204208)
(0.00133405, -0.00202265)
(0.00132424, -0.00199838)
(0.00131841, -0.00196907)
(0.00131640, -0.00193260)
```

### lane_243

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_224
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00118065, -0.00207663)
(0.00121594, -0.00207437)
(0.00124330, -0.00206816)
(0.00126606, -0.00205776)
(0.00128437, -0.00204295)
(0.00129840, -0.00202353)
(0.00130831, -0.00199925)
(0.00131425, -0.00196992)
(0.00131640, -0.00193260)
```

### lane_244

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_225
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00131640, -0.00193260)
(0.00131597, -0.00221190)
```

### lane_245

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_226
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00118065, -0.00207663)
(0.00145147, -0.00207579)
```

### lane_246

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_227
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00013454, -0.00137724)
(0.00013626, -0.00191112)
```

### lane_247

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_228
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00013560, -0.00271385)
(0.00013448, -0.00221002)
```

### lane_248

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_229
- 锚点（9 个，依次单击后 Enter）：
```text
(0.00013626, -0.00191112)
(0.00013839, -0.00195221)
(0.00014458, -0.00198681)
(0.00015496, -0.00201526)
(0.00016967, -0.00203788)
(0.00018884, -0.00205499)
(0.00021261, -0.00206691)
(0.00024111, -0.00207398)
(0.00027762, -0.00207653)
```

### lane_249

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_230
- 锚点（8 个，依次单击后 Enter）：
```text
(0.00013448, -0.00221002)
(0.00013668, -0.00217520)
(0.00014288, -0.00214819)
(0.00015331, -0.00212573)
(0.00016821, -0.00210767)
(0.00018780, -0.00209386)
(0.00021232, -0.00208417)
(0.00027762, -0.00207653)
```

### lane_250

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_231
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00013626, -0.00191112)
(0.00013448, -0.00221002)
```

### lane_251

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_232
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00013755, -0.00314264)
(0.00013560, -0.00271385)
```

## 多边形（28）

### crosswalk_1

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00145829, -0.00002676)
(0.00143258, -0.00002705)
(0.00143171, 0.00005089)
(0.00145741, 0.00005118)
```

### crosswalk_2

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00127350, -0.00009750)
(0.00127328, -0.00012276)
(0.00136910, -0.00012358)
(0.00136931, -0.00009833)
```

### crosswalk_3

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00117623, -0.00002657)
(0.00120337, -0.00002671)
(0.00120379, 0.00005443)
(0.00117664, 0.00005457)
```

### crosswalk_4

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00127397, 0.00014800)
(0.00127410, 0.00011819)
(0.00136293, 0.00011860)
(0.00136279, 0.00014841)
```

### crosswalk_5

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00142704, -0.00211577)
(0.00145095, -0.00211587)
(0.00145130, -0.00203771)
(0.00142738, -0.00203761)
```

### crosswalk_6

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00118026, -0.00203470)
(0.00120903, -0.00203457)
(0.00120938, -0.00211553)
(0.00118061, -0.00211565)
```

### crosswalk_7

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00127913, -0.00193422)
(0.00127939, -0.00196248)
(0.00135793, -0.00196174)
(0.00135767, -0.00193347)
```

### crosswalk_8

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00127793, -0.00218425)
(0.00127771, -0.00220730)
(0.00135231, -0.00220804)
(0.00135253, -0.00218499)
```

### crosswalk_9

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00326402, -0.00005868)
(0.00329820, -0.00005889)
(0.00329908, 0.00008757)
(0.00326490, 0.00008777)
```

### crosswalk_10

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00341114, -0.00021561)
(0.00341114, -0.00018002)
(0.00355779, -0.00018002)
(0.00355779, -0.00021561)
```

### crosswalk_11

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00370789, -0.00005770)
(0.00367323, -0.00005733)
(0.00367468, 0.00008055)
(0.00370934, 0.00008018)
```

### crosswalk_12

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00341316, 0.00023753)
(0.00341294, 0.00020033)
(0.00355343, 0.00019950)
(0.00355365, 0.00023669)
```

### crosswalk_13

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00379420, -0.00214389)
(0.00375842, -0.00214402)
(0.00375801, -0.00203556)
(0.00379379, -0.00203542)
```

### crosswalk_14

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00344874, -0.00179650)
(0.00344806, -0.00182837)
(0.00356362, -0.00183085)
(0.00356429, -0.00179898)
```

### crosswalk_15

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00325217, -0.00211741)
(0.00328435, -0.00211670)
(0.00328517, -0.00203473)
(0.00325186, -0.00203439)
```

### crosswalk_16

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00344866, -0.00234634)
(0.00344886, -0.00230949)
(0.00359855, -0.00231032)
(0.00359834, -0.00234717)
```

### crosswalk_17

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00027989, -0.00002847)
(0.00024975, -0.00002783)
(0.00025148, 0.00005556)
(0.00028163, 0.00005493)
```

### crosswalk_18

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00011003, 0.00014864)
(0.00010824, 0.00012511)
(0.00019337, 0.00012677)
(0.00019292, 0.00015036)
```

### crosswalk_19

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00018870, -0.00008790)
(0.00018895, -0.00006223)
(0.00010547, -0.00006140)
(0.00010522, -0.00008707)
```

### crosswalk_20

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00027617, -0.00212112)
(0.00024978, -0.00212098)
(0.00025027, -0.00203158)
(0.00027666, -0.00203172)
```

### crosswalk_21

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00008875, -0.00218041)
(0.00008829, -0.00220939)
(0.00018196, -0.00220742)
(0.00018136, -0.00217845)
```

### crosswalk_22

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00008582, -0.00191075)
(0.00008634, -0.00193825)
(0.00018977, -0.00193629)
(0.00018926, -0.00190879)
```

### crosswalk_23

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00489599, -0.00180478)
(0.00489642, -0.00184352)
(0.00502073, -0.00184214)
(0.00502031, -0.00180339)
```

### crosswalk_24

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00500447, -0.00235972)
(0.00500374, -0.00232447)
(0.00490416, -0.00232654)
(0.00490488, -0.00236180)
```

### crosswalk_25

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00470154, -0.00215613)
(0.00474344, -0.00215613)
(0.00474344, -0.00203029)
(0.00470154, -0.00203029)
```

### crosswalk_26

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00484341, 0.00022284)
(0.00484443, 0.00018294)
(0.00503296, 0.00018781)
(0.00503195, 0.00022770)
```

### crosswalk_27

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00484189, -0.00016442)
(0.00484153, -0.00019764)
(0.00502039, -0.00019959)
(0.00502075, -0.00016637)
```

### crosswalk_28

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(0.00462024, -0.00006581)
(0.00466607, -0.00006616)
(0.00466722, 0.00008945)
(0.00462140, 0.00008979)
```

## 线状实体（21）

### signal_1

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(0.00146325, 0.00000942)
(0.00146209, 0.00004912)
```

### signal_2

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(0.00117201, 0.00001677)
(0.00117259, -0.00002058)
```

### signal_3

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(0.00132142, 0.00015377)
(0.00128153, 0.00015377)
```

### signal_4

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(0.00131813, -0.00012692)
(0.00135561, -0.00012781)
```

### signal_5

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(0.00371290, 0.00000821)
(0.00371290, 0.00007644)
```

### signal_6

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(0.00348692, 0.00024385)
(0.00341564, 0.00024473)
```

### signal_7

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(0.00325299, 0.00001458)
(0.00325265, -0.00005450)
```

### signal_8

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(0.00348253, -0.00021866)
(0.00355184, -0.00021949)
```

### signal_9

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(0.00352113, -0.00235259)
(0.00359124, -0.00235347)
```

### signal_10

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(0.00380112, -0.00208232)
(0.00380153, -0.00203595)
```

### signal_11

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(0.00349786, -0.00178983)
(0.00345590, -0.00178983)
```

### signal_12

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(0.00324509, -0.00207004)
(0.00324550, -0.00210565)
```

### signal_13

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(0.00011186, 0.00015603)
(0.00015284, 0.00015554)
```

### signal_14

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(0.00014455, -0.00009349)
(0.00018602, -0.00009546)
```

### signal_15

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(0.00028506, 0.00001310)
(0.00028604, 0.00005190)
```

### signal_16

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(0.00494565, -0.00179072)
(0.00490246, -0.00178990)
```

### signal_17

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(0.00469094, -0.00207536)
(0.00469175, -0.00214509)
```

### signal_18

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(0.00494759, -0.00236845)
(0.00499429, -0.00236914)
```

### signal_19

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(0.00459858, 0.00001560)
(0.00460064, -0.00005285)
```

### signal_20

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(0.00492856, -0.00021389)
(0.00500266, -0.00021389)
```

### signal_21

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(0.00494525, 0.00023839)
(0.00486826, 0.00023723)
```

## Road 分组（232）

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
- road_35：section_1: [lane_38, lane_35]
- road_36：section_1: [lane_37, lane_36]
- road_37：section_1: [lane_39]
- road_38：section_1: [lane_40]
- road_39：section_1: [lane_41]
- road_40：section_1: [lane_42]
- road_41：section_1: [lane_45, lane_43]
- road_42：section_1: [lane_46, lane_44]
- road_43：section_1: [lane_50, lane_47]
- road_44：section_1: [lane_49, lane_48]
- road_45：section_1: [lane_54, lane_51]
- road_46：section_1: [lane_53, lane_52]
- road_47：section_1: [lane_55]
- road_48：section_1: [lane_56]
- road_49：section_1: [lane_57]
- road_50：section_1: [lane_58]
- road_51：section_1: [lane_59]
- road_52：section_1: [lane_60]
- road_53：section_1: [lane_61]
- road_54：section_1: [lane_62]
- road_55：section_1: [lane_63]
- road_56：section_1: [lane_64]
- road_57：section_1: [lane_65]
- road_58：section_1: [lane_66]
- road_59：section_1: [lane_67]
- road_60：section_1: [lane_68]
- road_61：section_1: [lane_69]
- road_62：section_1: [lane_70]
- road_63：section_1: [lane_71]
- road_64：section_1: [lane_72]
- road_65：section_1: [lane_73]
- road_66：section_1: [lane_74]
- road_67：section_1: [lane_75]
- road_68：section_1: [lane_76]
- road_69：section_1: [lane_77]
- road_70：section_1: [lane_78]
- road_71：section_1: [lane_79]
- road_72：section_1: [lane_80]
- road_73：section_1: [lane_81]
- road_74：section_1: [lane_82]
- road_75：section_1: [lane_83]
- road_76：section_1: [lane_84]
- road_77：section_1: [lane_85]
- road_78：section_1: [lane_87, lane_86]
- road_79：section_1: [lane_89, lane_88]
- road_80：section_1: [lane_93, lane_90]
- road_81：section_1: [lane_92, lane_91]
- road_82：section_1: [lane_94]
- road_83：section_1: [lane_96, lane_95]
- road_84：section_1: [lane_97]
- road_85：section_1: [lane_98]
- road_86：section_1: [lane_99]
- road_87：section_1: [lane_100]
- road_88：section_1: [lane_101]
- road_89：section_1: [lane_102]
- road_90：section_1: [lane_103]
- road_91：section_1: [lane_104]
- road_92：section_1: [lane_105]
- road_93：section_1: [lane_106]
- road_94：section_1: [lane_107]
- road_95：section_1: [lane_108]
- road_96：section_1: [lane_109]
- road_97：section_1: [lane_110]
- road_98：section_1: [lane_111]
- road_99：section_1: [lane_112]
- road_100：section_1: [lane_113]
- road_101：section_1: [lane_114]
- road_102：section_1: [lane_115]
- road_103：section_1: [lane_116]
- road_104：section_1: [lane_117]
- road_105：section_1: [lane_118]
- road_106：section_1: [lane_119]
- road_107：section_1: [lane_120]
- road_108：section_1: [lane_121]
- road_109：section_1: [lane_122]
- road_110：section_1: [lane_123]
- road_111：section_1: [lane_124]
- road_112：section_1: [lane_125]
- road_113：section_1: [lane_126]
- road_114：section_1: [lane_127]
- road_115：section_1: [lane_128]
- road_116：section_1: [lane_129]
- road_117：section_1: [lane_130]
- road_118：section_1: [lane_131]
- road_119：section_1: [lane_132]
- road_120：section_1: [lane_133]
- road_121：section_1: [lane_134]
- road_122：section_1: [lane_135]
- road_123：section_1: [lane_142, lane_136]
- road_124：section_1: [lane_137]
- road_125：section_1: [lane_139, lane_138]
- road_126：section_1: [lane_141, lane_140]
- road_127：section_1: [lane_143]
- road_128：section_1: [lane_144]
- road_129：section_1: [lane_145]
- road_130：section_1: [lane_146]
- road_131：section_1: [lane_147]
- road_132：section_1: [lane_148]
- road_133：section_1: [lane_149]
- road_134：section_1: [lane_150]
- road_135：section_1: [lane_151]
- road_136：section_1: [lane_152]
- road_137：section_1: [lane_153]
- road_138：section_1: [lane_154]
- road_139：section_1: [lane_155]
- road_140：section_1: [lane_156]
- road_141：section_1: [lane_157]
- road_142：section_1: [lane_158]
- road_143：section_1: [lane_159]
- road_144：section_1: [lane_160]
- road_145：section_1: [lane_161]
- road_146：section_1: [lane_164, lane_162]
- road_147：section_1: [lane_165, lane_163]
- road_148：section_1: [lane_166]
- road_149：section_1: [lane_167]
- road_150：section_1: [lane_168]
- road_151：section_1: [lane_169]
- road_152：section_1: [lane_173, lane_170]
- road_153：section_1: [lane_171]
- road_154：section_1: [lane_172]
- road_155：section_1: [lane_174]
- road_156：section_1: [lane_175]
- road_157：section_1: [lane_176]
- road_158：section_1: [lane_177]
- road_159：section_1: [lane_178]
- road_160：section_1: [lane_179]
- road_161：section_1: [lane_180]
- road_162：section_1: [lane_181]
- road_163：section_1: [lane_182]
- road_164：section_1: [lane_183]
- road_165：section_1: [lane_184]
- road_166：section_1: [lane_185]
- road_167：section_1: [lane_186]
- road_168：section_1: [lane_187]
- road_169：section_1: [lane_188]
- road_170：section_1: [lane_189]
- road_171：section_1: [lane_190]
- road_172：section_1: [lane_191]
- road_173：section_1: [lane_192]
- road_174：section_1: [lane_193]
- road_175：section_1: [lane_194]
- road_176：section_1: [lane_195]
- road_177：section_1: [lane_196]
- road_178：section_1: [lane_197]
- road_179：section_1: [lane_198]
- road_180：section_1: [lane_199]
- road_181：section_1: [lane_200]
- road_182：section_1: [lane_201]
- road_183：section_1: [lane_202]
- road_184：section_1: [lane_203]
- road_185：section_1: [lane_204]
- road_186：section_1: [lane_205]
- road_187：section_1: [lane_206]
- road_188：section_1: [lane_207]
- road_189：section_1: [lane_208]
- road_190：section_1: [lane_209]
- road_191：section_1: [lane_210]
- road_192：section_1: [lane_211]
- road_193：section_1: [lane_212]
- road_194：section_1: [lane_213]
- road_195：section_1: [lane_214]
- road_196：section_1: [lane_215]
- road_197：section_1: [lane_216]
- road_198：section_1: [lane_217]
- road_199：section_1: [lane_218]
- road_200：section_1: [lane_219]
- road_201：section_1: [lane_220]
- road_202：section_1: [lane_221]
- road_203：section_1: [lane_222]
- road_204：section_1: [lane_223]
- road_205：section_1: [lane_224]
- road_206：section_1: [lane_225]
- road_207：section_1: [lane_226]
- road_208：section_1: [lane_227]
- road_209：section_1: [lane_228]
- road_210：section_1: [lane_229]
- road_211：section_1: [lane_230]
- road_212：section_1: [lane_231]
- road_213：section_1: [lane_232]
- road_214：section_1: [lane_233]
- road_215：section_1: [lane_234]
- road_216：section_1: [lane_235]
- road_217：section_1: [lane_236]
- road_218：section_1: [lane_237]
- road_219：section_1: [lane_238]
- road_220：section_1: [lane_239]
- road_221：section_1: [lane_240]
- road_222：section_1: [lane_241]
- road_223：section_1: [lane_242]
- road_224：section_1: [lane_243]
- road_225：section_1: [lane_244]
- road_226：section_1: [lane_245]
- road_227：section_1: [lane_246]
- road_228：section_1: [lane_247]
- road_229：section_1: [lane_248]
- road_230：section_1: [lane_249]
- road_231：section_1: [lane_250]
- road_232：section_1: [lane_251]
