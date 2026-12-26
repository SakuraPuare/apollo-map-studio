---
title: Exact Retrace and Verification (Operations Manual)
description: 'End-to-end commands, environment variables, artifacts, and pitfalls for generating 0.25 m canonical targets with the real Toolbox, building drawing recipes and attribute sheets, retracing maps from a blank workspace through real UI drawing + bulk attributes + metadata form, authoring scenarios through semantic forms + the properties form tree, and recording/converting operation videos.'
---

# Exact Retrace and Verification (Operations Manual)

> This is the operations manual for the "author every map and scenario from a blank workspace through the real UI" pipeline: every command, environment variable, artifact path, and acceptance criterion is on this page.
> For the user-facing Toolbox and attribute-sheet reference see [Toolbox Downsampling and Bulk Entity Attributes](./map-downsampling-and-attributes.md), for architecture see [Exact retrace pipeline](../architecture/exact-retrace-pipeline.md), and for the recording/media chain see [Operation Videos](./operation-videos.md).
>
> Related references: [`exact-map-cli`](../reference/exact-map-cli.md) · [retrace scripts reference](../reference/retrace-scripts.md) · [MapAttributesDialog](../api/components/map-attributes-dialog.md) · [Toolbox geometry tools](../api/core/toolbox-geometry-tools.md)

## 1. What "Exact" Means

The pipeline uses **two different baselines**; do not confuse them:

| Object          | Baseline                                                                                          | Comparison contract                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Acceptance                                                                                                                                                           |
| --------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Map export      | **Canonical downsampled target** (`base_map.txt` exported after real Toolbox 0.25 m downsampling) | Entities are matched by `entityType + id` (order-insensitive). Every **non-geometry** field must be equal (header including bytes fields, top-level fields, lane attributes/topology/widths/boundary metadata, road sections/lane IDs/types, overlap objects/region IDs, signal metadata, simple entity fields), with numeric tolerance `abs 1e-6 / rel 1e-12`. **Geometry** (curves, polygons, line points, lane samples, road boundary edges, overlap region polygons, subsignal locations, derived lengths/headings/`s`) is reported as a numeric deviation in meters. Missing/extra entities or geometry present on one side fail the map. | `exact=true`: `nonGeometryDiffs=0`, `entitySetEqual=true`, `geometryMissing=0`; geometry deviation is reported (`geometryMaxDeltaMeters`, `geometryMeanDeltaMeters`) |
| Scenario export | **Original source JSON** (`assets/scenario_sets/.../scenarios/*.json`)                            | Recursive JSON deep compare (key order/format ignored, array order strict, numeric tolerance `abs 1e-6 / rel 1e-12`); `semanticDiffs` / `rawExtraDiffs` / `jsonDiffs` / `authoredModelDiffs` all 0                                                                                                                                                                                                                                                                                                                                                                                                                                             | `verified === manifest.length`, `failures = []`                                                                                                                      |

Distinctions:

- Compared with the **undownsampled original map**, geometry has ≤0.25 m deviation from RDP 0.25 m downsampling; non-geometry fields, entity counts, IDs, road grouping, topology, and overlaps match. If strict equality with original coordinates is required, **do not downsample first**.
- Map `exact=true` does not require geometry to match the target within a fixed threshold: real mouse drawing is pixel-quantized, so geometry is measured and reported while non-geometry and the entity set are enforced strictly. Geometry that is entirely missing on either side is a failure (`geometryMissing > 0`).
- Scenario 0 diff means the exported JSON is recursively identical to the original source JSON. Schema-external fields are authored through per-field JSON controls in the properties form tree; no full-document JSON template is pasted during retrace.

Geometry comparison coverage (`scripts/exact/geometry.ts`):

- lane: `central_curve`, `left_boundary.curve`, `right_boundary.curve`, derived length, and `left_sample` / `right_sample` / `left_road_sample` / `right_road_sample` width samples;
- road: each section's `boundary.outer_polygon` and `hole` edge curves;
- overlap: `region_overlap` polygons;
- signal: `boundary` polygon, `stop_line` curves, and `subsignal.location`;
- polygon entities (junction / pncJunction / parkingSpace / crosswalk / clearArea / area / barrierGate): `polygon`;
- stopSign / yieldSign / barrierGate: `stop_line`; speedBump: `position`.

Scenario reports carry `recipe`, `exported`, `semanticDiffs`, `rawExtraDiffs`, `jsonDiffs`, `authoredModelDiffs`, `formOps`, `placementErrors`, `timings`, and `counts`.

## 2. Pipeline Overview

```mermaid
flowchart LR
  A[Original map base_map.bin/txt] -->|File Import + Toolbox 0.25m| B[canonical target<br>.tmp/retrace-targets/map/base_map.txt]
  B -->|exact-map-cli build-recipes| C[draw.json + attributes.json + target-meta.json]
  C -->|EXACT_RETRACE_MAP / record-exact| D[Blank workspace real-mouse draw<br/>+ bulk attributes + metadata form]
  D -->|File Export Apollo text| F[.tmp/retrace-exports/maps/map.txt]
  B -->|exact-map-cli verify| G[.tmp/retrace-reports/map-exactness.json]
  F -->|exact-map-cli verify| G
  H[Original scenario JSON] -->|scenario recipe| I[Blank workspace semantic UI<br/>+ properties form tree]
  I -->|File Export Scenario| J[.tmp/draw-recipes/exported/scenarios/recipe.json]
  J -->|verify-retrace-exports| K[deep-equal source JSON]
  F --> L[record-exact WebM]
  J --> L
  L -->|convert-retrace-media| M[WebP + sidecar]
  M -->|build-retrace-gallery| N[operation video gallery]
  G -->|build-retrace-gallery| N
```

The pipeline has two independent proofs that share the `scripts/exact/` tools:

1. **Maps**: canonical 0.25 m target → tolerance-0 drawing recipe + attribute sheet → real-UI geometry drawing (including clickable fallback shapes for degenerate lanes/rejected commits) → Toolbox bulk attributes → metadata-form header/projection/bounds + editor-metadata toggle → export → strict non-geometry + geometry-deviation comparison.
2. **Scenarios**: scenario recipe + original source JSON → semantic UI authoring (ego, obstacles, traffic lights, events) → `ScenarioPropertiesEditor` form-tree reconciliation for metadata, extension blocks, grading configuration, and remaining fields → export → semantic + raw extras + full JSON deep compare.

Key design: **every mutation is performed through real UI controls** (map clicks, Inspector and properties forms, menus, dialogs), so the operation is recordable and verifiable; non-geometry fields are applied through documented UI mechanisms (bulk attribute sheets and the metadata form), never through snapshot import or full-document JSON replacement.

### 2.1 Artifact Directories

| Path                                                     | Contents                                                                                  | Produced by                                                       |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `.tmp/retrace-targets/<map>/base_map.txt`                | Canonical 0.25 m downsampled target                                                       | `tests/e2e/build-retrace-targets.spec.ts`                         |
| `.tmp/retrace-targets/<map>/target-report.json`          | Target build report (before/after points, bytes, counts)                                  | same                                                              |
| `.tmp/retrace-targets/<map>/draw.json`                   | Tolerance-0 drawing recipe                                                                | `exact-map-cli.mjs build-recipes`                                 |
| `.tmp/retrace-targets/<map>/attributes.json`             | Non-geometry attribute sheet (`header`, `lanes`, `roads`, `overlaps`, `signals`, `other`) | same                                                              |
| `.tmp/retrace-targets/<map>/target-meta.json`            | Target metadata (projection, counts, drawable/degenerate)                                 | same                                                              |
| `.tmp/retrace-exports/maps/<map>.txt`                    | Apollo Map text exported after the pure-UI retrace                                        | `exact-retrace-maps.spec.ts` / `record-exact.spec.ts`             |
| `.tmp/retrace-exports/screenshots/<map>.png`             | Viewport screenshot before export (disabled while recording)                              | same                                                              |
| `.tmp/retrace-reports/exact-maps/<map>.json`             | Per-map retrace report (draw/attributes/header/export timings, counts)                    | same                                                              |
| `.tmp/retrace-reports/map-exactness.json`                | Map verification report                                                                   | `exact-map-cli.mjs verify`                                        |
| `.tmp/draw-recipes/scenarios/manifest.json`              | Scenario recipe manifest (falls back to fixture manifest)                                 | `build-scenario-recipes.mjs`                                      |
| `.tmp/draw-recipes/exported/scenarios/<recipeName>.json` | Scenario export JSON                                                                      | `reproduce-scenarios-from-blank.spec.ts` / `record-exact.spec.ts` |
| `.tmp/retrace-videos-raw/<op>/<op>.webm` + `.json`       | Raw operation recording (960×600 VP9 WebM) and metadata; local only, not git              | `scripts/record-exact-videos.mjs`                                 |
| `.tmp/retrace-videos-raw/manifest.json`                  | Raw recording manifest                                                                    | same                                                              |
| `docs/public/retrace-media/<op>.webp` + `.json`          | Animated WebP thumbnail and sidecar (committed to repo)                                   | `scripts/convert-retrace-media.mjs` / `pnpm media:retrace`        |
| `docs/guide/retrace-gallery.md`                          | Auto-generated gallery page (do not hand-edit)                                            | `scripts/build-retrace-gallery.mjs` / `pnpm gallery:retrace`      |

`.tmp/` is in `.gitignore`; raw WebM, targets, and exports are not committed by default.

## 3. Prerequisites

- Run from the repo root; scripts depend on `esbuild` (`exact-map-cli.mjs` temporarily bundles `scripts/exact/cli.ts` into `.tmp/exact-map-cli.mjs` and deletes it after running).
- Playwright Chromium is available (`pnpm exec playwright install chromium`; containers/CI use `--with-deps`).
- Prepare a preview server: after `pnpm build:web`, run `pnpm exec vite preview --host 127.0.0.1 --port 4460 --strictPort`, or reuse an already-running server with `PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port>`; when `record-exact-videos.mjs` gets no `--base-url` and nothing listens on the port, it auto-starts preview if `dist/index.html` exists (`--build` builds first).
- When running different workspaces in parallel, give each its own port/`--out` to avoid sharing preview and video output directories.
- Everything goes through the real UI: no direct store writes; mouse events, file pickers, projection dialogs, metadata form inputs, bulk attribute sheets, and download blobs all follow real UI paths (downloads are captured via E2E mocks).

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
7. Write `target-report.json`, delete `draw.json` / `attributes.json` / `target-meta.json` (old recipes and attribute sheets are invalid), and assert the export contains `header {`.

Key points:

- **Headerless projection pitfall**: `Straight_Road_V1.0` / `ParkingLot_V1.0` / `Curve_Road_V1.0` / `Junction_V1.0` source files have no `Header.projection`, so import shows the projection dialog; target generation and later retrace must choose **Local ENU** (fixture `projection`), otherwise all coordinates and Header change.
- **`demo` Header normalization**: source `demo` declares a tmerc inconsistent with its coordinates (would decode near the Arctic Circle); `resolveImportProjection` falls back to **UTM 10N** from origin longitude at import time, so target export Header is UTM 10N. This is expected, not data loss.
- **Export must carry Header**: the test asserts `hasHeader === true`; headerless Local ENU maps keep no projection when "imported without changing projection" (protected by integration tests); both pass the verification contract.

## 5. Step 2: Generate Target Drawing Recipes and Attribute Sheets

```bash
# All targets (or --map demo,borregas_ave for a subset)
node scripts/exact-map-cli.mjs build-recipes

# Inspect target summaries (reads target-meta.json without rewriting recipes)
node scripts/exact-map-cli.mjs target-summary
```

`scripts/exact-map-cli.mjs` is the esbuild wrapper around `scripts/exact/cli.ts`; `scripts/exact/recipes.ts` decodes the **already tolerance-0 downsampled target** and emits three files per target:

- `draw.json` — tolerance-0 drawing recipe:
  - geometry is not simplified further; only consecutive duplicate points are removed (`dropConsecutiveDuplicates`);
  - every lane is retained; lanes with fewer than 2 points or length < 0.55 m are marked `degenerate: true`;
  - `widthMeters` snaps source width to `2.50–3.75` presets, `sourceWidthMeters` keeps the original; `direction` / `laneType` / `turn` / `speedLimit` / `roadIndex` are recorded for reference;
  - road grouping `roads[].sections[][]` uses recipe lane indices and back-fills `lane.roadIndex`;
  - polygons and lines only generate drawing recipes and do not participate in derivation.
- `attributes.json` — non-geometry attribute sheet:
  - `header`: header text fields (`version`, `date`, `district`, `generation`, `rev_major`, `rev_minor`, `vendor`), `projection: { proj }` when present, and bounds (`left`, `top`, `right`, `bottom`) when present;
  - `lanes`: one entry per lane in the same order as `draw.json.lanes` (type/turn/direction/speedLimit/junctionId/topology ID lists/overlapIds/boundary types/virtual flags);
  - `roads`: id, type, junctionId, sections with filtered lane IDs and optional per-section `boundaryEdgeTypes` (`outer` / `holes`);
  - `overlaps`: id, objects (with `laneOverlapInfo` / `regionOverlapId`), `regionOverlapIds`, and optional `regionOverlaps` polygons;
  - `signals`: id, type, signInfo, subsignals (with optional location), overlapIds;
  - `other`: entityType, id, optional type/heading/junctionId/name, overlapIds.
- `target-meta.json` — target metadata (projection, counts, recipe counts, stats).

Outputs go to `.tmp/retrace-targets/<map>/`; logs include attribute counts:

```text
[exact-recipe] demo: lanes=1 (drawable=1, degenerate=0) roads=0 polygons=0 lines=1 attributes=(lanes=1, roads=0, overlaps=0, signals=0, other=1) bytes=122198 (…s)
```

CLI options (`scripts/exact/cli.ts`):

| Option                            | Default                                   | Description                                                                             |
| --------------------------------- | ----------------------------------------- | --------------------------------------------------------------------------------------- |
| `--map name[,name]` / `--map=...` | all targets                               | Repeatable; process only specified maps, unknown names error and list available targets |
| `--target-dir <dir>`              | `.tmp/retrace-targets`                    | Target root directory                                                                   |
| `--export-dir <dir>`              | `.tmp/retrace-exports/maps`               | `verify` reads `<export-dir>/<map>.txt`                                                 |
| `--report <file>`                 | `.tmp/retrace-reports/map-exactness.json` | `verify` report path                                                                    |
| `--abs-epsilon <n>`               | `1e-6`                                    | Non-geometry numeric absolute tolerance                                                 |
| `--rel-epsilon <n>`               | `1e-12`                                   | Non-geometry numeric relative tolerance                                                 |
| `--max-diffs <n>`                 | `50`                                      | Per-map non-geometry/entity-set diff cap kept in report                                 |
| Subcommand                        | —                                         | `build-recipes` \| `verify` \| `target-summary`                                         |

`verify` behavior (`scripts/exact/cli.ts` + `scripts/exact/compare.ts` + `scripts/exact/geometry.ts`):

- Discovers all subdirectories under `--target-dir` containing `base_map.txt` (sorted by name);
- Reads `<target-dir>/<map>/base_map.txt` and `<export-dir>/<map>.txt`; missing exports and decode exceptions count as failures;
- `compareExactMapTrees` matches entities by `entityType + id`, compares all non-geometry fields strictly, and computes geometry deviation in meters; `exact` requires zero non-geometry diffs, entity-set equality, and zero missing geometry;
- Outputs `[map-verify] <map>: exact=<bool> nonGeometryDiffs=<n> entitySetEqual=<bool> geometryMissing=<n> geometryMaxDeltaMeters=<n> geometryMeanDeltaMeters=<n>`, printing the first non-geometry diffs and missing geometry paths on failure;
- Report includes `summary { total, exact, failed, nonGeometryDiffs, entitySetDiffs, geometryMissing, maxGeometryDeltaMeters }`, `geometryUnits: 'meters'`, and per-map fields `exact`, `nonGeometryEqual`, `nonGeometryDiffs`, `entitySetEqual`, `entitySetDiffs`, `geometryMissing`, `geometryMaxDeltaMeters`, `geometryMeanDeltaMeters`, `geometryComparisons`, `geometryPointComparisons`, `geometryDiffs`, `geometryTruncated`, `diffs`, `maxDelta`, `numericComparisons`, `leafComparisons`, `pathDiffs`, `entityCounts`, `target`/`export` summaries;
- Non-zero exit code if any failure.

## 6. Step 3: Exact Map Retrace (Draw → Attributes → Header → Export)

### 6.1 Running

```bash
# All 16 canonical maps + auto-discovered extra target directories
EXACT_RETRACE_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium

# Selected maps
EXACT_RETRACE_MAP=demo,borregas_ave PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium
```

Limits and switches:

- `EXACT_RETRACE_MAP` / `EXACT_RETRACE_ALL=1`: select maps; when neither is set the spec skips with a hint.
- Target readiness requires `draw.json`, `attributes.json`, and `base_map.txt`; maps missing any of these are skipped.
- `EXACT_MAP_DRAW_ONLY=<map>[,<map>]`: draw only, skipping attributes/header/export (used for parallel draw-only shards).
- Per-map test timeout 24 hours (long tasks on huge maps).

### 6.2 What Happens for One Map (`tests/e2e/helpers/exactMapRetrace.ts`)

1. **Blank workspace**: `installBlankDrawInit` (snap/grid off) → `openBlankWorkspace`; assert initial entity count 0; `runExactMapRetrace` always calls `prepareRecordingView` (collapsing the left sidebar) and passes `recordingView: true` to `drawGeometryFast`, then `fitRecipe` fits target bounds. (`openBlankWorkspace` also calls `prepareRecordingView` when `RECORD_EXACT=1`; the call is idempotent.)
2. **Fast real drawing** (`drawGeometryFast` in `helpers/blankMapDraw.ts`):
   - Turns on the toolbar **keep tool** toggle (`draw-keep-tool-toggle`) so the same tool auto-rearms after a commit;
   - Lanes use `Draw Polyline` (exact vertices; oneWay / count 1 / width using the preset nearest the first drawable lane), polygons batch by element (click each tool once per element), line entities use `Draw Polyline`;
   - Each entity is projected to screen via `window.__amsE2E.map.project`. `runExactMapRetrace` passes `recordingView: true`, so the camera always frames the current entity with padding 120 and `maxZoom: 20` so surrounding context stays visible; standalone `drawGeometryFast` callers without `recordingView: true` and without `RECORD_EXACT=1` frame only when the entity is off-screen or its span is outside 140–700 px (padding 70, `maxZoom: 22`);
   - Real `page.mouse.click` clicks anchors, then `Enter` commits; when adjacent anchors are < 5 px apart, wait past the double-click window (600 ms); after commit poll `status-entity-count` growth;
   - **Degenerate lanes** (< 0.55 m or fewer than 2 points) are drawn with a clickable 2 m dummy line (`fallbackDegenerateLanes: true`) instead of being skipped;
   - **Rejected commits** are retried once with slower clicks (40 ms) and tighter framing (padding 20, `maxZoom: 24`); if still rejected, a clickable 2 m square dummy polygon/line is committed (`fallbackOnReject: true`). `fallbacks` and `retried` are recorded in the report;
   - The run asserts `drawn.total === expectedEntities` (`recipe.lanes.length + recipe.polygons.length + recipe.lines.length`); fallback shapes provide clickable geometry that the attribute pass then addresses.
3. **Auto-derived overlaps**:
   - If drawing produced derived overlap entities and the target has **no overlap rows**, the helper deletes all overlap entities through the Layers panel UI and verifies the entity count returns to the drawn total (`removedDerived.overlaps`).
   - If the target has overlap rows, derived overlaps are left in place because the overlap sheet replaces the complete overlap set.
4. **Bulk attributes through Toolbox → Entity attributes** (`map-attributes-dialog`):
   - **Phase A — temporary rename**: positionally applied types (lanes, signals, other non-`rsu` entity types) are first renamed to collision-free temporary IDs (`__ams_tmp_<type>_<n>`) with reference fields cleared. This prevents drawn IDs (`lane_1`, `junction_1`, …) from colliding with target IDs and triggering unintended rename cascades.
   - **Phase B — target rows**: lane rows, signal rows, other entity rows (grouped by type; geometry-required types with no drawn entities are skipped and recorded in `skippedOther`), then road rows and overlap rows are applied. Each batch selects the type, fills the TSV, clicks Apply, and verifies the status count `(N)` equals the row count.
   - Entity count after attributes must equal `drawn.total + roads + overlaps + created rsu`.
5. **Header through the metadata form**:
   - Opens the Outline panel (`MapMetadataForm`) and fills `metadata-header-<field>` for every present target header text field (`version`, `date`, `district`, `generation`, `rev_major`, `rev_minor`, `vendor`), fills `metadata-header-projection` when the target declares a projection and clears it otherwise; absent text fields are cleared;
   - Fills `metadata-bounds-<field>` (`left`, `top`, `right`, `bottom`); absent bounds are cleared;
   - Unchecks `metadata-include-editor-meta` so export omits `editor_meta`.
6. **Export**: `File → Export Apollo Map (.txt)` via `menuitem-exportApolloText`. If the metadata form has no explicit projection (for example a headerless target), **Choose Coordinate System** appears; answer with the recipe projection. Read the download Blob into `.tmp/retrace-exports/maps/<map>.txt`; optionally save a screenshot; write the per-map report.

Per-map report `.tmp/retrace-reports/exact-maps/<map>.json` fields:

| Field                                                        | Contents                                                                                               |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `map`, `passed`, `error`, `generatedAt`                      | Identity, pass/fail, failure message, timestamp                                                        |
| `target`                                                     | Paths to `draw.json`, `attributes.json`, `base_map.txt`                                                |
| `mapInfo`                                                    | Projection, bounds, road count                                                                         |
| `targetCounts` / `drawable`                                  | Target entity counts; drawable lane/polygon/line totals and degenerate lane count                      |
| `expectedEntities`                                           | `lanes + polygons + lines` from the recipe                                                             |
| `drawn`                                                      | Actually drawn counts by kind                                                                          |
| `skippedDegenerate`, `skippedUnsupported`, `skippedRejected` | Remaining skipped entities (degenerate lanes drawn via fallback are excluded from `skippedDegenerate`) |
| `fallbacks`, `retried`                                       | Entities committed with dummy shapes or after retry, with reasons                                      |
| `draw`                                                       | Full `drawGeometryFast` result (drawn/skipped/timings)                                                 |
| `attributesTarget`                                           | Attribute sheet path, per-bucket counts, header                                                        |
| `attributesApplied`                                          | Applied counts (`lanes`, `signals`, `other`, `roads`, `overlaps`) and batch results                    |
| `removedDerived`                                             | Count of auto-derived overlaps removed through the Layers panel                                        |
| `skippedOther`                                               | Attribute rows skipped because the entity type requires geometry and was not drawn                     |
| `header`                                                     | Applied header actions and the `includeEditorMeta` value                                               |
| `timings`                                                    | `drawMs`, `attributesMs`, `headerMs`, `exportMs`, `totalMs`, `msPerEntity`, `entitiesPerSecond`        |
| `entityCount`                                                | `initial`, `afterDraw`, `afterAttributes`                                                              |
| `export`                                                     | Exported file path, filename, bytes                                                                    |
| `screenshot`, `statusText`, `statusFilename`                 | Optional screenshot path and final status bar values                                                   |

### 6.3 Validation Results

Command: `node scripts/exact-map-cli.mjs verify`; result written to `.tmp/retrace-reports/map-exactness.json`.

For every target map the contract is:

- `nonGeometryDiffs = 0`;
- `entitySetDiffs = 0` (no missing, extra, duplicate, or id-less entities);
- `geometryMissing = 0` (every geometry slot is present on both sides);
- geometry deviation (`geometryMaxDeltaMeters`, `geometryMeanDeltaMeters`) is reported in meters and may be non-zero because geometry was authored through quantized real mouse input and fallback shapes.

If a map reports `nonGeometryDiffs > 0`, inspect `pathDiffs` (for example a lane property, topology reference, road section, overlap object, or header field). If `geometryMissing > 0`, inspect `geometryDiffs` with `kind: "missing"`.

### 6.4 Draw-Only Runs and Parallelism

`EXACT_MAP_DRAW_ONLY=map1,map2` runs only the drawing phase for matching maps: attributes, header, screenshot, and export are skipped. This is useful for measuring drawing duration and fallback statistics, or for practising a draw-only target directory. Verification still requires a complete `<exportDir>/<map>.txt` export for every target directory it discovers, so draw-only targets cannot replace a full export; running `verify` over a target directory that has no corresponding export reports `missing export file`.

To speed up large maps, assign different maps to separate processes with independent preview ports and `--out` directories; a single map's complete retrace runs in one session. Scenario parallelism uses `DRAW_SCENARIO_SHARD=<i>/<total>` (see [retrace scripts reference](../reference/retrace-scripts.md)).

## 7. Step 4: Scenario Exact Retrace and Verification

### 7.1 Recipes and Running

Scenario recipes come from `node scripts/build-scenario-recipes.mjs` (or the repo fixture `tests/e2e/fixtures/draw-recipes/scenarios/`). The real-UI-from-blank helper is `tests/e2e/helpers/scenarioReplay.ts`; recording is driven by `tests/e2e/record-exact.spec.ts` (`RECORD_EXACT=1`).

```bash
# Representative scenarios (default selection)
pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts --project=chromium

# Full sweep
DRAW_ALL_SCENARIOS=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts --project=chromium

# All scenarios through the recording script (real UI + video + strict diff)
node scripts/record-exact-videos.mjs --maps none --scenarios all --workers 10
```

Selection and recovery variables for `reproduce-scenarios-from-blank.spec.ts`:

| Variable                      | Effect                                                                  |
| ----------------------------- | ----------------------------------------------------------------------- |
| `DRAW_ALL_SCENARIOS=1`        | Run every scenario in the manifest instead of the representative subset |
| `DRAW_SCENARIO_ONLY=<list>`   | Comma-separated substrings; only matching scenario names run            |
| `DRAW_SCENARIO_SHARD=<i>/<n>` | Run scenarios where `index % n === i - 1`                               |
| `DRAW_SCENARIO_RESUME=1`      | Skip scenarios whose export JSON already exists                         |
| `DRAW_SCENARIO_SCREENSHOTS=1` | Save per-scenario screenshots                                           |

Per-test timeout is 6 hours. Export JSON goes to `.tmp/draw-recipes/exported/scenarios/<recipeName>.json`.

### 7.2 Authoring Flow: Semantic UI + Form-Tree Reconciliation (`scenarioReplay.ts`)

`authorScenarioFromRecipe` authors every scenario from a blank workspace through real UI interactions:

1. **Blank scenario workspace**: `installScenarioInit` + `openBlankWorkspace` → `File → New Scenario` → choose format (`new-scenario-format-<format>`) → create; when `Choose Coordinate System` appears, fill the custom projection with `recipe.projection`; `fitScenarioBounds` (`maxZoom: 19`). When recording, the left sidebar is collapsed with `prepareRecordingView`.
2. **OpenSCENARIO storyboard skeleton**: for `openscenario` recipes, source `storyboard.stories` (with maneuver `events` stripped) are pre-built through the form tree so semantic event editors append events into the same story/act/maneuver-group structure as the source document.
3. **Semantic entity authoring**:
   - `authorEgo`: start/end/waypoints/parking points/speed/acceleration via real canvas clicks and Inspector forms;
   - `authorObstacle`: placement tool + Inspector properties + trajectory vertex editor + event actions/trigger conditions;
   - `authorTrafficLight`: position, initial color, blink/keepTime, phase groups, triggers.
4. **Form-tree reconciliation** (`reconcileScenarioViaForm`):
   - Opens the Scenarios panel, selects the **Form** mode of `scenario-properties` (`scenario-properties-form`), clears the search filter, and expands all (`scenario-properties-expand-all`);
   - A pure planner (`planNextScenarioFormOp`) compares the expected raw subtree with the live document (`__amsE2E.getScenarioRaw()` bridge) and emits one form operation at a time: set leaf, set oneOf variant, add field, delete field, add array item, remove array item;
   - Operations are executed through real controls: text/number inputs (`scenario-input-<path>`), selects (`scenario-select-<path>`), checkboxes (`scenario-checkbox-<path>`), oneOf selects (`scenario-oneof-select-<path>`), init buttons (`scenario-init-<path>`), add-field selects (`scenario-add-field-<parent>`), block adds (`scenario-block-add-<path>` for extension/grading blocks), array adds/removes (`scenario-array-add-<path>` / `scenario-array-remove-<path>-<index>`), remove buttons (`scenario-remove-<path>`), and dedicated grading controls (`scenario-grading-add-checkpoint`, `scenario-grading-deselect-add`);
   - **Per-field JSON only for schema-external data**: schema `any` nodes and unknown keys render a JSON textarea (`scenario-any-<path>`); unknown keys are added via `scenario-unknown-key-<parent>` + `scenario-unknown-add-<parent>`. The full-document Raw JSON editor is not used for retrace;
   - Reconciliation continues until the live raw document deep-equals the source document; the number of operations is recorded as `formOps`.
5. **Known representation differences** (`normalizeUiDocAgainstSource`): only known model-vs-source representations are normalized before the authored-model comparison: placement-tool default obstacle heading 0 where source omits `h`, blank OpenSCENARIO `startVelocity`/`startAcceleration = 0` where source omits them, classic single tracked point parsing as `moving=false` while source has `moving=true`, and `triggerValue` hidden when `triggerType === 'NA'`. Other value differences surface as `authoredModelDiffs` and must be fixed in the UI or recipe.
6. **Export and assertions**: `File → Export Scenario` writes the JSON; the spec asserts:
   - `semanticDiffs = diffScenarioSemantics(recipe, exportedRaw)` is empty;
   - `rawExtraDiffs = diffScenarioRawExtras(recipe, exportedRaw)` is empty;
   - `jsonDiffs = diffScenarioJson(expectedRaw, exportedRaw)` is empty (strict deep compare, key order/format ignored, array order strict, numeric tolerance `abs 1e-6 / rel 1e-12`);
   - `authoredModelDiffs` is empty (UI-authored modeled values already match the source before form-tree reconciliation; no template merge is used).

### 7.3 Offline Recheck of Scenario Exports

`tests/e2e/verify-retrace-exports.spec.ts` does not drive the UI; it reads the export directory:

```bash
RETRACE_EXPORT_DIR=.tmp/draw-recipes/exported/scenarios \
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/verify-retrace-exports.spec.ts --project=chromium
```

- Reads all scenarios from `manifest.json`, checking export file existence, valid JSON, and `loadScenarioSourceRaw(recipe)` readability;
- Computes `diffScenarioSemantics`, `diffScenarioRawExtras`, and `diffScenarioJson(sourceRaw, parsed)`; any non-empty result fails;
- Logs `[verify-exports] dir=... verified=N/N failures=0` and asserts `failures = []` and `verified === manifest.length`;
- Defaults to `RETRACE_EXPORT_DIR` or `.tmp/draw-recipes/exported/scenarios`; if the export directory is missing the whole group is skipped.

### 7.4 Acceptance

A scenario is accepted when all of the following are empty: `semanticDiffs`, `rawExtraDiffs`, `jsonDiffs`, and `authoredModelDiffs`, and when the offline recheck reports `verified === manifest.length` with `failures = []`. Only `jsonDiffs = []` proves recursive JSON equivalence with the original source document; `semanticDiffs = []` alone is insufficient.

## 8. Step 5: Record Operations, Convert to WebP, Generate Gallery

### 8.1 Recording Entry (`scripts/record-exact-videos.mjs`)

`record-exact-videos.mjs` wraps `tests/e2e/record-exact.spec.ts`: it parses selection, ensures the preview service, sets `RECORD_EXACT*` environment variables, runs Playwright in parallel per `--workers`, scans output, and writes `manifest.json`.

```bash
# Inspect available maps/scenarios and target readiness
node scripts/record-exact-videos.mjs --list

# Full run: maps and scenarios separately
node scripts/record-exact-videos.mjs --maps all --scenarios none --workers 8
node scripts/record-exact-videos.mjs --maps none --scenarios all --workers 10

# Single/few operations; --resume skips existing WebMs; --out sets the output root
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

- **Maps**: `runExactMapRetrace` (blank draw + bulk attributes + metadata form + export), asserting `passed === true`, video 960×600; report includes drawn/fallback/retry counts, attribute/header/export timings, and export bytes in `<op>.json`.
- **Scenarios**: `authorScenarioFromRecipe` (blank semantic UI authoring + form-tree reconciliation + strict diff), asserting every diff array is empty; `diff` metadata records counts and details.
- Each operation writes `.tmp/retrace-videos-raw/<op>/<op>.webm` and `<op>.json`; root `manifest.json` aggregates all existing videos (`operations` array with `name/kind/map/scenario/status/durationMs/steps/recipe/export/diff/result/error/video/files`); test teardown (including failure) closes the context before saving video.
- Each Playwright run uses an independent `--output` directory `.tmp/playwright-exact-results/<runId>/`, cleaned on success.
- **Recording view**: `runExactMapRetrace` always calls `prepareRecordingView` (collapsing the left sidebar through the View menu) and passes `recordingView: true` (camera follows each entity with `padding 120`, `maxZoom: 20`), recording or not. Scenario authoring collapses the sidebar through `prepareRecordingView` when `RECORD_EXACT=1` at authoring start, reopens it for form-tree work, and collapses it again before export; summary assertions are skipped while the sidebar is collapsed because strict JSON diffs remain authoritative. Scenario authoring frames the whole scenario through `fitScenarioBounds` rather than following individual entities.

### 8.2 Convert to Animated WebP (`pnpm media:retrace`)

```bash
pnpm media:retrace
# Equivalent: node scripts/convert-retrace-media.mjs
node scripts/convert-retrace-media.mjs --only map-demo,scenario-665f4cd8... --force --jobs 4
```

`scripts/convert-retrace-media.mjs`:

- Inputs `.tmp/retrace-videos-raw/<op>/<op>.webm` + `<op>.json` (also supports root `manifest.json`); uses `ffprobe` for duration/resolution/fps, falling back to metadata `durationMs` on failure;
- **Short clips** (raw ≤ `--max-seconds`, default 12 s) keep original duration, up to `--fps-max` (default 10) fps;
- **Long clips** compress into about a 12 s time-lapse (at most `maxSeconds × 8` frames, played at ≤ 8 fps);
- Output 480×300 (`--width` default 480, keeps aspect ratio without upscaling), `--quality 45`, `-loop 0`;
- Primary encoder `ffmpeg -c:v libwebp_anim`; if ffmpeg lacks a WebP encoder, falls back to "ffmpeg frame extraction + `img2webp`"; errors if neither is available;
- Resumable (skip if output newer than source WebM), `--force` / `--only` / `--jobs` (default 8) / `--allow-failures`;
- Outputs `docs/public/retrace-media/<op>.webp` + `<op>.json` sidecar (width/height, bytes, fps, thumbnail/raw duration, time-lapse flag, raw path, source metadata).

### 8.3 Generate Gallery (`pnpm gallery:retrace`)

```bash
pnpm gallery:retrace
# Or specify the verification report explicitly
node scripts/build-retrace-gallery.mjs --verification .tmp/retrace-reports/map-exactness.json
```

- Reads raw metadata, WebP sidecars, and verification reports (auto-discovers `.tmp/retrace-reports/*-exactness*.json` / `verification.json` by default; can specify `--verification` or disable with `--no-verification`);
- Writes `docs/guide/retrace-gallery.md` with an overview, exactness verification, grouping by map/scenario set, and embedded `/retrace-media/<op>.webp` thumbnails;
- The page is script-maintained; do not hand-edit; after changing metadata/videos, rerun conversion and gallery.

### 8.4 Media Output Rules

| Item                 | Rule                                                                                                            |
| -------------------- | --------------------------------------------------------------------------------------------------------------- |
| Raw WebM             | 960×600 VP9 WebM; local `.tmp/retrace-videos-raw/<op>/<op>.webm` + `<op>.json` + `manifest.json`; not committed |
| WebP                 | 480×300 animated WebP via `libwebp_anim` or `img2webp`; `docs/public/retrace-media/<op>.webp` + sidecar         |
| Gallery              | `docs/guide/retrace-gallery.md`, generated from raw metadata, sidecars, and verification reports                |
| Gallery verification | Uses raw metadata diff fields and the `--verification` report; rerun `gallery:retrace` after changing reports   |

## 9. One-Shot Reproduction Order

```bash
# 0) Build + preview (adjust port as needed)
pnpm build:web
pnpm exec vite preview --host 127.0.0.1 --port 4460 --strictPort &

# 1) Generate 0.25 m downsampled targets through real UI
BUILD_RETRACE_TARGET_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium

# 2) Generate target drawing recipes and attribute sheets
node scripts/exact-map-cli.mjs build-recipes

# 3) Record/retrace all maps and scenarios (separately; add --resume as needed)
node scripts/record-exact-videos.mjs --maps all --scenarios none --workers 8
node scripts/record-exact-videos.mjs --maps none --scenarios all --workers 10

# 4) Verification (exports vs downsampled targets; scenarios vs original source JSON)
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

| Check item                                | Notes                                                                                                                                                                                                                                                                      |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Canonical target comes from real Toolbox  | Targets must be exported by `build-retrace-targets.spec.ts` through real Toolbox 0.25 m downsampling; do not recreate with offline scripts, which would diverge from UI semantics                                                                                          |
| Target recipes and attributes are current | Regenerating `base_map.txt` deletes old `draw.json`/`attributes.json`/`target-meta.json`; rerun `build-recipes`                                                                                                                                                            |
| Headerless projection                     | Target generation and retrace must choose the correct Local ENU in `Choose Coordinate System`; E2E detects `Choose Coordinate System` text inside native `<dialog>` (no `role="dialog"`)                                                                                   |
| `demo` Header                             | tmerc corrected to UTM 10N at import; target Header is UTM 10N; differing from original tmerc is expected                                                                                                                                                                  |
| Degenerate lanes and rejected commits     | Degenerate lanes are drawn with a 2 m dummy line; rejected commits retry once and then fall back to a clickable dummy shape; `fallbacks`/`retried` are reported and the run asserts all expected entities were drawn                                                       |
| Attribute sheet ordering                  | Lane/signal/other rows apply positionally in store insertion order; the sheet order must match draw order. Temporary rename to `__ams_tmp_<type>_<n>` prevents drawn IDs from colliding with target IDs                                                                    |
| Overlap sheet semantics                   | Overlap rows replace the complete overlap set; unlisted overlaps are deleted and references stripped. If the target has no overlap rows, remove auto-derived overlaps through the Layers panel before applying attributes                                                  |
| Metadata form                             | Fill header text fields, projection, and bounds from `attributes.json.header`; clear fields absent from the target; uncheck `Include editor metadata` so export has no `editor_meta`                                                                                       |
| Blank export header                       | Blank-map export writes exactly the header fields set in the metadata form; absent fields stay absent. With no projection set, export prompts for a projection only to convert coordinates                                                                                 |
| Geometry deviation                        | Real mouse drawing is pixel-quantized and fallback shapes are coarse; `verify` enforces non-geometry equality and entity-set/missing-geometry checks while reporting geometry deviation in meters                                                                          |
| `editor_meta`                             | Target and export must have identical `editor_meta` presence; unedited imports/targets have none, so uncheck the export toggle                                                                                                                                             |
| Draw-only targets                         | `EXACT_MAP_DRAW_ONLY` skips attributes/header/export; `verify` still requires a complete `<exportDir>/<map>.txt` for every discovered target directory. Remove draw-only target directories or verify with `--map <names>`                                                 |
| Scenario diff semantics                   | Only `jsonDiffs = []` proves strict deep equivalence with original source JSON; `semanticDiffs = []` alone is insufficient                                                                                                                                                 |
| Scenario form tree                        | Author metadata/extras/extension blocks through `ScenarioPropertiesEditor` controls; per-field JSON (`scenario-any-<path>`) is for schema-external/unknown fields only; no full Raw JSON template paste                                                                    |
| Exports complete before verify            | `verify` fails on missing exports; `verify-retrace-exports` fails on any missing manifest export; confirm `.tmp/retrace-exports/maps/` and `.tmp/draw-recipes/exported/scenarios/` are complete before running                                                             |
| Recording size                            | Raw WebMs stay local in `.tmp/retrace-videos-raw`; commit WebP/sidecars and the generated gallery page only                                                                                                                                                                |
| Gallery verification report               | Gallery exactness comes from raw metadata diff fields and `--verification` report; rerun `gallery:retrace` after changing reports                                                                                                                                          |
| Shortcuts                                 | Real mouse clicking is the bottleneck; application shortcuts (draw `B/P/A/R/G`, `H/C/V`, scene `V/1-5/T/S/E/W`, `Space`/arrows/`Home`/`End`, `⌘S/⇧⌘S`, `⌘K`) in [Shortcuts](./shortcuts.md); Toolbox, attribute dialog, metadata form, and road dragging have no shortcuts |

## 11. Related Documents

- [Toolbox downsampling and bulk entity attributes](./map-downsampling-and-attributes.md)
- [Operation videos (one video per operation)](./operation-videos.md)
- [Operation video gallery](/guide/retrace-gallery)
- [Shortcuts](./shortcuts.md)
- [Exact retrace pipeline (architecture)](../architecture/exact-retrace-pipeline.md)
- [`exact-map-cli` reference](../reference/exact-map-cli.md)
- [retrace scripts reference](../reference/retrace-scripts.md)
- [MapAttributesDialog (API)](../api/components/map-attributes-dialog.md)
- [Toolbox geometry tools (API)](../api/core/toolbox-geometry-tools.md)
- [Testing](../contributing/testing.md)
