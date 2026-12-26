---
title: Export / Base Map
description: src/application/mapIO.ts + apolloIOBridge — exportApolloBin / exportApolloText run the worker base_map export pipeline, including headerPatch, includeEditorMeta, and projection writeback.
---

# Export / Base Map

The editor does not expose a standalone `buildBaseMap()` function. The `base_map` export entries are `exportApolloBin` / `exportApolloText` in `src/application/mapIO.ts` (re-exported by `src/io/mapIO.ts`). They stream entities in chunks through `apolloIOBridge` to `apolloIO.worker.ts`, where entity merging, header patching, `editor_meta` writing, coordinate projection, and protobuf encoding happen.

## Public symbols

```ts
// src/application/mapIO.ts (re-exported by src/io/mapIO.ts)
export function exportApolloBin(): Promise<void>;
export function exportApolloText(): Promise<void>;

// Derived variants (see their pages)
export function exportApolloSimBin(): Promise<void>;
export function exportApolloRoutingBin(): Promise<void>;
export function exportApolloRoutingText(): Promise<void>;
```

Bridge signatures:

```ts
exportBin(
  entities: MapEntity[],
  projString: string,
  onProgress?: (progress: ApolloIOProgress) => void,
  options?: ApolloExportOptions,
): Promise<Uint8Array>;

exportText(
  entities: MapEntity[],
  projString: string,
  onProgress?: (progress: ApolloIOProgress) => void,
  options?: ApolloExportOptions,
): Promise<Uint8Array>;

interface ApolloExportOptions {
  baseMapSource?: 'cached' | 'blank';
  variant?: 'base' | 'sim' | 'routing';
  header?: ApolloMapHeader | null;
  includeEditorMeta?: boolean;
}
```

`currentExportContext()` builds the export context from `useMapStore` / `useApolloMapStore` (entities, `projString`, `baseMapSource`, `header`, `includeEditorMeta`). If there is neither import context nor exportable Apollo elements, it sets the `editor.mapIO.error.nothingToExport` error and returns without opening a save dialog.

## Flow

```mermaid
sequenceDiagram
  participant UI as MenuBar / Command Palette
  participant mapIO as src/application/mapIO.ts
  participant Bridge as apolloIOBridge
  participant Worker as apolloIO.worker
  participant Adapter as proto/adapter.ts
  participant Codec as proto/binCodec.ts
  participant File as Browser download

  UI->>mapIO: exportApolloBin()
  mapIO->>mapIO: currentExportContext()
  mapIO->>mapIO: beginTask('apollo-export')
  mapIO->>Bridge: exportBin(entities, projString, onProgress, options)
  Bridge->>Worker: BEGIN_EXPORT { format, baseMapSource, variant, projString, header, includeEditorMeta, total }
  Bridge->>Worker: EXPORT_ENTITIES_CHUNK × N (2000/chunk)
  Bridge->>Worker: FINISH_EXPORT
  Worker->>Worker: entitiesToApolloMap(baseMap, entities)
  Worker->>Worker: applyBlankHeaderPatch / applyHeaderPatch
  Worker->>Worker: delete editor_meta or writeEntitySourcesToEditorMeta
  Worker->>Adapter: apolloMapFromLonLat(merged, projString)
  Worker->>Worker: writeExportedProjectionHeader + bounds (when projection changed)
  Worker->>Codec: encodeMapBin(enuMap)
  Codec-->>Worker: Uint8Array
  Worker-->>Bridge: EXPORT_BIN_RESULT (transferable)
  Bridge-->>mapIO: Uint8Array
  mapIO->>File: downloadBlob(blob, suggestedFilename)
  mapIO->>mapIO: endTask('apollo-export')
```

### Worker `runExport` points

1. **Base map selection**: `resolveBaseMap(baseMapSource, projString)` returns `{ baseMap, shouldCacheBlankMap }`. `baseMapSource === 'cached'` requires the worker to have the imported lon/lat raw map cached (established by import completion); otherwise it throws `No imported Apollo map is cached in the IO worker.` `blank` uses a blank Apollo Map (`shouldCacheBlankMap === true`).
2. **Entity merge**: `entitiesToApolloMap(baseMap, entities)` writes editable entities back into the Apollo Map.
3. **Header patch** (shared field table in [io/header-patch](./io/header-patch.md)):
   - Blank base (`shouldCacheBlankMap`): `applyBlankHeaderPatch(merged, header)` replaces the header exactly with only fields explicitly set in the metadata form, without fabricating projection or bounds;
   - Cached base (imported map): `applyHeaderPatch(merged, header)`; the patch passed by `mapIO` contains only text fields (`includeProjectionAndBounds: false`), while projection and bounds are maintained by the projection pipeline.
4. **`editor_meta`**: when `includeEditorMeta === false`, deletes `merged.editor_meta`; otherwise `writeEntitySourcesToEditorMeta(merged, entities)` writes entity source semantics and `_userOverrides`.
5. **Projection**: `apolloMapFromLonLat(merged, projString)` converts back to ENU coordinates in the target CRS.
6. **Header projection writeback**:
   - Blank base: the header was already written exactly on `merged`; it is not modified after projection, `projection.proj` is not written, and bounds are not recomputed (`projectionChanged` is computed only when `!shouldCacheBlankMap`). If the author did not declare a projection in the form (for example selected one only at export for coordinate conversion), the exported header stays without a projection;
   - Cached imported map: if the source header had no projection, was imported with the local-ENU default projection, and the export projection did not change, keeps it headerless (no projection/bounds injection); otherwise, when `projectionChanged`, writes `projection.proj` and recomputes bounds; when unchanged, preserves the imported header and unknown extension fields;
   - When `variant !== 'base'`, hands off to `exportDerivedVariant` (sim / routing), see [Export / Sim Map](./export-sim-map.md) and [Export / Routing Map](./export-routing-map.md).
7. **Encoding**: `encodeMapBin(enuMap)` or `encodeMapText(enuMap)`; the result returns through `EXPORT_BIN_RESULT` / `EXPORT_TEXT_RESULT` as transferable.

Exact header patch fields and blank-map semantics are in [io/header-patch](./io/header-patch.md); `editor_meta` structure is in [io/proto-editor-meta](./io/proto-editor-meta.md). After a successful `base` export, `mapIO` calls `rememberCreatedExport` for blank-base contexts (`isCreatedMap`: no `info`, `created`, or `opendrive`), writing `info` and the **existing header** (possibly `null`) back through `apolloMapStore.setImported`; it does not fabricate projection/bounds for a headerless export, and later exports reuse the declared header projection and finite bounds.

## Output filenames

`base` variants use `suggestedFilename(originalName, ext)`, shaped `<base>-YYYYMMDDHHmmss.<ext>`, keeping the original base name (minus `.bin / .txt / .pb.txt`) so re-exported maps remain distinguishable. `sim` / `routing` variants use fixed filenames (see their pages).

## Progress notifications

`apolloIOBridge` triggers `onProgress` while streaming entity chunks (2000 per batch):

```ts
{
  label: 'Exporting Apollo map',
  detail: 'Sending entities 4,000 / 12,345',
  progress: 0.05, // 0..1
}
```

The worker continues reporting merge/projection/encoding progress; `mapIO` writes `ApolloIOProgress` into `useTaskProgressStore.updateTask`. `useTaskProgressStore` shows the task badge only after `visibleAfterMs`, avoiding flicker on fast operations.

## Error paths

- Worker validation failure before export → `ERROR` message → `mapIO` catch → `setError(t('editor.mapIO.error.exportFailed', { message }))` and `console.error`;
- Worker cache empty when exporting an imported map → `No imported Apollo map is cached in the IO worker.`;
- Entity count received by `FINISH_EXPORT` does not match `total` → `Apollo export received X entities; expected Y.`;
- Request cancelled (`CANCEL_EXPORT` / `CLEAR`) → worker throws cancellation error, bridge rejects, caller ends the task;
- Browser download refusal via `downloadBlob`'s `<a>` trigger is rare.

## Related pages

- [io/map-io](./io/map-io.md) — export context and transaction boundaries
- [io/header-patch](./io/header-patch.md)
- [io/proto-editor-meta](./io/proto-editor-meta.md)
- [io/apollo-io-bridge](./io/apollo-io-bridge.md)
- [io/apollo-io-protocol](./io/apollo-io-protocol.md)
- [Export / Sim Map](./export-sim-map.md)
- [Export / Routing Map](./export-routing-map.md)
- [apolloMapStore](./store/apollo-map-store.md)
