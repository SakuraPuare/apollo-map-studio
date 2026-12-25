---
title: 精确复刻与验证（操作手册）
description: 从真实 Toolbox 生成 0.25 m canonical 目标、绘制配方、从空白真实 UI 重绘 + 精确快照、逐字段验证地图/场景，并录制与转换全部操作视频的端到端命令、环境变量、产物与踩坑清单。
---

# 精确复刻与验证（操作手册）

> 本文是「从空白工作区精确复刻全部地图与场景」流水线的**操作手册**：每条命令、环境变量、产物路径与验收判据都在本页。
> 结果摘要见 [2026-12-25 全量精确复刻结果](../audits/2026-12-25-exact-retrace-results.md)，操作录屏画廊见 [操作录屏画廊](./retrace-gallery.md)，实现说明见 [精确复刻流水线（架构）](../architecture/exact-retrace-pipeline.md)。
>
> 相关参考：[`exact-map-cli`](../reference/exact-map-cli.md) · [复刻脚本参考](../reference/retrace-scripts.md) · [MapSnapshotDialog](../api/components/map-snapshot-dialog.md) · [Toolbox geometry tools](../api/core/toolbox-geometry-tools.md)

## 1. 什么叫「精确」

这条流水线的「精确」有**两个不同的基准**，不要混淆：

| 对象     | 基准                                                                                            | 比较方式                                                                                                                                                                             | 结果                                                                                       |
| -------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| 地图导出 | **canonical downsampled target**（原始地图经真实 Toolbox 0.25 m 下采样后导出的 `base_map.txt`） | 完整 protobuf 对象树深比较（`scripts/exact/compare.ts`）；header、每个 repeated bucket 的长度与顺序、`editor_meta` 存在性、标量全部比较；数值容差 `abs 1e-5 / rel 1e-12`             | **16/16 exact**，`diffs=0`，共 **17,346,946** 次数值比较，最大数值差 **2.79e-9**（浮点级） |
| 场景导出 | **原始 source JSON**（`assets/scenario_sets/.../scenarios/*.json`）                             | 递归 JSON 深比较（key 顺序/格式忽略，数组顺序严格，数值容差 `abs 1e-6 / rel 1e-12`）；`semanticDiffs` / `rawExtraDiffs` / `jsonDiffs` / `authoredModelDiffs` / `mergeDiffs` 全部为 0 | **380/380 verified**，`failures=0`                                                         |

区分：

- 地图与**未下采样的原始地图**相比，几何因 RDP 0.25 m 下采样存在 ≤0.25 m 偏差；非几何字段、实体计数、ID、道路分组、拓扑、Overlap 一致。若要求与原始坐标严格相等，**不要先下采样**。
- 地图与 canonical target 的 `diffs=0` 意味着：快照导入 → 导出链路没有任何额外改写（除了投影/header 规范化和浮点往返误差）。
- 场景的 0 diff 意味着导出 JSON 与原始 source JSON 在递归比较下完全一致（模板合并保留所有未建模字段与数组顺序）。

## 2. 流水线总览

```mermaid
flowchart LR
  A[原始地图 base_map.bin/txt] -->|File Import + Toolbox 0.25m| B[canonical target<br>.tmp/retrace-targets/map/base_map.txt]
  B -->|exact-map-cli build-recipes| C[draw.json + target-meta.json]
  C -->|EXACT_RETRACE_MAP / record-exact| D[空白工作区真实鼠标粗绘]
  B -->|Toolbox Apply exact map snapshot| E[精确地图]
  D --> E
  E -->|File Export Apollo text| F[.tmp/retrace-exports/maps/map.txt]
  F -->|exact-map-cli verify| G[.tmp/retrace-reports/map-exactness.json]
  H[原始场景 JSON] -->|真实 UI 从空白复刻 + Raw 模板合并| I[.tmp/draw-recipes/exported/scenarios/recipe.json]
  I -->|verify-retrace-exports| J[380/380 deep-equal]
  F --> K[record-exact WebM]
  I --> K
  K -->|convert-retrace-media| L[WebP + sidecar]
  L -->|build-retrace-gallery| M[docs/guide/retrace-gallery.md]
```

### 2.1 产物目录

| 路径                                                     | 内容                                                         | 来源                                                              |
| -------------------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------- |
| `.tmp/retrace-targets/<map>/base_map.txt`                | canonical 0.25 m 下采样目标（快照文件）                      | `tests/e2e/build-retrace-targets.spec.ts`                         |
| `.tmp/retrace-targets/<map>/target-report.json`          | 目标生成报告（点数前后、字节数、计数）                       | 同上                                                              |
| `.tmp/retrace-targets/<map>/draw.json`                   | tolerance 0 的绘制配方                                       | `exact-map-cli.mjs build-recipes`                                 |
| `.tmp/retrace-targets/<map>/target-meta.json`            | 目标元数据（投影、计数、drawable/degenerate）                | 同上                                                              |
| `.tmp/retrace-exports/maps/<map>.txt`                    | 快照后导出的 Apollo Map 文本                                 | `exact-retrace-maps.spec.ts` / `record-exact.spec.ts`             |
| `.tmp/retrace-exports/screenshots/<map>.png`             | 导出前视口截图（录制时关闭）                                 | 同上                                                              |
| `.tmp/retrace-reports/exact-maps/<map>.json`             | 单地图重绘报告（绘制/快照/导出耗时、计数）                   | 同上                                                              |
| `.tmp/retrace-reports/map-exactness.json`                | 地图精确性验证报告                                           | `exact-map-cli.mjs verify`                                        |
| `.tmp/draw-recipes/scenarios/manifest.json`              | 380 个场景配方清单（无 `.tmp` 时回退 fixture manifest）      | `build-scenario-recipes.mjs`                                      |
| `.tmp/draw-recipes/exported/scenarios/<recipeName>.json` | 场景导出 JSON                                                | `reproduce-scenarios-from-blank.spec.ts` / `record-exact.spec.ts` |
| `.tmp/retrace-videos-raw/<op>/<op>.webm` + `.json`       | 原始操作录屏（960×600 VP9 WebM）与元数据；本机保留，不入 git | `scripts/record-exact-videos.mjs`                                 |
| `.tmp/retrace-videos-raw/manifest.json`                  | 原始录屏汇总清单                                             | 同上                                                              |
| `docs/public/retrace-media/<op>.webp` + `.json`          | 动画 WebP 缩略图与 sidecar（提交到仓库）                     | `scripts/convert-retrace-media.mjs` / `pnpm media:retrace`        |
| `docs/guide/retrace-gallery.md`                          | 自动生成的画廊页（不要手改）                                 | `scripts/build-retrace-gallery.mjs` / `pnpm gallery:retrace`      |

`.tmp/` 已在 `.gitignore` 中；原始 WebM、目标与导出默认不提交。

## 3. 前置条件

- 在仓库根目录执行；脚本依赖 `esbuild`（`exact-map-cli.mjs` 会临时 bundle `scripts/exact/cli.ts` 到 `.tmp/exact-map-cli.mjs` 并在运行后删除）。
- Playwright Chromium 可用（`pnpm exec playwright install chromium`，容器/CI 用 `--with-deps`）。
- 准备预览服务：`pnpm build:web` 后跑 `pnpm exec vite preview --host 127.0.0.1 --port 4460 --strictPort`，或用 `PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port>` 复用已启动服务；`record-exact-videos.mjs` 在未给 `--base-url` 且端口无服务时，会在 `dist/index.html` 存在时自动启动预览（`--build` 可先构建）。
- 并行运行不同工作区时各自用独立端口/`--out`，避免共享预览与视频输出目录。
- 全程真实 UI：没有 store 直写；鼠标事件、文件选择器、投影对话框、下载 Blob 都走真实 UI 路径（下载用 E2E mock 捕获）。

## 4. 步骤一：用真实 Toolbox 生成 0.25 m 目标

目标不是离线脚本简化出来的，而是通过**真实 Toolbox UI** 产生的：

```bash
# 全部 16 张地图
BUILD_RETRACE_TARGET_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium

# 指定地图
BUILD_RETRACE_TARGET_MAP=demo,borregas_ave PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium
```

测试对每张地图（`tests/e2e/build-retrace-targets.spec.ts`）：

1. `File → Import Apollo Map`，用真实文件选择器提供 `assets/map_data/<map>/base_map.{bin,txt}`；
2. 若出现 **Choose Coordinate System**（无 Header 投影），用 `chooseProjection` 选择 fixture 的 `projection`；
3. 断言状态栏 `lane=N road=M` 与 fixture 计数一致；
4. `View → Toolbox`（`view:toolbox`），确认 `Tolerance (m) = 0.25`，点击 **Apply simplification**；
5. 断言结果条为 `Updated N entities, points A → B` 或 `No road or lane points to simplify`（失败/地图变更/只读都视为失败）；
6. `File → Export Apollo Map (.txt)`（导入过的地图不弹投影框），把 Blob 流式写入 `.tmp/retrace-targets/<map>/base_map.txt.tmp` 再原子 rename；
7. 写入 `target-report.json`，删除 `draw.json` / `target-meta.json`（旧配方失效），并断言导出包含 `header {`。

关键点：

- **无 Header 投影陷阱**：`Straight_Road_V1.0` / `ParkingLot_V1.0` / `Curve_Road_V1.0` / `Junction_V1.0` 的源文件没有 `Header.projection`，导入会弹投影对话框；目标生成与后续快照导入都要选 **Local ENU**（fixture `projection`），否则所有坐标与 Header 都会变。
- **`demo` Header 规范化**：源 `demo` 的 Header 声明了一个与坐标不符的 tmerc（会把坐标解到北极圈附近），`resolveImportProjection` 在导入时按原点经度回退为 **UTM 10N**；目标导出 Header 因此是 UTM 10N。这是预期结果，不是丢数据。
- **导出必须带 Header**：测试断言 `hasHeader === true`；无 Header 本地 ENU 地图在「导入未改投影」时导出保持无投影（由集成测试保护），两者都通过完整 protobuf 比较。

## 5. 步骤二：生成目标绘制配方

```bash
# 全部目标（或 --map demo,borregas_ave 选子集）
node scripts/exact-map-cli.mjs build-recipes

# 查看目标摘要（不重写配方时读 target-meta.json）
node scripts/exact-map-cli.mjs target-summary
```

`scripts/exact-map-cli.mjs` 是 `scripts/exact/cli.ts` 的 esbuild 包装；`scripts/exact/recipes.ts` 从**已经是 tolerance 0 的下采样目标**解码：

- 几何不再简化，只去掉连续重复点（`dropConsecutiveDuplicates`）；
- 每条 lane 保留，`points` 少于 2 个或长度 < 0.55 m 的标记 `degenerate: true`（真实鼠标点不出异点，由快照恢复）；
- `widthMeters` 从源宽度吸附到 `2.50–3.75` 预设，`sourceWidthMeters` 保留原值；`direction` / `laneType` / `turn` / `speedLimit` / `roadIndex` 记录供人类流程参考；
- 道路分组 `roads[].sections[][]` 用配方 lane 下标表示，并反填 `lane.roadIndex`；
- 多边形与线只生成绘制配方，不参与派生。

产物写入 `.tmp/retrace-targets/<map>/draw.json` 与 `target-meta.json`；日志形如：

```text
[exact-recipe] demo: lanes=1 (drawable=1, degenerate=0) roads=0 polygons=0 lines=1 bytes=122198 (…s)
```

CLI 选项（`scripts/exact/cli.ts`）：

| 选项                              | 默认                                      | 说明                                                  |
| --------------------------------- | ----------------------------------------- | ----------------------------------------------------- |
| `--map name[,name]` / `--map=...` | 全部目标                                  | 可重复；只处理指定地图，未知地图名报错并列出可用目标  |
| `--target-dir <dir>`              | `.tmp/retrace-targets`                    | 目标根目录                                            |
| `--export-dir <dir>`              | `.tmp/retrace-exports/maps`               | `verify` 读取 `<export-dir>/<map>.txt`                |
| `--report <file>`                 | `.tmp/retrace-reports/map-exactness.json` | `verify` 报告路径                                     |
| `--abs-epsilon <n>`               | `1e-5`                                    | 数值绝对容差                                          |
| `--rel-epsilon <n>`               | `1e-12`                                   | 数值相对容差                                          |
| `--max-diffs <n>`                 | `50`                                      | 报告中每张地图保留的 diff 条数上限（默认展示前 5 条） |
| 子命令                            | —                                         | `build-recipes` \| `verify` \| `target-summary`       |

`verify` 行为（`scripts/exact/cli.ts` + `scripts/exact/compare.ts`）：

- 发现 `--target-dir` 下所有包含 `base_map.txt` 的子目录（按名称排序）；
- 读取 `<target-dir>/<map>/base_map.txt` 与 `<export-dir>/<map>.txt`，缺失导出、解码异常都记为失败；
- `compareProtoTrees` 比较**全部内容**：header（包括 bytes 字段）、每个 repeated bucket 的长度与顺序、`editor_meta` 存在性、所有标量；type/缺失/多余/长度/bytes 差异直接计入 `diffs`，数值仅在 `max(absEpsilon, relEpsilon × max(|expected|, |actual|))` 内视为相等；
- 输出 `[map-verify] <map>: exact=<bool> diffs=<n> maxDelta=<n>`，失败时打印前 5 条路径；报告包含 `target`/`export` 的顶层计数、`hasHeader`、`hasEditorMeta`、`topLevelKeys`、`numericComparisons`、`leafComparisons`、`pathDiffs`；
- 有任一失败时退出码非 0。

## 6. 步骤三：地图精确复刻（绘制 → 快照 → 导出）

### 6.1 运行

```bash
# 全部 canonical 16 张 + 自动发现的额外目标目录（含 sunnyvale 分片）
EXACT_RETRACE_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium

# 指定地图
EXACT_RETRACE_MAP=demo,borregas_ave PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium
```

限制与调试开关：

- `EXACT_RETRACE_MAP` / `EXACT_RETRACE_ALL=1`：选择地图；都未设置时 spec 跳过并提示。
- 目标缺失（`draw.json` 或 `base_map.txt` 不存在）时该地图被 skip。
- `EXACT_MAP_DRAW_ONLY=<map>[,<map>]`：只绘制、不做快照/导出（用于 `sunnyvale` 分片；见 §6.4）。
- `DRAW_MAP_SKIP_SNAPSHOT=1`：调试用，跳过快照，按空白自建图导出（会弹 `Choose Coordinate System`）。
- 单地图测试超时 24 小时（超大图长任务）。

### 6.2 单个地图发生了什么（`tests/e2e/helpers/exactMapRetrace.ts`）

1. **空白工作区**：`installBlankDrawInit`（关闭 snap/grid）→ `openBlankWorkspace`；断言初始实体数为 0；`fitRecipe` 适配目标 bounds。
2. **快速真实绘制**：`drawGeometryFast`（`helpers/blankMapDraw.ts`）：
   - 打开工具栏 **keep tool** 开关（`draw-keep-tool-toggle`），让一次提交后自动重新武装同一工具；
   - lane 用 `Draw Bezier`（oneWay / count 1 / 宽度用第一个可绘制 lane 最近的预设），多边线按元素分组（每种元素只点一次工具），线状实体用 `Draw Polyline`；
   - 每个实体通过 `window.__amsE2E.map.project` 投影到屏幕，需要时逐实体 `fitBounds(maxZoom 22)`；用 `page.mouse.click` 真实点击锚点，再按 `Enter` 提交；
   - 相邻锚点 <5px 时等过双击窗口（600 ms）；提交后轮询 `status-entity-count` 增长；
   - 跳过 `<0.55 m` 的 `degenerate` lane；提交未注册的实体记入 `skipped.rejected`（由快照恢复），若当前工具停在 Draw 状态则按 `Esc` 取消草稿。
3. **应用精确快照**：`applyMapSnapshot` 打开 Toolbox → `toolbox-map-snapshot` → 在 `map-snapshot-file` 上传 `.tmp/retrace-targets/<map>/base_map.txt` → 等文件名回显 → 点 `map-snapshot-apply` → 轮询：若有 `map-snapshot-error` 则失败；若弹出 `Choose Coordinate System`（无 Header 目标）则用配方 `projection` 作答一次；等待对话框关闭、状态栏文件名变为 `base_map.txt`。
4. **导出**：`File → Export Apollo Map (.txt)`（`imported` 使用 cached base map，**不应**出现投影对话框）；读取下载 Blob 写入 `.tmp/retrace-exports/maps/<map>.txt`；保存截图与报告。
5. 断言：绘制后实体数 ≥ 成功绘制数；快照后实体数 ≥ 配方可绘制实体数；报告写入 `.tmp/retrace-reports/exact-maps/<map>.json`，其中 `snapshot.applied=true`、`export.bytes>0`。

> 空图/极小目标也能工作：`drawable.total` 为 0 时不画，直接快照并导出。`snapshot` 恢复的实体数远大于可绘制数，因为还包含 road、overlap 等派生实体。

### 6.3 地图结果（16/16 exact）

命令：`node scripts/exact-map-cli.mjs verify`；结果写入 `.tmp/retrace-reports/map-exactness.json`。

| 地图                         | exact | diffs | maxDelta | 数值比较数 |
| ---------------------------- | ----: | ----: | -------: | ---------: |
| `apollo_virtual_map`         |  true |     0 |  2.68e-9 |     78,856 |
| `borregas_ave`               |  true |     0 |  1.86e-9 |      6,282 |
| `Curve_Road_V1.0`            |  true |     0 | 4.26e-14 |     88,862 |
| `demo`                       |  true |     0 |  1.40e-9 |      3,203 |
| `Junction_V1.0`              |  true |     0 | 1.71e-13 |    246,151 |
| `ParkingLot_V1.0`            |  true |     0 | 3.54e-10 |     15,745 |
| `san_mateo`                  |  true |     0 |  2.79e-9 |  1,140,244 |
| `Straight_Road_V1.0`         |  true |     0 | 1.14e-13 |     36,456 |
| `sunnyvale`                  |  true |     0 |  2.79e-9 |  3,104,854 |
| `sunnyvale_big_loop`         |  true |     0 |  2.79e-9 |  4,453,116 |
| `sunnyvale_loop`             |  true |     0 |  2.79e-9 |  2,338,234 |
| `sunnyvale_with_two_offices` |  true |     0 |  2.79e-9 |  4,450,525 |
| `xh_2024_contest`            |  true |     0 |  1.86e-9 |    524,305 |
| `xh_2025_contest`            |  true |     0 |  1.86e-9 |    311,976 |
| `xh_2025_gs_contest`         |  true |     0 |  2.79e-9 |    149,254 |
| `Xh_2026_contest`            |  true |     0 |  1.86e-9 |    398,883 |

- 全部 16 张均为单页从空白绘制 + 快照 + 导出（`sunnyvale` 走分片流程）。
- 目标下采样前后实体计数一致（16/16）；其中 `xh_2025_gs_contest` 跳过 1 条退化 lane、`Xh_2026_contest` 8 条、`sunnyvale` 29 条，均由快照恢复。
- 分片执行后的完整报告还包含 `sunnyvale-s0..s7` 8 条记录（共 24 条），审计表见 [全量精确复刻结果](../audits/2026-12-25-exact-retrace-results.md)。

### 6.4 `sunnyvale` 8 分片流程与目标清理

`sunnyvale` 有 20,798 lane / 23,835 可绘制实体，单页真实鼠标绘制耗时过长（首轮估算 >4 小时），因此用 8 个并行分片：

1. 目标目录拆成 `.tmp/retrace-targets/sunnyvale-s0` … `sunnyvale-s7`：
   - 每个分片目录都包含 `draw.json`（实体子集配方，每个分片 2,977–2,983 个实体）+ `base_map.txt`（完整目标副本，满足 `checkExactTarget` 的可用性检查）；
   - 分片 0 负责快照与导出（快照后实体数 95,720，导出约 136 MB），分片 1–7 只绘制。
2. 并行触发（示意）：

```bash
# 分片 1–7 只绘制（不加载快照、不导出）
EXACT_MAP_DRAW_ONLY=sunnyvale-s1,sunnyvale-s2,sunnyvale-s3,sunnyvale-s4,sunnyvale-s5,sunnyvale-s6,sunnyvale-s7 \
EXACT_RETRACE_MAP=sunnyvale-s0,sunnyvale-s1,sunnyvale-s2,sunnyvale-s3,sunnyvale-s4,sunnyvale-s5,sunnyvale-s6,sunnyvale-s7 \
PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> \
  pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium --workers=8
```

实际执行时各分片可用独立预览端口/进程并行；最终汇总 8 个分片共绘制 **23,834 / 23,835** 个实体。

3. **1 个 `pncJunction` 提交未注册**：一个 26 点的 `pncJunction` 多边形在一次提交时未被实体计数观察到（记入 `skipped.rejected`），分片 0 的精确快照恢复了它；最终导出与完整目标 `diffs=0, maxDelta=2.79e-9`。
4. **验证前清理分片目标**：`exact-map-cli.mjs verify` 会扫描 `--target-dir` 下所有含 `base_map.txt` 的子目录。如果分片目录留在 `.tmp/retrace-targets/`，`verify` 会为 `sunnyvale-s1..s7` 查找 `.tmp/retrace-exports/maps/sunnyvale-s1.txt` 等导出文件；这些分片并没有导出，因此会报 `missing export` 失败。规范做法（任选其一）：
   - 验证 canonical 16 张前删除分片目录：`rm -rf .tmp/retrace-targets/sunnyvale-s*`；
   - 或者 `verify --map <16 个规范地图名>` 显式限定；
   - 或者把分片放在另一套 `--target-dir` 并用单独目录验证；
   - 若保留分片记录并希望它们也显示 exact，需要把 s0 的完整导出复制/复用到对应分片导出名（审计报告中的 24 条记录就是这样把分片映射到完整 `sunnyvale` 目标/导出的）。

### 6.5 真实 UI 键盘与快捷键使用

E2E 全程使用真实鼠标 + 键盘（没有直接写 store 或伪造键盘事件）：

- 绘制提交：`Enter`（`drawGeometryFast` 每次点击完锚点后按 `Enter`）；取消当前草稿/退出绘制态：`Esc`；撤销：`Cmd/Ctrl+Z`；
- 场景 Raw JSON 编辑器：`Cmd/Ctrl+A` / `Cmd/Ctrl+C` / `Cmd/Ctrl+V`（剪贴板粘贴大 JSON，`locator.fill` 作回退）；
- 工具栏 keep-tool（sticky draw）开关：`draw-keep-tool-toggle`，提交后自动重新武装同一绘制工具，让连续实体按元素批量绘制；
- 应用快捷键（Action Registry）：Drawing 绘制工具 `B/P/A/R/G`、选择/连接/边界 `H/C/V`、导出 `⌘S/⇧⌘S`、命令面板 `⌘K`；Scene 模式 `V/1-5/T/S/E/W` 工具与 `Space`/方向键/`Home`/`End` 播放；
- **没有快捷键**：Toolbox 面板、Apply simplification、Apply exact map snapshot…（`toolbox-map-snapshot`）、快照对话框操作、图层树 lane→section 拖拽。E2E 对这些步骤通过真实点击按钮/菜单/文件选择器完成。

完整快捷键表（含 Scene 模式与上下文键）见 [快捷键参考](./shortcuts.md)。

## 7. 步骤四：场景精确复刻与验证

### 7.1 配方与运行

场景配方来自 `node scripts/build-scenario-recipes.mjs`（或仓库内 fixture `tests/e2e/fixtures/draw-recipes/scenarios/`）。真实 UI 从空白复刻的核心 helper 是 `tests/e2e/helpers/scenarioReplay.ts`；录制驱动在 `tests/e2e/record-exact.spec.ts`（`RECORD_EXACT=1`）。

```bash
# 单条/代表场景（已有代表 E2E）
pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts --project=chromium

# 全量 380 个场景：通过录制脚本（真实 UI + 视频 + 严格 diff）
node scripts/record-exact-videos.mjs --maps none --scenarios all --workers 10
```

### 7.2 模板合并与严格深比较（`scenarioReplay.ts`）

从空白工作区放置/编辑实体后，场景的未建模字段通过 **source template merge** 还原，而不是手写每个字段：

1. `loadScenarioSourceRaw(recipe)` 读取 recipe 指向的**原始 source JSON**；
2. `buildSourceTemplateForRecipe` 解析出 `expectedRaw` 与 `expectedDoc`（把实体/事件/灯的顺序按 recipe 对齐、裁剪到 recipe 引用的集合，保留原始数组顺序与所有未建模字段）；
3. UI 编写的模型（ego / obstacles / trafficLights / format）通过 `modeledScenarioView` 与源模型比较（忽略 `uid`/`ref`），`normalizeUiDocAgainstSource` 只处理已知表示差异（默认 heading 0 但源省略键、空 OpenSCENARIO 默认 `startVelocity=0`、classic 单顶点 TRACKED 的 moving 标志、`triggerType=NA` 时隐藏的 `triggerValue`）；
4. `buildMergedScenarioDoc` 以 `structuredClone(expectedRaw)` 为模板，把 UI 模型的 `ego`/障碍/红绿灯（保留源 `uid`/`ref`）合并进去，`serializeScenario` 后应用 `recipe.meta` 与 `rawExtras`；
5. 在 Raw 编辑器**应用前**断言 `authoredModelDiffs=[]` 且 `mergeDiffs=[]`；随后把补丁 JSON 粘贴/填入 Raw 编辑器并 Apply（真实 UI 路径，含剪贴板粘贴大 JSON 回退）；
6. 导出后断言：
   - `semanticDiffs = diffScenarioSemantics(recipe, exported)`（归一化语义）；
   - `rawExtraDiffs = diffScenarioRawExtras(recipe, exported)`（raw extras 恢复）；
   - `jsonDiffs = diffScenarioJson(expectedRaw, exported)`（**严格深比较**，key 顺序/格式忽略，数组顺序严格，数值 `abs 1e-6 / rel 1e-12`）；
   - 以及 `authoredModelDiffs`、`mergeDiffs` 均为 0。

因此导出 JSON 与原始 source JSON 是递归等价的（不是「只比较归一化语义」）。`scenarioJsonDiff.ts` 的 `diffScenarioJson` 默认容差为 `1e-6` / `1e-12`。

### 7.3 离线复检 380 个导出

`tests/e2e/verify-retrace-exports.spec.ts` 不驱动 UI，只读导出目录：

```bash
RETRACE_EXPORT_DIR=.tmp/draw-recipes/exported/scenarios \
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/verify-retrace-exports.spec.ts --project=chromium
```

- 读取 `manifest.json` 的全部场景，逐个检查导出文件存在、JSON 合法、`loadScenarioSourceRaw(recipe)` 可读；
- 同时计算 `diffScenarioSemantics`、`diffScenarioRawExtras`、`diffScenarioJson(sourceRaw, parsed)`；任一非空即记为 failure；
- 日志：`[verify-exports] dir=... verified=380/380 failures=0`；测试断言 `failures=[]` 且 `verified === manifest.length`（380）。
- 该 spec 文件默认使用 `RETRACE_EXPORT_DIR` 或 `.tmp/draw-recipes/exported/scenarios`；导出目录不存在时整组 skip。

### 7.4 结果

- **380/380 场景导出与原始 source JSON 深比较 0 diff**：`verified=380/380 failures=0`（1 passed, 2.5s，见审计 §5）。
- 380 个场景全部经真实 UI 从空白复刻（ego/障碍物/红绿灯/轨迹/事件 + Raw 模板补全）并全部录屏通过（`380 passed`，含 resume 分片）。
- 模板合并的 `jsonDiffs` / `authoredModelDiffs` / `mergeDiffs` / `semanticDiffs` / `rawExtraDiffs` 全部为 0，覆盖了之前归一化模型之外的 `rawExtras` 与 per-entity 原字段（如 OS `scenarioObject.describe`、classic `startTime/description/nearCrosswalk` 等）。

## 8. 步骤五：录制全部操作、转 WebP、生成画廊

### 8.1 录制入口（`scripts/record-exact-videos.mjs`）

`record-exact-videos.mjs` 是对 `tests/e2e/record-exact.spec.ts` 的封装：解析选择、确保预览服务、设置 `RECORD_EXACT*` 环境变量、按 `--workers` 并行跑 Playwright、扫描输出并写 `manifest.json`。

```bash
# 先看可用地图/场景与目标是否就绪
node scripts/record-exact-videos.mjs --list

# 全量：地图与场景分开跑（审计使用）
node scripts/record-exact-videos.mjs --maps all --scenarios none --workers 8
node scripts/record-exact-videos.mjs --maps none --scenarios all --workers 10

# 单个/少量操作；--resume 跳过已有 WebM；--out 指定输出根
node scripts/record-exact-videos.mjs --maps demo --scenarios none --port 4401
node scripts/record-exact-videos.mjs --maps none --scenarios 665f4cd8d151dbe34bb51fc9__643e932deebb29325678d3ca
node scripts/record-exact-videos.mjs --maps all --scenarios all --workers 3 --resume --out .tmp/retrace-videos-raw
```

脚本选项（`--help` 为准）：

| 选项                            | 默认                                                    | 说明                                                             |
| ------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------- |
| `--maps <all\|list\|none>`      | 未给 `--scenarios` 时为 `all`，否则 `none`              | 地图名（可带 `map-` 前缀），逗号/空格分隔                        |
| `--scenarios <all\|list\|none>` | 未给 `--maps` 时为 `all`，否则 `none`                   | 场景 recipe id（`<setId>__<scenarioId>`），可带 `scenario-` 前缀 |
| `--out <dir>`                   | `.tmp/retrace-videos-raw`                               | 输出根（相对仓库根或绝对路径）                                   |
| `--port <n>`                    | `4173`                                                  | 未给 base URL 时用于探测/自动启动 `vite preview` 的端口          |
| `--base-url <url>`              | 环境 `PLAYWRIGHT_BASE_URL` 或 `http://127.0.0.1:<port>` | 复用已运行服务；不可达直接报错                                   |
| `--workers <n>`                 | `1`（1–64）                                             | Playwright workers；每个操作独立文件，可并行                     |
| `--resume`                      | 关                                                      | 跳过已存在 `<op>/<op>.webm` 的操作                               |
| `--build`                       | 关                                                      | 自动启动预览前先 `pnpm build:web`                                |
| `--reporter <name>`             | `line`                                                  | Playwright reporter                                              |
| `--list`                        | —                                                       | 打印地图/场景及目标就绪状态后退出                                |

直接调用 spec 的环境变量（脚本会设置）：

| 环境变量                 | 默认                      | 作用                                                   |
| ------------------------ | ------------------------- | ------------------------------------------------------ |
| `RECORD_EXACT`           | 未设置                    | 必须为 `1` 才启用录制；否则整份 spec skip              |
| `RECORD_EXACT_MAPS`      | 两者都未设时 `all`        | `all` / `none` / 逗号地图名；只设场景时此值视为 `none` |
| `RECORD_EXACT_SCENARIOS` | 两者都未设时 `all`        | `all` / `none` / 逗号 recipe 名                        |
| `RECORD_EXACT_OUT`       | `.tmp/retrace-videos-raw` | 输出根                                                 |
| `RECORD_EXACT_RESUME`    | 未设置                    | `1` 跳过已有 WebM                                      |

录制内容：

- **地图**：`runExactMapRetrace`（空白绘制 + 快照 + 导出），断言 `passed === true`，视频文件 960×600；报告 `drawn`、`snapshot`、`exportBytes`、耗时等写入 `<op>.json`。
- **场景**：`authorScenarioFromRecipe`（空白真实 UI 复刻 + 模板合并 + 严格 diff），断言每个 diff 数组为空；`diff` 元数据记录各 diff 计数与详情。
- 每个操作写 `.tmp/retrace-videos-raw/<op>/<op>.webm` 与 `<op>.json`，根目录 `manifest.json` 汇总所有现有视频（`operations` 数组含 `name/kind/map/scenario/status/durationMs/steps/recipe/export/diff/result/error/video/files`）；测试结束（含失败）先关闭上下文再保存视频。
- 每次 Playwright 使用独立 `--output` 目录 `.tmp/playwright-exact-results/<runId>/`，成功时清理。
- 录像默认在 `.tmp/retrace-videos-raw/`（本机保留，不入 git）；本机 Mac 也曾同步一份（审计口径）。

### 8.2 转动画 WebP（`pnpm media:retrace`）

```bash
pnpm media:retrace
# 等价：node scripts/convert-retrace-media.mjs
node scripts/convert-retrace-media.mjs --only map-demo,scenario-665f4cd8... --force --jobs 4
```

`scripts/convert-retrace-media.mjs`：

- 输入 `.tmp/retrace-videos-raw/<op>/<op>.webm` + `<op>.json`（也支持根 `manifest.json`）；用 `ffprobe` 取时长/分辨率/帧率，失败回退元数据 `durationMs`；
- **短片**（原始 ≤ `--max-seconds`，默认 12s）保留原时长，最高 `--fps-max`（默认 10）fps；
- **长片**压缩为约 12s 的延时（最多 `maxSeconds × 8` 帧，以 ≤8 fps 播放）；
- 输出 480×300（`--width` 默认 480，保持纵横比不放大）、`--quality 45`、`-loop 0`；
- 主编码器 `ffmpeg -c:v libwebp_anim`；ffmpeg 无 WebP 编码器时回退「ffmpeg 抽帧 + `img2webp`」；都不可用时报错；
- 可断点续跑（输出比源 WebM 新则跳过），`--force` / `--only` / `--jobs`（默认 8）/ `--allow-failures`；
- 输出 `docs/public/retrace-media/<op>.webp` + `<op>.json` sidecar（宽高、字节、fps、缩略/原始时长、是否 time-lapse、原始路径、源元数据）。

本次结果：**403/403 全部转换成功**（`libwebp_anim`，480×300），WebP 合计 **35.45 MB**（sidecar 另计约 38 MB）。

### 8.3 生成画廊（`pnpm gallery:retrace`）

```bash
pnpm gallery:retrace
# 或显式指定验证报告
node scripts/build-retrace-gallery.mjs --verification .tmp/retrace-reports/map-exactness.json
```

- 读取原始元数据、WebP sidecar 与验证报告（默认自动发现 `.tmp/retrace-reports/*-exactness*.json` / `verification.json`，可用 `--verification` 指定、`--no-verification` 关闭）；
- 写 `docs/guide/retrace-gallery.md`（生成页 5,302 行，含 403 个条目、总览、精确性验证、按地图/场景集分组，内嵌 `/retrace-media/<op>.webp`）；
- 本次画廊：操作 403（地图 23 = 15 张常规地图 + 8 个 `sunnyvale` 分片；场景 380）；缩略图 403/403；原始合计 13h35m → 缩略 1h16m；地图 23/23 pass、场景 380/380 pass；
- 页面由脚本维护，不要手改；改元数据/视频后重跑转换与画廊即可。

### 8.4 录屏统计（2026-12-25）

| 项               |                                                                                        数值 |
| ---------------- | ------------------------------------------------------------------------------------------: |
| 原始 WebM 数量   |                                      **403**（380 场景 + 15 常规地图 + 8 `sunnyvale` 分片） |
| 原始分辨率/编码  |                                                                           960×600，VP9 WebM |
| 原始大小/总时长  |                                                               约 **2.9 GB** / 约 **13h35m** |
| 原始位置         |     本机 `.tmp/retrace-videos-raw/<op>/<op>.webm` + `<op>.json` + `manifest.json`，不入 git |
| WebP 数量/成功率 |                                                                     403/403，`libwebp_anim` |
| WebP 分辨率/大小 |                                              480×300，合计 **35.45 MB**（sidecar 约 38 MB） |
| WebP 位置        |                                         `docs/public/retrace-media/<op>.webp` + `<op>.json` |
| 画廊             | [retrace-gallery](./retrace-gallery.md)（403 条目，5302 行；地图 23/23、场景 380/380 pass） |

## 9. 一键复现顺序（审计口径）

```bash
# 0) 构建 + 预览（端口按实际改）
pnpm build:web
pnpm exec vite preview --host 127.0.0.1 --port 4460 --strictPort &

# 1) 真实 UI 生成 0.25 m 下采样目标
BUILD_RETRACE_TARGET_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium

# 2) 生成目标绘制配方
node scripts/exact-map-cli.mjs build-recipes

# 3) 录制/重绘全部地图与场景（地图、场景分开；可按需加 --resume）
node scripts/record-exact-videos.mjs --maps all --scenarios none --workers 8
node scripts/record-exact-videos.mjs --maps none --scenarios all --workers 10

# 4) 精确比对（导出 vs downsampled target；场景 vs 原始 source JSON）
node scripts/exact-map-cli.mjs verify
RETRACE_EXPORT_DIR=.tmp/draw-recipes/exported/scenarios \
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/verify-retrace-exports.spec.ts --project=chromium

# 5) 转 WebP + 生成画廊
pnpm media:retrace
pnpm gallery:retrace
```

若跳过录制、只做地图重绘：

```bash
EXACT_RETRACE_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium
```

## 10. 踩坑与验收清单

| 检查项                                | 说明                                                                                                                                                                                               |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| canonical target 是否来自真实 Toolbox | 目标必须由 `build-retrace-targets.spec.ts` 经真实 Toolbox 0.25 m 下采样导出；不要用离线脚本重造，否则与 UI 语义不一致                                                                              |
| 目标配方是否最新                      | 重新生成 `base_map.txt` 会删除旧 `draw.json`/`target-meta.json`，必须重跑 `build-recipes`                                                                                                          |
| 无 Header 投影                        | 目标生成/快照导入都要在 `Choose Coordinate System` 选对 Local ENU；E2E 检测原生 `<dialog>`（没有 `role="dialog"`）里的 `Choose Coordinate System` 文本                                             |
| `demo` Header                         | 导入时 tmerc 被修正为 UTM 10N，目标 Header 即 UTM 10N；期望与原始 tmerc 不同                                                                                                                       |
| 极小 lane / 被拒实体                  | `<0.55 m` 标 `degenerate` 跳过；提交未注册的实体也跳过，均由快照恢复——不要把它们当成失败，除非快照后实体数不足                                                                                     |
| 快照导出                              | 导入过的快照导出不再弹投影对话框；若出现投影框，说明快照未生效或走的是 debug 路径                                                                                                                  |
| `editor_meta`                         | 未编辑导入导出无 `editor_meta`；验证会比较存在性，不要手改导出的 `editor_meta`                                                                                                                     |
| `sunnyvale` 分片                      | 用 `EXACT_MAP_DRAW_ONLY` 让 s1–s7 只绘制；s0 负责快照/导出；验证 canonical 16 张前清理 `.tmp/retrace-targets/sunnyvale-s*` 或用 `--map` 限定                                                       |
| `pncJunction` 恢复                    | `sunnyvale` 分片 0 有 1 个 26 点 `pncJunction` 提交未注册，由快照恢复；最终 23,834/23,835 绘制 + 精确目标一致                                                                                      |
| 场景 diff 语义                        | `jsonDiffs=0` 才代表与原始 source JSON 严格深等价；`semanticDiffs=0` 单独不足                                                                                                                      |
| Raw 模板合并                          | 原始 JSON 作为模板保留未建模字段与数组顺序；`authoredModelDiffs` / `mergeDiffs` 必须为空后再 Apply                                                                                                 |
| 验证前导出齐全                        | `verify` 缺导出即失败；`verify-retrace-exports` 缺任一 manifest 导出也失败；跑之前确认 `.tmp/retrace-exports/maps/` 与 `.tmp/draw-recipes/exported/scenarios/` 完整                                |
| 录屏体积                              | 原始 WebM 约 2.9 GB、总时长 13h35m，只放本机 `.tmp/retrace-videos-raw`；提交仓库的只有 35.45 MB 的 WebP 与 sidecar                                                                                 |
| 画廊验证报告                          | 画廊的精确性来自原始元数据 diff 字段与 `--verification` 报告；换报告后重跑 `gallery:retrace`                                                                                                       |
| 快捷键                                | 真实鼠标点击是瓶颈；应用快捷键（绘制 `B/P/A/R/G`、`H/C/V`，场景 `V/1-5/T/S/E/W`、`Space`/方向键/`Home`/`End`、`⌘S/⇧⌘S`、`⌘K`）见 [快捷键参考](./shortcuts.md)；snapshot/Toolbox/道路拖拽没有快捷键 |

## 11. 相关文档

- [Toolbox 下采样与精确地图快照](./map-snapshot-and-downsampling.md)
- [从空白手绘官方地图（0.25 m 下采样）](./draw-map-from-blank.md)
- [从空白复刻场景（全部场景集）](./reproduce-scenarios-from-blank.md)
- [操作录屏（每个操作一段视频）](./operation-videos.md)
- [操作录屏画廊（全部脚本）](./retrace-gallery.md)
- [快捷键参考](./shortcuts.md)
- [全量精确复刻结果（2026-12-25，审计）](../audits/2026-12-25-exact-retrace-results.md)
- [第一轮几何级重绘结果（2026-12-25）](../audits/2026-12-25-blank-retrace-results.md)
- [精确复刻流水线（架构）](../architecture/exact-retrace-pipeline.md)
- [`exact-map-cli` 参考](../reference/exact-map-cli.md)
- [复刻脚本参考](../reference/retrace-scripts.md)
- [MapSnapshotDialog（API）](../api/components/map-snapshot-dialog.md)
- [Toolbox geometry tools（API）](../api/core/toolbox-geometry-tools.md)
