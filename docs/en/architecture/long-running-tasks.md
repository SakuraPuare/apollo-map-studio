# Long-Running Operations Design Standard

Applies to any operation that can make the user wait or block the renderer:
map import/export, projection switches, cold-layer rebuilds, full overlap
reconcile, toolbox geometry tools, and future batch edit/analysis jobs.

Trigger thresholds (any one is enough):

- expected duration > 150 ms;
- iterating ≥ 1,000 entities or ≥ 100,000 geometry points;
- multiple batches, worker round trips, or asynchronous waits.

## 1. Always visible: percentage + counts + ETA

Use `useTaskProgressStore` and `TaskProgressOverlay`; do not build a second
progress UI.

- `beginTask` must set `progress: 0`, never `progress: null` (unknown progress
  hides the percentage and ETA).
- Provide `processed` / `total` / `unit` (`entities`, `features`, `bytes`)
  whenever the work is countable.
- Update `progress` (0..1) by phase at least every ~100 ms, monotonically.
  Phase weights should match measured cost, not equal splits.
- Report `progress: 1` before `endTask(taskId)` in `finally`.
- ETA is derived by `estimateEtaSeconds(startedAt, now, progress)`. Prolonged
  stalls at one percentage make ETA wrong; do not leave it stuck.
- Use `visibleAfterMs` (default 300 ms, background rendering may use 1000 ms)
  to avoid flicker on short tasks.

## 2. Never freeze the renderer

- Prefer a Worker (`overlap.worker`, `spatial.worker`, `apolloIO.worker`).
- Main-thread-only algorithms must be cooperative: ~8 ms slices followed by a
  normal-priority yield (`setTimeout(0)`) and a progress report. Higher-priority
  `scheduler.yield()` continuations can starve paint/timers in tight loops, so
  use them only when verified to let the progress overlay paint.
- Never synchronously walk millions of points or run O(N²) matching and then
  write the store in one go.
- Keep individual non-yieldable critical sections near ≤ 0.5 s; split phases
  or move them into a Worker if larger.
- Throttle worker progress messages to ~100 ms to avoid flooding the main thread.

## 3. Concurrency, consistency, cancellation

- Before an async mutation, snapshot `current = get().entities`; before
  committing, verify `get().entities === current`. If the user edited the map
  meanwhile, return/report `stale` and reset shared spatial index, lane topology
  cache, and arc-length caches.
- Commit bulk updates in one store transaction (one undo step).
- A task that writes to the store must not set `blocksEditing: true` on itself;
  `assertEditable` would reject its own write. Either use a non-blocking task
  plus stale checks, or an explicit internal commit path.
- When read-only mode or another background task must lock editing, disable the
  controls and show the actual reason—never fail later with an unrelated
  "no data" message.
- Clean up busy state, workers, and timers in `finally`; timeouts must cover
  real large maps (full overlap reconcile defaults to 10 minutes).

## 4. Interaction

- Keep the overlay `pointer-events-none`; panning/zooming stays available.
- Allow one exclusive toolbox operation at a time; disable related controls
  while it runs.
- Distinguish lock reasons: rendering in progress / read-only mode / map
  changed / execution failed.
- Show a result summary (entities changed, point deltas, overlap stats); do not
  finish silently.

## 5. Algorithm and performance rules

- Avoid repeated allocations and sorting in hot paths: e.g. sort lane width
  samples once then interpolate linearly; project into `Float64Array` for RDP
  instead of creating an object per point.
- Deduplicate side effects before bulk writes: build a lane → road index and
  reconcile each affected road boundary once.
- Run bbox prefiltering before polyline intersection; full overlap on Sunnyvale
  Big Loop dropped from ~115 s to ~10 s.
- Measure with real large maps and record baselines; never rely on theoretical
  speedups alone.

## 6. Testing requirements

At minimum cover:

- progress callbacks for start, intermediate, and final phases; counts and
  percentages are correct;
- overlay renders percentage, counts, and ETA;
- `activeTask` clears after completion;
- concurrent edits return `stale` without overwriting newer data;
- optimized algorithms produce identical results (points, stats, topology and
  overlap outputs).

## 7. Current coverage

| Operation                 | Execution                      | Progress / percent            | ETA  | Non-blocking               |
| ------------------------- | ------------------------------ | ----------------------------- | ---- | -------------------------- |
| Apollo import             | `apolloIO.worker`              | staged + entity chunks        | auto | Worker + streamed chunks   |
| Apollo export             | `apolloIO.worker`              | staged                        | auto | Worker                     |
| OpenDRIVE import          | `openDrive.worker`             | milestones (read/parse/apply) | auto | Worker                     |
| Cold-layer rebuild        | `spatial.worker` + MapLibre    | compile/stitch/upload         | auto | Worker + single `setData`  |
| Road point simplification | main-thread cooperative slices | simplify + apply phases       | auto | 8 ms slices + stage yields |
| Recompute derived fields  | main-thread cooperative slices | rederive + apply phases       | auto | 8 ms slices + stage yields |
| Recompute overlaps        | `overlap.worker`               | per-lane scan progress        | auto | Worker                     |

## 8. Review checklist

- [ ] `beginTask(progress: 0)` and final `progress: 1`?
- [ ] Updates are frequent enough for stable ETA? Counts provided?
- [ ] Any > 0.5 s synchronous main-thread block? Moved to Worker/slices?
- [ ] Snapshot/stale protection, cache cleanup, single undo transaction?
- [ ] Locked/read-only state disables UI with an explicit reason?
- [ ] Tests cover progress, ETA, stale, and algorithm equivalence?
