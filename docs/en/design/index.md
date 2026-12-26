---
title: Design Entry
description: Entry point for the Apollo Map Studio design system — design tokens, color palette, workspace layout, and Inspector visual specifications.
---

# Design Entry

The design section describes Apollo Map Studio's visual language, workspace layout, and design-token system. Token injection mechanics and component usage live in the Architecture and Reference sections.

## Visual system

| Topic                      | Page                                                             | Contents                                                                                 |
| -------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Design tokens reference    | [design-tokens](../reference/design-tokens.md)                   | Definitions and values for typography, spacing, radius, shadow, motion, and color tokens |
| Color palette              | [color-palette](../reference/color-palette.md)                   | `ams-*` semantic colors, dark variants, and Dockview variables                           |
| Design tokens architecture | [design-tokens (architecture)](../architecture/design-tokens.md) | Tailwind 4 `@theme` injection, token naming, and consumption                             |
| Workspace layout           | [workspace-layout](../architecture/workspace-layout.md)          | Menubar, ToolStrip, Activity Bar, Dockview panels, and StatusBar structure               |
| Inspector system           | [inspector-system](../architecture/inspector-system.md)          | Inspector form schemas, validation, and layout conventions                               |

## Design principles

- **Parametric-first** — control points, widths, and turn types are the data truth; GeoJSON is a render artifact.
- **Cold/hot split** — committed geometry is compiled in a worker; in-flight editing geometry renders per frame on the main thread.
- **Single FSM controller** — interaction events are dispatched through `editorMachine`.
- **Anti-corruption adapter** — UI code never depends directly on Apollo protos; it uses `entityOps`.

## Related documentation

- [User Guide Index](/en/guide/) — interface and workflow documentation for users
- [Architecture Entry](/en/architecture/) — layered architecture, rendering pipeline, and state management
- [Design Specs](/en/superpowers/) — focused design specifications and acceptance baselines
- [Contributing](/en/contributing/) — code style and commit conventions
