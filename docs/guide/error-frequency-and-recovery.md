# Error frequency and recovery evaluation

This guide documents the human-like error-injection evaluation for Apollo Map Studio's
map editor and scenario editor: how errors are injected, how a real user would recover,
what is measured, and the observed UX gaps.

The evaluation is automated in:

- `tests/e2e/helpers/errorInjection.ts` — deterministic error catalog primitives,
  recorder, geometry/export parsers and recovery helpers.
- `tests/e2e/error-recovery.spec.ts` — representative end-to-end flows (demo map,
  ParkingLot slice, simple OpenSCENARIO, classic scenario).
- `scripts/error-frequency-report.mjs` — aggregates `.tmp/error-frequency/results.json`
  into console and Markdown summaries.

## Methodology

1. Each flow follows the human-centric authoring order:
   - **Map**: main lanes → topology/connections → road grouping → parking spaces /
     stop signs / small elements → export.
   - **Scenario**: ego route → dynamic obstacles/trajectories → static obstacles →
     traffic lights/events → metadata/raw JSON → export.
2. At a deterministic point in each flow, an error is injected through real UI
   interactions (wrong tool/option, 22–24 px misclick, accidental double-click,
   click outside/edge, wrong numeric value, wrong topology pick, accidental event,
   cancelled projection dialog).
3. The evaluator records the observable effect (entity counts, Inspector values,
   geometry deviation in meters, exported state), then performs a realistic recovery:
   `Ctrl+Z` undo, `Esc` cancel, Delete + redraw, Inspector correction, or rerunning
   the tool/dialog.
4. Recovery is verified before continuing. Final state is exported and re-imported
   (maps) or semantically diffed against the recipe (scenarios), with explicit
   tolerances:
   - Map geometry: lane endpoints, lane half-widths, parking-space vertices and stop
     line points within 0.6 m (demo) / 0.9 m (ParkingLot slice); half-width tolerance
     0.06 m.
   - Connect Lanes intentionally snaps the source lane's forward end onto the target
     lane's start; the final check expects that snap rather than the pre-connect
     endpoint.
   - Scenario: `diffScenarioSemantics` + `diffScenarioRawExtras` (1e-3 position/heading
     tolerance, dimensions 1e-6), plus summary counts.
5. Metrics:
   - **Error frequency**: errors per intended entity and per intended operation.
   - **Recovery success rate**: recovered-and-verified errors / injected errors.
   - **Undo depth**: number of Ctrl+Z presses needed (0 when Inspector/Esc/rerun was used).
   - **Recovery time**: wall time from recovery start to verification.
   - **Silent failures**: errors for which the status bar showed no notice/alert pill.

## Injected error catalog

| Area     | Category                    | Injection                                                                                      | Intended recovery           |
| -------- | --------------------------- | ---------------------------------------------------------------------------------------------- | --------------------------- |
| Map      | `wrong-tool`                | Select Stop Sign / Crosswalk tool instead of Lane, click one anchor                            | `Esc` cancel                |
| Map      | `click-outside`             | Click Inspector panel while Bezier tool is armed                                               | `Esc` cancel draft          |
| Map      | `double-click`              | Double-click 2nd lane anchor → early commit with 2 anchors                                     | `Ctrl+Z` undo               |
| Map      | `misclick-offset`           | Anchor/vertex/line point offset 22–24 px                                                       | `Ctrl+Z` + redraw           |
| Map      | `wrong-option`              | Lane width preset 3.50/3.75 m instead of recipe width                                          | Inspector Left/Right Width  |
| Map      | `delete-undo`               | Select correct lane/parking space → `Delete` key                                               | `Ctrl+Z` undo               |
| Map      | `panel-edge`                | Click 2 px inside canvas edge while drawing                                                    | `Esc` cancel                |
| Map      | `wrong-topology`            | Connect Lanes: pick lane_3 as source instead of lane_1                                         | `Esc` + rerun lane_1→lane_2 |
| Map      | `double-click` (LayerTree)  | Rapid double-click `+ Road` → two roads                                                        | `Ctrl+Z` undo one           |
| Map      | `cancel-dialog`             | Cancel Choose Coordinate System on first export                                                | rerun export + reimport     |
| Scenario | `cancel-dialog`             | Cancel projection picker during New Scenario                                                   | rerun creation              |
| Scenario | `misclick-offset`           | Ego start / obstacle placement offset 22–24 px                                                 | Inspector X/Y(/H)           |
| Scenario | `wrong-value`               | Waypoint X +7.5 m / Length 60 / Width 20                                                       | Inspector correction        |
| Scenario | `wrong-tool` / `wrong-kind` | Place Pedestrian instead of Vehicle; Place Vehicle instead of Static; accidental Traffic Light | Undo + correct tool         |
| Scenario | `double-click`              | Double-click while stroking a trajectory → early commit                                        | Undo trajectory commit      |
| Scenario | `wrong-event`               | Add event, set Distance trigger + Lane change action                                           | Delete event / Undo         |

## Results

Results are generated by running the spec against a built preview server. The JSON is
written to `.tmp/error-frequency/results.json`; the Markdown/console report is produced
by `node scripts/error-frequency-report.mjs`.

Verified on the pre-UX build (`~/ams-impl-ErrorInjection`, private preview port 4416):

| suite                 | status                          | domain   | entities | ops |     errors | errors/entity | errors/op | recovered                      | mean recovery | max undo depth | silent | final verify |
| --------------------- | ------------------------------- | -------- | -------: | --: | ---------: | ------------: | --------: | ------------------------------ | ------------: | -------------: | -----: | ------------ |
| map-demo              | **full run**                    | map      |        2 |   9 |          9 |          4.50 |      1.00 | 9/9 (100%)                     |     1367.7 ms |              1 |      9 | PASS         |
| map-parkinglot-slice  | **full run**                    | map      |        6 |  12 |          9 |          1.50 |      0.75 | 9/9 (100%)                     |     1339.6 ms |              1 |      9 | PASS         |
| scenario-classic      | **full run**                    | scenario |        2 |   6 |          3 |          1.50 |      0.50 | 3/3 (100%)                     |     1037.7 ms |              2 |      3 | PASS         |
| scenario-openscenario | **partial run (stopped at E9)** | scenario |        4 |  11 | 11 planned |          2.75 |      1.00 | 7/8 attempted (E8 undo failed) |             — |              2 |      8 | not reached  |

Verified observations from the partial OpenSCENARIO run (first 8 errors):

- `scenario-01` cancel projection picker → rerun creation: recovered (rerun-tool, 0 undo).
- `scenario-02` ego start 22 px misclick (3.20 m error) → Inspector X/Y/H: recovered (0 undo).
- `scenario-03` waypoint X +7.5 m wrong value → Inspector correction: recovered (0 undo).
- `scenario-04` wrong placement tool (pedestrian instead of vehicle) → **2 × Ctrl+Z** were
  required to remove the obstacle (undo depth 2); recovered.
- `scenario-05` obstacle 1127 misclick (3.62 m error) → Inspector X/Y/H: recovered.
- `scenario-06` Length 60 m instead of 6 m → Inspector correction: recovered.
- `scenario-07` accidental event with Distance trigger + Lane change action → Delete event: recovered.
- `scenario-08` Add event then Ctrl+Z: **failed** (4 undo presses did not remove the event;
  card count stayed 1). The spec was then patched to fall back to the Delete event button
  and to count undo depth for the later wrong-kind undo; the re-run was not executed before
  this report was written (E9–E11 and final scenario export diff remain unverified).
- Classic scenario full run verified ego + obstacle wrong-tool (2 undo), 11.39 m placement
  error, and Width 20→2 correction, ending in a clean export diff (PASS).

Recovery method mix (verified runs): `escape` (7), `undo` (7), `delete-redraw` (5),
`inspector-fix` (6), `rerun-tool` (3), `delete` (1). Typical geometry deviations before
recovery: 24 px anchor misclick → 3.6–6.5 m; after recovery 0.16–0.30 m. Stop line 24 px
offset → 4.59 m; redrawn 0.20 m. Classic obstacle 22 px misclick → 11.39 m.

> The JSON/Markdown in `.tmp/error-frequency/` reflects the last executed run; a fresh
> full run of all four suites is the way to regenerate the combined table.

## UX findings and gaps

1. **Errors are silent.** In the pre-UX build there is no status notice/alert for wrong
   tool, misclick, early commit, wrong width, cancelled export, or wrong topology pick;
   every injected error had `silentFailure=true` (0 notices). Users only notice by
   reading the edit-mode pill, Inspector values, or the exported file.
2. **Undo granularity surprises.**
   - Map delete/undo restores geometry exactly but clears the Inspector selection; users
     must reselect the entity.
   - Scenario obstacle placement required **2 × Ctrl+Z** to remove in both OpenSCENARIO
     and classic flows (an extra doc change accompanies placement), and adding a dynamic
     event was **not undone at all** by Ctrl+Z in the observed build (4 presses left the
     event card in place; the trash button was needed).
   - In map drawing mode, `Ctrl+Z` during an active draw removes the last anchor instead
     of undoing the previous committed entity.
3. **Double-click commits too eagerly.** Bezier/polyline draws commit on double-click
   when ≥2 anchors exist, and scenario trajectory drawing commits on any double-click
   with ≥2 vertices. There is no minimum-anchor warning or confirm step; accidental
   double-clicks silently produce short lanes / premature trajectories.
4. **Tool selection is icon-only and stateful.** Element/placement tools are adjacent
   icon buttons; selecting the wrong tool creates a valid wrong-kind entity with no
   warning. Lane width preset persists across drawings and is not tied to the source map.
5. **Small targets on the map.** Adjacent recipe lanes can be only ~13 px apart at
   full-map fit, making Connect Lanes hit-testing ambiguous (clicking one lane can
   select its neighbor; the eval zooms to 19.3 to disambiguate). Small parking-space
   vertices and short stop lines need zooming or precise projection; a 24 px slip is
   accepted silently. Connect Lanes also snaps the source lane's forward end onto the
   target lane's start (measured 3.96 m snap for lane_1→lane_2 in ParkingLot), which
   changes the source geometry by design.
6. **Cancelled dialogs give no feedback.** Cancelling the export projection dialog or
   the scenario projection picker returns to the canvas with no toast/notice; the only
   clue is that no download happened / the app stayed in Drawing mode.
   - Panel edge clicks: at 2 px inside the canvas edge the click hit the dockview sash
     (`DIV.dv-sash`) in the ParkingLot run (no anchor added, entity preserved), while on
     the demo map it landed on the canvas and added a draft anchor; neither case warns.
7. **Connect Lanes semantics are implicit.** The first click selects a source lane and
   the second click immediately edits geometry (snaps source end to target start) and
   exits mode; there is no preview/confirm. `Esc` exits the whole mode rather than only
   cancelling the pending pick.
8. **Inspector corrections are the safety net.** Exact numeric coordinates (X/Y/H,
   widths, dimensions, waypoint/trajectory rows) are editable and reliable; every
   Inspector-fix recovery verified exactly (residual ≤1e-3 m). A dedicated notice,
   snap/ghost preview, or "undo last operation" toast would reduce silent error
   frequency substantially.

## How to run

On the develop box (or any Linux host with Playwright browsers), using an isolated copy:

```bash
cd ~/ams-impl-ErrorInjection
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4416 \
  pnpm exec playwright test tests/e2e/error-recovery.spec.ts --project=chromium
node scripts/error-frequency-report.mjs \
  --input .tmp/error-frequency/results.json \
  --markdown .tmp/error-frequency/results.md
```

The spec writes `.tmp/error-frequency/results.json` after each suite (and in `afterAll`).
Run a subset with `-g "map demo"` / `-g "ParkingLot slice"` / `-g "scenario"`.
The preview server must serve the built app (`pnpm build:web && pnpm exec vite preview
--host 127.0.0.1 --port 4416 --strictPort`).
