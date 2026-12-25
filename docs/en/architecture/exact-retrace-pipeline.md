---
title: Exact Retrace Pipeline
description: End-to-end architecture for field-exact 0.25 m map and scenario retrace from a blank workspace through the real UI — canonical target generation, the preserveDerived invariant, drawing recipes, fast real-UI drawing, snapshot restore, strict comparison, scenario source-template merging, Sunnyvale sharding, and the recording/WebP pipeline.
---

# Exact Retrace Pipeline

This page explains the engineering architecture and invariants behind "redraw a map or scenario from a blank workspace through the real UI so the final export is field-for-field equal to the original target". The goal is not visual similarity but **0 diff** between the decoded export and target object trees (with only floating-point values within tiny tolerance). For results and measured numbers see [Exact retrace results (2026-12-25)](../../audits/2026-12-25-exact-retrace-results.md); for operating steps see [Exact retrace and verification](../guide/exact-retrace-and-verification.md).

## 1. Overview

```mermaid
flowchart TB
  subgraph Target["1. Target generation (real UI)"]
    SRC[Original base_map.bin/txt] --> IMPORT[Real File picker import]
    IMPORT --> TB[Toolbox: tolerance 0.25<br/>Apply simplification]
    TB --> EXPORT1[File → Export Apollo Map .txt]
    EXPORT1 --> BASE[.tmp/retrace-targets/&lt;map&gt;/base_map.txt<br/>+ target-report.json]
  end

  subgraph Recipe["2. Target derivation"]
    BASE --> CLI1[exact-map-cli build-recipes]
    CLI1 --> DRAW[draw.json + target-meta.json]
  end

  subgraph MapRetrace["3. Map retrace (real UI)"]
    DRAW --> BLANK[Blank workspace]
    BLANK --> FAST[drawGeometryFast<br/>sticky draw + real mouse + Enter]
    FAST --> SNAP[Toolbox → Map snapshot<br/>load base_map.txt]
    SNAP --> EXPORT2[File → Export Apollo Map .txt]
    EXPORT2 --> OUTMAP[.tmp/retrace-exports/maps/&lt;map&gt;.txt]
  end

  subgraph VerifyMap["4. Strict verification"]
    OUTMAP --> CLI2[exact-map-cli verify<br/>compareProtoTrees]
    BASE --> CLI2
    CLI2 --> REPORT[.tmp/retrace-reports/map-exactness.json]
  end

  subgraph Scenario["Scenario pipeline"]
    SREC[Scenario recipe] --> AUTHOR[Real UI authoring: ego/obstacles/lights/Raw JSON]
    AUTHOR --> PATCH[Source JSON template merge<br/>buildScenarioRawPatch]
    PATCH --> EXPORT3[File → Export Scenario]
    EXPORT3 --> OUTSCN[.tmp/draw-recipes/exported/scenarios/&lt;name&gt;.json]
    OUTSCN --> DIFF[diffScenarioSemantics / RawExtras / Json<br/>+ authoredModel / merge]
    SRCJSON[Original source JSON] --> PATCH
    SRCJSON --> DIFF
  end

  subgraph Media["5. Recording / WebP / gallery"]
    REC[record-exact-videos.mjs] --> RAW[.tmp/retrace-videos-raw]
    RAW --> CONV[convert-retrace-media.mjs] --> WEBP[docs/public/retrace-media]
    WEBP --> GAL[build-retrace-gallery.mjs] --> GALLERY[docs/guide/retrace-gallery.md]
    REPORT --> GAL
  end

  OUTMAP -. record .-> REC
  OUTSCN -. record .-> REC
```

The pipeline consists of two independent proofs that share the `exact/` tools:

1. **Maps**: `canonical 0.25 m target` → tolerance=0 drawing recipe → coarse real-UI drawing → exact snapshot → export → strict decoded-tree deep compare (target vs export).
2. **Scenarios**: scenario recipe + original source JSON → per-entity real-UI authoring → merge UI-authored values into the source JSON as the structural template → export → semantic + raw extras + source JSON deep compare (`abs 1e-6 / rel 1e-12`).

Key design: **the real UI is responsible for "doing it once"** (mouse clicks, forms, menus, and dialogs can be recorded and verified), **the snapshot/Raw JSON editor is responsible for "restoring exact data"** (IDs, road grouping, topology, overlaps, properties, unmodeled fields), and strict comparators between them prove nothing was silently lost.

## 2. Canonical 0.25 m Target (Real Toolbox UI)

Target construction is performed by `tests/e2e/build-retrace-targets.spec.ts`; its only outputs are `.tmp/retrace-targets/<map>/{base_map.txt, target-report.json}`.

- **Selection**: `BUILD_RETRACE_TARGET_ALL=1` selects all 16 fixture maps, or `BUILD_RETRACE_TARGET_MAP=map1,map2` selects a subset; with neither, the test is skipped (not an error). Fixture metadata comes from `tests/e2e/fixtures/draw-recipes/maps/*.json` (`loadFixtureMapMetas`).
- **Import**: `setRealFilePicker(page, true)` + `page.waitForEvent('filechooser')` + `File → Import Apollo...`, so large `.bin`/`.txt` files are read from disk directly by the real picker without CDP byte transfer.
- **Projection**: importing a headerless map opens the `Choose Coordinate System` dialog; choose per fixture `projection` (`chooseProjection`).
- **Wait for import**: status bar filename equals the source filename and shows `lane=<n> road=<n>`.
- **Toolbox**: open the panel via the View menu's `[data-action-id="view:toolbox"]`; ensure the tolerance input `input[type="number"][aria-label="Tolerance (m)"]` is the default `0.25`; wait for the `Points` metric > 0 and `Apply simplification` to become clickable, then click.
- **Result check**: wait for result text matching `Updated [\d,]+ entities, points [\d,]+ → [\d,]+` (or `No road or lane points to simplify`); `Tool execution failed` / `Map changed` / `Editing temporarily unavailable` throw directly. Record before/after point counts and update time.
- **Export**: `File → Export Apollo Map (.txt)`; imported maps carry cached projection/header, so no projection dialog appears. The download blob is streamed by `readBlobTextToFile` in 4 MiB chunks + base64 into `base_map.txt.tmp`, counting top-level `field {` blocks per line (`raw`, `counts`, `hasHeader`, `hasEditorMeta`), verifying written bytes equal blob size, then renaming to `base_map.txt`.
- **Invalidation**: regenerating a target deletes old `draw.json` and `target-meta.json`, forcing `exact-map-cli build-recipes` to rerun so recipes and targets stay consistent.
- **Report**: writes `target-report.json` (fields in [exact-map-cli reference](../reference/exact-map-cli.md)). The spec asserts the export contains a `header` block; logs compare source and target entity counts (historically 16/16 identical).
- **Timeout**: per-test 2 h; import/simplify waits up to 10 min. This is a long-running operation and follows the progress/cancellation conventions in [Long-Running Operations Design Standard](./long-running-tasks.md) (Toolbox itself reports progress via `useTaskProgressStore`).

### 2.1 preserveDerived: Downsampling Reduces Points Only, Never Re-derives

This is the core invariant that makes exact retrace possible.

**Problem**: under the old behavior, after RDP simplification of lane/road curves, Toolbox simplify triggered the normal batch writeback `applyMapMutationAsync`, which recomputed lane boundaries/samples, topology, overlaps, and road boundaries — derived fields could be recomputed from the new geometry even when the point set was otherwise unchanged, causing targets to drift from the original in map counts, IDs, road grouping, topology, and overlaps, breaking the "geometry-only downsampling" correspondence.

**Fix**:

1. `simplifyLane` in `src/core/toolbox/geometryTools.ts` only simplifies `centralCurve`, `leftBoundary.curve`, and `rightBoundary.curve`, returning `leftSamples` / `rightSamples` / `topology` etc. untouched; `simplifyRoad` only simplifies points of section boundary outer rings/holes and does not rebuild road structure. `simplifyCurve` / `simplifySegment` update a changed segment's `startPosition`, `length`, `heading`, `s` (and cumulative `s` for later segments when earlier ones changed), but no longer derive lane boundaries or samples.
2. `runSimplify` in `src/components/layout/panels/ToolboxPanel.tsx` calls `useMapStore.getState().applyEntitiesAsync(result.changes, { preserveDerived: true, onProgress })` after `simplifyRoadGeometryAsync`.
3. `applyEntitiesAsync(..., { preserveDerived: true })` in `src/store/mapStore.ts`:
   - first `prepareEntityBatch` computes upserts and dedupes;
   - **directly** writes upserts into `new Map(current)` and `set({ entities })`;
   - then calls `resetSharedSpatialIndex()`, `clearLaneArcLengthCache()`, `resetLaneTopologyCache()`;
   - **skips** `applyMapMutationAsync`, so it does not run the derive pipeline (topology/overlap/road-boundary recomputation).
   - Normal `applyEntitiesAsync` (without `preserveDerived`) still goes through the async mutation pipeline and checks `get().entities !== current` before commit, returning `'stale'`.

Invariant: **Toolbox downsampling changes only lane/road curve point counts and necessary segment metadata; the entity set, IDs, topology, overlaps, sampled widths, properties, and road grouping stay unchanged**. Therefore downsampled targets match the original entity counts (historically 16/16 identical), making the later "export vs downsampled target" 0 diff comparison meaningful.

> Other Toolbox operations calling `applyEntitiesAsync` (`runRederive` / `runOverlap`) do not pass `preserveDerived` and keep their recomputation semantics; do not treat `preserveDerived` as a global default.

## 3. Target Recipe (`draw.json`) and Target Stats

`scripts/exact/recipes.ts` turns an already downsampled target into a tolerance=0 coarse drawing recipe used by `exactMapRetrace`'s real-UI drawing:

- `buildTargetRecipe(name, targetFileAbs)` reads `base_map.txt`, decodes with `decodeMapText`, and calls `buildTargetRecipeFromDecoded`;
- Projection: prefer the header's PROJ string (`readHeaderProjString` + `resolveImportProjection`); for headerless maps use `sampleMapPointCoordinates` + `suggestProjectionForHeaderlessMap`;
- `apolloMapToLonLat(decoded, projection, { inPlace: true })` → `apolloMapToEntities`;
- Lanes: take all points of `centralCurve`, **only removing consecutive duplicates** (matching tolerance=0 `extractMapRecipe`, no further simplification); width comes from averaging left/right samples snapped to 6 presets (visual drawing only; snapshot restores true width); estimated lane length < 0.55 m or fewer than 2 points marks `degenerate: true`;
- Roads: map `section.laneIds` to `lanes` indices (via `oldToNewLaneIndex`), keep `junctionId`;
- Polygons: `junction / pncJunction / parkingSpace / crosswalk / clearArea / area`, remove consecutive duplicates and closing last point; `parkingSpace` needs at least 4 points, others at least 3;
- Lines: `signal / stopSign / yieldSign / speedBump / barrierGate`, take the first curve of `stopLines` or `position`, remove consecutive duplicates, need at least 2 points;
- Writes `bounds` (lon/lat bbox), `counts` (by entity type), `stats` (source/recipe points), `toleranceMeters: 0`, `targetFile` relative path.

`loadExactTarget` in `exactMapRetrace.ts` reads `draw.json` and normalizes it to `MapDrawRecipe`: keeps `degenerate`, takes `roadCount` from `raw.roads.length`, derives missing `counts`/`bounds` from geometry, and `summarizeFastDrawable` computes drawable counts, degenerate lanes, and unsupported list. **The drawing recipe only gives the real UI something to do**: coordinates come from low-fidelity screen pixels, widths from presets, and roads/properties/topology are not reproduced during drawing; all of these are restored by the exact snapshot step.

## 4. Fast Real-UI Drawing + Sticky Draw

Implementation is `drawGeometryFast` in `tests/e2e/helpers/blankMapDraw.ts` (the old per-point `drawRecipeGeometry` path is retained for comparison/other tests).

1. **Blank init**: `installBlankDrawInit` uses `addInitScript` to disable snap/grid and reset view center and lane defaults; `openBlankWorkspace` opens `/`, confirming `status-app-mode=Drawing`, `status-entity-count=0`, and MapLibre canvas size > 100 (reload once as a layout-race fallback). `fitRecipe` calls `map.fitBounds(..., { padding: 40, animate: false, maxZoom: 19 })` using `recipe.bounds`.
2. **Sticky draw**: enable `draw-keep-tool-toggle` (`aria-pressed=true`) so the tool stays active after committing an entity instead of re-clicking the tool per entity.
3. **Batch by element**:
   - lane: click `element-lane` → set `direction=oneWay`, `count=1`, width to the first lane preset → click `draw-tool-lane-drawBezier` (status bar mode `Draw: Bezier`);
   - polygons: group by `element`, switch `element-<el>` + `draw-tool-<el>-drawPolygon` once per group (`Draw: Polygon`);
   - lines: group by `element`, switch `draw-tool-<el>-drawPolyline` (`Draw: Polyline`).
4. **Per-entity draw** `drawFastEntity`:
   - `projectFastEntity` uses `window.__amsE2E.map.project` to project lon/lat to screen; if any point falls outside canvas padding, or the entity's screen span is < 140 px / > 700 px, call `fitBounds(bbox + 15% padding, { padding: 70, animate: false, maxZoom: 22 })` then reproject (MapLibre `jumpTo` is synchronous; no extra frame wait by default);
   - if the status bar mode is not the expected mode (DOM not yet refreshed after commit, or toolbar element cleared after Escape cancels the draft), wait one frame; if still mismatched, re-click element and tool;
   - **real mouse** `page.mouse.click` clicks each anchor; Chrome marks clicks that are too close in distance/time as `detail>=2` and drawing input ignores them, so when adjacent points are < 5 px wait until 560 ms since the last click;
   - press `Enter` to commit; poll `status-entity-count` growth with `waitForFunction` (`polling: 'raf'`, default 2 s timeout) to confirm commit; if not increased, try `Escape` to cancel the draft and record as `rejected` (with mode/count/point reason).
5. **Stats**: returns `drawn { lanes, polygons, lines, total }`, `skipped { degenerateLanes, unsupported, rejected }`, `timings { totalMs, setupMs, drawMs, laneMs, polygonMs, lineMs, framedEntities, closePointWaits, entitiesAttempted, entitiesDrawn, msPerEntity, entitiesPerSecond }`.

Design trade-off: exact geometry is restored by snapshot, so drawing does not retry and does not chase exact point coordinates/widths; un-drawable tiny lanes (< 0.55 m) and unsupported elements are recorded as skipped without blocking the flow; per-entity framing only happens when needed to reduce MapLibre camera churn; tool switching is merged per element.

`runExactMapRetrace` makes two sanity assertions after drawing: initial entity count must be 0; post-draw status bar count must not be less than `drawn.total`. Then it proceeds to snapshot.

## 5. Snapshot Exact Restore (`MapSnapshotDialog`)

`src/components/layout/panels/MapSnapshotDialog.tsx` is Toolbox's "Apply exact map snapshot…" dialog. It uses the existing `importFile` (`@/application/mapIO`) pipeline to replace the current map entirely, restoring everything lost by coarse drawing:

- Entry: `ToolboxPanel` snapshot section button `data-testid="toolbox-map-snapshot"` → `useMapSnapshotDialogStore.getState().openDialog()`; `MapSnapshotDialog` renders inside `ToolboxPanel`.
- State: `useMapSnapshotDialogStore` (zustand) holds `open / selectedFile / error / busy`.
- Open: `<dialog role="dialog" aria-modal="true" data-testid="map-snapshot-dialog">` calls `showModal()` in an effect; form has file input (`data-testid="map-snapshot-file"`, `accept=".txt,.pb.txt,.bin"`), selected filename, error box (`role="alert" data-testid="map-snapshot-error"`), cancel/apply buttons.
- Apply `applySnapshotFile`:
  - no file → error `panels.toolbox.snapshot.errorNoFile` ("Choose a map snapshot file first.");
  - set `busy`, call `const info = await importFile(file)`;
  - success (truthy `info`) → `closeDialog()`, status bar filename becomes the imported filename;
  - empty `info` → show `useApolloMapStore.lastError` or generic error;
  - throws → show exception message or generic error, keep dialog open and clear busy.
- Semantics: snapshot replaces the entity set, IDs, road grouping, topology, overlaps, properties, header/projection, and presence/absence of `editor_meta`. The imported header carries projection, so `File → Export Apollo Map` afterward **should not** show `Choose Coordinate System`.
- Concurrency/read-only guard: `busy` disables buttons and file input; the dialog itself does not bypass `importFile`'s edit-lock/license checks.

E2E adaptation details (`exactMapRetrace.ts`):

- `openToolboxSnapshotDialog`: if the button is not visible, click `menu-view` → `[data-action-id="view:toolbox"]`; if the view was previously active but the panel is in a lazy-loaded tab, the first click may turn the view off, so toggle at most once more and wait for `toolbox-map-snapshot` visible (15–30 s timeout).
- `applyMapSnapshot`: `setInputFiles(base_map_path)` → wait for dialog echo of `path.basename(base_map_path)` (i.e. `base_map.txt`) → click apply → poll state every 100 ms:
  - `map-snapshot-error` appears and not busy → throw `map snapshot apply failed: ...`;
  - `Choose Coordinate System` appears (`dialog[open]` or `[role=dialog]`; **native dialogs have no explicit role attribute**) → call `chooseProjection` with recipe projection or click `Use this projection`;
  - dialog gone or `open=false` → done;
  - total timeout 300 s.
- After completion wait for `status-apollo-filename` equal to `base_map.txt` (60 s), return `status-entity-count`; `runExactMapRetrace` asserts `afterSnapshot >= drawable.total` (target contains at least all entities that should be drawn; tiny lanes also appear after snapshot).
- Screenshot (default saved to `.tmp/retrace-exports/screenshots/<map>.png`); `File → Export Apollo Map` is driven by `exportImportedMapText`: if a projection dialog appears, `waitForDownloadedText` throws (imported maps should not show it).

Files written: `.tmp/retrace-exports/maps/<map>.txt`, screenshot (optional), per-map report `.tmp/retrace-reports/exact-maps/<map>.json` (fields: `map/passed/error/generatedAt/target/mapInfo/targetCounts/drawable/drawn/skippedDegenerate/skippedUnsupported/skippedRejected/draw/timings {drawMs,snapshotMs,exportMs,totalMs,msPerEntity,entitiesPerSecond}/entityCount{initial,afterDraw,afterSnapshot}/snapshot{applied,skipped,targetFilename}/export{path,filename,bytes}/exportBytes/exportPath/screenshot/statusText/statusFilename`). Debug switches:

- `DRAW_MAP_SKIP_SNAPSHOT=1`: skip snapshot and export via projection dialog (`exportCreatedMapText`) for comparison/debugging, not exact export; report `snapshot.skipped=true`.
- `EXACT_MAP_DRAW_ONLY=map1,map2`: matching maps only draw, skipping snapshot/screenshot/export (see §8 sharding).

## 6. Strict Comparators

### 6.1 Maps: `compareProtoTrees`

`scripts/exact/compare.ts` performs full comparison on decoded object trees; rules (numeric tolerance, array order, bytes, missing/extra, `editor_meta`, diff kinds, `maxDiffs` truncation) are in [exact-map-cli reference](../reference/exact-map-cli.md). `verify` is driven by `scripts/exact/cli.ts` with default tolerance `abs 1e-5 / rel 1e-12`. Historical full run: 16/16 maps `exact=true`, `diffs=0`, 17,346,946 numeric comparisons, max `maxDelta=2.79e-9` (floating-point level).

> The map 0 diff is against the **0.25 m downsampled target**; relative to the undownsampled original map, geometry itself has ≤0.25 m RDP downsampling deviation, while non-geometry fields and entity counts match. If strict equality with original coordinates is required, the flow cannot downsample first.

### 6.2 Scenarios: Semantics + Raw Extras + Source JSON Deep Compare

Scenarios are covered by `tests/e2e/reproduce-scenarios-from-blank.spec.ts` (real-UI authoring) and `tests/e2e/verify-retrace-exports.spec.ts` (offline export re-check); comparators live in `tests/e2e/helpers/scenarioReplay.ts` and `scenarioJsonDiff.ts`:

- `diffScenarioJson(expected, actual, { absEpsilon=1e-6, relEpsilon=1e-12 })`: recursive JSON deep compare, ignoring object key order and formatting, strict array order; returns all mismatched paths (type, missing/extra key, array length, numeric over tolerance); numeric check is `|expected - actual| <= max(absEpsilon, relEpsilon * max(|expected|, |actual|))`. NaN equals NaN; `Infinity` equals only itself; `-0` equals `0`.
- `diffScenarioSemantics(recipe, exportedRaw, tolerance)`: parses export into `ScenarioDoc`, compares `format / meta / ego / obstacles / trafficLights` item by item (counts, order, point coordinates, dimensions, speeds, event triggers/actions, trajectory vertices, traffic-light state groups, etc., with numeric tolerance).
- `diffScenarioRawExtras(recipe, exportedRaw)`: checks whether top-level and `scenario` raw-only extra fields recorded by the recipe are restored verbatim in the export (stable JSON comparison with sorted keys).
- `jsonDiffs`: full deep compare between the source JSON template (trimmed/reordered per recipe) and the final exported JSON.

## 7. Scenario Source-Template Merging and UI Authoring

Scenario exactness does not rely on "the UI model can express every source JSON field"; instead it **uses the original source JSON as the structural template, merges real-UI authored modeled fields into it, then proves via full JSON deep comparison that the merged result matches the source exactly**.

1. **Recipe**: `tests/e2e/fixtures/draw-recipes/scenarios/<name>.json` (fallback `.tmp/draw-recipes/scenarios/` when missing) is extracted from `assets/scenario_sets/...` by `scripts/build-scenario-recipes.mjs`. `recipe.source.path` points at the original source JSON; `recipe` contains `format / map / projection / bounds / meta / ego / obstacles / trafficLights / rawExtras / counts`. Real-UI authoring (`authorScenarioFromRecipe`):
   - `installScenarioInit` + `openBlankWorkspace` → `File → New Scenario` → choose format (`new-scenario-format-<format>`) → create; when `Choose Coordinate System` appears, fill Custom PROJ with `recipe.projection`;
   - `fitScenarioBounds` (`maxZoom: 19`);
   - `authorEgo` (start/end/waypoints/parking points/speed/acceleration, real canvas clicks + Inspector refinement);
   - `authorObstacle` (placement tool + Inspector properties + trajectory vertex editor + event actions/trigger conditions);
   - `authorTrafficLight` (position, initial color, blink/keepTime, phase groups, triggers);
   - `patchScenarioViaRawEditor` (Raw JSON editor);
   - `exportScenarioDocument` (`File → Export Scenario`, handles naming dialog, records download blob).
2. **Source template construction** (`buildSourceTemplateForRecipe`):
   - `loadScenarioSourceRaw(recipe)` tries `path.resolve(cwd, recipe.source.path)` and `path.resolve(import.meta.dirname, '../../..', recipe.source.path)` (fixture directory relative to repo root), parses and caches, then `structuredClone`;
   - `parseScenario` validates format matches recipe;
   - `resolveObstacleOrder` / `resolveTrafficLightOrder` reorder source obstacles/traffic lights per recipe order (`reorderSourceRawForRecipe`), verifying recipe and source `name`/`apolloId`/`signalId` alignment; yields `expectedRaw` and `expectedDoc`.
3. **UI model normalization** (`normalizeUiDocAgainstSource`): only smooths known "model vs form" representation differences:
   - placement tool defaults obstacle heading 0 while source JSON may omit `h` → remove default 0;
   - blank OpenSCENARIO skeleton defaults `ego.startVelocity/startAcceleration = 0`, removed when source omits them;
   - classic single trackedPoint parses as `moving=false` while source `moving=true` and trajectory vertices ≤1 → restore `moving=true`;
   - when `triggerType === 'NA'` the form hides `triggerValue` while source carries a value → restore `triggerValue`.
     Apart from these known items, any authored value difference is retained and reported by `authoredModelDiffs`.
4. **Merge** (`buildScenarioRawPatch`):
   - `authoredModelDiffs = diffScenarioJson(modeledScenarioView(expectedDoc), modeledScenarioView(uiDoc))`, where `modeledScenarioView` takes only `format/ego/obstacles/trafficLights` and omits `uid`/`ref` (preserved by the template);
   - `buildMergedScenarioDoc`: uses `structuredClone(expectedRaw)` as the `raw` template, preserves `expectedDoc`'s `obstacles[].uid/ref`, `events[].uid/ref`, `trafficLights[].uid/ref`, fills other modeled fields with UI values, uses `recipe.meta` for `meta`;
   - `serializeScenario(mergedDoc)` then `applyTopLevelMetaAndRawExtras` writes recipe `meta` top-level fields and `rawExtras.top` / `rawExtras.scenario` (excluding `TOP_LEVEL_META_KEYS` to avoid overwriting modeled fields);
   - `mergeDiffs = diffScenarioJson(expectedRaw, patched)`;
   - if any `authoredModelDiffs` / `mergeDiffs` is non-empty, throw immediately (failing before pasting JSON into the editor).
5. **Write back to the Raw JSON editor**: prefer writing `JSON.stringify(patched, null, 2)` via clipboard (`grantPermissions(['clipboard-read','clipboard-write'])`, `Cmd/Ctrl+A` → `Cmd/Ctrl+V`; `fill` is too slow for large documents such as a 24-obstacle scenario), wait for `scenario-raw-apply` enabled then click, confirm no `scenario-raw-error` and button disabled again, then switch back to Form view. Reading current editor JSON first tries clipboard, falling back to CodeMirror `.cm-line` text without permission.
6. **Export and assert**: export JSON written to `.tmp/draw-recipes/exported/scenarios/<name>.json` (default); assert `authoredModelDiffs / mergeDiffs / jsonDiffs / semanticDiffs / rawExtraDiffs` are all empty. Offline recheck `verify-retrace-exports.spec.ts` reads each manifest scenario's export JSON and source JSON, computes `diffScenarioSemantics` + `diffScenarioRawExtras` + `diffScenarioJson(sourceRaw, parsed)`, fails on any non-empty result, and asserts `verified === manifest.length`. Historical full run: `verified=380/380 failures=0`.

## 8. `sunnyvale` Parallel Sharding

After downsampling, `sunnyvale` still has 20,798 lanes (about 23,835 drawable entities); single-page real mouse clicking takes too long:

- **Target layout**: `.tmp/retrace-targets/sunnyvale-s0` … `sunnyvale-s7`. Each shard's `base_map.txt` and `counts`/`roads` keep the complete `sunnyvale` target (for snapshot restoration of the full map), while `draw.json`'s `lanes/polygons/lines` contain only one partition (historically 2,977–2,983 drawable entities per shard, 2–6 degenerate lanes).
- **Drawing**: 8 operations run `runExactMapRetrace` in parallel; env `EXACT_MAP_DRAW_ONLY=sunnyvale-s1,...,sunnyvale-s7` makes shards 1–7 skip snapshot/screenshot/export and only do real-UI drawing. Shard 0 is not in draw-only, performs the full snapshot, and exports the complete map.
- **Result**: historical run drew 23,834 / 23,835 entities in total; one 26-point `pncJunction` polygon failed to register on one submission and was restored by exact snapshot; shard 0 export vs complete `sunnyvale` target `diffs=0`, `maxDelta=2.79e-9`.
- **Report**: in `map-exactness.json` shard rows' `targetFile`/`exportFile` point at the full `.tmp/retrace-targets/sunnyvale/base_map.txt` and `.tmp/retrace-exports/maps/sunnyvale.txt`, with `note` explaining "parallel shard of sunnyvale; full target export verified via sunnyvale"; the recording gallery lists the 8 shards separately as `map-sunnyvale-s0..s7`. Detailed constraints in [exact-map-cli reference](../reference/exact-map-cli.md).

## 9. Scenario/Map Recording and Media Pipeline

- `tests/e2e/record-exact.spec.ts` (enabled when `RECORD_EXACT=1`) records 960×600 WebM for each map/scenario operation: maps call `runExactMapRetrace` (`saveScreenshot:false`, asserting `report.passed`), scenarios call `authorScenarioFromRecipe` (`saveExported:true`, `saveScreenshot:false`) and assert semantic/rawExtra/json/authoredModel/merge diffs are all empty; results and steps are written to `<out>/<op>/<op>.json`.
- `scripts/record-exact-videos.mjs` handles selection, preview server, parallel workers, `--resume`, and `manifest.json` aggregation. See [retrace scripts reference](../reference/retrace-scripts.md).
- `scripts/convert-retrace-media.mjs` (`pnpm media:retrace`) converts WebM to animated WebP; long operations compress to about a 12 s 8 fps time-lapse (short ones keep duration, ≤10 fps), width 480, quality 45; supports ffmpeg `libwebp_anim` and `img2webp` fallback; sidecar writes dimensions/fps/duration/raw path and source metadata.
- `scripts/build-retrace-gallery.mjs` (`pnpm gallery:retrace`) reads raw metadata, WebP sidecars, and verification reports, generating [operation video gallery](../../guide/retrace-gallery.md) (`docs/guide/retrace-gallery.md`, script-maintained).
- Historical full run: 403 WebMs (380 scenarios + 15 non-sunnyvale maps + 8 sunnyvale shards), raw about 2.9 GB, duration about 13h35m; 403/403 WebP converted, about 35.45 MB; gallery stats maps 23/23, scenarios 380/380 all pass.

## 10. Failure Modes and Pitfalls

| Pitfall                                                        | Symptom / root cause                                                                                                                                                                                                       | Correct approach                                                                                                                                                                                                                        |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Toolbox simplify without preserveDerived                       | If `applyEntitiesAsync` runs normal mutation, lane boundaries/samples/topology/overlap/road boundary are recomputed, target entity counts/topology drift, later deep compare fails or target no longer represents original | Keep `simplifyLane` from re-deriving + pass `preserveDerived: true` in `ToolboxPanel`; do not spread `preserveDerived` to rederive/overlap                                                                                              |
| Using stale recipe after target rebuild                        | `target-build` deletes `draw.json`/`target-meta.json` after re-exporting `base_map.txt`; if `build-recipes` is not rerun, drawing coordinates/counts mismatch target                                                       | Always run `node scripts/exact-map-cli.mjs build-recipes` after generating targets                                                                                                                                                      |
| Projection dialog blocks snapshot/export                       | Headerless target snapshots open native `Choose Coordinate System` (`<dialog open>`, no explicit role); importing maps with headers should not show that dialog on export                                                  | E2E identifies via `dialog[open], [role=dialog]` and chooses recipe projection; `waitForDownloadedText` throws if a projection dialog appears on export                                                                                 |
| Treating drawn pixels as exact geometry                        | Real mouse clicks are screen-pixel quantized; lane width only uses presets; tiny lanes (<0.55 m) cannot be clicked as distinct points                                                                                      | Drawing only supplies representative geometry; exact IDs/coordinates/properties/roads/topology/overlaps all go to Map snapshot; assert `afterDraw >= drawn.total`, `afterSnapshot >= drawable.total`, do not require `drawn === target` |
| Adjacent anchors classified as double-click                    | Fast clicks on adjacent points < 5 px carry `detail>=2` and are ignored by drawing input, entity count does not grow                                                                                                       | `drawGeometryFast` waits 560 ms for < 5 px points; after commit polls `status-entity-count`, records `rejected` on failure instead of silently continuing                                                                               |
| Sticky tool / mode drift                                       | DOM mode text lags after commit, or toolbar element is cleared after Escape cancels draft, next canvas click does nothing                                                                                                  | `drawFastEntity` waits one frame and rechecks `status-editor-mode`, re-clicks element and tool if still mismatched                                                                                                                      |
| Toolbox panel hidden/lazy-loaded                               | `toolbox-map-snapshot` not visible directly; `view:toolbox` may first close an active view                                                                                                                                 | Helper opens via `menu-view` + `view:toolbox`, toggles up to twice if needed and waits for button visible                                                                                                                               |
| Snapshot error misjudged as timeout                            | Dialog stays open after `map-snapshot-error`; polling only for close drags to 300 s                                                                                                                                        | Poll checks `error && !busy` and throws immediately; wait while `busy`                                                                                                                                                                  |
| `editor_meta` appears/disappears unexpectedly                  | Comparator treats `editor_meta` as a normal top-level field; extra is `extra`, missing is `missing`, either makes `exact=false`                                                                                            | Target and export must have identical `editor_meta` presence; historical target export has `hasEditorMeta=false`                                                                                                                        |
| Replacing object-tree compare with text equality               | Text formatting/key order/float serialization differences cause false positives; geometry-only compare misses fields                                                                                                       | Use `decodeMapText` + `compareProtoTrees`; numbers only use `abs 1e-5 / rel 1e-12`; historical `maxDelta` is ~1e-9                                                                                                                      |
| Running `verify` on full target dir including sunnyvale shards | Shards 1–7 are draw-only with no own export; `verify` marks missing export failed                                                                                                                                          | Use `--map sunnyvale` to verify full export, or follow historical practice pointing shard rows at full sunnyvale target/export with `note`                                                                                              |
| Scenario source JSON path missing                              | `loadScenarioSourceRaw` throws when `recipe.source.path` cannot be found                                                                                                                                                   | Ensure `assets/scenario_sets/**` source files exist; run `build-scenario-recipes.mjs` / check fixture source path first                                                                                                                 |
| Scenario default-value normalization mistaken for real diff    | Placement tool default heading 0, blank scenario default velocity 0, classic single trackedPoint `moving`, `triggerType=NA` hiding `triggerValue`                                                                          | Only allow known propagations in `normalizeUiDocAgainstSource`; other authored value differences must fix real UI or recipe, not broaden the whitelist to hide bugs                                                                     |
| Raw JSON large document `fill` slow                            | CodeMirror `fill` on 24-obstacle scenario is very slow and may time out                                                                                                                                                    | Paste via clipboard `Cmd/Ctrl+A` + `Cmd/Ctrl+V`; `fill` only as fallback; wait for `scenario-raw-apply` to disable again to confirm apply                                                                                               |
| Wrong scenario API tolerance                                   | Scenario `diffScenarioJson` defaults `abs 1e-6 / rel 1e-12`, map comparator is `abs 1e-5 / rel 1e-12`                                                                                                                      | Reference each default; do not mix them or widen casually                                                                                                                                                                               |
| ffmpeg missing `libwebp_anim`                                  | Without encoder the script errors out during detection and conversion never starts                                                                                                                                         | Self-check `ffmpeg -hide_banner -encoders \| grep -i webp`, or install WebP tools `img2webp` / pass `--ffmpeg`; encoder is only detected when there are items to convert                                                                |
| Gallery reads stale/missing verification report                | Without `--verification`, auto-discovers `map-exactness.json` etc.; missing report may show entries as unverified                                                                                                          | Ensure the verification report is written before generating the gallery or pass `--verification`; gallery page is script-generated, do not hand-edit                                                                                    |
| Committing raw WebM to git                                     | `.tmp/` is gitignored; raw WebM/metadata stay local; docs site only references `docs/public/retrace-media/*.webp`                                                                                                          | Commit WebP/sidecars and generated page; archive raw videos externally, do not commit                                                                                                                                                   |

## 11. File Map

| File / directory                                                        | Role                                                                                                                                |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `tests/e2e/build-retrace-targets.spec.ts`                               | Real-UI generation of 0.25 m downsampled targets (import → Toolbox simplify → export).                                              |
| `tests/e2e/helpers/exactMapTargets.ts`                                  | Fixture metadata selection, chunked blob writing and top-level block stats, formatted-number parsing.                               |
| `scripts/exact-map-cli.mjs`                                             | CLI wrapper (esbuild + proto glob).                                                                                                 |
| `scripts/exact/cli.ts`                                                  | `build-recipes` / `target-summary` / `verify`.                                                                                      |
| `scripts/exact/recipes.ts`                                              | Target → tolerance=0 drawing recipe and metadata.                                                                                   |
| `scripts/exact/compare.ts`                                              | Strict protobuf object-tree comparator.                                                                                             |
| `scripts/__tests__/exact-map-compare.test.ts`                           | Comparator unit tests (tolerance, types, bytes, `editor_meta`, array order, truncation).                                            |
| `src/core/toolbox/geometryTools.ts`                                     | `simplifyLane` (point-only, preserves derived), `simplifyRoad`, `rederiveEditableGeometry`, etc.                                    |
| `src/store/mapStore.ts`                                                 | `applyEntitiesAsync` `preserveDerived` branch and cache resets.                                                                     |
| `src/components/layout/panels/ToolboxPanel.tsx`                         | Toolbox simplify/rederive/overlap operations and snapshot entry.                                                                    |
| `src/components/layout/panels/MapSnapshotDialog.tsx`                    | Exact map snapshot modal (`importFile` pipeline).                                                                                   |
| `tests/e2e/helpers/blankMapDraw.ts`                                     | Blank init, projection selection, `drawGeometryFast` (real mouse/sticky/fitBounds).                                                 |
| `tests/e2e/helpers/exactMapRetrace.ts`                                  | Per-map full retrace orchestration, target loading, snapshot/export, report writing, draw-only, `runExactMapRetrace`.               |
| `tests/e2e/exact-retrace-maps.spec.ts`                                  | Map retrace E2E (`EXACT_RETRACE_MAP` / `EXACT_RETRACE_ALL`).                                                                        |
| `tests/e2e/helpers/scenarioReplay.ts`                                   | Scenario real-UI authoring, source template build/merge/raw patch, semantic/raw compare, `authorScenarioFromRecipe`.                |
| `tests/e2e/helpers/scenarioJsonDiff.ts`                                 | Strict JSON deep compare (tolerance `abs 1e-6 / rel 1e-12`).                                                                        |
| `tests/e2e/reproduce-scenarios-from-blank.spec.ts`                      | Scenario retrace E2E and full sweep (`DRAW_ALL_SCENARIOS` / `DRAW_SCENARIO_ONLY` / `DRAW_SCENARIO_SHARD` / `DRAW_SCENARIO_RESUME`). |
| `tests/e2e/verify-retrace-exports.spec.ts`                              | Offline check of exported scenario JSON against source JSON.                                                                        |
| `tests/e2e/verify-retrace-map-exports.spec.ts`                          | Playwright offline wrapper for `exact-map-cli verify`.                                                                              |
| `tests/e2e/record-exact.spec.ts`                                        | Per-operation recording (960×600 WebM) and metadata output.                                                                         |
| `scripts/record-exact-videos.mjs`                                       | Full recording scheduling, server, workers, resume, manifest.                                                                       |
| `scripts/convert-retrace-media.mjs`                                     | WebM → animated WebP + sidecar.                                                                                                     |
| `scripts/build-retrace-gallery.mjs`                                     | Generate `docs/guide/retrace-gallery.md`.                                                                                           |
| `tests/e2e/fixtures/draw-recipes/maps/*.json`                           | 16 map fixture metadata (source files, projection, counts).                                                                         |
| `tests/e2e/fixtures/draw-recipes/scenarios/*.json` + `manifest.json`    | Scenario recipes and manifest (currently 380).                                                                                      |
| `scripts/build-draw-recipes.mjs` / `scripts/build-scenario-recipes.mjs` | Extract/generate map and scenario recipes.                                                                                          |

## 12. Related Documents

- [Exact retrace and verification](../guide/exact-retrace-and-verification.md) (operations guide)
- [Map snapshot and downsampling](../guide/map-snapshot-and-downsampling.md) (user-facing snapshot/downsampling guide)
- [MapSnapshotDialog API](../api/components/map-snapshot-dialog.md)
- [Toolbox geometry tools API](../api/core/toolbox-geometry-tools.md)
- [exact-map-cli reference](../reference/exact-map-cli.md)
- [retrace scripts reference](../reference/retrace-scripts.md)
- [Exact retrace results (2026-12-25)](../../audits/2026-12-25-exact-retrace-results.md)
- [Operation videos](../guide/operation-videos.md)
- [Operation video gallery](../../guide/retrace-gallery.md)
- [Testing](../contributing/testing.md)
- [Long-running operations design standard](./long-running-tasks.md)
