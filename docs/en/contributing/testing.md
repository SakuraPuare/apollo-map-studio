---
title: Testing
description: Vitest patterns, fixtures, regression tests (undoCancel, clickDedup), and how to add a unit test.
---

# Testing

Testing = Vitest 4. We follow "test the deterministic, the previously
broken, and the public contracts." Where a bug fired, add a regression;
where coverage is zero, either delete or test.

::: tip Status

- Unit tests live in `__tests__/` next to the code they test.
- Benchmarks live in `*.bench.ts` next to the code.
- Web E2E lives in `tests/e2e/` and uses Playwright + Chromium for browser/renderer workflows.
- Electron E2E lives in `electron-e2e/` and uses Playwright Electron to launch the real desktop shell.
- `pnpm test:electron` is not E2E; it runs main/preload/license unit tests with `node --test`.

Regular CI runs `pnpm test` and `pnpm test:electron`; Web/Electron E2E are targeted or release-before checks unless the workflow explicitly adds them.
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
```

On Linux without `DISPLAY`, Electron E2E needs `xvfb-run`. The script uses it
automatically when available; otherwise install xvfb or run
`xvfb-run -a pnpm test:electron:e2e`.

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
        ├── undoCancel.test.ts        # R1 regression
        └── clickDedup.test.ts        # double-click regression
```

## Exact retrace testing and verification

Exact retrace covers two proofs: **map** exports vs the 0.25 m downsampled target decoded object tree with 0 diff; **scenario** exports vs the original source JSON with 0 diff on full deep comparison. For architecture and invariants see [Exact retrace pipeline](../architecture/exact-retrace-pipeline.md); for script flags see [exact-map-cli reference](../reference/exact-map-cli.md) and [retrace scripts reference](../reference/retrace-scripts.md).

::: warning Run only on the develop build machine
Per repo convention, all builds/tests (including Playwright E2E, recording, transcoding) run on the develop build machine; the local Mac only edits, does git, and operates services. Over SSH always wrap with `bash -lc` (non-interactive shells lack `go`/`node` PATH):

```bash
ssh -i ~/.ssh/id_ed25519 sakurapuare@192.168.100.162 \
  'bash -lc "cd ~/<checkout> && <command>"'
```

When running concurrently, use isolated checkouts and private preview ports (e.g. 4401/4460) and do not take over another session's preview instance; `record-exact-videos.mjs` creates a unique Playwright `--output` directory per run, but `--out` still needs isolation.
:::

### Command cheat-sheet

```bash
# 1) Preview service (recommended for long E2E; start explicitly and pass PLAYWRIGHT_BASE_URL)
pnpm build:web
pnpm exec vite preview --host 127.0.0.1 --port 4460 --strictPort

# 2) Generate 0.25 m downsampled targets through real UI (16 maps; or BUILD_RETRACE_TARGET_MAP=demo,borregas_ave)
BUILD_RETRACE_TARGET_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium

# 3) Target → tolerance=0 drawing recipe (generates draw.json / target-meta.json)
node scripts/exact-map-cli.mjs build-recipes

# 4) Exact map retrace (single / all)
EXACT_RETRACE_MAP=demo,borregas_ave PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium
EXACT_RETRACE_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium

# 5) Offline strict comparison (export vs downsampled target; writes .tmp/retrace-reports/map-exactness.json)
node scripts/exact-map-cli.mjs verify

# 6) Scenarios: 3 representative / all 380 real-UI retraces
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts --project=chromium
DRAW_ALL_SCENARIOS=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts --project=chromium

# 7) Offline scenario recheck (export JSON vs original source JSON)
RETRACE_EXPORT_DIR=.tmp/draw-recipes/exported/scenarios \
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/verify-retrace-exports.spec.ts --project=chromium

# 8) Pure unit tests (comparator and JSON diff)
pnpm test scripts/__tests__/exact-map-compare.test.ts
pnpm exec vitest run --config tests/e2e/helpers/__tests__/vitest.config.ts
pnpm test src/components/layout/panels/__tests__/mapSnapshotDialog.ssr.test.tsx
```

### Exact map retrace

- **Target generation prerequisite**: `tests/e2e/build-retrace-targets.spec.ts` skips by default (without `BUILD_RETRACE_TARGET_*`); per-map test timeout 2 h, huge maps (sunnyvale family) run on develop. Outputs: `.tmp/retrace-targets/<map>/{base_map.txt,target-report.json}`; regenerating a target deletes old `draw.json`/`target-meta.json`, so `build-recipes` must rerun.
- **Retrace test**: `tests/e2e/exact-retrace-maps.spec.ts` selects with `EXACT_RETRACE_MAP=a,b` or `EXACT_RETRACE_ALL=1` (`EXACT_RETRACE_ALL` = 16 standard maps + discovered extra target dirs); maps missing `draw.json`/`base_map.txt` are skipped; per-map timeout 24 h. Outputs: `.tmp/retrace-exports/maps/<map>.txt`, `.tmp/retrace-exports/screenshots/<map>.png`, `.tmp/retrace-reports/exact-maps/<map>.json`.
- **Debug switches**: `DRAW_MAP_SKIP_SNAPSHOT=1` skips snapshot and exports via projection dialog (debug only, not exact); `EXACT_MAP_DRAW_ONLY=map1,map2` draws only, skipping snapshot/screenshot/export (used for sunnyvale shards).
- **Strict comparison**: `node scripts/exact-map-cli.mjs verify` deep-compares `<targetDir>/<map>/base_map.txt` and `<exportDir>/<map>.txt` as complete protobuf object trees (tolerance `abs 1e-5 / rel 1e-12`, including header, every repeated bucket, `editor_meta` presence, array order, and bytes). Can also run through the wrapper:
  ```bash
  RETRACE_TARGET_DIR=.tmp/retrace-targets \
  RETRACE_MAP_EXPORT_DIR=.tmp/retrace-exports/maps \
    pnpm exec playwright test tests/e2e/verify-retrace-map-exports.spec.ts --project=chromium
  ```
- **Expected result**: 16/16 maps `exact=true`, `diffs=0`, floating-point-level `maxDelta` (historical maximum `2.79e-9`, about 17.34 million numeric comparisons). The historical full report `.tmp/retrace-reports/map-exactness.json` has 24 entries (16 maps + `sunnyvale-s0..s7` shard rows; shard rows point at the full `sunnyvale` target/export with a `note`). If running `verify` directly without that post-processing while shard dirs exist, `sunnyvale-s1..s7` report `missing export file`; use `--map sunnyvale` to verify full sunnyvale.
- **sunnyvale shards**: 8 shards `sunnyvale-s0..s7` drawn in parallel (about 2,977–2,983 drawable entities each); env `EXACT_MAP_DRAW_ONLY=sunnyvale-s1,...,sunnyvale-s7` makes shards 1–7 skip snapshot/export, while shard 0 loads the full target and exports. Historical total drew 23,834/23,835 (1 `pncJunction` restored by snapshot); full export vs target `diffs=0`.

### Exact scenario retrace and offline verification

- `tests/e2e/reproduce-scenarios-from-blank.spec.ts` runs 3 representative scenarios by default (classic / simple OpenSCENARIO / complex OpenSCENARIO); full sweep requires `DRAW_ALL_SCENARIOS=1` (per-test timeout 6 h). Optional env vars: `DRAW_SCENARIO_ONLY=<substring list>`, `DRAW_SCENARIO_SHARD=<i>/<total>` (shards by `index % total === i - 1`), `DRAW_SCENARIO_RESUME=1` (skip when export JSON exists), `DRAW_SCENARIO_SCREENSHOTS=1`. Export JSON goes to `.tmp/draw-recipes/exported/scenarios/<recipeName>.json`.
- After real-UI authoring, each scenario merges UI-authored values into the original source JSON as template and asserts `authoredModelDiffs / mergeDiffs / jsonDiffs / semanticDiffs / rawExtraDiffs` are all 0; source JSON path comes from recipe, and `assets/scenario_sets/**` source files must exist.
- Offline recheck `verify-retrace-exports.spec.ts` reads `RETRACE_EXPORT_DIR` (default `.tmp/draw-recipes/exported/scenarios`), compares each manifest scenario's export with source JSON (`diffScenarioJson` tolerance `abs 1e-6 / rel 1e-12`), and asserts the full count.
- **Expected result**: representative 3/3 pass; full recheck `verified=380/380 failures=0` (log `[verify-exports] ... verified=380/380 failures=0`).

### Recording, WebP, and gallery

```bash
# Record all operations (maps/scenarios separately in parallel; or select subsets with --maps/--scenarios)
node scripts/record-exact-videos.mjs --maps all --scenarios none --workers 8
node scripts/record-exact-videos.mjs --maps none --scenarios all --workers 10 --resume

# sunnyvale 8 shards (1–7 draw only, 0 exports)
EXACT_MAP_DRAW_ONLY=sunnyvale-s1,sunnyvale-s2,sunnyvale-s3,sunnyvale-s4,sunnyvale-s5,sunnyvale-s6,sunnyvale-s7 \
  node scripts/record-exact-videos.mjs --maps sunnyvale-s0,sunnyvale-s1,sunnyvale-s2,sunnyvale-s3,sunnyvale-s4,sunnyvale-s5,sunnyvale-s6,sunnyvale-s7 --scenarios none --workers 8

# WebM → animated WebP → gallery page
pnpm media:retrace
pnpm gallery:retrace
```

- Expected full run: 403 raw WebMs (15 non-sunnyvale maps + 8 sunnyvale shards + 380 scenarios), 403/403 converted to WebP, gallery maps 23/23 and scenarios 380/380 all pass; raw WebM stays local in `.tmp/retrace-videos-raw/` (not git), WebP/sidecars and `docs/guide/retrace-gallery.md` are committed.
- Transcoding needs `ffmpeg` (with `libwebp_anim` encoder) and `ffprobe`, or ffmpeg + WebP tools `img2webp`; self-check with `ffmpeg -hide_banner -encoders | grep -i webp`; see [retrace scripts reference](../reference/retrace-scripts.md) for detailed flags/fallback.
- Preview E2E needs Chromium: `pnpm test:e2e:ci` (or `pnpm exec playwright install chromium`); `record-exact-videos.mjs` requires `dist/index.html` before auto-starting preview, or pass `--build`.

### Known baseline failure (unrelated to exact retrace)

On clean baseline commit `5c249b0`, `tests/e2e/scene-authoring.spec.ts`'s `expectTimelineTracks` is expected to fail: `buildTimelineTracks` skips `!ob.moving` trajectories while placed static obstacles default to `moving=false`. If you see this failure in a full E2E run, re-check on a clean HEAD snapshot before attributing it to your changes.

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
Don't pile seven expectations into one `it`. When it fails you can't
tell which slipped.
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
Vitest is ESM + functional. Each `it` builds its own data, independent
and explicit.
:::

## Regression tests

When you fix a bug, **always** add a test. Test name references the
issue or commit.

### Example 1: `undoCancel.test.ts` (R1)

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
"I fixed it but didn't add a test" = the bug returns. Reviewers MUST
block on this.
:::

## React component tests

Use sparingly. If you can test it in `lib/`, don't test it in
`components/`. Component tests target **user-visible behavior**:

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
Snapshots hide intent. Use `getByText` / `getByRole`, or don't test
rendering at all.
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

Real workers don't run in jsdom. Extract the algorithm into a pure
function and test that:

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
80% high-quality beats 100% padded. `expect(true).toBe(true)` claims
coverage and adds zero value.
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

Run the full `pnpm test`. Cross-test pollution (shared store not reset)
only surfaces in the full run.

### Snapshot bombs

Don't `toMatchSnapshot()` large component trees. Diffs become
unreviewable. Use semantic assertions.

### `vi.useFakeTimers()` not restored

`afterEach(() => vi.useRealTimers())`, otherwise the next test sees fake
time.

### Cross-test store sharing

```ts
beforeEach(() => mapStore.setState({ entities: new Map() }));
```

Each test builds its own data.

### Testing implementation, not behavior

"I called internalFunction" is brittle. Refactor and the test breaks.
"Input X yields output Y" is durable.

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

`*.bench.ts` uses `bench()`, `*.test.ts` uses `it()`. `pnpm test` does
not run benchmarks. See [Benchmarking](./benchmarking).

::: tip One sentence
Test the deterministic, test what once broke, test the public contract.
Leave private implementation to refactors.
:::
