---
title: API Reference
description: Module-level API index for Apollo Map Studio — store, io, proto, geo and hook surface
---

# API Reference

This section is the module-level API documentation for Apollo Map
Studio. Each page covers a single source file or sub-directory, listing
every exported symbol with its full TypeScript signature, parameter
table, typical usage and error modes.

> Read together with [Architecture](/en/architecture/): the architecture
> doc covers layering and data flow, this section documents per-module
> contracts.

## Module map

```
┌─────────────────────────────────────────────────────────────┐
│ components/   ← UI: layout, panels, map (React 19)          │
├─────────────────────────────────────────────────────────────┤
│ hooks/        ← FSM glue / event routing / layer scheduling │
├─────────────────────────────────────────────────────────────┤
│ store/        ← Zustand: mapStore + uiStore + zundo undo    │
├─────────────────────────────────────────────────────────────┤
│ lib/          ← entityOps adapter, geo helpers, schemas     │
├─────────────────────────────────────────────────────────────┤
│ core/         ← FSM, geometry, workers, action registry     │
└─────────────────────────────────────────────────────────────┘
                  │
                  ↓
            io/proto/  ← Apollo HD-map codec + ENU↔WGS84 projection
            io/        ← Apollo IO worker bridge + file pickers
            proto/     ← *.proto schema sources (Vite ?raw glob)
```

Imports flow downwards only: an upper layer may import from any lower
layer, never the reverse. `types/` and `config/` are pure type/constant
modules referenceable from anywhere.

## Top-level API (must read)

| Module                                                       | Source                                                                                             | Summary                                        |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| [Store / Map](/en/api/store-map)                             | `src/store/mapStore.ts`                                                                            | entities Map + zundo undo + cascade            |
| [Store / UI](/en/api/store-ui)                               | `src/store/uiStore.ts`                                                                             | grid / snap / layer / connect mode             |
| [Geo / Projection](/en/api/geo-projection)                   | `src/utils/geo.ts` + `src/io/proto/projection.ts`                                                  | haversine + proj4 ENU↔WGS84                    |
| [Geo / Lane Geometry](/en/api/geo-lane-geometry)             | `src/core/geometry/*`                                                                              | interpolate / topology / junctions             |
| [Geo / Overlap Calc](/en/api/geo-overlap-calc)               | `src/core/elements/overlap/*`                                                                      | reconcile / R-tree / pairTable                 |
| [Proto / Loader](/en/api/proto-loader)                       | `src/io/proto/loader.ts`                                                                           | `protobufjs.Root` cache + glob ?raw            |
| [Proto / Codec](/en/api/proto-codec)                         | `binCodec.ts` + `textCodec.ts`                                                                     | unified bin / txt entry                        |
| [Proto / Schema](/en/api/proto-schema)                       | `src/proto/**/*.proto`                                                                             | Apollo HD-map proto2 schema index              |
| [Export / Base Map](/en/api/export-base-map)                 | `src/application/mapIO.ts` + worker                                                                | `exportApolloBin/Text` → file download         |
| [Export / Sim Map](/en/api/export-sim-map)                   | `src/io/proto/simMap.ts` + worker                                                                  | sim_map downsampled derivation + export        |
| [Export / Routing Map](/en/api/export-routing-map)           | `src/io/proto/routingMap.ts` + worker                                                              | routing_map topology graph derivation + export |
| [Import / Parse Base Map](/en/api/import-parse-base-map)     | `src/application/mapIO.ts` + worker                                                                | `pickAndImportApollo` / `importFile` full flow |
| [MapAttributesDialog](./components/map-attributes-dialog.md) | `src/features/editor/components/panels/MapAttributesDialog.tsx` + `src/core/elements/attributes/*` | Toolbox bulk entity-attributes TSV dialog      |
| [Toolbox geometry tools](./core/toolbox-geometry-tools.md)   | `src/core/toolbox/geometryTools.ts`                                                                | downsampling / rederive / geometry stats       |
| [Hooks index](/en/api/hooks)                                 | `src/hooks/*`                                                                                      | event routing / layer scheduler list           |

## Downsampling, bulk attributes, and verification

The following pages cover the map/scenario exact retrace downsampling, bulk attribute editing, and verification chain:

- [Toolbox downsampling and bulk entity attributes](../guide/map-downsampling-and-attributes.md) — user guide: downsampled targets, bulk entity attributes, and pure-UI retrace
- [Exact retrace and verification](../guide/exact-retrace-and-verification.md) — full map/scenario retrace workflow and field-by-field verification
- [Exact retrace pipeline](../architecture/exact-retrace-pipeline.md) — data flow and module responsibilities (target generation → pure-UI drawing and attribute editing → export deep compare)

## IO sub-tree

| Module                                                     | Source                                         | One-liner                                        |
| ---------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------ |
| [io/map-io](/en/api/io/map-io)                             | `src/application/mapIO.ts` + `src/io/mapIO.ts` | Apollo / OpenDRIVE import-export controller      |
| [io/apollo-io-bridge](/en/api/io/apollo-io-bridge)         | `src/io/apolloIOBridge.ts`                     | main-thread → worker promise gateway             |
| [io/apollo-io-protocol](/en/api/io/apollo-io-protocol)     | `src/io/apolloIOProtocol.ts`                   | worker IPC message contract                      |
| [io/file-io](/en/api/io/file-io)                           | `src/io/fileIO.ts`                             | `<input>` picker + Blob downloader               |
| [io/proto-loader](/en/api/io/proto-loader)                 | `src/io/proto/loader.ts`                       | `protobufjs.Root` cache                          |
| [io/proto-codec-bin](/en/api/io/proto-codec-bin)           | `src/io/proto/binCodec.ts`                     | `decodeMapBin` / `encodeMapBin`                  |
| [io/proto-codec-text](/en/api/io/proto-codec-text)         | `src/io/proto/textCodec*`                      | hand-written protobuf text parser                |
| [io/proto-adapter](/en/api/io/proto-adapter)               | `src/io/proto/adapter.ts`                      | ENU↔WGS84 + header / counts                      |
| [io/proto-projection](/en/api/io/proto-projection)         | `src/io/proto/projection.ts`                   | proj4 wrapper + UTM presets                      |
| [io/proto-entity-bridge](/en/api/io/proto-entity-bridge)   | `src/io/proto/entityBridge*`                   | proto ↔ MapEntity bidirectional bridge           |
| [io/proto-apollo-geojson](/en/api/io/proto-apollo-geojson) | `src/io/proto/apolloGeoJson.ts`                | bounds computation (import preview)              |
| [io/proto-editor-meta](/en/api/io/proto-editor-meta)       | `src/io/proto/editorMeta.ts`                   | editor-only metadata pass-through                |
| [io/header-patch](/en/api/io/header-patch)                 | `src/io/proto/headerPatch.ts`                  | header edit patch and blank-map export semantics |

## Naming conventions

- Public symbols use camelCase functions / PascalCase types;
- Modules under `__tests__` or named `internal.ts` are not part of the
  API surface — patch versions may rearrange them;
- Symbols marked `@internal` are package-internal helpers, not stable
  API guarantees;
- Entity fields with a leading underscore (`_userOverrides`, `_source`)
  are "pin markers" inspected by the reconcile pipeline; UI mutation
  must respect their semantics.

## How to read

- Touching a store mutator → start with [store-map](/en/api/store-map)
  and [entityOps](/en/api/io/proto-entity-bridge);
- Adding an Apollo proto field → start with
  [proto-entity-bridge](/en/api/io/proto-entity-bridge) and
  [proto-schema](/en/api/proto-schema);
- Debugging an overlap miss → read [geo-overlap-calc](/en/api/geo-overlap-calc)
  and the `pairTable` rules;
- Adding a draw tool → read [hooks index](/en/api/hooks) and
  `core/fsm/editorMachine`.

## Export variants

`export-base-map`, `export-sim-map`, and `export-routing-map` describe the
three export paths: `base_map`, `sim_map`, and `routing_map`. All three share
the export context in `src/application/mapIO.ts` and the
`BEGIN_EXPORT` / `FINISH_EXPORT` protocol in `apolloIO.worker`, selected by
`BEGIN_EXPORT.variant`.

Read paired pages side-by-side; the zh and en versions describe the
same symbols at the same depth — only the register differs.

## Quick lookup table

| What you want to do                         | Start with                                                                                                               | Key symbols                                                                       |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| Add a mutator                               | [store-map](/en/api/store-map)                                                                                           | `addEntity / updateEntity / removeEntity / batchImport`                           |
| Add a UI preference toggle                  | [store-ui](/en/api/store-ui)                                                                                             | `toggleGrid / setLayerVisible / setSnapTarget`                                    |
| Inspect the R-tree                          | [geo-overlap-calc](/en/api/geo-overlap-calc)                                                                             | `SpatialIndex / bboxForEntity / getSharedSpatialIndex`                            |
| Align two lane endpoints                    | [geo-lane-geometry](/en/api/geo-lane-geometry)                                                                           | `applyLaneJunctions / planConnection / applyLaneConnection`                       |
| Add / change an Apollo entity               | [proto-schema](/en/api/proto-schema) + [proto-entity-bridge](/en/api/io/proto-entity-bridge)                             | `BRIDGES / raw<Entity>ToEntity / entityToRaw<Entity>`                             |
| Add a worker message                        | [io/apollo-io-protocol](/en/api/io/apollo-io-protocol)                                                                   | `ApolloIORequest / ApolloIOResponse`                                              |
| Change the projection fallback              | [io/proto-projection](/en/api/io/proto-projection)                                                                       | `UTM_PRESETS / makeProjection`                                                    |
| Debug a wrong fitBounds                     | [io/proto-apollo-geojson](/en/api/io/proto-apollo-geojson)                                                               | `computeApolloMapBounds`                                                          |
| Track a phantom proto byte after round-trip | [io/proto-entity-bridge](/en/api/io/proto-entity-bridge)                                                                 | `enumFromProtoOptional / pointFromProto.z handling`                               |
| Add editor-only metadata                    | [io/proto-editor-meta](/en/api/io/proto-editor-meta)                                                                     | `EditorMeta / readEditorMeta / writeEditorMeta`                                   |
| Edit header export patch                    | [io/header-patch](/en/api/io/header-patch)                                                                               | `pickEditableHeaderPatch / applyHeaderPatch / applyBlankHeaderPatch`              |
| Apply bulk entity attributes                | [core/elements-attributes](./core/elements-attributes.md) + [MapAttributesDialog](./components/map-attributes-dialog.md) | `applyBulkAttributes / parseAttributesTsv / applyAttributeRows / renameEntityIds` |

## Versioning & stability

- The API is at v0.x; breaking changes are noted in
  [`CHANGELOG.md`](/en/changelog).
- Fields prefixed with `_` (`_userOverrides`, `_source`, …) are
  internal protocol; do not write them from UI code without the
  matching entityOps helper.
- Pages flagged "Planned" are placeholders, not commitments. Open an
  RFC issue before implementation.

## Test index

| Tests directory                        | Coverage                                      |
| -------------------------------------- | --------------------------------------------- |
| `src/store/__tests__/`                 | `mapStore` mutators + R1 undo-cancel          |
| `src/io/proto/__tests__/`              | bin/text codec round-trips + loader behaviour |
| `src/core/elements/overlap/__tests__/` | reconcile / pairTable / polyClip / regionId   |
| `src/core/geometry/__tests__/`         | interpolate / topology / hitTest / snap       |
| `src/lib/__tests__/`                   | entityOps / geo / schemas                     |
| `src/hooks/__tests__/`                 | undoCancel / drawCommit / dragPan             |

## All API pages index

The directories below list every page under `docs/en/api/` (including compatibility entries and historical aliases), ensuring this page can reach all API documentation. When adding an API page, update this index and the sidebar together.

### Top-level pages

- [store-map](./store-map.md) — `mapStore` overview
- [store-ui](./store-ui.md) — `uiStore` overview
- [geo-projection](./geo-projection.md) — projection and haversine
- [geo-lane-geometry](./geo-lane-geometry.md) — lane geometry overview
- [geo-overlap-calc](./geo-overlap-calc.md) — overlap calculation overview
- [proto-loader](./proto-loader.md) — protobuf loader
- [proto-codec](./proto-codec.md) — bin / txt codec
- [proto-schema](./proto-schema.md) — proto schema index
- [export-base-map](./export-base-map.md) — base_map export
- [export-sim-map](./export-sim-map.md) — sim_map derived export
- [export-routing-map](./export-routing-map.md) — routing_map derived export
- [import-parse-base-map](./import-parse-base-map.md) — import/parse overview
- [electron](./electron.md) — Electron integration overview
- [hooks](./hooks.md) — hooks overview

### Components

- [components/index](./components/index.md)
- [components/activation-dialog](./components/activation-dialog.md)
- [components/activity-bar](./components/activity-bar.md)
- [components/command-palette](./components/command-palette.md)
- [components/inspector-forms](./components/inspector-forms.md)
- [components/lane-ref-list](./components/lane-ref-list.md)
- [components/layer-tree](./components/layer-tree.md)
- [components/license-banner](./components/license-banner.md)
- [components/map-canvas](./components/map-canvas.md)
- [components/map-outline](./components/map-outline.md)
- [components/map-attributes-dialog](./components/map-attributes-dialog.md)
- [components/scenario-properties-editor](./components/scenario-properties-editor.md)
- [components/menu-bar](./components/menu-bar.md)
- [components/proj-picker-dialog](./components/proj-picker-dialog.md)
- [components/search-panel](./components/search-panel.md)
- [components/settings-dialog](./components/settings-dialog.md) — compatibility entry (→ SettingsPanel)
- [components/settings-panel](./components/settings-panel.md)
- [components/status-bar](./components/status-bar.md)
- [components/task-progress-overlay](./components/task-progress-overlay.md)
- [components/timeline-panel](./components/timeline-panel.md)
- [components/tool-strip](./components/tool-strip.md)
- [components/workspace-layout](./components/workspace-layout.md)

### Config / Context

- [config/index](./config/index.md)
- [config/map-constants](./config/map-constants.md)
- [context/editor-context](./context/editor-context.md)

### Core

- [core/index](./core/index.md)
- [core/action-registry](./core/action-registry.md) — compatibility entry
- [core/actions-registry](./core/actions-registry.md) — action registry
- [core/actions/index](./core/actions/index.md) — compatibility entry
- [core/actions/registry](./core/actions/registry.md) — compatibility entry (→ actions-registry)
- [core/cold-layer](./core/cold-layer.md) — compatibility entry (→ architecture/cold-hot-layers)
- [core/editor-machine](./core/editor-machine.md) — compatibility entry
- [core/elements](./core/elements.md) — element catalogue
- [core/elements-derive](./core/elements-derive.md) — derive engine
- [core/elements-overlap](./core/elements-overlap.md) — Overlap reconcile
- [core/elements-attributes](./core/elements-attributes.md) — bulk attribute TSV specs, parsing, and atomic apply
- [core/elements/overlap](./core/elements/overlap.md) — compatibility entry
- [core/fsm-editor-machine](./core/fsm-editor-machine.md) — editor state machine
- [core/fsm/index](./core/fsm/index.md) — compatibility entry
- [core/geometry-anchor-convert](./core/geometry-anchor-convert.md) — bezier anchor bidirectional conversion
- [core/geometry-apollo-compile](./core/geometry-apollo-compile.md) — Apollo geometry compile
- [core/geometry-coords](./core/geometry-coords.md) — GeoPoint ↔ LngLat conversion
- [core/geometry-connect-lanes](./core/geometry-connect-lanes.md) — lane endpoint connection
- [core/geometry-hit-test](./core/geometry-hit-test.md) — hit testing
- [core/geometry-interpolate](./core/geometry-interpolate.md) — curve interpolation
- [core/geometry-lane-junctions](./core/geometry-lane-junctions.md) — endpoint stitching + boundary decoration
- [core/geometry-lane-topology](./core/geometry-lane-topology.md) — lane topology reconcile
- [core/geometry-snap](./core/geometry-snap.md) — snapping
- [core/geometry-validation](./core/geometry-validation.md) — self-intersection / intersection checks
- [core/geometry/apollo-compile](./core/geometry/apollo-compile.md) — compatibility entry
- [core/geometry/coords](./core/geometry/coords.md) — coordinate conversion helpers
- [core/geometry/interpolate](./core/geometry/interpolate.md) — compatibility entry
- [core/geometry/snap](./core/geometry/snap.md) — compatibility entry
- [core/spatial-bridge](./core/spatial-bridge.md) — SpatialWorkerBridge
- [core/toolbox-geometry-tools](./core/toolbox-geometry-tools.md) — Toolbox downsampling/rederive/stats
- [core/worker-protocol](./core/worker-protocol.md) — worker protocol
- [core/workers-junction-graph](./core/workers-junction-graph.md) — endpoint dependency graph
- [core/workers-overlap](./core/workers-overlap.md) — overlap worker
- [core/workers-protocol](./core/workers-protocol.md) — worker protocol
- [core/workers-spatial](./core/workers-spatial.md) — spatial worker

### Electron

- [electron/index](./electron/index.md) — Electron API entry
- [electron/license-crypto](./electron/license-crypto.md)
- [electron/license-machine-id](./electron/license-machine-id.md)
- [electron/license-manager](./electron/license-manager.md)
- [electron/license-storage](./electron/license-storage.md)
- [electron/license-time-guard](./electron/license-time-guard.md)
- [electron/main-process](./electron/main-process.md)
- [electron/preload](./electron/preload.md)

### Hooks

- [hooks/index](./hooks/index.md) — hooks API entry
- [hooks/map-event-router-internals](./hooks/map-event-router-internals.md)
- [hooks/use-action-dispatcher](./hooks/use-action-dispatcher.md)
- [hooks/use-apollo-layer](./hooks/use-apollo-layer.md)
- [hooks/use-cold-layer](./hooks/use-cold-layer.md)
- [hooks/use-cursor-manager](./hooks/use-cursor-manager.md)
- [hooks/use-drag-pan](./hooks/use-drag-pan.md)
- [hooks/use-draw-commit](./hooks/use-draw-commit.md)
- [hooks/use-grid-layer](./hooks/use-grid-layer.md)
- [hooks/use-hot-layer](./hooks/use-hot-layer.md)
- [hooks/use-license](./hooks/use-license.md)
- [hooks/use-map](./hooks/use-map.md) — compatibility entry (points to split map hooks)
- [hooks/use-map-event-router](./hooks/use-map-event-router.md)
- [hooks/use-map-libre-init](./hooks/use-map-libre-init.md)
- [hooks/use-overlay-layer](./hooks/use-overlay-layer.md)

### IO

- [io/map-io](./io/map-io.md)
- [io/apollo-io-bridge](./io/apollo-io-bridge.md)
- [io/apollo-io-protocol](./io/apollo-io-protocol.md)
- [io/file-io](./io/file-io.md)
- [io/import-parse-base-map](./io/import-parse-base-map.md) — compatibility entry
- [io/proto-adapter](./io/proto-adapter.md)
- [io/proto-apollo-geojson](./io/proto-apollo-geojson.md)
- [io/proto-codec-bin](./io/proto-codec-bin.md)
- [io/proto-codec-text](./io/proto-codec-text.md)
- [io/proto-editor-meta](./io/proto-editor-meta.md)
- [io/header-patch](./io/header-patch.md)
- [io/proto-entity-bridge](./io/proto-entity-bridge.md)
- [io/proto-loader](./io/proto-loader.md)
- [io/proto-projection](./io/proto-projection.md)

### Lib

- [lib/index](./lib/index.md)
- [lib/editable-guard](./lib/editable-guard.md)
- [lib/entity-ops](./lib/entity-ops.md)
- [lib/enum-labels](./lib/enum-labels.md)
- [lib/geo](./lib/geo.md)
- [lib/geo-json-helpers](./lib/geo-json-helpers.md)
- [lib/id-generator](./lib/id-generator.md)
- [lib/license-bridge](./lib/license-bridge.md)
- [lib/map-icons](./lib/map-icons.md)
- [lib/schemas](./lib/schemas.md)

### Store

- [store/index](./store/index.md)
- [store/apollo-map-store](./store/apollo-map-store.md)
- [store/license-store](./store/license-store.md)
- [store/map-store](./store/map-store.md) — `applyEntitiesAsync` / `preserveDerived` / cache resets
- [store/proj-dialog-store](./store/proj-dialog-store.md)
- [store/settings-store](./store/settings-store.md)
- [store/store-map](./store/store-map.md) — compatibility entry
- [store/store-ui](./store/store-ui.md) — compatibility entry
- [store/task-progress-store](./store/task-progress-store.md)
- [store/ui-store](./store/ui-store.md)

### Types

- [types/apollo](./types/apollo.md)
- [types/editor](./types/editor.md)
- [types/entities](./types/entities.md)
- [types/inspector-schema](./types/inspector-schema.md)

## Feedback

- Docs out of sync with code: open a PR under `docs/` with `git grep`
  evidence.
- Suspected implementation bug: run `pnpm test --reporter=verbose`
  first; if a unit test fails, attach it to the issue.
- Performance regressions: include the output of
  `pnpm bench --outputJson` in the PR description. CI gates this via
  `scripts/check-bench-budget.mjs`.
