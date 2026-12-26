---
title: exact-map-cli Reference
description: 'Subcommands, flags, target/export/report layout, draw.json and attributes.json schemas, strict non-geometry comparison and geometry-deviation rules, and exit codes of scripts/exact-map-cli.mjs.'
---

# exact-map-cli Reference

This page is the authoritative lookup table for the exact retrace verifier `scripts/exact-map-cli.mjs`: all subcommands, flag defaults, target/export/report file layout, `draw.json` / `attributes.json` / `map-exactness.json` schemas, `compareExactMapTrees` comparison rules, and exit codes. For pipeline design see [Exact retrace pipeline](../architecture/exact-retrace-pipeline.md); for operating steps see [Exact Retrace and Verification](../guide/exact-retrace-and-verification.md).

## 1. Entry Point and Sources

```bash
node scripts/exact-map-cli.mjs <command> [options]
```

| File                                          | Role                                                                                                                                                                                                                              |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scripts/exact-map-cli.mjs`                   | Node wrapper. Uses esbuild to bundle `scripts/exact/cli.ts` into `.tmp/exact-map-cli.mjs` (injecting `src/proto/**/*.proto` text to satisfy `import.meta.glob`), runs it with the same args, then deletes the temporary artifact. |
| `scripts/exact/cli.ts`                        | Argument parsing, target discovery, the three subcommands `build-recipes` / `target-summary` / `verify`, and report writing.                                                                                                      |
| `scripts/exact/recipes.ts`                    | Decodes `<target>/base_map.txt` and generates `TargetDrawRecipe` (`draw.json`), `TargetAttributes` (`attributes.json`), and `TargetMeta` (`target-meta.json`).                                                                    |
| `scripts/exact/compare.ts`                    | `compareProtoTrees` (low-level object-tree comparator) and `compareExactMapTrees` (entityType+id matching, strict non-geometry, geometry delegation).                                                                             |
| `scripts/exact/geometry.ts`                   | Geometry deviation measurement: geometry-slot stripping, point/polyline distance, curve-segment metadata, width-sample profiles, and missing detection.                                                                           |
| `scripts/__tests__/exact-map-compare.test.ts` | Comparator and attribute-builder unit tests.                                                                                                                                                                                      |

## 2. Subcommands

| Subcommand       | Behavior                                                                                                                                                 | Success exit code | Failure exit code |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------: | ----------------: |
| `build-recipes`  | Walk every `<map>/base_map.txt` under the target directory, generate and write `draw.json`, `attributes.json`, and `target-meta.json`, print stats logs. |                 0 |                 1 |
| `verify`         | Decode each target `base_map.txt` and `<exportDir>/<map>.txt`, run `compareExactMapTrees`, write the aggregate report JSON.                              |                 0 |                 1 |
| `target-summary` | Print stats for each target (prefers an existing `target-meta.json`; otherwise computes `TargetMeta` on the fly without writing files).                  |                 0 |                 1 |

- There is **no implicit dependency** between subcommands: `verify` does not read `draw.json` / `attributes.json` / `target-meta.json`, only the two Apollo texts; `build-recipes` does not modify `base_map.txt`.
- If the target directory does not exist or has no direct subdirectories containing `base_map.txt`, all three subcommands print an error and exit `1`.
- Argument parse errors, unknown options, unknown subcommands, and unknown `--map` names throw, caught by the top-level `catch` which prints the message and exits `1` (this tool never uses exit code `2`).

### 2.1 `build-recipes`

For each selected target, calls `buildTargetRecipe(name, <target>/base_map.txt)`:

1. `decodeMapText` decodes the Apollo text into an object tree;
2. Applies `apolloMapToLonLat(..., { inPlace: true })` using the header projection (or `suggestProjectionForHeaderlessMap` when missing);
3. `apolloMapToEntities` converts to editor entities; geometry comes from the **already downsampled target**, only removing consecutive duplicate points, with no further simplification;
4. Builds the non-geometry attribute sheet `TargetAttributes`;
5. Writes `<target>/draw.json` (compact single line), `<target>/attributes.json` (compact single line), and `<target>/target-meta.json` (2-space indent);
6. Prints an `[exact-recipe]` log with `lanes / drawable / degenerate / roads / polygons / lines / attributes=(lanes, roads, overlaps, signals, other) / bytes / elapsed`, then prints the number of written recipes.

### 2.2 `verify`

1. Selects target directories by `--map` (or all targets);
2. For each target reads `<exportDir>/<map>.txt`; if missing, immediately records `exact:false`, `error: "missing export file: ..."`, `diffs: 1`, `maxDelta: 0`;
3. Decodes target and export, then calls `compareExactMapTrees(targetMap, exportMap, { absEpsilon, relEpsilon, maxDiffs })`;
4. Prints:

   ```text
   [map-verify] <map>: exact=<bool> nonGeometryDiffs=<n> entitySetEqual=<bool> geometryMissing=<n> geometryMaxDeltaMeters=<n> geometryMeanDeltaMeters=<n>
   ```

   On failure it also prints the first 5 non-geometry/entity-set diffs; if geometry is missing, it prints the first 3 `geometry-missing` entries;

5. Always writes the aggregate report (default `.tmp/retrace-reports/map-exactness.json`) regardless of failures, and prints the `summary` line;
6. Returns `1` if any target is `exact=false` or errors, otherwise `0`.

### 2.3 `target-summary`

Reads `<target>/target-meta.json` (when present) or computes `TargetMeta` on the fly, and prints one line:

```text
[target-summary] <map>: bytes=<n> lanes=<n> drawable=<n> degenerate=<n> roads=<n> polygons=<n> lines=<n> counts=<json>
```

Does not write files and does not depend on exports.

## 3. Flags

All value flags support both `--flag value` and `--flag=value`.

| Flag                 | Default                                   | Value and semantics                                                                                                                                                          |
| -------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--map <a,b>`        | unspecified = all targets                 | Target directory name; comma-separated and repeatable (accumulates); names must exist in the target set under `--target-dir`, otherwise it errors and lists available names. |
| `--target-dir <dir>` | `.tmp/retrace-targets`                    | Target root directory; only direct subdirectories containing `base_map.txt` are recognized, sorted by name.                                                                  |
| `--export-dir <dir>` | `.tmp/retrace-exports/maps`               | Export directory read by `verify`; filenames are `<map>.txt`.                                                                                                                |
| `--report <file>`    | `.tmp/retrace-reports/map-exactness.json` | Aggregate report path written by `verify`; parent directories are created automatically.                                                                                     |
| `--abs-epsilon <n>`  | `1e-6`                                    | Non-geometry numeric absolute tolerance; must be a finite non-negative number.                                                                                               |
| `--rel-epsilon <n>`  | `1e-12`                                   | Non-geometry numeric relative tolerance; must be a finite non-negative number.                                                                                               |
| `--max-diffs <n>`    | `50`                                      | Upper bound on non-geometry/entity-set `pathDiffs` and geometry `geometryDiffs` kept in the report; must be a non-negative integer; totals still count all diffs.            |

> `--abs-epsilon` defaults to `1e-6`, matching `compareExactMapTrees`'s default. The low-level `compareProtoTrees` default absolute tolerance is `1e-5`, but `verify` passes the CLI tolerance explicitly; do not mix the defaults when citing them.

## 4. Target / Export / Report Directory Layout

```text
.tmp/
  retrace-targets/
    manifest.json                    # optional; used when discovering extra targets, exact-map-cli does not read it
    <map>/
      base_map.txt                   # canonical 0.25 m downsampled target (exported via real UI Toolbox)
      draw.json                      # geometry recipe generated by build-recipes
      attributes.json                # non-geometry attribute sheet generated by build-recipes
      target-meta.json               # target stats generated by build-recipes
      target-report.json             # target build report generated by build-retrace-targets.spec.ts
  retrace-exports/
    maps/
      <map>.txt                      # Apollo text export after pure-UI retrace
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

`TargetRecipeLane` fields: `points` (lon/lat points, only consecutive duplicates removed), `widthMeters` (from source half-width `average(leftSamples + rightSamples)/2 × 2` snapped to presets `[2.5, 2.75, 3.0, 3.25, 3.5, 3.75]`; affects only coarse drawing geometry), `sourceWidthMeters` (original width, 3 decimals), `direction`, `laneType`, `turn`, optional `speedLimit`, `roadIndex` (owning road index or `null`), optional `degenerate` (fewer than 2 points or estimated length < 0.55 m).

Polygon rules: remove consecutive duplicate points; if first equals last, drop the last point; `parkingSpace` needs at least 4 points, others at least 3, otherwise dropped. Line rules: take the **first curve** of `stopLines` (preferred) or `position`, remove consecutive duplicates, drop if fewer than 2 points.

### 4.2 `attributes.json` (`TargetAttributes`)

```json
{
  "header": { "...": "only fields present on the target" },
  "lanes": [],
  "roads": [],
  "overlaps": [],
  "signals": [],
  "other": []
}
```

| Field        | Description                                                                                                                                                                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `header`     | `version / date / district / generation / rev_major / rev_minor / vendor` (bytes fields decoded as latin1 strings), `projection: { proj? }`, `left / top / right / bottom` (only fields present on the target).                                                                                                                             |
| `lanes[]`    | Same order as `draw.json.lanes`: `id / type / turn / direction / speedLimit? / junctionId / predecessorIds / successorIds / leftNeighborForwardIds / rightNeighborForwardIds / leftNeighborReverseIds / rightNeighborReverseIds / selfReverseLaneIds / overlapIds / leftBoundaryTypes / rightBoundaryTypes / leftVirtual? / rightVirtual?`. |
| `roads[]`    | Same order as `draw.json.roads`: `id / type? / junctionId / sections[]`; each section has `id`, `laneIds` filtered to the recipe lane set, and optional `boundaryEdgeTypes: { outer: string[], holes: string[][] }`.                                                                                                                        |
| `overlaps[]` | `id / objects[] / regionOverlapIds / regionOverlaps?`. `objects` are `{ objectType, objectId, laneOverlapInfo?, regionOverlapId? }`; `regionOverlaps` appears only when non-empty polygons exist, with `id` and `polygons[].points`.                                                                                                        |
| `signals[]`  | `id / type / signInfo[{ type }] / subsignals[{ id, type, location? }] / overlapIds`.                                                                                                                                                                                                                                                        |
| `other[]`    | Remaining entities: `entityType / id / type? / heading? / junctionId? / name? / overlapIds`. `barrierGate` and `area` require `type`; `parkingSpace` requires `heading`.                                                                                                                                                                    |

Boundary-type entries have the shape `{ s?: number, types: string[] }`; `leftVirtual` / `rightVirtual` appear only when explicitly set on the proto. The `attributes.json` layout maps one-to-one to the Toolbox **Entity attributes** dialog TSV columns; `exactMapRetrace.ts` converts it into TSV batches for application.

### 4.3 `target-meta.json` (`TargetMeta`)

`map`, `targetFile`, `sourceFile`, `bytes` (UTF-8 byte count), `toleranceMeters: 0`, `projection`, `counts`, `recipe` (`lanes / drawableLanes / degenerateLanes / roads / polygons / lines`), `stats`.

### 4.4 `target-report.json` (target build report)

Written by `tests/e2e/build-retrace-targets.spec.ts`: `map`, `sourceFile`, `originalCounts`, `targetCounts`, `targetTopLevelBlocks` (raw top-level block counts, `counts` entity counts, `hasHeader`, `hasEditorMeta`), `pointsBefore`, `pointsAfter`, `updatedEntities`, `resultText`, `toolboxPointsBefore`, `toolboxPointsAfter`, `exportFilename`, `bytes`, `timings` (`importMs / simplifyMs / exportMs / totalMs`). When regenerating `base_map.txt`, that spec deletes old `draw.json`, `attributes.json`, and `target-meta.json`, requiring `build-recipes` to be rerun.

### 4.5 `map-exactness.json` (aggregate report)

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

`VerifyMapReport` fields:

| Field                               | Description                                                                                                                                                                             |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `map`                               | Target directory name.                                                                                                                                                                  |
| `targetFile` / `exportFile`         | Paths relative to cwd.                                                                                                                                                                  |
| `exact`                             | `nonGeometryDiffs === 0 && entitySetEqual && geometryMissing === 0`.                                                                                                                    |
| `nonGeometryEqual`                  | `nonGeometryDiffs === 0 && entitySetEqual` (ignores missing geometry).                                                                                                                  |
| `nonGeometryDiffs`                  | Count of non-geometry field diffs across matched entities, top-level fields, and header.                                                                                                |
| `entitySetEqual` / `entitySetDiffs` | Whether every entity bucket matches exactly by `entityType + id`; missing, extra, duplicate-ID, and id-less entries count into diffs.                                                   |
| `geometryMissing`                   | Number of core geometry slots missing on either side (curve / polygon / point / curve-array, road boundary containing points).                                                          |
| `geometryMaxDeltaMeters`            | Largest deviation across all geometry point/sample measurements (meters).                                                                                                               |
| `geometryMeanDeltaMeters`           | Arithmetic mean deviation across all geometry point/sample measurements (meters).                                                                                                       |
| `geometryComparisons`               | Number of geometry feature-pair comparisons (curve, polygon, point, scalar, samples).                                                                                                   |
| `geometryPointComparisons`          | Number of point/polyline/scalar measurements folded into the mean.                                                                                                                      |
| `geometryDiffs`                     | Up to `maxDiffs` geometry diffs `{ path, kind, maxDeltaMeters?, meanDeltaMeters?, expected?, actual? }`; `kind` ∈ `curve / polygon / point / curve-array / scalar / samples / missing`. |
| `geometryTruncated`                 | Whether `geometryDiffs` was truncated.                                                                                                                                                  |
| `error`                             | Present only when the export is missing or decoding throws; then `diffs: 1`, `maxDelta: 0`, `pathDiffs: []`, `exact: false`.                                                            |
| `diffs`                             | `nonGeometryDiffs + entitySetDiffs` (excludes numeric geometry deviation).                                                                                                              |
| `maxDelta`                          | Largest absolute delta among non-geometry numeric leaf comparisons.                                                                                                                     |
| `truncated`                         | Whether non-geometry/entity-set diffs kept only part of `pathDiffs` due to `maxDiffs`.                                                                                                  |
| `numericComparisons`                | Number of numeric leaf pairs in non-geometry comparisons.                                                                                                                               |
| `leafComparisons`                   | Number of nodes counted as leaf comparisons (numbers, null, bytes, arrays, scalars, etc.).                                                                                              |
| `pathDiffs`                         | Up to `maxDiffs` entries `{ path, kind, expected, actual, delta? }`.                                                                                                                    |
| `entityCounts`                      | `{ expected, actual, matched }` entity counts.                                                                                                                                          |
| `target` / `export`                 | Decoded top-level summary: `counts` (non-empty array fields only), `hasHeader`, `hasEditorMeta`, `topLevelKeys`.                                                                        |
| `timingsMs`                         | Per-map comparison time.                                                                                                                                                                |

`summary = { total, exact, failed, nonGeometryDiffs, entitySetDiffs, geometryMissing, maxGeometryDeltaMeters }`, where `failed` counts every `exact=false` target and errors.

## 5. Strict Comparison Rules

### 5.1 `compareExactMapTrees` (used by `verify`)

The compared objects are Apollo map **object trees** decoded by `decodeMapText`, not raw text.

1. **Entity matching**: each repeated bucket (`lane / road / overlap / signal / crosswalk / junction / pncJunction / parkingSpace / clearArea / area / stopSign / yieldSign / speedBump / barrierGate / rsu`) is indexed by `entityType + id`; array order does not affect matching.
2. **Entity set**: missing IDs are `missing`, extra IDs are `extra`, duplicate IDs are `length`, id-less entries are `value`; all count into `entitySetDiffs` and make `entitySetEqual=false`.
3. **Non-geometry fields**: for matched entities, `stripEntityGeometry` removes geometry slots; the remaining fields and top-level non-entity fields go through `compareProtoTrees` strictly. Numeric equality is `|expected - actual| <= absEpsilon + relEpsilon * max(|expected|, |actual|)` (CLI default `abs 1e-6 / rel 1e-12`); `NaN` equals `NaN`, `+0`/`-0` are equal, and non-finite values equal only themselves.
4. **Bytes fields**: `Uint8Array` must match byte-for-byte; length mismatch is `bytes` with both lengths; differing content reports the first differing byte index.
5. **Object keys and arrays**: object keys are compared as a set (insertion order ignored); arrays are order-sensitive, length mismatch is `length` and the common prefix is still compared.
6. **`editor_meta`**: participates as a normal top-level field in non-geometry comparison. Targets usually have no `editor_meta`; an extra block in the export is `extra`, a missing one is `missing`, and either makes `exact=false`.
7. **Diff kinds**: `type / value / missing / extra / length / bytes`; paths look like `lane[lane_0].predecessor[0].id`.
8. **Truncation**: total diff counts are complete; `pathDiffs` keeps the first `maxDiffs` entries and sets `truncated: true` if exceeded.

### 5.2 Geometry Deviation Rules (`scripts/exact/geometry.ts`)

Geometry slots are removed from non-geometry comparison and measured separately by `compareEntityGeometry`:

| Entity type                                                                                             | Geometry slots                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lane`                                                                                                  | `central_curve`, `left_boundary.curve`, `right_boundary.curve`, `length`, left/right boundary `length`, `left_sample / right_sample / left_road_sample / right_road_sample`, curve segment `s / start_position / heading / length` |
| `road`                                                                                                  | `section[].boundary.outer_polygon` and each `hole[]` edge `curve`                                                                                                                                                                  |
| `overlap`                                                                                               | `region_overlap[].polygon`                                                                                                                                                                                                         |
| `signal`                                                                                                | `boundary` polygon, `stop_line` curves, `subsignal[].location`                                                                                                                                                                     |
| Polygon entities (`junction / pncJunction / parkingSpace / crosswalk / clearArea / area / barrierGate`) | `polygon`                                                                                                                                                                                                                          |
| `barrierGate / stopSign / yieldSign`                                                                    | `stop_line` curves                                                                                                                                                                                                                 |
| `speedBump`                                                                                             | `position` curves                                                                                                                                                                                                                  |

Measurement rules:

- **Point sets / polylines**: for every expected point, compute the shortest Euclidean distance to the actual polyline, then the reverse, and take the maximum and mean of all measurements; polygons are treated as closed rings. Distances are in meters (decoded projected coordinates).
- **Curve segment metadata**: `s / heading / length` are scalar absolute differences; `start_position` is point distance. Missing fields are synthesized from geometry (`length` = polyline length, `heading` = first-segment direction, `s` = cumulative length, `start_position` = first point).
- **Width samples**: `left_sample / right_sample / left_road_sample / right_road_sample` are sorted by `s` and compared by linear interpolation at endpoints and union positions; sample counts may differ.
- **Missing**: core geometry slots (curve, polygon, point, curve-array, and road boundary containing points) missing on one side count into `geometryMissing` and write `geometryDiffs` with `kind: 'missing'`. Width samples are compared as an `s` profile (missing samples participate with width 0) and do not count into `geometryMissing`; optional scalar metadata (`length` / `s` / `heading`) missing on one side is synthesized from geometry before comparison. Missing geometry makes `exact=false`; numeric deviation is written only to `geometryMaxDeltaMeters` / `geometryMeanDeltaMeters` / `geometryDiffs` and does not change `exact`.

Implementation and performance (report fields and schema unchanged):

- **Shallow-view stripping**: `stripEntityGeometry` shallow-copies only affected containers and returns read-only views; unchanged nested values and arrays are shared with the input without deep copies. Geometry array entries (such as road boundary edges) keep `{}` placeholders to preserve index alignment with the geometry comparator; pure-geometry optional containers are removed by collapsing.
- **Parsed curve reuse**: `parseCurve` parses each raw curve once and caches flattened points and per-segment points for point-to-polyline distance, curve-segment metadata, and derived lengths.
- **Point-set fast path and spatial grid**: `comparePointSets` first checks `pointSetsEqual` for an identical point sequence and counts the comparison directly; otherwise it builds piecewise polylines, and when query point count ≥ 32 and segment count ≥ 64 uses a uniform spatial grid (BBox pre-filter, ring search with early termination by a lower bound from unsearched regions, oversized segments handled separately) for bidirectional shortest distances.
- Report output fields (`geometryMaxDeltaMeters` / `geometryMeanDeltaMeters` / `geometryComparisons` / `geometryPointComparisons` / `geometryDiffs` / `geometryMissing`, etc.) remain unchanged.

### 5.3 `compareProtoTrees` (low-level comparator)

`compareProtoTrees(expected, actual, { absEpsilon=1e-5, relEpsilon=1e-12, maxDiffs=50 })` performs an order-sensitive strict comparison of arbitrary decoded object trees. `compareExactMapTrees` uses it for top-level non-entity fields and for entity fields after geometry stripping; unit tests also cover its tolerance, type, bytes, `editor_meta`, array order, and truncation behavior directly.

## 6. Sharding and Parallelism

`exact-map-cli` has no dedicated shard branch: it only discovers which direct subdirectories under `--target-dir` contain `base_map.txt` and looks up `<exportDir>/<map>.txt`.

- If the target directory contains draw-only directories without complete exports (for example `EXACT_MAP_DRAW_ONLY` target directories used for parallel drawing practice), running a full `verify` reports them as `missing export file` failures.
- Verify a complete map export with `--map <full map name>`, or prepare a corresponding export file for each target directory.
- Parallel scenario retrace uses `DRAW_SCENARIO_SHARD=<i>/<total>` (see [retrace scripts reference](./retrace-scripts.md)); parallel map retrace is achieved by assigning different maps, independent preview ports, and independent `--out` directories.

## 7. Relationship to the Playwright Wrapper

`tests/e2e/verify-retrace-map-exports.spec.ts` is an offline wrapper around `exact-map-cli verify`: if any subdirectory with `base_map.txt` exists under the target directory, it runs `verify` and asserts exit code 0 plus:

- `summary.failed === 0`, `summary.exact === summary.total`;
- `summary.nonGeometryDiffs === 0`, `summary.entitySetDiffs === 0`, `summary.geometryMissing === 0`;
- `summary.maxGeometryDeltaMeters` is finite;
- for each map: `exact=true`, `nonGeometryEqual=true`, `entitySetEqual=true`, `geometryMissing=0`, `geometryComparisons > 0`, and finite max/mean geometry deviation.

The wrapper reads:

| Environment variable     | Default                                   |
| ------------------------ | ----------------------------------------- |
| `RETRACE_TARGET_DIR`     | `.tmp/retrace-targets`                    |
| `RETRACE_MAP_EXPORT_DIR` | `.tmp/retrace-exports/maps`               |
| `RETRACE_MAP_REPORT`     | `.tmp/retrace-reports/map-exactness.json` |

## 8. Examples

```bash
# 1) Derive drawing recipes and attribute sheets after target generation (all targets)
node scripts/exact-map-cli.mjs build-recipes

# Only some targets, and inspect stats
node scripts/exact-map-cli.mjs build-recipes --map demo,borregas_ave
node scripts/exact-map-cli.mjs target-summary --map demo

# 2) Verify all target exports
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

Expected result: every verified map reports `exact=true` with `nonGeometryDiffs=0`, `entitySetDiffs=0`, and `geometryMissing=0`; geometry deviation is reported in meters in `geometryMaxDeltaMeters` / `geometryMeanDeltaMeters`.

## 9. Related Documents

- [Exact retrace pipeline](../architecture/exact-retrace-pipeline.md)
- [retrace scripts reference](./retrace-scripts.md)
- [Exact retrace and verification](../guide/exact-retrace-and-verification.md)
- [Toolbox downsampling and bulk entity attributes](../guide/map-downsampling-and-attributes.md)
- [Testing](../contributing/testing.md)
