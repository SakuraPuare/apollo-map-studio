# 地图 `Curve_Road_V1.0` 逐实体重绘步骤（完整版）

- 源文件：`assets/map_data/Curve_Road_V1.0/base_map.bin`
- 投影：`+proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs`（Local ENU (tmerc 原点 0,0)）
- 实体：lane 81 / road 78 / polygon 0 / line 0
- 抽稀：lane 点 10043 → 537（容差 0.25 m）
- 配方：`tests/e2e/fixtures/draw-recipes/maps/Curve_Road_V1.0.json`

## 通用操作

1. 打开空白工作区（Drawing 模式，Entities: 0）。
2. 关闭吸附/网格（避免点位被吸附改写）。
3. 将视野对准 bounds：西南 (-0.00163911, -0.00070990)，东北 (0.00184967, 0.00086690)；大地图按实体逐个放大（见每条步骤）。
4. Lane：`element-lane` → 选宽度/方向/数量 → `draw-tool-lane-drawBezier` → 依次单击锚点 → `Enter`。
5. Polygon：`element-<type>` → `draw-tool-<type>-drawPolygon` → 依次单击顶点 → `Enter`。
6. Line：`element-<type>` → `draw-tool-<type>-drawPolyline` → 依次单击端点 → `Enter`。
7. 导出：`File → Export base_map txt` → Custom PROJ 粘贴上方投影 → Use this projection。
8. 回读：`File → Import Apollo Map` 导入导出 txt，核对状态栏 lane/road 计数。

## 车道（81）

### lane_1

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_1
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00011688, 0.00006668)
(0.00033264, 0.00006579)
```

### lane_2

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_2
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00033270, 0.00009779)
(-0.00011644, 0.00009867)
```

### lane_3

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_3
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00025772, -0.00051400)
(-0.00025874, -0.00006127)
```

### lane_4

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_4
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00028925, -0.00006141)
(-0.00028823, -0.00051407)
```

### lane_5

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_5
- 锚点（8 个，依次单击后 Enter）：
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

### lane_6

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_6
- 锚点（9 个，依次单击后 Enter）：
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

### lane_7

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_7
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00043786, -0.00007188)
(0.00044156, -0.00052541)
```

### lane_8

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_8
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00047303, -0.00052515)
(0.00046933, -0.00007202)
```

### lane_9

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_9
- 锚点（6 个，依次单击后 Enter）：
```text
(0.00033264, 0.00006579)
(0.00040297, 0.00006356)
(0.00041754, 0.00005921)
(0.00042613, 0.00005207)
(0.00043508, 0.00002175)
(0.00043786, -0.00007188)
```

### lane_10

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_10
- 锚点（7 个，依次单击后 Enter）：
```text
(0.00046933, -0.00007202)
(0.00046520, 0.00003666)
(0.00046024, 0.00006357)
(0.00045166, 0.00008106)
(0.00043986, 0.00009043)
(0.00042112, 0.00009563)
(0.00033270, 0.00009779)
```

### lane_11

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_11
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00045802, -0.00062868)
(-0.00091678, -0.00062909)
```

### lane_12

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_12
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00091675, -0.00066101)
(-0.00045800, -0.00066060)
```

### lane_13

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_13
- 锚点（8 个，依次单击后 Enter）：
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

### lane_14

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_14
- 锚点（8 个，依次单击后 Enter）：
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

### lane_15

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_15
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00106974, -0.00067667)
(0.00061163, -0.00067745)
```

### lane_16

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_16
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00061169, -0.00070990)
(0.00106979, -0.00070913)
```

### lane_17

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_17
- 锚点（7 个，依次单击后 Enter）：
```text
(0.00061163, -0.00067745)
(0.00051969, -0.00067569)
(0.00050103, -0.00067161)
(0.00048824, -0.00066324)
(0.00048018, -0.00064905)
(0.00047573, -0.00062747)
(0.00047303, -0.00052515)
```

### lane_18

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_18
- 锚点（7 个，依次单击后 Enter）：
```text
(0.00044156, -0.00052541)
(0.00044185, -0.00064982)
(0.00044597, -0.00067467)
(0.00045420, -0.00068997)
(0.00046998, -0.00070044)
(0.00049470, -0.00070596)
(0.00061169, -0.00070990)
```

### lane_19

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_19
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00138351, -0.00066153)
(-0.00133893, -0.00066153)
```

### lane_20

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_20
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00133893, -0.00063053)
(-0.00138351, -0.00063053)
```

### lane_21

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_21
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00160691, -0.00041145)
(-0.00160691, -0.00036519)
```

### lane_22

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_22
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00163911, -0.00036519)
(-0.00163911, -0.00041145)
```

### lane_23

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_23
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00111849, -0.00036436)
(-0.00111826, -0.00041040)
```

### lane_24

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_24
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00108683, -0.00041023)
(-0.00108706, -0.00036420)
```

### lane_25

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_25
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00138356, -0.00014353)
(-0.00133670, -0.00014322)
```

### lane_26

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_26
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00133690, -0.00011148)
(-0.00138376, -0.00011180)
```

### lane_27

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_27
- 锚点（9 个，依次单击后 Enter）：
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

### lane_28

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_28
- 锚点（9 个，依次单击后 Enter）：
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

### lane_29

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_29
- 锚点（9 个，依次单击后 Enter）：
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

### lane_30

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_30
- 锚点（9 个，依次单击后 Enter）：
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

### lane_31

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_31
- 锚点（9 个，依次单击后 Enter）：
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

### lane_32

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_32
- 锚点（9 个，依次单击后 Enter）：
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

### lane_33

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_33
- 锚点（9 个，依次单击后 Enter）：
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

### lane_34

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_34
- 锚点（9 个，依次单击后 Enter）：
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

### lane_35

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_35
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00091678, -0.00062909)
(-0.00133893, -0.00063053)
```

### lane_36

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_36
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00133893, -0.00066153)
(-0.00091675, -0.00066101)
```

### lane_37

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_37
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00138327, 0.00019334)
(-0.00133694, 0.00019282)
```

### lane_38

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_38
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00120910, 0.00006362)
(-0.00120857, 0.00001805)
```

### lane_39

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_39
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00117632, 0.00001843)
(-0.00117684, 0.00006400)
```

### lane_40

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_40
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00151094, 0.00001808)
(-0.00151052, 0.00006427)
```

### lane_41

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_41
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00154288, 0.00006457)
(-0.00154330, 0.00001840)
```

### lane_42

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_42
- 锚点（7 个，依次单击后 Enter）：
```text
(-0.00138376, -0.00011180)
(-0.00144183, -0.00010464)
(-0.00146495, -0.00009448)
(-0.00148156, -0.00008135)
(-0.00149434, -0.00006430)
(-0.00150419, -0.00004060)
(-0.00151094, 0.00001808)
```

### lane_43

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_43
- 锚点（9 个，依次单击后 Enter）：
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

### lane_44

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_44
- 锚点（7 个，依次单击后 Enter）：
```text
(-0.00120857, 0.00001805)
(-0.00121533, -0.00004047)
(-0.00122524, -0.00006381)
(-0.00123814, -0.00008065)
(-0.00125498, -0.00009368)
(-0.00127849, -0.00010386)
(-0.00133690, -0.00011148)
```

### lane_45

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_45
- 锚点（9 个，依次单击后 Enter）：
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

### lane_46

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_46
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00133633, 0.00022455)
(-0.00138291, 0.00022507)
```

### lane_47

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_47
- 锚点（9 个，依次单击后 Enter）：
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

### lane_48

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_48
- 锚点（7 个，依次单击后 Enter）：
```text
(-0.00133694, 0.00019282)
(-0.00127866, 0.00018495)
(-0.00125561, 0.00017473)
(-0.00123910, 0.00016167)
(-0.00122638, 0.00014474)
(-0.00121649, 0.00012116)
(-0.00120910, 0.00006362)
```

### lane_49

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_49
- 锚点（9 个，依次单击后 Enter）：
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

### lane_50

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_50
- 锚点（7 个，依次单击后 Enter）：
```text
(-0.00151052, 0.00006427)
(-0.00150264, 0.00012404)
(-0.00149239, 0.00014760)
(-0.00147936, 0.00016441)
(-0.00146255, 0.00017722)
(-0.00143929, 0.00018697)
(-0.00138327, 0.00019334)
```

### lane_51

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_51
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00181697, 0.00004955)
(0.00181787, 0.00000130)
```

### lane_52

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_52
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00184967, 0.00000311)
(0.00184881, 0.00005014)
```

### lane_53

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_53
- 锚点（17 个，依次单击后 Enter）：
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

### lane_54

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_54
- 锚点（17 个，依次单击后 Enter）：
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

### lane_55

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_55
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00051655, 0.00086619)
(-0.00009716, 0.00086690)
```

### lane_56

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_56
- 锚点（17 个，依次单击后 Enter）：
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

### lane_57

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_57
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00009720, 0.00083526)
(0.00051489, 0.00083460)
```

### lane_58

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_58
- 锚点（17 个，依次单击后 Enter）：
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

### lane_59

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_59
- 锚点（17 个，依次单击后 Enter）：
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

### lane_60

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_60
- 锚点（17 个，依次单击后 Enter）：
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

### lane_61

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_61
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00089467, 0.00043774)
(-0.00057986, 0.00043544)
```

### lane_62

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_62
- 锚点（9 个，依次单击后 Enter）：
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

### lane_63

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_63
- 锚点（9 个，依次单击后 Enter）：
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

### lane_64

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_64
- 锚点（2 个，依次单击后 Enter）：
```text
(-0.00057803, 0.00046950)
(-0.00089264, 0.00047238)
```

### lane_65

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_65
- 锚点（9 个，依次单击后 Enter）：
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

### lane_66

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_66
- 锚点（9 个，依次单击后 Enter）：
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

### lane_67

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_67
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00088489, 0.00046176)
(0.00129721, 0.00045884)
```

### lane_68

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_68
- 锚点（12 个，依次单击后 Enter）：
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

### lane_69

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_69
- 锚点（14 个，依次单击后 Enter）：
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

### lane_70

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_70
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00129744, 0.00049149)
(0.00088500, 0.00049440)
```

### lane_71

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_71
- 锚点（14 个，依次单击后 Enter）：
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

### lane_72

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_72
- 锚点（14 个，依次单击后 Enter）：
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

### lane_73

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_70
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00129767, 0.00052414)
(0.00088523, 0.00052704)
```

### lane_74

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_73
- 锚点（14 个，依次单击后 Enter）：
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

### lane_75

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_74
- 锚点（15 个，依次单击后 Enter）：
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

### lane_76

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_70
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00129789, 0.00055680)
(0.00088545, 0.00055968)
```

### lane_77

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_75
- 锚点（15 个，依次单击后 Enter）：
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

### lane_78

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_76
- 锚点（14 个，依次单击后 Enter）：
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

### lane_79

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_2
- 锚点（2 个，依次单击后 Enter）：
```text
(0.00033277, 0.00012978)
(-0.00011637, 0.00013066)
```

### lane_80

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_77
- 锚点（9 个，依次单击后 Enter）：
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

### lane_81

- 选项：Direction=One-way、Lanes=1、Lane width=3.75 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=2.7778
- 所属 road：road_78
- 锚点（8 个，依次单击后 Enter）：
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

## Road 分组（78）

在 LayerTree 中按顺序点击 `+ Road` 创建 `road_1…`，多 section 用 Inspector 的 Add section，然后把对应 lane 行拖进 section：

- road_1：section_1: [lane_1]
- road_2：section_1: [lane_79, lane_2]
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
- road_70：section_1: [lane_73, lane_76, lane_70]
- road_71：section_1: [lane_71]
- road_72：section_1: [lane_72]
- road_73：section_1: [lane_74]
- road_74：section_1: [lane_75]
- road_75：section_1: [lane_77]
- road_76：section_1: [lane_78]
- road_77：section_1: [lane_80]
- road_78：section_1: [lane_81]
