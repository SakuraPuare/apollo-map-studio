---
title: 精确复刻与验证（操作手册）
description: '纯 UI 从空白工作区复刻官方地图与场景：真实 Toolbox 0.25 m 目标、真实鼠标几何绘制、批量实体属性与 Inspector 表单、Map Metadata、表单树场景编辑、严格验证、并行运行与录屏流水线。'
---

# 精确复刻与验证（操作手册）

本页是「从空白工作区复刻全部地图与场景」流水线的操作手册：命令、环境变量、产物路径与验收判据。

流水线遵循 **纯 UI 编写** 约束：

- 地图几何通过真实鼠标在画布上绘制，并可在 Inspector 的几何点编辑器中逐点精修；
- 地图非几何字段通过 Toolbox 的 **Entity attributes…** 批量 TSV 表单、Inspector 实体表单与 Map Metadata 表单写入；
- 场景实体通过场景工具与 Inspector 表单创建/精修，元信息、扩展块与未建模字段通过 `ScenarioPropertiesEditor` 表单树写入；逐字段 JSON 仅用于 schema `any` / 未知字段；
- 不使用目标地图导入/替换；场景文档通过表单树编辑，未知字段经 `ScenarioUnknownFieldForm` 受控表单添加（拒绝空键、保留原型键与冲突键），逐字段 JSON 只用于 schema `any` / 未知字段。

相关参考：[`exact-map-cli`](../reference/exact-map-cli.md) · [复刻脚本参考](../reference/retrace-scripts.md) · [MapAttributesDialog](../api/components/map-attributes-dialog.md) · [Toolbox geometry tools](../api/core/toolbox-geometry-tools.md) · [精确复刻流水线（架构）](../architecture/exact-retrace-pipeline.md)。

## 1. 验收口径

| 对象     | 基准                                                                                            | 比较方式                                                                                                                                                                                                                    | 通过条件                                                                                |
| -------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| 地图导出 | **canonical downsampled target**（原始地图经真实 Toolbox 0.25 m 下采样后导出的 `base_map.txt`） | `scripts/exact/compare.ts` 的 `compareExactMapTrees`：实体按 `entityType + id` 匹配（顺序无关）；顶层与每个实体的**非几何字段**严格比较（`abs 1e-6 / rel 1e-12`）；**几何**按米制数值偏差报告（最大/平均偏差与逐特征 diff） | `nonGeometryDiffs === 0`、`entitySetEqual === true`、`geometryMissing === 0`            |
| 场景导出 | **原始 source JSON**（`assets/scenario_sets/.../scenarios/*.json`）                             | 递归 JSON 深比较（key 顺序与格式忽略，数组顺序严格，数值 `abs 1e-6 / rel 1e-12`），并检查归一化语义与 raw extras                                                                                                            | `jsonDiffs = []`、`semanticDiffs = []`、`rawExtraDiffs = []`、`authoredModelDiffs = []` |

地图验证的两个要点：

- **非几何是硬约束**：header、top-level 字段、`editor_meta` 存在性、实体集合、ID、类型、拓扑引用、Overlap 对象与 region 引用、信号子灯、道路 section/lane 成员、属性枚举与数值都必须精确相等。
- **几何是数值偏差，不是零容差**：UI 绘制受屏幕像素量化影响，几何（曲线、采样、长度、多边形、点、子灯位置）通过点到折线/点到点距离计算偏差并记录在 `geometryMaxDeltaMeters` / `geometryMeanDeltaMeters` / `geometryDiffs` 中；任一侧缺失几何记为 `geometryMissing`，会判定失败。报告不设置硬性几何阈值，由使用方按复刻精度要求审查偏差数值。

几何比较覆盖的字段（`scripts/exact/geometry.ts`）：

- lane：`central_curve`、`left_boundary.curve`、`right_boundary.curve`、派生长度、`left_sample` / `right_sample` / `left_road_sample` / `right_road_sample` 宽度采样；
- road：各 section 的 `boundary.outer_polygon` 与 `hole` 边曲线；
- overlap：`region_overlap` 多边形；
- signal：`boundary` 多边形、`stop_line` 曲线、`subsignal.location`；
- 多边形实体（junction / pncJunction / parkingSpace / crosswalk / clearArea / area / barrierGate）：`polygon`；
- stopSign / yieldSign / barrierGate：`stop_line`；speedBump：`position`。

场景验证同时要求：

- `semanticDiffs`：归一化语义（ego、障碍物、红绿灯、事件、meta 等）一致；
- `rawExtraDiffs`：`rawExtras` 一致；
- `jsonDiffs`：与原始 source JSON 递归深等价；
- `authoredModelDiffs`：UI 编写的模型与源模型（忽略默认表示差异后）一致。

场景报告字段包括 `recipe`、`exported`、`semanticDiffs`、`rawExtraDiffs`、`jsonDiffs`、`authoredModelDiffs`、`formOps`、`placementErrors`、`timings` 与 `counts`。

## 2. 流水线总览

```mermaid
flowchart LR
  A[原始地图 base_map.bin/txt] -->|File Import + Toolbox 0.25m| B[canonical target<br>.tmp/retrace-targets/map/base_map.txt]
  B -->|exact-map-cli build-recipes| C[draw.json + attributes.json + target-meta.json]
  C -->|EXACT_RETRACE_MAP| D[空白工作区真实鼠标绘制几何]
  D -->|Toolbox Entity attributes TSV| E[非几何属性 / ID / 道路 / Overlap]
  E -->|Map Metadata 表单| F[Header / projection / bounds / 无 editor_meta]
  F -->|File Export Apollo Map txt| G[.tmp/retrace-exports/maps/map.txt]
  G -->|exact-map-cli verify| H[.tmp/retrace-reports/map-exactness.json]
  I[原始场景 JSON] -->|场景工具 + Inspector + 表单树| J[.tmp/draw-recipes/exported/scenarios/recipe.json]
  J -->|verify-retrace-exports| K[严格深比较]
  G --> L[record-exact WebM]
  J --> L
  L -->|convert-retrace-media| M[WebP + sidecar]
  M -->|build-retrace-gallery| N[docs/guide/retrace-gallery.md]
```

### 2.1 产物目录

| 路径                                                     | 内容                                                           | 来源                                                              |
| -------------------------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------- |
| `.tmp/retrace-targets/<map>/base_map.txt`                | canonical 0.25 m 下采样目标（验证基准）                        | `tests/e2e/build-retrace-targets.spec.ts`                         |
| `.tmp/retrace-targets/<map>/target-report.json`          | 目标生成报告（点数前后、字节数、计数）                         | 同上                                                              |
| `.tmp/retrace-targets/<map>/draw.json`                   | 绘制配方（lane / polygon / line / road 分组与 bounds）         | `node scripts/exact-map-cli.mjs build-recipes`                    |
| `.tmp/retrace-targets/<map>/attributes.json`             | 非几何属性表（header、lanes、roads、overlaps、signals、other） | 同上                                                              |
| `.tmp/retrace-targets/<map>/target-meta.json`            | 目标元数据（投影、计数、drawable/degenerate）                  | 同上                                                              |
| `.tmp/retrace-exports/maps/<map>.txt`                    | 纯 UI 编写的导出 Apollo Map 文本                               | `exact-retrace-maps.spec.ts` / `record-exact.spec.ts`             |
| `.tmp/retrace-exports/screenshots/<map>.png`             | 导出前视口截图（录制时关闭）                                   | 同上                                                              |
| `.tmp/retrace-reports/exact-maps/<map>.json`             | 单地图重绘报告（绘制/属性/header/导出耗时、计数、fallback）    | 同上                                                              |
| `.tmp/retrace-reports/map-exactness.json`                | 地图精确性验证报告                                             | `exact-map-cli.mjs verify`                                        |
| `.tmp/draw-recipes/scenarios/manifest.json`              | 380 个场景配方清单                                             | `node scripts/build-scenario-recipes.mjs`                         |
| `.tmp/draw-recipes/exported/scenarios/<recipeName>.json` | 场景导出 JSON                                                  | `reproduce-scenarios-from-blank.spec.ts` / `record-exact.spec.ts` |
| `.tmp/retrace-videos-raw/<op>/<op>.webm` + `.json`       | 原始操作录屏（960×600 VP9 WebM）与元数据；仅保留本机，不入 git | `scripts/record-exact-videos.mjs`                                 |
| `.tmp/retrace-videos-raw/manifest.json`                  | 原始录屏汇总清单                                               | 同上                                                              |
| `docs/public/retrace-media/<op>.webp` + `.json`          | 动画 WebP 缩略图与 sidecar（提交到仓库）                       | `scripts/convert-retrace-media.mjs` / `pnpm media:retrace`        |
| `docs/guide/retrace-gallery.md`                          | 自动生成的录屏画廊页（不要手改）                               | `scripts/build-retrace-gallery.mjs` / `pnpm gallery:retrace`      |

`.tmp/` 已在 `.gitignore` 中；原始 WebM、目标与导出默认不提交。

## 3. 前置条件

- 在仓库根目录执行；`exact-map-cli.mjs` 依赖 `esbuild`，会临时 bundle `scripts/exact/cli.ts` 到 `.tmp/exact-map-cli.mjs` 并在运行后删除。
- Playwright Chromium 可用：`pnpm exec playwright install chromium`（容器/CI 用 `--with-deps`）。
- 准备预览服务：`pnpm build:web` 后运行 `pnpm exec vite preview --host 127.0.0.1 --port 4460 --strictPort`，或用 `PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port>` 复用已启动服务；`record-exact-videos.mjs` 在未提供 `--base-url` 且端口无服务时，会在 `dist/index.html` 存在时自动启动预览（`--build` 可先构建）。
- 全程真实 UI：没有 store 直写；鼠标事件、文件选择器、投影对话框、下载 Blob 都走真实 UI 路径（下载由 E2E mock 捕获）。
- 并行运行不同地图或分片时，各自使用独立预览端口/进程与输出目录，避免共享输出路径。

## 4. 步骤一：用真实 Toolbox 生成 0.25 m 目标

目标由真实 Toolbox UI 产生，不使用离线简化脚本：

```bash
# 全部 16 张 fixture 地图
BUILD_RETRACE_TARGET_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium

# 指定地图
BUILD_RETRACE_TARGET_MAP=demo,borregas_ave PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium
```

每张地图的步骤：

1. `File → Import Apollo Map`，通过真实文件选择器提供 `assets/map_data/<map>/base_map.{bin,txt}`；
2. 若出现 **Choose Coordinate System**（无 Header 投影），选择 fixture 的 `projection`；
3. 断言状态栏 `lane=N road=M` 与 fixture 计数一致；
4. `View → Toolbox`，确认 `Tolerance (m) = 0.25`，点击 **Apply simplification**；
5. 断言结果条为 `Updated N entities, points A → B` 或 `No road or lane points to simplify`；
6. `File → Export Apollo Map (.txt)`，把下载 Blob 写入 `.tmp/retrace-targets/<map>/base_map.txt`；
7. 写入 `target-report.json`，删除旧 `draw.json` / `attributes.json` / `target-meta.json`，并断言导出包含 `header {`。

注意事项：

- 无 Header 投影的 `Straight_Road_V1.0`、`ParkingLot_V1.0`、`Curve_Road_V1.0`、`Junction_V1.0` 在导入时需选择 **Local ENU**；选错会导致全部坐标偏移。
- `demo` 的 Header 声明了与坐标不符的 tmerc，导入时按原点经度回退为 **UTM 10N**，目标 Header 因此是 UTM 10N。
- 下采样语义（只改曲线点数、保留派生字段）见 [Toolbox 下采样与实体属性](./map-downsampling-and-attributes.md)。

## 5. 步骤二：生成目标配方与属性表

```bash
# 全部目标（或 --map demo,borregas_ave 选子集）
node scripts/exact-map-cli.mjs build-recipes

# 查看目标摘要
node scripts/exact-map-cli.mjs target-summary
```

`scripts/exact/cli.ts` 从已下采样的目标解码：

- `draw.json`：几何绘制配方。不再简化，只去掉连续重复点；每条 lane 保留，`points` 少于 2 个或长度小于 0.55 m 的标记 `degenerate: true`；`widthMeters` 吸附到 `2.50`–`3.75` 预设并保留 `sourceWidthMeters`；`roads[].sections[][]` 记录 lane 下标分组；多边形与线只生成绘制配方。
- `attributes.json`：与 `draw.json` 同序的非几何属性表，包含 `header`（所有存在的 header 文本/投影/bounds 字段）、`lanes`、`roads`、`overlaps`、`signals`、`other`。这些数据由 E2E 转换为 Entity Attributes 的 TSV 行。
- `target-meta.json`：投影、实体计数、可绘制/退化统计。

日志形如：

```text
[exact-recipe] demo: lanes=1 (drawable=1, degenerate=0) roads=0 polygons=0 lines=1 attributes=(lanes=1, roads=0, overlaps=1, signals=0, other=1) bytes=...
```

CLI 选项（`scripts/exact/cli.ts`）：

| 选项                              | 默认                                      | 说明                                            |
| --------------------------------- | ----------------------------------------- | ----------------------------------------------- |
| `--map name[,name]` / `--map=...` | 全部目标                                  | 可重复；未知地图名报错并列出可用目标            |
| `--target-dir <dir>`              | `.tmp/retrace-targets`                    | 目标根目录                                      |
| `--export-dir <dir>`              | `.tmp/retrace-exports/maps`               | `verify` 读取 `<export-dir>/<map>.txt`          |
| `--report <file>`                 | `.tmp/retrace-reports/map-exactness.json` | `verify` 报告路径                               |
| `--abs-epsilon <n>`               | `1e-6`                                    | 非几何数值绝对容差                              |
| `--rel-epsilon <n>`               | `1e-12`                                   | 非几何数值相对容差                              |
| `--max-diffs <n>`                 | `50`                                      | 报告中保留的非几何 diff / 几何 diff 条数上限    |
| 子命令                            | —                                         | `build-recipes` \| `verify` \| `target-summary` |

## 6. 步骤三：地图纯 UI 复刻

### 6.1 运行

```bash
# 全部 canonical 16 张 + 自动发现的额外目标目录（含分片）
EXACT_RETRACE_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium

# 指定地图
EXACT_RETRACE_MAP=demo,borregas_ave PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium
```

环境变量：

- `EXACT_RETRACE_MAP` / `EXACT_RETRACE_ALL=1`：选择地图；都未设置时 spec 跳过。
- 目标缺少 `draw.json`、`base_map.txt` 或 `attributes.json` 时该地图被 skip。
- `EXACT_MAP_DRAW_ONLY=<map>[,<map>]`：只绘制几何，跳过属性、header、导出（用于并行分片）。
- 单地图测试超时 24 小时。

**并行运行**：每个地图复刻都是独立操作，没有共享可变状态。可以同时启动多个 Playwright 进程/worker 并行处理不同地图或分片，只要各自使用独立的预览端口（或独立预览进程）与独立输出路径；录制流水线本身也以 `mode: 'parallel'` 运行。

### 6.2 单地图流程（`tests/e2e/helpers/exactMapRetrace.ts`）

1. **空白工作区**：`installBlankDrawInit`（关闭 snap/grid）→ `openBlankWorkspace`；断言初始实体数为 0；`fitRecipe` 适配目标 bounds。录制模式下先执行 `prepareRecordingView` 折叠左侧栏。
2. **真实鼠标绘制几何**（`drawGeometryFast`）：
   - 打开 Toolbar 的 keep-tool（sticky draw）开关 `draw-keep-tool-toggle`，一次提交后自动重新武装同一绘制工具；
   - lane 用 **Draw Polyline**（精确折线，oneWay / count 1 / 宽度取最接近的预设），多边形按元素分组用 **Draw Polygon**，线状实体用 **Draw Polyline**；
   - 每个实体通过 `window.__amsE2E.map.project` 投影到屏幕，必要时逐实体 `fitBounds`；用 `page.mouse.click` 真实点击锚点，按 `Enter` 提交；
   - 相邻锚点屏幕距离小于 5 px 时等待过双击窗口；
   - 退化 lane（少于 2 个异点或短于 0.55 m）用 2 m 可点击的 dummy 线段替代绘制，随后由属性表恢复目标 ID 与属性；
   - 提交被拒时先以更慢点击/更紧取景重试一次，仍被拒则用可点击的 dummy 形状提交并记录在 `fallbacks`；`skipped.rejected` 记录最终仍无法提交的实体；
   - 记录 `fallbacks`（含 `degenerate-lane-dummy`）、`retried`、`skipped.unsupported` / `skipped.rejected`，并断言 `drawn.total === expectedEntities`（`expectedEntities` = lanes + polygons + lines）。
3. **清理自动派生的 Overlap**：绘制 lane/小元素时编辑器会自动派生 overlap。若目标 `attributes.overlaps` 为空，通过 Layers 面板逐项删除派生 overlap 并确认实体数回到绘制数；若目标包含 overlap 行，则保留派生 overlap，由下一步的整表替换 Overlap 属性表覆盖（未列出的旧 Overlap 会被删除并移除引用）。
4. **批量实体属性**（Toolbox → `toolbox-map-attributes` → `map-attributes-dialog`）：
   - **阶段 A 临时重命名**：按位置对 lanes、signals 与已绘制的 other 类型应用临时 ID（`__ams_tmp_<type>_<n>`），并清空引用列，避免后续目标 ID 与默认 ID 碰撞时级联改写引用；
   - **阶段 B 应用目标表**：依次应用 lanes、signals、other 各类型、roads、overlaps；每批断言 `map-attributes-status` 报告的 `(N)` 与应用行数一致；若目标 other 类型没有绘制几何且不是 `rsu`，记录到 `skippedOther`；
   - 断言属性应用后的实体数 = 绘制实体数 + 新建 road 数 + 新建 overlap 数 + 新建 rsu 数。
   - 属性表按所选类型校验列适用性（不适用列报 `column ... is not applicable to ...`）；signal 的 `signInfo` 仅接受 `NO_RIGHT_TURN_ON_RED`；`catmullRom` / `speedControl` 仅支持 ID 重命名；`overlap` 为整表替换；`road` 支持 `boundaryEdgeTypes`，`lane` 支持可选边界列，`signal` 支持子灯 `x:y[:z]` 坐标。
   - 批量表格式、字段语义与两阶段重命名见 [Toolbox 下采样与实体属性](./map-downsampling-and-attributes.md)。多停止线信号（多个进口）通过 signal 表的可选 `stopLines` 列一次性补全全部曲线（`^` 分曲线、`+` 分顶点）；单停止线信号保留鼠标绘制的近似几何并按米制偏差报告。
5. **Map Metadata**：本流程从空白工作区开始（`info` 为空，属于空白/created 地图），因此打开 Outline/Map Metadata 表单后可逐个写入 `metadata-header-<field>`（version/date/district/generation/rev_major/rev_minor/vendor/projection）与 `metadata-bounds-<field>`（left/top/right/bottom）；若目标没有某字段，清空对应输入。取消勾选 `metadata-include-editor-meta`，使导出不写 `editor_meta`。若改为在导入 Apollo Map / OpenDRIVE 上操作，投影与 bounds 会变为只读：Header 文本仍可编辑，CRS 需点击 Source Info 的 **Edit**（`metadata-edit-projection` → `switchMapProjection()`），bounds 只读展示。
6. **导出**：`File → Export Apollo Map (.txt)`。若 Map Metadata 没有显式 projection，导出会弹 **Choose Coordinate System**，此时选择配方投影；否则直接下载。读取下载 Blob 写入 `.tmp/retrace-exports/maps/<map>.txt`，保存截图与报告。
7. **报告**：写入 `.tmp/retrace-reports/exact-maps/<map>.json`，包含 `passed`、`targetCounts`、`drawable`、`expectedEntities`、`drawn`、`fallbacks`、`retried`、`skippedRejected`、`attributesTarget`、`attributesApplied`、`removedDerived`、`skippedOther`、`header`、`timings`、`entityCount`、`export`。

空图或极小目标同样适用：`drawable.total` 为 0 时不绘制，直接应用属性/header 并导出。

### 6.3 大图与分片

`sunnyvale` 包含 20,798 lane 等数万实体，单页真实鼠标绘制耗时很长。最终流水线使用 `scripts/prepare-sunnyvale-shards.mjs --map sunnyvale --shards 16` 把目标拆成 16 个连续分片（`.tmp/retrace-shards/sunnyvale/shard-0..15`），再在真实 UI 中合并分片导出：

1. 每个分片目录包含连续实体子集 `draw.json` / `attributes.json` 与 `shard.json`；分片只应用 lanes / signals / other，不应用 road / overlap；
2. 运行 `SUNNYVALE_SHARDS=1 SUNNYVALE_PHASE=shards pnpm exec playwright test tests/e2e/sunnyvale-sharded.spec.ts --project=chromium --workers=16` 并行绘制并导出各分片到 `.tmp/retrace-shards/sunnyvale/shard-<i>/export.txt`；
3. 运行 `SUNNYVALE_SHARDS=1 SUNNYVALE_PHASE=final pnpm exec playwright test tests/e2e/sunnyvale-sharded.spec.ts --project=chromium --workers=1`，在真实 UI 中通过 **Toolbox → Merge map files** 合并 16 个分片导出，随后应用完整 signals（含停止线）/roads/overlaps、Map Metadata Header 并导出 `.tmp/retrace-exports/maps/sunnyvale.txt`；
4. 需要录制视频时追加 `SUNNYVALE_SHARD_VIDEO=1` 与 `SUNNYVALE_VIDEO_OUT=.tmp/retrace-videos-raw`，分片输出 `map-sunnyvale-s0..s15`，最终合并输出 `map-sunnyvale`（见 [操作录屏](./operation-videos.md)）。

分片导出只是中间产物；验证仍针对最终合并导出的 `sunnyvale.txt`。`exact-map-cli.mjs verify --map sunnyvale` 可直接验证。分片文件不在 `.tmp/retrace-targets/` 下，因此不存在旧的 `verify` 扫描分片目录问题。

## 7. 步骤四：地图验证

```bash
node scripts/exact-map-cli.mjs verify
```

`verify` 行为：

- 发现 `--target-dir` 下所有包含 `base_map.txt` 的子目录（按名称排序）；
- 读取 `<target-dir>/<map>/base_map.txt` 与 `<export-dir>/<map>.txt`；缺失导出或解码异常记为失败；
- 使用 `compareExactMapTrees` 比较：实体集合、非几何字段、几何数值偏差；
- 输出 `[map-verify] <map>: exact=<bool> nonGeometryDiffs=<n> entitySetEqual=<bool> geometryMissing=<n> geometryMaxDeltaMeters=<n> geometryMeanDeltaMeters=<n>`；
- 失败时打印前 5 条非几何/实体集合 diff 与前 3 条缺失几何；
- 写入报告 `{ generatedAt, targetDir, exportDir, tolerances, geometryUnits: 'meters', summary, maps }`；`summary` 包含 `total`、`exact`、`failed`、`nonGeometryDiffs`、`entitySetDiffs`、`geometryMissing`、`maxGeometryDeltaMeters`；
- 任一地图 `exact=false` 时退出码非 0。

单地图报告字段：`exact`、`nonGeometryEqual`、`nonGeometryDiffs`、`entitySetEqual`、`entitySetDiffs`、`geometryMissing`、`geometryMaxDeltaMeters`、`geometryMeanDeltaMeters`、`geometryComparisons`、`geometryPointComparisons`、`geometryDiffs`、`diffs`、`maxDelta`、`pathDiffs`、`entityCounts`、`target` / `export` 摘要、`timingsMs`。

## 8. 步骤五：场景纯 UI 复刻与验证

### 8.1 配方与运行

场景配方由 `node scripts/build-scenario-recipes.mjs` 生成到 `.tmp/draw-recipes/scenarios/`（或使用提交在 `tests/e2e/fixtures/draw-recipes/scenarios/` 的代表性 fixture）。每个配方包含 `format`、`map` / `projection`、`bounds`、`meta`、`ego`、`obstacles`、`trafficLights`、`rawExtras` 与 `source`（原始 JSON 路径）。

```bash
# 代表性场景（classic / simple OpenSCENARIO / complex OpenSCENARIO）
pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts --project=chromium

# 全量 380 个场景（真实 UI + 严格 diff）
DRAW_ALL_SCENARIOS=1 DRAW_SCENARIO_SHARD=1/20 \
  pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts --project=chromium -g "corpus sweep"
```

全量 sweep 支持 `DRAW_ALL_SCENARIOS=1`、`DRAW_SCENARIO_ONLY=<子串>`、`DRAW_SCENARIO_SHARD=<i/n>`、`DRAW_SCENARIO_RESUME=1` 与 `DRAW_SCENARIO_SCREENSHOTS=1`。录制全量场景时使用 `node scripts/record-exact-videos.mjs --maps none --scenarios all --workers 10`。

### 8.2 单个场景的编写流程（`tests/e2e/helpers/scenarioReplay.ts`）

`authorScenarioFromRecipe` 全程通过真实 UI：

1. **新建空白场景**：`File → New Scenario`，选择 `OpenSCENARIO` 或 `Apollo Classic`，在 **Choose Coordinate System** 选择配方投影。
2. **OpenSCENARIO storyboard 骨架**：若源 `scenario.storyboard.stories` 存在，先通过表单树预建 story/act/maneuverGroup 骨架（去掉 `events`），使后续事件编辑追加到与源一致的层级。
3. **录制视图**：录制模式下折叠左侧栏；表单阶段按需打开 Scenarios 侧栏，导出前再次折叠。
4. **Ego**：`Set Ego Start` / `Set Ego End` / `Add Ego Waypoint` 在画布点击，再在 Inspector（`ScenarioEgoForm`）回填精确 `X` / `Y` / `Heading` / `Z`、初始速度/加速度与停车点；每次点击的误差记录在 `placementErrors`，必要时通过 Inspector 精修（`refined=true`）。
5. **障碍物**：按 kind 选择 `Place Vehicle` / `Place Pedestrian` / `Place Bicycle` / `Place Static Obstacle` 点击放置，在 `ScenarioObstacleForm` 填写 Identity（Name / Type / Category / Apollo ID）、Position、Dimensions、Movement、Trigger；有轨迹时通过 `TrajectoryEditor` 或 `Draw Trajectory` + Inspector 编辑顶点；有事件时通过 `EventsEditor` 编辑触发条件与动作。
6. **红绿灯**：`Place Traffic Light` 点击位置，在 `ScenarioTrafficLightForm` 填写 Signal ID、位置、初始颜色/blink/keepTime、Trigger 与 Timing scheme（stateGroup）。
7. **表单树补全**（`reconcileScenarioViaForm`）：打开 Scenarios 侧栏的 **Properties**（`scenario-properties`），切到 **Form**（`scenario-properties-form`），展开全部字段。`planNextScenarioFormOp` 循环比较目标 `expectedRaw` 与当前文档，执行以下 UI 操作直至深相等：
   - `setLeaf`：普通输入/下拉/复选框；对 schema `any` 或未知字段，使用逐字段 JSON 编辑器 `scenario-any-<pathKey>`（`ScenarioAnyEditor`）输入该字段的 JSON 值；逐字段 JSON 不用于整份场景文档；
   - `setOneOfVariant`：`scenario-oneof-select-<pathKey>` 切换 oneOf 分支；
   - `addField` / `deleteField`：字段增删；已知字段通过 `scenario-add-field-<parent>`、`scenario-init-<pathKey>`、`scenario-block-add-<pathKey>`；**schema 之外的未知字段**通过受控的 `ScenarioUnknownFieldForm`（`scenario-unknown-form-<parent>`）输入键名并点击 `scenario-unknown-add-<parent>` 添加。键名先 trim；空键、与 schema 已知字段/文档已有键冲突的键、以及保留的原型键（`__proto__`、`constructor`、`prototype`、`toString`、`hasOwnProperty` 等 `Object.prototype` 成员）会被拒绝，不添加字段；
   - `addArrayItem` / `removeArrayItem`：数组增删（含 grading `deselectDefaultMetric` 专用控件、`dynamicTrafficFlowConfig.spawnPoints`）；
   - 扩展块（`intelligentObstacleConfig`、`realisticPerceptionConfig`、`dynamicTrafficFlowConfig`）与 `gradingConfigInfo` 由专门的 section 表单编辑。
     默认最多 4000 次表单操作；完成时 live raw 文档与 `expectedRaw` 深相等；全程通过表单树 + 受控未知字段表单，不通过整份 Raw JSON 文本编辑编写场景；错误恢复使用 `patchScenarioViaForm`。
8. **导出**：`File → Export Scenario`，接受导出名，读取下载 Blob 保存到 `.tmp/draw-recipes/exported/scenarios/<recipe>.json`。
9. **严格断言**：解析导出 JSON，计算 `authoredModelDiffs`、`semanticDiffs`、`rawExtraDiffs`、`jsonDiffs` 并要求全部为空；报告还记录 `formOps`（表单操作次数）、`placementErrors` 与各阶段耗时。位置/朝向/尺寸容差与 `diffScenarioJson`（`abs 1e-6 / rel 1e-12`）见 §1。

### 8.3 离线复检导出

`tests/e2e/verify-retrace-exports.spec.ts` 不驱动 UI，只检查导出目录：

```bash
RETRACE_EXPORT_DIR=.tmp/draw-recipes/exported/scenarios \
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/verify-retrace-exports.spec.ts --project=chromium
```

- 读取 `manifest.json` 全部场景，检查导出文件存在、JSON 合法、原始 source JSON 可读；
- 对每个场景计算 `diffScenarioSemantics`、`diffScenarioRawExtras`、`diffScenarioJson(sourceRaw, parsed)`；任一非空即记为 failure；
- 日志 `[verify-exports] dir=... verified=380/380 failures=0`；断言 `failures=[]` 且 `verified === manifest.length`；
- 默认目录 `.tmp/draw-recipes/exported/scenarios`，不存在时整组 skip。

## 9. 步骤六：录制、WebP 与画廊

录制流水线的详细说明见 [操作录屏](./operation-videos.md)，画廊见 [操作录屏画廊](./retrace-gallery.md)。要点：

- **录制布局**：录制前通过 View 菜单折叠左侧栏（`prepareRecordingView`）；相机始终适配当前实体（`recordingView`，padding 120、maxZoom 20），让视频显示实体所在位置；分辨率 960×600。
- **地图录屏**：运行 `runExactMapRetrace`（真实鼠标绘制 → 批量属性 → Map Metadata → 导出）；录制 spec 不再重复导航或折叠侧栏，`installBlankDrawInit` / `openBlankWorkspace` / `prepareRecordingView` 均由 helper 完成。
- **场景录屏**：运行 `authorScenarioFromRecipe`（场景工具 + Inspector + 表单树 + 导出）；录制 spec 只安装初始化脚本并委托 helper 打开空白工作区、创建场景与折叠侧栏。
- **目标就绪**：地图录屏要求 `.tmp/retrace-targets/<map>/` 同时存在 `draw.json`、`attributes.json` 与 `base_map.txt`；`--list` 与 `checkExactTarget` 按三者判断目标是否可录。
- **当前统计**：412 条原始 WebM = 380 个场景 + 15 张常规地图 + 16 个 `sunnyvale` 分片 + 1 条最终 UI 合并；原始 WebM 仅保存在 `.tmp/retrace-videos-raw/`。转换后 412 条动画 WebP（480×300，合计约 36.87 MB）提交在 `docs/public/retrace-media/`，画廊页 412 条目（地图 32/32、场景 380/380 验证 pass）。

```bash
# 录制
node scripts/record-exact-videos.mjs --maps all --scenarios none --workers 8
node scripts/record-exact-videos.mjs --maps none --scenarios all --workers 10

# 转 WebP、生成画廊
pnpm media:retrace
pnpm gallery:retrace
```

## 10. 一键复现顺序

```bash
# 0) 构建 + 预览（端口按实际环境调整）
pnpm build:web
pnpm exec vite preview --host 127.0.0.1 --port 4460 --strictPort &

# 1) 真实 Toolbox 生成 0.25 m 下采样目标
BUILD_RETRACE_TARGET_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium

# 2) 生成绘制配方与属性表
node scripts/exact-map-cli.mjs build-recipes

# 3) 纯 UI 复刻（可按需拆分并行）
EXACT_RETRACE_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium

# 4) 地图验证（非几何严格相等 + 几何数值偏差）
node scripts/exact-map-cli.mjs verify

# 5) 场景复刻与验证
pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts --project=chromium
RETRACE_EXPORT_DIR=.tmp/draw-recipes/exported/scenarios \
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/verify-retrace-exports.spec.ts --project=chromium

# 6) 录制（可选）→ WebP → 画廊
node scripts/record-exact-videos.mjs --maps all --scenarios all --workers 8
pnpm media:retrace
pnpm gallery:retrace
```

## 11. 验收清单与常见问题

| 检查项                | 说明                                                                                                                                                                                                                                                |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| canonical target 来源 | 必须由 `build-retrace-targets.spec.ts` 经真实 Toolbox 0.25 m 下采样导出；不要用离线脚本重造                                                                                                                                                         |
| 目标配方是否最新      | 重新生成 `base_map.txt` 会删除旧 `draw.json` / `attributes.json` / `target-meta.json`，必须重跑 `build-recipes`                                                                                                                                     |
| 无 Header 投影        | 目标生成时在 `Choose Coordinate System` 选择 Local ENU；纯 UI 导出若 Map Metadata 未设置 projection，同样会弹该对话框，按配方作答                                                                                                                   |
| `demo` Header         | 导入时 tmerc 被修正为 UTM 10N，目标 Header 即 UTM 10N                                                                                                                                                                                               |
| 退化 lane 与 fallback | 长度小于 0.55 m 或少于 2 个异点的 lane 用 dummy 线段绘制，随后由属性表恢复 ID/属性；`fallbacks`、`retried` 与 `skippedRejected` 需写入报告，不要当作失败                                                                                            |
| 两阶段重命名          | 目标 ID 可能与默认 ID（`lane_1` 等）碰撞，先临时重命名并清空引用，再应用目标行                                                                                                                                                                      |
| 批量属性应用          | 每次应用断言 `map-attributes-status` 的 `(N)` 与行数一致；解析失败时地图不变，检查 `map-attributes-error` 的行号信息                                                                                                                                |
| Overlap 属性表        | Overlap 行整表替换完整集合：未列出的现有 Overlap 会被删除并移除引用；目标没有 Overlap 时需先通过 Layers 删除自动派生的 Overlap                                                                                                                      |
| Map Metadata          | 空白/新建地图可编辑 Header 文本、投影与 bounds；导入/OpenDRIVE 地图的 Header 文本仍可编辑，投影与 bounds 只读展示，CRS 通过 Source Info 的 **Edit**（`metadata-edit-projection` → `switchMapProjection()`）切换                                     |
| `editor_meta`         | 目标为未编辑的下采样导出；在 Map Metadata 取消勾选 `Include editor metadata`，验证会比较 `editor_meta` 存在性                                                                                                                                       |
| 几何偏差              | `exact=true` 不要求几何零偏差；审查 `geometryMaxDeltaMeters` / `geometryMeanDeltaMeters` / `geometryDiffs`，`geometryMissing > 0` 才是几何缺失失败                                                                                                  |
| 场景表单树            | `ScenarioPropertiesEditor` 表单树 + 专用 section 覆盖元信息/raw extras/扩展块；未知字段通过受控的 `ScenarioUnknownFieldForm` 添加（拒绝空键、保留原型键与冲突键）；逐字段 JSON 仅用于 schema `any` / 未知字段，不通过整份 Raw JSON 文本编辑编写场景 |
| 场景 diff             | 必须 `jsonDiffs` / `semanticDiffs` / `rawExtraDiffs` / `authoredModelDiffs` 全为空；仅 `semanticDiffs=0` 不足                                                                                                                                       |
| 验证前导出齐全        | `verify` 缺导出即失败；`verify-retrace-exports` 缺任一 manifest 导出也失败；确认 `.tmp/retrace-exports/maps/` 与 `.tmp/draw-recipes/exported/scenarios/` 完整                                                                                       |
| 分片验证              | 验证 canonical 地图前删除 `.tmp/retrace-targets/sunnyvale-s*` 或使用 `--map` 限定；否则 `verify` 会为分片查找不存在的导出                                                                                                                           |
| 并行运行              | 每个地图/分片独立操作；使用独立预览端口/进程与输出目录；不要共享 `.tmp` 导出路径                                                                                                                                                                    |
| 录屏体积              | 原始 WebM 仅放本机 `.tmp/retrace-videos-raw`；提交仓库的是动画 WebP 与 sidecar                                                                                                                                                                      |
| 快捷键                | 绘制工具、场景工具、导出、命令面板有快捷键；Toolbox 面板、Apply simplification、Entity attributes 对话框、Map Metadata 与道路拖拽没有快捷键，见 [快捷键参考](./shortcuts.md)                                                                        |

## 12. 相关文档

- [Toolbox 下采样与实体属性](./map-downsampling-and-attributes.md)
- [从空白手绘官方地图（0.25 m 下采样）](./draw-map-from-blank.md)
- [从空白复刻场景（全部场景集）](./reproduce-scenarios-from-blank.md)
- [操作录屏（每个操作一段视频）](./operation-videos.md)
- [操作录屏画廊（全部脚本）](./retrace-gallery.md)
- [快捷键参考](./shortcuts.md)
- [精确复刻流水线（架构）](../architecture/exact-retrace-pipeline.md)
- [`exact-map-cli` 参考](../reference/exact-map-cli.md)
- [复刻脚本参考](../reference/retrace-scripts.md)
- [MapAttributesDialog（API）](../api/components/map-attributes-dialog.md)
- [Toolbox geometry tools（API）](../api/core/toolbox-geometry-tools.md)
