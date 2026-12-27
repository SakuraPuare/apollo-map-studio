# Apollo Map Studio

Desktop and web editor for Apollo HD map data. The current `v1` line keeps the
browser editor, adds Electron desktop packaging, and supports offline license
activation for distributed desktop builds.

![License](https://img.shields.io/badge/license-CC%20BY--NC%204.0-orange)
![Version](https://img.shields.io/badge/version-1.0.0-green)

## Features

- Import and export Apollo HD maps in binary and text-proto formats.
- Preserve Apollo proto2 optional semantics and map metadata during round trips.
- Edit lanes, roads, junctions, crosswalks, signals, stop signs, speed bumps,
  yield signs, clear areas, RSUs, parking spaces, barrier gates, and PNC
  junctions.
- Derive and reconcile Apollo overlap, lane topology, boundary, and signal
  geometry data.
- Render committed map data through worker-backed cold layers and live edits
  through hot layers for larger map datasets.
- Package signed desktop artifacts for Linux, macOS, and Windows through
  Electron Builder.
- Issue and verify offline activation licenses bound to a local machine.

## Requirements

- Node.js 20+
- pnpm 10+

## Development

```bash
pnpm install
pnpm dev
```

Open `http://localhost:5173` for the web editor.

Optional render diagnostics (dev-only, opt-in; `pnpm dev` is unaffected and
production builds exclude them):

```bash
pnpm dev:scan   # React Scan render overlay
pnpm dev:wdyr   # why-did-you-render console warnings
```

For Electron development:

```bash
pnpm electron:dev
```

## Build And Test

```bash
pnpm typecheck
pnpm lint            # ESLint (incl. React effect anti-patterns) + pinned React Doctor
pnpm lint:oxlint     # Oxlint (shared preset)
pnpm lint:oxlint:types  # type-aware Oxlint via tsrs
pnpm lint:css        # Stylelint (shared preset)
pnpm lint:knip       # unused files / exports / dependencies
pnpm lint:deps       # circular / unresolved module dependencies
pnpm lint:dupes      # duplicated code (jscpd)
pnpm lint:all        # full CI static gate matrix
pnpm format:check    # Prettier (shared preset)
pnpm build:web
pnpm docs:build
pnpm test
pnpm bench --outputJson bench-results.json
node scripts/check-bench-budget.mjs bench-results.json
pnpm verify          # build + typecheck + lint:all + test + Playwright Chromium E2E
```

## Desktop Packaging

```bash
pnpm package:linux
pnpm package:mac
pnpm package:win
```

Build outputs are written to `release/`. CI builds the web artifact first, then
packages desktop artifacts on Linux, macOS, and Windows.

## Project Structure

```text
src/
  components/        React UI, layout, inspector panels, dialogs
  hooks/             MapLibre lifecycle, event routing, layer scheduling
  core/              Domain logic, geometry, FSM, workers, overlap derivation
  io/                Apollo binary/text import and export pipeline
  lib/               Entity operations, schemas, map icons, license bridge
  store/             Zustand stores for map, UI, settings, license, progress
  proto/             Apollo .proto definitions bundled into Vite builds
electron/            Electron main/preload processes and license validation
scripts/             Benchmark budget checks
tools/license-gen/   Offline license key generation and issuing utilities
docs/                VitePress documentation site
```

## CI/CD

GitHub Actions runs typecheck, ESLint (with React effect anti-pattern checks),
Oxlint, type-aware Oxlint via tsrs, Stylelint, Prettier, unit tests, Electron
tests, pinned React Doctor 0.9.23 (`--blocking error`), Knip,
dependency-cruiser, jscpd duplication, web build, and docs build on every push
and pull request. `pnpm lint:all` runs the full static gate matrix locally;
`pnpm verify` also builds, typechecks, and runs unit tests plus Playwright
Chromium E2E. Benchmark budgets run every 20 commits; cross-platform desktop
packaging runs every 50 commits. Tag pushes matching `v*` always run the full
pipeline and publish a GitHub Release.

## License

This project is licensed under the Creative Commons Attribution-NonCommercial
4.0 International license. Commercial use is prohibited.

This repository also includes protocol buffer definitions and logic derived
from the Apollo autonomous driving platform, which is licensed under Apache
2.0. See [LICENSE](./LICENSE) for the full text and third-party notice.
