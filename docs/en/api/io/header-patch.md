---
title: io / header-patch
description: 'src/io/proto/headerPatch.ts — single editable-header field list (editableHeaderFields/writeHeaderField), header patch extraction, cached-import merge, and exact blank-map write semantics.'
---

# io / header-patch

> Source: `src/io/proto/headerPatch.ts`

`headerPatch.ts` turns user edits in `apolloMapStore.header` into an Apollo `Map.header` export patch and separates two header semantics: **cached base map (imported map)** and **blank base map (blank map)**. Pick and apply share the same field list and write function so the set of extractable fields cannot drift from the set of writable fields.

## Public symbols

```ts
export function pickEditableHeaderPatch(
  header: Record<string, unknown> | null | undefined,
  options?: { includeProjectionAndBounds?: boolean },
): Record<string, unknown> | null;

export function applyHeaderPatch(
  map: Record<string, unknown>,
  patch: Record<string, unknown> | null | undefined,
): void;

export function applyBlankHeaderPatch(
  map: Record<string, unknown>,
  patch: Record<string, unknown> | null | undefined,
): void;
```

Internal shared logic (not exported):

```ts
const TEXT_FIELDS = [
  'version',
  'date',
  'district',
  'generation',
  'rev_major',
  'rev_minor',
  'vendor',
] as const;

const BOUNDS_FIELDS = ['left', 'top', 'right', 'bottom'] as const;

type EditableHeaderField =
  (typeof TEXT_FIELDS)[number] | 'projection' | (typeof BOUNDS_FIELDS)[number];

function editableHeaderFields(
  source: Record<string, unknown> | null | undefined,
  options?: { includeProjectionAndBounds?: boolean },
): Array<[EditableHeaderField, unknown]>;

function writeHeaderField(
  header: Record<string, unknown>,
  field: EditableHeaderField,
  value: unknown,
): void;
```

`editableHeaderFields` is the single field-selection entry: text fields are kept when `source[field] !== undefined`; when `includeProjectionAndBounds !== false`, a plain-object `projection` and finite numeric bounds are appended. `writeHeaderField` is the single field-write entry:

- `projection`: shallow-copied into `header.projection` when the value is a plain object (non-objects ignored);
- `left` / `top` / `right` / `bottom`: only finite numbers are written (other values ignored);
- Text fields: `undefined` is skipped; `null` or `''` deletes the field; `Uint8Array` is copied as-is; other values are UTF-8 encoded to `Uint8Array` (matching proto `bytes` fields);
- Unknown extension fields on the header are never touched.

## `pickEditableHeaderPatch(header, options?)`

Extracts exportable fields from the store's `header` copy and returns a patch object or `null`:

- Text fields: every value `!== undefined` is retained (`null` is also retained so apply can delete the field);
- When `includeProjectionAndBounds !== false` (default `true`): `projection` (plain object) is shallow-copied; finite numeric values in `left` / `top` / `right` / `bottom` are included;
- Returns `null` when no editable fields are extractable.

Calling convention in `application/mapIO.ts`:

- **Imported maps** (`info.source === 'imported'`): `pickEditableHeaderPatch(header, { includeProjectionAndBounds: false })`. Projection and bounds on imported maps are owned by the import/projection pipeline and are not overwritten through the metadata form or header patch;
- **created / OpenDRIVE / blank workspace**: `pickEditableHeaderPatch(header)`, including projection and finite bounds explicitly set by the author (OpenDRIVE header projection comes from import or projection switching; created and blank workspaces can edit it directly in the metadata form).

## `applyHeaderPatch(map, patch)`

Applies the patch onto `map.header`:

- Uses `editableHeaderFields(patch)` to extract patch fields; returns immediately when there are no writable fields (it does not create an empty object merely because `map` lacks a header; if there are writable fields and `map` has no header, it creates `{}` and writes them);
- Text fields are encoded/deleted through `writeHeaderField`;
- `projection` is shallow-copied when a plain object; finite `left` / `top` / `right` / `bottom` values are written;
- **Cached imported maps** exclude projection/bounds in the patch built by `mapIO`, so apply updates only text fields while projection/bounds remain maintained by the projection pipeline; **non-cached (blank-base)** patches carrying projection/bounds (created / OpenDRIVE exports) are written through the same field table.

## `applyBlankHeaderPatch(map, patch)`

Used for blank-base export; the semantics are **exact replacement**:

1. Builds a new `header` object;
2. Writes only the fields carried by `editableHeaderFields(patch)` + `writeHeaderField` (text fields, projection object, finite bounds);
3. If the resulting `header` has keys, assigns it to `map.header`; otherwise deletes `map.header`.

Blank-base exports therefore contain only fields the author explicitly set in the metadata form: no `projection` is fabricated, bounds are not recomputed, and stale header fields do not remain. An empty/null patch removes the entire header.

## Use in the export pipeline

`runExport` in `src/io/apolloIO.worker.ts` runs after merging entities:

```ts
const { baseMap, shouldCacheBlankMap } = resolveBaseMap(baseMapSource, projString);
const merged = entitiesToApolloMap(baseMap, entities);

if (shouldCacheBlankMap) {
  applyBlankHeaderPatch(merged, header);
} else {
  applyHeaderPatch(merged, header);
}

if (includeEditorMeta === false) {
  delete merged.editor_meta;
} else {
  writeEntitySourcesToEditorMeta(merged, entities);
}
```

Projection to ENU then handles the header according to `shouldCacheBlankMap`:

- **Blank base map (`shouldCacheBlankMap === true`)**: the header was already written exactly on `merged` through `applyBlankHeaderPatch`; after projection the worker does **not** call `applyBlankHeaderPatch` again, nor writes `projection.proj` or recomputes bounds (`projectionChanged` is only computed for non-blank base maps). The coordinate projection `projString` comes from the projection declared in `mapIO` or selected at export; if the author did not declare a projection in the form, the exported header stays without a projection (nothing is fabricated).
- **Cached imported map (`shouldCacheBlankMap === false`)**:
  - if the source header had no `projection`, was imported with the local-ENU default projection, and the export projection did not change, the export stays headerless (no `projection` / bounds injected);
  - if the projection changed (`projectionChanged`, and `!shouldCacheBlankMap`), `writeExportedProjectionHeader` writes `projection.proj` and recomputes/writes bounds;
  - otherwise the imported header and its unknown extension fields stay intact.

When `includeEditorMeta === false`, the worker deletes `merged.editor_meta` and does not call `writeEntitySourcesToEditorMeta`; by default (`true`) it writes entity source semantics and `_userOverrides` (see [io/proto-editor-meta](./proto-editor-meta.md)).

## Relation to the metadata form and store

- `MapMetadataForm` edit callbacks write into [`apolloMapStore`](../store/apollo-map-store.md) `header`; for imported / OpenDRIVE maps the projection and bounds inputs are read-only (CRS changes go through `metadata-edit-projection` → `switchMapProjection`), while created / blank workspaces can edit them directly.
- `mapIO.currentExportContext` converts `header` into a patch and passes it to the worker through `exportBin` / `exportText` `options.header`; for created / OpenDRIVE maps it also reads a declared header projection as the coordinate-conversion CRS and syncs `info.projString`; `rememberCreatedExport` keeps only the existing header and does not write back projection/bounds.
- When a blank workspace declares `projection.proj` in the metadata form, `currentExportContext` uses that projection for export directly; otherwise it opens the projection picker (used only for coordinate conversion and not written back into the header).

## Related pages

- [Export / Base Map](../export-base-map.md)
- [Export / Sim Map](../export-sim-map.md)
- [Export / Routing Map](../export-routing-map.md)
- [io/map-io](./map-io.md)
- [apolloMapStore](../store/apollo-map-store.md)
- [MapOutline / MapMetadataForm](../components/map-outline.md)
- [io/proto-editor-meta](./proto-editor-meta.md)
