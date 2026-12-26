---
title: apolloMapStore — Apollo Import Metadata and Header Editing
description: Holds import metadata, a header copy, bounds, and the includeEditorMeta export toggle, and provides header field and projection editing actions for the metadata form, status bar, and round-trip export.
---

# `apolloMapStore` — Apollo Import Metadata and Header Editing

> Source: `src/store/apolloMapStore.ts` · not undoable

## Purpose

`apolloMapStore` is a Zustand singleton outside undo history. It owns:

1. Metadata for the most recent imported or created Apollo HD map (`filename`, `projString`, entity counts, `source`), used by the status bar, toasts, export name suggestion, and export context.
2. The WGS84 bounds and a shallow copy of `Map.header`, so `WorkspaceLayout` can call `map.fitBounds` after a load and `MapMetadataForm` can display and edit the header.
3. User edits to `Map.header` text fields, numeric bounds, and `projection.proj`; export extracts them through `pickEditableHeaderPatch` and passes them to the worker as the `header` option.
4. The `includeEditorMeta` export toggle (default `true`), controlling whether export writes `editor_meta` (entity source semantics and `_userOverrides`).

It deliberately does **not** store `entities` or the raw proto tree: entities live in `mapStore`, and the full proto tree stays inside the IO worker so React state never structurally clones a large object.

## Public API

| Symbol                  | Kind      | Signature/form                            | Summary                                                                                                                                                                                                                       |
| ----------------------- | --------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useApolloMapStore`     | hook      | `() => ApolloMapState & ApolloMapActions` | Zustand store subscription entry                                                                                                                                                                                              |
| `ApolloMapImportInfo`   | interface | see below                                 | Import/create context; `source` distinguishes `imported` / `created` / `opendrive`                                                                                                                                            |
| `ApolloMapBounds`       | type      | `[[number, number], [number, number]]`    | WGS84 `[[minLng, minLat], [maxLng, maxLat]]`                                                                                                                                                                                  |
| `ApolloMapHeader`       | type      | `Record<string, unknown>`                 | Shallow copy of `Map.header`                                                                                                                                                                                                  |
| `ApolloMapHeaderField`  | type      | Union of 12 editable fields               | `version` / `date` / `district` / `generation` / `rev_major` / `rev_minor` / `vendor` / `projection` / `left` / `top` / `right` / `bottom` (`projection`/bounds only effective without `info` or when `source === 'created'`) |
| `ApolloMapHeaderValue`  | type      | `string \| number \| null`                | Header field edit value; `null` or empty string deletes the field                                                                                                                                                             |
| `ApolloMapHeaderBounds` | interface | `{ left; bottom; right; top }`            | Numeric bounds written back to the header on projection switch                                                                                                                                                                |
| `setImported`           | action    | `(info, bounds, header?) => void`         | Writes import metadata, bounds, and header copy                                                                                                                                                                               |
| `updateHeaderField`     | action    | `(field, value) => void`                  | Edits one header field by map source: text fields for any source, `projection`/bounds only for blank workspace and `created`                                                                                                  |
| `updateProjection`      | action    | `(projString, bounds?) => void`           | Switches CRS and syncs `info.projString` and header                                                                                                                                                                           |
| `setIncludeEditorMeta`  | action    | `(include: boolean) => void`              | Controls whether export writes `editor_meta`                                                                                                                                                                                  |
| `clear`                 | action    | `() => void`                              | Resets every field to its initial value (including `includeEditorMeta: true`)                                                                                                                                                 |
| `setError`              | action    | `(message: string \| null) => void`       | Records the latest IO failure                                                                                                                                                                                                 |

### `interface ApolloMapImportInfo`

```ts
export interface ApolloMapImportInfo {
  /** imported = Apollo map file, opendrive = .xodr conversion, created = drawn map. */
  source?: 'imported' | 'created' | 'opendrive';
  /** Source filename, used as the suggested name for re-export. */
  filename: string;
  /** Per-entity counts surfaced for the status bar / toast. */
  counts: Record<string, number>;
  /** PROJ.4 string actually used to project ENU → lon/lat. */
  projString: string;
  /** Imported-at timestamp (ms epoch). */
  importedAt: number;
}
```

`source` determines export behavior and metadata-form editability:

- `imported`: uses the worker-cached imported raw map as the base map (`baseMapSource: 'cached'`); header overrides are limited to text fields (`pickEditableHeaderPatch(..., { includeProjectionAndBounds: false })`), while projection and bounds are managed by the import/projection pipeline and changed through `switchMapProjection`; `updateHeaderField` ignores writes to these two field classes, and the metadata form hides the projection field and shows bounds read-only;
- `created`: blank base map (`baseMapSource: 'blank'`); text fields, `projection`, and bounds are all editable in the metadata form; `updateHeaderField('projection', raw)` also syncs `info.projString`; the export patch includes projection and finite bounds;
- `opendrive`: blank base map (`baseMapSource: 'blank'`); the metadata form treats projection and bounds as read-only (same as imported; CRS changes use `switchMapProjection`), while text fields are editable; the export patch can carry the `projection` and finite bounds written into the header by `info.projString` / `updateProjection`.

## State

| Field               | Type                          | Initial | Purpose                                                                   |
| ------------------- | ----------------------------- | ------- | ------------------------------------------------------------------------- |
| `header`            | `ApolloMapHeader \| null`     | `null`  | Shallow copy of `Map.header` for the metadata form display and editing    |
| `bounds`            | `ApolloMapBounds \| null`     | `null`  | Pre-computed WGS84 bounds from import, used for viewport fit              |
| `info`              | `ApolloMapImportInfo \| null` | `null`  | Metadata for the most recent import/create                                |
| `lastError`         | `string \| null`              | `null`  | Latest human-readable IO failure                                          |
| `includeEditorMeta` | `boolean`                     | `true`  | Whether export writes `editor_meta`; `false` deletes that field on export |

## Actions

### `setImported(info, bounds, header?)`

Import/create path entry. `mapIO` writes entities through `mapStore.replaceImportedEntities`; this store receives only metadata, bounds, and the header copy. Clears `lastError`. `header` defaults to `null`.

```ts
useApolloMapStore.getState().setImported(
  { source: 'imported', filename, counts, projString, importedAt: Date.now() },
  [
    [bbox.minLng, bbox.minLat],
    [bbox.maxLng, bbox.maxLat],
  ],
  header,
);
```

### `updateHeaderField(field, value)`

Edit callback used by `MapMetadataForm`. Behavior by field type:

Source gate: projection and bounds edits are only accepted when `state.info === null || state.info.source === 'created'`; for `imported` / `opendrive` maps, calls targeting `projection` or bounds return the current state unchanged, and `MapMetadataForm` does not render those inputs.

- `projection`: trims the value and writes it to `header.projection.proj`; an empty value deletes only `proj`, keeping other keys in `projection` if present, otherwise deleting `projection` entirely; when `info` exists (`created`), it also updates `info.projString` to the trimmed value;
- Numeric bounds (`left` / `top` / `right` / `bottom`): non-finite numbers are ignored; `null` deletes; finite numbers write;
- Text fields (`version` / `date` / `district` / `generation` / `rev_major` / `rev_minor` / `vendor`): `null` or a trimmed empty string deletes the field, otherwise writes the original string.

Changing only the projection string does not reproject geometry; use `switchMapProjection` (below) for a full CRS switch.

### `updateProjection(projString, bounds?)`

Called by `application/mapProjection.ts` (`applyMapProjection`) after a full CRS switch:

- Takes effect only when `info` exists, for any source (`imported` / `created` / `opendrive`);
- Writes `header.projection.proj = projString`;
- If `bounds` is provided, writes `header.left` / `bottom` / `right` / `top`;
- Updates `info.projString` so later exports use the new CRS.

### `setIncludeEditorMeta(include)`

Sets whether export keeps `editor_meta`. `MapMetadataForm`'s checkbox `metadata-include-editor-meta` binds directly to this action; `mapIO.currentExportContext` reads the value and passes `includeEditorMeta: false` to the worker when off, and the worker deletes `merged.editor_meta` without writing entity sources.

### `clear()` / `setError(message)`

- `clear()`: called on `File → New Map` / file switching; clears `header` / `bounds` / `info` / `lastError` and restores `includeEditorMeta: true`. It does not trigger `mapStore.clear`; the caller coordinates that.
- `setError(message)`: writes the IO failure summary to `lastError`; the status bar shows it until the next successful import or `clear()`.

## Collaboration with export and projection

- `src/application/mapIO.ts` is the main writer of `setImported` / `setError`; `currentExportContext` reads `header`, `info`, and `includeEditorMeta`.
- `switchMapProjection` / `applyMapProjection` in `src/application/mapProjection.ts` handle cross-CRS switching: updates scenario coordinates, OpenDRIVE resolver, bounds, and `apolloMapStore`'s `info.projString` / `header`.
- `pickEditableHeaderPatch` in `src/io/proto/headerPatch.ts` extracts exportable fields from `header` through a single `editableHeaderFields` + `writeHeaderField` field table shared by pick and apply: text fields plus (for non-imported maps) projection and numeric bounds; imported-map export excludes projection/bounds. See [io/header-patch](../io/header-patch.md).
- On export, `src/io/apolloIO.worker.ts` calls `applyBlankHeaderPatch` for blank-base maps (`shouldCacheBlankMap`; writes only fields explicitly set in the form, without fabricating projection or recomputing bounds or modifying the header again after projection) and `applyHeaderPatch` for cached imported maps, preserving headerless import semantics; if the cached import projection changes, the worker writes projection + bounds. `rememberCreatedExport` preserves the existing header instead of fabricating one.

## Callers

- `src/application/mapIO.ts` — import/export context and `setImported` / `setError`
- `src/application/mapProjection.ts` — `updateProjection`
- `src/components/layout/StatusBar.tsx` — reads `info.filename`, `lastError`, `info.counts`
- `src/components/layout/WorkspaceLayout.tsx` — reads `bounds` to trigger `map.fitBounds`
- `src/components/layout/panels/MapMetadataForm.tsx` — reads `header`/`info`/`includeEditorMeta`, calls `updateHeaderField` and `setIncludeEditorMeta`
