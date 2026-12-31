---
title: Inspector Panel
description: Field types, schema-driven forms, Lane / Road / Overlap / PNCJunction / Signal sub-forms, point and sample editors, validation rules, commit pipeline, and topology references in the Inspector panel.
---

# Inspector Panel

The Inspector is the property editor docked on the right side of the AMS workspace. Every field that is invisible on the map but critical for simulation (`type`, `turn`, `direction`, `speedLimit`, `boundaryType`, `predecessorIds`, …) is written here.

This page covers the shared Inspector framework for Apollo entity types, the `SchemaForm` auto-generation engine, the bespoke forms (Lane / Road / Overlap / PNCJunction / Signal), `_userOverrides` lock semantics, the commit loop into `mapStore`, and the numeric geometry editors.

## Overview

::: tip Summary
**Select an entity → form appears on the right → change a field → applied immediately.** There is no Save button: the form auto-commits on change. `Ctrl+Z` undoes.
:::

| Aspect       | Behavior                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------- |
| Trigger      | Click an entity on the map or in the Layer Tree                                                               |
| Data flow    | `mapStore.entities` → `formValuesFromEntity` → `react-hook-form` → `applyFormValuesToEntity` → `updateEntity` |
| Validation   | `zod` schema (`@/lib/schemas`) + `mode: 'onChange'`                                                           |
| Undo stack   | Everything goes through `mapStore.entities`, which is `zundo.partialize`d, so each commit pushes a snapshot   |
| Field “lock” | Edited fields are pinned in `_userOverrides`; geometry-driven derive rules skip them                          |

## UI tour

```
┌──────────────────────────────────────────┐
│  Inspector                               │  ← title bar
├──────────────────────────────────────────┤
│  Lane              ...AbCd123XyZ         │  ← entityType + short ID; ID is editable
├──────────────────────────────────────────┤
│  ▾ Attributes                            │  ← Section
│    Type            [CITY_DRIVING ▼]      │
│    Turn            [LEFT_TURN ▼]         │
│    Direction       [FORWARD ▼]           │
│    Speed Limit     [16.6   ] m/s         │
│    Speed Limit     [60     ] km/h        │
│    ID              lane_AbCd123XyZ       │  ← editable; rename cascades references
│  ▾ Boundaries                            │
│    Left Width      [1.75 ] m             │
│    Right Width     [1.75 ] m             │
│    L Boundary      [SOLID_WHITE ▼]       │
│    R Boundary      [DOTTED_WHITE ▼]      │
│    Length          12.43 m               │  ← read-only
│    L Virtual       No                    │
│    R Virtual       No                    │
│  ▾ Topology                              │
│    Junction        junc_…                │  ← LaneRef, click to jump
│    Predecessors    [lane_…] [lane_…]     │  ← LaneRefList
│    Successors      —                     │
│    L Neighbors fwd —                     │
│    Overlaps        [overlap_…]           │
│  ▾ Geometry                              │  ← centerline / boundary / samples editors
└──────────────────────────────────────────┘
```

## Mounting

Inspector is rendered by `InspectorPanelContent` in `WorkspaceLayout/lazyPanels.tsx`:

```ts
const selectedId = useSelector(actorRef, (s) => s.context.selectedEntityId);
const entity = useMapStore((s) => (selectedId ? s.entities.get(selectedId) : undefined));
```

- **No selection**: shows “Select an entity to view properties”. Map metadata (Header fields, projection, bounds, and the editor-metadata toggle) is edited through `MapMetadataForm` embedded in the [MapOutline](./activity-bar-and-panels.md) Explorer panel; see [Toolbox Downsampling and Bulk Entity Attributes](./map-downsampling-and-attributes.md).
- **Selected**: routes to `EntityForm` (`InspectorForms.tsx`) by `entity.entityType`.

### Entity → form routing table

| `entityType`                                                                                  | Component          | File                              | Family                   |
| --------------------------------------------------------------------------------------------- | ------------------ | --------------------------------- | ------------------------ |
| `lane`                                                                                        | `LaneForm`         | `InspectorForms/lane.tsx`         | Schema-driven            |
| `junction`                                                                                    | `JunctionForm`     | `InspectorForms/junction.tsx`     | Simple                   |
| `parkingSpace`                                                                                | `ParkingSpaceForm` | `InspectorForms/parkingSpace.tsx` | Simple                   |
| `signal`                                                                                      | `SignalForm`       | `InspectorForms/signal.tsx`       | Custom                   |
| `stopSign`                                                                                    | `StopSignForm`     | `InspectorForms/stopSign.tsx`     | Simple                   |
| `road`                                                                                        | `RoadForm`         | `InspectorForms/road.tsx`         | Custom / sections        |
| `pncJunction`                                                                                 | `PNCJunctionForm`  | `InspectorForms/pncJunction.tsx`  | Custom (nested array)    |
| `overlap`                                                                                     | `OverlapForm`      | `InspectorForms/overlap.tsx`      | Custom (objects/regions) |
| `area` / `barrierGate`                                                                        | matching `*Form`   | `InspectorForms/<entity>.tsx`     | Simple                   |
| `crosswalk` / `speedBump` / `yieldSign` / `clearArea` / `rsu` / `parkingLot` / `speedControl` | matching `*Form`   | `InspectorForms/readOnly.tsx`     | Simple + geometry        |
| Other (in-flight draw entity)                                                                 | `DrawingForm`      | `InspectorForms/DrawingForm.tsx`  | Drawing fallback         |

## Schema-driven forms (Lane example)

::: tip Why a schema?
Simple-field forms are data definitions: declare an `EntitySchema`, and `SchemaForm.tsx` renders it. Lane is the primary schema-driven form.
:::

### Schema shape

`EntitySchema<TEntity, TFormValues>` has four parts (`src/features/editor/components/panels/inspectorSchema.ts`):

```ts
interface EntitySchema<TEntity, TFormValues> {
  id: string;
  fields: ReadonlyArray<AnyFieldDef>; // editable
  readonly: ReadonlyArray<ReadOnlyDef>; // read-only
  validation: ZodType<TFormValues>; // zod
  sectionOrder: ReadonlyArray<string>; // section order
}
```

### Lane fields

| Field                                          | Type     | Section    | Range              | Adapter (read / write)                    | Notes                                                               |
| ---------------------------------------------- | -------- | ---------- | ------------------ | ----------------------------------------- | ------------------------------------------------------------------- |
| `type`                                         | enum     | Attributes | `LaneType`         | `e.type` ↔ `{ ...e, type: v }`            | Lane class                                                          |
| `turn`                                         | enum     | Attributes | `LaneTurn`         | same                                      | Turn type                                                           |
| `direction`                                    | enum     | Attributes | `LaneDirection`    | same                                      | Direction                                                           |
| `speedLimit`                                   | number   | Attributes | 0..50, step 0.5    | `e.speedLimit ?? 0`                       | m/s                                                                 |
| `speedLimitKmh`                                | number   | Attributes | 0..180, step 1     | `speedLimit * 3.6` ↔ `km/h / 3.6`         | km/h visual input; stored value remains m/s                         |
| `leftWidth`                                    | number   | Boundaries | 0.5..10, step 0.1  | `readLeftWidth` / `writeLeftWidth`        | Half-width — write applies uniformly to every sample                |
| `rightWidth`                                   | number   | Boundaries | 0.5..10, step 0.1  | same family                               |                                                                     |
| `leftBoundaryType`                             | enum     | Boundaries | `BoundaryLineType` | `e.leftBoundary.boundaryType[0].types[0]` | Write collapses to a single boundaryType segment                    |
| `rightBoundaryType`                            | enum     | Boundaries | same               | same                                      |                                                                     |
| `leftBoundaryEntries` / `rightBoundaryEntries` | text     | Boundaries | JSON entries       | full `boundaryType` list read/write       | Edits all boundary-type segments with their `s` offsets             |
| `leftVirtual` / `rightVirtual`                 | enum     | Boundaries | YES / NO           | `virtual` flag                            | Optional virtual boundary flag                                      |
| `ID`                                           | string   | Attributes | non-empty, unique  | `EntityIdField` → `renameEntity`          | Editable; rename cascades through all map references                |
| `Length` (RO)                                  | readonly | Boundaries | —                  | `e.length.toFixed(2)` m                   | Auto-derived                                                        |
| `Junction` (RO)                                | readonly | Topology   | —                  | renders `<LaneRef>`                       | Click to jump                                                       |
| `Predecessors` / `Successors`                  | readonly | Topology   | —                  | renders `<LaneRefList>`                   | Topology pred/succ                                                  |
| `L/R Neighbors (fwd/rev)`                      | readonly | Topology   | —                  | `LaneRefList`                             | Adjacent lanes                                                      |
| `Self-Reverse`                                 | readonly | Topology   | —                  | `LaneRefList`                             | Self-reverse lanes                                                  |
| `Overlaps`                                     | editable | Topology   | comma/space IDs    | `OverlapIdsField`                         | Editable `overlapIds` list; also rendered as chips where applicable |

### Commit flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as react-hook-form
    participant S as SchemaForm
    participant M as mapStore (Zustand)
    participant Z as zundo (history)

    U->>F: type or click
    F->>F: validate (zod onChange)
    alt invalid
      F-->>U: red border, formState.isValid=false
    else valid
      F->>S: watch fires
      S->>S: shouldPersistForm(diff) ?
      alt diff empty
        S-->>F: short-circuit, break the loop
      else diff non-empty
        S->>M: applyFormValuesToEntity → updateEntity(id, next)
        M->>Z: snapshot
        Z-->>M: stack push
        M-->>S: store update
        S->>S: re-seed via diffFormAgainstEntity
      end
    end
```

::: warning Validation-gate contract
`SchemaForm` must keep `mode: 'onChange'` and the `shouldPersistForm` diff guard: without the diff guard, store updates re-trigger the form watch and can explode the undo stack. Regression tests live in `src/features/editor/components/panels/__tests__/InspectorForms.test.ts` and `src/hooks/__tests__/undoCancel.test.ts`.
:::

### `_userOverrides` field lock

When a user changes a field through Inspector, `applyFormValuesToEntity` (`src/features/editor/components/panels/inspectorSchema.ts`) writes the field's `overridesPaths` (default: the field name) into `entity._userOverrides`. Subsequent geometry-driven derive (e.g. `core/elements/derive`) **skips** any rule whose `owns` intersects the override set — this is how a manual value survives auto-recomputation.

| Action                                                   | `_userOverrides`                              |
| -------------------------------------------------------- | --------------------------------------------- |
| Edit `leftWidth` 1.75 → 1.95                             | adds `'leftWidth'`                            |
| Drag a control point (auto derive recomputes length)     | unaffected — derive skips                     |
| User “resets” by editing 1.95 back to 1.75 (read-stable) | no change — `prevValue===newValue` so no mark |

## Geometry point, boundary, and sample editors

`MapGeometryPointsEditor` (`geometryPointsEditor.tsx` + `geometryPointsModel.ts`) is shared by lane, polygon, and line forms:

- Numeric X/Y point editing and vertex add/remove (`GeometryPointsEditor`) for the entity's primary geometry: lane centerline, polyline/polygon points, etc.
- For `lane`, additional `LaneBoundarySideEditor` sections for the left and right boundary curves and `LaneSamplesEditor` with four width-profile editors: `leftSamples` (`lane-samples-left`), `rightSamples` (`lane-samples-right`), `leftRoadSamples` (`lane-samples-left-road`), and `rightRoadSamples` (`lane-samples-right-road`), each with per-sample `s` / `width` editing and add/remove.
- `CurveListEditor` edits lists of curves (for example signal stop lines, yieldSign / barrierGate stop lines, speedBump position curves) with per-curve point editing and curve add/remove.
- `OverlapIdsField` provides an editable comma/whitespace-separated `overlapIds` field for entities that carry overlap references.

Boundary types, virtual flags, and sample profiles are also writable in bulk through the Toolbox **Entity attributes…** dialog; see [Toolbox Downsampling and Bulk Entity Attributes](./map-downsampling-and-attributes.md).

## Road form (`road.tsx`)

`RoadForm` edits:

- `type` (road class) and `junctionId`;
- Sections list: add/remove sections, edit section IDs, add/remove/edit each section's `laneIds`;
- Per-section road boundary: add/remove the outer boundary and holes, add/remove edges, and set each edge's `type` (`UNKNOWN` / `NORMAL` / `LEFT_BOUNDARY` / `RIGHT_BOUNDARY`).

Boundary edits and `laneIds` renames are authored data: they write through `applyEntitiesAsync(..., { preserveDerived: true })` so road-boundary reconcile does not overwrite the edited outer/hole edges.

## Overlap form (`overlap.tsx`)

`OverlapForm` provides editable object and region lists plus pin controls:

| Control                | Effect                                                                                                                              |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Participants / Objects | Add/remove participants; edit object type, object ID, `startS` / `endS`, `isMerge`, and `regionOverlapId`                           |
| Region Overlaps        | Add/remove regions; edit region IDs, add/remove polygons, and edit polygon points numerically                                       |
| Lane × Lane pin        | Freeze the merge semantics of one lane in the overlap (`objects.<i>.laneOverlapInfo.isMerge`); click the “pinned ×” chip to release |
| Region polygon pin     | Freeze the region polygons and ID references (`regionOverlaps`); click the “pinned ×” chip to release                               |

After pinning, `core/elements/overlap/reconcile.ts` does not recompute those values on subsequent geometry edits.

## Signal form (`signal.tsx`)

`SignalForm` edits `type`, `signInfo`, `subsignals` (per-subsignal ID, type, and `location` X/Y/Z), `overlapIds`, boundary/stop line geometry, and provides **Regenerate from stop line** to re-derive signal geometry.

## PNCJunction form (`pncJunction.tsx`)

PNCJunction encodes Apollo planning's **passage groups** — a three-level array tree of `Group → Passage → (Lane / Signal / StopSign / YieldSign)`. `PNCJunctionForm` provides:

- Passage group header with editable group ID and remove button;
- “Add Passage” per group and editable passage ID;
- `type` selector (`UNKNOWN_PASSAGE` / `ENTRANCE` / `EXIT`) per passage;
- `IdMultiSelect` for related-entity references, enumerating valid IDs at runtime so dangling refs cannot be introduced here.

## Simple and geometry-capable forms

- `StopSignForm`, `JunctionForm`, `ParkingSpaceForm`, `AreaForm`, and `BarrierGateForm` provide their type/heading/name fields, editable overlapIds, and geometry point editors (`barrierGate` also has stopLine curve lists).
- `CrosswalkForm`, `SpeedBumpForm`, `YieldSignForm`, `ClearAreaForm`, `RSUForm`, `ParkingLotForm`, and `SpeedControlForm` live in `readOnly.tsx` but expose editable ID, overlapIds, and geometry point/curve editors; `RSUForm` edits `junctionId`, and `SpeedControlForm` edits `name` and `speedLimit`.
- `DrawingForm` is the read-only fallback for in-flight drawing primitives.

## Map Metadata form

The Map Metadata form is embedded in `MapOutline` (the Explorer sidebar panel), not in the Inspector. It exposes:

- Header text fields (`metadata-header-<field>`): `version`, `date`, `district`, `generation`, `rev_major`, `rev_minor`, `vendor`;
- Projection field (`metadata-header-projection`) and bounds fields (`metadata-bounds-<field>`): editable for blank (no `info`) and `created` maps; hidden projection and read-only bounds for `imported` / `opendrive` maps, where **Edit** (`metadata-edit-projection`) switches CRS;
- `Include editor metadata` checkbox (`metadata-include-editor-meta`).

Blank/created and imported/OpenDRIVE header export semantics are documented in [Toolbox Downsampling and Bulk Entity Attributes](./map-downsampling-and-attributes.md) and [io/header-patch](/en/api/io/header-patch).

## Lane reference controls

`<LaneRef id={id} />` and `<LaneRefList ids={ids} />` come from `src/features/editor/components/panels/LaneRefList.tsx`:

- Render short ID (first 8 / last 6 chars).
- Hover shows the full ID.
- Click triggers `selectEntity(id)` and recenters the viewport.

| Field                         | Control       | Behavior         |
| ----------------------------- | ------------- | ---------------- |
| `junctionId` (string \| null) | `LaneRef`     | Single jump      |
| `predecessorIds` and friends  | `LaneRefList` | Multi-chip jumps |
| `overlapIds`                  | `LaneRefList` | Same             |

## Validation

All validation goes through zod (`@/lib/schemas`). `SchemaForm` uses `mode: 'onChange'`: every keystroke re-validates and updates `formState.isValid`. On failure:

- Input gets a red border (Tailwind `border-rose-500`).
- Invalid values are not persisted: react-hook-form drops invalid values from the watch payload.

| Field                      | Zod rule                      | Failure message        |
| -------------------------- | ----------------------------- | ---------------------- |
| `speedLimit`               | `z.number().min(0).max(50)`   | "Speed must be 0–50"   |
| `leftWidth` / `rightWidth` | `z.number().min(0.5).max(10)` | "Width must be 0.5–10" |
| `type`                     | `z.enum(LANE_TYPES)`          | "Invalid type"         |

## Persistence

The Inspector itself **does not write `localStorage`**. All edits flow through `mapStore.updateEntity` into the in-memory `Map<id, MapEntity>` managed by zundo; persistence is the [Export](./export.md) pipeline's job.

## Steps

1. Click an entity on the map or in the Layer Tree. `editorMachine.context.selectedEntityId` updates.
2. The Inspector swaps to the matching form.
3. Edit any field:
   - **Number** — drag the spinner or type.
   - **Enum** — keyboard `↓ ↑` to browse, `Enter` to commit.
   - **ID** — edit and press `Enter` or blur; renaming cascades references.
4. Leaving the field (`blur`) or the next keystroke fires `watch`.
5. Data syncs to `mapStore` and pushes a zundo snapshot. `Ctrl+Z` rewinds.
6. For PNCJunction / Overlap / Road / Lane geometry, use the section-specific editors (passage groups, object/region lists, point editors, samples).

## Troubleshooting

| Symptom                                              | Likely cause                                        | Fix                                                                                                                        |
| ---------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Field reverts after editing                          | Some derive rule overwrote it                       | Inspect `_userOverrides` in devtools; if missing, add `overridesPaths` to the field def in `inspectorSchema.ts`            |
| Red border, no commit                                | zod validation failed                               | Check ranges (speed > 50, width > 10, …)                                                                                   |
| Topology LaneRef shows “unknown id”                  | Referenced entity was deleted or lost on import     | Use [Search Panel](./activity-bar-and-panels.md#search) to find the ID; remove dangling refs per [Topology](./topology.md) |
| “pinned ×” cannot release                            | Stale `_userOverrides` entry                        | Re-select and click again; if still stuck, restart the session                                                             |
| Form briefly flashes old data after switching entity | Race between `methods.reset` and `watch` on id swap | Handled by `useEntityForm` on `entity.id` reset; report if it recurs                                                       |

## Source

- `src/features/editor/components/panels/SchemaForm.tsx` — generic schema-driven form
- `src/features/editor/components/panels/InspectorForms.tsx` — `EntityForm` router
- `src/features/editor/components/panels/InspectorForms/lane.tsx` — Lane (SchemaForm + overlap/samples/geometry)
- `src/features/editor/components/panels/InspectorForms/road.tsx` + `roadFormModel.ts` — road sections and boundaries
- `src/features/editor/components/panels/InspectorForms/overlap.tsx` + `overlapModel.ts` — overlap objects, regions, and pins
- `src/features/editor/components/panels/InspectorForms/signal.tsx` + `signalFormModel.ts` — signals and subsignals
- `src/features/editor/components/panels/InspectorForms/geometryPointsEditor.tsx` + `geometryPointsModel.ts` — point/curve/sample editors
- `src/features/editor/components/panels/InspectorForms/pncJunction.tsx` — passage groups
- `src/features/editor/components/panels/InspectorForms/entityIdField.tsx` — editable ID field with rename cascade
- `src/features/editor/components/panels/InspectorForms/<entity>.tsx` — simple hand-written entity forms
- `src/features/editor/components/panels/InspectorForms/readOnly.tsx` — simple summary forms with geometry editors
- `src/features/editor/components/panels/InspectorForms/formSync.ts` — hand-written form sync hook
- `src/features/editor/components/panels/inspectorSchema.ts` — `LaneInspectorSchema` and form conversion helpers
- `src/utils/schemas.ts` — zod schemas
- `src/features/editor/components/panels/LaneRefList.tsx` — `LaneRef` / `LaneRefList`

## Section glossary

| Section         | Appears in                      | Meaning                                                                                |
| --------------- | ------------------------------- | -------------------------------------------------------------------------------------- |
| Attributes      | all                             | Scalar fields (type / turn / direction / speedLimit / id)                              |
| Boundaries      | lane                            | Half-width + boundary types + virtual flags + length                                   |
| Topology        | lane / road                     | Topology refs (pred/succ/neighbors/junction/overlap)                                   |
| Geometry        | lane / polygon / line forms     | Control points / polygon vertices / curve points / width samples                       |
| Sections        | road                            | Road sections, laneIds, and outer/hole boundary edges                                  |
| Participants    | overlap                         | objects[] listing with lane overlap info                                               |
| Region Overlaps | overlap                         | Region IDs, polygons, and pin state                                                    |
| Passage Groups  | pncJunction                     | Nested passage tree                                                                    |
| Map Metadata    | Explorer sidebar (`MapOutline`) | Header fields / projection / bounds (editable per map source) / editor metadata toggle |

## Schema vs custom

| Form type                                                        | Fits               | Pros                  | Cons                                     |
| ---------------------------------------------------------------- | ------------------ | --------------------- | ---------------------------------------- |
| SchemaForm (Lane)                                                | Scalar-heavy       | Data-driven, zero JSX | Hard with nested arrays / custom widgets |
| Custom (Road / Overlap / Signal / PNCJunction)                   | Structured widgets | Flexible              | More JSX                                 |
| Simple (Junction / ParkingSpace / Area / BarrierGate / StopSign) | Few fields         | Quick to author       | Use SchemaForm once it grows             |
| Drawing fallback                                                 | While drawing      | Display only          | Not writable                             |

## react-hook-form contract

| Setting         | Value                                  | Required?                                          |
| --------------- | -------------------------------------- | -------------------------------------------------- |
| `mode`          | `'onChange'`                           | Required; validation-gate regression depends on it |
| `defaultValues` | `formValuesFromEntity(schema, entity)` | Required                                           |
| `resolver`      | `zodResolverZ4(schema.validation)`     | Required                                           |
| `keepDirty` etc | default                                | Adjustable                                         |

## See also

- [Map Elements](./map-elements.md) — semantics of fields per entity type
- [Layer Tree](./layer-tree.md) — selecting from the tree
- [Topology](./topology.md) — meaning of `predecessorIds` / `successorIds`
- [Editing & Snapping](./editing-and-snapping.md) — derive vs override interaction during drag
- [Settings](./settings.md) — `historyLimit` and undo depth
- [Drawing Lanes](./drawing-lanes.md) — where draw-time defaults come from
- [Toolbox Downsampling and Bulk Entity Attributes](./map-downsampling-and-attributes.md) — bulk attribute sheets, metadata form, and Inspector coverage overview
