---
title: MapAttributesDialog
description: 'Toolbox bulk entity-attributes modal — paste a TSV sheet for one entity type to set non-geometry attributes, IDs, references, road sections, and overlap regions atomically; covers the store, parser, apply contract, testids, and accessibility.'
---

# MapAttributesDialog

> Source: `src/features/editor/components/panels/MapAttributesDialog.tsx`
> Core module: `src/core/elements/attributes/{spec,types,parser,apply}.ts`
> Toolbox wiring: `src/features/editor/components/panels/ToolboxPanel.tsx`
> Tests: `src/features/editor/components/panels/__tests__/mapAttributesDialog.ssr.test.tsx`,
> `src/features/editor/components/panels/__tests__/mapAttributesDialog.model.test.tsx`,
> `src/features/editor/components/panels/__tests__/toolboxSearch.ssr.test.tsx`,
> `src/features/editor/components/panels/__tests__/toolbox.e2e.spec.tsx`,
> `src/core/elements/__tests__/renameEntityIds.test.ts`
> E2E helpers: `tests/e2e/helpers/exactMapRetrace.ts` (`openToolboxAttributesDialog` / `applyAttributesBatch` / `closeAttributesDialog`)

## Purpose and UX role

`MapAttributesDialog` is the modal behind Toolbox's **Entity attributes…** button. It applies a bulk edit sheet to one entity type at a time:

1. Choose the entity type in the `Entity type` select;
2. Paste tab-separated rows into the textarea (the first non-empty line is the header; the textarea placeholder shows the expected header for the selected type);
3. Click **Apply attributes**. The sheet is parsed, validated, and applied to `mapStore` as one transaction.

The dialog is used directly by users for bulk non-geometry edits and by the exact map authoring flow to apply target attributes (`attributes.json` → TSV sheets) after geometry has been drawn. It renders nothing while closed: `MapAttributesDialog` returns `null` when `open === false`, and mounts a native `<dialog>` with `showModal()` after opening.

## Component interface

The component takes no props; all state lives in the Zustand store exported from the same file:

```ts
export function MapAttributesDialog(): JSX.Element | null;

export const useMapAttributesDialogStore: UseBoundStore<StoreApi<MapAttributesDialogState>>;
```

| Export                                                 | Type                        | Description                                                                  |
| ------------------------------------------------------ | --------------------------- | ---------------------------------------------------------------------------- |
| `MapAttributesDialog`                                  | `() => JSX.Element \| null` | No props; reads `useMapAttributesDialogStore.open`                           |
| `useMapAttributesDialogStore`                          | Zustand store               | Dialog open/close, selected type, TSV text, error, and status messages       |
| `useMapAttributesDialogStore.getState().openDialog()`  | `() => void`                | Opens the dialog and clears `error` and `status` (the previous text remains) |
| `useMapAttributesDialogStore.getState().closeDialog()` | `() => void`                | Closes the dialog and clears `text`, `error`, and `status`                   |

Store fields and methods:

| Field / method | Type                                | Description                                                                   |
| -------------- | ----------------------------------- | ----------------------------------------------------------------------------- |
| `open`         | `boolean`                           | Whether the dialog is mounted; component returns `null` when `false`          |
| `type`         | `MapAttributesType`                 | Selected entity type; defaults to `'lane'`                                    |
| `text`         | `string`                            | TSV textarea content; persists across open until `closeDialog()` clears it    |
| `error`        | `string \| null`                    | Latest parse/apply error; cleared by `openDialog()`, `setType()`, `setText()` |
| `status`       | `string \| null`                    | Success message (applied row count); cleared by `setType()` and `setText()`   |
| `setType(t)`   | `(type: MapAttributesType) => void` | Changes the selected entity type and clears `error`/`status`                  |
| `setText(s)`   | `(text: string) => void`            | Updates TSV text and clears `error`/`status`                                  |
| `setError(e)`  | `(error: string \| null) => void`   | Sets or clears the error message                                              |
| `setStatus(s)` | `(status: string \| null) => void`  | Sets or clears the status message                                             |

## Internal state and side effects

`MapAttributesDialogBody` reads `type`, `text`, `error`, and `status` through selectors and holds `dialogRef`:

| Timing                           | Behavior                                                                                                                           |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Mount (`open` becomes `true`)    | `useEffect` calls `dialog.showModal()`, opening the native `<dialog>` in the top layer with native focus trapping and ESC handling |
| Unmount (`open` becomes `false`) | Cleanup calls `dialog.close()` if the dialog is open                                                                               |
| Native `cancel` event (ESC)      | `event.preventDefault()` then `closeDialog()`                                                                                      |
| Backdrop button click            | Full-screen `<button>` with `tabIndex={-1}` and `aria-label` from `panels.toolbox.attributes.cancel`; calls `closeDialog()`        |
| Cancel button click              | Calls `closeDialog()`                                                                                                              |
| Type select change               | Calls `setType(next)` when the value is a valid `MapAttributesType`                                                                |
| Textarea change                  | Calls `setText(value)`                                                                                                             |
| Apply click (`apply`)            | Reads the store snapshot, calls `useMapStore.getState().applyBulkAttributes(type, text)`, then sets either `error` or `status`     |

`apply` is synchronous and has no busy flag; the dialog stays open after both success and failure so the user can review the result or correct the sheet.

```mermaid
flowchart TD
  A[Click Apply attributes] --> B[useMapStore.applyBulkAttributes type, text]
  B --> C{result.ok?}
  C -- yes --> D[setError null<br/>setStatus 'Entity attributes applied. (N)']
  C -- no --> E[setStatus null<br/>setError result.error]
```

- Success status format: `${t('panels.toolbox.attributes.applied')} (${result.applied})` → `Entity attributes applied. (N)`, where `N` is the number of applied rows.
- Failure: the error block shows `Failed to apply entity attributes.` above the line-numbered parser/apply error (`Line N: ...`). The map is not mutated.

## Bulk apply contract

`mapStore.applyBulkAttributes(type, tsv)`:

1. Rejects when editing is disabled (`editing is disabled in read-only mode`).
2. Parses the TSV with `parseAttributesTsv(type, tsv)` (`src/core/elements/attributes/parser.ts`) — pure, no store access.
3. Applies parsed rows with `applyAttributeRows(entities, rows)` (`src/core/elements/attributes/apply.ts`) — clones the entity map and returns `{ ok: true, applied, entities }` only when every row succeeds.
4. Writes the new entity map directly (no derive pipeline), then resets `resetSharedSpatialIndex()`, `resetLaneTopologyCache()`, and `clearLaneArcLengthCache()`.
5. Returns `{ ok: true, applied: rows.length }`; the whole write is one undo transaction.

Apply semantics by kind:

| Kind               | Matching                           | Mutation                                                                                                                                                                                                                                                                      |
| ------------------ | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lane`             | Positional (store insertion order) | Replaces non-geometry fields, optional boundary metadata, and topology/overlap ID lists; preserves geometry; renames id with reference cascade                                                                                                                                |
| `signal`           | Positional                         | Replaces type, signInfo, subsignals, optional overlapIds; preserves boundary/stop lines; omitted subsignal locations are matched by id then slot; renames id with reference cascade                                                                                           |
| Other entity types | Positional by entity type          | Updates only the columns applicable to that type (`OTHER_TYPE_SPECS`); `rsu` can be created without geometry; geometry-only types require existing entities; rename-only types (`polygon`, `polyline`, `bezier`, `arc`, `rect`, `catmullRom`, `speedControl`) only rename ids |
| `road`             | By id                              | Creates or replaces roads and sections; preserves matching section boundaries; derives road boundaries for touched roads; optional `boundaryEdgeTypes` overrides after derive                                                                                                 |
| `overlap`          | By id                              | Creates or replaces listed overlaps; deletes all existing overlaps not listed and strips their ids from participants; preserves existing region polygons unless `regionPolygons` supplies them                                                                                |

### `lane` / `signal` / other: positional updates

- The target set is the existing entities of that `entityType` in the store, in `Map` insertion order.
- Row _i_ updates entity _i_; when rows exceed existing entities, the error is line-numbered (`Line N: … row M exceeds the N existing …`) and geometry must be drawn first. Exception: `rsu` rows can be created beyond existing entities.
- A row whose `id` differs from the entity's old id is a rename. All row renames are collected into `PendingRename[]` and applied together through `renameEntityIds(next, mapping)`:
  - conflicts are validated against the final mapping, supporting swaps (`a↔b`) and chains (`a→b, b→c`);
  - failures roll back atomically and report the initiating row line (for example `Line 2: cannot rename "lane_a" to "lane_c": id 'lane_c' already exists.`).
- `lane` rows keep `centralCurve`, left/right boundary curves, and samples geometry; only attributes, boundary metadata columns, and reference lists are updated. An empty `speedLimit` deletes the field.
- `signal` rows keep `boundary` and `stopLines`; rebuilt `subsignals` inherit `location` by id then positional slot; when the `overlapIds` column is omitted, existing values are preserved.
- `other` rows update existing entities by the applicability table above. `rsu` has no geometry requirement and can be created beyond existing entity count (`junctionId` defaults to `null`, `overlapIds` to `[]`), with duplicate-id checks. Other types with no drawn geometry report `… requires geometry and cannot be created from attributes only; draw it first.`; rename-only types cannot create entities either.
- All data rows are parsed by `parseAttributesTsv(type, text)` as one type; `applyAttributeRows` dispatches on `rows[0].kind` and does not re-check mixed kinds (the caller must supply rows of one type).

### `road`: create or replace by id

- A row id that does not exist creates a new road; an existing id that is not a road fails.
- Existing roads are replaced by id; each section's `boundary` is inherited from a section with the same `section.id` first, otherwise from the same section index.
- After applying rows, `reconcileRoadBoundariesForRoadIds` runs on touched roads, then `boundaryEdgeTypes` overrides are applied row by row:
  - missing road/section, specifying types when the polygon has no boundary, edge count mismatch, or missing hole index produce line-numbered errors;
  - an empty type list or an absent target keeps derived types; a successful override replaces only `edge.type` and preserves curve geometry.

### `overlap`: full-set replacement

- Each row creates or replaces its `OverlapEntity`; an existing id that is not an overlap fails.
- The TSV describes the **complete** overlap set: every existing overlap not listed in the rows is deleted, and its reference is removed from participants' `overlapIds`; listed overlaps keep their `_userOverrides`.
- `regionOverlaps` is built in `regionIds` order: a region uses the supplied corresponding `regionPolygons` entry when present, otherwise it reuses the existing polygon for the same region id.

### Atomicity, undo, and caches

- `mapStore.applyBulkAttributes(type, tsv)` flow: read-only check → `parseAttributesTsv` → `applyAttributeRows(get().entities, rows)` → `set({ entities })` only on success.
- `applyAttributeRows` never mutates the input Map; any error returns `{ ok: false }` and leaves the store unchanged.
- On success, three global caches are reset: `resetSharedSpatialIndex()`, `resetLaneTopologyCache()`, and `clearLaneArcLengthCache()`.
- The write is one zundo transaction: the whole batch can be undone in one step.
- The normal topology / overlap derivation pipeline does not run; road-boundary work is limited to `reconcileRoadBoundariesForRoadIds` plus explicit `boundaryEdgeTypes` overrides.

Header validation is per entity type: columns outside the selected type's applicable set are rejected (`column "X" is not applicable to <type>`); unknown and duplicate columns are rejected rather than ignored. All rows in one sheet have the same kind because the parser is typed by one selected type; `signInfo` accepts only `NO_RIGHT_TURN_ON_RED`.

### Error message examples

| Case                           | Error message                                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------------------------- |
| Empty text                     | `TSV is empty: a header row is required.`                                                         |
| Header error                   | `Line 1: invalid header for lane; expected …`                                                     |
| Column count mismatch          | `Line 2: expected 4 columns, got 2.`                                                              |
| Column not applicable to type  | `Line 1: column "heading" is not applicable to stopSign (allowed columns: id, type, overlapIds).` |
| Unknown column                 | `Line 1: unknown column "bogus" for rsu (allowed: id, junctionId, overlapIds).`                   |
| Invalid enum                   | `Line 2: invalid type "WRONG" (expected one of: …)`                                               |
| Invalid signInfo               | `Line 2: invalid signInfo "None" (expected one of: NO_RIGHT_TURN_ON_RED)`                         |
| Invalid boolean                | `Line 2: invalid leftVirtual "yes" (expected true, false, or empty)`                              |
| Invalid boundary entry         | `Line 2: invalid leftBoundaryTypes s "x" (expected a finite number)`                              |
| Rows exceed existing entities  | `Line 2: lane row 2 exceeds the 1 existing lane(s); draw them first.`                             |
| Rename conflict                | `Line 2: cannot rename "lane_a" to "lane_c": id 'lane_c' already exists.`                         |
| Read-only license              | `editing is disabled in read-only mode`                                                           |
| Overlap polygon count mismatch | `Line 2: regionPolygons has 2 region(s) but regionIds has 1.`                                     |
| Road boundary edge mismatch    | `Line 2: section "s0" outer has 2 edge(s) but 3 type(s) specified.`                               |

The full TSV column reference and cell syntax live in [Toolbox Downsampling and Bulk Entity Attributes](../../guide/map-downsampling-and-attributes.md); the core backend contract is in [core/elements-attributes](../core/elements-attributes.md).

## Core module exports

The bulk-attributes domain moved out of `components/layout/panels` into `src/core/elements/attributes/`:

| File        | Exports / role                                                                                                                                                                                                                                                                        |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `spec.ts`   | `MAP_ATTRIBUTES_TYPES` (23 types), `MapAttributesType`, `OtherAttributeEntityType`, column constants (`LANE_*`, `ROAD_*`, `OVERLAP_*`, `SIGNAL_*`, `OTHER_COLUMNS`), `OTHER_TYPE_SPECS`, `SIMPLE_OVERLAP_OBJECT_TYPES`, `ROAD_EDGE_TYPES`, `isMapAttributesType`, `headerHintForType` |
| `types.ts`  | Parsed row and result types: `LaneAttributeRow`, `RoadAttributeRow`, `OverlapAttributeRow`, `SignalAttributeRow`, `OtherAttributeRow`, `AttributeRow`, `ParsedAttributes`, `ParseAttributesResult`, …                                                                                 |
| `parser.ts` | `parseAttributesTsv(type, text): ParseAttributesResult` — pure, index-based column validation and row parsing; rejects columns not applicable to the selected type                                                                                                                    |
| `apply.ts`  | `applyAttributeRows(current, rows): AttributeMutationResult`, `AttributeMutationSuccess { ok, applied, entities }`, `AttributeMutationFailure` — pure atomic apply plus batch `renameEntityIds`                                                                                       |

```ts
export const MAP_ATTRIBUTES_TYPES = [
  'lane',
  'road',
  'overlap',
  'signal',
  'stopSign',
  'yieldSign',
  'speedBump',
  'barrierGate',
  'junction',
  'parkingSpace',
  'crosswalk',
  'clearArea',
  'pncJunction',
  'area',
  'parkingLot',
  'rsu',
  'polygon',
  'polyline',
  'bezier',
  'arc',
  'rect',
  'catmullRom',
  'speedControl',
] as const;

export const OTHER_TYPE_SPECS: Record<OtherAttributeEntityType, OtherTypeSpec>;

export function isMapAttributesType(value: string): value is MapAttributesType;
export function headerHintForType(type: MapAttributesType): string;
export function parseAttributesTsv(type: MapAttributesType, text: string): ParseAttributesResult;
export function applyAttributeRows(
  current: ReadonlyMap<string, MapEntity>,
  rows: readonly AttributeRow[],
): AttributeMutationResult;
```

`headerHintForType` returns the exact tab-separated header for the selected type: the four special types use their full column list; other types use `['id', ...OTHER_TYPE_SPECS[type].fields.map((f) => f.column)]`, so rename-only types (`polygon`, `polyline`, `bezier`, `arc`, `rect`, `catmullRom`, `speedControl`) show exactly `id`.

## Render skeleton and testid contract

```jsx
<dialog
  role="dialog"
  aria-modal="true"
  aria-labelledby="map-attributes-dialog-title"
  data-testid="map-attributes-dialog"
  onCancel={(event) => {
    event.preventDefault();
    closeDialog();
  }}
>
  <button type="button" tabIndex={-1} onClick={closeDialog} aria-label={t('…cancel')} />
  <div className="relative flex max-h-[88dvh] w-[calc(100%-1rem)] max-w-2xl flex-col …">
    <div className="header">
      <h2 id="map-attributes-dialog-title">{t('panels.toolbox.attributes.title')}</h2>
      <p>{t('panels.toolbox.attributes.hint')}</p>
    </div>
    <div className="body">
      <label htmlFor="map-attributes-type-select">{t('panels.toolbox.attributes.type')}</label>
      <select id="map-attributes-type-select" data-testid="map-attributes-type">
        {MAP_ATTRIBUTES_TYPES.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <label htmlFor="map-attributes-input">{hint}</label>
      <textarea
        id="map-attributes-input"
        data-testid="map-attributes-input"
        rows={10}
        spellCheck={false}
        placeholder={hint}
      />
      {error && (
        <div role="alert" data-testid="map-attributes-error">
          <div>{t('panels.toolbox.attributes.error')}</div>
          <div>{error}</div>
        </div>
      )}
      {status && !error && (
        <div role="status" data-testid="map-attributes-status">
          {status}
        </div>
      )}
    </div>
    <div className="footer">
      <button type="button" data-testid="map-attributes-cancel" onClick={closeDialog}>
        {t('panels.toolbox.attributes.cancel')}
      </button>
      <button type="button" data-testid="map-attributes-apply" onClick={apply}>
        {t('panels.toolbox.attributes.apply')}
      </button>
    </div>
  </div>
</dialog>
```

| Selector / testid                       | Role and description                                                                                              |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `[data-testid="map-attributes-dialog"]` | Native `<dialog>`; explicit `role="dialog"`, `aria-modal="true"`, `aria-labelledby="map-attributes-dialog-title"` |
| `#map-attributes-dialog-title`          | `<h2>` title, source of the dialog's accessible name                                                              |
| `[data-testid="map-attributes-type"]`   | `<select>` with every `MAP_ATTRIBUTES_TYPES` option                                                               |
| `[data-testid="map-attributes-input"]`  | `<textarea>` for the TSV sheet; placeholder and label show the selected type's header                             |
| `[data-testid="map-attributes-error"]`  | Error block with `role="alert"`, rendered only when `error` is non-empty                                          |
| `[data-testid="map-attributes-status"]` | Success block with `role="status"`, rendered only when `status` is non-empty and `error` is empty                 |
| `[data-testid="map-attributes-cancel"]` | Cancel button                                                                                                     |
| `[data-testid="map-attributes-apply"]`  | Apply button                                                                                                      |
| Backdrop button                         | Full-screen `<button>` with `tabIndex={-1}` and `aria-label` from `panels.toolbox.attributes.cancel`              |

The dialog uses `hidden open:flex …`, so it is visible only when the native dialog is open.

## Accessibility and native dialog behavior

- **Native modal**: opened via `dialog.showModal()`; the browser handles the top layer, inert background, and focus trapping. `onCancel` intercepts ESC and routes it through `closeDialog()`.
- **Semantic attributes**: explicit `role="dialog"` + `aria-modal="true"` + `aria-labelledby` pointing at the title.
- **Live regions**: errors use `role="alert"`; success messages use `role="status"`.
- **Labels**: both the type select and textarea have associated `<label htmlFor>` elements; the textarea's label text is the expected header hint.
- **Backdrop**: non-focusable (`tabIndex={-1}`) but labelled for assistive technology.

## Toolbox button wiring

`ToolboxPanel` mounts `<MapAttributesDialog />` persistently and passes `onOpenAttributes` to `ToolboxPanelView`:

| Concern            | Location / behavior                                                                                                                |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Open entry         | `onOpenAttributes={() => useMapAttributesDialogStore.getState().openDialog()}`                                                     |
| Button testid      | `toolbox-map-attributes`                                                                                                           |
| Button label       | `panels.toolbox.attributes.open` (English `Entity attributes…`)                                                                    |
| Section            | `panels.toolbox.section.attributes` (English `Entity attributes`), after Geometric maintenance                                     |
| Disabled condition | `busyTool !== null \|\| editLock !== null`; `editLock` is `rendering` for a blocking task or `readOnly` for a non-editable license |
| Panel entry        | The `toolbox` panel is closed by default; open it from the View menu or command palette (`view:toolbox`)                           |
| Dialog state       | Separate from Toolbox's `busyTool`/`result`/`editLock`; the dialog has no busy state and its own error/status fields               |

Related i18n keys (`src/i18n/messages/panels.ts`):

| Key                                 | English text                                                  |
| ----------------------------------- | ------------------------------------------------------------- |
| `panels.toolbox.section.attributes` | `Entity attributes`                                           |
| `panels.toolbox.attributes.open`    | `Entity attributes…`                                          |
| `panels.toolbox.attributes.title`   | `Apply entity attributes`                                     |
| `panels.toolbox.attributes.hint`    | `Set shared attributes on all entities of the selected type.` |
| `panels.toolbox.attributes.type`    | `Entity type`                                                 |
| `panels.toolbox.attributes.apply`   | `Apply attributes`                                            |
| `panels.toolbox.attributes.cancel`  | `Cancel`                                                      |
| `panels.toolbox.attributes.error`   | `Failed to apply entity attributes.`                          |
| `panels.toolbox.attributes.applied` | `Entity attributes applied.`                                  |

## Usage examples

```ts
// Open the dialog from the Toolbox store (for example from a test or extension)
import { useMapAttributesDialogStore } from '@/components/layout/panels/MapAttributesDialog';

useMapAttributesDialogStore.getState().openDialog();
useMapAttributesDialogStore.getState().setType('lane');
useMapAttributesDialogStore.getState().setText(tsv);
// Clicking Apply attributes inside the dialog calls mapStore.applyBulkAttributes(type, text)
```

```tsx
// SSR / unit assertions (see mapAttributesDialog.ssr.test.tsx)
render(<ToolboxPanel />);
expect(html).toContain('data-testid="toolbox-map-attributes"');
expect(html).not.toContain('data-testid="map-attributes-dialog"');

useMapAttributesDialogStore.getState().openDialog();
const openHtml = render(<ToolboxPanel />);
expect(openHtml).toContain('role="dialog"');
expect(openHtml).toContain('data-testid="map-attributes-type"');
expect(openHtml).toContain('data-testid="map-attributes-input"');
```

## Test coverage

| Test file                                                                            | Coverage                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/features/editor/components/panels/__tests__/mapAttributesDialog.ssr.test.tsx`   | Closed render is empty; open render exposes dialog, type select, textarea, apply/cancel; select/text handlers update the store; cancel closes; invalid TSV shows line-numbered error without mutating the map; apply success updates status.                                                                                                                                                                                                   |
| `src/features/editor/components/panels/__tests__/mapAttributesDialog.model.test.tsx` | TSV parsing for lane/road/overlap/signal/other columns; reject columns not applicable to the selected type; optional trailing columns; `regionPolygons` and subsignal coordinates; line-numbered errors; apply semantics (positional lanes/signals/other, batch id rename/swaps/chains, rename-only types, road/overlap create/replace, complete overlap set, boundary edge types, rsu creation, read-only, atomic failure, single undo step). |
| `src/core/elements/__tests__/renameEntityIds.test.ts`                                | Atomic batch rename: swaps/chains, duplicate/missing/rejected target handling, no-op mappings, derived overlap/region id planning, derived-entity rejection.                                                                                                                                                                                                                                                                                   |
| `src/features/editor/components/panels/__tests__/toolboxSearch.ssr.test.tsx`         | Toolbox renders the `Entity attributes…` button with `toolbox-map-attributes`; button disabled while busy or read-only.                                                                                                                                                                                                                                                                                                                        |
| `src/features/editor/components/panels/__tests__/toolbox.e2e.spec.tsx`               | Toolbox button presence and read-only blocking alongside simplification/rederive/overlap actions.                                                                                                                                                                                                                                                                                                                                              |
| `tests/e2e/helpers/exactMapRetrace.ts`                                               | Opens the dialog via Toolbox, selects each type, fills TSV, clicks Apply, polls error/status, verifies the applied row count, and closes the dialog.                                                                                                                                                                                                                                                                                           |

## Related links

- [Toolbox Downsampling and Bulk Entity Attributes](../../guide/map-downsampling-and-attributes.md) — user guide and TSV format reference
- [Toolbox geometry tools](../core/toolbox-geometry-tools.md) — downsampling/rederive/stats and `preserveDerived` semantics
- [`mapStore`](../store/map-store.md) — `applyBulkAttributes`, `applyEntitiesAsync`, and cache resets
- [Inspector Panel](../../guide/inspector.md) — interactive per-entity editing
- [Exact retrace and verification](../../guide/exact-retrace-and-verification.md) — how attributes are applied in the exact map flow
- [Exact retrace pipeline](../../architecture/exact-retrace-pipeline.md) — architecture and data flow
