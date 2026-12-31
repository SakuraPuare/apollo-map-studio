# Architecture

> Single-page reference for how `apollo-map-studio` is wired together.
> Updated 2026-12-31 after feature-first architecture migration (Phase 9 + Phase E history below).
> Previously updated 2026-04-11 after Phase 9 (CI perf budget) + Phase E (incremental
> lane decoration).

## Layering

The codebase follows a standard feature-first frontend layout. **Imports
flow downward only**: an `outer` layer may import from any `inner` layer
below it, but not vice versa. An `import/no-cycle` lint rule and
dependency-cruiser guard the graph (`pnpm lint:deps`).

```
src/
  api/            ← external communication boundary: Electron IPC bridge
                    (app-bridge) + web license fetch/bridge
  assets/         ← bundled assets (logo, etc.)
  components/
    ui/           ← generic UI primitives (scroll-area, form-fields)
  features/
    map/          ← MapLibre map domain: MapCanvas, entity mutators,
                    layer configs, map hooks (cold/hot/grid/overlay,
                    event router, mapLibreInit), map icons/layer state
    scenario/     ← scenario domain: scenario document editor, timeline/
                    browser panels, scenario authoring hooks, layer hooks
    editor/       ← map-editing workspace: inspector forms, layer tree,
                    panels, command palette, settings, dialogs, workspace
                    contributions, action/draw hooks
    license/      ← license UI, display helpers, license hook
  hooks/          ← shared generic hooks (useNow, useModalDialog,
                    useResponsiveLayout, useFileDropImport, desktop window)
  layouts/        ← application shell: WorkspaceLayout (+ Dockview layout,
                    lazy panels), MenuBar, ToolStrip, StatusBar,
                    ActivityBar, DesktopTitleBar, overlays
  router/         ← N/A: single-window editor has no client-side routing;
                    window/menu navigation lives in electron/main.cts
  stores/         ← Zustand stores (mapStore, uiStore, settingsStore,
                    scenarioStore, playbackStore, …) + zundo undo middleware
                    + React state contexts (stores/context/)
  styles/         ← global CSS entry + shared `@apollo-frontend/ui` token import
  types/          ← shared domain types (apollo, entities, scenario, …)
  utils/          ← pure helpers (geo, geoJsonHelpers, idGenerator,
                    chunking, schemas, enumLabels, textEditingTarget)

  # Retained domain-engine layers (not UI; kept top-level by design)
  core/           ← domain logic: FSM (XState), geometry, workers, action
                    registry, workspace view registry, entityOps ACL
  io/             ← codecs/ports/adapters: Apollo proto, scenario JSON/xosc,
                    OpenDRIVE, simulation, worker bridges
  application/    ← application orchestration (mapIO, mapProjection,
                    scenarioController)
  config/         ← map constants
  context → moved to stores/context/
  i18n/           ← i18next setup + message catalogs
  proto/          ← .proto sources loaded by import.meta.glob
  dev/            ← opt-in render diagnostics
  test/           ← Vitest setup / shared fixtures
```

| Layer                         | Allowed imports                                                         | Forbidden                                         |
| ----------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------- |
| `types/`, `config/`, `utils/` | other leaf helpers, `types/`, `config/`                                 | stores, features, layouts, components             |
| `core/`                       | `core/`, `types/`, `config/`, `utils/`                                  | anything in `stores/`, `components/`, `layouts/`  |
| `io/`                         | `io/`, `core/`, `types/`, `config/`, `utils/`                           | `stores/`, `components/`, `layouts/`, `features/` |
| `stores/`                     | `core/`, `io/`, `api/`, `types/`, `utils/`, `application/`              | `features/` UI, `layouts/`, `components/`         |
| `api/`                        | `types/`, `i18n/`                                                       | UI layers                                         |
| `features/*`                  | `core/`, `io/`, `stores/`, `api/`, `utils/`, `types/`, `components/ui/` | `layouts/` (layouts wiring lives in `layouts/`)   |
| `hooks/`                      | `core/`, `io/`, `stores/`, `api/`, `utils/`, `types/`                   | `features/`, `layouts/`, `components/`            |
| `layouts/`                    | everything                                                              | — (application shell, top of the UI stack)        |

Notes:

- `packages/{core,viewer,scenario-editor}` are independent workspace
  packages with their own build/release chain (`packages-v*` tarballs).
  They resolve the repo root `@/` alias to `src/` and are not moved.

## Anti-corruption layer (R2)

The Apollo proto types live in `src/types/apollo.ts`. Without insulation,
a proto v2 upgrade would cascade through every UI file that touched
`ApolloEntity`. The fix is `src/core/entityOps.ts`: a single module that
collects all proto-aware operations behind proto-agnostic `MapEntity`
helpers.

Anything that touches Apollo proto internals (`apolloCompile.ts`,
`getApolloEditPoints`, etc.) flows **only** through `entityOps`. UI code
imports from `@/core/entityOps`, never directly from `@/core/geometry/apolloCompile`.

Audit before each refactor:

```
git grep "from '@/core/geometry/apolloCompile'" -- 'src/features/**' 'src/hooks/**'
```

A non-empty result means a new leak — fix it before merging.

## State management

### Stores (Zustand + zundo)

| Store           | Scope                                                     | Undoable                               |
| --------------- | --------------------------------------------------------- | -------------------------------------- |
| `mapStore`      | entities (Map<id, MapEntity>)                             | yes (zundo `partialize: { entities }`) |
| `uiStore`       | grid/snap toggles, cursorLngLat, layerStates, currentZoom | no — UX preferences, not history       |
| `settingsStore` | historyLimit, mapZoom, laneHalfWidth                      | no — user prefs                        |

**R1 closure** (`useActionDispatcher.ts:76-82`): the undo dispatcher
sends `CANCEL` to the FSM **before** invoking `temporal.undo()`. Without
this, mid-draw Ctrl+Z left FSM `drawPoints` stale while `mapStore.entities`
rolled back, corrupting the next CONFIRM. Regression test:
`src/features/editor/hooks/__tests__/undoCancel.test.ts`.

### FSM (XState 5)

`src/core/fsm/editorMachine.ts` is the source of truth for editor state,
implemented with XState 5's typed `setup({}).createMachine(...)` pattern.

Drawing states: `drawPolyline`, `drawCatmullRom`, `drawBezier`, `drawArc`,
`drawRotatedRect`, `drawPolygon`. Each transitions to `idle` on
`CONFIRM` or `DOUBLE_CLICK`. Selection/edit states: `selected`, `editingPoint`.

`useDrawCommit` subscribes to FSM transitions and calls `mapStore.addEntity`
when a draw state exits to idle. **It reads the POST-transition snapshot**
so that `removeLastPoint` (DOUBLE_CLICK guard) propagates without an
off-by-one.

## Action Registry (R5)

`src/core/actions/registry.ts` is the single source of truth for all
user-executable actions. Each `ActionDef` declares:

- id (literal union, statically checked)
- label, shortcut, keybinding
- icon (string name resolved by `src/components/ui/icon-registry.ts`)
- category, menu, menuOrder
- inCommandPalette flag
- drawTool (for tool actions)

Consumers:

- `MenuBar` → `getMenuActions(menu)`
- `CommandPalette` → `getCommandPaletteActions()`
- `ToolStrip` → `getToolAction(drawTool)` + `ACTION_MAP.get(id)`
- Keyboard handler → `getKeyBindingActions()` + `matchesKeybinding`

Adding a new action requires touching only `registry.ts` (and optionally
`elements.ts` for draw tools that need a new element type).

## Cold layer pipeline

The map has two GeoJSON sources: **cold** (committed entities, expensive
to compile, rarely changes per-frame) and **hot** (live drag preview,
recomputed every frame).

### Cold layer flow

```
mapStore.entities  →  useColdLayer (RAF coalesced)
                          │
                          ↓
              SpatialWorkerBridge.send()  ← postMessage clone boundary
                          │
                          ↓
                  spatial.worker.ts
                  ├── featureCache       (raw compiled features per entity)
                  ├── decorationCache    (post-stitch boundary decoration per lane)
                  ├── junctionGraph      (LaneJunctionGraph: endpoint deps)
                  ├── tree (RBush)       (spatial index for hitTest)
                  │
                  ├── SYNC          → full rebuild
                  ├── INCREMENTAL   → affected-set re-decoration only
                  └── HIT_TEST      → RBush search + Mercator-aware geo distance
                          │
                          ↓
                  COLD_READY response   ← postMessage clone boundary
                          │
                          ↓
              maplibre GeoJSONSource.setData()
```

### Phase E incremental decoration (N1 partial)

Boundary decoration (`decorateBoundary` in `laneJunctions.ts`) is the
dominant cost of `buildFeatureCollection` (~3ms × N lanes for naïve full
rebuild). The Phase E optimization caches decoration features per lane
in `decorationCache: Map<lane_id, Feature[]>` and only re-decorates
the affected set on INCREMENTAL.

Affected set on INCREMENTAL = pre-update dependents ∪ changed lanes ∪
post-update dependents, computed via `LaneJunctionGraph.getDependents(id)`
in O(K) where K = junction fan-out (typically 2-4).

Junction stitching itself still runs over every junction every time —
it's cheap (~0.01ms per junction) and idempotent (non-affected lanes
get the same join values back). Only decoration is incremental.

### Hot layer flow

`useHotLayer` listens to FSM state for the in-flight drawing/edit and
calls `setData` directly with a small client-side feature collection.
No worker, no caching — it's recomputed every animation frame.

## Quality gates

CI runs on every PR + push to main/v1 (`.github/workflows/ci.yml`):

1. `pnpm typecheck` — `tsc --noEmit`
2. `pnpm lint` — ESLint 9 flat config (react-hooks, basic TS, React effect
   anti-patterns) + pinned React Doctor 0.9.23 (`--blocking error`); CI runs
   ESLint and React Doctor as separate quality-matrix tasks
3. `pnpm lint:all` — full static gate matrix: ESLint, Oxlint, type-aware
   Oxlint (tsrs), Stylelint, Prettier, Knip, dependency-cruiser, jscpd, and
   React Doctor; CI runs these as separate quality-matrix tasks
4. `pnpm format:check` — Prettier (shared preset; also part of `lint:all`)
5. `pnpm test` / `pnpm test:electron` — Vitest and Electron unit tests
6. `pnpm bench --outputJson bench-results.json` — Vitest benchmarks
   (every 20 commits, and always on `v*` tags)
7. `node scripts/check-bench-budget.mjs bench-results.json` — perf
   regression guard against `scripts/bench-budgets.json`
8. `pnpm verify` — local full gate: `build`, `typecheck`, `lint:all`,
   `test`, and Playwright Chromium E2E (`test:e2e`)

Local: `husky` pre-commit hook runs `lint-staged` (`eslint --fix` +
`prettier --write` on changed TS/TSX, `stylelint --fix` + `prettier --write`
on changed CSS, `prettier --write` on JSON/MD/YAML).

## Critical files (single-glance reference)

| Concern              | File                                                               |
| -------------------- | ------------------------------------------------------------------ |
| FSM source of truth  | `src/core/fsm/editorMachine.ts`                                    |
| Action registry      | `src/core/actions/registry.ts`                                     |
| Apollo proto adapter | `src/core/entityOps.ts`                                            |
| Undo CANCEL closure  | `src/features/editor/hooks/useActionDispatcher.ts:76-82`           |
| Cold layer worker    | `src/core/workers/spatial.worker.ts`                               |
| Junction dep graph   | `src/core/workers/laneJunctionGraph.ts`                            |
| Junction stitching   | `src/core/geometry/laneJunctions.ts`                               |
| Worker protocol      | `src/core/workers/protocol.ts`                                     |
| dblclick dedup       | `src/features/map/hooks/useMapEventRouter.ts` (`isDuplicateInput`) |
| Workspace layout     | `src/layouts/WorkspaceLayout.tsx`                                  |
| Cold layer hook      | `src/features/map/hooks/useColdLayer.ts`                           |
| Hot layer hook       | `src/features/map/hooks/useHotLayer.ts`                            |
| Map event router     | `src/features/map/hooks/useMapEventRouter.ts`                      |
| Inspector forms      | `src/features/editor/components/panels/InspectorForms.tsx`         |
| ToolStrip            | `src/layouts/ToolStrip.tsx`                                        |
| Perf budget script   | `scripts/check-bench-budget.mjs`                                   |
| CI workflow          | `.github/workflows/ci.yml`                                         |

## Design tokens (ams-\* / shared @apollo-frontend/ui)

Visual styling routes through semantic Tailwind 4 tokens owned by
`@apollo-frontend/ui/tokens.css`, imported at the top of
`src/styles/index.css`. The shared catalogue covers backgrounds, surfaces,
borders, text tiers, status colors, accent, shape, elevation, and type.
Map Studio is dark-only: `index.html` and `src/main.tsx` set
`data-theme="dark"` on `<html>`, selecting the shared dark palette. The
legacy `ams-*` aliases (`bg-ams-bg-base`, `text-ams-text-primary`,
`border-ams-border-subtle`, ...) remain mapped in the shared `@theme inline`
block; new code SHOULD prefer the canonical shared utilities
(`bg-bg`, `bg-surface`, `text-fg`, `text-fg-secondary`, ...).

**Add or change a token**: edit `packages/ui/styles/tokens.css` in
`@apollo-frontend/ui`, release a new package version, and bump the vendored
tarball under `vendor/apollo-frontend/`. Keep names _semantic_
(`surface-hover`, `fg-muted`) rather than _hue-based_ (`zinc-700`,
`gray-400`) so future palette swaps don't ripple into component code.

**Use a token**: replace raw Tailwind colour classes with a semantic
token — `bg-zinc-950` → `bg-bg` (legacy alias `bg-ams-bg-base`),
`text-cyan-400` → `text-primary` (legacy alias `text-ams-accent`). When in
doubt, prefer the closest semantic match (e.g. inactive icons →
`text-fg-disabled`). Reach for a new token only when an existing one cannot
honestly describe the intent.

**Shared helpers**: import `cn` and `scrollAreaClassName` from
`@apollo-frontend/ui` instead of defining local duplicates.

**Migration policy**: tokens are introduced incrementally. New
components SHOULD use semantic token classes from day one. Existing
components get migrated opportunistically (when otherwise touched) or via
dedicated PRs — `StatusBar` and `ActivityBar` are the reference migrations.
Avoid bulk grep-and-replace passes that touch hundreds of files in one go;
prefer one component family at a time so visual review stays tractable.

**Out of scope (future work)**: motion tokens and the long-promised oklch
palette swap. None of these are needed for the current PoC; introduce them
when a real component requires the distinction.
