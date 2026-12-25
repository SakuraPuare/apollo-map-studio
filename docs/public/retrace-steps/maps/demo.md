# 地图 `demo` 逐实体重绘步骤（完整版）

- 源文件：`assets/map_data/demo/base_map.txt`
- 投影：`+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`（UTM 10N）
- 实体：lane 1 / road 0 / polygon 0 / line 1
- 抽稀：lane 点 783 → 8（容差 0.25 m）
- 配方：`tests/e2e/fixtures/draw-recipes/maps/demo.json`

## 通用操作

1. 打开空白工作区（Drawing 模式，Entities: 0）。
2. 关闭吸附/网格（避免点位被吸附改写）。
3. 将视野对准 bounds：西南 (-122.02436001, 37.40882190)，东北 (-122.02379395, 37.40984434)；大地图按实体逐个放大（见每条步骤）。
4. Lane：`element-lane` → 选宽度/方向/数量 → `draw-tool-lane-drawBezier` → 依次单击锚点 → `Enter`。
5. Polygon：`element-<type>` → `draw-tool-<type>-drawPolygon` → 依次单击顶点 → `Enter`。
6. Line：`element-<type>` → `draw-tool-<type>-drawPolyline` → 依次单击端点 → `Enter`。
7. 导出：`File → Export base_map txt` → Custom PROJ 粘贴上方投影 → Use this projection。
8. 回读：`File → Import Apollo Map` 导入导出 txt，核对状态栏 lane/road 计数。

## 车道（1）

### lane_1

- 选项：Direction=One-way、Lanes=1、Lane width=3.50 m；type=CITY_DRIVING，direction=FORWARD，turn=NO_TURN，speedLimit=4.5
- 锚点（8 个，依次单击后 Enter）：
```text
(-122.02379395, 37.40882190)
(-122.02430061, 37.40892954)
(-122.02432520, 37.40894043)
(-122.02434377, 37.40895395)
(-122.02436001, 37.40898300)
(-122.02435986, 37.40900002)
(-122.02434509, 37.40904882)
(-122.02406208, 37.40984434)
```

## 线状实体（1）

### stopSign_1

- 工具：`element-stopSign` → `draw-tool-stopSign-drawPolyline`
- 端点（2 个，依次单击后 Enter）：
```text
(-122.02408508, 37.40983746)
(-122.02404707, 37.40982876)
```
