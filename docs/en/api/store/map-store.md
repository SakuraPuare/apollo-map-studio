---
title: Store / mapStore
description: Entity map, zundo undo, derivation pipeline, applyEntitiesAsync, and applyBulkAttributes reference for mapStore.
---

# Store / mapStore

Source: `src/store/mapStore.ts`.

`mapStore` holds the canonical entity graph and is **the only undoable
store** in the app. Every Apollo entity, every drawing primitive, and
every overlap lives in its `entities` Map. Mutations flow through the
license editable-guard, immer drafts, and `zundo` `temporal`
middleware so undo / redo always rolls back to a consistent snapshot.

See [/architecture/state-management](/en/architecture/state-management)
for the R1 undo invariant (`CANCEL` before `temporal.undo()`).

## State Shape

```ts
interface MapState {
  entities: Map<string, MapEntity>;
}
```

`MapEntity` is a discriminated union over `entityType` covering Apollo
entities (`lane`, `road`, `junction`, `crosswalk`, `signal`,
`stopSign`, `yieldSign`, `speedBump`, `clearArea`, `parkingSpace`,
`pncJunction`, `rsu`, `area`, `barrierGate`, `overlap`) plus
editor-only drawing primitives (`polyline`, `catmullRom`, `bezier`,
`arc`, `rect`, `polygon`).

## Actions

```ts
interface MapActions {
  addEntity(entity: MapEntity): void;
  updateEntity(id: string, entity: MapEntity): void;
  removeEntity(id: string): void;
  reparentEntity(childId: string, target: ParentTarget): ReparentResult;
  batchImport(entities: MapEntity[]): void;
  replaceImportedEntities(entities: MapEntity[]): void;
  replaceImportedEntityMap(entities: Map<string, MapEntity>): void;
  applyBulkAttributes(type: MapAttributesType, tsv: string): BulkAttributesApplyResult;
  recomputeOverlapsAsync(): Promise<{
    pairsTested: number;
    pairsMatched: number;
    overlapsCreated: number;
    overlapsRemoved: number;
    durationMs: number;
  } | null>;
}
```

### Single-entity mutations

`addEntity` and `updateEntity` run inside one immer draft:

1. `assertEditable(action)` short-circuits on read-only.
2. Write the entity to `state.entities`.
3. If `entityType` is topology-affecting (`lane` / `junction`), run
   `reconcileLaneTopologyIncremental` and merge changes.
4. Run `applyOverlapPatch` (incremental) over the accumulated dirty
   set.

`updateEntity` additionally captures the previous entity and passes
it as `previousEntities` so the topology reconciler can compare
`pred` / `succ` before / after.

### `removeEntity(id)`

The most complex mutator:

1. Editable guard.
2. Capture removed entity reference and bbox.
3. Use `getSharedSpatialIndex()` to collect spatial-neighbour lanes
   (geometry-derived overlaps that don't reference the removed id
   still need reconcile coverage).
4. Run `cascadeDeleteRefsFull` for direct reference cleanup
   (`changes`) and orphaned-overlap detection (`cascadeRemoved`).
5. Inside one immer producer: apply cleanups, delete cascade orphans,
   delete the original, run topology + overlap reconcile.
6. If the removed entity was a lane, call `invalidateLaneCaches`.

### `reparentEntity(childId, target)`

Wraps `reparent` from `@/lib/entityOps`. Returns `ReparentResult` so
callers can surface UX feedback. No topology / overlap reconcile —
reparent only touches `junctionId` / `road.section.laneIds`.

### `batchImport(entities)`

Single-transaction bulk loader: write everything, run **full**
topology reconcile, then **full** overlap reconcile. Avoids the
accumulated drift of N incremental rounds.

### `replaceImportedEntities` / `replaceImportedEntityMap`

```ts
replaceImportedEntityMap(entities) {
  const t = useMapStore.temporal.getState();
  t.pause();
  try {
    set({ entities });
    t.clear();
  } finally {
    t.resume();
  }
  resetSharedSpatialIndex();
}
```

Pause + clear undo so the post-import state is the new "initial". The
shared spatial index is reset because the previous session's entries
are stale.

### `applyEntitiesAsync(changes, options?)`

Writes a batch of entity changes and reconciles derived state. On the normal path it runs the full `applyMapMutationAsync` pipeline (lane topology reconcile → incremental overlap reconcile → road-boundary reconcile → cache invalidation) and commits only if the map stayed on the same `entities` reference; otherwise it returns `'stale'` after resetting caches.

With `{ preserveDerived: true }` (used by Toolbox **simplify**), it copies the current map, writes every upsert directly with `set({ entities: next })`, calls `onProgress(1)`, resets `resetSharedSpatialIndex()`, `clearLaneArcLengthCache()`, and `resetLaneTopologyCache()`, and returns the changed count. It skips topology/overlap/road-boundary reconcile: RDP simplification only drops lane/road curve points and preserves authored samples, boundaries, topology, and overlap entities. Without `preserveDerived`, simplify would re-derive boundaries/topology and could alter entity counts/IDs/overlaps versus the downsampled reference. `ToolboxPanel.runSimplify` passes `preserveDerived: true`; `runRederive` does not. See [toolbox geometry tools](../core/toolbox-geometry-tools.md).

### `applyBulkAttributes(type, tsv)`

Bulk non-geometry attribute write driven by the Toolbox [MapAttributesDialog](../components/map-attributes-dialog.md):

```ts
applyBulkAttributes(type: MapAttributesType, tsv: string): BulkAttributesApplyResult;
// BulkAttributesApplyResult = { ok: true; applied: number } | { ok: false; error: string }
```

Flow:

1. `assertEditable('applyBulkAttributes')` — read-only licenses return `{ ok: false, error: 'editing is disabled in read-only mode' }`.
2. `parseAttributesTsv(type, tsv)` (`@/core/elements/attributes/parser`) — pure TSV validation including per-type column applicability; malformed input returns `{ ok: false, error }` with line-numbered messages and touches no state.
3. `applyAttributeRows(get().entities, parsed.rows)` (`@/core/elements/attributes/apply`) — pure atomic application on a cloned Map; any failure leaves the input map untouched and returns the error.
4. On success: `set({ entities: result.entities })`, then reset `resetSharedSpatialIndex()`, `resetLaneTopologyCache()`, and `clearLaneArcLengthCache()`.

Semantics:

- `lane`, `signal`, and other entity types apply positionally to existing entities of that type in store insertion order, preserving geometry. `other` column applicability is declared by `OTHER_TYPE_SPECS`; drawing primitives / `catmullRom` / `speedControl` are rename-only (`id` column only).
- All row id changes are collected and applied in one batch via `renameEntityIds` (supports swap / chain renames, validates the final mapping, cascades references); a rejected rename aborts the whole batch with the initiating row's line number.
- `road` and `overlap` rows create or replace by id. Road rows reconcile section boundaries for touched roads via `reconcileRoadBoundariesForRoadIds` and then apply optional `boundaryEdgeTypes` overrides. Overlap rows describe the complete overlap set: unlisted overlaps are removed and stripped from participant `overlapIds`; overlap entities are not renamed by attribute rows.
- No topology / overlap / road-boundary pipeline runs for the batch beyond the explicit road-boundary step above. `AttributeMutationSuccess` returns `{ ok, applied, entities }`.
- The write is one zundo transaction and can be undone as a single step.
- See [MapAttributesDialog](../components/map-attributes-dialog.md) for complete TSV formats and validation rules, and [core/elements-attributes](../core/elements-attributes.md) for the parser/apply module contract.

### `recomputeOverlapsAsync(options?)`

Off-thread overlap rebuild via `OverlapWorkerBridge`. Result patches
land in a single zundo transaction; the shared spatial index is
reset afterwards. Optional `timeoutMs` and `onProgress` are forwarded
to the bridge. Returns `null` when there are no entities or when the
read-only guard blocks the action.

### Cache resets by action

| Action                                                 | Cache reset                                                                                                      |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `renameEntity`                                         | Resets all three caches (id-keyed caches must not stay on the old id)                                            |
| `replaceImportedEntityMap` / `replaceImportedEntities` | `resetSharedSpatialIndex()`; `replaceImportedEntities` also pins lane topology via `LANE_TOPOLOGY_OVERRIDE_PATH` |
| `recomputeOverlapsAsync`                               | `resetSharedSpatialIndex()` after applying the worker patch                                                      |
| `applyBulkAttributes`                                  | Resets all three caches (`resetSharedSpatialIndex()`, `resetLaneTopologyCache()`, `clearLaneArcLengthCache()`)   |
| `temporal.undo()` / `temporal.redo()`                  | Wrapper resets the shared spatial index when the `entities` reference changes                                    |

## zundo Middleware

```ts
temporal(immer(...), {
  partialize: (state) => ({ entities: state.entities }),
  limit: readHistoryLimit(),
});
```

- `partialize` keeps only `entities` in history (action methods are
  never snapshotted).
- `limit` is read once at module-load from `settingsStore`. Changes
  apply on next reload.

`useMapStore.temporal.getState()` exposes `undo`, `redo`, `pause`,
`resume`, `clear`, plus `pastStates` / `futureStates`.

## Examples

```ts
// Add an entity
useMapStore.getState().addEntity({ id: 'lane_1', entityType: 'lane' /* ... */ });

// Subscribe in a component
const count = useMapStore((s) => s.entities.size);

// Undo / redo
useMapStore.temporal.getState().undo();

// Recompute overlaps off-thread
const stats = await useMapStore.getState().recomputeOverlapsAsync();
```

## Related

- [/architecture/state-management](/en/architecture/state-management)
- [/api/lib/editable-guard](/en/api/lib/editable-guard)
- [/api/lib/entity-ops](/en/api/lib/entity-ops)
- [/api/store/settings-store](/en/api/store/settings-store) — `historyLimit` source.
- [/api/store/ui-store](/en/api/store/ui-store) — non-undoable UX state.
- [toolbox/geometryTools](../core/toolbox-geometry-tools.md) — `simplifyRoadGeometry*` / `rederiveEditableGeometry*` and the `preserveDerived` caller contract.
- [MapAttributesDialog](../components/map-attributes-dialog.md) — bulk non-geometry attribute path that uses `applyBulkAttributes`.
- [core/elements-attributes](../core/elements-attributes.md) — `parseAttributesTsv` / `applyAttributeRows` / `OTHER_TYPE_SPECS` backend contract.
- [MapOutline](../components/map-outline.md) — embedded `MapMetadataForm` header editing and projection switch entry.
