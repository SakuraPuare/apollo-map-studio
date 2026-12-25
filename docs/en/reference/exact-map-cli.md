---
title: exact-map-cli Reference
description: Subcommands, flags, target/export/report directory layout, strict protobuf deep-comparison rules, exit codes, and sharding behavior of scripts/exact-map-cli.mjs.
---

# exact-map-cli Reference

This page is the authoritative lookup table for the exact retrace verifier `scripts/exact-map-cli.mjs`: all subcommands, flag defaults, target/export/report file layout, strict `compareProtoTrees` rules, exit codes, and how `sunnyvale` shards are handled in the target directory and report. For pipeline design motivation see [Exact retrace pipeline](../architecture/exact-retrace-pipeline.md); for operating steps see [Exact retrace and verification](../guide/exact-retrace-and-verification.md).

## 1. Entry Point and Sources

```bash
node scripts/exact-map-cli.mjs <command> [options]
```

| File                        | Role                                                                                                                                                                                                                              |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scripts/exact-map-cli.mjs` | Node wrapper. Uses esbuild to bundle `scripts/exact/cli.ts` into `.tmp/exact-map-cli.mjs` (injecting `src/proto/**/*.proto` text to satisfy `import.meta.glob`), runs it with the same args, then deletes the temporary artifact. |
| `scripts/exact/cli.ts`      | Argument parsing, target discovery, the three subcommands `build-recipes` / `target-summary` / `verify`, and report writing.                                                                                                      |
| `scripts/exact/recipes.ts`  | Decodes `<target>/base_map.txt` and generates a tolerance=0 `TargetDrawRecipe` (`draw.json`) and `TargetMeta` (`target-meta.json`).                                                                                               |
| `scripts/exact/compare.ts`  | Strict deep comparator `compareProtoTrees`, shared by `verify` and unit tests `scripts/__tests__/exact-map-compare.test.ts`.                                                                                                      |

## 2. Subcommands

| Subcommand       | Behavior                                                                                                                                | Success exit code | Failure exit code |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------: | ----------------: |
| `build-recipes`  | Walk every `<map>/base_map.txt` under the target directory, generate and write `draw.json` and `target-meta.json`, print stats logs.    |                 0 |                 1 |
| `verify`         | Decode each target `base_map.txt` and `<exportDir>/<map>.txt`, deep-compare the complete object tree, write the report JSON.            |                 0 |                 1 |
| `target-summary` | Print stats for each target (prefers an existing `target-meta.json`; otherwise computes `TargetMeta` on the fly without writing files). |                 0 |                 1 |

- There is **no implicit dependency** between subcommands: `verify` does not read `draw.json`/`target-meta.json`, only the two Apollo texts; `build-recipes` does not modify `base_map.txt`, only derives `draw.json`/`target-meta.json`.
- If the target directory does not exist or has no subdirectories containing `base_map.txt`, all three subcommands print an error and exit `1`.
- Argument parse errors, unknown options, unknown subcommands, and unknown `--map` names throw, caught by the top-level `catch` which prints the message and exits `1` (this tool never uses exit code `2`).

### 2.1 `build-recipes`

For each selected target, calls `buildTargetRecipe(name, <target>/base_map.txt)`:

1. `decodeMapText` decodes the Apollo text into an object tree;
2. Applies `apolloMapToLonLat(..., { inPlace: true })` using the header projection (or `suggestProjectionForHeaderlessMap` when missing);
3. `apolloMapToEntities` converts to editor entities; build geometry comes from the **already downsampled target**, only removing consecutive duplicate points, with no further simplification;
4. Writes `<target>/draw.json` (`JSON.stringify(recipe)`, compact single line) and `<target>/target-meta.json` (2-space indent);
5. Prints each map's `lanes / drawable / degenerate / roads / polygons / lines / bytes` and elapsed time.

### 2.2 `verify`

1. Selects target directories by `--map` (or all targets);
2. For each target reads `<exportDir>/<map>.txt`; if missing, immediately records `exact:false`, `error: "missing export file: ..."`, `diffs: 1`, `maxDelta: 0`;
3. `decodeMapText` decodes target and export, then calls `compareProtoTrees(targetMap, exportMap, { absEpsilon, relEpsilon, maxDiffs })`;
4. Prints `[map-verify] <map>: exact=<bool> diffs=<n> maxDelta=<n>`; on inequality also prints the first 5 diffs and the remaining count;
5. Always writes the aggregate report (default `.tmp/retrace-reports/map-exactness.json`), regardless of failures;
6. Returns `1` if any failed, otherwise `0`.

### 2.3 `target-summary`

Reads `<target>/target-meta.json` (when present) or computes `TargetMeta` on the fly, and prints one line of `bytes / lanes / drawable / degenerate / roads / polygons / lines / counts`. Does not write files and does not depend on exports.

## 3. Flags

All value flags support both `--flag value` and `--flag=value`.

| Flag                 | Default                                   | Value and semantics                                                                                                                                                          |
| -------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--map <a,b>`        | unspecified = all targets                 | Target directory name; comma-separated and repeatable (accumulates); names must exist in the target set under `--target-dir`, otherwise it errors and lists available names. |
| `--target-dir <dir>` | `.tmp/retrace-targets`                    | Target root directory; only direct subdirectories containing `base_map.txt` are recognized.                                                                                  |
| `--export-dir <dir>` | `.tmp/retrace-exports/maps`               | Export directory read by `verify`; filenames are `<map>.txt`.                                                                                                                |
| `--report <file>`    | `.tmp/retrace-reports/map-exactness.json` | Aggregate report path written by `verify`; parent directories are created automatically.                                                                                     |
| `--abs-epsilon <n>`  | `1e-5`                                    | Numeric absolute tolerance; must be a finite non-negative number.                                                                                                            |
| `--rel-epsilon <n>`  | `1e-12`                                   | Numeric relative tolerance; must be a finite non-negative number.                                                                                                            |
| `--max-diffs <n>`    | `50`                                      | Upper bound on `pathDiffs` kept in the report; must be a non-negative integer; beyond it `truncated=true`, while total `diffs` still counts all.                             |

> Target and export paths are written into the report with `path.relative(process.cwd(), ...)`; if absolute paths outside cwd are passed, the report keeps the relative form (the tool only uses them in-process).

## 4. Target / Export / Report Directory Layout

```text
.tmp/
  retrace-targets/
    manifest.json                    # optional; used when discovering extra targets, exact-map-cli does not read it
    <map>/
      base_map.txt                   # canonical 0.25 m downsampled target (exported via real UI Toolbox)
      draw.json                      # tolerance=0 drawing recipe generated by build-recipes
      target-meta.json               # target stats generated by build-recipes
      target-report.json             # target build report generated by build-retrace-targets.spec.ts
  retrace-exports/
    maps/
      <map>.txt                      # Apollo text export after real-UI retrace (draw + snapshot)
    screenshots/
      <map>.png                      # optional screenshot from runExactMapRetrace
  retrace-reports/
    exact-maps/
      <map>.json                     # per-map run report from runExactMapRetrace
    map-exactness.json               # aggregate report from exact-map-cli verify
```

### 4.1 `draw.json` (`TargetDrawRecipe`)

| Field                       | Type                                   | Description                                                                                                                                          |
| --------------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `schemaVersion`             | `1`                                    | Recipe version.                                                                                                                                      |
| `name`                      | `string`                               | Target directory name.                                                                                                                               |
| `sourceFile` / `targetFile` | `string`                               | Both are `<targetDir>/<map>/base_map.txt` paths relative to cwd.                                                                                     |
| `format`                    | `'txt'`                                | Target format.                                                                                                                                       |
| `projection`                | `string`                               | Header PROJ string; for headerless maps, projection suggested from sample points.                                                                    |
| `toleranceMeters`           | `0`                                    | Geometry is no longer simplified again.                                                                                                              |
| `bounds`                    | `[[minLon, minLat], [maxLon, maxLat]]` | Lon/lat bounding box of all lane/polygon/line points; `[[0,0],[0,0]]` when empty.                                                                    |
| `counts`                    | `Record<string, number>`               | Entity counts by `entityType` from `apolloMapToEntities` (all entities including road/overlap).                                                      |
| `lanes`                     | `TargetRecipeLane[]`                   | All lanes (including non-drawable `degenerate` ones).                                                                                                |
| `roads`                     | `TargetRecipeRoad[]`                   | `sections: number[][]` (lane indices), optional `junctionId`.                                                                                        |
| `polygons`                  | `TargetRecipePolygon[]`                | `element` ∈ `junction / pncJunction / parkingSpace / crosswalk / clearArea / area`.                                                                  |
| `lines`                     | `TargetRecipeLine[]`                   | `element` ∈ `signal / stopSign / yieldSign / speedBump / barrierGate`.                                                                               |
| `stats`                     | `TargetRecipeStats`                    | Source/recipe point counts: `sourceLanePoints / recipeLanePoints / sourcePolygonPoints / recipePolygonPoints / sourceLinePoints / recipeLinePoints`. |

`TargetRecipeLane` fields: `points` (lon/lat points, only consecutive duplicates removed), `widthMeters` (from source half-width `average(leftSamples + rightSamples)/2 × 2` snapped to presets `[2.5, 2.75, 3.0, 3.25, 3.5, 3.75]`; affects only coarse drawing geometry, exact width restored by snapshot), `sourceWidthMeters` (original width, 3 decimals), `direction`, `laneType`, `turn`, optional `speedLimit`, `roadIndex` (owning road index or `null`), optional `degenerate` (fewer than 2 points or estimated length < 0.55 m).

Polygon rules: remove consecutive duplicate points; if first equals last, drop the last point; `parkingSpace` needs at least 4 points, others at least 3, otherwise dropped. Line rules: take the **first curve** of `stopLines` (preferred) or `position`, remove consecutive duplicates, drop if fewer than 2 points.

### 4.2 `target-meta.json` (`TargetMeta`)

`map`, `targetFile`, `sourceFile`, `bytes` (UTF-8 byte count), `toleranceMeters: 0`, `projection`, `counts`, `recipe` (`lanes / drawableLanes / degenerateLanes / roads / polygons / lines`), `stats`.

### 4.3 `target-report.json` (target build report)

Written by `tests/e2e/build-retrace-targets.spec.ts`: `map`, `sourceFile`, `originalCounts`, `targetCounts`, `targetTopLevelBlocks` (raw top-level block counts, `counts` entity counts, `hasHeader`, `hasEditorMeta`), `pointsBefore`, `pointsAfter`, `updatedEntities`, `resultText`, `toolboxPointsBefore`, `toolboxPointsAfter`, `exportFilename`, `bytes`, `timings` (`importMs / simplifyMs / exportMs / totalMs`). When regenerating `base_map.txt`, that spec deletes old `draw.json` and `target-meta.json`, requiring `build-recipes` to be rerun.

### 4.4 `map-exactness.json` (aggregate report)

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

`VerifyMapReport` fields:

| Field                       | Description                                                                                                             |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `map`                       | Target directory name.                                                                                                  |
| `targetFile` / `exportFile` | Paths relative to cwd.                                                                                                  |
| `exact`                     | Whether there are 0 diffs.                                                                                              |
| `error`                     | Present only when export is missing or decoding throws; then `diffs: 1`, `maxDelta: 0`, `pathDiffs: []`.                |
| `diffs`                     | Total diff count (unaffected by `maxDiffs` truncation).                                                                 |
| `maxDelta`                  | Largest absolute delta observed across all finite numeric leaf comparisons.                                             |
| `truncated`                 | Whether only some `pathDiffs` were kept due to `maxDiffs`.                                                              |
| `numericComparisons`        | Number of numeric leaf pairs compared.                                                                                  |
| `leafComparisons`           | Number of nodes counted as leaf comparisons (numbers, null, bytes, arrays, scalars, etc.).                              |
| `pathDiffs`                 | Up to `maxDiffs` entries `{ path, kind, expected, actual, delta? }`.                                                    |
| `target` / `export`         | Top-level summary after decoding: `counts` (non-empty array fields only), `hasHeader`, `hasEditorMeta`, `topLevelKeys`. |
| `timingsMs`                 | Per-map comparison time.                                                                                                |
| `note`                      | Optional; the current repo report adds a manual note on `sunnyvale` shard rows (see §6).                                |

`summary = { total, exact, failed }`, where `failed` also counts missing exports and decode errors.

## 5. Strict Comparison Rules (`compareProtoTrees`)

The compared objects are Apollo map **object trees** decoded by `decodeMapText`, not raw text.

1. **Full-field coverage**: `header` (including `Uint8Array` byte fields), every repeated bucket, `editor_meta` presence, and all scalars participate; nothing is ignored.
2. **Object keys**: compared as key sets; key insertion order is not compared. Keys missing in one side are `missing`, extra keys are `extra`, keys present on both recurse.
3. **Arrays**: order matters; length mismatch is recorded as `length`, and the common prefix is still compared element by element.
4. **Numbers**: the only type with tolerance, judged by `|expected - actual| <= absEpsilon + relEpsilon * max(|expected|, |actual|)` (default `abs 1e-5`, `rel 1e-12`). Both `NaN` count equal; one-sided `NaN` or non-finite is unequal; `+0` and `-0` are equal.
5. **Bytes (`Uint8Array`)**: strict byte-for-byte equality; length mismatch is `bytes` with both lengths; same length but different content reports the first differing byte index and values.
6. **`editor_meta`**: compared like any top-level field. Targets usually have no `editor_meta` (`hasEditorMeta=false`); if a retrace export adds that block it is `extra`, if missing it is `missing`; either makes `exact=false`.
7. **Diff kinds**: `type`, `value`, `missing`, `extra`, `length`, `bytes`; paths look like `lane[0].central_curve.segment[0].line_segment.point[1].x`.
8. **Report cap**: `diffCount` counts all diffs; `diffs` keeps only the first `maxDiffs`, setting `truncated: true` if exceeded.
9. **Null and scalars**: `null` equals only `null`; different types are `type`; different scalars are `value`.

## 6. Sharding (`sunnyvale`)

`exact-map-cli` itself has **no dedicated shard branch**: it only looks at which direct subdirectories under `--target-dir` contain `base_map.txt`. `sunnyvale` parallel shards live in the same layout by convention:

- Target directories are `sunnyvale-s0` … `sunnyvale-s7`; each keeps the complete `sunnyvale` `base_map.txt` (for snapshot restoration of the full map) and full `counts`/`roads`, but each `draw.json` contains only a partition of drawable entities (about 2,977–2,983 per shard).
- During recording, the environment variable `EXACT_MAP_DRAW_ONLY=sunnyvale-s1,...,sunnyvale-s7` makes shards 1–7 draw only, skipping snapshot/screenshot/export; shard 0 performs the full snapshot and exports the entire map (historical run export paths were `.../maps/sunnyvale-s0.txt` / full `sunnyvale.txt`). `EXACT_MAP_DRAW_ONLY` is read by `tests/e2e/helpers/exactMapRetrace.ts`, not a CLI flag.
- Therefore shards 1–7 have **no own `<exportDir>/sunnyvale-sN.txt`**. Running `verify` directly against a full target directory marks them failed as `missing export file`; either use `--map sunnyvale` (verify only the full target/export), or after recording aggregate, follow the historical practice of pointing shard rows' `targetFile`/`exportFile` at the full `sunnyvale` target/export and adding `note: "parallel shard of sunnyvale; full target export verified via sunnyvale"` — the current repo `.tmp/retrace-reports/map-exactness.json` has 24 entries: 16 standard maps + 8 shard rows in that form.
- `build-recipes --target-dir ... --map sunnyvale-s0` etc. still works: each shard directory independently reads its own `base_map.txt` to generate `draw.json` (keep the partitioned recipe if the target is already partitioned).

## 7. Relationship to the Playwright Wrapper

`tests/e2e/verify-retrace-map-exports.spec.ts` is an offline wrapper around `exact-map-cli verify`: if any subdirectory with `base_map.txt` exists under the target directory, it runs `verify` and asserts exit code 0. It reads:

| Environment variable     | Default                                   |
| ------------------------ | ----------------------------------------- |
| `RETRACE_TARGET_DIR`     | `.tmp/retrace-targets`                    |
| `RETRACE_MAP_EXPORT_DIR` | `.tmp/retrace-exports/maps`               |
| `RETRACE_MAP_REPORT`     | `.tmp/retrace-reports/map-exactness.json` |

## 8. Examples

```bash
# 1) Derive drawing recipes after target generation (all targets)
node scripts/exact-map-cli.mjs build-recipes

# Only some targets, and inspect stats
node scripts/exact-map-cli.mjs build-recipes --map demo,borregas_ave
node scripts/exact-map-cli.mjs target-summary --map demo

# 2) Verify all target exports (16/16; see §6 for shard handling)
node scripts/exact-map-cli.mjs verify

# Verify a specific map / tighten numeric tolerance / change report path
node scripts/exact-map-cli.mjs verify --map sunnyvale
node scripts/exact-map-cli.mjs verify --abs-epsilon 1e-6 --rel-epsilon 0 --max-diffs 10
node scripts/exact-map-cli.mjs verify \
  --target-dir .tmp/retrace-targets \
  --export-dir .tmp/retrace-exports/maps \
  --report .tmp/retrace-reports/map-exactness.json

# 3) Run the same verification through the Playwright wrapper
RETRACE_TARGET_DIR=.tmp/retrace-targets \
RETRACE_MAP_EXPORT_DIR=.tmp/retrace-exports/maps \
  pnpm exec playwright test tests/e2e/verify-retrace-map-exports.spec.ts --project=chromium
```

Expected result: all 16 standard maps report `exact=true`, `diffs=0`, with floating-point-level `maxDelta` (historical run maximum `2.79e-9`, about 17.34 million numeric comparisons); `sunnyvale` shards merge into the full `sunnyvale` export and pass.

## 9. Related Documents

- [Exact retrace pipeline](../architecture/exact-retrace-pipeline.md)
- [retrace scripts reference](./retrace-scripts.md)
- [Exact retrace and verification](../guide/exact-retrace-and-verification.md)
- [Exact retrace results (2026-12-25)](../../audits/2026-12-25-exact-retrace-results.md)
- [Testing](../contributing/testing.md)
