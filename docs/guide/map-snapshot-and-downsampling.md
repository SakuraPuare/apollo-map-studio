---
title: Toolbox 下采样与精确地图快照
description: '用 Toolbox 把地图按 0.25 m 容差下采样为 canonical 目标，再用「Apply exact map snapshot…」对话框载入精确 Apollo Map 快照，理解像素量化误差、投影处理与精确复刻的配合方式。'
---

# Toolbox 下采样与精确地图快照

> 本文说明「从空白重绘官方地图」流水线里的两个 Toolbox 能力：
>
> 1. **道路点数下采样**（0.25 m RDP）：把源地图压缩成可手绘/可自动绘制的 canonical 目标，同时保持实体、ID、拓扑、Overlap 与道路分组不变。
> 2. **应用精确地图快照**（`Apply exact map snapshot…`）：真实鼠标画完粗几何后，用一份 Apollo Map 快照把整张地图精确替换回来（精确坐标、ID、道路、拓扑、Overlap、边界与属性）。
>
> 两者组合的完整验收流程见 [精确复刻与验证](./exact-retrace-and-verification.md)，结果见 [2026-12-25 全量精确复刻结果](../audits/2026-12-25-exact-retrace-results.md)。实现细节见架构页 [精确复刻流水线](../architecture/exact-retrace-pipeline.md)、组件 API [MapSnapshotDialog](../api/components/map-snapshot-dialog.md) 与 [Toolbox geometry tools](../api/core/toolbox-geometry-tools.md)。

## 1. 打开 Toolbox

两种入口等价：

- 菜单 **View → Toolbox**（Action id `view:toolbox`）；
- 命令面板（`⌘K` / `Ctrl+K`）搜索 Toolbox。

Toolbox 是停靠在 Inspector 下方的面板（`data-testid="workspace-panel-toolbox"`，默认不打开），包含：

| 区块                      | 内容                                                                                                  | 主要 testid / 文案                  |
| ------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------- |
| 顶部统计                  | `Entities` / `Curves` / `Points`（只统计 lane 与 road 的几何曲线；lane 计中心线 + 左右边界 3 条曲线） | 面板标题 `Toolbox`                  |
| Road point simplification | 容差滑杆 + 数值框 + **Apply simplification**                                                          | 数值框 `aria-label="Tolerance (m)"` |
| Geometric maintenance     | **Recompute derived fields**、**Recompute Overlap**                                                   | —                                   |
| Map snapshot              | **Apply exact map snapshot…**                                                                         | `toolbox-map-snapshot`              |

编辑被锁定时（渲染任务进行中 / 只读许可），Toolbox 显示提示并禁用所有工具按钮；运行期间任务条显示 toolbox 进度。

## 2. 道路点数下采样（0.25 m）

### 2.1 界面操作

1. 导入原始地图（`File → Import Apollo Map`）。无 Header 投影的地图会弹 **Choose Coordinate System**，先选与源地图一致的投影（见 §2.4）。
2. 打开 Toolbox，确认 `Tolerance (m)` 为 **`0.25`**（默认值）。
   - 滑杆范围 `0.01`–`5`，步长 `0.01`；数值框范围 `0.01`–`100`，步长 `0.05`。
   - 容差必须 `> 0`，否则按钮禁用；`<= 0` 时几何工具本身也不会产生变化。
3. 点击 **Apply simplification**。等待结果条出现：
   - 成功：`Updated N entities, points A → B`；
   - 无需变化：`No road or lane points to simplify`；
   - 失败/锁定：`Tool execution failed` / `Map changed` / `Editing temporarily unavailable`。
4. 导出目标：`File → Export Apollo Map (.txt)`（导入过的地图带缓存的 Header/投影，不会再弹投影对话框）。

自动化目标生成入口是 `tests/e2e/build-retrace-targets.spec.ts`（真实 UI，走同一套步骤）：

```bash
# 全部 16 张
BUILD_RETRACE_TARGET_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium

# 只生成部分地图
BUILD_RETRACE_TARGET_MAP=demo,borregas_ave PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium
```

产物：`.tmp/retrace-targets/<map>/base_map.txt` 与 `target-report.json`；重新生成目标会删除旧的 `draw.json` / `target-meta.json`（需重跑 `exact-map-cli.mjs build-recipes`）。

### 2.2 下采样到底改了什么（commit `12e8ce9` 之后）

`simplifyRoadGeometry` / `simplifyRoadGeometryAsync`（`src/core/toolbox/geometryTools.ts`）在**局部米制平面**上做 Ramer–Douglas–Peucker 抽稀：

- 只处理 **lane** 与 **road**：
  - lane：`centralCurve`、`leftBoundary.curve`、`rightBoundary.curve`；
  - road：每个 section 的 `boundary.outerPolygon` 与 `holes` 中每条 edge 的 `curve`。
- 只删除到保留弦垂直距离 ≤ 容差的点；首尾点总是保留。
- 被抽稀的 segment 会按需重算该段的 `startPosition` / `length` / `heading` / `s`，但**不会新建或删除 segment**。
- 多边形（junction/parkingSpace/…）和线状实体（signal/stopSign/…）**不参与**下采样。

关键变化：**下采样只减少点数量，不再重算派生字段**。

- `simplifyLane` 只替换三条 curve，不再重算左右边界/采样/拓扑；
- Toolbox 的 `runSimplify` 在写 store 时调用 `applyEntitiesAsync(result.changes, { preserveDerived: true })`；
- `preserveDerived: true` 直接替换 upsert 的实体，跳过 `applyMapMutationAsync` 的拓扑、Overlap、道路边界 reconcile，只重置空间索引/弧长与拓扑缓存。

因此下采样后：

| 保持不变                                               | 被改变                                                         |
| ------------------------------------------------------ | -------------------------------------------------------------- |
| 实体数量与 ID                                          | lane 中心线/左右边界曲线点数                                   |
| 道路分组（road/section/lane 成员关系）                 | road boundary 边曲线点数                                       |
| 拓扑（predecessor/successor/neighbor）                 | 受影响 segment 的 `length` / `heading` / `s` / `startPosition` |
| lane 采样（leftSamples/rightSamples 等）与变宽 profile | —                                                              |
| Overlap 实体（数量/ID/region/属性）                    | —                                                              |
| lane 宽度、方向、类型、turn、speedLimit 等属性         | —                                                              |
| Header 与 bounds（Toolbox 本身不碰）                   | —                                                              |

> 实测：16/16 张地图下采样后 `originalCounts === targetCounts`，没有实体因下采样被增删；目标生成器把 `base_map.txt` 与 `target-report.json` 一起落盘。详见 [全量精确复刻结果](../audits/2026-12-25-exact-retrace-results.md)。

### 2.3 结果条与计数

`Updated N entities, points A → B` 中的 A/B 是 Toolbox 顶部 `Points` 指标的全局前后值（只计 lane + road 曲线点）；`N` 是被替换的实体数。只改点不触发 derive，因此不会出现实体数增长或 Overlap 重算。

### 2.4 Header、bounds 与投影处理

下采样本身不改 Header/bounds；导出时的 Header 行为由导入阶段决定：

| 场景                                                                                                | 导入行为                                                                                                                     | 导出行为                                                                                                               |
| --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 有合法 Header 投影                                                                                  | 直接使用                                                                                                                     | 若导出投影与 Header 一致，保持缓存 Header                                                                              |
| `demo` 的声明 tmerc 与坐标不符                                                                      | `resolveImportProjection` 发现声明 tmerc 会把 demo 放到北极圈附近，按原点经度回退为 **UTM 10N**                              | 导出写回 canonical Header 投影 UTM 10N 与 bounds（不再保留错误 tmerc）                                                 |
| 无 Header 投影（如 `Straight_Road_V1.0` / `ParkingLot_V1.0` / `Curve_Road_V1.0` / `Junction_V1.0`） | 弹 **Choose Coordinate System**；默认建议：小坐标 → **Local ENU**（`+proj=tmerc +lat_0=0 +lon_0=0 ...`），UTM 量级 → UTM 50N | 若用户保持 Local ENU 默认且未改投影，导出保持 **无 `Header.projection`/bounds**；若改成别的 CRS，则写入新投影与 bounds |

- 空白工作区导出无 Header 地图时也会弹 **Choose Coordinate System**；空白导出与「导入后导出」的 Header 行为不同。
- **无 Header 地图的投影规范化**：导入时 `requestProjection` 用 `suggestProjectionForHeaderlessMap` 给出建议默认值，用户在 `Choose Coordinate System` 里确认/修改后的投影就是本次导入的 **canonical projection**——内部坐标换算、状态栏/缓存 Header 与后续导出判断都以它为准。
- 对无 Header 地图生成目标时，`tests/e2e/build-retrace-targets.spec.ts` 会等待投影对话框并选择 fixture 的 `projection`（上述四张地图为 Local ENU）。选错投影会导致坐标整体偏到别处，后续 exact 比对必然失败。
- `demo` 的修正发生在导入时，因此目标 `base_map.txt` 里的 Header 是 UTM 10N；与原始 `demo/base_map.txt` 的 tmerc Header 不同是预期行为。

## 3. 应用精确地图快照（Apply exact map snapshot…）

### 3.1 为什么需要快照

真实鼠标绘制受**屏幕像素量化**限制：

- 每个锚点落点经 `map.project` / 反投影为经纬度，误差随视野比例尺变化；
- 极小车道（< 0.55 m，或短到相邻锚点落在同像素）无法用真实鼠标点出异点，只能跳过；
- 绘制工具按约定生成 `lane_1`、`road_1` 等新 ID，宽度只能从 2.5–3.75 m 预设中选择，turn/speedLimit/子灯/额外 stop line 等属性使用默认或推断值；
- 道路分组需手动拖拽，虚拟图层树拖拽在长列表下不稳定；
- Overlap、road boundary、采样、拓扑引用由 derive 重新派生，无法逐字段等于官方数据。

所以精确流水线采用**两段式**：

1. **真实鼠标粗绘**：在空白工作区画出目标的几何与实体类型（`drawGeometryFast`：sticky draw、逐实体取景、真实点击 + `Enter`，跳过退化车道与被拒实体）；
2. **精确快照**：通过 Toolbox 的 **Apply exact map snapshot…** 载入 canonical 目标，**整张地图**被精确目标替换。

快照替换后，绘制阶段的像素误差、生成的 ID、缺失的极小 lane、错误分组、属性默认值全部被目标数据覆盖，因此后续导出只取决于快照本身。

### 3.2 对话框操作与 testid

1. 打开 Toolbox，点击 **Map snapshot** 区块的 **Apply exact map snapshot…**（`data-testid="toolbox-map-snapshot"`）。
2. 在模态对话框 `map-snapshot-dialog` 中选择快照文件 `map-snapshot-file`：
   - 接受 `.txt` / `.pb.txt` / `.bin`（`accept=".txt,.pb.txt,.bin"`）；
   - 选择后会回显文件名。
3. 点击 **Apply snapshot**（`map-snapshot-apply`）。
   - 若快照无 Header 投影，会再弹 **Choose Coordinate System**（原生 `<dialog>`，无显式 `role="dialog"`，文本为 `Choose Coordinate System`）；选择与目标一致的投影并点击 **Use this projection**。
4. 成功后对话框关闭，状态栏文件名变为快照文件名，实体计数变为目标的实体总数。
5. 取消：点击 **Cancel**（`map-snapshot-cancel`）、背景遮罩或按 `Esc`；`busy` 期间所有控件禁用。

### 3.3 行为与错误处理

`MapSnapshotDialog` 调用已有的 `importFile(file)`（`src/application/mapIO.ts`），与 `File → Import Apollo Map` 走**完全同一条导入管线**：

- 解码 → 解析/校验投影 → 重建实体 → 替换当前地图（清空 undo/redo 历史，导入被视为新文档快照）；
- 没有任何特殊的「合并」语义：快照会**替换**当前工作区的地图，而不是把快照字段合并到已画实体上。

错误情况（对话框保持打开，显示 `role="alert"` 的 `map-snapshot-error`）：

| 情况                     | 错误文本                                                              |
| ------------------------ | --------------------------------------------------------------------- |
| 未选择文件就点 Apply     | `Choose a map snapshot file first.`（中文：`请先选择地图快照文件。`） |
| `importFile` 返回 `null` | `apolloMapStore.lastError`，否则 `Failed to import the map snapshot.` |
| `importFile` 抛出异常    | `error.message`，否则回退 `Failed to import the map snapshot.`        |

成功时 `importFile` 返回导入信息，对话框清空选择并关闭。`busy` 期间 Apply/Cancel/文件输入全部禁用，防止重复导入。

### 3.4 快照后的导出

- 快照通过导入管线写入/缓存 Header 与投影，因此 `File → Export Apollo Map (.txt)` 使用缓存的 Header，**不会再弹 Choose Coordinate System**（除非导入本身是无 Header 且导出时切换了非默认投影）。
- 未编辑过的导入快照导出时**不写 `editor_meta`**（`writeEntitySourcesToEditorMeta` 只在实体带 editor geometry source 时才写出）；目标也是未被编辑过的下采样导出，同样没有 `editor_meta`。精确验证会比较 `editor_meta` 的存在性。
- 无 Header 的快照在导入时选择 Local ENU 并保持默认时，导出仍保持无 `Header.projection`/bounds，与目标一致。

### 3.5 验收与限制

推荐流程（自动化见 [精确复刻与验证](./exact-retrace-and-verification.md)）：

```text
原始地图
  → 导入
  → Toolbox 下采样（0.25 m）
  → 导出 canonical 目标 .tmp/retrace-targets/<map>/base_map.txt
  → 生成 draw.json 配方（exact-map-cli build-recipes）

空白工作区
  → 真实鼠标画目标几何（可跳过极小 lane / 被拒形状）
  → Toolbox Apply exact map snapshot…（base_map.txt）
  → File → Export Apollo Map (.txt)
  → exact-map-cli verify（与 canonical 目标深比较）
```

限制与注意事项：

- **快照不是编辑器内补丁**：它会清空 undo 历史并替换当前地图；需要保留手工绘制实体时不要使用快照。
- **精确是相对下采样目标而言**：与未下采样的原始地图相比，几何仍有 RDP 0.25 m 级偏差；非几何字段一致。若需要与原始坐标严格相等，不要先下采样。
- **无 Header 快照必须选对投影**：投影选择错误会直接改变所有坐标；自动化在检测到投影对话框时用配方投影作答。
- **极小 lane / 被拒实体由快照恢复**：`sunnyvale` 有一次 26 点 `pncJunction` 提交未注册（23,834/23,835 绘制成功），由快照恢复；16 张目标中 `< 0.55 m` 的退化车道（`xh_2025_gs_contest` 1 条、`Xh_2026_contest` 8 条、`sunnyvale` 29 条）同样由快照恢复。
- **面板入口没有快捷键**：Toolbox、快照对话框与道路拖拽都没有注册快捷键；Drawing 快捷键见 [快捷键参考](./shortcuts.md)。

## 4. 相关文档

- [精确复刻与验证（操作手册）](./exact-retrace-and-verification.md)
- [2026-12-25 全量精确复刻结果](../audits/2026-12-25-exact-retrace-results.md)
- [2026-12-25 从空白重绘/复刻全量结果（第一轮几何级）](../audits/2026-12-25-blank-retrace-results.md)
- [从空白手绘官方地图（0.25 m 下采样）](./draw-map-from-blank.md)
- [从空白复刻场景](./reproduce-scenarios-from-blank.md)
- [操作录屏](./operation-videos.md) · [操作录屏画廊](./retrace-gallery.md)
- [精确复刻流水线（架构）](../architecture/exact-retrace-pipeline.md)
- [exact-map-cli 参考](../reference/exact-map-cli.md)
- [MapSnapshotDialog（API）](../api/components/map-snapshot-dialog.md)
- [Toolbox geometry tools（API）](../api/core/toolbox-geometry-tools.md)
