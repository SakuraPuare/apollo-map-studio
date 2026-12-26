---
title: Export / Sim Map
description: exportApolloSimBin and src/io/proto/simMap.ts — downsample lane curves and clear samples following Apollo sim_map_generator semantics, producing sim_map.bin.
---

# Export / Sim Map

The `sim_map` export entry is `exportApolloSimBin()` in `src/application/mapIO.ts` (re-exported by `src/io/mapIO.ts`; menu action `exportApolloSimMap`). It reuses the `base_map` export flow for entity merging, header patch, `editor_meta`, and coordinate projection, then calls `buildSimMap` inside the worker with `variant: 'sim'` to derive `sim_map.bin`.

## Public symbols

```ts
// src/application/mapIO.ts
export function exportApolloSimBin(): Promise<void>;
```

```ts
// src/io/proto/simMap.ts
export interface SimMapOptions {
  /** Angle threshold in radians; 0 keeps every point before distance sampling. */
  angleThreshold?: number;
  downsampleDistance?: number;
  steepTurnDownsampleDistance?: number;
}

export function downsampleCurve(curve: RawCurve, options?: SimMapOptions): RawCurve;
export function buildSimMap(
  enuMap: Record<string, unknown>,
  options?: SimMapOptions,
): Record<string, unknown>;
```

## Export flow

1. `currentExportContext()` builds the export context (entities, `projString`, `baseMapSource`, `header`, `includeEditorMeta`);
2. `apolloIOBridge.exportBin(entities, projString, onProgress, { baseMapSource, variant: 'sim', header?, includeEditorMeta? })`;
3. Worker `runExport` performs merging, header patch, `editor_meta` handling, and ENU projection (same as [Export / Base Map](./export-base-map.md));
4. `variant !== 'base'` → `exportDerivedVariant(requestId, enuMap, 'bin', 'sim')`:
   - Progress `Exporting sim_map` / `Downsampling lane curves` (0.75);
   - `buildSimMap(enuMap)` derives the sim map;
   - `encodeMapBin(simMap)` encodes and returns `EXPORT_BIN_RESULT`;
5. `mapIO` downloads with the fixed filename `sim_map.bin`.

`exportApolloSimBin` always outputs binary; text entries such as `exportApolloText` do not provide a sim variant.

## `buildSimMap` semantics

Corresponds to Apollo `modules/map/tools/sim_map_generator.cc`:

- For each lane:
  - Deletes `left_sample` / `right_sample` / `left_road_sample` / `right_road_sample`;
  - Downsamples `central_curve`, `left_boundary.curve`, `right_boundary.curve`;
- All other map fields and `header` are preserved as-is;
- Input coordinates are projected ENU meters.

### Curve downsampling

`downsampleCurve(curve, options)`:

- Processes only the first segment's `line_segment.point`; returns the curve as-is when there are fewer than 2 points or no segment;
- Optional angle threshold (`angleThreshold`, radians; default `0` keeps all points) accumulates path turn angles to select indices;
- Distance downsampling: with `<= 4` points all points are kept; otherwise points are selected by cumulative distance exceeding the threshold; when the angle between start and end directions is a steep turn (`dot <= cos(80°)`), `steepTurnDownsampleDistance` is used, otherwise `downsampleDistance`;
- Default thresholds: `downsampleDistance = 5` m, `steepTurnDownsampleDistance = 1` m;
- Returns a new curve replacing only the first segment's `line_segment.point`; other segments keep their original objects.

`downsampleCurve` is pure and can be used in unit tests or standalone preprocessing.

## Boundaries and notes

- `buildSimMap` does not mutate the original `enuMap` (shallow copies of map, lane/boundary/curve); returns as-is when there are no lanes;
- Derivation happens after coordinate projection and before `base_map` encoding; `sim_map.bin` uses the same projection context as `base_map.bin`;
- `editor_meta` retention/removal is controlled by `includeEditorMeta`, shared with base export (see [io/header-patch](./io/header-patch.md) and [io/proto-editor-meta](./io/proto-editor-meta.md)).

## Related pages

- [Export / Base Map](./export-base-map.md)
- [Export / Routing Map](./export-routing-map.md)
- [io/map-io](./io/map-io.md)
- [io/apollo-io-bridge](./io/apollo-io-bridge.md)
- [io/apollo-io-protocol](./io/apollo-io-protocol.md)
