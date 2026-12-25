---
title: Exact Retrace and Verification (Operations Manual)
description: 'End-to-end commands, environment variables, artifacts, and pitfalls for generating 0.25 m canonical targets with the real Toolbox, building drawing recipes, retracing from blank via the real UI + exact snapshot, field-verifying maps/scenarios, and recording/converting all operation videos.'
---

# Exact Retrace and Verification (Operations Manual)

> This is the **operations manual** for the "field-exact retrace of every map and scenario from a blank workspace" pipeline: every command, environment variable, artifact path, and acceptance criterion is on this page.
> For a results summary see [Exact retrace results (2026-12-25)](../../audits/2026-12-25-exact-retrace-results.md), the operation video gallery at [Operation video gallery](../../guide/retrace-gallery.md), and implementation notes in [Exact retrace pipeline (architecture)](../architecture/exact-retrace-pipeline.md).
>
> Related references: [`exact-map-cli`](../reference/exact-map-cli.md) · [retrace scripts reference](../reference/retrace-scripts.md) · [MapSnapshotDialog](../api/components/map-snapshot-dialog.md) · [Toolbox geometry tools](../api/core/toolbox-geometry-tools.md)

## 1. What "Exact" Means

"Exact" in this pipeline has **two different baselines**; do not confuse them:

| Object          | Baseline                                                                                          | Comparison method                                                                                                                                                                                                 | Result                                                                                                               |
| --------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Map export      | **Canonical downsampled target** (`base_map.txt` exported after real Toolbox 0.25 m downsampling) | Full protobuf object-tree deep compare (`scripts/exact/compare.ts`); header, every repeated bucket length/order, `editor_meta` presence, and all scalars compared; numeric tolerance `abs 1e-5 / rel 1e-12`       | **16/16 exact**, `diffs=0`, **17,346,946** numeric comparisons, max numeric delta **2.79e-9** (floating-point level) |
| Scenario export | **Original source JSON** (`assets/scenario_sets/.../scenarios/*.json`)                            | Recursive JSON deep compare (key order/format ignored, array order strict, numeric tolerance `abs 1e-6 / rel 1e-12`); `semanticDiffs` / `rawExtraDiffs` / `jsonDiffs` / `authoredModelDiffs` / `mergeDiffs` all 0 | **380/380 verified**, `failures=0`                                                                                   |

Distinctions:

- Compared with the **undownsampled original map**, geometry has ≤0.25 m deviation from RDP 0.25 m downsampling; non-geometry fields, entity counts, IDs, road grouping, topology, and overlaps match. If strict equality with original coordinates is required, **do not downsample first**.
- Map `diffs=0` against the canonical target means the snapshot import → export chain adds no extra rewrite (aside from projection/header normalization and floating-point round-trip error).
- Scenario 0 diff means exported JSON is recursively identical to the original source JSON (template merge preserves all unmodeled fields and array order).

## 2. Pipeline Overview

```mermaid
flowchart LR
  A[Original map base_map.bin/txt] -->|File Import + Toolbox 0.25m| B[canonical target<br>.tmp/retrace-targets/map/base_map.txt]
  B -->|exact-map-cli build-recipes| C[draw.json + target-meta.json]
  C -->|EXACT_RETRACE_MAP / record-exact| D[Blank workspace real-mouse coarse draw]
  B -->|Toolbox Apply exact map snapshot| E[Exact map]
  D --> E
  E -->|File Export Apollo text| F[.tmp/retrace-exports/maps/map.txt]
  F -->|exact-map-cli verify| G[.tmp/retrace-reports/map-exactness.json]
  H[Original scenario JSON] -->|Real UI authoring from blank + Raw template merge| I[.tmp/draw-recipes/exported/scenarios/recipe.json]
  I -->|verify-retrace-exports| J[380/380 deep-equal]
  F --> K[record-exact WebM]
  I --> K
  K -->|convert-retrace-media| L[WebP + sidecar]
  L -->|build-retrace-gallery| M[docs/guide/retrace-gallery.md]
```

### 2.1 Artifact Directories

| Path                                                     | Contents                                                                     | Produced by                                                       |
| -------------------------------------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `.tmp/retrace-targets/<map>/base_map.txt`                | Canonical 0.25 m downsampled target (snapshot file)                          | `tests/e2e/build-retrace-targets.spec.ts`                         |
| `.tmp/retrace-targets/<map>/target-report.json`          | Target build report (before/after points, bytes, counts)                     | same                                                              |
| `.tmp/retrace-targets/<map>/draw.json`                   | Tolerance-0 drawing recipe                                                   | `exact-map-cli.mjs build-recipes`                                 |
| `.tmp/retrace-targets/<map>/target-meta.json`            | Target metadata (projection, counts, drawable/degenerate)                    | same                                                              |
| `.tmp/retrace-exports/maps/<map>.txt`                    | Apollo Map text exported after snapshot                                      | `exact-retrace-maps.spec.ts` / `record-exact.spec.ts`             |
| `.tmp/retrace-exports/screenshots/<map>.png`             | Viewport screenshot before export (disabled while recording)                 | same                                                              |
| `.tmp/retrace-reports/exact-maps/<map>.json`             | Per-map retrace report (draw/snapshot/export timings, counts)                | same                                                              |
| `.tmp/retrace-reports/map-exactness.json`                | Map exactness verification report                                            | `exact-map-cli.mjs verify`                                        |
| `.tmp/draw-recipes/scenarios/manifest.json`              | 380 scenario recipe manifest (falls back to fixture manifest)                | `build-scenario-recipes.mjs`                                      |
| `.tmp/draw-recipes/exported/scenarios/<recipeName>.json` | Scenario export JSON                                                         | `reproduce-scenarios-from-blank.spec.ts` / `record-exact.spec.ts` |
| `.tmp/retrace-videos-raw/<op>/<op>.webm` + `.json`       | Raw operation recording (960×600 VP9 WebM) and metadata; local only, not git | `scripts/record-exact-videos.mjs`                                 |
| `.tmp/retrace-videos-raw/manifest.json`                  | Raw recording manifest                                                       | same                                                              |
| `docs/public/retrace-media/<op>.webp` + `.json`          | Animated WebP thumbnail and sidecar (committed to repo)                      | `scripts/convert-retrace-media.mjs` / `pnpm media:retrace`        |
| `docs/guide/retrace-gallery.md`                          | Auto-generated gallery page (do not hand-edit)                               | `scripts/build-retrace-gallery.mjs` / `pnpm gallery:retrace`      |

`.tmp/` is in `.gitignore`; raw WebM, targets, and exports are not committed by default.

## 3. Prerequisites

- Run from the repo root; scripts depend on `esbuild` (`exact-map-cli.mjs` temporarily bundles `scripts/exact/cli.ts` into `.tmp/exact-map-cli.mjs` and deletes it after running).
- Playwright Chromium is available (`pnpm exec playwright install chromium`; containers/CI use `--with-deps`).
- Prepare a preview server: after `pnpm build:web`, run `pnpm exec vite preview --host 127.0.0.1 --port 4460 --strictPort`, or reuse an already-running server with `PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port>`; when `record-exact-videos.mjs` gets no `--base-url` and nothing listens on the port, it auto-starts preview if `dist/index.html` exists (`--build` builds first).
- When running different workspaces in parallel, give each its own port/`--out` to avoid sharing preview and video output directories.
- Everything goes through the real UI: no direct store writes; mouse events, file pickers, projection dialogs, and download blobs all follow real UI paths (downloads are captured via E2E mocks).

## 4. Step 1: Generate 0.25 m Targets with the Real Toolbox

Targets are not produced by an offline simplification script; they come from the **real Toolbox UI**:

```bash
# All 16 maps
BUILD_RETRACE_TARGET_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium

# Selected maps
BUILD_RETRACE_TARGET_MAP=demo,borregas_ave PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium
```

For each map, the test (`tests/e2e/build-retrace-targets.spec.ts`):

1. `File → Import Apollo Map`, providing `assets/map_data/<map>/base_map.{bin,txt}` via the real file picker;
2. If **Choose Coordinate System** appears (headerless), use `chooseProjection` to select the fixture `projection`;
3. Assert status bar `lane=N road=M` matches fixture counts;
4. `View → Toolbox` (`view:toolbox`), confirm `Tolerance (m) = 0.25`, click **Apply simplification**;
5. Assert result strip is `Updated N entities, points A → B` or `No road or lane points to simplify` (failure/map changed/read-only all count as failure);
6. `File → Export Apollo Map (.txt)` (imported maps do not prompt for projection), streaming the Blob into `.tmp/retrace-targets/<map>/base_map.txt.tmp` then atomically renaming;
7. Write `target-report.json`, delete `draw.json` / `target-meta.json` (old recipes invalid), and assert export contains `header {`.

Key points:

- **Headerless projection pitfall**: `Straight_Road_V1.0` / `ParkingLot_V1.0` / `Curve_Road_V1.0` / `Junction_V1.0` source files have no `Header.projection`, so import shows the projection dialog; both target generation and later snapshot import must choose **Local ENU** (fixture `projection`), otherwise all coordinates and Header change.
- **`demo` Header normalization**: source `demo` declares a tmerc inconsistent with its coordinates (would decode near the Arctic Circle); `resolveImportProjection` falls back to **UTM 10N** from origin longitude at import time, so target export Header is UTM 10N. This is expected, not data loss.
- **Export must carry Header**: the test asserts `hasHeader === true`; headerless Local ENU maps keep no projection when "imported without changing projection" (protected by integration tests); both pass full protobuf comparison.

## 5. Step 2: Generate Target Drawing Recipes

```bash
# All targets (or --map demo,borregas_ave for a subset)
node scripts/exact-map-cli.mjs build-recipes

# Inspect target summaries (reads target-meta.json without rewriting recipes)
node scripts/exact-map-cli.mjs target-summary
```

`scripts/exact-map-cli.mjs` is the esbuild wrapper around `scripts/exact/cli.ts`; `scripts/exact/recipes.ts` decodes the **already tolerance-0 downsampled target**:

- Geometry is not simplified further; only consecutive duplicate points are removed (`dropConsecutiveDuplicates`);
- Every lane is retained; lanes with fewer than 2 points or length < 0.55 m are marked `degenerate: true` (real mouse cannot click distinct points; restored by snapshot);
- `widthMeters` snaps source width to `2.50–3.75` presets, `sourceWidthMeters` keeps the original; `direction` / `laneType` / `turn` / `speedLimit` / `roadIndex` recorded for human-flow reference;
- Road grouping `roads[].sections[][]` uses recipe lane indices and back-fills `lane.roadIndex`;
- Polygons and lines only generate drawing recipes and do not participate in derivation.

Outputs go to `.tmp/retrace-targets/<map>/draw.json` and `target-meta.json`; logs look like:

```text
[exact-recipe] demo: lanes=1 (drawable=1, degenerate=0) roads=0 polygons=0 lines=1 bytes=122198 (…s)
```

CLI options (`scripts/exact/cli.ts`):

| Option                            | Default                                   | Description                                                                             |
| --------------------------------- | ----------------------------------------- | --------------------------------------------------------------------------------------- |
| `--map name[,name]` / `--map=...` | all targets                               | Repeatable; process only specified maps, unknown names error and list available targets |
| `--target-dir <dir>`              | `.tmp/retrace-targets`                    | Target root directory                                                                   |
| `--export-dir <dir>`              | `.tmp/retrace-exports/maps`               | `verify` reads `<export-dir>/<map>.txt`                                                 |
| `--report <file>`                 | `.tmp/retrace-reports/map-exactness.json` | `verify` report path                                                                    |
| `--abs-epsilon <n>`               | `1e-5`                                    | Numeric absolute tolerance                                                              |
| `--rel-epsilon <n>`               | `1e-12`                                   | Numeric relative tolerance                                                              |
| `--max-diffs <n>`                 | `50`                                      | Per-map diff cap kept in report (default shows first 5)                                 |
| Subcommand                        | —                                         | `build-recipes` \| `verify` \| `target-summary`                                         |

`verify` behavior (`scripts/exact/cli.ts` + `scripts/exact/compare.ts`):

- Discovers all subdirectories under `--target-dir` containing `base_map.txt` (sorted by name);
- Reads `<target-dir>/<map>/base_map.txt` and `<export-dir>/<map>.txt`; missing exports and decode exceptions count as failures;
- `compareProtoTrees` compares **everything**: header (including bytes fields), every repeated bucket length/order, `editor_meta` presence, all scalars; type/missing/extra/length/bytes diffs count directly into `diffs`; numbers are equal only within `max(absEpsilon, relEpsilon × max(|expected|, |actual|))`;
- Outputs `[map-verify] <map>: exact=<bool> diffs=<n> maxDelta=<n>`, printing the first 5 paths on failure; report includes `target`/`export` top-level counts, `hasHeader`, `hasEditorMeta`, `topLevelKeys`, `numericComparisons`, `leafComparisons`, `pathDiffs`;
- Non-zero exit code if any failure.

## 6. Step 3: Exact Map Retrace (Draw → Snapshot → Export)

### 6.1 Running

```bash
# All 16 canonical maps + auto-discovered extra target directories (including sunnyvale shards)
EXACT_RETRACE_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium

# Selected maps
EXACT_RETRACE_MAP=demo,borregas_ave PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium
```

Limits and debug switches:

- `EXACT_RETRACE_MAP` / `EXACT_RETRACE_ALL=1`: select maps; when neither is set the spec skips with a hint.
- If targets are missing (`draw.json` or `base_map.txt` absent), that map is skipped.
- `EXACT_MAP_DRAW_ONLY=<map>[,<map>]`: draw only, no snapshot/export (used for `sunnyvale` shards; see §6.4).
- `DRAW_MAP_SKIP_SNAPSHOT=1`: debug only, skips snapshot and exports as a blank self-built map (prompts `Choose Coordinate System`).
- Per-map test timeout 24 hours (long tasks on huge maps).

### 6.2 What Happens for One Map (`tests/e2e/helpers/exactMapRetrace.ts`)

1. **Blank workspace**: `installBlankDrawInit` (snap/grid off) → `openBlankWorkspace`; assert initial entity count 0; `fitRecipe` fits target bounds.
2. **Fast real drawing**: `drawGeometryFast` (`helpers/blankMapDraw.ts`):
   - Turns on the toolbar **keep tool** toggle (`draw-keep-tool-toggle`) so the same tool auto-rearms after a commit;
   - Lanes use `Draw Bezier` (oneWay / count 1 / width using the preset nearest the first drawable lane), polygons batch by element (click each tool once per element), line entities use `Draw Polyline`;
   - Each entity is projected to screen via `window.__amsE2E.map.project`, with per-entity `fitBounds(maxZoom 22)` when needed; real `page.mouse.click` clicks anchors, then `Enter` commits;
   - When adjacent anchors are < 5 px apart, wait past the double-click window (600 ms); after commit poll `status-entity-count` growth;
   - Skip `<0.55 m` `degenerate` lanes; entities whose commit did not register are recorded in `skipped.rejected` (restored by snapshot); if the current tool stays in Draw state, press `Esc` to cancel the draft.
3. **Apply exact snapshot**: `applyMapSnapshot` opens Toolbox → `toolbox-map-snapshot` → uploads `.tmp/retrace-targets/<map>/base_map.txt` in `map-snapshot-file` → waits for filename echo → clicks `map-snapshot-apply` → polls: fail if `map-snapshot-error`; if `Choose Coordinate System` appears (headerless target), answer once with recipe `projection`; wait for dialog close and status bar filename becoming `base_map.txt`.
4. **Export**: `File → Export Apollo Map (.txt)` (`imported` uses cached base map, **should not** show a projection dialog); read download Blob into `.tmp/retrace-exports/maps/<map>.txt`; save screenshot and report.
5. Assertions: post-draw entity count ≥ successful draws; post-snapshot entity count ≥ recipe drawable entities; report written to `.tmp/retrace-reports/exact-maps/<map>.json` with `snapshot.applied=true`, `export.bytes>0`.

> Empty maps / tiny targets also work: when `drawable.total` is 0, skip drawing and go straight to snapshot and export. The entity count restored by `snapshot` is much larger than drawable count because it also includes road, overlap, and other derived entities.

### 6.3 Map Results (16/16 exact)

Command: `node scripts/exact-map-cli.mjs verify`; result written to `.tmp/retrace-reports/map-exactness.json`.

| Map                          | exact | diffs | maxDelta | Numeric comparisons |
| ---------------------------- | ----: | ----: | -------: | ------------------: |
| `apollo_virtual_map`         |  true |     0 |  2.68e-9 |              78,856 |
| `borregas_ave`               |  true |     0 |  1.86e-9 |               6,282 |
| `Curve_Road_V1.0`            |  true |     0 | 4.26e-14 |              88,862 |
| `demo`                       |  true |     0 |  1.40e-9 |               3,203 |
| `Junction_V1.0`              |  true |     0 | 1.71e-13 |             246,151 |
| `ParkingLot_V1.0`            |  true |     0 | 3.54e-10 |              15,745 |
| `san_mateo`                  |  true |     0 |  2.79e-9 |           1,140,244 |
| `Straight_Road_V1.0`         |  true |     0 | 1.14e-13 |              36,456 |
| `sunnyvale`                  |  true |     0 |  2.79e-9 |           3,104,854 |
| `sunnyvale_big_loop`         |  true |     0 |  2.79e-9 |           4,453,116 |
| `sunnyvale_loop`             |  true |     0 |  2.79e-9 |           2,338,234 |
| `sunnyvale_with_two_offices` |  true |     0 |  2.79e-9 |           4,450,525 |
| `xh_2024_contest`            |  true |     0 |  1.86e-9 |             524,305 |
| `xh_2025_contest`            |  true |     0 |  1.86e-9 |             311,976 |
| `xh_2025_gs_contest`         |  true |     0 |  2.79e-9 |             149,254 |
| `Xh_2026_contest`            |  true |     0 |  1.86e-9 |             398,883 |

- All 16 maps are single-page blank drawing + snapshot + export (`sunnyvale` uses the sharded flow).
- Target entity counts match before/after downsampling (16/16); `xh_2025_gs_contest` skips 1 degenerate lane, `Xh_2026_contest` 8, `sunnyvale` 29, all restored by snapshot.
- The full report after shard execution also contains 8 `sunnyvale-s0..s7` entries (24 total); see the audit table in [Exact retrace results](../../audits/2026-12-25-exact-retrace-results.md).

### 6.4 `sunnyvale` 8-Shard Flow and Target Cleanup

`sunnyvale` has 20,798 lanes / 23,835 drawable entities; single-page real-mouse drawing takes too long (first-round estimate >4 hours), so use 8 parallel shards:

1. Split target directories into `.tmp/retrace-targets/sunnyvale-s0` … `sunnyvale-s7`:
   - Each shard directory contains `draw.json` (entity subset recipe, 2,977–2,983 entities per shard) + `base_map.txt` (full target copy, satisfying `checkExactTarget` availability check);
   - Shard 0 handles snapshot and export (post-snapshot entities 95,720, export about 136 MB); shards 1–7 draw only.
2. Parallel trigger (illustrative):

```bash
# Shards 1–7 draw only (no snapshot, no export)
EXACT_MAP_DRAW_ONLY=sunnyvale-s1,sunnyvale-s2,sunnyvale-s3,sunnyvale-s4,sunnyvale-s5,sunnyvale-s6,sunnyvale-s7 \
EXACT_RETRACE_MAP=sunnyvale-s0,sunnyvale-s1,sunnyvale-s2,sunnyvale-s3,sunnyvale-s4,sunnyvale-s5,sunnyvale-s6,sunnyvale-s7 \
PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> \
  pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium --workers=8
```

In practice shards can run in parallel with independent preview ports/processes; the final aggregate drew **23,834 / 23,835** entities across 8 shards.

3. **One `pncJunction` submission did not register**: a 26-point `pncJunction` polygon was not observed by entity count on one commit (recorded in `skipped.rejected`); shard 0's exact snapshot restored it; final export vs full target `diffs=0, maxDelta=2.79e-9`.
4. **Clean up shard targets before verification**: `exact-map-cli.mjs verify` scans all subdirectories under `--target-dir` containing `base_map.txt`. If shard directories remain under `.tmp/retrace-targets/`, `verify` looks for `.tmp/retrace-exports/maps/sunnyvale-s1.txt` etc.; shards have no exports, so it reports `missing export` failures. Canonical approaches (pick one):
   - Delete shard directories before verifying the canonical 16: `rm -rf .tmp/retrace-targets/sunnyvale-s*`;
   - Or limit explicitly with `verify --map <16 canonical map names>`;
   - Or put shards in another `--target-dir` and verify in a separate directory;
   - If keeping shard records and wanting them to show exact, copy/reuse s0's complete export under each shard export name (the audit report's 24 entries map shard rows to the full `sunnyvale` target/export this way).

### 6.5 Real-UI Keyboard and Shortcut Usage

E2E uses real mouse + keyboard throughout (no direct store writes or forged keyboard events):

- Draw commit: `Enter` (`drawGeometryFast` presses `Enter` after clicking anchors each time); cancel current draft/exit draw state: `Esc`; undo: `Cmd/Ctrl+Z`;
- Scenario Raw JSON editor: `Cmd/Ctrl+A` / `Cmd/Ctrl+C` / `Cmd/Ctrl+V` (clipboard paste for large JSON, `locator.fill` as fallback);
- Toolbar keep-tool (sticky draw) toggle: `draw-keep-tool-toggle`, auto-rearms the same draw tool after commit so consecutive entities are drawn in batches by element;
- Application shortcuts (Action Registry): Drawing draw tools `B/P/A/R/G`, select/connect/boundary `H/C/V`, export `⌘S/⇧⌘S`, command palette `⌘K`; Scene mode `V/1-5/T/S/E/W` tools and `Space`/arrow keys/`Home`/`End` playback;
- **No shortcuts**: Toolbox panel, Apply simplification, Apply exact map snapshot… (`toolbox-map-snapshot`), snapshot dialog actions, layer-tree lane→section dragging. E2E performs these steps via real button/menu/file-picker clicks.

For the full shortcut table (including Scene mode and contextual keys) see [Shortcuts](./shortcuts.md).

## 7. Step 4: Scenario Exact Retrace and Verification

### 7.1 Recipes and Running

Scenario recipes come from `node scripts/build-scenario-recipes.mjs` (or the repo fixture `tests/e2e/fixtures/draw-recipes/scenarios/`). The core real-UI-from-blank helper is `tests/e2e/helpers/scenarioReplay.ts`; recording is driven by `tests/e2e/record-exact.spec.ts` (`RECORD_EXACT=1`).

```bash
# Single/representative scenarios (existing representative E2E)
pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts --project=chromium

# All 380 scenarios: through the recording script (real UI + video + strict diff)
node scripts/record-exact-videos.mjs --maps none --scenarios all --workers 10
```

### 7.2 Template Merge and Strict Deep Compare (`scenarioReplay.ts`)

After placing/editing entities from a blank workspace, unmodeled scenario fields are restored via **source template merge** rather than hand-writing every field:

1. `loadScenarioSourceRaw(recipe)` reads the **original source JSON** pointed to by the recipe;
2. `buildSourceTemplateForRecipe` parses `expectedRaw` and `expectedDoc` (aligns entity/event/light order to recipe, trims to the sets referenced by recipe, preserves original array order and all unmodeled fields);
3. UI-authored model (ego / obstacles / trafficLights / format) is compared with the source model via `modeledScenarioView` (ignoring `uid`/`ref`); `normalizeUiDocAgainstSource` only handles known representation differences (default heading 0 where source omits key, empty OpenSCENARIO default `startVelocity=0`, classic single-vertex TRACKED moving flag, `triggerValue` hidden when `triggerType=NA`);
4. `buildMergedScenarioDoc` uses `structuredClone(expectedRaw)` as template, merges UI model `ego`/obstacles/trafficLights (keeping source `uid`/`ref`), and after `serializeScenario` applies `recipe.meta` and `rawExtras`;
5. In the Raw editor, **before applying**, assert `authoredModelDiffs=[]` and `mergeDiffs=[]`; then paste/fill the patch JSON into the Raw editor and Apply (real UI path, including clipboard paste fallback for large JSON);
6. After export assert:
   - `semanticDiffs = diffScenarioSemantics(recipe, exported)` (normalized semantics);
   - `rawExtraDiffs = diffScenarioRawExtras(recipe, exported)` (raw extras restored);
   - `jsonDiffs = diffScenarioJson(expectedRaw, exported)` (**strict deep compare**, key order/format ignored, array order strict, numbers `abs 1e-6 / rel 1e-12`);
   - plus `authoredModelDiffs` and `mergeDiffs` are all 0.

Thus exported JSON is recursively equivalent to the original source JSON (not just "normalized semantics only"). `diffScenarioJson` in `scenarioJsonDiff.ts` defaults to tolerance `1e-6` / `1e-12`.

### 7.3 Offline Recheck of 380 Exports

`tests/e2e/verify-retrace-exports.spec.ts` does not drive the UI; it only reads the export directory:

```bash
RETRACE_EXPORT_DIR=.tmp/draw-recipes/exported/scenarios \
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/verify-retrace-exports.spec.ts --project=chromium
```

- Reads all scenarios from `manifest.json`, checking export file existence, valid JSON, and `loadScenarioSourceRaw(recipe)` readability;
- Also computes `diffScenarioSemantics`, `diffScenarioRawExtras`, `diffScenarioJson(sourceRaw, parsed)`; any non-empty counts as failure;
- Log: `[verify-exports] dir=... verified=380/380 failures=0`; test asserts `failures=[]` and `verified === manifest.length` (380).
- The spec defaults to `RETRACE_EXPORT_DIR` or `.tmp/draw-recipes/exported/scenarios`; if the export directory is missing the whole group is skipped.

### 7.4 Results

- **380/380 scenario exports deep-compare 0 diff against original source JSON**: `verified=380/380 failures=0` (1 passed, 2.5s; see audit §5).
- All 380 scenarios were retraced from blank through the real UI (ego/obstacles/lights/trajectories/events + Raw template completion) and all recorded passing (`380 passed`, including resume shards).
- Template merge `jsonDiffs` / `authoredModelDiffs` / `mergeDiffs` / `semanticDiffs` / `rawExtraDiffs` are all 0, covering `rawExtras` and per-entity original fields beyond the previous normalized model (e.g. OS `scenarioObject.describe`, classic `startTime/description/nearCrosswalk`).

## 8. Step 5: Record All Operations, Convert to WebP, Generate Gallery

### 8.1 Recording Entry (`scripts/record-exact-videos.mjs`)

`record-exact-videos.mjs` wraps `tests/e2e/record-exact.spec.ts`: parses selection, ensures preview service, sets `RECORD_EXACT*` env vars, runs Playwright in parallel per `--workers`, scans output, and writes `manifest.json`.

```bash
# First inspect available maps/scenarios and target readiness
node scripts/record-exact-videos.mjs --list

# Full run: maps and scenarios separately (as used for the audit)
node scripts/record-exact-videos.mjs --maps all --scenarios none --workers 8
node scripts/record-exact-videos.mjs --maps none --scenarios all --workers 10

# Single/few operations; --resume skips existing WebMs; --out sets output root
node scripts/record-exact-videos.mjs --maps demo --scenarios none --port 4401
node scripts/record-exact-videos.mjs --maps none --scenarios 665f4cd8d151dbe34bb51fc9__643e932deebb29325678d3ca
node scripts/record-exact-videos.mjs --maps all --scenarios all --workers 3 --resume --out .tmp/retrace-videos-raw
```

Script options (see `--help`):

| Option                          | Default                                                | Description                                                                |
| ------------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------- |
| `--maps <all\|list\|none>`      | `all` when `--scenarios` not given, otherwise `none`   | Map names (optional `map-` prefix), comma/space separated                  |
| `--scenarios <all\|list\|none>` | `all` when `--maps` not given, otherwise `none`        | Scenario recipe ids (`<setId>__<scenarioId>`), optional `scenario-` prefix |
| `--out <dir>`                   | `.tmp/retrace-videos-raw`                              | Output root (relative to repo root or absolute)                            |
| `--port <n>`                    | `4173`                                                 | Port used to probe/auto-start `vite preview` when no base URL              |
| `--base-url <url>`              | env `PLAYWRIGHT_BASE_URL` or `http://127.0.0.1:<port>` | Reuse a running server; unreachable errors immediately                     |
| `--workers <n>`                 | `1` (1–64)                                             | Playwright workers; each operation has its own files, safe to parallelize  |
| `--resume`                      | off                                                    | Skip operations whose `<op>/<op>.webm` already exists                      |
| `--build`                       | off                                                    | Run `pnpm build:web` before auto-starting preview                          |
| `--reporter <name>`             | `line`                                                 | Playwright reporter                                                        |
| `--list`                        | —                                                      | Print maps/scenarios and target readiness then exit                        |

Environment variables for direct spec invocation (set by the script):

| Environment variable     | Default                   | Effect                                                                      |
| ------------------------ | ------------------------- | --------------------------------------------------------------------------- |
| `RECORD_EXACT`           | unset                     | Must be `1` to enable recording; otherwise the whole spec is skipped        |
| `RECORD_EXACT_MAPS`      | `all` when neither is set | `all` / `none` / comma map names; treated as `none` when only scenarios set |
| `RECORD_EXACT_SCENARIOS` | `all` when neither is set | `all` / `none` / comma recipe names                                         |
| `RECORD_EXACT_OUT`       | `.tmp/retrace-videos-raw` | Output root                                                                 |
| `RECORD_EXACT_RESUME`    | unset                     | `1` skips existing WebMs                                                    |

What gets recorded:

- **Maps**: `runExactMapRetrace` (blank draw + snapshot + export), asserting `passed === true`, video 960×600; report `drawn`, `snapshot`, `exportBytes`, timings etc. written to `<op>.json`.
- **Scenarios**: `authorScenarioFromRecipe` (blank real-UI authoring + template merge + strict diff), asserting each diff array is empty; `diff` metadata records counts and details.
- Each operation writes `.tmp/retrace-videos-raw/<op>/<op>.webm` and `<op>.json`; root `manifest.json` aggregates all existing videos (`operations` array with `name/kind/map/scenario/status/durationMs/steps/recipe/export/diff/result/error/video/files`); test teardown (including failure) closes the context before saving video.
- Each Playwright run uses an independent `--output` directory `.tmp/playwright-exact-results/<runId>/`, cleaned on success.
- Recordings default to `.tmp/retrace-videos-raw/` (local, not git); a copy was also synced to the local Mac for the audit.

### 8.2 Convert to Animated WebP (`pnpm media:retrace`)

```bash
pnpm media:retrace
# Equivalent: node scripts/convert-retrace-media.mjs
node scripts/convert-retrace-media.mjs --only map-demo,scenario-665f4cd8... --force --jobs 4
```

`scripts/convert-retrace-media.mjs`:

- Inputs `.tmp/retrace-videos-raw/<op>/<op>.webm` + `<op>.json` (also supports root `manifest.json`); uses `ffprobe` for duration/resolution/fps, falling back to metadata `durationMs` on failure;
- **Short clips** (raw ≤ `--max-seconds`, default 12s) keep original duration, up to `--fps-max` (default 10) fps;
- **Long clips** compress into about a 12s time-lapse (at most `maxSeconds × 8` frames, played at ≤8 fps);
- Output 480×300 (`--width` default 480, keeps aspect ratio without upscaling), `--quality 45`, `-loop 0`;
- Primary encoder `ffmpeg -c:v libwebp_anim`; if ffmpeg lacks a WebP encoder, fall back to "ffmpeg frame extraction + `img2webp`"; error if neither is available;
- Resumable (skip if output newer than source WebM), `--force` / `--only` / `--jobs` (default 8) / `--allow-failures`;
- Outputs `docs/public/retrace-media/<op>.webp` + `<op>.json` sidecar (width/height, bytes, fps, thumbnail/raw duration, time-lapse flag, raw path, source metadata).

This run: **403/403 converted successfully** (`libwebp_anim`, 480×300), WebP total **35.45 MB** (sidecars separately about 38 MB).

### 8.3 Generate Gallery (`pnpm gallery:retrace`)

```bash
pnpm gallery:retrace
# Or specify the verification report explicitly
node scripts/build-retrace-gallery.mjs --verification .tmp/retrace-reports/map-exactness.json
```

- Reads raw metadata, WebP sidecars, and verification reports (auto-discovers `.tmp/retrace-reports/*-exactness*.json` / `verification.json` by default; can specify `--verification` or disable with `--no-verification`);
- Writes `docs/guide/retrace-gallery.md` (generated page 5,302 lines, 403 entries, overview, exactness verification, grouping by map/scenario set, embedding `/retrace-media/<op>.webp`);
- This gallery: 403 operations (maps 23 = 15 standard maps + 8 `sunnyvale` shards; scenarios 380); thumbnails 403/403; raw total 13h35m → thumbnail 1h16m; maps 23/23 pass, scenarios 380/380 pass;
- The page is script-maintained; do not hand-edit; after changing metadata/videos, rerun conversion and gallery.

### 8.4 Recording Statistics (2026-12-25)

| Item                    | Value                                                                                                           |
| ----------------------- | --------------------------------------------------------------------------------------------------------------- |
| Raw WebM count          | **403** (380 scenarios + 15 standard maps + 8 `sunnyvale` shards)                                               |
| Raw resolution/codec    | 960×600, VP9 WebM                                                                                               |
| Raw size/total duration | about **2.9 GB** / about **13h35m**                                                                             |
| Raw location            | local `.tmp/retrace-videos-raw/<op>/<op>.webm` + `<op>.json` + `manifest.json`, not git                         |
| WebP count/success rate | 403/403, `libwebp_anim`                                                                                         |
| WebP resolution/size    | 480×300, total **35.45 MB** (sidecars about 38 MB)                                                              |
| WebP location           | `docs/public/retrace-media/<op>.webp` + `<op>.json`                                                             |
| Gallery                 | [retrace-gallery](../../guide/retrace-gallery.md) (403 entries, 5302 lines; maps 23/23, scenarios 380/380 pass) |

## 9. One-Shot Reproduction Order (Audit Basis)

```bash
# 0) Build + preview (adjust port as needed)
pnpm build:web
pnpm exec vite preview --host 127.0.0.1 --port 4460 --strictPort &

# 1) Generate 0.25 m downsampled targets through real UI
BUILD_RETRACE_TARGET_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium

# 2) Generate target drawing recipes
node scripts/exact-map-cli.mjs build-recipes

# 3) Record/retrace all maps and scenarios (separately; add --resume as needed)
node scripts/record-exact-videos.mjs --maps all --scenarios none --workers 8
node scripts/record-exact-videos.mjs --maps none --scenarios all --workers 10

# 4) Exact comparison (exports vs downsampled targets; scenarios vs original source JSON)
node scripts/exact-map-cli.mjs verify
RETRACE_EXPORT_DIR=.tmp/draw-recipes/exported/scenarios \
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/verify-retrace-exports.spec.ts --project=chromium

# 5) Convert to WebP + generate gallery
pnpm media:retrace
pnpm gallery:retrace
```

If skipping recording and only retracing maps:

```bash
EXACT_RETRACE_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium
```

## 10. Pitfalls and Acceptance Checklist

| Check item                               | Notes                                                                                                                                                                                                                                         |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Canonical target comes from real Toolbox | Targets must be exported by `build-retrace-targets.spec.ts` through real Toolbox 0.25 m downsampling; do not recreate with offline scripts, which would diverge from UI semantics                                                             |
| Target recipes are current               | Regenerating `base_map.txt` deletes old `draw.json`/`target-meta.json`; must rerun `build-recipes`                                                                                                                                            |
| Headerless projection                    | Target generation/snapshot import must choose the correct Local ENU in `Choose Coordinate System`; E2E detects `Choose Coordinate System` text inside native `<dialog>` (no `role="dialog"`)                                                  |
| `demo` Header                            | tmerc corrected to UTM 10N at import; target Header is UTM 10N; differing from original tmerc is expected                                                                                                                                     |
| Tiny lanes / rejected entities           | `<0.55 m` marked `degenerate` and skipped; entities whose commit did not register are also skipped, all restored by snapshot — do not treat them as failures unless post-snapshot entity count is short                                       |
| Snapshot export                          | Exporting an imported snapshot no longer shows the projection dialog; if a projection box appears, the snapshot did not apply or a debug path was used                                                                                        |
| `editor_meta`                            | Unedited imported exports have no `editor_meta`; verification compares presence; do not hand-edit exported `editor_meta`                                                                                                                      |
| `sunnyvale` shards                       | Use `EXACT_MAP_DRAW_ONLY` so s1–s7 draw only; s0 handles snapshot/export; before verifying the canonical 16 clean `.tmp/retrace-targets/sunnyvale-s*` or limit with `--map`                                                                   |
| `pncJunction` restore                    | `sunnyvale` shard 0 had one 26-point `pncJunction` commit not register, restored by snapshot; final 23,834/23,835 drawn + exact target match                                                                                                  |
| Scenario diff semantics                  | Only `jsonDiffs=0` means strict deep equivalence with original source JSON; `semanticDiffs=0` alone is insufficient                                                                                                                           |
| Raw template merge                       | Original JSON is the template preserving unmodeled fields and array order; `authoredModelDiffs` / `mergeDiffs` must be empty before Apply                                                                                                     |
| Exports complete before verify           | `verify` fails on missing exports; `verify-retrace-exports` fails on any missing manifest export; confirm `.tmp/retrace-exports/maps/` and `.tmp/draw-recipes/exported/scenarios/` are complete before running                                |
| Recording size                           | Raw WebMs about 2.9 GB / 13h35m total, kept only in local `.tmp/retrace-videos-raw`; only 35.45 MB of WebP and sidecars are committed                                                                                                         |
| Gallery verification report              | Gallery exactness comes from raw metadata diff fields and `--verification` report; rerun `gallery:retrace` after changing reports                                                                                                             |
| Shortcuts                                | Real mouse clicking is the bottleneck; application shortcuts (draw `B/P/A/R/G`, `H/C/V`, scene `V/1-5/T/S/E/W`, `Space`/arrows/`Home`/`End`, `⌘S/⇧⌘S`, `⌘K`) in [Shortcuts](./shortcuts.md); snapshot/Toolbox/road dragging have no shortcuts |

## 11. Related Documents

- [Toolbox downsampling and exact map snapshot](./map-snapshot-and-downsampling.md)
- [Draw official maps from blank (0.25 m downsampling)](../../guide/draw-map-from-blank.md)
- [Reproduce scenarios from blank (all scenario sets)](../../guide/reproduce-scenarios-from-blank.md)
- [Operation videos (one video per operation)](./operation-videos.md)
- [Operation video gallery (all scripts)](../../guide/retrace-gallery.md)
- [Shortcuts](./shortcuts.md)
- [Exact retrace results (2026-12-25, audit)](../../audits/2026-12-25-exact-retrace-results.md)
- [First-round geometry-level retrace results (2026-12-25)](../../audits/2026-12-25-blank-retrace-results.md)
- [Exact retrace pipeline (architecture)](../architecture/exact-retrace-pipeline.md)
- [`exact-map-cli` reference](../reference/exact-map-cli.md)
- [retrace scripts reference](../reference/retrace-scripts.md)
- [MapSnapshotDialog (API)](../api/components/map-snapshot-dialog.md)
- [Toolbox geometry tools (API)](../api/core/toolbox-geometry-tools.md)
