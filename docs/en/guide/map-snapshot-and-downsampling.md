---
title: Toolbox Downsampling and Exact Map Snapshot
description: 'Use Toolbox to downsample maps with a 0.25 m tolerance into canonical targets, then load an exact Apollo Map snapshot through the "Apply exact map snapshot…" dialog — including pixel quantization, projection handling, and exact retrace interaction.'
---

# Toolbox Downsampling and Exact Map Snapshot

> This page covers two Toolbox capabilities used by the "redraw an official map from a blank workspace" pipeline:
>
> 1. **Road point downsampling** (0.25 m RDP): compress the source map into a canonical target that can be hand-drawn or auto-drawn while keeping entities, IDs, topology, overlaps, and road grouping unchanged.
> 2. **Apply exact map snapshot** (`Apply exact map snapshot…`): after drawing coarse geometry with real mouse clicks, replace the entire map with an Apollo Map snapshot (exact coordinates, IDs, roads, topology, overlaps, boundaries, and properties).
>
> For the complete acceptance flow combining both, see [Exact Retrace and Verification](./exact-retrace-and-verification.md); for results see [Exact retrace results (2026-12-25)](../../audits/2026-12-25-exact-retrace-results.md). For implementation details see [Exact retrace pipeline](../architecture/exact-retrace-pipeline.md), [MapSnapshotDialog API](../api/components/map-snapshot-dialog.md), and [Toolbox geometry tools API](../api/core/toolbox-geometry-tools.md).

## 1. Opening Toolbox

Two equivalent entry points:

- Menu **View → Toolbox** (action id `view:toolbox`);
- Command palette (`⌘K` / `Ctrl+K`), search for Toolbox.

Toolbox is a panel docked below the Inspector (`data-testid="workspace-panel-toolbox"`, closed by default). It contains:

| Section                   | Contents                                                                                                                         | Main testid / label                        |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Top stats                 | `Entities` / `Curves` / `Points` (counts lane and road curves only; a lane counts as 3 curves: centerline + left/right boundary) | Panel title `Toolbox`                      |
| Road point simplification | Tolerance slider + numeric field + **Apply simplification**                                                                      | Numeric field `aria-label="Tolerance (m)"` |
| Geometric maintenance     | **Recompute derived fields**, **Recompute Overlap**                                                                              | —                                          |
| Map snapshot              | **Apply exact map snapshot…**                                                                                                    | `toolbox-map-snapshot`                     |

When editing is locked (a render task is running or the license is read-only), Toolbox shows a notice and disables all tool buttons; while a task runs, the task bar shows Toolbox progress.

## 2. Road Point Downsampling (0.25 m)

### 2.1 UI steps

1. Import the original map (`File → Import Apollo Map`). A map without a header projection prompts **Choose Coordinate System**; choose the projection matching the source map first (see §2.4).
2. Open Toolbox and confirm `Tolerance (m)` is **`0.25`** (the default).
   - Slider range `0.01`–`5`, step `0.01`; numeric field range `0.01`–`100`, step `0.05`.
   - Tolerance must be `> 0`, otherwise the button is disabled; at `<= 0` the geometry tools themselves produce no change.
3. Click **Apply simplification**. Wait for the result strip:
   - Success: `Updated N entities, points A → B`;
   - Nothing to change: `No road or lane points to simplify`;
   - Failure/lock: `Tool execution failed` / `Map changed` / `Editing temporarily unavailable`.
4. Export the target: `File → Export Apollo Map (.txt)` (an imported map carries a cached header/projection, so no projection dialog appears).

The automated target generator is `tests/e2e/build-retrace-targets.spec.ts` (real UI, same steps):

```bash
# All 16 maps
BUILD_RETRACE_TARGET_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium

# Only selected maps
BUILD_RETRACE_TARGET_MAP=demo,borregas_ave PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium
```

Outputs: `.tmp/retrace-targets/<map>/base_map.txt` and `target-report.json`. Regenerating a target deletes the old `draw.json` / `target-meta.json` (re-run `exact-map-cli.mjs build-recipes`).

### 2.2 What downsampling changes (after commit `12e8ce9`)

`simplifyRoadGeometry` / `simplifyRoadGeometryAsync` (`src/core/toolbox/geometryTools.ts`) run Ramer–Douglas–Peucker decimation on a **local metric plane**:

- Only **lane** and **road** entities are processed:
  - lane: `centralCurve`, `leftBoundary.curve`, `rightBoundary.curve`;
  - road: each section's `boundary.outerPolygon` and the `curve` of every edge in `holes`.
- Only points whose perpendicular distance to the kept chord is `<= tolerance` are dropped; endpoints are always kept.
- A decimated segment updates its `startPosition` / `length` / `heading` / `s` as needed, but **never creates or deletes segments**.
- Polygons (junction/parkingSpace/…) and line entities (signal/stopSign/…) **do not participate** in downsampling.

The key change: **downsampling only reduces point counts and no longer recomputes derived fields**.

- `simplifyLane` only replaces the three curves; it no longer recomputes left/right boundaries, samples, or topology;
- Toolbox's `runSimplify` writes to the store with `applyEntitiesAsync(result.changes, { preserveDerived: true })`;
- `preserveDerived: true` replaces the upserted entities directly, skips `applyMapMutationAsync`'s topology, overlap, and road-boundary reconciliation, and only resets the spatial index / arc-length / topology caches.

Therefore, after downsampling:

| Kept unchanged                                                      | Changed                                                         |
| ------------------------------------------------------------------- | --------------------------------------------------------------- |
| Entity count and IDs                                                | Lane centerline / left / right boundary curve point counts      |
| Road grouping (road/section/lane membership)                        | Road boundary edge curve point counts                           |
| Topology (predecessor/successor/neighbor)                           | Affected segments' `length` / `heading` / `s` / `startPosition` |
| Lane samples (`leftSamples`/`rightSamples` etc.) and width profile  | —                                                               |
| Overlap entities (count/ID/region/properties)                       | —                                                               |
| Lane width, direction, type, turn, speedLimit, and other properties | —                                                               |
| Header and bounds (Toolbox itself does not touch them)              | —                                                               |

> Measured: after downsampling all 16/16 maps satisfy `originalCounts === targetCounts` — no entity was added or removed by downsampling; the target generator writes `base_map.txt` and `target-report.json` together. See [Exact retrace results](../../audits/2026-12-25-exact-retrace-results.md).

### 2.3 Result strip and counts

In `Updated N entities, points A → B`, A/B are the global before/after values of Toolbox's top `Points` metric (lane + road curve points only); `N` is the number of replaced entities. Changing only points does not trigger derive, so entity counts do not grow and overlaps are not recomputed.

### 2.4 Header, bounds, and projection handling

Downsampling itself does not change Header/bounds; export Header behavior is determined at import time:

| Scenario                                                                                                   | Import behavior                                                                                                                                           | Export behavior                                                                                                                                                                           |
| ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Valid Header projection                                                                                    | Used as-is                                                                                                                                                | If export projection matches Header, keep the cached Header                                                                                                                               |
| `demo` declares a tmerc inconsistent with its coordinates                                                  | `resolveImportProjection` detects that the declared tmerc would place demo near the Arctic Circle and falls back to **UTM 10N** from the origin longitude | Export writes the canonical Header projection UTM 10N and bounds (no longer preserves the wrong tmerc)                                                                                    |
| No Header projection (e.g. `Straight_Road_V1.0` / `ParkingLot_V1.0` / `Curve_Road_V1.0` / `Junction_V1.0`) | Prompts **Choose Coordinate System**; suggested default: small coordinates → **Local ENU** (`+proj=tmerc +lat_0=0 +lon_0=0 ...`), UTM-scale → UTM 50N     | If the user keeps the Local ENU default and does not change projection, export stays **without `Header.projection`/bounds**; changing to another CRS writes the new projection and bounds |

- Exporting a headerless map from a blank workspace also prompts **Choose Coordinate System**; blank-workspace export and "import then export" have different Header behavior.
- **Projection normalization for headerless maps**: during import, `requestProjection` uses `suggestProjectionForHeaderlessMap` to provide the suggested default; the projection confirmed/edited by the user in `Choose Coordinate System` becomes this import's **canonical projection** — internal coordinate conversion, status bar / cached Header, and later export decisions all use it.
- When generating targets for headerless maps, `tests/e2e/build-retrace-targets.spec.ts` waits for the projection dialog and chooses the fixture's `projection` (Local ENU for the four maps above). Choosing the wrong projection shifts every coordinate and guarantees later exact comparison failure.
- The `demo` fix happens at import time, so the target `base_map.txt` Header is UTM 10N; differing from the original `demo/base_map.txt` tmerc Header is expected.

## 3. Applying an Exact Map Snapshot (Apply exact map snapshot…)

### 3.1 Why a snapshot is needed

Real mouse drawing is limited by **screen pixel quantization**:

- Each anchor is placed through `map.project` / inverse projection to lon/lat, with error depending on viewport scale;
- Tiny lanes (< 0.55 m, or so short that adjacent anchors land in the same pixel) cannot be clicked as distinct points with a real mouse and must be skipped;
- Drawing tools generate new IDs such as `lane_1`, `road_1`; widths can only be chosen from the 2.5–3.75 m presets; turn/speedLimit/subsignals/extra stop lines use defaults or inferred values;
- Road grouping requires manual dragging, and virtual layer-tree dragging is unstable on long lists;
- Overlaps, road boundaries, samples, and topology references are re-derived by derive and cannot match official data field by field.

So the exact pipeline uses two stages:

1. **Real-mouse coarse drawing**: draw target geometry and entity types in a blank workspace (`drawGeometryFast`: sticky draw, per-entity framing, real clicks + `Enter`, skipping degenerate lanes and rejected entities);
2. **Exact snapshot**: load the canonical target through Toolbox's **Apply exact map snapshot…**; the **entire map** is replaced by the exact target.

After the snapshot replacement, pixel error, generated IDs, missing tiny lanes, wrong grouping, and default properties from the drawing stage are all overwritten by target data, so subsequent export depends only on the snapshot itself.

### 3.2 Dialog operation and testids

1. Open Toolbox and click **Apply exact map snapshot…** in the **Map snapshot** section (`data-testid="toolbox-map-snapshot"`).
2. In the modal `map-snapshot-dialog`, choose the snapshot file via `map-snapshot-file`:
   - Accepts `.txt` / `.pb.txt` / `.bin` (`accept=".txt,.pb.txt,.bin"`);
   - The selected filename is echoed after choosing.
3. Click **Apply snapshot** (`map-snapshot-apply`).
   - If the snapshot has no Header projection, **Choose Coordinate System** appears (native `<dialog>`, no explicit `role="dialog"`, text `Choose Coordinate System`); choose the projection matching the target and click **Use this projection**.
4. On success the dialog closes, the status bar filename becomes the snapshot filename, and the entity count becomes the target's total entity count.
5. Cancel: click **Cancel** (`map-snapshot-cancel`), the backdrop, or press `Esc`; while `busy`, all controls are disabled.

### 3.3 Behavior and error handling

`MapSnapshotDialog` calls the existing `importFile(file)` (`src/application/mapIO.ts`), the **exact same import pipeline** as `File → Import Apollo Map`:

- Decode → parse/validate projection → rebuild entities → replace the current map (clears undo/redo history; an import is treated as a new document snapshot);
- There is no special "merge" semantics: a snapshot **replaces** the current workspace map instead of merging snapshot fields into already-drawn entities.

Error cases (dialog stays open and shows `map-snapshot-error` with `role="alert"`):

| Situation                   | Error text                                                                    |
| --------------------------- | ----------------------------------------------------------------------------- |
| Click Apply without a file  | `Choose a map snapshot file first.`                                           |
| `importFile` returns `null` | `apolloMapStore.lastError`, otherwise `Failed to import the map snapshot.`    |
| `importFile` throws         | `error.message`, otherwise falls back to `Failed to import the map snapshot.` |

On success `importFile` returns import info; the dialog clears the selection and closes. While `busy`, Apply/Cancel/file input are all disabled to prevent duplicate imports.

### 3.4 Export after snapshot

- The snapshot writes/caches Header and projection through the import pipeline, so `File → Export Apollo Map (.txt)` uses the cached Header and **does not show Choose Coordinate System again** (unless the import itself was headerless and export switches to a non-default projection).
- Exporting an unedited imported snapshot **does not write `editor_meta`** (`writeEntitySourcesToEditorMeta` only writes when entities carry editor geometry sources); the target is also an unedited downsampled export with no `editor_meta`. Exact verification compares `editor_meta` presence.
- A headerless snapshot imported with the default Local ENU keeps no `Header.projection`/bounds on export, matching the target.

### 3.5 Acceptance and limits

Recommended flow (automation in [Exact Retrace and Verification](./exact-retrace-and-verification.md)):

```text
Original map
  → Import
  → Toolbox downsample (0.25 m)
  → Export canonical target .tmp/retrace-targets/<map>/base_map.txt
  → Generate draw.json recipe (exact-map-cli build-recipes)

Blank workspace
  → Draw target geometry with a real mouse (tiny lanes / rejected shapes may be skipped)
  → Toolbox Apply exact map snapshot… (base_map.txt)
  → File → Export Apollo Map (.txt)
  → exact-map-cli verify (deep compare against canonical target)
```

Limits and caveats:

- **A snapshot is not an in-editor patch**: it clears undo history and replaces the current map; do not use snapshots when hand-drawn entities must be preserved.
- **Exactness is relative to the downsampled target**: compared with the original undownsampled map, geometry still has RDP 0.25 m-level deviation; non-geometry fields match. If strict equality with original coordinates is required, do not downsample first.
- **Headerless snapshots must pick the right projection**: a wrong projection directly changes every coordinate; automation answers with the recipe projection when the projection dialog appears.
- **Tiny lanes / rejected entities are restored by the snapshot**: in `sunnyvale`, one 26-point `pncJunction` submission did not register (23,834/23,835 drawn successfully) and was restored by the snapshot; degenerate lanes `< 0.55 m` in the 16 targets (`xh_2025_gs_contest` 1, `Xh_2026_contest` 8, `sunnyvale` 29) are likewise restored by the snapshot.
- **No keyboard shortcuts for panel entries**: Toolbox, the snapshot dialog, and road dragging register no shortcuts; see [Shortcuts](./shortcuts.md) for Drawing shortcuts.

## 4. Related documents

- [Exact Retrace and Verification (operations manual)](./exact-retrace-and-verification.md)
- [Exact retrace results (2026-12-25)](../../audits/2026-12-25-exact-retrace-results.md)
- [Blank retrace / full results (2026-12-25)](../../audits/2026-12-25-blank-retrace-results.md)
- [Draw official maps from blank (0.25 m downsampling)](../../guide/draw-map-from-blank.md)
- [Reproduce scenarios from blank](../../guide/reproduce-scenarios-from-blank.md)
- [Operation videos](./operation-videos.md) · [Operation video gallery](../../guide/retrace-gallery.md)
- [Exact retrace pipeline (architecture)](../architecture/exact-retrace-pipeline.md)
- [exact-map-cli reference](../reference/exact-map-cli.md)
- [MapSnapshotDialog (API)](../api/components/map-snapshot-dialog.md)
- [Toolbox geometry tools (API)](../api/core/toolbox-geometry-tools.md)
