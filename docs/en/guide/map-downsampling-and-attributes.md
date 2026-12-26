---
title: Toolbox Downsampling and Bulk Entity Attributes
description: 'Use the Toolbox to downsample lane and road geometry at a 0.25 m tolerance, apply non-geometry attributes in bulk from TSV sheets, and edit header, projection, bounds, and editor-metadata export settings through the metadata form.'
---

# Toolbox Downsampling and Bulk Entity Attributes

> This page covers the Toolbox and metadata-form capabilities used when authoring maps from a blank workspace:
>
> 1. **Road point simplification** (0.25 m RDP): reduce lane and road curve points while keeping entities, IDs, topology, overlaps, samples, and road grouping unchanged.
> 2. **Bulk entity attributes** (`Entity attributes…`): set non-geometry fields for all entities of one type from a TSV sheet, including IDs, references, road sections, overlap participants, and region polygons.
> 3. **Header, projection, bounds, and editor metadata** (`MapMetadataForm`): control the header fields and `editor_meta` block written by export.
>
> For the complete map and scenario authoring flow see [Exact Retrace and Verification](./exact-retrace-and-verification.md). For implementation details see [Exact Retrace Pipeline](../architecture/exact-retrace-pipeline.md), [MapAttributesDialog API](../api/components/map-attributes-dialog.md), and [Toolbox geometry tools API](../api/core/toolbox-geometry-tools.md).

## 1. Opening the Toolbox

Two equivalent entry points:

- Menu **View → Toolbox** (action id `view:toolbox`);
- Command palette (`⌘K` / `Ctrl+K`), search for `Toolbox`.

The Toolbox is a panel docked below the Inspector (`data-testid="workspace-panel-toolbox"`, closed by default). It contains:

| Section                   | Contents                                                                                                                         | Main testid / label                        |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Top stats                 | `Entities` / `Curves` / `Points` (counts lane and road curves only; a lane counts as 3 curves: centerline + left/right boundary) | Panel title `Toolbox`                      |
| Road point simplification | Tolerance slider + numeric field + **Apply simplification**                                                                      | Numeric field `aria-label="Tolerance (m)"` |
| Geometric maintenance     | **Recompute derived fields**, **Recompute Overlap**                                                                              | —                                          |
| Entity attributes         | **Entity attributes…**                                                                                                           | `toolbox-map-attributes`                   |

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

Outputs: `.tmp/retrace-targets/<map>/base_map.txt` and `target-report.json`. Regenerating a target deletes the old `draw.json`, `attributes.json`, and `target-meta.json`; re-run `exact-map-cli.mjs build-recipes` afterwards.

### 2.2 What downsampling changes

`simplifyRoadGeometry` / `simplifyRoadGeometryAsync` (`src/core/toolbox/geometryTools.ts`) run Ramer–Douglas–Peucker decimation on a **local metric plane**:

- Only **lane** and **road** entities are processed:
  - lane: `centralCurve`, `leftBoundary.curve`, `rightBoundary.curve`;
  - road: each section's `boundary.outerPolygon` and the `curve` of every edge in `holes`.
- Only points whose perpendicular distance to the kept chord is `<= tolerance` are dropped; endpoints are always kept.
- A decimated segment updates its `startPosition` / `length` / `heading` / `s` as needed, but **never creates or deletes segments**.
- Polygons (junction/parkingSpace/…) and line entities (signal/stopSign/…) **do not participate** in downsampling.

Downsampling only reduces point counts and preserves authored derived fields:

- `simplifyLane` only replaces the three curves; it does not recompute left/right boundaries, samples, or topology;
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

Entity counts are therefore identical before and after downsampling; only curve point counts decrease.

### 2.3 Result strip and counts

In `Updated N entities, points A → B`, A/B are the global before/after values of Toolbox's top `Points` metric (lane + road curve points only); `N` is the number of replaced entities. Changing only points does not trigger derive, so entity counts do not grow and overlaps are not recomputed.

### 2.4 Header, bounds, and projection handling

Downsampling itself does not change Header or bounds. Import and export behavior is:

| Scenario                                                                                                   | Import behavior                                                                                                                                           | Export behavior                                                                                                                                                                           |
| ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Valid Header projection                                                                                    | Used as-is                                                                                                                                                | If export projection matches Header, keep the cached Header                                                                                                                               |
| `demo` declares a tmerc inconsistent with its coordinates                                                  | `resolveImportProjection` detects that the declared tmerc would place demo near the Arctic Circle and falls back to **UTM 10N** from the origin longitude | Export writes the canonical Header projection UTM 10N and bounds (it does not preserve the inconsistent tmerc)                                                                            |
| No Header projection (e.g. `Straight_Road_V1.0` / `ParkingLot_V1.0` / `Curve_Road_V1.0` / `Junction_V1.0`) | Prompts **Choose Coordinate System**; suggested default: small coordinates → **Local ENU** (`+proj=tmerc +lat_0=0 +lon_0=0 ...`), UTM-scale → UTM 50N     | If the user keeps the Local ENU default and does not change projection, export stays **without `Header.projection`/bounds**; changing to another CRS writes the new projection and bounds |

- Exporting a blank map uses the metadata form: header fields, projection, and bounds are written exactly as set there (see §4). If no projection is set, export prompts **Choose Coordinate System** to convert coordinates but does not add a projection to the header.
- **Projection normalization for headerless maps**: during import, `requestProjection` uses `suggestProjectionForHeaderlessMap` to provide the suggested default; the projection confirmed/edited by the user in `Choose Coordinate System` becomes this import's **canonical projection** — internal coordinate conversion, status bar / cached Header, and later export decisions all use it.
- When generating targets for headerless maps, `tests/e2e/build-retrace-targets.spec.ts` waits for the projection dialog and chooses the fixture's `projection` (Local ENU for the four maps above). Choosing the wrong projection shifts every coordinate and guarantees later verification failures.
- The `demo` fix happens at import time, so the target `base_map.txt` Header is UTM 10N; differing from the original `demo/base_map.txt` tmerc Header is expected.

## 3. Bulk Entity Attributes

### 3.1 Why bulk attributes exist

Interactive Inspector edits are suited to individual fields. Some workflows need to set the same class of non-geometry fields across every entity of a type — for example, reproducing a target map's IDs, topology references, boundary metadata, road sections, and overlap regions after drawing its geometry. Toolbox's **Entity attributes…** dialog applies a TSV sheet to one entity type atomically.

### 3.2 Dialog operation and testids

1. Open Toolbox and click **Entity attributes…** (`data-testid="toolbox-map-attributes"`).
2. In the modal `map-attributes-dialog`:
   - Choose the entity type in the `map-attributes-type` select:
     `lane`, `road`, `overlap`, `signal`, `stopSign`, `yieldSign`, `speedBump`, `barrierGate`, `junction`, `parkingSpace`, `crosswalk`, `clearArea`, `pncJunction`, `area`, `parkingLot`, `rsu`, `polygon`, `polyline`, `bezier`, `arc`, `rect`, `catmullRom`, `speedControl`;
   - The textarea `map-attributes-input` shows that type's exact allowed header columns as its placeholder and hint (`headerHintForType`);
   - Paste a TSV sheet: first non-empty line is the header, following non-empty lines are data rows.
3. Click **Apply attributes** (`map-attributes-apply`).
   - Success: the status block (`map-attributes-status`, `role="status"`) shows `Entity attributes applied. (N)`, where `N` is the number of applied rows.
   - Failure: the error block (`map-attributes-error`, `role="alert"`) shows `Failed to apply entity attributes.` followed by a line-numbered parser or apply error. The map is left untouched.
4. Cancel: click **Cancel** (`map-attributes-cancel`), click the backdrop, or press `Esc`.

The dialog validates and applies the whole sheet as one transaction: a malformed row or a rejected rename never partially mutates the map. Applying a sheet is a single undo step.

### 3.3 TSV format

General rules:

- Fields are tab-separated; leading/trailing whitespace in cells is trimmed; blank lines are skipped; CRLF line endings are accepted.
- Every data row must have exactly as many columns as the header.
- Duplicate `id` values within one sheet are rejected.
- Header validation is per entity type: columns outside the selected type's applicable set are rejected (`column "X" is not applicable to <type>`); unknown and duplicate columns are rejected rather than ignored.
- Errors are reported as `Line N: ...` and include the offending header/column/row details.
- Enum cells must use the exact enum names listed below.

#### `lane`

Header: the 14 core columns in this order, optionally followed by any prefix of the 4 boundary-metadata columns:

```text
id	type	turn	direction	speedLimit	junctionId	predecessorIds	successorIds	leftNeighborForwardIds	rightNeighborForwardIds	leftNeighborReverseIds	rightNeighborReverseIds	selfReverseLaneIds	overlapIds	leftBoundaryTypes	rightBoundaryTypes	leftVirtual	rightVirtual
```

- `type`: `NONE`, `CITY_DRIVING`, `BIKING`, `SIDEWALK`, `PARKING`, `SHOULDER`, `SHARED`.
- `turn`: `NO_TURN`, `LEFT_TURN`, `RIGHT_TURN`, `U_TURN`.
- `direction`: `FORWARD`, `BACKWARD`, `BIDIRECTION`.
- `speedLimit`: optional finite number `>= 0`; an empty cell clears the speed limit.
- `junctionId`: empty cell means `null`.
- `*Ids` lists: comma-separated IDs.
- `leftBoundaryTypes` / `rightBoundaryTypes`: `|`-separated entries of `s:type1+type2` or `type1+type2` (the `s` offset is optional). Boundary line types: `UNKNOWN`, `DOTTED_YELLOW`, `DOTTED_WHITE`, `SOLID_YELLOW`, `SOLID_WHITE`, `DOUBLE_YELLOW`, `CURB`. An empty cell yields `[]`.
- `leftVirtual` / `rightVirtual`: `true`, `false`, or empty (empty clears the optional flag).
- Optional trailing columns are preserved when omitted: if `leftBoundaryTypes` is absent from the header, the lane's existing left boundary metadata is untouched; the same applies to each optional column.

Apply semantics: rows apply **positionally** to the existing lanes in store insertion order (the first row updates the first existing lane, and so on). A sheet with more lane rows than existing lanes is rejected. Geometry is preserved. If a row's `id` differs from the existing lane id, the id is renamed and references are cascaded (see §3.4 for the atomic batch rename).

#### `road`

Header:

```text
id	type	junctionId	sections	boundaryEdgeTypes
```

- `type` is optional: `UNKNOWN_ROAD`, `HIGHWAY`, `CITY_ROAD`, `PARK`.
- `junctionId`: empty cell means `null`.
- `sections`: `sectionId:lane1,lane2;sectionId2:lane3` (`;` separates sections, `,` separates lane IDs; sections must be non-empty).
- `boundaryEdgeTypes` (optional column): `sectionId:outer:type,type|hole0:type,type;sectionId2:...`. Edge types: `UNKNOWN`, `NORMAL`, `LEFT_BOUNDARY`, `RIGHT_BOUNDARY`. An empty type list leaves that polygon's derived edge types unchanged. The section must exist; the number of types must equal the number of edges on that polygon.

Apply semantics: road rows **create or replace** roads by `id`. Existing sections with matching ids keep their boundary geometry; road boundaries are derived for touched roads, then `boundaryEdgeTypes` overrides are applied. Sections without lanes keep no boundary.

#### `overlap`

Header:

```text
id	objects	regionIds	regionPolygons
```

- `objects`: `|`-separated tokens:
  - `lane:id:startS:endS:isMerge:regionId` (fields after the id are optional; empty fields omit that property);
  - `crosswalk:id[:regionId]`;
  - `signal:id`, `stopSign:id`, `junction:id`, `yieldSign:id`, `clearArea:id`, `speedBump:id`, `parkingSpace:id`, `pncJunction:id`, `rsu:id`, `area:id`, `barrierGate:id`;
  - unrecognized object types are stored as `unknown` with the supplied id.
- `regionIds`: comma-separated region IDs (duplicates rejected).
- `regionPolygons` (optional column): `;` separates regions aligned with `regionIds`; `^` separates polygons within a region; `+` separates points; each point is `x:y` or `x:y:z`. The number of region entries must equal the number of `regionIds`. An empty cell preserves existing polygons for each region.

Apply semantics: overlap rows describe the **complete** overlap set. Listed overlaps are created or replaced; every existing overlap not listed is deleted and its ID is stripped from participants' `overlapIds`. Existing region polygons are preserved when `regionPolygons` is omitted or empty.

#### `signal`

Header:

```text
id	type	signInfo	subsignals	overlapIds
```

- `type`: `UNKNOWN_SIGNAL`, `MIX_2_HORIZONTAL`, `MIX_2_VERTICAL`, `MIX_3_HORIZONTAL`, `MIX_3_VERTICAL`, `SINGLE`.
- `signInfo`: comma-separated `NO_RIGHT_TURN_ON_RED` (the only supported flag; an empty cell yields `[]`).
- `subsignals`: comma-separated entries `id:type[:x:y[:z]]` (`id:type` keeps the existing location; explicit coordinates override it). Subsignal types: `UNKNOWN_SUBSIGNAL`, `CIRCLE`, `ARROW_LEFT`, `ARROW_FORWARD`, `ARROW_RIGHT`, `ARROW_LEFT_AND_FORWARD`, `ARROW_RIGHT_AND_FORWARD`, `ARROW_U_TURN`.
- `overlapIds` (optional column): comma-separated IDs; omitting the column preserves existing `overlapIds`, an empty cell yields `[]`.

Apply semantics: signal rows apply **positionally** to existing signals; signal geometry (boundary and stop lines) is preserved; renaming an id cascades references. When a subsignal entry has no explicit location, the existing location is matched by subsignal id first, then by the same positional slot.

#### Other entity types

For every other entity type, the header must include `id`; only columns applicable to that type are accepted (no duplicates, no unknown columns). The exact column applicability is defined by `OTHER_TYPE_SPECS` in `src/core/elements/attributes/spec.ts`:

| Entity type                                                                     | Allowed columns / effect                                                                                                                                        |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stopSign`                                                                      | `id`, `type` (optional: `UNKNOWN_STOP_SIGN`, `ONE_WAY`, `TWO_WAY`, `THREE_WAY`, `FOUR_WAY`, `ALL_WAY`; empty clears), `overlapIds`                              |
| `junction`                                                                      | `id`, `type` (optional: `UNKNOWN`, `IN_ROAD`, `CROSS_ROAD`, `FORK_ROAD`, `MAIN_SIDE`, `DEAD_END`; empty clears), `overlapIds`                                   |
| `barrierGate`                                                                   | `id`, `type` (`ROD`, `FENCE`, `ADVERTISING`, `TELESCOPIC`, `OTHER`; non-empty when the column is present), `overlapIds`                                         |
| `parkingSpace`                                                                  | `id`, `heading` (required number when the column is present), `overlapIds`                                                                                      |
| `area`                                                                          | `id`, `type` (`Driveable`, `UnDriveable`, `Custom1`, `Custom2`, `Custom3`; non-empty when the column is present), `name`, `overlapIds`                          |
| `rsu`                                                                           | `id`, `junctionId`, `overlapIds`                                                                                                                                |
| `yieldSign`, `speedBump`, `crosswalk`, `clearArea`, `pncJunction`, `parkingLot` | `id`, `overlapIds` only                                                                                                                                         |
| `polygon`, `polyline`, `bezier`, `arc`, `rect`, `catmullRom`, `speedControl`    | **Rename-only**: header is exactly `id`; no scalar attribute columns. `speedControl` `name` / `speedLimit` are edited by its geometry form, not this bulk sheet |

A column that belongs to another entity type (for example `type` on `yieldSign`) is rejected with `column "<col>" is not applicable to <type>`; an invented column is rejected as unknown. Geometry-only types cannot be created from attributes; only `rsu` can be created without geometry.

Apply semantics: rows of one other entity type apply **positionally** to the existing entities of that type in store insertion order; rows must all have the same entity type. If there are more rows than existing entities, the sheet is rejected unless the type is `rsu`, which can be created from attributes without geometry (its geometry is null and `junctionId`/`overlapIds` come from the row). For rename-only types, only the positional id rename is performed.

### 3.4 Two-phase renaming

Changing `id` in a bulk attribute sheet invokes entity renaming and cascades the new ID through topology, road sections, overlaps, PNC passages, junction bindings, and other references across the map. All row-id renames in one sheet are applied as one atomic batch (`renameEntityIds`): every mapping is validated against the final id set, so swaps (`a↔b`) and chains (`a→b, b→c`) succeed in a single pass. Derived overlap/region ids are planned once from the combined mapping. Derived `overlap` entities themselves cannot be renamed through this path (overlap rows match overlaps by id).

Directly renaming drawn default IDs (`lane_1`, `junction_1`, …) to target IDs can collide with target references that already exist in the map and cause the cascade to rewrite references that have not been applied yet. The exact retrace pipeline therefore applies positionally matched types in two phases:

1. **Temporary rename**: first rename existing entities positionally to temporary IDs that cannot collide with target IDs (for example `__ams_tmp_lane_1`), clearing adjacency/predecessor/successor/`junctionId`/`overlapIds` columns so the cascade does not rewrite other entities' references.
2. **Apply target rows**: then apply the final rows with target IDs and all reference fields, completing one cascading rename and attribute write.

Avoid using this pattern to edit an existing ID that other entities already reference unless the temporary ID is guaranteed collision-free.

### 3.5 Validation and errors

Both the parser and the store apply are atomic: any failure leaves the map unchanged. Typical errors:

- Header mismatch: `Line 1: invalid header for lane; expected ...`;
- Inapplicable column: `Line 1: column "heading" is not applicable to stopSign (allowed columns: id, type, overlapIds).`;
- Unknown column: `Line 1: unknown column "bogus" for crosswalk (allowed: id, overlapIds).`;
- Invalid enum: `Line N: invalid turn "X" (expected one of: ...)` (for example signal `invalid signInfo "None"`);
- Column count mismatch: `Line 2: expected 4 columns, got 2.`;
- Invalid number: `Line N: invalid speedLimit "abc" (expected a finite number)`;
- ID conflict: `Line N: id "x" already exists as junction.`;
- Bulk apply order error (for example rejected rename, more rows than existing entities, road section without boundary).

Errors render in the `role="alert"` `map-attributes-error` block; success renders in `map-attributes-status`. In read-only mode, `mapStore.applyBulkAttributes` returns `editing is disabled in read-only mode`; Toolbox also disables the entry button while editing is locked. The dialog does not register keyboard shortcuts; open it from the Toolbox panel.

### 3.6 Undo

`applyBulkAttributes` participates in zundo history like regular edits, so the whole batch application (including all renames and cascaded reference changes) occupies a single undo step (`Ctrl/Cmd+Z` undoes the entire batch, not row by row). After applying, the spatial index, lane topology cache, and lane arc-length cache are cleared so ID-keyed derived results cannot poison later derivation.

### 3.7 Using bulk attributes in the exact map flow

The exact map workflow draws geometry through real UI interactions, then uses bulk attributes for non-geometry data:

1. `exact-map-cli build-recipes` writes `attributes.json` next to `draw.json`. Its `lanes`, `roads`, `overlaps`, `signals`, and `other` arrays follow the same entity ordering as the drawing recipe/bridge, and `header` carries the target header text fields, projection, and bounds.
2. The E2E helper converts those arrays to TSV sheets and applies them through the dialog in two phases:
   - **Temporary rename**: positionally applied types (lanes, signals, other non-`rsu` types) are first renamed to collision-free temporary IDs (`__ams_tmp_<type>_<n>`) with references cleared, so drawn IDs cannot collide with target IDs and trigger unintended cascades.
   - **Final rows**: lane, signal, other, road, and overlap sheets are applied in order; each batch is verified by the `(N)` applied count in the status block.
3. If the target has no overlap rows, any overlaps auto-derived during drawing are deleted through the Layers panel before attributes are applied; if the target has overlap rows, the overlap sheet replaces the complete overlap set.
4. Geometry-required entity types with no drawn entities are skipped and reported in the run report (`skippedOther`); `rsu` rows can create entities without geometry.

### 3.8 TSV examples

Each example includes a header and one data row; real cells are tab-separated:

```text
# lane (core columns; optional boundary columns appended to the full header)
id	type	turn	direction	speedLimit	junctionId	predecessorIds	successorIds	leftNeighborForwardIds	rightNeighborForwardIds	leftNeighborReverseIds	rightNeighborReverseIds	selfReverseLaneIds	overlapIds
lane_1	CITY_DRIVING	LEFT_TURN	FORWARD	4.5	junction_1	lane_0	lane_2						overlap_1,overlap_2


# road
id	type	junctionId	sections	boundaryEdgeTypes
road_1	CITY_ROAD	junction_1	sec_1:lane_1,lane_2;sec_2:lane_3	sec_1:outer:LEFT_BOUNDARY,NORMAL,RIGHT_BOUNDARY,NORMAL|hole0:NORMAL,NORMAL,NORMAL,NORMAL

# overlap
id	objects	regionIds	regionPolygons
overlap_1	lane:lane_1:0:25:false:region_0|crosswalk:crosswalk_1:region_0	region_0	0:0+10:0+10:10+0:10

# signal
id	type	signInfo	subsignals	overlapIds
signal_1	MIX_3_HORIZONTAL	NO_RIGHT_TURN_ON_RED	sub_1:CIRCLE:559654.5:4157374.6:0,sub_2:ARROW_FORWARD:559655:4157375	signal_overlap_1

# other (parkingSpace / stopSign / rename-only)
id	heading	overlapIds
parking_1	-1.57	overlap_10
id	type	overlapIds
stop_1	FOUR_WAY	stop_overlap_1
id
catmullRom_1
```

Optional lane boundary columns example: `leftBoundaryTypes` cell `1:SOLID_WHITE|2:DOTTED_YELLOW`, `leftVirtual` cell `true`; append the four optional columns in order to the end of the full lane header.

## 4. Inspector and Map Metadata Forms

### 4.1 Inspector form coverage

The Inspector (`workspace-panel-inspector`) complements bulk attribute sheets with per-entity non-TSV editing:

| Entity                                               | Inspector controls                                                                                                                                                                                                                                                                                                        |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lane`                                               | Attributes (type / turn / direction / speedLimit, etc.), ID, overlap IDs, centerline point editor, left/right boundary curve point editors, per-sample add/edit/remove for `leftSamples` / `rightSamples` / `leftRoadSamples` / `rightRoadSamples` (`s` / `width`), left/right/reverse neighbors, and self-reverse fields |
| `road`                                               | Sections list (add/remove sections, edit section IDs, add/remove lane IDs), `junctionId`, road boundary outer edges and holes (add/remove), per-edge `type` select, and per-edge add/remove                                                                                                                               |
| `overlap`                                            | Object list (type, object ID, `startS` / `endS` / `isMerge` / `regionOverlapId` add/edit/remove), region list (region ID, polygon add/remove and point editor, pin/unpin to freeze region polygons)                                                                                                                       |
| `signal`                                             | Type, signInfo, subsignals (subsignal ID, type, location X/Y/Z), `overlapIds`, stop-line/boundary curve editors, and `Regenerate from stop line`                                                                                                                                                                          |
| `stopSign`                                           | ID, type, overlapIds, stopLines curve editor, and geometry points editor                                                                                                                                                                                                                                                  |
| `yieldSign`                                          | ID, overlapIds, stopLines curve editor; type is not exposed in the form                                                                                                                                                                                                                                                   |
| `barrierGate`                                        | ID, type, overlapIds, stopLines curve editor, and geometry points editor                                                                                                                                                                                                                                                  |
| `junction` / `parkingSpace` / `area` / `pncJunction` | Attribute fields, ID, overlapIds, and polygon/vertex editors; `parkingSpace` includes heading; `area` includes type and name; `pncJunction` includes passage groups                                                                                                                                                       |
| `crosswalk` / `clearArea` / `speedBump`              | ID, overlapIds, and geometry editor (point editor for polygons; position curve list for `speedBump`)                                                                                                                                                                                                                      |
| `rsu` / `speedControl`                               | `rsu`: editable `junctionId` + overlapIds; `speedControl`: editable `name` / `speedLimit` + overlapIds + geometry points editor                                                                                                                                                                                           |

All geometry point editors support numeric X/Y (plus segment/boundary where applicable) editing and adding/removing vertices; `EntityIdField` renames an entity and cascades references.

### 4.2 Map Metadata form

`MapMetadataForm` is embedded at the bottom of the sidebar Explorer panel (`MapOutline`). It exposes:

| Control                          | Testid / selector              | Availability / effect                                                                                                                                                      |
| -------------------------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header text fields               | `metadata-header-<field>`      | Always editable: `version`, `date`, `district`, `generation`, `rev_major`, `rev_minor`, `vendor`; empty input deletes the field                                            |
| Projection field                 | `metadata-header-projection`   | Editable only for blank (`no info`) and `source === 'created'` maps; hidden for imported / OpenDRIVE maps, where the projection summary + **Edit** button are used instead |
| Bounds fields                    | `metadata-bounds-<field>`      | Editable numeric `left`, `top`, `right`, `bottom` for blank / `created` maps; read-only summary for imported / OpenDRIVE maps; empty input deletes the field               |
| Include editor metadata checkbox | `metadata-include-editor-meta` | Default checked; when unchecked, export omits `editor_meta`                                                                                                                |
| Edit projection button           | `metadata-edit-projection`     | Shown for maps with import context; opens the projection picker (`switchMapProjection`) to switch the map CRS and keep header projection/bounds in sync                    |

Behavior by map source (`apolloMapStore.info.source`):

- **Blank map (no `info` yet) and `created` map**: the metadata form owns the header geometry fields. The header text fields, projection, and bounds populate the exported `header` exactly as entered; absent fields stay absent. When `projection.proj` is set, export uses that declared projection both to convert coordinates and as the exported `Header.projection`, so they cannot diverge; for `created` maps, `updateHeaderField('projection', raw)` also syncs `info.projString`. When no projection is set, export prompts **Choose Coordinate System** only for coordinate conversion and does not invent a header projection.
- **Imported and OpenDRIVE maps** (`source === 'imported'` / `'opendrive'`): the import/projection pipeline owns projection and bounds. The projection field is hidden and bounds are shown read-only; use **Edit** (`switchMapProjection`) to change CRS. Header text fields and `includeEditorMeta` remain editable and are applied on export. For `imported` maps the export header patch excludes projection/bounds; for `opendrive` maps (blank-base export) the stored projection/bounds remain in the header patch, while the metadata form keeps them read-only. At the store layer, `updateHeaderField` also ignores writes to `projection` and bounds for these sources.
- **Edit projection (`metadata-edit-projection`)**: shown in the Source Info section for imported/OpenDRIVE maps alongside the current coordinate projection. Clicking it opens the projection picker and calls `switchMapProjection()`, which atomically updates the map header's `projection` and bounds (projecting WGS84 bounds into the new CRS), scenario world coordinates, and the OpenDRIVE resolver; export then projects the cached base map and entities into the new CRS. Text-only or default-equivalent changes (`+no_defs`, parameter order, `+ellps=WGS84` vs `+datum=WGS84`, etc.) rewrite only the PROJ string without moving geometry or bounds. Choosing the wrong CRS at import cannot restore the original ENU coordinates by switching; reimport the source file with the correct CRS instead.
- **Editor metadata**: `Include editor metadata` (`metadata-include-editor-meta`) lives inside Edit Header Info and is available for blank/created and imported/OpenDRIVE maps. With it checked, export writes per-entity editor sources/overrides into `editor_meta`; unchecking removes `editor_meta` from the export. Target exports produced from unedited imports have no `editor_meta`, so exact retrace runs uncheck this toggle.
- **Header export field list**: `pickEditableHeaderPatch`, `applyHeaderPatch`, and `applyBlankHeaderPatch` in `src/io/proto/headerPatch.ts` share one `editableHeaderFields` + `writeHeaderField` list (`version`, `date`, `district`, `generation`, `rev_major`, `rev_minor`, `vendor`, `projection`, `left`, `top`, `right`, `bottom`) so pick/apply selection cannot drift.

## 5. Related Documents

- [Exact Retrace and Verification (operations manual)](./exact-retrace-and-verification.md)
- [Inspector Panel](./inspector.md)
- [Drawing Lanes](./drawing-lanes.md)
- [Drawing Tools](./drawing-tools.md)
- [Exact retrace pipeline (architecture)](../architecture/exact-retrace-pipeline.md)
- [MapAttributesDialog (API)](../api/components/map-attributes-dialog.md)
- [Toolbox geometry tools (API)](../api/core/toolbox-geometry-tools.md)
- [Export (deep dive)](./exporting.md)
- [Shortcuts](./shortcuts.md)
- [Operation Videos](./operation-videos.md)
