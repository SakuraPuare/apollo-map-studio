---
title: User Guide Index
description: Entry point and full site map of the Apollo Map Studio user guide — covers onboarding, drawing, Inspector editing, topology, import/export, downsampling and bulk attributes, exact retrace verification, operation videos, and troubleshooting.
---

# User Guide

This guide is written for users of Apollo Map Studio (AMS): HD-map labelling engineers, self-driving simulation engineers, and road-test fleet operators. It explains buttons, shortcuts, and workflows; implementation details live in [Architecture](/en/architecture/), [API](/en/api/), and [Reference](/en/reference/).

::: tip Reading order
First-time users should read **Onboarding → Drawing → Inspection → Topology → Import/Export → Settings and Shortcuts → Troubleshooting**. Readers coming from QGIS or Photoshop can skip onboarding and go directly to [MenuBar & ToolStrip](./menubar-and-toolstrip.md) and [Inspector](./inspector.md).
:::

## Quick start

1. Run `pnpm dev` to launch the editor.
2. Use `File → Import Apollo Map...` to load a `.bin` or `.txt` map.
3. Select a lane, adjust its fields in the Inspector, then press `⌘S` to export.

For problems, start with [Troubleshooting](./troubleshooting.md). Installation and desktop setup are covered in [Installation](./installation.md).

## Site map

The table below organizes every guide page by task. Chinese pages live under `docs/guide/`; both languages share the same information structure.

| Section                   | Page                                                                              | Use it when you need to...                                                                                                 |
| ------------------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **Onboarding**            | [Getting Started](./getting-started.md)                                           | Launch the app, understand the workspace, and complete an import/export loop                                               |
|                           | [Installation](./installation.md)                                                 | Prepare Node, pnpm, Vite, Electron, and desktop packaging prerequisites                                                    |
|                           | [License Activation](./license-activation.md)                                     | Understand offline desktop activation, machine codes, expiry, and read-only mode                                           |
| **Workspace**             | [MenuBar & ToolStrip](./menubar-and-toolstrip.md)                                 | Locate import, export, drawing, and view-switching entry points                                                            |
|                           | [Activity Bar & Panels](./activity-bar-and-panels.md)                             | Use Layer Tree, Search, Inspector, Timeline, and docked side panels                                                        |
|                           | [Command Palette](./command-palette.md)                                           | Search and run actions through `⌘K` / `Ctrl+K`                                                                             |
|                           | [Settings](./settings.md)                                                         | Tune map center, zoom, lane half-width, history depth, and render options                                                  |
| **Drawing & Geometry**    | [Drawing Tools](./drawing-tools.md)                                               | Choose between polyline, Catmull-Rom, Bezier, arc, rectangle, and polygon tools                                            |
|                           | [Drawing Lanes](./drawing-lanes.md)                                               | Create Lane entities and understand boundaries, half-width, neighbors, and junctions                                       |
|                           | [Editing & Snapping](./editing-and-snapping.md)                                   | Move points, snap endpoints, undo/redo edits, and keep topology coherent                                                   |
|                           | [Coordinate System](./coordinate-system.md)                                       | Work with WGS84, UTM, Apollo ENU, and PROJ.4 settings                                                                      |
| **Topology & Elements**   | [Topology](./topology.md)                                                         | Understand predecessor, successor, neighbor, and self-reverse derivation                                                   |
|                           | [Topology & Junctions](./topology-and-junctions.md)                               | Work with junction polygons, lane endpoints, Junction, and PNC Junction                                                    |
|                           | [Map Elements](./map-elements.md)                                                 | Learn what Lane, Junction, Signal, Crosswalk, and other entities represent                                                 |
| **Inspection**            | [Inspector](./inspector.md)                                                       | Edit entity fields, boundary types, speed limits, topology references, and overlap intervals                               |
|                           | [Layer Tree](./layer-tree.md)                                                     | Browse, select, locate, and organize map elements by type                                                                  |
| **0.25 m Retrace**        | [Draw Maps from Blank](/guide/draw-map-from-blank) (Chinese)                      | Redraw map geometry through the real UI and write non-geometry attributes                                                  |
|                           | [Map Downsampling & Bulk Attributes](./map-downsampling-and-attributes.md)        | Toolbox road-point downsampling, the `preserveDerived` invariant, the bulk entity-attributes sheet, and Inspector controls |
|                           | [Exact Retrace & Verification](./exact-retrace-and-verification.md)               | UI-only pipeline: target generation, real-UI drawing, non-geometry completion, strict verification, and sharding           |
|                           | [Per-entity redraw steps](/guide/draw-map-from-blank-steps) (Chinese)             | Per-entity buttons and coordinates for demo, Straight, Parking, and Curve                                                  |
|                           | [Concrete walkthroughs](/guide/tutorial-concrete-walkthroughs) (Chinese)          | Step-by-step coordinates for 4 maps and 5 scenarios                                                                        |
|                           | [Human workflow order](/guide/human-workflow-order) (Chinese)                     | Map order (main road, connections, boundaries, small elements) and scenario order                                          |
|                           | [Error frequency & recovery](/guide/error-frequency-and-recovery) (Chinese)       | Simulated misclicks, wrong tools, and early commits, with undo and recovery paths                                          |
|                           | [Map retrace index](/guide/retrace-maps/) (Chinese)                               | Tutorials, recipes, and per-entity click lists for all maps                                                                |
|                           | [Reproduce Scenarios from Blank](/guide/reproduce-scenarios-from-blank) (Chinese) | Create a blank scenario, place obstacles and ego, configure lights and events, export and compare                          |
|                           | [Scenario retrace index](/guide/retrace-scenarios/) (Chinese)                     | Per-scenario steps for all 20 scenario sets                                                                                |
|                           | [Operation Videos](./operation-videos.md)                                         | Playwright real-UI recording, WebM to animated WebP conversion, and gallery generation                                     |
|                           | [Operation Video Gallery](/guide/retrace-gallery) (Chinese)                       | Animated WebP thumbnails and verification status for every operation                                                       |
| **Import / Export**       | [Import](./import.md)                                                             | Open `.bin`, `.txt`, and `.pb.txt` maps for the first time                                                                 |
|                           | [Importing (deep dive)](./importing.md)                                           | Diagnose projection prompts, header retention, type restoration, and import failures                                       |
|                           | [Export](./export.md)                                                             | Save base_map output as binary or text and understand naming and options                                                   |
|                           | [Exporting (deep dive)](./exporting.md)                                           | Understand topology, overlap, header, editor_meta, and protobuf handling before export                                     |
| **Shortcuts & Recovery**  | [Shortcuts](./shortcuts.md)                                                       | Look up shortcuts, scene-mode bindings, platform mapping, and conflict behavior                                            |
|                           | [Keyboard Shortcuts](./keyboard-shortcuts.md)                                     | Transfer muscle memory from Photoshop, QGIS, VS Code, and similar tools                                                    |
|                           | [Troubleshooting](./troubleshooting.md)                                           | Diagnose Worker, projection, undo, license, import/export, and desktop package issues                                      |
| **Verification & Design** | [Verification Reports](/en/audits/)                                               | Capability audits, retrace verification methods, and historical baselines                                                  |
|                           | [Design Entry](/en/design/)                                                       | Design tokens, color palette, and workspace layout                                                                         |

## Learning paths

### Path A — Build a new HD map from scratch (about 2 hours)

```mermaid
flowchart LR
  A[Getting Started] --> B[Install + Activate]
  B --> C[Draw lanes]
  C --> D[Set width and type<br/>via Inspector]
  D --> E[Create junctions]
  E --> F[Export base_map.bin]
  F --> G[Validate in Apollo]
```

| Step               | Doc                                                 | ETA    |
| ------------------ | --------------------------------------------------- | ------ |
| 1. Start           | [Getting Started](./getting-started.md)             | 5 min  |
| 2. Activate        | [License Activation](./license-activation.md)       | 5 min  |
| 3. Learn elements  | [Map Elements](./map-elements.md)                   | 15 min |
| 4. Draw            | [Drawing Lanes](./drawing-lanes.md)                 | 30 min |
| 5. Edit properties | [Inspector](./inspector.md)                         | 20 min |
| 6. Topology        | [Topology](./topology.md)                           | 20 min |
| 7. Export          | [Export](./export.md) → [Exporting](./exporting.md) | 15 min |

### Path B — Patch an existing map (about 30 minutes)

1. [Import](./import.md) and [Importing](./importing.md) — load the existing `base_map.bin`.
2. Use [Layer Tree](./layer-tree.md) and [Activity Bar & Panels](./activity-bar-and-panels.md#search) to locate the entity.
3. Use [Editing & Snapping](./editing-and-snapping.md) to move control points.
4. Use [Inspector](./inspector.md) to correct fields.
5. [Export](./export.md), preserving the original header and recomputing overlaps as needed.

### Path C — Read-only browsing (about 10 minutes)

Skim [MenuBar & ToolStrip](./menubar-and-toolstrip.md), [Activity Bar & Panels](./activity-bar-and-panels.md), and [Command Palette](./command-palette.md). Trial mode is sufficient for reading maps.

## Persistence map

Every `localStorage` key written by AMS is listed below. All keys use the `apollo-map-studio:` prefix and are written by `src/store/settingsStore.ts` and `WorkspaceLayout/dockviewLayout.ts`.

| Key                                               | Writer                              | Type   | Meaning                        |
| ------------------------------------------------- | ----------------------------------- | ------ | ------------------------------ |
| `apollo-map-studio:historyLimit`                  | `settingsStore.setHistoryLimit`     | number | zundo undo stack depth         |
| `apollo-map-studio:mapCenterLng` / `mapCenterLat` | `settingsStore.setMapCenter`        | number | initial MapLibre center        |
| `apollo-map-studio:mapZoom`                       | `settingsStore.setMapZoom`          | number | initial zoom level             |
| `apollo-map-studio:laneHalfWidth`                 | `settingsStore.setLaneHalfWidth`    | number | default lane half-width (m)    |
| `apollo-map-studio:laneArrowSpacing`              | `settingsStore.setLaneArrowSpacing` | number | arrow symbol spacing (px)      |
| `apollo-map-studio:layout:drawing`                | `WorkspaceLayout/dockviewLayout.ts` | JSON   | drawing-mode dockview snapshot |
| `apollo-map-studio:layout:scene`                  | same                                | JSON   | scene-mode dockview snapshot   |
| `apollo-map-studio:sidebar:view`                  | `SidebarContext`                    | string | last active sidebar view id    |

::: warning Desktop license storage
The desktop (Electron) build also writes `license.json` and `machine.bind` under the OS user-data folder. Activation state is not stored in `localStorage`. See [License Activation](./license-activation.md).
:::

## Design principles

The following principles are drawn from the project [DESIGN.md](https://github.com/SakuraPuare/apollo-map-studio/blob/main/DESIGN.md):

1. **Parametric-first** — control points, widths, and turn types are the data truth; GeoJSON is a render-side artifact.
2. **Cold/hot split** — committed entities are compiled in a worker; in-flight drag previews bypass React via direct `setData()`.
3. **Single-controller FSM** — every mouse and keyboard event crosses `editorMachine` before dispatch.
4. **Anti-corruption adapter (R2)** — UI code never imports `apollo.proto` directly; it goes through `src/core/entityOps.ts`.

## See also

- [Architecture](/en/architecture/) — layering, FSM, workers, and state management
- [Exact Retrace Pipeline](/en/architecture/exact-retrace-pipeline) — downsampled targets, UI-only retrace, strict verification, and media pipeline
- [Design](/en/design/) — visual spec, `ams-*` design tokens, and fonts
- [Reference](/en/reference/) — type, function, and protocol-level references
- [exact-map-cli](/en/reference/exact-map-cli) and [Retrace Scripts](/en/reference/retrace-scripts) — retrace CLI and media scripts
- [Verification Reports](/en/audits/) — capability audits and retrace verification records
- [Design Specs](/en/superpowers/) — focused design specs
- [Changelog](/en/changelog) — release history

## Using the guide

Pages are organized by user task, not by source directory.

| Situation                               | Recommended page                                                                             |
| --------------------------------------- | -------------------------------------------------------------------------------------------- |
| Unsure what a button does               | Start with [MenuBar & ToolStrip](./menubar-and-toolstrip.md), then the panel-specific guide  |
| Imported map appears in the wrong place | Read [Coordinate System](./coordinate-system.md) and [Troubleshooting](./troubleshooting.md) |
| Topology changes are unexpected         | Read [Topology](./topology.md) and [Topology & Junctions](./topology-and-junctions.md)       |
| Bulk-editing entity attributes          | Read [Map Downsampling & Bulk Attributes](./map-downsampling-and-attributes.md)              |
| Preparing an Apollo handoff             | Start with [Export](./export.md), then continue to [Exporting](./exporting.md)               |

## Feedback channels

| Type               | Channel                             |
| ------------------ | ----------------------------------- |
| Doc error          | GitHub Issue tagged `docs:bug`      |
| Doc suggestion     | GitHub Discussion                   |
| Code bug           | GitHub Issue tagged `bug`           |
| Security issue     | DM the maintainer                   |
| Business inquiries | `regulatory.whitefish.gdns@mask.me` |

## VitePress site layout

```
docs/
├── .vitepress/
│   ├── config.ts            ← nav / locales / markdown / build configuration
│   └── sidebars.ts          ← sidebar definitions
├── api/                     ← API documentation (default locale)
├── architecture/            ← architecture pages
├── audits/                  ← verification reports
├── design/                  ← visual spec entry
├── guide/                   ← user guide (default locale)
├── reference/               ← reference tables
├── recipes/                 ← how-to recipes
├── contributing/            ← contributing guide
├── superpowers/             ← focused design specs
└── en/                      ← English mirror (this directory)
```

`vitepress build` outputs to `docs/.vitepress/dist`; CI deploys to GitHub Pages via `.github/workflows/docs.yml`.

## Contributing docs

Write from the reader's task first: describe the scenario, give the workflow, then explain fields and troubleshooting clues. Keep source references brief and treat them as verification points.

1. Add or update the matching page in both language directories.
2. Register the sidebar entry in `docs/.vitepress/sidebars.ts` and, when needed, the navigation in `docs/.vitepress/config.ts`.
3. Preview with `pnpm docs:dev`.
4. Run `pnpm exec vitest run docs/.vitepress` for homepage reachability and `pnpm docs:build` for dead links.

## Glossary

| Term             | Meaning                                                                 |
| ---------------- | ----------------------------------------------------------------------- |
| FSM              | Finite state machine — here specifically `editorMachine`                |
| zundo            | Zustand undo middleware                                                 |
| Action Registry  | Single ActionDef source feeding menu, tool strip, palette, and keys     |
| Cold layer       | GeoJSON layer for committed entities (worker-compiled)                  |
| Hot layer        | In-flight drawing geometry (main-thread `setData`)                      |
| ENU              | East-North-Up — Apollo's internal 2D frame                              |
| WGS84            | Lng/lat (Earth surface)                                                 |
| PROJ.4           | Projection string spec                                                  |
| Overlap          | Constraint entity binding multiple intersecting entities                |
| Batch Attributes | Toolbox bulk entity-attributes sheet editing non-geometry fields as TSV |

## Compatibility matrix

| Component           | Minimum version             |
| ------------------- | --------------------------- |
| Chrome              | 130                         |
| Edge                | 130                         |
| Firefox             | 130                         |
| Safari              | 18                          |
| Electron            | 41                          |
| Apollo HD-map proto | 1.x (Apollo 9.0 compatible) |
| Recommended Node    | 22 LTS                      |
| Recommended pnpm    | 9.x                         |

## Naming conventions

- Files: lowercase with dashes — `menubar-and-toolstrip.md`
- Titles: task-oriented and consistent with the page language
- Section headings: searchable and task-oriented
- Table columns: concise nouns (`Symptom / Cause / Fix`)
