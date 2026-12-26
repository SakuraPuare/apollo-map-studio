---
title: exact-map-cli 参考
description: 'scripts/exact-map-cli.mjs 的子命令、参数、目标/导出/报告布局、draw.json 与 attributes.json schema、严格非几何比对与几何偏差规则、退出码。'
---

# exact-map-cli 参考

本页是精确复刻校验工具 `scripts/exact-map-cli.mjs` 的权威检索表：列出全部子命令、参数默认值、
目标/导出/报告文件布局、`draw.json` / `attributes.json` / `map-exactness.json` schema、
`compareExactMapTrees` 的比较规则与退出码。流水线设计见
[精确复刻流水线](../architecture/exact-retrace-pipeline.md)，操作步骤见
[精确复刻与校验](../guide/exact-retrace-and-verification.md)。

## 1. 入口与源码

```bash
node scripts/exact-map-cli.mjs <command> [options]
```

| 文件                                          | 作用                                                                                                                                                                         |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scripts/exact-map-cli.mjs`                   | Node 包装器。用 esbuild 把 `scripts/exact/cli.ts` 打成 `.tmp/exact-map-cli.mjs`（注入 `src/proto/**/*.proto` 文本，满足 `import.meta.glob`），以相同参数运行后删除临时产物。 |
| `scripts/exact/cli.ts`                        | 参数解析、目标发现、`build-recipes` / `target-summary` / `verify` 三个子命令与报告写出。                                                                                     |
| `scripts/exact/recipes.ts`                    | 从 `<target>/base_map.txt` 解码并生成 `TargetDrawRecipe`（`draw.json`）、`TargetAttributes`（`attributes.json`）与 `TargetMeta`（`target-meta.json`）。                      |
| `scripts/exact/compare.ts`                    | `compareProtoTrees`（低层对象树比较）与 `compareExactMapTrees`（entityType+id 匹配、非几何严格、几何委派）。                                                                 |
| `scripts/exact/geometry.ts`                   | 几何偏差度量：几何槽位浅视图剥离、解析曲线复用、点/折线空间网格距离、曲线段元数据、宽度采样剖面与缺失检测。                                                                  |
| `scripts/__tests__/exact-map-compare.test.ts` | 比较器与属性表构造单测。                                                                                                                                                     |

## 2. 子命令

| 子命令           | 作用                                                                                                               | 成功退出码 | 失败退出码 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------ | ---------: | ---------: |
| `build-recipes`  | 遍历目标目录下每个 `<map>/base_map.txt`，生成 `draw.json`、`attributes.json` 与 `target-meta.json`，打印统计日志。 |          0 |          1 |
| `verify`         | 解码每个目标与 `<exportDir>/<map>.txt`，执行 `compareExactMapTrees`，写出聚合报告 JSON。                           |          0 |          1 |
| `target-summary` | 打印每个目标的统计（优先读取已有 `target-meta.json`，缺失则现场计算，不写文件）。                                  |          0 |          1 |

- 子命令之间没有隐式依赖：`verify` 不读取 `draw.json` / `attributes.json` / `target-meta.json`，
  只读取两端 Apollo 文本；`build-recipes` 不修改 `base_map.txt`。
- 目标目录不存在或没有包含 `base_map.txt` 的直接子目录时，三个子命令都打印错误并以 `1` 退出。
- 参数解析错误、未知选项、未知子命令、未知 `--map` 名称都会抛错，由顶层 `catch` 打印消息并以 `1` 退出
  （本工具不使用退出码 `2`）。

### 2.1 `build-recipes`

对每个选中目标调用 `buildTargetRecipe(name, <target>/base_map.txt)`：

1. `decodeMapText` 解码 Apollo 文本为对象树；
2. 按 header 投影（缺失时 `suggestProjectionForHeaderlessMap`）执行
   `apolloMapToLonLat(..., { inPlace: true })`；
3. `apolloMapToEntities` 转为编辑器实体；几何来自已下采样的目标，仅去除连续重复点，不再二次简化；
4. 同时构造非几何属性表 `TargetAttributes`；
5. 写出 `<target>/draw.json`（紧凑单行）、`<target>/attributes.json`（紧凑单行）与
   `<target>/target-meta.json`（2 空格缩进）；
6. 打印 `[exact-recipe]` 日志，包含 `lanes / drawable / degenerate / roads / polygons / lines /
attributes=(lanes, roads, overlaps, signals, other) / bytes / elapsed`，最后打印写出数量。

### 2.2 `verify`

1. 按 `--map`（或全部目标）选出目标目录；
2. 对每个目标读取 `<exportDir>/<map>.txt`；缺失时记为 `exact:false`、
   `error: "missing export file: ..."`、`diffs: 1`、`maxDelta: 0`；
3. 解码目标与导出，调用
   `compareExactMapTrees(targetMap, exportMap, { absEpsilon, relEpsilon, maxDiffs })`；
4. 控制台打印：

   ```text
   [map-verify] <map>: exact=<bool> nonGeometryDiffs=<n> entitySetEqual=<bool> geometryMissing=<n> geometryMaxDeltaMeters=<n> geometryMeanDeltaMeters=<n>
   ```

   失败时额外打印前 5 条非几何/实体集合差异；若存在几何缺失，再打印前 3 条 `geometry-missing`；

5. 无论是否有失败，都写出聚合报告（默认 `.tmp/retrace-reports/map-exactness.json`），并打印
   `summary` 行；
6. 有任一目标 `exact=false` 或出错时返回 `1`，否则返回 `0`。

### 2.3 `target-summary`

读取 `<target>/target-meta.json`（存在时）或现场计算 `TargetMeta`，打印一行：

```text
[target-summary] <map>: bytes=<n> lanes=<n> drawable=<n> degenerate=<n> roads=<n> polygons=<n> lines=<n> counts=<json>
```

不写文件、不依赖导出。

## 3. 参数

所有值参数同时支持 `--flag value` 与 `--flag=value` 两种写法。

| 参数                 | 默认值                                    | 取值与语义                                                                                                   |
| -------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `--map <a,b>`        | 未指定 = 全部目标                         | 目标目录名，可逗号分隔、可重复传入累加；名称必须存在于 `--target-dir` 下的目标集合，否则报错并列出可用名称。 |
| `--target-dir <dir>` | `.tmp/retrace-targets`                    | 目标根目录；只认含 `base_map.txt` 的直接子目录，按名称排序。                                                 |
| `--export-dir <dir>` | `.tmp/retrace-exports/maps`               | `verify` 读取的导出目录，文件名为 `<map>.txt`。                                                              |
| `--report <file>`    | `.tmp/retrace-reports/map-exactness.json` | `verify` 写出的聚合报告路径；父目录自动创建。                                                                |
| `--abs-epsilon <n>`  | `1e-6`                                    | 非几何数值比较绝对容差，必须为有限非负数。                                                                   |
| `--rel-epsilon <n>`  | `1e-12`                                   | 非几何数值比较相对容差，必须为有限非负数。                                                                   |
| `--max-diffs <n>`    | `50`                                      | 报告中保留的非几何/实体集合 `pathDiffs` 与几何 `geometryDiffs` 上限，必须为非负整数；总数仍完整统计。        |

> `--abs-epsilon` 默认 `1e-6` 与 `compareExactMapTrees` 默认值一致。底层 `compareProtoTrees` 的默认
> 绝对容差是 `1e-5`，但 `verify` 会显式传入 CLI 的容差；引用默认值时不要混用。

## 4. 目标 / 导出 / 报告目录布局

```text
.tmp/
  retrace-targets/
    manifest.json                    # 可选；用于发现额外目标，exact-map-cli 不读取它
    <map>/
      base_map.txt                   # canonical 0.25 m 下采样目标（真实 UI Toolbox 导出）
      draw.json                      # build-recipes 生成的几何绘制配方
      attributes.json                # build-recipes 生成的非几何属性表
      target-meta.json               # build-recipes 生成的目标统计
      target-report.json             # build-retrace-targets.spec.ts 生成的目标构建报告
  retrace-exports/
    maps/
      <map>.txt                      # 纯 UI 复刻后的 Apollo 文本导出
    screenshots/
      <map>.png                      # runExactMapRetrace 可选截图
  retrace-reports/
    exact-maps/
      <map>.json                     # runExactMapRetrace 的逐地图运行报告
    map-exactness.json               # exact-map-cli verify 的聚合报告
```

### 4.1 `draw.json`（`TargetDrawRecipe`）

| 字段                        | 类型                                   | 说明                                                                                                                                   |
| --------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `schemaVersion`             | `1`                                    | 配方版本。                                                                                                                             |
| `name`                      | `string`                               | 目标目录名。                                                                                                                           |
| `sourceFile` / `targetFile` | `string`                               | 均为相对 cwd 的 `<targetDir>/<map>/base_map.txt` 路径。                                                                                |
| `format`                    | `'txt'`                                | 目标格式。                                                                                                                             |
| `projection`                | `string`                               | header 的 PROJ 字符串；无 header 时按采样点建议投影。                                                                                  |
| `toleranceMeters`           | `0`                                    | 几何不再二次简化。                                                                                                                     |
| `bounds`                    | `[[minLon, minLat], [maxLon, maxLat]]` | 所有 lane/polygon/line 点的经纬度包围盒；无点时 `[[0,0],[0,0]]`。                                                                      |
| `counts`                    | `Record<string, number>`               | `apolloMapToEntities` 按 `entityType` 计数（含 road/overlap 等全部实体）。                                                             |
| `lanes`                     | `TargetRecipeLane[]`                   | 全部 lane（含不可绘的 `degenerate`）。                                                                                                 |
| `roads`                     | `TargetRecipeRoad[]`                   | `sections: number[][]`（lane 索引），可选 `junctionId`。                                                                               |
| `polygons`                  | `TargetRecipePolygon[]`                | `element` ∈ `junction / pncJunction / parkingSpace / crosswalk / clearArea / area`。                                                   |
| `lines`                     | `TargetRecipeLine[]`                   | `element` ∈ `signal / stopSign / yieldSign / speedBump / barrierGate`。                                                                |
| `stats`                     | `TargetRecipeStats`                    | 源/配方点数：`sourceLanePoints / recipeLanePoints / sourcePolygonPoints / recipePolygonPoints / sourceLinePoints / recipeLinePoints`。 |

`TargetRecipeLane` 字段：`points`（经纬度点，仅去除连续重复点）、`widthMeters`（由左右采样平均
半宽换算后吸附到预设 `[2.5, 2.75, 3.0, 3.25, 3.5, 3.75]`，仅影响绘制视觉）、
`sourceWidthMeters`（原始宽度，保留 3 位小数）、`direction`、`laneType`、`turn`、可选
`speedLimit`、`roadIndex`（所属 road 索引或 `null`）、可选 `degenerate`（点数 < 2 或估算长度
< 0.55 m）。

polygon 规则：去连续重复点，若首尾相同则去掉末点；`parkingSpace` 至少 4 点，其他至少 3 点，
不足则丢弃。line 规则：取 `stopLines`（优先）或 `position` 的第一条 curve，去连续重复点，
不足 2 点则丢弃。

### 4.2 `attributes.json`（`TargetAttributes`）

```json
{
  "header": { "...": "仅包含目标中出现的字段" },
  "lanes": [],
  "roads": [],
  "overlaps": [],
  "signals": [],
  "other": []
}
```

| 字段         | 说明                                                                                                                                                                                                                                                                                                                                   |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `header`     | `version / date / district / generation / rev_major / rev_minor / vendor`（字节字段按 latin1 解码为字符串）、`projection: { proj? }`、`left / top / right / bottom`（仅包含目标中出现的字段）。                                                                                                                                        |
| `lanes[]`    | 与 `draw.json.lanes` 同序：`id / type / turn / direction / speedLimit? / junctionId / predecessorIds / successorIds / leftNeighborForwardIds / rightNeighborForwardIds / leftNeighborReverseIds / rightNeighborReverseIds / selfReverseLaneIds / overlapIds / leftBoundaryTypes / rightBoundaryTypes / leftVirtual? / rightVirtual?`。 |
| `roads[]`    | 与 `draw.json.roads` 同序：`id / type? / junctionId / sections[]`；section 含 `id`、过滤到配方 lane 集合的 `laneIds`、可选 `boundaryEdgeTypes: { outer: string[], holes: string[][] }`。                                                                                                                                               |
| `overlaps[]` | `id / objects[] / regionOverlapIds / regionOverlaps?`。`objects` 为 `{ objectType, objectId, laneOverlapInfo? , regionOverlapId? }`；`regionOverlaps` 仅在存在非空 polygon 时出现，包含 `id` 与 `polygons[].points`。                                                                                                                  |
| `signals[]`  | `id / type / signInfo[{ type }] / subsignals[{ id, type, location? }] / overlapIds`。                                                                                                                                                                                                                                                  |
| `other[]`    | 其余实体：`entityType / id / type? / heading? / junctionId? / name? / overlapIds`。`barrierGate` 与 `area` 的 `type` 必填，`parkingSpace` 的 `heading` 必填。                                                                                                                                                                          |

边界类型条目结构为 `{ s?: number, types: string[] }`；`leftVirtual` / `rightVirtual` 仅在 proto
显式设置时出现。`signal.signInfo` 当前枚举只包含 `NO_RIGHT_TURN_ON_RED`（可为空数组）。
`attributes.json` 的字段布局与 Toolbox「Entity attributes」对话框的 TSV 列一一对应，由
`exactMapRetrace.ts` 转成 TSV 批次应用。

### 4.3 `target-meta.json`（`TargetMeta`）

`map`、`targetFile`、`sourceFile`、`bytes`（UTF-8 字节数）、`toleranceMeters: 0`、`projection`、
`counts`、`recipe`（`lanes / drawableLanes / degenerateLanes / roads / polygons / lines`）、`stats`。

### 4.4 `target-report.json`（目标构建报告）

由 `tests/e2e/build-retrace-targets.spec.ts` 写出：`map`、`sourceFile`、`originalCounts`、
`targetCounts`、`targetTopLevelBlocks`（`raw` 顶层块计数、`counts` 实体计数、`hasHeader`、
`hasEditorMeta`）、`pointsBefore`、`pointsAfter`、`updatedEntities`、`resultText`、
`toolboxPointsBefore`、`toolboxPointsAfter`、`exportFilename`、`bytes`、`timings`
（`importMs / simplifyMs / exportMs / totalMs`）。重新生成 `base_map.txt` 时该 spec 会删除旧
`draw.json`、`attributes.json` 与 `target-meta.json`，要求重新执行 `build-recipes`。

### 4.5 `map-exactness.json`（聚合报告）

```json
{
  "generatedAt": "…",
  "targetDir": ".tmp/retrace-targets",
  "exportDir": ".tmp/retrace-exports/maps",
  "tolerances": { "absEpsilon": 0.000001, "relEpsilon": 1e-12 },
  "geometryUnits": "meters",
  "summary": {
    "total": 16,
    "exact": 16,
    "failed": 0,
    "nonGeometryDiffs": 0,
    "entitySetDiffs": 0,
    "geometryMissing": 0,
    "maxGeometryDeltaMeters": 0.0123
  },
  "maps": [
    {
      "map": "demo",
      "targetFile": ".tmp/retrace-targets/demo/base_map.txt",
      "exportFile": ".tmp/retrace-exports/maps/demo.txt",
      "exact": true,
      "nonGeometryEqual": true,
      "nonGeometryDiffs": 0,
      "entitySetEqual": true,
      "entitySetDiffs": 0,
      "geometryMissing": 0,
      "geometryMaxDeltaMeters": 0.0123,
      "geometryMeanDeltaMeters": 0.0011,
      "geometryComparisons": 1234,
      "geometryPointComparisons": 5678,
      "geometryDiffs": [],
      "geometryTruncated": false,
      "diffs": 0,
      "maxDelta": 0,
      "truncated": false,
      "numericComparisons": 4567,
      "leafComparisons": 8901,
      "pathDiffs": [],
      "entityCounts": { "expected": 120, "actual": 120, "matched": 120 },
      "target": {
        "counts": { "lane": 100, "road": 20 },
        "hasHeader": true,
        "hasEditorMeta": false,
        "topLevelKeys": ["header", "lane", "road"]
      },
      "export": {
        "counts": { "lane": 100, "road": 20 },
        "hasHeader": true,
        "hasEditorMeta": false,
        "topLevelKeys": ["header", "lane", "road"]
      },
      "timingsMs": 123
    }
  ]
}
```

`VerifyMapReport` 字段说明：

| 字段                                | 说明                                                                                                                                                                                |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `map`                               | 目标目录名。                                                                                                                                                                        |
| `targetFile` / `exportFile`         | 相对 cwd 的路径。                                                                                                                                                                   |
| `exact`                             | `nonGeometryDiffs === 0 && entitySetEqual && geometryMissing === 0`。                                                                                                               |
| `nonGeometryEqual`                  | `nonGeometryDiffs === 0 && entitySetEqual`（忽略几何缺失）。                                                                                                                        |
| `nonGeometryDiffs`                  | 匹配实体、顶层与 header 的非几何字段差异数。                                                                                                                                        |
| `entitySetEqual` / `entitySetDiffs` | 每个实体 bucket 是否按 `entityType + id` 完全一致；缺失、多余、重复 ID、无 ID 条目计入差异数。                                                                                      |
| `geometryMissing`                   | 任一侧缺失的核心几何槽位数量（curve / polygon / point / curve-array、含点的 road boundary）。                                                                                       |
| `geometryMaxDeltaMeters`            | 所有几何点/采样测量中的最大偏差（米）。                                                                                                                                             |
| `geometryMeanDeltaMeters`           | 所有几何点/采样测量偏差的算术平均（米）。                                                                                                                                           |
| `geometryComparisons`               | 几何特征对比较次数（curve、polygon、point、scalar、samples）。                                                                                                                      |
| `geometryPointComparisons`          | 折叠进平均值的点/折线/标量测量次数。                                                                                                                                                |
| `geometryDiffs`                     | 最多 `maxDiffs` 条几何差异 `{ path, kind, maxDeltaMeters?, meanDeltaMeters?, expected?, actual? }`；`kind` ∈ `curve / polygon / point / curve-array / scalar / samples / missing`。 |
| `geometryTruncated`                 | `geometryDiffs` 是否被截断。                                                                                                                                                        |
| `error`                             | 仅在导出缺失或解码抛错时出现；此时 `diffs: 1`、`maxDelta: 0`、`pathDiffs: []`、`exact: false`。                                                                                     |
| `diffs`                             | `nonGeometryDiffs + entitySetDiffs`（不包含几何数值偏差）。                                                                                                                         |
| `maxDelta`                          | 非几何数值叶子比较中的最大绝对差。                                                                                                                                                  |
| `truncated`                         | 非几何/实体集合差异是否因 `maxDiffs` 只保留了部分 `pathDiffs`。                                                                                                                     |
| `numericComparisons`                | 参与非几何比较的数值叶子对数。                                                                                                                                                      |
| `leafComparisons`                   | 计入叶子比较的节点数（数值、null、bytes、数组、标量等）。                                                                                                                           |
| `pathDiffs`                         | 最多 `maxDiffs` 条 `{ path, kind, expected, actual, delta? }`。                                                                                                                     |
| `entityCounts`                      | `{ expected, actual, matched }` 实体数量。                                                                                                                                          |
| `target` / `export`                 | 解码后顶层摘要：`counts`（仅非空数组字段）、`hasHeader`、`hasEditorMeta`、`topLevelKeys`。                                                                                          |
| `timingsMs`                         | 单地图比较耗时。                                                                                                                                                                    |

`summary = { total, exact, failed, nonGeometryDiffs, entitySetDiffs, geometryMissing,
maxGeometryDeltaMeters }`，其中 `failed` 统计所有 `exact=false` 与出错目标。

## 5. 严格比较规则

### 5.1 `compareExactMapTrees`（`verify` 使用）

比较对象是 `decodeMapText` 解码后的 Apollo 地图对象树。

1. **实体匹配**：每个 repeated bucket（`lane / road / overlap / signal / crosswalk /
junction / pncJunction / parkingSpace / clearArea / area / stopSign / yieldSign /
speedBump / barrierGate / rsu`）按 `entityType + id` 建索引，数组顺序不影响匹配。
2. **实体集合**：缺失 ID 记 `missing`，多余 ID 记 `extra`，重复 ID 记 `length`，无 ID 条目记
   `value`；都计入 `entitySetDiffs` 并使 `entitySetEqual=false`。
3. **非几何字段**：对匹配实体调用 `stripEntityGeometry` 移除几何槽位后，与顶层非实体字段一起
   交给 `compareProtoTrees` 严格比较。数值判定为
   `|expected - actual| <= absEpsilon + relEpsilon * max(|expected|, |actual|)`（CLI 默认
   `abs 1e-6 / rel 1e-12`）；`NaN` 与 `NaN` 相等，正负零相等，非有限数仅与自身相等。
4. **字节字段**：`Uint8Array` 严格逐字节相等，长度不同记 `bytes` 并给出长度，内容不同报告首个
   不同字节位置。
5. **对象键与数组**：对象键集合比较（忽略插入顺序）；数组顺序敏感，长度不同记 `length` 并继续
   比较公共前缀。
6. **`editor_meta`**：作为普通顶层字段参与非几何比较。目标通常没有 `editor_meta`，导出多出时
   记 `extra`、缺失时记 `missing`，两者都会使 `exact=false`。
7. **差异分类**：`type / value / missing / extra / length / bytes`；路径形如
   `lane[lane_0].predecessor[0].id`。
8. **截断**：差异总数完整统计，`pathDiffs` 只保留前 `maxDiffs` 条，超出置 `truncated: true`。

### 5.2 几何偏差规则（`scripts/exact/geometry.ts`）

几何槽位从非几何比较中剥离，由 `compareEntityGeometry` 单独度量：

| 实体类型                                                                                             | 几何槽位                                                                                                                                                                                                         |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lane`                                                                                               | `central_curve`、`left_boundary.curve`、`right_boundary.curve`、`length`、左右边界 `length`、`left_sample / right_sample / left_road_sample / right_road_sample`、曲线段 `s / start_position / heading / length` |
| `road`                                                                                               | `section[].boundary.outer_polygon` 与 `hole[]` 的每条 edge `curve`                                                                                                                                               |
| `overlap`                                                                                            | `region_overlap[].polygon`                                                                                                                                                                                       |
| `signal`                                                                                             | `boundary` 多边形、`stop_line` 曲线、`subsignal[].location`                                                                                                                                                      |
| polygon 实体（`junction / pncJunction / parkingSpace / crosswalk / clearArea / area / barrierGate`） | `polygon`                                                                                                                                                                                                        |
| `barrierGate / stopSign / yieldSign`                                                                 | `stop_line` 曲线                                                                                                                                                                                                 |
| `speedBump`                                                                                          | `position` 曲线                                                                                                                                                                                                  |

度量方式：

- **点集 / 折线**：对期望点集的每个点求到实际折线的最短欧氏距离，反向再求一次，取全部测量值的
  最大值与平均值；polygon 按闭合环处理。距离单位为米（解码后的投影坐标）。
- **曲线段元数据**：`s / heading / length` 为标量绝对差；`start_position` 为点距离。字段缺失时
  按几何点合成（`length` = 折线长度、`heading` = 首段方向、`s` = 累计长度、`start_position` =
  首点）。
- **宽度采样**：`left_sample / right_sample / left_road_sample / right_road_sample` 按 `s`
  排序后对两端与并集位置做线性插值，比较宽度差的绝对值；采样点数量可以不同。
- **缺失**：核心几何槽位（curve、polygon、point、curve-array，以及含点的 road boundary）在
  一侧缺失时记入 `geometryMissing` 并写入 `kind: 'missing'` 的 `geometryDiffs`。宽度采样按
  `s` 剖面比较（缺失采样以宽度 0 参与计算），不单独计入 `geometryMissing`；可选标量元数据
  （`length` / `s` / `heading`）在一侧缺失时按几何合成后比较。几何缺失使 `exact=false`；
  数值偏差仅写入 `geometryMaxDeltaMeters` / `geometryMeanDeltaMeters` / `geometryDiffs`，不
  改变 `exact`。

实现与性能（报告字段与 schema 不变）：

- **浅视图剥离**：`stripEntityGeometry` 按需浅拷贝受影响的容器并返回只读视图；未改动的嵌套值
  与数组与输入共享、不做深拷贝。几何数组条目（如 road boundary edge）保留 `{}` 占位以保持与
  几何比较器的索引对齐，纯几何可选容器折叠删除。
- **解析曲线复用**：`parseCurve` 对每条原始 curve 解析一次，缓存展平点与逐段点，供点到折线
  距离、曲线段元数据与派生长度共用。
- **点集快速路径与空间网格**：`comparePointSets` 先以 `pointSetsEqual` 判定点序列完全相同并
  直接计入比较次数；不同时构建分段折线，当查询点数 ≥ 32 且线段数 ≥ 64 时使用均匀空间网格
  （BBox 预筛、按环搜索并由未搜索区域距离下界提前终止，超大线段单独处理）计算双向最短距离。
- 报告输出字段（`geometryMaxDeltaMeters` / `geometryMeanDeltaMeters` / `geometryComparisons` /
  `geometryPointComparisons` / `geometryDiffs` / `geometryMissing` 等）保持不变。

### 5.3 `compareProtoTrees`（低层比较器）

`compareProtoTrees(expected, actual, { absEpsilon=1e-5, relEpsilon=1e-12, maxDiffs=50 })`
对任意解码对象树做顺序敏感的严格比较，`compareExactMapTrees` 用它对顶层非实体字段与剥离几何后的
实体字段进行比较，单测也直接覆盖其容差、类型、bytes、`editor_meta`、数组顺序与截断行为。

## 6. 分片与并行

`exact-map-cli` 本身没有专门的分片分支：它只发现 `--target-dir` 下哪些直接子目录含
`base_map.txt`，并按 `<exportDir>/<map>.txt` 查找对应导出。

- 若目标目录包含只有绘制配方、没有完整导出的分区目录（例如只用于并行绘制练习的
  `EXACT_MAP_DRAW_ONLY` 目标），直接跑全量 `verify` 会把这些目录判为
  `missing export file` 失败。
- 验证完整地图导出时使用 `--map <完整地图名>`，或为每个目标目录准备对应导出文件。
- 并行场景复刻使用 `DRAW_SCENARIO_SHARD=<i>/<total>`（见 [retrace 脚本参考](./retrace-scripts.md)）；
  并行地图复刻通过不同地图分配、独立预览端口与独立 `--out` 目录完成。

## 7. 与 Playwright 包装器的关系

`tests/e2e/verify-retrace-map-exports.spec.ts` 是 `exact-map-cli verify` 的离线包装器：若目标目录
存在任意含 `base_map.txt` 的子目录就执行 `verify`，并断言退出码为 0 且：

- `summary.failed === 0`、`summary.exact === summary.total`；
- `summary.nonGeometryDiffs === 0`、`summary.entitySetDiffs === 0`、`summary.geometryMissing === 0`；
- `summary.maxGeometryDeltaMeters` 为有限数；
- 每个地图 `exact=true`、`nonGeometryEqual=true`、`entitySetEqual=true`、`geometryMissing=0`、
  `geometryComparisons > 0`、几何最大/平均偏差为有限数。

包装器读取的环境变量：

| 环境变量                 | 默认值                                    |
| ------------------------ | ----------------------------------------- |
| `RETRACE_TARGET_DIR`     | `.tmp/retrace-targets`                    |
| `RETRACE_MAP_EXPORT_DIR` | `.tmp/retrace-exports/maps`               |
| `RETRACE_MAP_REPORT`     | `.tmp/retrace-reports/map-exactness.json` |

## 8. 示例

```bash
# 1) 目标生成后派生绘制配方、属性表与元数据（全部目标）
node scripts/exact-map-cli.mjs build-recipes

# 只处理部分目标，并查看统计
node scripts/exact-map-cli.mjs build-recipes --map demo,borregas_ave
node scripts/exact-map-cli.mjs target-summary --map demo

# 2) 校验全部目标导出
node scripts/exact-map-cli.mjs verify

# 只校验指定地图 / 收紧数值容差 / 改报告位置
node scripts/exact-map-cli.mjs verify --map sunnyvale
node scripts/exact-map-cli.mjs verify --abs-epsilon 1e-6 --rel-epsilon 0 --max-diffs 10
node scripts/exact-map-cli.mjs verify \
  --target-dir .tmp/retrace-targets \
  --export-dir .tmp/retrace-exports/maps \
  --report .tmp/retrace-reports/map-exactness.json

# 3) 通过 Playwright 包装器做同样校验
RETRACE_TARGET_DIR=.tmp/retrace-targets \
RETRACE_MAP_EXPORT_DIR=.tmp/retrace-exports/maps \
  pnpm exec playwright test tests/e2e/verify-retrace-map-exports.spec.ts --project=chromium
```

预期：所有被验证目标满足 `exact=true`、`nonGeometryDiffs=0`、`entitySetDiffs=0`、
`geometryMissing=0`；`maxDelta` 处于浮点误差量级，`geometryMaxDeltaMeters` 与
`geometryMeanDeltaMeters` 反映真实 UI 点击的几何偏差并以米为单位报告。

## 9. 相关文档

- [精确复刻流水线](../architecture/exact-retrace-pipeline.md)
- [retrace 脚本参考](./retrace-scripts.md)
- [精确复刻与校验](../guide/exact-retrace-and-verification.md)
- [地图下采样与实体属性](../guide/map-downsampling-and-attributes.md)
- [测试](../contributing/testing.md)
