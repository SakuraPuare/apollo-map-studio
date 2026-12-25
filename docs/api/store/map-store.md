# Store / mapStore

Source: `src/store/mapStore.ts`.

`mapStore` holds the canonical entity graph and is **the only undoable
store** in the app. Every Apollo entity, every drawing primitive, and
every overlap lives in its `entities` Map. Mutations flow through the
license editable-guard, immer drafts, and `zundo` `temporal`
middleware so undo / redo always rolls back to a consistent snapshot.

See [/architecture/state-management](/architecture/state-management)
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
  addEntities(entities: Iterable<MapEntity>): void;
  updateEntity(id: string, entity: MapEntity): void;
  updateEntities(changes: Iterable<readonly [string, MapEntity]>): number;
  applyEntitiesAsync(
    changes: Iterable<readonly [string, MapEntity]>,
    options?: { onProgress?: (fraction: number) => void; preserveDerived?: boolean },
  ): Promise<number | 'stale' | 'blocked'>;
  removeEntity(id: string): void;
  renameEntity(id: string, newId: string): RenameEntityResult;
  reparentEntity(childId: string, target: ParentTarget): ReparentResult;
  batchImport(entities: MapEntity[]): void;
  replaceImportedEntities(entities: MapEntity[]): void;
  replaceImportedEntityMap(entities: Map<string, MapEntity>): void;
  recomputeOverlapsAsync(options?: {
    timeoutMs?: number;
    onProgress?: (progress: OverlapProgress) => void;
  }): Promise<{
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

### `applyEntitiesAsync(changes, options?): Promise<number | 'stale' | 'blocked'>`

Cooperative batch update for toolbox-style operations that touch many
lanes/roads at once. `changes` is an iterable of `[id, entity]` pairs.
`prepareEntityBatch` drops entries whose id is missing from `entities` or
whose entity reference is unchanged; `changedCount` is the number of real
upserts. A direct `set({ entities })` keeps the whole batch in one zundo
transaction.

Options:

| Option            | Type                         | Default | Description                                                                 |
| ----------------- | ---------------------------- | ------- | --------------------------------------------------------------------------- |
| `onProgress`      | `(fraction: number) => void` | —       | Progress within `0..1`; used by Toolbox to drive the task progress overlay  |
| `preserveDerived` | `boolean`                    | `false` | Skip the topology / overlap / road-boundary pipeline and write upserts only |

Return value / guards:

- `'blocked'` — `assertEditable('updateEntities')` fails (read-only license); nothing is written.
- `0` — no real upserts (`changes` empty, missing ids, or identical references); `onProgress(1)` is still called.
- `number` — count of written entities on success.
- `'stale'` — derived-pipeline path only: the map changed (`get().entities !== current`) while the op was yielding to the main thread; the pipeline result is discarded and newer edits are preserved.
- **Default path** (`preserveDerived` falsy) runs `applyMapMutationAsync(current, { upserts, previousEntities }, { onProgress })`:
  1. `onProgress(0.02)` then yield;
  2. lane topology reconcile (only when dirty topology ids exist) → `onProgress(0.4)` then yield;
  3. incremental overlap reconcile → `onProgress(0.78)` then yield;
  4. async road-boundary reconcile (0.78 → 0.96) → `onProgress(0.96)` then yield;
  5. `finishMutation` invalidates lane caches for changed lanes, `onProgress(1)`, returns `changedCount`; the caller writes `mutation.entities` only if the map stayed on `current`.
     On the `'stale'` branch the store resets the shared spatial index, lane arc-length cache, and lane topology cache before returning `'stale'`.
- **`preserveDerived: true` path** (used by Toolbox **simplify**) copies `current`, writes every upsert directly with `set({ entities: next })`, calls `onProgress(1)`, resets the three global caches (`resetSharedSpatialIndex()`, `clearLaneArcLengthCache()`, `resetLaneTopologyCache()`), and returns `changedCount`. It does **not** run topology/overlap/road-boundary reconcile, which is what 0.25 m downsampling needs: RDP simplification only drops lane/road curve points and preserves authored samples, boundaries, topology, and overlap entities. Without `preserveDerived`, simplify would re-derive boundaries/topology and could alter entity counts/IDs/overlaps versus the exact target. See [toolbox geometry tools](../core/toolbox-geometry-tools.md) for the caller wiring.
- **Where used**: `ToolboxPanel.runSimplify` calls `applyEntitiesAsync(result.changes, { preserveDerived: true, onProgress })`. `ToolboxPanel.runRederive` also uses `applyEntitiesAsync` but **without** `preserveDerived`, because recomputing derived fields should go through the normal pipeline. `renameEntity` is a separate identity-only action (no derive) and resets the same three caches directly.

```ts
const result = await simplifyRoadGeometryAsync(entities, {
  toleranceMeters: 0.25,
  onProgress: ({ processed, total }) => report(processed / total),
});

const changed = await useMapStore.getState().applyEntitiesAsync(result.changes, {
  preserveDerived: true,
  onProgress: (fraction) => report(fraction),
});

if (changed === 'stale') {
  // map changed while applying; ask the user to retry
} else if (changed === 'blocked') {
  // read-only license; mutator already triggered activation prompt
}
```

### `recomputeOverlapsAsync(options?)`

Off-thread overlap rebuild via `OverlapWorkerBridge`. Result patches
land in a single zundo transaction; the shared spatial index is
reset afterwards. Optional `timeoutMs` and `onProgress` are forwarded
to the bridge. Returns `null` when there are no entities or when the
read-only guard blocks the action.

### 缓存重置 / Cache invalidation

`mapStore` relies on three module-level caches: the shared spatial index
(`resetSharedSpatialIndex`), the lane arc-length cache
(`clearLaneArcLengthCache`), and the lane topology cache
(`resetLaneTopologyCache`). Invalidation by path:

| Path                                                                                                | Cache handling                                                                                                                                      |
| --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `addEntity` / `addEntities` / `updateEntity` / `updateEntities` / `removeEntity` / `reparentEntity` | `applyMapMutation` calls `invalidateLaneCaches` for changed lanes at the end; overlap patches keep the spatial index in sync                        |
| `batchImport`                                                                                       | `applyFullImport` runs full lane-topology + full overlap reconcile directly; import/replace callers own cache resets                                |
| `applyEntitiesAsync` default path                                                                   | Same as above; when returning `'stale'`, all three caches are reset                                                                                 |
| `applyEntitiesAsync(..., { preserveDerived: true })`                                                | Resets all three caches (`resetSharedSpatialIndex()`, `clearLaneArcLengthCache()`, `resetLaneTopologyCache()`)                                      |
| `renameEntity`                                                                                      | Resets all three caches (id-keyed caches must not stay on the old id)                                                                               |
| `replaceImportedEntityMap` / `replaceImportedEntities`                                              | `resetSharedSpatialIndex()`; `replaceImportedEntities` also pins lane topology via `LANE_TOPOLOGY_OVERRIDE_PATH` to keep imported authored topology |
| `recomputeOverlapsAsync`                                                                            | `resetSharedSpatialIndex()` after applying the worker patch                                                                                         |
| `temporal.undo()` / `temporal.redo()`                                                               | Wrapper resets the shared spatial index when the `entities` reference changes                                                                       |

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

## Tests

`src/store/__tests__/mapStore.test.ts` covers R1 undo cancel, incremental
reconcile drift, cascadeDeleteRefs corner cases, and more. The
`applyEntitiesAsync` cases verify that async batches land in one undoable
transaction with progress fractions `0.02 … 1`, and that a map edit made
during the await makes the call resolve `'stale'` while preserving the
newer edit.

## Related

- [/architecture/state-management](/architecture/state-management)
- [/api/lib/editable-guard](/api/lib/editable-guard)
- [/api/lib/entity-ops](/api/lib/entity-ops)
- [/api/store/settings-store](/api/store/settings-store) — `historyLimit` source.
- [/api/store/ui-store](/api/store/ui-store) — non-undoable UX state.
- [toolbox/geometryTools](../core/toolbox-geometry-tools.md) — `simplifyRoadGeometry*` / `rederiveEditableGeometry*` and the `preserveDerived` caller contract.
- [MapSnapshotDialog](../components/map-snapshot-dialog.md) — snapshot import path that uses `replaceImportedEntities`.
- [mapStore (top-level zh reference)](/api/store-map) — overview in Chinese.
