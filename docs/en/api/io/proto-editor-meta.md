---
title: io / proto-editor-meta
description: src/io/proto/editorMeta.ts — read/write apollo.hdmap.Map.editor_meta, persist entity geometry sources and overrides, and honor the includeEditorMeta export toggle.
---

# io / proto-editor-meta

`src/io/proto/editorMeta.ts` reads and writes `editor_meta` (field number 1000) on the Apollo Map. This is an editor-only extension that persists editor semantics: entity geometry sources (draw-tool parameters), render geometry kind (LineString / Polygon), and user-pinned field paths (`_userOverrides`). Apollo runtime ignores the field, but proto2's unknown-field preservation keeps it across round-trips, so the same `.bin` can be consumed by both Apollo and the editor.

## Public symbols

```ts
export type EditorGeometryKind = 'LINESTRING' | 'POLYGON';

export interface EditorMeta {
  /** Schema revision; bump on non-additive changes. */
  version: number;
  /** Per-entity overrides keyed by `<entityType>:<id>`. */
  entity: Record<string, EditorEntityMeta>;
}

export const EDITOR_META_VERSION = 1;

export function readEditorMeta(rawMap: Record<string, unknown>): EditorMeta;
export function writeEditorMeta(rawMap: Record<string, unknown>, meta: EditorMeta): void;
export function entityKey(entityType: string, id: string): string;

export function writeEntitySourcesToEditorMeta(
  rawMap: Record<string, unknown>,
  entities: readonly MapEntity[],
): void;

export function hydrateEntitySourcesFromEditorMeta(
  rawMap: Record<string, unknown>,
  entities: readonly MapEntity[],
): MapEntity[];
```

`EditorEntityMeta` fields:

| Field            | Type                                                                      | Description                                                           |
| ---------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `geometryKind`   | `'LINESTRING' \| 'POLYGON'`                                               | Forces the editor to render points as a polyline or closed polygon    |
| `geometrySource` | `SourceDrawInfo \| { drawTool: 'drawRotatedRect'; rect: SourceRectInfo }` | Restores draw-tool handles (Bezier / Arc / CatmullRom / rotated rect) |
| `userOverrides`  | `string[]`                                                                | Field paths pinned by the user in the Inspector                       |

## Wire format

Uses snake_case + numeric enums on the wire (matching `keepCase: true`):

```proto
message EditorMeta {
  optional uint32 version = 1;
  map<string, EditorEntityMeta> entity = 2;
}
message EditorEntityMeta {
  optional EditorGeometryKind geometry_kind = 1;
  optional GeometrySource geometry_source = 2;
  repeated string user_overrides = 3;
}
enum EditorGeometryKind {
  EDITOR_GEOMETRY_KIND_UNSPECIFIED = 0;
  LINESTRING = 1;
  POLYGON = 2;
}
```

`readEditorMeta` / `writeEditorMeta` translate between snake_case + numeric enums on the wire and camelCase + string enums inside the editor.

## `readEditorMeta(rawMap)`

- When `rawMap.editor_meta` is missing, returns `{ version: EDITOR_META_VERSION, entity: {} }`;
- `entity` keys are `entityType:id`;
- Decodes the `geometry_kind` numeric enum (unknown values ignored), `geometry_source` (draw tool / rect / bezier / arc / catmull_rom), and `user_overrides`.

## `writeEditorMeta(rawMap, meta)`

- Filters out empty `EditorEntityMeta` entries;
- **Preserves field presence**: if the resulting `entity` is empty and the source map originally had no `editor_meta`, deletes `rawMap.editor_meta` (an unedited imported map stays byte-identical without introducing an empty block); if the source map already had `editor_meta` (even empty), keeps it and writes `version`;
- Does not emit `geometry_kind: 0` when `geometryKind` is unspecified, preserving wire fidelity.

## `writeEntitySourcesToEditorMeta(rawMap, entities)`

Called on export (`includeEditorMeta !== false`):

1. Reads existing `editor_meta` and first clears `geometrySource` and `userOverrides` on all entities;
2. Collects per entity:
   - `collectGeometrySource(entity)`: extracts draw-tool parameters from `_sourceRect` / `_source`;
   - `collectUserOverrides(entity)`: deduplicates, filters empty strings, and **excludes the runtime sentinel** `LANE_TOPOLOGY_OVERRIDE_PATH` (used only to pin authored lane topology for this run, and must not be written to `editor_meta`);
3. Writes `meta.entity[entityKey(...)]` (preserving existing `geometryKind` and other fields).

`hydrateEntitySourcesFromEditorMeta(rawMap, entities)` is called on import:

- Matches `editor_meta.entity` by `entityType:id`;
- Restores `_sourceRect` / `_source` (guarded by `canHydrateSourceRect` / `canHydrateSourceDraw` for entity types);
- Restores `_userOverrides` only for `lane` / `parkingSpace` (`overlap` overrides are handled by the overlap entity itself).

## `entityKey(entityType, id)`

```ts
return `${entityType}:${id}`;
```

Prevents collisions between different entity types sharing an id.

## `includeEditorMeta` export toggle

`apolloMapStore.includeEditorMeta` (default `true`) is controlled by the `metadata-include-editor-meta` checkbox in [MapMetadataForm](../components/map-outline.md) and passed through `mapIO` as `BEGIN_EXPORT.includeEditorMeta`:

- `true` (default): the worker calls `writeEntitySourcesToEditorMeta(merged, entities)` to write entity sources and overrides;
- `false`: the worker deletes `merged.editor_meta` directly and does not write entity sources, for delivering files without editor-private metadata to Apollo tooling.

## Typical workflow

```mermaid
sequenceDiagram
  participant App as Editor
  participant Map as raw Apollo Map
  participant Meta as editorMeta.ts

  App->>Meta: hydrateEntitySourcesFromEditorMeta(map, entities)
  Meta-->>App: entities with _source / _sourceRect / _userOverrides

  App->>Meta: writeEntitySourcesToEditorMeta(map, entities)
  Meta->>Map: rawMap.editor_meta = wire
  App->>App: encodeMapBin(map) → file
```

## Limitations

- `EDITOR_META_VERSION` is currently `1`; adding non-additive fields requires bumping the version and providing forward-compatible handling;
- Apollo runtime does not read the field; it can be ignored when running in the Apollo simulator;
- `geometryKind` and `geometrySource` apply only to entity types with drawable/restorable handles; other types ignore them.

## Related pages

- [io/header-patch](./header-patch.md)
- [Export / Base Map](../export-base-map.md)
- [Import / Apollo Base Map](../import-parse-base-map.md)
- [apolloMapStore](../store/apollo-map-store.md)
- [MapOutline / MapMetadataForm](../components/map-outline.md)
