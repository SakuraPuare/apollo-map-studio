# 地图 `san_mateo` 逐实体重绘步骤（完整版）

- 源文件：`assets/map_data/san_mateo/base_map.bin`
- 投影：`+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`（UTM 10N）
- 实体：lane 1305 / road 943 / polygon 257 / line 160
- 抽稀：lane 点 124313 → 4021（容差 0.25 m）
- 配方：`tests/e2e/fixtures/draw-recipes/maps/san_mateo.json`

## 通用操作

1. 打开空白工作区（Drawing 模式，Entities: 0）。
2. 关闭吸附/网格（避免点位被吸附改写）。
3. 将视野对准 bounds：西南 (-122.33102740, 37.55703470)，东北 (-122.32122870, 37.56763966)；大地图按实体逐个放大（见每条步骤）。
4. Lane：`element-lane` → 选宽度/方向/数量 → `draw-tool-lane-drawBezier` → 依次单击锚点 → `Enter`。
5. Polygon：`element-<type>` → `draw-tool-<type>-drawPolygon` → 依次单击顶点 → `Enter`。
6. Line：`element-<type>` → `draw-tool-<type>-drawPolyline` → 依次单击端点 → `Enter`。
7. 导出：`File → Export base_map txt` → Custom PROJ 粘贴上方投影 → Use this projection。
8. 回读：`File → Import Apollo Map` 导入导出 txt，核对状态栏 lane/road 计数。

## 车道（1305）

### lane_1

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_3
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32880390, 37.55938317)
(-122.32877430, 37.55926099)
```

### lane_2

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_4
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32701630, 37.55987034)
(-122.32697160, 37.55989567)
```

### lane_3

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_5
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32868910, 37.55914513)
(-122.32870710, 37.55922270)
```

### lane_4

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_6
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32880240, 37.55925605)
(-122.32878940, 37.55919607)
```

### lane_5

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_13
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32822380, 37.56527414)
(-122.32818490, 37.56530063)
```

### lane_6

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_15
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32823490, 37.56535193)
(-122.32827470, 37.56532618)
```

### lane_7

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_16
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32819890, 37.56514246)
(-122.32826540, 37.56521868)
```

### lane_8

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_17
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32846660, 37.56510619)
(-122.32832270, 37.56520712)
```

### lane_9

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_17
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32849000, 37.56512905)
(-122.32834560, 37.56522965)
```

### lane_10

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_18
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32393750, 37.56584015)
(-122.32397470, 37.56582412)
(-122.32401500, 37.56582074)
(-122.32405400, 37.56582940)
(-122.32408860, 37.56585065)
```

### lane_11

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_19
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32834560, 37.56522965)
(-122.32824940, 37.56529842)
```

### lane_12

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_20
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32827470, 37.56532618)
(-122.32837160, 37.56525910)
```

### lane_13

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_21
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32223830, 37.56416429)
(-122.32243400, 37.56433277)
```

### lane_14

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_22
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32871690, 37.55901298)
(-122.32868340, 37.55881868)
```

### lane_15

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_24
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32768400, 37.56423785)
(-122.32755470, 37.56431551)
```

### lane_16

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_25
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32761920, 37.56436366)
(-122.32773830, 37.56429004)
```

### lane_17

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_25
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32758790, 37.56434375)
(-122.32771300, 37.56426861)
```

### lane_18

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_26
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32843320, 37.56383545)
(-122.32836510, 37.56379591)
```

### lane_19

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_28
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32291260, 37.56441553)
(-122.32279890, 37.56449341)
```

### lane_20

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_29
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32902060, 37.56314975)
(-122.32897300, 37.56311585)
```

### lane_21

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_32
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32704030, 37.56619296)
(-122.32722000, 37.56606858)
```

### lane_22

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_35
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32865430, 37.56539751)
(-122.32841820, 37.56537156)
(-122.32834910, 37.56535510)
```

### lane_23

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_37
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32515710, 37.56736027)
(-122.32529160, 37.56748714)
```

### lane_24

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_38
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33077610, 37.56057665)
(-122.33058870, 37.56076385)
```

### lane_25

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_40
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32520990, 37.56757702)
(-122.32526400, 37.56754063)
```

### lane_26

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_42
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32479380, 37.56646813)
(-122.32462810, 37.56667162)
```

### lane_27

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_43
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32491440, 37.56639180)
(-122.32479380, 37.56646813)
```

### lane_28

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_44
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32173470, 37.56370621)
(-122.32179740, 37.56375926)
```

### lane_29

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_45
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32399280, 37.56564944)
(-122.32373050, 37.56540914)
```

### lane_30

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_46
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32455690, 37.56531698)
(-122.32406970, 37.56565607)
```

### lane_31

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_49
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32438520, 37.56178119)
(-122.32466730, 37.56157381)
```

### lane_32

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_51
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32762400, 37.56409353)
(-122.32767780, 37.56416291)
```

### lane_33

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_55
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32212590, 37.56412278)
(-122.32215080, 37.56410628)
(-122.32216270, 37.56408380)
(-122.32216150, 37.56405942)
(-122.32214520, 37.56403432)
```

### lane_34

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_56
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32396640, 37.56198739)
(-122.32389880, 37.56203086)
```

### lane_35

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_57
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32433770, 37.56173521)
(-122.32408050, 37.56191381)
(-122.32396640, 37.56198739)
```

### lane_36

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_58
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32352380, 37.56239614)
(-122.32355710, 37.56237215)
```

### lane_37

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_58
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32348330, 37.56236006)
(-122.32351760, 37.56233620)
```

### lane_38

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_61
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32345040, 37.56072702)
(-122.32347090, 37.56074111)
(-122.32349750, 37.56075070)
(-122.32353060, 37.56075453)
(-122.32356380, 37.56075157)
(-122.32362500, 37.56073062)
(-122.32370130, 37.56068179)
```

### lane_39

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_62
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32585050, 37.56676305)
(-122.32583450, 37.56676705)
(-122.32581660, 37.56676429)
(-122.32580000, 37.56675558)
(-122.32578230, 37.56673990)
```

### lane_40

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_65
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32918580, 37.56289534)
(-122.32922300, 37.56286108)
```

### lane_41

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_65
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32916100, 37.56287481)
(-122.32919830, 37.56284035)
```

### lane_42

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_67
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32562740, 37.55713396)
(-122.32566370, 37.55713081)
(-122.32570610, 37.55713351)
```

### lane_43

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_68
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32644870, 37.56666424)
(-122.32639980, 37.56663208)
(-122.32634220, 37.56661500)
(-122.32627880, 37.56661278)
(-122.32621340, 37.56662659)
```

### lane_44

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_70
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32191750, 37.56341826)
(-122.32174200, 37.56353898)
```

### lane_45

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_71
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32512960, 37.56128858)
(-122.32516300, 37.56126570)
(-122.32522700, 37.56120893)
(-122.32545420, 37.56104943)
```

### lane_46

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_72
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32538440, 37.56098882)
(-122.32504380, 37.56122482)
```

### lane_47

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_73
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32501260, 37.56124657)
(-122.32485460, 37.56134297)
```

### lane_48

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_75
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32618200, 37.56650365)
(-122.32620140, 37.56652809)
(-122.32620830, 37.56655323)
(-122.32620090, 37.56657818)
(-122.32617960, 37.56659562)
```

### lane_49

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_76
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32487050, 37.56142932)
(-122.32489510, 37.56141917)
(-122.32492450, 37.56141776)
(-122.32495250, 37.56142505)
(-122.32498000, 37.56144209)
```

### lane_50

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_78
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32442500, 37.56159728)
(-122.32445170, 37.56161448)
(-122.32446390, 37.56161568)
(-122.32447380, 37.56161192)
(-122.32448210, 37.56160322)
(-122.32448450, 37.56159248)
(-122.32446780, 37.56156764)
```

### lane_51

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_72
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32536450, 37.56097044)
(-122.32502200, 37.56120751)
```

### lane_52

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_79
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32446780, 37.56156764)
(-122.32444990, 37.56154973)
```

### lane_53

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_80
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32825130, 37.56554228)
(-122.32805380, 37.56532866)
```

### lane_54

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_83
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32504050, 37.56126464)
(-122.32498750, 37.56130860)
(-122.32497000, 37.56133100)
(-122.32495800, 37.56135553)
(-122.32495310, 37.56138156)
(-122.32495580, 37.56140451)
(-122.32496390, 37.56142319)
(-122.32498000, 37.56144209)
```

### lane_55

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_85
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32713240, 37.55972528)
(-122.32717670, 37.55978754)
(-122.32720020, 37.55980945)
(-122.32721800, 37.55981833)
(-122.32723650, 37.55982234)
(-122.32725360, 37.55982165)
(-122.32726980, 37.55981629)
```

### lane_56

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_86
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32700090, 37.55980230)
(-122.32701970, 37.55982185)
(-122.32702890, 37.55983901)
(-122.32702850, 37.55985615)
(-122.32701630, 37.55987034)
```

### lane_57

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_88
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32800000, 37.56536840)
(-122.32801510, 37.56539331)
(-122.32801840, 37.56541645)
(-122.32801170, 37.56543909)
(-122.32799480, 37.56545828)
```

### lane_58

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_90
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32440900, 37.56158509)
(-122.32444390, 37.56161501)
(-122.32447170, 37.56162700)
(-122.32450310, 37.56162524)
(-122.32453340, 37.56160845)
(-122.32454960, 37.56158521)
(-122.32454990, 37.56155730)
(-122.32453580, 37.56153468)
(-122.32450200, 37.56150385)
```

### lane_59

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_92
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32396210, 37.56126629)
(-122.32418540, 37.56146989)
```

### lane_60

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_95
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32728860, 37.56438583)
(-122.32743560, 37.56458065)
```

### lane_61

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_96
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32803740, 37.55927207)
(-122.32769920, 37.55951768)
(-122.32763300, 37.55955706)
(-122.32758630, 37.55957810)
```

### lane_62

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_98
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32199170, 37.56389284)
(-122.32195480, 37.56386017)
```

### lane_63

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_99
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32768070, 37.56498215)
(-122.32768680, 37.56499827)
(-122.32768180, 37.56501749)
(-122.32766740, 37.56503350)
(-122.32764460, 37.56504684)
```

### lane_64

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_100
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32770940, 37.56496777)
(-122.32773210, 37.56499719)
```

### lane_65

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_101
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32677910, 37.56626892)
(-122.32676640, 37.56627756)
```

### lane_66

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_71
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32510210, 37.56126620)
(-122.32517730, 37.56120945)
(-122.32543290, 37.56103096)
```

### lane_67

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_102
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32780700, 37.56496316)
(-122.32778550, 37.56493538)
```

### lane_68

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_102
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32776570, 37.56498193)
(-122.32774240, 37.56495162)
```

### lane_69

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_103
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32875390, 37.55942401)
(-122.32877020, 37.55948780)
```

### lane_70

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_103
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32878320, 37.55942361)
(-122.32879790, 37.55948418)
```

### lane_71

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_104
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32947450, 37.56255992)
(-122.32953830, 37.56246123)
```

### lane_72

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_105
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32770280, 37.56501061)
(-122.32775150, 37.56507227)
```

### lane_73

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_106
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32730770, 37.56605287)
(-122.32727680, 37.56602962)
(-122.32724180, 37.56601690)
(-122.32720530, 37.56601651)
(-122.32717620, 37.56602801)
```

### lane_74

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_107
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32781280, 37.56504062)
(-122.32776570, 37.56498193)
```

### lane_75

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_108
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32778550, 37.56493538)
(-122.32769660, 37.56481544)
```

### lane_76

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_108
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32774240, 37.56495162)
(-122.32765440, 37.56483190)
```

### lane_77

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_109
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32760140, 37.55959788)
(-122.32757880, 37.55961276)
(-122.32756330, 37.55962850)
(-122.32754270, 37.55966843)
(-122.32753920, 37.55971654)
(-122.32755420, 37.55977037)
```

### lane_78

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_111
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32743560, 37.56458065)
(-122.32754300, 37.56473952)
```

### lane_79

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_113
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32850500, 37.55894557)
(-122.32843700, 37.55899659)
```

### lane_80

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_114
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32762040, 37.56470771)
(-122.32751150, 37.56454734)
```

### lane_81

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_116
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32885410, 37.56309653)
(-122.32880310, 37.56314972)
```

### lane_82

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_1
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32885500, 37.55947720)
(-122.32884230, 37.55942370)
```

### lane_83

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_119
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32705740, 37.55981760)
(-122.32699760, 37.55985221)
```

### lane_84

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_119
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32707130, 37.55983895)
(-122.32701630, 37.55987034)
```

### lane_85

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_182
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32550790, 37.56087109)
(-122.32543900, 37.56091880)
```

### lane_86

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_182
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32552770, 37.56088960)
(-122.32545890, 37.56093725)
```

### lane_87

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_182
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32555190, 37.56090975)
(-122.32548370, 37.56095802)
```

### lane_88

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_943
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32251460, 37.56422892)
(-122.32288690, 37.56397536)
```

### lane_89

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_943
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32247350, 37.56418994)
(-122.32284550, 37.56393600)
```

### lane_90

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_942
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32498170, 37.56139264)
(-122.32506930, 37.56133182)
```

### lane_91

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_942
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32495150, 37.56137170)
(-122.32504160, 37.56130998)
```

### lane_92

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_941
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32960590, 37.56244009)
(-122.32958880, 37.56243029)
(-122.32957780, 37.56241599)
(-122.32957400, 37.56240081)
(-122.32957740, 37.56238152)
```

### lane_93

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_940
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32495660, 37.56708942)
(-122.32497440, 37.56711869)
```

### lane_94

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_940
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32499510, 37.56707547)
(-122.32501220, 37.56710326)
```

### lane_95

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_937
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32494530, 37.56141925)
(-122.32498170, 37.56139264)
```

### lane_96

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_936
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32469530, 37.56159343)
(-122.32490100, 37.56144979)
```

### lane_97

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_936
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32466730, 37.56157381)
(-122.32487050, 37.56142932)
```

### lane_98

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_935
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32551200, 37.56708922)
(-122.32563490, 37.56702525)
```

### lane_99

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_934
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32535210, 37.56092593)
(-122.32537960, 37.56094776)
(-122.32539040, 37.56096131)
(-122.32539260, 37.56097718)
(-122.32538440, 37.56098882)
```

### lane_100

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_933
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32185900, 37.55923586)
(-122.32183490, 37.55921819)
(-122.32180460, 37.55920451)
(-122.32177130, 37.55919644)
(-122.32173660, 37.55919401)
(-122.32169990, 37.55919726)
(-122.32166660, 37.55920534)
(-122.32163180, 37.55921937)
(-122.32159930, 37.55923858)
```

### lane_101

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_932
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32535210, 37.56092593)
(-122.32538670, 37.56095268)
(-122.32541910, 37.56096624)
(-122.32545350, 37.56096864)
(-122.32548370, 37.56095802)
```

### lane_102

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_931
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32545420, 37.56104943)
(-122.32552770, 37.56099808)
```

### lane_103

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_931
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32543290, 37.56103096)
(-122.32550730, 37.56097951)
```

### lane_104

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_930
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32559550, 37.56095034)
(-122.32566360, 37.56090347)
```

### lane_105

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_929
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32566360, 37.56090347)
(-122.32598250, 37.56068372)
```

### lane_106

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_929
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32561640, 37.56086709)
(-122.32593790, 37.56064393)
```

### lane_107

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_673
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32593790, 37.56064393)
(-122.32561640, 37.56086709)
```

### lane_108

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_927
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32591830, 37.56053532)
(-122.32593520, 37.56055574)
(-122.32594000, 37.56057701)
(-122.32593340, 37.56060091)
(-122.32591320, 37.56062263)
```

### lane_109

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_926
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32891980, 37.55986843)
(-122.32890000, 37.55978430)
```

### lane_110

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_464
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32599810, 37.56056379)
(-122.32591320, 37.56062263)
```

### lane_111

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_464
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32602280, 37.56058519)
(-122.32593790, 37.56064393)
```

### lane_112

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_926
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32894920, 37.55986456)
(-122.32892940, 37.55977950)
```

### lane_113

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_924
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32884990, 37.56302893)
(-122.32886380, 37.56304403)
(-122.32886880, 37.56306083)
(-122.32886610, 37.56307797)
(-122.32885410, 37.56309653)
```

### lane_114

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_923
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32313880, 37.56487642)
(-122.32312540, 37.56485658)
(-122.32289540, 37.56464234)
```

### lane_115

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_922
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32686090, 37.55989059)
(-122.32687620, 37.55990871)
(-122.32688140, 37.55992722)
(-122.32687700, 37.55994719)
(-122.32686210, 37.55996392)
```

### lane_116

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_920
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32751200, 37.56475498)
(-122.32751790, 37.56477168)
(-122.32751210, 37.56479283)
(-122.32749460, 37.56481134)
(-122.32746900, 37.56482593)
```

### lane_117

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_919
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32806470, 37.55911516)
(-122.32810930, 37.55915033)
(-122.32813700, 37.55916317)
(-122.32818420, 37.55917483)
(-122.32822440, 37.55917403)
(-122.32825410, 37.55916689)
(-122.32830000, 37.55914373)
```

### lane_118

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_918
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32504050, 37.56126464)
(-122.32507030, 37.56124425)
```

### lane_119

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_916
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32989550, 37.56135901)
(-122.32991340, 37.56137363)
(-122.32992190, 37.56139600)
(-122.32991910, 37.56141935)
(-122.32990460, 37.56144804)
```

### lane_120

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_911
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32368160, 37.56076497)
(-122.32355640, 37.56065168)
```

### lane_121

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_911
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32361580, 37.56081160)
(-122.32348990, 37.56069714)
```

### lane_122

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_452
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32694930, 37.55990933)
(-122.32686210, 37.55996392)
```

### lane_123

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_910
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32775150, 37.56507227)
(-122.32790230, 37.56525785)
(-122.32800000, 37.56536840)
```

### lane_124

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_910
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32778040, 37.56505761)
(-122.32793250, 37.56524333)
(-122.32802500, 37.56534974)
```

### lane_125

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_909
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32713240, 37.55972528)
(-122.32716540, 37.55976322)
(-122.32718740, 37.55978007)
(-122.32721620, 37.55978821)
(-122.32724210, 37.55978299)
```

### lane_126

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_908
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32338450, 37.56077397)
(-122.32350860, 37.56088975)
```

### lane_127

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_908
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32342160, 37.56074698)
(-122.32354590, 37.56086430)
```

### lane_128

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_908
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32345040, 37.56072702)
(-122.32357540, 37.56084402)
```

### lane_129

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_906
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32720030, 37.55974208)
(-122.32711090, 37.55978979)
```

### lane_130

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_906
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32721940, 37.55976107)
(-122.32712770, 37.55980972)
```

### lane_131

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_904
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32801800, 37.56548206)
(-122.32805430, 37.56544684)
(-122.32807380, 37.56540573)
(-122.32807300, 37.56536342)
(-122.32805380, 37.56532866)
```

### lane_132

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_902
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32826540, 37.56521868)
(-122.32827000, 37.56523197)
(-122.32826480, 37.56524509)
(-122.32822380, 37.56527414)
```

### lane_133

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_901
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32350530, 37.56530876)
(-122.32357580, 37.56537580)
```

### lane_134

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_900
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32736570, 37.55976498)
(-122.32739760, 37.55974848)
```

### lane_135

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_900
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32733590, 37.55973357)
(-122.32736800, 37.55971731)
```

### lane_136

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_897
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32732680, 37.55967472)
(-122.32729720, 37.55969041)
```

### lane_137

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_897
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32734650, 37.55969402)
(-122.32731480, 37.55971042)
```

### lane_138

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_896
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32712770, 37.55980972)
(-122.32707130, 37.55983895)
```

### lane_139

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_13
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32824940, 37.56529842)
(-122.32821000, 37.56532672)
```

### lane_140

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_894
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32631640, 37.56649234)
(-122.32627000, 37.56645183)
```

### lane_141

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_893
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32690710, 37.56001122)
(-122.32699430, 37.55995676)
```

### lane_142

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_63
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32574430, 37.56676399)
(-122.32578490, 37.56680263)
(-122.32581890, 37.56682231)
(-122.32585760, 37.56683008)
(-122.32589230, 37.56682318)
```

### lane_143

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_893
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32688620, 37.55998549)
(-122.32697320, 37.55993080)
```

### lane_144

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_891
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32501220, 37.56710326)
(-122.32505570, 37.56716281)
(-122.32507850, 37.56718280)
(-122.32510560, 37.56719888)
(-122.32513510, 37.56720878)
(-122.32516300, 37.56721187)
(-122.32519090, 37.56720864)
(-122.32521670, 37.56719873)
```

### lane_145

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_890
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32808720, 37.56392765)
(-122.32805550, 37.56395688)
```

### lane_146

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_888
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32573040, 37.56679525)
(-122.32569530, 37.56681432)
```

### lane_147

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_888
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32575080, 37.56681859)
(-122.32571590, 37.56683722)
```

### lane_148

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_887
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32880880, 37.55983339)
(-122.32885510, 37.55982655)
(-122.32888070, 37.55981752)
(-122.32889750, 37.55980177)
(-122.32890000, 37.55978430)
```

### lane_149

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_885
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32575850, 37.56689132)
(-122.32579360, 37.56687355)
```

### lane_150

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_882
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32541000, 37.56696940)
(-122.32536320, 37.56699428)
```

### lane_151

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_882
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32544040, 37.56700735)
(-122.32539380, 37.56703180)
```

### lane_152

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_881
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32412870, 37.56588716)
(-122.32435400, 37.56609400)
(-122.32441430, 37.56615699)
(-122.32464470, 37.56651331)
```

### lane_153

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_921
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32247670, 37.56431284)
(-122.32226230, 37.56414127)
```

### lane_154

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_879
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32546710, 37.56711529)
(-122.32551200, 37.56708922)
```

### lane_155

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_878
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32674930, 37.56635852)
(-122.32681440, 37.56631623)
```

### lane_156

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_877
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32521690, 37.56710636)
(-122.32517210, 37.56712232)
(-122.32512870, 37.56712349)
(-122.32508710, 37.56710938)
(-122.32506170, 37.56708491)
```

### lane_157

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_390
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32520280, 37.56707915)
(-122.32516970, 37.56709470)
```

### lane_158

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_390
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32521690, 37.56710636)
(-122.32518290, 37.56712215)
```

### lane_159

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_390
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32522980, 37.56713244)
(-122.32519590, 37.56715063)
```

### lane_160

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_875
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32523500, 37.56724803)
(-122.32528150, 37.56722148)
```

### lane_161

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_874
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32539380, 37.56703180)
(-122.32525570, 37.56708520)
```

### lane_162

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_873
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32833290, 37.56373429)
(-122.32860330, 37.56344397)
```

### lane_163

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_411
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32497380, 37.56721861)
(-122.32467470, 37.56741047)
```

### lane_164

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_871
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32804160, 37.56550411)
(-122.32823490, 37.56535193)
```

### lane_165

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_872
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32348630, 37.56228041)
(-122.32351030, 37.56229231)
(-122.32353990, 37.56229706)
(-122.32356970, 37.56229284)
(-122.32359390, 37.56228111)
```

### lane_166

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_870
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32494830, 37.56122710)
(-122.32497810, 37.56124606)
(-122.32501030, 37.56125575)
(-122.32504290, 37.56125520)
(-122.32507030, 37.56124425)
```

### lane_167

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_869
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32808870, 37.56530161)
(-122.32785420, 37.56502171)
```

### lane_168

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_868
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32481040, 37.56137361)
(-122.32460280, 37.56151587)
```

### lane_169

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_867
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32669870, 37.56004650)
(-122.32659760, 37.56011649)
```

### lane_170

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_866
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32855890, 37.56341854)
(-122.32829280, 37.56371014)
```

### lane_171

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_865
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32654880, 37.55879539)
(-122.32643000, 37.55869422)
```

### lane_172

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_864
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32657170, 37.55881524)
(-122.32654880, 37.55879539)
```

### lane_173

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_457
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32712300, 37.55989487)
(-122.32718380, 37.55986395)
```

### lane_174

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_867
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32674340, 37.56008446)
(-122.32664230, 37.56015450)
```

### lane_175

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_457
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32709100, 37.55986279)
(-122.32714960, 37.55983219)
```

### lane_176

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_860
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32685060, 37.56635421)
(-122.32680870, 37.56632422)
(-122.32677450, 37.56631070)
(-122.32673660, 37.56630836)
(-122.32670370, 37.56632038)
```

### lane_177

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_859
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32464470, 37.56651331)
(-122.32466520, 37.56655686)
(-122.32466990, 37.56660002)
(-122.32465850, 37.56663769)
(-122.32462810, 37.56667162)
```

### lane_178

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_858
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32682860, 37.56619111)
(-122.32683700, 37.56620828)
(-122.32683170, 37.56622785)
(-122.32681540, 37.56624520)
(-122.32677910, 37.56626892)
```

### lane_179

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_938
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32805550, 37.56395688)
(-122.32803440, 37.56397659)
```

### lane_180

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_855
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32484510, 37.56127726)
(-122.32486450, 37.56129001)
(-122.32488540, 37.56129817)
(-122.32493700, 37.56130350)
(-122.32498920, 37.56129231)
(-122.32504050, 37.56126464)
```

### lane_181

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_854
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32164640, 37.55928038)
(-122.32173440, 37.55921698)
(-122.32175920, 37.55919244)
(-122.32177840, 37.55916494)
(-122.32178900, 37.55913638)
(-122.32179020, 37.55910827)
(-122.32178200, 37.55908264)
(-122.32176450, 37.55906021)
```

### lane_182

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_850
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32430890, 37.56693841)
(-122.32464720, 37.56670450)
```

### lane_183

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_546
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32836510, 37.56379591)
(-122.32832340, 37.56377231)
(-122.32828900, 37.56376157)
(-122.32825590, 37.56376329)
(-122.32823280, 37.56377653)
```

### lane_184

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_844
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32326070, 37.56490015)
(-122.32307400, 37.56504932)
```

### lane_185

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_939
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.33006670, 37.56136703)
(-122.33004680, 37.56135978)
(-122.33002500, 37.56135781)
(-122.33000150, 37.56136116)
(-122.32997990, 37.56136923)
(-122.32994350, 37.56139606)
(-122.32990460, 37.56144804)
```

### lane_186

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_842
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32807620, 37.56384081)
(-122.32809520, 37.56385925)
(-122.32810430, 37.56388325)
(-122.32810220, 37.56390435)
(-122.32808720, 37.56392765)
```

### lane_187

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_503
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32836510, 37.56379591)
(-122.32834130, 37.56377971)
(-122.32832930, 37.56376470)
(-122.32832610, 37.56374847)
(-122.32833290, 37.56373429)
```

### lane_188

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_841
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32864790, 37.56324705)
(-122.32868940, 37.56326603)
(-122.32872130, 37.56327292)
(-122.32875200, 37.56326950)
(-122.32877360, 37.56325620)
```

### lane_189

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_836
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32907360, 37.56303324)
(-122.32903320, 37.56301347)
(-122.32899020, 37.56300726)
(-122.32894920, 37.56301426)
(-122.32891430, 37.56303505)
```

### lane_190

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_832
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32879980, 37.56041395)
(-122.32862420, 37.56053384)
```

### lane_191

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_828
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32194400, 37.56385007)
(-122.32185430, 37.56376586)
```

### lane_192

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_3
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32883220, 37.55937979)
(-122.32880240, 37.55925605)
```

### lane_193

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_827
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32753400, 37.56432873)
(-122.32749470, 37.56435716)
(-122.32746580, 37.56438449)
(-122.32744100, 37.56441622)
(-122.32742440, 37.56444766)
(-122.32741470, 37.56448087)
(-122.32741300, 37.56451655)
(-122.32742080, 37.56455170)
(-122.32743560, 37.56458065)
```

### lane_194

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_826
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32941280, 37.56246621)
(-122.32945070, 37.56248201)
(-122.32948750, 37.56248646)
(-122.32951790, 37.56247898)
(-122.32953830, 37.56246123)
```

### lane_195

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_825
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32701780, 37.55994193)
(-122.32704300, 37.55992208)
(-122.32706610, 37.55988173)
(-122.32709100, 37.55986279)
```

### lane_196

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_823
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32944950, 37.56239755)
(-122.32948750, 37.56241245)
(-122.32952620, 37.56241450)
(-122.32955970, 37.56240240)
(-122.32957740, 37.56238152)
```

### lane_197

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_822
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32831840, 37.55916235)
(-122.32841910, 37.55908877)
```

### lane_198

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_5
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32871650, 37.55914180)
(-122.32873320, 37.55921266)
```

### lane_199

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_821
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32974390, 37.56197834)
(-122.32972400, 37.56197066)
(-122.32971040, 37.56195503)
(-122.32970610, 37.56193765)
(-122.32970970, 37.56191555)
```

### lane_200

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_820
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.33006670, 37.56136703)
(-122.33004400, 37.56134547)
(-122.33004170, 37.56133270)
(-122.33004740, 37.56132026)
```

### lane_201

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_817
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32880920, 37.55965502)
(-122.32882300, 37.55971367)
```

### lane_202

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_816
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32829280, 37.56371014)
(-122.32823280, 37.56377653)
```

### lane_203

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_334
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32880880, 37.55983339)
(-122.32883520, 37.55983266)
(-122.32886010, 37.55983975)
(-122.32887940, 37.55985410)
(-122.32888900, 37.55987229)
```

### lane_204

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_813
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32924560, 37.56018483)
(-122.32921130, 37.56020828)
(-122.32918330, 37.56023446)
(-122.32916360, 37.56026328)
(-122.32915460, 37.56029046)
(-122.32915420, 37.56031545)
(-122.32916460, 37.56034390)
(-122.32918550, 37.56036647)
(-122.32921150, 37.56037990)
```

### lane_205

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_856
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32261250, 37.56298761)
(-122.32264170, 37.56297559)
(-122.32267450, 37.56297415)
(-122.32270730, 37.56298327)
(-122.32273410, 37.56300116)
```

### lane_206

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_811
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32925420, 37.56035262)
(-122.32915240, 37.56032036)
(-122.32910600, 37.56031184)
(-122.32906080, 37.56030827)
(-122.32901740, 37.56030993)
(-122.32897690, 37.56031681)
(-122.32894050, 37.56032857)
(-122.32890800, 37.56034530)
```

### lane_207

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_810
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32899380, 37.56044537)
(-122.32906800, 37.56040120)
(-122.32911670, 37.56038081)
(-122.32916680, 37.56037298)
(-122.32921150, 37.56037990)
```

### lane_208

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_809
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32714490, 37.56591741)
(-122.32718020, 37.56594953)
```

### lane_209

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_806
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32526400, 37.56754063)
(-122.32528550, 37.56752774)
(-122.32530690, 37.56752119)
(-122.32532460, 37.56752194)
(-122.32533970, 37.56752958)
```

### lane_210

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_803
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32834910, 37.56535510)
(-122.32831230, 37.56535694)
(-122.32824940, 37.56537703)
(-122.32820560, 37.56538699)
(-122.32818590, 37.56538757)
(-122.32816170, 37.56537478)
(-122.32808870, 37.56530161)
```

### lane_211

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_802
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32642330, 37.56668410)
(-122.32671580, 37.56694856)
```

### lane_212

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_801
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32834910, 37.56535510)
(-122.32832180, 37.56535691)
(-122.32829230, 37.56536396)
(-122.32821050, 37.56538873)
(-122.32817870, 37.56539053)
(-122.32813190, 37.56538070)
(-122.32810870, 37.56537104)
(-122.32805380, 37.56532866)
```

### lane_213

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_799
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32799460, 37.56407274)
(-122.32806980, 37.56400541)
```

### lane_214

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_800
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32916400, 37.56281055)
(-122.32912260, 37.56284584)
```

### lane_215

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_798
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32834910, 37.56535510)
(-122.32832610, 37.56535651)
(-122.32826630, 37.56536935)
(-122.32819250, 37.56539413)
(-122.32806700, 37.56542624)
(-122.32799480, 37.56545828)
```

### lane_216

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_797
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32742620, 37.56431334)
(-122.32730290, 37.56414277)
```

### lane_217

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_797
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32738810, 37.56433366)
(-122.32726670, 37.56416215)
```

### lane_218

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_794
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32800000, 37.56536840)
(-122.32818200, 37.56556368)
```

### lane_219

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_794
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32802500, 37.56534974)
(-122.32821380, 37.56555324)
```

### lane_220

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_917
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32506000, 37.56672475)
(-122.32499130, 37.56676836)
```

### lane_221

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_793
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32188670, 37.55921584)
(-122.32173370, 37.55907913)
```

### lane_222

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_792
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32463750, 37.56154729)
(-122.32455470, 37.56161496)
(-122.32453000, 37.56164365)
(-122.32451240, 37.56167366)
(-122.32450320, 37.56170424)
(-122.32450390, 37.56173894)
(-122.32451420, 37.56176585)
(-122.32453370, 37.56178933)
```

### lane_223

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_791
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32834910, 37.56535510)
(-122.32830060, 37.56535016)
(-122.32825270, 37.56535789)
(-122.32820710, 37.56537923)
(-122.32817490, 37.56540854)
(-122.32815450, 37.56544567)
(-122.32814890, 37.56548598)
(-122.32815880, 37.56552740)
(-122.32818200, 37.56556368)
```

### lane_224

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_571
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32829740, 37.56552765)
(-122.32823320, 37.56546331)
(-122.32821110, 37.56542569)
(-122.32820710, 37.56540421)
(-122.32821040, 37.56538259)
(-122.32821980, 37.56536566)
(-122.32823490, 37.56535193)
```

### lane_225

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_789
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32886580, 37.55964638)
(-122.32885020, 37.55958057)
```

### lane_226

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_788
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32161560, 37.55916205)
(-122.32176540, 37.55930202)
```

### lane_227

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_788
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32164940, 37.55914032)
(-122.32179890, 37.55927873)
```

### lane_228

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_788
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32167830, 37.55911962)
(-122.32182790, 37.55925882)
```

### lane_229

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_787
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32748820, 37.56451598)
(-122.32747820, 37.56449661)
(-122.32747450, 37.56447584)
(-122.32748410, 37.56443484)
(-122.32751330, 37.56439632)
(-122.32756330, 37.56435883)
```

### lane_230

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_786
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32895600, 37.56015896)
(-122.32897500, 37.56024074)
```

### lane_231

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_785
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32829740, 37.56552765)
(-122.32828420, 37.56550920)
(-122.32827730, 37.56549017)
(-122.32827650, 37.56547042)
(-122.32828150, 37.56545252)
(-122.32829290, 37.56543505)
(-122.32830870, 37.56542175)
(-122.32833020, 37.56541190)
(-122.32835110, 37.56540804)
```

### lane_232

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_783
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32764460, 37.56504684)
(-122.32758670, 37.56507292)
```

### lane_233

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_875
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32521670, 37.56719873)
(-122.32525360, 37.56717747)
```

### lane_234

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_781
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32247670, 37.56431284)
(-122.32244580, 37.56428865)
(-122.32241410, 37.56427000)
(-122.32238080, 37.56425636)
(-122.32234880, 37.56424850)
(-122.32231550, 37.56424560)
(-122.32228220, 37.56424838)
(-122.32225240, 37.56425658)
(-122.32222620, 37.56427010)
```

### lane_235

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_780
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32518030, 37.56734678)
(-122.32512400, 37.56728476)
(-122.32508560, 37.56725702)
(-122.32506200, 37.56724833)
(-122.32503840, 37.56724516)
(-122.32501460, 37.56724783)
(-122.32499500, 37.56725582)
```

### lane_236

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_779
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32823280, 37.56377653)
(-122.32819130, 37.56382331)
```

### lane_237

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_10
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32888240, 37.55920568)
(-122.32883470, 37.55921290)
```

### lane_238

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_873
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32835210, 37.56374153)
(-122.32839690, 37.56371412)
(-122.32859890, 37.56349739)
(-122.32862280, 37.56345479)
```

### lane_239

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_778
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32501680, 37.56729186)
(-122.32504080, 37.56727509)
(-122.32506020, 37.56725496)
(-122.32507460, 37.56723234)
(-122.32508550, 37.56720187)
(-122.32508860, 37.56717504)
(-122.32508550, 37.56714344)
(-122.32506170, 37.56708491)
```

### lane_240

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_929
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32564220, 37.56088615)
(-122.32596140, 37.56066565)
```

### lane_241

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_777
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32501220, 37.56710326)
(-122.32502270, 37.56713385)
(-122.32501890, 37.56716541)
(-122.32500120, 37.56719541)
(-122.32497380, 37.56721861)
```

### lane_242

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_776
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32769660, 37.56481544)
(-122.32762040, 37.56470771)
```

### lane_243

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_895
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32353180, 37.56228522)
(-122.32349250, 37.56231389)
```

### lane_244

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_775
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32519590, 37.56715063)
(-122.32516630, 37.56717008)
(-122.32514360, 37.56719262)
(-122.32512490, 37.56722284)
(-122.32511610, 37.56725252)
(-122.32511520, 37.56727981)
(-122.32512160, 37.56730825)
(-122.32513530, 37.56733500)
(-122.32515710, 37.56736027)
```

### lane_245

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_773
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32482630, 37.56688545)
(-122.32486900, 37.56695218)
```

### lane_246

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_773
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32486590, 37.56687071)
(-122.32490790, 37.56693699)
```

### lane_247

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_772
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32478700, 37.56694333)
(-122.32482260, 37.56692380)
(-122.32485550, 37.56691607)
(-122.32488590, 37.56692025)
(-122.32490790, 37.56693699)
```

### lane_248

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_771
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32874290, 37.55984483)
(-122.32880880, 37.55983339)
```

### lane_249

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_64
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32531370, 37.56754383)
(-122.32541730, 37.56763966)
```

### lane_250

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_767
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32729720, 37.55969041)
(-122.32720030, 37.55974208)
```

### lane_251

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_767
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32731480, 37.55971042)
(-122.32721940, 37.55976107)
```

### lane_252

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_893
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32692630, 37.56003260)
(-122.32701360, 37.55997828)
```

### lane_253

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_766
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32468900, 37.56648642)
(-122.32453060, 37.56624054)
(-122.32445440, 37.56613356)
(-122.32442970, 37.56610473)
(-122.32433930, 37.56601702)
(-122.32416910, 37.56586282)
```

### lane_254

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_120
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32513730, 37.56133182)
(-122.32510890, 37.56131343)
(-122.32507600, 37.56130056)
(-122.32504050, 37.56129346)
(-122.32500190, 37.56129209)
(-122.32496560, 37.56129622)
(-122.32492510, 37.56130696)
(-122.32489090, 37.56132141)
(-122.32485460, 37.56134297)
```

### lane_255

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_765
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32464470, 37.56651331)
(-122.32470320, 37.56660713)
```

### lane_256

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_764
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32963830, 37.56043568)
(-122.32958880, 37.56042244)
(-122.32950710, 37.56038716)
(-122.32946280, 37.56037547)
```

### lane_257

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_761
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32159930, 37.55923858)
(-122.32144750, 37.55934456)
```

### lane_258

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_761
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32162270, 37.55925927)
(-122.32147100, 37.55936525)
```

### lane_259

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_759
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32348880, 37.56241979)
(-122.32352380, 37.56239614)
```

### lane_260

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_759
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32346990, 37.56240233)
(-122.32350480, 37.56237897)
```

### lane_261

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_758
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.33066980, 37.56042329)
(-122.33062460, 37.56044540)
(-122.33056890, 37.56046646)
(-122.33044340, 37.56049776)
(-122.33038430, 37.56050472)
(-122.33030670, 37.56051111)
(-122.33018640, 37.56051243)
(-122.33007960, 37.56050560)
(-122.32998260, 37.56049318)
```

### lane_262

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_756
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32167500, 37.56392218)
(-122.32177410, 37.56401480)
```

### lane_263

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_912
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32767780, 37.56416291)
(-122.32770760, 37.56420481)
(-122.32772710, 37.56422089)
(-122.32775690, 37.56422938)
(-122.32778330, 37.56422252)
```

### lane_264

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_756
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32175430, 37.56384391)
(-122.32186750, 37.56395165)
```

### lane_265

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_77
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32309900, 37.56507119)
(-122.32311940, 37.56505385)
(-122.32313600, 37.56503223)
(-122.32315080, 37.56498802)
(-122.32314500, 37.56494248)
(-122.32313250, 37.56491746)
(-122.32311500, 37.56489581)
```

### lane_266

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_928
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32661520, 37.56004249)
(-122.32663450, 37.56006569)
(-122.32664100, 37.56008999)
(-122.32663580, 37.56011299)
(-122.32661810, 37.56013309)
```

### lane_267

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_755
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32433030, 37.56165028)
(-122.32450280, 37.56181028)
```

### lane_268

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_755
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32435910, 37.56162875)
(-122.32453370, 37.56178933)
```

### lane_269

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_754
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32477510, 37.56680530)
(-122.32482630, 37.56688545)
```

### lane_270

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_763
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32897300, 37.56311585)
(-122.32895880, 37.56310263)
(-122.32895220, 37.56309003)
(-122.32895210, 37.56307521)
(-122.32895900, 37.56306397)
```

### lane_271

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_754
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32481540, 37.56679110)
(-122.32486590, 37.56687071)
```

### lane_272

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_753
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32506170, 37.56708491)
(-122.32504530, 37.56705797)
```

### lane_273

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_481
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32490790, 37.56693699)
(-122.32499510, 37.56707547)
```

### lane_274

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_749
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32481820, 37.56669800)
(-122.32478050, 37.56663258)
(-122.32476820, 37.56658267)
(-122.32477020, 37.56655882)
(-122.32477770, 37.56653731)
(-122.32479130, 37.56651773)
(-122.32481170, 37.56650056)
```

### lane_275

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_748
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32508430, 37.56704055)
(-122.32499910, 37.56690344)
```

### lane_276

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_851
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32718020, 37.56594953)
(-122.32721140, 37.56597379)
(-122.32724120, 37.56598661)
(-122.32727300, 37.56598877)
(-122.32729900, 37.56597930)
```

### lane_277

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_746
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32518290, 37.56712215)
(-122.32497380, 37.56721861)
```

### lane_278

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_899
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32827060, 37.55911691)
(-122.32810350, 37.55925253)
```

### lane_279

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_745
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32701360, 37.55997828)
(-122.32704000, 37.55996170)
```

### lane_280

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_163
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32475070, 37.56658491)
(-122.32468900, 37.56648642)
```

### lane_281

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_745
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32699430, 37.55995676)
(-122.32701780, 37.55994193)
```

### lane_282

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_744
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32501680, 37.56729186)
(-122.32521670, 37.56719873)
```

### lane_283

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_743
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32179710, 37.55903704)
(-122.32165140, 37.55891006)
```

### lane_284

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_743
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32173370, 37.55907913)
(-122.32158890, 37.55895249)
```

### lane_285

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_742
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32621990, 37.56649060)
(-122.32629270, 37.56655627)
(-122.32632400, 37.56657635)
(-122.32635350, 37.56658949)
(-122.32638780, 37.56659800)
(-122.32642160, 37.56659931)
(-122.32645440, 37.56659288)
(-122.32648000, 37.56658024)
```

### lane_286

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_740
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32643780, 37.56654035)
(-122.32640810, 37.56656997)
(-122.32639310, 37.56660917)
(-122.32639350, 37.56663133)
(-122.32639940, 37.56665139)
(-122.32642330, 37.56668410)
```

### lane_287

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_786
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32892760, 37.56016211)
(-122.32894770, 37.56025696)
```

### lane_288

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_738
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32228090, 37.56432024)
(-122.32247350, 37.56418994)
```

### lane_289

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_739
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32223050, 37.56411136)
(-122.32214520, 37.56403432)
```

### lane_290

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_737
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32641510, 37.56652094)
(-122.32639810, 37.56652950)
(-122.32637670, 37.56653410)
(-122.32633310, 37.56652949)
(-122.32629030, 37.56650862)
(-122.32624590, 37.56647108)
```

### lane_291

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_46
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32458770, 37.56534186)
(-122.32409820, 37.56568024)
```

### lane_292

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_735
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32481170, 37.56650056)
(-122.32494130, 37.56642060)
```

### lane_293

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_915
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32796260, 37.56376546)
(-122.32807620, 37.56384081)
```

### lane_294

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_736
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32909010, 37.56298262)
(-122.32913900, 37.56293784)
```

### lane_295

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_734
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33080890, 37.56059885)
(-122.33102740, 37.56040643)
```

### lane_296

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_368
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32818490, 37.56530063)
(-122.32815960, 37.56531357)
(-122.32813190, 37.56531833)
(-122.32810750, 37.56531413)
(-122.32808870, 37.56530161)
```

### lane_297

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_275
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32163940, 37.56385190)
(-122.32167460, 37.56385775)
(-122.32170900, 37.56388170)
```

### lane_298

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_277
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32247670, 37.56431284)
(-122.32245370, 37.56429570)
(-122.32242370, 37.56428062)
(-122.32236520, 37.56426738)
(-122.32233560, 37.56426754)
(-122.32230660, 37.56427222)
(-122.32227940, 37.56428140)
(-122.32225380, 37.56429571)
```

### lane_299

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_92
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32393110, 37.56128696)
(-122.32415500, 37.56149052)
```

### lane_300

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_273
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32668310, 37.56019976)
(-122.32678360, 37.56012990)
```

### lane_301

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_408
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32902280, 37.56304690)
(-122.32909010, 37.56298262)
```

### lane_302

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_12
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32561870, 37.55710298)
(-122.32556710, 37.55712049)
(-122.32551180, 37.55715732)
```

### lane_303

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_305
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32523850, 37.56706000)
(-122.32520280, 37.56707915)
```

### lane_304

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_269
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32606750, 37.56062609)
(-122.32668310, 37.56019976)
```

### lane_305

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_712
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32897300, 37.56311585)
(-122.32895440, 37.56310584)
(-122.32893320, 37.56309996)
(-122.32888690, 37.56310074)
(-122.32884180, 37.56311794)
(-122.32880310, 37.56314972)
```

### lane_306

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_255
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32587030, 37.56679132)
(-122.32577140, 37.56684480)
```

### lane_307

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_220
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32874540, 37.55913763)
(-122.32873460, 37.55908985)
```

### lane_308

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_227
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32626000, 37.56668396)
(-122.32630870, 37.56666559)
(-122.32635190, 37.56666001)
(-122.32639090, 37.56666599)
(-122.32642330, 37.56668410)
```

### lane_309

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_529
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32276820, 37.56297781)
(-122.32272680, 37.56295034)
(-122.32267420, 37.56293577)
(-122.32262240, 37.56293863)
(-122.32257870, 37.56295753)
```

### lane_310

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_370
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32767570, 37.55999169)
(-122.32765790, 37.55988022)
(-122.32762480, 37.55975209)
```

### lane_311

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_231
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32507030, 37.56124425)
(-122.32504050, 37.56126464)
```

### lane_312

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_230
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32164640, 37.55928038)
(-122.32175850, 37.55920561)
(-122.32178620, 37.55918075)
(-122.32180740, 37.55915408)
(-122.32182120, 37.55912451)
(-122.32182510, 37.55909314)
(-122.32181610, 37.55906079)
(-122.32179710, 37.55903704)
```

### lane_313

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_229
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32751150, 37.56454734)
(-122.32748820, 37.56451598)
```

### lane_314

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_234
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32699560, 37.56615229)
(-122.32688370, 37.56620927)
(-122.32683160, 37.56625095)
(-122.32681560, 37.56626805)
(-122.32680530, 37.56628679)
```

### lane_315

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_793
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32194710, 37.55917388)
(-122.32179710, 37.55903704)
```

### lane_316

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_194
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32760140, 37.55959788)
(-122.32755310, 37.55963200)
(-122.32752180, 37.55967500)
(-122.32750980, 37.55972376)
(-122.32751220, 37.55975029)
(-122.32752010, 37.55977425)
```

### lane_317

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_93
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32753400, 37.56432873)
(-122.32748270, 37.56436392)
(-122.32744770, 37.56439312)
(-122.32741640, 37.56442693)
(-122.32739420, 37.56446127)
(-122.32738050, 37.56449830)
(-122.32737720, 37.56453514)
(-122.32738340, 37.56456669)
(-122.32739920, 37.56459823)
```

### lane_318

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_220
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32877440, 37.55913295)
(-122.32876300, 37.55908443)
```

### lane_319

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_833
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32653380, 37.55884392)
(-122.32674160, 37.55902156)
```

### lane_320

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_483
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32201710, 37.56386355)
(-122.32200070, 37.56387051)
(-122.32198400, 37.56387193)
(-122.32196780, 37.56386829)
(-122.32195480, 37.56386017)
```

### lane_321

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_2
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32368490, 37.56066229)
(-122.32358390, 37.56072565)
(-122.32354080, 37.56076668)
(-122.32352710, 37.56079298)
(-122.32352340, 37.56081960)
(-122.32352920, 37.56084257)
(-122.32354590, 37.56086430)
```

### lane_322

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_769
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32834910, 37.56535510)
(-122.32833510, 37.56534892)
(-122.32832620, 37.56534009)
(-122.32832100, 37.56532810)
(-122.32832130, 37.56531266)
(-122.32833600, 37.56528726)
(-122.32837160, 37.56525910)
```

### lane_323

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_694
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32509290, 37.55746999)
(-122.32506650, 37.55748428)
(-122.32503750, 37.55749039)
(-122.32500760, 37.55748781)
(-122.32498270, 37.55747712)
```

### lane_324

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_237
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32877830, 37.55886698)
(-122.32874640, 37.55886779)
(-122.32871640, 37.55885915)
(-122.32869450, 37.55884260)
(-122.32868340, 37.55881868)
```

### lane_325

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_710
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32892970, 37.55960123)
(-122.32889760, 37.55960474)
(-122.32887660, 37.55960240)
(-122.32885980, 37.55959446)
(-122.32885020, 37.55958057)
```

### lane_326

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_239
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32679140, 37.56629645)
(-122.32678060, 37.56631019)
(-122.32678080, 37.56633084)
(-122.32679110, 37.56634833)
(-122.32681640, 37.56637258)
```

### lane_327

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_169
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32178480, 37.56310262)
(-122.32190110, 37.56320993)
```

### lane_328

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_721
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32214520, 37.56403432)
(-122.32204570, 37.56394175)
```

### lane_329

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_240
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32671410, 37.55903971)
(-122.32677790, 37.55909130)
```

### lane_330

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_223
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33057120, 37.56064655)
(-122.33061130, 37.56066799)
```

### lane_331

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_543
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32686210, 37.55996392)
(-122.32671920, 37.56006299)
```

### lane_332

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_308
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32279890, 37.56449341)
(-122.32276790, 37.56451264)
(-122.32274340, 37.56452082)
(-122.32271860, 37.56452059)
(-122.32269910, 37.56451123)
```

### lane_333

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_663
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32569540, 37.56671350)
(-122.32574430, 37.56676399)
```

### lane_334

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_245
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32355710, 37.56237215)
(-122.32359710, 37.56234334)
```

### lane_335

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_246
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32161560, 37.55916205)
(-122.32162660, 37.55917912)
(-122.32162780, 37.55919966)
(-122.32161930, 37.55921912)
(-122.32159930, 37.55923858)
```

### lane_336

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_291
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32478700, 37.56694333)
(-122.32483830, 37.56690310)
(-122.32486900, 37.56686221)
(-122.32487760, 37.56683933)
(-122.32488020, 37.56681556)
(-122.32487690, 37.56679503)
(-122.32486740, 37.56677408)
```

### lane_337

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_251
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32876030, 37.55920304)
(-122.32874540, 37.55913763)
```

### lane_338

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_249
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32747920, 37.56578363)
(-122.32725380, 37.56593950)
```

### lane_339

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_835
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32200500, 37.56326046)
(-122.32204900, 37.56328813)
(-122.32209900, 37.56330003)
(-122.32215100, 37.56329580)
(-122.32219460, 37.56327603)
```

### lane_340

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_596
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32618200, 37.56650365)
(-122.32642330, 37.56668410)
```

### lane_341

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_243
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32415920, 37.56574083)
(-122.32465620, 37.56539585)
```

### lane_342

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_493
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32962130, 37.56050047)
(-122.32996490, 37.56055681)
```

### lane_343

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_250
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32195260, 37.56344243)
(-122.32202240, 37.56339467)
```

### lane_344

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_259
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32930910, 37.56014634)
(-122.32924560, 37.56018483)
```

### lane_345

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_264
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32193110, 37.56387773)
(-122.32196850, 37.56391155)
```

### lane_346

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_115
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32392480, 37.56569559)
(-122.32394600, 37.56572563)
(-122.32395080, 37.56575837)
(-122.32393980, 37.56579016)
(-122.32391360, 37.56581729)
```

### lane_347

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_750
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32701780, 37.55994193)
(-122.32712300, 37.55989487)
```

### lane_348

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_416
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32202680, 37.56392428)
(-122.32199170, 37.56389284)
```

### lane_349

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_423
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32677790, 37.55909130)
(-122.32726280, 37.55950253)
```

### lane_350

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_158
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32286560, 37.56466428)
(-122.32278540, 37.56459034)
```

### lane_351

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_216
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32526400, 37.56754063)
(-122.32529840, 37.56751991)
(-122.32531400, 37.56750536)
(-122.32532000, 37.56748692)
(-122.32531270, 37.56747183)
```

### lane_352

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_267
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32392480, 37.56569559)
(-122.32408860, 37.56585065)
```

### lane_353

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_272
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32886930, 37.55978964)
(-122.32888900, 37.55987229)
```

### lane_354

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_839
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32878750, 37.55890397)
(-122.32911290, 37.55885176)
```

### lane_355

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_652
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32233540, 37.55958922)
(-122.32222630, 37.55948370)
```

### lane_356

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_469
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32412700, 37.56582366)
(-122.32396120, 37.56567027)
```

### lane_357

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_281
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32392480, 37.56569559)
(-122.32394730, 37.56571260)
(-122.32397180, 37.56572510)
(-122.32402540, 37.56573790)
(-122.32408120, 37.56573378)
(-122.32410800, 37.56572485)
(-122.32413160, 37.56571182)
```

### lane_358

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_586
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32598250, 37.56068372)
(-122.32606750, 37.56062609)
```

### lane_359

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_498
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32222630, 37.55948370)
(-122.32219670, 37.55945528)
```

### lane_360

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_907
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33091660, 37.56021913)
(-122.33066980, 37.56042329)
```

### lane_361

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_863
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32525360, 37.56717747)
(-122.32529560, 37.56715346)
```

### lane_362

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_543
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32688620, 37.55998549)
(-122.32674340, 37.56008446)
```

### lane_363

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_50
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32639050, 37.55872130)
(-122.32650990, 37.55882358)
```

### lane_364

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_253
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32843700, 37.55899659)
(-122.32837110, 37.55904556)
```

### lane_365

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_592
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32571590, 37.56683722)
(-122.32563240, 37.56689379)
```

### lane_366

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_593
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32380520, 37.56057533)
(-122.32368490, 37.56066229)
```

### lane_367

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_648
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32169750, 37.56379302)
(-122.32168650, 37.56381298)
(-122.32168420, 37.56383341)
(-122.32168960, 37.56385262)
(-122.32170900, 37.56388170)
```

### lane_368

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_551
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32898760, 37.56308069)
(-122.32902280, 37.56304690)
```

### lane_369

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_726
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32898680, 37.56015465)
(-122.32896870, 37.56007722)
```

### lane_370

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_285
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32363510, 37.56529444)
(-122.32361290, 37.56530482)
(-122.32358890, 37.56530595)
(-122.32356310, 37.56529848)
(-122.32354100, 37.56528357)
```

### lane_371

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_307
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32348630, 37.56228041)
(-122.32349930, 37.56229709)
(-122.32349840, 37.56230696)
(-122.32349250, 37.56231389)
```

### lane_372

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_348
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33001600, 37.56130452)
(-122.32996790, 37.56136061)
```

### lane_373

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_286
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32495000, 37.55750970)
(-122.32507570, 37.55760269)
```

### lane_374

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_407
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32309900, 37.56507119)
(-122.32329100, 37.56492335)
```

### lane_375

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_249
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32750060, 37.56580397)
(-122.32727620, 37.56595895)
```

### lane_376

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_770
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32499130, 37.56676836)
(-122.32493780, 37.56680934)
(-122.32490610, 37.56685177)
(-122.32489570, 37.56689551)
(-122.32489920, 37.56691769)
(-122.32490790, 37.56693699)
```

### lane_377

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_512
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32949090, 37.56244290)
(-122.32942900, 37.56254066)
```

### lane_378

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_48
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32305290, 37.56268214)
(-122.32315600, 37.56258317)
```

### lane_379

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_513
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32336370, 37.56240100)
(-122.32333040, 37.56242437)
```

### lane_380

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_208
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32167120, 37.55930252)
(-122.32169390, 37.55929107)
(-122.32172020, 37.55928670)
(-122.32174490, 37.55929046)
(-122.32176540, 37.55930202)
```

### lane_381

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_597
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32460820, 37.56173829)
(-122.32457090, 37.56170663)
(-122.32454560, 37.56169403)
(-122.32451610, 37.56169177)
(-122.32448650, 37.56170364)
(-122.32446620, 37.56172790)
(-122.32446290, 37.56175560)
(-122.32447480, 37.56178182)
(-122.32450280, 37.56181028)
```

### lane_382

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_715
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32891430, 37.56303505)
(-122.32885410, 37.56309653)
```

### lane_383

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_257
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32880310, 37.56314972)
(-122.32872900, 37.56323156)
```

### lane_384

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_755
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32438420, 37.56160661)
(-122.32456250, 37.56176935)
```

### lane_385

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_722
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32922140, 37.56282020)
(-122.32927920, 37.56276944)
```

### lane_386

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_4
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32699760, 37.55985221)
(-122.32695170, 37.55987825)
```

### lane_387

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_263
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32182230, 37.56373900)
(-122.32175970, 37.56368453)
```

### lane_388

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_408
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32899430, 37.56303016)
(-122.32906170, 37.56296574)
```

### lane_389

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_288
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32490570, 37.56675710)
(-122.32485820, 37.56668179)
```

### lane_390

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_289
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32551320, 37.56081462)
(-122.32553390, 37.56083632)
(-122.32554200, 37.56085524)
(-122.32554040, 37.56087372)
(-122.32552770, 37.56088960)
```

### lane_391

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_114
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32757960, 37.56472324)
(-122.32747750, 37.56456230)
```

### lane_392

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_689
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32419930, 37.56584128)
(-122.32415630, 37.56580172)
```

### lane_393

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_304
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32676640, 37.56627756)
(-122.32670370, 37.56632038)
```

### lane_394

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_418
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32396110, 37.56209013)
(-122.32400510, 37.56206953)
(-122.32403070, 37.56205241)
```

### lane_395

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_667
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32635370, 37.55868982)
(-122.32638240, 37.55872222)
(-122.32639430, 37.55875584)
(-122.32638900, 37.55878892)
(-122.32636540, 37.55881634)
```

### lane_396

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_295
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32970970, 37.56191555)
(-122.32975150, 37.56179124)
(-122.32978700, 37.56170808)
(-122.32985310, 37.56158967)
(-122.32993500, 37.56146162)
```

### lane_397

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_431
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32181190, 37.56397997)
(-122.32184670, 37.56401139)
```

### lane_398

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_666
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32463750, 37.56154729)
(-122.32459700, 37.56158023)
(-122.32456910, 37.56160879)
(-122.32454880, 37.56163741)
(-122.32453630, 37.56166527)
(-122.32453090, 37.56169617)
(-122.32453420, 37.56172396)
(-122.32454610, 37.56175022)
(-122.32456250, 37.56176935)
```

### lane_399

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_156
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32539380, 37.56703180)
(-122.32527000, 37.56711032)
```

### lane_400

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_795
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32573640, 37.56686274)
(-122.32564110, 37.56690748)
```

### lane_401

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_405
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32460820, 37.56173829)
(-122.32458260, 37.56171970)
(-122.32455090, 37.56170498)
(-122.32451600, 37.56169581)
(-122.32447960, 37.56169236)
(-122.32444300, 37.56169454)
(-122.32440560, 37.56170259)
(-122.32437070, 37.56171602)
(-122.32433770, 37.56173521)
```

### lane_402

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_171
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32746900, 37.56482593)
(-122.32740710, 37.56485423)
```

### lane_403

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_203
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32578230, 37.56673990)
(-122.32573080, 37.56668924)
```

### lane_404

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_309
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32279890, 37.56449341)
(-122.32275940, 37.56452558)
(-122.32273910, 37.56455592)
(-122.32273520, 37.56458706)
(-122.32275010, 37.56461543)
```

### lane_405

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_7
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32900230, 37.55958983)
(-122.32892970, 37.55960123)
```

### lane_406

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_340
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32261810, 37.56462461)
(-122.32265310, 37.56460587)
(-122.32269000, 37.56459747)
(-122.32272440, 37.56460117)
(-122.32275010, 37.56461543)
```

### lane_407

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_923
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32311500, 37.56489581)
(-122.32286560, 37.56466428)
```

### lane_408

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_561
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32261810, 37.56462461)
(-122.32267580, 37.56459006)
(-122.32270200, 37.56456534)
(-122.32271130, 37.56453715)
(-122.32270880, 37.56452491)
(-122.32269910, 37.56451123)
```

### lane_409

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_562
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32285510, 37.56285502)
(-122.32307700, 37.56270107)
```

### lane_410

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_539
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33064440, 37.56063282)
(-122.33059990, 37.56061356)
```

### lane_411

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_536
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32200500, 37.56326046)
(-122.32202250, 37.56328631)
(-122.32202520, 37.56331557)
(-122.32201310, 37.56334486)
(-122.32198740, 37.56336996)
```

### lane_412

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_335
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32347880, 37.56517947)
(-122.32338850, 37.56509454)
```

### lane_413

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_516
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32808640, 37.56407771)
(-122.32805370, 37.56405034)
(-122.32802190, 37.56403556)
(-122.32798890, 37.56403295)
(-122.32796120, 37.56404367)
```

### lane_414

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_11
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32858690, 37.55919884)
(-122.32866030, 37.55918898)
```

### lane_415

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_527
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32202240, 37.56339467)
(-122.32205510, 37.56336160)
(-122.32206930, 37.56332109)
(-122.32206270, 37.56327937)
(-122.32203760, 37.56324418)
```

### lane_416

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_520
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32935080, 37.56017597)
(-122.32958310, 37.56003369)
```

### lane_417

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_118
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32513730, 37.56133182)
(-122.32511430, 37.56131769)
(-122.32508550, 37.56130844)
(-122.32505250, 37.56130519)
(-122.32501950, 37.56130807)
(-122.32495630, 37.56132862)
(-122.32488340, 37.56137303)
```

### lane_418

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_374
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32819130, 37.56382331)
(-122.32808720, 37.56392765)
```

### lane_419

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_885
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32580150, 37.56694036)
(-122.32583700, 37.56692287)
```

### lane_420

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_255
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32585050, 37.56676305)
(-122.32575080, 37.56681859)
```

### lane_421

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_495
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32479380, 37.56646813)
(-122.32474030, 37.56650446)
(-122.32470760, 37.56653961)
(-122.32469540, 37.56657590)
(-122.32470320, 37.56660713)
```

### lane_422

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_151
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32275780, 37.56385450)
(-122.32238230, 37.56411035)
```

### lane_423

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_494
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32853510, 37.55897100)
(-122.32878750, 37.55890397)
```

### lane_424

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_556
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32228090, 37.56432024)
(-122.32229920, 37.56430370)
(-122.32231180, 37.56428410)
(-122.32231880, 37.56426119)
(-122.32231940, 37.56423760)
(-122.32230280, 37.56418924)
(-122.32226230, 37.56414127)
```

### lane_425

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_341
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32325290, 37.56241347)
(-122.32329440, 37.56243948)
(-122.32333750, 37.56245342)
(-122.32337630, 37.56245373)
(-122.32341160, 37.56244062)
```

### lane_426

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_625
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32670370, 37.56632038)
(-122.32641510, 37.56652094)
```

### lane_427

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_862
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32347590, 37.56245540)
(-122.32346590, 37.56243929)
(-122.32346770, 37.56241836)
(-122.32348000, 37.56239971)
(-122.32350480, 37.56237897)
```

### lane_428

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_627
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32346820, 37.56243347)
(-122.32348880, 37.56241979)
```

### lane_429

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_614
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32308010, 37.56492406)
(-122.32310180, 37.56495511)
(-122.32310840, 37.56499027)
(-122.32309900, 37.56502198)
(-122.32307400, 37.56504932)
```

### lane_430

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_507
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32821000, 37.56532672)
(-122.32818320, 37.56534988)
(-122.32816230, 37.56537658)
(-122.32814780, 37.56540586)
(-122.32813970, 37.56544003)
(-122.32813950, 37.56546985)
(-122.32814690, 37.56550412)
(-122.32816040, 37.56553369)
(-122.32818200, 37.56556368)
```

### lane_431

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_209
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32853510, 37.55897100)
(-122.32861900, 37.55891816)
(-122.32865340, 37.55889007)
(-122.32867800, 37.55885434)
(-122.32868340, 37.55881868)
```

### lane_432

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_458
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32629840, 37.55889635)
(-122.32638930, 37.55883534)
```

### lane_433

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_47
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32345780, 37.56233795)
(-122.32342160, 37.56236156)
```

### lane_434

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_831
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32917160, 37.56273840)
(-122.32918610, 37.56275152)
(-122.32919350, 37.56276550)
(-122.32919340, 37.56277958)
(-122.32918620, 37.56279046)
```

### lane_435

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_477
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32162410, 37.56367393)
(-122.32164210, 37.56366632)
(-122.32166240, 37.56366506)
(-122.32168360, 37.56367013)
(-122.32170150, 37.56368023)
```

### lane_436

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_421
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32676630, 37.56613300)
(-122.32682860, 37.56619111)
```

### lane_437

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_19
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32832270, 37.56520712)
(-122.32822380, 37.56527414)
```

### lane_438

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_426
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32717620, 37.56602801)
(-122.32699560, 37.56615229)
```

### lane_439

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_247
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32198740, 37.56336996)
(-122.32191750, 37.56341826)
```

### lane_440

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_446
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32728730, 37.55948687)
(-122.32736780, 37.55955846)
```

### lane_441

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_74
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32501260, 37.56124657)
(-122.32492330, 37.56134139)
(-122.32488340, 37.56137303)
```

### lane_442

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_122
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32685060, 37.56635421)
(-122.32684210, 37.56633906)
(-122.32684920, 37.56632527)
```

### lane_443

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_280
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32808640, 37.56407771)
(-122.32806790, 37.56405655)
(-122.32806050, 37.56404048)
(-122.32806010, 37.56402198)
(-122.32806980, 37.56400541)
```

### lane_444

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_443
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32471700, 37.55736238)
(-122.32481010, 37.55742000)
```

### lane_445

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_627
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32344930, 37.56241571)
(-122.32346990, 37.56240233)
```

### lane_446

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_753
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32510310, 37.56707086)
(-122.32508430, 37.56704055)
```

### lane_447

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_302
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32957740, 37.56238152)
(-122.32962170, 37.56226075)
(-122.32966310, 37.56211247)
(-122.32967930, 37.56203436)
```

### lane_448

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_347
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32895010, 37.56300075)
(-122.32891430, 37.56303505)
```

### lane_449

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_533
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32919830, 37.56284035)
(-122.32922140, 37.56282020)
```

### lane_450

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_807
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32818490, 37.56530063)
(-122.32799480, 37.56545828)
```

### lane_451

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_535
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32885990, 37.55987504)
(-122.32890940, 37.56008473)
```

### lane_452

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_437
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32797920, 37.56554752)
(-122.32804160, 37.56550411)
```

### lane_453

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_535
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32888900, 37.55987229)
(-122.32893780, 37.56008178)
```

### lane_454

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_306
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32338270, 37.56490659)
(-122.32369040, 37.56469486)
```

### lane_455

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_822
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32830000, 37.55914373)
(-122.32840010, 37.55907111)
```

### lane_456

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_526
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32676930, 37.56690946)
(-122.32647580, 37.56664201)
```

### lane_457

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_137
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33052570, 37.56062615)
(-122.33057120, 37.56064655)
```

### lane_458

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_530
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32695170, 37.55987825)
(-122.32692790, 37.55989241)
```

### lane_459

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_326
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32325290, 37.56241347)
(-122.32328470, 37.56243101)
(-122.32332190, 37.56243913)
(-122.32335670, 37.56243635)
(-122.32338770, 37.56242317)
```

### lane_460

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_361
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32864790, 37.56324705)
(-122.32867400, 37.56326661)
(-122.32867770, 37.56327993)
(-122.32867300, 37.56329004)
```

### lane_461

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_522
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32348630, 37.56228041)
(-122.32352140, 37.56230115)
(-122.32355480, 37.56231119)
(-122.32358840, 37.56231052)
(-122.32361430, 37.56229956)
```

### lane_462

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_212
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32361580, 37.56081160)
(-122.32357960, 37.56078006)
(-122.32355140, 37.56076586)
(-122.32351990, 37.56076420)
(-122.32348890, 37.56077715)
(-122.32346760, 37.56080245)
(-122.32346430, 37.56083149)
(-122.32347730, 37.56085882)
(-122.32350860, 37.56088975)
```

### lane_463

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_552
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32953830, 37.56246123)
(-122.32957740, 37.56238152)
```

### lane_464

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_790
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32825130, 37.56554228)
(-122.32818510, 37.56547860)
(-122.32815340, 37.56545821)
(-122.32812110, 37.56544446)
(-122.32808570, 37.56543689)
(-122.32805310, 37.56543679)
(-122.32802000, 37.56544460)
(-122.32799480, 37.56545828)
```

### lane_465

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_161
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32878230, 37.56605966)
(-122.32853210, 37.56582793)
(-122.32838950, 37.56568761)
(-122.32825130, 37.56554228)
```

### lane_466

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_682
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32736800, 37.55971731)
(-122.32740670, 37.55969119)
(-122.32744180, 37.55964743)
(-122.32745240, 37.55960596)
(-122.32744740, 37.55957180)
```

### lane_467

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_526
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32673980, 37.56692956)
(-122.32644870, 37.56666424)
```

### lane_468

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_273
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32664230, 37.56015450)
(-122.32674340, 37.56008446)
```

### lane_469

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_273
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32666360, 37.56017959)
(-122.32676450, 37.56010982)
```

### lane_470

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_39
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32196850, 37.56391155)
(-122.32199890, 37.56393845)
```

### lane_471

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_258
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32499130, 37.56676836)
(-122.32495530, 37.56678756)
(-122.32492040, 37.56679541)
(-122.32489000, 37.56679100)
(-122.32486740, 37.56677408)
```

### lane_472

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_523
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32301600, 37.56265530)
(-122.32279690, 37.56280770)
```

### lane_473

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_433
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32199890, 37.56393845)
(-122.32201620, 37.56395486)
```

### lane_474

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_318
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32213860, 37.55949358)
(-122.32185900, 37.55923586)
```

### lane_475

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_484
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32366570, 37.56545830)
(-122.32392480, 37.56569559)
```

### lane_476

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_351
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32834910, 37.56535510)
(-122.32830670, 37.56535121)
(-122.32826330, 37.56535962)
(-122.32822600, 37.56537915)
(-122.32819740, 37.56540854)
(-122.32818210, 37.56544198)
(-122.32817930, 37.56547912)
(-122.32819140, 37.56552005)
(-122.32821380, 37.56555324)
```

### lane_477

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_269
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32602280, 37.56058519)
(-122.32664230, 37.56015450)
```

### lane_478

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_36
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32533600, 37.56745669)
(-122.32520340, 37.56733315)
```

### lane_479

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_547
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32807700, 37.55930579)
(-122.32809940, 37.55928620)
(-122.32811970, 37.55925927)
(-122.32813240, 37.55922953)
(-122.32813690, 37.55919999)
(-122.32813460, 37.55917359)
(-122.32812580, 37.55914637)
(-122.32811070, 37.55912095)
(-122.32808760, 37.55909558)
```

### lane_480

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_802
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32640240, 37.56669775)
(-122.32641770, 37.56671789)
(-122.32668900, 37.56696891)
```

### lane_481

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_711
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32871890, 37.55945678)
(-122.32874730, 37.55945484)
(-122.32876980, 37.55945871)
(-122.32878970, 37.55947027)
(-122.32879790, 37.55948418)
```

### lane_482

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_339
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32897500, 37.56024074)
(-122.32899030, 37.56026886)
(-122.32901870, 37.56028963)
(-122.32905660, 37.56030131)
(-122.32909920, 37.56030262)
(-122.32913880, 37.56029521)
(-122.32918100, 37.56027916)
(-122.32929070, 37.56021245)
```

### lane_483

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_350
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32438520, 37.56178119)
(-122.32441090, 37.56177194)
(-122.32444280, 37.56177405)
(-122.32447270, 37.56178683)
(-122.32450280, 37.56181028)
```

### lane_484

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_511
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32803440, 37.56397659)
(-122.32796120, 37.56404367)
```

### lane_485

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_593
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32378770, 37.56055910)
(-122.32366710, 37.56064603)
```

### lane_486

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_245
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32353780, 37.56235498)
(-122.32357760, 37.56232616)
```

### lane_487

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_415
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32370040, 37.56543134)
(-122.32368900, 37.56541088)
(-122.32369220, 37.56538714)
(-122.32370570, 37.56536726)
(-122.32373420, 37.56534376)
```

### lane_488

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_698
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32427920, 37.56139384)
(-122.32397000, 37.56111818)
```

### lane_489

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_306
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32334220, 37.56488677)
(-122.32365440, 37.56467283)
```

### lane_490

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_205
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32185900, 37.55923586)
(-122.32182750, 37.55920833)
(-122.32180370, 37.55919620)
(-122.32177560, 37.55919461)
(-122.32174920, 37.55920566)
(-122.32173100, 37.55922767)
(-122.32172840, 37.55925266)
(-122.32173880, 37.55927500)
(-122.32176540, 37.55930202)
```

### lane_491

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_467
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32558380, 37.55707333)
(-122.32558120, 37.55710091)
(-122.32558920, 37.55711930)
(-122.32560610, 37.55713156)
(-122.32562740, 37.55713396)
```

### lane_492

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_584
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32862480, 37.55882166)
(-122.32862000, 37.55885218)
(-122.32860240, 37.55887786)
(-122.32857420, 37.55890146)
(-122.32850500, 37.55894557)
```

### lane_493

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_262
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32900330, 37.56022265)
(-122.32898680, 37.56015465)
```

### lane_494

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_570
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32354590, 37.56086430)
(-122.32362100, 37.56092965)
(-122.32384560, 37.56114929)
```

### lane_495

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_850
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32432660, 37.56696707)
(-122.32466500, 37.56673191)
```

### lane_496

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_345
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32426520, 37.56149688)
(-122.32438420, 37.56160661)
```

### lane_497

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_345
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32423890, 37.56151814)
(-122.32435910, 37.56162875)
```

### lane_498

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_218
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32162850, 37.56381739)
(-122.32156080, 37.56383575)
```

### lane_499

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_554
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32255890, 37.56302344)
(-122.32261250, 37.56298761)
```

### lane_500

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_376
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32719810, 37.56419679)
(-122.32731960, 37.56436950)
```

### lane_501

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_642
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32559440, 37.56697816)
(-122.32566660, 37.56693912)
```

### lane_502

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_461
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32341290, 37.56522501)
(-122.32350530, 37.56530876)
```

### lane_503

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_394
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32761940, 37.55962198)
(-122.32766820, 37.55959620)
(-122.32773390, 37.55955481)
(-122.32807700, 37.55930579)
```

### lane_504

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_918
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32510240, 37.56130732)
(-122.32512960, 37.56128858)
```

### lane_505

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_530
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32699410, 37.55991781)
(-122.32697320, 37.55993080)
```

### lane_506

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_379
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33048080, 37.56061302)
(-122.33052570, 37.56062615)
```

### lane_507

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_358
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32751150, 37.56454734)
(-122.32748880, 37.56450304)
(-122.32742620, 37.56431334)
```

### lane_508

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_359
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32331100, 37.56254076)
(-122.32339730, 37.56248166)
```

### lane_509

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_480
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32261250, 37.56298761)
(-122.32278140, 37.56287082)
```

### lane_510

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_812
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32307700, 37.56270107)
(-122.32319860, 37.56261886)
```

### lane_511

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_454
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32340110, 37.56237507)
(-122.32336370, 37.56240100)
```

### lane_512

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_757
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32485820, 37.56668179)
(-122.32478760, 37.56656867)
```

### lane_513

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_493
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32962930, 37.56046943)
(-122.32997370, 37.56052670)
```

### lane_514

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_430
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32193040, 37.56319240)
(-122.32200500, 37.56326046)
```

### lane_515

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_59
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32349250, 37.56231389)
(-122.32345780, 37.56233795)
```

### lane_516

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_89
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32802500, 37.56534974)
(-122.32804590, 37.56536920)
(-122.32807650, 37.56538794)
(-122.32810910, 37.56540090)
(-122.32814600, 37.56540993)
(-122.32822710, 37.56541620)
(-122.32835110, 37.56540804)
```

### lane_517

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_337
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32887940, 37.55957675)
(-122.32885500, 37.55947720)
```

### lane_518

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_185
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32343030, 37.56245861)
(-122.32346820, 37.56243347)
```

### lane_519

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_352
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32373420, 37.56534376)
(-122.32379850, 37.56529742)
```

### lane_520

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_459
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32555570, 37.56686232)
(-122.32557140, 37.56688426)
(-122.32559390, 37.56690432)
(-122.32562120, 37.56692008)
(-122.32565220, 37.56693081)
(-122.32568520, 37.56693600)
(-122.32571700, 37.56693559)
(-122.32575170, 37.56692900)
(-122.32578210, 37.56691727)
```

### lane_521

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_506
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32974390, 37.56197834)
(-122.32970880, 37.56197810)
(-122.32967740, 37.56198703)
(-122.32965280, 37.56200484)
(-122.32964090, 37.56202658)
```

### lane_522

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_830
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32462810, 37.56667162)
(-122.32429020, 37.56690692)
```

### lane_523

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_365
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32415500, 37.56149052)
(-122.32420910, 37.56153914)
```

### lane_524

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_259
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32927280, 37.56012035)
(-122.32920630, 37.56016208)
```

### lane_525

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_394
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32763730, 37.55964400)
(-122.32772950, 37.55958796)
(-122.32809530, 37.55932391)
```

### lane_526

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_746
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32519590, 37.56715063)
(-122.32499500, 37.56725582)
```

### lane_527

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_473
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32371160, 37.56532437)
(-122.32368020, 37.56534672)
(-122.32365530, 37.56535694)
(-122.32362930, 37.56535759)
(-122.32361040, 37.56534843)
```

### lane_528

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_231
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32504380, 37.56122482)
(-122.32501260, 37.56124657)
```

### lane_529

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_37
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32513010, 37.56737446)
(-122.32526940, 37.56750478)
```

### lane_530

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_399
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32860300, 37.56322448)
(-122.32864790, 37.56324705)
```

### lane_531

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_377
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32726980, 37.55981629)
(-122.32736570, 37.55976498)
```

### lane_532

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_451
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32627820, 37.55887544)
(-122.32593950, 37.55910344)
```

### lane_533

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_365
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32418540, 37.56146989)
(-122.32423890, 37.56151814)
```

### lane_534

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_422
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32444990, 37.56154973)
(-122.32427920, 37.56139384)
```

### lane_535

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_444
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32278140, 37.56287082)
(-122.32283010, 37.56283753)
```

### lane_536

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_190
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32856800, 37.56333189)
(-122.32861120, 37.56336037)
(-122.32863430, 37.56336972)
(-122.32866190, 37.56337054)
(-122.32868290, 37.56335907)
```

### lane_537

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_732
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32152140, 37.55901586)
(-122.32164940, 37.55914032)
```

### lane_538

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_913
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32686090, 37.55989059)
(-122.32689620, 37.55992069)
(-122.32692040, 37.55993361)
(-122.32694900, 37.55993794)
(-122.32697320, 37.55993080)
```

### lane_539

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_198
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32475380, 37.56186851)
(-122.32460820, 37.56173829)
```

### lane_540

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_344
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32370040, 37.56543134)
(-122.32361040, 37.56534843)
```

### lane_541

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_162
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32242510, 37.56414714)
(-122.32225380, 37.56429571)
```

### lane_542

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_164
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32677860, 37.55899556)
(-122.32657170, 37.55881524)
```

### lane_543

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_274
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32740170, 37.55953073)
(-122.32732100, 37.55946240)
```

### lane_544

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_412
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32732100, 37.55946240)
(-122.32684130, 37.55904866)
```

### lane_545

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_497
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32547900, 37.56078635)
(-122.32551320, 37.56081462)
```

### lane_546

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_345
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32420910, 37.56153914)
(-122.32433030, 37.56165028)
```

### lane_547

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_435
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32760660, 37.56510387)
(-122.32766410, 37.56507452)
```

### lane_548

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_198
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32483960, 37.56181102)
(-122.32469370, 37.56167942)
```

### lane_549

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_393
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32218510, 37.56434427)
(-122.32192530, 37.56452307)
```

### lane_550

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_510
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32816680, 37.55942083)
(-122.32813240, 37.55933479)
```

### lane_551

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_476
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32807620, 37.56384081)
(-122.32812110, 37.56386318)
(-122.32816530, 37.56387088)
(-122.32820760, 37.56386361)
(-122.32823670, 37.56384393)
```

### lane_552

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_221
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32389880, 37.56203086)
(-122.32356910, 37.56225871)
```

### lane_553

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_896
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32711090, 37.55978979)
(-122.32705740, 37.55981760)
```

### lane_554

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_359
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32329180, 37.56252214)
(-122.32337860, 37.56246316)
```

### lane_555

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_87
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32334500, 37.56236681)
(-122.32336790, 37.56239827)
(-122.32339260, 37.56241631)
(-122.32342280, 37.56242293)
(-122.32344930, 37.56241571)
```

### lane_556

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_393
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32212440, 37.56429252)
(-122.32187040, 37.56446816)
```

### lane_557

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_698
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32430670, 37.56137304)
(-122.32399720, 37.56109825)
```

### lane_558

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_478
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32223830, 37.56416429)
(-122.32226310, 37.56418382)
(-122.32229190, 37.56419960)
(-122.32232380, 37.56421085)
(-122.32235400, 37.56421646)
(-122.32238700, 37.56421742)
(-122.32241950, 37.56421293)
(-122.32244820, 37.56420366)
(-122.32247350, 37.56418994)
```

### lane_559

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_463
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32192020, 37.56386823)
(-122.32193110, 37.56387773)
```

### lane_560

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_312
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32391360, 37.56581729)
(-122.32334120, 37.56621455)
```

### lane_561

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_612
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32357580, 37.56537580)
(-122.32360660, 37.56539102)
(-122.32364690, 37.56539069)
(-122.32368540, 37.56537641)
(-122.32373420, 37.56534376)
```

### lane_562

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_360
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32760140, 37.55959788)
(-122.32734650, 37.55969402)
```

### lane_563

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_386
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33066980, 37.56042329)
(-122.33060720, 37.56047563)
```

### lane_564

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_453
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32955070, 37.56000009)
(-122.32930910, 37.56014634)
```

### lane_565

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_534
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32883660, 37.56333165)
(-122.32878690, 37.56330269)
```

### lane_566

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_496
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32436420, 37.56176123)
(-122.32444920, 37.56169722)
(-122.32447500, 37.56166900)
(-122.32449270, 37.56164070)
(-122.32450270, 37.56161016)
(-122.32450330, 37.56158026)
(-122.32449380, 37.56155134)
(-122.32447490, 37.56152721)
```

### lane_567

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_385
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32807700, 37.55930579)
(-122.32812510, 37.55927091)
```

### lane_568

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_112
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32874590, 37.55926558)
(-122.32877510, 37.55938637)
```

### lane_569

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_173
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32357760, 37.56232616)
(-122.32361430, 37.56229956)
```

### lane_570

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_385
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32809530, 37.55932391)
(-122.32813880, 37.55929209)
```

### lane_571

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_751
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32650990, 37.55882358)
(-122.32653380, 37.55884392)
```

### lane_572

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_330
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32740090, 37.55958960)
(-122.32752010, 37.55977425)
```

### lane_573

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_174
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32368490, 37.56066229)
(-122.32360330, 37.56071837)
(-122.32356690, 37.56075826)
(-122.32355690, 37.56078166)
(-122.32355510, 37.56080467)
(-122.32356110, 37.56082552)
(-122.32357540, 37.56084402)
```

### lane_574

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_468
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32755470, 37.56431551)
(-122.32753400, 37.56432873)
```

### lane_575

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_857
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32682860, 37.56619111)
(-122.32684480, 37.56620265)
(-122.32686600, 37.56621117)
(-122.32689110, 37.56621546)
(-122.32691680, 37.56621498)
(-122.32696910, 37.56620105)
(-122.32701910, 37.56617269)
```

### lane_576

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_808
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32903060, 37.56037953)
(-122.32905030, 37.56035570)
(-122.32905290, 37.56032553)
(-122.32904470, 37.56030081)
(-122.32901390, 37.56024860)
(-122.32900330, 37.56022265)
```

### lane_577

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_366
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32450280, 37.56181028)
(-122.32462910, 37.56192259)
```

### lane_578

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_622
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33061440, 37.56078097)
(-122.33080890, 37.56059885)
```

### lane_579

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_378
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32370130, 37.56068179)
(-122.32382850, 37.56059094)
```

### lane_580

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_363
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32368930, 37.56525007)
(-122.32363510, 37.56529444)
```

### lane_581

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_60
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32368490, 37.56066229)
(-122.32365510, 37.56067588)
(-122.32362110, 37.56067876)
(-122.32358660, 37.56067065)
(-122.32355640, 37.56065168)
```

### lane_582

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_727
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32863820, 37.56333381)
(-122.32855890, 37.56341854)
```

### lane_583

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_241
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32695150, 37.55975436)
(-122.32700090, 37.55980230)
```

### lane_584

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_578
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32912940, 37.56307282)
(-122.32907360, 37.56303324)
```

### lane_585

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_466
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32868290, 37.56335907)
(-122.32871760, 37.56331497)
```

### lane_586

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_305
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32525570, 37.56708520)
(-122.32521690, 37.56710636)
```

### lane_587

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_110
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32643000, 37.55869422)
(-122.32639320, 37.55866276)
```

### lane_588

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_429
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32170150, 37.56368023)
(-122.32173470, 37.56370621)
```

### lane_589

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_432
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32212020, 37.56405317)
(-122.32220480, 37.56413325)
```

### lane_590

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_411
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32499500, 37.56725582)
(-122.32469580, 37.56743351)
```

### lane_591

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_633
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32338620, 37.56625249)
(-122.32345120, 37.56620708)
(-122.32348890, 37.56619776)
(-122.32396850, 37.56586639)
```

### lane_592

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_425
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32257870, 37.56295753)
(-122.32252570, 37.56299452)
```

### lane_593

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_560
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32813880, 37.55929209)
(-122.32831840, 37.55916235)
```

### lane_594

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_69
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32624120, 37.56665650)
(-122.32626450, 37.56664110)
(-122.32628180, 37.56662139)
(-122.32629360, 37.56659577)
(-122.32629700, 37.56657344)
(-122.32629470, 37.56654942)
(-122.32628480, 37.56652160)
(-122.32626740, 37.56649441)
(-122.32624590, 37.56647108)
```

### lane_595

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_199
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32718020, 37.56594953)
(-122.32719340, 37.56596640)
(-122.32719870, 37.56599005)
(-122.32719250, 37.56601070)
(-122.32717620, 37.56602801)
```

### lane_596

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_362
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33054160, 37.56059349)
(-122.33049290, 37.56058133)
```

### lane_597

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_403
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32185900, 37.55923586)
(-122.32183940, 37.55922234)
(-122.32182170, 37.55922615)
(-122.32181480, 37.55924167)
(-122.32182790, 37.55925882)
```

### lane_598

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_112
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32871730, 37.55926920)
(-122.32874590, 37.55938964)
```

### lane_599

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_428
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32204570, 37.56394175)
(-122.32202680, 37.56392428)
```

### lane_600

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_365
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32423890, 37.56142982)
(-122.32429020, 37.56147616)
```

### lane_601

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_366
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32453370, 37.56178933)
(-122.32465890, 37.56190235)
```

### lane_602

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_64
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32533970, 37.56752958)
(-122.32544170, 37.56762521)
```

### lane_603

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_709
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32274870, 37.56284007)
(-122.32271450, 37.56287405)
(-122.32269880, 37.56291726)
(-122.32269960, 37.56294135)
(-122.32270620, 37.56296334)
(-122.32273410, 37.56300116)
```

### lane_604

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_6
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32877430, 37.55926099)
(-122.32876030, 37.55920304)
```

### lane_605

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_32
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32701910, 37.56617269)
(-122.32719900, 37.56604827)
```

### lane_606

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_690
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32740090, 37.55958960)
(-122.32744630, 37.55962215)
(-122.32750320, 37.55964000)
(-122.32753480, 37.55964233)
(-122.32756440, 37.55963995)
(-122.32759470, 37.55963253)
(-122.32761940, 37.55962198)
```

### lane_607

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_410
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32220480, 37.56413325)
(-122.32223830, 37.56416429)
```

### lane_608

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_760
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32470320, 37.56660713)
(-122.32476870, 37.56671810)
```

### lane_609

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_193
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32818200, 37.56556368)
(-122.32829700, 37.56568899)
(-122.32846690, 37.56585674)
(-122.32872760, 37.56609869)
```

### lane_610

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_649
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32317940, 37.56260009)
(-122.32329180, 37.56252214)
```

### lane_611

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_84
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32488340, 37.56137303)
(-122.32484020, 37.56140352)
```

### lane_612

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_883
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32346400, 37.56226468)
(-122.32348630, 37.56228041)
```

### lane_613

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_853
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32464720, 37.56670450)
(-122.32481170, 37.56650056)
```

### lane_614

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_317
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33049290, 37.56058133)
(-122.33038100, 37.56055985)
```

### lane_615

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_514
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32206070, 37.56383520)
(-122.32201710, 37.56386355)
```

### lane_616

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_474
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32518030, 37.56734678)
(-122.32506170, 37.56708491)
```

### lane_617

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_225
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32899380, 37.56044537)
(-122.32933050, 37.56023653)
```

### lane_618

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_462
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32511430, 37.55757390)
(-122.32498270, 37.55747712)
```

### lane_619

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_393
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32215570, 37.56431778)
(-122.32189900, 37.56449431)
```

### lane_620

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_355
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32364080, 37.56532671)
(-122.32357290, 37.56526314)
```

### lane_621

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_572
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32275010, 37.56461543)
(-122.32283000, 37.56469319)
```

### lane_622

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_314
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32207160, 37.56414304)
(-122.32212590, 37.56412278)
```

### lane_623

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_270
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32802500, 37.56534974)
(-122.32804270, 37.56536528)
(-122.32806660, 37.56537756)
(-122.32809350, 37.56538483)
(-122.32811980, 37.56538713)
(-122.32815010, 37.56538487)
(-122.32817930, 37.56537802)
(-122.32823490, 37.56535193)
```

### lane_624

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_905
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32309900, 37.56507119)
(-122.32313630, 37.56505389)
(-122.32317720, 37.56504916)
(-122.32321720, 37.56505718)
(-122.32324910, 37.56507636)
```

### lane_625

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_661
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32925420, 37.56035262)
(-122.32916420, 37.56030233)
(-122.32906020, 37.56021715)
(-122.32902570, 37.56017774)
(-122.32898710, 37.56011661)
(-122.32896870, 37.56007722)
```

### lane_626

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_914
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32464720, 37.56670450)
(-122.32467250, 37.56668441)
(-122.32469260, 37.56666091)
(-122.32470770, 37.56663341)
(-122.32471630, 37.56660419)
(-122.32471840, 37.56657264)
(-122.32471440, 37.56654438)
(-122.32468900, 37.56648642)
```

### lane_627

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_228
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32689890, 37.56639456)
(-122.32685060, 37.56635421)
```

### lane_628

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_318
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32223220, 37.55943292)
(-122.32194710, 37.55917388)
```

### lane_629

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_538
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32278540, 37.56459034)
(-122.32269910, 37.56451123)
```

### lane_630

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_184
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32897090, 37.56041805)
(-122.32900160, 37.56039814)
```

### lane_631

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_479
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32754500, 37.56584572)
(-122.32797920, 37.56554752)
```

### lane_632

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_453
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32951720, 37.55996677)
(-122.32927280, 37.56012035)
```

### lane_633

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_310
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32504160, 37.56130998)
(-122.32507560, 37.56128474)
```

### lane_634

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_804
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32867830, 37.56342099)
(-122.32866670, 37.56340950)
(-122.32866400, 37.56339493)
(-122.32866950, 37.56337809)
(-122.32868290, 37.56335907)
```

### lane_635

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_254
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32940810, 37.56237439)
(-122.32944950, 37.56239755)
```

### lane_636

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_278
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32331960, 37.56232641)
(-122.32334500, 37.56236681)
```

### lane_637

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_419
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32806470, 37.55911516)
(-122.32809500, 37.55915348)
(-122.32810360, 37.55917852)
(-122.32810540, 37.55920283)
(-122.32809170, 37.55924839)
(-122.32807740, 37.55926810)
(-122.32805630, 37.55928755)
```

### lane_638

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_366
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32456250, 37.56176935)
(-122.32468820, 37.56188258)
```

### lane_639

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_439
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32553340, 37.55717954)
(-122.32557520, 37.55715149)
(-122.32562740, 37.55713396)
```

### lane_640

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_94
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32748790, 37.56485185)
(-122.32751680, 37.56484209)
(-122.32754620, 37.56484032)
(-122.32757220, 37.56484758)
(-122.32758910, 37.56486152)
```

### lane_641

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_287
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32328390, 37.56504972)
(-122.32311500, 37.56489581)
```

### lane_642

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_491
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32885100, 37.55971022)
(-122.32886930, 37.55978964)
```

### lane_643

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_401
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32180860, 37.56404904)
(-122.32192610, 37.56415671)
```

### lane_644

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_378
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32371810, 37.56070133)
(-122.32384920, 37.56060812)
```

### lane_645

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_642
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32561490, 37.56700291)
(-122.32568830, 37.56696380)
```

### lane_646

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_401
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32189680, 37.56398151)
(-122.32202170, 37.56410101)
```

### lane_647

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_553
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32888100, 37.55940020)
(-122.32884340, 37.55941113)
(-122.32881590, 37.55942988)
(-122.32879940, 37.55945547)
(-122.32879790, 37.55948418)
```

### lane_648

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_321
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32921150, 37.56037990)
(-122.32930250, 37.56041011)
(-122.32944740, 37.56043758)
```

### lane_649

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_817
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32883660, 37.55965139)
(-122.32885100, 37.55971022)
```

### lane_650

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_297
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32308010, 37.56492406)
(-122.32309990, 37.56493916)
(-122.32312360, 37.56495029)
(-122.32315160, 37.56495743)
(-122.32318090, 37.56495959)
(-122.32323830, 37.56495002)
(-122.32329100, 37.56492335)
```

### lane_651

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_58
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32350480, 37.56237897)
(-122.32353780, 37.56235498)
```

### lane_652

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_392
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32753400, 37.56432873)
(-122.32750730, 37.56433969)
(-122.32747560, 37.56434096)
(-122.32744640, 37.56433122)
(-122.32742620, 37.56431334)
```

### lane_653

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_423
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32680460, 37.55907303)
(-122.32728730, 37.55948687)
```

### lane_654

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_231
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32502200, 37.56120751)
(-122.32499130, 37.56122924)
```

### lane_655

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_238
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32892940, 37.55977950)
(-122.32891060, 37.55970076)
```

### lane_656

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_375
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32581750, 37.56689949)
(-122.32591820, 37.56684908)
```

### lane_657

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_894
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32627710, 37.56649629)
(-122.32624590, 37.56647108)
```

### lane_658

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_490
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32645980, 37.56656078)
(-122.32674930, 37.56635852)
```

### lane_659

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_422
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32450200, 37.56150385)
(-122.32433560, 37.56135076)
```

### lane_660

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_528
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32334500, 37.56236681)
(-122.32335080, 37.56238125)
(-122.32335030, 37.56239769)
(-122.32334360, 37.56241181)
(-122.32333040, 37.56242437)
```

### lane_661

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_81
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32460820, 37.56173829)
(-122.32459410, 37.56172510)
```

### lane_662

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_481
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32486900, 37.56695218)
(-122.32495660, 37.56708942)
```

### lane_663

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_296
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32878690, 37.56330269)
(-122.32876810, 37.56328144)
(-122.32876730, 37.56326830)
(-122.32877360, 37.56325620)
```

### lane_664

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_427
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32274870, 37.56284007)
(-122.32257870, 37.56295753)
```

### lane_665

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_424
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32884660, 37.56317559)
(-122.32889840, 37.56312381)
```

### lane_666

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_728
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32941280, 37.56246621)
(-122.32943140, 37.56248177)
(-122.32944020, 37.56250193)
(-122.32943890, 37.56252192)
(-122.32942900, 37.56254066)
```

### lane_667

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_14
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32813240, 37.55933479)
(-122.32812230, 37.55930725)
(-122.32811360, 37.55924830)
(-122.32811230, 37.55913244)
(-122.32809910, 37.55910593)
(-122.32808760, 37.55909558)
```

### lane_668

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_226
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32581390, 37.55718688)
(-122.32806470, 37.55911516)
```

### lane_669

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_564
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32206730, 37.56336338)
(-122.32219460, 37.56327603)
```

### lane_670

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_292
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32647580, 37.56664201)
(-122.32627710, 37.56649629)
```

### lane_671

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_502
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32879490, 37.55958674)
(-122.32880920, 37.55965502)
```

### lane_672

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_604
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32808760, 37.55909558)
(-122.32583740, 37.55716803)
```

### lane_673

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_389
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32202240, 37.56339467)
(-122.32206730, 37.56336338)
```

### lane_674

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_776
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32765440, 37.56483190)
(-122.32757960, 37.56472324)
```

### lane_675

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_555
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32355640, 37.56065168)
(-122.32260540, 37.55978338)
(-122.32237260, 37.55956590)
```

### lane_676

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_146
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32173470, 37.56370621)
(-122.32173710, 37.56373895)
(-122.32172070, 37.56377590)
```

### lane_677

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_736
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32906170, 37.56296574)
(-122.32911250, 37.56291909)
```

### lane_678

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_545
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32252570, 37.56299452)
(-122.32215980, 37.56324724)
```

### lane_679

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_422
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32447490, 37.56152721)
(-122.32430670, 37.56137304)
```

### lane_680

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_717
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32332160, 37.56514176)
(-122.32341290, 37.56522501)
```

### lane_681

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_100
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32768070, 37.56498215)
(-122.32770280, 37.56501061)
```

### lane_682

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_396
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32162410, 37.56367393)
(-122.32177440, 37.56356416)
```

### lane_683

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_387
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32596320, 37.55912516)
(-122.32629840, 37.55889635)
```

### lane_684

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_155
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32249420, 37.56470854)
(-122.32261810, 37.56462461)
```

### lane_685

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_313
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32907190, 37.56288948)
(-122.32901830, 37.56293566)
```

### lane_686

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_766
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32471940, 37.56646304)
(-122.32456490, 37.56621857)
(-122.32448620, 37.56611038)
(-122.32437000, 37.56599652)
(-122.32419930, 37.56584128)
```

### lane_687

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_479
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32752370, 37.56582469)
(-122.32795730, 37.56552626)
```

### lane_688

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_447
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32219460, 37.56327603)
(-122.32255890, 37.56302344)
```

### lane_689

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_256
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32436420, 37.56176123)
(-122.32443290, 37.56170665)
(-122.32445570, 37.56167927)
(-122.32447050, 37.56165214)
(-122.32447790, 37.56162317)
(-122.32447650, 37.56159528)
(-122.32446770, 37.56157167)
(-122.32444990, 37.56154973)
```

### lane_690

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_152
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32871690, 37.55901298)
(-122.32870840, 37.55899166)
(-122.32869590, 37.55897554)
(-122.32867690, 37.55896189)
(-122.32864470, 37.55894872)
(-122.32861720, 37.55894221)
(-122.32856940, 37.55893745)
(-122.32852620, 37.55893806)
(-122.32850500, 37.55894557)
```

### lane_691

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_441
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32206720, 37.56322741)
(-122.32198990, 37.56315687)
```

### lane_692

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_560
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32812510, 37.55927091)
(-122.32830000, 37.55914373)
```

### lane_693

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_818
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.33061440, 37.56078097)
(-122.33065920, 37.56073534)
(-122.33067800, 37.56069771)
(-122.33067910, 37.56067742)
(-122.33067350, 37.56065921)
(-122.33066100, 37.56064335)
(-122.33064440, 37.56063282)
```

### lane_694

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_198
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32480800, 37.56182962)
(-122.32466290, 37.56170033)
```

### lane_695

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_789
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32889480, 37.55964001)
(-122.32887940, 37.55957675)
```

### lane_696

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_232
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32866030, 37.55918898)
(-122.32870060, 37.55918237)
(-122.32872540, 37.55917254)
(-122.32874200, 37.55915672)
(-122.32874540, 37.55913763)
```

### lane_697

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_543
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32684150, 37.55994759)
(-122.32669870, 37.56004650)
```

### lane_698

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_376
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32716510, 37.56421063)
(-122.32728860, 37.56438583)
```

### lane_699

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_128
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32486270, 37.56115722)
(-122.32494830, 37.56122710)
```

### lane_700

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_501
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32579360, 37.56687355)
(-122.32580940, 37.56686238)
(-122.32581950, 37.56684939)
(-122.32582690, 37.56681499)
(-122.32581330, 37.56677692)
(-122.32578230, 37.56673990)
```

### lane_701

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_195
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32870580, 37.55909564)
(-122.32871650, 37.55914180)
```

### lane_702

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_376
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32712310, 37.56422660)
(-122.32725490, 37.56440470)
```

### lane_703

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_72
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32540920, 37.56100950)
(-122.32507030, 37.56124425)
```

### lane_704

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_370
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32764420, 37.55999433)
(-122.32764130, 37.55995724)
(-122.32762740, 37.55988748)
(-122.32760790, 37.55981496)
(-122.32758840, 37.55976312)
```

### lane_705

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_213
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32999970, 37.56137753)
(-122.33004740, 37.56132026)
```

### lane_706

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_656
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32840010, 37.55907111)
(-122.32846600, 37.55902097)
```

### lane_707

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_502
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32882200, 37.55958374)
(-122.32883660, 37.55965139)
```

### lane_708

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_389
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32204710, 37.56341202)
(-122.32209070, 37.56338177)
```

### lane_709

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_651
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32479380, 37.56646813)
(-122.32475830, 37.56649115)
(-122.32473330, 37.56650001)
(-122.32470800, 37.56649904)
(-122.32468900, 37.56648642)
```

### lane_710

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_409
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32891060, 37.55970076)
(-122.32889480, 37.55964001)
```

### lane_711

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_741
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32357580, 37.56537580)
(-122.32366570, 37.56545830)
```

### lane_712

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_356
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32545320, 37.55724058)
(-122.32553340, 37.55717954)
```

### lane_713

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_346
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32964090, 37.56202658)
(-122.32957820, 37.56225232)
(-122.32953130, 37.56236729)
```

### lane_714

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_418
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32392350, 37.56205327)
(-122.32399150, 37.56201317)
```

### lane_715

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_508
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32982970, 37.56199004)
(-122.32974390, 37.56197834)
```

### lane_716

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_449
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32884230, 37.55942370)
(-122.32883220, 37.55937979)
```

### lane_717

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_464
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32597890, 37.56054486)
(-122.32589480, 37.56060282)
```

### lane_718

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_250
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32197800, 37.56346000)
(-122.32204710, 37.56341202)
```

### lane_719

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_337
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32885020, 37.55958057)
(-122.32882660, 37.55948052)
```

### lane_720

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_288
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32486740, 37.56677408)
(-122.32481820, 37.56669800)
```

### lane_721

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_153
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32598160, 37.56631470)
(-122.32618200, 37.56650365)
```

### lane_722

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_420
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32484360, 37.55738628)
(-122.32475230, 37.55732693)
```

### lane_723

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_852
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32730770, 37.56605287)
(-122.32730020, 37.56604049)
(-122.32729980, 37.56602674)
(-122.32730730, 37.56601164)
(-122.32732010, 37.56600021)
```

### lane_724

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_562
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32283010, 37.56283753)
(-122.32305290, 37.56268214)
```

### lane_725

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_695
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32543060, 37.55722015)
(-122.32512900, 37.55744285)
```

### lane_726

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_197
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.33053730, 37.56081515)
(-122.33010670, 37.56121181)
(-122.33001600, 37.56130452)
```

### lane_727

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_312
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32389570, 37.56579996)
(-122.32386290, 37.56582199)
(-122.32383170, 37.56582884)
(-122.32381970, 37.56583709)
(-122.32336710, 37.56615082)
(-122.32332230, 37.56619611)
```

### lane_728

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_498
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32219500, 37.55950213)
(-122.32216620, 37.55947451)
```

### lane_729

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_369
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32558380, 37.55707333)
(-122.32556150, 37.55711287)
(-122.32551180, 37.55715732)
```

### lane_730

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_321
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32916460, 37.56040937)
(-122.32927790, 37.56043889)
(-122.32943820, 37.56046800)
```

### lane_731

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_244
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32329100, 37.56492335)
(-122.32334220, 37.56488677)
```

### lane_732

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_311
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32835110, 37.56540804)
(-122.32841830, 37.56540249)
(-122.32865140, 37.56542774)
```

### lane_733

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_353
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32377550, 37.56527817)
(-122.32371160, 37.56532437)
```

### lane_734

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_619
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32756330, 37.56435883)
(-122.32758790, 37.56434375)
```

### lane_735

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_796
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32897500, 37.56024074)
(-122.32897480, 37.56026845)
(-122.32896450, 37.56029320)
(-122.32894070, 37.56032106)
(-122.32890800, 37.56034530)
```

### lane_736

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_424
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32886820, 37.56318544)
(-122.32890080, 37.56316342)
(-122.32892470, 37.56314066)
```

### lane_737

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_869
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32805380, 37.56532866)
(-122.32796240, 37.56522360)
(-122.32781280, 37.56504062)
```

### lane_738

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_438
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32319450, 37.56236958)
(-122.32325290, 37.56241347)
```

### lane_739

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_531
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32247670, 37.56431284)
(-122.32245220, 37.56428315)
(-122.32244230, 37.56424857)
(-122.32245030, 37.56421517)
(-122.32247350, 37.56418994)
```

### lane_740

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_874
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32536320, 37.56699428)
(-122.32523850, 37.56706000)
```

### lane_741

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_482
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32433030, 37.56165028)
(-122.32434920, 37.56167324)
(-122.32435640, 37.56169439)
(-122.32435340, 37.56171612)
(-122.32433770, 37.56173521)
```

### lane_742

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_375
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32583700, 37.56692287)
(-122.32593770, 37.56687344)
```

### lane_743

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_500
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32559130, 37.55704691)
(-122.32558380, 37.55707333)
```

### lane_744

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_148
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32682820, 37.56630659)
(-122.32701910, 37.56617269)
```

### lane_745

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_524
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33058870, 37.56076385)
(-122.33053730, 37.56081515)
```

### lane_746

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_586
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32593790, 37.56064393)
(-122.32602280, 37.56058519)
```

### lane_747

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_304
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32679140, 37.56629645)
(-122.32672520, 37.56633949)
```

### lane_748

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_34
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32903230, 37.56279922)
(-122.32906930, 37.56283321)
```

### lane_749

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_598
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32570710, 37.56698702)
(-122.32580150, 37.56694036)
```

### lane_750

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_475
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32463750, 37.56154729)
(-122.32453180, 37.56162829)
(-122.32450550, 37.56165635)
(-122.32448440, 37.56168894)
(-122.32447260, 37.56172606)
(-122.32447290, 37.56175604)
(-122.32448210, 37.56178339)
(-122.32450280, 37.56181028)
```

### lane_751

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_160
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32944950, 37.56239755)
(-122.32948700, 37.56242041)
(-122.32949280, 37.56243203)
(-122.32949090, 37.56244290)
```

### lane_752

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_219
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32718380, 37.55986395)
(-122.32726980, 37.55981629)
```

### lane_753

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_743
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32176450, 37.55906021)
(-122.32161710, 37.55893333)
```

### lane_754

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_705
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32361580, 37.56081160)
(-122.32358960, 37.56078918)
(-122.32357150, 37.56078111)
(-122.32355080, 37.56078102)
(-122.32353030, 37.56079070)
(-122.32351710, 37.56080802)
(-122.32351600, 37.56082702)
(-122.32352530, 37.56084459)
(-122.32354590, 37.56086430)
```

### lane_755

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_540
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32471660, 37.56698961)
(-122.32478700, 37.56694333)
```

### lane_756

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_544
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32636540, 37.55881634)
(-122.32627820, 37.55887544)
```

### lane_757

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_53
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32440900, 37.56158509)
(-122.32443490, 37.56160710)
(-122.32445380, 37.56161490)
(-122.32447500, 37.56161381)
(-122.32449670, 37.56160215)
(-122.32450890, 37.56158518)
(-122.32450960, 37.56156695)
(-122.32450010, 37.56155030)
(-122.32447490, 37.56152721)
```

### lane_758

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_618
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32563240, 37.56689379)
(-122.32556440, 37.56694128)
```

### lane_759

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_768
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32481820, 37.56669800)
(-122.32480360, 37.56668043)
(-122.32478150, 37.56666401)
(-122.32475670, 37.56665303)
(-122.32473130, 37.56664718)
(-122.32470490, 37.56664587)
(-122.32467690, 37.56664958)
(-122.32464910, 37.56665912)
(-122.32462810, 37.56667162)
```

### lane_760

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_323
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32682860, 37.56619111)
(-122.32684920, 37.56620635)
(-122.32687350, 37.56621759)
(-122.32690030, 37.56622451)
(-122.32693030, 37.56622705)
(-122.32698730, 37.56621846)
(-122.32704030, 37.56619296)
```

### lane_761

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_290
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32308010, 37.56492406)
(-122.32324910, 37.56507636)
```

### lane_762

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_252
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32464720, 37.56670450)
(-122.32467980, 37.56669053)
(-122.32471490, 37.56668838)
(-122.32474760, 37.56669876)
(-122.32476870, 37.56671810)
```

### lane_763

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_96
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32805630, 37.55928755)
(-122.32771240, 37.55953543)
(-122.32760140, 37.55959788)
```

### lane_764

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_316
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32337860, 37.56246316)
(-122.32341160, 37.56244062)
```

### lane_765

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_549
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32871890, 37.55945678)
(-122.32875700, 37.55944678)
(-122.32878600, 37.55942953)
(-122.32880270, 37.55940579)
(-122.32880390, 37.55938317)
```

### lane_766

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_305
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32527000, 37.56711032)
(-122.32522980, 37.56713244)
```

### lane_767

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_225
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32897090, 37.56041805)
(-122.32904460, 37.56037542)
(-122.32929070, 37.56021245)
```

### lane_768

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_333
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32879790, 37.55948418)
(-122.32882200, 37.55958374)
```

### lane_769

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_338
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32664230, 37.56015450)
(-122.32602280, 37.56058519)
```

### lane_770

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_681
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32371160, 37.56532437)
(-122.32367080, 37.56535992)
(-122.32365110, 37.56539190)
(-122.32364820, 37.56542882)
(-122.32366570, 37.56545830)
```

### lane_771

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_559
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32996490, 37.56055681)
(-122.33016940, 37.56059103)
```

### lane_772

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_357
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32872900, 37.56323156)
(-122.32867300, 37.56329004)
```

### lane_773

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_268
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32507570, 37.55760269)
(-122.32512680, 37.55764265)
```

### lane_774

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_805
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32867830, 37.56342099)
(-122.32864200, 37.56340538)
(-122.32861020, 37.56339996)
(-122.32858000, 37.56340465)
(-122.32855890, 37.56341854)
```

### lane_775

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_300
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32890940, 37.56008473)
(-122.32892760, 37.56016211)
```

### lane_776

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_652
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32230490, 37.55960724)
(-122.32219500, 37.55950213)
```

### lane_777

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_198
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32477980, 37.56184949)
(-122.32463480, 37.56171956)
```

### lane_778

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_319
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32963830, 37.56043568)
(-122.32945630, 37.56040495)
```

### lane_779

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_238
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32890000, 37.55978430)
(-122.32888060, 37.55970541)
```

### lane_780

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_557
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32399110, 37.56124577)
(-122.32414210, 37.56135471)
(-122.32423890, 37.56142982)
```

### lane_781

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_532
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32354100, 37.56528357)
(-122.32344840, 37.56520000)
```

### lane_782

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_542
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32215980, 37.56324724)
(-122.32213140, 37.56326059)
(-122.32209580, 37.56326551)
(-122.32206550, 37.56326025)
(-122.32203760, 37.56324418)
```

### lane_783

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_282
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.33077610, 37.56057665)
(-122.33073610, 37.56061280)
(-122.33070610, 37.56063082)
(-122.33067360, 37.56063802)
(-122.33064440, 37.56063282)
```

### lane_784

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_452
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32692790, 37.55989241)
(-122.32684150, 37.55994759)
```

### lane_785

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_355
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32361040, 37.56534843)
(-122.32354100, 37.56528357)
```

### lane_786

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_66
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32312990, 37.56256232)
(-122.32301600, 37.56265530)
```

### lane_787

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_301
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32676450, 37.56010982)
(-122.32690710, 37.56001122)
```

### lane_788

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_217
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32638930, 37.55883534)
(-122.32640870, 37.55881935)
(-122.32642520, 37.55879768)
(-122.32643470, 37.55877517)
(-122.32643820, 37.55875158)
(-122.32643600, 37.55872947)
(-122.32642740, 37.55870507)
(-122.32641390, 37.55868386)
(-122.32639320, 37.55866276)
```

### lane_789

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_687
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32773830, 37.56429004)
(-122.32780750, 37.56424303)
```

### lane_790

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_242
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32639320, 37.55866276)
(-122.32536050, 37.55777712)
(-122.32515990, 37.55760935)
```

### lane_791

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_173
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32355720, 37.56230788)
(-122.32359390, 37.56228111)
```

### lane_792

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_840
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32878690, 37.56330269)
(-122.32875030, 37.56328345)
(-122.32872170, 37.56327596)
(-122.32869350, 37.56327813)
(-122.32867300, 37.56329004)
```

### lane_793

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_623
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32169750, 37.56379302)
(-122.32162850, 37.56381739)
```

### lane_794

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_1
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32882660, 37.55948052)
(-122.32881270, 37.55942364)
```

### lane_795

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_382
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32538580, 37.56089831)
(-122.32541750, 37.56094065)
(-122.32543550, 37.56095660)
(-122.32546050, 37.56096420)
(-122.32548370, 37.56095802)
```

### lane_796

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_333
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32877020, 37.55948780)
(-122.32879490, 37.55958674)
```

### lane_797

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_235
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32242510, 37.56414714)
(-122.32240540, 37.56416423)
(-122.32239040, 37.56418588)
(-122.32238230, 37.56420814)
(-122.32238000, 37.56423435)
(-122.32238450, 37.56426038)
(-122.32239500, 37.56428529)
(-122.32241170, 37.56430976)
(-122.32243400, 37.56433277)
```

### lane_798

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_236
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32359390, 37.56228111)
(-122.32392350, 37.56205327)
```

### lane_799

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_830
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32461510, 37.56664876)
(-122.32457260, 37.56668140)
(-122.32454080, 37.56669309)
(-122.32425570, 37.56689067)
```

### lane_800

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_283
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32412700, 37.56582366)
(-122.32410760, 37.56579810)
(-122.32410040, 37.56576599)
(-122.32410860, 37.56573691)
(-122.32413160, 37.56571182)
```

### lane_801

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_316
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32339730, 37.56248166)
(-122.32343030, 37.56245861)
```

### lane_802

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_509
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32877830, 37.55886698)
(-122.32850500, 37.55894557)
```

### lane_803

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_404
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32211110, 37.56422872)
(-122.32208140, 37.56420222)
```

### lane_804

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_548
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33064200, 37.56050232)
(-122.33070530, 37.56044677)
```

### lane_805

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_391
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32354030, 37.56251078)
(-122.32347590, 37.56245540)
```

### lane_806

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_322
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32513730, 37.56133182)
(-122.32510920, 37.56131122)
(-122.32509570, 37.56129544)
(-122.32509290, 37.56128062)
(-122.32510210, 37.56126620)
```

### lane_807

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_178
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32334500, 37.56236681)
(-122.32336170, 37.56238729)
(-122.32338320, 37.56240019)
(-122.32340620, 37.56240344)
(-122.32342640, 37.56239714)
```

### lane_808

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_284
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32806980, 37.56400541)
(-122.32809090, 37.56398550)
```

### lane_809

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_318
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32216620, 37.55947451)
(-122.32188670, 37.55921584)
```

### lane_810

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_107
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32785420, 37.56502171)
(-122.32780700, 37.56496316)
```

### lane_811

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_406
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.33004740, 37.56132026)
(-122.33010750, 37.56125512)
(-122.33019040, 37.56117446)
(-122.33056100, 37.56083087)
```

### lane_812

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_465
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32813240, 37.55933479)
(-122.32811510, 37.55929488)
(-122.32811680, 37.55928140)
(-122.32812510, 37.55927091)
```

### lane_813

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_398
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32967220, 37.56190863)
(-122.32964090, 37.56202658)
```

### lane_814

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_401
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32184670, 37.56401139)
(-122.32197140, 37.56412878)
```

### lane_815

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_147
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32934210, 37.56285470)
(-122.32927400, 37.56281966)
```

### lane_816

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_600
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32215980, 37.56324724)
(-122.32203510, 37.56333693)
```

### lane_817

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_80
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32829740, 37.56552765)
(-122.32808870, 37.56530161)
```

### lane_818

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_344
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32373050, 37.56540914)
(-122.32364080, 37.56532671)
```

### lane_819

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_325
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32564110, 37.56690748)
(-122.32556440, 37.56694128)
```

### lane_820

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_409
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32888060, 37.55970541)
(-122.32886580, 37.55964638)
```

### lane_821

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_23
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32813190, 37.56412083)
(-122.32808640, 37.56407771)
```

### lane_822

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_345
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32429020, 37.56147616)
(-122.32440900, 37.56158509)
```

### lane_823

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_348
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32998450, 37.56128584)
(-122.32993550, 37.56134333)
```

### lane_824

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_703
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32469370, 37.56167942)
(-122.32450200, 37.56150385)
```

### lane_825

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_349
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32574430, 37.56676399)
(-122.32579710, 37.56682086)
(-122.32583210, 37.56684488)
(-122.32585590, 37.56685356)
(-122.32587770, 37.56685668)
(-122.32589980, 37.56685498)
(-122.32591820, 37.56684908)
```

### lane_826

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_372
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32927400, 37.56281966)
(-122.32924050, 37.56280445)
(-122.32921190, 37.56279802)
(-122.32918590, 37.56279983)
(-122.32916400, 37.56281055)
```

### lane_827

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_193
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32821380, 37.56555324)
(-122.32832580, 37.56567428)
(-122.32849520, 37.56584138)
(-122.32875320, 37.56608075)
```

### lane_828

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_354
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32929300, 37.56032725)
(-122.32927470, 37.56030985)
(-122.32927490, 37.56028551)
(-122.32929270, 37.56026205)
(-122.32933050, 37.56023653)
```

### lane_829

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_555
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32348990, 37.56069714)
(-122.32249990, 37.55979241)
(-122.32230490, 37.55960724)
```

### lane_830

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_279
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32993500, 37.56146162)
(-122.32999970, 37.56137753)
```

### lane_831

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_342
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32266210, 37.56453571)
(-122.32275010, 37.56461543)
```

### lane_832

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_673
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32591320, 37.56062263)
(-122.32558680, 37.56084874)
```

### lane_833

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_470
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32363510, 37.56529444)
(-122.32361970, 37.56531126)
(-122.32361070, 37.56532909)
(-122.32360740, 37.56536720)
(-122.32361390, 37.56539059)
(-122.32362650, 37.56541413)
(-122.32366570, 37.56545830)
```

### lane_834

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_747
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32718020, 37.56594953)
(-122.32722340, 37.56598842)
(-122.32725260, 37.56600442)
(-122.32728900, 37.56601014)
(-122.32732010, 37.56600021)
```

### lane_835

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_684
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32875470, 37.55904856)
(-122.32874630, 37.55900854)
```

### lane_836

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_316
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32335440, 37.56244613)
(-122.32338770, 37.56242317)
```

### lane_837

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_343
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32283000, 37.56469319)
(-122.32308010, 37.56492406)
```

### lane_838

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_301
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32674340, 37.56008446)
(-122.32688620, 37.55998549)
```

### lane_839

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_925
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32661520, 37.56004249)
(-122.32665630, 37.56007654)
(-122.32668380, 37.56009021)
(-122.32671560, 37.56009414)
(-122.32674340, 37.56008446)
```

### lane_840

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_132
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32990460, 37.56144804)
(-122.32981890, 37.56157693)
(-122.32976810, 37.56166427)
(-122.32971550, 37.56178310)
(-122.32967220, 37.56190863)
```

### lane_841

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_487
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32804160, 37.56550411)
(-122.32807340, 37.56549395)
(-122.32809260, 37.56549516)
(-122.32811240, 37.56550110)
(-122.32814380, 37.56552135)
(-122.32818200, 37.56556368)
```

### lane_842

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_214
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32866710, 37.55906011)
(-122.32867820, 37.55910005)
```

### lane_843

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_898
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32345040, 37.56072702)
(-122.32347200, 37.56074255)
(-122.32350350, 37.56075536)
(-122.32353810, 37.56076134)
(-122.32357350, 37.56076091)
(-122.32361010, 37.56075440)
(-122.32364470, 37.56074282)
(-122.32371810, 37.56070133)
```

### lane_844

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_471
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32837110, 37.55904556)
(-122.32827060, 37.55911691)
```

### lane_845

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_472
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32871760, 37.56331497)
(-122.32877360, 37.56325620)
```

### lane_846

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_888
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32577140, 37.56684480)
(-122.32573640, 37.56686274)
```

### lane_847

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_400
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32185430, 37.56376586)
(-122.32182230, 37.56373900)
```

### lane_848

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_505
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32729900, 37.56597930)
(-122.32752370, 37.56582469)
```

### lane_849

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_530
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32697160, 37.55989567)
(-122.32694930, 37.55990933)
```

### lane_850

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_892
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32840010, 37.55907111)
(-122.32841970, 37.55906030)
(-122.32845870, 37.55905256)
(-122.32848080, 37.55904076)
```

### lane_851

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_236
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32361430, 37.56229956)
(-122.32394250, 37.56207188)
```

### lane_852

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_161
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32882000, 37.56603603)
(-122.32855020, 37.56578510)
(-122.32843330, 37.56567053)
(-122.32829740, 37.56552765)
```

### lane_853

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_324
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33056100, 37.56083087)
(-122.33061440, 37.56078097)
```

### lane_854

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_488
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32589230, 37.56682318)
(-122.32624120, 37.56665650)
```

### lane_855

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_136
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.33036930, 37.56059157)
(-122.33043890, 37.56059389)
(-122.33051040, 37.56057914)
(-122.33057830, 37.56054850)
(-122.33064200, 37.56050232)
```

### lane_856

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_70
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32187760, 37.56339347)
(-122.32171510, 37.56350713)
```

### lane_857

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_310
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32506930, 37.56133182)
(-122.32510240, 37.56130732)
```

### lane_858

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_318
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32219670, 37.55945528)
(-122.32191570, 37.55919758)
```

### lane_859

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_452
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32697320, 37.55993080)
(-122.32688620, 37.55998549)
```

### lane_860

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_886
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32459410, 37.56172510)
(-122.32456740, 37.56170575)
(-122.32455350, 37.56170512)
(-122.32454130, 37.56171038)
(-122.32453320, 37.56171944)
(-122.32453110, 37.56173151)
(-122.32453530, 37.56174210)
(-122.32454880, 37.56175663)
```

### lane_861

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_608
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32638930, 37.55883534)
(-122.32642320, 37.55882013)
(-122.32646360, 37.55881605)
(-122.32650280, 37.55882472)
(-122.32653380, 37.55884392)
```

### lane_862

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_129
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32890800, 37.56034530)
(-122.32879980, 37.56041395)
```

### lane_863

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_617
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32626000, 37.56668396)
(-122.32648000, 37.56658024)
```

### lane_864

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_299
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32870710, 37.55922270)
(-122.32871730, 37.55926920)
```

### lane_865

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_670
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32999190, 37.56046380)
(-122.32964720, 37.56040651)
```

### lane_866

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_441
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32203760, 37.56324418)
(-122.32196020, 37.56317343)
```

### lane_867

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_490
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32648000, 37.56658024)
(-122.32677240, 37.56637803)
```

### lane_868

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_517
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32212590, 37.56412278)
(-122.32214730, 37.56411756)
(-122.32216960, 37.56411767)
(-122.32218900, 37.56412304)
(-122.32220480, 37.56413325)
```

### lane_869

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_491
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32882300, 37.55971367)
(-122.32884040, 37.55979262)
```

### lane_870

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_675
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33016940, 37.56059103)
(-122.33035940, 37.56062202)
```

### lane_871

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_489
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32436420, 37.56176123)
(-122.32446440, 37.56169009)
(-122.32449590, 37.56165886)
(-122.32451800, 37.56162665)
(-122.32453060, 37.56159139)
(-122.32453130, 37.56155806)
(-122.32452080, 37.56152753)
(-122.32450200, 37.56150385)
```

### lane_872

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_149
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32751200, 37.56475498)
(-122.32758910, 37.56486152)
```

### lane_873

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_861
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32860380, 37.55862523)
(-122.32862480, 37.55882166)
```

### lane_874

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_558
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32924560, 37.56018483)
(-122.32893290, 37.56037385)
```

### lane_875

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_498
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32216600, 37.55951986)
(-122.32213860, 37.55949358)
```

### lane_876

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_782
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32518030, 37.56734678)
(-122.32515830, 37.56731207)
(-122.32515660, 37.56727189)
(-122.32517660, 37.56723185)
(-122.32521670, 37.56719873)
```

### lane_877

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_245
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32351760, 37.56233620)
(-122.32355720, 37.56230788)
```

### lane_878

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_488
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32591820, 37.56684908)
(-122.32626000, 37.56668396)
```

### lane_879

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_207
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32561640, 37.56086709)
(-122.32555190, 37.56090975)
```

### lane_880

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_331
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32700090, 37.55980230)
(-122.32703010, 37.55984335)
(-122.32704460, 37.55985733)
(-122.32706840, 37.55986646)
(-122.32709100, 37.55986279)
```

### lane_881

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_426
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32715320, 37.56600837)
(-122.32697330, 37.56613256)
```

### lane_882

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_498
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32226220, 37.55946189)
(-122.32223220, 37.55943292)
```

### lane_883

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_724
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32918620, 37.56279046)
(-122.32916400, 37.56281055)
```

### lane_884

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_204
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32867300, 37.56329004)
(-122.32863820, 37.56333381)
```

### lane_885

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_748
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32504530, 37.56705797)
(-122.32495960, 37.56691986)
```

### lane_886

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_201
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32868480, 37.55901875)
(-122.32869560, 37.55905682)
```

### lane_887

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_450
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32635370, 37.55868982)
(-122.32639050, 37.55872130)
```

### lane_888

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_364
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33018850, 37.56052734)
(-122.32998260, 37.56049318)
```

### lane_889

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_151
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32279840, 37.56389204)
(-122.32242510, 37.56414714)
```

### lane_890

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_660
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32755420, 37.55977037)
(-122.32757620, 37.55982230)
(-122.32759620, 37.55989058)
(-122.32760560, 37.55993260)
(-122.32761250, 37.55999547)
```

### lane_891

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_201
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32865580, 37.55902457)
(-122.32866710, 37.55906011)
```

### lane_892

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_815
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.33059990, 37.56061356)
(-122.33058730, 37.56060471)
(-122.33057970, 37.56059276)
(-122.33058030, 37.56056490)
(-122.33059800, 37.56053904)
(-122.33064200, 37.56050232)
```

### lane_893

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_759
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32344750, 37.56238339)
(-122.32348330, 37.56236006)
```

### lane_894

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_384
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32993550, 37.56134333)
(-122.32987690, 37.56142830)
```

### lane_895

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_200
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32548370, 37.56095802)
(-122.32555190, 37.56090975)
```

### lane_896

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_521
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32883470, 37.55921290)
(-122.32878400, 37.55921945)
(-122.32876890, 37.55921418)
(-122.32876030, 37.55920304)
```

### lane_897

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_172
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32274270, 37.56531716)
(-122.32305570, 37.56510124)
```

### lane_898

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_720
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32736780, 37.55955846)
(-122.32737660, 37.55957306)
(-122.32738140, 37.55959284)
(-122.32737610, 37.55964297)
(-122.32735030, 37.55968207)
(-122.32731480, 37.55971042)
```

### lane_899

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_200
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32550730, 37.56097951)
(-122.32557540, 37.56093097)
```

### lane_900

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_563
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32699560, 37.56615229)
(-122.32677910, 37.56626892)
```

### lane_901

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_200
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32552770, 37.56099808)
(-122.32559550, 37.56095034)
```

### lane_902

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_581
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32621990, 37.56649060)
(-122.32628560, 37.56654559)
(-122.32634220, 37.56657279)
(-122.32637430, 37.56657938)
(-122.32640540, 37.56657964)
(-122.32643540, 37.56657321)
(-122.32645980, 37.56656078)
```

### lane_903

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_197
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.33051530, 37.56079957)
(-122.33006930, 37.56120278)
(-122.32998450, 37.56128584)
```

### lane_904

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_300
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32893780, 37.56008178)
(-122.32895600, 37.56015896)
```

### lane_905

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_504
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32197140, 37.56412878)
(-122.32199100, 37.56414180)
(-122.32201670, 37.56414921)
(-122.32204390, 37.56414962)
(-122.32207160, 37.56414304)
```

### lane_906

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_642
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32563490, 37.56702525)
(-122.32570710, 37.56698702)
```

### lane_907

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_675
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33017940, 37.56056074)
(-122.33036930, 37.56059157)
```

### lane_908

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_505
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32732010, 37.56600021)
(-122.32754500, 37.56584572)
```

### lane_909

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_269
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32604630, 37.56060694)
(-122.32666360, 37.56017959)
```

### lane_910

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_195
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32867820, 37.55910005)
(-122.32868910, 37.55914513)
```

### lane_911

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_414
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32868340, 37.55881868)
(-122.32866290, 37.55862378)
```

### lane_912

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_845
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32440900, 37.56158509)
(-122.32443330, 37.56160249)
(-122.32446210, 37.56161484)
(-122.32449360, 37.56162186)
(-122.32453040, 37.56162351)
(-122.32456870, 37.56161863)
(-122.32460330, 37.56160854)
(-122.32463530, 37.56159403)
(-122.32466730, 37.56157381)
```

### lane_913

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_236
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32363400, 37.56231675)
(-122.32396110, 37.56209013)
```

### lane_914

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_555
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32351760, 37.56067700)
(-122.32253660, 37.55978104)
(-122.32233540, 37.55958922)
```

### lane_915

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_189
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32617960, 37.56659562)
(-122.32607670, 37.56664395)
(-122.32585050, 37.56676305)
```

### lane_916

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_793
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32191570, 37.55919758)
(-122.32176450, 37.55906021)
```

### lane_917

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_196
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33014160, 37.56140782)
(-122.33006670, 37.56136703)
```

### lane_918

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_101
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32680530, 37.56628679)
(-122.32679140, 37.56629645)
```

### lane_919

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_565
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32198990, 37.56315687)
(-122.32187240, 37.56304952)
```

### lane_920

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_445
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32503570, 37.56732310)
(-122.32506240, 37.56731542)
(-122.32509440, 37.56731914)
(-122.32512390, 37.56733311)
(-122.32515710, 37.56736027)
```

### lane_921

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_276
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32347590, 37.56245540)
(-122.32343750, 37.56242796)
(-122.32339990, 37.56241381)
(-122.32336250, 37.56241241)
(-122.32333040, 37.56242437)
```

### lane_922

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_338
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32661810, 37.56013309)
(-122.32599810, 37.56056379)
```

### lane_923

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_189
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32615220, 37.56657104)
(-122.32583000, 37.56674129)
```

### lane_924

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_105
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32773210, 37.56499719)
(-122.32778040, 37.56505761)
```

### lane_925

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_868
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32484020, 37.56140352)
(-122.32463750, 37.56154729)
```

### lane_926

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_338
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32659760, 37.56011649)
(-122.32597890, 37.56054486)
```

### lane_927

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_837
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32409820, 37.56568024)
(-122.32406550, 37.56569472)
(-122.32402830, 37.56569784)
(-122.32399230, 37.56568955)
(-122.32396120, 37.56567027)
```

### lane_928

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_328
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32799480, 37.56545828)
(-122.32793370, 37.56550484)
```

### lane_929

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_329
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32901830, 37.56293566)
(-122.32895010, 37.56300075)
```

### lane_930

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_170
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33099340, 37.56038268)
(-122.33077610, 37.56057665)
```

### lane_931

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_243
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32413160, 37.56571182)
(-122.32462550, 37.56537080)
```

### lane_932

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_191
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32862480, 37.55882166)
(-122.32868480, 37.55901875)
```

### lane_933

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_207
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32558680, 37.56084874)
(-122.32552770, 37.56088960)
```

### lane_934

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_139
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32892970, 37.55960123)
(-122.32888260, 37.55960799)
(-122.32885670, 37.55961724)
(-122.32884040, 37.55963185)
(-122.32883660, 37.55965139)
```

### lane_935

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_138
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32727620, 37.56595895)
(-122.32717620, 37.56602801)
```

### lane_936

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_674
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32177440, 37.56356416)
(-122.32195260, 37.56344243)
```

### lane_937

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_189
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32621340, 37.56662659)
(-122.32609930, 37.56666899)
(-122.32587030, 37.56679132)
```

### lane_938

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_832
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32882720, 37.56044143)
(-122.32872020, 37.56051327)
(-122.32865760, 37.56056104)
```

### lane_939

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_518
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32758840, 37.55976312)
(-122.32744740, 37.55957180)
```

### lane_940

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_188
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32515760, 37.55745888)
(-122.32545320, 37.55724058)
```

### lane_941

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_673
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32589480, 37.56060282)
(-122.32556440, 37.56083080)
```

### lane_942

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_485
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32681640, 37.56637258)
(-122.32687020, 37.56641801)
```

### lane_943

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_413
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32810350, 37.55925253)
(-122.32805630, 37.55928755)
```

### lane_944

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_607
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32736780, 37.55955846)
(-122.32738060, 37.55956988)
```

### lane_945

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_97
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32766410, 37.56507452)
(-122.32769260, 37.56506239)
(-122.32771530, 37.56505850)
(-122.32773640, 37.56506179)
(-122.32775150, 37.56507227)
```

### lane_946

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_271
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32925420, 37.56035262)
(-122.32921000, 37.56033846)
(-122.32916980, 37.56033024)
(-122.32912860, 37.56032615)
(-122.32908510, 37.56032655)
(-122.32904410, 37.56033157)
(-122.32900440, 37.56034119)
(-122.32896520, 37.56035620)
(-122.32893290, 37.56037385)
```

### lane_947

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_327
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32933050, 37.56023653)
(-122.32938670, 37.56020077)
```

### lane_948

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_185
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32341160, 37.56244062)
(-122.32344930, 37.56241571)
```

### lane_949

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_186
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32512680, 37.55764265)
(-122.32527640, 37.55776689)
(-122.32635370, 37.55868982)
```

### lane_950

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_214
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32869560, 37.55905682)
(-122.32870580, 37.55909564)
```

### lane_951

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_187
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32960590, 37.56244009)
(-122.32956350, 37.56242606)
(-122.32953400, 37.56242266)
(-122.32950860, 37.56242811)
(-122.32949090, 37.56244290)
```

### lane_952

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_440
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32681440, 37.56631623)
(-122.32682820, 37.56630659)
```

### lane_953

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_440
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32683590, 37.56633428)
(-122.32684920, 37.56632527)
```

### lane_954

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_456
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32164640, 37.55928038)
(-122.32171700, 37.55922447)
(-122.32173700, 37.55920136)
(-122.32175260, 37.55917436)
(-122.32175950, 37.55915022)
(-122.32175900, 37.55912219)
(-122.32175080, 37.55910002)
(-122.32173370, 37.55907913)
```

### lane_955

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_812
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32305290, 37.56268214)
(-122.32317940, 37.56260009)
```

### lane_956

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_183
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32529560, 37.56715346)
(-122.32543470, 37.56707755)
```

### lane_957

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_265
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32509290, 37.55746999)
(-122.32507370, 37.55749711)
(-122.32506880, 37.55754567)
(-122.32507550, 37.55757039)
(-122.32508960, 37.55759700)
(-122.32512680, 37.55764265)
```

### lane_958

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_219
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32714960, 37.55983219)
(-122.32724210, 37.55978299)
```

### lane_959

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_449
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32881270, 37.55942364)
(-122.32880390, 37.55938317)
```

### lane_960

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_141
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32946280, 37.56037547)
(-122.32939270, 37.56036346)
(-122.32929300, 37.56032725)
```

### lane_961

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_150
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32876300, 37.55908443)
(-122.32875470, 37.55904856)
```

### lane_962

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_846
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32738060, 37.55956988)
(-122.32740090, 37.55958960)
```

### lane_963

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_701
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32760140, 37.55959788)
(-122.32756360, 37.55960925)
(-122.32752130, 37.55960815)
(-122.32748050, 37.55959458)
(-122.32744740, 37.55957180)
```

### lane_964

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_903
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32324300, 37.56248401)
(-122.32312990, 37.56256232)
```

### lane_965

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_299
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32873320, 37.55921266)
(-122.32874590, 37.55926558)
```

### lane_966

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_177
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33070530, 37.56044677)
(-122.33094780, 37.56024254)
```

### lane_967

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_54
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32185900, 37.55923586)
(-122.32183820, 37.55921775)
(-122.32182250, 37.55921011)
(-122.32180420, 37.55920960)
(-122.32178810, 37.55921666)
(-122.32177690, 37.55922977)
(-122.32177480, 37.55924671)
(-122.32178110, 37.55926051)
(-122.32179890, 37.55927873)
```

### lane_968

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_436
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32912260, 37.56284584)
(-122.32907190, 37.56288948)
```

### lane_969

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_298
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32464470, 37.56651331)
(-122.32465700, 37.56652637)
(-122.32467250, 37.56653475)
(-122.32469210, 37.56653972)
(-122.32471450, 37.56654037)
(-122.32475730, 37.56653004)
(-122.32481170, 37.56650056)
```

### lane_970

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_611
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32394300, 37.56105066)
(-122.32383800, 37.56096311)
(-122.32364250, 37.56078972)
```

### lane_971

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_176
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32877830, 37.55886698)
(-122.32875390, 37.55887349)
(-122.32873030, 37.55888525)
(-122.32871080, 37.55890096)
(-122.32869490, 37.55892101)
(-122.32868560, 37.55894018)
(-122.32867930, 37.55896816)
(-122.32868480, 37.55901875)
```

### lane_972

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_732
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32148520, 37.55903927)
(-122.32161560, 37.55916205)
```

### lane_973

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_9
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32865400, 37.55946693)
(-122.32871890, 37.55945678)
```

### lane_974

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_175
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32747750, 37.56456230)
(-122.32735390, 37.56435200)
```

### lane_975

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_175
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32751150, 37.56454734)
(-122.32738810, 37.56433366)
```

### lane_976

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_848
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32555570, 37.56686232)
(-122.32556860, 37.56687941)
(-122.32558780, 37.56689453)
(-122.32561100, 37.56690555)
(-122.32564060, 37.56691279)
(-122.32566950, 37.56691448)
(-122.32570010, 37.56691128)
(-122.32575850, 37.56689132)
```

### lane_977

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_336
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32326070, 37.56490015)
(-122.32322470, 37.56493762)
(-122.32321350, 37.56496127)
(-122.32320870, 37.56498465)
(-122.32320980, 37.56500990)
(-122.32321730, 37.56503446)
(-122.32323090, 37.56505730)
(-122.32324910, 37.56507636)
```

### lane_978

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_437
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32795730, 37.56552626)
(-122.32801800, 37.56548206)
```

### lane_979

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_192
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32324910, 37.56507636)
(-122.32332160, 37.56514176)
```

### lane_980

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_173
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32359710, 37.56234334)
(-122.32363400, 37.56231675)
```

### lane_981

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_411
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32495530, 37.56718414)
(-122.32465050, 37.56738834)
```

### lane_982

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_577
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32345040, 37.56072702)
(-122.32347430, 37.56074771)
(-122.32349210, 37.56075610)
(-122.32351280, 37.56075632)
(-122.32353200, 37.56074732)
(-122.32354450, 37.56073116)
(-122.32354590, 37.56071343)
(-122.32353840, 37.56069800)
(-122.32351760, 37.56067700)
```

### lane_983

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_586
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32596140, 37.56066565)
(-122.32604630, 37.56060694)
```

### lane_984

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_172
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32277200, 37.56534346)
(-122.32308390, 37.56512856)
```

### lane_985

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_169
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32181150, 37.56308469)
(-122.32193040, 37.56319240)
```

### lane_986

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_36
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32531270, 37.56747183)
(-122.32518030, 37.56734678)
```

### lane_987

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_148
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32684920, 37.56632527)
(-122.32704030, 37.56619296)
```

### lane_988

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_168
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32242510, 37.56414714)
(-122.32222620, 37.56427010)
```

### lane_989

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_824
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32624590, 37.56647108)
(-122.32603860, 37.56627629)
```

### lane_990

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_167
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32684130, 37.55904866)
(-122.32677860, 37.55899556)
```

### lane_991

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_215
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32208140, 37.56420222)
(-122.32206410, 37.56418488)
(-122.32205650, 37.56416941)
(-122.32205920, 37.56415302)
(-122.32207160, 37.56414304)
```

### lane_992

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_574
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32220970, 37.56437012)
(-122.32228090, 37.56432024)
```

### lane_993

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_165
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32174200, 37.56353898)
(-122.32158790, 37.56364659)
```

### lane_994

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_45
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32396120, 37.56567027)
(-122.32370040, 37.56543134)
```

### lane_995

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_327
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32929070, 37.56021245)
(-122.32935080, 37.56017597)
```

### lane_996

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_575
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32390660, 37.56116179)
(-122.32399110, 37.56124577)
```

### lane_997

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_138
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32725380, 37.56593950)
(-122.32715320, 37.56600837)
```

### lane_998

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_166
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32586610, 37.56049500)
(-122.32591830, 37.56053532)
```

### lane_999

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_159
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32179890, 37.55927873)
(-122.32214210, 37.55958809)
(-122.32242900, 37.55983847)
(-122.32342160, 37.56074698)
```

### lane_1000

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_185
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32338770, 37.56242317)
(-122.32342640, 37.56239714)
```

### lane_1001

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_157
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32491770, 37.56685363)
(-122.32486740, 37.56677408)
```

### lane_1002

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_183
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32532390, 37.56719618)
(-122.32546710, 37.56711529)
```

### lane_1003

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_157
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32495670, 37.56683696)
(-122.32490570, 37.56675710)
```

### lane_1004

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_525
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32498000, 37.56144209)
(-122.32501450, 37.56147170)
```

### lane_1005

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_320
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32789620, 37.56496648)
(-122.32797060, 37.56493438)
```

### lane_1006

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_149
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32754300, 37.56473952)
(-122.32761860, 37.56484678)
```

### lane_1007

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_154
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.33060720, 37.56047563)
(-122.33055990, 37.56052233)
(-122.33054660, 37.56054283)
(-122.33053730, 37.56056786)
(-122.33053560, 37.56059088)
(-122.33054140, 37.56061348)
(-122.33055290, 37.56063127)
(-122.33057120, 37.56064655)
```

### lane_1008

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_634
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32473280, 37.56749440)
(-122.32503570, 37.56732310)
```

### lane_1009

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_150
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32873460, 37.55908985)
(-122.32872590, 37.55905289)
```

### lane_1010

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_613
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32911250, 37.56291909)
(-122.32916100, 37.56287481)
```

### lane_1011

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_144
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32896870, 37.56007722)
(-122.32891980, 37.55986843)
```

### lane_1012

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_620
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32335720, 37.56511553)
(-122.32328390, 37.56504972)
```

### lane_1013

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_144
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32899820, 37.56007326)
(-122.32894920, 37.55986456)
```

### lane_1014

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_884
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32503570, 37.56732310)
(-122.32521670, 37.56719873)
```

### lane_1015

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_145
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32877510, 37.55938637)
(-122.32878320, 37.55942361)
```

### lane_1016

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_145
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32874590, 37.55938964)
(-122.32875390, 37.55942401)
```

### lane_1017

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_130
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32399150, 37.56201317)
(-122.32410410, 37.56194047)
(-122.32436420, 37.56176123)
```

### lane_1018

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_140
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32533320, 37.56085003)
(-122.32538580, 37.56089831)
```

### lane_1019

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_573
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32837160, 37.56525910)
(-122.32851710, 37.56515900)
```

### lane_1020

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_248
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32804160, 37.56550411)
(-122.32835110, 37.56540804)
```

### lane_1021

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_583
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32571910, 37.55710437)
(-122.32566400, 37.55709959)
(-122.32561870, 37.55710298)
```

### lane_1022

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_881
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32409330, 37.56590896)
(-122.32432810, 37.56612390)
(-122.32437840, 37.56617586)
(-122.32458710, 37.56650377)
(-122.32461600, 37.56652917)
```

### lane_1023

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_658
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32490100, 37.56144979)
(-122.32494530, 37.56141925)
```

### lane_1024

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_142
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32883470, 37.55921290)
(-122.32879130, 37.55922022)
(-122.32876710, 37.55922955)
(-122.32874960, 37.55924566)
(-122.32874590, 37.55926558)
```

### lane_1025

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_550
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32454880, 37.56175663)
(-122.32456250, 37.56176935)
```

### lane_1026

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_143
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32644870, 37.56666424)
(-122.32638460, 37.56661605)
(-122.32634960, 37.56659896)
(-122.32631740, 37.56658825)
(-122.32627940, 37.56658142)
(-122.32624450, 37.56658069)
(-122.32621020, 37.56658562)
(-122.32617960, 37.56659562)
```

### lane_1027

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_179
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32158790, 37.56364659)
(-122.32126020, 37.56387256)
```

### lane_1028

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_179
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32155080, 37.56363241)
(-122.32149390, 37.56365986)
(-122.32122870, 37.56384503)
```

### lane_1029

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_180
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32989550, 37.56135901)
(-122.32993180, 37.56136854)
(-122.32997380, 37.56136511)
(-122.33001450, 37.56134792)
(-122.33004740, 37.56132026)
```

### lane_1030

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_135
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32325290, 37.56241347)
(-122.32326590, 37.56242993)
(-122.32326830, 37.56244802)
(-122.32326030, 37.56246781)
(-122.32324300, 37.56248401)
```

### lane_1031

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_130
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32401200, 37.56203395)
(-122.32438520, 37.56178119)
```

### lane_1032

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_134
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32906930, 37.56283321)
(-122.32908030, 37.56284735)
(-122.32908430, 37.56286235)
(-122.32908120, 37.56287748)
(-122.32907190, 37.56288948)
```

### lane_1033

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_679
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32331000, 37.56486519)
(-122.32326070, 37.56490015)
```

### lane_1034

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_202
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32175970, 37.56368453)
(-122.32171340, 37.56365095)
(-122.32166900, 37.56363410)
(-122.32162380, 37.56363273)
(-122.32158790, 37.56364659)
```

### lane_1035

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_652
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32237260, 37.55956590)
(-122.32226220, 37.55946189)
```

### lane_1036

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_262
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32903100, 37.56020456)
(-122.32901630, 37.56015066)
```

### lane_1037

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_27
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32851950, 37.56330443)
(-122.32856800, 37.56333189)
```

### lane_1038

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_261
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32827620, 37.56379889)
(-122.32833290, 37.56373429)
```

### lane_1039

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_260
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32269910, 37.56451123)
(-122.32247670, 37.56431284)
```

### lane_1040

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_33
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32913870, 37.56271503)
(-122.32917160, 37.56273840)
```

### lane_1041

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_611
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32391510, 37.56107030)
(-122.32361580, 37.56081160)
```

### lane_1042

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_260
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32272890, 37.56449220)
(-122.32251190, 37.56429573)
```

### lane_1043

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_935
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32547840, 37.56705367)
(-122.32561490, 37.56700291)
```

### lane_1044

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_133
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32225380, 37.56429571)
(-122.32218510, 37.56434427)
```

### lane_1045

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_126
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32301320, 37.56504751)
(-122.32269280, 37.56526953)
```

### lane_1046

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_519
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32821000, 37.56532672)
(-122.32818560, 37.56534924)
(-122.32817020, 37.56537265)
(-122.32816080, 37.56539802)
(-122.32815730, 37.56542928)
(-122.32816170, 37.56546213)
(-122.32817330, 37.56549387)
(-122.32821380, 37.56555324)
```

### lane_1047

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_692
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32548620, 37.56759261)
(-122.32538170, 37.56749774)
```

### lane_1048

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_30
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32626000, 37.56668396)
(-122.32645980, 37.56656078)
```

### lane_1049

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_598
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32568830, 37.56696380)
(-122.32578210, 37.56691727)
```

### lane_1050

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_133
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32222620, 37.56427010)
(-122.32215570, 37.56431778)
```

### lane_1051

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_784
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32731960, 37.56436950)
(-122.32733880, 37.56438844)
(-122.32736260, 37.56440101)
(-122.32739180, 37.56440853)
(-122.32742440, 37.56441008)
(-122.32745860, 37.56440543)
(-122.32749110, 37.56439571)
(-122.32756330, 37.56435883)
```

### lane_1052

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_131
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32744740, 37.55957180)
(-122.32741850, 37.55954484)
```

### lane_1053

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_130
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32403070, 37.56205241)
(-122.32440420, 37.56179756)
```

### lane_1054

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_129
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32893290, 37.56037385)
(-122.32882720, 37.56044143)
```

### lane_1055

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_127
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32927400, 37.56281966)
(-122.32926470, 37.56281123)
(-122.32926180, 37.56279672)
(-122.32926750, 37.56278270)
(-122.32927920, 37.56276944)
```

### lane_1056

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_91
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32801800, 37.56548206)
(-122.32807480, 37.56543233)
(-122.32810230, 37.56538748)
(-122.32810800, 37.56536286)
(-122.32810720, 37.56534097)
(-122.32810040, 37.56531976)
(-122.32808870, 37.56530161)
```

### lane_1057

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_206
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32740090, 37.55958960)
(-122.32755420, 37.55977037)
```

### lane_1058

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_565
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32196020, 37.56317343)
(-122.32184130, 37.56306647)
```

### lane_1059

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_397
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32942900, 37.56254066)
(-122.32935130, 37.56263186)
(-122.32923620, 37.56274391)
```

### lane_1060

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_756
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32170900, 37.56388170)
(-122.32181190, 37.56397997)
```

### lane_1061

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_332
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32243400, 37.56433277)
(-122.32266210, 37.56453571)
```

### lane_1062

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_126
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32303660, 37.56507613)
(-122.32271850, 37.56529587)
```

### lane_1063

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_125
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32846600, 37.55902097)
(-122.32853510, 37.55897100)
```

### lane_1064

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_121
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32345040, 37.56072702)
(-122.32347540, 37.56074426)
(-122.32348730, 37.56074424)
(-122.32349880, 37.56073884)
(-122.32350630, 37.56072887)
(-122.32350680, 37.56071828)
(-122.32348990, 37.56069714)
```

### lane_1065

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_380
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32342160, 37.56236156)
(-122.32340110, 37.56237507)
```

### lane_1066

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_125
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32848080, 37.55904076)
(-122.32852270, 37.55901354)
(-122.32855570, 37.55899885)
```

### lane_1067

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_665
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32477120, 37.56121451)
(-122.32484510, 37.56127726)
```

### lane_1068

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_123
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32393750, 37.56584015)
(-122.32396100, 37.56582128)
(-122.32397730, 37.56580178)
(-122.32399490, 37.56575731)
(-122.32399540, 37.56573545)
(-122.32398960, 37.56571090)
(-122.32397810, 37.56568933)
(-122.32396120, 37.56567027)
```

### lane_1069

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_124
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.33052570, 37.56062615)
(-122.33055170, 37.56065218)
(-122.33056610, 37.56067326)
(-122.33057560, 37.56069078)
(-122.33058130, 37.56071654)
(-122.33057990, 37.56073472)
(-122.33056980, 37.56076510)
(-122.33053730, 37.56081515)
```

### lane_1070

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_616
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32897500, 37.56024074)
(-122.32898750, 37.56026081)
(-122.32901460, 37.56028693)
(-122.32908910, 37.56033725)
(-122.32914070, 37.56036169)
(-122.32921150, 37.56037990)
```

### lane_1071

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_301
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32678360, 37.56012990)
(-122.32692630, 37.56003260)
```

### lane_1072

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_729
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32812430, 37.56395358)
(-122.32823670, 37.56384393)
```

### lane_1073

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_564
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32209070, 37.56338177)
(-122.32221790, 37.56329522)
```

### lane_1074

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_731
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32591830, 37.56053532)
(-122.32595600, 37.56057337)
(-122.32597470, 37.56058598)
(-122.32600000, 37.56059175)
(-122.32602280, 37.56058519)
```

### lane_1075

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_566
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32129200, 37.56390215)
(-122.32162410, 37.56367393)
```

### lane_1076

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_643
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32917160, 37.56273840)
(-122.32920870, 37.56276662)
(-122.32923150, 37.56277710)
(-122.32925770, 37.56277910)
(-122.32927920, 37.56276944)
```

### lane_1077

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_567
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32307400, 37.56504932)
(-122.32303660, 37.56507613)
```

### lane_1078

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_371
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32888100, 37.55940020)
(-122.32884910, 37.55940429)
(-122.32882980, 37.55940297)
(-122.32881280, 37.55939565)
(-122.32880390, 37.55938317)
```

### lane_1079

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_568
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32495960, 37.56691986)
(-122.32491770, 37.56685363)
```

### lane_1080

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_266
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32741850, 37.55954484)
(-122.32740170, 37.55953073)
```

### lane_1081

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_395
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32866030, 37.55918898)
(-122.32868700, 37.55918719)
(-122.32870800, 37.55919049)
(-122.32872420, 37.55919908)
(-122.32873320, 37.55921266)
```

### lane_1082

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_930
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32555190, 37.56090975)
(-122.32561640, 37.56086709)
```

### lane_1083

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_568
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32499910, 37.56690344)
(-122.32495670, 37.56683696)
```

### lane_1084

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_570
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32357540, 37.56084402)
(-122.32364790, 37.56090893)
(-122.32387460, 37.56112973)
```

### lane_1085

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_879
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32543470, 37.56707755)
(-122.32547840, 37.56705367)
```

### lane_1086

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_843
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32185900, 37.55923586)
(-122.32183730, 37.55922084)
(-122.32181150, 37.55921086)
(-122.32178140, 37.55920588)
(-122.32175060, 37.55920642)
(-122.32171850, 37.55921224)
(-122.32168640, 37.55922318)
(-122.32162270, 37.55925927)
```

### lane_1087

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_570
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32350860, 37.56088975)
(-122.32358190, 37.56095423)
(-122.32381120, 37.56117122)
```

### lane_1088

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_931
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32540920, 37.56100950)
(-122.32548370, 37.56095802)
```

### lane_1089

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_224
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32409820, 37.56568024)
(-122.32391360, 37.56581729)
```

### lane_1090

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_515
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32440900, 37.56158509)
(-122.32442500, 37.56159728)
```

### lane_1091

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_486
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32201620, 37.56395486)
(-122.32212020, 37.56405317)
```

### lane_1092

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_574
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32223180, 37.56439408)
(-122.32230740, 37.56434249)
```

### lane_1093

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_575
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32387740, 37.56118198)
(-122.32396210, 37.56126629)
```

### lane_1094

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_718
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32152080, 37.55940906)
(-122.32167120, 37.55930252)
```

### lane_1095

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_575
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32384340, 37.56120147)
(-122.32393110, 37.56128696)
```

### lane_1096

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_703
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32466290, 37.56170033)
(-122.32447490, 37.56152721)
```

### lane_1097

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_576
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32707930, 37.55967217)
(-122.32713240, 37.55972528)
```

### lane_1098

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_579
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32719900, 37.56604827)
(-122.32729900, 37.56597930)
```

### lane_1099

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_579
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32722000, 37.56606858)
(-122.32732010, 37.56600021)
```

### lane_1100

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_499
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32862480, 37.55882166)
(-122.32864040, 37.55885792)
(-122.32865630, 37.55887437)
(-122.32867780, 37.55888857)
(-122.32870090, 37.55889820)
(-122.32872960, 37.55890471)
(-122.32878750, 37.55890397)
```

### lane_1101

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_434
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32273410, 37.56300116)
(-122.32296530, 37.56320801)
```

### lane_1102

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_580
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32739760, 37.55974848)
(-122.32761940, 37.55962198)
```

### lane_1103

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_589
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32536000, 37.56751527)
(-122.32531270, 37.56747183)
```

### lane_1104

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_582
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32869150, 37.56059028)
(-122.32882640, 37.56050266)
(-122.32897090, 37.56041805)
```

### lane_1105

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_752
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32498270, 37.55747712)
(-122.32484360, 37.55738628)
```

### lane_1106

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_582
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32872080, 37.56061832)
(-122.32885140, 37.56052915)
(-122.32899380, 37.56044537)
```

### lane_1107

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_621
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32547840, 37.56705367)
(-122.32559440, 37.56697816)
```

### lane_1108

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_585
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32460280, 37.56151587)
(-122.32457950, 37.56152563)
(-122.32455160, 37.56152677)
(-122.32452520, 37.56151927)
(-122.32450200, 37.56150385)
```

### lane_1109

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_930
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32557540, 37.56093097)
(-122.32564220, 37.56088615)
```

### lane_1110

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_551
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32895900, 37.56306397)
(-122.32899430, 37.56303016)
```

### lane_1111

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_207
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32556440, 37.56083080)
(-122.32550790, 37.56087109)
```

### lane_1112

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_587
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32944740, 37.56043758)
(-122.32962930, 37.56046943)
```

### lane_1113

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_762
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32368490, 37.56066229)
(-122.32355150, 37.56074005)
(-122.32350640, 37.56078059)
(-122.32348890, 37.56081212)
(-122.32348460, 37.56083982)
(-122.32349060, 37.56086565)
(-122.32350860, 37.56088975)
```

### lane_1114

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_532
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32357290, 37.56526314)
(-122.32347880, 37.56517947)
```

### lane_1115

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_587
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32943820, 37.56046800)
(-122.32962130, 37.56050047)
```

### lane_1116

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_588
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32788140, 37.56415754)
(-122.32799460, 37.56407274)
```

### lane_1117

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_569
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32900160, 37.56039814)
(-122.32903060, 37.56037953)
```

### lane_1118

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_272
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32884040, 37.55979262)
(-122.32885990, 37.55987504)
```

### lane_1119

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_402
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32965890, 37.56245851)
(-122.32960590, 37.56244009)
```

### lane_1120

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_589
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32538170, 37.56749774)
(-122.32533600, 37.56745669)
```

### lane_1121

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_375
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32579360, 37.56687355)
(-122.32589230, 37.56682318)
```

### lane_1122

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_688
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32408860, 37.56585065)
(-122.32412870, 37.56588716)
```

### lane_1123

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_590
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32530150, 37.56087926)
(-122.32535210, 37.56092593)
```

### lane_1124

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_636
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32785420, 37.56502171)
(-122.32784950, 37.56500850)
(-122.32785590, 37.56499179)
(-122.32787090, 37.56497891)
(-122.32789620, 37.56496648)
```

### lane_1125

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_488
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32593770, 37.56687344)
(-122.32627800, 37.56670923)
```

### lane_1126

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_732
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32154870, 37.55899558)
(-122.32167830, 37.55911962)
```

### lane_1127

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_591
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32362290, 37.56464972)
(-122.32331000, 37.56486519)
```

### lane_1128

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_559
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32997370, 37.56052670)
(-122.33017940, 37.56056074)
```

### lane_1129

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_71
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32507030, 37.56124425)
(-122.32540920, 37.56100950)
```

### lane_1130

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_911
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32364250, 37.56078972)
(-122.32351760, 37.56067700)
```

### lane_1131

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_520
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32938670, 37.56020077)
(-122.32960970, 37.56005908)
```

### lane_1132

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_335
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32344840, 37.56520000)
(-122.32335720, 37.56511553)
```

### lane_1133

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_591
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32358980, 37.56462304)
(-122.32327690, 37.56484134)
```

### lane_1134

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_365
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32421330, 37.56145007)
(-122.32426520, 37.56149688)
```

### lane_1135

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_592
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32569530, 37.56681432)
(-122.32560920, 37.56686198)
```

### lane_1136

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_594
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32570610, 37.55713351)
(-122.32573310, 37.55713938)
(-122.32577530, 37.55715756)
(-122.32581390, 37.55718688)
```

### lane_1137

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_537
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32279690, 37.56280770)
(-122.32274870, 37.56284007)
```

### lane_1138

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_595
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32555570, 37.56686232)
(-122.32557330, 37.56688941)
(-122.32558060, 37.56691004)
(-122.32557660, 37.56692983)
(-122.32556440, 37.56694128)
```

### lane_1139

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_384
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32996790, 37.56136061)
(-122.32990460, 37.56144804)
```

### lane_1140

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_689
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32416910, 37.56586282)
(-122.32412700, 37.56582366)
```

### lane_1141

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_598
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32566660, 37.56693912)
(-122.32575850, 37.56689132)
```

### lane_1142

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_599
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32495000, 37.55750970)
(-122.32498740, 37.55752426)
(-122.32503290, 37.55752552)
(-122.32507780, 37.55751307)
(-122.32512000, 37.55748790)
```

### lane_1143

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_84
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32485460, 37.56134297)
(-122.32481040, 37.56137361)
```

### lane_1144

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_373
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32927920, 37.56276944)
(-122.32939390, 37.56265681)
(-122.32943670, 37.56260960)
(-122.32947450, 37.56255992)
```

### lane_1145

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_644
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32877360, 37.56325620)
(-122.32884660, 37.56317559)
```

### lane_1146

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_601
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32517200, 37.56136029)
(-122.32513730, 37.56133182)
```

### lane_1147

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_602
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32551320, 37.56081462)
(-122.32554770, 37.56085242)
(-122.32556670, 37.56086677)
(-122.32559330, 37.56087363)
(-122.32561640, 37.56086709)
```

### lane_1148

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_603
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32856800, 37.56333189)
(-122.32858370, 37.56334810)
(-122.32858730, 37.56336942)
(-122.32857820, 37.56339388)
(-122.32855890, 37.56341854)
```

### lane_1149

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_141
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32945630, 37.56040495)
(-122.32937540, 37.56039229)
(-122.32933070, 37.56038141)
(-122.32925420, 37.56035262)
```

### lane_1150

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_606
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33036930, 37.56059157)
(-122.33048080, 37.56061302)
```

### lane_1151

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_605
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32368160, 37.56076497)
(-122.32367490, 37.56075190)
(-122.32367840, 37.56073543)
(-122.32369230, 37.56071953)
(-122.32371810, 37.56070133)
```

### lane_1152

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_704
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32655460, 37.55999196)
(-122.32661520, 37.56004249)
```

### lane_1153

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_607
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32734610, 37.55957675)
(-122.32735610, 37.55958597)
```

### lane_1154

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_41
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32920630, 37.56016208)
(-122.32913670, 37.56019718)
(-122.32910490, 37.56020527)
(-122.32907370, 37.56020743)
(-122.32904280, 37.56020297)
(-122.32901680, 37.56019207)
(-122.32899690, 37.56017489)
(-122.32898680, 37.56015465)
```

### lane_1155

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_159
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32176540, 37.55930202)
(-122.32242420, 37.55989498)
(-122.32338450, 37.56077397)
```

### lane_1156

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_611
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32397390, 37.56102706)
(-122.32368160, 37.56076497)
```

### lane_1157

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_609
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32738420, 37.56612752)
(-122.32730770, 37.56605287)
```

### lane_1158

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_610
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32242510, 37.56414714)
(-122.32238680, 37.56416524)
(-122.32234120, 37.56417119)
(-122.32229630, 37.56416232)
(-122.32226230, 37.56414127)
```

### lane_1159

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_613
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32913900, 37.56293784)
(-122.32918580, 37.56289534)
```

### lane_1160

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_638
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32194950, 37.56455179)
(-122.32220970, 37.56437012)
```

### lane_1161

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_733
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32677240, 37.56637803)
(-122.32679590, 37.56636777)
(-122.32681640, 37.56637258)
```

### lane_1162

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_615
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32554740, 37.56684777)
(-122.32555570, 37.56686232)
```

### lane_1163

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_417
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32515990, 37.55760935)
(-122.32511430, 37.55757390)
```

### lane_1164

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_293
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32680300, 37.55984243)
(-122.32686090, 37.55989059)
```

### lane_1165

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_678
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32545890, 37.56093725)
(-122.32538440, 37.56098882)
```

### lane_1166

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_418
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32394250, 37.56207188)
(-122.32401200, 37.56203395)
```

### lane_1167

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_383
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32460280, 37.56151587)
(-122.32433770, 37.56173521)
```

### lane_1168

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_624
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32647580, 37.56664201)
(-122.32646490, 37.56662689)
(-122.32646190, 37.56661100)
(-122.32646770, 37.56659288)
(-122.32648000, 37.56658024)
```

### lane_1169

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_210
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32583740, 37.55716803)
(-122.32581720, 37.55715009)
(-122.32577150, 37.55712157)
(-122.32571910, 37.55710437)
```

### lane_1170

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_714
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32494830, 37.56122710)
(-122.32495790, 37.56123882)
(-122.32496160, 37.56125401)
(-122.32495860, 37.56126925)
(-122.32494930, 37.56128442)
(-122.32492240, 37.56130627)
(-122.32485460, 37.56134297)
```

### lane_1171

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_625
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32672520, 37.56633949)
(-122.32643780, 37.56654035)
```

### lane_1172

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_367
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32762480, 37.55975209)
(-122.32759870, 37.55969232)
(-122.32759340, 37.55966591)
(-122.32759940, 37.55964127)
(-122.32761940, 37.55962198)
```

### lane_1173

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_626
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32796120, 37.56404367)
(-122.32785190, 37.56412690)
```

### lane_1174

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_153
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32601110, 37.56629516)
(-122.32621990, 37.56649060)
```

### lane_1175

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_359
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32326780, 37.56250530)
(-122.32335440, 37.56244613)
```

### lane_1176

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_627
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32342640, 37.56239714)
(-122.32344750, 37.56238339)
```

### lane_1177

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_377
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32724210, 37.55978299)
(-122.32733590, 37.55973357)
```

### lane_1178

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_628
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33038100, 37.56055985)
(-122.33018850, 37.56052734)
```

### lane_1179

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_629
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32700090, 37.55980230)
(-122.32704090, 37.55986591)
(-122.32705980, 37.55988605)
(-122.32709060, 37.55989928)
(-122.32710740, 37.55989948)
(-122.32712300, 37.55989487)
```

### lane_1180

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_678
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32548370, 37.56095802)
(-122.32540920, 37.56100950)
```

### lane_1181

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_31
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32877500, 37.56297653)
(-122.32884990, 37.56302893)
```

### lane_1182

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_630
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32933780, 37.56242628)
(-122.32941280, 37.56246621)
```

### lane_1183

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_631
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32855570, 37.55899885)
(-122.32858110, 37.55899620)
(-122.32860630, 37.55899854)
(-122.32863820, 37.55901258)
(-122.32868690, 37.55906268)
(-122.32870580, 37.55909564)
```

### lane_1184

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_878
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32677240, 37.56637803)
(-122.32683590, 37.56633428)
```

### lane_1185

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_696
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32827060, 37.55911691)
(-122.32822440, 37.55912843)
(-122.32816720, 37.55912867)
(-122.32812270, 37.55911588)
(-122.32808760, 37.55909558)
```

### lane_1186

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_632
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32230490, 37.55960724)
(-122.32216600, 37.55951986)
```

### lane_1187

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_633
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32336600, 37.56623650)
(-122.32393750, 37.56584015)
```

### lane_1188

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_634
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32471450, 37.56746404)
(-122.32501680, 37.56729186)
```

### lane_1189

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_686
- 锚点（3 个，依次单击后 Enter）：
```text
(-122.32583740, 37.55716803)
(-122.32580770, 37.55713371)
(-122.32576990, 37.55706952)
```

### lane_1190

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_635
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32512000, 37.55748790)
(-122.32515760, 37.55745888)
```

### lane_1191

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_757
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32481820, 37.56669800)
(-122.32475070, 37.56658491)
```

### lane_1192

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_637
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32481010, 37.55742000)
(-122.32495000, 37.55750970)
```

### lane_1193

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_706
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32460820, 37.56173829)
(-122.32458130, 37.56171554)
(-122.32456480, 37.56170723)
(-122.32454380, 37.56170528)
(-122.32452330, 37.56171296)
(-122.32450880, 37.56172855)
(-122.32450500, 37.56174770)
(-122.32451270, 37.56176746)
(-122.32453370, 37.56178933)
```

### lane_1194

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_638
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32197300, 37.56457573)
(-122.32223180, 37.56439408)
```

### lane_1195

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_639
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32767780, 37.56416291)
(-122.32769390, 37.56418633)
(-122.32769990, 37.56420433)
(-122.32769690, 37.56422402)
(-122.32768400, 37.56423785)
```

### lane_1196

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_640
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32305570, 37.56510124)
(-122.32309900, 37.56507119)
```

### lane_1197

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_641
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32529160, 37.56748714)
(-122.32533970, 37.56752958)
```

### lane_1198

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_838
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32884990, 37.56302893)
(-122.32888740, 37.56304755)
(-122.32892710, 37.56305388)
(-122.32896490, 37.56304768)
(-122.32899430, 37.56303016)
```

### lane_1199

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_641
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32526940, 37.56750478)
(-122.32531370, 37.56754383)
```

### lane_1200

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_697
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32276820, 37.56297781)
(-122.32275080, 37.56295335)
(-122.32274670, 37.56292395)
(-122.32275710, 37.56289553)
(-122.32278140, 37.56287082)
```

### lane_1201

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_814
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32758840, 37.55976312)
(-122.32757400, 37.55973634)
(-122.32755070, 37.55971176)
(-122.32752240, 37.55969326)
(-122.32748960, 37.55968039)
(-122.32745390, 37.55967378)
(-122.32741530, 37.55967394)
(-122.32737770, 37.55968136)
(-122.32734650, 37.55969402)
```

### lane_1202

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_645
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32476870, 37.56671810)
(-122.32481540, 37.56679110)
```

### lane_1203

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_645
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32473050, 37.56673478)
(-122.32477510, 37.56680530)
```

### lane_1204

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_867
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32671920, 37.56006299)
(-122.32661810, 37.56013309)
```

### lane_1205

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_446
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32726280, 37.55950253)
(-122.32734610, 37.55957675)
```

### lane_1206

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_646
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32576990, 37.55706952)
(-122.32574840, 37.55703470)
```

### lane_1207

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_745
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32697320, 37.55993080)
(-122.32699410, 37.55991781)
```

### lane_1208

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_647
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32775440, 37.56419319)
(-122.32768400, 37.56423785)
```

### lane_1209

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_211
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32345040, 37.56072702)
(-122.32348640, 37.56075850)
(-122.32351470, 37.56077247)
(-122.32354610, 37.56077360)
(-122.32357530, 37.56076094)
(-122.32359540, 37.56073671)
(-122.32359880, 37.56070908)
(-122.32358700, 37.56068290)
(-122.32355640, 37.56065168)
```

### lane_1210

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_649
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32315600, 37.56258317)
(-122.32326780, 37.56250530)
```

### lane_1211

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_650
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32556440, 37.56694128)
(-122.32544040, 37.56700735)
```

### lane_1212

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_650
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32553500, 37.56690323)
(-122.32541000, 37.56696940)
```

### lane_1213

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_653
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32393750, 37.56584015)
(-122.32413160, 37.56571182)
```

### lane_1214

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_92
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32399110, 37.56124577)
(-122.32421330, 37.56145007)
```

### lane_1215

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_847
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32826540, 37.56521868)
(-122.32829320, 37.56524768)
(-122.32831800, 37.56526241)
(-122.32834650, 37.56526704)
(-122.32837160, 37.56525910)
```

### lane_1216

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_381
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32203510, 37.56333693)
(-122.32198740, 37.56336996)
```

### lane_1217

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_688
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32405350, 37.56587332)
(-122.32409330, 37.56590896)
```

### lane_1218

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_654
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32641510, 37.56652094)
(-122.32617960, 37.56659562)
```

### lane_1219

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_649
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32319860, 37.56261886)
(-122.32331100, 37.56254076)
```

### lane_1220

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_655
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32512900, 37.55744285)
(-122.32509290, 37.55746999)
```

### lane_1221

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_111
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32739920, 37.56459823)
(-122.32751200, 37.56475498)
```

### lane_1222

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_657
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32685060, 37.56635421)
(-122.32682000, 37.56633523)
(-122.32678700, 37.56632620)
(-122.32675420, 37.56632744)
(-122.32672520, 37.56633949)
```

### lane_1223

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_659
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32228090, 37.56432024)
(-122.32231720, 37.56430414)
(-122.32235860, 37.56430097)
(-122.32240010, 37.56431109)
(-122.32243400, 37.56433277)
```

### lane_1224

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_95
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32725490, 37.56440470)
(-122.32739920, 37.56459823)
```

### lane_1225

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_708
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32778330, 37.56422252)
(-122.32788140, 37.56415754)
```

### lane_1226

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_658
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32487050, 37.56142932)
(-122.32491390, 37.56139830)
```

### lane_1227

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_660
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32752010, 37.55977425)
(-122.32754450, 37.55982889)
(-122.32757140, 37.55993654)
(-122.32757980, 37.55999783)
```

### lane_1228

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_662
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32813240, 37.55933479)
(-122.32811860, 37.55930505)
(-122.32810180, 37.55928850)
(-122.32807860, 37.55928140)
(-122.32805630, 37.55928755)
```

### lane_1229

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_664
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32889840, 37.56312381)
(-122.32895900, 37.56306397)
```

### lane_1230

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_492
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32871690, 37.55901298)
(-122.32871480, 37.55897530)
(-122.32872720, 37.55894210)
(-122.32875210, 37.55891750)
(-122.32878750, 37.55890397)
```

### lane_1231

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_664
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32892470, 37.56314066)
(-122.32898760, 37.56308069)
```

### lane_1232

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_558
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32920630, 37.56016208)
(-122.32890800, 37.56034530)
```

### lane_1233

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_918
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32507560, 37.56128474)
(-122.32510210, 37.56126620)
```

### lane_1234

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_460
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32182940, 37.56378510)
(-122.32192020, 37.56386823)
```

### lane_1235

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_668
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32175970, 37.56368453)
(-122.32173840, 37.56365441)
(-122.32173490, 37.56362292)
(-122.32174810, 37.56358993)
(-122.32177440, 37.56356416)
```

### lane_1236

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_669
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32907360, 37.56303324)
(-122.32905870, 37.56301902)
(-122.32905020, 37.56300046)
(-122.32905170, 37.56298077)
(-122.32906170, 37.56296574)
```

### lane_1237

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_52
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32713240, 37.55972528)
(-122.32714850, 37.55974766)
(-122.32715340, 37.55977162)
(-122.32714680, 37.55979238)
(-122.32712770, 37.55980972)
```

### lane_1238

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_876
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32515990, 37.55760935)
(-122.32513760, 37.55757922)
(-122.32512830, 37.55753336)
(-122.32513590, 37.55749066)
(-122.32514370, 37.55747324)
(-122.32515760, 37.55745888)
```

### lane_1239

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_670
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32998260, 37.56049318)
(-122.32963830, 37.56043568)
```

### lane_1240

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_671
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32910430, 37.55881352)
(-122.32877830, 37.55886698)
```

### lane_1241

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_672
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32538580, 37.56089831)
(-122.32540340, 37.56092176)
(-122.32540860, 37.56094718)
(-122.32540150, 37.56097075)
(-122.32538440, 37.56098882)
```

### lane_1242

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_824
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32627000, 37.56645183)
(-122.32606590, 37.56625868)
```

### lane_1243

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_674
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32179690, 37.56358563)
(-122.32197800, 37.56346000)
```

### lane_1244

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_82
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32739760, 37.55974848)
(-122.32743280, 37.55973723)
(-122.32746880, 37.55973812)
(-122.32750070, 37.55975144)
(-122.32752010, 37.55977425)
```

### lane_1245

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_181
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32484510, 37.56127726)
(-122.32486190, 37.56129599)
(-122.32486820, 37.56131313)
(-122.32486580, 37.56132957)
(-122.32485460, 37.56134297)
```

### lane_1246

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_676
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32641510, 37.56652094)
(-122.32621340, 37.56662659)
```

### lane_1247

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_849
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32984730, 37.56133612)
(-122.32989550, 37.56135901)
```

### lane_1248

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_678
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32543900, 37.56091880)
(-122.32536450, 37.56097044)
```

### lane_1249

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_251
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32878940, 37.55919607)
(-122.32877440, 37.55913295)
```

### lane_1250

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_677
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32823670, 37.56384393)
(-122.32827620, 37.56379889)
```

### lane_1251

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_885
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32578210, 37.56691727)
(-122.32581750, 37.56689949)
```

### lane_1252

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_680
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33059990, 37.56061356)
(-122.33054160, 37.56059349)
```

### lane_1253

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_294
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32326070, 37.56490015)
(-122.32322630, 37.56491719)
(-122.32318460, 37.56492307)
(-122.32314530, 37.56491533)
(-122.32311500, 37.56489581)
```

### lane_1254

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_683
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32356910, 37.56225871)
(-122.32353180, 37.56228522)
```

### lane_1255

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_684
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32872590, 37.55905289)
(-122.32871690, 37.55901298)
```

### lane_1256

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_233
- 锚点（6 个，依次单击后 Enter）：
```text
(-122.32174200, 37.56353898)
(-122.32170210, 37.56357283)
(-122.32167980, 37.56361169)
(-122.32167960, 37.56364817)
(-122.32168730, 37.56366471)
(-122.32170150, 37.56368023)
```

### lane_1257

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_541
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32953130, 37.56236729)
(-122.32949090, 37.56244290)
```

### lane_1258

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_685
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32409820, 37.56568024)
(-122.32407960, 37.56569584)
(-122.32406250, 37.56571811)
(-122.32405300, 37.56573986)
(-122.32404890, 37.56576421)
(-122.32405810, 37.56580948)
(-122.32408860, 37.56585065)
```

### lane_1259

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_687
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32771300, 37.56426861)
(-122.32778330, 37.56422252)
```

### lane_1260

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_222
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32742590, 37.56488106)
(-122.32748790, 37.56485185)
```

### lane_1261

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_691
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32761860, 37.56484678)
(-122.32770940, 37.56496777)
```

### lane_1262

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_303
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32157740, 37.56386336)
(-122.32163940, 37.56385190)
```

### lane_1263

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_447
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32221790, 37.56329522)
(-122.32258090, 37.56304280)
```

### lane_1264

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_691
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32758910, 37.56486152)
(-122.32768070, 37.56498215)
```

### lane_1265

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_693
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32551180, 37.55715732)
(-122.32543060, 37.55722015)
```

### lane_1266

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_863
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32528150, 37.56722148)
(-122.32532390, 37.56719618)
```

### lane_1267

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_703
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32463480, 37.56171956)
(-122.32444990, 37.56154973)
```

### lane_1268

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_692
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32546310, 37.56761006)
(-122.32536000, 37.56751527)
```

### lane_1269

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_8
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32894780, 37.55939056)
(-122.32888100, 37.55940020)
```

### lane_1270

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_364
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.33019790, 37.56049778)
(-122.32999190, 37.56046380)
```

### lane_1271

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_698
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32433560, 37.56135076)
(-122.32402960, 37.56107646)
```

### lane_1272

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_117
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32469370, 37.56167942)
(-122.32466440, 37.56164896)
(-122.32465080, 37.56162167)
(-122.32465150, 37.56159532)
(-122.32466730, 37.56157381)
```

### lane_1273

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_829
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.32412700, 37.56582366)
(-122.32410680, 37.56580839)
(-122.32408130, 37.56579599)
(-122.32405310, 37.56578813)
(-122.32402350, 37.56578501)
(-122.32399370, 37.56578664)
(-122.32396480, 37.56579280)
(-122.32391360, 37.56581729)
```

### lane_1274

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_797
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32735390, 37.56435200)
(-122.32723240, 37.56418031)
```

### lane_1275

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_240
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32674160, 37.55902156)
(-122.32680460, 37.55907303)
```

### lane_1276

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_699
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32657170, 37.55881524)
(-122.32655110, 37.55880075)
(-122.32652870, 37.55879090)
(-122.32650240, 37.55878444)
(-122.32647300, 37.55878231)
(-122.32641550, 37.55879179)
(-122.32636540, 37.55881634)
```

### lane_1277

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_819
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.33061130, 37.56066799)
(-122.33063180, 37.56067604)
(-122.33065630, 37.56067936)
(-122.33067920, 37.56067783)
(-122.33070650, 37.56067076)
(-122.33074950, 37.56064807)
(-122.33080890, 37.56059885)
```

### lane_1278

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_700
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32860330, 37.56344397)
(-122.32868290, 37.56335907)
```

### lane_1279

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_702
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32793370, 37.56550484)
(-122.32750060, 37.56580397)
```

### lane_1280

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_889
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32574430, 37.56676399)
(-122.32575790, 37.56678042)
(-122.32576340, 37.56679535)
(-122.32576120, 37.56680819)
(-122.32575080, 37.56681859)
```

### lane_1281

- 选项：Direction=One-way、Lanes=1、Lane width=2.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_702
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32791410, 37.56548275)
(-122.32747920, 37.56578363)
```

### lane_1282

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_315
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32967930, 37.56203436)
(-122.32970970, 37.56191555)
```

### lane_1283

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_708
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32780750, 37.56424303)
(-122.32790260, 37.56417864)
```

### lane_1284

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_880
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32333040, 37.56242437)
(-122.32324300, 37.56248401)
```

### lane_1285

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_707
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32518030, 37.56734678)
(-122.32511250, 37.56725521)
(-122.32507680, 37.56722372)
(-122.32505010, 37.56721150)
(-122.32502410, 37.56720667)
(-122.32499750, 37.56720874)
(-122.32497380, 37.56721861)
```

### lane_1286

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_713
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32785190, 37.56412690)
(-122.32775440, 37.56419319)
```

### lane_1287

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_716
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32172070, 37.56377590)
(-122.32169750, 37.56379302)
```

### lane_1288

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_718
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32149600, 37.55938692)
(-122.32164640, 37.55928038)
```

### lane_1289

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_448
- 锚点（9 个，依次单击后 Enter）：
```text
(-122.32897500, 37.56024074)
(-122.32899270, 37.56027451)
(-122.32902370, 37.56029932)
(-122.32906530, 37.56031517)
(-122.32911520, 37.56032045)
(-122.32916710, 37.56031439)
(-122.32921600, 37.56029932)
(-122.32926480, 37.56027628)
(-122.32933050, 37.56023653)
```

### lane_1290

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_719
- 锚点（5 个，依次单击后 Enter）：
```text
(-122.32906930, 37.56283321)
(-122.32909950, 37.56285225)
(-122.32913480, 37.56286007)
(-122.32916930, 37.56285599)
(-122.32919830, 37.56284035)
```

### lane_1291

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_634
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32475170, 37.56752318)
(-122.32505420, 37.56735169)
```

### lane_1292

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_723
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32923620, 37.56274391)
(-122.32918620, 37.56279046)
```

### lane_1293

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_937
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32491390, 37.56139830)
(-122.32495150, 37.56137170)
```

### lane_1294

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_725
- 锚点（7 个，依次单击后 Enter）：
```text
(-122.32361580, 37.56081160)
(-122.32359000, 37.56079372)
(-122.32357680, 37.56079399)
(-122.32356450, 37.56080029)
(-122.32355680, 37.56081132)
(-122.32355670, 37.56082188)
(-122.32357540, 37.56084402)
```

### lane_1295

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_774
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32501220, 37.56710326)
(-122.32515710, 37.56736027)
```

### lane_1296

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_159
- 锚点（4 个，依次单击后 Enter）：
```text
(-122.32182790, 37.55925882)
(-122.32215400, 37.55955377)
(-122.32246680, 37.55982684)
(-122.32345040, 37.56072702)
```

### lane_1297

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_726
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32901630, 37.56015066)
(-122.32899820, 37.56007326)
```

### lane_1298

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_834
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32871780, 37.56344165)
(-122.32867830, 37.56342099)
```

### lane_1299

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_455
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32226230, 37.56414127)
(-122.32223050, 37.56411136)
```

### lane_1300

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_729
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32815280, 37.56397095)
(-122.32826540, 37.56385846)
```

### lane_1301

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_442
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32195480, 37.56386017)
(-122.32194400, 37.56385007)
```

### lane_1302

- 选项：Direction=One-way、Lanes=1、Lane width=2.50 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_328
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32797670, 37.56543775)
(-122.32791410, 37.56548275)
```

### lane_1303

- 选项：Direction=One-way、Lanes=1、Lane width=3.25 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_730
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32809090, 37.56398550)
(-122.32812430, 37.56395358)
```

### lane_1304

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=11.1111
- 所属 road：road_388
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32299570, 37.56318471)
(-122.32276820, 37.56297781)
```

### lane_1305

- 选项：Direction=One-way、Lanes=1、Lane width=3.00 m；type=PARKING，direction=FORWARD，turn=NO_TURN
- 所属 road：road_730
- 锚点（2 个，依次单击后 Enter）：
```text
(-122.32812120, 37.56399873)
(-122.32815280, 37.56397095)
```

## 多边形（257）

### crosswalk_1

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32523880, 37.56726008)
(-122.32515850, 37.56707820)
(-122.32511960, 37.56707249)
(-122.32521970, 37.56729185)
```

### crosswalk_2

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32648950, 37.56659231)
(-122.32639750, 37.56650828)
(-122.32635560, 37.56651170)
(-122.32646360, 37.56660964)
```

### crosswalk_3

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32471500, 37.56673879)
(-122.32463690, 37.56660229)
(-122.32461610, 37.56664517)
(-122.32467360, 37.56674192)
```

### crosswalk_4

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32463450, 37.56658740)
(-122.32476140, 37.56647471)
(-122.32473280, 37.56645042)
(-122.32462510, 37.56654674)
```

### crosswalk_5

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(-122.32831810, 37.56544529)
(-122.32817420, 37.56529368)
(-122.32813250, 37.56530024)
(-122.32830360, 37.56548596)
(-122.32831160, 37.56545304)
```

### crosswalk_6

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(-122.32910690, 37.56044504)
(-122.32934420, 37.56029357)
(-122.32934950, 37.56024810)
(-122.32904040, 37.56044424)
(-122.32905820, 37.56044882)
```

### crosswalk_7

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32434120, 37.56168685)
(-122.32445790, 37.56179667)
(-122.32442080, 37.56181059)
(-122.32431940, 37.56171706)
```

### crosswalk_8

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32162190, 37.55920704)
(-122.32173390, 37.55931531)
(-122.32168870, 37.55931744)
(-122.32159030, 37.55922638)
```

### crosswalk_9

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32832340, 37.56551758)
(-122.32816220, 37.56556660)
(-122.32814070, 37.56554026)
(-122.32830800, 37.56548890)
```

### crosswalk_10

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32172170, 37.55929148)
(-122.32192190, 37.55913847)
(-122.32195250, 37.55915968)
(-122.32174200, 37.55931982)
```

### crosswalk_11

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（6 个，依次单击后 Enter）：
```text
(-122.32512940, 37.56708871)
(-122.32495730, 37.56715817)
(-122.32496370, 37.56713940)
(-122.32496200, 37.56712425)
(-122.32510430, 37.56707331)
(-122.32511490, 37.56707803)
```

### crosswalk_12

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32913840, 37.56018376)
(-122.32889490, 37.56032714)
(-122.32892080, 37.56027168)
(-122.32908350, 37.56017296)
```

### crosswalk_13

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32481900, 37.56651678)
(-122.32478350, 37.56645365)
(-122.32474250, 37.56646343)
(-122.32478580, 37.56653636)
```

### crosswalk_14

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32754490, 37.55957423)
(-122.32733650, 37.55964964)
(-122.32733910, 37.55961309)
(-122.32748950, 37.55955617)
```

### crosswalk_15

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32448600, 37.56181872)
(-122.32470620, 37.56166648)
(-122.32468860, 37.56163765)
(-122.32445540, 37.56179833)
```

### crosswalk_16

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32211510, 37.56323957)
(-122.32195570, 37.56331933)
(-122.32195510, 37.56328646)
(-122.32208910, 37.56322019)
```

### crosswalk_17

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32454490, 37.56151669)
(-122.32434010, 37.56169797)
(-122.32432230, 37.56166629)
(-122.32451850, 37.56149320)
```

### crosswalk_18

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32180850, 37.56359452)
(-122.32178640, 37.56362330)
(-122.32168920, 37.56352454)
(-122.32171450, 37.56349723)
```

### crosswalk_19

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32272650, 37.56282004)
(-122.32279880, 37.56288923)
(-122.32278150, 37.56292031)
(-122.32269440, 37.56284135)
```

### crosswalk_20

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32398430, 37.56588148)
(-122.32389060, 37.56579231)
(-122.32390720, 37.56576456)
(-122.32401880, 37.56586896)
```

### crosswalk_21

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32352630, 37.56240634)
(-122.32344430, 37.56233296)
(-122.32341400, 37.56235408)
(-122.32349450, 37.56242660)
```

### crosswalk_22

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(-122.32277320, 37.56291323)
(-122.32277490, 37.56293048)
(-122.32267870, 37.56299561)
(-122.32271370, 37.56301249)
(-122.32280000, 37.56295603)
```

### crosswalk_23

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32766080, 37.55967776)
(-122.32757580, 37.55956368)
(-122.32753140, 37.55956629)
(-122.32764200, 37.55972070)
```

### crosswalk_24

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32214380, 37.56322854)
(-122.32222120, 37.56331112)
(-122.32219450, 37.56333019)
(-122.32210820, 37.56323933)
```

### crosswalk_25

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32509540, 37.56735354)
(-122.32497230, 37.56715268)
(-122.32494680, 37.56716723)
(-122.32506090, 37.56736267)
```

### crosswalk_26

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32391410, 37.56574553)
(-122.32402710, 37.56566639)
(-122.32400410, 37.56564299)
(-122.32389370, 37.56572284)
```

### crosswalk_27

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(-122.32268540, 37.56299151)
(-122.32267200, 37.56298711)
(-122.32259110, 37.56291412)
(-122.32255890, 37.56293672)
(-122.32263010, 37.56300065)
```

### crosswalk_28

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(-122.32934970, 37.56024848)
(-122.32918870, 37.56015510)
(-122.32913320, 37.56018773)
(-122.32918640, 37.56019366)
(-122.32933230, 37.56028331)
```

### crosswalk_29

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32765030, 37.55969230)
(-122.32744020, 37.55976200)
(-122.32748930, 37.55978090)
(-122.32764370, 37.55973138)
```

### crosswalk_30

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(-122.32811090, 37.56552200)
(-122.32799870, 37.56540905)
(-122.32797230, 37.56543133)
(-122.32806240, 37.56552097)
(-122.32811790, 37.56552762)
```

### crosswalk_31

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32747900, 37.56432663)
(-122.32726040, 37.56444294)
(-122.32724180, 37.56441413)
(-122.32744390, 37.56430736)
```

### crosswalk_32

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32904590, 37.56044438)
(-122.32892820, 37.56030581)
(-122.32889400, 37.56032597)
(-122.32901260, 37.56046456)
```

### crosswalk_33

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32225060, 37.56419676)
(-122.32233610, 37.56411260)
(-122.32230950, 37.56409811)
(-122.32222900, 37.56417809)
```

### crosswalk_34

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32757460, 37.56437411)
(-122.32751750, 37.56431547)
(-122.32747360, 37.56431945)
(-122.32754390, 37.56439502)
```

### crosswalk_35

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32252960, 37.56424262)
(-122.32236300, 37.56409531)
(-122.32233570, 37.56411009)
(-122.32251150, 37.56427110)
```

### crosswalk_36

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32649090, 37.56662934)
(-122.32639330, 37.56670304)
(-122.32636460, 37.56667985)
(-122.32646950, 37.56660047)
```

### crosswalk_37

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32470060, 37.56161192)
(-122.32468220, 37.56164551)
(-122.32453680, 37.56150729)
(-122.32457820, 37.56149827)
```

### crosswalk_38

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32636780, 37.56652083)
(-122.32616460, 37.56653795)
(-122.32615380, 37.56650789)
(-122.32633470, 37.56649154)
```

### crosswalk_39

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32179570, 37.56361427)
(-122.32169920, 37.56369610)
(-122.32171880, 37.56371806)
(-122.32181610, 37.56363498)
```

### crosswalk_40

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32234650, 37.56433671)
(-122.32223640, 37.56423588)
(-122.32221080, 37.56425479)
(-122.32232010, 37.56435219)
```

### crosswalk_41

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32305300, 37.56494948)
(-122.32314650, 37.56487315)
(-122.32317770, 37.56488972)
(-122.32307180, 37.56497466)
```

### crosswalk_42

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32237480, 37.56435857)
(-122.32252700, 37.56428825)
(-122.32250370, 37.56426520)
(-122.32234530, 37.56433997)
```

### crosswalk_43

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32331450, 37.56498609)
(-122.32317270, 37.56508712)
(-122.32320320, 37.56510366)
(-122.32331640, 37.56502109)
```

### crosswalk_44

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32416950, 37.56575237)
(-122.32405800, 37.56564877)
(-122.32402820, 37.56566133)
(-122.32414520, 37.56577454)
```

### crosswalk_45

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32747200, 37.55976800)
(-122.32734290, 37.55963530)
(-122.32731570, 37.55966155)
(-122.32742210, 37.55977255)
```

### crosswalk_46

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32521810, 37.56732299)
(-122.32512150, 37.56737625)
(-122.32508600, 37.56735889)
(-122.32522560, 37.56727944)
```

### crosswalk_47

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32333140, 37.56495734)
(-122.32322560, 37.56487939)
(-122.32319030, 37.56489277)
(-122.32331820, 37.56498406)
```

### crosswalk_48

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32416200, 37.56579605)
(-122.32403980, 37.56588160)
(-122.32401160, 37.56586159)
(-122.32415120, 37.56576536)
```

### crosswalk_49

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(-122.32184120, 37.55905538)
(-122.32180970, 37.55903281)
(-122.32159720, 37.55917959)
(-122.32161330, 37.55921045)
(-122.32180360, 37.55907865)
```

### crosswalk_50

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32616670, 37.56653232)
(-122.32633110, 37.56668040)
(-122.32629680, 37.56669732)
(-122.32614220, 37.56655945)
```

### crosswalk_51

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32316210, 37.56508234)
(-122.32307270, 37.56499858)
(-122.32305120, 37.56502634)
(-122.32312860, 37.56509395)
```

### crosswalk_52

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32814180, 37.56530835)
(-122.32800110, 37.56541743)
(-122.32799340, 37.56538134)
(-122.32811400, 37.56528446)
```

### junction_53

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（14 个，依次单击后 Enter）：
```text
(-122.32344050, 37.56533869)
(-122.32361930, 37.56522588)
(-122.32363490, 37.56524672)
(-122.32368170, 37.56528138)
(-122.32367600, 37.56528373)
(-122.32367290, 37.56529553)
(-122.32368100, 37.56530487)
(-122.32369350, 37.56531451)
(-122.32370220, 37.56530716)
(-122.32376360, 37.56535773)
(-122.32374510, 37.56538074)
(-122.32374160, 37.56539556)
(-122.32374890, 37.56540347)
(-122.32362420, 37.56550712)
```

### junction_54

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（8 个，依次单击后 Enter）：
```text
(-122.32891320, 37.55962565)
(-122.32891440, 37.55964082)
(-122.32879580, 37.55966434)
(-122.32877660, 37.55958459)
(-122.32889800, 37.55957145)
(-122.32890060, 37.55957825)
(-122.32893340, 37.55957518)
(-122.32894250, 37.55962107)
```

### junction_55

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（13 个，依次单击后 Enter）：
```text
(-122.32886160, 37.55942263)
(-122.32887560, 37.55947936)
(-122.32875310, 37.55949375)
(-122.32874920, 37.55948267)
(-122.32871950, 37.55948103)
(-122.32870910, 37.55943857)
(-122.32873680, 37.55943113)
(-122.32872690, 37.55938751)
(-122.32885140, 37.55937316)
(-122.32885800, 37.55938090)
(-122.32888730, 37.55937802)
(-122.32889580, 37.55941510)
(-122.32888260, 37.55941715)
```

### junction_56

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（14 个，依次单击后 Enter）：
```text
(-122.32505360, 37.56681989)
(-122.32499680, 37.56684797)
(-122.32502050, 37.56690189)
(-122.32485630, 37.56696193)
(-122.32485060, 37.56695811)
(-122.32481960, 37.56696740)
(-122.32479430, 37.56698241)
(-122.32475140, 37.56693027)
(-122.32480940, 37.56689159)
(-122.32475590, 37.56680531)
(-122.32492060, 37.56674035)
(-122.32495440, 37.56674584)
(-122.32498500, 37.56673049)
(-122.32503120, 37.56677961)
```

### junction_57

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（9 个，依次单击后 Enter）：
```text
(-122.32974110, 37.56201672)
(-122.32970170, 37.56202738)
(-122.32969950, 37.56204089)
(-122.32961530, 37.56202689)
(-122.32965170, 37.56189852)
(-122.32973280, 37.56191221)
(-122.32973780, 37.56192743)
(-122.32976880, 37.56194890)
(-122.32975100, 37.56201766)
```

### junction_58

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（21 个，依次单击后 Enter）：
```text
(-122.32864540, 37.56343186)
(-122.32862740, 37.56345893)
(-122.32852840, 37.56340352)
(-122.32856330, 37.56336138)
(-122.32854540, 37.56334056)
(-122.32857200, 37.56331261)
(-122.32860630, 37.56331717)
(-122.32863000, 37.56329190)
(-122.32864100, 37.56327956)
(-122.32863880, 37.56326533)
(-122.32862560, 37.56325724)
(-122.32865300, 37.56322557)
(-122.32868360, 37.56323194)
(-122.32870670, 37.56321076)
(-122.32879680, 37.56326351)
(-122.32880460, 37.56328796)
(-122.32877900, 37.56332313)
(-122.32876280, 37.56332409)
(-122.32869320, 37.56340189)
(-122.32869660, 37.56340862)
(-122.32866740, 37.56344270)
```

### junction_59

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（21 个，依次单击后 Enter）：
```text
(-122.32923890, 37.56285443)
(-122.32923470, 37.56287420)
(-122.32913540, 37.56296057)
(-122.32902160, 37.56288971)
(-122.32905260, 37.56286590)
(-122.32904640, 37.56284120)
(-122.32908040, 37.56281598)
(-122.32910040, 37.56282549)
(-122.32916780, 37.56276744)
(-122.32915450, 37.56274632)
(-122.32917620, 37.56271968)
(-122.32920560, 37.56272745)
(-122.32921830, 37.56271760)
(-122.32931340, 37.56276894)
(-122.32928920, 37.56279215)
(-122.32928760, 37.56279966)
(-122.32930180, 37.56281151)
(-122.32926960, 37.56284023)
(-122.32924440, 37.56283379)
(-122.32923900, 37.56283870)
(-122.32924010, 37.56284295)
```

### junction_60

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（9 个，依次单击后 Enter）：
```text
(-122.32526590, 37.56756037)
(-122.32524170, 37.56753353)
(-122.32526240, 37.56752069)
(-122.32524580, 37.56750402)
(-122.32534530, 37.56744413)
(-122.32540140, 37.56749374)
(-122.32530860, 37.56756215)
(-122.32528920, 37.56754531)
(-122.32527810, 37.56755259)
```

### junction_61

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（23 个，依次单击后 Enter）：
```text
(-122.32403340, 37.56587839)
(-122.32402400, 37.56587406)
(-122.32400760, 37.56587397)
(-122.32399210, 37.56587976)
(-122.32395100, 37.56590935)
(-122.32384650, 37.56581801)
(-122.32388990, 37.56579086)
(-122.32390810, 37.56575959)
(-122.32390550, 37.56573898)
(-122.32389350, 37.56572571)
(-122.32386180, 37.56572316)
(-122.32385360, 37.56571769)
(-122.32399880, 37.56563392)
(-122.32400930, 37.56564549)
(-122.32402760, 37.56565441)
(-122.32404480, 37.56565288)
(-122.32406910, 37.56563558)
(-122.32419040, 37.56574188)
(-122.32416450, 37.56575791)
(-122.32415810, 37.56576779)
(-122.32416160, 37.56578572)
(-122.32417910, 37.56579828)
(-122.32405580, 37.56589966)
```

### junction_62

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(-122.32311670, 37.56254861)
(-122.32322320, 37.56262311)
(-122.32308380, 37.56271729)
(-122.32298110, 37.56264354)
(-122.32309140, 37.56256651)
```

### junction_63

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（29 个，依次单击后 Enter）：
```text
(-122.32471990, 37.56159755)
(-122.32470170, 37.56161597)
(-122.32469710, 37.56163139)
(-122.32469950, 37.56165334)
(-122.32473550, 37.56169037)
(-122.32461730, 37.56176978)
(-122.32459350, 37.56175047)
(-122.32458540, 37.56175167)
(-122.32458080, 37.56176004)
(-122.32459260, 37.56177162)
(-122.32449830, 37.56183269)
(-122.32447680, 37.56181338)
(-122.32445630, 37.56180728)
(-122.32441730, 37.56181226)
(-122.32440030, 37.56181958)
(-122.32430590, 37.56172968)
(-122.32432600, 37.56170602)
(-122.32432770, 37.56168591)
(-122.32432130, 37.56167364)
(-122.32428590, 37.56163995)
(-122.32440200, 37.56155611)
(-122.32441730, 37.56156900)
(-122.32442680, 37.56156811)
(-122.32443220, 37.56156338)
(-122.32442050, 37.56155175)
(-122.32451200, 37.56148650)
(-122.32453290, 37.56149917)
(-122.32455520, 37.56150084)
(-122.32458640, 37.56148684)
```

### junction_64

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（8 个，依次单击后 Enter）：
```text
(-122.32559700, 37.56097213)
(-122.32545450, 37.56088458)
(-122.32549730, 37.56085551)
(-122.32546810, 37.56083267)
(-122.32552900, 37.56079361)
(-122.32555300, 37.56081682)
(-122.32558720, 37.56079333)
(-122.32571130, 37.56089481)
```

### junction_65

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（9 个，依次单击后 Enter）：
```text
(-122.32193640, 37.56397330)
(-122.32180190, 37.56408399)
(-122.32178940, 37.56407125)
(-122.32181600, 37.56402617)
(-122.32179680, 37.56400645)
(-122.32176700, 37.56404636)
(-122.32174260, 37.56402408)
(-122.32187830, 37.56391071)
(-122.32189940, 37.56393179)
```

### junction_66

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（8 个，依次单击后 Enter）：
```text
(-122.32539000, 37.56088204)
(-122.32542670, 37.56090354)
(-122.32544050, 37.56089392)
(-122.32557220, 37.56098962)
(-122.32544640, 37.56107692)
(-122.32532460, 37.56097466)
(-122.32535540, 37.56095277)
(-122.32532960, 37.56092643)
```

### junction_67

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（12 个，依次单击后 Enter）：
```text
(-122.32659740, 37.55879873)
(-122.32651470, 37.55886300)
(-122.32647940, 37.55885080)
(-122.32645570, 37.55884755)
(-122.32643180, 37.55884765)
(-122.32640190, 37.55885399)
(-122.32633720, 37.55880592)
(-122.32635100, 37.55877180)
(-122.32634880, 37.55873924)
(-122.32634460, 37.55872529)
(-122.32631400, 37.55869867)
(-122.32641070, 37.55864139)
```

### junction_68

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（12 个，依次单击后 Enter）：
```text
(-122.32990020, 37.56133793)
(-122.32997270, 37.56126380)
(-122.33007120, 37.56131864)
(-122.33006710, 37.56132984)
(-122.33008350, 37.56135561)
(-122.33005480, 37.56139564)
(-122.33002600, 37.56138217)
(-122.32994400, 37.56148177)
(-122.32987390, 37.56145279)
(-122.32988030, 37.56143249)
(-122.32987670, 37.56142364)
(-122.32985230, 37.56141134)
```

### junction_69

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（20 个，依次单击后 Enter）：
```text
(-122.32885400, 37.56300193)
(-122.32889120, 37.56301321)
(-122.32899720, 37.56291238)
(-122.32911110, 37.56298047)
(-122.32910530, 37.56298567)
(-122.32910580, 37.56301007)
(-122.32905380, 37.56306110)
(-122.32903570, 37.56304961)
(-122.32900100, 37.56308409)
(-122.32901380, 37.56309570)
(-122.32896370, 37.56313465)
(-122.32894990, 37.56315371)
(-122.32893680, 37.56314856)
(-122.32890720, 37.56317245)
(-122.32886000, 37.56319424)
(-122.32876890, 37.56314099)
(-122.32883400, 37.56307092)
(-122.32883890, 37.56306112)
(-122.32883240, 37.56304495)
(-122.32881910, 37.56303333)
```

### junction_70

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（11 个，依次单击后 Enter）：
```text
(-122.32733910, 37.55982003)
(-122.32720590, 37.55989047)
(-122.32708930, 37.55978054)
(-122.32711210, 37.55976494)
(-122.32711020, 37.55974728)
(-122.32709210, 37.55972668)
(-122.32714420, 37.55969632)
(-122.32715970, 37.55971445)
(-122.32717710, 37.55972529)
(-122.32718770, 37.55972596)
(-122.32720120, 37.55972117)
```

### junction_71

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（22 个，依次单击后 Enter）：
```text
(-122.32771820, 37.55961892)
(-122.32767770, 37.55965680)
(-122.32765430, 37.55970129)
(-122.32764800, 37.55972768)
(-122.32765310, 37.55977947)
(-122.32751420, 37.55980543)
(-122.32749640, 37.55978645)
(-122.32745400, 37.55977302)
(-122.32741940, 37.55977370)
(-122.32738450, 37.55979357)
(-122.32728310, 37.55967775)
(-122.32731950, 37.55965764)
(-122.32732970, 37.55964461)
(-122.32733630, 37.55961363)
(-122.32732170, 37.55957742)
(-122.32742750, 37.55950531)
(-122.32747940, 37.55954801)
(-122.32750370, 37.55955843)
(-122.32753090, 37.55956419)
(-122.32755580, 37.55956373)
(-122.32757780, 37.55956096)
(-122.32759220, 37.55955524)
```

### junction_72

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（10 个，依次单击后 Enter）：
```text
(-122.32565040, 37.55715229)
(-122.32559270, 37.55716792)
(-122.32554570, 37.55719725)
(-122.32548150, 37.55715017)
(-122.32549980, 37.55713616)
(-122.32553520, 37.55709813)
(-122.32555590, 37.55706215)
(-122.32561140, 37.55707113)
(-122.32561940, 37.55708290)
(-122.32563480, 37.55708416)
```

### junction_73

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（20 个，依次单击后 Enter）：
```text
(-122.32811400, 37.55908598)
(-122.32813720, 37.55909772)
(-122.32819270, 37.55910620)
(-122.32821600, 37.55910463)
(-122.32825670, 37.55909238)
(-122.32833640, 37.55916564)
(-122.32814260, 37.55930791)
(-122.32815580, 37.55932307)
(-122.32815680, 37.55933363)
(-122.32811840, 37.55934850)
(-122.32810760, 37.55933462)
(-122.32809940, 37.55934141)
(-122.32801530, 37.55926573)
(-122.32804350, 37.55924598)
(-122.32805750, 37.55922791)
(-122.32807060, 37.55919928)
(-122.32806940, 37.55917783)
(-122.32805880, 37.55914414)
(-122.32803440, 37.55912077)
(-122.32810000, 37.55907484)
```

### junction_74

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（9 个，依次单击后 Enter）：
```text
(-122.32802690, 37.56407191)
(-122.32800810, 37.56408934)
(-122.32793310, 37.56402511)
(-122.32801920, 37.56395167)
(-122.32809330, 37.56401111)
(-122.32811470, 37.56404592)
(-122.32811340, 37.56405713)
(-122.32812510, 37.56406561)
(-122.32806480, 37.56410639)
```

### junction_75

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（19 个，依次单击后 Enter）：
```text
(-122.32200230, 37.56380555)
(-122.32197230, 37.56384985)
(-122.32198610, 37.56384486)
(-122.32201550, 37.56381815)
(-122.32208970, 37.56388261)
(-122.32206380, 37.56389759)
(-122.32205000, 37.56391774)
(-122.32205440, 37.56392706)
(-122.32206480, 37.56393059)
(-122.32208200, 37.56390188)
(-122.32209710, 37.56388828)
(-122.32212920, 37.56391636)
(-122.32195130, 37.56398545)
(-122.32192980, 37.56396364)
(-122.32198210, 37.56394584)
(-122.32196100, 37.56392705)
(-122.32191620, 37.56394019)
(-122.32187130, 37.56389995)
(-122.32198870, 37.56379061)
```

### junction_76

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（15 个，依次单击后 Enter）：
```text
(-122.32882100, 37.55923117)
(-122.32882520, 37.55925922)
(-122.32869990, 37.55927671)
(-122.32868820, 37.55922594)
(-122.32867650, 37.55921584)
(-122.32866170, 37.55921549)
(-122.32864740, 37.55916341)
(-122.32865930, 37.55916230)
(-122.32867060, 37.55915482)
(-122.32867400, 37.55914422)
(-122.32879390, 37.55912435)
(-122.32881020, 37.55918967)
(-122.32881490, 37.55919698)
(-122.32884410, 37.55919569)
(-122.32885190, 37.55922631)
```

### junction_77

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（22 个，依次单击后 Enter）：
```text
(-122.32471730, 37.56674897)
(-122.32471240, 37.56674438)
(-122.32467930, 37.56674191)
(-122.32466770, 37.56675031)
(-122.32458390, 37.56666191)
(-122.32461650, 37.56663018)
(-122.32463350, 37.56659641)
(-122.32462610, 37.56655989)
(-122.32461330, 37.56653214)
(-122.32457170, 37.56651041)
(-122.32472820, 37.56644038)
(-122.32473510, 37.56644814)
(-122.32475250, 37.56645651)
(-122.32477400, 37.56645534)
(-122.32478980, 37.56644679)
(-122.32484100, 37.56651124)
(-122.32481490, 37.56652745)
(-122.32480650, 37.56653696)
(-122.32480180, 37.56654705)
(-122.32480450, 37.56655975)
(-122.32487960, 37.56667829)
(-122.32472520, 37.56675363)
```

### junction_78

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（24 个，依次单击后 Enter）：
```text
(-122.32494100, 37.56119095)
(-122.32497480, 37.56121695)
(-122.32502600, 37.56118188)
(-122.32516790, 37.56128619)
(-122.32513780, 37.56130824)
(-122.32516600, 37.56132710)
(-122.32512760, 37.56135613)
(-122.32509480, 37.56134275)
(-122.32508410, 37.56134465)
(-122.32501140, 37.56139412)
(-122.32500150, 37.56140757)
(-122.32501740, 37.56143727)
(-122.32495960, 37.56147869)
(-122.32493080, 37.56145912)
(-122.32492180, 37.56145872)
(-122.32489300, 37.56147705)
(-122.32475740, 37.56136722)
(-122.32484250, 37.56130659)
(-122.32480100, 37.56127023)
(-122.32484510, 37.56123462)
(-122.32487090, 37.56125485)
(-122.32488210, 37.56125411)
(-122.32488880, 37.56124724)
(-122.32485900, 37.56122346)
```

### junction_79

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（14 个，依次单击后 Enter）：
```text
(-122.32679800, 37.56619890)
(-122.32683860, 37.56617142)
(-122.32686460, 37.56619179)
(-122.32697320, 37.56611559)
(-122.32706510, 37.56619491)
(-122.32685930, 37.56633640)
(-122.32686080, 37.56634531)
(-122.32686710, 37.56635101)
(-122.32681780, 37.56638744)
(-122.32680270, 37.56637713)
(-122.32678010, 37.56639034)
(-122.32668380, 37.56631697)
(-122.32681290, 37.56622754)
(-122.32679960, 37.56620746)
```

### junction_80

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（9 个，依次单击后 Enter）：
```text
(-122.32717920, 37.55990675)
(-122.32705170, 37.55997745)
(-122.32693290, 37.55986682)
(-122.32698500, 37.55983613)
(-122.32699000, 37.55982442)
(-122.32697970, 37.55980564)
(-122.32701490, 37.55979125)
(-122.32703530, 37.55980287)
(-122.32705630, 37.55979918)
```

### junction_81

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（38 个，依次单击后 Enter）：
```text
(-122.32342690, 37.56490897)
(-122.32340290, 37.56492389)
(-122.32337560, 37.56492680)
(-122.32334710, 37.56494263)
(-122.32333030, 37.56496509)
(-122.32332340, 37.56499371)
(-122.32332640, 37.56502210)
(-122.32333720, 37.56504593)
(-122.32335040, 37.56506142)
(-122.32341680, 37.56509104)
(-122.32327040, 37.56518161)
(-122.32321730, 37.56513225)
(-122.32319540, 37.56510280)
(-122.32317860, 37.56509162)
(-122.32315510, 37.56508722)
(-122.32312940, 37.56509617)
(-122.32311150, 37.56511010)
(-122.32310380, 37.56514419)
(-122.32307940, 37.56516132)
(-122.32295310, 37.56506154)
(-122.32300060, 37.56502928)
(-122.32304670, 37.56502675)
(-122.32305550, 37.56501923)
(-122.32306800, 37.56499740)
(-122.32306620, 37.56497154)
(-122.32306000, 37.56496133)
(-122.32304480, 37.56494968)
(-122.32300900, 37.56494632)
(-122.32299640, 37.56493483)
(-122.32312410, 37.56483527)
(-122.32314030, 37.56485261)
(-122.32315220, 37.56487555)
(-122.32317390, 37.56488579)
(-122.32319460, 37.56488853)
(-122.32321290, 37.56488325)
(-122.32324950, 37.56485643)
(-122.32325640, 37.56482625)
(-122.32327070, 37.56481454)
```

### junction_82

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（15 个，依次单击后 Enter）：
```text
(-122.32788590, 37.56499335)
(-122.32788010, 37.56500275)
(-122.32788910, 37.56501654)
(-122.32773510, 37.56508649)
(-122.32770940, 37.56507637)
(-122.32769560, 37.56507644)
(-122.32767080, 37.56509093)
(-122.32762680, 37.56503561)
(-122.32765820, 37.56501889)
(-122.32766470, 37.56500249)
(-122.32765490, 37.56498292)
(-122.32781300, 37.56491700)
(-122.32785160, 37.56496512)
(-122.32789560, 37.56494890)
(-122.32791480, 37.56498098)
```

### junction_83

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（11 个，依次单击后 Enter）：
```text
(-122.32580700, 37.55721174)
(-122.32576450, 37.55717783)
(-122.32571340, 37.55715770)
(-122.32569000, 37.55715424)
(-122.32571300, 37.55708653)
(-122.32573240, 37.55708820)
(-122.32574450, 37.55707930)
(-122.32573940, 37.55706010)
(-122.32579140, 37.55704527)
(-122.32582710, 37.55712827)
(-122.32586560, 37.55716360)
```

### junction_84

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（11 个，依次单击后 Enter）：
```text
(-122.32511540, 37.55742529)
(-122.32518680, 37.55746390)
(-122.32516290, 37.55749953)
(-122.32515790, 37.55752831)
(-122.32516960, 37.55757028)
(-122.32519720, 37.55759674)
(-122.32510390, 37.55766707)
(-122.32491850, 37.55752535)
(-122.32499180, 37.55744828)
(-122.32504230, 37.55745344)
(-122.32508920, 37.55744500)
```

### junction_85

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（16 个，依次单击后 Enter）：
```text
(-122.32719260, 37.56593370)
(-122.32721120, 37.56594774)
(-122.32721550, 37.56594730)
(-122.32725430, 37.56592200)
(-122.32734220, 37.56600496)
(-122.32732270, 37.56601861)
(-122.32731810, 37.56602647)
(-122.32734900, 37.56605497)
(-122.32729630, 37.56609371)
(-122.32726010, 37.56606416)
(-122.32724920, 37.56606759)
(-122.32722380, 37.56608505)
(-122.32712660, 37.56600889)
(-122.32716330, 37.56598334)
(-122.32716070, 37.56595834)
(-122.32715520, 37.56595405)
```

### junction_86

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（18 个，依次单击后 Enter）：
```text
(-122.32216390, 37.56320812)
(-122.32225670, 37.56328743)
(-122.32198000, 37.56347758)
(-122.32184310, 37.56339053)
(-122.32185660, 37.56338270)
(-122.32190920, 37.56336986)
(-122.32194080, 37.56333617)
(-122.32195310, 37.56330073)
(-122.32194680, 37.56326778)
(-122.32192780, 37.56323522)
(-122.32191430, 37.56322484)
(-122.32188690, 37.56321852)
(-122.32187410, 37.56321024)
(-122.32199720, 37.56313303)
(-122.32209980, 37.56322713)
(-122.32211080, 37.56323161)
(-122.32213090, 37.56322966)
(-122.32214310, 37.56322256)
```

### junction_87

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（19 个，依次单击后 Enter）：
```text
(-122.32170480, 37.56393464)
(-122.32167070, 37.56396274)
(-122.32165450, 37.56394841)
(-122.32167990, 37.56392688)
(-122.32168990, 37.56390733)
(-122.32167420, 37.56388352)
(-122.32165670, 37.56387338)
(-122.32164000, 37.56386954)
(-122.32161270, 37.56387099)
(-122.32158780, 37.56381004)
(-122.32162420, 37.56379893)
(-122.32167440, 37.56377151)
(-122.32173310, 37.56380824)
(-122.32171800, 37.56382992)
(-122.32172020, 37.56383528)
(-122.32176750, 37.56382636)
(-122.32176360, 37.56382119)
(-122.32177830, 37.56381855)
(-122.32180640, 37.56384476)
```

### junction_88

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（27 个，依次单击后 Enter）：
```text
(-122.32923310, 37.56044860)
(-122.32915640, 37.56044249)
(-122.32911460, 37.56044468)
(-122.32904820, 37.56045375)
(-122.32899390, 37.56047239)
(-122.32893860, 37.56041279)
(-122.32895170, 37.56040293)
(-122.32894380, 37.56039294)
(-122.32893680, 37.56039703)
(-122.32887360, 37.56034215)
(-122.32889090, 37.56032262)
(-122.32891330, 37.56028502)
(-122.32892370, 37.56024096)
(-122.32889270, 37.56008152)
(-122.32901330, 37.56006651)
(-122.32903000, 37.56012343)
(-122.32904280, 37.56014442)
(-122.32908070, 37.56016824)
(-122.32910290, 37.56017438)
(-122.32914660, 37.56017041)
(-122.32923530, 37.56012221)
(-122.32937010, 37.56023175)
(-122.32934740, 37.56026878)
(-122.32934820, 37.56028999)
(-122.32935780, 37.56031560)
(-122.32937560, 37.56033658)
(-122.32927830, 37.56045751)
```

### junction_89

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32942080, 37.56048148)
(-122.32945830, 37.56035730)
(-122.32965730, 37.56038841)
(-122.32961930, 37.56051627)
```

### junction_90

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（31 个，依次单击后 Enter）：
```text
(-122.32183800, 37.56357791)
(-122.32181080, 37.56359803)
(-122.32180500, 37.56360965)
(-122.32180690, 37.56362336)
(-122.32194020, 37.56374692)
(-122.32179970, 37.56383618)
(-122.32176260, 37.56380399)
(-122.32183160, 37.56378092)
(-122.32181430, 37.56376838)
(-122.32180390, 37.56376682)
(-122.32179200, 37.56377961)
(-122.32177860, 37.56378656)
(-122.32174220, 37.56379855)
(-122.32168840, 37.56376263)
(-122.32170730, 37.56374883)
(-122.32171970, 37.56373165)
(-122.32171900, 37.56372237)
(-122.32171020, 37.56371031)
(-122.32169050, 37.56369331)
(-122.32165730, 37.56371498)
(-122.32166180, 37.56373415)
(-122.32161550, 37.56374220)
(-122.32161740, 37.56376486)
(-122.32159230, 37.56376926)
(-122.32145960, 37.56365857)
(-122.32147940, 37.56364406)
(-122.32150700, 37.56363427)
(-122.32152910, 37.56363153)
(-122.32169310, 37.56351964)
(-122.32170740, 37.56348973)
(-122.32171560, 37.56348217)
```

### junction_91

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（22 个，依次单击后 Enter）：
```text
(-122.32254780, 37.56423965)
(-122.32252080, 37.56426242)
(-122.32251990, 37.56427832)
(-122.32255880, 37.56431430)
(-122.32238980, 37.56437646)
(-122.32236950, 37.56435728)
(-122.32234900, 37.56434581)
(-122.32232920, 37.56434903)
(-122.32223810, 37.56441238)
(-122.32209980, 37.56428925)
(-122.32211530, 37.56428072)
(-122.32217090, 37.56427495)
(-122.32223570, 37.56423195)
(-122.32224410, 37.56422128)
(-122.32224360, 37.56420191)
(-122.32221010, 37.56417074)
(-122.32231110, 37.56408741)
(-122.32232680, 37.56410032)
(-122.32233760, 37.56410247)
(-122.32234880, 37.56410118)
(-122.32237510, 37.56408489)
(-122.32255360, 37.56423542)
```

### junction_92

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（19 个，依次单击后 Enter）：
```text
(-122.32878090, 37.55908825)
(-122.32866420, 37.55910535)
(-122.32864320, 37.55904993)
(-122.32861980, 37.55903416)
(-122.32858240, 37.55902194)
(-122.32855190, 37.55902402)
(-122.32846170, 37.55893677)
(-122.32854030, 37.55887729)
(-122.32856050, 37.55885377)
(-122.32858090, 37.55880910)
(-122.32872420, 37.55880460)
(-122.32876140, 37.55883148)
(-122.32878750, 37.55883920)
(-122.32881880, 37.55884190)
(-122.32882880, 37.55891810)
(-122.32880010, 37.55892914)
(-122.32877680, 37.55894828)
(-122.32876160, 37.55897606)
(-122.32876100, 37.55899873)
```

### junction_93

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（11 个，依次单击后 Enter）：
```text
(-122.32204300, 37.56407381)
(-122.32219580, 37.56397868)
(-122.32230560, 37.56408226)
(-122.32219990, 37.56416300)
(-122.32217400, 37.56414298)
(-122.32215610, 37.56415224)
(-122.32208820, 37.56410602)
(-122.32210350, 37.56408196)
(-122.32210030, 37.56407465)
(-122.32209350, 37.56407381)
(-122.32205390, 37.56408536)
```

### junction_94

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（15 个，依次单击后 Enter）：
```text
(-122.32204890, 37.56408380)
(-122.32205730, 37.56410810)
(-122.32201420, 37.56412071)
(-122.32201340, 37.56412495)
(-122.32206400, 37.56411835)
(-122.32211840, 37.56417096)
(-122.32210690, 37.56418916)
(-122.32204570, 37.56424063)
(-122.32201250, 37.56424548)
(-122.32199830, 37.56426947)
(-122.32190530, 37.56420545)
(-122.32191840, 37.56419308)
(-122.32191520, 37.56418570)
(-122.32188450, 37.56415865)
(-122.32204280, 37.56407771)
```

### junction_95

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（11 个，依次单击后 Enter）：
```text
(-122.32683500, 37.56011581)
(-122.32667050, 37.56023098)
(-122.32657750, 37.56010830)
(-122.32658780, 37.56010082)
(-122.32659220, 37.56008788)
(-122.32659070, 37.56007900)
(-122.32657040, 37.56005785)
(-122.32664180, 37.56001161)
(-122.32664850, 37.56002002)
(-122.32667070, 37.56003194)
(-122.32669350, 37.56002821)
```

### junction_96

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（21 个，依次单击后 Enter）：
```text
(-122.32959140, 37.56246116)
(-122.32956760, 37.56246984)
(-122.32949500, 37.56257107)
(-122.32940020, 37.56252904)
(-122.32940640, 37.56252152)
(-122.32940770, 37.56250161)
(-122.32939280, 37.56249025)
(-122.32941750, 37.56243715)
(-122.32942340, 37.56244049)
(-122.32943100, 37.56243848)
(-122.32943560, 37.56242557)
(-122.32943480, 37.56241679)
(-122.32942270, 37.56240593)
(-122.32945270, 37.56237615)
(-122.32946790, 37.56238203)
(-122.32949510, 37.56238130)
(-122.32951080, 37.56235368)
(-122.32960520, 37.56237926)
(-122.32960390, 37.56238735)
(-122.32963040, 37.56241915)
(-122.32960490, 37.56246385)
```

### junction_97

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（29 个，依次单击后 Enter）：
```text
(-122.32349510, 37.56225328)
(-122.32350780, 37.56225639)
(-122.32355450, 37.56222162)
(-122.32366010, 37.56231750)
(-122.32348640, 37.56244007)
(-122.32349300, 37.56245047)
(-122.32350780, 37.56245873)
(-122.32351890, 37.56247139)
(-122.32348900, 37.56248628)
(-122.32345840, 37.56245927)
(-122.32331540, 37.56255737)
(-122.32322160, 37.56247629)
(-122.32323690, 37.56246505)
(-122.32321580, 37.56244084)
(-122.32321710, 37.56243763)
(-122.32320810, 37.56243115)
(-122.32326190, 37.56237628)
(-122.32328630, 37.56239473)
(-122.32331350, 37.56239039)
(-122.32332170, 37.56237103)
(-122.32331680, 37.56235589)
(-122.32334890, 37.56234236)
(-122.32336160, 37.56234365)
(-122.32336020, 37.56236015)
(-122.32337020, 37.56237386)
(-122.32347570, 37.56230039)
(-122.32347780, 37.56229276)
(-122.32346740, 37.56228360)
(-122.32348810, 37.56226059)
```

### junction_98

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（6 个，依次单击后 Enter）：
```text
(-122.32669740, 37.55901884)
(-122.32677880, 37.55895733)
(-122.32688810, 37.55904731)
(-122.32677450, 37.55910922)
(-122.32670180, 37.55904719)
(-122.32669560, 37.55902309)
```

### junction_99

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（15 个，依次单击后 Enter）：
```text
(-122.32759340, 37.56437097)
(-122.32754710, 37.56439904)
(-122.32751630, 37.56444296)
(-122.32750540, 37.56446827)
(-122.32751890, 37.56451297)
(-122.32753840, 37.56454580)
(-122.32738430, 37.56461229)
(-122.32721410, 37.56439392)
(-122.32744020, 37.56428952)
(-122.32745240, 37.56430671)
(-122.32747800, 37.56431368)
(-122.32750390, 37.56431246)
(-122.32753640, 37.56429735)
(-122.32764450, 37.56436747)
(-122.32763210, 37.56437596)
```

### junction_100

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（9 个，依次单击后 Enter）：
```text
(-122.32897020, 37.55987253)
(-122.32884590, 37.55988829)
(-122.32884180, 37.55987518)
(-122.32883280, 37.55986862)
(-122.32881120, 37.55986569)
(-122.32879690, 37.55981227)
(-122.32882010, 37.55979959)
(-122.32882450, 37.55978620)
(-122.32894290, 37.55976752)
```

### junction_101

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（12 个，依次单击后 Enter）：
```text
(-122.32572430, 37.56699584)
(-122.32551770, 37.56710750)
(-122.32536890, 37.56696952)
(-122.32550490, 37.56689715)
(-122.32552000, 37.56688716)
(-122.32552610, 37.56687904)
(-122.32552710, 37.56686801)
(-122.32557440, 37.56684357)
(-122.32557950, 37.56685007)
(-122.32558970, 37.56685227)
(-122.32569470, 37.56679690)
(-122.32581580, 37.56695029)
```

### junction_102

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（19 个，依次单击后 Enter）：
```text
(-122.32281320, 37.56450546)
(-122.32279690, 37.56452312)
(-122.32279680, 37.56452957)
(-122.32283160, 37.56456439)
(-122.32269760, 37.56465731)
(-122.32267400, 37.56463899)
(-122.32265470, 37.56463918)
(-122.32263500, 37.56465009)
(-122.32258830, 37.56460740)
(-122.32260330, 37.56459668)
(-122.32260610, 37.56458800)
(-122.32260260, 37.56457171)
(-122.32259450, 37.56456362)
(-122.32273240, 37.56447373)
(-122.32274380, 37.56448336)
(-122.32276530, 37.56448395)
(-122.32278300, 37.56448089)
(-122.32280070, 37.56446706)
(-122.32283360, 37.56449282)
```

### junction_103

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（10 个，依次单击后 Enter）：
```text
(-122.32598300, 37.56052081)
(-122.32611360, 37.56061827)
(-122.32598790, 37.56070226)
(-122.32586160, 37.56057852)
(-122.32588430, 37.56056293)
(-122.32587660, 37.56055531)
(-122.32593270, 37.56051204)
(-122.32595240, 37.56052601)
(-122.32596630, 37.56053112)
(-122.32597330, 37.56052775)
```

### junction_104

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（11 个，依次单击后 Enter）：
```text
(-122.32769060, 37.56414274)
(-122.32771870, 37.56417448)
(-122.32772780, 37.56417737)
(-122.32784850, 37.56408924)
(-122.32792540, 37.56415422)
(-122.32792380, 37.56418098)
(-122.32788720, 37.56421067)
(-122.32773730, 37.56431066)
(-122.32764860, 37.56422945)
(-122.32767000, 37.56420991)
(-122.32764240, 37.56416902)
```

### junction_105

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（22 个，依次单击后 Enter）：
```text
(-122.32637210, 37.56668694)
(-122.32634150, 37.56668216)
(-122.32632110, 37.56668772)
(-122.32629720, 37.56670047)
(-122.32629440, 37.56671747)
(-122.32628730, 37.56672302)
(-122.32612810, 37.56656490)
(-122.32614020, 37.56655856)
(-122.32615540, 37.56654130)
(-122.32615760, 37.56652583)
(-122.32614550, 37.56650533)
(-122.32626030, 37.56641892)
(-122.32630520, 37.56645621)
(-122.32634340, 37.56649464)
(-122.32636530, 37.56650630)
(-122.32639390, 37.56650794)
(-122.32641840, 37.56649901)
(-122.32650100, 37.56658224)
(-122.32648080, 37.56660091)
(-122.32648160, 37.56661451)
(-122.32650190, 37.56663693)
(-122.32639600, 37.56670679)
```

### junction_106

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（24 个，依次单击后 Enter）：
```text
(-122.33057030, 37.56084112)
(-122.33049850, 37.56079801)
(-122.33053300, 37.56075574)
(-122.33053480, 37.56072894)
(-122.33052860, 37.56070578)
(-122.33050540, 37.56067687)
(-122.33048550, 37.56066594)
(-122.33046580, 37.56065741)
(-122.32994750, 37.56056984)
(-122.32998060, 37.56044613)
(-122.33018220, 37.56047335)
(-122.33035850, 37.56047181)
(-122.33046480, 37.56045283)
(-122.33055750, 37.56042376)
(-122.33064670, 37.56038600)
(-122.33074050, 37.56045120)
(-122.33066900, 37.56051775)
(-122.33066370, 37.56053201)
(-122.33067540, 37.56055869)
(-122.33068610, 37.56056657)
(-122.33071380, 37.56057445)
(-122.33073810, 37.56056976)
(-122.33075450, 37.56055948)
(-122.33082400, 37.56060741)
```

### junction_107

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（10 个，依次单击后 Enter）：
```text
(-122.32703600, 37.55998723)
(-122.32693550, 37.56004953)
(-122.32681240, 37.55994736)
(-122.32683230, 37.55993136)
(-122.32683320, 37.55992280)
(-122.32682970, 37.55991486)
(-122.32680820, 37.55989503)
(-122.32687190, 37.55984823)
(-122.32690400, 37.55987126)
(-122.32691450, 37.55987305)
```

### junction_108

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（17 个，依次单击后 Enter）：
```text
(-122.32809580, 37.56382089)
(-122.32812440, 37.56383156)
(-122.32813770, 37.56382921)
(-122.32815350, 37.56381699)
(-122.32817880, 37.56378545)
(-122.32828410, 37.56383186)
(-122.32828440, 37.56385829)
(-122.32819510, 37.56395658)
(-122.32815430, 37.56399425)
(-122.32813300, 37.56400529)
(-122.32811310, 37.56400783)
(-122.32807980, 37.56398787)
(-122.32802940, 37.56393771)
(-122.32806930, 37.56389178)
(-122.32807450, 37.56387773)
(-122.32805690, 37.56385655)
(-122.32809080, 37.56381908)
```

### junction_109

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（11 个，依次单击后 Enter）：
```text
(-122.32748360, 37.56487244)
(-122.32743410, 37.56481217)
(-122.32746120, 37.56479931)
(-122.32749650, 37.56477088)
(-122.32749020, 37.56475928)
(-122.32764330, 37.56468924)
(-122.32773430, 37.56481439)
(-122.32757320, 37.56487629)
(-122.32755080, 37.56486055)
(-122.32753820, 37.56485707)
(-122.32749490, 37.56486696)
```

### junction_110

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（9 个，依次单击后 Enter）：
```text
(-122.32583300, 37.56694263)
(-122.32570170, 37.56679360)
(-122.32571990, 37.56678103)
(-122.32571840, 37.56677141)
(-122.32571210, 37.56676695)
(-122.32578920, 37.56671598)
(-122.32580820, 37.56672967)
(-122.32582770, 37.56672594)
(-122.32596090, 37.56688134)
```

### junction_111

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（20 个，依次单击后 Enter）：
```text
(-122.32279250, 37.56277032)
(-122.32288750, 37.56285213)
(-122.32286960, 37.56286452)
(-122.32283460, 37.56286267)
(-122.32280780, 37.56288149)
(-122.32279330, 37.56290074)
(-122.32279110, 37.56292075)
(-122.32279830, 37.56295058)
(-122.32280990, 37.56296795)
(-122.32283840, 37.56299681)
(-122.32275120, 37.56304518)
(-122.32270270, 37.56300797)
(-122.32267840, 37.56300050)
(-122.32263350, 37.56300617)
(-122.32262150, 37.56300991)
(-122.32259960, 37.56302527)
(-122.32259720, 37.56304811)
(-122.32257760, 37.56306435)
(-122.32248370, 37.56298479)
(-122.32271540, 37.56282356)
```

### junction_112

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32834450, 37.55903220)
(-122.32842110, 37.55897691)
(-122.32850040, 37.55904510)
(-122.32842020, 37.55910365)
```

### junction_113

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（10 个，依次单击后 Enter）：
```text
(-122.32831940, 37.56380889)
(-122.32829780, 37.56381001)
(-122.32828730, 37.56381891)
(-122.32819010, 37.56376659)
(-122.32826450, 37.56368365)
(-122.32835970, 37.56373998)
(-122.32835390, 37.56374969)
(-122.32835810, 37.56376174)
(-122.32838610, 37.56378037)
(-122.32834560, 37.56382450)
```

### junction_114

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（32 个，依次单击后 Enter）：
```text
(-122.32833220, 37.56552249)
(-122.32817830, 37.56558493)
(-122.32813580, 37.56554320)
(-122.32811630, 37.56553161)
(-122.32807770, 37.56552588)
(-122.32803770, 37.56553276)
(-122.32795580, 37.56543644)
(-122.32799440, 37.56540852)
(-122.32799340, 37.56539208)
(-122.32797780, 37.56537476)
(-122.32810460, 37.56527465)
(-122.32813280, 37.56529252)
(-122.32815930, 37.56529439)
(-122.32824790, 37.56523827)
(-122.32822160, 37.56520584)
(-122.32826210, 37.56518058)
(-122.32829290, 37.56520998)
(-122.32831360, 37.56519630)
(-122.32839080, 37.56527152)
(-122.32837450, 37.56528798)
(-122.32837270, 37.56530758)
(-122.32839210, 37.56533423)
(-122.32837120, 37.56537621)
(-122.32834230, 37.56537023)
(-122.32833480, 37.56537241)
(-122.32833510, 37.56538131)
(-122.32834170, 37.56538613)
(-122.32835500, 37.56538723)
(-122.32835590, 37.56543291)
(-122.32833790, 37.56544483)
(-122.32832140, 37.56546398)
(-122.32832010, 37.56550532)
```

### junction_115

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(-122.32229240, 37.55962334)
(-122.32215090, 37.55952754)
(-122.32212110, 37.55949958)
(-122.32224930, 37.55941375)
(-122.32240670, 37.55955825)
```

### junction_116

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（11 个，依次单击后 Enter）：
```text
(-122.32348440, 37.56091789)
(-122.32331430, 37.56075293)
(-122.32357170, 37.56062535)
(-122.32359330, 37.56064194)
(-122.32361970, 37.56064784)
(-122.32366150, 37.56062913)
(-122.32374000, 37.56070463)
(-122.32372190, 37.56071748)
(-122.32371320, 37.56074336)
(-122.32371610, 37.56075371)
(-122.32373220, 37.56077107)
```

### junction_117

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（20 个，依次单击后 Enter）：
```text
(-122.32510270, 37.56737277)
(-122.32506890, 37.56736815)
(-122.32505710, 37.56737140)
(-122.32490890, 37.56718972)
(-122.32495660, 37.56715555)
(-122.32496240, 37.56713847)
(-122.32493870, 37.56709007)
(-122.32509700, 37.56702839)
(-122.32511600, 37.56705900)
(-122.32513290, 37.56706955)
(-122.32514760, 37.56707324)
(-122.32517190, 37.56707293)
(-122.32535580, 37.56697602)
(-122.32548290, 37.56712819)
(-122.32526430, 37.56725349)
(-122.32524150, 37.56727021)
(-122.32523340, 37.56727962)
(-122.32522550, 37.56730024)
(-122.32523020, 37.56733414)
(-122.32513510, 37.56740155)
```

### junction_118

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（18 个，依次单击后 Enter）：
```text
(-122.32174440, 37.55932655)
(-122.32171440, 37.55931779)
(-122.32169810, 37.55931754)
(-122.32167840, 37.55932250)
(-122.32165500, 37.55933735)
(-122.32155080, 37.55924944)
(-122.32158060, 37.55922106)
(-122.32158450, 37.55920508)
(-122.32158080, 37.55918501)
(-122.32156220, 37.55915670)
(-122.32167160, 37.55908419)
(-122.32169260, 37.55910341)
(-122.32170720, 37.55910285)
(-122.32171320, 37.55909703)
(-122.32169580, 37.55907912)
(-122.32180200, 37.55900896)
(-122.32197600, 37.55916511)
(-122.32175230, 37.55933202)
```

### junction_119

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（6 个，依次单击后 Enter）：
```text
(-122.32414610, 37.56151127)
(-122.32390570, 37.56129251)
(-122.32400240, 37.56122848)
(-122.32404240, 37.56126089)
(-122.32419600, 37.56136831)
(-122.32425660, 37.56142179)
```

### clearArea_120

- 工具：`element-clearArea` → `draw-tool-clearArea-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(-122.32467480, 37.56642173)
(-122.32457680, 37.56646077)
(-122.32443430, 37.56623450)
(-122.32452720, 37.56619506)
(-122.32466070, 37.56639963)
```

### clearArea_121

- 工具：`element-clearArea` → `draw-tool-clearArea-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32762120, 37.56483211)
(-122.32756090, 37.56485217)
(-122.32750390, 37.56477141)
(-122.32756430, 37.56475136)
```

### clearArea_122

- 工具：`element-clearArea` → `draw-tool-clearArea-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32484450, 37.56667880)
(-122.32477830, 37.56657322)
(-122.32472740, 37.56659191)
(-122.32479390, 37.56670129)
```

### clearArea_123

- 工具：`element-clearArea` → `draw-tool-clearArea-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32491020, 37.56688320)
(-122.32497070, 37.56685871)
(-122.32491050, 37.56676493)
(-122.32484900, 37.56678773)
```

### clearArea_124

- 工具：`element-clearArea` → `draw-tool-clearArea-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32813530, 37.56391930)
(-122.32818330, 37.56387167)
(-122.32813720, 37.56384473)
(-122.32809140, 37.56389210)
```

### parkingSpace_125

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32198500, 37.56394566)
(-122.32200560, 37.56396495)
(-122.32195090, 37.56398192)
(-122.32193210, 37.56396339)
```

### parkingSpace_126

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32346350, 37.56529908)
(-122.32348510, 37.56532016)
(-122.32348080, 37.56537458)
(-122.32345730, 37.56535215)
```

### parkingSpace_127

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32348610, 37.56532061)
(-122.32350900, 37.56534204)
(-122.32350630, 37.56539723)
(-122.32348150, 37.56537551)
```

### parkingSpace_128

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32353870, 37.56537006)
(-122.32356180, 37.56539212)
(-122.32355580, 37.56544196)
(-122.32353100, 37.56542021)
```

### parkingSpace_129

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32192750, 37.56381009)
(-122.32190900, 37.56379073)
(-122.32193580, 37.56374598)
(-122.32195550, 37.56376505)
```

### parkingSpace_130

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32356230, 37.56539227)
(-122.32358440, 37.56541280)
(-122.32358030, 37.56546545)
(-122.32355610, 37.56544255)
```

### parkingSpace_131

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32360790, 37.56543409)
(-122.32363450, 37.56545902)
(-122.32362810, 37.56550897)
(-122.32360690, 37.56548813)
```

### parkingSpace_132

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32225600, 37.56411154)
(-122.32223770, 37.56409288)
(-122.32226470, 37.56404967)
(-122.32228470, 37.56406987)
```

### parkingSpace_133

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32223440, 37.56409163)
(-122.32221650, 37.56407313)
(-122.32224370, 37.56402975)
(-122.32226320, 37.56404741)
```

### parkingSpace_134

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32221330, 37.56407281)
(-122.32219490, 37.56405304)
(-122.32222220, 37.56401059)
(-122.32224310, 37.56402855)
```

### parkingSpace_135

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32219140, 37.56405302)
(-122.32217240, 37.56403393)
(-122.32220240, 37.56398933)
(-122.32222160, 37.56400925)
```

### parkingSpace_136

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32210570, 37.56397464)
(-122.32208720, 37.56395533)
(-122.32211420, 37.56391491)
(-122.32213580, 37.56393026)
```

### parkingSpace_137

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32208380, 37.56395501)
(-122.32206410, 37.56393357)
(-122.32209000, 37.56389594)
(-122.32211250, 37.56391271)
```

### parkingSpace_138

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32329040, 37.56514363)
(-122.32331580, 37.56516699)
(-122.32331200, 37.56521588)
(-122.32328880, 37.56519464)
```

### parkingSpace_139

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32203030, 37.56398893)
(-122.32204890, 37.56400701)
(-122.32199550, 37.56402094)
(-122.32197580, 37.56400285)
```

### parkingSpace_140

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32256140, 37.56447988)
(-122.32258840, 37.56450364)
(-122.32258330, 37.56454958)
(-122.32255780, 37.56452724)
```

### parkingSpace_141

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32333770, 37.56523982)
(-122.32334190, 37.56518958)
(-122.32336630, 37.56521181)
(-122.32336010, 37.56526184)
```

### parkingSpace_142

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32184190, 37.56373168)
(-122.32182230, 37.56371262)
(-122.32184970, 37.56366826)
(-122.32187050, 37.56368689)
```

### parkingSpace_143

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32358490, 37.56541308)
(-122.32360740, 37.56543390)
(-122.32360630, 37.56548786)
(-122.32358100, 37.56546564)
```

### parkingSpace_144

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32363490, 37.56545949)
(-122.32365830, 37.56548091)
(-122.32365050, 37.56552933)
(-122.32362830, 37.56550922)
```

### parkingSpace_145

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32382890, 37.56563632)
(-122.32385130, 37.56565773)
(-122.32385120, 37.56571057)
(-122.32382440, 37.56568715)
```

### parkingSpace_146

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32194740, 37.56382895)
(-122.32192990, 37.56381075)
(-122.32195690, 37.56376638)
(-122.32197600, 37.56378451)
```

### parkingSpace_147

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32189610, 37.56386667)
(-122.32191680, 37.56388525)
(-122.32187130, 37.56389822)
(-122.32185100, 37.56387972)
```

### parkingSpace_148

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32350930, 37.56534201)
(-122.32353820, 37.56536981)
(-122.32353070, 37.56541980)
(-122.32350650, 37.56539747)
```

### parkingSpace_149

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32336670, 37.56521188)
(-122.32339020, 37.56523279)
(-122.32338340, 37.56528389)
(-122.32336030, 37.56526182)
```

### parkingSpace_150

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32251330, 37.56443473)
(-122.32253680, 37.56445885)
(-122.32253520, 37.56450663)
(-122.32250630, 37.56448003)
```

### parkingSpace_151

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32246430, 37.56439060)
(-122.32248760, 37.56441337)
(-122.32248280, 37.56445798)
(-122.32245840, 37.56443595)
```

### parkingSpace_152

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32205100, 37.56400897)
(-122.32206920, 37.56402627)
(-122.32201480, 37.56404030)
(-122.32199550, 37.56402263)
```

### parkingSpace_153

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32339060, 37.56523309)
(-122.32341600, 37.56525602)
(-122.32340980, 37.56530677)
(-122.32338350, 37.56528452)
```

### parkingSpace_154

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32181910, 37.56371318)
(-122.32180010, 37.56369404)
(-122.32182780, 37.56364888)
(-122.32184860, 37.56366721)
```

### parkingSpace_155

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32344250, 37.56527907)
(-122.32346280, 37.56529869)
(-122.32345680, 37.56535110)
(-122.32343240, 37.56532936)
```

### parkingSpace_156

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32365850, 37.56548116)
(-122.32368370, 37.56550348)
(-122.32367690, 37.56555192)
(-122.32365080, 37.56552946)
```

### parkingSpace_157

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32188430, 37.56377057)
(-122.32186630, 37.56375170)
(-122.32189230, 37.56370606)
(-122.32191320, 37.56372493)
```

### parkingSpace_158

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32380290, 37.56561247)
(-122.32382830, 37.56563616)
(-122.32382390, 37.56568685)
(-122.32379840, 37.56566362)
```

### parkingSpace_159

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32186340, 37.56375115)
(-122.32184350, 37.56373257)
(-122.32187110, 37.56368811)
(-122.32189150, 37.56370520)
```

### parkingSpace_160

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32368410, 37.56550363)
(-122.32370360, 37.56552162)
(-122.32370170, 37.56557605)
(-122.32367720, 37.56555233)
```

### parkingSpace_161

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32209090, 37.56404946)
(-122.32210650, 37.56406873)
(-122.32205430, 37.56408400)
(-122.32203710, 37.56406409)
```

### parkingSpace_162

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32217000, 37.56403329)
(-122.32215160, 37.56401465)
(-122.32218020, 37.56397004)
(-122.32220130, 37.56398880)
```

### parkingSpace_163

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32288620, 37.56477718)
(-122.32290860, 37.56479755)
(-122.32290820, 37.56484779)
(-122.32288370, 37.56482495)
```

### parkingSpace_164

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32207150, 37.56402834)
(-122.32209020, 37.56404686)
(-122.32203530, 37.56406136)
(-122.32201730, 37.56404311)
```

### parkingSpace_165

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32214840, 37.56401303)
(-122.32212900, 37.56399491)
(-122.32215930, 37.56395055)
(-122.32217880, 37.56396900)
```

### parkingSpace_166

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32191910, 37.56388675)
(-122.32193820, 37.56390515)
(-122.32189370, 37.56391732)
(-122.32187330, 37.56390025)
```

### parkingSpace_167

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32372920, 37.56554403)
(-122.32375510, 37.56556815)
(-122.32375050, 37.56561979)
(-122.32372650, 37.56559817)
```

### parkingSpace_168

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32200750, 37.56396688)
(-122.32202810, 37.56398664)
(-122.32197350, 37.56400119)
(-122.32195270, 37.56398258)
```

### parkingSpace_169

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32341650, 37.56525610)
(-122.32344190, 37.56527903)
(-122.32343200, 37.56532902)
(-122.32340990, 37.56530681)
```

### parkingSpace_170

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32285980, 37.56475361)
(-122.32288570, 37.56477707)
(-122.32288320, 37.56482494)
(-122.32285670, 37.56480115)
```

### parkingSpace_171

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32370390, 37.56552175)
(-122.32372880, 37.56554398)
(-122.32372600, 37.56559790)
(-122.32370220, 37.56557637)
```

### parkingSpace_172

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32323840, 37.56509822)
(-122.32326520, 37.56512159)
(-122.32326230, 37.56517165)
(-122.32323610, 37.56514699)
```

### parkingSpace_173

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32290890, 37.56479763)
(-122.32293380, 37.56482092)
(-122.32293220, 37.56487064)
(-122.32290840, 37.56484791)
```

### parkingSpace_174

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32283030, 37.56472653)
(-122.32285920, 37.56475374)
(-122.32285610, 37.56480092)
(-122.32283150, 37.56477636)
```

### parkingSpace_175

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32190610, 37.56379043)
(-122.32188760, 37.56377066)
(-122.32191490, 37.56372644)
(-122.32193450, 37.56374507)
```

### parkingSpace_176

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32385170, 37.56565799)
(-122.32388220, 37.56568423)
(-122.32387980, 37.56572116)
(-122.32385180, 37.56571083)
```

### parkingSpace_177

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32377810, 37.56558930)
(-122.32380260, 37.56561237)
(-122.32379810, 37.56566330)
(-122.32377440, 37.56564218)
```

### parkingSpace_178

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32253760, 37.56445938)
(-122.32256090, 37.56447985)
(-122.32255750, 37.56452717)
(-122.32253580, 37.56450716)
```

### parkingSpace_179

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32298260, 37.56486566)
(-122.32301250, 37.56489272)
(-122.32300770, 37.56494079)
(-122.32298290, 37.56491801)
```

### parkingSpace_180

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32375540, 37.56556825)
(-122.32377790, 37.56558913)
(-122.32377420, 37.56564198)
(-122.32375100, 37.56562008)
```

### parkingSpace_181

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32243660, 37.56436528)
(-122.32246390, 37.56439053)
(-122.32245830, 37.56443559)
(-122.32242970, 37.56441004)
```

### parkingSpace_182

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32326550, 37.56512175)
(-122.32329000, 37.56514347)
(-122.32328860, 37.56519422)
(-122.32326280, 37.56517190)
```

### parkingSpace_183

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32194020, 37.56390704)
(-122.32196140, 37.56392585)
(-122.32191480, 37.56393772)
(-122.32189600, 37.56391980)
```

### parkingSpace_184

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32295790, 37.56484276)
(-122.32298240, 37.56486556)
(-122.32298260, 37.56491782)
(-122.32295640, 37.56489317)
```

### parkingSpace_185

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32248790, 37.56441355)
(-122.32251290, 37.56443499)
(-122.32250530, 37.56447911)
(-122.32248290, 37.56445812)
```

### parkingSpace_186

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32183110, 37.56380629)
(-122.32185120, 37.56382402)
(-122.32180420, 37.56383708)
(-122.32178540, 37.56381944)
```

### parkingSpace_187

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32293410, 37.56482107)
(-122.32295760, 37.56484267)
(-122.32295620, 37.56489298)
(-122.32293250, 37.56487062)
```

### parkingSpace_188

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32187420, 37.56384662)
(-122.32189490, 37.56386477)
(-122.32184920, 37.56387732)
(-122.32182900, 37.56386002)
```

### parkingSpace_189

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32212700, 37.56399394)
(-122.32210910, 37.56397408)
(-122.32213630, 37.56393124)
(-122.32215860, 37.56394993)
```

### parkingSpace_190

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32185290, 37.56382670)
(-122.32187250, 37.56384417)
(-122.32182720, 37.56385720)
(-122.32180690, 37.56383970)
```

### parkingSpace_191

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32181070, 37.56378823)
(-122.32182900, 37.56380433)
(-122.32178300, 37.56381725)
(-122.32176820, 37.56380401)
```

### parkingSpace_192

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32197050, 37.56384584)
(-122.32194790, 37.56382923)
(-122.32197660, 37.56378473)
(-122.32200040, 37.56380690)
```

### parkingSpace_193

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32331620, 37.56516702)
(-122.32334160, 37.56518949)
(-122.32333730, 37.56523952)
(-122.32331230, 37.56521631)
```

### pncJunction_194

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32685860, 37.55992787)
(-122.32690820, 37.55989631)
(-122.32701070, 37.55999823)
(-122.32696480, 37.56002901)
```

### pncJunction_195

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32772720, 37.56505278)
(-122.32770030, 37.56500855)
(-122.32782190, 37.56495489)
(-122.32785490, 37.56499846)
```

### pncJunction_196

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32538010, 37.56095368)
(-122.32542480, 37.56092179)
(-122.32553460, 37.56101349)
(-122.32548320, 37.56104986)
```

### pncJunction_197

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32595560, 37.56055269)
(-122.32591360, 37.56058042)
(-122.32603250, 37.56066953)
(-122.32607060, 37.56064317)
```

### pncJunction_198

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32830780, 37.56379096)
(-122.32833990, 37.56375951)
(-122.32824860, 37.56371094)
(-122.32821910, 37.56374438)
```

### pncJunction_199

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32725850, 37.56605072)
(-122.32718280, 37.56598504)
(-122.32722170, 37.56595569)
(-122.32730170, 37.56601973)
```

### pncJunction_200

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32661770, 37.56009102)
(-122.32667370, 37.56005464)
(-122.32678510, 37.56014745)
(-122.32672210, 37.56018976)
```

### pncJunction_201

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32203540, 37.56415365)
(-122.32208130, 37.56419461)
(-122.32199050, 37.56424892)
(-122.32194540, 37.56420194)
```

### pncJunction_202

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（15 个，依次单击后 Enter）：
```text
(-122.32512280, 37.56706460)
(-122.32495800, 37.56712474)
(-122.32495930, 37.56714123)
(-122.32495440, 37.56715395)
(-122.32494230, 37.56716677)
(-122.32506370, 37.56736856)
(-122.32507890, 37.56736602)
(-122.32509760, 37.56736845)
(-122.32511640, 37.56738191)
(-122.32522590, 37.56732148)
(-122.32522490, 37.56729649)
(-122.32523110, 37.56728201)
(-122.32524570, 37.56726657)
(-122.32516040, 37.56707502)
(-122.32512830, 37.56706778)
```

### pncJunction_203

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（8 个，依次单击后 Enter）：
```text
(-122.33071640, 37.56057148)
(-122.33053510, 37.56073693)
(-122.33053270, 37.56075532)
(-122.33050460, 37.56079258)
(-122.33057360, 37.56083747)
(-122.33082290, 37.56060839)
(-122.33075490, 37.56056121)
(-122.33072580, 37.56057068)
```

### pncJunction_204

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（7 个，依次单击后 Enter）：
```text
(-122.32573910, 37.55708983)
(-122.32571270, 37.55715606)
(-122.32574430, 37.55716693)
(-122.32578760, 37.55719190)
(-122.32584510, 37.55714861)
(-122.32582530, 37.55712752)
(-122.32581040, 37.55709441)
```

### pncJunction_205

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32874460, 37.55940719)
(-122.32876240, 37.55946909)
(-122.32885300, 37.55945081)
(-122.32883680, 37.55939131)
```

### pncJunction_206

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32701930, 37.55982906)
(-122.32703590, 37.55981878)
(-122.32712950, 37.55993030)
(-122.32711420, 37.55994016)
```

### pncJunction_207

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32835980, 37.56528477)
(-122.32829470, 37.56522202)
(-122.32825970, 37.56524375)
(-122.32832330, 37.56530377)
```

### pncJunction_208

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（17 个，依次单击后 Enter）：
```text
(-122.32400270, 37.56563969)
(-122.32388860, 37.56572272)
(-122.32390100, 37.56572975)
(-122.32390830, 37.56574598)
(-122.32390640, 37.56576306)
(-122.32388780, 37.56579288)
(-122.32398520, 37.56588372)
(-122.32400100, 37.56587485)
(-122.32401600, 37.56587202)
(-122.32404120, 37.56588293)
(-122.32416890, 37.56579271)
(-122.32415630, 37.56577646)
(-122.32415770, 37.56576750)
(-122.32417250, 37.56575185)
(-122.32405890, 37.56564444)
(-122.32403870, 37.56565268)
(-122.32401660, 37.56564935)
```

### pncJunction_209

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32889500, 37.55961540)
(-122.32888660, 37.55958571)
(-122.32878370, 37.55960435)
(-122.32879300, 37.55963705)
```

### pncJunction_210

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(-122.32177680, 37.56375249)
(-122.32184870, 37.56366777)
(-122.32183400, 37.56365506)
(-122.32174510, 37.56372703)
(-122.32177020, 37.56374777)
```

### pncJunction_211

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（16 个，依次单击后 Enter）：
```text
(-122.32739830, 37.55955609)
(-122.32733330, 37.55960138)
(-122.32733640, 37.55962595)
(-122.32733140, 37.55964325)
(-122.32731460, 37.55966201)
(-122.32742160, 37.55977308)
(-122.32745660, 37.55977364)
(-122.32747490, 37.55977742)
(-122.32750210, 37.55978974)
(-122.32764810, 37.55974487)
(-122.32765010, 37.55971688)
(-122.32766290, 37.55968138)
(-122.32757530, 37.55956286)
(-122.32751640, 37.55956309)
(-122.32748770, 37.55955391)
(-122.32744560, 37.55952285)
```

### pncJunction_212

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(-122.32908010, 37.56299312)
(-122.32898270, 37.56292681)
(-122.32883990, 37.56306885)
(-122.32892750, 37.56313355)
(-122.32903210, 37.56303877)
```

### pncJunction_213

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（17 个，依次单击后 Enter）：
```text
(-122.32934780, 37.56029434)
(-122.32910640, 37.56044578)
(-122.32904790, 37.56045587)
(-122.32899720, 37.56047147)
(-122.32894580, 37.56041269)
(-122.32896040, 37.56040403)
(-122.32894430, 37.56038627)
(-122.32893110, 37.56039580)
(-122.32887890, 37.56033698)
(-122.32890550, 37.56029969)
(-122.32891690, 37.56027387)
(-122.32908580, 37.56017101)
(-122.32911510, 37.56017508)
(-122.32914030, 37.56017228)
(-122.32918630, 37.56015117)
(-122.32935430, 37.56025037)
(-122.32934860, 37.56029390)
```

### pncJunction_214

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（12 个，依次单击后 Enter）：
```text
(-122.32744580, 37.56430307)
(-122.32723280, 37.56441815)
(-122.32738450, 37.56460913)
(-122.32753140, 37.56453734)
(-122.32751010, 37.56449763)
(-122.32750930, 37.56446110)
(-122.32751660, 37.56444312)
(-122.32754200, 37.56440706)
(-122.32758090, 37.56437705)
(-122.32751430, 37.56430813)
(-122.32747250, 37.56431014)
(-122.32744930, 37.56430001)
```

### pncJunction_215

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（12 个，依次单击后 Enter）：
```text
(-122.32352880, 37.56240890)
(-122.32343980, 37.56232743)
(-122.32337090, 37.56237410)
(-122.32335940, 37.56235777)
(-122.32330290, 37.56239458)
(-122.32327690, 37.56239300)
(-122.32321580, 37.56244261)
(-122.32331980, 37.56255330)
(-122.32345730, 37.56245950)
(-122.32347070, 37.56247013)
(-122.32349230, 37.56245266)
(-122.32348500, 37.56244084)
```

### pncJunction_216

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（7 个，依次单击后 Enter）：
```text
(-122.32506010, 37.55744588)
(-122.32515920, 37.55752115)
(-122.32516150, 37.55755179)
(-122.32518140, 37.55758599)
(-122.32509540, 37.55765724)
(-122.32492520, 37.55753066)
(-122.32502540, 37.55744743)
```

### pncJunction_217

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32818430, 37.55915314)
(-122.32813680, 37.55919690)
(-122.32820630, 37.55925938)
(-122.32825890, 37.55922000)
```

### pncJunction_218

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（7 个，依次单击后 Enter）：
```text
(-122.32169470, 37.55931721)
(-122.32159070, 37.55921620)
(-122.32159050, 37.55918834)
(-122.32181870, 37.55902283)
(-122.32196090, 37.55915445)
(-122.32174680, 37.55932096)
(-122.32171470, 37.55931492)
```

### pncJunction_219

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（6 个，依次单击后 Enter）：
```text
(-122.32198360, 37.56387212)
(-122.32203030, 37.56391426)
(-122.32197780, 37.56394058)
(-122.32196140, 37.56392587)
(-122.32192110, 37.56393203)
(-122.32190220, 37.56391354)
```

### pncJunction_220

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32813540, 37.56385286)
(-122.32811120, 37.56387529)
(-122.32820900, 37.56393513)
(-122.32823390, 37.56390895)
```

### pncJunction_221

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（16 个，依次单击后 Enter）：
```text
(-122.32470530, 37.56160856)
(-122.32457600, 37.56149306)
(-122.32454720, 37.56149952)
(-122.32453040, 37.56149785)
(-122.32451760, 37.56149194)
(-122.32431730, 37.56166647)
(-122.32432960, 37.56168555)
(-122.32432950, 37.56170026)
(-122.32431790, 37.56171861)
(-122.32442110, 37.56181232)
(-122.32445740, 37.56180632)
(-122.32447330, 37.56181000)
(-122.32448740, 37.56182053)
(-122.32470940, 37.56166742)
(-122.32470100, 37.56165382)
(-122.32470150, 37.56161731)
```

### pncJunction_222

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（11 个，依次单击后 Enter）：
```text
(-122.32641770, 37.55885745)
(-122.32633800, 37.55879109)
(-122.32634330, 37.55875184)
(-122.32633670, 37.55872964)
(-122.32632470, 37.55870899)
(-122.32641740, 37.55864377)
(-122.32659760, 37.55879607)
(-122.32650540, 37.55886665)
(-122.32649130, 37.55885935)
(-122.32647460, 37.55885635)
(-122.32643630, 37.55885535)
```

### pncJunction_223

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（10 个，依次单击后 Enter）：
```text
(-122.32365400, 37.56063508)
(-122.32373390, 37.56070965)
(-122.32372220, 37.56071890)
(-122.32371360, 37.56074451)
(-122.32347720, 37.56089835)
(-122.32336830, 37.56079903)
(-122.32358850, 37.56063946)
(-122.32361480, 37.56064739)
(-122.32362800, 37.56064696)
(-122.32364480, 37.56063999)
```

### pncJunction_224

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32883970, 37.55981278)
(-122.32885210, 37.55985584)
(-122.32895970, 37.55984155)
(-122.32894790, 37.55979511)
```

### pncJunction_225

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（10 个，依次单击后 Enter）：
```text
(-122.32271210, 37.56301526)
(-122.32280220, 37.56295488)
(-122.32279340, 37.56293209)
(-122.32279240, 37.56291429)
(-122.32280240, 37.56289006)
(-122.32272490, 37.56281984)
(-122.32255720, 37.56293599)
(-122.32263650, 37.56300545)
(-122.32265880, 37.56300210)
(-122.32269450, 37.56300781)
```

### pncJunction_226

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.33063630, 37.56053690)
(-122.33052220, 37.56047939)
(-122.33040090, 37.56064334)
(-122.33050010, 37.56066452)
```

### pncJunction_227

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（6 个，依次单击后 Enter）：
```text
(-122.33003490, 37.56136992)
(-122.33005230, 37.56134384)
(-122.32995110, 37.56128641)
(-122.32986140, 37.56141472)
(-122.32995690, 37.56145934)
(-122.33002300, 37.56138125)
```

### pncJunction_228

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（10 个，依次单击后 Enter）：
```text
(-122.32207940, 37.56322381)
(-122.32195240, 37.56328577)
(-122.32195320, 37.56330229)
(-122.32194210, 37.56333336)
(-122.32205850, 37.56342464)
(-122.32222140, 37.56331120)
(-122.32213900, 37.56322528)
(-122.32211940, 37.56323176)
(-122.32210470, 37.56323058)
(-122.32208810, 37.56321921)
```

### pncJunction_229

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32217270, 37.56412877)
(-122.32213020, 37.56408809)
(-122.32223770, 37.56402210)
(-122.32228450, 37.56406446)
```

### pncJunction_230

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32868880, 37.55916413)
(-122.32870560, 37.55923509)
(-122.32879970, 37.55922316)
(-122.32878280, 37.55915044)
```

### pncJunction_231

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(-122.32560480, 37.55709135)
(-122.32562050, 37.55715384)
(-122.32555550, 37.55717931)
(-122.32550600, 37.55713457)
(-122.32552670, 37.55710930)
```

### pncJunction_232

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(-122.32679940, 37.56636320)
(-122.32671900, 37.56629828)
(-122.32686740, 37.56620518)
(-122.32694530, 37.56626542)
(-122.32684870, 37.56633235)
```

### pncJunction_233

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32370730, 37.56538176)
(-122.32362070, 37.56530159)
(-122.32349500, 37.56538296)
(-122.32358580, 37.56546607)
```

### pncJunction_234

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(-122.32492570, 37.56144115)
(-122.32481280, 37.56135018)
(-122.32500400, 37.56121166)
(-122.32512710, 37.56130336)
(-122.32498760, 37.56139760)
```

### pncJunction_235

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（12 个，依次单击后 Enter）：
```text
(-122.32171800, 37.56372089)
(-122.32181680, 37.56363555)
(-122.32180520, 37.56362186)
(-122.32180320, 37.56361279)
(-122.32181120, 37.56359497)
(-122.32170670, 37.56348989)
(-122.32169900, 37.56351204)
(-122.32168900, 37.56352050)
(-122.32155130, 37.56361649)
(-122.32166690, 37.56370834)
(-122.32169010, 37.56369357)
(-122.32170850, 37.56370901)
```

### pncJunction_236

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32969860, 37.56201285)
(-122.32962440, 37.56200729)
(-122.32965300, 37.56191217)
(-122.32972180, 37.56192731)
```

### pncJunction_237

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32573920, 37.56678575)
(-122.32581120, 37.56674851)
(-122.32593470, 37.56689205)
(-122.32585630, 37.56693026)
```

### pncJunction_238

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32714440, 37.55976479)
(-122.32718040, 37.55974467)
(-122.32727040, 37.55985087)
(-122.32723360, 37.55986945)
```

### pncJunction_239

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（7 个，依次单击后 Enter）：
```text
(-122.32164110, 37.56386838)
(-122.32163580, 37.56379650)
(-122.32167080, 37.56377623)
(-122.32172650, 37.56381319)
(-122.32168270, 37.56389427)
(-122.32166990, 37.56387770)
(-122.32165740, 37.56387212)
```

### pncJunction_240

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32278630, 37.56453505)
(-122.32275180, 37.56450239)
(-122.32263060, 37.56458337)
(-122.32266990, 37.56462060)
```

### pncJunction_241

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（18 个，依次单击后 Enter）：
```text
(-122.32231290, 37.56409135)
(-122.32222290, 37.56417937)
(-122.32224390, 37.56420149)
(-122.32224680, 37.56421291)
(-122.32224220, 37.56422547)
(-122.32223160, 37.56423621)
(-122.32220680, 37.56425306)
(-122.32231800, 37.56435464)
(-122.32234270, 37.56434534)
(-122.32235580, 37.56434778)
(-122.32237500, 37.56436202)
(-122.32252960, 37.56428836)
(-122.32252130, 37.56427807)
(-122.32252130, 37.56426353)
(-122.32253560, 37.56424817)
(-122.32236500, 37.56409297)
(-122.32234150, 37.56410304)
(-122.32231840, 37.56409503)
```

### pncJunction_242

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32360240, 37.56235483)
(-122.32351170, 37.56228665)
(-122.32349700, 37.56229817)
(-122.32358780, 37.56236547)
```

### pncJunction_243

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32527200, 37.56751443)
(-122.32529800, 37.56753892)
(-122.32538280, 37.56747791)
(-122.32535690, 37.56745513)
```

### pncJunction_244

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（7 个，依次单击后 Enter）：
```text
(-122.32919330, 37.56274615)
(-122.32906570, 37.56285714)
(-122.32916450, 37.56293334)
(-122.32923320, 37.56287380)
(-122.32923180, 37.56284902)
(-122.32924990, 37.56282450)
(-122.32928060, 37.56279713)
```

### pncJunction_245

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(-122.32864540, 37.56342247)
(-122.32856250, 37.56336947)
(-122.32869200, 37.56323959)
(-122.32877210, 37.56328592)
(-122.32875390, 37.56331015)
```

### pncJunction_246

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32772350, 37.56419277)
(-122.32768950, 37.56421471)
(-122.32776650, 37.56429035)
(-122.32780360, 37.56426647)
```

### pncJunction_247

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（17 个，依次单击后 Enter）：
```text
(-122.32322690, 37.56487324)
(-122.32320160, 37.56488424)
(-122.32318580, 37.56488493)
(-122.32317240, 37.56488173)
(-122.32314890, 37.56486777)
(-122.32305030, 37.56494913)
(-122.32306320, 37.56496144)
(-122.32306960, 37.56498686)
(-122.32305800, 37.56501482)
(-122.32304600, 37.56502337)
(-122.32313030, 37.56509675)
(-122.32316560, 37.56508949)
(-122.32318090, 37.56509465)
(-122.32320100, 37.56510834)
(-122.32332450, 37.56501938)
(-122.32332340, 37.56498496)
(-122.32333390, 37.56495568)
```

### pncJunction_248

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（21 个，依次单击后 Enter）：
```text
(-122.32832400, 37.56551904)
(-122.32816440, 37.56556813)
(-122.32813560, 37.56554065)
(-122.32811360, 37.56552906)
(-122.32806340, 37.56552599)
(-122.32796780, 37.56542951)
(-122.32799600, 37.56540877)
(-122.32798870, 37.56537955)
(-122.32811470, 37.56528454)
(-122.32812990, 37.56529524)
(-122.32814260, 37.56529759)
(-122.32817710, 37.56529230)
(-122.32824620, 37.56536717)
(-122.32837550, 37.56529784)
(-122.32834240, 37.56536794)
(-122.32833470, 37.56536978)
(-122.32833300, 37.56537391)
(-122.32833670, 37.56538477)
(-122.32831710, 37.56548704)
(-122.32831980, 37.56550456)
(-122.32832810, 37.56551807)
```

### pncJunction_249

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32755790, 37.56483569)
(-122.32752920, 37.56479368)
(-122.32767690, 37.56474488)
(-122.32770960, 37.56477986)
```

### pncJunction_250

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（20 个，依次单击后 Enter）：
```text
(-122.32628160, 37.56644064)
(-122.32620840, 37.56650034)
(-122.32614560, 37.56650603)
(-122.32615320, 37.56651757)
(-122.32615490, 37.56653291)
(-122.32615000, 37.56654772)
(-122.32613940, 37.56655822)
(-122.32629710, 37.56670025)
(-122.32632870, 37.56668309)
(-122.32634340, 37.56668045)
(-122.32636140, 37.56668287)
(-122.32639360, 37.56670533)
(-122.32648980, 37.56663094)
(-122.32647890, 37.56661113)
(-122.32648080, 37.56659941)
(-122.32649090, 37.56658943)
(-122.32639800, 37.56650757)
(-122.32638510, 37.56650922)
(-122.32635410, 37.56650336)
(-122.32631840, 37.56647392)
```

### pncJunction_251

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（15 个，依次单击后 Enter）：
```text
(-122.32873230, 37.55881256)
(-122.32861950, 37.55882675)
(-122.32857920, 37.55881838)
(-122.32855100, 37.55886641)
(-122.32848310, 37.55892326)
(-122.32854790, 37.55898210)
(-122.32856790, 37.55902181)
(-122.32858590, 37.55902314)
(-122.32860990, 37.55903121)
(-122.32876120, 37.55900397)
(-122.32875980, 37.55897941)
(-122.32876710, 37.55895954)
(-122.32879400, 37.55893319)
(-122.32877010, 37.55883442)
(-122.32874130, 37.55882060)
```

### pncJunction_252

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32802580, 37.56406168)
(-122.32806910, 37.56402407)
(-122.32800350, 37.56396630)
(-122.32795100, 37.56401389)
```

### pncJunction_253

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（5 个，依次单击后 Enter）：
```text
(-122.32957100, 37.56246122)
(-122.32959900, 37.56239496)
(-122.32950760, 37.56237557)
(-122.32943560, 37.56250826)
(-122.32951000, 37.56254401)
```

### pncJunction_254

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32558180, 37.56686463)
(-122.32553730, 37.56688769)
(-122.32565640, 37.56703193)
(-122.32570370, 37.56700522)
```

### pncJunction_255

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（19 个，依次单击后 Enter）：
```text
(-122.32482490, 37.56651913)
(-122.32478260, 37.56645367)
(-122.32476850, 37.56645900)
(-122.32474540, 37.56645667)
(-122.32473100, 37.56644780)
(-122.32468490, 37.56649311)
(-122.32460920, 37.56653392)
(-122.32462500, 37.56656342)
(-122.32462920, 37.56658103)
(-122.32462870, 37.56660286)
(-122.32461000, 37.56664150)
(-122.32467470, 37.56674642)
(-122.32469540, 37.56674169)
(-122.32470640, 37.56674390)
(-122.32487160, 37.56667453)
(-122.32480140, 37.56656438)
(-122.32479940, 37.56655032)
(-122.32480300, 37.56653781)
(-122.32481250, 37.56652734)
```

### pncJunction_256

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32491820, 37.56676879)
(-122.32480140, 37.56685600)
(-122.32485850, 37.56694457)
(-122.32497520, 37.56685412)
```

### pncJunction_257

- 工具：`element-pncJunction` → `draw-tool-pncJunction-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(-122.32551520, 37.56085889)
(-122.32555320, 37.56083132)
(-122.32566570, 37.56092037)
(-122.32562450, 37.56095274)
```

## 线状实体（160）

### stopSign_1

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32735850, 37.55970412)
(-122.32738200, 37.55972811)
```

### stopSign_2

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32922220, 37.56017406)
(-122.32918660, 37.56015246)
```

### stopSign_3

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32926370, 37.56019879)
(-122.32922170, 37.56017438)
```

### stopSign_4

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32510280, 37.55748106)
(-122.32507810, 37.55746250)
```

### stopSign_5

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32852580, 37.55895869)
(-122.32854890, 37.55898020)
```

### stopSign_6

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32833750, 37.56536883)
(-122.32835130, 37.56534152)
```

### stopSign_7

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.33063620, 37.56064951)
(-122.33059230, 37.56068952)
```

### stopSign_8

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32878050, 37.55888615)
(-122.32877120, 37.55884924)
```

### stopSign_9

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32865510, 37.55882491)
(-122.32859920, 37.55883239)
```

### stopSign_10

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32869920, 37.55901266)
(-122.32873350, 37.55900688)
```

### stopSign_11

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32202350, 37.56325204)
(-122.32198850, 37.56327071)
```

### stopSign_12

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32760860, 37.55960961)
(-122.32759130, 37.55958767)
```

### stopSign_13

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32738220, 37.55972815)
(-122.32741920, 37.55976568)
```

### stopSign_14

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32897120, 37.56043912)
(-122.32899470, 37.56046407)
```

### stopSign_15

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32923340, 37.56036345)
(-122.32927120, 37.56034034)
```

### stopSign_16

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32164010, 37.56383716)
(-122.32164260, 37.56386630)
```

### stopSign_17

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32638150, 37.55882239)
(-122.32640360, 37.55884380)
```

### stopSign_18

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32927140, 37.56034039)
(-122.32931270, 37.56031330)
```

### stopSign_19

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32898840, 37.56023417)
(-122.32896220, 37.56024963)
```

### stopSign_20

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32368950, 37.56067170)
(-122.32367430, 37.56065719)
```

### stopSign_21

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32855010, 37.55898097)
(-122.32856750, 37.55901558)
```

### stopSign_22

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32174590, 37.56369559)
(-122.32177210, 37.56367227)
```

### stopSign_23

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32739480, 37.55956096)
(-122.32736800, 37.55958052)
```

### stopSign_24

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32894960, 37.56040912)
(-122.32897140, 37.56043903)
```

### stopSign_25

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32760490, 37.55975714)
(-122.32764400, 37.55974444)
```

### stopSign_26

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32757090, 37.55976773)
(-122.32760450, 37.55975674)
```

### signal_27

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32225280, 37.56415359)
(-122.32222770, 37.56417839)
```

### signal_28

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32727370, 37.56439583)
(-122.32723770, 37.56441561)
```

### signal_29

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32727370, 37.56439583)
(-122.32723770, 37.56441561)
```

### signal_30

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32727370, 37.56439583)
(-122.32723770, 37.56441561)
```

### signal_31

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32823170, 37.56554653)
(-122.32826760, 37.56553453)
```

### signal_32

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32823170, 37.56554653)
(-122.32826760, 37.56553453)
```

### signal_33

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32823170, 37.56554653)
(-122.32826760, 37.56553453)
```

### signal_34

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32823170, 37.56554653)
(-122.32826760, 37.56553453)
```

### signal_35

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32225280, 37.56415359)
(-122.32222770, 37.56417839)
```

### signal_36

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32733530, 37.56436257)
(-122.32730540, 37.56437856)
```

### signal_37

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32479050, 37.56670449)
(-122.32484070, 37.56668361)
```

### signal_38

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32518580, 37.56713320)
(-122.32517180, 37.56710766)
```

### signal_39

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32518580, 37.56713320)
(-122.32517180, 37.56710766)
```

### signal_40

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32518580, 37.56713320)
(-122.32517180, 37.56710766)
```

### signal_41

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32503630, 37.56709501)
(-122.32498980, 37.56711451)
```

### signal_42

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32467620, 37.56168847)
(-122.32470690, 37.56166655)
```

### signal_43

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32644620, 37.56655194)
(-122.32642480, 37.56653208)
```

### signal_44

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32503630, 37.56709501)
(-122.32498980, 37.56711451)
```

### signal_45

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32644620, 37.56655194)
(-122.32642480, 37.56653208)
```

### signal_46

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32644620, 37.56655194)
(-122.32642480, 37.56653208)
```

### signal_47

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32620680, 37.56650216)
(-122.32615940, 37.56650673)
```

### signal_48

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32623690, 37.56648252)
(-122.32620990, 37.56650522)
```

### signal_49

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32822130, 37.56534328)
(-122.32819350, 37.56531396)
```

### signal_50

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32463970, 37.56668591)
(-122.32465770, 37.56671945)
```

### signal_51

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32459200, 37.56174572)
(-122.32461980, 37.56172680)
```

### signal_52

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32392690, 37.56582762)
(-122.32395100, 37.56585084)
```

### signal_53

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32245480, 37.56432227)
(-122.32249770, 37.56430263)
```

### signal_54

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32394340, 37.56568581)
(-122.32391100, 37.56570967)
```

### signal_55

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32467620, 37.56168847)
(-122.32470690, 37.56166655)
```

### signal_56

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32245480, 37.56432227)
(-122.32249770, 37.56430263)
```

### signal_57

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32274870, 37.56298749)
(-122.32278360, 37.56296436)
```

### signal_58

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32480100, 37.56648273)
(-122.32478490, 37.56645464)
```

### signal_59

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32480100, 37.56648273)
(-122.32478490, 37.56645464)
```

### signal_60

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32479050, 37.56670449)
(-122.32484070, 37.56668361)
```

### signal_61

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32822130, 37.56534328)
(-122.32819350, 37.56531396)
```

### signal_62

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32502800, 37.56730810)
(-122.32504530, 37.56733678)
```

### signal_63

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32644620, 37.56655194)
(-122.32642480, 37.56653208)
```

### signal_64

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32745960, 37.56456692)
(-122.32749240, 37.56455251)
```

### signal_65

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32226540, 37.56430580)
(-122.32229910, 37.56433298)
```

### signal_66

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32801390, 37.56536265)
(-122.32799200, 37.56538119)
```

### signal_67

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32274870, 37.56298749)
(-122.32278360, 37.56296436)
```

### signal_68

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32327220, 37.56491428)
(-122.32324350, 37.56489064)
```

### signal_69

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32479050, 37.56670449)
(-122.32484070, 37.56668361)
```

### signal_70

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32226540, 37.56430580)
(-122.32229910, 37.56433298)
```

### signal_71

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32464880, 37.56156110)
(-122.32462060, 37.56153769)
```

### signal_72

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32260500, 37.56297459)
(-122.32262720, 37.56299609)
```

### signal_73

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32623690, 37.56648252)
(-122.32620990, 37.56650522)
```

### signal_74

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32439850, 37.56159690)
(-122.32437310, 37.56161913)
```

### signal_75

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32439850, 37.56159690)
(-122.32437310, 37.56161913)
```

### signal_76

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32435400, 37.56175013)
(-122.32437700, 37.56177059)
```

### signal_77

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32745960, 37.56456692)
(-122.32749240, 37.56455251)
```

### signal_78

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32800780, 37.56546883)
(-122.32803190, 37.56549251)
```

### signal_79

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32276750, 37.56286216)
(-122.32272500, 37.56282140)
```

### signal_80

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32276750, 37.56286216)
(-122.32272500, 37.56282140)
```

### signal_81

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32516980, 37.56735198)
(-122.32518920, 37.56733998)
```

### signal_82

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32435400, 37.56175013)
(-122.32437700, 37.56177059)
```

### signal_83

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32644620, 37.56655194)
(-122.32642480, 37.56653208)
```

### signal_84

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32480100, 37.56648273)
(-122.32478490, 37.56645464)
```

### signal_85

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32411080, 37.56569698)
(-122.32407940, 37.56566795)
```

### signal_86

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32225280, 37.56415359)
(-122.32222770, 37.56417839)
```

### signal_87

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32502800, 37.56730810)
(-122.32504530, 37.56733678)
```

### signal_88

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32276750, 37.56286216)
(-122.32272500, 37.56282140)
```

### signal_89

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32326400, 37.56505974)
(-122.32329960, 37.56503585)
```

### signal_90

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32502800, 37.56730810)
(-122.32504530, 37.56733678)
```

### signal_91

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32245480, 37.56432227)
(-122.32249770, 37.56430263)
```

### signal_92

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32745960, 37.56456692)
(-122.32749240, 37.56455251)
```

### signal_93

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32326400, 37.56505974)
(-122.32329960, 37.56503585)
```

### signal_94

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32442210, 37.56157559)
(-122.32439920, 37.56159753)
```

### signal_95

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32411080, 37.56569698)
(-122.32407940, 37.56566795)
```

### signal_96

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32260500, 37.56297459)
(-122.32262720, 37.56299609)
```

### signal_97

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32260500, 37.56297459)
(-122.32262720, 37.56299609)
```

### signal_98

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32754890, 37.56434689)
(-122.32751550, 37.56431278)
```

### signal_99

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32309810, 37.56491013)
(-122.32306420, 37.56494001)
```

### signal_100

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32464880, 37.56156110)
(-122.32462060, 37.56153769)
```

### signal_101

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32754890, 37.56434689)
(-122.32751550, 37.56431278)
```

### signal_102

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32754890, 37.56434689)
(-122.32751550, 37.56431278)
```

### signal_103

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32464880, 37.56156110)
(-122.32462060, 37.56153769)
```

### signal_104

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32411080, 37.56569698)
(-122.32407940, 37.56566795)
```

### signal_105

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32226540, 37.56430580)
(-122.32229910, 37.56433298)
```

### signal_106

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32439850, 37.56159690)
(-122.32437310, 37.56161913)
```

### signal_107

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32822130, 37.56534328)
(-122.32819350, 37.56531396)
```

### signal_108

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32733530, 37.56436257)
(-122.32730540, 37.56437856)
```

### signal_109

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32326400, 37.56505974)
(-122.32329960, 37.56503585)
```

### signal_110

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32800780, 37.56546883)
(-122.32803190, 37.56549251)
```

### signal_111

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32745960, 37.56456692)
(-122.32749240, 37.56455251)
```

### signal_112

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32435400, 37.56175013)
(-122.32437700, 37.56177059)
```

### signal_113

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32244630, 37.56416935)
(-122.32240090, 37.56412704)
```

### signal_114

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32327220, 37.56491428)
(-122.32324350, 37.56489064)
```

### signal_115

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32646000, 37.56665324)
(-122.32649030, 37.56662959)
```

### signal_116

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32392690, 37.56582762)
(-122.32395100, 37.56585084)
```

### signal_117

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32467620, 37.56168847)
(-122.32470690, 37.56166655)
```

### signal_118

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32646000, 37.56665324)
(-122.32649030, 37.56662959)
```

### signal_119

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32620680, 37.56650216)
(-122.32615940, 37.56650673)
```

### signal_120

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32643500, 37.56667301)
(-122.32645980, 37.56665309)
```

### signal_121

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32309810, 37.56491013)
(-122.32306420, 37.56494001)
```

### signal_122

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32308840, 37.56506014)
(-122.32311240, 37.56508031)
```

### signal_123

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32244630, 37.56416935)
(-122.32240090, 37.56412704)
```

### signal_124

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32516980, 37.56735198)
(-122.32518920, 37.56733998)
```

### signal_125

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32308840, 37.56506014)
(-122.32311240, 37.56508031)
```

### signal_126

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32410790, 37.56583423)
(-122.32414210, 37.56580924)
```

### signal_127

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32309810, 37.56491013)
(-122.32306420, 37.56494001)
```

### signal_128

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32800780, 37.56546883)
(-122.32803190, 37.56549251)
```

### signal_129

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32308840, 37.56506014)
(-122.32311240, 37.56508031)
```

### signal_130

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32516980, 37.56735198)
(-122.32518920, 37.56733998)
```

### signal_131

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32801390, 37.56536265)
(-122.32799200, 37.56538119)
```

### signal_132

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32244630, 37.56416935)
(-122.32240090, 37.56412704)
```

### signal_133

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32410790, 37.56583423)
(-122.32414210, 37.56580924)
```

### signal_134

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32327220, 37.56491428)
(-122.32324350, 37.56489064)
```

### signal_135

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32801390, 37.56536265)
(-122.32799200, 37.56538119)
```

### signal_136

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32394340, 37.56568581)
(-122.32391100, 37.56570967)
```

### signal_137

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32644620, 37.56655194)
(-122.32642480, 37.56653208)
```

### signal_138

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32623420, 37.56664141)
(-122.32626010, 37.56666535)
```

### signal_139

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32503630, 37.56709501)
(-122.32498980, 37.56711451)
```

### signal_140

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32394340, 37.56568581)
(-122.32391100, 37.56570967)
```

### signal_141

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32410790, 37.56583423)
(-122.32414210, 37.56580924)
```

### signal_142

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32623420, 37.56664141)
(-122.32626010, 37.56666535)
```

### signal_143

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32800780, 37.56546883)
(-122.32803190, 37.56549251)
```

### signal_144

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32623420, 37.56664141)
(-122.32626010, 37.56666535)
```

### signal_145

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32623420, 37.56664141)
(-122.32626010, 37.56666535)
```

### signal_146

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32459200, 37.56174572)
(-122.32461980, 37.56172680)
```

### signal_147

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32623420, 37.56664141)
(-122.32626010, 37.56666535)
```

### signal_148

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32467120, 37.56650024)
(-122.32461970, 37.56652895)
```

### signal_149

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32467120, 37.56650024)
(-122.32461970, 37.56652895)
```

### signal_150

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32467120, 37.56650024)
(-122.32461970, 37.56652895)
```

### signal_151

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32643500, 37.56667301)
(-122.32645980, 37.56665309)
```

### signal_152

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32463970, 37.56668591)
(-122.32465770, 37.56671945)
```

### signal_153

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32463970, 37.56668591)
(-122.32465770, 37.56671945)
```

### signal_154

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32801390, 37.56536265)
(-122.32799200, 37.56538119)
```

### signal_155

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32392690, 37.56582762)
(-122.32395100, 37.56585084)
```

### signal_156

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32442210, 37.56157559)
(-122.32439920, 37.56159753)
```

### speedBump_157

- 工具：`element-speedBump` → `draw-tool-speedBump-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32671350, 37.55896758)
(-122.32674740, 37.55893995)
```

### speedBump_158

- 工具：`element-speedBump` → `draw-tool-speedBump-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32559410, 37.55800936)
(-122.32555720, 37.55803721)
```

### speedBump_159

- 工具：`element-speedBump` → `draw-tool-speedBump-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32671090, 37.55896535)
(-122.32667530, 37.55899563)
```

### speedBump_160

- 工具：`element-speedBump` → `draw-tool-speedBump-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.32559430, 37.55800929)
(-122.32563390, 37.55798045)
```

## Road 分组（943）

在 LayerTree 中按顺序点击 `+ Road` 创建 `road_1…`，多 section 用 Inspector 的 Add section，然后把对应 lane 行拖进 section：

- road_1（junctionId=637）：section_1: [lane_794, lane_82]
- road_2（junctionId=294）：section_1: [lane_321]
- road_3：section_1: [lane_1, lane_192]
- road_4（junctionId=1228）：section_1: [lane_2, lane_386]
- road_5（junctionId=636）：section_1: [lane_198, lane_3]
- road_6（junctionId=636）：section_1: [lane_604, lane_4]
- road_7：section_1: [lane_405]
- road_8：section_1: [lane_1269]
- road_9：section_1: [lane_973]
- road_10：section_1: [lane_237]
- road_11：section_1: [lane_414]
- road_12（junctionId=1226）：section_1: [lane_302]
- road_13（junctionId=2613）：section_1: [lane_139, lane_5]
- road_14（junctionId=1212）：section_1: [lane_667]
- road_15（junctionId=2613）：section_1: [lane_6]
- road_16：section_1: [lane_7]
- road_17：section_1: [lane_9, lane_8]
- road_18（junctionId=420）：section_1: [lane_10]
- road_19（junctionId=2613）：section_1: [lane_11, lane_437]
- road_20（junctionId=2613）：section_1: [lane_12]
- road_21（junctionId=1223）：section_1: [lane_13]
- road_22（junctionId=173）：section_1: [lane_14]
- road_23：section_1: [lane_821]
- road_24：section_1: [lane_15]
- road_25：section_1: [lane_17, lane_16]
- road_26：section_1: [lane_18]
- road_27：section_1: [lane_1037]
- road_28：section_1: [lane_19]
- road_29：section_1: [lane_20]
- road_30（junctionId=190）：section_1: [lane_1048]
- road_31：section_1: [lane_1181]
- road_32：section_1: [lane_605, lane_21]
- road_33：section_1: [lane_1040]
- road_34：section_1: [lane_748]
- road_35：section_1: [lane_22]
- road_36：section_1: [lane_986, lane_478]
- road_37：section_1: [lane_23, lane_529]
- road_38（junctionId=274）：section_1: [lane_24]
- road_39（junctionId=1233）：section_1: [lane_470]
- road_40：section_1: [lane_25]
- road_41（junctionId=170）：section_1: [lane_1154]
- road_42（junctionId=407）：section_1: [lane_26]
- road_43：section_1: [lane_27]
- road_44（junctionId=1352）：section_1: [lane_28]
- road_45：section_1: [lane_994, lane_29]
- road_46：section_1: [lane_291, lane_30]
- road_47（junctionId=1384）：section_1: [lane_433]
- road_48（junctionId=351）：section_1: [lane_378]
- road_49（junctionId=343）：section_1: [lane_31]
- road_50（junctionId=1214）：section_1: [lane_363]
- road_51：section_1: [lane_32]
- road_52（junctionId=1227）：section_1: [lane_1237]
- road_53（junctionId=343）：section_1: [lane_757]
- road_54（junctionId=1217）：section_1: [lane_967]
- road_55（junctionId=1222）：section_1: [lane_33]
- road_56：section_1: [lane_34]
- road_57：section_1: [lane_35]
- road_58（junctionId=1384）：section_1: [lane_37, lane_651, lane_36]
- road_59（junctionId=1384）：section_1: [lane_515]
- road_60（junctionId=294）：section_1: [lane_581]
- road_61（junctionId=294）：section_1: [lane_38]
- road_62（junctionId=1556）：section_1: [lane_39]
- road_63（junctionId=1556）：section_1: [lane_142]
- road_64：section_1: [lane_602, lane_249]
- road_65（junctionId=475）：section_1: [lane_41, lane_40]
- road_66（junctionId=351）：section_1: [lane_786]
- road_67：section_1: [lane_42]
- road_68（junctionId=190）：section_1: [lane_43]
- road_69（junctionId=190）：section_1: [lane_594]
- road_70：section_1: [lane_44, lane_856]
- road_71：section_1: [lane_1129, lane_66, lane_45]
- road_72：section_1: [lane_703, lane_46, lane_51]
- road_73（junctionId=1231）：section_1: [lane_47]
- road_74（junctionId=1231）：section_1: [lane_441]
- road_75（junctionId=190）：section_1: [lane_48]
- road_76（junctionId=1231）：section_1: [lane_49]
- road_77（junctionId=1224）：section_1: [lane_265]
- road_78（junctionId=343）：section_1: [lane_50]
- road_79（junctionId=343）：section_1: [lane_52]
- road_80（junctionId=2613）：section_1: [lane_53, lane_817]
- road_81（junctionId=343）：section_1: [lane_661]
- road_82（junctionId=1218）：section_1: [lane_1244]
- road_83（junctionId=1231）：section_1: [lane_54]
- road_84（junctionId=1231）：section_1: [lane_611, lane_1143]
- road_85（junctionId=1227）：section_1: [lane_55]
- road_86（junctionId=1228）：section_1: [lane_56]
- road_87（junctionId=1384）：section_1: [lane_555]
- road_88（junctionId=2613）：section_1: [lane_57]
- road_89（junctionId=2613）：section_1: [lane_516]
- road_90（junctionId=343）：section_1: [lane_58]
- road_91（junctionId=2613）：section_1: [lane_1056]
- road_92（junctionId=297）：section_1: [lane_1214, lane_59, lane_299]
- road_93（junctionId=142）：section_1: [lane_317]
- road_94（junctionId=135）：section_1: [lane_640]
- road_95（junctionId=142）：section_1: [lane_60, lane_1224]
- road_96：section_1: [lane_763, lane_61]
- road_97（junctionId=2856）：section_1: [lane_945]
- road_98（junctionId=1233）：section_1: [lane_62]
- road_99（junctionId=2856）：section_1: [lane_63]
- road_100（junctionId=2856）：section_1: [lane_64, lane_681]
- road_101（junctionId=1488）：section_1: [lane_918, lane_65]
- road_102（junctionId=2856）：section_1: [lane_68, lane_67]
- road_103（junctionId=637）：section_1: [lane_70, lane_69]
- road_104（junctionId=455）：section_1: [lane_71]
- road_105（junctionId=2856）：section_1: [lane_924, lane_72]
- road_106（junctionId=1472）：section_1: [lane_73]
- road_107（junctionId=2856）：section_1: [lane_74, lane_810]
- road_108：section_1: [lane_76, lane_75]
- road_109（junctionId=1218）：section_1: [lane_77]
- road_110（junctionId=1214）：section_1: [lane_587]
- road_111：section_1: [lane_78, lane_1221]
- road_112：section_1: [lane_568, lane_598]
- road_113：section_1: [lane_79]
- road_114：section_1: [lane_391, lane_80]
- road_115（junctionId=420）：section_1: [lane_346]
- road_116（junctionId=1439）：section_1: [lane_81]
- road_117（junctionId=343）：section_1: [lane_1272]
- road_118（junctionId=1231）：section_1: [lane_417]
- road_119（junctionId=1228）：section_1: [lane_84, lane_83]
- road_120（junctionId=1231）：section_1: [lane_254]
- road_121（junctionId=294）：section_1: [lane_1064]
- road_122（junctionId=1488）：section_1: [lane_442]
- road_123（junctionId=420）：section_1: [lane_1068]
- road_124（junctionId=274）：section_1: [lane_1069]
- road_125：section_1: [lane_1063, lane_1066]
- road_126：section_1: [lane_1062, lane_1045]
- road_127（junctionId=475）：section_1: [lane_1055]
- road_128：section_1: [lane_699]
- road_129：section_1: [lane_1054, lane_862]
- road_130：section_1: [lane_1017, lane_1031, lane_1053]
- road_131（junctionId=1218）：section_1: [lane_1052]
- road_132：section_1: [lane_840]
- road_133（junctionId=1223）：section_1: [lane_1044, lane_1050]
- road_134（junctionId=475）：section_1: [lane_1032]
- road_135（junctionId=1384）：section_1: [lane_1030]
- road_136（junctionId=274）：section_1: [lane_855]
- road_137（junctionId=274）：section_1: [lane_457]
- road_138（junctionId=1472）：section_1: [lane_935, lane_997]
- road_139（junctionId=638）：section_1: [lane_934]
- road_140：section_1: [lane_1018]
- road_141：section_1: [lane_1149, lane_960]
- road_142（junctionId=636）：section_1: [lane_1024]
- road_143（junctionId=190）：section_1: [lane_1026]
- road_144：section_1: [lane_1011, lane_1013]
- road_145（junctionId=637）：section_1: [lane_1015, lane_1016]
- road_146（junctionId=1352）：section_1: [lane_676]
- road_147：section_1: [lane_815]
- road_148（junctionId=1488）：section_1: [lane_744, lane_987]
- road_149（junctionId=135）：section_1: [lane_1006, lane_872]
- road_150（junctionId=173）：section_1: [lane_1009, lane_961]
- road_151：section_1: [lane_889, lane_422]
- road_152（junctionId=173）：section_1: [lane_690]
- road_153：section_1: [lane_1174, lane_721]
- road_154（junctionId=274）：section_1: [lane_1007]
- road_155：section_1: [lane_684]
- road_156（junctionId=209）：section_1: [lane_399]
- road_157（junctionId=588）：section_1: [lane_1001, lane_1003]
- road_158：section_1: [lane_350]
- road_159：section_1: [lane_1296, lane_999, lane_1155]
- road_160（junctionId=455）：section_1: [lane_751]
- road_161：section_1: [lane_465, lane_852]
- road_162（junctionId=1223）：section_1: [lane_541]
- road_163（junctionId=407）：section_1: [lane_280]
- road_164：section_1: [lane_542]
- road_165（junctionId=1352）：section_1: [lane_993]
- road_166：section_1: [lane_998]
- road_167（junctionId=1387）：section_1: [lane_990]
- road_168（junctionId=1223）：section_1: [lane_988]
- road_169：section_1: [lane_985, lane_327]
- road_170：section_1: [lane_930]
- road_171：section_1: [lane_402]
- road_172：section_1: [lane_897, lane_984]
- road_173（junctionId=1384）：section_1: [lane_791, lane_569, lane_980]
- road_174（junctionId=294）：section_1: [lane_573]
- road_175（junctionId=142）：section_1: [lane_974, lane_975]
- road_176（junctionId=173）：section_1: [lane_971]
- road_177：section_1: [lane_966]
- road_178（junctionId=1384）：section_1: [lane_807]
- road_179：section_1: [lane_1027, lane_1028]
- road_180（junctionId=1342）：section_1: [lane_1029]
- road_181（junctionId=1231）：section_1: [lane_1245]
- road_182：section_1: [lane_87, lane_86, lane_85]
- road_183（junctionId=209）：section_1: [lane_956, lane_1002]
- road_184（junctionId=170）：section_1: [lane_630]
- road_185（junctionId=1384）：section_1: [lane_1000, lane_948, lane_518]
- road_186：section_1: [lane_949]
- road_187（junctionId=455）：section_1: [lane_951]
- road_188：section_1: [lane_940]
- road_189：section_1: [lane_937, lane_915, lane_923]
- road_190（junctionId=513）：section_1: [lane_536]
- road_191（junctionId=173）：section_1: [lane_932]
- road_192（junctionId=1224）：section_1: [lane_979]
- road_193：section_1: [lane_827, lane_609]
- road_194（junctionId=1218）：section_1: [lane_316]
- road_195：section_1: [lane_701, lane_910]
- road_196：section_1: [lane_917]
- road_197：section_1: [lane_726, lane_903]
- road_198：section_1: [lane_539, lane_777, lane_694, lane_548]
- road_199（junctionId=1472）：section_1: [lane_595]
- road_200：section_1: [lane_895, lane_899, lane_901]
- road_201（junctionId=173）：section_1: [lane_886, lane_891]
- road_202（junctionId=1352）：section_1: [lane_1034]
- road_203：section_1: [lane_403]
- road_204（junctionId=513）：section_1: [lane_884]
- road_205（junctionId=1217）：section_1: [lane_490]
- road_206（junctionId=1218）：section_1: [lane_1057]
- road_207（junctionId=1229）：section_1: [lane_879, lane_933, lane_1111]
- road_208（junctionId=1217）：section_1: [lane_380]
- road_209（junctionId=173）：section_1: [lane_431]
- road_210（junctionId=1225）：section_1: [lane_1169]
- road_211（junctionId=294）：section_1: [lane_1209]
- road_212（junctionId=294）：section_1: [lane_462]
- road_213（junctionId=1342）：section_1: [lane_705]
- road_214（junctionId=173）：section_1: [lane_950, lane_842]
- road_215（junctionId=1221）：section_1: [lane_991]
- road_216（junctionId=440）：section_1: [lane_351]
- road_217（junctionId=1214）：section_1: [lane_788]
- road_218：section_1: [lane_498]
- road_219（junctionId=1227）：section_1: [lane_958, lane_752]
- road_220：section_1: [lane_307, lane_318]
- road_221：section_1: [lane_552]
- road_222：section_1: [lane_1260]
- road_223（junctionId=274）：section_1: [lane_330]
- road_224（junctionId=420）：section_1: [lane_1089]
- road_225（junctionId=170）：section_1: [lane_767, lane_617]
- road_226：section_1: [lane_668]
- road_227（junctionId=190）：section_1: [lane_308]
- road_228：section_1: [lane_627]
- road_229（junctionId=142）：section_1: [lane_313]
- road_230（junctionId=1217）：section_1: [lane_312]
- road_231（junctionId=1231）：section_1: [lane_311, lane_528, lane_654]
- road_232（junctionId=636）：section_1: [lane_696]
- road_233（junctionId=1352）：section_1: [lane_1256]
- road_234（junctionId=1488）：section_1: [lane_314]
- road_235（junctionId=1223）：section_1: [lane_797]
- road_236：section_1: [lane_798, lane_851, lane_913]
- road_237（junctionId=173）：section_1: [lane_324]
- road_238：section_1: [lane_779, lane_655]
- road_239（junctionId=1488）：section_1: [lane_326]
- road_240（junctionId=1387）：section_1: [lane_1275, lane_329]
- road_241：section_1: [lane_583]
- road_242：section_1: [lane_790]
- road_243：section_1: [lane_931, lane_341]
- road_244（junctionId=1224）：section_1: [lane_731]
- road_245（junctionId=1384）：section_1: [lane_877, lane_486, lane_334]
- road_246（junctionId=1217）：section_1: [lane_335]
- road_247（junctionId=1216）：section_1: [lane_439]
- road_248（junctionId=2613）：section_1: [lane_1020]
- road_249：section_1: [lane_375, lane_338]
- road_250（junctionId=1216）：section_1: [lane_343, lane_718]
- road_251（junctionId=636）：section_1: [lane_337, lane_1249]
- road_252（junctionId=407）：section_1: [lane_762]
- road_253（junctionId=1448）：section_1: [lane_364]
- road_254：section_1: [lane_635]
- road_255（junctionId=1556）：section_1: [lane_306, lane_420]
- road_256（junctionId=343）：section_1: [lane_689]
- road_257：section_1: [lane_383]
- road_258（junctionId=588）：section_1: [lane_471]
- road_259：section_1: [lane_344, lane_524]
- road_260：section_1: [lane_1039, lane_1042]
- road_261（junctionId=529）：section_1: [lane_1038]
- road_262（junctionId=170）：section_1: [lane_493, lane_1036]
- road_263（junctionId=1352）：section_1: [lane_387]
- road_264（junctionId=1233）：section_1: [lane_345]
- road_265（junctionId=1213）：section_1: [lane_957]
- road_266（junctionId=1218）：section_1: [lane_1080]
- road_267（junctionId=420）：section_1: [lane_352]
- road_268（junctionId=1213）：section_1: [lane_773]
- road_269：section_1: [lane_477, lane_909, lane_304]
- road_270（junctionId=2613）：section_1: [lane_623]
- road_271（junctionId=170）：section_1: [lane_946]
- road_272（junctionId=625）：section_1: [lane_353, lane_1118]
- road_273（junctionId=733）：section_1: [lane_468, lane_469, lane_300]
- road_274：section_1: [lane_543]
- road_275（junctionId=1495）：section_1: [lane_297]
- road_276（junctionId=1384）：section_1: [lane_921]
- road_277（junctionId=1223）：section_1: [lane_298]
- road_278：section_1: [lane_636]
- road_279（junctionId=1342）：section_1: [lane_830]
- road_280（junctionId=546）：section_1: [lane_443]
- road_281（junctionId=420）：section_1: [lane_357]
- road_282（junctionId=274）：section_1: [lane_783]
- road_283（junctionId=420）：section_1: [lane_800]
- road_284：section_1: [lane_808]
- road_285（junctionId=654）：section_1: [lane_370]
- road_286（junctionId=1213）：section_1: [lane_373]
- road_287（junctionId=1224）：section_1: [lane_641]
- road_288：section_1: [lane_720, lane_389]
- road_289（junctionId=1229）：section_1: [lane_390]
- road_290（junctionId=1224）：section_1: [lane_761]
- road_291（junctionId=588）：section_1: [lane_336]
- road_292（junctionId=190）：section_1: [lane_670]
- road_293：section_1: [lane_1164]
- road_294（junctionId=1224）：section_1: [lane_1253]
- road_295：section_1: [lane_396]
- road_296（junctionId=513）：section_1: [lane_663]
- road_297（junctionId=1224）：section_1: [lane_650]
- road_298（junctionId=407）：section_1: [lane_969]
- road_299（junctionId=636）：section_1: [lane_965, lane_864]
- road_300（junctionId=170）：section_1: [lane_904, lane_775]
- road_301：section_1: [lane_838, lane_787, lane_1071]
- road_302：section_1: [lane_447]
- road_303：section_1: [lane_1262]
- road_304（junctionId=1488）：section_1: [lane_747, lane_393]
- road_305（junctionId=209）：section_1: [lane_766, lane_586, lane_303]
- road_306：section_1: [lane_489, lane_454]
- road_307（junctionId=1384）：section_1: [lane_371]
- road_308（junctionId=2248）：section_1: [lane_332]
- road_309（junctionId=2248）：section_1: [lane_404]
- road_310（junctionId=1231）：section_1: [lane_633, lane_857]
- road_311：section_1: [lane_732]
- road_312：section_1: [lane_560, lane_727]
- road_313：section_1: [lane_685]
- road_314：section_1: [lane_622]
- road_315（junctionId=555）：section_1: [lane_1282]
- road_316（junctionId=1384）：section_1: [lane_836, lane_764, lane_801]
- road_317（junctionId=274）：section_1: [lane_614]
- road_318：section_1: [lane_474, lane_809, lane_858, lane_628]
- road_319（junctionId=2631）：section_1: [lane_778]
- road_320：section_1: [lane_1005]
- road_321：section_1: [lane_648, lane_730]
- road_322（junctionId=1231）：section_1: [lane_806]
- road_323（junctionId=1488）：section_1: [lane_760]
- road_324（junctionId=274）：section_1: [lane_853]
- road_325（junctionId=1564）：section_1: [lane_819]
- road_326（junctionId=1384）：section_1: [lane_459]
- road_327：section_1: [lane_995, lane_947]
- road_328：section_1: [lane_928, lane_1302]
- road_329（junctionId=1439）：section_1: [lane_929]
- road_330（junctionId=1218）：section_1: [lane_572]
- road_331（junctionId=1228）：section_1: [lane_880]
- road_332：section_1: [lane_1061]
- road_333：section_1: [lane_768, lane_796]
- road_334（junctionId=625）：section_1: [lane_203]
- road_335：section_1: [lane_1132, lane_412]
- road_336（junctionId=1224）：section_1: [lane_977]
- road_337：section_1: [lane_719, lane_517]
- road_338：section_1: [lane_769, lane_922, lane_926]
- road_339（junctionId=170）：section_1: [lane_482]
- road_340（junctionId=2248）：section_1: [lane_406]
- road_341（junctionId=1384）：section_1: [lane_425]
- road_342（junctionId=2248）：section_1: [lane_831]
- road_343：section_1: [lane_837]
- road_344（junctionId=654）：section_1: [lane_540, lane_818]
- road_345：section_1: [lane_822, lane_496, lane_497, lane_546]
- road_346：section_1: [lane_713]
- road_347（junctionId=1439）：section_1: [lane_448]
- road_348（junctionId=1342）：section_1: [lane_372, lane_823]
- road_349（junctionId=1556）：section_1: [lane_825]
- road_350（junctionId=343）：section_1: [lane_483]
- road_351（junctionId=2613）：section_1: [lane_476]
- road_352：section_1: [lane_519]
- road_353：section_1: [lane_733]
- road_354（junctionId=170）：section_1: [lane_828]
- road_355（junctionId=654）：section_1: [lane_785, lane_620]
- road_356：section_1: [lane_712]
- road_357（junctionId=513）：section_1: [lane_772]
- road_358（junctionId=142）：section_1: [lane_507]
- road_359（junctionId=1384）：section_1: [lane_1175, lane_554, lane_508]
- road_360（junctionId=1218）：section_1: [lane_562]
- road_361（junctionId=513）：section_1: [lane_460]
- road_362（junctionId=274）：section_1: [lane_596]
- road_363：section_1: [lane_580]
- road_364（junctionId=274）：section_1: [lane_888, lane_1270]
- road_365：section_1: [lane_600, lane_1134, lane_533, lane_523]
- road_366：section_1: [lane_638, lane_601, lane_577]
- road_367（junctionId=1218）：section_1: [lane_1172]
- road_368（junctionId=2613）：section_1: [lane_296]
- road_369（junctionId=1226）：section_1: [lane_729]
- road_370：section_1: [lane_704, lane_310]
- road_371（junctionId=637）：section_1: [lane_1078]
- road_372（junctionId=475）：section_1: [lane_826]
- road_373：section_1: [lane_1144]
- road_374（junctionId=1430）：section_1: [lane_418]
- road_375（junctionId=1556）：section_1: [lane_1121, lane_656, lane_742]
- road_376：section_1: [lane_500, lane_698, lane_702]
- road_377：section_1: [lane_1177, lane_531]
- road_378：section_1: [lane_579, lane_644]
- road_379（junctionId=274）：section_1: [lane_506]
- road_380（junctionId=1384）：section_1: [lane_1065]
- road_381（junctionId=1216）：section_1: [lane_1216]
- road_382（junctionId=1230）：section_1: [lane_795]
- road_383（junctionId=343）：section_1: [lane_1167]
- road_384（junctionId=1342）：section_1: [lane_1139, lane_894]
- road_385（junctionId=1212）：section_1: [lane_567, lane_570]
- road_386（junctionId=274）：section_1: [lane_563]
- road_387：section_1: [lane_683]
- road_388：section_1: [lane_1304]
- road_389（junctionId=1216）：section_1: [lane_673, lane_708]
- road_390（junctionId=209）：section_1: [lane_159, lane_158, lane_157]
- road_391：section_1: [lane_805]
- road_392（junctionId=142）：section_1: [lane_652]
- road_393：section_1: [lane_549, lane_619, lane_556]
- road_394：section_1: [lane_503, lane_525]
- road_395（junctionId=636）：section_1: [lane_1081]
- road_396（junctionId=1352）：section_1: [lane_682]
- road_397：section_1: [lane_1059]
- road_398（junctionId=555）：section_1: [lane_813]
- road_399：section_1: [lane_530]
- road_400（junctionId=1352）：section_1: [lane_847]
- road_401：section_1: [lane_646, lane_814, lane_643]
- road_402：section_1: [lane_1119]
- road_403（junctionId=1217）：section_1: [lane_597]
- road_404：section_1: [lane_803]
- road_405（junctionId=343）：section_1: [lane_401]
- road_406：section_1: [lane_811]
- road_407（junctionId=1224）：section_1: [lane_374]
- road_408（junctionId=1439）：section_1: [lane_388, lane_301]
- road_409：section_1: [lane_820, lane_710]
- road_410：section_1: [lane_607]
- road_411：section_1: [lane_590, lane_163, lane_981]
- road_412：section_1: [lane_544]
- road_413（junctionId=1212）：section_1: [lane_943]
- road_414：section_1: [lane_911]
- road_415（junctionId=654）：section_1: [lane_487]
- road_416（junctionId=1233）：section_1: [lane_348]
- road_417（junctionId=1213）：section_1: [lane_1163]
- road_418：section_1: [lane_714, lane_1166, lane_394]
- road_419（junctionId=1212）：section_1: [lane_637]
- road_420：section_1: [lane_722]
- road_421：section_1: [lane_436]
- road_422：section_1: [lane_534, lane_679, lane_659]
- road_423：section_1: [lane_653, lane_349]
- road_424（junctionId=1439）：section_1: [lane_665, lane_736]
- road_425（junctionId=1215）：section_1: [lane_592]
- road_426：section_1: [lane_438, lane_881]
- road_427（junctionId=1215）：section_1: [lane_664]
- road_428（junctionId=1233）：section_1: [lane_599]
- road_429（junctionId=1352）：section_1: [lane_588]
- road_430（junctionId=1216）：section_1: [lane_514]
- road_431（junctionId=768）：section_1: [lane_397]
- road_432（junctionId=1222）：section_1: [lane_589]
- road_433（junctionId=1233）：section_1: [lane_473]
- road_434：section_1: [lane_1101]
- road_435：section_1: [lane_547]
- road_436（junctionId=475）：section_1: [lane_968]
- road_437：section_1: [lane_978, lane_452]
- road_438：section_1: [lane_738]
- road_439（junctionId=1226）：section_1: [lane_639]
- road_440（junctionId=1488）：section_1: [lane_952, lane_953]
- road_441（junctionId=1216）：section_1: [lane_866, lane_691]
- road_442（junctionId=1233）：section_1: [lane_1301]
- road_443：section_1: [lane_444]
- road_444（junctionId=1215）：section_1: [lane_535]
- road_445（junctionId=209）：section_1: [lane_920]
- road_446：section_1: [lane_440, lane_1205]
- road_447：section_1: [lane_688, lane_1263]
- road_448（junctionId=170）：section_1: [lane_1289]
- road_449（junctionId=637）：section_1: [lane_959, lane_716]
- road_450（junctionId=1214）：section_1: [lane_887]
- road_451：section_1: [lane_532]
- road_452（junctionId=729）：section_1: [lane_859, lane_122, lane_784]
- road_453：section_1: [lane_564, lane_632]
- road_454（junctionId=1384）：section_1: [lane_511]
- road_455：section_1: [lane_1299]
- road_456（junctionId=1217）：section_1: [lane_954]
- road_457：section_1: [lane_175, lane_173]
- road_458：section_1: [lane_432]
- road_459（junctionId=1564）：section_1: [lane_520]
- road_460：section_1: [lane_1234]
- road_461：section_1: [lane_502]
- road_462（junctionId=1213）：section_1: [lane_618]
- road_463（junctionId=1233）：section_1: [lane_559]
- road_464（junctionId=735）：section_1: [lane_111, lane_110, lane_717]
- road_465（junctionId=1212）：section_1: [lane_812]
- road_466（junctionId=513）：section_1: [lane_585]
- road_467（junctionId=1226）：section_1: [lane_491]
- road_468（junctionId=142）：section_1: [lane_574]
- road_469（junctionId=420）：section_1: [lane_356]
- road_470（junctionId=654）：section_1: [lane_833]
- road_471：section_1: [lane_844]
- road_472（junctionId=513）：section_1: [lane_845]
- road_473（junctionId=654）：section_1: [lane_527]
- road_474（junctionId=209）：section_1: [lane_616]
- road_475（junctionId=343）：section_1: [lane_750]
- road_476（junctionId=1430）：section_1: [lane_551]
- road_477（junctionId=1352）：section_1: [lane_435]
- road_478（junctionId=1223）：section_1: [lane_558]
- road_479：section_1: [lane_687, lane_631]
- road_480（junctionId=1215）：section_1: [lane_509]
- road_481：section_1: [lane_273, lane_662]
- road_482（junctionId=343）：section_1: [lane_741]
- road_483（junctionId=1233）：section_1: [lane_320]
- road_484：section_1: [lane_475]
- road_485：section_1: [lane_942]
- road_486：section_1: [lane_1091]
- road_487（junctionId=2613）：section_1: [lane_841]
- road_488：section_1: [lane_854, lane_878, lane_1125]
- road_489（junctionId=343）：section_1: [lane_871]
- road_490：section_1: [lane_658, lane_867]
- road_491：section_1: [lane_642, lane_869]
- road_492（junctionId=173）：section_1: [lane_1230]
- road_493：section_1: [lane_513, lane_342]
- road_494（junctionId=173）：section_1: [lane_423]
- road_495（junctionId=407）：section_1: [lane_421]
- road_496（junctionId=343）：section_1: [lane_566]
- road_497：section_1: [lane_545]
- road_498（junctionId=250）：section_1: [lane_875, lane_728, lane_359, lane_882]
- road_499（junctionId=173）：section_1: [lane_1100]
- road_500：section_1: [lane_743]
- road_501（junctionId=1556）：section_1: [lane_700]
- road_502（junctionId=638）：section_1: [lane_707, lane_671]
- road_503（junctionId=529）：section_1: [lane_187]
- road_504（junctionId=1221）：section_1: [lane_905]
- road_505：section_1: [lane_848, lane_908]
- road_506（junctionId=555）：section_1: [lane_521]
- road_507（junctionId=2613）：section_1: [lane_430]
- road_508：section_1: [lane_715]
- road_509（junctionId=173）：section_1: [lane_802]
- road_510：section_1: [lane_550]
- road_511（junctionId=546）：section_1: [lane_484]
- road_512（junctionId=455）：section_1: [lane_377]
- road_513（junctionId=1384）：section_1: [lane_379]
- road_514：section_1: [lane_615]
- road_515（junctionId=343）：section_1: [lane_1090]
- road_516（junctionId=546）：section_1: [lane_413]
- road_517（junctionId=1222）：section_1: [lane_868]
- road_518（junctionId=1218）：section_1: [lane_939]
- road_519（junctionId=2613）：section_1: [lane_1046]
- road_520：section_1: [lane_416, lane_1131]
- road_521（junctionId=636）：section_1: [lane_896]
- road_522（junctionId=1384）：section_1: [lane_461]
- road_523：section_1: [lane_472]
- road_524（junctionId=274）：section_1: [lane_745]
- road_525：section_1: [lane_1004]
- road_526：section_1: [lane_467, lane_456]
- road_527（junctionId=1216）：section_1: [lane_415]
- road_528（junctionId=1384）：section_1: [lane_660]
- road_529（junctionId=1215）：section_1: [lane_309]
- road_530：section_1: [lane_505, lane_849, lane_458]
- road_531（junctionId=1223）：section_1: [lane_739]
- road_532：section_1: [lane_781, lane_1114]
- road_533（junctionId=475）：section_1: [lane_449]
- road_534：section_1: [lane_565]
- road_535：section_1: [lane_453, lane_451]
- road_536（junctionId=1216）：section_1: [lane_411]
- road_537（junctionId=1215）：section_1: [lane_1137]
- road_538（junctionId=2248）：section_1: [lane_629]
- road_539（junctionId=274）：section_1: [lane_410]
- road_540：section_1: [lane_755]
- road_541（junctionId=455）：section_1: [lane_1257]
- road_542（junctionId=1216）：section_1: [lane_782]
- road_543：section_1: [lane_362, lane_331, lane_697]
- road_544：section_1: [lane_756]
- road_545：section_1: [lane_678]
- road_546（junctionId=529）：section_1: [lane_183]
- road_547（junctionId=1212）：section_1: [lane_479]
- road_548（junctionId=274）：section_1: [lane_804]
- road_549（junctionId=637）：section_1: [lane_765]
- road_550（junctionId=343）：section_1: [lane_1025]
- road_551（junctionId=1439）：section_1: [lane_1110, lane_368]
- road_552（junctionId=455）：section_1: [lane_463]
- road_553（junctionId=637）：section_1: [lane_647]
- road_554（junctionId=1215）：section_1: [lane_499]
- road_555：section_1: [lane_829, lane_914, lane_675]
- road_556（junctionId=1223）：section_1: [lane_424]
- road_557（junctionId=297）：section_1: [lane_780]
- road_558（junctionId=170）：section_1: [lane_874, lane_1232]
- road_559（junctionId=274）：section_1: [lane_1128, lane_771]
- road_560（junctionId=1212）：section_1: [lane_692, lane_593]
- road_561（junctionId=2248）：section_1: [lane_408]
- road_562：section_1: [lane_724, lane_409]
- road_563（junctionId=1488）：section_1: [lane_900]
- road_564（junctionId=1216）：section_1: [lane_669, lane_1073]
- road_565：section_1: [lane_1058, lane_919]
- road_566：section_1: [lane_1075]
- road_567（junctionId=1224）：section_1: [lane_1077]
- road_568（junctionId=588）：section_1: [lane_1079, lane_1083]
- road_569（junctionId=170）：section_1: [lane_1117]
- road_570：section_1: [lane_1084, lane_494, lane_1087]
- road_571（junctionId=2613）：section_1: [lane_224]
- road_572：section_1: [lane_621]
- road_573：section_1: [lane_1019]
- road_574（junctionId=1223）：section_1: [lane_992, lane_1092]
- road_575：section_1: [lane_996, lane_1093, lane_1095]
- road_576：section_1: [lane_1097]
- road_577（junctionId=294）：section_1: [lane_982]
- road_578：section_1: [lane_584]
- road_579（junctionId=1472）：section_1: [lane_1098, lane_1099]
- road_580（junctionId=1218）：section_1: [lane_1102]
- road_581（junctionId=190）：section_1: [lane_902]
- road_582：section_1: [lane_1104, lane_1106]
- road_583：section_1: [lane_1021]
- road_584（junctionId=173）：section_1: [lane_492]
- road_585（junctionId=343）：section_1: [lane_1108]
- road_586（junctionId=735）：section_1: [lane_746, lane_983, lane_358]
- road_587（junctionId=2631）：section_1: [lane_1112, lane_1115]
- road_588：section_1: [lane_1116]
- road_589（junctionId=440）：section_1: [lane_1103, lane_1120]
- road_590：section_1: [lane_1123]
- road_591：section_1: [lane_1127, lane_1133]
- road_592（junctionId=1564）：section_1: [lane_365, lane_1135]
- road_593：section_1: [lane_366, lane_485]
- road_594（junctionId=1225）：section_1: [lane_1136]
- road_595（junctionId=1564）：section_1: [lane_1138]
- road_596（junctionId=190）：section_1: [lane_340]
- road_597（junctionId=343）：section_1: [lane_381]
- road_598（junctionId=1564）：section_1: [lane_1141, lane_1049, lane_749]
- road_599（junctionId=1213）：section_1: [lane_1142]
- road_600（junctionId=1216）：section_1: [lane_816]
- road_601：section_1: [lane_1146]
- road_602（junctionId=1229）：section_1: [lane_1147]
- road_603（junctionId=513）：section_1: [lane_1148]
- road_604：section_1: [lane_672]
- road_605（junctionId=294）：section_1: [lane_1151]
- road_606（junctionId=274）：section_1: [lane_1150]
- road_607（junctionId=1218）：section_1: [lane_944, lane_1153]
- road_608（junctionId=1214）：section_1: [lane_861]
- road_609：section_1: [lane_1157]
- road_610（junctionId=1223）：section_1: [lane_1158]
- road_611：section_1: [lane_1041, lane_970, lane_1156]
- road_612（junctionId=654）：section_1: [lane_561]
- road_613（junctionId=475）：section_1: [lane_1010, lane_1159]
- road_614（junctionId=1224）：section_1: [lane_429]
- road_615：section_1: [lane_1162]
- road_616（junctionId=170）：section_1: [lane_1070]
- road_617（junctionId=190）：section_1: [lane_863]
- road_618（junctionId=1564）：section_1: [lane_758]
- road_619（junctionId=142）：section_1: [lane_734]
- road_620（junctionId=1224）：section_1: [lane_1012]
- road_621（junctionId=1564）：section_1: [lane_1107]
- road_622（junctionId=274）：section_1: [lane_578]
- road_623（junctionId=1495）：section_1: [lane_793]
- road_624（junctionId=190）：section_1: [lane_1168]
- road_625：section_1: [lane_1171, lane_426]
- road_626：section_1: [lane_1173]
- road_627（junctionId=1384）：section_1: [lane_1176, lane_445, lane_428]
- road_628（junctionId=274）：section_1: [lane_1178]
- road_629（junctionId=1228）：section_1: [lane_1179]
- road_630：section_1: [lane_1182]
- road_631（junctionId=173）：section_1: [lane_1183]
- road_632（junctionId=250）：section_1: [lane_1186]
- road_633：section_1: [lane_1187, lane_591]
- road_634：section_1: [lane_1188, lane_1008, lane_1291]
- road_635（junctionId=1213）：section_1: [lane_1190]
- road_636（junctionId=2856）：section_1: [lane_1124]
- road_637：section_1: [lane_1192]
- road_638：section_1: [lane_1160, lane_1194]
- road_639（junctionId=1427）：section_1: [lane_1195]
- road_640（junctionId=1224）：section_1: [lane_1196]
- road_641（junctionId=440）：section_1: [lane_1197, lane_1199]
- road_642（junctionId=1564）：section_1: [lane_501, lane_645, lane_906]
- road_643（junctionId=475）：section_1: [lane_1076]
- road_644：section_1: [lane_1145]
- road_645：section_1: [lane_1202, lane_1203]
- road_646：section_1: [lane_1206]
- road_647（junctionId=1427）：section_1: [lane_1208]
- road_648（junctionId=1495）：section_1: [lane_367]
- road_649：section_1: [lane_1210, lane_610, lane_1219]
- road_650（junctionId=1564）：section_1: [lane_1211, lane_1212]
- road_651（junctionId=407）：section_1: [lane_709]
- road_652（junctionId=250）：section_1: [lane_776, lane_355, lane_1035]
- road_653（junctionId=420）：section_1: [lane_1213]
- road_654（junctionId=190）：section_1: [lane_1218]
- road_655（junctionId=1213）：section_1: [lane_1220]
- road_656（junctionId=1448）：section_1: [lane_706]
- road_657（junctionId=1488）：section_1: [lane_1222]
- road_658（junctionId=1231）：section_1: [lane_1226, lane_1023]
- road_659（junctionId=1223）：section_1: [lane_1223]
- road_660：section_1: [lane_890, lane_1227]
- road_661（junctionId=170）：section_1: [lane_625]
- road_662（junctionId=1212）：section_1: [lane_1228]
- road_663：section_1: [lane_333]
- road_664（junctionId=1439）：section_1: [lane_1229, lane_1231]
- road_665：section_1: [lane_1067]
- road_666（junctionId=343）：section_1: [lane_398]
- road_667（junctionId=1214）：section_1: [lane_395]
- road_668（junctionId=1352）：section_1: [lane_1235]
- road_669（junctionId=1439）：section_1: [lane_1236]
- road_670：section_1: [lane_1239, lane_865]
- road_671：section_1: [lane_1240]
- road_672（junctionId=1230）：section_1: [lane_1241]
- road_673：section_1: [lane_107, lane_832, lane_941]
- road_674：section_1: [lane_936, lane_1243]
- road_675（junctionId=274）：section_1: [lane_907, lane_870]
- road_676（junctionId=190）：section_1: [lane_1246]
- road_677：section_1: [lane_1250]
- road_678（junctionId=1230）：section_1: [lane_1180, lane_1165, lane_1248]
- road_679（junctionId=1224）：section_1: [lane_1033]
- road_680（junctionId=274）：section_1: [lane_1252]
- road_681（junctionId=654）：section_1: [lane_770]
- road_682（junctionId=1218）：section_1: [lane_466]
- road_683（junctionId=1384）：section_1: [lane_1254]
- road_684（junctionId=173）：section_1: [lane_1255, lane_835]
- road_685（junctionId=420）：section_1: [lane_1258]
- road_686（junctionId=1225）：section_1: [lane_1189]
- road_687（junctionId=1427）：section_1: [lane_1259, lane_789]
- road_688：section_1: [lane_1122, lane_1217]
- road_689：section_1: [lane_1140, lane_392]
- road_690（junctionId=1218）：section_1: [lane_606]
- road_691：section_1: [lane_1261, lane_1264]
- road_692：section_1: [lane_1268, lane_1047]
- road_693：section_1: [lane_1265]
- road_694（junctionId=1213）：section_1: [lane_323]
- road_695：section_1: [lane_725]
- road_696（junctionId=1212）：section_1: [lane_1185]
- road_697（junctionId=1215）：section_1: [lane_1200]
- road_698：section_1: [lane_488, lane_557, lane_1271]
- road_699（junctionId=1214）：section_1: [lane_1276]
- road_700（junctionId=513）：section_1: [lane_1278]
- road_701（junctionId=1218）：section_1: [lane_963]
- road_702：section_1: [lane_1279, lane_1281]
- road_703（junctionId=343）：section_1: [lane_1267, lane_1096, lane_824]
- road_704：section_1: [lane_1152]
- road_705（junctionId=294）：section_1: [lane_754]
- road_706（junctionId=343）：section_1: [lane_1193]
- road_707（junctionId=209）：section_1: [lane_1285]
- road_708（junctionId=1427）：section_1: [lane_1225, lane_1283]
- road_709（junctionId=1215）：section_1: [lane_603]
- road_710（junctionId=638）：section_1: [lane_325]
- road_711（junctionId=637）：section_1: [lane_481]
- road_712（junctionId=1439）：section_1: [lane_305]
- road_713（junctionId=1427）：section_1: [lane_1286]
- road_714（junctionId=1231）：section_1: [lane_1170]
- road_715（junctionId=1439）：section_1: [lane_382]
- road_716：section_1: [lane_1287]
- road_717：section_1: [lane_680]
- road_718：section_1: [lane_1288, lane_1094]
- road_719（junctionId=475）：section_1: [lane_1290]
- road_720（junctionId=1218）：section_1: [lane_898]
- road_721：section_1: [lane_328]
- road_722（junctionId=475）：section_1: [lane_385]
- road_723（junctionId=475）：section_1: [lane_1292]
- road_724（junctionId=475）：section_1: [lane_883]
- road_725（junctionId=294）：section_1: [lane_1294]
- road_726（junctionId=170）：section_1: [lane_369, lane_1297]
- road_727（junctionId=513）：section_1: [lane_582]
- road_728（junctionId=455）：section_1: [lane_666]
- road_729（junctionId=1430）：section_1: [lane_1072, lane_1300]
- road_730（junctionId=1430）：section_1: [lane_1303, lane_1305]
- road_731（junctionId=735）：section_1: [lane_1074]
- road_732：section_1: [lane_1126, lane_537, lane_972]
- road_733（junctionId=1488）：section_1: [lane_1161]
- road_734：section_1: [lane_295]
- road_735：section_1: [lane_292]
- road_736：section_1: [lane_677, lane_294]
- road_737（junctionId=190）：section_1: [lane_290]
- road_738（junctionId=1223）：section_1: [lane_288]
- road_739（junctionId=1222）：section_1: [lane_289]
- road_740（junctionId=190）：section_1: [lane_286]
- road_741（junctionId=654）：section_1: [lane_711]
- road_742（junctionId=190）：section_1: [lane_285]
- road_743：section_1: [lane_284, lane_753, lane_283]
- road_744（junctionId=209）：section_1: [lane_282]
- road_745：section_1: [lane_1207, lane_281, lane_279]
- road_746（junctionId=209）：section_1: [lane_526, lane_277]
- road_747（junctionId=1472）：section_1: [lane_834]
- road_748：section_1: [lane_885, lane_275]
- road_749（junctionId=407）：section_1: [lane_274]
- road_750（junctionId=1228）：section_1: [lane_347]
- road_751（junctionId=1214）：section_1: [lane_571]
- road_752：section_1: [lane_1105]
- road_753（junctionId=209）：section_1: [lane_272, lane_446]
- road_754（junctionId=588）：section_1: [lane_271, lane_269]
- road_755（junctionId=343）：section_1: [lane_384, lane_268, lane_267]
- road_756：section_1: [lane_264, lane_1060, lane_262]
- road_757（junctionId=407）：section_1: [lane_1191, lane_512]
- road_758（junctionId=274）：section_1: [lane_261]
- road_759（junctionId=1384）：section_1: [lane_893, lane_260, lane_259]
- road_760（junctionId=407）：section_1: [lane_608]
- road_761：section_1: [lane_258, lane_257]
- road_762（junctionId=294）：section_1: [lane_1113]
- road_763（junctionId=1439）：section_1: [lane_270]
- road_764（junctionId=2631）：section_1: [lane_256]
- road_765（junctionId=407）：section_1: [lane_255]
- road_766：section_1: [lane_253, lane_686]
- road_767：section_1: [lane_251, lane_250]
- road_768（junctionId=407）：section_1: [lane_759]
- road_769（junctionId=2613）：section_1: [lane_322]
- road_770（junctionId=588）：section_1: [lane_376]
- road_771：section_1: [lane_248]
- road_772（junctionId=588）：section_1: [lane_247]
- road_773（junctionId=588）：section_1: [lane_246, lane_245]
- road_774（junctionId=209）：section_1: [lane_1295]
- road_775（junctionId=209）：section_1: [lane_244]
- road_776（junctionId=135）：section_1: [lane_674, lane_242]
- road_777（junctionId=209）：section_1: [lane_241]
- road_778（junctionId=209）：section_1: [lane_239]
- road_779：section_1: [lane_236]
- road_780（junctionId=209）：section_1: [lane_235]
- road_781（junctionId=1223）：section_1: [lane_234]
- road_782（junctionId=209）：section_1: [lane_876]
- road_783：section_1: [lane_232]
- road_784（junctionId=142）：section_1: [lane_1051]
- road_785（junctionId=2613）：section_1: [lane_231]
- road_786（junctionId=170）：section_1: [lane_230, lane_287]
- road_787（junctionId=142）：section_1: [lane_229]
- road_788（junctionId=1217）：section_1: [lane_228, lane_227, lane_226]
- road_789（junctionId=638）：section_1: [lane_225, lane_695]
- road_790（junctionId=2613）：section_1: [lane_464]
- road_791（junctionId=2613）：section_1: [lane_223]
- road_792（junctionId=343）：section_1: [lane_222]
- road_793（junctionId=1217）：section_1: [lane_221, lane_916, lane_315]
- road_794（junctionId=2613）：section_1: [lane_219, lane_218]
- road_795（junctionId=1564）：section_1: [lane_400]
- road_796（junctionId=170）：section_1: [lane_735]
- road_797：section_1: [lane_1274, lane_217, lane_216]
- road_798（junctionId=2613）：section_1: [lane_215]
- road_799（junctionId=546）：section_1: [lane_213]
- road_800（junctionId=475）：section_1: [lane_214]
- road_801（junctionId=2613）：section_1: [lane_212]
- road_802：section_1: [lane_211, lane_480]
- road_803（junctionId=2613）：section_1: [lane_210]
- road_804（junctionId=513）：section_1: [lane_634]
- road_805（junctionId=513）：section_1: [lane_774]
- road_806（junctionId=440）：section_1: [lane_209]
- road_807（junctionId=2613）：section_1: [lane_450]
- road_808（junctionId=170）：section_1: [lane_576]
- road_809：section_1: [lane_208]
- road_810（junctionId=170）：section_1: [lane_207]
- road_811（junctionId=170）：section_1: [lane_206]
- road_812（junctionId=351）：section_1: [lane_955, lane_510]
- road_813（junctionId=170）：section_1: [lane_204]
- road_814（junctionId=1218）：section_1: [lane_1201]
- road_815（junctionId=274）：section_1: [lane_892]
- road_816（junctionId=529）：section_1: [lane_202]
- road_817：section_1: [lane_649, lane_201]
- road_818（junctionId=274）：section_1: [lane_693]
- road_819（junctionId=274）：section_1: [lane_1277]
- road_820（junctionId=1342）：section_1: [lane_200]
- road_821（junctionId=555）：section_1: [lane_199]
- road_822：section_1: [lane_455, lane_197]
- road_823（junctionId=455）：section_1: [lane_196]
- road_824：section_1: [lane_989, lane_1242]
- road_825（junctionId=1228）：section_1: [lane_195]
- road_826（junctionId=455）：section_1: [lane_194]
- road_827（junctionId=142）：section_1: [lane_193]
- road_828：section_1: [lane_191]
- road_829（junctionId=420）：section_1: [lane_1273]
- road_830：section_1: [lane_522, lane_799]
- road_831（junctionId=475）：section_1: [lane_434]
- road_832：section_1: [lane_938, lane_190]
- road_833：section_1: [lane_319]
- road_834：section_1: [lane_1298]
- road_835（junctionId=1216）：section_1: [lane_339]
- road_836（junctionId=1439）：section_1: [lane_189]
- road_837（junctionId=420）：section_1: [lane_927]
- road_838（junctionId=1439）：section_1: [lane_1198]
- road_839：section_1: [lane_354]
- road_840（junctionId=513）：section_1: [lane_792]
- road_841（junctionId=513）：section_1: [lane_188]
- road_842（junctionId=1430）：section_1: [lane_186]
- road_843（junctionId=1217）：section_1: [lane_1086]
- road_844（junctionId=1224）：section_1: [lane_184]
- road_845（junctionId=343）：section_1: [lane_912]
- road_846（junctionId=1218）：section_1: [lane_962]
- road_847（junctionId=2613）：section_1: [lane_1215]
- road_848（junctionId=1564）：section_1: [lane_976]
- road_849：section_1: [lane_1247]
- road_850：section_1: [lane_182, lane_495]
- road_851（junctionId=1472）：section_1: [lane_276]
- road_852（junctionId=1472）：section_1: [lane_723]
- road_853（junctionId=407）：section_1: [lane_613]
- road_854（junctionId=1217）：section_1: [lane_181]
- road_855（junctionId=1231）：section_1: [lane_180]
- road_856（junctionId=1215）：section_1: [lane_205]
- road_857（junctionId=1488）：section_1: [lane_575]
- road_858（junctionId=1488）：section_1: [lane_178]
- road_859（junctionId=407）：section_1: [lane_177]
- road_860（junctionId=1488）：section_1: [lane_176]
- road_861：section_1: [lane_873]
- road_862（junctionId=1384）：section_1: [lane_427]
- road_863（junctionId=209）：section_1: [lane_361, lane_1266]
- road_864（junctionId=1214）：section_1: [lane_172]
- road_865（junctionId=1214）：section_1: [lane_171]
- road_866：section_1: [lane_170]
- road_867（junctionId=733）：section_1: [lane_174, lane_1204, lane_169]
- road_868：section_1: [lane_925, lane_168]
- road_869：section_1: [lane_737, lane_167]
- road_870（junctionId=1231）：section_1: [lane_166]
- road_871（junctionId=2613）：section_1: [lane_164]
- road_872（junctionId=1384）：section_1: [lane_165]
- road_873：section_1: [lane_162, lane_238]
- road_874（junctionId=209）：section_1: [lane_161, lane_740]
- road_875（junctionId=209）：section_1: [lane_233, lane_160]
- road_876（junctionId=1213）：section_1: [lane_1238]
- road_877（junctionId=209）：section_1: [lane_156]
- road_878（junctionId=1488）：section_1: [lane_155, lane_1184]
- road_879：section_1: [lane_1085, lane_154]
- road_880（junctionId=1384）：section_1: [lane_1284]
- road_881：section_1: [lane_152, lane_1022]
- road_882：section_1: [lane_151, lane_150]
- road_883：section_1: [lane_612]
- road_884（junctionId=209）：section_1: [lane_1014]
- road_885：section_1: [lane_149, lane_1251, lane_419]
- road_886（junctionId=343）：section_1: [lane_860]
- road_887（junctionId=625）：section_1: [lane_148]
- road_888：section_1: [lane_846, lane_147, lane_146]
- road_889（junctionId=1556）：section_1: [lane_1280]
- road_890（junctionId=1430）：section_1: [lane_145]
- road_891（junctionId=209）：section_1: [lane_144]
- road_892（junctionId=1448）：section_1: [lane_850]
- road_893（junctionId=729）：section_1: [lane_143, lane_141, lane_252]
- road_894（junctionId=190）：section_1: [lane_657, lane_140]
- road_895（junctionId=1384）：section_1: [lane_243]
- road_896：section_1: [lane_138, lane_553]
- road_897（junctionId=1218）：section_1: [lane_137, lane_136]
- road_898（junctionId=294）：section_1: [lane_843]
- road_899（junctionId=1212）：section_1: [lane_278]
- road_900（junctionId=1218）：section_1: [lane_135, lane_134]
- road_901（junctionId=654）：section_1: [lane_133]
- road_902（junctionId=2613）：section_1: [lane_132]
- road_903：section_1: [lane_964]
- road_904（junctionId=2613）：section_1: [lane_131]
- road_905（junctionId=1224）：section_1: [lane_624]
- road_906（junctionId=1227）：section_1: [lane_130, lane_129]
- road_907：section_1: [lane_360]
- road_908（junctionId=294）：section_1: [lane_128, lane_127, lane_126]
- road_909（junctionId=1227）：section_1: [lane_125]
- road_910：section_1: [lane_124, lane_123]
- road_911（junctionId=294）：section_1: [lane_121, lane_1130, lane_120]
- road_912（junctionId=1427）：section_1: [lane_263]
- road_913（junctionId=729）：section_1: [lane_538]
- road_914（junctionId=407）：section_1: [lane_626]
- road_915：section_1: [lane_293]
- road_916（junctionId=1342）：section_1: [lane_119]
- road_917：section_1: [lane_220]
- road_918（junctionId=1231）：section_1: [lane_118, lane_1233, lane_504]
- road_919（junctionId=1212）：section_1: [lane_117]
- road_920（junctionId=135）：section_1: [lane_116]
- road_921（junctionId=1223）：section_1: [lane_153]
- road_922（junctionId=729）：section_1: [lane_115]
- road_923：section_1: [lane_407, lane_114]
- road_924（junctionId=1439）：section_1: [lane_113]
- road_925（junctionId=733）：section_1: [lane_839]
- road_926（junctionId=625）：section_1: [lane_109, lane_112]
- road_927（junctionId=735）：section_1: [lane_108]
- road_928（junctionId=733）：section_1: [lane_266]
- road_929：section_1: [lane_106, lane_240, lane_105]
- road_930（junctionId=1229）：section_1: [lane_1082, lane_1109, lane_104]
- road_931（junctionId=1230）：section_1: [lane_1088, lane_103, lane_102]
- road_932（junctionId=1230）：section_1: [lane_101]
- road_933（junctionId=1217）：section_1: [lane_100]
- road_934（junctionId=1230）：section_1: [lane_99]
- road_935（junctionId=1564）：section_1: [lane_1043, lane_98]
- road_936：section_1: [lane_97, lane_96]
- road_937（junctionId=1231）：section_1: [lane_1293, lane_95]
- road_938：section_1: [lane_179]
- road_939（junctionId=1342）：section_1: [lane_185]
- road_940（junctionId=209）：section_1: [lane_94, lane_93]
- road_941（junctionId=455）：section_1: [lane_92]
- road_942（junctionId=1231）：section_1: [lane_91, lane_90]
- road_943：section_1: [lane_89, lane_88]
