# 地图 `apollo_virtual_map` 逐实体重绘步骤（完整版）

- 源文件：`assets/map_data/apollo_virtual_map/base_map.bin`
- 投影：`+proj=utm +zone=49 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`（UTM 49N）
- 实体：lane 205 / road 145 / polygon 24 / line 9
- 抽稀：lane 点 4931 → 960（容差 0.25 m）
- 配方：`tests/e2e/fixtures/draw-recipes/maps/apollo_virtual_map.json`

## 通用操作

1. 打开空白工作区（Drawing 模式，Entities: 0）。
2. 关闭吸附/网格（避免点位被吸附改写）。
3. 将视野对准 bounds：西南 (113.44617050, 23.16073321)，东北 (113.48227370, 23.18833139)；大地图按实体逐个放大（见每条步骤）。
4. Lane：`element-lane` → 选宽度/方向/数量 → `draw-tool-lane-drawBezier` → 依次单击锚点 → `Enter`。
5. Polygon：`element-<type>` → `draw-tool-<type>-drawPolygon` → 依次单击顶点 → `Enter`。
6. Line：`element-<type>` → `draw-tool-<type>-drawPolyline` → 依次单击端点 → `Enter`。
7. 导出：`File → Export base_map txt` → Custom PROJ 粘贴上方投影 → Use this projection。
8. 回读：`File → Import Apollo Map` 导入导出 txt，核对状态栏 lane/road 计数。

## 车道（205）

### lane_1

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_1
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45185400, 23.18209324)
(113.45185510, 23.18213532)
```

### lane_2

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_3
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45178130, 23.18209641)
(113.45137500, 23.16629983)
```

### lane_3

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_2
- 锚点（9 个，依次单击后 Enter）：
```text
(113.45143750, 23.16554871)
(113.45143250, 23.16560935)
(113.45141870, 23.16566189)
(113.45139490, 23.16571308)
(113.45136240, 23.16575799)
(113.45131970, 23.16579730)
(113.45127220, 23.16582577)
(113.45122100, 23.16584379)
(113.45116690, 23.16585109)
```

### lane_4

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_3
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45181660, 23.18209496)
(113.45141370, 23.16629838)
```

### lane_5

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_6
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45116790, 23.16592330)
(113.44617950, 23.16606555)
```

### lane_6

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_124
- 锚点（29 个，依次单击后 Enter）：
```text
(113.48227370, 23.17704538)
(113.48227010, 23.17743930)
(113.48223300, 23.17811988)
(113.48221840, 23.17825660)
(113.48219530, 23.17842153)
(113.48210150, 23.17897328)
(113.48155070, 23.18155175)
(113.48147320, 23.18183005)
(113.48135930, 23.18216258)
(113.48126510, 23.18241359)
(113.48117880, 23.18259526)
(113.48113990, 23.18266023)
(113.48110020, 23.18271735)
(113.48103620, 23.18279720)
(113.48092940, 23.18291193)
(113.48085960, 23.18297810)
(113.48077860, 23.18304284)
(113.48069680, 23.18310313)
(113.48056340, 23.18317860)
(113.48049040, 23.18321588)
(113.48021190, 23.18333595)
(113.48001540, 23.18340996)
(113.47985690, 23.18346157)
(113.47950160, 23.18354699)
(113.47930980, 23.18358555)
(113.47912180, 23.18361355)
(113.47885460, 23.18364191)
(113.47867040, 23.18365293)
(113.47841370, 23.18366185)
```

### lane_7

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_124
- 锚点（27 个，依次单击后 Enter）：
```text
(113.48223470, 23.17704803)
(113.48223130, 23.17743581)
(113.48219500, 23.17811581)
(113.48215690, 23.17841898)
(113.48206580, 23.17895601)
(113.48151240, 23.18154454)
(113.48143510, 23.18182252)
(113.48132450, 23.18214234)
(113.48118450, 23.18249982)
(113.48113970, 23.18258674)
(113.48105650, 23.18271335)
(113.48099540, 23.18278525)
(113.48089080, 23.18289888)
(113.48082090, 23.18296441)
(113.48074200, 23.18302904)
(113.48066070, 23.18308744)
(113.48052830, 23.18316050)
(113.48045850, 23.18319458)
(113.48018860, 23.18330836)
(113.47999680, 23.18337871)
(113.47984040, 23.18342898)
(113.47948900, 23.18351269)
(113.47928800, 23.18355297)
(113.47909820, 23.18358063)
(113.47884560, 23.18360699)
(113.47866350, 23.18361758)
(113.47841330, 23.18362575)
```

### lane_8

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_84
- 锚点（2 个，依次单击后 Enter）：
```text
(113.48145170, 23.16524313)
(113.46849720, 23.16553557)
```

### lane_9

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_75
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46832260, 23.17594554)
(113.46832890, 23.17612919)
```

### lane_10

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_111
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45182110, 23.18227226)
(113.45182000, 23.18222860)
```

### lane_11

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_103
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46818810, 23.18376527)
(113.46849700, 23.18375900)
```

### lane_12

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_117
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46849840, 23.18383120)
(113.46818950, 23.18383746)
```

### lane_13

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_122
- 锚点（9 个，依次单击后 Enter）：
```text
(113.46801580, 23.16516205)
(113.46801970, 23.16518916)
(113.46803040, 23.16521635)
(113.46804710, 23.16524082)
(113.46806890, 23.16526163)
(113.46809610, 23.16527896)
(113.46812640, 23.16529113)
(113.46815860, 23.16529802)
(113.46819160, 23.16529948)
```

### lane_14

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_137
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46819060, 23.16526339)
(113.48143970, 23.16496088)
```

### lane_15

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_80
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46846400, 23.17568750)
(113.46847190, 23.17594126)
```

### lane_16

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_116
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46855370, 23.18410508)
(113.46854930, 23.18388009)
```

### lane_17

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_95
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45143750, 23.16554871)
(113.45144580, 23.16602728)
```

### lane_18

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_26
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45116700, 23.16573689)
(113.45162500, 23.16573246)
```

### lane_19

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_49
- 锚点（9 个，依次单击后 Enter）：
```text
(113.45116700, 23.16573689)
(113.45121440, 23.16573736)
(113.45124130, 23.16574488)
(113.45125980, 23.16576229)
(113.45126690, 23.16578871)
(113.45125860, 23.16581762)
(113.45123850, 23.16583757)
(113.45121120, 23.16584785)
(113.45116690, 23.16585109)
```

### lane_20

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_46
- 锚点（9 个，依次单击后 Enter）：
```text
(113.45143750, 23.16554871)
(113.45143330, 23.16561667)
(113.45142000, 23.16567842)
(113.45139770, 23.16573426)
(113.45136610, 23.16578412)
(113.45132440, 23.16582717)
(113.45127660, 23.16585892)
(113.45122400, 23.16587917)
(113.45116740, 23.16588719)
```

### lane_21

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_26
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45116750, 23.16566469)
(113.45162300, 23.16566028)
```

### lane_22

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_120
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45388330, 23.18405474)
(113.46818810, 23.18376527)
```

### lane_23

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_110
- 锚点（2 个，依次单击后 Enter）：
```text
(113.47841370, 23.18366185)
(113.47013080, 23.18379985)
```

### lane_24

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_4
- 锚点（9 个，依次单击后 Enter）：
```text
(113.45143750, 23.16554871)
(113.45144130, 23.16558609)
(113.45145200, 23.16562063)
(113.45146950, 23.16565270)
(113.45149340, 23.16568099)
(113.45152160, 23.16570327)
(113.45155240, 23.16571919)
(113.45158780, 23.16572946)
(113.45162500, 23.16573246)
```

### lane_25

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_110
- 锚点（2 个，依次单击后 Enter）：
```text
(113.47841330, 23.18362575)
(113.47013010, 23.18376375)
```

### lane_26

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_109
- 锚点（8 个，依次单击后 Enter）：
```text
(113.45162960, 23.16590666)
(113.45155540, 23.16591537)
(113.45152430, 23.16592564)
(113.45149860, 23.16593919)
(113.45147510, 23.16595832)
(113.45145900, 23.16597927)
(113.45144880, 23.16600320)
(113.45144580, 23.16602728)
```

### lane_27

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_62
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45185510, 23.18213532)
(113.45185740, 23.18222687)
```

### lane_28

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_108
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45139700, 23.16525209)
(113.45138390, 23.16111971)
```

### lane_29

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_83
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46859280, 23.18410411)
(113.46867530, 23.18833086)
```

### lane_30

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_86
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46828360, 23.17594667)
(113.46827500, 23.17569278)
```

### lane_31

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_106
- 锚点（10 个，依次单击后 Enter）：
```text
(113.46819220, 23.16547021)
(113.46813680, 23.16546991)
(113.46810590, 23.16546160)
(113.46809130, 23.16545115)
(113.46808240, 23.16543953)
(113.46807460, 23.16540929)
(113.46808350, 23.16537641)
(113.46810810, 23.16535131)
(113.46814080, 23.16533912)
(113.46819260, 23.16533557)
```

### lane_32

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_53
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45141810, 23.16111933)
(113.45143620, 23.16525173)
```

### lane_33

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_132
- 锚点（7 个，依次单击后 Enter）：
```text
(113.46819360, 23.16554241)
(113.46812170, 23.16554858)
(113.46807060, 23.16556699)
(113.46805170, 23.16558068)
(113.46803560, 23.16559931)
(113.46802620, 23.16561979)
(113.46802360, 23.16564018)
```

### lane_34

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_66
- 锚点（5 个，依次单击后 Enter）：
```text
(113.46862270, 23.18369849)
(113.46862710, 23.18372225)
(113.46863770, 23.18373975)
(113.46865350, 23.18375132)
(113.46867230, 23.18375503)
```

### lane_35

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_50
- 锚点（5 个，依次单击后 Enter）：
```text
(113.46854930, 23.18388009)
(113.46854700, 23.18384391)
(113.46853820, 23.18381931)
(113.46852040, 23.18380127)
(113.46849770, 23.18379510)
```

### lane_36

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_51
- 锚点（5 个，依次单击后 Enter）：
```text
(113.46854930, 23.18388009)
(113.46854510, 23.18386084)
(113.46853440, 23.18384542)
(113.46851820, 23.18383487)
(113.46849840, 23.18383120)
```

### lane_37

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_138
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45193750, 23.16586382)
(113.45162860, 23.16587057)
```

### lane_38

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_55
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46791400, 23.16073321)
(113.46800920, 23.16487208)
```

### lane_39

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_118
- 锚点（5 个，依次单击后 Enter）：
```text
(113.46867370, 23.18382723)
(113.46863840, 23.18383072)
(113.46861300, 23.18384046)
(113.46859400, 23.18385883)
(113.46858840, 23.18387910)
```

### lane_40

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_54
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45178480, 23.18223005)
(113.45178240, 23.18213850)
```

### lane_41

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_55
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46787500, 23.16073407)
(113.46797010, 23.16487295)
```

### lane_42

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_72
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46836790, 23.17612806)
(113.46861500, 23.18347112)
```

### lane_43

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_119
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45185740, 23.18222687)
(113.45185850, 23.18227053)
```

### lane_44

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_27
- 锚点（2 个，依次单击后 Enter）：
```text
(113.48180820, 23.16531080)
(113.48179970, 23.16489711)
```

### lane_45

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_108
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45135960, 23.16525252)
(113.45134980, 23.16112009)
```

### lane_46

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_59
- 锚点（6 个，依次单击后 Enter）：
```text
(113.46849700, 23.18375900)
(113.46851520, 23.18376092)
(113.46853380, 23.18376775)
(113.46856420, 23.18379375)
(113.46858190, 23.18383018)
(113.46858840, 23.18387910)
```

### lane_47

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_52
- 锚点（2 个，依次单击后 Enter）：
```text
(113.48219580, 23.17705069)
(113.48180820, 23.16531080)
```

### lane_48

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_105
- 锚点（8 个，依次单击后 Enter）：
```text
(113.46849700, 23.18375900)
(113.46852240, 23.18376091)
(113.46854680, 23.18376753)
(113.46858770, 23.18379234)
(113.46860410, 23.18381033)
(113.46861640, 23.18383090)
(113.46862460, 23.18385480)
(113.46862740, 23.18387810)
```

### lane_49

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_88
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46819220, 23.16547021)
(113.46775150, 23.16548140)
```

### lane_50

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_79
- 锚点（15 个，依次单击后 Enter）：
```text
(113.46775170, 23.16534581)
(113.46783810, 23.16534616)
(113.46786420, 23.16535077)
(113.46788580, 23.16535891)
(113.46790590, 23.16537259)
(113.46792110, 23.16539088)
(113.46793080, 23.16541374)
(113.46793420, 23.16543814)
(113.46793110, 23.16546410)
(113.46792130, 23.16548860)
(113.46790430, 23.16551135)
(113.46788300, 23.16552851)
(113.46785960, 23.16554015)
(113.46783090, 23.16554813)
(113.46775350, 23.16555359)
```

### lane_51

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_56
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46849720, 23.16553557)
(113.46819360, 23.16554241)
```

### lane_52

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_63
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46746760, 23.16531652)
(113.46775070, 23.16530972)
```

### lane_53

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_97
- 锚点（9 个，依次单击后 Enter）：
```text
(113.46819220, 23.16547021)
(113.46814130, 23.16546513)
(113.46809330, 23.16544858)
(113.46804920, 23.16542135)
(113.46801010, 23.16538342)
(113.46797990, 23.16533899)
(113.46795690, 23.16528552)
(113.46794350, 23.16522931)
(113.46793770, 23.16516378)
```

### lane_54

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_34
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46775250, 23.16551749)
(113.45193750, 23.16586382)
```

### lane_55

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_72
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46832890, 23.17612919)
(113.46857600, 23.18347225)
```

### lane_56

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_123
- 锚点（5 个，依次单击后 Enter）：
```text
(113.46849700, 23.18375900)
(113.46851640, 23.18375412)
(113.46853250, 23.18374095)
(113.46854180, 23.18372300)
(113.46854460, 23.18370075)
```

### lane_57

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_56
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46849570, 23.16546337)
(113.46819220, 23.16547021)
```

### lane_58

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_93
- 锚点（9 个，依次单击后 Enter）：
```text
(113.46775170, 23.16534581)
(113.46780720, 23.16534600)
(113.46783950, 23.16535485)
(113.46786200, 23.16537602)
(113.46787020, 23.16540766)
(113.46786110, 23.16544055)
(113.46783630, 23.16546561)
(113.46780210, 23.16547810)
(113.46775150, 23.16548140)
```

### lane_59

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_48
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46853690, 23.18347338)
(113.46828980, 23.17613031)
```

### lane_60

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_65
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46801580, 23.16516205)
(113.46802360, 23.16564018)
```

### lane_61

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_56
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46849640, 23.16549947)
(113.46819290, 23.16550631)
```

### lane_62

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_63
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46746860, 23.16535261)
(113.46775170, 23.16534581)
```

### lane_63

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_129
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46862270, 23.18369849)
(113.46862740, 23.18387810)
```

### lane_64

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_90
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46800920, 23.16487208)
(113.46801580, 23.16516205)
```

### lane_65

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_136
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45143620, 23.16525173)
(113.45143750, 23.16554871)
```

### lane_66

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_89
- 锚点（7 个，依次单击后 Enter）：
```text
(113.46854930, 23.18388009)
(113.46855800, 23.18383250)
(113.46858430, 23.18379260)
(113.46860310, 23.18377693)
(113.46862500, 23.18376508)
(113.46864740, 23.18375798)
(113.46867230, 23.18375503)
```

### lane_67

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_90
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46797010, 23.16487295)
(113.46797680, 23.16516292)
```

### lane_68

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_142
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45162500, 23.16573246)
(113.46746860, 23.16535261)
```

### lane_69

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_145
- 锚点（2 个，依次单击后 Enter）：
```text
(113.47013010, 23.18376375)
(113.46898170, 23.18378533)
```

### lane_70

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_23
- 锚点（8 个，依次单击后 Enter）：
```text
(113.45116750, 23.16566469)
(113.45126700, 23.16565937)
(113.45130160, 23.16565181)
(113.45133280, 23.16563964)
(113.45135910, 23.16562280)
(113.45138130, 23.16559927)
(113.45139350, 23.16557549)
(113.45139790, 23.16554907)
```

### lane_71

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_104
- 锚点（9 个，依次单击后 Enter）：
```text
(113.46797680, 23.16516292)
(113.46797560, 23.16524463)
(113.46796760, 23.16530715)
(113.46795220, 23.16536146)
(113.46792790, 23.16541102)
(113.46789320, 23.16545495)
(113.46784970, 23.16548894)
(113.46780320, 23.16550939)
(113.46775250, 23.16551749)
```

### lane_72

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_88
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46819360, 23.16554241)
(113.46775350, 23.16555359)
```

### lane_73

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_96
- 锚点（9 个，依次单击后 Enter）：
```text
(113.46794560, 23.16564179)
(113.46794820, 23.16558081)
(113.46795970, 23.16552591)
(113.46798020, 23.16547510)
(113.46800940, 23.16543003)
(113.46804620, 23.16539232)
(113.46809240, 23.16536179)
(113.46814150, 23.16534313)
(113.46819260, 23.16533557)
```

### lane_74

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_61
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46795330, 23.16587909)
(113.46794560, 23.16564179)
```

### lane_75

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_68
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46794560, 23.16564179)
(113.46793770, 23.16516378)
```

### lane_76

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_114
- 锚点（2 个，依次单击后 Enter）：
```text
(113.47012940, 23.18372765)
(113.47841290, 23.18358965)
```

### lane_77

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_57
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46849700, 23.18375900)
(113.46867230, 23.18375503)
```

### lane_78

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_69
- 锚点（9 个，依次单击后 Enter）：
```text
(113.46794560, 23.16564179)
(113.46794120, 23.16561624)
(113.46792950, 23.16559097)
(113.46791060, 23.16556770)
(113.46788660, 23.16554884)
(113.46785750, 23.16553401)
(113.46782590, 23.16552422)
(113.46779140, 23.16551877)
(113.46775250, 23.16551749)
```

### lane_79

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_82
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46774960, 23.16527363)
(113.46819060, 23.16526339)
```

### lane_80

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_83
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46863180, 23.18410314)
(113.46871430, 23.18833033)
```

### lane_81

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_78
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46834650, 23.17549654)
(113.46835310, 23.17569053)
```

### lane_82

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_58
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46898100, 23.18374923)
(113.47012940, 23.18372765)
```

### lane_83

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_99
- 锚点（5 个，依次单击后 Enter）：
```text
(113.46858360, 23.18369962)
(113.46857850, 23.18373510)
(113.46856000, 23.18376649)
(113.46853090, 23.18378766)
(113.46849770, 23.18379510)
```

### lane_84

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_75
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46836170, 23.17594442)
(113.46836790, 23.17612806)
```

### lane_85

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_101
- 锚点（9 个，依次单击后 Enter）：
```text
(113.46797680, 23.16516292)
(113.46797720, 23.16525709)
(113.46797040, 23.16532869)
(113.46795600, 23.16538707)
(113.46793270, 23.16543923)
(113.46789720, 23.16548717)
(113.46785590, 23.16552139)
(113.46780470, 23.16554511)
(113.46775350, 23.16555359)
```

### lane_86

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_12
- 锚点（9 个，依次单击后 Enter）：
```text
(113.45116700, 23.16573689)
(113.45122170, 23.16574186)
(113.45127380, 23.16575809)
(113.45132240, 23.16578521)
(113.45136280, 23.16581974)
(113.45139830, 23.16586501)
(113.45142260, 23.16591250)
(113.45143920, 23.16596805)
(113.45144580, 23.16602728)
```

### lane_87

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_5
- 锚点（9 个，依次单击后 Enter）：
```text
(113.45162760, 23.16583448)
(113.45157030, 23.16583424)
(113.45153760, 23.16582583)
(113.45151430, 23.16580534)
(113.45150520, 23.16577523)
(113.45151280, 23.16574187)
(113.45153750, 23.16571466)
(113.45157280, 23.16570045)
(113.45162400, 23.16569637)
```

### lane_88

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_77
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46827500, 23.17569278)
(113.46826850, 23.17549880)
```

### lane_89

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_115
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46831410, 23.17569166)
(113.46832260, 23.17594554)
```

### lane_90

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_81
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46828980, 23.17613031)
(113.46828360, 23.17594667)
```

### lane_91

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_113
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46867370, 23.18382723)
(113.46849840, 23.18383120)
```

### lane_92

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_78
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46830750, 23.17549767)
(113.46831410, 23.17569166)
```

### lane_93

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_115
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46835310, 23.17569053)
(113.46836170, 23.17594442)
```

### lane_94

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_125
- 锚点（2 个，依次单击后 Enter）：
```text
(113.48188620, 23.16530745)
(113.48227370, 23.17704538)
```

### lane_95

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_111
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45178590, 23.18227329)
(113.45178480, 23.18223005)
```

### lane_96

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_60
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46854460, 23.18370075)
(113.46853690, 23.18347338)
```

### lane_97

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_71
- 锚点（15 个，依次单击后 Enter）：
```text
(113.46819220, 23.16547021)
(113.46810580, 23.16546970)
(113.46807960, 23.16546498)
(113.46805810, 23.16545672)
(113.46803820, 23.16544287)
(113.46802400, 23.16542578)
(113.46801410, 23.16540296)
(113.46801060, 23.16537857)
(113.46801400, 23.16535109)
(113.46802340, 23.16532807)
(113.46803930, 23.16530647)
(113.46806040, 23.16528907)
(113.46808370, 23.16527721)
(113.46811230, 23.16526904)
(113.46819060, 23.16526339)
```

### lane_98

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_15
- 锚点（9 个，依次单击后 Enter）：
```text
(113.45162760, 23.16583448)
(113.45158440, 23.16583421)
(113.45156090, 23.16582795)
(113.45154350, 23.16581230)
(113.45153720, 23.16579056)
(113.45154290, 23.16576598)
(113.45156140, 23.16574578)
(113.45158630, 23.16573566)
(113.45162500, 23.16573246)
```

### lane_99

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_121
- 锚点（8 个，依次单击后 Enter）：
```text
(113.45143750, 23.16554871)
(113.45144110, 23.16557241)
(113.45145120, 23.16559445)
(113.45146900, 23.16561603)
(113.45149170, 23.16563321)
(113.45151620, 23.16564518)
(113.45154740, 23.16565445)
(113.45162300, 23.16566028)
```

### lane_100

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_85
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46854930, 23.18388009)
(113.46854460, 23.18370075)
```

### lane_101

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_107
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46863620, 23.18833139)
(113.46855370, 23.18410508)
```

### lane_102

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_137
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46819160, 23.16529948)
(113.48144070, 23.16499697)
```

### lane_103

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_36
- 锚点（2 个，依次单击后 Enter）：
```text
(113.48179970, 23.16489711)
(113.48174680, 23.16230791)
```

### lane_104

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_21
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45137500, 23.16629983)
(113.45136800, 23.16603005)
```

### lane_105

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_98
- 锚点（8 个，依次单击后 Enter）：
```text
(113.46774960, 23.16527363)
(113.46782770, 23.16526658)
(113.46785780, 23.16525828)
(113.46788580, 23.16524521)
(113.46790750, 23.16522906)
(113.46792460, 23.16520870)
(113.46793470, 23.16518643)
(113.46793770, 23.16516378)
```

### lane_106

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_44
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46793770, 23.16516378)
(113.46793110, 23.16487381)
```

### lane_107

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_84
- 锚点（2 个，依次单击后 Enter）：
```text
(113.48145090, 23.16520704)
(113.46849640, 23.16549947)
```

### lane_108

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_138
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45193650, 23.16582773)
(113.45162760, 23.16583448)
```

### lane_109

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_102
- 锚点（8 个，依次单击后 Enter）：
```text
(113.46819360, 23.16554241)
(113.46810060, 23.16554572)
(113.46806970, 23.16555163)
(113.46804190, 23.16556173)
(113.46801850, 23.16557605)
(113.46799870, 23.16559662)
(113.46798770, 23.16561869)
(113.46798460, 23.16564099)
```

### lane_110

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_91
- 锚点（4 个，依次单击后 Enter）：
```text
(113.46834650, 23.17549654)
(113.46836700, 23.17555340)
(113.46845850, 23.17567144)
(113.46846400, 23.17568750)
```

### lane_111

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_82
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46775170, 23.16534581)
(113.46819260, 23.16533557)
```

### lane_112

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_126
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46867230, 23.18375503)
(113.46898100, 23.18374923)
```

### lane_113

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_64
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46798460, 23.16564099)
(113.46799240, 23.16587828)
```

### lane_114

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_128
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45162960, 23.16590666)
(113.45116790, 23.16592330)
```

### lane_115

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_74
- 锚点（8 个，依次单击后 Enter）：
```text
(113.46794560, 23.16564179)
(113.46794150, 23.16562126)
(113.46792960, 23.16559990)
(113.46791170, 23.16558243)
(113.46788980, 23.16556940)
(113.46786220, 23.16555978)
(113.46783320, 23.16555473)
(113.46775350, 23.16555359)
```

### lane_116

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_14
- 锚点（9 个，依次单击后 Enter）：
```text
(113.46797680, 23.16516292)
(113.46797450, 23.16523231)
(113.46796530, 23.16528752)
(113.46794790, 23.16533924)
(113.46792080, 23.16538722)
(113.46788590, 23.16542639)
(113.46784540, 23.16545537)
(113.46780030, 23.16547401)
(113.46775150, 23.16548140)
```

### lane_117

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_67
- 锚点（9 个，依次单击后 Enter）：
```text
(113.46794560, 23.16564179)
(113.46794080, 23.16560953)
(113.46792900, 23.16557886)
(113.46791080, 23.16555098)
(113.46788580, 23.16552584)
(113.46785730, 23.16550665)
(113.46782390, 23.16549211)
(113.46778980, 23.16548393)
(113.46775150, 23.16548140)
```

### lane_118

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_125
- 锚点（2 个，依次单击后 Enter）：
```text
(113.48184720, 23.16530913)
(113.48223470, 23.17704803)
```

### lane_119

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_63
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46746660, 23.16528043)
(113.46774960, 23.16527363)
```

### lane_120

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_40
- 锚点（13 个，依次单击后 Enter）：
```text
(113.45116700, 23.16573689)
(113.45124380, 23.16573754)
(113.45128750, 23.16574933)
(113.45130580, 23.16576203)
(113.45131870, 23.16577768)
(113.45132720, 23.16579731)
(113.45133050, 23.16581978)
(113.45132790, 23.16584231)
(113.45131820, 23.16586637)
(113.45130420, 23.16588496)
(113.45128450, 23.16590087)
(113.45123930, 23.16591798)
(113.45116790, 23.16592330)
```

### lane_121

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_88
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46819290, 23.16550631)
(113.46775250, 23.16551749)
```

### lane_122

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_94
- 锚点（13 个，依次单击后 Enter）：
```text
(113.46819220, 23.16547021)
(113.46812130, 23.16546981)
(113.46808280, 23.16545953)
(113.46806470, 23.16544700)
(113.46805320, 23.16543264)
(113.46804550, 23.16541461)
(113.46804260, 23.16539392)
(113.46804510, 23.16537319)
(113.46805420, 23.16535092)
(113.46806620, 23.16533501)
(113.46808430, 23.16532018)
(113.46812730, 23.16530394)
(113.46819160, 23.16529948)
```

### lane_123

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_64
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46802360, 23.16564018)
(113.46803140, 23.16587747)
```

### lane_124

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_142
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45162400, 23.16569637)
(113.46746760, 23.16531652)
```

### lane_125

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_43
- 锚点（9 个，依次单击后 Enter）：
```text
(113.45136800, 23.16603005)
(113.45136330, 23.16599414)
(113.45135100, 23.16595979)
(113.45133170, 23.16592832)
(113.45130740, 23.16590212)
(113.45127670, 23.16587974)
(113.45124340, 23.16586405)
(113.45120750, 23.16585449)
(113.45116690, 23.16585109)
```

### lane_126

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_73
- 锚点（9 个，依次单击后 Enter）：
```text
(113.46775170, 23.16534581)
(113.46779880, 23.16535068)
(113.46784290, 23.16536651)
(113.46788470, 23.16539362)
(113.46791900, 23.16542861)
(113.46794610, 23.16547061)
(113.46796610, 23.16551951)
(113.46797910, 23.16557732)
(113.46798460, 23.16564099)
```

### lane_127

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_127
- 锚点（29 个，依次单击后 Enter）：
```text
(113.47841290, 23.18358965)
(113.47865940, 23.18358212)
(113.47883960, 23.18357186)
(113.47908470, 23.18354648)
(113.47927640, 23.18351856)
(113.47947190, 23.18347938)
(113.47982390, 23.18339638)
(113.47998640, 23.18334470)
(113.48016640, 23.18328034)
(113.48042640, 23.18317278)
(113.48049490, 23.18314058)
(113.48062440, 23.18307103)
(113.48070530, 23.18301467)
(113.48078380, 23.18295157)
(113.48085160, 23.18288786)
(113.48094910, 23.18278086)
(113.48101310, 23.18270568)
(113.48109770, 23.18257966)
(113.48114310, 23.18249189)
(113.48117980, 23.18240798)
(113.48128940, 23.18212704)
(113.48139520, 23.18181994)
(113.48145980, 23.18158918)
(113.48149710, 23.18143220)
(113.48203210, 23.17893432)
(113.48212710, 23.17836125)
(113.48215750, 23.17809992)
(113.48219220, 23.17744356)
(113.48219580, 23.17705069)
```

### lane_128

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_47
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45136800, 23.16603005)
(113.45136030, 23.16554950)
```

### lane_129

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_13
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46862740, 23.18387810)
(113.46863180, 23.18410314)
```

### lane_130

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_128
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45162860, 23.16587057)
(113.45116740, 23.16588719)
```

### lane_131

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_129
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46858360, 23.18369962)
(113.46858840, 23.18387910)
```

### lane_132

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_135
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46898170, 23.18378533)
(113.46867300, 23.18379113)
```

### lane_133

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_32
- 锚点（2 个，依次单击后 Enter）：
```text
(113.44617100, 23.16575670)
(113.45087580, 23.16567006)
```

### lane_134

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_130
- 锚点（13 个，依次单击后 Enter）：
```text
(113.45162760, 23.16583448)
(113.45155490, 23.16583414)
(113.45151460, 23.16582380)
(113.45149740, 23.16581256)
(113.45148440, 23.16579735)
(113.45147630, 23.16577941)
(113.45147310, 23.16575870)
(113.45147530, 23.16573787)
(113.45148330, 23.16571673)
(113.45149670, 23.16569804)
(113.45151460, 23.16568293)
(113.45155730, 23.16566566)
(113.45162300, 23.16566028)
```

### lane_135

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_139
- 锚点（12 个，依次单击后 Enter）：
```text
(113.45116700, 23.16573689)
(113.45123000, 23.16573754)
(113.45126450, 23.16574715)
(113.45127940, 23.16575780)
(113.45128970, 23.16577072)
(113.45129870, 23.16580440)
(113.45129630, 23.16582319)
(113.45128900, 23.16584089)
(113.45127740, 23.16585644)
(113.45126200, 23.16586892)
(113.45122430, 23.16588311)
(113.45116740, 23.16588719)
```

### lane_136

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_22
- 锚点（8 个，依次单击后 Enter）：
```text
(113.46801580, 23.16516205)
(113.46801970, 23.16518408)
(113.46803050, 23.16520579)
(113.46804680, 23.16522433)
(113.46806720, 23.16523911)
(113.46809180, 23.16525061)
(113.46811990, 23.16525840)
(113.46819060, 23.16526339)
```

### lane_137

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_100
- 锚点（8 个，依次单击后 Enter）：
```text
(113.45116750, 23.16566469)
(113.45124550, 23.16565761)
(113.45127720, 23.16564876)
(113.45130520, 23.16563566)
(113.45132830, 23.16561858)
(113.45134650, 23.16559698)
(113.45135770, 23.16557167)
(113.45136030, 23.16554950)
```

### lane_138

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_133
- 锚点（5 个，依次单击后 Enter）：
```text
(113.46867370, 23.18382723)
(113.46865600, 23.18383120)
(113.46864060, 23.18384232)
(113.46863090, 23.18385807)
(113.46862740, 23.18387810)
```

### lane_139

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_134
- 锚点（6 个，依次单击后 Enter）：
```text
(113.46847190, 23.17594126)
(113.46846550, 23.17596108)
(113.46844050, 23.17599937)
(113.46839000, 23.17606166)
(113.46837930, 23.17608107)
(113.46836790, 23.17612806)
```

### lane_140

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_65
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46797680, 23.16516292)
(113.46798460, 23.16564099)
```

### lane_141

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_84
- 锚点（2 个，依次单击后 Enter）：
```text
(113.48145020, 23.16517094)
(113.46849570, 23.16546337)
```

### lane_142

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_128
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45162760, 23.16583448)
(113.45116690, 23.16585109)
```

### lane_143

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_138
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45193840, 23.16589991)
(113.45162960, 23.16590666)
```

### lane_144

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_131
- 锚点（9 个，依次单击后 Enter）：
```text
(113.45136800, 23.16603005)
(113.45136350, 23.16600107)
(113.45135120, 23.16597235)
(113.45133220, 23.16594688)
(113.45130660, 23.16592460)
(113.45127820, 23.16590823)
(113.45124380, 23.16589571)
(113.45120760, 23.16588884)
(113.45116740, 23.16588719)
```

### lane_145

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_140
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45144580, 23.16602728)
(113.45145270, 23.16629706)
```

### lane_146

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_117
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46849770, 23.18379510)
(113.46818880, 23.18380136)
```

### lane_147

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_33
- 锚点（2 个，依次单击后 Enter）：
```text
(113.48182490, 23.16230653)
(113.48187770, 23.16489404)
```

### lane_148

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_141
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45087530, 23.16574227)
(113.45116700, 23.16573689)
```

### lane_149

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_141
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45087580, 23.16567006)
(113.45116750, 23.16566469)
```

### lane_150

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_18
- 锚点（9 个，依次单击后 Enter）：
```text
(113.45142270, 23.16583493)
(113.45143170, 23.16579931)
(113.45144610, 23.16576705)
(113.45146610, 23.16573741)
(113.45149120, 23.16571136)
(113.45152100, 23.16568984)
(113.45155280, 23.16567437)
(113.45158540, 23.16566482)
(113.45162300, 23.16566028)
```

### lane_151

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_31
- 锚点（24 个，依次单击后 Enter）：
```text
(113.45388400, 23.18409084)
(113.45380210, 23.18409376)
(113.45359370, 23.18408979)
(113.45337610, 23.18407458)
(113.45317900, 23.18405242)
(113.45307000, 23.18403237)
(113.45300870, 23.18401729)
(113.45289730, 23.18398017)
(113.45273910, 23.18390732)
(113.45264180, 23.18385119)
(113.45253520, 23.18378077)
(113.45241570, 23.18369639)
(113.45235570, 23.18364681)
(113.45230880, 23.18360487)
(113.45226760, 23.18356191)
(113.45218250, 23.18345696)
(113.45214440, 23.18340349)
(113.45202710, 23.18322603)
(113.45195910, 23.18308883)
(113.45189640, 23.18291066)
(113.45187660, 23.18281621)
(113.45183830, 23.18258666)
(113.45182910, 23.18247220)
(113.45182110, 23.18227226)
```

### lane_152

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_144
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46818880, 23.18380136)
(113.45388400, 23.18409084)
```

### lane_153

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_17
- 锚点（9 个，依次单击后 Enter）：
```text
(113.46775170, 23.16534581)
(113.46780450, 23.16535050)
(113.46785630, 23.16536706)
(113.46790290, 23.16539386)
(113.46794370, 23.16543022)
(113.46797530, 23.16547176)
(113.46800120, 23.16552405)
(113.46801690, 23.16557970)
(113.46802360, 23.16564018)
```

### lane_154

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_144
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46818950, 23.18383746)
(113.45388470, 23.18412694)
```

### lane_155

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_145
- 锚点（2 个，依次单击后 Enter）：
```text
(113.47013080, 23.18379985)
(113.46898240, 23.18382143)
```

### lane_156

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_47
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45140690, 23.16602859)
(113.45139790, 23.16554907)
```

### lane_157

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_45
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45140690, 23.16602859)
(113.45140800, 23.16600203)
```

### lane_158

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_42
- 锚点（5 个，依次单击后 Enter）：
```text
(113.46867300, 23.18379113)
(113.46862500, 23.18378573)
(113.46858460, 23.18376760)
(113.46855510, 23.18373643)
(113.46854460, 23.18370075)
```

### lane_159

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_76
- 锚点（9 个，依次单击后 Enter）：
```text
(113.46801580, 23.16516205)
(113.46801970, 23.16519611)
(113.46802990, 23.16522903)
(113.46804650, 23.16525964)
(113.46806920, 23.16528669)
(113.46809450, 23.16530703)
(113.46812680, 23.16532379)
(113.46815880, 23.16533289)
(113.46819260, 23.16533557)
```

### lane_160

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_92
- 锚点（9 个，依次单击后 Enter）：
```text
(113.46794560, 23.16564179)
(113.46794730, 23.16557207)
(113.46795840, 23.16550656)
(113.46797850, 23.16545003)
(113.46800740, 23.16540074)
(113.46804390, 23.16536031)
(113.46809060, 23.16532731)
(113.46813950, 23.16530757)
(113.46819160, 23.16529948)
```

### lane_161

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_41
- 锚点（8 个，依次单击后 Enter）：
```text
(113.45136800, 23.16603005)
(113.45136310, 23.16600458)
(113.45135060, 23.16598143)
(113.45133220, 23.16596192)
(113.45130800, 23.16594582)
(113.45127760, 23.16593344)
(113.45124700, 23.16592650)
(113.45116790, 23.16592330)
```

### lane_162

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_24
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46861500, 23.18347112)
(113.46862270, 23.18369849)
```

### lane_163

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_39
- 锚点（3 个，依次单击后 Enter）：
```text
(113.45140800, 23.16600203)
(113.45141260, 23.16591357)
(113.45142270, 23.16583493)
```

### lane_164

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_38
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46793110, 23.16487381)
(113.46783590, 23.16073494)
```

### lane_165

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_35
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45181760, 23.18213705)
(113.45181660, 23.18209496)
```

### lane_166

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_37
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45145270, 23.16629706)
(113.45185400, 23.18209324)
```

### lane_167

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_141
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45087560, 23.16570616)
(113.45116720, 23.16570079)
```

### lane_168

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_35
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45178240, 23.18213850)
(113.45178130, 23.18209641)
```

### lane_169

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_34
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46775150, 23.16548140)
(113.45193650, 23.16582773)
```

### lane_170

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_33
- 锚点（2 个，依次单击后 Enter）：
```text
(113.48178580, 23.16230722)
(113.48183870, 23.16489558)
```

### lane_171

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_32
- 锚点（2 个，依次单击后 Enter）：
```text
(113.44617050, 23.16582890)
(113.45087530, 23.16574227)
```

### lane_172

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_34
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46775350, 23.16555359)
(113.45193840, 23.16589991)
```

### lane_173

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_54
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45182000, 23.18222860)
(113.45181760, 23.18213705)
```

### lane_174

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_32
- 锚点（2 个，依次单击后 Enter）：
```text
(113.44617070, 23.16579280)
(113.45087560, 23.16570616)
```

### lane_175

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_31
- 锚点（23 个，依次单击后 Enter）：
```text
(113.45388470, 23.18412694)
(113.45369930, 23.18412901)
(113.45357790, 23.18412469)
(113.45336720, 23.18411039)
(113.45318130, 23.18408931)
(113.45308920, 23.18407304)
(113.45299790, 23.18405200)
(113.45288220, 23.18401335)
(113.45272150, 23.18393944)
(113.45262260, 23.18388261)
(113.45251550, 23.18381195)
(113.45239530, 23.18372715)
(113.45233470, 23.18367722)
(113.45224490, 23.18359093)
(113.45215630, 23.18348286)
(113.45211540, 23.18342634)
(113.45199410, 23.18324491)
(113.45192370, 23.18310373)
(113.45185940, 23.18292203)
(113.45182010, 23.18271218)
(113.45180070, 23.18259416)
(113.45179270, 23.18249230)
(113.45178590, 23.18227329)
```

### lane_176

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_30
- 锚点（2 个，依次单击后 Enter）：
```text
(113.48183870, 23.16489558)
(113.48184720, 23.16530913)
```

### lane_177

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_29
- 锚点（21 个，依次单击后 Enter）：
```text
(113.45185850, 23.18227053)
(113.45186700, 23.18247068)
(113.45187610, 23.18257913)
(113.45191430, 23.18280781)
(113.45193340, 23.18289930)
(113.45199440, 23.18307394)
(113.45206020, 23.18320715)
(113.45220860, 23.18343106)
(113.45229020, 23.18353289)
(113.45232980, 23.18357445)
(113.45237750, 23.18361719)
(113.45243610, 23.18366562)
(113.45255670, 23.18375087)
(113.45266100, 23.18381976)
(113.45275670, 23.18387520)
(113.45291220, 23.18394605)
(113.45303100, 23.18398505)
(113.45318640, 23.18401668)
(113.45345650, 23.18404457)
(113.45370470, 23.18405697)
(113.45388330, 23.18405474)
```

### lane_178

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_87
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46826850, 23.17549880)
(113.46795330, 23.16587909)
```

### lane_179

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_25
- 锚点（7 个，依次单击后 Enter）：
```text
(113.45142270, 23.16583493)
(113.45143020, 23.16581126)
(113.45144290, 23.16579145)
(113.45146260, 23.16577242)
(113.45148770, 23.16575684)
(113.45154660, 23.16573852)
(113.45162500, 23.16573246)
```

### lane_180

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_28
- 锚点（9 个，依次单击后 Enter）：
```text
(113.45143750, 23.16554871)
(113.45144100, 23.16557752)
(113.45145190, 23.16560642)
(113.45146920, 23.16563250)
(113.45149330, 23.16565582)
(113.45152040, 23.16567335)
(113.45155390, 23.16568704)
(113.45158790, 23.16569440)
(113.45162400, 23.16569637)
```

### lane_181

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_26
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45116720, 23.16570079)
(113.45162400, 23.16569637)
```

### lane_182

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_24
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46857600, 23.18347225)
(113.46858360, 23.18369962)
```

### lane_183

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_20
- 锚点（9 个，依次单击后 Enter）：
```text
(113.45142270, 23.16583493)
(113.45143020, 23.16580778)
(113.45144430, 23.16578112)
(113.45146490, 23.16575628)
(113.45149030, 23.16573551)
(113.45151920, 23.16571920)
(113.45155060, 23.16570742)
(113.45158540, 23.16569977)
(113.45162400, 23.16569637)
```

### lane_184

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_21
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45141370, 23.16629838)
(113.45140690, 23.16602859)
```

### lane_185

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_19
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46799240, 23.16587828)
(113.46830750, 23.17549767)
```

### lane_186

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_82
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46775070, 23.16530972)
(113.46819160, 23.16529948)
```

### lane_187

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_143
- 锚点（9 个，依次单击后 Enter）：
```text
(113.45143750, 23.16554871)
(113.45143400, 23.16562565)
(113.45142110, 23.16569822)
(113.45139840, 23.16576151)
(113.45136750, 23.16581409)
(113.45132730, 23.16585874)
(113.45127730, 23.16589400)
(113.45122480, 23.16591513)
(113.45116790, 23.16592330)
```

### lane_188

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_19
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46803140, 23.16587747)
(113.46834650, 23.17549654)
```

### lane_189

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=U_TURN，speedLimit=8.3333
- 所属 road：road_16
- 锚点（13 个，依次单击后 Enter）：
```text
(113.46775170, 23.16534581)
(113.46782270, 23.16534608)
(113.46786280, 23.16535692)
(113.46787950, 23.16536862)
(113.46789200, 23.16538421)
(113.46789950, 23.16540233)
(113.46790220, 23.16542307)
(113.46789960, 23.16544381)
(113.46789110, 23.16546476)
(113.46787830, 23.16548195)
(113.46786010, 23.16549676)
(113.46781860, 23.16551271)
(113.46775250, 23.16551749)
```

### lane_190

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_13
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46858840, 23.18387910)
(113.46859280, 23.18410411)
```

### lane_191

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_135
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46898240, 23.18382143)
(113.46867370, 23.18382723)
```

### lane_192

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_137
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46819260, 23.16533557)
(113.48144160, 23.16503307)
```

### lane_193

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_11
- 锚点（9 个，依次单击后 Enter）：
```text
(113.45162760, 23.16583448)
(113.45157670, 23.16583010)
(113.45152650, 23.16581469)
(113.45147820, 23.16578758)
(113.45143850, 23.16575277)
(113.45140580, 23.16571005)
(113.45138220, 23.16566250)
(113.45136720, 23.16561030)
(113.45136030, 23.16554950)
```

### lane_194

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_142
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45162300, 23.16566028)
(113.46746660, 23.16528043)
```

### lane_195

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_10
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45139790, 23.16554907)
(113.45139700, 23.16525209)
```

### lane_196

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_113
- 锚点（2 个，依次单击后 Enter）：
```text
(113.46867300, 23.18379113)
(113.46849770, 23.18379510)
```

### lane_197

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_30
- 锚点（2 个，依次单击后 Enter）：
```text
(113.48187770, 23.16489404)
(113.48188620, 23.16530745)
```

### lane_198

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_10
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45136030, 23.16554950)
(113.45135960, 23.16525252)
```

### lane_199

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_70
- 锚点（9 个，依次单击后 Enter）：
```text
(113.46794560, 23.16564179)
(113.46794650, 23.16555637)
(113.46795500, 23.16549195)
(113.46797340, 23.16542934)
(113.46800110, 23.16537538)
(113.46803770, 23.16533041)
(113.46808600, 23.16529346)
(113.46813620, 23.16527189)
(113.46819060, 23.16526339)
```

### lane_200

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_9
- 锚点（7 个，依次单击后 Enter）：
```text
(113.46858360, 23.18369962)
(113.46857970, 23.18375535)
(113.46856500, 23.18379156)
(113.46855200, 23.18380775)
(113.46853520, 23.18382065)
(113.46851690, 23.18382847)
(113.46849840, 23.18383120)
```

### lane_201

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=LEFT_TURN，speedLimit=8.3333
- 所属 road：road_8
- 锚点（9 个，依次单击后 Enter）：
```text
(113.45162760, 23.16583448)
(113.45158050, 23.16582958)
(113.45153630, 23.16581384)
(113.45149580, 23.16578797)
(113.45146010, 23.16575194)
(113.45143380, 23.16571146)
(113.45141330, 23.16566094)
(113.45140180, 23.16560802)
(113.45139790, 23.16554907)
```

### lane_202

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=RIGHT_TURN，speedLimit=8.3333
- 所属 road：road_7
- 锚点（5 个，依次单击后 Enter）：
```text
(113.45174920, 23.18218264)
(113.45177550, 23.18217599)
(113.45179830, 23.18215737)
(113.45181220, 23.18213061)
(113.45181660, 23.18209496)
```

### lane_203

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_6
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45116690, 23.16585109)
(113.44617850, 23.16599335)
```

### lane_204

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_112
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45138990, 23.18219115)
(113.45174920, 23.18218264)
```

### lane_205

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=16.6667
- 所属 road：road_6
- 锚点（2 个，依次单击后 Enter）：
```text
(113.45116740, 23.16588719)
(113.44617900, 23.16602945)
```

## 多边形（24）

### crosswalk_1

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(113.45176810, 23.18227346)
(113.45176570, 23.18223186)
(113.45187640, 23.18222878)
(113.45187900, 23.18226921)
```

### crosswalk_2

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(113.45162370, 23.16592631)
(113.45159350, 23.16592516)
(113.45158150, 23.16564458)
(113.45161810, 23.16564299)
```

### crosswalk_3

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（8 个，依次单击后 Enter）：
```text
(113.46819280, 23.16556198)
(113.46814970, 23.16556241)
(113.46812740, 23.16524589)
(113.46819000, 23.16524455)
(113.46818920, 23.16537970)
(113.46818000, 23.16540182)
(113.46818410, 23.16542908)
(113.46819060, 23.16544016)
```

### crosswalk_4

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(113.46791830, 23.16520313)
(113.46791810, 23.16516305)
(113.46803670, 23.16516207)
(113.46803630, 23.16519909)
```

### crosswalk_5

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(113.45176600, 23.18213752)
(113.45177010, 23.18209916)
(113.45187350, 23.18209443)
(113.45187280, 23.18213340)
```

### crosswalk_6

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(113.46849730, 23.18374072)
(113.46851910, 23.18374016)
(113.46852300, 23.18384909)
(113.46849970, 23.18384972)
```

### crosswalk_7

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(113.46792630, 23.16563611)
(113.46792710, 23.16561171)
(113.46804260, 23.16560779)
(113.46804280, 23.16563549)
```

### crosswalk_8

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(113.46852540, 23.18372655)
(113.46852480, 23.18370294)
(113.46864310, 23.18369974)
(113.46864370, 23.18372477)
```

### crosswalk_9

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(113.46852770, 23.18387852)
(113.46852760, 23.18385485)
(113.46864750, 23.18385177)
(113.46864810, 23.18387514)
```

### crosswalk_10

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(113.45133210, 23.16557857)
(113.45132840, 23.16555633)
(113.45146890, 23.16555389)
(113.45146960, 23.16557770)
```

### crosswalk_11

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（7 个，依次单击后 Enter）：
```text
(113.46775260, 23.16525519)
(113.46779810, 23.16525413)
(113.46780670, 23.16557220)
(113.46775880, 23.16557262)
(113.46775450, 23.16544701)
(113.46776040, 23.16543272)
(113.46775650, 23.16540069)
```

### crosswalk_12

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(113.45134190, 23.16602651)
(113.45133770, 23.16600422)
(113.45147810, 23.16600159)
(113.45147570, 23.16602377)
```

### crosswalk_13

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(113.46864780, 23.18373683)
(113.46866720, 23.18373653)
(113.46867040, 23.18384745)
(113.46865090, 23.18384763)
```

### crosswalk_14

- 工具：`element-crosswalk` → `draw-tool-crosswalk-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(113.45122490, 23.16594020)
(113.45117970, 23.16593993)
(113.45117020, 23.16564851)
(113.45120820, 23.16564791)
```

### junction_15

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（14 个，依次单击后 Enter）：
```text
(113.46826860, 23.17613356)
(113.46826090, 23.17593073)
(113.46838230, 23.17592652)
(113.46839330, 23.17594273)
(113.46840880, 23.17594479)
(113.46842830, 23.17594172)
(113.46844590, 23.17592391)
(113.46849400, 23.17592269)
(113.46849430, 23.17593999)
(113.46848750, 23.17596063)
(113.46846240, 23.17600009)
(113.46841530, 23.17605633)
(113.46840040, 23.17608011)
(113.46838800, 23.17612960)
```

### junction_16

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（12 个，依次单击后 Enter）：
```text
(113.46837090, 23.17548881)
(113.46838310, 23.17553602)
(113.46842510, 23.17559611)
(113.46847530, 23.17565067)
(113.46849110, 23.17568701)
(113.46843690, 23.17569358)
(113.46841640, 23.17568341)
(113.46838850, 23.17568321)
(113.46838000, 23.17568493)
(113.46837570, 23.17569422)
(113.46825330, 23.17570023)
(113.46824510, 23.17549492)
```

### junction_17

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（43 个，依次单击后 Enter）：
```text
(113.46792140, 23.16564525)
(113.46789840, 23.16561627)
(113.46786820, 23.16560175)
(113.46777740, 23.16557728)
(113.46771730, 23.16557354)
(113.46771580, 23.16546287)
(113.46773270, 23.16546088)
(113.46774980, 23.16544990)
(113.46775790, 23.16543142)
(113.46775820, 23.16541377)
(113.46775240, 23.16539314)
(113.46773240, 23.16537133)
(113.46768350, 23.16536615)
(113.46767910, 23.16525552)
(113.46772380, 23.16525082)
(113.46777240, 23.16523862)
(113.46779950, 23.16522780)
(113.46786890, 23.16519045)
(113.46788570, 23.16517817)
(113.46790770, 23.16515269)
(113.46791480, 23.16512042)
(113.46803590, 23.16511373)
(113.46804120, 23.16513953)
(113.46805330, 23.16515453)
(113.46810640, 23.16519916)
(113.46816560, 23.16522991)
(113.46824300, 23.16524275)
(113.46824360, 23.16535307)
(113.46821770, 23.16535655)
(113.46820280, 23.16536460)
(113.46818960, 23.16538290)
(113.46818280, 23.16540408)
(113.46818370, 23.16542061)
(113.46819050, 23.16543764)
(113.46821090, 23.16544727)
(113.46823230, 23.16544960)
(113.46824060, 23.16555966)
(113.46818080, 23.16556569)
(113.46812380, 23.16558123)
(113.46809610, 23.16559247)
(113.46806020, 23.16561368)
(113.46804820, 23.16562591)
(113.46804500, 23.16564680)
```

### junction_18

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（8 个，依次单击后 Enter）：
```text
(113.45187710, 23.18208970)
(113.45188080, 23.18227294)
(113.45176560, 23.18227443)
(113.45176240, 23.18222472)
(113.45174140, 23.18220120)
(113.45173780, 23.18216394)
(113.45175460, 23.18213284)
(113.45176100, 23.18209240)
```

### junction_19

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（40 个，依次单击后 Enter）：
```text
(113.45112310, 23.16564575)
(113.45119460, 23.16564105)
(113.45122890, 23.16563131)
(113.45128310, 23.16560760)
(113.45131170, 23.16558285)
(113.45132350, 23.16556397)
(113.45133710, 23.16551805)
(113.45146330, 23.16551002)
(113.45146940, 23.16555244)
(113.45148590, 23.16557363)
(113.45152050, 23.16559712)
(113.45155460, 23.16561405)
(113.45164110, 23.16563723)
(113.45165790, 23.16575149)
(113.45162940, 23.16575644)
(113.45162340, 23.16577669)
(113.45163010, 23.16580837)
(113.45165410, 23.16581507)
(113.45164050, 23.16592813)
(113.45159020, 23.16593683)
(113.45155080, 23.16595413)
(113.45150800, 23.16598213)
(113.45148790, 23.16600414)
(113.45147520, 23.16602766)
(113.45147120, 23.16605033)
(113.45134410, 23.16605249)
(113.45133970, 23.16602870)
(113.45133050, 23.16601014)
(113.45131550, 23.16599150)
(113.45128380, 23.16597158)
(113.45123680, 23.16595206)
(113.45120110, 23.16594455)
(113.45112210, 23.16594387)
(113.45112050, 23.16583380)
(113.45114960, 23.16582948)
(113.45116320, 23.16582285)
(113.45117060, 23.16579380)
(113.45116740, 23.16577151)
(113.45116240, 23.16576382)
(113.45112320, 23.16575603)
```

### junction_20

- 工具：`element-junction` → `draw-tool-junction-drawPolygon`
- 顶点（18 个，依次单击后 Enter）：
```text
(113.46864420, 23.18369438)
(113.46864530, 23.18371288)
(113.46865110, 23.18372408)
(113.46866230, 23.18373399)
(113.46867670, 23.18373525)
(113.46867760, 23.18384674)
(113.46866000, 23.18385039)
(113.46865340, 23.18385705)
(113.46864770, 23.18388052)
(113.46852750, 23.18388315)
(113.46852450, 23.18386474)
(113.46851480, 23.18385434)
(113.46849160, 23.18385056)
(113.46848860, 23.18373959)
(113.46850650, 23.18373747)
(113.46851600, 23.18373120)
(113.46852220, 23.18371913)
(113.46852340, 23.18369836)
```

### parkingSpace_21

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(113.46852250, 23.17586567)
(113.46852290, 23.17589456)
(113.46858150, 23.17589382)
(113.46858110, 23.17586494)
```

### parkingSpace_22

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(113.46852200, 23.17583228)
(113.46852240, 23.17586116)
(113.46858100, 23.17586043)
(113.46858060, 23.17583155)
```

### parkingSpace_23

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(113.46852150, 23.17579889)
(113.46852200, 23.17582777)
(113.46858050, 23.17582704)
(113.46858010, 23.17579815)
```

### parkingSpace_24

- 工具：`element-parkingSpace` → `draw-tool-parkingSpace-drawPolygon`
- 顶点（4 个，依次单击后 Enter）：
```text
(113.46852100, 23.17576549)
(113.46852150, 23.17579437)
(113.46858000, 23.17579364)
(113.46857960, 23.17576476)
```

## 线状实体（9）

### signal_1

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(113.45142610, 23.16602688)
(113.45138760, 23.16602773)
```

### signal_2

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(113.46867090, 23.18377311)
(113.46867140, 23.18380921)
```

### signal_3

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(113.46867090, 23.18377311)
(113.46867140, 23.18380921)
```

### signal_4

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(113.46775440, 23.16536381)
(113.46775470, 23.16532768)
```

### signal_5

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(113.45142610, 23.16602688)
(113.45138760, 23.16602773)
```

### signal_6

- 工具：`element-signal` → `draw-tool-signal-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(113.46775440, 23.16536381)
(113.46775470, 23.16532768)
```

### speedBump_7

- 工具：`element-speedBump` → `draw-tool-speedBump-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(113.48216510, 23.17434763)
(113.48220410, 23.17434588)
```

### speedBump_8

- 工具：`element-speedBump` → `draw-tool-speedBump-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(113.48212610, 23.17434886)
(113.48216510, 23.17434730)
```

### speedBump_9

- 工具：`element-speedBump` → `draw-tool-speedBump-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(113.48212610, 23.17435011)
(113.48208710, 23.17435091)
```

## Road 分组（145）

在 LayerTree 中按顺序点击 `+ Road` 创建 `road_1…`，多 section 用 Inspector 的 Add section，然后把对应 lane 行拖进 section：

- road_1（junctionId=451089175）：section_1: [lane_1]
- road_2（junctionId=451089059）：section_1: [lane_3]
- road_3：section_1: [lane_4, lane_2]
- road_4（junctionId=451089059）：section_1: [lane_24]
- road_5（junctionId=451089059）：section_1: [lane_87]
- road_6：section_1: [lane_203, lane_205, lane_5]
- road_7（junctionId=451089175）：section_1: [lane_202]
- road_8（junctionId=451089059）：section_1: [lane_201]
- road_9（junctionId=451089130）：section_1: [lane_200]
- road_10：section_1: [lane_195, lane_198]
- road_11（junctionId=451089059）：section_1: [lane_193]
- road_12（junctionId=451089059）：section_1: [lane_86]
- road_13：section_1: [lane_190, lane_129]
- road_14（junctionId=451089139）：section_1: [lane_116]
- road_15（junctionId=451089059）：section_1: [lane_98]
- road_16（junctionId=451089139）：section_1: [lane_189]
- road_17（junctionId=451089139）：section_1: [lane_153]
- road_18（junctionId=451089059）：section_1: [lane_150]
- road_19：section_1: [lane_185, lane_188]
- road_20（junctionId=451089059）：section_1: [lane_183]
- road_21：section_1: [lane_184, lane_104]
- road_22（junctionId=451089139）：section_1: [lane_136]
- road_23（junctionId=451089059）：section_1: [lane_70]
- road_24：section_1: [lane_182, lane_162]
- road_25（junctionId=451089059）：section_1: [lane_179]
- road_26（junctionId=451089059）：section_1: [lane_18, lane_181, lane_21]
- road_27：section_1: [lane_44]
- road_28（junctionId=451089059）：section_1: [lane_180]
- road_29：section_1: [lane_177]
- road_30：section_1: [lane_176, lane_197]
- road_31：section_1: [lane_151, lane_175]
- road_32：section_1: [lane_171, lane_174, lane_133]
- road_33：section_1: [lane_170, lane_147]
- road_34：section_1: [lane_169, lane_54, lane_172]
- road_35（junctionId=451089175）：section_1: [lane_165, lane_168]
- road_36：section_1: [lane_103]
- road_37：section_1: [lane_166]
- road_38：section_1: [lane_164]
- road_39（junctionId=451089059）：section_1: [lane_163]
- road_40（junctionId=451089059）：section_1: [lane_120]
- road_41（junctionId=451089059）：section_1: [lane_161]
- road_42（junctionId=451089130）：section_1: [lane_158]
- road_43（junctionId=451089059）：section_1: [lane_125]
- road_44：section_1: [lane_106]
- road_45（junctionId=451089059）：section_1: [lane_157]
- road_46（junctionId=451089059）：section_1: [lane_20]
- road_47（junctionId=451089059）：section_1: [lane_156, lane_128]
- road_48：section_1: [lane_59]
- road_49（junctionId=451089059）：section_1: [lane_19]
- road_50（junctionId=451089130）：section_1: [lane_35]
- road_51（junctionId=451089130）：section_1: [lane_36]
- road_52：section_1: [lane_47]
- road_53：section_1: [lane_32]
- road_54（junctionId=451089175）：section_1: [lane_173, lane_40]
- road_55：section_1: [lane_41, lane_38]
- road_56：section_1: [lane_57, lane_61, lane_51]
- road_57（junctionId=451089130）：section_1: [lane_77]
- road_58：section_1: [lane_82]
- road_59（junctionId=451089130）：section_1: [lane_46]
- road_60：section_1: [lane_96]
- road_61：section_1: [lane_74]
- road_62（junctionId=451089175）：section_1: [lane_27]
- road_63：section_1: [lane_62, lane_52, lane_119]
- road_64：section_1: [lane_113, lane_123]
- road_65（junctionId=451089139）：section_1: [lane_140, lane_60]
- road_66（junctionId=451089130）：section_1: [lane_34]
- road_67（junctionId=451089139）：section_1: [lane_117]
- road_68（junctionId=451089139）：section_1: [lane_75]
- road_69（junctionId=451089139）：section_1: [lane_78]
- road_70（junctionId=451089139）：section_1: [lane_199]
- road_71（junctionId=451089139）：section_1: [lane_97]
- road_72：section_1: [lane_55, lane_42]
- road_73（junctionId=451089139）：section_1: [lane_126]
- road_74（junctionId=451089139）：section_1: [lane_115]
- road_75（junctionId=451089105）：section_1: [lane_9, lane_84]
- road_76（junctionId=451089139）：section_1: [lane_159]
- road_77（junctionId=451089103）：section_1: [lane_88]
- road_78（junctionId=451089103）：section_1: [lane_92, lane_81]
- road_79（junctionId=451089139）：section_1: [lane_50]
- road_80：section_1: [lane_15]
- road_81（junctionId=451089105）：section_1: [lane_90]
- road_82（junctionId=451089139）：section_1: [lane_111, lane_186, lane_79]
- road_83：section_1: [lane_29, lane_80]
- road_84：section_1: [lane_141, lane_107, lane_8]
- road_85（junctionId=451089130）：section_1: [lane_100]
- road_86：section_1: [lane_30]
- road_87：section_1: [lane_178]
- road_88（junctionId=451089139）：section_1: [lane_49, lane_121, lane_72]
- road_89（junctionId=451089130）：section_1: [lane_66]
- road_90：section_1: [lane_67, lane_64]
- road_91（junctionId=451089103）：section_1: [lane_110]
- road_92（junctionId=451089139）：section_1: [lane_160]
- road_93（junctionId=451089139）：section_1: [lane_58]
- road_94（junctionId=451089139）：section_1: [lane_122]
- road_95（junctionId=451089059）：section_1: [lane_17]
- road_96（junctionId=451089139）：section_1: [lane_73]
- road_97（junctionId=451089139）：section_1: [lane_53]
- road_98（junctionId=451089139）：section_1: [lane_105]
- road_99（junctionId=451089130）：section_1: [lane_83]
- road_100（junctionId=451089059）：section_1: [lane_137]
- road_101（junctionId=451089139）：section_1: [lane_85]
- road_102（junctionId=451089139）：section_1: [lane_109]
- road_103：section_1: [lane_11]
- road_104（junctionId=451089139）：section_1: [lane_71]
- road_105（junctionId=451089130）：section_1: [lane_48]
- road_106（junctionId=451089139）：section_1: [lane_31]
- road_107：section_1: [lane_101]
- road_108：section_1: [lane_28, lane_45]
- road_109（junctionId=451089059）：section_1: [lane_26]
- road_110：section_1: [lane_25, lane_23]
- road_111（junctionId=451089175）：section_1: [lane_10, lane_95]
- road_112：section_1: [lane_204]
- road_113（junctionId=451089130）：section_1: [lane_196, lane_91]
- road_114：section_1: [lane_76]
- road_115：section_1: [lane_89, lane_93]
- road_116：section_1: [lane_16]
- road_117：section_1: [lane_146, lane_12]
- road_118（junctionId=451089130）：section_1: [lane_39]
- road_119（junctionId=451089175）：section_1: [lane_43]
- road_120：section_1: [lane_22]
- road_121（junctionId=451089059）：section_1: [lane_99]
- road_122（junctionId=451089139）：section_1: [lane_13]
- road_123（junctionId=451089130）：section_1: [lane_56]
- road_124：section_1: [lane_7, lane_6]
- road_125：section_1: [lane_118, lane_94]
- road_126：section_1: [lane_112]
- road_127：section_1: [lane_127]
- road_128（junctionId=451089059）：section_1: [lane_142, lane_130, lane_114]
- road_129（junctionId=451089130）：section_1: [lane_131, lane_63]
- road_130（junctionId=451089059）：section_1: [lane_134]
- road_131（junctionId=451089059）：section_1: [lane_144]
- road_132（junctionId=451089139）：section_1: [lane_33]
- road_133（junctionId=451089130）：section_1: [lane_138]
- road_134（junctionId=451089105）：section_1: [lane_139]
- road_135：section_1: [lane_132, lane_191]
- road_136：section_1: [lane_65]
- road_137：section_1: [lane_192, lane_102, lane_14]
- road_138：section_1: [lane_108, lane_37, lane_143]
- road_139（junctionId=451089059）：section_1: [lane_135]
- road_140：section_1: [lane_145]
- road_141：section_1: [lane_148, lane_167, lane_149]
- road_142：section_1: [lane_68, lane_124, lane_194]
- road_143（junctionId=451089059）：section_1: [lane_187]
- road_144：section_1: [lane_152, lane_154]
- road_145：section_1: [lane_69, lane_155]
