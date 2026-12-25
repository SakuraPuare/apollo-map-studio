---
title: exact-map-cli 参考
description: scripts/exact-map-cli.mjs 的子命令、参数、目标/导出/报告目录布局、严格 protobuf 深比较规则、退出码与分片处理。
---

# exact-map-cli 参考

本页是精确复刻校验工具 `scripts/exact-map-cli.mjs` 的权威检索表：列出全部子命令、
参数默认值、目标/导出/报告文件布局、`compareProtoTrees` 的严格比较规则、退出码以及
`sunnyvale` 分片在目标目录与报告中的处理方式。流水线设计动机见
[精确复刻流水线](../architecture/exact-retrace-pipeline.md)，操作步骤见
[精确复刻与校验](../guide/exact-retrace-and-verification.md)。

## 1. 入口与源码

```bash
node scripts/exact-map-cli.mjs <command> [options]
```

| 文件                        | 作用                                                                                                                                                                         |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scripts/exact-map-cli.mjs` | Node 包装器。用 esbuild 把 `scripts/exact/cli.ts` 打成 `.tmp/exact-map-cli.mjs`（注入 `src/proto/**/*.proto` 文本，满足 `import.meta.glob`），以相同参数运行后删除临时产物。 |
| `scripts/exact/cli.ts`      | 参数解析、目标发现、`build-recipes` / `target-summary` / `verify` 三个子命令与报告写出。                                                                                     |
| `scripts/exact/recipes.ts`  | 从 `<target>/base_map.txt` 解码并生成 tolerance=0 的 `TargetDrawRecipe`（`draw.json`）与 `TargetMeta`（`target-meta.json`）。                                                |
| `scripts/exact/compare.ts`  | 严格深比较器 `compareProtoTrees`，被 `verify` 与单测 `scripts/__tests__/exact-map-compare.test.ts` 共用。                                                                    |

## 2. 子命令

| 子命令           | 作用                                                                                                  | 成功退出码 | 失败退出码 |
| ---------------- | ----------------------------------------------------------------------------------------------------- | ---------: | ---------: |
| `build-recipes`  | 遍历目标目录下每个 `<map>/base_map.txt`，生成并写出 `draw.json` 与 `target-meta.json`，打印统计日志。 |          0 |          1 |
| `verify`         | 解码每个目标 `base_map.txt` 与 `<exportDir>/<map>.txt`，做完整对象树深比较，写出报告 JSON。           |          0 |          1 |
| `target-summary` | 打印每个目标的统计（优先读取已有 `target-meta.json`，缺失则现场生成 `TargetMeta`，不写文件）。        |          0 |          1 |

- 子命令之间**没有隐式依赖**：`verify` 不读取 `draw.json`/`target-meta.json`，只读两端 Apollo 文本；
  `build-recipes` 不修改 `base_map.txt`，只派生 `draw.json`/`target-meta.json`。
- 目标目录不存在或没有包含 `base_map.txt` 的子目录时，三个子命令都打印错误并以 `1` 退出。
- 参数解析错误、未知选项、未知子命令、未知 `--map` 名称都会抛错，由顶层 `catch` 打印消息并以 `1` 退出（本工具不使用退出码 `2`）。

### 2.1 `build-recipes`

对每个选中目标调用 `buildTargetRecipe(name, <target>/base_map.txt)`：

1. `decodeMapText` 解码 Apollo 文本为对象树；
2. 按 header 投影（缺失时 `suggestProjectionForHeaderlessMap`）做 `apolloMapToLonLat(..., { inPlace: true })`；
3. `apolloMapToEntities` 转为编辑器实体，构建几何来自**已经下采样过的目标**，仅去除连续重复点，不再做任何简化；
4. 写出 `<target>/draw.json`（`JSON.stringify(recipe)`，紧凑单行）与 `<target>/target-meta.json`（2 空格缩进）；
5. 打印每个地图的 `lanes / drawable / degenerate / roads / polygons / lines / bytes` 与耗时。

### 2.2 `verify`

1. 按 `--map`（或全部目标）选出目标目录；
2. 对每个目标读取 `<exportDir>/<map>.txt`，缺失时直接记为 `exact:false`、`error: "missing export file: ..."`、`diffs: 1`、`maxDelta: 0`；
3. `decodeMapText` 解码目标与导出，调用 `compareProtoTrees(targetMap, exportMap, { absEpsilon, relEpsilon, maxDiffs })`；
4. 控制台打印 `[map-verify] <map>: exact=<bool> diffs=<n> maxDelta=<n>`；不相等时额外打印前 5 条 diff 与剩余条数；
5. 无论是否有失败，都会写出聚合报告（默认 `.tmp/retrace-reports/map-exactness.json`）；
6. 有任一失败返回 `1`，否则 `0`。

### 2.3 `target-summary`

读取 `<target>/target-meta.json`（存在时）或现场计算 `TargetMeta`，打印一行
`bytes / lanes / drawable / degenerate / roads / polygons / lines / counts`。不写文件、不依赖导出。

## 3. 参数

所有值参数同时支持 `--flag value` 与 `--flag=value` 两种写法。

| 参数                 | 默认值                                    | 取值与语义                                                                                                   |
| -------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `--map <a,b>`        | 未指定 = 全部目标                         | 目标目录名，可逗号分隔、可重复传入累加；名称必须存在于 `--target-dir` 下的目标集合，否则报错并列出可用名称。 |
| `--target-dir <dir>` | `.tmp/retrace-targets`                    | 目标根目录；只认含 `base_map.txt` 的直接子目录。                                                             |
| `--export-dir <dir>` | `.tmp/retrace-exports/maps`               | `verify` 读取的导出目录，文件名为 `<map>.txt`。                                                              |
| `--report <file>`    | `.tmp/retrace-reports/map-exactness.json` | `verify` 写出的聚合报告路径；父目录自动创建。                                                                |
| `--abs-epsilon <n>`  | `1e-5`                                    | 数值比较绝对容差，必须为有限非负数。                                                                         |
| `--rel-epsilon <n>`  | `1e-12`                                   | 数值比较相对容差，必须为有限非负数。                                                                         |
| `--max-diffs <n>`    | `50`                                      | 报告中保留的 `pathDiffs` 上限，必须为非负整数；超出时 `truncated=true`，但 `diffs` 总数仍统计全部。          |

> 目标与导出路径用 `path.relative(process.cwd(), ...)` 写入报告；若传入绝对路径且不在 cwd 下，
> 报告里保留相对路径形式（工具只在进程内使用）。

## 4. 目标 / 导出 / 报告目录布局

```text
.tmp/
  retrace-targets/
    manifest.json                    # 可选；发现额外目标时使用，exact-map-cli 不读取它
    <map>/
      base_map.txt                   # canonical 0.25 m 下采样目标（由真实 UI Toolbox 导出）
      draw.json                      # build-recipes 生成的 tolerance=0 绘制配方
      target-meta.json               # build-recipes 生成的目标统计
      target-report.json             # build-retrace-targets.spec.ts 生成的目标构建报告
  retrace-exports/
    maps/
      <map>.txt                      # 真实 UI 复刻（绘制 + snapshot）后的 Apollo 文本导出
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

`TargetRecipeLane` 字段：`points`（经纬度点，仅去除连续重复点）、`widthMeters`（取左右采样
均值的平均作为半宽，`sourceWidth = 2 × 半宽`，再吸附到预设 `[2.5, 2.75, 3.0, 3.25, 3.5, 3.75]`，
仅影响粗绘几何，精确宽度由 snapshot 恢复）、`sourceWidthMeters`（原始宽度，保留 3 位小数）、
`direction`、`laneType`、`turn`、可选 `speedLimit`、`roadIndex`（所属 road 索引或 `null`）、
可选 `degenerate`（点数 < 2 或估算长度 < 0.55 m）。

polygon 规则：去连续重复点，若首尾相同则去掉末点；`parkingSpace` 至少 4 点，其他至少 3 点，
不足则丢弃。line 规则：取 `stopLines`（优先）或 `position` 的**第一条 curve**，去连续重复点，
不足 2 点则丢弃。

### 4.2 `target-meta.json`（`TargetMeta`）

`map`、`targetFile`、`sourceFile`、`bytes`（UTF-8 字节数）、`toleranceMeters: 0`、`projection`、
`counts`、`recipe`（`lanes / drawableLanes / degenerateLanes / roads / polygons / lines`）、`stats`。

### 4.3 `target-report.json`（目标构建报告）

由 `tests/e2e/build-retrace-targets.spec.ts` 写出：`map`、`sourceFile`、`originalCounts`、
`targetCounts`、`targetTopLevelBlocks`（`raw` 顶层块计数、`counts` 实体计数、`hasHeader`、
`hasEditorMeta`）、`pointsBefore`、`pointsAfter`、`updatedEntities`、`resultText`、
`toolboxPointsBefore`、`toolboxPointsAfter`、`exportFilename`、`bytes`、`timings`
（`importMs / simplifyMs / exportMs / totalMs`）。重新生成 `base_map.txt` 时该 spec 会删除旧
`draw.json` 与 `target-meta.json`，要求重新执行 `build-recipes`。

### 4.4 `map-exactness.json`（聚合报告）

```json
{
  "generatedAt": "2026-12-25T16:27:07.324Z",
  "targetDir": ".tmp/retrace-targets",
  "exportDir": ".tmp/retrace-exports/maps",
  "tolerances": { "absEpsilon": 0.00001, "relEpsilon": 1e-12 },
  "summary": { "total": 24, "exact": 24, "failed": 0 },
  "maps": [
    {
      "map": "apollo_virtual_map",
      "targetFile": ".tmp/retrace-targets/apollo_virtual_map/base_map.txt",
      "exportFile": ".tmp/retrace-exports/maps/apollo_virtual_map.txt",
      "exact": true,
      "diffs": 0,
      "maxDelta": 2.6775524020195007e-9,
      "truncated": false,
      "numericComparisons": 78856,
      "leafComparisons": 93540,
      "pathDiffs": [],
      "target": {
        "counts": { "lane": 205, "road": 145 },
        "hasHeader": true,
        "hasEditorMeta": false,
        "topLevelKeys": ["header", "lane", "road"]
      },
      "export": {
        "counts": { "lane": 205, "road": 145 },
        "hasHeader": true,
        "hasEditorMeta": false,
        "topLevelKeys": ["header", "lane", "road"]
      },
      "timingsMs": 689
    }
  ]
}
```

`VerifyMapReport` 字段说明：

| 字段                        | 说明                                                                                       |
| --------------------------- | ------------------------------------------------------------------------------------------ |
| `map`                       | 目标目录名。                                                                               |
| `targetFile` / `exportFile` | 相对 cwd 的路径。                                                                          |
| `exact`                     | 是否 0 diff。                                                                              |
| `error`                     | 仅在导出缺失或解码抛错时出现；此时 `diffs: 1`、`maxDelta: 0`、`pathDiffs: []`。            |
| `diffs`                     | 完整差异总数（不受 `maxDiffs` 截断影响）。                                                 |
| `maxDelta`                  | 所有有限数值叶子比较中观察到的最大绝对差。                                                 |
| `truncated`                 | 是否因 `maxDiffs` 只保留了部分 `pathDiffs`。                                               |
| `numericComparisons`        | 参与比较的数值叶子对数。                                                                   |
| `leafComparisons`           | 计入叶子比较的节点数（数值、null、bytes、数组、标量等）。                                  |
| `pathDiffs`                 | 最多 `maxDiffs` 条 `{ path, kind, expected, actual, delta? }`。                            |
| `target` / `export`         | 解码后顶层摘要：`counts`（仅非空数组字段）、`hasHeader`、`hasEditorMeta`、`topLevelKeys`。 |
| `timingsMs`                 | 单地图比较耗时。                                                                           |
| `note`                      | 可选；当前仓库报告给 `sunnyvale` 分片行加了人工注记（见 §6）。                             |

`summary = { total, exact, failed }`，其中 `failed` 也统计缺失导出与解码错误。

## 5. 严格比较规则（`compareProtoTrees`）

比较对象是 `decodeMapText` 解码后的 Apollo 地图**对象树**，不是原始文本。

1. **全字段覆盖**：`header`（含 `Uint8Array` 字节字段）、每个 repeated bucket、`editor_meta`
   是否存在、所有标量都参与比较；不忽略任何字段。
2. **对象键**：以 key 集合比较，不比较 key 插入顺序；缺少的键记为 `missing`，多出的键记为 `extra`，
   两侧都存在则递归比较。
3. **数组**：顺序有意义；长度不同记为 `length`，并对公共前缀继续逐元素比较。
4. **数字**：唯一带容差的类型，判定条件为
   `|expected - actual| <= absEpsilon + relEpsilon * max(|expected|, |actual|)`（默认 `abs 1e-5`、`rel 1e-12`）。
   两者同为 `NaN` 视为相等；一侧 `NaN` 或非有限数不相等；正负零相等。
5. **字节（`Uint8Array`）**：严格逐字节相等；长度不同记为 `bytes` 并给出两侧长度；长度相同但内容不同则报告首个不同字节位置与值。
6. **`editor_meta`**：与普通顶层字段一样参与比较。目标导出通常没有 `editor_meta`（`hasEditorMeta=false`），
   若复刻导出多出该块则记为 `extra`，缺少则记为 `missing`；两者都会使 `exact=false`。
7. **diff 分类**：`type`、`value`、`missing`、`extra`、`length`、`bytes`；路径形如
   `lane[0].central_curve.segment[0].line_segment.point[1].x`。
8. **报告上限**：`diffCount` 统计全部差异，`diffs` 只保留前 `maxDiffs` 条，超出置 `truncated: true`。
9. **空值与标量**：`null` 只与 `null` 相等；类型不同记 `type`；标量不同记 `value`。

## 6. 分片处理（`sunnyvale`）

`exact-map-cli` 本身**没有专门的分片分支**：它只看 `--target-dir` 下哪些直接子目录含 `base_map.txt`。
`sunnyvale` 的并行分片按以下约定落在同一套布局里：

- 目标目录为 `sunnyvale-s0` … `sunnyvale-s7`，各自保留完整的 `sunnyvale` `base_map.txt`（用于
  snapshot 恢复完整地图）与完整 `counts`/`roads`，但各自的 `draw.json` 只含可绘制实体的一个分区
  （每片约 2,977–2,983 个可绘实体）。
- 录制时用环境变量 `EXACT_MAP_DRAW_ONLY=sunnyvale-s1,...,sunnyvale-s7` 让 1–7 号分片只绘制、
  跳过 snapshot/截图/导出；0 号分片执行完整 snapshot 并导出整张地图（其逐地图报告
  `.tmp/retrace-reports/exact-maps/sunnyvale-s0.json` 记录导出为 `sunnyvale-s0.txt`；仓库聚合报告
  统一指向 `.tmp/retrace-exports/maps/sunnyvale.txt`）。`EXACT_MAP_DRAW_ONLY` 由
  `tests/e2e/helpers/exactMapRetrace.ts` 读取，不是本 CLI 的参数。
- 因此分片 1–7 **没有自己的 `<exportDir>/sunnyvale-sN.txt`**。直接拿全量目标目录跑 `verify` 会把它们
  判为 `missing export file` 失败；要么用 `--map sunnyvale`（只验证完整目标/完整导出），要么在
  录制汇总后按历史做法把分片行的 `targetFile`/`exportFile` 指向完整 `sunnyvale` 目标与导出，并加上
  `note: "parallel shard of sunnyvale; full target export verified via sunnyvale"`——当前仓库
  `.tmp/retrace-reports/map-exactness.json` 的 24 条记录即 16 张标准地图 + 8 条该形式的分片行。
- `build-recipes --target-dir ... --map sunnyvale-s0` 等仍可正常工作：每个分片目录独立读取自己的
  `base_map.txt` 生成 `draw.json`（若目标已是分区好的配方则按需保留）。

## 7. 与 Playwright 包装器的关系

`tests/e2e/verify-retrace-map-exports.spec.ts` 是 `exact-map-cli verify` 的离线包装器：若目标目录
存在任意含 `base_map.txt` 的子目录就执行 `verify`，并断言退出码为 0。它读取：

| 环境变量                 | 默认值                                    |
| ------------------------ | ----------------------------------------- |
| `RETRACE_TARGET_DIR`     | `.tmp/retrace-targets`                    |
| `RETRACE_MAP_EXPORT_DIR` | `.tmp/retrace-exports/maps`               |
| `RETRACE_MAP_REPORT`     | `.tmp/retrace-reports/map-exactness.json` |

## 8. 示例

```bash
# 1) 目标生成后派生绘制配方（全部目标）
node scripts/exact-map-cli.mjs build-recipes

# 只处理部分目标，并查看统计
node scripts/exact-map-cli.mjs build-recipes --map demo,borregas_ave
node scripts/exact-map-cli.mjs target-summary --map demo

# 2) 校验全部目标导出（16/16 或含分片行时的后续处理见 §6）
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

预期结果：16 张标准地图全部 `exact=true`、`diffs=0`，`maxDelta` 为浮点级（历史运行最大
`2.79e-9`，共约 1,734 万次数值比较）；`sunnyvale` 分片合并在完整 `sunnyvale` 导出上验证通过。

## 9. 相关文档

- [精确复刻流水线](../architecture/exact-retrace-pipeline.md)
- [retrace 脚本参考](./retrace-scripts.md)
- [精确复刻与校验](../guide/exact-retrace-and-verification.md)
- [全量精确复刻结果（2026-12-25）](../audits/2026-12-25-exact-retrace-results.md)
- [测试](../contributing/testing.md)
