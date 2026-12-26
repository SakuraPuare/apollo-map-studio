---
title: 从空白手绘官方地图（0.25 m 下采样）
description: '把 assets/map_data 中的官方地图经真实 Toolbox 下采样到 0.25 m 容差，再从空白工作区用真实 UI 绘制几何，通过批量实体属性、Inspector 与 Map Metadata 设置非几何字段，最后导出并用严格契约验证。'
---

# 从空白手绘官方地图（0.25 m 下采样）

本文说明如何在 **不导入 `base_map.bin`** 的前提下，从空白工作区用真实 UI 重绘 `assets/map_data` 中的官方地图：

1. 用真实 Toolbox 把原始地图下采样到 **0.25 m 容差**，导出 canonical 目标；
2. 从空白工作区用绘制工具逐实体画出几何；
3. 用 Toolbox 的 **Entity attributes…** 批量表、Inspector 实体表单与 Map Metadata 表单设置非几何字段、ID、道路分组、Overlap、Header、投影与 bounds；
4. 导出 Apollo Map 文本并验证：**非几何字段严格相等，几何以米制数值偏差报告**。

完整验收流水线（含配方生成、并行运行、录制与场景复刻）见 [精确复刻与验证](./exact-retrace-and-verification.md)；Toolbox 下采样与批量属性的完整字段说明见 [Toolbox 下采样与实体属性](./map-downsampling-and-attributes.md)。

## 1. 核心设计

### 1.1 下采样：0.25 m 容差（RDP）

官方地图的 lane 中心线可能有数百个采样点（`demo` 的 1 条 lane 有 783 个点），逐点手绘不现实。流水线先通过 Toolbox 的 **Apply simplification** 在局部米制平面上按 **0.25 m 容差**执行 Ramer–Douglas–Peucker 抽稀：

- 保留首尾点；
- 删除到保留弦垂直距离小于等于 0.25 m 的中间点；
- 只处理 lane 与 road 曲线；实体、ID、道路分组、拓扑、采样、Overlap 与属性保持不变（`preserveDerived: true`，详见 [Toolbox 下采样与实体属性](./map-downsampling-and-attributes.md)）；
- 多边形与线状实体不参与下采样。

抽稀后的坐标经地图投影（UTM / Local ENU tmerc）转换为 **WGS84 经纬度**进入配方；E2E 用 `window.__amsE2E.map.project(lngLat)` 转为屏幕像素，再用真实鼠标点击锚点。导出时 UI 用同一投影把经纬度转回 ENU 米。

### 1.2 为什么目标以经纬度绘制

应用内部所有 `MapEntity` 几何都存 WGS84 经纬度（`src/io/proto/adapter.ts`：`apolloMapToLonLat`），导出时由 `apolloMapFromLonLat` 转回投影米：

```text
官方 ENU 米 →(投影 toLonLat)→ 配方经纬度 →(UI click / map.project)→ 画布实体 →(导出 fromLonLat)→ 新 ENU 米
```

因此纯 UI 绘制存在屏幕像素量化误差；验证器把这类几何差异作为**米制数值偏差**报告，而不是要求几何逐点完全相等（见 §5）。

## 2. 全部 16 张地图的规模

`assets/map_data` 下的 16 张地图（投影与可绘制规模）：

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

`demo` 的源数据包含 1 条 lane 与 1 个 stopSign，没有 road；`overlap` 由工具在绘制后派生，不逐个绘制。

## 3. 通用操作步骤

每一步都对应真实 UI 路径（E2E 使用 `tests/e2e/helpers/blankMapDraw.ts` 的绘制辅助与 `tests/e2e/helpers/exactMapRetrace.ts` 的完整流程）。

### 第 1 步：准备空白工作区

1. 启动应用（开发：`pnpm dev`；或构建后 `pnpm preview`）。
2. 打开 `/` 进入空白工作区，确认状态栏显示 `Drawing` 模式与 `Entities: 0`。
3. 关闭吸附与网格，避免 0.25 m 级锚点被改写：Settings 中 `snapEnabled=false`、`gridEnabled=false`。

### 第 2 步：对准目标范围

用滚轮/拖拽把地图缩放到配方 `bounds` 覆盖的区域。大图上一条 5 m 车道在全图缩放下只有数个像素，需按实体或小片区域放大到可点击比例；自动化对每个实体执行 `fitBounds`（maxZoom 22）再落点。

### 第 3 步：画 lane

1. 点击 ToolStrip 的 **Lane** 元素按钮（`data-testid="element-lane"`）。
2. 确认车道选项：

   - 方向：`oneWay`；
   - 数量：`1`；
   - 宽度：目标宽度的最近预设（`2.50` / `2.75` / `3.00` / `3.25` / `3.50` / `3.75`）。

3. 点击 **Draw Bezier**（`draw-tool-lane-drawBezier`）；连续绘制时可打开 Toolbar 的 keep-tool 开关（`draw-keep-tool-toggle`），提交后自动重新武装同一工具。
4. 按配方顺序逐个锚点**单击**：锚点来自配方 `lanes[i].points`。不要拖动；不要双击。屏幕距离小于 3 px 的连续点会被跳过。
5. 按 **Enter** 提交，状态栏实体数增加。工具自动生成 `lane_1, lane_2, …` 及派生边界、采样与 Overlap。

> 官方 ID 与非几何属性不通过绘制保留；随后用 Entity attributes 表或 Inspector 设置。几何细节（中心线、左右边界曲线、采样）可在 Inspector 中逐点编辑。

### 第 4 步：画多边形与线状实体

1. 多边形（junction / pncJunction / parkingSpace / crosswalk / clearArea / area）：选择对应元素 → **Draw Polygon** → 按配方 `polygons[i].points` 顺序单击（配方已去掉闭合重复点）→ **Enter** 提交。
   - junction / crosswalk / pncJunction / clearArea / area 闭合（首尾重复）；`parkingSpace` 保持 4 点开放环。
2. 线状实体（signal / stopSign / yieldSign / speedBump / barrierGate）：选择对应元素 → **Draw Polyline** → 按 `lines[i].points` 单击 → **Enter**。
   - Signal 会按模板生成 boundary 与 subsignals；StopSign 生成 stopLines。官方 signal 的多条 stop line、子灯位置与边界可在 Inspector 的曲线/子灯编辑器中补齐。

### 第 5 步：设置非几何属性与 ID

绘制完成后，打开 Toolbox → **Entity attributes…**（`toolbox-map-attributes`），按类型粘贴 TSV（表头 + 数据行）并点击 **Apply attributes**：

- `lane`：ID、type、turn、direction、speedLimit、junctionId、各种邻居/前驱/后继/自反向/overlap ID 列表，以及可选的边界类型/虚拟标志；
- `road`：创建或替换道路、sections 与 lane 成员、可选 road boundary 边类型；
- `overlap`：对象列表、region ID 与可选的 region 多边形（描述完整 Overlap 集合）；
- `signal`：type、`signInfo`（仅 `NO_RIGHT_TURN_ON_RED`）、子灯列表与可选 `x:y[:z]` 位置、`overlapIds`；
- `stopSign` / `yieldSign` / `speedBump` / `barrierGate` / `junction` / `parkingSpace` / `crosswalk` / `clearArea` / `pncJunction` / `area` / `rsu` 等：各类型可写字段按类型收窄；不适用于所选类型的列会被解析器拒绝；`catmullRom` / `speedControl` 仅支持 ID 重命名。

字段格式、按类型列适用性校验、按位置匹配语义、两阶段重命名、错误校验与撤销见 [Toolbox 下采样与实体属性](./map-downsampling-and-attributes.md)。

需要修改单个实体时，也可选中实体在 Inspector 中编辑，包括：

- lane 的中心线、左右边界曲线点与四组宽度采样（`s` / `width`）；
- road 的 section ID / lane ID、`junctionId`、outer/hole 边界边与类型；
- overlap 的对象/region/多边形及 pin/unpin；
- signal 的子灯与 stop line 曲线；
- 简单实体的类型、heading、name、junctionId 等；
- 实体 ID 重命名（级联更新引用）。

### 第 6 步：设置 Header、投影与 bounds

在空白/新建地图（`info` 为空或 `source === 'created'`）的 Map Metadata 表单（未选中实体时显示）：

- 写入 `version`、`date`、`district`、`generation`、`rev_major`、`rev_minor`、`vendor` 文本字段；
- 写入 `projection`（`metadata-header-projection`）与 `left` / `top` / `right` / `bottom` bounds（`metadata-bounds-*`）；
- 取消勾选 **Include editor metadata**（`metadata-include-editor-meta`），使导出不包含 `editor_meta`（与目标一致）。

若地图是导入的 Apollo Map 或 OpenDRIVE，投影与 bounds 输入不可用：Header 文本字段仍可编辑，坐标投影在 Source Info 中只读展示，CRS 变更通过 **Edit** 按钮（`metadata-edit-projection` → `switchMapProjection()`）完成，bounds 只读展示。导入时选错 CRS 应使用正确 CRS 重新导入源文件。

有合法 Header 投影的地图（以及 `demo` 规范化后的 UTM 10N）直接使用；无 Header 投影的源图在导入时需选择 **Local ENU** 并在导出时保持一致，否则坐标整体偏移。

### 第 7 步：导出与验证

1. 菜单 `File → Export Apollo Map (.txt)`（`menuitem-exportApolloText`）。Map Metadata 已设置 projection 时直接下载；否则会弹 **Choose Coordinate System**，选择配方投影（**Custom PROJ** → 粘贴投影字符串 → **Use this projection**）。
2. 浏览器下载 `apollo-map-<时间戳>.txt`。
3. 将导出保存到 `.tmp/retrace-exports/maps/<map>.txt`，运行：

```bash
node scripts/exact-map-cli.mjs verify
```

验证器按实体类型 + ID 匹配实体，严格比较非几何字段（`abs 1e-6 / rel 1e-12`），并将几何偏差按米报告。详细字段与通过条件见 [精确复刻与验证 §1、§7](./exact-retrace-and-verification.md)。

## 4. 具体地图示例

### 4.1 `demo`：最小端到端样例

`demo` 包含 1 条 lane 与 1 个 stopSign（以及自动派生的 1 个 overlap），是验证整条链路的最佳起点。

| 步骤 | 界面操作                                             | 参数 / 坐标                                                                                                            |
| ---- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 1    | 打开空白工作区                                       | `Drawing` 模式，`Entities: 0`                                                                                          |
| 2    | 视野对准 demo bounds                                 | 中心约 `(-122.0241, 37.4093)`                                                                                          |
| 3    | **Lane** → **Draw Bezier**                           | `oneWay`、数量 `1`、宽度 `3.50`                                                                                        |
| 4    | 依次单击 8 个锚点 → **Enter**                        | 见下方坐标                                                                                                             |
| 5    | **Stop Sign** → **Draw Polyline** → 2 点 → **Enter** | 见下方 stop line 坐标                                                                                                  |
| 6    | Toolbox → **Entity attributes…**                     | 应用目标 lane / stopSign / overlap 行（含 ID、turn、speedLimit 等）                                                    |
| 7    | Map Metadata                                         | 填 Header、投影 `+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`、bounds；取消 Include editor metadata |
| 8    | `File → Export Apollo Map (.txt)`                    | 导出 `apollo-map-*.txt`                                                                                                |
| 9    | `node scripts/exact-map-cli.mjs verify`              | 非几何 `diffs=0`，几何偏差见报告                                                                                       |

`demo` lane 的 8 个锚点（WGS84 lon/lat，0.25 m 抽稀后）：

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

目标 lane 的非几何属性（`type=CITY_DRIVING`、`direction=FORWARD`、`turn=NO_TURN`、`speedLimit=4.5`）由 `attributes.json` 给出；手工操作时通过 Entity attributes 表或 Inspector 设置。

对应自动化测试：`tests/e2e/exact-retrace-maps.spec.ts`（真实文件/鼠标/对话框，无 store 直写）。

### 4.2 `Straight_Road_V1.0`：26 lane / 22 road

- 投影：`+proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs`（**Local ENU**，无 Header 投影，导入/导出需选择该投影）。
- 每条 lane 2–9 个锚点，宽度 3.50 / 3.75 m；22 条 road 均为单 section，可通过 Entity attributes 的 `road` 表一次性创建并指定 lane 成员与边界类型。
- 验证：非几何字段与目标严格一致（含 22 条 road 与 lane 分组），几何偏差见验证报告。

### 4.3 `ParkingLot_V1.0`：41 lane / 41 road / 56 parkingSpace

- 投影：Local ENU。
- 画完 41 条 lane（宽度 3.75 m）与 56 个 `parkingSpace`（4 点开放环）后，用 `lane`、`parkingSpace`、`road`、`overlap` 属性表设置 ID、属性与分组。
- 自动派生 Overlap 若与目标不同，由 `overlap` 属性表替换完整集合，或在 Layers 面板删除后重建。

### 4.4 `Curve_Road_V1.0`：81 lane / 78 road

- 投影：Local ENU。每条 lane 2–17 个锚点；`drawBezier` 不拖控制柄时锚点间为直线段，因此 0.25 m 抽稀后的锚点可直接还原弯道折线。
- 78 条 road 通过 `road` 属性表创建；`junctionId` 为空。

### 4.5 其余地图

- 配方覆盖全部 16 张（见 §2 表）。
- 中等规模地图（`Junction_V1.0`、`borregas_ave` 等）按同一流程手工/自动化重绘。
- 超大图（`san_mateo`、`sunnyvale*`）使用真实 UI 绘制；`sunnyvale` 可拆成 8 个并行分片，详见 [精确复刻与验证 §6.3](./exact-retrace-and-verification.md)。

> 逐实体的详细步骤模板见 [从空白重绘步骤清单](./draw-map-from-blank-steps.md)；代表性实例见 [具体实例逐步教程](./tutorial-concrete-walkthroughs.md)。

## 5. 运行自动化验证

当前验收命令（真实 UI 绘制 + 批量属性 + Map Metadata + 严格验证）：

| 命令 / spec                                                                    | 作用                                                                                    |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| `tests/e2e/build-retrace-targets.spec.ts`                                      | 真实 Toolbox 0.25 m 下采样生成 canonical 目标（`BUILD_RETRACE_TARGET_ALL` / `..._MAP`） |
| `node scripts/exact-map-cli.mjs build-recipes`                                 | 从目标生成 `draw.json`、`attributes.json`、`target-meta.json`                           |
| `tests/e2e/exact-retrace-maps.spec.ts`                                         | 从空白绘制、应用属性/header、导出（`EXACT_RETRACE_ALL` / `EXACT_RETRACE_MAP`）          |
| `node scripts/exact-map-cli.mjs verify` / `verify-retrace-map-exports.spec.ts` | 非几何严格相等 + 几何数值偏差验证                                                       |
| `tests/e2e/verify-retrace-exports.spec.ts`                                     | 场景导出与原始 source JSON 的严格深比较                                                 |
| `tests/e2e/record-exact.spec.ts` + `scripts/record-exact-videos.mjs`           | 全部地图/场景的真实 UI 录屏                                                             |

完整命令、环境变量与产物见 [精确复刻与验证](./exact-retrace-and-verification.md)。

```bash
# 构建 + 预览
pnpm build:web
pnpm exec vite preview --host 127.0.0.1 --port 4460 --strictPort &

# 1) 真实 Toolbox 生成目标
BUILD_RETRACE_TARGET_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium

# 2) 生成配方与属性表
node scripts/exact-map-cli.mjs build-recipes

# 3) 纯 UI 复刻全部地图
EXACT_RETRACE_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium

# 4) 验证
node scripts/exact-map-cli.mjs verify
```

## 6. 已知限制与误差

| 限制                       | 说明                                                                                                                                                                                                                                                    |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 下采样基准                 | 目标由真实 Toolbox 0.25 m 下采样生成；与未下采样的原始地图相比，几何存在 0.25 m 级抽稀差异。验证以 canonical 目标为基准                                                                                                                                 |
| 像素量化                   | 画布点击只能到屏幕像素精度；几何偏差由验证器按米报告（`geometryMaxDeltaMeters` / `geometryMeanDeltaMeters` / `geometryDiffs`），非几何字段必须严格相等                                                                                                  |
| 退化车道                   | 长度小于 0.55 m 或少于 2 个异点的 lane 低于 UI 异点阈值；流水线用可点击 dummy 线段绘制后由属性表恢复 ID/属性，记录在 `fallbacks`                                                                                                                        |
| lane 宽度                  | ToolStrip 提供 2.50–3.75 m 预设全宽（0.25 m 步长）；变宽 profile 的逐采样宽度由 Inspector 的采样编辑器或 `dummy` 后的实际目标数据设置                                                                                                                   |
| 多 stop line 的 signal     | 绘制模板只生成首条 stop line；其余 stop line 可在 Inspector 的 stop line 曲线列表中添加，子灯位置由 Inspector 或 `signal` 属性表设置                                                                                                                    |
| 道路分组自动化             | 当前流水线通过 `road` 属性表创建道路/section 并指定 lane 成员与边界边类型，不依赖虚拟图层树拖拽；手工仍可使用图层树拖拽                                                                                                                                 |
| Overlap                    | 绘制时自动派生的 Overlap 可能与目标不同；目标 `overlap` 属性表会替换完整集合（包含 region 多边形），目标没有 Overlap 时需先删除派生 Overlap                                                                                                             |
| 未建模字段 / `editor_meta` | 空白/新建地图的 Map Metadata 可编辑 Header 文本、投影、bounds 与 Include editor metadata；导入/OpenDRIVE 地图的投影/bounds 只读，CRS 通过 Source Info 的 Edit（`switchMapProjection()`）切换。验证会比较 `editor_meta` 存在性，目标为未编辑的下采样导出 |
| 超大图                     | `sunnyvale` 可拆成 8 个并行分片；每个分片独立绘制，分片 0 负责属性/header/导出。验证前需清理分片目录或使用 `--map` 限定（见精确复刻手册 §6.3）                                                                                                          |
| 无 Header 投影             | 导入、导出时必须在 **Choose Coordinate System** 选择与源一致的投影（Local ENU 或 UTM）；选错会导致全部坐标偏移                                                                                                                                          |
| 并行运行                   | 不同地图/分片是独立操作，可并行；各自使用独立预览端口/进程与输出目录，避免共享输出路径                                                                                                                                                                  |

## 7. 相关文档

- [精确复刻与验证（操作手册）](./exact-retrace-and-verification.md)
- [Toolbox 下采样与实体属性](./map-downsampling-and-attributes.md)
- [操作录屏画廊](./retrace-gallery.md)
- [操作录屏](./operation-videos.md)
- [从空白重绘步骤清单（逐实体）](./draw-map-from-blank-steps.md)
- [具体实例逐步教程（地图 + 场景）](./tutorial-concrete-walkthroughs.md)
- [全部地图重绘索引（16 张）](./retrace-maps/index.md)
- [从空白复刻场景教程](./reproduce-scenarios-from-blank.md)
- [绘制工具总览](./drawing-tools.md)
- [车道绘制](./drawing-lanes.md)
- [图层树](./layer-tree.md)
- [导出概览](./export.md)
- [精确复刻流水线（架构）](../architecture/exact-retrace-pipeline.md)
- [`exact-map-cli` 参考](../reference/exact-map-cli.md)
- [MapAttributesDialog（API）](../api/components/map-attributes-dialog.md)
