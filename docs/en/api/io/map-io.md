---
title: io / map-io
description: src/io/mapIO.ts and src/application/mapIO.ts — Apollo / OpenDRIVE import-export controller (createMapIO / importFile / exportApollo*).
---

# io / map-io

> Source:
>
> - `src/application/mapIO.ts` (controller implementation: stores, dialogs, task progress)
> - `src/io/mapIO.ts` (compatibility facade re-exporting the same symbols)

`src/io/mapIO.ts` is a compatibility facade that re-exports every public symbol from `@/application/mapIO`, so the `io/` layer does not depend directly on stores or UI. The actual orchestration lives in `src/application/mapIO.ts`, which combines file picker/download, `taskProgressStore`, `apolloIOBridge` worker calls, and state synchronization for `useMapStore` / `useApolloMapStore` / `useOpenDriveStore` / `useScenarioStore`.

## Public symbols

```ts
// src/io/mapIO.ts (same surface as src/application/mapIO.ts)
export function createMapIO(deps?: MapIODeps): MapIO;

export function pickAndImportApollo(): Promise<ApolloMapImportInfo | null>;
export function importFile(file: File): Promise<ApolloMapImportInfo | null>;
export function isSupportedImportFileName(fileName: string): boolean;

export function exportApolloBin(): Promise<void>;
export function exportApolloText(): Promise<void>;
export function exportApolloRoutingText(): Promise<void>;
export function exportApolloSimBin(): Promise<void>;
export function exportApolloRoutingBin(): Promise<void>;

export interface MapIODeps {
  bridge?: ApolloIOBridgeLike;
  openDriveImport?: OpenDriveImportPort;
}

export interface MapIO {
  pickAndImportApollo(): Promise<ApolloMapImportInfo | null>;
  importFile(file: File): Promise<ApolloMapImportInfo | null>;
  exportApolloBin(): Promise<void>;
  exportApolloText(): Promise<void>;
  exportApolloRoutingText(): Promise<void>;
  exportApolloSimBin(): Promise<void>;
  exportApolloRoutingBin(): Promise<void>;
}
export type { OpenDriveImportPort };
```

`createMapIO(deps?)` binds injected bridge / OpenDRIVE import ports (defaults to the module singleton `apolloIOBridge` and `openDriveImportClient`); module-level exports are the default instance methods. Tests inject a fake bridge to verify behavior without mutating module state.

## Module initialization: projection prompt port

`application/mapIO.ts` calls this at module load:

```ts
setDefaultProjectionPrompt((suggestion) =>
  useProjDialogStore.getState().request({
    purpose: 'import',
    initialValue: suggestion?.projString ?? null,
    suggestionReason: suggestion?.reason ?? null,
  }),
);
```

`apolloIOBridge` stays a pure IO port that only receives the worker's `ApolloProjectionSuggestion` (local ENU or UTM default); the `application` layer wires it to the [ProjPickerDialog](../components/proj-picker-dialog.md) store.

## Import

### Supported files

`IMPORT_FILE_ACCEPT` and `IMPORT_FILE_PATTERN`:

- Accept `.bin`, `.txt`, `.pb.txt`, `.xodr` (and corresponding MIME types);
- `isSupportedImportFileName(fileName)` matches `/\.(?:bin|pb\.txt|txt|xodr)$/i`;
- `importFile(file)` first validates the suffix, then routes `.xodr` to OpenDRIVE import and everything else to the Apollo worker import.

### `pickAndImportApollo()`

```ts
const file = await pickFile(IMPORT_FILE_ACCEPT);
if (!file) return null;
return importFileWith(bridge, openDriveImport, file);
```

`pickFile` comes from `src/io/fileIO.ts`. Menu, command palette, and drag-and-drop share the same `importFile` pipeline.

### Apollo `.bin` / `.pb.txt` / `.txt`

`importApolloFileWith` flow:

1. `beginTask(TASK_IMPORT, label, file.name, true)` (`blocksEditing: true`, editing disabled during import);
2. Read file bytes; `.pb.txt` / `.txt` calls `bridge.importText`, others call `bridge.importBin`;
3. The worker decodes, projects, and bridges entities, returning `ApolloImportWorkerResult`;
4. Constructs `info = { ...result.info, source: 'imported' }`;
5. First calls `useApolloMapStore.getState().setImported(info, result.bounds, result.header)`, then `useMapStore.getState().replaceImportedEntities(result.entities)`, then `useOpenDriveStore.getState().clear()`;
6. On failure calls `setError(t('editor.mapIO.error.importFailed', { message }))` and returns `null`;
7. `finally` calls `endTask(TASK_IMPORT)`.

### OpenDRIVE `.xodr`

`importOpenDriveFile`:

1. Reads text and calls `openDriveImport.importXml(text)`;
2. If the result lacks `header.geoReference` or has `invalid-projection` / `projection-missing` diagnostics, asks the user for a projection through `useProjDialogStore.getState().request()` and re-parses; cancellation returns `null`;
3. `mapStore.replaceImportedEntities([])` clears the old map, `mapStore.batchImport(result.entities)` writes the converted result and clears zundo history;
4. Writes `useOpenDriveStore` (document, resolver, filename, projection, diagnostics) and `useScenarioStore.setProjString`;
5. Constructs `info = { source: 'opendrive', filename, counts, projString, importedAt }` and calls `setImported(info, result.bounds ?? null, { projection: { proj: result.projString } })`;
6. Failure path matches Apollo import.

## Export

### Export context `currentExportContext()`

Reads `info`, `header`, and `includeEditorMeta` from `useApolloMapStore`, and entities from `useMapStore` filtered by `isApolloMapEntity` (Apollo elements only, excluding drawing primitives). `declaredProjection = readHeaderProjString({ header: header ?? undefined })?.trim() || null` represents a header projection declared by the author in the metadata form:

- **Existing `info`**:
  - `source === 'imported'` (imported map) → `baseMapSource: 'cached'`, export projection is `info.projString` (changed through `switchMapProjection`, not the metadata form), and `header` comes from `pickEditableHeaderPatch(header, { includeProjectionAndBounds: false })` (text fields only; projection/bounds remain owned by the projection pipeline);
  - Other sources (`opendrive` / `created`, `!imported`) → `baseMapSource: 'blank'`; when `declaredProjection` exists, coordinate projection uses that value and the returned context sets `info.projString = projString`, otherwise `info.projString` is kept; `header` comes from `pickEditableHeaderPatch(header)` (including declared projection and finite bounds);
- **No `info`**:
  - If there are no exportable Apollo elements, sets `editor.mapIO.error.nothingToExport` and returns `null`;
  - If the metadata form declares `header.projection.proj` (`declaredProjection`), uses that projection directly; otherwise suggests through `suggestProjectionForExport` and opens `useProjDialogStore.request(...)`; cancellation returns `null`;
  - Constructs `info` with `source: 'created'` (`filename: 'apollo-map'`) and blank-base context; `header` comes from `pickEditableHeaderPatch(header)` (including projection/finite bounds if the author filled them in the header form; when only the picker supplied projection, the header can still have no projection).

Export options are assembled by `exportOptionsFor(ctx, variant)`:

```ts
{
  baseMapSource: ctx.baseMapSource,
  variant?: 'sim' | 'routing', // derived variants only
  header?: ctx.header,        // result of pickEditableHeaderPatch
  includeEditorMeta?: false,  // passed only when false in the store
}
```

### Export functions

| Function                    | Variant   | Output filename             | Description                                                                      |
| --------------------------- | --------- | --------------------------- | -------------------------------------------------------------------------------- |
| `exportApolloBin()`         | `base`    | `<base>-YYYYMMDDHHmmss.bin` | Apollo binary protobuf                                                           |
| `exportApolloText()`        | `base`    | `<base>-YYYYMMDDHHmmss.txt` | Apollo text protobuf                                                             |
| `exportApolloSimBin()`      | `sim`     | `sim_map.bin`               | sim_map downsampled derivation ([Export / Sim Map](../export-sim-map.md))        |
| `exportApolloRoutingBin()`  | `routing` | `routing_map.bin`           | routing topology graph binary ([Export / Routing Map](../export-routing-map.md)) |
| `exportApolloRoutingText()` | `routing` | `routing_map.txt`           | routing topology graph text                                                      |

All exports share:

1. Return immediately when `currentExportContext()` is empty;
2. `beginTask(TASK_EXPORT, label, filename, true)`;
3. Call `bridge.exportBin` / `bridge.exportText` with entities, `info.projString`, progress callback, and `exportOptionsFor`;
4. Wrap the returned `Uint8Array` with `bytesToBlob` (Blob copies view bytes synchronously, avoiding an extra large-buffer copy), then `downloadBlob`;
5. On successful `base` export of a blank-base map (`isCreatedMap`, i.e. `!imported`: no `info`, `created`, or `opendrive`), `rememberCreatedExport(ctx.info)` writes `info` (possibly with synced `projString`) and the **existing header** (`useApolloMapStore.getState().header`, possibly `null`) back through `apolloMapStore.setImported`; it neither constructs nor fills in a blank map's header/projection/bounds, and later exports keep the author's header fields and `source`;
6. On failure writes `editor.mapIO.error.exportFailed`; `finally` ends the task.

Progress maps `ApolloIOProgress` to `taskProgressStore.updateTask` (label / detail / progress / stage / processed / total / unit) through `reportProgress(taskId, progress)`.

## Filename convention

`suggestedFilename(originalName, ext)`:

```ts
const base = originalName.replace(/\.(pb\.txt|bin|txt)$/i, '') || 'apollo-map';
const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
return `${base}-${stamp}.${ext}`;
```

The timestamp is 14-digit `YYYYMMDDHHmmss` (UTC). Derived variants always output `sim_map.bin` / `routing_map.bin` / `routing_map.txt`.

## Related pages

- [Import / Apollo Base Map](../import-parse-base-map.md)
- [Export / Base Map](../export-base-map.md)
- [Export / Sim Map](../export-sim-map.md)
- [Export / Routing Map](../export-routing-map.md)
- [io/header-patch](./header-patch.md)
- [io/apollo-io-bridge](./apollo-io-bridge.md)
- [io/apollo-io-protocol](./apollo-io-protocol.md)
- [apolloMapStore](../store/apollo-map-store.md)
- [ProjPickerDialog](../components/proj-picker-dialog.md)
- [projDialogStore](../store/proj-dialog-store.md)
