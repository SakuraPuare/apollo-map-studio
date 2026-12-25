# 地图 `borregas_ave` 逐实体重绘步骤（完整版）

- 源文件：`assets/map_data/borregas_ave/base_map.bin`
- 投影：`+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`（UTM 10N）
- 实体：lane 60 / road 37 / polygon 8 / line 17
- 抽稀：lane 点 270 → 195（容差 0.25 m）
- 配方：`tests/e2e/fixtures/draw-recipes/maps/borregas_ave.json`

## 通用操作

1. 打开空白工作区（Drawing 模式，Entities: 0）。
2. 关闭吸附/网格（避免点位被吸附改写）。
3. 将视野对准 bounds：西南 (-122.01764409, 37.41335235)，东北 (-122.01487025, 37.41739681)；大地图按实体逐个放大（见每条步骤）。
4. Lane：`element-lane` → 选宽度/方向/数量 → `draw-tool-lane-drawBezier` → 依次单击锚点 → `Enter`。
5. Polygon：`element-<type>` → `draw-tool-<type>-drawPolygon` → 依次单击顶点 → `Enter`。
6. Line：`element-<type>` → `draw-tool-<type>-drawPolyline` → 依次单击端点 → `Enter`。
7. 导出：`File → Export base_map txt` → Custom PROJ 粘贴上方投影 → Use this projection。
8. 回读：`File → Import Apollo Map` 导入导出 txt，核对状态栏 lane/road 计数。

## 车道（60）

### lane_1

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=20.117
- 所属 road：road_1
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01554671, 37.41689087)
(-122.01607550, 37.41700675)
```

### lane_2

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=20.117
- 所属 road：road_1
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01555706, 37.41686080)
(-122.01608586, 37.41697668)
```

### lane_3

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=20.117
- 所属 road：road_1
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01556772, 37.41682986)
(-122.01609580, 37.41694781)
```

### lane_4

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=20.117
- 所属 road：road_1
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.01556771, 37.41682989)
(-122.01580471, 37.41685254)
(-122.01610589, 37.41691854)
```

### lane_5

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=20.117
- 所属 road：road_1
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01608366, 37.41680337)
(-122.01561634, 37.41671029)
```

### lane_6

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=20.117
- 所属 road：road_1
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01613151, 37.41684344)
(-122.01560640, 37.41673533)
```

### lane_7

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=20.117
- 所属 road：road_1
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01612103, 37.41687172)
(-122.01559540, 37.41676137)
```

### lane_8

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=20.117
- 所属 road：road_2
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01638936, 37.41708099)
(-122.01673951, 37.41715777)
```

### lane_9

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=20.117
- 所属 road：road_2
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01635399, 37.41704217)
(-122.01675097, 37.41712511)
```

### lane_10

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=20.117
- 所属 road：road_2
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01636470, 37.41701124)
(-122.01676039, 37.41709659)
```

### lane_11

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=20.117
- 所属 road：road_2
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01679423, 37.41696869)
(-122.01642489, 37.41687705)
```

### lane_12

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=20.117
- 所属 road：road_2
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01678869, 37.41699764)
(-122.01641218, 37.41690444)
```

### lane_13

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=20.117
- 所属 road：road_2
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01677502, 37.41702591)
(-122.01639934, 37.41693157)
```

### lane_14

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=20.117
- 所属 road：road_2
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.01676675, 37.41705437)
(-122.01658985, 37.41701459)
(-122.01638176, 37.41696175)
```

### lane_15

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=6.706
- 所属 road：road_3
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01609399, 37.41713729)
(-122.01601195, 37.41736094)
```

### lane_16

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=6.706
- 所属 road：road_3
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01613391, 37.41714646)
(-122.01605599, 37.41737148)
```

### lane_17

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=6.706
- 所属 road：road_3
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01612475, 37.41738749)
(-122.01620113, 37.41716804)
```

### lane_18

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=6.706
- 所属 road：road_3
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01616785, 37.41739681)
(-122.01624281, 37.41717981)
```

### lane_19

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=15.646
- 所属 road：road_4
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01643241, 37.41640498)
(-122.01708336, 37.41451222)
```

### lane_20

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=15.646
- 所属 road：road_4
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01704416, 37.41450296)
(-122.01638878, 37.41639433)
```

### lane_21

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=15.646
- 所属 road：road_5
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01739676, 37.41350289)
(-122.01731567, 37.41372169)
```

### lane_22

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=15.646
- 所属 road：road_5
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01736285, 37.41373281)
(-122.01743993, 37.41351550)
```

### lane_23

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.176
- 所属 road：road_6
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01745346, 37.41399247)
(-122.01762830, 37.41402274)
```

### lane_24

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.176
- 所属 road：road_6
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01764409, 37.41396520)
(-122.01740454, 37.41390340)
```

### lane_25

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.176
- 所属 road：road_7
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01706799, 37.41383117)
(-122.01489211, 37.41335235)
```

### lane_26

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.176
- 所属 road：road_7
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01487025, 37.41340770)
(-122.01711258, 37.41390472)
```

### lane_27

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=15.646
- 所属 road：road_8
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.01708336, 37.41451222)
(-122.01720634, 37.41429716)
(-122.01728829, 37.41407027)
```

### lane_28

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=15.646
- 所属 road：road_8
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01718744, 37.41409654)
(-122.01704416, 37.41450296)
```

### lane_29

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=15.646
- 所属 road：road_8
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01708336, 37.41451222)
(-122.01722587, 37.41410559)
```

### lane_30

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=15.646
- 所属 road：road_9
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.01638878, 37.41639433)
(-122.01634869, 37.41650661)
(-122.01628006, 37.41667187)
(-122.01622888, 37.41673774)
```

### lane_31

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=15.646
- 所属 road：road_9
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.01637414, 37.41669273)
(-122.01642779, 37.41652510)
(-122.01643122, 37.41649167)
(-122.01642470, 37.41643534)
(-122.01643241, 37.41640498)
```

### lane_32

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=15.646
- 所属 road：road_9
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.01638878, 37.41639433)
(-122.01636769, 37.41654189)
(-122.01630027, 37.41675124)
```

### lane_33

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=15.646
- 所属 road：road_10
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.01610589, 37.41691854)
(-122.01617471, 37.41693176)
(-122.01624959, 37.41690531)
(-122.01629454, 37.41686441)
(-122.01634038, 37.41678626)
(-122.01637414, 37.41669273)
```

### lane_34

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=20.117
- 所属 road：road_11
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01609580, 37.41694781)
(-122.01636470, 37.41701124)
```

### lane_35

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=20.117
- 所属 road：road_12
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01608586, 37.41697668)
(-122.01635399, 37.41704217)
```

### lane_36

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=20.117
- 所属 road：road_13
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01607550, 37.41700675)
(-122.01638936, 37.41708099)
```

### lane_37

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=20.117
- 所属 road：road_14
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.01638176, 37.41696175)
(-122.01630734, 37.41694861)
(-122.01625391, 37.41696716)
(-122.01620863, 37.41700753)
(-122.01617021, 37.41706559)
(-122.01613391, 37.41714646)
```

### lane_38

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=20.117
- 所属 road：road_15
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01642489, 37.41687705)
(-122.01608366, 37.41680337)
```

### lane_39

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=20.117
- 所属 road：road_16
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01641218, 37.41690444)
(-122.01613151, 37.41684344)
```

### lane_40

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=20.117
- 所属 road：road_17
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01639934, 37.41693157)
(-122.01612103, 37.41687172)
```

### lane_41

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=15.646
- 所属 road：road_18
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.01620113, 37.41716804)
(-122.01628368, 37.41694937)
(-122.01637414, 37.41669273)
```

### lane_42

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=20.117
- 所属 road：road_19
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.01624281, 37.41717981)
(-122.01626291, 37.41713692)
(-122.01629301, 37.41710657)
(-122.01633465, 37.41708864)
(-122.01638936, 37.41708099)
```

### lane_43

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=20.117
- 所属 road：road_20
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.01620113, 37.41716804)
(-122.01623775, 37.41706347)
(-122.01622659, 37.41697238)
(-122.01620382, 37.41691586)
(-122.01616417, 37.41688630)
(-122.01612103, 37.41687172)
```

### lane_44

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=15.646
- 所属 road：road_21
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.01630027, 37.41675124)
(-122.01627110, 37.41683510)
(-122.01627327, 37.41691277)
(-122.01628914, 37.41695313)
(-122.01631749, 37.41698791)
(-122.01636470, 37.41701124)
```

### lane_45

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=15.646
- 所属 road：road_22
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.01622888, 37.41673774)
(-122.01619520, 37.41677191)
(-122.01617136, 37.41678878)
(-122.01613042, 37.41680151)
(-122.01608366, 37.41680337)
```

### lane_46

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=15.646
- 所属 road：road_23
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01630027, 37.41675124)
(-122.01613391, 37.41714646)
```

### lane_47

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=20.117
- 所属 road：road_24
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.01607550, 37.41700675)
(-122.01609245, 37.41702735)
(-122.01610495, 37.41705371)
(-122.01610818, 37.41707955)
(-122.01610401, 37.41710908)
(-122.01609399, 37.41713729)
```

### lane_48

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=15.646
- 所属 road：road_25
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.01642489, 37.41687705)
(-122.01639668, 37.41685980)
(-122.01638022, 37.41683156)
(-122.01637065, 37.41679600)
(-122.01636836, 37.41675802)
(-122.01637414, 37.41669273)
```

### lane_49

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=15.646
- 所属 road：road_26
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.01728829, 37.41407027)
(-122.01730691, 37.41403986)
(-122.01733220, 37.41401684)
(-122.01736152, 37.41400201)
(-122.01740780, 37.41398895)
(-122.01745346, 37.41399247)
```

### lane_50

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=15.646
- 所属 road：road_27
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.01711258, 37.41390472)
(-122.01714224, 37.41393130)
(-122.01716310, 37.41396368)
(-122.01718113, 37.41400898)
(-122.01719297, 37.41405389)
(-122.01718744, 37.41409654)
```

### lane_51

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=15.646
- 所属 road：road_28
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.01731567, 37.41372169)
(-122.01727120, 37.41377835)
(-122.01723357, 37.41380382)
(-122.01719027, 37.41382557)
(-122.01712892, 37.41384090)
(-122.01706799, 37.41383117)
```

### lane_52

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=15.646
- 所属 road：road_29
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.01740454, 37.41390340)
(-122.01737842, 37.41388454)
(-122.01735828, 37.41382851)
(-122.01735259, 37.41378964)
(-122.01736285, 37.41373281)
```

### lane_53

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.176
- 所属 road：road_30
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.01711258, 37.41390472)
(-122.01730844, 37.41395787)
(-122.01745346, 37.41399247)
```

### lane_54

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.176
- 所属 road：road_31
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01740454, 37.41390340)
(-122.01706799, 37.41383117)
```

### lane_55

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=15.646
- 所属 road：road_32
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01722587, 37.41410559)
(-122.01736285, 37.41373281)
```

### lane_56

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=15.646
- 所属 road：road_33
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.01731567, 37.41372169)
(-122.01718744, 37.41409654)
```

### lane_57

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=15.646
- 所属 road：road_34
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.01740454, 37.41390340)
(-122.01735172, 37.41390833)
(-122.01730895, 37.41392578)
(-122.01727023, 37.41395775)
(-122.01722369, 37.41401780)
(-122.01718744, 37.41409654)
```

### lane_58

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=15.646
- 所属 road：road_35
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.01711258, 37.41390472)
(-122.01717449, 37.41390644)
(-122.01724287, 37.41389386)
(-122.01729755, 37.41386049)
(-122.01733659, 37.41380437)
(-122.01736285, 37.41373281)
```

### lane_59

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=11.176
- 所属 road：road_36
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.01722587, 37.41410559)
(-122.01726388, 37.41399059)
(-122.01725020, 37.41393961)
(-122.01721549, 37.41389277)
(-122.01716360, 37.41385786)
(-122.01706799, 37.41383117)
```

### lane_60

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=11.176
- 所属 road：road_37
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.01731567, 37.41372169)
(-122.01729178, 37.41379435)
(-122.01728672, 37.41387155)
(-122.01729477, 37.41390052)
(-122.01730629, 37.41392202)
(-122.01732672, 37.41394319)
(-122.01735774, 37.41396073)
(-122.01740447, 37.41397990)
(-122.01745346, 37.41399247)
```

## 多边形（8）

### crosswalk_1

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.01607294, 37.41712934)
(-122.01607084, 37.41710193)
(-122.01627965, 37.41716851)
(-122.01626541, 37.41718650)
```

### crosswalk_2

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.01627965, 37.41716851)
(-122.01632305, 37.41713465)
(-122.01637559, 37.41699141)
(-122.01634402, 37.41698167)
```

### crosswalk_3

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.01641459, 37.41680794)
(-122.01645309, 37.41682780)
(-122.01637559, 37.41699141)
(-122.01634402, 37.41698167)
```

### crosswalk_4

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.01641459, 37.41680794)
(-122.01641405, 37.41677483)
(-122.01620352, 37.41672997)
(-122.01616690, 37.41675415)
```

### crosswalk_5

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.01616690, 37.41675415)
(-122.01612971, 37.41676199)
(-122.01611489, 37.41689135)
(-122.01615427, 37.41688669)
```

### crosswalk_6

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.01615427, 37.41688669)
(-122.01611489, 37.41689135)
(-122.01604721, 37.41706815)
(-122.01607084, 37.41710193)
```

### junction_7

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（14 个，依次单击后 Enter）：
```text
(-122.01639767, 37.41699374)
(-122.01647275, 37.41682358)
(-122.01642738, 37.41676379)
(-122.01632570, 37.41674073)
(-122.01620789, 37.41672033)
(-122.01614755, 37.41674843)
(-122.01605303, 37.41676427)
(-122.01608840, 37.41691354)
(-122.01603280, 37.41705870)
(-122.01605485, 37.41710176)
(-122.01606168, 37.41713296)
(-122.01626091, 37.41719412)
(-122.01630272, 37.41717425)
(-122.01640049, 37.41711643)
```

### junction_8

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（13 个，依次单击后 Enter）：
```text
(-122.01746400, 37.41384453)
(-122.01741695, 37.41376098)
(-122.01737286, 37.41372070)
(-122.01727266, 37.41370028)
(-122.01719534, 37.41377520)
(-122.01706429, 37.41380043)
(-122.01705559, 37.41385472)
(-122.01706577, 37.41394107)
(-122.01711987, 37.41398984)
(-122.01714366, 37.41408809)
(-122.01721112, 37.41411521)
(-122.01729130, 37.41411880)
(-122.01746512, 37.41402693)
```

## 线状实体（17）

### stopSign_1

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.01739311, 37.41393683)
(-122.01743151, 37.41382497)
```

### stopSign_2

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.01711529, 37.41387498)
(-122.01708897, 37.41395590)
```

### signal_3

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.01610660, 37.41690369)
(-122.01604868, 37.41706949)
```

### signal_4

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.01632840, 37.41675666)
(-122.01620529, 37.41673011)
```

### signal_5

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.01617373, 37.41715905)
(-122.01626475, 37.41718628)
```

### signal_6

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.01637998, 37.41698041)
(-122.01645333, 37.41682677)
```

### signal_7

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.01637998, 37.41698041)
(-122.01645333, 37.41682677)
```

### signal_8

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.01617373, 37.41715905)
(-122.01626475, 37.41718628)
```

### signal_9

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.01617373, 37.41715905)
(-122.01626475, 37.41718628)
```

### signal_10

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.01637998, 37.41698041)
(-122.01645333, 37.41682677)
```

### signal_11

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.01637998, 37.41698041)
(-122.01645333, 37.41682677)
```

### signal_12

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.01610660, 37.41690369)
(-122.01604868, 37.41706949)
```

### signal_13

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.01632840, 37.41675666)
(-122.01620529, 37.41673011)
```

### signal_14

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.01632840, 37.41675666)
(-122.01620529, 37.41673011)
```

### signal_15

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.01617373, 37.41715905)
(-122.01626475, 37.41718628)
```

### signal_16

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.01610660, 37.41690369)
(-122.01604868, 37.41706949)
```

### signal_17

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.01610660, 37.41690369)
(-122.01604868, 37.41706949)
```

## Road 分组（37）

在 LayerTree 中按顺序点击 `+ Road` 创建 `road_1…`，多 section 用 Inspector 的 Add section，然后把对应 lane 行拖进 section：

- road_1：section_1: [lane_1, lane_2, lane_3, lane_4, lane_7, lane_6, lane_5]
- road_2：section_1: [lane_8, lane_9, lane_10, lane_14, lane_13, lane_12, lane_11]
- road_3：section_1: [lane_15, lane_16, lane_17, lane_18]
- road_4：section_1: [lane_19, lane_20]
- road_5：section_1: [lane_21, lane_22]
- road_6：section_1: [lane_23, lane_24]
- road_7：section_1: [lane_25, lane_26]
- road_8：section_1: [lane_27, lane_29, lane_28]
- road_9：section_1: [lane_30, lane_32, lane_31]
- road_10（junctionId=J_0）：section_1: [lane_33]
- road_11（junctionId=J_0）：section_1: [lane_34]
- road_12（junctionId=J_0）：section_1: [lane_35]
- road_13（junctionId=J_0）：section_1: [lane_36]
- road_14（junctionId=J_0）：section_1: [lane_37]
- road_15（junctionId=J_0）：section_1: [lane_38]
- road_16（junctionId=J_0）：section_1: [lane_39]
- road_17（junctionId=J_0）：section_1: [lane_40]
- road_18（junctionId=J_0）：section_1: [lane_41]
- road_19（junctionId=J_0）：section_1: [lane_42]
- road_20（junctionId=J_0）：section_1: [lane_43]
- road_21（junctionId=J_0）：section_1: [lane_44]
- road_22（junctionId=J_0）：section_1: [lane_45]
- road_23（junctionId=J_0）：section_1: [lane_46]
- road_24（junctionId=J_0）：section_1: [lane_47]
- road_25（junctionId=J_0）：section_1: [lane_48]
- road_26（junctionId=J_1）：section_1: [lane_49]
- road_27（junctionId=J_1）：section_1: [lane_50]
- road_28（junctionId=J_1）：section_1: [lane_51]
- road_29（junctionId=J_1）：section_1: [lane_52]
- road_30（junctionId=J_1）：section_1: [lane_53]
- road_31（junctionId=J_1）：section_1: [lane_54]
- road_32（junctionId=J_1）：section_1: [lane_55]
- road_33（junctionId=J_1）：section_1: [lane_56]
- road_34（junctionId=J_1）：section_1: [lane_57]
- road_35（junctionId=J_1）：section_1: [lane_58]
- road_36（junctionId=J_1）：section_1: [lane_59]
- road_37（junctionId=J_1）：section_1: [lane_60]
