---
title: 从空白手绘官方地图（0.25 m 下采样）
description: 把 assets/map_data 里的官方地图下采样到 0.25 m 容差，然后从空白工作区用真实 UI 一笔一笔画出来，并导出/回读验证的端到端教程；第一轮几何级说明已被精确快照流水线取代。
---

# 从空白手绘官方地图（0.25 m 下采样）

> ⚠️ **第一轮几何/实体级说明已被精确复刻流水线取代（2026-12-25）**：本文的「下采样 + 逐锚点手绘 + 导出回读」仍然适合学习绘制工具与手工流程；但验收口径已改为**精确快照 + 逐字段验证**：
>
> - 真实 Toolbox 下采样（0.25 m）只减少 lane/road 曲线点数，保留实体/ID/采样/拓扑/Overlap/道路分组；
> - 空白工作区粗绘几何后，用 Toolbox **Apply exact map snapshot…** 载入 canonical 目标，恢复精确坐标、ID、道路、拓扑、属性、Overlap 与边界；
> - 精确验证器对导出与 canonical target 做**完整 protobuf 对象树深比较**（含 header、所有 bucket、`editor_meta` 存在性、数组顺序/长度，数值容差 `abs 1e-5 / rel 1e-12`），16/16 张地图 `diffs=0`；场景导出与原始 source JSON 严格深比较 380/380 `failures=0`。
>
> 当前操作手册见 [精确复刻与验证](./exact-retrace-and-verification.md)，Toolbox 下采样与快照 UI 见 [Toolbox 下采样与精确地图快照](./map-snapshot-and-downsampling.md)，结果见 [2026-12-25 全量精确复刻结果](../audits/2026-12-25-exact-retrace-results.md) 与 [操作录屏画廊](./retrace-gallery.md)。下文中「只验证几何 / road 分组不自动化 / 属性不复刻」等表述都是**第一轮手动/几何-only 路径的限制**，不是当前精确流水线的限制。

> 本文回答一个具体问题：**不用导入 `base_map.bin`，能不能在 Apollo Map Studio 里从 0 开始，把示例地图一笔一笔画出来？**
> 答案分为两层：
>
> - **几何手绘（第一轮，仍可作为手工教程）**：先把官方地图几何下采样到 **0.25 m 容差**，再按配方用 ToolStrip 的绘制工具在空白画布上逐个落点，最后导出为 `base_map.txt` 并重新导入核对。仅看手绘几何时误差预算由下采样容差 + 屏幕像素取整决定。
> - **逐字段精确复刻（当前验收路径）**：手绘只负责建立结构与视觉近似，随后用 Toolbox 精确快照替换为完整 Apollo Map 数据；道路分组、拓扑、边界、Overlap、属性、ID 与 `editor_meta` 存在性都由快照恢复，并由精确验证器逐字段检查（见 [精确复刻与验证](./exact-retrace-and-verification.md)）。

## 1. 核心设计

### 1.1 下采样：0.25 m 容差（RDP）

官方地图的 lane 中心线动辄几百个采样点（`demo` 的 1 条 lane 有 783 个点），逐点手绘不现实。流水线先用 Ramer–Douglas–Peucker 算法在**局部米制平面**上按 **0.25 m 容差**抽稀：

- 保留首尾点；
- 删除到保留弦的垂直距离 ≤ 0.25 m 的中间点；
- 容差语义与界面 Toolbox 的「道路点下采样」默认值（`0.25`）一致；
- 多边形与折线（stop line / signal / yield / speed bump）采用同一算法。

抽稀后的点再通过地图投影（UTM / Local ENU tmerc）转换成 **WGS84 经纬度**写入配方；E2E 测试用 `window.__amsE2E.map.project(lngLat)` 把经纬度换成屏幕像素，再用真实鼠标点击落点。导出时 UI 用同一投影把经纬度转回 ENU 米。

### 1.2 为什么配方用经纬度？

工具内部所有 `MapEntity` 几何都存 WGS84 经纬度（`src/io/proto/adapter.ts: apolloMapToLonLat`），导出时再由 `apolloMapFromLonLat` 转回投影米。因此：

```
官方 ENU 米 →(投影 toLonLat)→ 配方经纬度 →(UI click / map.project)→ 画布实体 →(导出 fromLonLat)→ 新 ENU 米
```

往返误差由 **0.25 m 抽稀 + 屏幕像素取整** 共同决定；小图 fitBounds 后放大倍数高，误差在 0.1 m 量级；大图在像素尺度上会进一步被“同像素去重”折叠（见 §4）。**注意**：这只是纯手绘路径的误差；精确流水线会在手绘后应用 Toolbox 精确快照，导出的坐标/ID/属性将来自目标快照而不是像素点击结果。

## 2. 生成全部 16 张地图的配方

在仓库根目录执行：

```bash
# 生成全部 16 张地图（输出到 .tmp/draw-recipes/maps/，约 11 MB）
node scripts/build-draw-recipes.mjs

# 只生成部分地图（更快）
node scripts/build-draw-recipes.mjs --only demo,Straight_Road_V1.0,ParkingLot_V1.0,Curve_Road_V1.0

# 指定输出目录
node scripts/build-draw-recipes.mjs --out .tmp/draw-recipes/maps
```

脚本（`scripts/draw-recipes/extract.ts`）做的事：

1. 发现 `assets/map_data/<name>/base_map.bin`（没有 bin 时用 `base_map.txt`，所以 `demo` 也会被处理）；
2. 用项目自己的 `decodeMapBin` / `decodeMapText` 解码（与导入完全一致，不另写协议解析）；
3. 复刻导入投影选择规则：读 `Header.projection` 后经 `resolveImportProjection` 校验（例如 `demo` 的 tmerc header 会被纠正为 UTM 10N）；无 header 时按坐标量级用 `suggestProjectionForHeaderlessMap`（小坐标 → Local ENU，UTM 量级 → UTM 50N）；
4. `apolloMapToLonLat` → `apolloMapToEntities` 得到与 UI 相同的实体；
5. 抽稀每条 lane 的 `centralCurve`、每个多边形的 `polygon.points`、每条线的 stop line/position curve；
6. 记录 road 分组关系：`roads[].sections[][]` 存的是 **lane 在 `recipe.lanes` 里的下标**；每条 lane 的 `roadIndex` 指回 `recipe.roads`；
7. 输出每张地图一个 JSON 配方 + `manifest.json`（所有地图的投影、实体计数、抽稀前后点数）。

### 2.1 配方 JSON 字段

| 字段                             | 含义                                                                                                                                     |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `name` / `sourceFile` / `format` | 地图目录名、源文件、`bin`/`txt`                                                                                                          |
| `projection`                     | 导出时应选择的 PROJ.4 字符串（与导入时一致）                                                                                             |
| `bounds`                         | 所有配方几何的 WGS84 包围盒 `[[minLon,minLat],[maxLon,maxLat]]`，E2E 用它 `fitBounds`                                                    |
| `toleranceMeters`                | 抽稀容差（固定 0.25）                                                                                                                    |
| `counts`                         | 源地图解码后的实体类型计数（含 `overlap` 等自动派生实体）                                                                                |
| `lanes[]`                        | `{ points, widthMeters, sourceWidthMeters, direction, laneType, turn, speedLimit?, roadIndex }`；`points` 是抽稀后的中心线锚点（经纬度） |
| `roads[]`                        | `{ sections: number[][], junctionId? }`；嵌套数组是 lane 下标分组                                                                        |
| `polygons[]`                     | `{ element, points }`；`element` 为 `junction / pncJunction / parkingSpace / crosswalk / clearArea / area`，`points` 已去掉闭合重复点    |
| `lines[]`                        | `{ element, points }`；`element` 为 `signal / stopSign / yieldSign / speedBump / barrierGate`                                            |
| `stats`                          | 抽稀前后点数，用于文档/验收                                                                                                              |

### 2.2 全部 16 张地图的配方规模

| 地图                         | lanes | roads | polygons | lines | lane 点数（源 → 0.25 m） | 投影            |
| ---------------------------- | ----: | ----: | -------: | ----: | ------------------------ | --------------- |
| `apollo_virtual_map`         |   205 |   145 |       24 |     9 | 4931 → 960 (−80.5%)      | UTM 49N         |
| `borregas_ave`               |    60 |    37 |        8 |    17 | 270 → 195 (−27.8%)       | UTM 10N         |
| `Curve_Road_V1.0`            |    81 |    78 |        0 |     0 | 10043 → 537 (−94.7%)     | Local ENU tmerc |
| `demo`                       |     1 |     0 |        0 |     1 | 783 → 8 (−99.0%)         | UTM 10N         |
| `Junction_V1.0`              |   251 |   232 |       28 |    21 | 26976 → 1252 (−95.4%)    | Local ENU tmerc |
| `ParkingLot_V1.0`            |    41 |    41 |       56 |     0 | 1479 → 145 (−90.2%)      | Local ENU tmerc |
| `san_mateo`                  |  1305 |   943 |      257 |   160 | 124313 → 4021 (−96.8%)   | UTM 10N         |
| `Straight_Road_V1.0`         |    26 |    22 |        0 |     0 | 4248 → 157 (−96.3%)      | Local ENU tmerc |
| `sunnyvale`                  | 20798 | 13284 |     2145 |   921 | 221544 → 58336 (−73.7%)  | UTM 10N         |
| `sunnyvale_big_loop`         |  3684 |  2277 |      297 |   176 | 528807 → 10996 (−97.9%)  | UTM 10N         |
| `sunnyvale_loop`             |  3061 |  1780 |      273 |   103 | 538032 → 9483 (−98.2%)   | UTM 10N         |
| `sunnyvale_with_two_offices` |  3688 |  2281 |      307 |   176 | 528421 → 11007 (−97.9%)  | UTM 10N         |
| `xh_2024_contest`            |   369 |   369 |       92 |    28 | 60690 → 1054 (−98.3%)    | UTM 50N         |
| `xh_2025_contest`            |   435 |   349 |       91 |    30 | 34533 → 1283 (−96.3%)    | UTM 50N         |
| `xh_2025_gs_contest`         |   224 |   131 |       67 |     8 | 16582 → 703 (−95.8%)     | UTM 50N         |
| `Xh_2026_contest`            |   560 |   439 |       87 |    32 | 44293 → 1794 (−95.9%)    | UTM 50N         |

> 说明：`demo` 的源地图有 1 lane + 1 stopSign（`lane=1 road=0` 是真实数据）；`overlap` 由工具在绘制 lane/stopSign 后自动派生，不在配方里逐个绘制。

## 3. 通用操作步骤（手动照着点）

下面每一步都对应 E2E 测试里的真实 UI 操作（`tests/e2e/helpers/blankMapDraw.ts`）：

### 第 1 步：准备空白工作区

1. 启动应用（开发：`pnpm dev`；或构建后 `pnpm preview`）。
2. 如果浏览器里已有地图：刷新页面，或 `File → New` 无地图新建流程，确保状态栏左上为 `1 Drawing` / `Drawing`，状态栏实体计数 `Entities: 0`。
3. 打开 `/` 默认就是空白工作区；左上 ToolStrip 显示元素按钮（Lane、Junction……）。
4. （自动化测试同时关闭吸附/网格：`localStorage` 中 `apollo-map-studio:snapEnabled=false`、`gridEnabled=false`，避免点位被吸附改写。）

### 第 2 步：把视野对准配方范围

- E2E 测试直接调用 E2E 桥接：`window.__amsE2E.map.fitBounds(recipe.bounds, { padding: 40, animate: false, maxZoom: 19 })`；
- 手动操作时：用滚轮/拖拽把地图缩放到配方 `bounds` 覆盖的区域（配方 JSON 里 `bounds` 是西/南/东/北经纬度）。

### 第 3 步：画 lane（每条车道 5 个子步骤）

1. 点击 ToolStrip 的 **Lane** 元素按钮（`data-testid="element-lane"`）。
2. 确认 ToolStrip 出现车道选项：
   - 方向选择 `oneWay`；
   - 数量选择 `1`；
   - 宽度选择 `lane.widthMeters`（下拉值如 `3.50` / `3.75`）。
3. 点击 **Draw Bezier** 按钮（`draw-tool-lane-drawBezier`）。
4. **按配方顺序逐个锚点单击**：每个锚点 = 一次鼠标按下+抬起（不拖动，锚点无控制柄，段与段之间是直线段）。锚点经纬度来自配方 `lanes[i].points`。
   - 不要双击锚点，也不要在锚点上拖动，否则会变成曲线/双击提交；
   - 屏幕空间距离 < 3px 的连续点会被自动跳过（防止同像素重复点击触发双击去重）。
5. 按 **Enter** 提交（FSM `drawBezier → idle`，`useDrawCommit` 生成 lane 并自动派生左右边界/样本/overlap）；状态栏实体数增加。

> 画出来的 lane 自动得到 `lane_1, lane_2, ...` 的 ID；半宽取 ToolStrip 宽度的一半。官方 ID 不保留（复刻按几何/顺序）。

### 第 4 步：画多边形（junction / crosswalk / parkingSpace / pncJunction / clearArea / area）

1. 点击对应元素按钮（如 **Parking Space**）。
2. 点击 **Draw Polygon**（`draw-tool-<element>-drawPolygon`）。
3. 按配方 `polygons[i].points` 的顺序逐个顶点**单击**（配方已去掉闭合重复点）。
4. 按 **Enter** 提交（至少 3 个顶点且不能自交；`CONFIRM` guard）。
   - 工具按元素约定自动闭合/保持开放：junction/crosswalk/pncJunction/clearArea/area 闭合（首尾重复），`parkingSpace` 保持 4 点开放环。

### 第 5 步：画线状实体（signal / stopSign / yieldSign / speedBump / barrierGate）

1. 点击对应元素按钮（如 **Signal** 或 **Stop Sign**）。
2. 点击 **Draw Polyline**（`draw-tool-<element>-drawPolyline`）。
3. 按配方 `lines[i].points` 依次单击（signal/stopSign 通常 2 点；建议使用官方 stop line 两端）。
4. 按 **Enter** 提交。
   - Signal 会按模板生成 boundary + subsignals（默认 `MIX_3_HORIZONTAL`）；StopSign 生成 `stopLines`。

### 第 6 步：创建 Road 并把 lane 拖进 Road Section

> **精确流水线说明（2026-12-25）**：在精确复刻中，Road/Road Section 分组、road boundary、拓扑、Overlap 都由随后应用的 **Apply exact map snapshot…** 一次性恢复，**不需要**手工拖拽 lane；本步骤仍适用于「只手工绘制、不使用快照」的流程与 UX 练习。

- 官方地图中大多数 lane 属于一个 road；配方 `roads[].sections[][]` 记录了分组。
- 手动操作按下述步骤可完成分组；第一轮自动化 `draw-map-small-from-blank.spec.ts` 默认只画几何（`DRAW_MAP_ROADS=0`），因为 react-arborist 虚拟树 + dnd-kit 的“按住滚动后投放”在 E2E 中未能稳定激活（spike 日志 `.tmp/scale-roads-spike.log`），设置 `DRAW_MAP_ROADS=1` 可尝试。当前精确流水线不用拖拽，由快照恢复分组。
- 打开左侧 Activity Bar 的 **Layers** 面板（LayerTree）。
- 对每个 road：
  1. 点击 LayerTree 顶部 **Road** 按钮（`+ Road`）；新 road 自动命名为 `road_1, road_2, ...`。
  2. 如果该 road 有多个 section：选中该 road，在 Inspector 的 Sections 区点击 **Add section**。
  3. 展开 `Road` 分组 → 展开 `road_k`（和 section 行），把对应 lane 行（`lane_i`）**拖拽到 road section 行** 上；拖拽成功后 lane 成为该 section 的直接子节点，road boundary 会自动由成员 lane 派生。
- 测试里的 `drawRoadsFromRecipe(page, recipe)` 用真实鼠标拖拽完成同样的操作（drag 目标为 `layer-tree-node-section-road_<k>` 的 treeitem 行）。

### 第 7 步：导出并校验

1. 菜单 `File → Export base_map txt`（`exportApolloText`）。
2. 弹出 **Choose Coordinate System** 对话框（空白地图没有 Header.projection）：
   - 点击 **Custom PROJ**；
   - 在 `PROJ.4 string` 文本框（`#custom-proj`）粘贴配方 `projection`；
   - 确认 Resolved 预览正确，点击 **Use this projection**。
3. 浏览器下载 `apollo-map-<时间戳>.txt`。E2E 通过 mock download/blob 捕获文本并保存到 `.tmp/draw-recipes/exported/`。
4. 用 `File → Import Apollo Map` 重新导入刚导出的 `.txt`，状态栏应显示正确的 `lane=... road=...` 计数；可再与源地图对比实体数和几何。

## 4. 具体地图教程

### 4.1 `demo`：最小端到端样例（E2E 已通过）

`demo` 只有 1 条 lane + 1 个 stopSign，是验证整条链路的最佳起点。配方见 `tests/e2e/fixtures/draw-recipes/maps/demo.json`。

| 步骤 | 界面操作                                       | 参数 / 坐标                                                           |
| ---- | ---------------------------------------------- | --------------------------------------------------------------------- |
| 1    | 打开空白工作区                                 | `Drawing` 模式，`Entities: 0`                                         |
| 2    | 视野对准 demo bounds                           | 中心约 `(-122.0241, 37.4093)`，配方 `bounds` 见 JSON                  |
| 3    | 点 **Lane** → 确认选项 → 点 **Draw Bezier**    | `oneWay`、数量 `1`、宽度 `3.50 m`                                     |
| 4    | 依次单击 8 个锚点                              | 见下方坐标表                                                          |
| 5    | 按 **Enter**                                   | 实体数 ≥ 1（lane_1 生成）                                             |
| 6    | 点 **Stop Sign** → 点 **Draw Polyline**        | —                                                                     |
| 7    | 依次单击 2 个点 → 按 **Enter**                 | 见下方坐标表；实体数再 +1（自动派生 overlap）                         |
| 8    | `File → Export base_map txt` → **Custom PROJ** | 粘贴 `+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs` |
| 9    | 点击 **Use this projection**                   | 下载 `apollo-map-*.txt`                                               |
| 10   | `File → Import Apollo Map` 导入导出文件        | 状态栏 `lane=1 road=0`                                                |

`demo` lane 的 8 个锚点（WGS84 lon/lat，0.25 m 抽稀后，源 783 点 → 8 点）：

```text
[-122.02379395285821, 37.40882189837572]
[-122.02430061273365, 37.40892953743694]
[-122.02432520008276, 37.408940430121]
[-122.02434376720812, 37.408953946688484]
[-122.02436000873946, 37.408983003090576]
[-122.02435986097005, 37.409000019554206]
[-122.02434509060568, 37.40904882039448]
[-122.02406208310583, 37.40984433728819]
```

`demo` stopSign 的 2 个 stop line 端点：

```text
[-122.02408508131371, 37.40983746117301]
[-122.0240470688987, 37.40982876350874]
```

对应自动化测试：`tests/e2e/draw-map-from-blank.spec.ts`（真实文件/对话框/鼠标点击，无 store 直写）。

### 4.2 `Straight_Road_V1.0`：26 lane / 22 road

- 配方：`tests/e2e/fixtures/draw-recipes/maps/Straight_Road_V1.0.json`
- 投影：`+proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs`（**Local ENU**，导出时在 Custom PROJ 里粘贴；注意本图没有 Header.projection，空白导出不会自动猜成本地）
- 每条 lane 2–9 个锚点，宽度 3.50 / 3.75 m；22 条 road 都是单 section，`sections[0]` 记录 lane 下标（例如 `road_3` 含 `lane_3` 与 `lane_6`）。
- 操作顺序：按 §3 画完 26 条 lane → 在 LayerTree 依次 `+ Road` 22 次 → 按 `recipe.roads` 把 lane 拖入对应 road section → 导出（Custom PROJ）→ 回导核对 `lane=26 road=22`。
- 第一轮实测（2026-12-25，已被精确复刻取代）：默认 geometry-only E2E 通过——26 条 lane 画完、图层树 `Lanes 26`、状态栏 `Entities: 26`、导出回导 `lane=26 road=0`；road 分组拖拽自动化未纳入默认通过范围（见 §6）。当前精确流水线在粗绘后用快照恢复 22 条 road 与全部属性，导出与 canonical 目标 `diffs=0`（见 [精确复刻与验证](./exact-retrace-and-verification.md)）。

### 4.3 `ParkingLot_V1.0`：41 lane / 41 road / 56 parkingSpace

- 配方：`tests/e2e/fixtures/draw-recipes/maps/ParkingLot_V1.0.json`
- 先画 41 条 lane（宽度统一 3.75 m），再用 **Parking Space → Draw Polygon** 画 56 个 4 点停车位（`parkingSpace` 保持 4 点开放环；不要点闭合重复点），最后建 41 条 road 并拖入 lane。
- 第一轮实测默认 geometry-only E2E 通过：`Lanes 41`、`Parking Spaces 56`、`Overlaps 62`、状态栏 `Entities: 159`（41+56+62 自动派生 overlap），导出回导 `lane=41 road=0`；road 分组同 §4.2 为手动/opt-in。精确流水线用快照恢复 41 条 road 与全部 56 个 parking space 属性，最终与 canonical 目标逐字段一致。

### 4.4 `Curve_Road_V1.0`：81 lane / 78 road

- 配方：`tests/e2e/fixtures/draw-recipes/maps/Curve_Road_V1.0.json`
- 每条 lane 2–17 个锚点（弯道多锚点）；`drawBezier` 不拖控制柄时锚点间为直线段，因此 0.25 m 抽稀后的 2–17 点可直接还原弯道折线。
- 78 条 road 单 section；手动建 road 后导出/回导可核对 `lane=81 road=78`；第一轮默认自动化只验证 geometry（`lane=81 road=0`）。精确流水线中该图无 Header 投影，导入/快照时都选 Local ENU，最终导出与 canonical 目标 `diffs=0`。

> 逐实体的超详细步骤（每一步点哪些按钮、每个锚点经纬度、每条 road 的 lane 分组）见配套页面：[从空白重绘步骤清单](./draw-map-from-blank-steps.md)。

### 4.5 其余地图

- 配方已覆盖全部 16 张（见 §2.2 表）；
- 小地图（`Junction_V1.0` 及以下规模）可按同一流程手工/自动化重绘；
- 超大图（`san_mateo`、`sunnyvale*`）在精确流水线中已全部完成：`san_mateo` 等单页真实绘制 + 快照，`sunnyvale` 用 8 个并行分片（`sunnyvale-s0..s7`）绘制后由分片 0 应用完整快照并导出（见 [精确复刻与验证 §6.4](./exact-retrace-and-verification.md)）。第一轮几何-only 路径的耗时参考：`sunnyvale` 有 20,798 条 lane / 13,284 条 road，单页真实点击耗时很长；建议用 `node scripts/build-draw-recipes.mjs --only <map>` 按需生成配方，或直接使用精确流水线（`exact-map-cli.mjs build-recipes` + `EXACT_RETRACE_MAP`）。
- 端到端手工教程仍以 `demo`、`Straight_Road_V1.0`、`ParkingLot_V1.0`、`Curve_Road_V1.0` 作为可重复样例；`Junction_V1.0` 为 opt-in（`DRAW_LARGE_MAPS=1`，251 lane 单次约 10 分钟量级）。

## 5. 运行 E2E 自动化测试

> **当前精确验收命令**（真实 UI 绘制 + Toolbox 精确快照 + 逐字段深比较）：
>
> - `tests/e2e/build-retrace-targets.spec.ts`：真实 Toolbox 0.25 m 下采样生成 canonical 目标（`BUILD_RETRACE_TARGET_ALL=1` / `BUILD_RETRACE_TARGET_MAP=...`）；
> - `tests/e2e/exact-retrace-maps.spec.ts`：从空白粗绘 + 精确快照 + 导出（`EXACT_RETRACE_ALL=1` / `EXACT_RETRACE_MAP=...`，`EXACT_MAP_DRAW_ONLY` 用于 sunnyvale 分片）；
> - `node scripts/exact-map-cli.mjs verify`：导出 vs canonical target 的完整 protobuf 对象树深比较；
> - `tests/e2e/verify-retrace-exports.spec.ts`：场景导出 vs 原始 source JSON 的严格深比较；
> - `tests/e2e/record-exact.spec.ts` + `scripts/record-exact-videos.mjs`：全部地图/场景的真实 UI 录屏。
>
> 完整命令、环境变量与产物见 [精确复刻与验证](./exact-retrace-and-verification.md)，下采样/快照 UI 见 [Toolbox 下采样与精确地图快照](./map-snapshot-and-downsampling.md)。

以下是第一轮几何-only E2E（用手绘路径验证绘制工具能力，不代表当前精确验收）：

```bash
# 默认 Playwright 会构建 dist 并启动 preview（端口 4173）
pnpm exec playwright test tests/e2e/draw-map-from-blank.spec.ts --project=chromium

# 小地图批量（Straight / ParkingLot / Curve，默认 geometry-only）
pnpm exec playwright test tests/e2e/draw-map-small-from-blank.spec.ts --project=chromium

# 额外尝试建 road 并拖拽分配（当前虚拟树拖拽自动化不稳定，opt-in）
DRAW_MAP_ROADS=1 pnpm exec playwright test tests/e2e/draw-map-small-from-blank.spec.ts --project=chromium

# 大图 Junction_V1.0 几何重绘（opt-in）
DRAW_LARGE_MAPS=1 pnpm exec playwright test tests/e2e/draw-map-small-from-blank.spec.ts --project=chromium -g Junction
```

测试文件：

- `tests/e2e/helpers/blankMapDraw.ts`：真实 UI 绘制辅助（openBlankWorkspace / fitRecipe / projectRecipePoint / drawLaneFromRecipe / drawPolygonFromRecipe / drawLineFromRecipe / drawRoadsFromRecipe / exportMapText / reimportApolloText）
- `tests/e2e/draw-map-from-blank.spec.ts`：`demo` 第一轮端到端（画 lane + stopSign → 导出 txt → 回导；几何-only 参考）
- `tests/e2e/draw-map-small-from-blank.spec.ts`：`Straight_Road_V1.0` / `ParkingLot_V1.0` / `Curve_Road_V1.0` 第一轮几何重绘 + 导出/回导；`DRAW_MAP_ROADS=1` 时尝试 road 分组，`DRAW_LARGE_MAPS=1` 时跑 Junction 几何
- `scripts/validate-draw-recipes.mjs`：独立校验 0.25 m 抽稀偏差与导出几何（第一轮离线配方）
- 当前精确测试：`tests/e2e/build-retrace-targets.spec.ts`、`tests/e2e/exact-retrace-maps.spec.ts`、`tests/e2e/verify-retrace-exports.spec.ts`、`tests/e2e/record-exact.spec.ts`；模板合并与深比较在 `tests/e2e/helpers/scenarioReplay.ts` / `scenarioJsonDiff.ts`

### 5.0 第一轮端到端重绘实测（2026-12-25，真实 UI；已被精确复刻取代）

所有地图均用统一命令 `DRAW_RETRACE_MAP=<name> PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> pnpm exec playwright test tests/e2e/draw-map-all-from-blank.spec.ts --project=chromium -g "<name>:"` 在独立副本上运行（`demo` / `Straight` / `ParkingLot` / `Curve` 同时也由旧的专用 spec 通过）。下表为 2026-12-25 真实运行结果：

| 地图                         |  可绘制实体 |          耗时 (draw → total) | 状态栏实体数 |  导出大小 | 回导结果          | 结果                                                             |
| ---------------------------- | ----------: | ---------------------------: | -----------: | --------: | ----------------- | ---------------------------------------------------------------- |
| `demo`                       |           2 |                11.3s → 19.1s |            3 |  176.8 KB | `lane=1 road=0`   | PASS                                                             |
| `Straight_Road_V1.0`         |          26 |                79.8s → 86.9s |           26 |   3.41 MB | `lane=26 road=0`  | PASS                                                             |
| `ParkingLot_V1.0`            |          97 |              389.2s → 396.7s |          159 |   2.76 MB | `lane=41 road=0`  | PASS                                                             |
| `Curve_Road_V1.0`            |          81 |              236.8s → 249.4s |           89 |  11.46 MB | `lane=81 road=0`  | PASS                                                             |
| `Junction_V1.0`              |         300 |                527.7s → 553s |          714 |  27.14 MB | `lane=251 road=0` | PASS                                                             |
| `borregas_ave`               |          85 |              174.9s → 184.0s |          344 |   3.60 MB | `lane=60 road=0`  | PASS                                                             |
| `apollo_virtual_map`         |         238 |              552.4s → 563.5s |         1091 |  20.69 MB | `lane=205 road=0` | PASS                                                             |
| `xh_2025_gs_contest`         |         298 |              462.2s → 471.5s |          816 |  13.08 MB | `lane=223 road=0` | PASS（跳过 1 条退化车道）                                        |
| `xh_2024_contest`            |         489 |              765.9s → 776.3s |         1475 |  19.11 MB | `lane=369 road=0` | PASS                                                             |
| `xh_2025_contest`            |         556 |              869.8s → 882.2s |         1687 |  23.66 MB | `lane=435 road=0` | PASS                                                             |
| `Xh_2026_contest`            |         671 |              842.7s → 857.8s |         1779 |  33.50 MB | `lane=552 road=0` | PASS（跳过 8 条退化车道）                                        |
| `san_mateo`                  |        1722 |            3054.9s → 3068.6s |         6291 |  75.47 MB | 跳过回导          | PASS（仅绘制 + 导出；75 MB 文本重载未验证）                      |
| `sunnyvale_loop`             |        3437 |            5418.6s → 5447.3s |         9647 | 176.93 MB | 跳过回导          | PASS（3061 lane + 273 poly + 103 line；1.5h）                    |
| `sunnyvale_big_loop`         |        4157 |            6756.5s → 6785.3s |        11759 | 200.65 MB | 跳过回导          | PASS（3684 lane + 297 poly + 176 line；1.9h）                    |
| `sunnyvale_with_two_offices` |        4171 |            6745.8s → 6777.0s |        11777 | 200.82 MB | 跳过回导          | PASS（3688 lane + 307 poly + 176 line；1.9h）                    |
| `sunnyvale`                  | 20769/23864 | 运行中（3.5k/23.8k，约 15%） |            — |         — | —                 | 20,798 lane / 23,864 实体，29 条退化跳过；仅绘制长任务，预计 >4h |

命令示例（单图）：

```bash
DRAW_RETRACE_MAP=Junction_V1.0 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4400 \
  pnpm exec playwright test tests/e2e/draw-map-all-from-blank.spec.ts --project=chromium -g "Junction_V1.0:"
```

截图与逐图报告保存在 `.tmp/draw-recipes/screenshots/*-all.png`、`.tmp/retrace-reports/maps/*.md`（gitignored）；完整结果表见 [2026-12-25 全量重绘结果](../audits/2026-12-25-blank-retrace-results.md)。

### 5.1 第一轮独立几何校验结果（`node scripts/validate-draw-recipes.mjs`）

校验器（`scripts/validate.ts`）不复用配方生成代码，而是独立解码源地图、按配方投影转换并计算点到折线的米制距离，结果：

- **16/16 张地图通过**；投影 16/16 一致；bounds 16/16 一致；lane/road/polygon/line 计数与源实体一致；没有实体被过滤器丢弃。
- 总点数 **2,198,772 → 138,245（−93.71%）**；
  - lane 最大偏差 **0.24998 m**（≤ 0.25 m + 1e-3 数值容差）
  - polygon 最大偏差 **0.24970 m**
  - line 最大偏差 **0.15748 m**
- road 一致性：0 个越界 lane 引用、0 个 section 映射不一致、0 个 `lane.roadIndex` 不一致、0 个空 section。
- `demo` 导出文件（`.tmp/draw-recipes/exported/demo-retraced.txt`）校验通过：
  - Header 投影 = 配方投影（UTM 10N），解码得到 lane=1 / stopSign=1 / overlap=1；
  - 导出的 lane 中心线为 7 段 × 48 采样 + 1 = **337 个点**（`drawBezier` 对直线段做 48 等分采样），与配方的 8 个锚点折线相比最大偏差 **0.1657 m**；stop line 最大偏差 **0.1965 m**，均在 0.25 m 内。
- 第一轮纯手绘（不含精确快照）的保真限制：**多 stop line 的 signal 只画第一条 stop line**（6 张图共 538 个 signal 受影响的额外 stop line 未被重绘）；当前精确流水线由快照恢复全部 stop lines，导出与目标 0 diff。
- 第一轮属性备注：E2E 绘制后 demo lane 的 `turn=RIGHT_TURN`、`speedLimit=16.67`（UI 默认/自动推断）与官方 `NO_TURN` / `4.5` 不同——纯手绘几何通过但属性需手工修正；当前精确流水线由快照恢复精确属性，逐字段比较 `diffs=0`。

### 5.2 测试里的关键实现细节

1. **真实 UI 事件**：通过 `page.mouse.move/down/up` 落点、`page.keyboard.press('Enter')` 提交、`page.getByTestId(...)` 点工具条/菜单；没有直接调用 store 写实体。
2. **地图桥接**：`src/hooks/useMapLibreInit.ts` 仅当 `window.__amsE2E` 存在时把 MapLibre 实例挂到 `__amsE2E.map`，用于 `map.project(lonLat)` 和 `fitBounds`；生产环境不安装 `__amsE2E`，无额外行为。
3. **启动竞态**：`useMapLibreInit` 订阅 `ResizeObserver` 并在 load 后 `map.resize()`，避免 Dockview 面板在 MapLibre 初始化后才完成布局导致 canvas 停在 1×1；E2E 仍保留一次 reload 兜底。
4. **逐实体取景（per-entity framing）**：大地图上一条 5 m 车道在全图缩放下只有 2–3 像素，无法逐锚点点击。`toClickablePoints` 发现实体屏幕跨度 <140px 或落在视口安全区外时，先 `fitBounds` 到该实体（`maxZoom: 22, padding: 70`）再投影，模拟真人放大到局部再落点；不丢任何锚点。
5. **近距/退化点处理**：相邻锚点屏幕距离 <5px 时两次点击间隔 600 ms（绕开 app 输入层的 4px/350ms 去重与浏览器双击窗口）；源长度 <0.55 m 的车道（低于 app 0.5 m 异点阈值 + 像素取整）在配方中标记 `degenerate` 并在重绘时跳过（Xh_2026 8 条、sunnyvale 29 条、xh_2025_gs 1 条）。
6. **实体计数断言**：lane/多边形/线提交后只断言 `Entities` 增长，不要求恰好 +1（overlap 等自动派生可能额外增加实体）。
7. **导出/回导**：`exportMapText` 在 Custom PROJ 填配方投影，读取 mock download Blob 文本；`reimportApolloText` 把文本再次通过 File 菜单导入，验证状态栏计数。E2E mock 延迟 60 s 清理 blob 注册表，避免高负载下 1 s revoke 竞态误报。
8. **通用全图 spec**：`tests/e2e/draw-map-all-from-blank.spec.ts` 通过 `DRAW_RETRACE_MAP=<name>` 可重绘任意配方；`tests/e2e/verify-retrace-exports.spec.ts` 离线复检全部导出场景 JSON 的语义/rawExtras。

## 6. 已知限制与误差

| 限制                       | 说明 / 影响                                                                                                                                                                                                                                                                          |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0.25 m 容差（基准）        | 这是**手绘配方**的几何误差：相对源地图最多偏离 0.25 m。精确流水线以「真实 Toolbox 0.25 m 下采样后导出的 canonical target」为基准，不是未下采样原图；导出 vs canonical target 是 `diffs=0`（浮点误差级）；若要求与未下采样原始坐标严格相等，不能先下采样                              |
| 纯手绘像素量化             | 下列「不含快照时」的限制只适用于第一轮纯手绘：屏幕点击会带来像素级误差，极小 lane 点不出来；**精确流水线应用 `Apply exact map snapshot…` 后全部由快照恢复**                                                                                                                          |
| lane 宽度（不含快照时）    | ToolStrip 仅提供 2.5–3.75 m 预设全宽（0.25 m 步长）；配方把源宽度吸附到最近预设，变宽 lane 用单一宽度近似；精确快照恢复真实采样/变宽 profile                                                                                                                                         |
| lane 属性（不含快照时）    | 第一轮 E2E 只保真几何与宽度，type/turn/speedLimit 可能用默认/推断值；精确快照恢复目标中的精确属性                                                                                                                                                                                    |
| road 边界（不含快照时）    | 纯手绘由成员 lane 自动派生 road boundary，不逐边复刻官方；精确快照恢复目标中的 road/section/boundary                                                                                                                                                                                 |
| road 分组自动化            | 第一轮虚拟图层树拖拽（`DRAW_MAP_ROADS=1`）不稳定，默认 E2E 只验几何；**精确流水线不拖拽，road/section 分组由快照恢复，并作为精确比较的一部分验证**                                                                                                                                   |
| overlap（不含快照时）      | 纯手绘由工具自动派生，数量/ID 与官方不会完全一致；精确快照恢复目标中全部 Overlap（数量/ID/region/属性）                                                                                                                                                                              |
| signal 模板（不含快照时）  | 纯手绘只按 stop line 中点生成模板信号；精确快照恢复官方 signal 边界、子灯与 stop lines                                                                                                                                                                                               |
| 多 stop line 的 signal     | 纯手绘每条 signal 只保留第一条 stop line（`sunnyvale` 368、`san_mateo` 51 等）；精确快照恢复全部 stop lines，导出与目标 0 diff                                                                                                                                                       |
| 退化车道                   | 源长度 <0.55 m 的 lane 低于 UI 0.5 m 异点阈值（+ zoom 22 像素取整），绘制阶段标记 `degenerate` 并跳过（`Xh_2026_contest` 8 条、`sunnyvale` 29 条、`xh_2025_gs_contest` 1 条）；精确快照会恢复它们                                                                                    |
| 超大图                     | 精确流水线已完成：`san_mateo` 等单页真实绘制 + 快照；`sunnyvale` 用 8 个并行分片（`sunnyvale-s0..s7`）绘制、分片 0 快照并导出（23,834/23,835 个实体，1 个 26 点 `pncJunction` 提交未注册由快照恢复）。第一轮长任务估算见 [第一轮结果](../audits/2026-12-25-blank-retrace-results.md) |
| 未建模字段 / `editor_meta` | 纯手绘不含源地图 `editor_meta`；精确快照通过导入管线载入完整 Apollo Map 数据，导出未编辑导入不写 `editor_meta`；精确比较会检查 `editor_meta` 存在性并与目标一致（目标同样是未编辑下采样导出）                                                                                        |
| 精确快照的替换语义         | `Apply exact map snapshot…` 走 `importFile`，会替换当前地图并清空 undo 历史；需要保留手绘内容时不要使用；无 Header 快照必须选对投影                                                                                                                                                  |

## 7. 相关文档

- [精确复刻与验证（当前验收路径）](./exact-retrace-and-verification.md)
- [Toolbox 下采样与精确地图快照](./map-snapshot-and-downsampling.md)
- [2026-12-25 全量精确复刻结果（审计）](../audits/2026-12-25-exact-retrace-results.md)
- [2026-12-25 从空白重绘/复刻全量结果（第一轮）](../audits/2026-12-25-blank-retrace-results.md)
- [操作录屏画廊](./retrace-gallery.md)
- [从空白重绘步骤清单（逐实体生成）](./draw-map-from-blank-steps.md)
- [实战走查教程（地图 + 场景逐步骤）](./tutorial-concrete-walkthroughs.md)
- [全部地图重绘索引（16 张）](./retrace-maps/index.md)
- [操作录屏（每个操作一段视频）](./operation-videos.md)
- [从空白复刻场景教程](./reproduce-scenarios-from-blank.md)
- [绘制工具总览](./drawing-tools.md)
- [车道绘制](./drawing-lanes.md)
- [图层树](./layer-tree.md)
- [导出概览](./export.md)
- [精确复刻流水线（架构）](../architecture/exact-retrace-pipeline.md)
- [`exact-map-cli` 参考](../reference/exact-map-cli.md)
- [MapSnapshotDialog（API）](../api/components/map-snapshot-dialog.md)
