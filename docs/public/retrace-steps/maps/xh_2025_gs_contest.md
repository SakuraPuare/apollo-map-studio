# 地图 `xh_2025_gs_contest` 逐实体重绘步骤（完整版）

- 源文件：`assets/map_data/xh_2025_gs_contest/base_map.bin`
- 投影：`+proj=utm +zone=50 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`（UTM 50N）
- 实体：lane 224（可绘制 223，退化 1） / road 131 / polygon 67 / line 8
- 抽稀：lane 点 16582 → 703（容差 0.25 m）
- 配方：`tests/e2e/fixtures/draw-recipes/maps/xh_2025_gs_contest.json`

## 通用操作

1. 打开空白工作区（Drawing 模式，Entities: 0）。
2. 关闭吸附/网格（避免点位被吸附改写）。
3. 将视野对准 bounds：西南 (116.09909542, 40.09286988)，东北 (116.11306052, 40.09787644)；大地图按实体逐个放大（见每条步骤）。
4. Lane：`element-lane` → 选宽度/方向/数量 → `draw-tool-lane-drawBezier` → 依次单击锚点 → `Enter`。
5. Polygon：`element-<type>` → `draw-tool-<type>-drawPolygon` → 依次单击顶点 → `Enter`。
6. Line：`element-<type>` → `draw-tool-<type>-drawPolyline` → 依次单击端点 → `Enter`。
7. 导出：`File → Export base_map txt` → Custom PROJ 粘贴上方投影 → Use this projection。
8. 回读：`File → Import Apollo Map` 导入导出 txt，核对状态栏 lane/road 计数。

## 车道（224）

### lane_1

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_1
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09991067, 40.09308138)
(116.09984403, 40.09308269)
```

### lane_2

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_2
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09947338, 40.09308073)
(116.09938919, 40.09308028)
```

### lane_3

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_3
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09984504, 40.09296972)
(116.09991706, 40.09297053)
```

### lane_4

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_4
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09959558, 40.09318438)
(116.09959967, 40.09288048)
```

### lane_5

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_5
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09938986, 40.09300496)
(116.09947406, 40.09300541)
```

### lane_6

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_5
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09939020, 40.09296730)
(116.09947440, 40.09296775)
```

### lane_7

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_6
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09974417, 40.09288237)
(116.09973922, 40.09318296)
```

### lane_8

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_7
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09969605, 40.09287895)
(116.09969134, 40.09318352)
```

### lane_9

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_8
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09947440, 40.09296775)
(116.09984504, 40.09296972)
```

### lane_10

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_1
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09990446, 40.09311597)
(116.09984369, 40.09312035)
```

### lane_11

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_4
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09964345, 40.09318474)
(116.09964784, 40.09288084)
```

### lane_12

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_9
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09947406, 40.09300541)
(116.09977527, 40.09300701)
```

### lane_13

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_2
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09947304, 40.09311839)
(116.09938885, 40.09311795)
```

### lane_14

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_10
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09984403, 40.09308269)
(116.09977018, 40.09308230)
```

### lane_15

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_11
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09984369, 40.09312035)
(116.09947304, 40.09311839)
```

### lane_16

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_12
- 锚点（5 个，依次单击后 Enter）：
```text
(116.09974417, 40.09288237)
(116.09974928, 40.09292154)
(116.09976662, 40.09294839)
(116.09979697, 40.09296406)
(116.09984504, 40.09296972)
```

### lane_17

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_13
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09977018, 40.09308230)
(116.09947338, 40.09308073)
```

### lane_18

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_14
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09977527, 40.09300701)
(116.09991672, 40.09300819)
```

### lane_19

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_15
- 锚点（9 个，依次单击后 Enter）：
```text
(116.09977018, 40.09308230)
(116.09974585, 40.09308016)
(116.09972809, 40.09307206)
(116.09971701, 40.09305993)
(116.09971264, 40.09304278)
(116.09971817, 40.09302595)
(116.09973046, 40.09301457)
(116.09974982, 40.09300765)
(116.09977527, 40.09300701)
```

### lane_20

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_16
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09988939, 40.09520408)
(116.10011792, 40.09520653)
```

### lane_21

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_16
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09988875, 40.09523958)
(116.10011821, 40.09524208)
```

### lane_22

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_17
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10011851, 40.09527780)
(116.09988810, 40.09527525)
```

### lane_23

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_18
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09974558, 40.09537495)
(116.09974480, 40.09545205)
```

### lane_24

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_19
- 锚点（7 个，依次单击后 Enter）：
```text
(116.09988810, 40.09527525)
(116.09982352, 40.09528050)
(116.09979903, 40.09528774)
(116.09977945, 40.09529821)
(116.09976453, 40.09531201)
(116.09975407, 40.09532926)
(116.09974558, 40.09537495)
```

### lane_25

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_18
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09969923, 40.09537464)
(116.09969874, 40.09546063)
```

### lane_26

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_18
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09965288, 40.09537439)
(116.09965148, 40.09546927)
```

### lane_27

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_20
- 锚点（8 个，依次单击后 Enter）：
```text
(116.09988810, 40.09527525)
(116.09980202, 40.09528022)
(116.09976986, 40.09528721)
(116.09974435, 40.09529723)
(116.09972501, 40.09531032)
(116.09971020, 40.09532848)
(116.09970182, 40.09535047)
(116.09969923, 40.09537464)
```

### lane_28

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_21
- 锚点（8 个，依次单击后 Enter）：
```text
(116.09988810, 40.09527525)
(116.09978090, 40.09527981)
(116.09974121, 40.09528644)
(116.09970715, 40.09529705)
(116.09968415, 40.09530968)
(116.09966672, 40.09532685)
(116.09965663, 40.09534741)
(116.09965288, 40.09537439)
```

### lane_29

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=19.4444
- 所属 road：road_22
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09951371, 40.09545102)
(116.09951384, 40.09537391)
```

### lane_30

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_22
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09946749, 40.09545095)
(116.09946749, 40.09537385)
```

### lane_31

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_22
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09942127, 40.09545093)
(116.09942115, 40.09537382)
```

### lane_32

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_23
- 锚点（9 个，依次单击后 Enter）：
```text
(116.09951384, 40.09537391)
(116.09951849, 40.09533984)
(116.09953369, 40.09531056)
(116.09955944, 40.09528747)
(116.09959802, 40.09526880)
(116.09965111, 40.09525463)
(116.09971558, 40.09524551)
(116.09979568, 40.09524048)
(116.09988875, 40.09523958)
```

### lane_33

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_24
- 锚点（9 个，依次单击后 Enter）：
```text
(116.09951384, 40.09537391)
(116.09951910, 40.09533024)
(116.09953579, 40.09529297)
(116.09956347, 40.09526369)
(116.09960130, 40.09524142)
(116.09965170, 40.09522430)
(116.09971577, 40.09521235)
(116.09979461, 40.09520560)
(116.09988939, 40.09520408)
```

### lane_34

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_25
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09972958, 40.09655623)
(116.09972819, 40.09664497)
```

### lane_35

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_25
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09968337, 40.09655581)
(116.09968197, 40.09664456)
```

### lane_36

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_25
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09963715, 40.09655538)
(116.09963575, 40.09664413)
```

### lane_37

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_26
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09974480, 40.09545205)
(116.09972958, 40.09655623)
```

### lane_38

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_26
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09969874, 40.09546063)
(116.09968337, 40.09655581)
```

### lane_39

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_26
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09965148, 40.09546927)
(116.09963715, 40.09655538)
```

### lane_40

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_27
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09974894, 40.09483215)
(116.09974878, 40.09502843)
```

### lane_41

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_27
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09970260, 40.09483277)
(116.09970210, 40.09502825)
```

### lane_42

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_27
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09965625, 40.09483339)
(116.09965540, 40.09502763)
```

### lane_43

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_28
- 锚点（7 个，依次单击后 Enter）：
```text
(116.09974824, 40.09510209)
(116.09975583, 40.09514750)
(116.09976580, 40.09516490)
(116.09978023, 40.09517893)
(116.09979937, 40.09518972)
(116.09982349, 40.09519742)
(116.09988939, 40.09520408)
```

### lane_44

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_29
- 锚点（7 个，依次单击后 Enter）：
```text
(116.09970151, 40.09510197)
(116.09971125, 40.09514722)
(116.09972532, 40.09516559)
(116.09974402, 40.09517899)
(116.09976894, 40.09518949)
(116.09980060, 40.09519713)
(116.09988939, 40.09520408)
```

### lane_45

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_30
- 锚点（8 个，依次单击后 Enter）：
```text
(116.09965479, 40.09510185)
(116.09965793, 40.09512793)
(116.09966733, 40.09514844)
(116.09968401, 40.09516571)
(116.09970632, 40.09517862)
(116.09973966, 40.09518976)
(116.09977879, 40.09519713)
(116.09988939, 40.09520408)
```

### lane_46

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_31
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09951555, 40.09509826)
(116.09951715, 40.09485841)
```

### lane_47

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_31
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09946921, 40.09509809)
(116.09947121, 40.09484495)
```

### lane_48

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_31
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09942286, 40.09509792)
(116.09942451, 40.09483207)
```

### lane_49

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_32
- 锚点（9 个，依次单击后 Enter）：
```text
(116.09988810, 40.09527525)
(116.09979351, 40.09527182)
(116.09971498, 40.09526365)
(116.09965135, 40.09525069)
(116.09959875, 40.09523162)
(116.09956217, 40.09520865)
(116.09953569, 40.09517884)
(116.09952062, 40.09514342)
(116.09951555, 40.09509826)
```

### lane_50

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_33
- 锚点（9 个，依次单击后 Enter）：
```text
(116.09988810, 40.09527525)
(116.09978199, 40.09527176)
(116.09968946, 40.09526308)
(116.09961931, 40.09525015)
(116.09956169, 40.09523145)
(116.09951954, 40.09520756)
(116.09949121, 40.09517848)
(116.09947443, 40.09514213)
(116.09946921, 40.09509809)
```

### lane_51

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_34
- 锚点（9 个，依次单击后 Enter）：
```text
(116.09988810, 40.09527525)
(116.09977075, 40.09527171)
(116.09966884, 40.09526320)
(116.09958757, 40.09524980)
(116.09952501, 40.09523152)
(116.09947922, 40.09520835)
(116.09944702, 40.09517870)
(116.09942842, 40.09514176)
(116.09942286, 40.09509792)
```

### lane_52

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_35
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09928832, 40.09526899)
(116.09909542, 40.09526757)
```

### lane_53

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_36
- 锚点（7 个，依次单击后 Enter）：
```text
(116.09942115, 40.09537382)
(116.09941343, 40.09532603)
(116.09940354, 40.09530797)
(116.09938934, 40.09529357)
(116.09937063, 40.09528264)
(116.09934720, 40.09527502)
(116.09928832, 40.09526899)
```

### lane_54

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_37
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09909589, 40.09523189)
(116.09928879, 40.09523351)
```

### lane_55

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_37
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09909643, 40.09519622)
(116.09928932, 40.09519821)
```

### lane_56

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_38
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09988810, 40.09527525)
(116.09928832, 40.09526899)
```

### lane_57

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_39
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09928879, 40.09523351)
(116.09988875, 40.09523958)
```

### lane_58

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_39
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09928932, 40.09519821)
(116.09988939, 40.09520408)
```

### lane_59

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_40
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09942115, 40.09537382)
(116.09942286, 40.09509792)
```

### lane_60

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_40
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09946749, 40.09537385)
(116.09946921, 40.09509809)
```

### lane_61

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_40
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09951384, 40.09537391)
(116.09951555, 40.09509826)
```

### lane_62

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_41
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09965479, 40.09510185)
(116.09965288, 40.09537439)
```

### lane_63

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_41
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09970151, 40.09510197)
(116.09969923, 40.09537464)
```

### lane_64

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_41
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09974824, 40.09510209)
(116.09974558, 40.09537495)
```

### lane_65

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_42
- 锚点（6 个，依次单击后 Enter）：
```text
(116.09928932, 40.09519821)
(116.09935093, 40.09519270)
(116.09939064, 40.09517554)
(116.09940512, 40.09516131)
(116.09941519, 40.09514336)
(116.09942286, 40.09509792)
```

### lane_66

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_43
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09952322, 40.09444488)
(116.09952426, 40.09438009)
```

### lane_67

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_43
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09947579, 40.09444467)
(116.09947790, 40.09437988)
```

### lane_68

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_44
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09942451, 40.09483207)
(116.09947579, 40.09444467)
```

### lane_69

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_45
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09947121, 40.09484495)
(116.09947579, 40.09444467)
```

### lane_70

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_45
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09951715, 40.09485841)
(116.09952322, 40.09444488)
```

### lane_71

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_46
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09966445, 40.09438073)
(116.09966540, 40.09444553)
```

### lane_72

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_46
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09971264, 40.09438016)
(116.09971272, 40.09444484)
```

### lane_73

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_47
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09971272, 40.09444484)
(116.09973557, 40.09468920)
```

### lane_74

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_48
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09966540, 40.09444553)
(116.09968887, 40.09468990)
```

### lane_75

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_49
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09966540, 40.09444553)
(116.09965625, 40.09483339)
```

### lane_76

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_50
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09973922, 40.09318296)
(116.09971264, 40.09438016)
```

### lane_77

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_51
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09969134, 40.09318352)
(116.09966445, 40.09438073)
```

### lane_78

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_52
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09952426, 40.09438009)
(116.09964345, 40.09318474)
```

### lane_79

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_52
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09947790, 40.09437988)
(116.09959558, 40.09318438)
```

### lane_80

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_53
- 锚点（9 个，依次单击后 Enter）：
```text
(116.09951384, 40.09537391)
(116.09951976, 40.09534590)
(116.09953445, 40.09532604)
(116.09955514, 40.09531392)
(116.09958322, 40.09530901)
(116.09961514, 40.09531476)
(116.09963804, 40.09532899)
(116.09965165, 40.09535110)
(116.09965288, 40.09537439)
```

### lane_81

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_54
- 锚点（9 个，依次单击后 Enter）：
```text
(116.09965479, 40.09510185)
(116.09965285, 40.09512559)
(116.09963811, 40.09514684)
(116.09961425, 40.09516039)
(116.09958162, 40.09516547)
(116.09955349, 40.09515991)
(116.09953328, 40.09514711)
(116.09951970, 40.09512637)
(116.09951555, 40.09509826)
```

### lane_82

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_55
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10011821, 40.09524208)
(116.10159083, 40.09525812)
```

### lane_83

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_56
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10159015, 40.09529406)
(116.10011851, 40.09527780)
```

### lane_84

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_55
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10011792, 40.09520653)
(116.10159151, 40.09522231)
```

### lane_85

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_57
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10667786, 40.09527661)
(116.10701166, 40.09527919)
```

### lane_86

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_58
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11170144, 40.09531488)
(116.11274420, 40.09532283)
```

### lane_87

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_58
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11170097, 40.09535165)
(116.11274352, 40.09535959)
```

### lane_88

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_59
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11274284, 40.09539635)
(116.11170062, 40.09538841)
```

### lane_89

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_59
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11274216, 40.09543311)
(116.11170028, 40.09542517)
```

### lane_90

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_56
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10158946, 40.09533028)
(116.10011784, 40.09531386)
```

### lane_91

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_57
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10667738, 40.09531337)
(116.10701179, 40.09531595)
```

### lane_92

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_60
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10011784, 40.09531386)
(116.09988810, 40.09527525)
```

### lane_93

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_61
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10271066, 40.09510462)
(116.10318169, 40.09510703)
```

### lane_94

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_62
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10238587, 40.09526677)
(116.10252573, 40.09526829)
```

### lane_95

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_62
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10238635, 40.09523081)
(116.10252637, 40.09523230)
```

### lane_96

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_63
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10252508, 40.09530438)
(116.10238540, 40.09530284)
```

### lane_97

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_63
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10252443, 40.09534070)
(116.10238492, 40.09533915)
```

### lane_98

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_64
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10353502, 40.09527926)
(116.10667738, 40.09531337)
```

### lane_99

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_64
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10353581, 40.09524309)
(116.10667786, 40.09527661)
```

### lane_100

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_65
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10667672, 40.09535013)
(116.10353422, 40.09531552)
```

### lane_101

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_65
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10667585, 40.09538688)
(116.10353342, 40.09535194)
```

### lane_102

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_66
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10339970, 40.09527779)
(116.10353502, 40.09527926)
```

### lane_103

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_66
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10340050, 40.09524165)
(116.10353581, 40.09524309)
```

### lane_104

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_67
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10353422, 40.09531552)
(116.10339890, 40.09531402)
```

### lane_105

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_67
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10353342, 40.09535194)
(116.10339810, 40.09535043)
```

### lane_106

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_68
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10252573, 40.09526829)
(116.10339970, 40.09527779)
```

### lane_107

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_68
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10252637, 40.09523230)
(116.10340050, 40.09524165)
```

### lane_108

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_69
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10339890, 40.09531402)
(116.10252508, 40.09530438)
```

### lane_109

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_69
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10339810, 40.09535043)
(116.10252443, 40.09534070)
```

### lane_110

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_70
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11209712, 40.09519728)
(116.11245308, 40.09519972)
```

### lane_111

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_71
- 锚点（8 个，依次单击后 Enter）：
```text
(116.11170144, 40.09531488)
(116.11176280, 40.09531150)
(116.11181965, 40.09530014)
(116.11187299, 40.09527895)
(116.11195613, 40.09522896)
(116.11199211, 40.09521187)
(116.11204212, 40.09519937)
(116.11209712, 40.09519728)
```

### lane_112

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_72
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11297960, 40.09532462)
(116.11306052, 40.09532523)
```

### lane_113

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_72
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11297903, 40.09536138)
(116.11306004, 40.09536200)
```

### lane_114

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_73
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11305957, 40.09539876)
(116.11297845, 40.09539814)
```

### lane_115

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_73
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11305910, 40.09543552)
(116.11297787, 40.09543490)
```

### lane_116

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_74
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11274420, 40.09532283)
(116.11297960, 40.09532462)
```

### lane_117

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_74
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11274352, 40.09535959)
(116.11297903, 40.09536138)
```

### lane_118

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_75
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11297845, 40.09539814)
(116.11274284, 40.09539635)
```

### lane_119

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_75
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11297787, 40.09543490)
(116.11274216, 40.09543311)
```

### lane_120

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_76
- 锚点（7 个，依次单击后 Enter）：
```text
(116.11245308, 40.09519972)
(116.11251338, 40.09520486)
(116.11256199, 40.09521895)
(116.11260238, 40.09524266)
(116.11267769, 40.09530729)
(116.11270725, 40.09531896)
(116.11274420, 40.09532283)
```

### lane_121

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_77
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10159083, 40.09525812)
(116.10238587, 40.09526677)
```

### lane_122

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_77
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10159151, 40.09522231)
(116.10238635, 40.09523081)
```

### lane_123

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_78
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10238540, 40.09530284)
(116.10159015, 40.09529406)
```

### lane_124

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_78
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10238492, 40.09533915)
(116.10158946, 40.09533028)
```

### lane_125

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_79
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10297032, 40.09748822)
(116.10690642, 40.09751490)
```

### lane_126

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_79
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10296990, 40.09752421)
(116.10690614, 40.09754984)
```

### lane_127

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_79
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10296949, 40.09756021)
(116.10690586, 40.09758478)
```

### lane_128

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_80
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09974878, 40.09502843)
(116.09974824, 40.09510209)
```

### lane_129

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_80
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09970210, 40.09502825)
(116.09970151, 40.09510197)
```

### lane_130

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_80
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09965540, 40.09502763)
(116.09965479, 40.09510185)
```

### lane_131

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_81
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09973557, 40.09468920)
(116.09974894, 40.09483215)
```

### lane_132

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_82
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09968887, 40.09468990)
(116.09970260, 40.09483277)
```

### lane_133

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_83
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10238635, 40.09523081)
(116.10243629, 40.09522617)
(116.10247837, 40.09521235)
(116.10251212, 40.09519234)
(116.10257921, 40.09514064)
(116.10261854, 40.09511990)
(116.10266143, 40.09510823)
(116.10271066, 40.09510462)
```

### lane_134

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_84
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10377775, 40.09780214)
(116.10330700, 40.09780043)
```

### lane_135

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_85
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09972819, 40.09664497)
(116.09971906, 40.09725680)
```

### lane_136

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_85
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09968197, 40.09664456)
(116.09967285, 40.09725604)
```

### lane_137

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_85
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09963575, 40.09664415)
(116.09962664, 40.09725529)
```

### lane_138

- 退化车道：源长度 < 5 cm（低于 UI 点击/校验分辨率），重绘时跳过。

### lane_139

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_87
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09962664, 40.09725529)
(116.09962438, 40.09740658)
```

### lane_140

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_87
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09967285, 40.09725604)
(116.09967060, 40.09740699)
```

### lane_141

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_87
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09971906, 40.09725680)
(116.09971682, 40.09740739)
```

### lane_142

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_88
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10000302, 40.09752865)
(116.10011770, 40.09753040)
```

### lane_143

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_89
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10011770, 40.09753040)
(116.10296949, 40.09756021)
```

### lane_144

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_88
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10000395, 40.09749265)
(116.10011862, 40.09749440)
```

### lane_145

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_88
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10000488, 40.09745666)
(116.10011955, 40.09745840)
```

### lane_146

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_89
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10011862, 40.09749440)
(116.10296990, 40.09752421)
```

### lane_147

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_89
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10011955, 40.09745840)
(116.10297032, 40.09748822)
```

### lane_148

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_90
- 锚点（9 个，依次单击后 Enter）：
```text
(116.09971906, 40.09725680)
(116.09972225, 40.09730477)
(116.09973374, 40.09734571)
(116.09975409, 40.09737985)
(116.09978391, 40.09740742)
(116.09982375, 40.09742866)
(116.09987050, 40.09744297)
(116.09993137, 40.09745263)
(116.10000488, 40.09745666)
```

### lane_149

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_91
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10011584, 40.09760239)
(116.10000117, 40.09760065)
```

### lane_150

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_91
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10011491, 40.09763839)
(116.10000024, 40.09763665)
```

### lane_151

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_92
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10296837, 40.09766821)
(116.10287158, 40.09766720)
```

### lane_152

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_93
- 锚点（9 个，依次单击后 Enter）：
```text
(116.09971906, 40.09725680)
(116.09972223, 40.09731412)
(116.09973382, 40.09736270)
(116.09975422, 40.09740294)
(116.09978383, 40.09743522)
(116.09982304, 40.09745994)
(116.09987222, 40.09747749)
(116.09993178, 40.09748825)
(116.10000395, 40.09749265)
```

### lane_153

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_94
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09961952, 40.09773996)
(116.09961864, 40.09780065)
```

### lane_154

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_94
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09966574, 40.09774036)
(116.09966486, 40.09780105)
```

### lane_155

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_94
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09971196, 40.09774076)
(116.09971108, 40.09780145)
```

### lane_156

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_95
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09971682, 40.09740739)
(116.09971196, 40.09774076)
```

### lane_157

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_95
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09967060, 40.09740699)
(116.09966574, 40.09774036)
```

### lane_158

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_95
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09962438, 40.09740658)
(116.09961952, 40.09773996)
```

### lane_159

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_96
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09947998, 40.09779946)
(116.09948087, 40.09773877)
```

### lane_160

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_96
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09943376, 40.09779907)
(116.09943465, 40.09773838)
```

### lane_161

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_96
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09938755, 40.09779867)
(116.09938843, 40.09773798)
```

### lane_162

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_97
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09925341, 40.09761941)
(116.09918876, 40.09761791)
```

### lane_163

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_97
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09925482, 40.09758342)
(116.09919017, 40.09758192)
```

### lane_164

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_98
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09919298, 40.09750994)
(116.09925764, 40.09751144)
```

### lane_165

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_98
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09919439, 40.09747396)
(116.09925904, 40.09747545)
```

### lane_166

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_98
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09919580, 40.09743797)
(116.09926045, 40.09743946)
```

### lane_167

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_99
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09926045, 40.09743946)
(116.10000488, 40.09745666)
```

### lane_168

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_99
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09925904, 40.09747545)
(116.10000395, 40.09749265)
```

### lane_169

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_99
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09925764, 40.09751144)
(116.10000302, 40.09752865)
```

### lane_170

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_100
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10000117, 40.09760065)
(116.09925482, 40.09758342)
```

### lane_171

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_100
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10000024, 40.09763665)
(116.09925341, 40.09761941)
```

### lane_172

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_101
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10318169, 40.09510703)
(116.10324110, 40.09511083)
(116.10328999, 40.09512323)
(116.10333210, 40.09514503)
(116.10340126, 40.09520135)
(116.10343595, 40.09522274)
(116.10348131, 40.09523770)
(116.10353581, 40.09524309)
```

### lane_173

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_102
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10712319, 40.09733736)
(116.10715101, 40.09557380)
```

### lane_174

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_102
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10716941, 40.09733780)
(116.10719723, 40.09557421)
```

### lane_175

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_103
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10728966, 40.09557502)
(116.10726185, 40.09733869)
```

### lane_176

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_103
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10733588, 40.09557542)
(116.10730807, 40.09733914)
```

### lane_177

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_104
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10715101, 40.09557380)
(116.10714504, 40.09552579)
(116.10712610, 40.09548813)
(116.10709385, 40.09545775)
(116.10704564, 40.09543274)
(116.10697944, 40.09541312)
(116.10689800, 40.09539948)
(116.10679671, 40.09539072)
(116.10667585, 40.09538688)
```

### lane_178

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_105
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10690642, 40.09751490)
(116.10696097, 40.09751260)
(116.10700383, 40.09750548)
(116.10704240, 40.09749201)
(116.10707101, 40.09747397)
(116.10709315, 40.09745024)
(116.10710906, 40.09742054)
(116.10711952, 40.09738129)
(116.10712319, 40.09733736)
```

### lane_179

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_106
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10701179, 40.09531595)
(116.10708457, 40.09532047)
(116.10714271, 40.09533232)
(116.10719080, 40.09535209)
(116.10722712, 40.09537843)
(116.10725642, 40.09541515)
(116.10727549, 40.09545843)
(116.10728651, 40.09551062)
(116.10728966, 40.09557502)
```

### lane_180

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_107
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09948588, 40.09740054)
(116.09948816, 40.09724627)
```

### lane_181

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_108
- 锚点（9 个，依次单击后 Enter）：
```text
(116.09962438, 40.09740658)
(116.09961990, 40.09742662)
(116.09960357, 40.09744366)
(116.09957932, 40.09745364)
(116.09955139, 40.09745634)
(116.09952401, 40.09745150)
(116.09950142, 40.09743891)
(116.09948908, 40.09742175)
(116.09948588, 40.09740054)
```

### lane_182

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_109
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09939500, 40.09710397)
(116.09942127, 40.09545093)
```

### lane_183

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_109
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09944121, 40.09710441)
(116.09946749, 40.09545095)
```

### lane_184

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_109
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09948743, 40.09710485)
(116.09951371, 40.09545102)
```

### lane_185

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_110
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10690488, 40.09768958)
(116.10678979, 40.09768896)
```

### lane_186

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_111
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10690522, 40.09765465)
(116.10679025, 40.09765400)
```

### lane_187

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_112
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10726185, 40.09733869)
(116.10725516, 40.09742041)
(116.10723882, 40.09748569)
(116.10721242, 40.09753934)
(116.10717562, 40.09758198)
(116.10712810, 40.09761421)
(116.10706631, 40.09763754)
(116.10699196, 40.09765078)
(116.10690522, 40.09765465)
```

### lane_188

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_113
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10666019, 40.09768826)
(116.10413257, 40.09767497)
```

### lane_189

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_113
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10666050, 40.09765326)
(116.10412588, 40.09763882)
```

### lane_190

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_92
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10296901, 40.09763221)
(116.10287222, 40.09763120)
```

### lane_191

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_114
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10000117, 40.09760065)
(116.09987029, 40.09759606)
(116.09975731, 40.09758602)
(116.09966726, 40.09757064)
(116.09959799, 40.09754991)
(116.09954738, 40.09752382)
(116.09951203, 40.09749075)
(116.09949179, 40.09744988)
(116.09948588, 40.09740054)
```

### lane_192

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_115
- 锚点（9 个，依次单击后 Enter）：
```text
(116.09962438, 40.09740658)
(116.09961839, 40.09745321)
(116.09960232, 40.09749077)
(116.09957499, 40.09752202)
(116.09953797, 40.09754564)
(116.09948556, 40.09756456)
(116.09942295, 40.09757653)
(116.09934651, 40.09758283)
(116.09925482, 40.09758342)
```

### lane_193

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_116
- 锚点（9 个，依次单击后 Enter）：
```text
(116.09962438, 40.09740658)
(116.09961789, 40.09746296)
(116.09960086, 40.09750825)
(116.09957240, 40.09754572)
(116.09953426, 40.09757400)
(116.09948446, 40.09759545)
(116.09942232, 40.09761014)
(116.09934712, 40.09761813)
(116.09925341, 40.09761941)
```

### lane_194

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_117
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09939358, 40.09719271)
(116.09939500, 40.09710397)
```

### lane_195

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_117
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09943980, 40.09719314)
(116.09944121, 40.09710441)
```

### lane_196

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_117
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09948601, 40.09719358)
(116.09948743, 40.09710485)
```

### lane_197

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_118
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10287158, 40.09766720)
(116.10011491, 40.09763839)
```

### lane_198

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_118
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10287222, 40.09763120)
(116.10011584, 40.09760239)
```

### lane_199

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_119
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10330700, 40.09780043)
(116.10325297, 40.09779721)
(116.10320433, 40.09778499)
(116.10316276, 40.09776296)
(116.10309825, 40.09770958)
(116.10306632, 40.09768927)
(116.10302149, 40.09767377)
(116.10296837, 40.09766821)
```

### lane_200

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_120
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10413257, 40.09767497)
(116.10296837, 40.09766821)
```

### lane_201

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_120
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10412588, 40.09763882)
(116.10296901, 40.09763221)
```

### lane_202

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_121
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10413257, 40.09767497)
(116.10407998, 40.09767953)
(116.10403694, 40.09769328)
(116.10400525, 40.09771171)
(116.10393481, 40.09776483)
(116.10389239, 40.09778583)
(116.10383969, 40.09779868)
(116.10377775, 40.09780214)
```

### lane_203

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_122
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10678979, 40.09768896)
(116.10666019, 40.09768826)
```

### lane_204

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_123
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10679025, 40.09765400)
(116.10666050, 40.09765326)
```

### lane_205

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_107
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09943966, 40.09740014)
(116.09944195, 40.09724586)
```

### lane_206

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_107
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09939344, 40.09739973)
(116.09939573, 40.09724546)
```

### lane_207

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_124
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09948087, 40.09773877)
(116.09948588, 40.09740054)
```

### lane_208

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_124
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09943465, 40.09773838)
(116.09943966, 40.09740014)
```

### lane_209

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_124
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09938843, 40.09773798)
(116.09939344, 40.09739973)
```

### lane_210

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_125
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09948816, 40.09724627)
(116.09948601, 40.09719358)
```

### lane_211

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_125
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09944195, 40.09724586)
(116.09943980, 40.09719314)
```

### lane_212

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_125
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09939573, 40.09724546)
(116.09939358, 40.09719271)
```

### lane_213

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_126
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10000117, 40.09760065)
(116.09985913, 40.09759595)
(116.09973685, 40.09758603)
(116.09963936, 40.09757099)
(116.09956137, 40.09754982)
(116.09950513, 40.09752307)
(116.09946793, 40.09749077)
(116.09944646, 40.09745115)
(116.09943966, 40.09740014)
```

### lane_214

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_127
- 锚点（9 个，依次单击后 Enter）：
```text
(116.09962438, 40.09740658)
(116.09961763, 40.09743286)
(116.09959833, 40.09745264)
(116.09956654, 40.09746652)
(116.09952531, 40.09747072)
(116.09949283, 40.09746496)
(116.09946510, 40.09745057)
(116.09944605, 40.09742706)
(116.09943966, 40.09740014)
```

### lane_215

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_128
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10757079, 40.09532026)
(116.11170097, 40.09535165)
```

### lane_216

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_128
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10757145, 40.09528350)
(116.11170144, 40.09531488)
```

### lane_217

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_129
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11170062, 40.09538841)
(116.10757013, 40.09535702)
```

### lane_218

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_129
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11170028, 40.09542517)
(116.10756947, 40.09539378)
```

### lane_219

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_106
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10701166, 40.09527919)
(116.10709459, 40.09528413)
(116.10716148, 40.09529713)
(116.10721708, 40.09531877)
(116.10726168, 40.09534964)
(116.10729557, 40.09539030)
(116.10731903, 40.09544133)
(116.10733236, 40.09550328)
(116.10733588, 40.09557542)
```

### lane_220

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_104
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10719723, 40.09557421)
(116.10719076, 40.09551736)
(116.10717013, 40.09547241)
(116.10713313, 40.09543448)
(116.10708033, 40.09540478)
(116.10700850, 40.09538148)
(116.10692038, 40.09536522)
(116.10681140, 40.09535478)
(116.10667672, 40.09535013)
```

### lane_221

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_105
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10690614, 40.09754984)
(116.10697093, 40.09754723)
(116.10702591, 40.09753822)
(116.10707144, 40.09752243)
(116.10710570, 40.09750123)
(116.10713232, 40.09747348)
(116.10715268, 40.09743611)
(116.10716493, 40.09739047)
(116.10716941, 40.09733780)
```

### lane_222

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_130
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10690586, 40.09758478)
(116.10697240, 40.09758151)
(116.10702574, 40.09757123)
(116.10707032, 40.09755338)
(116.10710636, 40.09752738)
(116.10713408, 40.09749265)
(116.10715269, 40.09745166)
(116.10716491, 40.09739838)
(116.10716941, 40.09733780)
```

### lane_223

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_112
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10730807, 40.09733914)
(116.10730077, 40.09742833)
(116.10728281, 40.09750013)
(116.10725372, 40.09755938)
(116.10721100, 40.09760859)
(116.10715798, 40.09764412)
(116.10708940, 40.09766993)
(116.10700697, 40.09768484)
(116.10690488, 40.09768958)
```

### lane_224

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=36.1111
- 所属 road：road_131
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10730807, 40.09733914)
(116.10729846, 40.09786570)
```

## 多边形（67）

### crosswalk_1

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09976439, 40.09316776)
(116.09957126, 40.09316626)
(116.09957159, 40.09314098)
(116.09976472, 40.09314248)
```

### crosswalk_2

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09978212, 40.09293201)
(116.09957372, 40.09293013)
(116.09957408, 40.09290316)
(116.09977975, 40.09290505)
```

### crosswalk_3

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09951359, 40.09313672)
(116.09951256, 40.09294848)
(116.09955865, 40.09294876)
(116.09955967, 40.09313735)
```

### crosswalk_4

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09976791, 40.09293481)
(116.09976464, 40.09313676)
(116.09980066, 40.09313772)
(116.09980083, 40.09293506)
```

### crosswalk_5

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09939211, 40.09537394)
(116.09939122, 40.09539678)
(116.09954489, 40.09539726)
(116.09954494, 40.09537378)
```

### crosswalk_6

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09979488, 40.09515451)
(116.09982048, 40.09515494)
(116.09981674, 40.09531822)
(116.09979190, 40.09531810)
```

### crosswalk_7

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09962205, 40.09510125)
(116.09962188, 40.09512829)
(116.09977897, 40.09512890)
(116.09977915, 40.09510187)
```

### crosswalk_8

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09987502, 40.09765626)
(116.09982943, 40.09765511)
(116.09983990, 40.09741158)
(116.09988548, 40.09741274)
```

### crosswalk_9

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09959524, 40.09738929)
(116.09959481, 40.09740762)
(116.09983651, 40.09741090)
(116.09983693, 40.09739258)
```

### junction_10

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09949662, 40.09315951)
(116.09949385, 40.09286988)
(116.09984182, 40.09287299)
(116.09984356, 40.09316069)
```

### junction_11

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09987252, 40.09765919)
(116.09988770, 40.09739350)
(116.09931826, 40.09738459)
(116.09931228, 40.09764668)
```

### junction_12

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09938336, 40.09539644)
(116.09938538, 40.09509984)
(116.09982323, 40.09510212)
(116.09981401, 40.09539913)
```

### parkingSpace_13

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10286981, 40.09512611)
(116.10290735, 40.09512605)
(116.10290750, 40.09518014)
(116.10286996, 40.09518020)
```

### parkingSpace_14

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10290735, 40.09512605)
(116.10294488, 40.09512599)
(116.10294504, 40.09518008)
(116.10290750, 40.09518014)
```

### parkingSpace_15

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10283227, 40.09512617)
(116.10286981, 40.09512611)
(116.10286996, 40.09518020)
(116.10283242, 40.09518026)
```

### parkingSpace_16

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10298243, 40.09512528)
(116.10301997, 40.09512522)
(116.10302012, 40.09517931)
(116.10298258, 40.09517937)
```

### parkingSpace_17

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10302030, 40.09512561)
(116.10305784, 40.09512555)
(116.10305799, 40.09517964)
(116.10302045, 40.09517970)
```

### parkingSpace_18

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10305767, 40.09512516)
(116.10309521, 40.09512510)
(116.10309537, 40.09517919)
(116.10305783, 40.09517925)
```

### parkingSpace_19

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10283242, 40.09503119)
(116.10286996, 40.09503113)
(116.10287012, 40.09508522)
(116.10283258, 40.09508529)
```

### parkingSpace_20

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10286970, 40.09503152)
(116.10290724, 40.09503146)
(116.10290739, 40.09508555)
(116.10286986, 40.09508561)
```

### parkingSpace_21

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10290723, 40.09503204)
(116.10294477, 40.09503198)
(116.10294492, 40.09508608)
(116.10290739, 40.09508614)
```

### parkingSpace_22

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10298261, 40.09503288)
(116.10302015, 40.09503282)
(116.10302030, 40.09508692)
(116.10298276, 40.09508698)
```

### parkingSpace_23

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10302034, 40.09503362)
(116.10305788, 40.09503356)
(116.10305803, 40.09508765)
(116.10302049, 40.09508771)
```

### parkingSpace_24

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10305766, 40.09503403)
(116.10309520, 40.09503397)
(116.10309536, 40.09508807)
(116.10305782, 40.09508813)
```

### parkingSpace_25

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11220224, 40.09521694)
(116.11223978, 40.09521687)
(116.11223994, 40.09527097)
(116.11220241, 40.09527103)
```

### parkingSpace_26

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11216471, 40.09521700)
(116.11220225, 40.09521694)
(116.11220241, 40.09527103)
(116.11216487, 40.09527109)
```

### parkingSpace_27

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11227717, 40.09521769)
(116.11231470, 40.09521762)
(116.11231487, 40.09527172)
(116.11227733, 40.09527178)
```

### parkingSpace_28

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11231456, 40.09521784)
(116.11235210, 40.09521778)
(116.11235226, 40.09527187)
(116.11231472, 40.09527194)
```

### parkingSpace_29

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11216512, 40.09512459)
(116.11220266, 40.09512453)
(116.11220282, 40.09517862)
(116.11216528, 40.09517868)
```

### parkingSpace_30

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11220266, 40.09512486)
(116.11224020, 40.09512479)
(116.11224036, 40.09517889)
(116.11220282, 40.09517895)
```

### parkingSpace_31

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11227870, 40.09512503)
(116.11231625, 40.09512540)
(116.11231536, 40.09517950)
(116.11227782, 40.09517913)
```

### parkingSpace_32

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11231624, 40.09512540)
(116.11235379, 40.09512576)
(116.11235290, 40.09517987)
(116.11231535, 40.09517950)
```

### parkingSpace_33

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11230802, 40.09547977)
(116.11230859, 40.09544827)
(116.11223232, 40.09544745)
(116.11223175, 40.09547898)
```

### parkingSpace_34

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11223178, 40.09547895)
(116.11223235, 40.09544745)
(116.11215608, 40.09544663)
(116.11215551, 40.09547816)
```

### parkingSpace_35

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11215554, 40.09547814)
(116.11215611, 40.09544663)
(116.11207984, 40.09544582)
(116.11207927, 40.09547734)
```

### parkingSpace_36

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11207930, 40.09547732)
(116.11207986, 40.09544582)
(116.11200360, 40.09544500)
(116.11200303, 40.09547653)
```

### parkingSpace_37

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10311354, 40.09539752)
(116.10311411, 40.09536602)
(116.10303784, 40.09536520)
(116.10303727, 40.09539673)
```

### parkingSpace_38

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10303730, 40.09539670)
(116.10303787, 40.09536520)
(116.10296160, 40.09536437)
(116.10296103, 40.09539590)
```

### parkingSpace_39

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10296105, 40.09539588)
(116.10296163, 40.09536437)
(116.10288536, 40.09536355)
(116.10288479, 40.09539508)
```

### parkingSpace_40

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10288481, 40.09539505)
(116.10288539, 40.09536355)
(116.10280912, 40.09536273)
(116.10280855, 40.09539425)
```

### parkingSpace_41

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09979840, 40.09623021)
(116.09975736, 40.09623003)
(116.09975692, 40.09628864)
(116.09979799, 40.09628882)
```

### parkingSpace_42

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09933263, 40.09698349)
(116.09937366, 40.09698411)
(116.09937518, 40.09692551)
(116.09933411, 40.09692489)
```

### parkingSpace_43

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10202949, 40.09742864)
(116.10202905, 40.09746015)
(116.10210534, 40.09746079)
(116.10210579, 40.09742925)
```

### parkingSpace_44

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10210574, 40.09742927)
(116.10210530, 40.09746079)
(116.10218159, 40.09746142)
(116.10218203, 40.09742989)
```

### parkingSpace_45

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10218199, 40.09742991)
(116.10218155, 40.09746142)
(116.10225784, 40.09746206)
(116.10225828, 40.09743052)
```

### parkingSpace_46

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10225824, 40.09743055)
(116.10225779, 40.09746206)
(116.10233408, 40.09746270)
(116.10233453, 40.09743116)
```

### parkingSpace_47

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10365494, 40.09782222)
(116.10369248, 40.09782216)
(116.10369263, 40.09787625)
(116.10365510, 40.09787631)
```

### parkingSpace_48

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10361740, 40.09782228)
(116.10365494, 40.09782222)
(116.10365510, 40.09787631)
(116.10361756, 40.09787638)
```

### parkingSpace_49

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10357986, 40.09782234)
(116.10361740, 40.09782228)
(116.10361756, 40.09787638)
(116.10358002, 40.09787644)
```

### parkingSpace_50

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10350479, 40.09782182)
(116.10354233, 40.09782176)
(116.10354249, 40.09787585)
(116.10350495, 40.09787591)
```

### parkingSpace_51

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10346742, 40.09782162)
(116.10350497, 40.09782156)
(116.10350512, 40.09787565)
(116.10346758, 40.09787571)
```

### parkingSpace_52

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10342989, 40.09782155)
(116.10346743, 40.09782149)
(116.10346758, 40.09787558)
(116.10343004, 40.09787564)
```

### parkingSpace_53

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10342860, 40.09772658)
(116.10346614, 40.09772652)
(116.10346630, 40.09778062)
(116.10342876, 40.09778068)
```

### parkingSpace_54

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10346614, 40.09772652)
(116.10350368, 40.09772646)
(116.10350383, 40.09778056)
(116.10346629, 40.09778062)
```

### parkingSpace_55

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10350368, 40.09772646)
(116.10354122, 40.09772640)
(116.10354137, 40.09778050)
(116.10350383, 40.09778056)
```

### parkingSpace_56

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10358061, 40.09772729)
(116.10361816, 40.09772723)
(116.10361831, 40.09778133)
(116.10358077, 40.09778139)
```

### parkingSpace_57

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10361815, 40.09772723)
(116.10365569, 40.09772717)
(116.10365585, 40.09778126)
(116.10361831, 40.09778133)
```

### parkingSpace_58

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10365569, 40.09772717)
(116.10369323, 40.09772711)
(116.10369339, 40.09778120)
(116.10365585, 40.09778126)
```

### parkingSpace_59

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09933313, 40.09692415)
(116.09937417, 40.09692477)
(116.09937569, 40.09686618)
(116.09933462, 40.09686556)
```

### parkingSpace_60

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09933464, 40.09686638)
(116.09937567, 40.09686701)
(116.09937719, 40.09680841)
(116.09933612, 40.09680779)
```

### parkingSpace_61

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09933615, 40.09680784)
(116.09937719, 40.09680846)
(116.09937870, 40.09674987)
(116.09933763, 40.09674924)
```

### parkingSpace_62

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09979796, 40.09628877)
(116.09975692, 40.09628859)
(116.09975648, 40.09634720)
(116.09979755, 40.09634737)
```

### parkingSpace_63

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09979884, 40.09617165)
(116.09975780, 40.09617148)
(116.09975736, 40.09623008)
(116.09979843, 40.09623026)
```

### parkingSpace_64

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09979752, 40.09634733)
(116.09975648, 40.09634715)
(116.09975604, 40.09640575)
(116.09979711, 40.09640593)
```

### area_65

- 工具：`element-area` → `draw-tool-area-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10034803, 40.09532937)
(116.10035559, 40.09518639)
(116.10692692, 40.09525585)
(116.10692312, 40.09541937)
```

### area_66

- 工具：`element-area` → `draw-tool-area-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10737733, 40.09558195)
(116.10711457, 40.09558065)
(116.10708374, 40.09734746)
(116.10734848, 40.09734712)
```

### area_67

- 工具：`element-area` → `draw-tool-area-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10691098, 40.09748741)
(116.10690468, 40.09771770)
(116.10201240, 40.09768896)
(116.10201799, 40.09745870)
```

## 线状实体（8）

### signal_1

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09979981, 40.09305900)
(116.09980217, 40.09314352)
```

### signal_2

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09966383, 40.09290456)
(116.09979239, 40.09290467)
```

### signal_3

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09954144, 40.09539785)
(116.09939498, 40.09539703)
```

### signal_4

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09962008, 40.09510097)
(116.09978379, 40.09510176)
```

### signal_5

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09981890, 40.09525527)
(116.09981768, 40.09531223)
```

### signal_6

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09987692, 40.09766509)
(116.09987907, 40.09753519)
```

### signal_7

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09959190, 40.09738880)
(116.09974596, 40.09739072)
```

### signal_8

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09969100, 40.09725379)
(116.09974725, 40.09725531)
```

## Road 分组（131）

在 LayerTree 中按顺序点击 `+ Road` 创建 `road_1…`，多 section 用 Inspector 的 Add section，然后把对应 lane 行拖进 section：

- road_1：section_1: [lane_10, lane_1]
- road_2：section_1: [lane_13, lane_2]
- road_3：section_1: [lane_3]
- road_4：section_1: [lane_4, lane_11]
- road_5：section_1: [lane_6, lane_5]
- road_6：section_1: [lane_7]
- road_7：section_1: [lane_8]
- road_8：section_1: [lane_9]
- road_9：section_1: [lane_12]
- road_10：section_1: [lane_14]
- road_11：section_1: [lane_15]
- road_12：section_1: [lane_16]
- road_13：section_1: [lane_17]
- road_14：section_1: [lane_18]
- road_15：section_1: [lane_19]
- road_16：section_1: [lane_20, lane_21]
- road_17：section_1: [lane_22]
- road_18：section_1: [lane_23, lane_25, lane_26]
- road_19：section_1: [lane_24]
- road_20：section_1: [lane_27]
- road_21：section_1: [lane_28]
- road_22：section_1: [lane_30, lane_31, lane_29]
- road_23：section_1: [lane_32]
- road_24：section_1: [lane_33]
- road_25：section_1: [lane_34, lane_35, lane_36]
- road_26：section_1: [lane_37, lane_38, lane_39]
- road_27：section_1: [lane_40, lane_41, lane_42]
- road_28：section_1: [lane_43]
- road_29：section_1: [lane_44]
- road_30：section_1: [lane_45]
- road_31：section_1: [lane_47, lane_48, lane_46]
- road_32：section_1: [lane_49]
- road_33：section_1: [lane_50]
- road_34：section_1: [lane_51]
- road_35：section_1: [lane_52]
- road_36：section_1: [lane_53]
- road_37：section_1: [lane_55, lane_54]
- road_38：section_1: [lane_56]
- road_39：section_1: [lane_58, lane_57]
- road_40：section_1: [lane_59, lane_60, lane_61]
- road_41：section_1: [lane_63, lane_64, lane_62]
- road_42：section_1: [lane_65]
- road_43：section_1: [lane_67, lane_66]
- road_44：section_1: [lane_68]
- road_45：section_1: [lane_69, lane_70]
- road_46：section_1: [lane_72, lane_71]
- road_47：section_1: [lane_73]
- road_48：section_1: [lane_74]
- road_49：section_1: [lane_75]
- road_50：section_1: [lane_76]
- road_51：section_1: [lane_77]
- road_52：section_1: [lane_79, lane_78]
- road_53：section_1: [lane_80]
- road_54：section_1: [lane_81]
- road_55：section_1: [lane_84, lane_82]
- road_56：section_1: [lane_90, lane_83]
- road_57：section_1: [lane_85, lane_91]
- road_58：section_1: [lane_86, lane_87]
- road_59：section_1: [lane_89, lane_88]
- road_60：section_1: [lane_92]
- road_61：section_1: [lane_93]
- road_62：section_1: [lane_95, lane_94]
- road_63：section_1: [lane_97, lane_96]
- road_64：section_1: [lane_99, lane_98]
- road_65：section_1: [lane_101, lane_100]
- road_66：section_1: [lane_103, lane_102]
- road_67：section_1: [lane_105, lane_104]
- road_68：section_1: [lane_107, lane_106]
- road_69：section_1: [lane_109, lane_108]
- road_70：section_1: [lane_110]
- road_71：section_1: [lane_111]
- road_72：section_1: [lane_112, lane_113]
- road_73：section_1: [lane_115, lane_114]
- road_74：section_1: [lane_116, lane_117]
- road_75：section_1: [lane_119, lane_118]
- road_76：section_1: [lane_120]
- road_77：section_1: [lane_122, lane_121]
- road_78：section_1: [lane_124, lane_123]
- road_79：section_1: [lane_125, lane_126, lane_127]
- road_80：section_1: [lane_128, lane_129, lane_130]
- road_81：section_1: [lane_131]
- road_82：section_1: [lane_132]
- road_83：section_1: [lane_133]
- road_84：section_1: [lane_134]
- road_85：section_1: [lane_135, lane_136, lane_137]
- road_86：section_1: [lane_138]
- road_87：section_1: [lane_140, lane_141, lane_139]
- road_88：section_1: [lane_144, lane_145, lane_142]
- road_89：section_1: [lane_146, lane_147, lane_143]
- road_90：section_1: [lane_148]
- road_91：section_1: [lane_150, lane_149]
- road_92：section_1: [lane_151, lane_190]
- road_93：section_1: [lane_152]
- road_94：section_1: [lane_154, lane_155, lane_153]
- road_95：section_1: [lane_156, lane_157, lane_158]
- road_96：section_1: [lane_160, lane_161, lane_159]
- road_97：section_1: [lane_162, lane_163]
- road_98：section_1: [lane_165, lane_166, lane_164]
- road_99：section_1: [lane_167, lane_168, lane_169]
- road_100：section_1: [lane_171, lane_170]
- road_101：section_1: [lane_172]
- road_102：section_1: [lane_173, lane_174]
- road_103：section_1: [lane_176, lane_175]
- road_104：section_1: [lane_177, lane_220]
- road_105：section_1: [lane_178, lane_221]
- road_106：section_1: [lane_219, lane_179]
- road_107：section_1: [lane_205, lane_206, lane_180]
- road_108：section_1: [lane_181]
- road_109：section_1: [lane_182, lane_183, lane_184]
- road_110：section_1: [lane_185]
- road_111：section_1: [lane_186]
- road_112：section_1: [lane_223, lane_187]
- road_113：section_1: [lane_188, lane_189]
- road_114：section_1: [lane_191]
- road_115：section_1: [lane_192]
- road_116：section_1: [lane_193]
- road_117：section_1: [lane_194, lane_195, lane_196]
- road_118：section_1: [lane_197, lane_198]
- road_119：section_1: [lane_199]
- road_120：section_1: [lane_200, lane_201]
- road_121：section_1: [lane_202]
- road_122：section_1: [lane_203]
- road_123：section_1: [lane_204]
- road_124：section_1: [lane_208, lane_209, lane_207]
- road_125：section_1: [lane_211, lane_212, lane_210]
- road_126：section_1: [lane_213]
- road_127：section_1: [lane_214]
- road_128：section_1: [lane_216, lane_215]
- road_129：section_1: [lane_218, lane_217]
- road_130：section_1: [lane_222]
- road_131：section_1: [lane_224]
