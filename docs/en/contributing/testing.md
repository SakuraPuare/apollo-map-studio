---
title: Testing
description: Vitest patterns, fixtures, regression tests, Web/Electron E2E, and the exact map/scenario retrace verification commands.
---

# Testing

Testing uses Vitest 5. Follow "test the deterministic, the previously broken, and the public contracts." Where a bug fired, add a regression; where coverage is zero, either delete or test.

::: tip Status

- Unit tests live in `__tests__/` next to the code they test.
- Benchmarks live in `*.bench.ts` next to the code.
- Web E2E lives in `tests/e2e/` and uses Playwright + Chromium for browser/renderer workflows.
- Electron E2E lives in `electron-e2e/` and uses Playwright Electron to launch the real desktop shell.
- `pnpm test:electron` is not E2E; it runs main/preload/license unit tests with `node --test`.

Regular CI runs `pnpm test` and `pnpm test:electron`; Web/Electron E2E are targeted or release-before checks unless the workflow explicitly adds them. Before a release, `pnpm verify` runs build + typecheck + `pnpm lint:all` (ESLint, Oxlint including type-aware, Stylelint, Prettier, Knip, dependency-cruiser, jscpd, pinned React Doctor 0.9.23) + `pnpm test` + Playwright Chromium E2E (`pnpm test:e2e`) in one pass.
:::

## Command cheat-sheet

```bash
pnpm test                                    # full
pnpm test src/core/elements                  # subset
pnpm test --watch                            # watch
pnpm test --reporter=verbose                 # per-it output
pnpm test --coverage                         # v8 coverage
pnpm test --update                           # update snapshots (rare)
pnpm test:e2e                                # Web E2E: Chromium + Vite test server
pnpm test:e2e:ci                             # Install Chromium/deps, then run Web E2E
pnpm test:electron                           # Electron main/preload/license unit tests
pnpm test:electron:e2e                       # Electron desktop E2E
pnpm verify                                  # build + typecheck + lint:all + test + Playwright E2E
```

On Linux without `DISPLAY`, Electron E2E needs `xvfb-run`. The script uses it automatically when available; otherwise install xvfb or run `xvfb-run -a pnpm test:electron:e2e`.

## Layout convention

```
src/
├── core/
│   ├── elements/
│   │   ├── lane.ts
│   │   ├── lane.bench.ts
│   │   └── __tests__/
│   │       └── lane.test.ts
│   └── fsm/
│       ├── editorMachine.ts
│       └── __tests__/
│           └── editorMachine.test.ts
└── hooks/
    ├── useDrawCommit.ts
    └── __tests__/
        ├── useDrawCommit.test.ts
        ├── undoCancel.test.ts        # undo/FSM ordering regression
        └── clickDedup.test.ts        # double-click regression
```

## Exact retrace testing and verification

Exact retrace covers two contracts:

- **Maps**: entities are matched by `entityType + id` (order-insensitive); all non-geometry fields (`header`, `editor_meta` presence, attributes, topology, road sections, overlap membership, etc.) must be equal; geometry is reported as a numeric deviation in meters, and missing geometry is a failure.
- **Scenarios**: the exported JSON is deep-compared with the original source JSON (`abs 1e-6 / rel 1e-12`, array order strict), plus semantic fields and raw-only extra fields.

For architecture and invariants see [Exact retrace pipeline](../architecture/exact-retrace-pipeline.md); for flags see [exact-map-cli reference](../reference/exact-map-cli.md) and [retrace scripts reference](../reference/retrace-scripts.md); for the user-facing workflow see [Exact Retrace and Verification](../guide/exact-retrace-and-verification.md).

::: tip Environment

- Requires Node 22.22.1+, pnpm 11.5.2, and Playwright Chromium (`pnpm test:e2e:ci` or `pnpm exec playwright install chromium`).
- Run long-running E2E and recording in isolated working directories with private preview ports; concurrent runs must not share one preview instance. `record-exact-videos.mjs` creates a unique Playwright `--output` directory per run, but `--out` must still be isolated by the caller.
- Large full-sweep retraces are best run on a dedicated build machine or CI runner with the same commands.
  :::

### Command cheat-sheet

```bash
# 1) Preview service (recommended to start explicitly for long E2E and pass PLAYWRIGHT_BASE_URL)
pnpm build:web
pnpm exec vite preview --host 127.0.0.1 --port 4460 --strictPort

# 2) Generate 0.25 m downsampled targets through real UI (all maps; or BUILD_RETRACE_TARGET_MAP=demo,borregas_ave)
BUILD_RETRACE_TARGET_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium

# 3) Target → drawing recipe, attribute sheet, and metadata (draw.json / attributes.json / target-meta.json)
node scripts/exact-map-cli.mjs build-recipes

# 4) Pure-UI exact map retrace (single map / all)
EXACT_RETRACE_MAP=demo,borregas_ave PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium
EXACT_RETRACE_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium

# 5) Offline strict verification (strict non-geometry + geometry deviation; writes .tmp/retrace-reports/map-exactness.json)
node scripts/exact-map-cli.mjs verify

# 6) Scenarios: 3 representative / full real-UI authoring
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts --project=chromium
DRAW_ALL_SCENARIOS=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts --project=chromium

# 7) Offline scenario recheck (export JSON vs original source JSON)
RETRACE_EXPORT_DIR=.tmp/draw-recipes/exported/scenarios \
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/verify-retrace-exports.spec.ts --project=chromium

# 8) Related unit tests
pnpm test scripts/__tests__/exact-map-compare.test.ts
pnpm exec vitest run --config tests/e2e/helpers/__tests__/vitest.config.ts
pnpm test src/features/editor/components/panels/__tests__/mapAttributesDialog.ssr.test.tsx
pnpm test src/features/editor/components/panels/__tests__/mapAttributesDialog.model.test.tsx
pnpm test src/features/editor/components/panels/__tests__/inspectorEditing.ssr.test.tsx
pnpm test src/core/elements/__tests__/renameEntityIds.test.ts
```

### Exact map retrace

- **Target generation prerequisite**: `tests/e2e/build-retrace-targets.spec.ts` skips by default (without `BUILD_RETRACE_TARGET_*`); per-map test timeout is 2 h. Outputs: `.tmp/retrace-targets/<map>/{base_map.txt, target-report.json}`. Regenerating a target deletes old `draw.json`, `attributes.json`, and `target-meta.json`, so `build-recipes` must rerun.
- **Retrace test**: `tests/e2e/exact-retrace-maps.spec.ts` selects with `EXACT_RETRACE_MAP=a,b` or `EXACT_RETRACE_ALL=1` (includes standard maps and discovered extra target directories); maps missing `draw.json`, `attributes.json`, or `base_map.txt` are skipped; per-map timeout is 24 h. Flow is pure UI: real-mouse geometry drawing (with dummy fallback for degenerate lanes and rejected commits) → Toolbox **Entity attributes…** bulk TSV non-geometry sheet (parser/apply live in `src/core/elements/attributes/`) → Metadata form header/projection/bounds with `Include editor metadata` unchecked → `File → Export Apollo Map (.txt)`. Outputs: `.tmp/retrace-exports/maps/<map>.txt`, `.tmp/retrace-exports/screenshots/<map>.png`, `.tmp/retrace-reports/exact-maps/<map>.json`.
- **Draw-only switch**: `EXACT_MAP_DRAW_ONLY=map1,map2` runs only real-UI drawing, skipping attributes, header, screenshot, and export; it produces no complete export and cannot pass `verify`.
- **Strict verification**: `node scripts/exact-map-cli.mjs verify` runs `compareExactMapTrees` on `<targetDir>/<map>/base_map.txt` and `<exportDir>/<map>.txt`: entities matched by `entityType + id` (order-insensitive), non-geometry fields strictly equal (CLI default `abs 1e-6 / rel 1e-12`, including header and `editor_meta` presence), geometry reported as max/mean deviation in meters, and missing geometry fails the map. It can also run through the Playwright wrapper:

  ```bash
  RETRACE_TARGET_DIR=.tmp/retrace-targets \
  RETRACE_MAP_EXPORT_DIR=.tmp/retrace-exports/maps \
    pnpm exec playwright test tests/e2e/verify-retrace-map-exports.spec.ts --project=chromium
  ```

- **Expected result**: every verified map reports `exact=true`, `nonGeometryDiffs=0`, `entitySetDiffs=0`, `geometryMissing=0`; `maxDelta` is at floating-point error level and `geometryMaxDeltaMeters` / `geometryMeanDeltaMeters` are finite meter values. If the target directory contains draw-only partition directories with no export, a full `verify` marks them `missing export file`; use `--map` for complete maps or prepare a corresponding export for each target directory.

### Exact scenario retrace and offline verification

- `tests/e2e/reproduce-scenarios-from-blank.spec.ts` runs 3 representative scenarios by default (classic / simple OpenSCENARIO / complex OpenSCENARIO); full sweep requires `DRAW_ALL_SCENARIOS=1` (per-test timeout 6 h). Optional env vars: `DRAW_SCENARIO_ONLY=<substring list>`, `DRAW_SCENARIO_SHARD=<i>/<total>` (`index % total === i - 1`), `DRAW_SCENARIO_RESUME=1` (skip when export JSON exists), `DRAW_SCENARIO_SCREENSHOTS=1`. Export JSON goes to `.tmp/draw-recipes/exported/scenarios/<recipeName>.json`.
- Each scenario is created from a blank workspace through `File → New Scenario`, uses canvas tools and Inspector to author ego/obstacles/traffic lights, then completes remaining fields through the `ScenarioPropertiesEditor` form tree (including extension blocks, grading block, and per-field JSON controls for schema-external fields); no full-document Raw JSON template paste is used. After export, the spec asserts `authoredModelDiffs / jsonDiffs / semanticDiffs / rawExtraDiffs` are all empty. The source JSON path comes from the recipe; `assets/scenario_sets/**` source files must exist.
- Offline re-check `verify-retrace-exports.spec.ts` reads `RETRACE_EXPORT_DIR` (default `.tmp/draw-recipes/exported/scenarios`), compares each manifest scenario's export with source JSON (`diffScenarioJson` tolerance `abs 1e-6 / rel 1e-12`), and asserts the verified count equals the manifest length.
- **Expected result**: representative 3/3 pass; full re-check logs `[verify-exports] ... verified=N/N failures=0`.

### Recording, WebP, and gallery

```bash
# Record all operations (maps/scenarios separately in parallel; or select subsets with --maps/--scenarios)
node scripts/record-exact-videos.mjs --maps all --scenarios none --workers 8
node scripts/record-exact-videos.mjs --maps none --scenarios all --workers 10 --resume

# Draw-only run (attributes/header/export skipped)
EXACT_MAP_DRAW_ONLY=sunnyvale_loop,sunnyvale_big_loop \
  node scripts/record-exact-videos.mjs --maps sunnyvale_loop,sunnyvale_big_loop --scenarios none --workers 2

# WebM → animated WebP → gallery page
pnpm media:retrace
pnpm gallery:retrace
```

- Map retracing always calls `prepareRecordingView` (collapsing the left sidebar) and uses `recordingView: true` so the drawing camera follows the current entity; scenario recording collapses the sidebar only when `RECORD_EXACT=1` and frames the whole scenario between steps. Recording specs hand navigation/initialization to the retrace helpers to avoid duplicate navigation; when `RECORD_EXACT=1` hides the sidebar, scenario title/summary assertions are visibility-gated and final obstacle/traffic-light counts are checked through the live raw bridge. Raw WebM and metadata stay local in `.tmp/retrace-videos-raw/` (not git), while `docs/public/retrace-media/*.webp`, same-name sidecars, and the generated `docs/guide/retrace-gallery.md` are committed.
- The full matrix consists of the 16 standard maps (or discovered extra targets) and all scenarios in the manifest; the gallery parses exactness status from raw metadata, WebP sidecars, and verification reports (auto-discovered or via `--verification`).
- Transcoding needs `ffmpeg` (with `libwebp_anim` encoder) and `ffprobe`, or ffmpeg + WebP tools `img2webp`; self-check with `ffmpeg -hide_banner -encoders | grep -i webp`. Detailed flags and fallback are in [retrace scripts reference](../reference/retrace-scripts.md).
- Preview E2E needs Chromium: `pnpm test:e2e:ci` (or `pnpm exec playwright install chromium`); `record-exact-videos.mjs` requires `dist/index.html` before auto-starting preview, or pass `--build`.

## AAA structure

```ts
import { describe, it, expect } from 'vitest';
import { createLane } from '@/core/elements/lane';

describe('createLane', () => {
  it('produces a lane with default speed limit 60', () => {
    // Arrange
    const points = [
      [0, 0],
      [1, 0],
      [2, 0],
    ] as const;

    // Act
    const lane = createLane(points);

    // Assert
    expect(lane.entityType).toBe('lane');
    expect(lane.speedLimit).toBe(60);
    expect(lane.centralCurve.segments).toHaveLength(2);
  });
});
```

::: warning One `it` = one assertion topic
Don't pile many expectations into one `it`. When it fails you can't tell which slipped.
:::

## Fixtures

Shared fixtures live in `src/__fixtures__/`:

```ts
// src/__fixtures__/sampleLanes.ts
import { createLane } from '@/core/elements/lane';

export const horizontalLane = createLane([
  [0, 0],
  [1, 0],
]);
export const verticalLane = createLane([
  [0, 0],
  [0, 1],
]);
export const sampleMap = new Map([
  [horizontalLane.id, horizontalLane],
  [verticalLane.id, verticalLane],
]);
```

::: tip No global setup/teardown
Vitest is ESM + functional. Each `it` builds its own data, independent and explicit.
:::

## Regression tests

When you fix a bug, **always** add a test. Test names reference the issue or commit.

### Example 1: `undoCancel.test.ts`

```ts
// src/hooks/__tests__/undoCancel.test.ts
it('cancels FSM before zundo undo to avoid stale drawPoints', () => {
  startDrawing();
  addPoint([0, 0]);
  addPoint([1, 0]);
  expect(actor.getSnapshot().context.drawPoints).toHaveLength(2);

  dispatch('edit.undo');

  // FSM must receive CANCEL first
  expect(actor.getSnapshot().value).toBe('idle');
  expect(actor.getSnapshot().context.drawPoints).toEqual([]);
});
```

### Example 2: `clickDedup.test.ts`

```ts
it('does not commit twice when MOUSE_DOWN coincides with DOUBLE_CLICK', () => {
  startDrawing();
  addPoint([0, 0]);

  // Simulate double-click: both events arrive
  fireMouseDown([1, 0]);
  fireDoubleClick([1, 0]);

  expect(mapStore.getState().entities.size).toBe(1);
});
```

::: warning Every bug gets a regression
"I fixed it but didn't add a test" = the bug returns. Reviewers should block on this.
:::

## React component tests

Use sparingly. If you can test it in `lib/`, don't test it in `components/`. Component tests target **user-visible behavior**:

```ts
import { render, screen, fireEvent } from '@testing-library/react';
import { CommandPalette } from '@/components/CommandPalette';

it('filters actions by query', () => {
  render(<CommandPalette open onClose={() => {}} />);
  fireEvent.change(screen.getByPlaceholderText(/search/i), { target: { value: 'duplicate' } });
  expect(screen.getByText(/duplicate selection/i)).toBeVisible();
});
```

::: tip No snapshots
Snapshots hide intent. Use `getByText` / `getByRole`, or don't test rendering at all.
:::

## FSM tests

```ts
import { createActor } from 'xstate';
import { editorMachine } from '@/core/fsm/editorMachine';

it('drawPolyline appends points on MOUSE_DOWN', () => {
  const actor = createActor(editorMachine).start();
  actor.send({ type: 'SELECT_TOOL', tool: 'drawPolyline' });
  actor.send({ type: 'MOUSE_DOWN', point: [0, 0] });
  actor.send({ type: 'MOUSE_DOWN', point: [1, 0] });

  expect(actor.getSnapshot().context.drawPoints).toEqual([
    [0, 0],
    [1, 0],
  ]);
});
```

## Worker tests (indirect)

Real workers don't run in jsdom. Extract the algorithm into a pure function and test that:

```ts
// src/core/workers/computeBins.ts
export function computeBins(samples: number[], n: number): number[] {
  /* ... */
}

// src/core/workers/__tests__/computeBins.test.ts
it('groups samples into n bins', () => {
  expect(computeBins([1, 2, 3, 4], 4)).toEqual([1, 1, 1, 1]);
});
```

The worker file then only routes messages.

## Import / export round-trip

```ts
// src/io/__tests__/roundTrip.test.ts
it('Lane survives an import/export round trip', () => {
  const original = createLane([
    [0, 0],
    [1, 0],
  ]);
  const encoded = encodeLane(original);
  const decoded = decodeLane(encoded);
  expect(decoded.id).toBe(original.id);
  expect(decoded.centralCurve).toEqual(original.centralCurve);
});
```

Cover proto2 optional / required / repeated paths in one suite.

## Recording assumed-failures

```ts
it.fails('this assumption holds', () => {
  // expected to fail; documents a known limitation
});
```

Use sparingly to record "we know this is broken; here's the test".

## Mocking

Mock as little as possible. Use real implementations:

```ts
// ✅ real zustand store
import { mapStore } from '@/store/mapStore';
mapStore.setState({ entities: new Map() });

// ❌ mock zustand
vi.mock('@/store/mapStore', () => ({ mapStore: { getState: () => ({}) } }));
```

When a mock is unavoidable (worker, network):

```ts
import { vi } from 'vitest';
vi.mock('@/core/workers/spatialBridge', () => ({
  requestSync: vi.fn().mockResolvedValue({ groups: [] }),
}));
```

## Async tests

```ts
it('worker SYNC resolves within one frame', async () => {
  const result = await requestSyncDebounced(entities);
  expect(result.groups).toHaveLength(entities.length);
});
```

Don't `setTimeout(done, 100)`. For RAF, use fake timers:

```ts
it('coalesces multiple sync requests into one', () => {
  vi.useFakeTimers();
  for (let i = 0; i < 100; i++) requestSync(entities);
  vi.advanceTimersToNextFrame();
  expect(workerPostMessage).toHaveBeenCalledTimes(1);
  vi.useRealTimers();
});
```

## Coverage

```bash
pnpm test --coverage
```

Targets:

- core/, lib/: ≥ 80%
- store/, hooks/: ≥ 60%
- components/: ≥ 40% (visual-heavy)

::: warning Don't chase coverage
80% high-quality beats 100% padded. `expect(true).toBe(true)` claims coverage and adds zero value.
:::

## How to add one unit test

1. Create `src/.../__tests__/foo.test.ts` next to `foo.ts`.
2. `import { ... } from '../foo'`.
3. Wrap in `describe('functionName')`.
4. Write 1 happy-path `it`.
5. Write 1 edge-case `it` (empty, null, large input, negative).
6. `pnpm test src/.../foo` passes.
7. Commit: `test(<scope>): cover ...` (conventional).

## Common pitfalls

### "Works on my machine"

Run the full `pnpm test`. Cross-test pollution (shared store not reset) only surfaces in the full run.

### Snapshot bombs

Don't `toMatchSnapshot()` large component trees. Diffs become unreviewable. Use semantic assertions.

### `vi.useFakeTimers()` not restored

`afterEach(() => vi.useRealTimers())`, otherwise the next test sees fake time.

### Cross-test store sharing

```ts
beforeEach(() => mapStore.setState({ entities: new Map() }));
```

Each test builds its own data.

### Testing implementation, not behavior

"I called internalFunction" is brittle. Refactor and the test breaks. "Input X yields output Y" is durable.

## Source links

- [`src/hooks/__tests__/undoCancel.test.ts`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/src/hooks/__tests__/undoCancel.test.ts)
- [`src/hooks/__tests__/clickDedup.test.ts`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/src/hooks/__tests__/clickDedup.test.ts)
- [Vitest 4 docs](https://vitest.dev/)
- [`vite.config.ts`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/vite.config.ts) — vitest config

## Advanced

### Fuzzing

Geometry functions can use [fast-check](https://fast-check.dev/):

```ts
import fc from 'fast-check';
it('polyline length is non-negative', () => {
  fc.assert(
    fc.property(fc.array(fc.tuple(fc.float(), fc.float()), { minLength: 2 }), (pts) => {
      expect(polylineLength(pts)).toBeGreaterThanOrEqual(0);
    }),
  );
});
```

Not yet wired in; recommended P3.

### Benchmarks vs unit tests

`*.bench.ts` uses `bench()`, `*.test.ts` uses `it()`. `pnpm test` does not run benchmarks. See [Benchmarking](./benchmarking).

::: tip One sentence
Test the deterministic, test what once broke, test the public contract. Leave private implementation to refactors.
:::
