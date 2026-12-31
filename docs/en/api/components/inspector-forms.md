---
title: InspectorForms
description: Entity-detail form dispatcher — routes to 17 Apollo form variants (Lane / Road / Signal / PNCJunction / Overlap …); Lane uses the generic SchemaForm, while PNCJunction and Overlap have bespoke editors.
---

# InspectorForms

> Source:
>
> - `src/features/editor/components/panels/InspectorForms.tsx` (dispatcher + re-exports)
> - `src/features/editor/components/panels/InspectorForms/lane.tsx` (Lane → SchemaForm wrapper)
> - `src/features/editor/components/panels/InspectorForms/pncJunction.tsx` (bespoke)
> - `src/features/editor/components/panels/InspectorForms/overlap.tsx` (bespoke + override pinning)
> - `src/features/editor/components/panels/InspectorForms/<entity>.tsx` (simple hand-written forms)
> - `src/features/editor/components/panels/InspectorForms/readOnly.tsx` (summary and geometry-edit forms)
> - `src/features/editor/components/panels/InspectorForms/formSync.ts` (hand-written form sync hook)
> - `src/features/editor/components/panels/InspectorForms/DrawingForm.tsx` (fallback for drawing primitives)
> - `src/features/editor/components/panels/InspectorForms/resolver.ts` (zod resolver helper)
> - `src/features/editor/components/panels/SchemaForm.tsx` (schema-driven generic form)

## Purpose & UX role

`InspectorForms` powers the form view inside the Inspector panel (the right Dockview panel) when an entity is selected. It comprises:

1. **EntityForm dispatcher** — switches on `entity.entityType` to the right form.
2. **17 entity form variants** (the full Apollo set) + DrawingForm fallback (polyline / bezier / arc …).
3. **SchemaForm** — a generic schema-driven form. Today only `LaneForm` consumes it; future entities can opt in.
4. **Bespoke editors**: `PNCJunctionForm` (passage groups) and `OverlapForm` (per-lane is_merge + region polygon override pinning).

The entire form subsystem is shaped by the **R2 anti-corruption layer**: schema validation and entity↔form conversion route through `@/types/inspectorSchema` + `@/lib/schemas`. Proto types never appear inside form components directly.

## Composition tree

```mermaid
flowchart TB
  EF[EntityForm dispatcher]
  EF -->|lane| LF[LaneForm \(SchemaForm\)]
  EF -->|junction / parkingSpace / signal / stopSign / road / area / barrierGate| HW[entity-specific forms]
  EF -->|crosswalk / speedBump / yieldSign / clearArea / rsu| RO[readOnly.tsx]
  EF -->|pncJunction| PNC[PNCJunctionForm]
  EF -->|overlap| OV[OverlapForm]
  EF -->|polyline / bezier / arc / rect / polygon / catmullRom| DF[DrawingForm \(fallback\)]
  HW --> Sync[formSync.ts]
  LF --> SF[SchemaForm]
  SF --> Hook[react-hook-form + zodResolver]
  SF --> Adapter["entity ↔ form via formValuesFromEntity / applyFormValuesToEntity"]
```

## EntityForm dispatcher

```ts
export function EntityForm({ entity }: { entity: MapEntity }): JSX.Element;
```

| Prop     | Type        | Default | Description                                                |
| -------- | ----------- | ------- | ---------------------------------------------------------- |
| `entity` | `MapEntity` | —       | Currently selected entity; dispatch on `entity.entityType` |

`switch` table (`InspectorForms.tsx:46-80`):

| `entityType`                                            | Form component                                                                    |
| ------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `lane`                                                  | `LaneForm` (→ `SchemaForm`)                                                       |
| `junction`                                              | `JunctionForm` (`junction.tsx`)                                                   |
| `parkingSpace`                                          | `ParkingSpaceForm` (`parkingSpace.tsx`)                                           |
| `signal`                                                | `SignalForm` (`signal.tsx`)                                                       |
| `stopSign`                                              | `StopSignForm` (`stopSign.tsx`)                                                   |
| `road`                                                  | `RoadForm` (`road.tsx`)                                                           |
| `pncJunction`                                           | `PNCJunctionForm` (`pncJunction.tsx`)                                             |
| `overlap`                                               | `OverlapForm` (`overlap.tsx`)                                                     |
| `area`                                                  | `AreaForm` (`area.tsx`)                                                           |
| `barrierGate`                                           | `BarrierGateForm` (`barrierGate.tsx`)                                             |
| `crosswalk`                                             | `CrosswalkForm` (summary + geometry editor, `readOnly.tsx`)                       |
| `speedBump`                                             | `SpeedBumpForm` (summary + position curve editor, `readOnly.tsx`)                 |
| `yieldSign`                                             | `YieldSignForm` (summary + stopLines editor, `readOnly.tsx`)                      |
| `clearArea`                                             | `ClearAreaForm` (summary + geometry editor, `readOnly.tsx`)                       |
| `rsu`                                                   | `RSUForm` (summary + editable `junctionId`/overlapIds, `readOnly.tsx`)            |
| `speedControl` / `parkingLot`                           | `SpeedControlForm` / `ParkingLotForm` (summary + geometry editor, `readOnly.tsx`) |
| any other (polyline/bezier/arc/rect/polygon/catmullRom) | `DrawingForm` (fallback)                                                          |

## SchemaForm (generic)

`SchemaForm<TEntity, TFormValues>` is the schema-driven form. Given an `EntitySchema<TEntity, TFormValues>`, it:

1. Seeds the default values via `formValuesFromEntity(schema, entity)`.
2. Uses `react-hook-form` with `zodResolver(schema.validation)` and **`mode: 'onChange'`** (R1 validation gate, see the long comment block at the top of the source file).
3. **Re-seeds** only on `entity.id` change — guards against the form's own watch callback clobbering the field the user is typing into.
4. **Same-id drift sync** via `diffFormAgainstEntity` cherry-picks — undo/redo / canvas drag changes one field, only that field is refreshed.
5. **Persistence** via `methods.watch(...)`: `shouldPersistForm` is the dedupe gate that breaks the death loop, then calls `applyFormValuesToEntity` + `mapStore.updateEntity`.
6. **Rendering** is grouped by `schema.sectionOrder`; editable fields render before read-only rows inside each section.

```ts
interface SchemaFormProps<TEntity extends MapEntity, TFormValues extends FieldValues> {
  schema: EntitySchema<TEntity, TFormValues>;
  entity: TEntity;
}
```

`renderField` (`SchemaForm.tsx:140-166`) supports two `kind`s:

- `number` → `<Input type="number" min/max/step />`
- `enum` → `<Select options enumCategory />`

## LaneForm

```ts
export function LaneForm({ entity }: { entity: LaneEntity }): JSX.Element;
```

Wraps `<SchemaForm schema={LaneInspectorSchema} entity={entity} />`. It also re-exports three helpers:

```ts
laneFormValuesFromEntity(entity); // for useDrawCommit / tests
diffLaneFormAgainstEntity(form, entity);
shouldPersistLaneForm(form, entity);
```

## Simple hand-written forms and summary/geometry-edit forms

Simple hand-written forms live in `InspectorForms/<entity>.tsx`. Each follows the same template:

1. `formValuesFrom<Entity>(entity)` projects the entity into form values.
2. `useForm<…>({ resolver: zodResolverZ4(schema), mode: 'onChange', defaultValues })`.
3. `useEntityFormSync(entity, methods, formValuesFrom<Entity>)` handles id-swap reset and same-id drift sync.
4. `methods.watch(...)` keeps only the real store-write rule, dedupes, then calls `updateEntity`.

Forms in `readOnly.tsx` (`CrosswalkForm` / `SpeedBumpForm` / `YieldSignForm` / `ClearAreaForm` / `RSUForm` / `ParkingLotForm` / `SpeedControlForm`) still display read-only attributes as summary rows, but expose ID editing (`EntityIdField`), `overlapIds` editing (`OverlapIdsField`), and the corresponding geometry editor (`MapGeometryPointsEditor` / `CurveListEditor`) where applicable. `RSUForm` edits `junctionId`; `SpeedControlForm` edits `name` and `speedLimit`.

`SignalForm` is a special case: in addition to a `type` enum + a `signInfo` checkbox group, it edits `subsignals` inline (ID, type, and location X/Y/Z), edits stop-line/boundary curves, and exposes a "Regenerate from stop line" button — the latter calls `regenerateSignalGeometry`.

### Lane, Road, and shared geometry editors

- `LaneForm` renders `SchemaForm` plus `OverlapIdsField` and `MapGeometryPointsEditor`. The geometry editor provides numeric centerline points, left/right boundary curve point editors, and four width-sample editors (`leftSamples`, `rightSamples`, `leftRoadSamples`, `rightRoadSamples`). Boundary-type entries and virtual flags are schema fields.
- `RoadForm` edits sections (add/remove, section ID, lane ID list), `junctionId`, and road-boundary outer/hole edges and edge types; boundary and `laneIds` edits write through `applyEntitiesAsync(..., { preserveDerived: true })`.
- `EntityIdField` edits any entity ID; commit renames through `mapStore.renameEntity` and cascades references in one undo step.
- `OverlapIdsField` provides an editable comma/whitespace-separated `overlapIds` input.

For user-facing behavior see [Inspector Panel](/en/guide/inspector).

## PNCJunctionForm (bespoke)

PNC junctions are topologically special: nested two-level structure `passageGroups[].passages[]`, where each passage references multiple `lane / signal / stopSign / yieldSign` ids. `pncJunction.tsx` provides:

- `IdMultiSelect`: multi-select dropdown + selected-id pills (with `×` to remove).
- `PassageBlock`: edit card for one passage (type select + four id multi-selects).
- Top-level: add/remove passage group, add passage to a group.

Sub-IDs are minted via `nextSubId(SUB_PREFIX.passage, …)` / `nextSubId(SUB_PREFIX.passageGroup, …)`. Every edit calls `updateEntity(id, next)` synchronously.

## OverlapForm (bespoke + override pinning)

`overlap.tsx` provides editable Participants (object list with type, object ID, `startS` / `endS` / `isMerge` / `regionOverlapId`), editable Region Overlaps (region IDs, polygons with numeric point editing), and two "pin" mechanisms:

1. **`is_merge` pin**: in lane × lane overlaps, when the user toggles `is_merge` in the UI, the path `objects.<i>.laneOverlapInfo.isMerge` is appended to `entity._userOverrides`. The next reconcile run will not overwrite it.
2. **`regionOverlaps` pin**: `entity._userOverrides += 'regionOverlaps'` freezes the region polygon list and the related `regionOverlapId` references.

`withOverride` / `clearOverride` are pure functions (exported for tests). The UI renders:

- "Lane × Lane Semantics" — one row per lane object with a checkbox; pinned rows expose a `pinned ×` button.
- "Region Overlaps" — `pin` / `pinned ×` toggle, plus an enumeration of region polygons (ring count + vertex count).

## DrawingForm (fallback)

`DrawingForm` covers polyline / bezier / arc / rect / polygon / catmullRom. It is stateless and only displays:

- ID
- Vertex count (tries `points` / `anchors` / `polygon.points` in turn)

## resolver

`resolver.ts` is a thin type-narrowed wrapper:

```ts
export function zodResolverZ4<T extends FieldValues>(schema: ZodType<T, T>): Resolver<T>;
```

Only exists to work around TS inference issues in `@hookform/resolvers/zod` under zod v4.

## Side effects & lifecycle

The canonical pattern across every form:

```mermaid
sequenceDiagram
  participant Store as mapStore.entities
  participant Form as react-hook-form
  participant Watch as methods.watch
  participant Update as updateEntity
  Store->>Form: entity (props)
  Form->>Form: useEffect([entity.id]) reset
  Form->>Form: useEffect([entity]) cherry-pick same-id drift
  Form-->>Watch: change event
  Watch->>Watch: shouldPersistForm? short-circuit if no
  Watch->>Update: applyFormValuesToEntity → updateEntity
  Update->>Store: new immutable entities Map
  Store-->>Form: re-render with new entity (via entityRef stable closure)
```

## Performance notes

- **latest entity ref**: `SchemaForm` owns the latest-entity ref internally; hand-written
  forms get the same behavior through `useEntityFormSync`, so `methods.watch` callbacks can read the latest entity without rewiring the subscription.
- **`shouldPersistForm` is the death-loop gate**: watch writes the store → store triggers re-render → useEffect drift-sync runs → which fires watch → loop. `shouldPersistForm` returns true only if the form value still differs from the entity, otherwise short-circuits.
- **`mode: 'onChange'`**: validation-gate contract — must not revert to `onSubmit`.
- **Lazy load**: `InspectorForms` is loaded via `WorkspaceLayout/lazyPanels.tsx:36-39` (`LazyEntityForm`).

## Source map

| Concern                      | File location                                                                       |
| ---------------------------- | ----------------------------------------------------------------------------------- |
| EntityForm dispatcher        | `InspectorForms.tsx:45-80`                                                          |
| Lane re-exports              | `InspectorForms.tsx:39-44`                                                          |
| LaneForm                     | `InspectorForms/lane.tsx:32-34`                                                     |
| SchemaForm body              | `SchemaForm.tsx:53-136`                                                             |
| SchemaForm same-id drift     | `SchemaForm.tsx:85-101`                                                             |
| SchemaForm watch persistence | `SchemaForm.tsx:105-114`                                                            |
| Hand-written form sync hook  | `formSync.ts`                                                                       |
| SignalForm special case      | `signal.tsx`                                                                        |
| PNCJunctionForm              | `pncJunction.tsx:151-262`                                                           |
| OverlapForm + override       | `overlap.tsx:65-212`                                                                |
| DrawingForm fallback         | `DrawingForm.tsx:4-23`                                                              |
| zodResolverZ4                | `resolver.ts:9-11`                                                                  |
| Geometry/sample editors      | `geometryPointsEditor.tsx` / `geometryPointsModel.ts`                               |
| Road sections/boundary       | `road.tsx` / `roadFormModel.ts`                                                     |
| Overlap object/region model  | `overlap.tsx` / `overlapModel.ts`                                                   |
| Editable entity ID           | `entityIdField.tsx` / `entityIdFieldModel.ts`                                       |
| Schema definitions           | `src/features/editor/components/panels/inspectorSchema.ts` / `src/utils/schemas.ts` |

## Cross-references

- [WorkspaceLayout](./workspace-layout.md) → InspectorPanelContent → `LazyEntityForm`
- [`mapStore.updateEntity`](/en/api/store/store-map)
- [`entityOps`](/en/api/lib/) — anti-corruption layer
- [LaneRefList](./lane-ref-list.md) — clickable lane-id pill list inside the inspector
- [Inspector Panel](/en/guide/inspector) — user-facing form and geometry editor guide
- [Architecture overview](/en/architecture/) — anti-corruption layer and validation gate
