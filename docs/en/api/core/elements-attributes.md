---
title: elements/attributes — Bulk Attributes Core Backend
description: 'src/core/elements/attributes/{spec,types,parser,apply}.ts — TSV type/column specifications, parsing, and atomic apply contract for bulk non-geometry attributes (no barrel; consumed by mapStore and MapAttributesDialog).'
---

# `elements/attributes` — Bulk Attributes Core Backend

> Source: `src/core/elements/attributes/`
>
> - `spec.ts` — entity types, TSV column constants, per-type column applicability, enum sources, and header hints
> - `types.ts` — parsed row shapes and result types
> - `parser.ts` — pure `parseAttributesTsv` parsing and validation
> - `apply.ts` — pure atomic `applyAttributeRows`

This submodule sits in the `core/` layer and is the backend for Toolbox's bulk entity attributes feature. It depends only on `@/lib/schemas` (enum option arrays), `@/types/*`, and `@/core/elements/{renameEntityId,roadBoundary}`; it does not depend on the store, hooks, or components. There is no barrel file; callers import concrete paths:

- `src/store/mapStore.ts` uses `parseAttributesTsv`, `applyAttributeRows`, and `MapAttributesType`;
- `src/features/editor/components/panels/MapAttributesDialog.tsx` uses `MAP_ATTRIBUTES_TYPES`, `isMapAttributesType`, and `headerHintForType`.

For the user-facing TSV format reference see [MapAttributesDialog](../components/map-attributes-dialog.md); for the write entry point see [`mapStore.applyBulkAttributes`](../store/map-store.md).

## `spec.ts`

```ts
export type BoundaryEdgeType = BoundaryEdge['type'];
export type MapAttributesType = (typeof MAP_ATTRIBUTES_TYPES)[number];
export type OtherAttributeEntityType = Exclude<
  MapAttributesType,
  'lane' | 'road' | 'overlap' | 'signal'
>;

export const MAP_ATTRIBUTES_TYPES = [
  'lane', 'road', 'overlap', 'signal', 'stopSign', 'yieldSign',
  'speedBump', 'barrierGate', 'junction', 'parkingSpace', 'crosswalk',
  'clearArea', 'pncJunction', 'area', 'parkingLot', 'rsu',
  'polygon', 'polyline', 'bezier', 'arc', 'rect', 'catmullRom', 'speedControl',
] as const;

// Column constants
export const LANE_COLUMNS;
export const LANE_BOUNDARY_COLUMNS;
export const LANE_FULL_COLUMNS;
export const ROAD_COLUMNS;
export const ROAD_BOUNDARY_COLUMNS;
export const ROAD_FULL_COLUMNS;
export const OVERLAP_COLUMNS;
export const OVERLAP_POLYGON_COLUMNS;
export const OVERLAP_FULL_COLUMNS;
export const SIGNAL_COLUMNS;
export const SIGNAL_OVERLAP_COLUMNS;
export const SIGNAL_FULL_COLUMNS;
export const OTHER_COLUMNS;

// Column applicability for "other" types
export type OtherFieldSpec =
  | { readonly column: 'type'; readonly enumValues: readonly string[]; readonly required: boolean }
  | { readonly column: 'heading' }
  | { readonly column: 'junctionId' }
  | { readonly column: 'name' }
  | { readonly column: 'overlapIds' };
export interface OtherTypeSpec {
  readonly fields: readonly OtherFieldSpec[];
}
export const OTHER_TYPE_SPECS: Record<OtherAttributeEntityType, OtherTypeSpec>;

// Overlap object and road-boundary enums
export type SimpleOverlapObjectType;
export const SIMPLE_OVERLAP_OBJECT_TYPES: readonly SimpleOverlapObjectType[];
export const ROAD_EDGE_TYPES: readonly BoundaryEdgeType[];

// Helpers
export function isMapAttributesType(value: string): value is MapAttributesType;
export function headerHintForType(type: MapAttributesType): string;
```

### Per-type column applicability

`OTHER_TYPE_SPECS` is the single source of truth for the remaining entity types: the parser validates the header against it and reads only applicable columns, and apply writes parsed results. Scalar columns not applicable to the selected type are rejected by the parser rather than silently ignored. `OTHER_COLUMNS` collects every scalar column that can appear for an "other" type (`id`, `type`, `heading`, `junctionId`, `name`, `overlapIds`); the parser uses it to distinguish "not applicable to this type" from "unknown column".

| Entity type                                                                          | Applicable columns (besides required `id`)                  |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| `stopSign`                                                                           | `type` (optional), `overlapIds`                             |
| `junction`                                                                           | `type` (optional), `overlapIds`                             |
| `barrierGate`                                                                        | `type` (required when column present), `overlapIds`         |
| `parkingSpace`                                                                       | `heading`, `overlapIds`                                     |
| `area`                                                                               | `type` (required when column present), `name`, `overlapIds` |
| `rsu`                                                                                | `junctionId`, `overlapIds`                                  |
| `yieldSign` / `speedBump` / `crosswalk` / `clearArea` / `pncJunction` / `parkingLot` | `overlapIds`                                                |
| `polygon` / `polyline` / `bezier` / `arc` / `rect` / `catmullRom` / `speedControl`   | none (only `id`; rename-only)                               |

`type` enum arrays reuse option arrays from `src/utils/schemas.ts`: `stopSignTypeOptions`, `junctionTypeOptions`, `barrierGateTypeOptions`, and `areaTypeOptions`; core types also use their corresponding option arrays (`laneTypeOptions`, `laneTurnOptions`, `laneDirectionOptions`, `boundaryTypeOptions`, `roadTypeOptions`, `signalTypeOptions`, `signInfoTypeOptions`, `subsignalTypeOptions`). `signInfoTypeOptions` contains only `'NO_RIGHT_TURN_ON_RED'`; `None` is not a writable TSV value (omitting the entry means no signInfo).

`headerHintForType(type)`: `lane` / `road` / `overlap` / `signal` return their full columns joined by tabs; other types return `['id', ...spec.fields.map((field) => field.column)].join('\t')` (rename-only types return `id`).

## `types.ts`

```ts
export interface LaneAttributeRow {
  kind: 'lane';
  line: number;
  id: string;
  type: LaneType;
  turn: LaneTurn;
  direction: LaneDirection;
  speedLimit?: number;
  junctionId: string | null;
  predecessorIds: string[];
  successorIds: string[];
  leftNeighborForwardIds: string[];
  rightNeighborForwardIds: string[];
  leftNeighborReverseIds: string[];
  rightNeighborReverseIds: string[];
  selfReverseLaneIds: string[];
  overlapIds: string[];
  // Optional trailing columns: absent = keep existing metadata; cell semantics in MapAttributesDialog
  leftBoundaryTypes?: LaneBoundaryTypeEntry[];
  rightBoundaryTypes?: LaneBoundaryTypeEntry[];
  leftVirtual?: boolean | null;
  rightVirtual?: boolean | null;
}

export interface RoadSectionRow {
  id: string;
  laneIds: string[];
}
export interface RoadBoundaryEdgeTypesRow {
  sectionId: string;
  outer?: BoundaryEdgeType[];
  holes: Record<number, BoundaryEdgeType[]>;
}
export interface RoadAttributeRow {
  kind: 'road';
  line: number;
  id: string;
  type?: RoadType;
  junctionId: string | null;
  sections: RoadSectionRow[];
  boundaryEdgeTypes?: RoadBoundaryEdgeTypesRow[];
}

export interface OverlapAttributeRow {
  kind: 'overlap';
  line: number;
  id: string;
  objects: ObjectOverlapInfo[];
  regionIds: string[];
  regionPolygons?: ApolloPolygon[][];
}

export interface SignalSubsignalRow {
  id: string;
  type: SubsignalType;
  location?: GeoPoint;
}
export interface SignalAttributeRow {
  kind: 'signal';
  line: number;
  id: string;
  type: SignalType;
  signInfo: SignInfoType[];
  subsignals: SignalSubsignalRow[];
  overlapIds?: string[];
}

export interface OtherAttributeFields {
  type?: string | null;
  heading?: number;
  junctionId?: string | null;
  name?: string | null;
  overlapIds?: string[];
}
export interface OtherAttributeRow {
  kind: 'other';
  line: number;
  entityType: OtherAttributeEntityType;
  id: string;
  fields: OtherAttributeFields;
}

export type AttributeRow =
  | LaneAttributeRow
  | RoadAttributeRow
  | OverlapAttributeRow
  | SignalAttributeRow
  | OtherAttributeRow;

export interface ParsedAttributes {
  ok: true;
  rows: AttributeRow[];
}
export interface AttributesParseError {
  ok: false;
  error: string;
}
export type ParseAttributesResult = ParsedAttributes | AttributesParseError;
```

## `parser.ts`

```ts
export function parseAttributesTsv(type: MapAttributesType, text: string): ParseAttributesResult;
```

Pure function; does not touch the store. Parsing flow:

1. Normalize line endings (`\r\n` / `\r` → `\n`), skip blank lines, split cells by tab and trim; record each non-empty line's original line number.
2. Header validation:
   - `lane` / `road` / `overlap` / `signal`: must exactly match the corresponding `*_COLUMNS` prefix (optional trailing columns follow `*_FULL_COLUMNS` order);
   - Other types: header must include `id`; all other columns must be declared applicable by `OTHER_TYPE_SPECS[type]` (any order, subset allowed), with no duplicates. A column that is valid for another type but not this type reports `column "<c>" is not applicable to <type>`; an unknown column reports `unknown column`.
3. Build the column index once; later rows read from the index. Other types build one `OtherColumns` layout.
4. Data rows: no data rows reports `TSV has no data rows.`; column count must equal the header column count; parsing reads only applicable fields per `OTHER_TYPE_SPECS`; duplicate `id` values in the same sheet are rejected (including the first-seen line number).
5. All header/row errors return `{ ok: false, error }` using the `Line N: …` form; parse failure mutates nothing.

Typical errors:

- `TSV is empty: a header row is required.`
- `TSV has no data rows.`
- `Line 1: invalid header for road; expected "…" optionally followed by "…", got "…".`
- `Line 1: column "heading" is not applicable to stopSign (allowed columns: id, type, overlapIds).`
- `Line 1: unknown column "bogus" for rsu (allowed: id, junctionId, overlapIds).`
- `Line 1: header contains duplicate columns.`
- `Line N: expected X columns, got Y.`
- `Line N: invalid type "WRONG" (expected one of: …)`
- `Line N: invalid signInfo "None" (expected one of: NO_RIGHT_TURN_ON_RED)`
- `Line N: duplicate id "r1" (first seen on line M).`

Column formats and cell syntax for each type are documented in [MapAttributesDialog](../components/map-attributes-dialog.md).

## `apply.ts`

```ts
export interface AttributeMutationSuccess {
  ok: true;
  applied: number;
  entities: Map<string, MapEntity>;
}
export interface AttributeMutationFailure {
  ok: false;
  error: string;
}
export type AttributeMutationResult = AttributeMutationSuccess | AttributeMutationFailure;

export function applyAttributeRows(
  current: ReadonlyMap<string, MapEntity>,
  rows: readonly AttributeRow[],
): AttributeMutationResult;
```

- **Input**: `rows` must be a non-empty array produced by `parseAttributesTsv` for a single type (the caller guarantees a single kind). `applyAttributeRows` selects the branch from `rows[0].kind` and does not re-validate mixed kinds.
- **Immutable**: works on a `new Map(current)` copy; any validation/apply/rename failure returns `{ ok: false }` without modifying `current`.
- **Positional updates**: `lane` / `signal` / `other` match existing entities of that type in store insertion order; when rows exceed existing entities, all types except `rsu` (which can be created without geometry) fail with a line-numbered error. Rename-only types (drawing primitives and `speedControl`) parse only the `id` column, so they only rename existing entities and never create new entities.
- **Batch renames**: all row id changes are collected into `PendingRename[]` and applied once at the end through `renameEntityIds(next, mapping)`; swaps and chains are supported, conflicts are validated against the final mapping, and failures carry the initiating row line (`Line N: cannot rename "old" to "new": …`).
- **road**: creates or replaces by id; section boundaries are inherited by matching `section.id` (`previousById`) first, otherwise by index; then `reconcileRoadBoundariesForRoadIds(next, roadIds)` derives boundaries, and `boundaryEdgeTypes` overrides are applied with edge-count/hole validation.
- **overlap**: creates or replaces by id; existing overlaps not listed are deleted and their ids removed from participant `overlapIds`; existing `regionOverlaps` are indexed by region id (`previousRegions`, id matching only); supplied `regionPolygons` replace polygons; `_userOverrides` is preserved.
- **other**: `stopSign` / `junction` / `barrierGate` / `parkingSpace` / `area` / `rsu` update parsed fields; an `overlapIds` column replaces the list (returning the original reference when identical); `rsu` can be created beyond existing entities (`junctionId` / `overlapIds` default empty), with duplicate-id checks; other types missing geometry report `Line N: <type> requires geometry and cannot be created from attributes only; draw it first.`
- **Result shape**: `AttributeMutationSuccess` returns only `{ ok, applied, entities }` (no `changedIds`); after writing, the store resets the shared spatial index, lane topology cache, and lane arc-length cache itself.

## Consumers and tests

- `src/store/mapStore.ts`: `createAttributesActions.applyBulkAttributes(type, tsv)` → parser → apply → write `entities` + reset caches; the read-only guard returns an error at this layer.
- `src/features/editor/components/panels/MapAttributesDialog.tsx`: type select and header hint use `spec.ts` constants; submission goes through `mapStore.applyBulkAttributes`.
- Tests: `src/features/editor/components/panels/__tests__/mapAttributesDialog.model.test.tsx` (parsing, column applicability rejection, all-type apply, swap/chain renames, atomic failure, read-only blocking).

## Related pages

- [MapAttributesDialog](../components/map-attributes-dialog.md) — dialog, full TSV formats, and testids
- [`mapStore`](../store/map-store.md) — `applyBulkAttributes` and cache resets
- [core layer overview](./index.md)
- [lib/schemas](../lib/schemas.md) — enum option array sources
- [core/elements](./elements.md) — element catalogue and entity type registry; reference cascading used by bulk renames lives in `core/elements/renameEntityId`
