# 地图 `xh_2024_contest` 逐实体重绘步骤（完整版）

- 源文件：`assets/map_data/xh_2024_contest/base_map.bin`
- 投影：`+proj=utm +zone=50 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`（UTM 50N）
- 实体：lane 369 / road 369 / polygon 92 / line 28
- 抽稀：lane 点 60690 → 1054（容差 0.25 m）
- 配方：`tests/e2e/fixtures/draw-recipes/maps/xh_2024_contest.json`

## 通用操作

1. 打开空白工作区（Drawing 模式，Entities: 0）。
2. 关闭吸附/网格（避免点位被吸附改写）。
3. 将视野对准 bounds：西南 (116.09935618, 40.08515106)，东北 (116.11395031, 40.09336962)；大地图按实体逐个放大（见每条步骤）。
4. Lane：`element-lane` → 选宽度/方向/数量 → `draw-tool-lane-drawBezier` → 依次单击锚点 → `Enter`。
5. Polygon：`element-<type>` → `draw-tool-<type>-drawPolygon` → 依次单击顶点 → `Enter`。
6. Line：`element-<type>` → `draw-tool-<type>-drawPolyline` → 依次单击端点 → `Enter`。
7. 导出：`File → Export base_map txt` → Custom PROJ 粘贴上方投影 → Use this projection。
8. 回读：`File → Import Apollo Map` 导入导出 txt，核对状态栏 lane/road 计数。

## 车道（369）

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
(116.10665688, 40.09107650)
(116.10676232, 40.09107718)
```

### lane_4

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_4
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10704946, 40.09022931)
(116.10704099, 40.09092159)
```

### lane_5

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_5
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10704099, 40.09092159)
(116.10704125, 40.09099287)
```

### lane_6

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_6
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10695045, 40.08707751)
(116.10695134, 40.08697794)
```

### lane_7

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_7
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10699808, 40.08707692)
(116.10699897, 40.08697819)
```

### lane_8

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_8
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10709412, 40.08697660)
(116.10708997, 40.08707695)
```

### lane_9

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_9
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09970941, 40.08564279)
(116.09971075, 40.08558786)
```

### lane_10

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_10
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10716196, 40.08686776)
(116.10731960, 40.08686848)
```

### lane_11

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_11
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10732776, 40.08690653)
(116.10716235, 40.08690525)
```

### lane_12

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_12
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10699897, 40.08697819)
(116.10700172, 40.08680646)
```

### lane_13

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_13
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10695134, 40.08697794)
(116.10695404, 40.08680566)
```

### lane_14

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_14
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10709546, 40.08680663)
(116.10709412, 40.08697660)
```

### lane_15

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_15
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10859692, 40.08691807)
(116.10839706, 40.08691635)
```

### lane_16

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_16
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10716235, 40.08690525)
(116.10713174, 40.08690905)
(116.10711142, 40.08692130)
(116.10709916, 40.08694323)
(116.10709412, 40.08697660)
```

### lane_17

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_17
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10709546, 40.08680663)
(116.10709918, 40.08683406)
(116.10711089, 40.08685282)
(116.10713130, 40.08686378)
(116.10716196, 40.08686776)
```

### lane_18

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_18
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10839706, 40.08691635)
(116.10732776, 40.08690653)
```

### lane_19

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_19
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10731960, 40.08686848)
(116.10742153, 40.08686921)
```

### lane_20

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_20
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10765403, 40.08674048)
(116.10815830, 40.08673930)
```

### lane_21

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_21
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10742153, 40.08686921)
(116.10828545, 40.08687929)
```

### lane_22

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_22
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10695404, 40.08680566)
(116.10697112, 40.08563322)
```

### lane_23

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_23
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10700172, 40.08680646)
(116.10701757, 40.08561806)
```

### lane_24

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_24
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10711026, 40.08557147)
(116.10710907, 40.08561591)
```

### lane_25

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_25
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10686234, 40.08554498)
(116.10670758, 40.08554378)
```

### lane_26

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_26
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10670758, 40.08554378)
(116.09991730, 40.08549824)
```

### lane_27

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_27
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10686281, 40.08550870)
(116.10670805, 40.08550751)
```

### lane_28

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_28
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10670805, 40.08550751)
(116.09991776, 40.08546242)
```

### lane_29

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_29
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09992138, 40.08531915)
(116.10670996, 40.08536239)
```

### lane_30

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_30
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10721813, 40.08554786)
(116.10716457, 40.08554724)
```

### lane_31

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_31
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10716457, 40.08554724)
(116.10686234, 40.08554498)
```

### lane_32

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_32
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10721875, 40.08551263)
(116.10716461, 40.08551123)
```

### lane_33

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_33
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10716461, 40.08551123)
(116.10686281, 40.08550870)
```

### lane_34

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_34
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10861096, 40.08555685)
(116.10721813, 40.08554786)
```

### lane_35

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_35
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10711671, 40.08516676)
(116.10711552, 40.08530688)
```

### lane_36

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_36
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10706991, 40.08516653)
(116.10706871, 40.08530665)
```

### lane_37

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_37
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10702191, 40.08530641)
(116.10702310, 40.08516629)
```

### lane_38

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_38
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10697510, 40.08530618)
(116.10697630, 40.08516606)
```

### lane_39

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_39
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10711552, 40.08530688)
(116.10711026, 40.08557147)
```

### lane_40

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_40
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10701845, 40.08557115)
(116.10702191, 40.08530641)
```

### lane_41

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_41
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10710907, 40.08561591)
(116.10710699, 40.08569383)
```

### lane_42

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_42
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09958161, 40.08549606)
(116.09947758, 40.08549466)
```

### lane_43

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_43
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09971389, 40.08526667)
(116.09971668, 40.08515106)
```

### lane_44

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_44
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11384295, 40.08557799)
(116.11368095, 40.08557753)
```

### lane_45

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_45
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11368095, 40.08557753)
(116.11339263, 40.08557574)
```

### lane_46

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_46
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09958243, 40.08546027)
(116.09947839, 40.08545886)
```

### lane_47

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_47
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09958422, 40.08542449)
(116.09947921, 40.08542305)
```

### lane_48

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_48
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09948087, 40.08535145)
(116.09958587, 40.08535346)
```

### lane_49

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_49
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09948171, 40.08531565)
(116.09958574, 40.08531739)
```

### lane_50

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_50
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09975580, 40.08564345)
(116.09975714, 40.08558852)
```

### lane_51

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_51
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09975983, 40.08526732)
(116.09976264, 40.08515171)
```

### lane_52

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_52
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09980860, 40.08515237)
(116.09980578, 40.08526798)
```

### lane_53

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_53
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09985456, 40.08515303)
(116.09985173, 40.08526864)
```

### lane_54

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_54
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09971075, 40.08558786)
(116.09971389, 40.08526667)
```

### lane_55

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_55
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09975714, 40.08558852)
(116.09975983, 40.08526732)
```

### lane_56

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_56
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09958574, 40.08531739)
(116.09992138, 40.08531915)
```

### lane_57

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_57
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09991730, 40.08549824)
(116.09958161, 40.08549606)
```

### lane_58

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_58
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09991776, 40.08546242)
(116.09958243, 40.08546027)
```

### lane_59

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_59
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11384311, 40.08554366)
(116.11368111, 40.08554318)
```

### lane_60

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_60
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11384328, 40.08550934)
(116.11368128, 40.08550883)
```

### lane_61

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_61
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11368164, 40.08544014)
(116.11384364, 40.08544070)
```

### lane_62

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_62
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11368061, 40.08540641)
(116.11384383, 40.08540637)
```

### lane_63

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_63
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11368111, 40.08554318)
(116.11339451, 40.08554140)
```

### lane_64

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_64
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11368128, 40.08550883)
(116.11349466, 40.08550768)
```

### lane_65

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_65
- 锚点（3 个，依次单击后 Enter）：
```text
(116.11339263, 40.08557574)
(116.11183273, 40.08556604)
(116.10897353, 40.08555789)
```

### lane_66

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_66
- 锚点（4 个，依次单击后 Enter）：
```text
(116.11339451, 40.08554140)
(116.11183461, 40.08553173)
(116.10860917, 40.08552257)
(116.10721875, 40.08551263)
```

### lane_67

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_67
- 锚点（4 个，依次单击后 Enter）：
```text
(116.11349466, 40.08550768)
(116.11182921, 40.08549737)
(116.10861550, 40.08548809)
(116.10721969, 40.08547680)
```

### lane_68

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_68
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10721849, 40.08540352)
(116.11349553, 40.08543907)
```

### lane_69

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_69
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11340025, 40.08540405)
(116.11368061, 40.08540641)
```

### lane_70

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_70
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09980435, 40.08558986)
(116.09980302, 40.08564479)
```

### lane_71

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_71
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09985157, 40.08559119)
(116.09985023, 40.08564612)
```

### lane_72

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_72
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09980578, 40.08526798)
(116.09980435, 40.08558986)
```

### lane_73

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_73
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09985173, 40.08526864)
(116.09985157, 40.08559119)
```

### lane_74

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=19.4444
- 所属 road：road_74
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09977764, 40.09078801)
(116.09977608, 40.09092493)
```

### lane_75

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_75
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09972789, 40.09078767)
(116.09972631, 40.09092460)
```

### lane_76

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_76
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09967655, 40.09092426)
(116.09967814, 40.09078734)
```

### lane_77

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_77
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09962678, 40.09092392)
(116.09962839, 40.09078700)
```

### lane_78

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_78
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09967814, 40.09078734)
(116.09968716, 40.09019008)
```

### lane_79

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_79
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09980302, 40.08564479)
(116.09972789, 40.09078767)
```

### lane_80

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_80
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09985023, 40.08564612)
(116.09984954, 40.08569479)
```

### lane_81

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_81
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09935752, 40.09103169)
(116.09950015, 40.09103327)
```

### lane_82

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_82
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09949943, 40.09106812)
(116.09935685, 40.09106732)
```

### lane_83

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_83
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09949872, 40.09110296)
(116.09935618, 40.09110295)
```

### lane_84

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_84
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09950082, 40.09099765)
(116.09987035, 40.09100173)
```

### lane_85

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_85
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09972206, 40.09116263)
(116.09972048, 40.09129955)
```

### lane_86

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_86
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09967072, 40.09129922)
(116.09967231, 40.09116229)
```

### lane_87

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_87
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09962095, 40.09129888)
(116.09962256, 40.09116195)
```

### lane_88

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_88
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09962256, 40.09116195)
(116.09962678, 40.09092392)
```

### lane_89

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_89
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09967231, 40.09116229)
(116.09967655, 40.09092426)
```

### lane_90

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_90
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09972631, 40.09092460)
(116.09972206, 40.09116263)
```

### lane_91

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_91
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09977608, 40.09092493)
(116.09977181, 40.09116296)
```

### lane_92

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_92
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09977025, 40.09129989)
(116.09974417, 40.09288237)
```

### lane_93

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_93
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09972048, 40.09129955)
(116.09969605, 40.09287895)
```

### lane_94

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_94
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10694754, 40.09099324)
(116.10694943, 40.09092263)
```

### lane_95

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_95
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10690071, 40.09099271)
(116.10690362, 40.09092295)
```

### lane_96

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_96
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10665810, 40.09111507)
(116.10676354, 40.09111575)
```

### lane_97

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_97
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09950015, 40.09103327)
(116.09986863, 40.09103739)
```

### lane_98

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_98
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09987657, 40.09110889)
(116.09949872, 40.09110296)
```

### lane_99

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_99
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09987182, 40.09107311)
(116.09949943, 40.09106812)
```

### lane_100

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_100
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10676475, 40.09115432)
(116.10665931, 40.09115364)
```

### lane_101

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_101
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10676435, 40.09119090)
(116.10665891, 40.09119021)
```

### lane_102

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_102
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11352784, 40.08573629)
(116.11352813, 40.08565099)
```

### lane_103

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_103
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11324400, 40.09112433)
(116.11336028, 40.09112500)
```

### lane_104

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_104
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11324362, 40.09116337)
(116.11335990, 40.09116404)
```

### lane_105

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_105
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11335953, 40.09120308)
(116.11324325, 40.09120241)
```

### lane_106

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_106
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11335915, 40.09124212)
(116.11324287, 40.09124146)
```

### lane_107

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_107
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11324325, 40.09120241)
(116.10714245, 40.09115714)
```

### lane_108

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_108
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11324287, 40.09124146)
(116.10727091, 40.09119486)
```

### lane_109

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_109
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11310989, 40.09306910)
(116.11329159, 40.09306942)
```

### lane_110

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_110
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10732890, 40.09301937)
(116.11310989, 40.09306910)
```

### lane_111

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_111
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11348250, 40.09107502)
(116.11348337, 40.09099356)
```

### lane_112

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_112
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11348337, 40.09099356)
(116.11352784, 40.08573629)
```

### lane_113

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_113
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11357910, 40.08573612)
(116.11358087, 40.08565081)
```

### lane_114

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_114
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11362549, 40.09099466)
(116.11362442, 40.09107597)
```

### lane_115

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_115
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11347417, 40.09144871)
(116.11347678, 40.09133159)
```

### lane_116

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_116
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11352371, 40.09145162)
(116.11352573, 40.09133270)
```

### lane_117

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_117
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11362442, 40.09107597)
(116.11362405, 40.09110322)
```

### lane_118

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_118
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11347678, 40.09133159)
(116.11348250, 40.09107502)
```

### lane_119

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_119
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11362094, 40.09133207)
(116.11361927, 40.09145484)
```

### lane_120

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_120
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11353074, 40.09099393)
(116.11357910, 40.08573612)
```

### lane_121

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_121
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11310955, 40.09318209)
(116.10732831, 40.09313236)
```

### lane_122

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_122
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10732870, 40.09305703)
(116.11342087, 40.09310784)
```

### lane_123

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_123
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10874212, 40.08676393)
(116.10874966, 40.08569570)
```

### lane_124

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_124
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10875781, 40.09092528)
(116.10875738, 40.09098066)
```

### lane_125

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_125
- 锚点（7 个，依次单击后 Enter）：
```text
(116.10859803, 40.08688148)
(116.10866603, 40.08687614)
(116.10869014, 40.08686850)
(116.10870873, 40.08685726)
(116.10872286, 40.08684186)
(116.10873295, 40.08682165)
(116.10874212, 40.08676393)
```

### lane_126

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_126
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10873809, 40.08700267)
(116.10873030, 40.08696420)
(116.10870571, 40.08693854)
(116.10866234, 40.08692348)
(116.10859692, 40.08691807)
```

### lane_127

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_127
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10874966, 40.08569570)
(116.10874207, 40.08563229)
(116.10873208, 40.08560859)
(116.10871767, 40.08558959)
(116.10869874, 40.08557520)
(116.10867488, 40.08556506)
(116.10864581, 40.08555901)
(116.10861096, 40.08555685)
```

### lane_128

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_128
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10880088, 40.08569591)
(116.10879256, 40.08676413)
```

### lane_129

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_129
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10897353, 40.08555789)
(116.10861096, 40.08555685)
```

### lane_130

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_130
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10897353, 40.08555789)
(116.10893082, 40.08555974)
(116.10889498, 40.08556562)
(116.10886536, 40.08557571)
(116.10884183, 40.08559008)
(116.10882404, 40.08560874)
(116.10881128, 40.08563247)
(116.10880088, 40.08569591)
```

### lane_131

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_131
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10853361, 40.09109010)
(116.10891564, 40.09109288)
```

### lane_132

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_132
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10853361, 40.09109010)
(116.10861411, 40.09108425)
(116.10864438, 40.09107629)
(116.10866830, 40.09106498)
(116.10868666, 40.09104997)
(116.10869962, 40.09103103)
(116.10870733, 40.09100795)
(116.10871000, 40.09098047)
```

### lane_133

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_133
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10891564, 40.09109288)
(116.11324400, 40.09112433)
```

### lane_134

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_134
- 锚点（7 个，依次单击后 Enter）：
```text
(116.10875738, 40.09098066)
(116.10876610, 40.09103158)
(116.10877745, 40.09105056)
(116.10879384, 40.09106588)
(116.10881556, 40.09107764)
(116.10884248, 40.09108589)
(116.10891564, 40.09109288)
```

### lane_135

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_135
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11371429, 40.09307189)
(116.11382407, 40.09307253)
```

### lane_136

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_136
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11371392, 40.09310955)
(116.11382370, 40.09311019)
```

### lane_137

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_137
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11382295, 40.09318551)
(116.11371317, 40.09318487)
```

### lane_138

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_138
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11372290, 40.09112642)
(116.11383738, 40.09112686)
```

### lane_139

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_139
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11372264, 40.09116550)
(116.11383713, 40.09116596)
```

### lane_140

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_140
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11383686, 40.09120505)
(116.11372238, 40.09120458)
```

### lane_141

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_141
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11383659, 40.09124415)
(116.11372211, 40.09124366)
```

### lane_142

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_142
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11345424, 40.09296692)
(116.11347417, 40.09144871)
```

### lane_143

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_143
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10713854, 40.09107993)
(116.10853361, 40.09109010)
```

### lane_144

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_144
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10714124, 40.09111854)
(116.11324362, 40.09116337)
```

### lane_145

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_145
- 锚点（7 个，依次单击后 Enter）：
```text
(116.10689527, 40.09131926)
(116.10688835, 40.09126077)
(116.10687885, 40.09123874)
(116.10686536, 40.09122138)
(116.10684757, 40.09120809)
(116.10682488, 40.09119858)
(116.10676435, 40.09119090)
```

### lane_146

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_146
- 锚点（6 个，依次单击后 Enter）：
```text
(116.09950082, 40.09099765)
(116.09958204, 40.09099423)
(116.09963584, 40.09098169)
(116.09965390, 40.09097172)
(116.09966651, 40.09095901)
(116.09967655, 40.09092426)
```

### lane_147

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_147
- 锚点（5 个，依次单击后 Enter）：
```text
(116.09950082, 40.09099765)
(116.09955823, 40.09099392)
(116.09959691, 40.09098102)
(116.09961926, 40.09095814)
(116.09962678, 40.09092392)
```

### lane_148

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_148
- 锚点（5 个，依次单击后 Enter）：
```text
(116.09977608, 40.09092493)
(116.09978085, 40.09097658)
(116.09979694, 40.09101108)
(116.09982545, 40.09103075)
(116.09986863, 40.09103739)
```

### lane_149

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_149
- 锚点（5 个，依次单击后 Enter）：
```text
(116.09977608, 40.09092493)
(116.09978119, 40.09095982)
(116.09979778, 40.09098328)
(116.09982695, 40.09099694)
(116.09987035, 40.09100173)
```

### lane_150

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_150
- 锚点（5 个，依次单击后 Enter）：
```text
(116.09987657, 40.09110889)
(116.09982851, 40.09111232)
(116.09979623, 40.09112197)
(116.09977788, 40.09113845)
(116.09977181, 40.09116296)
```

### lane_151

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_151
- 锚点（9 个，依次单击后 Enter）：
```text
(116.09972631, 40.09092460)
(116.09972271, 40.09096091)
(116.09971262, 40.09099144)
(116.09969601, 40.09101621)
(116.09967226, 40.09103607)
(116.09964139, 40.09105092)
(116.09960256, 40.09106118)
(116.09955524, 40.09106689)
(116.09949943, 40.09106812)
```

### lane_152

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_152
- 锚点（7 个，依次单击后 Enter）：
```text
(116.11329159, 40.09306942)
(116.11336612, 40.09306359)
(116.11339364, 40.09305619)
(116.11341579, 40.09304554)
(116.11343256, 40.09303163)
(116.11344451, 40.09301400)
(116.11345424, 40.09296692)
```

### lane_153

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_153
- 锚点（5 个，依次单击后 Enter）：
```text
(116.11336028, 40.09112500)
(116.11341725, 40.09112242)
(116.11345469, 40.09111379)
(116.11347562, 40.09109860)
(116.11348250, 40.09107502)
```

### lane_154

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_154
- 锚点（5 个，依次单击后 Enter）：
```text
(116.11362442, 40.09107597)
(116.11362965, 40.09109901)
(116.11364665, 40.09111436)
(116.11367719, 40.09112336)
(116.11372290, 40.09112642)
```

### lane_155

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_155
- 锚点（5 个，依次单击后 Enter）：
```text
(116.11347678, 40.09133159)
(116.11347079, 40.09129120)
(116.11345016, 40.09126368)
(116.11341368, 40.09124762)
(116.11335915, 40.09124212)
```

### lane_156

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_156
- 锚点（5 个，依次单击后 Enter）：
```text
(116.11372211, 40.09124366)
(116.11367615, 40.09124855)
(116.11364538, 40.09126398)
(116.11362732, 40.09129113)
(116.11362094, 40.09133207)
```

### lane_157

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_157
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11336028, 40.09112500)
(116.11372290, 40.09112642)
```

### lane_158

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_158
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11372211, 40.09124366)
(116.11335915, 40.09124212)
```

### lane_159

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_159
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11352573, 40.09133270)
(116.11352679, 40.09126964)
```

### lane_160

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_160
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10686638, 40.09293417)
(116.10689527, 40.09131926)
```

### lane_161

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_161
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10644946, 40.09301717)
(116.10673772, 40.09301968)
```

### lane_162

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_162
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10673730, 40.09313267)
(116.10644888, 40.09313014)
```

### lane_163

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_163
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10644927, 40.09305482)
(116.10682896, 40.09305707)
```

### lane_164

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_164
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10691316, 40.09293489)
(116.10694175, 40.09131944)
```

### lane_165

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_165
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10713652, 40.09301848)
(116.10732890, 40.09301937)
```

### lane_166

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_166
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10732831, 40.09313236)
(116.10713678, 40.09313146)
```

### lane_167

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_167
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10713678, 40.09313146)
(116.10708092, 40.09313163)
```

### lane_168

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_168
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10673772, 40.09301968)
(116.10713652, 40.09301848)
```

### lane_169

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_169
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09991605, 40.09308308)
(116.09984403, 40.09308269)
```

### lane_170

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_170
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09947338, 40.09308073)
(116.09938919, 40.09308028)
```

### lane_171

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_171
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09984504, 40.09296972)
(116.09991707, 40.09297010)
```

### lane_172

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_172
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09991707, 40.09297010)
(116.10644946, 40.09301717)
```

### lane_173

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_173
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09991673, 40.09300776)
(116.10644927, 40.09305482)
```

### lane_174

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_174
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10644888, 40.09313014)
(116.09991605, 40.09308308)
```

### lane_175

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_175
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09959558, 40.09318438)
(116.09959967, 40.09288048)
```

### lane_176

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_176
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09938986, 40.09300496)
(116.09947406, 40.09300541)
```

### lane_177

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_177
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09939020, 40.09296730)
(116.09947440, 40.09296775)
```

### lane_178

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_178
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09974417, 40.09288237)
(116.09973922, 40.09318296)
```

### lane_179

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_179
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09969605, 40.09287895)
(116.09969134, 40.09318352)
```

### lane_180

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_180
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09959967, 40.09288048)
(116.09962095, 40.09129888)
```

### lane_181

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_181
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09947440, 40.09296775)
(116.09984504, 40.09296972)
```

### lane_182

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_182
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10705263, 40.08996980)
(116.10705908, 40.09000829)
(116.10708019, 40.09003437)
(116.10711728, 40.09004952)
(116.10717232, 40.09005476)
```

### lane_183

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_183
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10878783, 40.08707397)
(116.10875781, 40.09092528)
```

### lane_184

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_184
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10871000, 40.09098043)
(116.10871039, 40.09092505)
```

### lane_185

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_185
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10871039, 40.09092505)
(116.10871532, 40.09022708)
```

### lane_186

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_186
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10871712, 40.08997195)
(116.10873758, 40.08707373)
```

### lane_187

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_187
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10857718, 40.09010197)
(116.10844948, 40.09010144)
```

### lane_188

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_188
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10871532, 40.09022708)
(116.10871712, 40.08997195)
```

### lane_189

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_189
- 锚点（7 个，依次单击后 Enter）：
```text
(116.10871532, 40.09022708)
(116.10870766, 40.09016991)
(116.10869760, 40.09014850)
(116.10868338, 40.09013158)
(116.10866449, 40.09011854)
(116.10864099, 40.09010943)
(116.10857718, 40.09010197)
```

### lane_190

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_190
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10705263, 40.08996980)
(116.10704946, 40.09022931)
```

### lane_191

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_191
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10759631, 40.08993102)
(116.10808677, 40.08993152)
```

### lane_192

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_192
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10737353, 40.09005562)
(116.10759631, 40.08993102)
```

### lane_193

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_193
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10808677, 40.08993152)
(116.10825048, 40.09006131)
```

### lane_194

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_194
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11353205, 40.08530175)
(116.11353273, 40.08524187)
```

### lane_195

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_195
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11358479, 40.08530210)
(116.11358547, 40.08524222)
```

### lane_196

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_196
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11369094, 40.08524292)
(116.11369027, 40.08530280)
```

### lane_197

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_197
- 锚点（5 个，依次单击后 Enter）：
```text
(116.11352813, 40.08565099)
(116.11352066, 40.08561669)
(116.11349713, 40.08559384)
(116.11345535, 40.08558042)
(116.11339263, 40.08557574)
```

### lane_198

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_198
- 锚点（7 个，依次单击后 Enter）：
```text
(116.11352813, 40.08565099)
(116.11352061, 40.08560102)
(116.11351088, 40.08558231)
(116.11349702, 40.08556743)
(116.11347882, 40.08555607)
(116.11345583, 40.08554799)
(116.11339451, 40.08554140)
```

### lane_199

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_199
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11352813, 40.08565099)
(116.11353205, 40.08530175)
```

### lane_200

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_200
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11358087, 40.08565081)
(116.11358142, 40.08560124)
```

### lane_201

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_201
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11369027, 40.08530280)
(116.11368683, 40.08560131)
```

### lane_202

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_202
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10681071, 40.08966597)
(116.10682780, 40.08816634)
```

### lane_203

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_203
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10691401, 40.08989421)
(116.10691233, 40.08983555)
```

### lane_204

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_204
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10690362, 40.09092295)
(116.10691563, 40.08993617)
```

### lane_205

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_205
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10691871, 40.08968335)
(116.10693738, 40.08815041)
```

### lane_206

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_206
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10694943, 40.09092263)
(116.10699808, 40.08707692)
```

### lane_207

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_207
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10708997, 40.08707695)
(116.10705263, 40.08996980)
```

### lane_208

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_208
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10694786, 40.08729013)
(116.10695045, 40.08707751)
```

### lane_209

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_209
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10694597, 40.08744549)
(116.10694786, 40.08729013)
```

### lane_210

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_210
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10873758, 40.08707373)
(116.10874212, 40.08676393)
```

### lane_211

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_211
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10879256, 40.08676413)
(116.10878783, 40.08707397)
```

### lane_212

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_212
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10671045, 40.08532611)
(116.10686275, 40.08532856)
```

### lane_213

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_213
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09948256, 40.08527984)
(116.09958659, 40.08528132)
```

### lane_214

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_214
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09958659, 40.08528132)
(116.10671045, 40.08532611)
```

### lane_215

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_215
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11367959, 40.08537267)
(116.11384404, 40.08537205)
```

### lane_216

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_216
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10686275, 40.08532856)
(116.11367959, 40.08537267)
```

### lane_217

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_217
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10721886, 40.08536751)
(116.11340025, 40.08540405)
```

### lane_218

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_218
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11349553, 40.08543907)
(116.11368164, 40.08544014)
```

### lane_219

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_219
- 锚点（9 个，依次单击后 Enter）：
```text
(116.11349553, 40.08543907)
(116.11351358, 40.08544014)
(116.11352848, 40.08544712)
(116.11353877, 40.08545935)
(116.11354240, 40.08547459)
(116.11353882, 40.08548851)
(116.11352882, 40.08549950)
(116.11351378, 40.08550598)
(116.11349466, 40.08550768)
```

### lane_220

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_220
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10697112, 40.08563322)
(116.10697510, 40.08530618)
```

### lane_221

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_221
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10670996, 40.08536239)
(116.10693713, 40.08536468)
```

### lane_222

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_222
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10693713, 40.08536468)
(116.10721886, 40.08536751)
```

### lane_223

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_223
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10670948, 40.08539867)
(116.10694072, 40.08540087)
```

### lane_224

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_224
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10693977, 40.08547325)
(116.10670853, 40.08547123)
```

### lane_225

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_225
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10694072, 40.08540087)
(116.10714391, 40.08540281)
```

### lane_226

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_226
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10694072, 40.08540087)
(116.10695847, 40.08540223)
(116.10697284, 40.08540936)
(116.10698243, 40.08542178)
(116.10698567, 40.08543744)
(116.10698192, 40.08545303)
(116.10697210, 40.08546510)
(116.10695777, 40.08547200)
(116.10693977, 40.08547325)
```

### lane_227

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_227
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10694072, 40.08540087)
(116.10697288, 40.08540348)
(116.10699941, 40.08541082)
(116.10702064, 40.08542297)
(116.10703754, 40.08544052)
(116.10705018, 40.08546370)
(116.10705877, 40.08549284)
(116.10706443, 40.08557152)
```

### lane_228

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_228
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10714266, 40.08547502)
(116.10693977, 40.08547325)
```

### lane_229

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_229
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10714391, 40.08540281)
(116.10721849, 40.08540352)
```

### lane_230

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_230
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10721969, 40.08547680)
(116.10714266, 40.08547502)
```

### lane_231

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_231
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10714266, 40.08547502)
(116.10712484, 40.08547322)
(116.10711111, 40.08546617)
(116.10710206, 40.08545427)
(116.10709903, 40.08543905)
(116.10710271, 40.08542356)
(116.10711255, 40.08541104)
(116.10712667, 40.08540397)
(116.10714391, 40.08540281)
```

### lane_232

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_232
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10706871, 40.08530665)
(116.10706443, 40.08557152)
```

### lane_233

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_233
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10701845, 40.08557115)
(116.10702687, 40.08549247)
(116.10703618, 40.08546343)
(116.10704918, 40.08544044)
(116.10706589, 40.08542338)
(116.10708677, 40.08541162)
(116.10711233, 40.08540485)
(116.10714391, 40.08540281)
```

### lane_234

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_234
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09958587, 40.08535346)
(116.09987937, 40.08535527)
```

### lane_235

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_235
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09987937, 40.08535527)
(116.10670948, 40.08539867)
```

### lane_236

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_236
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09987896, 40.08542635)
(116.09958422, 40.08542449)
```

### lane_237

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_237
- 锚点（9 个，依次单击后 Enter）：
```text
(116.09987896, 40.08542635)
(116.09986277, 40.08542483)
(116.09984991, 40.08541782)
(116.09984119, 40.08540574)
(116.09983811, 40.08539044)
(116.09984134, 40.08537520)
(116.09985024, 40.08536325)
(116.09986328, 40.08535649)
(116.09987937, 40.08535527)
```

### lane_238

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_238
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10670853, 40.08547123)
(116.09987896, 40.08542635)
```

### lane_239

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_239
- 锚点（7 个，依次单击后 Enter）：
```text
(116.09975714, 40.08558852)
(116.09976636, 40.08547690)
(116.09978802, 40.08540532)
(116.09980397, 40.08538236)
(116.09982389, 40.08536680)
(116.09984851, 40.08535797)
(116.09987937, 40.08535527)
```

### lane_240

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_240
- 锚点（5 个，依次单击后 Enter）：
```text
(116.09991730, 40.08549824)
(116.09988759, 40.08550302)
(116.09986795, 40.08551875)
(116.09985622, 40.08554737)
(116.09985157, 40.08559119)
```

### lane_241

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_241
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10697112, 40.08563322)
(116.10696542, 40.08559321)
(116.10694627, 40.08556614)
(116.10691268, 40.08555043)
(116.10686234, 40.08554498)
```

### lane_242

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_242
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10721813, 40.08554786)
(116.10716873, 40.08555146)
(116.10713535, 40.08556337)
(116.10711601, 40.08558429)
(116.10710907, 40.08561591)
```

### lane_243

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_243
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10717232, 40.09005476)
(116.10722837, 40.09005551)
```

### lane_244

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_244
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10722837, 40.09005551)
(116.10844976, 40.09006206)
```

### lane_245

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_245
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10722781, 40.09009547)
(116.10717177, 40.09009414)
```

### lane_246

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_246
- 锚点（7 个，依次单击后 Enter）：
```text
(116.10717177, 40.09009414)
(116.10714157, 40.09009543)
(116.10711652, 40.09010078)
(116.10709599, 40.09011024)
(116.10707930, 40.09012420)
(116.10705725, 40.09016637)
(116.10704946, 40.09022931)
```

### lane_247

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_247
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10844976, 40.09006206)
(116.10857745, 40.09006258)
```

### lane_248

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_248
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10857745, 40.09006258)
(116.10864111, 40.09005759)
(116.10868415, 40.09004157)
(116.10870883, 40.09001374)
(116.10871712, 40.08997195)
```

### lane_249

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_249
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10844948, 40.09010144)
(116.10722781, 40.09009547)
```

### lane_250

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_250
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09991571, 40.09312073)
(116.09984369, 40.09312035)
```

### lane_251

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_251
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10673674, 40.09317032)
(116.10644832, 40.09316780)
```

### lane_252

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_252
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10732801, 40.09317002)
(116.10713648, 40.09316911)
```

### lane_253

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_253
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11329115, 40.09322007)
(116.11310944, 40.09321975)
```

### lane_254

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_254
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11382258, 40.09322317)
(116.11371280, 40.09322253)
```

### lane_255

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_255
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11344970, 40.09328983)
(116.11344995, 40.09327060)
```

### lane_256

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_256
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11364610, 40.09296592)
(116.11364196, 40.09327027)
```

### lane_257

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_257
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11371280, 40.09322253)
(116.11329115, 40.09322007)
```

### lane_258

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_258
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11329159, 40.09306942)
(116.11371429, 40.09307189)
```

### lane_259

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_259
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11366832, 40.09133245)
(116.11366664, 40.09145522)
```

### lane_260

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_260
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11366664, 40.09145522)
(116.11364610, 40.09296592)
```

### lane_261

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_261
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11310944, 40.09321975)
(116.10732801, 40.09317002)
```

### lane_262

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_262
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10644832, 40.09316780)
(116.09991571, 40.09312073)
```

### lane_263

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_263
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10700297, 40.09322831)
(116.10700323, 40.09326544)
```

### lane_264

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_264
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10690974, 40.09326474)
(116.10691021, 40.09322762)
```

### lane_265

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_265
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10686260, 40.09326439)
(116.10686306, 40.09322727)
```

### lane_266

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_266
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10686306, 40.09322727)
(116.10686638, 40.09293417)
```

### lane_267

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_267
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10713648, 40.09316911)
(116.10673674, 40.09317032)
```

### lane_268

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_268
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10704939, 40.09322865)
(116.10705037, 40.09326578)
```

### lane_269

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_269
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10708268, 40.09131954)
(116.10705429, 40.09293494)
```

### lane_270

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_270
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10676232, 40.09107718)
(116.10682475, 40.09107276)
(116.10686691, 40.09105809)
(116.10689145, 40.09103226)
(116.10690071, 40.09099271)
```

### lane_271

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_271
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10727091, 40.09119486)
(116.10714380, 40.09119387)
```

### lane_272

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_272
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10727091, 40.09119486)
(116.10718531, 40.09120151)
(116.10715348, 40.09121042)
(116.10712780, 40.09122335)
(116.10710819, 40.09124041)
(116.10709430, 40.09126185)
(116.10708589, 40.09128790)
(116.10708268, 40.09131954)
```

### lane_273

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_273
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10714380, 40.09119387)
(116.10676435, 40.09119090)
```

### lane_274

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_274
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10714245, 40.09115714)
(116.10676475, 40.09115432)
```

### lane_275

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_275
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10676354, 40.09111575)
(116.10714124, 40.09111854)
```

### lane_276

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_276
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10676232, 40.09107718)
(116.10713854, 40.09107993)
```

### lane_277

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_277
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10694175, 40.09131944)
(116.10694646, 40.09105397)
```

### lane_278

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_278
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10689527, 40.09131926)
(116.10690071, 40.09099271)
```

### lane_279

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_279
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10705429, 40.09293494)
(116.10704939, 40.09322865)
```

### lane_280

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_280
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10705429, 40.09293494)
(116.10705926, 40.09297313)
(116.10707381, 40.09299877)
(116.10709905, 40.09301358)
(116.10713652, 40.09301848)
```

### lane_281

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_281
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10676354, 40.09111575)
(116.10683195, 40.09111911)
(116.10688914, 40.09112826)
(116.10693590, 40.09114330)
(116.10697326, 40.09116459)
(116.10700166, 40.09119254)
(116.10702123, 40.09122724)
(116.10703246, 40.09126940)
(116.10703555, 40.09131969)
```

### lane_282

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_282
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10704125, 40.09099304)
(116.10704685, 40.09103257)
(116.10706398, 40.09105927)
(116.10709387, 40.09107469)
(116.10713854, 40.09107993)
```

### lane_283

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_283
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11373732, 40.08565349)
(116.11373316, 40.08573876)
```

### lane_284

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_284
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11367287, 40.09099503)
(116.11367180, 40.09107634)
```

### lane_285

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_285
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11373316, 40.08573876)
(116.11367287, 40.09099503)
```

### lane_286

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_286
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11335990, 40.09116404)
(116.11372264, 40.09116550)
```

### lane_287

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_287
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11367180, 40.09107634)
(116.11366832, 40.09133245)
```

### lane_288

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_288
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11374368, 40.08524327)
(116.11374301, 40.08530315)
```

### lane_289

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_289
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11374301, 40.08530315)
(116.11373732, 40.08565349)
```

### lane_290

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_290
- 锚点（9 个，依次单击后 Enter）：
```text
(116.11349553, 40.08543907)
(116.11354541, 40.08544245)
(116.11358678, 40.08545201)
(116.11362035, 40.08546784)
(116.11364682, 40.08549026)
(116.11366648, 40.08551956)
(116.11367946, 40.08555586)
(116.11368605, 40.08560000)
(116.11368624, 40.08565211)
```

### lane_291

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_291
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11372238, 40.09120458)
(116.11335953, 40.09120308)
```

### lane_292

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_292
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09964345, 40.09318474)
(116.09964784, 40.09288084)
```

### lane_293

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_293
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09964784, 40.09288084)
(116.09967072, 40.09129922)
```

### lane_294

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_294
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09947406, 40.09300541)
(116.09977527, 40.09300701)
```

### lane_295

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_295
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09947304, 40.09311839)
(116.09938885, 40.09311795)
```

### lane_296

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_296
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09984403, 40.09308269)
(116.09977018, 40.09308230)
```

### lane_297

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_297
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09984369, 40.09312035)
(116.09947304, 40.09311839)
```

### lane_298

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_298
- 锚点（5 个，依次单击后 Enter）：
```text
(116.09974417, 40.09288237)
(116.09974947, 40.09292211)
(116.09976730, 40.09294898)
(116.09979857, 40.09296450)
(116.09984504, 40.09296972)
```

### lane_299

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_299
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11361927, 40.09145484)
(116.11359873, 40.09296554)
```

### lane_300

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_300
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11344995, 40.09327060)
(116.11345394, 40.09296691)
```

### lane_301

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_301
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11349901, 40.09329020)
(116.11349927, 40.09327098)
```

### lane_302

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_302
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11349927, 40.09327098)
(116.11350230, 40.09304558)
```

### lane_303

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_303
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11364196, 40.09327027)
(116.11364166, 40.09329208)
```

### lane_304

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_304
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11359459, 40.09326989)
(116.11359429, 40.09329170)
```

### lane_305

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_305
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11371317, 40.09318487)
(116.11341863, 40.09318315)
```

### lane_306

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_306
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11359873, 40.09296554)
(116.11359763, 40.09304624)
```

### lane_307

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_307
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11368355, 40.08570319)
(116.11362549, 40.09099466)
```

### lane_308

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_308
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09977018, 40.09308230)
(116.09947338, 40.09308073)
```

### lane_309

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_309
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09977527, 40.09300701)
(116.09991673, 40.09300776)
```

### lane_310

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_310
- 锚点（9 个，依次单击后 Enter）：
```text
(116.09977018, 40.09308230)
(116.09975360, 40.09308047)
(116.09974052, 40.09307267)
(116.09973201, 40.09305935)
(116.09972974, 40.09304293)
(116.09973394, 40.09302727)
(116.09974390, 40.09301496)
(116.09975809, 40.09300807)
(116.09977527, 40.09300701)
```

### lane_311

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_311
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11350230, 40.09304558)
(116.11352371, 40.09145162)
```

### lane_312

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_312
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11359763, 40.09304624)
(116.11359459, 40.09326989)
```

### lane_313

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_313
- 锚点（9 个，依次单击后 Enter）：
```text
(116.11359763, 40.09304624)
(116.11359524, 40.09305860)
(116.11358555, 40.09306857)
(116.11356961, 40.09307512)
(116.11354944, 40.09307742)
(116.11352935, 40.09307488)
(116.11351364, 40.09306806)
(116.11350442, 40.09305800)
(116.11350230, 40.09304558)
```

### lane_314

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_314
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11342087, 40.09310784)
(116.11371392, 40.09310955)
```

### lane_315

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_315
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11341863, 40.09318315)
(116.11310955, 40.09318209)
```

### lane_316

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_316
- 锚点（9 个，依次单击后 Enter）：
```text
(116.11342087, 40.09310784)
(116.11343751, 40.09310978)
(116.11345043, 40.09311727)
(116.11345896, 40.09312989)
(116.11346165, 40.09314574)
(116.11345802, 40.09316146)
(116.11344867, 40.09317411)
(116.11343520, 40.09318148)
(116.11341863, 40.09318315)
```

### lane_317

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_317
- 锚点（9 个，依次单击后 Enter）：
```text
(116.11359763, 40.09304624)
(116.11359460, 40.09308078)
(116.11358656, 40.09310938)
(116.11357331, 40.09313290)
(116.11355459, 40.09315166)
(116.11353015, 40.09316586)
(116.11349998, 40.09317566)
(116.11346295, 40.09318143)
(116.11341863, 40.09318315)
```

### lane_318

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_318
- 锚点（9 个，依次单击后 Enter）：
```text
(116.11371317, 40.09318487)
(116.11366006, 40.09318256)
(116.11361579, 40.09317629)
(116.11357928, 40.09316587)
(116.11355057, 40.09315136)
(116.11352865, 40.09313225)
(116.11351357, 40.09310861)
(116.11350486, 40.09307998)
(116.11350230, 40.09304558)
```

### lane_319

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_319
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10708063, 40.09305631)
(116.10732870, 40.09305703)
```

### lane_320

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_320
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10708092, 40.09313163)
(116.10683084, 40.09313238)
```

### lane_321

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_321
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10708092, 40.09313163)
(116.10706425, 40.09312994)
(116.10705093, 40.09312247)
(116.10704175, 40.09310960)
(116.10703838, 40.09309334)
(116.10704148, 40.09307753)
(116.10705038, 40.09306503)
(116.10706392, 40.09305773)
(116.10708063, 40.09305631)
```

### lane_322

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_322
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10700643, 40.09299676)
(116.10700297, 40.09322831)
```

### lane_323

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_323
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10691021, 40.09322762)
(116.10691316, 40.09293489)
```

### lane_324

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_324
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10700643, 40.09299676)
(116.10700360, 40.09300906)
(116.10699389, 40.09301895)
(116.10697806, 40.09302549)
(116.10695881, 40.09302766)
(116.10693966, 40.09302519)
(116.10692431, 40.09301848)
(116.10691508, 40.09300858)
(116.10691254, 40.09299608)
```

### lane_325

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_325
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10682896, 40.09305707)
(116.10708063, 40.09305631)
```

### lane_326

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_326
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10683084, 40.09313238)
(116.10673730, 40.09313267)
```

### lane_327

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_327
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10682896, 40.09305707)
(116.10684588, 40.09305907)
(116.10685971, 40.09306661)
(116.10686919, 40.09307921)
(116.10687278, 40.09309469)
(116.10686989, 40.09311040)
(116.10686109, 40.09312283)
(116.10684775, 40.09313033)
(116.10683084, 40.09313238)
```

### lane_328

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_328
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10694646, 40.09105397)
(116.10694754, 40.09099324)
```

### lane_329

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_329
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10704016, 40.09105554)
(116.10703555, 40.09131969)
```

### lane_330

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_330
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10704016, 40.09105554)
(116.10703795, 40.09106911)
(116.10702855, 40.09108003)
(116.10701261, 40.09108725)
(116.10699265, 40.09108957)
(116.10697280, 40.09108655)
(116.10695737, 40.09107889)
(116.10694841, 40.09106780)
(116.10694646, 40.09105397)
```

### lane_331

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_331
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10704125, 40.09099287)
(116.10704016, 40.09105554)
```

### lane_332

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_332
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10704125, 40.09099287)
(116.10703724, 40.09103367)
(116.10702535, 40.09106739)
(116.10700520, 40.09109516)
(116.10697656, 40.09111719)
(116.10693881, 40.09113396)
(116.10689149, 40.09114563)
(116.10683366, 40.09115240)
(116.10676475, 40.09115432)
```

### lane_333

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_333
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10700734, 40.09293623)
(116.10700643, 40.09299676)
```

### lane_334

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_334
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10703555, 40.09131969)
(116.10700734, 40.09293623)
```

### lane_335

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_335
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11352679, 40.09126964)
(116.11352961, 40.09110357)
```

### lane_336

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_336
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11362176, 40.09127212)
(116.11362094, 40.09133207)
```

### lane_337

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_337
- 锚点（9 个，依次单击后 Enter）：
```text
(116.11352679, 40.09126964)
(116.11352897, 40.09125601)
(116.11353845, 40.09124533)
(116.11355467, 40.09123826)
(116.11357478, 40.09123610)
(116.11359450, 40.09123919)
(116.11361018, 40.09124700)
(116.11361940, 40.09125826)
(116.11362176, 40.09127212)
```

### lane_338

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_338
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11362405, 40.09110322)
(116.11362176, 40.09127212)
```

### lane_339

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_339
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11352961, 40.09110357)
(116.11353074, 40.09099393)
```

### lane_340

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_340
- 锚点（9 个，依次单击后 Enter）：
```text
(116.11362405, 40.09110322)
(116.11362117, 40.09111590)
(116.11361164, 40.09112589)
(116.11359594, 40.09113269)
(116.11357661, 40.09113515)
(116.11355732, 40.09113289)
(116.11354160, 40.09112618)
(116.11353212, 40.09111605)
(116.11352961, 40.09110357)
```

### lane_341

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_341
- 锚点（8 个，依次单击后 Enter）：
```text
(116.11362442, 40.09107597)
(116.11362038, 40.09110843)
(116.11360897, 40.09113529)
(116.11358990, 40.09115704)
(116.11356254, 40.09117435)
(116.11352672, 40.09118733)
(116.11348133, 40.09119641)
(116.11335953, 40.09120308)
```

### lane_342

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_342
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11358142, 40.08560124)
(116.11358479, 40.08530210)
```

### lane_343

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_343
- 锚点（2 个，依次单击后 Enter）：
```text
(116.11368683, 40.08560131)
(116.11368355, 40.08570319)
```

### lane_344

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_344
- 锚点（9 个，依次单击后 Enter）：
```text
(116.11358142, 40.08560124)
(116.11358388, 40.08558738)
(116.11359404, 40.08557647)
(116.11361143, 40.08556908)
(116.11363320, 40.08556649)
(116.11365544, 40.08556916)
(116.11367325, 40.08557661)
(116.11368397, 40.08558763)
(116.11368683, 40.08560131)
```

### lane_345

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_345
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10691563, 40.08993617)
(116.10691401, 40.08989421)
```

### lane_346

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_346
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10691233, 40.08983555)
(116.10691871, 40.08968335)
```

### lane_347

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_347
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10693968, 40.08801764)
(116.10694031, 40.08791025)
```

### lane_348

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_348
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10682780, 40.08816634)
(116.10693968, 40.08801764)
```

### lane_349

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_349
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10694031, 40.08791025)
(116.10694597, 40.08744549)
```

### lane_350

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_350
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10693738, 40.08815041)
(116.10693968, 40.08801764)
```

### lane_351

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_351
- 锚点（3 个，依次单击后 Enter）：
```text
(116.10710699, 40.08569383)
(116.10710149, 40.08590099)
(116.10709546, 40.08680663)
```

### lane_352

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_352
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10701757, 40.08561806)
(116.10701845, 40.08557115)
```

### lane_353

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_353
- 锚点（9 个，依次单击后 Enter）：
```text
(116.10701757, 40.08561806)
(116.10702057, 40.08560487)
(116.10702975, 40.08559424)
(116.10704429, 40.08558712)
(116.10706251, 40.08558428)
(116.10708163, 40.08558636)
(116.10709704, 40.08559301)
(116.10710649, 40.08560318)
(116.10710907, 40.08561591)
```

### lane_354

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_354
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09974614, 40.08626508)
(116.09975580, 40.08564345)
```

### lane_355

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_355
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09970048, 40.08620705)
(116.09970324, 40.08601454)
```

### lane_356

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_356
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09970324, 40.08601454)
(116.09970941, 40.08564279)
```

### lane_357

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_357
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09963619, 40.09042403)
(116.09963758, 40.09025401)
```

### lane_358

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_358
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09968716, 40.09019008)
(116.09974614, 40.08626508)
```

### lane_359

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_359
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09974614, 40.08626508)
(116.09970048, 40.08620705)
```

### lane_360

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_360
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09963758, 40.09025401)
(116.09968716, 40.09019008)
```

### lane_361

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_361
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09962839, 40.09078700)
(116.09963619, 40.09042403)
```

### lane_362

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_362
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10691233, 40.08983555)
(116.10681071, 40.08966597)
```

### lane_363

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_363
- 锚点（5 个，依次单击后 Enter）：
```text
(116.10673772, 40.09301968)
(116.10679598, 40.09301521)
(116.10683549, 40.09300019)
(116.10685841, 40.09297374)
(116.10686638, 40.09293417)
```

### lane_364

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_364
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09984164, 40.08625440)
(116.09977764, 40.09078801)
```

### lane_365

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_365
- 锚点（2 个，依次单击后 Enter）：
```text
(116.09984954, 40.08569479)
(116.09984164, 40.08625440)
```

### lane_366

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_366
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10849041, 40.08687919)
(116.10859803, 40.08688148)
```

### lane_367

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_367
- 锚点（7 个，依次单击后 Enter）：
```text
(116.10731960, 40.08686848)
(116.10736711, 40.08686004)
(116.10740855, 40.08684454)
(116.10750724, 40.08677746)
(116.10754710, 40.08675732)
(116.10759602, 40.08674449)
(116.10765403, 40.08674048)
```

### lane_368

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_368
- 锚点（8 个，依次单击后 Enter）：
```text
(116.10815830, 40.08673930)
(116.10823276, 40.08674342)
(116.10829030, 40.08675876)
(116.10833109, 40.08678331)
(116.10838518, 40.08683754)
(116.10841032, 40.08685669)
(116.10844601, 40.08687187)
(116.10849041, 40.08687919)
```

### lane_369

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=19.4444
- 所属 road：road_369
- 锚点（2 个，依次单击后 Enter）：
```text
(116.10828545, 40.08687929)
(116.10849041, 40.08687919)
```

## 多边形（92）

### crosswalk_1

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10292576, 40.09307278)
(116.10297965, 40.09307320)
(116.10298171, 40.09291593)
(116.10292783, 40.09291552)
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
(116.09977455, 40.09294433)
(116.09956616, 40.09294245)
(116.09956651, 40.09291549)
(116.09977218, 40.09291737)
```

### crosswalk_4

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09951359, 40.09313703)
(116.09951256, 40.09294878)
(116.09955865, 40.09294906)
(116.09955967, 40.09313765)
```

### crosswalk_5

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09977773, 40.09293622)
(116.09977447, 40.09313817)
(116.09981049, 40.09313913)
(116.09981065, 40.09293647)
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
(116.09960046, 40.09095876)
(116.09960135, 40.09092670)
(116.09980102, 40.09092994)
(116.09980014, 40.09096200)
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
(116.10684108, 40.09297963)
(116.10684152, 40.09294592)
(116.10708196, 40.09294727)
(116.10708292, 40.09298209)
```

### crosswalk_12

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11346309, 40.09104724)
(116.11346272, 40.09107589)
(116.11369896, 40.09107651)
(116.11369982, 40.09104650)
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
(116.10686300, 40.09131625)
(116.10686371, 40.09134832)
(116.10710460, 40.09135081)
(116.10710710, 40.09132116)
```

### crosswalk_16

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11342934, 40.09297046)
(116.11342940, 40.09299917)
(116.11366954, 40.09300184)
(116.11366979, 40.09296958)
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
(116.10694156, 40.08560931)
(116.10694145, 40.08564643)
(116.10713674, 40.08564849)
(116.10713740, 40.08561137)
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
(116.10708690, 40.09300147)
(116.10712421, 40.09300176)
(116.10712026, 40.09318954)
(116.10708196, 40.09318873)
```

### crosswalk_23

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10679013, 40.09298794)
(116.10682963, 40.09298824)
(116.10682866, 40.09319211)
(116.10678787, 40.09319008)
```

### crosswalk_24

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.11336496, 40.09110542)
(116.11340007, 40.09110539)
(116.11340064, 40.09126167)
(116.11336251, 40.09126215)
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
(116.10714650, 40.09106189)
(116.10718167, 40.09106216)
(116.10717864, 40.09123841)
(116.10714193, 40.09123877)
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
(116.10676661, 40.09105937)
(116.10680611, 40.09105888)
(116.10680470, 40.09120972)
(116.10676683, 40.09120908)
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
(116.11376676, 40.08559620)
(116.11380851, 40.08559475)
(116.11381152, 40.08535552)
(116.11376764, 40.08535571)
```

### crosswalk_38

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09984978, 40.08781245)
(116.09985015, 40.08777857)
(116.09968643, 40.08777753)
(116.09968607, 40.08781141)
```

### junction_39

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(116.09938526, 40.09330709)
(116.09940122, 40.09286420)
(116.09985473, 40.09287562)
(116.09981972, 40.09333099)
(116.09938087, 40.09330724)
```

### junction_40

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(116.10747286, 40.09318234)
(116.10748351, 40.09279883)
(116.10794529, 40.09280310)
(116.10794203, 40.09320158)
(116.10746865, 40.09318585)
```

### junction_41

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(116.11328009, 40.09335012)
(116.11330045, 40.09285489)
(116.11391713, 40.09285463)
(116.11386780, 40.09336962)
(116.11328815, 40.09334777)
```

### junction_42

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(116.11326367, 40.09140154)
(116.11327921, 40.09100445)
(116.11380898, 40.09100757)
(116.11380345, 40.09141714)
(116.11325875, 40.09140233)
```

### junction_43

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10669346, 40.09139964)
(116.10671070, 40.09091417)
(116.10734511, 40.09091891)
(116.10731490, 40.09141951)
```

### junction_44

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(116.09951598, 40.09120279)
(116.09953452, 40.09090534)
(116.09991452, 40.09090288)
(116.09991402, 40.09121170)
(116.09952023, 40.09119931)
```

### junction_45

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(116.09958824, 40.08555853)
(116.09957984, 40.08519154)
(116.09995710, 40.08517386)
(116.09995087, 40.08556341)
(116.09958394, 40.08556205)
```

### junction_46

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(116.10679708, 40.08569206)
(116.10680791, 40.08523864)
(116.10731257, 40.08525109)
(116.10728283, 40.08570085)
(116.10679198, 40.08569836)
```

### junction_47

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(116.11339585, 40.08570808)
(116.11342047, 40.08527697)
(116.11395031, 40.08526872)
(116.11391210, 40.08573740)
(116.11339027, 40.08571985)
```

### junction_48

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10771918, 40.08677258)
(116.10772020, 40.08665262)
(116.10807159, 40.08665121)
(116.10807216, 40.08677199)
```

### parkingSpace_49

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10793240, 40.08696086)
(116.10793292, 40.08693206)
(116.10786253, 40.08693130)
(116.10786201, 40.08696013)
```

### parkingSpace_50

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10786203, 40.08696010)
(116.10786255, 40.08693130)
(116.10779216, 40.08693054)
(116.10779164, 40.08695937)
```

### parkingSpace_51

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10779167, 40.08695934)
(116.10779219, 40.08693054)
(116.10772179, 40.08692978)
(116.10772127, 40.08695861)
```

### parkingSpace_52

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10800277, 40.08696162)
(116.10800329, 40.08693282)
(116.10793290, 40.08693206)
(116.10793238, 40.08696089)
```

### parkingSpace_53

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10807314, 40.08696238)
(116.10807366, 40.08693358)
(116.10800327, 40.08693282)
(116.10800274, 40.08696165)
```

### parkingSpace_54

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10814351, 40.08696314)
(116.10814403, 40.08693434)
(116.10807363, 40.08693358)
(116.10807311, 40.08696241)
```

### parkingSpace_55

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10772130, 40.08695859)
(116.10772182, 40.08692978)
(116.10765143, 40.08692902)
(116.10765090, 40.08695785)
```

### parkingSpace_56

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10769466, 40.09000159)
(116.10766141, 40.09001497)
(116.10762873, 40.08996705)
(116.10766198, 40.08995368)
```

### parkingSpace_57

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10773628, 40.08999922)
(116.10770303, 40.09001259)
(116.10767035, 40.08996468)
(116.10770360, 40.08995130)
```

### parkingSpace_58

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10777944, 40.08999890)
(116.10774618, 40.09001227)
(116.10771350, 40.08996435)
(116.10774676, 40.08995098)
```

### parkingSpace_59

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10782314, 40.08999944)
(116.10778989, 40.09001282)
(116.10775721, 40.08996490)
(116.10779046, 40.08995152)
```

### parkingSpace_60

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10793999, 40.09000146)
(116.10790674, 40.09001484)
(116.10787406, 40.08996692)
(116.10790731, 40.08995355)
```

### parkingSpace_61

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10798416, 40.09000201)
(116.10795090, 40.09001538)
(116.10791823, 40.08996746)
(116.10795148, 40.08995409)
```

### parkingSpace_62

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10802620, 40.09000128)
(116.10799295, 40.09001466)
(116.10796027, 40.08996674)
(116.10799352, 40.08995336)
```

### parkingSpace_63

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10806975, 40.09000222)
(116.10803650, 40.09001560)
(116.10800382, 40.08996768)
(116.10803707, 40.08995430)
```

### parkingSpace_64

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10766158, 40.08984853)
(116.10769420, 40.08986280)
(116.10765935, 40.08990981)
(116.10762673, 40.08989554)
```

### parkingSpace_65

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10770417, 40.08984971)
(116.10773679, 40.08986398)
(116.10770194, 40.08991099)
(116.10766933, 40.08989672)
```

### parkingSpace_66

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10774671, 40.08985133)
(116.10777933, 40.08986559)
(116.10774448, 40.08991260)
(116.10771187, 40.08989834)
```

### parkingSpace_67

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10779148, 40.08985038)
(116.10782410, 40.08986465)
(116.10778925, 40.08991165)
(116.10775664, 40.08989739)
```

### parkingSpace_68

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10790139, 40.08984847)
(116.10793401, 40.08986273)
(116.10789917, 40.08990974)
(116.10786655, 40.08989548)
```

### parkingSpace_69

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10794399, 40.08984888)
(116.10797661, 40.08986314)
(116.10794176, 40.08991015)
(116.10790915, 40.08989589)
```

### parkingSpace_70

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10798655, 40.08985002)
(116.10801917, 40.08986429)
(116.10798433, 40.08991130)
(116.10795171, 40.08989703)
```

### parkingSpace_71

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10802860, 40.08984992)
(116.10806122, 40.08986419)
(116.10802638, 40.08991120)
(116.10799376, 40.08989693)
```

### parkingSpace_72

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10816429, 40.09014987)
(116.10816481, 40.09012107)
(116.10809441, 40.09012031)
(116.10809389, 40.09014913)
```

### parkingSpace_73

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10809392, 40.09014911)
(116.10809444, 40.09012031)
(116.10802404, 40.09011955)
(116.10802352, 40.09014838)
```

### parkingSpace_74

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10802355, 40.09014835)
(116.10802407, 40.09011955)
(116.10795367, 40.09011879)
(116.10795315, 40.09014762)
```

### parkingSpace_75

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10795318, 40.09014759)
(116.10795370, 40.09011879)
(116.10788330, 40.09011803)
(116.10788278, 40.09014686)
```

### parkingSpace_76

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10788213, 40.09014733)
(116.10788265, 40.09011853)
(116.10781226, 40.09011777)
(116.10781173, 40.09014660)
```

### parkingSpace_77

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10781241, 40.09014709)
(116.10781293, 40.09011829)
(116.10774253, 40.09011753)
(116.10774201, 40.09014635)
```

### parkingSpace_78

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10774204, 40.09014633)
(116.10774256, 40.09011753)
(116.10767216, 40.09011677)
(116.10767164, 40.09014559)
```

### parkingSpace_79

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10767298, 40.09014610)
(116.10767350, 40.09011729)
(116.10760310, 40.09011653)
(116.10760258, 40.09014536)
```

### parkingSpace_80

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09987173, 40.08572092)
(116.09990927, 40.08572086)
(116.09990942, 40.08577495)
(116.09987189, 40.08577501)
```

### parkingSpace_81

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09987175, 40.08577463)
(116.09990928, 40.08577493)
(116.09990854, 40.08582903)
(116.09987101, 40.08582872)
```

### parkingSpace_82

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09987100, 40.08582868)
(116.09990854, 40.08582899)
(116.09990779, 40.08588308)
(116.09987026, 40.08588277)
```

### parkingSpace_83

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09987026, 40.08588273)
(116.09990779, 40.08588304)
(116.09990705, 40.08593713)
(116.09986952, 40.08593682)
```

### parkingSpace_84

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09986952, 40.08593678)
(116.09990705, 40.08593709)
(116.09990631, 40.08599118)
(116.09986878, 40.08599087)
```

### parkingSpace_85

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.09986877, 40.08599083)
(116.09990631, 40.08599114)
(116.09990556, 40.08604523)
(116.09986803, 40.08604492)
```

### parkingSpace_86

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10772425, 40.08671561)
(116.10776175, 40.08671562)
(116.10776174, 40.08666152)
(116.10772421, 40.08666152)
```

### parkingSpace_87

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10776177, 40.08671525)
(116.10779928, 40.08671526)
(116.10779927, 40.08666116)
(116.10776174, 40.08666115)
```

### parkingSpace_88

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10780017, 40.08671492)
(116.10783768, 40.08671493)
(116.10783767, 40.08666084)
(116.10780014, 40.08666083)
```

### parkingSpace_89

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10783808, 40.08671503)
(116.10787559, 40.08671504)
(116.10787558, 40.08666095)
(116.10783805, 40.08666094)
```

### parkingSpace_90

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10787646, 40.08671514)
(116.10791397, 40.08671515)
(116.10791396, 40.08666105)
(116.10787643, 40.08666104)
```

### parkingSpace_91

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10791454, 40.08671455)
(116.10795204, 40.08671456)
(116.10795204, 40.08666047)
(116.10791450, 40.08666046)
```

### parkingSpace_92

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(116.10802217, 40.08671508)
(116.10805968, 40.08671514)
(116.10805985, 40.08666113)
(116.10802231, 40.08666106)
```

## 线状实体（28）

### signal_1

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09970098, 40.09092772)
(116.09979891, 40.09093006)
```

### signal_2

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09985698, 40.09105525)
(116.09985733, 40.09113031)
```

### signal_3

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09959678, 40.09116115)
(116.09969576, 40.09116277)
```

### signal_4

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10676505, 40.09113683)
(116.10676702, 40.09105995)
```

### signal_5

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10717988, 40.09113882)
(116.10718011, 40.09121452)
```

### signal_6

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10701750, 40.09096181)
(116.10706532, 40.09096129)
```

### signal_7

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10686397, 40.09134891)
(116.10696555, 40.09134992)
```

### signal_8

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10698325, 40.09294611)
(116.10708028, 40.09294715)
```

### signal_9

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10678958, 40.09300014)
(116.10678861, 40.09307696)
```

### signal_10

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10712202, 40.09311233)
(116.10712055, 40.09318843)
```

### signal_11

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.11333385, 40.09305049)
(116.11333240, 40.09312775)
```

### signal_12

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.11357478, 40.09296876)
(116.11367136, 40.09296990)
```

### signal_13

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.11345209, 40.09135657)
(116.11355101, 40.09135757)
```

### signal_14

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.11360267, 40.09104600)
(116.11369770, 40.09104671)
```

### signal_15

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.11336344, 40.09118342)
(116.11336355, 40.09110511)
```

### signal_16

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.11346612, 40.08535237)
(116.11346392, 40.08545683)
```

### signal_17

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.11350020, 40.08567239)
(116.11360617, 40.08567119)
```

### signal_18

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10718822, 40.08545170)
(116.10718376, 40.08557336)
```

### signal_19

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10690546, 40.08530186)
(116.10690330, 40.08542590)
```

### signal_20

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10694271, 40.08564828)
(116.10704501, 40.08564899)
```

### signal_21

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09966245, 40.08554478)
(116.09979047, 40.08554622)
```

### signal_22

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09992370, 40.08539535)
(116.09992274, 40.08553062)
```

### signal_23

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09965590, 40.09291288)
(116.09978344, 40.09291356)
```

### signal_24

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09981088, 40.09314533)
(116.09981396, 40.09304730)
```

### signal_25

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09974409, 40.08777779)
(116.09985599, 40.08777863)
```

### signal_26

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.09975171, 40.08781175)
(116.09968743, 40.08781088)
```

### speedBump_27

- 工具：`element-speedBump` → `draw-tool-speedBump-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10954778, 40.09310669)
(116.10954618, 40.09299869)
```

### speedBump_28

- 工具：`element-speedBump` → `draw-tool-speedBump-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(116.10873803, 40.09311138)
(116.10874886, 40.09298276)
```

## Road 分组（369）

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
- road_42：section_1: [lane_42]
- road_43：section_1: [lane_43]
- road_44：section_1: [lane_44]
- road_45：section_1: [lane_45]
- road_46：section_1: [lane_46]
- road_47：section_1: [lane_47]
- road_48：section_1: [lane_48]
- road_49：section_1: [lane_49]
- road_50：section_1: [lane_50]
- road_51：section_1: [lane_51]
- road_52：section_1: [lane_52]
- road_53：section_1: [lane_53]
- road_54：section_1: [lane_54]
- road_55：section_1: [lane_55]
- road_56：section_1: [lane_56]
- road_57：section_1: [lane_57]
- road_58：section_1: [lane_58]
- road_59：section_1: [lane_59]
- road_60：section_1: [lane_60]
- road_61：section_1: [lane_61]
- road_62：section_1: [lane_62]
- road_63：section_1: [lane_63]
- road_64：section_1: [lane_64]
- road_65：section_1: [lane_65]
- road_66：section_1: [lane_66]
- road_67：section_1: [lane_67]
- road_68：section_1: [lane_68]
- road_69：section_1: [lane_69]
- road_70：section_1: [lane_70]
- road_71：section_1: [lane_71]
- road_72：section_1: [lane_72]
- road_73：section_1: [lane_73]
- road_74：section_1: [lane_74]
- road_75：section_1: [lane_75]
- road_76：section_1: [lane_76]
- road_77：section_1: [lane_77]
- road_78：section_1: [lane_78]
- road_79：section_1: [lane_79]
- road_80：section_1: [lane_80]
- road_81：section_1: [lane_81]
- road_82：section_1: [lane_82]
- road_83：section_1: [lane_83]
- road_84：section_1: [lane_84]
- road_85：section_1: [lane_85]
- road_86：section_1: [lane_86]
- road_87：section_1: [lane_87]
- road_88：section_1: [lane_88]
- road_89：section_1: [lane_89]
- road_90：section_1: [lane_90]
- road_91：section_1: [lane_91]
- road_92：section_1: [lane_92]
- road_93：section_1: [lane_93]
- road_94：section_1: [lane_94]
- road_95：section_1: [lane_95]
- road_96：section_1: [lane_96]
- road_97：section_1: [lane_97]
- road_98：section_1: [lane_98]
- road_99：section_1: [lane_99]
- road_100：section_1: [lane_100]
- road_101：section_1: [lane_101]
- road_102：section_1: [lane_102]
- road_103：section_1: [lane_103]
- road_104：section_1: [lane_104]
- road_105：section_1: [lane_105]
- road_106：section_1: [lane_106]
- road_107：section_1: [lane_107]
- road_108：section_1: [lane_108]
- road_109：section_1: [lane_109]
- road_110：section_1: [lane_110]
- road_111：section_1: [lane_111]
- road_112：section_1: [lane_112]
- road_113：section_1: [lane_113]
- road_114：section_1: [lane_114]
- road_115：section_1: [lane_115]
- road_116：section_1: [lane_116]
- road_117：section_1: [lane_117]
- road_118：section_1: [lane_118]
- road_119：section_1: [lane_119]
- road_120：section_1: [lane_120]
- road_121：section_1: [lane_121]
- road_122：section_1: [lane_122]
- road_123：section_1: [lane_123]
- road_124：section_1: [lane_124]
- road_125：section_1: [lane_125]
- road_126：section_1: [lane_126]
- road_127：section_1: [lane_127]
- road_128：section_1: [lane_128]
- road_129：section_1: [lane_129]
- road_130：section_1: [lane_130]
- road_131：section_1: [lane_131]
- road_132：section_1: [lane_132]
- road_133：section_1: [lane_133]
- road_134：section_1: [lane_134]
- road_135：section_1: [lane_135]
- road_136：section_1: [lane_136]
- road_137：section_1: [lane_137]
- road_138：section_1: [lane_138]
- road_139：section_1: [lane_139]
- road_140：section_1: [lane_140]
- road_141：section_1: [lane_141]
- road_142：section_1: [lane_142]
- road_143：section_1: [lane_143]
- road_144：section_1: [lane_144]
- road_145：section_1: [lane_145]
- road_146：section_1: [lane_146]
- road_147：section_1: [lane_147]
- road_148：section_1: [lane_148]
- road_149：section_1: [lane_149]
- road_150：section_1: [lane_150]
- road_151：section_1: [lane_151]
- road_152：section_1: [lane_152]
- road_153：section_1: [lane_153]
- road_154：section_1: [lane_154]
- road_155：section_1: [lane_155]
- road_156：section_1: [lane_156]
- road_157：section_1: [lane_157]
- road_158：section_1: [lane_158]
- road_159：section_1: [lane_159]
- road_160：section_1: [lane_160]
- road_161：section_1: [lane_161]
- road_162：section_1: [lane_162]
- road_163：section_1: [lane_163]
- road_164：section_1: [lane_164]
- road_165：section_1: [lane_165]
- road_166：section_1: [lane_166]
- road_167：section_1: [lane_167]
- road_168：section_1: [lane_168]
- road_169：section_1: [lane_169]
- road_170：section_1: [lane_170]
- road_171：section_1: [lane_171]
- road_172：section_1: [lane_172]
- road_173：section_1: [lane_173]
- road_174：section_1: [lane_174]
- road_175：section_1: [lane_175]
- road_176：section_1: [lane_176]
- road_177：section_1: [lane_177]
- road_178：section_1: [lane_178]
- road_179：section_1: [lane_179]
- road_180：section_1: [lane_180]
- road_181：section_1: [lane_181]
- road_182：section_1: [lane_182]
- road_183：section_1: [lane_183]
- road_184：section_1: [lane_184]
- road_185：section_1: [lane_185]
- road_186：section_1: [lane_186]
- road_187：section_1: [lane_187]
- road_188：section_1: [lane_188]
- road_189：section_1: [lane_189]
- road_190：section_1: [lane_190]
- road_191：section_1: [lane_191]
- road_192：section_1: [lane_192]
- road_193：section_1: [lane_193]
- road_194：section_1: [lane_194]
- road_195：section_1: [lane_195]
- road_196：section_1: [lane_196]
- road_197：section_1: [lane_197]
- road_198：section_1: [lane_198]
- road_199：section_1: [lane_199]
- road_200：section_1: [lane_200]
- road_201：section_1: [lane_201]
- road_202：section_1: [lane_202]
- road_203：section_1: [lane_203]
- road_204：section_1: [lane_204]
- road_205：section_1: [lane_205]
- road_206：section_1: [lane_206]
- road_207：section_1: [lane_207]
- road_208：section_1: [lane_208]
- road_209：section_1: [lane_209]
- road_210：section_1: [lane_210]
- road_211：section_1: [lane_211]
- road_212：section_1: [lane_212]
- road_213：section_1: [lane_213]
- road_214：section_1: [lane_214]
- road_215：section_1: [lane_215]
- road_216：section_1: [lane_216]
- road_217：section_1: [lane_217]
- road_218：section_1: [lane_218]
- road_219：section_1: [lane_219]
- road_220：section_1: [lane_220]
- road_221：section_1: [lane_221]
- road_222：section_1: [lane_222]
- road_223：section_1: [lane_223]
- road_224：section_1: [lane_224]
- road_225：section_1: [lane_225]
- road_226：section_1: [lane_226]
- road_227：section_1: [lane_227]
- road_228：section_1: [lane_228]
- road_229：section_1: [lane_229]
- road_230：section_1: [lane_230]
- road_231：section_1: [lane_231]
- road_232：section_1: [lane_232]
- road_233：section_1: [lane_233]
- road_234：section_1: [lane_234]
- road_235：section_1: [lane_235]
- road_236：section_1: [lane_236]
- road_237：section_1: [lane_237]
- road_238：section_1: [lane_238]
- road_239：section_1: [lane_239]
- road_240：section_1: [lane_240]
- road_241：section_1: [lane_241]
- road_242：section_1: [lane_242]
- road_243：section_1: [lane_243]
- road_244：section_1: [lane_244]
- road_245：section_1: [lane_245]
- road_246：section_1: [lane_246]
- road_247：section_1: [lane_247]
- road_248：section_1: [lane_248]
- road_249：section_1: [lane_249]
- road_250：section_1: [lane_250]
- road_251：section_1: [lane_251]
- road_252：section_1: [lane_252]
- road_253：section_1: [lane_253]
- road_254：section_1: [lane_254]
- road_255：section_1: [lane_255]
- road_256：section_1: [lane_256]
- road_257：section_1: [lane_257]
- road_258：section_1: [lane_258]
- road_259：section_1: [lane_259]
- road_260：section_1: [lane_260]
- road_261：section_1: [lane_261]
- road_262：section_1: [lane_262]
- road_263：section_1: [lane_263]
- road_264：section_1: [lane_264]
- road_265：section_1: [lane_265]
- road_266：section_1: [lane_266]
- road_267：section_1: [lane_267]
- road_268：section_1: [lane_268]
- road_269：section_1: [lane_269]
- road_270：section_1: [lane_270]
- road_271：section_1: [lane_271]
- road_272：section_1: [lane_272]
- road_273：section_1: [lane_273]
- road_274：section_1: [lane_274]
- road_275：section_1: [lane_275]
- road_276：section_1: [lane_276]
- road_277：section_1: [lane_277]
- road_278：section_1: [lane_278]
- road_279：section_1: [lane_279]
- road_280：section_1: [lane_280]
- road_281：section_1: [lane_281]
- road_282：section_1: [lane_282]
- road_283：section_1: [lane_283]
- road_284：section_1: [lane_284]
- road_285：section_1: [lane_285]
- road_286：section_1: [lane_286]
- road_287：section_1: [lane_287]
- road_288：section_1: [lane_288]
- road_289：section_1: [lane_289]
- road_290：section_1: [lane_290]
- road_291：section_1: [lane_291]
- road_292：section_1: [lane_292]
- road_293：section_1: [lane_293]
- road_294：section_1: [lane_294]
- road_295：section_1: [lane_295]
- road_296：section_1: [lane_296]
- road_297：section_1: [lane_297]
- road_298：section_1: [lane_298]
- road_299：section_1: [lane_299]
- road_300：section_1: [lane_300]
- road_301：section_1: [lane_301]
- road_302：section_1: [lane_302]
- road_303：section_1: [lane_303]
- road_304：section_1: [lane_304]
- road_305：section_1: [lane_305]
- road_306：section_1: [lane_306]
- road_307：section_1: [lane_307]
- road_308：section_1: [lane_308]
- road_309：section_1: [lane_309]
- road_310：section_1: [lane_310]
- road_311：section_1: [lane_311]
- road_312：section_1: [lane_312]
- road_313：section_1: [lane_313]
- road_314：section_1: [lane_314]
- road_315：section_1: [lane_315]
- road_316：section_1: [lane_316]
- road_317：section_1: [lane_317]
- road_318：section_1: [lane_318]
- road_319：section_1: [lane_319]
- road_320：section_1: [lane_320]
- road_321：section_1: [lane_321]
- road_322：section_1: [lane_322]
- road_323：section_1: [lane_323]
- road_324：section_1: [lane_324]
- road_325：section_1: [lane_325]
- road_326：section_1: [lane_326]
- road_327：section_1: [lane_327]
- road_328：section_1: [lane_328]
- road_329：section_1: [lane_329]
- road_330：section_1: [lane_330]
- road_331：section_1: [lane_331]
- road_332：section_1: [lane_332]
- road_333：section_1: [lane_333]
- road_334：section_1: [lane_334]
- road_335：section_1: [lane_335]
- road_336：section_1: [lane_336]
- road_337：section_1: [lane_337]
- road_338：section_1: [lane_338]
- road_339：section_1: [lane_339]
- road_340：section_1: [lane_340]
- road_341：section_1: [lane_341]
- road_342：section_1: [lane_342]
- road_343：section_1: [lane_343]
- road_344：section_1: [lane_344]
- road_345：section_1: [lane_345]
- road_346：section_1: [lane_346]
- road_347：section_1: [lane_347]
- road_348：section_1: [lane_348]
- road_349：section_1: [lane_349]
- road_350：section_1: [lane_350]
- road_351：section_1: [lane_351]
- road_352：section_1: [lane_352]
- road_353：section_1: [lane_353]
- road_354：section_1: [lane_354]
- road_355：section_1: [lane_355]
- road_356：section_1: [lane_356]
- road_357：section_1: [lane_357]
- road_358：section_1: [lane_358]
- road_359：section_1: [lane_359]
- road_360：section_1: [lane_360]
- road_361：section_1: [lane_361]
- road_362：section_1: [lane_362]
- road_363：section_1: [lane_363]
- road_364：section_1: [lane_364]
- road_365：section_1: [lane_365]
- road_366：section_1: [lane_366]
- road_367：section_1: [lane_367]
- road_368：section_1: [lane_368]
- road_369：section_1: [lane_369]
