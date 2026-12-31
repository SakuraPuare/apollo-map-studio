---
title: ProjPickerDialog
description: 'Progressive CRS editor shown when an Apollo map is imported without Header.projection.proj or when editing the projection from map properties — method → core parameters → advanced.'
---

# ProjPickerDialog

> Source: `src/features/editor/components/dialogs/ProjPickerDialog.tsx`

## Purpose & UX role

`ProjPickerDialog` is the **last guardrail** of the Apollo `.bin/.txt` import pipeline. Apollo's `Map.header.projection.proj` is a PROJ.4 string and drives every conversion from local-metric coordinates to WGS84. When the file is missing this field, the editor cannot resolve local coordinates into longitude/latitude — this dialog steps in.

The UI is progressive and only asks for parameters that define the coordinate transform:

1. **Projection method**: UTM / Transverse Mercator (tmerc) / Custom PROJ.
2. **Core parameters**: UTM only asks zone + hemisphere; tmerc asks origin latitude, central meridian, and optional scale factor.
3. **Advanced parameters** (collapsed by default): tmerc `+x_0` / `+y_0`, plus shared `+ellps` / `+datum` / `+units` defaulting to `WGS84 / WGS84 / m`.
4. **Resolved preview**: live PROJ string. In switch mode it also shows the impact (unchanged / string-only update / full re-projection).

Region presets are no longer part of the dialog; remaining header metadata (version, vendor, …) is edited later in map properties.

## Component API

`ProjPickerDialog` takes no props. It communicates with the outside world via `useProjDialogStore`:

```ts
export function ProjPickerDialog(): JSX.Element | null;

// External callers:
useProjDialogStore.getState().request(); // returns Promise<string | null>
useProjDialogStore.getState().request({
  purpose: 'switch',
  initialValue: currentProjString,
});
```

| Store field          | Description                                                                  |
| -------------------- | ---------------------------------------------------------------------------- |
| `pending: boolean`   | Whether a request is awaiting input                                          |
| `purpose`            | `'import'` (missing projection) or `'switch'` (editing an existing map)      |
| `initialValue`       | Current PROJ string in switch mode; seeds the form and impact classification |
| `resolve(s \| null)` | Called on submit — returns the PROJ.4 string or null (cancel)                |

If `resolve(null)` is invoked, the import pipeline aborts and the file is not loaded into `mapStore`.

## Internal state

```ts
type Mode = 'utm' | 'tmerc' | 'custom';
```

| Field                       | Initial                 | Description                                  |
| --------------------------- | ----------------------- | -------------------------------------------- |
| `mode: Mode`                | `'utm'`                 | Projection method                            |
| `zone` / `hemisphere`       | `50` / `'N'`            | UTM parameters                               |
| `lat0` / `lon0` / `k`       | `''`                    | tmerc core parameters (`k` omitted if blank) |
| `x0` / `y0`                 | `''`                    | tmerc advanced offsets (collapsed)           |
| `ellps` / `datum` / `units` | `WGS84` / `WGS84` / `m` | Shared advanced parameters (collapsed)       |
| `custom`                    | `''`                    | Custom PROJ.4 string                         |

On every open (`pending` false → true), `initialStateForProj(initialValue)` resets all state: UTM/tmerc
strings are parsed back into their fields; any other `+proj` lands in custom mode.

## String composition

`composeProj(state)` only includes fields visible for the active method:

- **UTM**: `+proj=utm +zone=N [+south] [+ellps=…] [+datum=…] [+units=…] +no_defs`
- **tmerc**: `+proj=tmerc +lat_0=… +lon_0=… [+k=…] [+x_0=…] [+y_0=…] [+ellps=…] [+datum=…] [+units=…] +no_defs`
- **Custom**: `sanitizeProjString(custom)`

tmerc requires finite `lat_0` / `lon_0` before submit is enabled; invalid optional numbers also disable submit.

## Switch impact

In switch mode, the preview renders `data-testid="projection-impact"`:

- `Projection unchanged`: string did not change.
- `Same transform — only the PROJ string is updated`: `areProjectionsEquivalent` proves both strings describe the same 2D transform (parameter order, `+no_defs`, `+ellps=WGS84` vs `+datum=WGS84`, `+units=m` vs `+to_meter=1`, …); only stored strings change, no re-projection.
- `Coordinate transform changes`: scenario coordinates, OpenDRIVE resolver and bounds will be re-projected.

## Related helpers (`src/io/proto/projection.ts`)

- `sanitizeProjString(s)` — strip Apollo `{}` braces and trim
- `parseProjParams(s)` / `getProjParam(params, key)` / `formatProjParams(params)` — PROJ parameter parse/format
- `utmProjString(zone, hemisphere)` / `tmercProjString(options)` — builders for common methods
- `areProjectionsEquivalent(a, b)` — 2D transform equivalence ignoring non-computational keys and equivalent defaults
- `makeProjection(projString)` — bidirectional proj4 wrapper

## Keyboard & interaction

| Action          | How                                                              |
| --------------- | ---------------------------------------------------------------- |
| Switch method   | Click `UTM zone` / `Transverse Mercator (tmerc)` / `Custom PROJ` |
| Expand advanced | Click `Advanced parameters`                                      |
| Submit          | `Use this projection` / `Switch projection` button or Enter      |
| Cancel          | `Esc` / `Cancel` / backdrop click                                |
