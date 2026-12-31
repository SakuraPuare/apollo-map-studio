---
title: MapOutline
description: Read-only structural overview panel — per-Apollo-type counts, orphan / dangling-reference health checks, plus an embedded Apollo header metadata block.
---

# MapOutline

> Source:
>
> - `src/features/editor/components/panels/MapOutline.tsx`
> - `src/features/editor/components/panels/MapMetadataForm.tsx` (embedded at the bottom)

## Purpose & UX role

`MapOutline` is the **read-only summary** panel of the sidebar
(`activeTab === 'explorer'`). It lets the user audit a map quickly
before exporting. It does three things:

1. **Total entity count** — single header line `Total entities: N`.
2. **Apollo type breakdown** (17 types) — only types with N>0 are shown.
3. **Drawing primitive count** — `polyline / catmullRom / bezier / arc / rect / polygon` collapsed into one "Drawing Primitives · Total" row.
4. **Health checks**:
   - **Unparented Lanes** — lane has no `junctionId` and isn't listed in any RoadSection
   - **Dangling junction_id** — `lane.junctionId` / `road.junctionId` / `rsu.junctionId` references a junction that doesn't exist
5. **MapMetadataForm** (embedded at the bottom) — displays and edits `apollo.hdmap.Map.header`: text fields (version / date / district / generation / rev_major / rev_minor / vendor), `projection.proj`, numeric bounds (left / top / right / bottom), and the `Include editor metadata` export toggle.

The outline counts and health checks are **read-only**; entity mutations flow through other panels (LayerTree, Inspector), while header metadata is edited through the embedded `MapMetadataForm`.

## Props

`MapOutline` takes no props.

```ts
export function MapOutline(): JSX.Element;
```

## Internal state

| Hook                          | Purpose                                                                                        |
| ----------------------------- | ---------------------------------------------------------------------------------------------- |
| `useMapStore(s.entities)`     | Subscribes to the whole entity Map (its reference drives `useMemo`)                            |
| `useMemo(() => computeStats)` | Streams the entities into an `OutlineStats` object: apollo counts, drawing count, orphan count |

`computeStats` steps (`MapOutline.tsx:64-100`):

1. First pass — collect every lane id referenced by some RoadSection (`lanesInSection`).
2. Second pass — for each entity:
   - Drawing type → `drawingCount++`
   - Otherwise → `apolloCounts.set(type, n+1)`
   - For lane / road / rsu, run dangling-junction detection

## Side effects

None. This is a pure derived view.

## Render anatomy

```jsx
<div className="h-full overflow-y-auto p-3 text-xs text-zinc-300 font-mono">
  <div className="mb-3 pb-2 border-b border-white/10">
    <div className="text-[10px] uppercase tracking-widest text-zinc-500 mb-1">Map Outline</div>
    <div className="text-zinc-400">Total entities: <span className="text-cyan-400">{n}</span></div>
  </div>
  {hasAnything ? (
    <>
      <Section title="Apollo HD-Map">{/* per-type rows */}</Section>
      {drawingCount > 0 && <Section title="Drawing Primitives"><Row label="Total" /></Section>}
      <Section title="Health"><Row label="Unparented Lanes" warn={…} /><Row label="Dangling junction_id" warn={…} /></Section>
    </>
  ) : <div>No entities yet.</div>}
  <MapMetadataForm />
</div>
```

`Section` and `Row` are file-local helpers:

- `Section` — uppercase tiny-caps heading + `space-y-0.5` container.
- `Row` — `flex justify-between`; turns amber on `warn=true`, cyan otherwise.

## MapMetadataForm embed

The embedded `<MapMetadataForm />` reads `useApolloMapStore(s.header, s.info)` and exposes editable controls:

| Control / section                       | Testid / selector              | Availability / effect                                                                                                                                                                                                                                                                   |
| --------------------------------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source Info                             | —                              | Rendered only when `info` exists: filename, import time (`formatDateTime`), `info.projString`, and the **Edit** button (`metadata-edit-projection`) calling `switchMapProjection` to open [ProjPickerDialog](./proj-picker-dialog.md)                                                   |
| Header text fields                      | `metadata-header-<field>`      | Always editable: `version`, `date`, `district`, `generation`, `rev_major`, `rev_minor`, `vendor`; empty input deletes the field                                                                                                                                                         |
| Projection field                        | `metadata-header-projection`   | Rendered and editable only for blank maps (no `info`) and `source === 'created'`; hidden for `imported` / `opendrive`                                                                                                                                                                   |
| Bounds fields                           | `metadata-bounds-<field>`      | Editable numeric `left`, `top`, `right`, `bottom` for blank / `created` maps (supports intermediate drafts such as `-`, `116.`; finite values write immediately, empty deletes, non-finite drafts revert on blur); read-only summary with 6 decimal places for `imported` / `opendrive` |
| Editor Meta (`Include editor metadata`) | `metadata-include-editor-meta` | Inside Edit Header Info; bind `includeEditorMeta` / `setIncludeEditorMeta`; default checked, unchecking omits `editor_meta` on export                                                                                                                                                   |

Form layouts by `info` state:

| State                                        | Rendered sections                                                                                                                                                   |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No `info` (blank workspace)                  | NoMetadataNotice + Edit Header Info (7 text fields + projection) + editable Map Bounds                                                                              |
| `info.source === 'created'`                  | Source Info + Edit Header Info (8 fields incl. projection) + Edit Map Bounds + `editor_meta` toggle                                                                 |
| `info.source === 'imported'` / `'opendrive'` | Source Info + Edit Header Info (7 text fields only; no projection input) + read-only Map Bounds + `editor_meta` toggle; CRS changes use the Source Info Edit button |

- The form does not render duplicate read-only Header Info / Bounds display blocks; created-map fields show current values directly as editable inputs.
- **Blank and `created` maps**: header text fields, projection, and bounds populate the exported `header` exactly as entered; absent fields stay absent. A declared projection is used both to convert coordinates and as exported `Header.projection`.
- **Imported / OpenDRIVE maps**: the import/projection pipeline owns projection and bounds; the projection field is not rendered and bounds are read-only, and **Edit** (`switchMapProjection`) switches CRS. For these sources `updateHeaderField` ignores writes to `projection` and bounds at the store layer as well; text fields and `includeEditorMeta` still apply on export.
- Edits write to `apolloMapStore.header` through `updateHeaderField` / `setIncludeEditorMeta`; export extracts the patch through `pickEditableHeaderPatch` (see [io/header-patch](../io/header-patch.md)).

## Performance notes

- **Two O(N) passes**: `computeStats` walks the entity map twice. N is typically ≤ 1e4 and the cost is negligible.
- **`useMemo`** is keyed on the `entities` reference. The store sets `entities` to a new immutable Map; reference equality determines re-compute.
- **No selection subscription**: unlike `LayerTree`, `MapOutline` does not depend on the selected id, so selecting an entity does not re-render this panel.

## Known gaps

- Rows aren't clickable (a future PR could link a row to `SearchPanel`);
- "Total" does not honor layer visibility — hidden layers still count.

## Source map

| Concern           | File location                  |
| ----------------- | ------------------------------ |
| Component body    | `MapOutline.tsx:102-158`       |
| `computeStats`    | `MapOutline.tsx:64-100`        |
| `Section` helper  | `MapOutline.tsx:160-167`       |
| `Row` helper      | `MapOutline.tsx:169-176`       |
| Type constants    | `MapOutline.tsx:10-55`         |
| `MapMetadataForm` | `MapMetadataForm.tsx` (entire) |

## Cross-references

- [WorkspaceLayout](./workspace-layout.md) → SidebarPanel → MapOutline (`activeTab='explorer'`)
- [LayerTree](./layer-tree.md) — complementary, editable view
- [`apolloMapStore`](../store/apollo-map-store.md) — source of header / bounds / info and header edit actions
- [`mapStore`](../store/map-store.md) — source of entities
- [io/header-patch](../io/header-patch.md) — header patch extraction and blank/imported export semantics
