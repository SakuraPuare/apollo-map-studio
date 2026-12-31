---
title: toolbox/geometryTools — Downsampling / Rederive / Geometry Stats
description: Export contract of src/core/toolbox/geometryTools.ts — simplifyRoadGeometry(Async), rederiveEditableGeometry(Async), collectGeometryStats, RDP downsampling details, segment metadata and s-offset updates, 8 ms cooperative slices, preserveDerived integration, and test coverage.
---

# `toolbox/geometryTools` — Downsampling / Rederive / Geometry Stats

> Source: `src/core/toolbox/geometryTools.ts`
> Barrel: `src/core/toolbox/index.ts` (re-exports all public functions and types)
> Tests: `src/core/toolbox/__tests__/geometryTools.test.ts`
> UI caller: `src/features/editor/components/panels/ToolboxPanel.tsx`
> Related UI: Toolbox's geometry-maintenance entry points (`ToolboxPanel`); for the bulk entity-attributes dialog see [MapAttributesDialog](../components/map-attributes-dialog.md)

## Purpose & Invariants

`geometryTools` is the pure-function backend of the Toolbox panel, responsible for three geometry maintenance tasks:

1. **Downsampling (simplify)**: reduce points on `lane` / `road` curves only, using Ramer–Douglas–Peucker (RDP) in meter space with `toleranceMeters` as the threshold; never adds or removes entities, curves, edges, or segments.
2. **Derived-field recomputation (rederive)**: call `applyDerive(entity, { cause: 'editGeometry', prev: entity })` for entities satisfying `hasDeriveRules(entityType)`, refreshing derived values such as `lane.length` / `lane.turn` / parking heading; does not change any geometry points.
3. **Geometry stats**: count `lane` and `road` only, feeding Toolbox's top metrics and result strip.

### Invariants

- **Only `lane` and `road` are processed**: editor draft entities (`polyline` / `catmullRom` / `bezier` / `arc` / `rect` / `polygon`) and `junction` / `signal` / `crosswalk` / `overlap` do not participate in downsampling or stats.
- **Simplification does not change derived fields**: `simplifyLane` explicitly preserves authored samples, boundaries, and topology; it does not call `applyDerive`, does not recompute `lane.length` / `turn`, does not recompute left/right boundaries, and does not trigger overlap / road-boundary reconcile. When writing back after downsampling, the store must cooperate with `preserveDerived: true` (see below).
- **Deterministic sync/async equivalence**: `*Async` versions only add cooperative yielding and `onProgress` callbacks; their produced `changes` / `before` / `after` equal the sync versions (tests assert equality).
- **No-change returns original references**: any unchanged curve, segment, polygon, section, or entity keeps its original object reference; `changes` contains only changed entity ids.
- **Non-positive tolerance is a no-op**: `toleranceMeters` is first passed through `Math.max(0, …)`; at `<= 0` it immediately returns an empty `changes` with `after === before`. NaN is not guarded here — the caller (Toolbox) validates `Number.isFinite` and `> 0` first.

## Public Exports

All symbols are re-exported through `src/core/toolbox/index.ts`:

```ts
export interface SimplifyGeometryOptions {
  toleranceMeters: number;
}

export interface GeometryToolProgress {
  processed: number;
  total: number;
}

export interface CooperativeGeometryOptions {
  onProgress?: (progress: GeometryToolProgress) => void;
}

export interface GeometryToolStats {
  entityCount: number;
  curveCount: number;
  pointCount: number;
}

export interface GeometryToolResult {
  changes: Map<string, MapEntity>;
  before: GeometryToolStats;
  after: GeometryToolStats;
}

export function simplifyRoadGeometry(
  entities: ReadonlyMap<string, MapEntity>,
  options: SimplifyGeometryOptions,
): GeometryToolResult;

export function simplifyRoadGeometryAsync(
  entities: ReadonlyMap<string, MapEntity>,
  options: SimplifyGeometryOptions & CooperativeGeometryOptions,
): Promise<GeometryToolResult>;

export function rederiveEditableGeometry(
  entities: ReadonlyMap<string, MapEntity>,
): GeometryToolResult;

export function rederiveEditableGeometryAsync(
  entities: ReadonlyMap<string, MapEntity>,
  options?: CooperativeGeometryOptions,
): Promise<GeometryToolResult>;

export function collectGeometryStats(entities: ReadonlyMap<string, MapEntity>): GeometryToolStats;
```

### `simplifyRoadGeometry(entities, { toleranceMeters })`

Synchronous downsampling entry:

1. `toleranceMeters = Math.max(0, options.toleranceMeters)`;
2. `before = collectGeometryStats(entities)`;
3. If `toleranceMeters <= 0`, return `{ changes: new Map(), before, after: before }`;
4. Iterate `entities.values()`, skipping non-`lane` / non-`road`; produce `simplifyEntityGeometry` per entity and put into `changes` only when the reference changes;
5. `after = statsAfterChanges(before, entities, changes)`, adjusting stats in place from the before/after deltas of changed entities.

### `simplifyRoadGeometryAsync(entities, { toleranceMeters, onProgress? })`

Cooperative async entry, used by Toolbox to process large maps without blocking the main thread:

- When `toleranceMeters <= 0`, still reports progress once `{ processed: before.entityCount, total: before.entityCount }` and returns empty changes;
- Otherwise uses `runCooperativeEntityWork`, counting and processing only `lane` / `road`:
  - first counts `total` (processable entities) and reports `{ processed: 0, total }`;
  - after each entity checks elapsed time; when it reaches `SLICE_BUDGET_MS = 8ms` since the slice start, reports `{ processed, total }` and `await yieldToMain()`, then resets the slice start;
  - reports `{ processed: total, total }` at the end;
- `yieldToMain()` uses `setTimeout(0)` rather than `scheduler.yield()`: the source comment explains the latter may resume before paint in a tight loop, leaving the progress overlay invisible;
- Results match the sync version's `changes` / `before` / `after` exactly.

### `rederiveEditableGeometry(entities)` / `rederiveEditableGeometryAsync(entities, options?)`

Iterate entities satisfying `hasDeriveRules(entity.entityType)` and run:

```ts
applyDerive(entity, { cause: 'editGeometry', prev: entity });
```

- Only entities whose reference changed go into `changes` (unchanged entities keep their original reference and are not in `changes`).
- Point counts do not change, so `before.pointCount === after.pointCount`; derived fields such as `lane.length`, `turn`, and parking heading are corrected.
- The async version likewise counts by `hasDeriveRules` and slices at 8 ms; `onProgress` semantics match `simplifyRoadGeometryAsync`.
- For `applyDerive` rules and `_userOverrides` pinning semantics see [elements/derive](./elements-derive.md).

### `collectGeometryStats(entities)`

Returns stats for `lane` and `road` only:

| Entity type | `entityCount` | `curveCount`                                                                                         | `pointCount`                                                             |
| ----------- | ------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `lane`      | `+1`          | `+3` (`centralCurve` + `leftBoundary.curve` + `rightBoundary.curve`)                                 | Sum of `lineSegment.points.length` over all segments in the three curves |
| `road`      | `+1`          | Sum of `outerPolygon.edges.length` + each `hole.edges.length` across sections that have a `boundary` | Sum of point counts of every `edge.curve` in the boundary polygons above |
| Other       | Not counted   | Not counted                                                                                          | Not counted                                                              |

A `road` section without `boundary` is skipped (contributes 0); a `lane` with empty/no-segment curves counts 0. The stats feed Toolbox's top `Entities / Curves / Points` metrics and the result strip (`simplifyUpdated` before → after point counts).

## Downsampling Algorithm Details

### Point-set simplification: `simplifyPoints` + `rdpKeep`

- `points.length <= 2` or `tolerance <= 0` returns the original array reference directly.
- Coordinates are converted to meters: using the point set's average latitude `averageLat(points)`, compute `cosLat = cos(avgLat * π / 180)`, then `xs[i] = x * cosLat * DEG_TO_M`, `ys[i] = y * DEG_TO_M` into `Float64Array`; `DEG_TO_M` comes from `core/geometry/apolloCompile/projection` (a degree-to-meter approximation of `1 / 111320`), not a full entity reprojection.
- `rdpKeep(xs, ys, toleranceMeters)` uses an **explicit stack** for iterative RDP to avoid stack overflow on long polylines:
  - endpoints are always kept; `toleranceSq = toleranceMeters²`;
  - for each interval, find the maximum point-to-segment distance squared; distance uses projection clamped to `[0,1]`; if the segment is degenerate (same start/end) fall back to point distance;
  - only `distSq > toleranceSq` counts as maximum deviation (strictly greater; equal to threshold does not force keeping); once found, mark that point and push `[start, idx]`, `[idx, end]`;
  - if no point exceeds the threshold, `furthestIndex = -1` and the interval ends.
- If every `keep` entry is 1 (no point dropped), return the original points array reference so upper layers see `changed = false`; otherwise filter kept points in original order into a new array.
- Complexity: worst case O(n²) (classic RDP worst case); each curve allocates two `Float64Array` + one `Uint8Array`, typically tens to hundreds of milliseconds for 20k-point curves, hence Toolbox uses async slicing.

### Lane simplification: `simplifyLane`

Simplifies three curves in order: `centralCurve`, `leftBoundary.curve`, `rightBoundary.curve`:

- Only replace a curve when it actually changed (`changed === true`); if all three are unchanged, return the original `lane` reference.
- The new lane overrides only changed curves (keeps original objects for unchanged `leftBoundary` / `rightBoundary`); it **does not update** `lane.length`, `lane.turn`, `leftBoundary.length`, `rightBoundary.length`, samples, or row boundaries.
- Downsampling only reduces point counts, preserving authored samples / boundaries / topology instead of re-deriving them.

### Road simplification: `simplifyRoad`

For each `section`:

- A section without `boundary` is returned unchanged;
- Simplify `boundary.outerPolygon` and each `boundary.holes[i]` (`simplifyBoundaryPolygon` simplifies each `edges[k].curve` and replaces only changed edges);
- Create a new section only when the outer or any hole changed; if no section changed, return the original `road` reference;
- A hole-only change also produces new section/road references (test `updates road boundary summaries when only a hole polygon simplifies`).

### Curve / segment metadata and `s` cascade updates

`simplifyCurve(curve, tolerance)` processes `curve.segments` in order, maintaining cumulative `cumulativeS`:

| Field                | Updated only when original field `!== undefined` | New value                                                                                                           |
| -------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `lineSegment.points` | Always (if point set changed)                    | Simplified `points`                                                                                                 |
| `startPosition`      | `segment.startPosition !== undefined`            | `points[0] ?? original startPosition`                                                                               |
| `length`             | `segment.length !== undefined`                   | `polylineLengthMeters(simplifiedPoints)`                                                                            |
| `heading`            | `segment.heading !== undefined`                  | `headingFromPoints(points, original heading)`; falls back when endpoints project identically or fewer than 2 points |
| `s`                  | `segment.s !== undefined`                        | Current `cumulativeS` (sum of simplified lengths of all preceding segments)                                         |

- Even if a segment's **points did not change**, as long as a preceding segment had `changed === true`, its own `s !== undefined`, and `s !== cumulativeS`, it also updates `s` and is marked `changed` (`segmentWithMaybeUpdatedS`), ensuring downstream arc-length offsets do not drift when earlier segments lose points.
- `headingFromPoints` uses the average latitude `cosLat` of the first/last points to project onto the local plane via `projectPoint`, then `atan2(dy, dx)`; therefore a horizontal line keeps heading 0 after simplification, while a sloped line is recomputed from the new endpoints (not arbitrary intermediate points).
- Segment length used for `cumulativeS`: if this segment changed, use simplified `polylineLengthMeters`; if unchanged, use original points' `polylineLengthMeters` (numerically unchanged).
- If any segment in a curve changed, the curve is replaced with new `{ segments }`; otherwise return the original curve reference.

## `preserveDerived` Integration (Important)

`geometryTools` itself **does not write the store**; it only returns `changes`. Toolbox's call path is:

```ts
// ToolboxPanel.tsx:333-365
const result = await simplifyRoadGeometryAsync(entities, { toleranceMeters, onProgress });
if (result.changes.size === 0) {
  /* show noPointsToSimplify */
}
const changed = await useMapStore.getState().applyEntitiesAsync(result.changes, {
  preserveDerived: true,
  onProgress,
});
```

Why `preserveDerived: true` is required:

- A normal `applyEntitiesAsync` runs the full `applyMapMutationAsync` pipeline: lane topology reconcile → overlap reconcile (incremental) → road boundary reconcile → invalidate changed lane caches. For downsampled lane/road geometry this re-derives boundaries/samples/topology and triggers overlap / road-boundary side effects, making entity counts, IDs, road grouping, topology, and overlaps diverge from the downsampled reference target (canonical target).
- The `preserveDerived: true` branch writes `changes` (new entities already produced by `simplify*`) directly into `entities`, skipping topology / overlap / road-boundary derivation; it **explicitly resets three global caches**:
  - `resetSharedSpatialIndex()` (shared RBush spatial index)
  - `clearLaneArcLengthCache()` (lane arc-length cache)
  - `resetLaneTopologyCache()` (lane topology cache)
- This path still goes through `assertEditable('updateEntities')`, returning `'blocked'` when read-only; it still runs one zundo transaction and is undoable as a whole; `onProgress` is called once after writeback with `onProgress(1)` (also 1 for no changes / empty batch).
- Toolbox's "Recompute derived fields" uses `applyEntitiesAsync(result.changes, { onProgress })` **without** `preserveDerived`, because its purpose is to re-derive; "Apply simplification" must pass `preserveDerived: true`. See [`mapStore`](../store/map-store.md) for semantics.

## Progress and Cooperative Slicing

Both `*Async` functions share `runCooperativeEntityWork`:

- `processed` / `total` are **entity counts**, not point counts;
- before the loop, one pass over entities computes `total`;
- after processing each entity matching the predicate, check the slice budget; when exhausted, emit progress and `await new Promise(resolve => setTimeout(resolve, 0))`;
- callback order: `{0,total}` → several intermediate `{processed,total}` → `{total,total}`; sync functions have no progress callback;
- Toolbox maps this 0..1 slice progress to taskProgressStore's overall progress: simplify geometry computation occupies `0.05..0.60`, store writeback `0.60..1.0`; rederive geometry computation `0.05..0.55`, writeback `0.55..1.0`; overlap runs in workers concurrently `0.05..0.95`.

## Examples

```ts
import {
  collectGeometryStats,
  simplifyRoadGeometry,
  simplifyRoadGeometryAsync,
} from '@/core/toolbox';
import { useMapStore } from '@/store/mapStore';

// 1. Sync call: suitable for small maps / tests
const entities = useMapStore.getState().entities;
const result = simplifyRoadGeometry(entities, { toleranceMeters: 0.25 });
console.log(result.before.pointCount, '→', result.after.pointCount);

// 2. Toolbox semantics: keep derived fields after downsampling
await useMapStore.getState().applyEntitiesAsync(result.changes, {
  preserveDerived: true,
  onProgress: (fraction) => console.log('apply', fraction),
});

// 3. Sliced downsampling for large maps (with progress)
const asyncResult = await simplifyRoadGeometryAsync(useMapStore.getState().entities, {
  toleranceMeters: 0.25,
  onProgress: ({ processed, total }) => console.log(`${processed}/${total}`),
});
```

```ts
import { rederiveEditableGeometryAsync } from '@/core/toolbox';

// Fix stale derived fields after import/edit (e.g. stale lane.length = 999)
const derived = await rederiveEditableGeometryAsync(useMapStore.getState().entities, {
  onProgress: ({ processed, total }) => console.log(`${processed}/${total}`),
});
// Toolbox's "Recompute derived fields" does not pass preserveDerived:
await useMapStore.getState().applyEntitiesAsync(derived.changes);
```

```ts
// Stats cover lane / road only; draft polyline is not counted
const stats = collectGeometryStats(useMapStore.getState().entities);
// { entityCount, curveCount, pointCount }
```

## Boundaries and Limits

- **Downsample only, no rebuild**: never adds or removes lane/road segments or boundary edges, never changes entity counts; `curveCount` stays unchanged after simplify, and `pointCount` is monotonically non-increasing.
- **Two-phase processing**: a lane's three curves are simplified independently; derived values such as `lane.length` do not auto-update after downsampling (intentional to preserve authored data). If derived fields really need refreshing, run `rederive*` separately.
- **`s` offsets recompute only when a preceding segment changed**: if no preceding segment changed, later segments keep the same `s` (preceding lengths unchanged); if the first segment changes, every later segment with defined `s` rewrites `s` to the new cumulative length regardless of whether its own points changed.
- **Heading recomputation depends on endpoints**: identical endpoints (degenerate/closed) or fewer than 2 points keep the original `heading`.
- **No NaN tolerance validation**: `Math.max(0, NaN)` is still NaN and `toleranceMeters <= 0` is false; the UI guards with `Number.isFinite(parsedTolerance) && parsedTolerance > 0`, so pure-function callers must ensure a finite positive number.
- **Stats ignore `overlap`**: `entityCount` is the lane/road count, not the whole map's entity count; Toolbox's top metric may therefore be lower than the status bar / outline total.
- **Memory for huge curves**: each curve temporarily allocates two `Float64Array` + one `Uint8Array` sized to the point count; use `*Async` slicing on huge maps to avoid long main-thread blocking.

## Test Coverage

Test file `src/core/toolbox/__tests__/geometryTools.test.ts` (vitest):

| Case                                       | Assertions                                                                                                                                                              |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Barrel re-export                           | `src/core/toolbox` exports the same function references as `geometryTools`                                                                                              |
| tolerance 0 / negative                     | empty changes, `after === before`                                                                                                                                       |
| Stats count lane/road only                 | lane counts 1 entity / 3 curves / 6 points; `polyline` ignored                                                                                                          |
| lane + road downsampling                   | 2 changed entities; points 12 → 8; lane centralCurve and road outerPolygon points 3 → 2                                                                                 |
| Keep required points within threshold      | middle point 2 m off a 10 m line is not dropped at tolerance 0.5; no changes                                                                                            |
| 2-point curve / unsupported entity         | `changes.size === 0`, before/after equal                                                                                                                                |
| road hole boundary simplification          | outer and hole simplify together; hole-only simplification also updates section/road references and fixes stats                                                         |
| segment metadata and downstream `s`        | multi-segment lane: first segment `startPosition` becomes `points[0]`, `length` shrinks, `heading` stays 0, second segment `s` recomputes to first segment's new length |
| degenerate endpoint heading fallback       | identical endpoints keep original heading 0                                                                                                                             |
| non-horizontal endpoint heading            | simplified heading > 0                                                                                                                                                  |
| rederive changes derived fields only       | `lane.length` 999 → about 20; pointCount unchanged before/after                                                                                                         |
| road without boundary                      | no changes, stats `{entityCount:1, curveCount:0, pointCount:0}`                                                                                                         |
| `*Async` matches sync and reports progress | simplifyAsync / rederiveAsync changes/before/after equal sync versions; progress starts `{0,total}` and ends `{total,total}`                                            |

Toolbox-level tests (`src/features/editor/components/panels/__tests__/toolboxSearch.ssr.test.tsx`, `toolbox.e2e.spec.tsx`) additionally verify: empty-map/entity-stats rendering, tolerance input and button disabling, point-count decrease with entity count unchanged after simplification (implementation uses `simplifyRoadGeometryAsync` + `applyEntitiesAsync(..., { preserveDerived: true })`), read-only license blocking writeback, undo restoring pre-simplification geometry stats, and no mutation on no-change.

## Toolbox panel entry points

`ToolboxPanel` exposes three geometry-maintenance actions and the bulk-attribute entry in one panel:

- The simplify / rederive / overlap buttons call `simplifyRoadGeometryAsync`, `rederiveEditableGeometryAsync`, and `recomputeOverlapsAsync` respectively;
- The Entity attributes button `toolbox-map-attributes` opens [MapAttributesDialog](../components/map-attributes-dialog.md); `mapStore.applyBulkAttributes(type, tsv)` commits non-geometry attributes atomically, also skipping the derive pipeline and resetting the three global caches;
- When the license is read-only or a rendering task blocks editing, Toolbox buttons are disabled; the store side is still guarded by `assertEditable`.

## Related Links

- [core/ layer overview](./index.md)
- [elements/derive](./elements-derive.md) — `hasDeriveRules` / `applyDerive` and `_userOverrides` pinning semantics
- [`mapStore`](../store/map-store.md) — `applyEntitiesAsync` (including `preserveDerived` and cache reset), `updateEntities`, and `applyBulkAttributes`
- [MapAttributesDialog](../components/map-attributes-dialog.md) — Toolbox's bulk entity-attributes dialog
- [Toolbox downsampling and bulk entity attributes](../../guide/map-downsampling-and-attributes.md) — user flow and operations guide
- [Exact retrace and verification](../../guide/exact-retrace-and-verification.md) — full retrace/export/compare workflow
- [Exact retrace pipeline](../../architecture/exact-retrace-pipeline.md) — architecture and data flow
