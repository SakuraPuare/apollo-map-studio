---
title: 精确复刻流水线
description: 从空白工作区用真实 UI 精确复刻 0.25 m 地图与场景的端到端架构：canonical 目标生成、preserveDerived 不变量、绘制配方、快速真实绘制、snapshot 恢复、严格比较、场景源模板合并、sunnyvale 分片与录屏/WebP 流水线。
---

# 精确复刻流水线

本页解释「从空白工作区用真实 UI 重画一张地图/一个场景，最终与原目标逐字段相等」背后的
工程架构与不变量。目标不是只看起来像，而是导出与目标解码后的对象树 **0 diff**（仅浮点数
在极小容差内）。结果与实测数字见
[全量精确复刻结果（2026-12-25）](../audits/2026-12-25-exact-retrace-results.md)，
操作指南见 [精确复刻与校验](../guide/exact-retrace-and-verification.md)。

## 1. 总览

```mermaid
flowchart TB
  subgraph Target["1. 目标生成（真实 UI）"]
    SRC[原始 base_map.bin/txt] --> IMPORT[真实 File 选择器导入]
    IMPORT --> TB[Toolbox: tolerance 0.25<br/>Apply simplification]
    TB --> EXPORT1[File → Export Apollo Map .txt]
    EXPORT1 --> BASE[.tmp/retrace-targets/&lt;map&gt;/base_map.txt<br/>+ target-report.json]
  end

  subgraph Recipe["2. 目标派生"]
    BASE --> CLI1[exact-map-cli build-recipes]
    CLI1 --> DRAW[draw.json + target-meta.json]
  end

  subgraph MapRetrace["3. 地图复刻（真实 UI）"]
    DRAW --> BLANK[空白工作区]
    BLANK --> FAST[drawGeometryFast<br/>sticky draw + 真实鼠标 + Enter]
    FAST --> SNAP[Toolbox → Map snapshot<br/>载入 base_map.txt]
    SNAP --> EXPORT2[File → Export Apollo Map .txt]
    EXPORT2 --> OUTMAP[.tmp/retrace-exports/maps/&lt;map&gt;.txt]
  end

  subgraph VerifyMap["4. 严格校验"]
    OUTMAP --> CLI2[exact-map-cli verify<br/>compareProtoTrees]
    BASE --> CLI2
    CLI2 --> REPORT[.tmp/retrace-reports/map-exactness.json]
  end

  subgraph Scenario["场景流水线"]
    SREC[场景 recipe] --> AUTHOR[真实 UI 编组：ego/障碍/灯/Raw JSON]
    AUTHOR --> PATCH[源 JSON 模板合并<br/>buildScenarioRawPatch]
    PATCH --> EXPORT3[File → Export Scenario]
    EXPORT3 --> OUTSCN[.tmp/draw-recipes/exported/scenarios/&lt;name&gt;.json]
    OUTSCN --> DIFF[diffScenarioSemantics / RawExtras / Json<br/>+ authoredModel / merge]
    SRCJSON[原始 source JSON] --> PATCH
    SRCJSON --> DIFF
  end

  subgraph Media["5. 录屏 / WebP / 画廊"]
    REC[record-exact-videos.mjs] --> RAW[.tmp/retrace-videos-raw]
    RAW --> CONV[convert-retrace-media.mjs] --> WEBP[docs/public/retrace-media]
    WEBP --> GAL[build-retrace-gallery.mjs] --> GALLERY[docs/guide/retrace-gallery.md]
    REPORT --> GAL
  end

  OUTMAP -. 录制.-> REC
  OUTSCN -. 录制.-> REC
```

流水线由两组独立但共享 `exact/` 工具的证明组成：

1. **地图**：`canonical 0.25 m 目标` → tolerance=0 绘制配方 → 真实 UI 粗绘 → 精确 snapshot →
   导出 → 解码树严格深比较（目标与导出）。
2. **场景**：场景 recipe + 原始 source JSON → 真实 UI 逐实体编组 → 以源 JSON 为结构模板合并
   UI 编写值 → 导出 → 语义 + raw extras + 源 JSON 深比较（`abs 1e-6 / rel 1e-12`）。

关键设计：**真实 UI 负责「做过一遍」**（鼠标点击、表单、菜单、对话框可被录制与验证），
**snapshot/Raw JSON 编辑器负责「恢复精确数据」**（ID、道路分组、拓扑、overlap、属性、
未建模字段），两者之间用严格比较器证明没有静默丢失。

## 2. Canonical 0.25 m 目标（真实 Toolbox UI）

目标构建由 `tests/e2e/build-retrace-targets.spec.ts` 完成，唯一目标是
`.tmp/retrace-targets/<map>/{base_map.txt, target-report.json}`。

- **选择**：`BUILD_RETRACE_TARGET_ALL=1` 选全部 16 个 fixture 地图，或
  `BUILD_RETRACE_TARGET_MAP=map1,map2` 选子集；都没有时 test 被 skip（不报错）。
  fixture 元数据来自 `tests/e2e/fixtures/draw-recipes/maps/*.json`（`loadFixtureMapMetas`）。
- **导入**：`setRealFilePicker(page, true)` + `page.waitForEvent('filechooser')` +
  `File → Import Apollo...`，让大 `.bin`/`.txt` 从磁盘直接由真实选择器读入，不经过 CDP 传字节。
- **投影**：无 header 的地图导入时会弹出 `Choose Coordinate System` 对话框，按 fixture 的
  `projection` 选择（`chooseProjection`）。
- **等待导入完成**：状态栏文件名等于源文件名，且显示 `lane=<n> road=<n>`。
- **Toolbox**：通过 `View` 菜单的 `[data-action-id="view:toolbox"]` 打开面板；容差输入框
  `input[type="number"][aria-label="Tolerance (m)"]` 确保为默认 `0.25`；等 `Points` 指标 > 0、
  `Apply simplification` 可点击后点击。
- **结果判定**：等待结果文本匹配
  `Updated [\d,]+ entities, points [\d,]+ → [\d,]+`（或
  `No road or lane points to simplify`）；`Tool execution failed` / `Map changed` /
  `Editing temporarily unavailable` 直接抛错。记录简化前后点数与更新时间。
- **导出**：`File → Export Apollo Map (.txt)`；导入地图带缓存投影/header，因此不出现投影对话框。
  下载 blob 由 `readBlobTextToFile` 以 4 MiB 分块 + base64 流式写入 `base_map.txt.tmp`，同时按行
  统计顶层 `field {` 块（`raw`、`counts`、`hasHeader`、`hasEditorMeta`），校验写入字节数等于
  blob 大小后 rename 为 `base_map.txt`。
- **失效处理**：重新生成目标会删除旧 `draw.json` 与 `target-meta.json`，强制重跑
  `exact-map-cli build-recipes`，避免配方与目标不一致。
- **报告**：写 `target-report.json`（字段见 [exact-map-cli 参考](../reference/exact-map-cli.md)）。
  spec 断言导出含 `header` 块；日志对比源与目标实体计数（历史 16/16 一致）。
- **超时**：单测 2 h；导入/简化等待最长 10 min。属于长耗时操作，遵循
  [长耗时操作设计规范](./long-running-tasks.md) 的进度/可取消约定（Toolbox 自身用
  `useTaskProgressStore` 汇报进度）。

### 2.1 preserveDerived：下采样只减点，不重算派生

这是精确复刻成立的核心不变量。

**问题**：旧行为下 Toolbox simplify 把 lane/road 曲线做 RDP 简化后，会触发常规批量写回
`applyMapMutationAsync`，重算 lane 边界/采样、拓扑、overlap、road boundary——这些派生字段即使
点集未变也可能按新几何重算，导致目标与原始在地图计数、ID、道路分组、拓扑、overlap 上漂移，
与原始地图不再「仅几何下采样」的对应关系。

**修法**：

1. `src/core/toolbox/geometryTools.ts` 的 `simplifyLane` 只简化 `centralCurve`、
   `leftBoundary.curve`、`rightBoundary.curve`，保留 `leftSamples` / `rightSamples` /
   `topology` 等字段原样返回；`simplifyRoad` 只简化 section 边界外环/孔洞的点，不重建 road 结构。
   `simplifyCurve` / `simplifySegment` 在段变化时更新该段的 `startPosition`、`length`、`heading`、
   `s`（以及后续段已变更时的累计 `s`），但不再派生 lane 边界或采样。
2. `src/components/layout/panels/ToolboxPanel.tsx` 的 `runSimplify` 在
   `simplifyRoadGeometryAsync` 之后调用
   `useMapStore.getState().applyEntitiesAsync(result.changes, { preserveDerived: true, onProgress })`。
3. `src/store/mapStore.ts` 的 `applyEntitiesAsync(..., { preserveDerived: true })`：
   - 先 `prepareEntityBatch` 计算 upserts 与去重；
   - **直接**把 upserts 写入 `new Map(current)` 并 `set({ entities })`；
   - 然后 `resetSharedSpatialIndex()`、`clearLaneArcLengthCache()`、`resetLaneTopologyCache()`；
   - **跳过** `applyMapMutationAsync`，因此不跑 derive 管线（拓扑/overlap/road-boundary 重算）。
   - 普通 `applyEntitiesAsync`（无 `preserveDerived`）仍走异步 mutation 管线，并在提交前检查
     `get().entities !== current` 返回 `'stale'`。

不变量：**Toolbox 下采样只改变 lane/road 曲线点数与必要段元数据，实体集合、ID、拓扑、overlap、
采样宽度、属性与道路分组保持不变**。因此下采样目标与原图实体计数一致（历史 16/16 一致），
后续对「导出 vs 下采样目标」的 0 diff 比较才有意义。

> 其他调用 `applyEntitiesAsync` 的 Toolbox 操作（`runRederive` / `runOverlap`）不传
> `preserveDerived`，保持原有重算语义；不要把 `preserveDerived` 当成全局默认。

## 3. 目标配方（`draw.json`）与目标统计

`scripts/exact/recipes.ts` 把已下采样目标转成 tolerance=0 的粗绘配方，供
`exactMapRetrace` 的真实 UI 绘制使用：

- `buildTargetRecipe(name, targetFileAbs)` 读取 `base_map.txt`，`decodeMapText` 解码，
  调 `buildTargetRecipeFromDecoded`；
- 投影：优先 header 的 PROJ 字符串（`readHeaderProjString` + `resolveImportProjection`），
  无 header 用 `sampleMapPointCoordinates` + `suggestProjectionForHeaderlessMap`；
- `apolloMapToLonLat(decoded, projection, { inPlace: true })` → `apolloMapToEntities`；
- lane：取 centralCurve 全部点，**仅去连续重复点**（与 tolerance=0 的 `extractMapRecipe` 一致，
  不再次简化）；宽度由左右采样平均值得到并吸附到 6 个预设值（仅用于绘制视觉，snapshot 恢复真实宽度）；
  估算 lane 长度 < 0.55 m 或点数 < 2 标 `degenerate: true`；
- road：把 `section.laneIds` 映射到 `lanes` 索引（经 `oldToNewLaneIndex`），保留 `junctionId`；
- polygon：`junction / pncJunction / parkingSpace / crosswalk / clearArea / area`，去连续重复点、
  去闭合末点，`parkingSpace` 至少 4 点、其他至少 3 点；
- line：`signal / stopSign / yieldSign / speedBump / barrierGate`，取 `stopLines` 或 `position`
  的第一条 curve，去连续重复点，至少 2 点；
- 写出 `bounds`（经纬度包围盒）、`counts`（按实体类型）、`stats`（源/配方点数）、
  `toleranceMeters: 0`、`targetFile` 相对路径。

`exactMapRetrace.ts` 的 `loadExactTarget` 读 `draw.json` 并归一化为 `MapDrawRecipe`：
`degenerate` 保留、`roadCount` 取 `raw.roads.length`、`counts`/`bounds` 缺失时从几何派生，
`summarizeFastDrawable` 计算可绘数量、退化 lane 数与 unsupported 列表。**绘制配方只是
「让真实 UI 有活干」的粗几何**：坐标来自低保真屏幕像素、宽度取预设、道路/属性/拓扑并不在绘制阶段
重现；这些全部由下一步的精确 snapshot 恢复。

## 4. 快速真实 UI 绘制 + sticky draw

实现位于 `tests/e2e/helpers/blankMapDraw.ts` 的 `drawGeometryFast`（保留旧的
`drawRecipeGeometry` 逐点路径作对照/其他测试使用）。

1. **空白初始化**：`installBlankDrawInit` 通过 `addInitScript` 关闭 snap/grid、重置视图中心与
   lane 默认值；`openBlankWorkspace` 打开 `/`，确认 `status-app-mode=Drawing`、
   `status-entity-count=0` 且 MapLibre canvas 尺寸 > 100（布局竞态时 reload 一次兜底）。
   `fitRecipe` 以 `recipe.bounds` 调 `map.fitBounds(..., { padding: 40, animate: false, maxZoom: 19 })`。
2. **sticky draw**：打开 `draw-keep-tool-toggle`（`aria-pressed=true`），提交一个实体后工具保持
   激活，不必每实体重新点工具。
3. **按元素批处理**：
   - lane：点 `element-lane` → 设 `direction=oneWay`、`count=1`、宽度取首个 lane 预设 → 点
     `draw-tool-lane-drawBezier`（状态栏模式 `Draw: Bezier`）；
   - polygon：按 `element` 分组，每组切一次 `element-<el>` + `draw-tool-<el>-drawPolygon`
     （`Draw: Polygon`）；
   - line：按 `element` 分组，切 `draw-tool-<el>-drawPolyline`（`Draw: Polyline`）。
4. **逐实体绘制** `drawFastEntity`：
   - `projectFastEntity` 用 `window.__amsE2E.map.project` 把经纬度投到屏幕；若任一点落在画布边距外，
     或实体屏幕跨度 < 140 px / > 700 px，则 `fitBounds(bbox + 15% padding, { padding: 70, animate: false, maxZoom: 22 })`
     后重新投影（MapLibre `jumpTo` 同步生效，默认不等待额外帧）；
   - 若状态栏模式不是期望模式（提交后 DOM 还没刷新，或 Escape 取消后工具条元素被清空），先等一帧，
     仍不一致则重新点元素与工具；
   - **真实鼠标** `page.mouse.click` 逐锚点点击；Chrome 会把距离/时间过近的点击标成 `detail>=2`
     且绘制输入忽略它，因此相邻点 < 5 px 时等待到距上次点击 560 ms 再点；
   - 按 `Enter` 提交；用 `waitForFunction` 轮询 `status-entity-count` 增加（`polling: 'raf'`，默认
     2 s 超时）确认提交；未增加时尝试 `Escape` 取消草稿并记为 `rejected`（含 mode/计数/点数原因）。
5. **统计**：返回 `drawn { lanes, polygons, lines, total }`、`skipped { degenerateLanes,
unsupported, rejected }`、`timings { totalMs, setupMs, drawMs, laneMs, polygonMs, lineMs,
framedEntities, closePointWaits, entitiesAttempted, entitiesDrawn, msPerEntity, entitiesPerSecond }`。

设计取舍：精确几何由 snapshot 还原，所以绘制阶段不做重试、不追求点坐标与宽度精确；不可绘的极小 lane
（<0.55 m）与不支持的 element 直接记录跳过，不阻塞整体流程；每实体取景只在必要时才做，减少
MapLibre 相机变化开销；工具切换已按元素合并。

`runExactMapRetrace` 在绘制后做两个健全性断言：初始实体数必须为 0；绘制后状态栏计数不得小于
`drawn.total`。然后进入 snapshot。

## 5. Snapshot 精确恢复（`MapSnapshotDialog`）

`src/components/layout/panels/MapSnapshotDialog.tsx` 是 Toolbox 的「Apply exact map snapshot…」对话框，
用现有 `importFile`（`@/application/mapIO`）管线整图替换当前内容，从而恢复粗绘丢失的一切：

- 入口：`ToolboxPanel` 的 snapshot 区块按钮 `data-testid="toolbox-map-snapshot"` →
  `useMapSnapshotDialogStore.getState().openDialog()`；`MapSnapshotDialog` 渲染在 `ToolboxPanel` 内。
- 状态：`useMapSnapshotDialogStore`（zustand）保存 `open / selectedFile / error / busy`。
- 打开：`<dialog role="dialog" aria-modal="true" data-testid="map-snapshot-dialog">` 在 effect 中
  `showModal()`；表单含 file input（`data-testid="map-snapshot-file"`，`accept=".txt,.pb.txt,.bin"`）、
  选中文件名、错误框（`role="alert" data-testid="map-snapshot-error"`）、取消/应用按钮。
- 应用 `applySnapshotFile`：
  - 未选文件 → 错误 `panels.toolbox.snapshot.errorNoFile`（"Choose a map snapshot file first."）；
  - 置 `busy`，调用 `const info = await importFile(file)`；
  - 成功（`info` 真值）→ `closeDialog()`，状态栏文件名变为导入文件名；
  - `info` 为空 → 显示 `useApolloMapStore.lastError` 或通用错误；
  - 抛异常 → 显示异常消息或通用错误，保持对话框打开并解除 busy。
- 语义：snapshot 会替换实体集合、ID、道路分组、拓扑、overlap、属性、header/投影以及 editor_meta
  的有无。导入的 header 带投影，因此之后 `File → Export Apollo Map` **不应**出现
  `Choose Coordinate System` 对话框。
- 并发/只读保护：`busy` 时禁用按钮与文件输入；对话框本身不绕过 `importFile` 的编辑锁/许可检查。

E2E 适配细节（`exactMapRetrace.ts`）：

- `openToolboxSnapshotDialog`：若按钮不可见，点 `menu-view` → `[data-action-id="view:toolbox"]`；
  若 view 之前已激活但面板在懒加载 tab 中，首次点击可能把 view 关掉，因此最多再 toggle 一次并等
  `toolbox-map-snapshot` 可见（15–30 s 超时）。
- `applyMapSnapshot`：`setInputFiles(base_map_path)` → 等对话框回显 `path.basename(base_map_path)`
  （即 `base_map.txt`）→ 点 apply → 每 100 ms 轮询状态：
  - 出现 `map-snapshot-error` 且非 busy → 抛 `map snapshot apply failed: ...`；
  - 出现 `Choose Coordinate System`（`dialog[open]` 或 `[role=dialog]`，**原生对话框没有显式
    role 属性**）→ 按 recipe 投影调用 `chooseProjection` 或点 `Use this projection`；
  - 对话框不再存在或 `open=false` → 完成；
  - 总超时 300 s。
- 完成后等 `status-apollo-filename` 等于 `base_map.txt`（60 s），返回
  `status-entity-count`；`runExactMapRetrace` 断言 `afterSnapshot >= drawable.total`（目标至少包含
  所有应绘实体；极小 lane 也在 snapshot 后出现）。
- 截图（默认保存 `.tmp/retrace-exports/screenshots/<map>.png`）；`File → Export Apollo Map` 由
  `exportImportedMapText` 驱动：若出现投影对话框则 `waitForDownloadedText` 抛错（导入地图不该出现）。

写出的文件：`.tmp/retrace-exports/maps/<map>.txt`、截图（可选）、逐地图报告
`.tmp/retrace-reports/exact-maps/<map>.json`（字段：`map/passed/error/generatedAt/target/mapInfo/
targetCounts/drawable/drawn/skippedDegenerate/skippedUnsupported/skippedRejected/draw/timings
{drawMs,snapshotMs,exportMs,totalMs,msPerEntity,entitiesPerSecond}/entityCount{initial,afterDraw,
afterSnapshot}/snapshot{applied,skipped,targetFilename}/export{path,filename,bytes}/exportBytes/
exportPath/screenshot/statusText/statusFilename`）。调试开关：

- `DRAW_MAP_SKIP_SNAPSHOT=1`：跳过 snapshot，导出时走投影对话框（`exportCreatedMapText`），用于
  对比/调试，不产生精确导出；报告 `snapshot.skipped=true`。
- `EXACT_MAP_DRAW_ONLY=map1,map2`：匹配地图只绘制，跳过 snapshot/截图/导出（见 §7 分片）。

## 6. 严格比较器

### 6.1 地图：`compareProtoTrees`

`scripts/exact/compare.ts` 对解码后的对象树做全量比较；规则（数字容差、数组顺序、bytes、missing/extra、
`editor_meta`、diff 分类、`maxDiffs` 截断）见
[exact-map-cli 参考](../reference/exact-map-cli.md)。
`verify` 由 `scripts/exact/cli.ts` 驱动，默认容差 `abs 1e-5 / rel 1e-12`。历史全量运行 16/16 地图
`exact=true`、`diffs=0`，共 17,346,946 次数值比较，最大 `maxDelta=2.79e-9`（浮点级）。

> 地图的 0 diff 是对 **0.25 m 下采样目标** 的对比；相对未下采样原始地图，几何本身有 ≤0.25 m
> 的 RDP 下采样偏差，非几何字段与实体计数一致。若要求与原始坐标严格相等，流程上就不能先下采样。

### 6.2 场景：语义 + raw extras + 源 JSON 深比较

场景由 `tests/e2e/reproduce-scenarios-from-blank.spec.ts`（真实 UI 编组）与
`tests/e2e/verify-retrace-exports.spec.ts`（离线复核导出）覆盖，比较器在
`tests/e2e/helpers/scenarioReplay.ts` 与 `scenarioJsonDiff.ts`：

- `diffScenarioJson(expected, actual, { absEpsilon=1e-6, relEpsilon=1e-12 })`：递归 JSON 深比较，
  忽略对象 key 顺序与格式，数组顺序严格；返回所有不匹配路径（类型、缺失/多余 key、数组长度、
  数值超容差）；数字判定为
  `|expected - actual| <= max(absEpsilon, relEpsilon * max(|expected|, |actual|))`。
  NaN 与 NaN 相等；`Infinity` 只与自身相等；`-0` 与 `0` 相等。
- `diffScenarioSemantics(recipe, exportedRaw, tolerance)`：解析导出为 `ScenarioDoc`，逐项比较
  `format / meta / ego / obstacles / trafficLights`（数量、顺序、点坐标、尺寸、速度、事件触发/
  动作、轨迹顶点、信号灯状态组等，带数值容差）。
- `diffScenarioRawExtras(recipe, exportedRaw)`：比较 recipe 记录的顶层与 `scenario` 内 raw-only
  额外字段在导出中是否原样恢复（用键排序的稳定 JSON 比较）。
- `jsonDiffs`：源 JSON 模板（按 recipe 裁剪/重排后）与最终导出 JSON 的完整深比较。

## 7. 场景源模板合并与 UI 编写

场景精确性不依赖「UI 模型能表达所有 source JSON 字段」，而是**以原始 source JSON 为结构模板，把
真实 UI 编写出的建模字段合并进去，再用完整 JSON 深比较证明合并结果与源完全一致**。

1. **Recipe**：`tests/e2e/fixtures/draw-recipes/scenarios/<name>.json`（缺失时回退
   `.tmp/draw-recipes/scenarios/`）由 `scripts/build-scenario-recipes.mjs` 从
   `assets/scenario_sets/...` 抽取。`recipe.source.path` 指向原始 source JSON；`recipe` 含
   `format / map / projection / bounds / meta / ego / obstacles / trafficLights / rawExtras / counts`。
   真实 UI 编组（`authorScenarioFromRecipe`）：
   - `installScenarioInit` + `openBlankWorkspace` → `File → New Scenario` → 选格式
     （`new-scenario-format-<format>`）→ 创建；弹出 `Choose Coordinate System` 时按
     `recipe.projection` 填 Custom PROJ；
   - `fitScenarioBounds`（`maxZoom: 19`）；
   - `authorEgo`（起点/终点/waypoints/停车点/速度/加速度，真实画布点击 + Inspector 精修）；
   - `authorObstacle`（放置工具 + Inspector 属性 + 轨迹顶点编辑器 + 事件动作/触发条件）；
   - `authorTrafficLight`（位置、初始颜色、blink/keepTime、相位组、触发）；
   - `patchScenarioViaRawEditor`（Raw JSON 编辑器）；
   - `exportScenarioDocument`（`File → Export Scenario`，处理命名 dialog，记录下载 blob）。
2. **源模板构建**（`buildSourceTemplateForRecipe`）：
   - `loadScenarioSourceRaw(recipe)` 尝试 `path.resolve(cwd, recipe.source.path)` 与
     `path.resolve(import.meta.dirname, '../../..', recipe.source.path)`（fixture 目录相对仓库根），
     解析并缓存后 `structuredClone`；
   - `parseScenario` 校验格式与 recipe 一致；
   - `resolveObstacleOrder` / `resolveTrafficLightOrder` 将源文档中的障碍物/信号灯按 recipe 顺序
     重排（`reorderSourceRawForRecipe`），并校验 recipe 与 source 的 `name`/`apolloId`/`signalId`
     对齐；得到 `expectedRaw` 与 `expectedDoc`。
3. **UI 模型归一化**（`normalizeUiDocAgainstSource`）：仅抹平已知的「模型 vs 表单」表示差异：
   - 放置工具默认 obstacle heading 0，而源 JSON 可能省略 `h` → 删除默认 0；
   - 空白 OpenSCENARIO 骨架默认 `ego.startVelocity/startAcceleration = 0`，源省略时删除；
   - classic 单 trackedPoint 解析为 `moving=false` 但源 `moving=true` 且轨迹顶点 ≤1 → 恢复
     `moving=true`；
   - `triggerType === 'NA'` 时表单隐藏 `triggerValue`，源承载值 → 恢复 `triggerValue`。
     除这些已知项外，任何 authored 值差异都会保留并由 `authoredModelDiffs` 报告。
4. **合并**（`buildScenarioRawPatch`）：
   - `authoredModelDiffs = diffScenarioJson(modeledScenarioView(expectedDoc), modeledScenarioView(uiDoc))`，
     其中 `modeledScenarioView` 只取 `format/ego/obstacles/trafficLights` 并省略
     `uid`/`ref`（这两个由模板保留）；
   - `buildMergedScenarioDoc`：以 `structuredClone(expectedRaw)` 为 `raw` 模板，保留 `expectedDoc`
     的 `obstacles[].uid/ref`、`events[].uid/ref`、`trafficLights[].uid/ref`，其余建模字段用 UI 值，
     `meta` 用 recipe.meta；
   - `serializeScenario(mergedDoc)` 后 `applyTopLevelMetaAndRawExtras` 写入 recipe 的 `meta`
     顶层字段与 `rawExtras.top` / `rawExtras.scenario`（排除 `TOP_LEVEL_META_KEYS` 避免覆盖已建模
     字段）；
   - `mergeDiffs = diffScenarioJson(expectedRaw, patched)`；
   - 任一 `authoredModelDiffs` / `mergeDiffs` 非空立即抛错（在把 JSON 贴进编辑器之前就失败）。
5. **写回 Raw JSON 编辑器**：优先把 `JSON.stringify(patched, null, 2)` 通过剪贴板写入
   （`grantPermissions(['clipboard-read','clipboard-write'])`，`Cmd/Ctrl+A` → `Cmd/Ctrl+V`；
   大文档如 24 障碍物场景用 `fill` 太慢），等 `scenario-raw-apply` 可用后点击，确认无
   `scenario-raw-error` 且按钮重新禁用，再切回 Form 视图。读取当前编辑器 JSON 时先尝试剪贴板，
   无权限则回退读 CodeMirror `.cm-line` 文本。
6. **导出并断言**：导出 JSON 写 `.tmp/draw-recipes/exported/scenarios/<name>.json`（默认）；
   逐项断言 `authoredModelDiffs / mergeDiffs / jsonDiffs / semanticDiffs / rawExtraDiffs` 全为空。
   离线复核 `verify-retrace-exports.spec.ts` 对每个 manifest 场景读取导出 JSON 与 source JSON，
   计算 `diffScenarioSemantics` + `diffScenarioRawExtras` + `diffScenarioJson(sourceRaw, parsed)`，
   任一非空即失败，并断言 `verified === manifest.length`。历史全量：`verified=380/380 failures=0`。

## 8. `sunnyvale` 并行分片

`sunnyvale` 下采样后仍有 20,798 条 lane（约 23,835 个可绘实体），单页真实鼠标点击耗时过长：

- **目标布局**：`.tmp/retrace-targets/sunnyvale-s0` … `sunnyvale-s7`。每片 `base_map.txt` 与
  `counts`/`roads` 保持完整 `sunnyvale` 目标（供 snapshot 恢复整图），但 `draw.json` 的
  `lanes/polygons/lines` 只放一个分区（历史每片 2,977–2,983 个可绘实体，2–6 条退化 lane）。
- **绘制**：8 个操作并行执行 `runExactMapRetrace`；环境变量
  `EXACT_MAP_DRAW_ONLY=sunnyvale-s1,...,sunnyvale-s7` 让 1–7 号分片跳过 snapshot/截图/导出，
  只完成真实 UI 绘制。0 号分片不列入 draw-only，执行完整 snapshot 并导出完整地图。
- **结果**：历史运行合计绘制 23,834 / 23,835 个实体；1 个 26 点 `pncJunction` 多边形在某次提交时
  未注册，由精确 snapshot 恢复；分片 0 导出与完整 `sunnyvale` 目标 `diffs=0`、
  `maxDelta=2.79e-9`。
- **报告**：`map-exactness.json` 中分片行的 `targetFile`/`exportFile` 指向完整
  `.tmp/retrace-targets/sunnyvale/base_map.txt` 与 `.tmp/retrace-exports/maps/sunnyvale.txt`，
  并带 `note` 说明「parallel shard of sunnyvale; full target export verified via sunnyvale」；
  录制画廊把 8 个分片分别列为 `map-sunnyvale-s0..s7`。详细约束见
  [exact-map-cli 参考](../reference/exact-map-cli.md)。

## 9. 场景/地图录屏与媒体流水线

- `tests/e2e/record-exact.spec.ts`（`RECORD_EXACT=1` 时启用）为每个地图/场景操作录制
  960×600 WebM：地图调用 `runExactMapRetrace`（`saveScreenshot:false`，断言 `report.passed`），
  场景调用 `authorScenarioFromRecipe`（`saveExported:true`、`saveScreenshot:false`）并断言
  semantic/rawExtra/json/authoredModel/merge diff 全空；结果与过程写入 `<out>/<op>/<op>.json`。
- `scripts/record-exact-videos.mjs` 负责选择、预览服务器、并行 workers、`--resume` 与
  `manifest.json` 汇总。详见 [retrace 脚本参考](../reference/retrace-scripts.md)。
- `scripts/convert-retrace-media.mjs`（`pnpm media:retrace`）把 WebM 转动画 WebP，长操作压缩为
  约 12 s 的 8 fps time-lapse（短操作保持时长、≤10 fps），宽 480、质量 45；支持 ffmpeg
  `libwebp_anim` 与 `img2webp` 回退；sidecar 写尺寸/帧率/时长/原始路径与源元数据。
- `scripts/build-retrace-gallery.mjs`（`pnpm gallery:retrace`）读取原始元数据、WebP sidecar 与
  验证报告，生成 [操作录屏画廊](../guide/retrace-gallery.md)（`docs/guide/retrace-gallery.md`，脚本维护）。
- 历史全量：403 条 WebM（380 场景 + 15 张非 sunnyvale 地图 + 8 个 sunnyvale 分片），原始约 2.9 GB、
  时长约 13h35m；403/403 WebP 转换成功，约 35.45 MB；画廊统计地图 23/23、场景 380/380 全部 pass。

## 10. 失败模式与陷阱

| 陷阱                                      | 表现 / 根因                                                                                                                                        | 正确做法                                                                                                                                                                         |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Toolbox simplify 未保留派生               | 若 `applyEntitiesAsync` 走普通 mutation，lane 边界/采样/拓扑/overlap/road boundary 被重算，目标实体计数/拓扑漂移，后续深比较失败或目标不再代表原图 | 保持 `simplifyLane` 不重算派生 + `ToolboxPanel` 传 `preserveDerived: true`；不要把 `preserveDerived` 扩散到 rederive/overlap                                                     |
| 目标重建后仍用旧配方                      | `target-build` 重新导出 `base_map.txt` 后删除 `draw.json`/`target-meta.json`；若未重跑 `build-recipes`，绘制坐标/计数与目标不一致                  | 生成目标后总是执行 `node scripts/exact-map-cli.mjs build-recipes`                                                                                                                |
| 投影对话框卡住 snapshot/导出              | 无 header 目标的 snapshots 会弹原生 `Choose Coordinate System`（`<dialog open>` 无显式 role）；导入带 header 的地图导出时不应弹该框                | E2E 用 `dialog[open], [role=dialog]` 识别并按 recipe 投影选择；`waitForDownloadedText` 检测到导出时出现投影框直接抛错                                                            |
| 把绘制像素当精确几何                      | 真实鼠标点击会被屏幕像素量化，lane 宽度也只取预设；极小 lane（<0.55 m）无法点到异点                                                                | 绘制只提供代表性几何，精确 ID/坐标/属性/道路/拓扑/overlap 全部交给 Map snapshot；断言 `afterDraw >= drawn.total`、`afterSnapshot >= drawable.total`，不要要求 `drawn === target` |
| 相邻锚点被 Chrome 判成双击                | 相邻点 < 5 px 的快速点击带 `detail>=2` 被绘制输入忽略，实体提交计数不增                                                                            | `drawGeometryFast` 对 < 5 px 的点等满 560 ms；提交后轮询 `status-entity-count`，失败记 `rejected` 而非静默继续                                                                   |
| sticky tool / 模式漂移                    | 提交后 DOM 模式文本滞后，或 Escape 取消草稿后工具条元素被清空，下一次点画布无效果                                                                  | `drawFastEntity` 等一帧复核 `status-editor-mode`，仍不符则重新点元素与工具                                                                                                       |
| Toolbox 面板隐藏/懒加载                   | 直接找 `toolbox-map-snapshot` 不可见；`view:toolbox` 可能先关闭已激活的 view                                                                       | helper 用 `menu-view` + `view:toolbox` 打开，必要时 toggle 两次并等按钮可见                                                                                                      |
| 快照错误被误判为超时                      | `map-snapshot-error` 出现后对话框仍在，若只轮询关闭会拖到 300 s                                                                                    | 轮询状态时同时检查 `error && !busy` 并立即抛错；`busy` 时等待                                                                                                                    |
| `editor_meta` 意外出现/丢失               | 比较器把 `editor_meta` 当普通顶层字段，多出记 `extra`、缺少记 `missing`，两者都使 `exact=false`                                                    | 目标与导出必须具有相同的 `editor_meta` 存在性；历史目标导出 `hasEditorMeta=false`                                                                                                |
| 用文本相等替代对象树比较                  | 文本格式/key 顺序/浮点序列化差异会产生误报；反过来只比几何会漏字段                                                                                 | 用 `decodeMapText` + `compareProtoTrees`；数字仅用 `abs 1e-5 / rel 1e-12`，历史 `maxDelta` 为 1e-9 量级                                                                          |
| 直接 `verify` 全量目标包含 sunnyvale 分片 | 分片 1–7 是 draw-only，没有自己的导出文件，`verify` 判 missing export 失败                                                                         | 用 `--map sunnyvale` 验证完整导出，或按历史做法把分片行指向完整 sunnyvale 目标/导出并加 `note`                                                                                   |
| 场景源 JSON 路径缺失                      | `loadScenarioSourceRaw` 找不到 `recipe.source.path` 即抛错                                                                                         | 确保 `assets/scenario_sets/**` 源文件存在；先跑 `build-scenario-recipes.mjs` / 检查 fixture 的 source path                                                                       |
| 场景默认值归一化被当成真差异              | 放置工具默认 heading 0、空场景默认速度 0、classic 单 trackedPoint `moving`、`triggerType=NA` 隐藏 `triggerValue`                                   | 只允许 `normalizeUiDocAgainstSource` 的已知传播；其他 authored 值差异必须修真实 UI 或 recipe，不能扩大白名单掩盖 bug                                                             |
| Raw JSON 大文档 `fill` 卡顿               | 24 障碍物场景 CodeMirror `fill` 很慢，可能超时                                                                                                     | 通过剪贴板 `Cmd/Ctrl+A` + `Cmd/Ctrl+V` 粘贴，`fill` 仅作兜底；等 `scenario-raw-apply` 重新禁用以确认应用                                                                         |
| 场景 API 容差记错                         | 场景 `diffScenarioJson` 默认 `abs 1e-6 / rel 1e-12`，地图比较器是 `abs 1e-5 / rel 1e-12`                                                           | 引用各自默认值；不要把两者混用或随意放宽                                                                                                                                         |
| ffmpeg 缺 `libwebp_anim`                  | 无编码器时脚本在检测阶段报错退出，转换不开始                                                                                                       | 用 `ffmpeg -hide_banner -encoders \| grep -i webp` 自检，或安装 WebP tools `img2webp` / 传 `--ffmpeg`；只有存在待转换项时才会检测编码器                                          |
| 画廊读到旧/缺验证报告                     | 未传 `--verification` 时自动发现 `map-exactness.json` 等；报告缺失时条目可能显示「未验证」                                                         | 生成画廊前确保验证报告已写出或显式 `--verification`；画廊页由脚本生成，不要手改                                                                                                  |
| 把原始 WebM 提交进 git                    | `.tmp/` 已 gitignore，原始 WebM/元数据只在本机；文档站只引用 `docs/public/retrace-media/*.webp`                                                    | 提交 WebP/sidecar 与生成页面；原始视频归档到外部存储，不提交                                                                                                                     |

## 11. 文件地图

| 文件 / 目录                                                             | 角色                                                                                                                        |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `tests/e2e/build-retrace-targets.spec.ts`                               | 真实 UI 生成 0.25 m 下采样目标（import → Toolbox simplify → export）。                                                      |
| `tests/e2e/helpers/exactMapTargets.ts`                                  | fixture 元数据选择、blob 分块落盘与顶层块统计、格式化数字解析。                                                             |
| `scripts/exact-map-cli.mjs`                                             | CLI 包装器（esbuild + proto glob）。                                                                                        |
| `scripts/exact/cli.ts`                                                  | `build-recipes` / `target-summary` / `verify`。                                                                             |
| `scripts/exact/recipes.ts`                                              | 目标 → tolerance=0 绘制配方与元数据。                                                                                       |
| `scripts/exact/compare.ts`                                              | 严格 protobuf 对象树比较器。                                                                                                |
| `scripts/__tests__/exact-map-compare.test.ts`                           | 比较器单测（容差、类型、bytes、`editor_meta`、数组顺序、截断）。                                                            |
| `src/core/toolbox/geometryTools.ts`                                     | `simplifyLane`（仅减点、保留派生）、`simplifyRoad`、`rederiveEditableGeometry` 等。                                         |
| `src/store/mapStore.ts`                                                 | `applyEntitiesAsync` 的 `preserveDerived` 分支与缓存重置。                                                                  |
| `src/components/layout/panels/ToolboxPanel.tsx`                         | Toolbox 简化/重算/overlap 操作与 snapshot 入口。                                                                            |
| `src/components/layout/panels/MapSnapshotDialog.tsx`                    | exact map snapshot 模态框（`importFile` 管线）。                                                                            |
| `tests/e2e/helpers/blankMapDraw.ts`                                     | 空白初始化、投影选择、`drawGeometryFast`（真实鼠标/sticky/fitBounds）。                                                     |
| `tests/e2e/helpers/exactMapRetrace.ts`                                  | 单地图完整复刻编排、目标加载、snapshot/导出、报告写出、draw-only、`runExactMapRetrace`。                                    |
| `tests/e2e/exact-retrace-maps.spec.ts`                                  | 地图复刻 E2E（`EXACT_RETRACE_MAP` / `EXACT_RETRACE_ALL`）。                                                                 |
| `tests/e2e/helpers/scenarioReplay.ts`                                   | 场景真实 UI 编组、源模板构建/合并/raw patch、语义/raw 比较、`authorScenarioFromRecipe`。                                    |
| `tests/e2e/helpers/scenarioJsonDiff.ts`                                 | 严格 JSON 深比较（容差 `abs 1e-6 / rel 1e-12`）。                                                                           |
| `tests/e2e/reproduce-scenarios-from-blank.spec.ts`                      | 场景复刻 E2E 与全量 sweep（`DRAW_ALL_SCENARIOS` / `DRAW_SCENARIO_ONLY` / `DRAW_SCENARIO_SHARD` / `DRAW_SCENARIO_RESUME`）。 |
| `tests/e2e/verify-retrace-exports.spec.ts`                              | 离线校验已导出场景 JSON 与源 JSON。                                                                                         |
| `tests/e2e/verify-retrace-map-exports.spec.ts`                          | `exact-map-cli verify` 的 Playwright 离线包装器。                                                                           |
| `tests/e2e/record-exact.spec.ts`                                        | 逐操作录屏（960×600 WebM）与元数据落盘。                                                                                    |
| `scripts/record-exact-videos.mjs`                                       | 全量录屏调度、服务器、workers、resume、manifest。                                                                           |
| `scripts/convert-retrace-media.mjs`                                     | WebM → 动画 WebP + sidecar。                                                                                                |
| `scripts/build-retrace-gallery.mjs`                                     | 生成 `docs/guide/retrace-gallery.md`。                                                                                      |
| `tests/e2e/fixtures/draw-recipes/maps/*.json`                           | 16 张地图 fixture 元数据（源文件、投影、计数）。                                                                            |
| `tests/e2e/fixtures/draw-recipes/scenarios/*.json` + `manifest.json`    | 场景 recipe 与 manifest（当前 380）。                                                                                       |
| `scripts/build-draw-recipes.mjs` / `scripts/build-scenario-recipes.mjs` | 抽取/生成地图与场景 recipe。                                                                                                |

## 12. 相关文档

- [精确复刻与校验](../guide/exact-retrace-and-verification.md)（操作指南）
- [地图快照与下采样](../guide/map-snapshot-and-downsampling.md)（用户视角的 snapshot/下采样说明）
- [MapSnapshotDialog API](../api/components/map-snapshot-dialog.md)
- [Toolbox 几何工具 API](../api/core/toolbox-geometry-tools.md)
- [exact-map-cli 参考](../reference/exact-map-cli.md)
- [retrace 脚本参考](../reference/retrace-scripts.md)
- [全量精确复刻结果（2026-12-25）](../audits/2026-12-25-exact-retrace-results.md)
- [操作录屏（每个操作一段视频）](../guide/operation-videos.md)
- [操作录屏画廊（全部脚本）](../guide/retrace-gallery.md)
- [测试](../contributing/testing.md)
- [长耗时操作设计规范](./long-running-tasks.md)
