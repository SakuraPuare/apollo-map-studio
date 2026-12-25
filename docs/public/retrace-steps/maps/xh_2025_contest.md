# 地图 `xh_2025_contest` 逐实体重绘步骤（完整版）

- 源文件：`assets/map_data/xh_2025_contest/base_map.bin`
- 投影：`+proj=utm +zone=50 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`（UTM 50N）
- 实体：lane 435 / road 349 / polygon 91 / line 30
- 抽稀：lane 点 34533 → 1283（容差 0.25 m）
- 配方：`tests/e2e/fixtures/draw-recipes/maps/xh_2025_contest.json`

## 通用操作

1. 打开空白工作区（Drawing 模式，Entities: 0）。
2. 关闭吸附/网格（避免点位被吸附改写）。
3. 将视野对准 bounds：西南 (116.09935618, 40.08515106)，东北 (116.11414100, 40.09329208)；大地图按实体逐个放大（见每条步骤）。
4. Lane：`element-lane` → 选宽度/方向/数量 → `draw-tool-lane-drawBezier` → 依次单击锚点 → `Enter`。
5. Polygon：`element-<type>` → `draw-tool-<type>-drawPolygon` → 依次单击顶点 → `Enter`。
6. Line：`element-<type>` → `draw-tool-<type>-drawPolyline` → 依次单击端点 → `Enter`。
7. 导出：`File → Export base_map txt` → Custom PROJ 粘贴上方投影 → Use this projection。
8. 回读：`File → Import Apollo Map` 导入导出 txt，核对状态栏 lane/road 计数。

## 车道（435）

### lane_1

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_1
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09935820, 40.09099605)
(116.09950082, 40.09099765)
```

### lane_2

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_2
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09977181, 40.09116296)
(116.09977025, 40.09129989)
```

### lane_3

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_3
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10704946, 40.09022931)
(116.10704099, 40.09092159)
```

### lane_4

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_4
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10704099, 40.09092159)
(116.10704125, 40.09099304)
```

### lane_5

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_5
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10695045, 40.08707751)
(116.10695134, 40.08697794)
```

### lane_6

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_5
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10699808, 40.08707692)
(116.10699897, 40.08697819)
```

### lane_7

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_6
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10709412, 40.08697660)
(116.10708997, 40.08707695)
```

### lane_8

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_7
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09970941, 40.08564279)
(116.09971075, 40.08558786)
```

### lane_9

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_8
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10716285, 40.08686721)
(116.10732635, 40.08686800)
```

### lane_10

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_9
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10732776, 40.08690653)
(116.10716235, 40.08690525)
```

### lane_11

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_10
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10699897, 40.08697819)
(116.10700165, 40.08680636)
```

### lane_12

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_10
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10695134, 40.08697794)
(116.10695390, 40.08680544)
```

### lane_13

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_11
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10709546, 40.08680663)
(116.10709412, 40.08697660)
```

### lane_14

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_12
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10859692, 40.08691807)
(116.10839706, 40.08691635)
```

### lane_15

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_13
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10839524, 40.08687970)
(116.10859803, 40.08688148)
```

### lane_16

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_14
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10716235, 40.08690525)
(116.10713215, 40.08690892)
(116.10711100, 40.08692176)
(116.10709923, 40.08694301)
(116.10709412, 40.08697660)
```

### lane_17

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_15
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10709546, 40.08680663)
(116.10709955, 40.08683511)
(116.10711073, 40.08685251)
(116.10713202, 40.08686366)
(116.10716285, 40.08686721)
```

### lane_18

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_16
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10839706, 40.08691635)
(116.10732776, 40.08690653)
```

### lane_19

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_17
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10732635, 40.08686800)
(116.10742153, 40.08686921)
```

### lane_20

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_18
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10765551, 40.08674596)
(116.10814262, 40.08674905)
```

### lane_21

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_19
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10742153, 40.08686921)
(116.10836257, 40.08688020)
```

### lane_22

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_20
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10836257, 40.08688020)
(116.10839524, 40.08687970)
```

### lane_23

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_21
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10695390, 40.08680544)
(116.10697098, 40.08563301)
```

### lane_24

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_22
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10700165, 40.08680636)
(116.10701845, 40.08557115)
```

### lane_25

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_23
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10711026, 40.08557147)
(116.10710907, 40.08561591)
```

### lane_26

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_24
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09992138, 40.08531915)
(116.10000781, 40.08531967)
```

### lane_27

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_25
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10721813, 40.08554786)
(116.10716457, 40.08554724)
```

### lane_28

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_26
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10716457, 40.08554724)
(116.10686234, 40.08554498)
```

### lane_29

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_25
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10721875, 40.08551263)
(116.10716461, 40.08551123)
```

### lane_30

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_26
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10716461, 40.08551123)
(116.10686281, 40.08550870)
```

### lane_31

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_27
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10861096, 40.08555685)
(116.10731184, 40.08554846)
```

### lane_32

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_28
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10711671, 40.08516676)
(116.10711552, 40.08530688)
```

### lane_33

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_28
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10706991, 40.08516653)
(116.10706871, 40.08530665)
```

### lane_34

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_29
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10702191, 40.08530641)
(116.10702310, 40.08516629)
```

### lane_35

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_29
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10697510, 40.08530618)
(116.10697630, 40.08516606)
```

### lane_36

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_30
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10711552, 40.08530688)
(116.10711026, 40.08557147)
```

### lane_37

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_31
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10701845, 40.08557115)
(116.10702191, 40.08530641)
```

### lane_38

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_32
- 锚点（3 个，依次单击后 Enter）：
```text
(116.10710907, 40.08561591)
(116.10710147, 40.08590414)
(116.10709546, 40.08680663)
```

### lane_39

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_33
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09958161, 40.08549606)
(116.09947758, 40.08549466)
```

### lane_40

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_34
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09971389, 40.08526667)
(116.09971668, 40.08515106)
```

### lane_41

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_35
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11413732, 40.08558240)
(116.11397532, 40.08558194)
```

### lane_42

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_33
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09958243, 40.08546027)
(116.09947839, 40.08545886)
```

### lane_43

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_33
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09958422, 40.08542449)
(116.09947921, 40.08542305)
```

### lane_44

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_36
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09948087, 40.08535145)
(116.09958587, 40.08535346)
```

### lane_45

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_36
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09948171, 40.08531565)
(116.09958574, 40.08531739)
```

### lane_46

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_7
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09975580, 40.08564345)
(116.09975714, 40.08558852)
```

### lane_47

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_34
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09975983, 40.08526732)
(116.09976264, 40.08515171)
```

### lane_48

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_37
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09980860, 40.08515237)
(116.09980578, 40.08526798)
```

### lane_49

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_37
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09985456, 40.08515303)
(116.09985173, 40.08526864)
```

### lane_50

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_38
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09971075, 40.08558786)
(116.09971389, 40.08526667)
```

### lane_51

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_38
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09975714, 40.08558852)
(116.09975983, 40.08526732)
```

### lane_52

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_39
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09958574, 40.08531739)
(116.09992138, 40.08531915)
```

### lane_53

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_40
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09991730, 40.08549824)
(116.09958161, 40.08549606)
```

### lane_54

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_41
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09991776, 40.08546242)
(116.09958243, 40.08546027)
```

### lane_55

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_42
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11368164, 40.08544014)
(116.11384364, 40.08544070)
```

### lane_56

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_42
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11368061, 40.08540641)
(116.11384436, 40.08540638)
```

### lane_57

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_43
- 锚点（3 个，依次单击后 Enter）：
```text
(116.11339263, 40.08557574)
(116.11183273, 40.08556604)
(116.10897353, 40.08555789)
```

### lane_58

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_44
- 锚点（4 个，依次单击后 Enter）：
```text
(116.11339451, 40.08554140)
(116.11183461, 40.08553173)
(116.10860917, 40.08552257)
(116.10731061, 40.08551328)
```

### lane_59

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_45
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11349466, 40.08550768)
(116.11324759, 40.08550615)
```

### lane_60

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_46
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11340025, 40.08540405)
(116.11368061, 40.08540641)
```

### lane_61

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_47
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09980578, 40.08526798)
(116.09980435, 40.08558986)
```

### lane_62

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_47
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09985173, 40.08526864)
(116.09985157, 40.08559119)
```

### lane_63

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_48
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09977764, 40.09078801)
(116.09977608, 40.09092493)
```

### lane_64

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_48
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09972789, 40.09078767)
(116.09972631, 40.09092460)
```

### lane_65

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_49
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09967655, 40.09092426)
(116.09967814, 40.09078734)
```

### lane_66

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_49
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09962678, 40.09092392)
(116.09962839, 40.09078700)
```

### lane_67

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_50
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09967814, 40.09078734)
(116.09970339, 40.08911479)
```

### lane_68

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_51
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09980302, 40.08564479)
(116.09975449, 40.08896681)
```

### lane_69

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_1
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09935752, 40.09103169)
(116.09950015, 40.09103327)
```

### lane_70

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_52
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09949948, 40.09106890)
(116.09935685, 40.09106732)
```

### lane_71

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_52
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09949880, 40.09110453)
(116.09935618, 40.09110295)
```

### lane_72

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_2
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09972206, 40.09116263)
(116.09972048, 40.09129955)
```

### lane_73

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=19.4444
- 所属 road：road_53
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09967072, 40.09129922)
(116.09967231, 40.09116229)
```

### lane_74

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_53
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09962095, 40.09129888)
(116.09962256, 40.09116195)
```

### lane_75

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_54
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09962256, 40.09116195)
(116.09962678, 40.09092392)
```

### lane_76

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_54
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09967231, 40.09116229)
(116.09967655, 40.09092426)
```

### lane_77

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_55
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09972631, 40.09092460)
(116.09972206, 40.09116263)
```

### lane_78

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_55
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09977608, 40.09092493)
(116.09977181, 40.09116296)
```

### lane_79

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_56
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09977025, 40.09129989)
(116.09974417, 40.09288237)
```

### lane_80

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_57
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09972048, 40.09129955)
(116.09969605, 40.09287895)
```

### lane_81

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_58
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10694754, 40.09099324)
(116.10694943, 40.09092263)
```

### lane_82

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_58
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10690071, 40.09099271)
(116.10690362, 40.09092295)
```

### lane_83

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_59
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10665810, 40.09111507)
(116.10676354, 40.09111575)
```

### lane_84

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_60
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09950015, 40.09103327)
(116.09986863, 40.09103739)
```

### lane_85

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_61
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09987553, 40.09110841)
(116.09949880, 40.09110453)
```

### lane_86

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_62
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09987182, 40.09107311)
(116.09949948, 40.09106890)
```

### lane_87

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_63
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09986863, 40.09103739)
(116.10665810, 40.09111507)
```

### lane_88

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_64
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10703556, 40.09131933)
(116.10700735, 40.09293558)
```

### lane_89

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_65
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10665875, 40.09115262)
(116.09991921, 40.09107367)
```

### lane_90

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_66
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11352784, 40.08573629)
(116.11352813, 40.08565099)
```

### lane_91

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_67
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11324362, 40.09116337)
(116.11335990, 40.09116404)
```

### lane_92

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_68
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11335953, 40.09120308)
(116.11324404, 40.09120304)
```

### lane_93

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_68
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11335915, 40.09124212)
(116.11324446, 40.09124270)
```

### lane_94

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_69
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11324404, 40.09120304)
(116.10714245, 40.09115714)
```

### lane_95

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_70
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11324446, 40.09124270)
(116.10727250, 40.09119611)
```

### lane_96

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_71
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11310989, 40.09306910)
(116.11329159, 40.09306942)
```

### lane_97

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_72
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10732890, 40.09301937)
(116.11310989, 40.09306910)
```

### lane_98

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_73
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11348250, 40.09107502)
(116.11348337, 40.09099356)
```

### lane_99

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_74
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11348337, 40.09099356)
(116.11352784, 40.08573629)
```

### lane_100

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_73
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11353008, 40.09107554)
(116.11353074, 40.09099393)
```

### lane_101

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_66
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11357910, 40.08573612)
(116.11358087, 40.08565081)
```

### lane_102

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_75
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11362549, 40.09099466)
(116.11362442, 40.09107597)
```

### lane_103

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_76
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11347417, 40.09144871)
(116.11347678, 40.09133159)
```

### lane_104

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_77
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11352371, 40.09145162)
(116.11352573, 40.09133270)
```

### lane_105

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_78
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11362442, 40.09107597)
(116.11362094, 40.09133207)
```

### lane_106

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_79
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11347678, 40.09133159)
(116.11348250, 40.09107502)
```

### lane_107

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_80
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11362094, 40.09133207)
(116.11361927, 40.09145484)
```

### lane_108

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_74
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11353074, 40.09099393)
(116.11357910, 40.08573612)
```

### lane_109

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_81
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11310955, 40.09318209)
(116.10732831, 40.09313236)
```

### lane_110

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_72
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10732870, 40.09305703)
(116.11310978, 40.09310677)
```

### lane_111

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_82
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10874212, 40.08676393)
(116.10874966, 40.08569570)
```

### lane_112

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_83
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10875781, 40.09092528)
(116.10875738, 40.09098066)
```

### lane_113

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_84
- 锚点（7 个，依次单击后 Enter）：
```text
(116.10859803, 40.08688148)
(116.10866600, 40.08687615)
(116.10869095, 40.08686813)
(116.10870853, 40.08685743)
(116.10872209, 40.08684296)
(116.10873293, 40.08682170)
(116.10874212, 40.08676393)
```

### lane_114

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_85
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10873809, 40.08700267)
(116.10873009, 40.08696379)
(116.10870555, 40.08693844)
(116.10866173, 40.08692336)
(116.10859692, 40.08691807)
```

### lane_115

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_86
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10874966, 40.08569570)
(116.10874229, 40.08563300)
(116.10873255, 40.08560941)
(116.10871685, 40.08558878)
(116.10869824, 40.08557491)
(116.10867529, 40.08556518)
(116.10864460, 40.08555885)
(116.10861096, 40.08555685)
```

### lane_116

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_87
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10880088, 40.08569591)
(116.10879256, 40.08676413)
```

### lane_117

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_88
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10897353, 40.08555789)
(116.10861096, 40.08555685)
```

### lane_118

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_89
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10897353, 40.08555789)
(116.10889617, 40.08556533)
(116.10886658, 40.08557515)
(116.10884277, 40.08558933)
(116.10882452, 40.08560809)
(116.10881160, 40.08563166)
(116.10880380, 40.08566024)
(116.10880088, 40.08569591)
```

### lane_119

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_90
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10853361, 40.09109010)
(116.10861656, 40.09108378)
(116.10864588, 40.09107575)
(116.10866924, 40.09106438)
(116.10868699, 40.09104960)
(116.10869947, 40.09103133)
(116.10870701, 40.09100949)
(116.10871000, 40.09098047)
```

### lane_120

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_91
- 锚点（7 个，依次单击后 Enter）：
```text
(116.10875738, 40.09098066)
(116.10876607, 40.09103151)
(116.10877771, 40.09105089)
(116.10879463, 40.09106643)
(116.10881433, 40.09107713)
(116.10884202, 40.09108579)
(116.10891564, 40.09109288)
```

### lane_121

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_92
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11371429, 40.09307189)
(116.11382407, 40.09307253)
```

### lane_122

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_92
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11371392, 40.09310955)
(116.11382370, 40.09311019)
```

### lane_123

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_93
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11382295, 40.09318551)
(116.11371254, 40.09318487)
```

### lane_124

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_94
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11372290, 40.09112642)
(116.11383738, 40.09112686)
```

### lane_125

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_94
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11372264, 40.09116550)
(116.11383713, 40.09116596)
```

### lane_126

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_95
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11383686, 40.09120505)
(116.11372238, 40.09120458)
```

### lane_127

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_95
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11383659, 40.09124415)
(116.11372211, 40.09124366)
```

### lane_128

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_96
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11345424, 40.09296692)
(116.11347417, 40.09144871)
```

### lane_129

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_97
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11350335, 40.09296730)
(116.11352371, 40.09145162)
```

### lane_130

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_98
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10714124, 40.09111854)
(116.10891493, 40.09113160)
```

### lane_131

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_99
- 锚点（7 个，依次单击后 Enter）：
```text
(116.10689527, 40.09131926)
(116.10688853, 40.09126135)
(116.10687995, 40.09124066)
(116.10686604, 40.09122205)
(116.10684754, 40.09120807)
(116.10682434, 40.09119842)
(116.10676435, 40.09119090)
```

### lane_132

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_100
- 锚点（6 个，依次单击后 Enter）：
```text
(116.09950082, 40.09099765)
(116.09958271, 40.09099415)
(116.09963614, 40.09098157)
(116.09965365, 40.09097190)
(116.09966696, 40.09095836)
(116.09967655, 40.09092426)
```

### lane_133

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_101
- 锚点（5 个，依次单击后 Enter）：
```text
(116.09950082, 40.09099765)
(116.09955657, 40.09099420)
(116.09959705, 40.09098093)
(116.09961964, 40.09095740)
(116.09962678, 40.09092392)
```

### lane_134

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_102
- 锚点（5 个，依次单击后 Enter）：
```text
(116.09977608, 40.09092493)
(116.09978072, 40.09097607)
(116.09979618, 40.09101014)
(116.09982495, 40.09103057)
(116.09986863, 40.09103739)
```

### lane_135

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_103
- 锚点（5 个，依次单击后 Enter）：
```text
(116.09987553, 40.09110841)
(116.09982815, 40.09111210)
(116.09979651, 40.09112169)
(116.09977848, 40.09113743)
(116.09977181, 40.09116296)
```

### lane_136

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_104
- 锚点（9 个，依次单击后 Enter）：
```text
(116.09972631, 40.09092460)
(116.09972272, 40.09096085)
(116.09971253, 40.09099164)
(116.09969526, 40.09101708)
(116.09967281, 40.09103582)
(116.09964065, 40.09105139)
(116.09960374, 40.09106129)
(116.09955492, 40.09106744)
(116.09949948, 40.09106890)
```

### lane_137

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_105
- 锚点（7 个，依次单击后 Enter）：
```text
(116.11329159, 40.09306942)
(116.11336523, 40.09306376)
(116.11339149, 40.09305695)
(116.11341508, 40.09304598)
(116.11343108, 40.09303322)
(116.11344382, 40.09301537)
(116.11345424, 40.09296692)
```

### lane_138

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_106
- 锚点（5 个，依次单击后 Enter）：
```text
(116.11336028, 40.09112500)
(116.11341828, 40.09112230)
(116.11345556, 40.09111343)
(116.11347574, 40.09109843)
(116.11348250, 40.09107502)
```

### lane_139

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_107
- 锚点（5 个，依次单击后 Enter）：
```text
(116.11362442, 40.09107597)
(116.11362927, 40.09109833)
(116.11364618, 40.09111412)
(116.11367773, 40.09112344)
(116.11372290, 40.09112642)
```

### lane_140

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_108
- 锚点（5 个，依次单击后 Enter）：
```text
(116.11347678, 40.09133159)
(116.11347024, 40.09128983)
(116.11344944, 40.09126314)
(116.11341318, 40.09124750)
(116.11335915, 40.09124212)
```

### lane_141

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_109
- 锚点（5 个，依次单击后 Enter）：
```text
(116.11372211, 40.09124366)
(116.11367525, 40.09124880)
(116.11364522, 40.09126413)
(116.11362738, 40.09129097)
(116.11362094, 40.09133207)
```

### lane_142

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_110
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11336028, 40.09112500)
(116.11372290, 40.09112642)
```

### lane_143

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_111
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11372211, 40.09124366)
(116.11335915, 40.09124212)
```

### lane_144

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_112
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11352573, 40.09133270)
(116.11353008, 40.09107554)
```

### lane_145

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_113
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10686638, 40.09293417)
(116.10689527, 40.09131926)
```

### lane_146

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_114
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10673730, 40.09313267)
(116.10644888, 40.09313014)
```

### lane_147

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_115
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10691316, 40.09293489)
(116.10694079, 40.09137370)
```

### lane_148

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_116
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10713652, 40.09301848)
(116.10732890, 40.09301937)
```

### lane_149

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_116
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10713661, 40.09305614)
(116.10732870, 40.09305703)
```

### lane_150

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_117
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10732831, 40.09313236)
(116.10713678, 40.09313146)
```

### lane_151

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_118
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10713678, 40.09313146)
(116.10673730, 40.09313267)
```

### lane_152

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_119
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10673758, 40.09305734)
(116.10713661, 40.09305614)
```

### lane_153

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_119
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10673772, 40.09301968)
(116.10713652, 40.09301848)
```

### lane_154

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_120
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09991067, 40.09308138)
(116.09984403, 40.09308269)
```

### lane_155

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_121
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09947338, 40.09308073)
(116.09938919, 40.09308028)
```

### lane_156

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_122
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09984504, 40.09296972)
(116.09991706, 40.09297053)
```

### lane_157

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_123
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10644888, 40.09313014)
(116.10281327, 40.09310102)
```

### lane_158

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_124
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09959558, 40.09318438)
(116.09959967, 40.09288048)
```

### lane_159

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_125
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09938986, 40.09300496)
(116.09947406, 40.09300541)
```

### lane_160

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_125
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09939020, 40.09296730)
(116.09947440, 40.09296775)
```

### lane_161

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_126
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09974417, 40.09288237)
(116.09973922, 40.09318296)
```

### lane_162

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_127
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09969605, 40.09287895)
(116.09969134, 40.09318352)
```

### lane_163

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_128
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09959967, 40.09288048)
(116.09962095, 40.09129888)
```

### lane_164

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_129
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09947440, 40.09296775)
(116.09984504, 40.09296972)
```

### lane_165

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_130
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10705263, 40.08996980)
(116.10705884, 40.09000772)
(116.10707969, 40.09003401)
(116.10711690, 40.09004944)
(116.10717232, 40.09005476)
```

### lane_166

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_131
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10878783, 40.08707397)
(116.10875781, 40.09092528)
```

### lane_167

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_132
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10871000, 40.09098043)
(116.10871039, 40.09092505)
```

### lane_168

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_133
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10871039, 40.09092505)
(116.10871532, 40.09022708)
```

### lane_169

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_134
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10871712, 40.08997195)
(116.10873758, 40.08707373)
```

### lane_170

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_135
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10857718, 40.09010197)
(116.10844771, 40.09010130)
```

### lane_171

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_136
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10871532, 40.09022708)
(116.10871712, 40.08997195)
```

### lane_172

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_137
- 锚点（7 个，依次单击后 Enter）：
```text
(116.10871532, 40.09022708)
(116.10870725, 40.09016870)
(116.10869800, 40.09014913)
(116.10868326, 40.09013147)
(116.10866380, 40.09011819)
(116.10863950, 40.09010902)
(116.10857718, 40.09010197)
```

### lane_173

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_138
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10705263, 40.08996980)
(116.10704946, 40.09022931)
```

### lane_174

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_139
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10759631, 40.08993102)
(116.10808677, 40.08993152)
```

### lane_175

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_140
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11353205, 40.08530175)
(116.11353273, 40.08524187)
```

### lane_176

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_140
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11358479, 40.08530210)
(116.11358547, 40.08524222)
```

### lane_177

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_141
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11369094, 40.08524292)
(116.11369027, 40.08530280)
```

### lane_178

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_142
- 锚点（5 个，依次单击后 Enter）：
```text
(116.11352813, 40.08565099)
(116.11352063, 40.08561665)
(116.11349771, 40.08559417)
(116.11345656, 40.08558063)
(116.11339263, 40.08557574)
```

### lane_179

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_143
- 锚点（7 个，依次单击后 Enter）：
```text
(116.11352813, 40.08565099)
(116.11352004, 40.08559951)
(116.11351017, 40.08558132)
(116.11349620, 40.08556677)
(116.11347796, 40.08555567)
(116.11345529, 40.08554786)
(116.11339451, 40.08554140)
```

### lane_180

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_144
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11352813, 40.08565099)
(116.11353205, 40.08530175)
```

### lane_181

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_144
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11358087, 40.08565081)
(116.11358479, 40.08530210)
```

### lane_182

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_145
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11369027, 40.08530280)
(116.11368624, 40.08565211)
```

### lane_183

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_146
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10683310, 40.08747409)
(116.10694770, 40.08732329)
```

### lane_184

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_147
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10680609, 40.08968208)
(116.10683310, 40.08747409)
```

### lane_185

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_148
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10691401, 40.08989421)
(116.10691473, 40.08983511)
```

### lane_186

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_149
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10691473, 40.08983511)
(116.10680609, 40.08968208)
```

### lane_187

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_150
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10690362, 40.09092295)
(116.10691563, 40.08993617)
```

### lane_188

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_151
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10691563, 40.08993617)
(116.10691871, 40.08968335)
```

### lane_189

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_152
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10691871, 40.08968335)
(116.10694597, 40.08744519)
```

### lane_190

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_153
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10694943, 40.09092263)
(116.10699808, 40.08707692)
```

### lane_191

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_154
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10708997, 40.08707695)
(116.10705263, 40.08996980)
```

### lane_192

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_155
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10694786, 40.08729013)
(116.10695045, 40.08707751)
```

### lane_193

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_156
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10694597, 40.08744519)
(116.10694786, 40.08729013)
```

### lane_194

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_157
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10873758, 40.08707373)
(116.10874212, 40.08676393)
```

### lane_195

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_158
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10879256, 40.08676413)
(116.10878783, 40.08707397)
```

### lane_196

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_159
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10671153, 40.08532768)
(116.10686275, 40.08532856)
```

### lane_197

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_36
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09948256, 40.08527984)
(116.09958659, 40.08528132)
```

### lane_198

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_160
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09958659, 40.08528132)
(116.09992327, 40.08528345)
```

### lane_199

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_42
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11367959, 40.08537267)
(116.11384507, 40.08537206)
```

### lane_200

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_161
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10686275, 40.08532856)
(116.10721990, 40.08533088)
```

### lane_201

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_162
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11349553, 40.08543907)
(116.11368164, 40.08544014)
```

### lane_202

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_163
- 锚点（9 个，依次单击后 Enter）：
```text
(116.11349553, 40.08543907)
(116.11351194, 40.08543977)
(116.11352781, 40.08544663)
(116.11353809, 40.08545807)
(116.11354240, 40.08547478)
(116.11353877, 40.08548860)
(116.11352809, 40.08549999)
(116.11351416, 40.08550588)
(116.11349466, 40.08550768)
```

### lane_203

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_164
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10697098, 40.08563301)
(116.10697510, 40.08530618)
```

### lane_204

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_165
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10671091, 40.08536264)
(116.10693713, 40.08536468)
```

### lane_205

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_166
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10693713, 40.08536468)
(116.10721886, 40.08536751)
```

### lane_206

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_167
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10670948, 40.08539867)
(116.10694072, 40.08540087)
```

### lane_207

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_168
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10693977, 40.08547325)
(116.10677192, 40.08547178)
```

### lane_208

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_169
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10694072, 40.08540087)
(116.10714391, 40.08540281)
```

### lane_209

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_170
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10694072, 40.08540087)
(116.10695918, 40.08540136)
(116.10697663, 40.08540781)
(116.10698776, 40.08541887)
(116.10699265, 40.08543541)
(116.10698818, 40.08545226)
(116.10697722, 40.08546402)
(116.10695958, 40.08547159)
(116.10693977, 40.08547325)
```

### lane_210

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_171
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10694072, 40.08540087)
(116.10697280, 40.08540347)
(116.10700011, 40.08541111)
(116.10702080, 40.08542309)
(116.10703751, 40.08544048)
(116.10705024, 40.08546386)
(116.10705896, 40.08549381)
(116.10706443, 40.08557152)
```

### lane_211

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_172
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10714266, 40.08547502)
(116.10693977, 40.08547325)
```

### lane_212

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_173
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10714391, 40.08540281)
(116.10721849, 40.08540352)
```

### lane_213

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_174
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10721969, 40.08547680)
(116.10714266, 40.08547502)
```

### lane_214

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_175
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10714266, 40.08547502)
(116.10712238, 40.08547346)
(116.10710421, 40.08546598)
(116.10709363, 40.08545426)
(116.10709019, 40.08544030)
(116.10709485, 40.08542344)
(116.10710554, 40.08541166)
(116.10712196, 40.08540410)
(116.10714391, 40.08540281)
```

### lane_215

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_176
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10706871, 40.08530665)
(116.10706443, 40.08557152)
```

### lane_216

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_177
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10701845, 40.08557115)
(116.10702666, 40.08549334)
(116.10703619, 40.08546341)
(116.10704933, 40.08544025)
(116.10706607, 40.08542324)
(116.10708643, 40.08541175)
(116.10711303, 40.08540474)
(116.10714391, 40.08540281)
```

### lane_217

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_178
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09958587, 40.08535346)
(116.09987937, 40.08535527)
```

### lane_218

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_179
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09987937, 40.08535527)
(116.10000820, 40.08535605)
```

### lane_219

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_180
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09987896, 40.08542635)
(116.09958422, 40.08542449)
```

### lane_220

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_181
- 锚点（9 个，依次单击后 Enter）：
```text
(116.09987896, 40.08542635)
(116.09985512, 40.08542509)
(116.09983383, 40.08541750)
(116.09982150, 40.08540534)
(116.09981762, 40.08539087)
(116.09982339, 40.08537361)
(116.09983627, 40.08536197)
(116.09985596, 40.08535523)
(116.09987937, 40.08535527)
```

### lane_221

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_182
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10670853, 40.08547123)
(116.10009918, 40.08542780)
```

### lane_222

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_183
- 锚点（7 个，依次单击后 Enter）：
```text
(116.09975714, 40.08558852)
(116.09976654, 40.08547584)
(116.09978804, 40.08540529)
(116.09980331, 40.08538308)
(116.09982322, 40.08536717)
(116.09984858, 40.08535796)
(116.09987937, 40.08535527)
```

### lane_223

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_184
- 锚点（5 个，依次单击后 Enter）：
```text
(116.09991730, 40.08549824)
(116.09988748, 40.08550306)
(116.09986795, 40.08551876)
(116.09985598, 40.08554847)
(116.09985157, 40.08559119)
```

### lane_224

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_185
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10697098, 40.08563301)
(116.10696506, 40.08559230)
(116.10694656, 40.08556636)
(116.10691152, 40.08555014)
(116.10686234, 40.08554498)
```

### lane_225

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_186
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10721813, 40.08554786)
(116.10716920, 40.08555137)
(116.10713593, 40.08556301)
(116.10711653, 40.08558327)
(116.10710907, 40.08561591)
```

### lane_226

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_187
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10717232, 40.09005476)
(116.10722837, 40.09005551)
```

### lane_227

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_188
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10722837, 40.09005551)
(116.10740817, 40.09005717)
```

### lane_228

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_189
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10722604, 40.09009533)
(116.10717177, 40.09009414)
```

### lane_229

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_190
- 锚点（6 个，依次单击后 Enter）：
```text
(116.10717177, 40.09009414)
(116.10711797, 40.09010032)
(116.10709689, 40.09010968)
(116.10707969, 40.09012378)
(116.10705773, 40.09016472)
(116.10704946, 40.09022931)
```

### lane_230

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_191
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10844976, 40.09006206)
(116.10857745, 40.09006258)
```

### lane_231

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_192
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10857745, 40.09006258)
(116.10864344, 40.09005712)
(116.10868494, 40.09004105)
(116.10870881, 40.09001378)
(116.10871712, 40.08997195)
```

### lane_232

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_193
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10844771, 40.09010130)
(116.10722604, 40.09009533)
```

### lane_233

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_120
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09990446, 40.09311597)
(116.09984369, 40.09312035)
```

### lane_234

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_114
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10673674, 40.09317032)
(116.10644832, 40.09316780)
```

### lane_235

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_117
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10732801, 40.09317002)
(116.10713648, 40.09316911)
```

### lane_236

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_194
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11329115, 40.09322007)
(116.11310944, 40.09321975)
```

### lane_237

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_93
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11382258, 40.09322317)
(116.11371248, 40.09322253)
```

### lane_238

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_195
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11344970, 40.09328983)
(116.11344995, 40.09327060)
```

### lane_239

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_196
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11364610, 40.09296592)
(116.11364196, 40.09327027)
```

### lane_240

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_197
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11371248, 40.09322253)
(116.11329115, 40.09322007)
```

### lane_241

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_198
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11329159, 40.09306942)
(116.11371429, 40.09307189)
```

### lane_242

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_80
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11366832, 40.09133245)
(116.11366664, 40.09145522)
```

### lane_243

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_199
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11366664, 40.09145522)
(116.11364610, 40.09296592)
```

### lane_244

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_81
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11310944, 40.09321975)
(116.10732801, 40.09317002)
```

### lane_245

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_200
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10700297, 40.09322831)
(116.10700323, 40.09326544)
```

### lane_246

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_201
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10690974, 40.09326474)
(116.10691021, 40.09322762)
```

### lane_247

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_201
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10686260, 40.09326439)
(116.10686306, 40.09322727)
```

### lane_248

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_202
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10686306, 40.09322727)
(116.10686638, 40.09293417)
```

### lane_249

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_203
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10691021, 40.09322762)
(116.10691316, 40.09293489)
```

### lane_250

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_118
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10713648, 40.09316911)
(116.10673674, 40.09317032)
```

### lane_251

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_200
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10704939, 40.09322865)
(116.10705037, 40.09326578)
```

### lane_252

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_204
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10708268, 40.09131954)
(116.10705429, 40.09293494)
```

### lane_253

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_205
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10676232, 40.09107718)
(116.10682574, 40.09107258)
(116.10686594, 40.09105867)
(116.10689120, 40.09103274)
(116.10690071, 40.09099271)
```

### lane_254

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_206
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10727250, 40.09119611)
(116.10714380, 40.09119387)
```

### lane_255

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_207
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10727250, 40.09119611)
(116.10718676, 40.09119988)
(116.10715272, 40.09120825)
(116.10712584, 40.09122101)
(116.10710575, 40.09123814)
(116.10709209, 40.09125965)
(116.10708448, 40.09128552)
(116.10708268, 40.09131954)
```

### lane_256

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_208
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10714380, 40.09119387)
(116.10676435, 40.09119090)
```

### lane_257

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_209
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10704125, 40.09099304)
(116.10703556, 40.09131933)
```

### lane_258

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_210
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10714245, 40.09115714)
(116.10676475, 40.09115432)
```

### lane_259

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_211
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10676354, 40.09111575)
(116.10714124, 40.09111854)
```

### lane_260

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_212
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10676232, 40.09107718)
(116.10713854, 40.09107993)
```

### lane_261

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_213
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10694175, 40.09131944)
(116.10694754, 40.09099324)
```

### lane_262

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_214
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10689527, 40.09131926)
(116.10690071, 40.09099271)
```

### lane_263

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_215
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10700735, 40.09293558)
(116.10700297, 40.09322831)
```

### lane_264

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_216
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10705429, 40.09293494)
(116.10704939, 40.09322865)
```

### lane_265

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_217
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10705429, 40.09293494)
(116.10705936, 40.09297346)
(116.10707423, 40.09299919)
(116.10709934, 40.09301367)
(116.10713652, 40.09301848)
```

### lane_266

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_218
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10673772, 40.09301968)
(116.10679801, 40.09301479)
(116.10683604, 40.09299983)
(116.10685822, 40.09297414)
(116.10686638, 40.09293417)
```

### lane_267

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_219
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10713678, 40.09313146)
(116.10707912, 40.09312823)
(116.10703367, 40.09311976)
(116.10699318, 40.09310436)
(116.10696324, 40.09308389)
(116.10694046, 40.09305715)
(116.10692465, 40.09302383)
(116.10691561, 40.09298361)
(116.10691316, 40.09293489)
```

### lane_268

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_220
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10673758, 40.09305734)
(116.10680752, 40.09306062)
(116.10686187, 40.09306843)
(116.10690656, 40.09308096)
(116.10694210, 40.09309835)
(116.10696900, 40.09312072)
(116.10698889, 40.09315052)
(116.10700000, 40.09318642)
(116.10700297, 40.09322831)
```

### lane_269

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_221
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10676354, 40.09111575)
(116.10683242, 40.09111915)
(116.10689046, 40.09112857)
(116.10693810, 40.09114425)
(116.10697355, 40.09116476)
(116.10700067, 40.09119117)
(116.10702089, 40.09122624)
(116.10703237, 40.09126856)
(116.10703556, 40.09131933)
```

### lane_270

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=19.4444
- 所属 road：road_222
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10704125, 40.09099304)
(116.10703757, 40.09103316)
(116.10702567, 40.09106741)
(116.10700484, 40.09109586)
(116.10697689, 40.09111716)
(116.10693685, 40.09113466)
(116.10688984, 40.09114593)
(116.10683278, 40.09115246)
(116.10676475, 40.09115432)
```

### lane_271

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_223
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10704125, 40.09099304)
(116.10704700, 40.09103301)
(116.10706464, 40.09105985)
(116.10709503, 40.09107501)
(116.10713854, 40.09107993)
```

### lane_272

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_224
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11373732, 40.08565349)
(116.11373316, 40.08573876)
```

### lane_273

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_75
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11367287, 40.09099503)
(116.11367180, 40.09107634)
```

### lane_274

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_225
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11373316, 40.08573876)
(116.11367287, 40.09099503)
```

### lane_275

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_110
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11335990, 40.09116404)
(116.11372264, 40.09116550)
```

### lane_276

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_78
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11367180, 40.09107634)
(116.11366832, 40.09133245)
```

### lane_277

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_141
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11374368, 40.08524327)
(116.11374301, 40.08530315)
```

### lane_278

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_145
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11374301, 40.08530315)
(116.11373732, 40.08565349)
```

### lane_279

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_226
- 锚点（9 个，依次单击后 Enter）：
```text
(116.11349553, 40.08543907)
(116.11354565, 40.08544249)
(116.11358821, 40.08545251)
(116.11362094, 40.08546822)
(116.11364711, 40.08549059)
(116.11366672, 40.08552006)
(116.11367976, 40.08555709)
(116.11368620, 40.08560216)
(116.11368624, 40.08565211)
```

### lane_280

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_227
- 锚点（9 个，依次单击后 Enter）：
```text
(116.11362442, 40.09107597)
(116.11362242, 40.09109303)
(116.11361235, 40.09110581)
(116.11359683, 40.09111402)
(116.11357475, 40.09111746)
(116.11355655, 40.09111464)
(116.11354136, 40.09110635)
(116.11353179, 40.09109232)
(116.11353008, 40.09107554)
```

### lane_281

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_228
- 锚点（8 个，依次单击后 Enter）：
```text
(116.11362442, 40.09107597)
(116.11362053, 40.09110786)
(116.11360908, 40.09113511)
(116.11358907, 40.09115773)
(116.11356216, 40.09117453)
(116.11352631, 40.09118745)
(116.11348076, 40.09119649)
(116.11335953, 40.09120308)
```

### lane_282

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_111
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11372238, 40.09120458)
(116.11335953, 40.09120308)
```

### lane_283

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_229
- 锚点（9 个，依次单击后 Enter）：
```text
(116.11352573, 40.09133270)
(116.11352722, 40.09131409)
(116.11353668, 40.09129784)
(116.11355205, 40.09128873)
(116.11357058, 40.09128605)
(116.11359318, 40.09129034)
(116.11361170, 40.09130167)
(116.11362062, 40.09131563)
(116.11362094, 40.09133207)
```

### lane_284

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_124
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09964345, 40.09318474)
(116.09964784, 40.09288084)
```

### lane_285

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_128
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09964784, 40.09288084)
(116.09967072, 40.09129922)
```

### lane_286

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_230
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09947406, 40.09300541)
(116.09977527, 40.09300701)
```

### lane_287

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_121
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09947304, 40.09311839)
(116.09938885, 40.09311795)
```

### lane_288

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_231
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09984403, 40.09308269)
(116.09977018, 40.09308230)
```

### lane_289

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_232
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09984369, 40.09312035)
(116.09947304, 40.09311839)
```

### lane_290

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_233
- 锚点（5 个，依次单击后 Enter）：
```text
(116.09974417, 40.09288237)
(116.09974928, 40.09292154)
(116.09976662, 40.09294839)
(116.09979697, 40.09296406)
(116.09984504, 40.09296972)
```

### lane_291

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_234
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10700735, 40.09293558)
(116.10700248, 40.09298627)
(116.10699060, 40.09302630)
(116.10696957, 40.09306167)
(116.10694181, 40.09308794)
(116.10690579, 40.09310793)
(116.10685761, 40.09312266)
(116.10680330, 40.09313043)
(116.10673730, 40.09313267)
```

### lane_292

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_235
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10713678, 40.09313146)
(116.10711713, 40.09312914)
(116.10710291, 40.09312114)
(116.10709407, 40.09310929)
(116.10709050, 40.09309254)
(116.10709455, 40.09307600)
(116.10710368, 40.09306465)
(116.10711800, 40.09305745)
(116.10713661, 40.09305614)
```

### lane_293

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_236
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10668973, 40.09305693)
(116.10673758, 40.09305734)
```

### lane_294

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_237
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10673758, 40.09305734)
(116.10676525, 40.09305775)
(116.10678643, 40.09306479)
(116.10680259, 40.09307912)
(116.10680785, 40.09309659)
(116.10680138, 40.09311369)
(116.10678640, 40.09312515)
(116.10676220, 40.09313192)
(116.10673730, 40.09313267)
```

### lane_295

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=19.4444
- 所属 road：road_238
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10704125, 40.09099304)
(116.10704008, 40.09100846)
(116.10703106, 40.09102295)
(116.10701613, 40.09103209)
(116.10699422, 40.09103598)
(116.10697234, 40.09103215)
(116.10695750, 40.09102302)
(116.10694860, 40.09100850)
(116.10694754, 40.09099324)
```

### lane_296

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_239
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11361927, 40.09145484)
(116.11359947, 40.09291126)
```

### lane_297

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_240
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11337193, 40.09318288)
(116.11310955, 40.09318209)
```

### lane_298

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_241
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11310978, 40.09310677)
(116.11337173, 40.09310755)
```

### lane_299

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_242
- 锚点（9 个，依次单击后 Enter）：
```text
(116.11337173, 40.09310755)
(116.11339629, 40.09310831)
(116.11341499, 40.09311535)
(116.11342914, 40.09312941)
(116.11343364, 40.09314647)
(116.11342786, 40.09316326)
(116.11341471, 40.09317466)
(116.11339358, 40.09318166)
(116.11337193, 40.09318288)
```

### lane_300

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_243
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11344995, 40.09327060)
(116.11345282, 40.09305187)
```

### lane_301

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_195
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11349901, 40.09329020)
(116.11349927, 40.09327098)
```

### lane_302

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_244
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11349927, 40.09327098)
(116.11350178, 40.09308416)
```

### lane_303

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_245
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11364196, 40.09327027)
(116.11364166, 40.09329208)
```

### lane_304

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_245
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11359459, 40.09326989)
(116.11359429, 40.09329170)
```

### lane_305

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_246
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11371254, 40.09318487)
(116.11337193, 40.09318288)
```

### lane_306

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_247
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11337173, 40.09310755)
(116.11371392, 40.09310955)
```

### lane_307

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_248
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11350261, 40.09302212)
(116.11350335, 40.09296730)
```

### lane_308

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_249
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11368624, 40.08565211)
(116.11368355, 40.08570319)
```

### lane_309

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_250
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11368355, 40.08570319)
(116.11362549, 40.09099466)
```

### lane_310

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_251
- 锚点（9 个，依次单击后 Enter）：
```text
(116.11358087, 40.08565081)
(116.11358350, 40.08563455)
(116.11359310, 40.08562274)
(116.11361097, 40.08561423)
(116.11363249, 40.08561167)
(116.11365419, 40.08561480)
(116.11367259, 40.08562336)
(116.11368421, 40.08563711)
(116.11368624, 40.08565211)
```

### lane_311

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_252
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09977018, 40.09308230)
(116.09947338, 40.09308073)
```

### lane_312

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_253
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09977527, 40.09300701)
(116.09991672, 40.09300819)
```

### lane_313

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_254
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

### lane_314

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=19.4444
- 所属 road：road_255
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10700735, 40.09293558)
(116.10700474, 40.09295191)
(116.10699457, 40.09296438)
(116.10697933, 40.09297258)
(116.10695779, 40.09297623)
(116.10694004, 40.09297364)
(116.10692509, 40.09296549)
(116.10691542, 40.09295139)
(116.10691316, 40.09293489)
```

### lane_315

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_256
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10891493, 40.09113160)
(116.11324362, 40.09116337)
```

### lane_316

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_257
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10068904, 40.09303873)
(116.10281291, 40.09305879)
```

### lane_317

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_258
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10668928, 40.09301926)
(116.10673772, 40.09301968)
```

### lane_318

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_259
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09991672, 40.09300819)
(116.10068904, 40.09303873)
```

### lane_319

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_260
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10281327, 40.09310102)
(116.09991067, 40.09308138)
```

### lane_320

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_261
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10644832, 40.09316780)
(116.10281290, 40.09313561)
```

### lane_321

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_262
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10281291, 40.09305879)
(116.10288498, 40.09305947)
```

### lane_322

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_263
- 锚点（7 个，依次单击后 Enter）：
```text
(116.10281291, 40.09305879)
(116.10282807, 40.09305924)
(116.10284392, 40.09306475)
(116.10285659, 40.09308164)
(116.10285333, 40.09309156)
(116.10284502, 40.09309740)
(116.10281327, 40.09310102)
```

### lane_323

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_264
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10281290, 40.09313561)
(116.09990446, 40.09311597)
```

### lane_324

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_265
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10281291, 40.09305879)
(116.10283564, 40.09306110)
(116.10285383, 40.09306942)
(116.10286838, 40.09308457)
(116.10287350, 40.09310217)
(116.10286941, 40.09311625)
(116.10285677, 40.09312771)
(116.10283988, 40.09313367)
(116.10281290, 40.09313561)
```

### lane_325

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_266
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10288498, 40.09305947)
(116.10617169, 40.09308577)
```

### lane_326

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_257
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10069077, 40.09300130)
(116.10281416, 40.09302717)
```

### lane_327

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_259
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09991706, 40.09297053)
(116.10069077, 40.09300130)
```

### lane_328

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_267
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10281416, 40.09302717)
(116.10617470, 40.09305392)
```

### lane_329

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_268
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10617169, 40.09308577)
(116.10668973, 40.09305693)
```

### lane_330

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_269
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10617470, 40.09305392)
(116.10668928, 40.09301926)
```

### lane_331

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_270
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10742153, 40.08686921)
(116.10745851, 40.08686509)
(116.10749139, 40.08685105)
(116.10751343, 40.08683240)
(116.10755646, 40.08678254)
(116.10758349, 40.08676233)
(116.10761743, 40.08674997)
(116.10765551, 40.08674596)
```

### lane_332

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_271
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10814262, 40.08674905)
(116.10818417, 40.08675466)
(116.10821443, 40.08676754)
(116.10824059, 40.08679001)
(116.10827888, 40.08684211)
(116.10829745, 40.08686041)
(116.10832561, 40.08687484)
(116.10836257, 40.08688020)
```

### lane_333

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_272
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10722837, 40.09005551)
(116.10728810, 40.09005065)
(116.10733657, 40.09003673)
(116.10737438, 40.09001675)
(116.10744734, 40.08996623)
(116.10749136, 40.08994595)
(116.10753766, 40.08993497)
(116.10759631, 40.08993102)
```

### lane_334

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_273
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10808677, 40.08993152)
(116.10814311, 40.08993497)
(116.10819378, 40.08994707)
(116.10823772, 40.08996836)
(116.10830867, 40.09001995)
(116.10834425, 40.09004003)
(116.10839319, 40.09005572)
(116.10844976, 40.09006206)
```

### lane_335

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=19.4444
- 所属 road：road_274
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10694175, 40.09131944)
(116.10694563, 40.09126752)
(116.10695438, 40.09122734)
(116.10696960, 40.09119171)
(116.10699089, 40.09116379)
(116.10701840, 40.09114304)
(116.10705225, 40.09112894)
(116.10709257, 40.09112094)
(116.10714124, 40.09111854)
```

### lane_336

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_275
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10727250, 40.09119611)
(116.10715950, 40.09120156)
(116.10711934, 40.09120977)
(116.10708756, 40.09122192)
(116.10706371, 40.09123823)
(116.10704624, 40.09126102)
(116.10703757, 40.09128673)
(116.10703556, 40.09131933)
```

### lane_337

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_276
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10740817, 40.09005717)
(116.10828447, 40.09006113)
```

### lane_338

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_277
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10828447, 40.09006113)
(116.10844976, 40.09006206)
```

### lane_339

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=19.4444
- 所属 road：road_278
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10694175, 40.09131944)
(116.10694525, 40.09126142)
(116.10695437, 40.09120932)
(116.10696909, 40.09116724)
(116.10698945, 40.09113440)
(116.10701550, 40.09111004)
(116.10704978, 40.09109244)
(116.10709070, 40.09108272)
(116.10713854, 40.09107993)
```

### lane_340

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=19.4444
- 所属 road：road_279
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10694079, 40.09137370)
(116.10694175, 40.09131944)
```

### lane_341

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_280
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10673758, 40.09305734)
(116.10677543, 40.09305971)
(116.10680479, 40.09307185)
(116.10682641, 40.09309358)
(116.10683354, 40.09311910)
(116.10682646, 40.09314076)
(116.10680569, 40.09315844)
(116.10677605, 40.09316800)
(116.10673674, 40.09317032)
```

### lane_342

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=19.4444
- 所属 road：road_281
- 锚点（8 个，依次单击后 Enter）：
```text
(116.09967231, 40.09116229)
(116.09967567, 40.09112969)
(116.09968412, 40.09110451)
(116.09969976, 40.09108161)
(116.09972013, 40.09106504)
(116.09974674, 40.09105242)
(116.09977991, 40.09104367)
(116.09986863, 40.09103739)
```

### lane_343

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=19.4444
- 所属 road：road_282
- 锚点（9 个，依次单击后 Enter）：
```text
(116.09967231, 40.09116229)
(116.09967589, 40.09112026)
(116.09968466, 40.09108780)
(116.09970047, 40.09105872)
(116.09972088, 40.09103763)
(116.09974716, 40.09102161)
(116.09978274, 40.09100965)
(116.09982190, 40.09100350)
(116.09987035, 40.09100173)
```

### lane_344

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_283
- 锚点（8 个，依次单击后 Enter）：
```text
(116.09975714, 40.08558852)
(116.09976912, 40.08546075)
(116.09978130, 40.08541475)
(116.09979760, 40.08537920)
(116.09981964, 40.08535147)
(116.09984640, 40.08533313)
(116.09988015, 40.08532238)
(116.09992138, 40.08531915)
```

### lane_345

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_284
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09992327, 40.08528345)
(116.10000653, 40.08528397)
```

### lane_346

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_285
- 锚点（8 个，依次单击后 Enter）：
```text
(116.09975714, 40.08558852)
(116.09976981, 40.08544151)
(116.09978191, 40.08539068)
(116.09979909, 40.08534915)
(116.09982067, 40.08531921)
(116.09984840, 40.08529839)
(116.09988106, 40.08528708)
(116.09992327, 40.08528345)
```

### lane_347

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_286
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11345322, 40.09302168)
(116.11345394, 40.09296691)
```

### lane_348

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_287
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11350178, 40.09308416)
(116.11350221, 40.09305170)
```

### lane_349

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_288
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11359711, 40.09308480)
(116.11359459, 40.09326989)
```

### lane_350

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_289
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11350221, 40.09305170)
(116.11350261, 40.09302212)
```

### lane_351

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_290
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11359755, 40.09305184)
(116.11359711, 40.09308480)
```

### lane_352

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_291
- 锚点（9 个，依次单击后 Enter）：
```text
(116.11359755, 40.09305184)
(116.11359540, 40.09306824)
(116.11358561, 40.09308035)
(116.11357061, 40.09308802)
(116.11354913, 40.09309118)
(116.11352783, 40.09308752)
(116.11351322, 40.09307907)
(116.11350405, 40.09306558)
(116.11350221, 40.09305170)
```

### lane_353

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_292
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11345282, 40.09305187)
(116.11345322, 40.09302168)
```

### lane_354

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_293
- 锚点（9 个，依次单击后 Enter）：
```text
(116.11359755, 40.09305184)
(116.11359356, 40.09307103)
(116.11357796, 40.09308818)
(116.11355432, 40.09309933)
(116.11352249, 40.09310422)
(116.11349484, 40.09310119)
(116.11347147, 40.09309092)
(116.11345633, 40.09307305)
(116.11345282, 40.09305187)
```

### lane_355

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_35
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11413748, 40.08554808)
(116.11397548, 40.08554760)
```

### lane_356

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_35
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11413764, 40.08551375)
(116.11397565, 40.08551325)
```

### lane_357

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_294
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11397565, 40.08551325)
(116.11376572, 40.08551082)
```

### lane_358

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_295
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11397548, 40.08554760)
(116.11339451, 40.08554140)
```

### lane_359

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_296
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11397532, 40.08558194)
(116.11376409, 40.08557969)
```

### lane_360

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_297
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11376409, 40.08557969)
(116.11339263, 40.08557574)
```

### lane_361

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_298
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11376572, 40.08551082)
(116.11349466, 40.08550768)
```

### lane_362

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_299
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11384364, 40.08544070)
(116.11413956, 40.08544434)
```

### lane_363

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_299
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11384436, 40.08540638)
(116.11414028, 40.08541002)
```

### lane_364

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_299
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11384507, 40.08537206)
(116.11414100, 40.08537570)
```

### lane_365

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_300
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11359947, 40.09291126)
(116.11359879, 40.09296103)
```

### lane_366

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=19.4444
- 所属 road：road_301
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11359879, 40.09296103)
(116.11359836, 40.09299274)
```

### lane_367

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_302
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11359836, 40.09299274)
(116.11359755, 40.09305184)
```

### lane_368

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_303
- 锚点（9 个，依次单击后 Enter）：
```text
(116.11359755, 40.09305184)
(116.11359332, 40.09308382)
(116.11358251, 40.09310945)
(116.11356313, 40.09313327)
(116.11353836, 40.09315118)
(116.11350686, 40.09316520)
(116.11346860, 40.09317524)
(116.11342355, 40.09318117)
(116.11337193, 40.09318288)
```

### lane_369

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_304
- 锚点（9 个，依次单击后 Enter）：
```text
(116.11359755, 40.09305184)
(116.11359238, 40.09309586)
(116.11357866, 40.09313087)
(116.11355542, 40.09315993)
(116.11352434, 40.09318179)
(116.11348342, 40.09319865)
(116.11343192, 40.09321059)
(116.11336910, 40.09321770)
(116.11329115, 40.09322007)
```

### lane_370

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_305
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09983987, 40.08903003)
(116.09994738, 40.08903032)
```

### lane_371

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_306
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09994722, 40.08906596)
(116.09983971, 40.08906567)
```

### lane_372

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_307
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09983971, 40.08906567)
(116.09967970, 40.08906524)
```

### lane_373

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_308
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09970542, 40.08898049)
(116.09975580, 40.08564345)
```

### lane_374

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_309
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09975428, 40.08898099)
(116.09975232, 40.08911519)
```

### lane_375

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_310
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09980315, 40.08898109)
(116.09980125, 40.08911595)
```

### lane_376

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_311
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09970339, 40.08911479)
(116.09970542, 40.08898049)
```

### lane_377

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_312
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09967985, 40.08902961)
(116.09983987, 40.08903003)
```

### lane_378

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_256
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10891561, 40.09109246)
(116.11324410, 40.09112434)
```

### lane_379

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_313
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10713854, 40.09107993)
(116.10891561, 40.09109246)
```

### lane_380

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_67
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11324410, 40.09112434)
(116.11336028, 40.09112500)
```

### lane_381

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_63
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09986934, 40.09100172)
(116.10665736, 40.09107641)
```

### lane_382

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_60
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09950082, 40.09099765)
(116.09986934, 40.09100172)
```

### lane_383

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_314
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10001597, 40.08549888)
(116.09991730, 40.08549824)
```

### lane_384

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_315
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10001544, 40.08546304)
(116.09991776, 40.08546242)
```

### lane_385

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_316
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10001667, 40.08542726)
(116.09987896, 40.08542635)
```

### lane_386

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_182
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10670813, 40.08550750)
(116.10009878, 40.08546364)
```

### lane_387

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_182
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10670772, 40.08554378)
(116.10009838, 40.08549948)
```

### lane_388

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_317
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10686234, 40.08554498)
(116.10670772, 40.08554378)
```

### lane_389

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_317
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10686281, 40.08550870)
(116.10670813, 40.08550750)
```

### lane_390

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_318
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10677192, 40.08547178)
(116.10670853, 40.08547123)
```

### lane_391

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_319
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10009838, 40.08549948)
(116.10001597, 40.08549888)
```

### lane_392

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_320
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10009878, 40.08546364)
(116.10001544, 40.08546304)
```

### lane_393

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_321
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10009918, 40.08542780)
(116.10001667, 40.08542726)
```

### lane_394

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_322
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09975173, 40.08915548)
(116.09972896, 40.09071464)
```

### lane_395

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_322
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09980095, 40.08915591)
(116.09977868, 40.09071507)
```

### lane_396

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_323
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09975232, 40.08911519)
(116.09975173, 40.08915548)
```

### lane_397

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_324
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09980125, 40.08911595)
(116.09980095, 40.08915591)
```

### lane_398

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_51
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09985108, 40.08564521)
(116.09980364, 40.08896724)
```

### lane_399

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_325
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09980435, 40.08558986)
(116.09980302, 40.08564479)
```

### lane_400

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_325
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09985157, 40.08559119)
(116.09985108, 40.08564521)
```

### lane_401

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_326
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09975449, 40.08896681)
(116.09975428, 40.08898099)
```

### lane_402

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_327
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09980364, 40.08896724)
(116.09980315, 40.08898109)
```

### lane_403

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_328
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09972896, 40.09071464)
(116.09972789, 40.09078767)
```

### lane_404

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_328
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09977868, 40.09071507)
(116.09977764, 40.09078801)
```

### lane_405

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_59
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10665736, 40.09107641)
(116.10676232, 40.09107718)
```

### lane_406

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_65
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10665806, 40.09118716)
(116.09991849, 40.09110934)
```

### lane_407

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_329
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10676435, 40.09119090)
(116.10665806, 40.09118716)
```

### lane_408

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_329
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10676475, 40.09115432)
(116.10665875, 40.09115262)
```

### lane_409

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_330
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09991921, 40.09107367)
(116.09987182, 40.09107311)
```

### lane_410

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_331
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09991849, 40.09110934)
(116.09987553, 40.09110841)
```

### lane_411

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_332
- 锚点（4 个，依次单击后 Enter）：
```text
(116.11324759, 40.08550615)
(116.11184016, 40.08549741)
(116.10861472, 40.08548809)
(116.10731181, 40.08547755)
```

### lane_412

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_333
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10731181, 40.08547755)
(116.10721969, 40.08547680)
```

### lane_413

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_334
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10731061, 40.08551328)
(116.10721875, 40.08551263)
```

### lane_414

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_335
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10731184, 40.08554846)
(116.10721813, 40.08554786)
```

### lane_415

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_336
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11340168, 40.08537088)
(116.11367959, 40.08537267)
```

### lane_416

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_337
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10725513, 40.08540373)
(116.11334243, 40.08543819)
```

### lane_417

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_338
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11340015, 40.08543852)
(116.11349553, 40.08543907)
```

### lane_418

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_337
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10725547, 40.08536773)
(116.11334275, 40.08540382)
```

### lane_419

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_337
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10725583, 40.08533173)
(116.11334309, 40.08536946)
```

### lane_420

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_339
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10721849, 40.08540352)
(116.10725513, 40.08540373)
```

### lane_421

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_339
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10721886, 40.08536751)
(116.10725547, 40.08536773)
```

### lane_422

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_340
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10721990, 40.08533088)
(116.10725583, 40.08533173)
```

### lane_423

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_341
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11334243, 40.08543819)
(116.11340015, 40.08543852)
```

### lane_424

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_342
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11334275, 40.08540382)
(116.11340025, 40.08540405)
```

### lane_425

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_343
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11334309, 40.08536946)
(116.11340168, 40.08537088)
```

### lane_426

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_344
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10009999, 40.08535612)
(116.10662375, 40.08539749)
```

### lane_427

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_344
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10010037, 40.08532028)
(116.10662412, 40.08536249)
```

### lane_428

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_344
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10010076, 40.08528444)
(116.10662450, 40.08532749)
```

### lane_429

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_345
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10000653, 40.08528397)
(116.10010076, 40.08528444)
```

### lane_430

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_346
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10000781, 40.08531967)
(116.10010037, 40.08532028)
```

### lane_431

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_347
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10000820, 40.08535605)
(116.10009999, 40.08535612)
```

### lane_432

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_348
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10662375, 40.08539749)
(116.10670948, 40.08539867)
```

### lane_433

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_348
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10662412, 40.08536249)
(116.10671091, 40.08536264)
```

### lane_434

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_348
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10662450, 40.08532749)
(116.10671153, 40.08532768)
```

### lane_435

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_349
- 锚点（5 个，依次单击后 Enter）：
```text
(116.09977608, 40.09092493)
(116.09978095, 40.09095935)
(116.09979715, 40.09098295)
(116.09982564, 40.09099674)
(116.09986934, 40.09100172)
```

## 多边形（91）

### crosswalk_1

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10322319, 40.09117423)
(116.10327708, 40.09117465)
(116.10327914, 40.09101739)
(116.10322526, 40.09101697)
```

### crosswalk_2

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09976439, 40.09316776)
(116.09957126, 40.09316626)
(116.09957159, 40.09314098)
(116.09976472, 40.09314248)
```

### crosswalk_3

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09978212, 40.09293201)
(116.09957372, 40.09293013)
(116.09957408, 40.09290316)
(116.09977975, 40.09290505)
```

### crosswalk_4

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09951359, 40.09313672)
(116.09951256, 40.09294848)
(116.09955865, 40.09294876)
(116.09955967, 40.09313735)
```

### crosswalk_5

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09976791, 40.09293481)
(116.09976464, 40.09313676)
(116.09980066, 40.09313772)
(116.09980083, 40.09293506)
```

### crosswalk_6

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09968020, 40.08554369)
(116.09968063, 40.08551504)
(116.09988032, 40.08551682)
(116.09987989, 40.08554548)
```

### crosswalk_7

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09959932, 40.09116089)
(116.09960003, 40.09113562)
(116.09979312, 40.09113880)
(116.09979241, 40.09116408)
```

### crosswalk_8

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09959118, 40.09095342)
(116.09959359, 40.09092400)
(116.09980638, 40.09092519)
(116.09980550, 40.09095725)
```

### crosswalk_9

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09969013, 40.08526196)
(116.09969053, 40.08523162)
(116.09988802, 40.08523316)
(116.09988762, 40.08526350)
```

### crosswalk_10

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11345507, 40.09135493)
(116.11345587, 40.09132628)
(116.11369277, 40.09132726)
(116.11369203, 40.09135817)
```

### crosswalk_11

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10683907, 40.09294685)
(116.10683951, 40.09291314)
(116.10708270, 40.09291358)
(116.10708091, 40.09294931)
```

### crosswalk_12

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11345930, 40.09104670)
(116.11345893, 40.09107535)
(116.11369518, 40.09107597)
(116.11369603, 40.09104596)
```

### crosswalk_13

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10688358, 40.09096077)
(116.10688121, 40.09098937)
(116.10706994, 40.09099082)
(116.10707031, 40.09096217)
```

### crosswalk_14

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11342672, 40.09324234)
(116.11342676, 40.09326936)
(116.11366732, 40.09327030)
(116.11366760, 40.09324303)
```

### crosswalk_15

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10681437, 40.09123527)
(116.10681508, 40.09126734)
(116.10715904, 40.09127118)
(116.10716227, 40.09123989)
```

### crosswalk_16

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11343104, 40.09296152)
(116.11343110, 40.09299022)
(116.11367124, 40.09299290)
(116.11367150, 40.09296064)
```

### crosswalk_17

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10684068, 40.09319641)
(116.10684033, 40.09322338)
(116.10707865, 40.09322681)
(116.10707903, 40.09319848)
```

### crosswalk_18

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10694260, 40.08556449)
(116.10694248, 40.08560161)
(116.10713778, 40.08560366)
(116.10713844, 40.08556655)
```

### crosswalk_19

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10694884, 40.08527534)
(116.10694818, 40.08531245)
(116.10714129, 40.08531446)
(116.10714194, 40.08527734)
```

### crosswalk_20

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11350069, 40.08563638)
(116.11350060, 40.08567026)
(116.11376498, 40.08566829)
(116.11376612, 40.08563818)
```

### crosswalk_21

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11350738, 40.08532321)
(116.11350700, 40.08535231)
(116.11371528, 40.08535473)
(116.11371622, 40.08532357)
```

### crosswalk_22

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10709931, 40.09299972)
(116.10713662, 40.09300000)
(116.10713766, 40.09318818)
(116.10709437, 40.09318698)
```

### crosswalk_23

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10673159, 40.09299036)
(116.10677109, 40.09299066)
(116.10677012, 40.09319453)
(116.10672933, 40.09319250)
```

### crosswalk_24

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11336555, 40.09109829)
(116.11340218, 40.09109945)
(116.11339921, 40.09126113)
(116.11336410, 40.09126116)
```

### crosswalk_25

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11333344, 40.09305162)
(116.11337300, 40.09305122)
(116.11337217, 40.09323993)
(116.11333236, 40.09323931)
```

### crosswalk_26

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11368268, 40.09305357)
(116.11372245, 40.09305275)
(116.11371632, 40.09324116)
(116.11367895, 40.09324130)
```

### crosswalk_27

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10714295, 40.09106268)
(116.10717811, 40.09106296)
(116.10717508, 40.09123920)
(116.10713837, 40.09123957)
```

### crosswalk_28

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11372102, 40.09110794)
(116.11376496, 40.09110741)
(116.11376269, 40.09126347)
(116.11371804, 40.09126344)
```

### crosswalk_29

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09955133, 40.09098135)
(116.09959309, 40.09098120)
(116.09959398, 40.09112616)
(116.09955223, 40.09112631)
```

### crosswalk_30

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09981840, 40.09097637)
(116.09985783, 40.09097817)
(116.09985655, 40.09112650)
(116.09981705, 40.09112630)
```

### crosswalk_31

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10676791, 40.09105609)
(116.10680741, 40.09105561)
(116.10680600, 40.09120644)
(116.10676813, 40.09120580)
```

### crosswalk_32

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10690348, 40.08556313)
(116.10694736, 40.08556347)
(116.10695181, 40.08530494)
(116.10690579, 40.08530418)
```

### crosswalk_33

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09987530, 40.08552050)
(116.09992143, 40.08552063)
(116.09992324, 40.08526328)
(116.09987713, 40.08526274)
```

### crosswalk_34

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10713721, 40.08556809)
(116.10718329, 40.08556844)
(116.10718993, 40.08530704)
(116.10714171, 40.08530667)
```

### crosswalk_35

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11346202, 40.08559242)
(116.11350158, 40.08559250)
(116.11350519, 40.08535218)
(116.11346673, 40.08535087)
```

### crosswalk_36

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09968490, 40.08551553)
(116.09962529, 40.08551542)
(116.09962725, 40.08525962)
(116.09969075, 40.08526183)
```

### crosswalk_37

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11376476, 40.08559830)
(116.11380650, 40.08559685)
(116.11380952, 40.08535761)
(116.11376564, 40.08535780)
```

### crosswalk_38

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10460257, 40.08543540)
(116.10455062, 40.08543404)
(116.10454840, 40.08554921)
(116.10460180, 40.08554944)
```

### junction_39

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(116.11372034, 40.09296347)
(116.11333735, 40.09296070)
(116.11332864, 40.09326814)
(116.11371874, 40.09326972)
(116.11372289, 40.09304943)
```

### junction_40

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(116.11340055, 40.09109845)
(116.11339544, 40.09132260)
(116.11371765, 40.09132310)
(116.11372383, 40.09107380)
(116.11340693, 40.09107160)
```

### junction_41

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(116.10714220, 40.09099609)
(116.10681093, 40.09099123)
(116.10680654, 40.09126949)
(116.10712780, 40.09127271)
(116.10714379, 40.09110876)
```

### junction_42

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10710109, 40.09291979)
(116.10673556, 40.09291887)
(116.10673510, 40.09322978)
(116.10710171, 40.09323488)
```

### junction_43

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09949552, 40.09317687)
(116.09949275, 40.09288724)
(116.09984072, 40.09289035)
(116.09984246, 40.09317806)
```

### junction_44

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09955293, 40.09116060)
(116.09954887, 40.09092619)
(116.09986048, 40.09092861)
(116.09985761, 40.09116436)
```

### junction_45

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09992410, 40.08523217)
(116.09962811, 40.08522961)
(116.09962727, 40.08555052)
(116.09992443, 40.08555287)
```

### junction_46

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(116.10690364, 40.08529679)
(116.10689947, 40.08560168)
(116.10718748, 40.08560477)
(116.10719192, 40.08527249)
(116.10690310, 40.08527008)
```

### junction_47

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11345049, 40.08566984)
(116.11346148, 40.08535513)
(116.11380951, 40.08535612)
(116.11380483, 40.08567219)
```

### junction_48

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09965512, 40.08910597)
(116.09965686, 40.08897418)
(116.09986253, 40.08897578)
(116.09986017, 40.08911073)
```

### junction_49

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10454811, 40.08555364)
(116.10455070, 40.08542804)
(116.10460253, 40.08542836)
(116.10460197, 40.08555346)
```

### parkingSpace_50

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10800320, 40.08696449)
(116.10800377, 40.08693298)
(116.10792751, 40.08693216)
(116.10792694, 40.08696369)
```

### parkingSpace_51

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10807882, 40.08696486)
(116.10807939, 40.08693336)
(116.10800314, 40.08693254)
(116.10800256, 40.08696407)
```

### parkingSpace_52

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10769466, 40.09000159)
(116.10766141, 40.09001497)
(116.10762873, 40.08996705)
(116.10766198, 40.08995368)
```

### parkingSpace_53

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10773628, 40.08999922)
(116.10770303, 40.09001259)
(116.10767035, 40.08996468)
(116.10770360, 40.08995130)
```

### parkingSpace_54

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10777944, 40.08999890)
(116.10774618, 40.09001227)
(116.10771350, 40.08996435)
(116.10774676, 40.08995098)
```

### parkingSpace_55

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10782314, 40.08999944)
(116.10778989, 40.09001282)
(116.10775721, 40.08996490)
(116.10779046, 40.08995152)
```

### parkingSpace_56

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10793999, 40.09000146)
(116.10790674, 40.09001484)
(116.10787406, 40.08996692)
(116.10790731, 40.08995355)
```

### parkingSpace_57

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10798416, 40.09000201)
(116.10795090, 40.09001538)
(116.10791823, 40.08996746)
(116.10795148, 40.08995409)
```

### parkingSpace_58

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10802620, 40.09000128)
(116.10799295, 40.09001466)
(116.10796027, 40.08996674)
(116.10799352, 40.08995336)
```

### parkingSpace_59

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10806975, 40.09000222)
(116.10803650, 40.09001560)
(116.10800382, 40.08996768)
(116.10803707, 40.08995430)
```

### parkingSpace_60

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10766158, 40.08984853)
(116.10769420, 40.08986280)
(116.10765935, 40.08990981)
(116.10762673, 40.08989554)
```

### parkingSpace_61

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10770417, 40.08984971)
(116.10773679, 40.08986398)
(116.10770194, 40.08991099)
(116.10766933, 40.08989672)
```

### parkingSpace_62

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10774671, 40.08985133)
(116.10777933, 40.08986559)
(116.10774448, 40.08991260)
(116.10771187, 40.08989834)
```

### parkingSpace_63

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10779148, 40.08985038)
(116.10782410, 40.08986465)
(116.10778925, 40.08991165)
(116.10775664, 40.08989739)
```

### parkingSpace_64

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10790139, 40.08984847)
(116.10793401, 40.08986273)
(116.10789917, 40.08990974)
(116.10786655, 40.08989548)
```

### parkingSpace_65

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10794399, 40.08984888)
(116.10797661, 40.08986314)
(116.10794176, 40.08991015)
(116.10790915, 40.08989589)
```

### parkingSpace_66

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10798655, 40.08985002)
(116.10801917, 40.08986429)
(116.10798433, 40.08991130)
(116.10795171, 40.08989703)
```

### parkingSpace_67

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10802860, 40.08984992)
(116.10806122, 40.08986419)
(116.10802638, 40.08991120)
(116.10799376, 40.08989693)
```

### parkingSpace_68

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10816429, 40.09014987)
(116.10816481, 40.09012107)
(116.10809441, 40.09012031)
(116.10809389, 40.09014913)
```

### parkingSpace_69

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10809392, 40.09014911)
(116.10809444, 40.09012031)
(116.10802404, 40.09011955)
(116.10802352, 40.09014838)
```

### parkingSpace_70

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10802355, 40.09014835)
(116.10802407, 40.09011955)
(116.10795367, 40.09011879)
(116.10795315, 40.09014762)
```

### parkingSpace_71

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10788213, 40.09014733)
(116.10788265, 40.09011853)
(116.10781226, 40.09011777)
(116.10781173, 40.09014660)
```

### parkingSpace_72

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10785865, 40.08676737)
(116.10789619, 40.08676731)
(116.10789634, 40.08682140)
(116.10785881, 40.08682146)
```

### parkingSpace_73

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10782192, 40.08676763)
(116.10785946, 40.08676757)
(116.10785961, 40.08682167)
(116.10782208, 40.08682173)
```

### parkingSpace_74

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10782189, 40.08667290)
(116.10785942, 40.08667284)
(116.10785958, 40.08672693)
(116.10782204, 40.08672699)
```

### parkingSpace_75

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10781176, 40.09014657)
(116.10781228, 40.09011777)
(116.10774188, 40.09011701)
(116.10774136, 40.09014584)
```

### parkingSpace_76

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10774139, 40.09014581)
(116.10774191, 40.09011701)
(116.10767151, 40.09011625)
(116.10767099, 40.09014508)
```

### parkingSpace_77

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10793410, 40.08676754)
(116.10797163, 40.08676748)
(116.10797179, 40.08682157)
(116.10793426, 40.08682163)
```

### parkingSpace_78

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10797161, 40.08676865)
(116.10800915, 40.08676859)
(116.10800931, 40.08682269)
(116.10797177, 40.08682275)
```

### parkingSpace_79

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10785942, 40.08667284)
(116.10789695, 40.08667278)
(116.10789711, 40.08672687)
(116.10785958, 40.08672693)
```

### parkingSpace_80

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10793434, 40.08667315)
(116.10797187, 40.08667309)
(116.10797203, 40.08672718)
(116.10793449, 40.08672725)
```

### parkingSpace_81

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10797201, 40.08667331)
(116.10800954, 40.08667325)
(116.10800970, 40.08672735)
(116.10797217, 40.08672741)
```

### parkingSpace_82

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09987285, 40.08566246)
(116.09987239, 40.08571649)
(116.09990990, 40.08571668)
(116.09991036, 40.08566261)
```

### parkingSpace_83

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09987239, 40.08571651)
(116.09987192, 40.08577054)
(116.09990943, 40.08577073)
(116.09990990, 40.08571667)
```

### parkingSpace_84

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09987192, 40.08577056)
(116.09987146, 40.08582460)
(116.09990897, 40.08582479)
(116.09990943, 40.08577072)
```

### parkingSpace_85

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09987146, 40.08582462)
(116.09987099, 40.08587865)
(116.09990850, 40.08587884)
(116.09990897, 40.08582477)
```

### parkingSpace_86

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10815505, 40.08696568)
(116.10815562, 40.08693418)
(116.10807937, 40.08693336)
(116.10807880, 40.08696489)
```

### parkingSpace_87

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10786747, 40.08696253)
(116.10786804, 40.08693102)
(116.10779178, 40.08693020)
(116.10779121, 40.08696173)
```

### parkingSpace_88

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10779124, 40.08696171)
(116.10779181, 40.08693020)
(116.10771555, 40.08692938)
(116.10771498, 40.08696091)
```

### parkingSpace_89

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10771500, 40.08696089)
(116.10771557, 40.08692938)
(116.10763932, 40.08692856)
(116.10763875, 40.08696009)
```

### area_90

- 工具：`element-area` → `draw-tool-area-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10316856, 40.09109426)
(116.10316925, 40.09101879)
(116.10322511, 40.09101915)
(116.10322306, 40.09109454)
```

### area_91

- 工具：`element-area` → `draw-tool-area-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10327699, 40.09116952)
(116.10333109, 40.09117011)
(116.10333293, 40.09109545)
(116.10327711, 40.09109453)
```

## 线状实体（30）

### stopSign_1

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.11361296, 40.08567100)
(116.11349460, 40.08567010)
```

### signal_2

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10708880, 40.09291350)
(116.10697855, 40.09291266)
```

### signal_3

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10673021, 40.09297572)
(116.10672851, 40.09309208)
```

### signal_4

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10685880, 40.09126837)
(116.10697643, 40.09126999)
```

### signal_5

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10695305, 40.09116721)
(116.10700701, 40.09118763)
```

### signal_6

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09969635, 40.09092463)
(116.09981140, 40.09092533)
```

### signal_7

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09958771, 40.09116216)
(116.09970102, 40.09116363)
```

### signal_8

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09966862, 40.09107668)
(116.09972433, 40.09109336)
```

### signal_9

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10322515, 40.09101001)
(116.10322397, 40.09110034)
```

### signal_10

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10327810, 40.09109212)
(116.10327743, 40.09117269)
```

### signal_11

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.11344580, 40.09135553)
(116.11356005, 40.09135685)
```

### signal_12

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.11336446, 40.09118822)
(116.11336624, 40.09109913)
```

### signal_13

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10695075, 40.09303999)
(116.10700927, 40.09305886)
```

### signal_14

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10676800, 40.09113985)
(116.10676787, 40.09105284)
```

### signal_15

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10718560, 40.08544697)
(116.10718250, 40.08557591)
```

### signal_16

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10690344, 40.08542983)
(116.10690688, 40.08529955)
```

### signal_17

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09985613, 40.09113534)
(116.09985653, 40.09105154)
```

### signal_18

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.11367805, 40.09295875)
(116.11356474, 40.09295862)
```

### signal_19

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.11333158, 40.09304477)
(116.11333128, 40.09314040)
```

### signal_20

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09966791, 40.08554408)
(116.09978541, 40.08554722)
```

### signal_21

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09974090, 40.08544178)
(116.09980068, 40.08545057)
```

### signal_22

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.11356765, 40.09305773)
(116.11362836, 40.09306406)
```

### signal_23

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10701072, 40.09096219)
(116.10708369, 40.09096231)
```

### signal_24

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09979981, 40.09305900)
(116.09980217, 40.09314352)
```

### signal_25

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09966383, 40.09290456)
(116.09979239, 40.09290467)
```

### signal_26

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09992390, 40.08540390)
(116.09992177, 40.08552925)
```

### speedBump_27

- 工具：`element-speedBump` → `draw-tool-speedBump-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09976480, 40.08685691)
(116.09986178, 40.08685706)
```

### speedBump_28

- 工具：`element-speedBump` → `draw-tool-speedBump-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09974292, 40.08776181)
(116.09983944, 40.08776424)
```

### speedBump_29

- 工具：`element-speedBump` → `draw-tool-speedBump-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10426328, 40.09308602)
(116.10426365, 40.09317799)
```

### speedBump_30

- 工具：`element-speedBump` → `draw-tool-speedBump-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10366852, 40.09308532)
(116.10366737, 40.09317939)
```

## Road 分组（349）

在 LayerTree 中按顺序点击 `+ Road` 创建 `road_1…`，多 section 用 Inspector 的 Add section，然后把对应 lane 行拖进 section：

- road_1：section_1: [lane_1, lane_69]
- road_2：section_1: [lane_2, lane_72]
- road_3：section_1: [lane_3]
- road_4：section_1: [lane_4]
- road_5：section_1: [lane_5, lane_6]
- road_6：section_1: [lane_7]
- road_7：section_1: [lane_8, lane_46]
- road_8：section_1: [lane_9]
- road_9：section_1: [lane_10]
- road_10：section_1: [lane_12, lane_11]
- road_11：section_1: [lane_13]
- road_12：section_1: [lane_14]
- road_13：section_1: [lane_15]
- road_14：section_1: [lane_16]
- road_15：section_1: [lane_17]
- road_16：section_1: [lane_18]
- road_17：section_1: [lane_19]
- road_18：section_1: [lane_20]
- road_19：section_1: [lane_21]
- road_20：section_1: [lane_22]
- road_21：section_1: [lane_23]
- road_22：section_1: [lane_24]
- road_23：section_1: [lane_25]
- road_24：section_1: [lane_26]
- road_25：section_1: [lane_27, lane_29]
- road_26：section_1: [lane_28, lane_30]
- road_27：section_1: [lane_31]
- road_28：section_1: [lane_32, lane_33]
- road_29：section_1: [lane_35, lane_34]
- road_30：section_1: [lane_36]
- road_31：section_1: [lane_37]
- road_32：section_1: [lane_38]
- road_33：section_1: [lane_39, lane_42, lane_43]
- road_34：section_1: [lane_40, lane_47]
- road_35：section_1: [lane_41, lane_355, lane_356]
- road_36：section_1: [lane_45, lane_197, lane_44]
- road_37：section_1: [lane_49, lane_48]
- road_38：section_1: [lane_50, lane_51]
- road_39：section_1: [lane_52]
- road_40：section_1: [lane_53]
- road_41：section_1: [lane_54]
- road_42：section_1: [lane_56, lane_199, lane_55]
- road_43：section_1: [lane_57]
- road_44：section_1: [lane_58]
- road_45：section_1: [lane_59]
- road_46：section_1: [lane_60]
- road_47：section_1: [lane_62, lane_61]
- road_48：section_1: [lane_63, lane_64]
- road_49：section_1: [lane_66, lane_65]
- road_50：section_1: [lane_67]
- road_51：section_1: [lane_398, lane_68]
- road_52：section_1: [lane_71, lane_70]
- road_53：section_1: [lane_74, lane_73]
- road_54：section_1: [lane_75, lane_76]
- road_55：section_1: [lane_78, lane_77]
- road_56：section_1: [lane_79]
- road_57：section_1: [lane_80]
- road_58：section_1: [lane_82, lane_81]
- road_59：section_1: [lane_405, lane_83]
- road_60：section_1: [lane_382, lane_84]
- road_61：section_1: [lane_85]
- road_62：section_1: [lane_86]
- road_63：section_1: [lane_381, lane_87]
- road_64：section_1: [lane_88]
- road_65：section_1: [lane_406, lane_89]
- road_66：section_1: [lane_90, lane_101]
- road_67：section_1: [lane_380, lane_91]
- road_68：section_1: [lane_93, lane_92]
- road_69：section_1: [lane_94]
- road_70：section_1: [lane_95]
- road_71：section_1: [lane_96]
- road_72：section_1: [lane_97, lane_110]
- road_73：section_1: [lane_98, lane_100]
- road_74：section_1: [lane_99, lane_108]
- road_75：section_1: [lane_273, lane_102]
- road_76：section_1: [lane_103]
- road_77：section_1: [lane_104]
- road_78：section_1: [lane_276, lane_105]
- road_79：section_1: [lane_106]
- road_80：section_1: [lane_242, lane_107]
- road_81：section_1: [lane_244, lane_109]
- road_82：section_1: [lane_111]
- road_83：section_1: [lane_112]
- road_84：section_1: [lane_113]
- road_85：section_1: [lane_114]
- road_86：section_1: [lane_115]
- road_87：section_1: [lane_116]
- road_88：section_1: [lane_117]
- road_89：section_1: [lane_118]
- road_90：section_1: [lane_119]
- road_91：section_1: [lane_120]
- road_92：section_1: [lane_121, lane_122]
- road_93：section_1: [lane_237, lane_123]
- road_94：section_1: [lane_124, lane_125]
- road_95：section_1: [lane_127, lane_126]
- road_96：section_1: [lane_128]
- road_97：section_1: [lane_129]
- road_98：section_1: [lane_130]
- road_99：section_1: [lane_131]
- road_100：section_1: [lane_132]
- road_101：section_1: [lane_133]
- road_102：section_1: [lane_134]
- road_103：section_1: [lane_135]
- road_104：section_1: [lane_136]
- road_105：section_1: [lane_137]
- road_106：section_1: [lane_138]
- road_107：section_1: [lane_139]
- road_108：section_1: [lane_140]
- road_109：section_1: [lane_141]
- road_110：section_1: [lane_142, lane_275]
- road_111：section_1: [lane_143, lane_282]
- road_112：section_1: [lane_144]
- road_113：section_1: [lane_145]
- road_114：section_1: [lane_234, lane_146]
- road_115：section_1: [lane_147]
- road_116：section_1: [lane_148, lane_149]
- road_117：section_1: [lane_235, lane_150]
- road_118：section_1: [lane_250, lane_151]
- road_119：section_1: [lane_153, lane_152]
- road_120：section_1: [lane_233, lane_154]
- road_121：section_1: [lane_287, lane_155]
- road_122：section_1: [lane_156]
- road_123：section_1: [lane_157]
- road_124：section_1: [lane_158, lane_284]
- road_125：section_1: [lane_160, lane_159]
- road_126：section_1: [lane_161]
- road_127：section_1: [lane_162]
- road_128：section_1: [lane_163, lane_285]
- road_129：section_1: [lane_164]
- road_130：section_1: [lane_165]
- road_131：section_1: [lane_166]
- road_132：section_1: [lane_167]
- road_133：section_1: [lane_168]
- road_134：section_1: [lane_169]
- road_135：section_1: [lane_170]
- road_136：section_1: [lane_171]
- road_137：section_1: [lane_172]
- road_138：section_1: [lane_173]
- road_139：section_1: [lane_174]
- road_140：section_1: [lane_175, lane_176]
- road_141：section_1: [lane_277, lane_177]
- road_142：section_1: [lane_178]
- road_143：section_1: [lane_179]
- road_144：section_1: [lane_180, lane_181]
- road_145：section_1: [lane_278, lane_182]
- road_146：section_1: [lane_183]
- road_147：section_1: [lane_184]
- road_148：section_1: [lane_185]
- road_149：section_1: [lane_186]
- road_150：section_1: [lane_187]
- road_151：section_1: [lane_188]
- road_152：section_1: [lane_189]
- road_153：section_1: [lane_190]
- road_154：section_1: [lane_191]
- road_155：section_1: [lane_192]
- road_156：section_1: [lane_193]
- road_157：section_1: [lane_194]
- road_158：section_1: [lane_195]
- road_159：section_1: [lane_196]
- road_160：section_1: [lane_198]
- road_161：section_1: [lane_200]
- road_162：section_1: [lane_201]
- road_163：section_1: [lane_202]
- road_164：section_1: [lane_203]
- road_165：section_1: [lane_204]
- road_166：section_1: [lane_205]
- road_167：section_1: [lane_206]
- road_168：section_1: [lane_207]
- road_169：section_1: [lane_208]
- road_170：section_1: [lane_209]
- road_171：section_1: [lane_210]
- road_172：section_1: [lane_211]
- road_173：section_1: [lane_212]
- road_174：section_1: [lane_213]
- road_175：section_1: [lane_214]
- road_176：section_1: [lane_215]
- road_177：section_1: [lane_216]
- road_178：section_1: [lane_217]
- road_179：section_1: [lane_218]
- road_180：section_1: [lane_219]
- road_181：section_1: [lane_220]
- road_182：section_1: [lane_386, lane_387, lane_221]
- road_183：section_1: [lane_222]
- road_184：section_1: [lane_223]
- road_185：section_1: [lane_224]
- road_186：section_1: [lane_225]
- road_187：section_1: [lane_226]
- road_188：section_1: [lane_227]
- road_189：section_1: [lane_228]
- road_190：section_1: [lane_229]
- road_191：section_1: [lane_230]
- road_192：section_1: [lane_231]
- road_193：section_1: [lane_232]
- road_194：section_1: [lane_236]
- road_195：section_1: [lane_238, lane_301]
- road_196：section_1: [lane_239]
- road_197：section_1: [lane_240]
- road_198：section_1: [lane_241]
- road_199：section_1: [lane_243]
- road_200：section_1: [lane_251, lane_245]
- road_201：section_1: [lane_247, lane_246]
- road_202：section_1: [lane_248]
- road_203：section_1: [lane_249]
- road_204：section_1: [lane_252]
- road_205：section_1: [lane_253]
- road_206：section_1: [lane_254]
- road_207：section_1: [lane_255]
- road_208：section_1: [lane_256]
- road_209：section_1: [lane_257]
- road_210：section_1: [lane_258]
- road_211：section_1: [lane_259]
- road_212：section_1: [lane_260]
- road_213：section_1: [lane_261]
- road_214：section_1: [lane_262]
- road_215：section_1: [lane_263]
- road_216：section_1: [lane_264]
- road_217：section_1: [lane_265]
- road_218：section_1: [lane_266]
- road_219：section_1: [lane_267]
- road_220：section_1: [lane_268]
- road_221：section_1: [lane_269]
- road_222：section_1: [lane_270]
- road_223：section_1: [lane_271]
- road_224：section_1: [lane_272]
- road_225：section_1: [lane_274]
- road_226：section_1: [lane_279]
- road_227：section_1: [lane_280]
- road_228：section_1: [lane_281]
- road_229：section_1: [lane_283]
- road_230：section_1: [lane_286]
- road_231：section_1: [lane_288]
- road_232：section_1: [lane_289]
- road_233：section_1: [lane_290]
- road_234：section_1: [lane_291]
- road_235：section_1: [lane_292]
- road_236：section_1: [lane_293]
- road_237：section_1: [lane_294]
- road_238：section_1: [lane_295]
- road_239：section_1: [lane_296]
- road_240：section_1: [lane_297]
- road_241：section_1: [lane_298]
- road_242：section_1: [lane_299]
- road_243：section_1: [lane_300]
- road_244：section_1: [lane_302]
- road_245：section_1: [lane_303, lane_304]
- road_246：section_1: [lane_305]
- road_247：section_1: [lane_306]
- road_248：section_1: [lane_307]
- road_249：section_1: [lane_308]
- road_250：section_1: [lane_309]
- road_251：section_1: [lane_310]
- road_252：section_1: [lane_311]
- road_253：section_1: [lane_312]
- road_254：section_1: [lane_313]
- road_255：section_1: [lane_314]
- road_256：section_1: [lane_378, lane_315]
- road_257：section_1: [lane_326, lane_316]
- road_258：section_1: [lane_317]
- road_259：section_1: [lane_327, lane_318]
- road_260：section_1: [lane_319]
- road_261：section_1: [lane_320]
- road_262：section_1: [lane_321]
- road_263：section_1: [lane_322]
- road_264：section_1: [lane_323]
- road_265：section_1: [lane_324]
- road_266：section_1: [lane_325]
- road_267：section_1: [lane_328]
- road_268：section_1: [lane_329]
- road_269：section_1: [lane_330]
- road_270：section_1: [lane_331]
- road_271：section_1: [lane_332]
- road_272：section_1: [lane_333]
- road_273：section_1: [lane_334]
- road_274：section_1: [lane_335]
- road_275：section_1: [lane_336]
- road_276：section_1: [lane_337]
- road_277：section_1: [lane_338]
- road_278：section_1: [lane_339]
- road_279：section_1: [lane_340]
- road_280：section_1: [lane_341]
- road_281：section_1: [lane_342]
- road_282：section_1: [lane_343]
- road_283：section_1: [lane_344]
- road_284：section_1: [lane_345]
- road_285：section_1: [lane_346]
- road_286：section_1: [lane_347]
- road_287：section_1: [lane_348]
- road_288：section_1: [lane_349]
- road_289：section_1: [lane_350]
- road_290：section_1: [lane_351]
- road_291：section_1: [lane_352]
- road_292：section_1: [lane_353]
- road_293：section_1: [lane_354]
- road_294：section_1: [lane_357]
- road_295：section_1: [lane_358]
- road_296：section_1: [lane_359]
- road_297：section_1: [lane_360]
- road_298：section_1: [lane_361]
- road_299：section_1: [lane_363, lane_364, lane_362]
- road_300：section_1: [lane_365]
- road_301：section_1: [lane_366]
- road_302：section_1: [lane_367]
- road_303：section_1: [lane_368]
- road_304：section_1: [lane_369]
- road_305：section_1: [lane_370]
- road_306：section_1: [lane_371]
- road_307：section_1: [lane_372]
- road_308：section_1: [lane_373]
- road_309：section_1: [lane_374]
- road_310：section_1: [lane_375]
- road_311：section_1: [lane_376]
- road_312：section_1: [lane_377]
- road_313：section_1: [lane_379]
- road_314：section_1: [lane_383]
- road_315：section_1: [lane_384]
- road_316：section_1: [lane_385]
- road_317：section_1: [lane_388, lane_389]
- road_318：section_1: [lane_390]
- road_319：section_1: [lane_391]
- road_320：section_1: [lane_392]
- road_321：section_1: [lane_393]
- road_322：section_1: [lane_395, lane_394]
- road_323：section_1: [lane_396]
- road_324：section_1: [lane_397]
- road_325：section_1: [lane_400, lane_399]
- road_326：section_1: [lane_401]
- road_327：section_1: [lane_402]
- road_328：section_1: [lane_404, lane_403]
- road_329：section_1: [lane_407, lane_408]
- road_330：section_1: [lane_409]
- road_331：section_1: [lane_410]
- road_332：section_1: [lane_411]
- road_333：section_1: [lane_412]
- road_334：section_1: [lane_413]
- road_335：section_1: [lane_414]
- road_336：section_1: [lane_415]
- road_337：section_1: [lane_418, lane_419, lane_416]
- road_338：section_1: [lane_417]
- road_339：section_1: [lane_421, lane_420]
- road_340：section_1: [lane_422]
- road_341：section_1: [lane_423]
- road_342：section_1: [lane_424]
- road_343：section_1: [lane_425]
- road_344：section_1: [lane_427, lane_428, lane_426]
- road_345：section_1: [lane_429]
- road_346：section_1: [lane_430]
- road_347：section_1: [lane_431]
- road_348：section_1: [lane_433, lane_434, lane_432]
- road_349：section_1: [lane_435]
