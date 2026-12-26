---
layout: home

hero:
  name: Apollo Map Studio
  text: HD Map Editor for Apollo
  tagline: Import, visualise, edit, derive topology, recompute overlaps, and round-trip Apollo base_map data in binary and text protobuf — across Web and Electron desktop.
  image:
    src: /logo.svg
    alt: Apollo Map Studio
  actions:
    - theme: brand
      text: Get Started
      link: /en/guide/getting-started
    - theme: alt
      text: Import Your First Map
      link: /en/guide/import
    - theme: alt
      text: Architecture Overview
      link: /en/architecture/overview
    - theme: alt
      text: GitHub
      link: https://github.com/SakuraPuare/apollo-map-studio

features:
  - title: Full Apollo Element Coverage
    details: Edit every base_map entity — Lane, Junction, PNC Junction, ParkingSpace, Crosswalk, Signal, StopSign, SpeedBump, YieldSign, ClearArea, Boundary, Region — with first-class visual tooling; Inspector forms cover boundary types, samples, topology references, overlaps, and map metadata.

  - title: Drawing & Geometry Editing
    details: Polyline, Catmull-Rom, Bezier, Arc, Rotated Rect, and Polygon tools with click-to-draw, Enter-to-commit, control point dragging, snapping, and multi-selection moves; numeric geometry editors support point coordinates, add/remove, and closed-ring handling.

  - title: Topology & Overlap Derivation
    details: Predecessor, successor, neighbor, self_reverse, junction_id, and overlap_id are recomputed from lane endpoints, geometric adjacency, reverse twins, and junction polygon intersection; the incremental pipeline only recomputes affected subsets while preserving user overrides, official IDs, and existing intervals.

  - title: Apollo Round-Trip IO
    details: Import and export .bin, .txt, and .pb.txt protobuf encodings, preserving header, projection, bounds, and untouched fields; the export option controls whether editor_meta is written.

  - title: Workbench & Inspector
    details: Menubar, ToolStrip, Activity Bar, resettable Dockview workspace, Outline, Layer Tree, Search, Inspector, Timeline, and StatusBar — every panel can be docked, floated, or rearranged, with forms for lanes, roads, junctions, overlaps, signals, parking spaces, and more.

  - title: Cold / Hot Layered Rendering
    details: The Cold Layer maintains a spatial index, decoration cache, and RBush in a Web Worker; the Hot Layer redraws live previews per frame on the main thread; incremental decoration only re-renders affected lanes.

  - title: Web & Desktop, One Codebase
    details: Vite-powered web editor for development and an Electron desktop shell with Linux AppImage, macOS DMG, and Windows NSIS packaging, offline machine-bound licensing, and read-only degradation.

  - title: Scenario Authoring & Replay
    details: Scenario mode provides semantic forms, the ScenarioPropertiesEditor form tree (including extension blocks and grading configuration), and per-field JSON editing for unknown fields; replay covers lane following, static-obstacle avoidance, and triggered actions.

  - title: 0.25 m Downsampling & Bulk Attributes
    details: Toolbox road-point downsampling reduces curve points while preserving topology, attributes, and overlaps; the bulk entity-attributes sheet edits lane, road, overlap, signal, and line fields as TSV with atomic row application and undo.

  - title: UI-Only Retrace & Strict Verification
    details: Maps are drawn from a blank workspace through the real UI, with non-geometry fields written through Inspector forms and the bulk attributes sheet; scenarios are authored through semantic UI and the form tree. The verifier compares non-geometry fields strictly and reports numeric geometry deviation.

  - title: Operation Recording & Gallery
    details: Every map and scenario operation is recorded through the real UI with Playwright, collapsing the left sidebar and following the active entity with the camera; raw WebMs are converted to animated WebP and published in the operation video gallery.

  - title: Complete CI Pipeline
    details: typecheck, ESLint, Prettier, and Vitest run on every change; benchmarks with regression budgets run periodically; the docs build checks dead links and homepage reachability.
---

<div class="vp-doc" style="max-width: 1152px; margin: 4rem auto 0; padding: 0 2rem;">

## Documentation map

Use the table below to find the right entry point; the [User Guide Index](/en/guide/) lists every guide page.

| Goal                                  | Start here                                                                                                                                                                      |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Try AMS for the first time / site map | [User Guide Index](/en/guide/) · [Quick Start](/en/guide/getting-started)                                                                                                       |
| Import, inspect, and export base_map  | [Import](/en/guide/import) → [Import Deep Dive](/en/guide/importing) · [Inspector](/en/guide/inspector) · [Export](/en/guide/export) → [Export Deep Dive](/en/guide/exporting)  |
| Draw lanes and connect them           | [Drawing Tools](/en/guide/drawing-tools) → [Drawing Lanes](/en/guide/drawing-lanes) · [Editing & Snapping](/en/guide/editing-and-snapping)                                      |
| Coordinates, topology, shortcuts      | [Coordinate System](/en/guide/coordinate-system) · [Topology](/en/guide/topology) · [Topology & Junctions](/en/guide/topology-and-junctions) · [Shortcuts](/en/guide/shortcuts) |
| 0.25 m downsampling & bulk attributes | [Map Downsampling & Bulk Attributes](/en/guide/map-downsampling-and-attributes)                                                                                                 |
| Draw official maps from blank         | [Draw Maps from Blank](/guide/draw-map-from-blank) (Chinese) · [Per-entity steps](/guide/draw-map-from-blank-steps) (Chinese)                                                   |
| Reproduce scenarios from blank        | [Reproduce Scenarios from Blank](/guide/reproduce-scenarios-from-blank) (Chinese)                                                                                               |
| Exact retrace & strict verification   | [Exact Retrace & Verification](/en/guide/exact-retrace-and-verification) · [Verification Reports](/en/audits/)                                                                  |
| Operation videos & gallery            | [Operation Videos](/en/guide/operation-videos) · [Operation Video Gallery](/guide/retrace-gallery) (Chinese)                                                                    |
| Hack on internals                     | [Architecture Entry](/en/architecture/) · [Architecture Overview](/en/architecture/overview) · [Exact Retrace Pipeline](/en/architecture/exact-retrace-pipeline)                |
| API & module contracts                | [API Overview](/en/api/) · [MapAttributesDialog](/en/api/components/map-attributes-dialog) · [Toolbox Geometry Tools](/en/api/core/toolbox-geometry-tools)                      |
| Reference tables & retrace tools      | [Reference Overview](/en/reference/) · [exact-map-cli](/en/reference/exact-map-cli) · [Retrace Scripts](/en/reference/retrace-scripts)                                          |
| Add a new action / tool / element     | [Recipes](/en/recipes/) · [Adding a New Action](/en/recipes/adding-a-new-action)                                                                                                |
| Contribute code, tests, and PRs       | [Contributing](/en/contributing/) · [Development Setup](/en/contributing/development-setup) · [Testing](/en/contributing/testing)                                               |
| Capability & retrace verification     | [Verification Reports](/en/audits/)                                                                                                                                             |
| Visual spec & design tokens           | [Design Entry](/en/design/)                                                                                                                                                     |
| Focused design specs                  | [Design Specs](/en/superpowers/)                                                                                                                                                |
| Activate a desktop license            | [License Activation](/en/guide/license-activation)                                                                                                                              |

## Key concepts

- **base_map** — the source HD map format from Apollo; the editor's input and output reference.
- **MapEntity** — internal entity abstraction, kept proto-agnostic by `entityOps`.
- **Cold / Hot Layer** — committed geometry (cold) and in-flight drawing or editing geometry (hot) flow through different render pipelines.
- **FSM** — XState 5 `editorMachine`, the single source of truth for interaction state.
- **Junction Graph** — endpoint-dependency graph used for incremental decoration.
- **Overlap** — N : N references between geometrically overlapping elements (e.g. lane × signal, lane × crosswalk).
- **Batch Attributes** — the Toolbox bulk entity-attributes sheet that edits non-geometry fields as TSV and applies rows atomically.

## Status

- **Current version**: `v1.0.0`
- **License**: [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)
- **Chinese Documentation**: [简体中文](/)
- **Changelog**: [Changelog](/en/changelog)

</div>
