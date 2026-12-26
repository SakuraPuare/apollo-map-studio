---
title: retrace Scripts Reference
description: All flags, environment variables, selection and resume behavior, EXACT_MAP_DRAW_ONLY, ffmpeg/libwebp_anim requirements, output layout, and examples for record-exact-videos.mjs, convert-retrace-media.mjs, and build-retrace-gallery.mjs.
---

# retrace Scripts Reference

This page documents the three Node scripts in the exact retrace recording and gallery pipeline. They chain together as:

```text
scripts/record-exact-videos.mjs   →  .tmp/retrace-videos-raw/<op>/<op>.webm + <op>.json + manifest.json
scripts/convert-retrace-media.mjs →  docs/public/retrace-media/<op>.webp + <op>.json
scripts/build-retrace-gallery.mjs →  docs/guide/retrace-gallery.md
```

Corresponding aliases in `package.json`:

| pnpm script            | Actual command                             |
| ---------------------- | ------------------------------------------ |
| `pnpm media:retrace`   | `node scripts/convert-retrace-media.mjs`   |
| `pnpm gallery:retrace` | `node scripts/build-retrace-gallery.mjs`   |
| (no alias)             | `node scripts/record-exact-videos.mjs ...` |

## 1. `scripts/record-exact-videos.mjs`

Records a Playwright WebM video for each exact retrace operation:

- **Maps**: blank-workspace real-mouse geometry drawing (including degenerate-lane fallback and rejection retry) → Toolbox bulk entity attributes → metadata form header/projection/bounds (with `Include editor metadata` unchecked) → `File → Export Apollo Map (.txt)`.
- **Scenarios**: blank-workspace `File → New Scenario` → canvas tools + Inspector for ego/obstacles/traffic lights → `ScenarioPropertiesEditor` form tree for metadata, extension blocks, and per-field JSON → `File → Export Scenario` → semantic / raw extras / full JSON comparison.

The actual Playwright tests live in `tests/e2e/record-exact.spec.ts`; this script selects operations, prepares/reuses the preview server, injects environment variables, and aggregates `manifest.json`.

### 1.1 Flags and Defaults

| Flag                             | Default                              | Description                                                                                                                                                                                                 |
| -------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--maps <all\|names\|none>`      | `all` when neither selector is given | Map names (comma/whitespace separated, optional `map-` prefix); `all` = 16 standard maps (`ALL_MAP_NAMES`); explicit names also accept maps whose target directory has both `draw.json` and `base_map.txt`. |
| `--scenarios <all\|names\|none>` | `all` when neither selector is given | Scenario recipe names (comma/whitespace separated, optional `scenario-` prefix); `all` = every scenario in the manifest.                                                                                    |
| `--out <dir>`                    | `.tmp/retrace-videos-raw`            | Output root, resolved relative to repo root (absolute paths also accepted).                                                                                                                                 |
| `--port <n>`                     | `4173`                               | Preview port when no base URL is given; integer 1–65535.                                                                                                                                                    |
| `--base-url <url>`               | none                                 | Reuse a running server; when absent, reads env `PLAYWRIGHT_BASE_URL`, otherwise uses `http://127.0.0.1:<port>`.                                                                                             |
| `--workers <n>`                  | `1`                                  | Playwright parallel workers, integer 1–64 (operations are independent and can run in parallel).                                                                                                             |
| `--resume`                       | `false`                              | Skip operations whose WebM already exists (writes `RECORD_EXACT_RESUME=1`).                                                                                                                                 |
| `--build`                        | `false`                              | Run `pnpm build:web` before auto-starting the preview server.                                                                                                                                               |
| `--reporter <name>`              | `line`                               | Playwright reporter.                                                                                                                                                                                        |
| `--list`                         | `false`                              | Print available maps (marked `[target missing]`) and the scenario list, then exit.                                                                                                                          |
| `--help`, `-h`                   | `false`                              | Print usage.                                                                                                                                                                                                |

Selection rules:

- Passing only `--maps ...` makes scenarios automatically `none`; passing only `--scenarios ...` makes maps automatically `none`; passing neither gives both `all`.
- List values are split by `[,\s]+` and emptied; `none` skips that class; unknown map/scenario names error before starting Playwright.
- After deduplicating map tokens, explicit names are accepted if they are one of the 16 standard maps, or if the target directory has both `draw.json` and `base_map.txt` (`targetReady`); `all` expands to the 16 standard maps.
- Scenario names come from the manifest: first `tests/e2e/fixtures/draw-recipes/scenarios/manifest.json`, otherwise `.tmp/draw-recipes/scenarios/manifest.json`; if neither exists, scan fixture directory `*.json` filenames.
- `[target missing]` in `--list` means the map has not generated `draw.json` + `base_map.txt` yet (the recording operation is skipped).

### 1.2 Server and Runtime Environment

1. If `--base-url` or env `PLAYWRIGHT_BASE_URL` is given: `fetch` probe first (`status < 500`), error if unreachable.
2. Otherwise probe `http://127.0.0.1:<port>`: if responding, reuse and print `reusing preview server`.
3. If not responding: if `--build`, run `pnpm build:web` first; require `dist/index.html` to exist; then start `vite preview --host 127.0.0.1 --port <port> --strictPort --bypass-lock` (prefer `node_modules/.bin/vite`, otherwise `pnpm exec vite`), wait up to 30 s for probe, and send `SIGTERM` when the script exits.

Environment variables passed to Playwright:

| Variable                 | Value                                                            |
| ------------------------ | ---------------------------------------------------------------- |
| `RECORD_EXACT`           | Fixed `1` (when unset, the spec skips all tests).                |
| `RECORD_EXACT_OUT`       | Resolved absolute path of `--out`.                               |
| `RECORD_EXACT_MAPS`      | `all` (selection includes all), `none` (no maps), or comma list. |
| `RECORD_EXACT_SCENARIOS` | `all`, `none`, or comma list.                                    |
| `RECORD_EXACT_RESUME`    | `1` when `--resume`, otherwise deleted.                          |
| `PLAYWRIGHT_BASE_URL`    | Actual server URL used.                                          |

Playwright invocation shape:

```bash
<playwright> test tests/e2e/record-exact.spec.ts \
  --project=chromium --workers=<N> --retries=0 \
  --output=.tmp/playwright-exact-results/<runId> \
  --reporter=<name>
```

`runId` = first 14 chars of UTC timestamp (`YYYYMMDDHHmmss`) + `-<pid>`, ensuring concurrent runs do not clear each other's output. On success the `.tmp/playwright-exact-results/<runId>` directory is deleted; on failure it is kept and the Playwright exit code returned (default 1).

### 1.3 Selection and Resume Semantics

- Under `--resume`, at test definition time the spec registers skips for operations whose `<out>/<op>/<op>.webm` already exists; the script recounts existing WebMs at the end. If Playwright passes but produced no new videos: when `--resume` and videos already exist, prints `resume: N/M video(s) already exist.` and returns `0`; otherwise prints `no videos were produced` and returns `1`.
- Outside `--resume`, existing videos are not skipped; re-recording overwrites the same operation directory.
- Selected maps missing targets (`draw.json` / `base_map.txt` / `attributes.json`) are skipped by the spec; after a successful script exit it reports the count of operations without videos. `--list` marks names with `[target missing]`.
- If Playwright exits non-zero, the script still scans and writes `manifest.json` (`lastRun.exitCode` records failure) and returns the original exit code.

### 1.4 Recording Layout and Camera

- **Avoid duplicate navigation**: the recording spec does not repeat navigation or initialization calls. The map branch calls `runExactMapRetrace` directly (which performs `installBlankDrawInit` → `openBlankWorkspace` → `prepareRecordingView`); the scenario branch calls only `installScenarioInit` then `authorScenarioFromRecipe` (`openBlankScenarioWorkspace` opens the blank workspace and creates the scenario).
- **Left sidebar collapse and summary assertions**: `openBlankWorkspace` calls `prepareRecordingView` when `RECORD_EXACT=1` (closing `workspace-panel-sidebar` through the View menu; idempotent). `runExactMapRetrace` always calls it and passes `recordingView: true`; scenario authoring with `RECORD_EXACT=1` calls it at start, reopens the sidebar for the form phase, and collapses it again before export so the video stays focused on the map. `openBlankScenarioWorkspace` gates sidebar-dependent title/summary assertions on visibility and `assertSummaryContains` skips while the sidebar is hidden; final obstacle/traffic-light counts are verified through the live raw bridge when the sidebar is hidden.
- **Camera follows the current entity (maps)**: when `drawGeometryFast` runs with `recordingView: true` (always set by `runExactMapRetrace`, defaulted from `RECORD_EXACT=1` for standalone calls), it runs `fitBounds(bbox + 15% padding, { padding: 120, animate: false, maxZoom: 20 })` for every entity, keeping the current entity centered with surrounding context visible; non-recording callers only frame when an entity is off-screen or its span is too large/small. Scenario authoring frames the scenario bounds via `fitScenarioBounds` after placement steps.
- **Video spec**: Playwright `video: { mode: 'on', size: { width: 960, height: 600 } }`; the spec enables `mode: 'parallel'`; map operations time out at 24 h, scenario operations at 1 h. Persistence happens in fixture teardown: unless the test is skipped, even failures save the recorded WebM with `status: "failed"` and an `error` message.
- **Operation steps**: `ExactRecordingSession.step()` records key phases (prepare recording view, draw/attributes/header/export progress, scenario create/ego/obstacles/lights/form tree/export/diff verification).

### 1.5 Output Layout and Manifest

```text
<out>/
  manifest.json
  map-<mapName>/
    map-<mapName>.webm        # 960×600 Playwright WebM (VP9)
    map-<mapName>.json        # operation metadata
  scenario-<recipeName>/
    scenario-<recipeName>.webm
    scenario-<recipeName>.json
```

Per-operation metadata JSON fields:

| Field                     | Description                                                                                                                                                                                                                                                                                                                            |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name` / `kind` / `title` | Operation name (`map-...` / `scenario-...`), kind (`map` / `scenario`), title.                                                                                                                                                                                                                                                         |
| `map` / `scenario`        | Map name or scenario recipe name; the other side is `null`.                                                                                                                                                                                                                                                                            |
| `status`                  | `completed` (test passed with no errorMessage) or `failed` / other Playwright status.                                                                                                                                                                                                                                                  |
| `durationMs`              | Wall-clock time from `beginRecording` to teardown.                                                                                                                                                                                                                                                                                     |
| `steps`                   | Operation progress lines (map: prepare recording view, draw progress, derived overlap cleanup, attribute batches, header, export; scenario: install init, prepare recording view, create/ego/obstacles/lights/form tree, export, diff verification).                                                                                   |
| `recipe`                  | Map: `lanes / drawableLanes / degenerateLanes / roads / polygons / lines / projection / counts`; scenario: `format / map / projection / obstacles / trafficLights / events / trajectoryVertices / waypoints / counts`.                                                                                                                 |
| `export`                  | Map: `{ path, filename, bytes }` (`null` for draw-only); scenario: `{ filename, bytes }`.                                                                                                                                                                                                                                              |
| `diff`                    | `null` for maps; for scenarios `{ counts: { semanticDiffs, rawExtraDiffs, jsonDiffs, authoredModelDiffs }, details: {...} }` (all counts must be zero for an exact scenario export).                                                                                                                                                   |
| `result`                  | Map: `passed / drawn / drawable / targetCounts / degenerateLanes / skippedDegenerate / fallbacks / retried / skippedUnsupported / skippedRejected / timings / entityCount / statusText / statusFilename / screenshot / exportPath / exportBytes`; scenario: `counts / timings / placementErrors / maxPlacementErrorMeters / exported`. |
| `error`                   | Failure message or `null`.                                                                                                                                                                                                                                                                                                             |
| `video`                   | `{ file, bytes, width: 960, height: 600, contentType: 'video/webm' }`.                                                                                                                                                                                                                                                                 |
| `recordedAt` / `baseURL`  | ISO start time and server URL.                                                                                                                                                                                                                                                                                                         |

Root `manifest.json` is generated by scanning all subdirectories under the output root that contain `<name>.webm`:

```json
{
  "generatedAt": "…",
  "root": "<out absolute path>",
  "lastRun": {
    "runId": "…",
    "baseURL": "http://127.0.0.1:4173",
    "startedAt": "…",
    "finishedAt": "…",
    "exitCode": 0,
    "selection": {
      "maps": "all",
      "scenarios": "none",
      "mapsResolved": ["demo", "…"],
      "scenariosResolvedCount": 0,
      "expectedOperations": 16
    },
    "workers": 8,
    "resume": false
  },
  "count": 1,
  "operations": [
    {
      "…operation metadata": "…",
      "name": "map-demo",
      "video": { "file": "map-demo/map-demo.webm", "bytes": 947049 },
      "files": { "video": "…", "metadata": "map-demo/map-demo.json" }
    }
  ]
}
```

### 1.6 `EXACT_MAP_DRAW_ONLY` (Draw-Only Environment Variable)

`EXACT_MAP_DRAW_ONLY` is not parsed as a flag by `record-exact-videos.mjs`; it is read at runtime by `tests/e2e/helpers/exactMapRetrace.ts`: a comma-separated map list; matching operations **only run real-UI drawing**, skipping bulk attributes, the metadata form, screenshot, and export:

```bash
EXACT_MAP_DRAW_ONLY=sunnyvale_loop,sunnyvale_big_loop \
  node scripts/record-exact-videos.mjs \
    --maps sunnyvale_loop,sunnyvale_big_loop --scenarios none --workers 2
```

Draw-only operations still require the map target directory to have `draw.json`, `attributes.json`, and `base_map.txt`; in the report `attributesApplied` is empty, `entityCount.afterAttributes=null`, and `export.bytes=0`. Draw-only targets do not produce a complete verifiable export; `verify` reports them as `missing export file`, so verify complete maps with complete targets and complete exports.

### 1.7 Examples

```bash
# List recordable maps and scenarios (and target readiness)
node scripts/record-exact-videos.mjs --list

# Smoke: one map + one scenario, auto start/reuse preview on 4401
node scripts/record-exact-videos.mjs \
  --maps demo --scenarios 665f4cd8d151dbe34bb51fc9__643e932deebb29325678d3ca --port 4401

# Record all 16 maps / all scenarios (parallel, resumable)
node scripts/record-exact-videos.mjs --maps all --scenarios none --workers 8
node scripts/record-exact-videos.mjs --maps none --scenarios all --workers 10 --resume

# Reuse an already-running preview server (dist must be built or server serves dist)
node scripts/record-exact-videos.mjs --maps demo --base-url http://127.0.0.1:4460

# Build first, then auto-start preview
node scripts/record-exact-videos.mjs --scenarios all --workers 3 --build --port 4402
```

Concurrency note: when recording different sets in parallel, give each run a different `--out`; do not fight over a preview port another run is using.

## 2. `scripts/convert-retrace-media.mjs` (`pnpm media:retrace`)

Converts raw WebM into compact animated WebP suitable for the docs site and writes a sidecar JSON.

### 2.1 Input / Output

- Input root defaults to `.tmp/retrace-videos-raw`: scans one level deep, accepts `<op>/<op>.webm` (if missing, the lexicographically first `.webm` in the directory) and same-name `<op>.json` (if missing, first JSON in the directory), and also accepts flat `<op>.webm` at the root; entries in root `manifest.json` are merged by name with per-operation metadata.
- Output directory defaults to `docs/public/retrace-media`, writing `<op>.webp` and `<op>.json`; first writes `.tmp-<op>-<pid>-<n>.webp/.json` then atomically renames. Committed to the repo for docs references `/retrace-media/<op>.webp`.
- Resume: if both `<out>/<op>.webp` and `<out>/<op>.json` exist, WebP size > 0, and mtime ≥ source WebM mtime, skip; `--force` forces reconversion.

### 2.2 Flags and Defaults

| Flag                 | Default / env                                                    | Description / constraints                                                                                                                                                                             |
| -------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--videos-dir <dir>` | `.tmp/retrace-videos-raw`                                        | Raw recording root, resolved relative to repo root.                                                                                                                                                   |
| `--out <dir>`        | `docs/public/retrace-media`                                      | WebP/sidecar output directory.                                                                                                                                                                        |
| `--only <a,b>`       | empty (all)                                                      | Repeatable, comma/whitespace separated; matches aliases: `name`, directory name, `map` / `map-<map>`, `scenario` / `scenario-<scenario>`, and scenario-name segments split on `__`; case-insensitive. |
| `--force`            | `false`                                                          | Ignore mtime and reconvert.                                                                                                                                                                           |
| `--jobs <n>`         | `8`                                                              | Parallel conversion processes, integer 1–64.                                                                                                                                                          |
| `--ffmpeg <path>`    | env `FFMPEG_PATH` or `ffmpeg`                                    | ffmpeg binary; when it contains a path separator, looks for `ffprobe` in the same directory.                                                                                                          |
| `--ffprobe <path>`   | env `FFPROBE_PATH`; otherwise ffprobe in ffmpeg dir or `ffprobe` | ffprobe binary.                                                                                                                                                                                       |
| `--max-seconds <n>`  | `12`                                                             | Target duration for time-lapse animation, range 0.1–600.                                                                                                                                              |
| `--width <px>`       | `480`                                                            | Max output width (keeps aspect ratio, no upscaling), integer 16–4096.                                                                                                                                 |
| `--fps-max <n>`      | `10`                                                             | Max sampling/playback frame rate, range 0.1–60.                                                                                                                                                       |
| `--quality <0-100>`  | `45`                                                             | WebP quality.                                                                                                                                                                                         |
| `--allow-failures`   | `false`                                                          | Exit 0 even when failures occur (default 1).                                                                                                                                                          |
| `--help`, `-h`       | —                                                                | Print usage.                                                                                                                                                                                          |

Argument parse/unknown option errors print an error and usage, exit code `2`. If the source directory is missing or has no WebM, `--only` matches no operation, or everything is already current (nothing to convert): print a notice and exit `0` (the encoder is not probed in this case).

### 2.3 Encoder Requirements and Fallback

- Prefer `ffmpeg -hide_banner -encoders` output containing `libwebp_anim` → use `ffmpeg -y -v error -i <raw> -vf <filter> -an -c:v libwebp_anim -quality <q> -loop 0 <tmpOut>`.
- If ffmpeg has no WebP encoder: try in order `img2webp` next to `--ffmpeg`, then `img2webp` on `PATH` (probe `img2webp -version` succeeds) → extract frames with ffmpeg (`-fps_mode passthrough`, PNG into a temp directory), then `img2webp -loop 0 -lossy -q <q> -m 4 -d <delayMs> <frames...> -o <tmpOut>`; delay is `max(10, round(1000 / playFps))`.
- If neither is available: error and explain to use `--ffmpeg` or install WebP tools, exit code `1`. Self-check: `ffmpeg -hide_banner -encoders | grep -i webp`.

### 2.4 Duration, Sampling, and Time-Lapse Rules

First probe `width/height/avg_frame_rate|r_frame_rate/duration` via `ffprobe`; on failure fall back to metadata `durationMs` / `video.durationMs` / `recording.durationMs` / `rawDurationMs` (or `durationSeconds`), dimensions fall back to `meta.video.width/height` or 1280×800, fps falls back to 25.

- Output size: `targetWidth = evenFloor(min(width, inWidth))`, `targetHeight = evenFloor(round(inHeight * targetWidth / inWidth))`, `evenFloor(v) = max(2, floor(v/2)*2)`.
- **Short clip** (`rawDuration <= maxSeconds + 0.05`): no speed change, `fps = fpsMax`, filter `fps=<fpsMax>,scale=<w>:<h>:flags=lanczos`.
- **Long clip** (above threshold): compressed into a time-lapse of about `maxSeconds`:
  - `playFps = min(fpsMax, 8)`;
  - `targetFrames = max(1, round(maxSeconds * playFps))`;
  - `totalFrames = max(1, round(rawDuration * inputFps))`;
  - `step = max(1, ceil(totalFrames / targetFrames))` (evenly spaced frames, at most `maxSeconds × 8` frames);
  - `selectedFrames = floor((totalFrames - 1) / step) + 1`;
  - `sampleFps = min(fpsMax, selectedFrames / rawDuration)`;
  - filter: `select=not(mod(n\,<step>)),scale=<w>:<h>:flags=lanczos,setpts=N/(<playFps>*TB),fps=<playFps>`.

### 2.5 Output Sidecar

The output WebP is validated by parsing the RIFF/WEBP container (`VP8X` width/height/animation bit, `ANMF` frame count and duration, `ANIM` chunk), then the sidecar is written:

| Field                                                | Description                                                             |
| ---------------------------------------------------- | ----------------------------------------------------------------------- |
| `name / kind / map / scenario / media`               | Operation name, kind, map/scenario name, `<op>.webp`.                   |
| `width / height / bytes / animated`                  | Parsed from the actual WebP container.                                  |
| `fps / sampleFps / playFps / effectiveFps / frames`  | Sampling and playback fps, actual frame count, actual effective fps.    |
| `duration / rawDuration / timeLapse`                 | Output duration (seconds), raw duration, whether time-lapse compressed. |
| `rawPath / rawBytes / rawWidth / rawHeight / rawFps` | Source WebM repo-relative path, bytes, original dimensions/fps.         |
| `encoder`                                            | `ffmpeg-libwebp_anim` or `img2webp`.                                    |
| `options`                                            | `{ maxSeconds, width, fpsMax, quality }`.                               |
| `convertedAt / source`                               | ISO time and merged raw operation metadata.                             |

### 2.6 Exit Codes and Failure Handling

- A single conversion failure (ffprobe missing duration, encoder error, output not WebP or 0 bytes) records the error and continues other entries; at the end, `failed > 0` without `--allow-failures` → exit code `1`.
- Argument errors → `2`; no input / no match / all up-to-date → `0`; normal completion → `0`.
- Summary log: `done: converted=N skipped=M failed=K total=T (new media X)`.

### 2.7 Examples

```bash
pnpm media:retrace

node scripts/convert-retrace-media.mjs --only map-demo,scenario-66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221
node scripts/convert-retrace-media.mjs --force --jobs 4
node scripts/convert-retrace-media.mjs --max-seconds 10 --width 480 --fps-max 8 --quality 50
node scripts/convert-retrace-media.mjs --ffmpeg /opt/homebrew/bin/ffmpeg --allow-failures
```

## 3. `scripts/build-retrace-gallery.mjs` (`pnpm gallery:retrace`)

Generates the gallery page `docs/guide/retrace-gallery.md` from raw metadata, WebP sidecars, and exactness verification reports.

### 3.1 Flags and Defaults

| Flag                       | Default                         | Description                                                                                                                       |
| -------------------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `--videos-dir <dir>`       | `.tmp/retrace-videos-raw`       | Raw recording root (reads `<op>/<op>.json` and optional `manifest.json`; used for raw paths and fallback info).                   |
| `--media-dir <dir>`        | `docs/public/retrace-media`     | Converted WebP and sidecar directory.                                                                                             |
| `--out <file>`             | `docs/guide/retrace-gallery.md` | Generated Markdown page (script-maintained; do not edit by hand).                                                                 |
| `--verification <path>`    | auto-discovered                 | Repeatable; file or directory. When passed, only loads specified items (missing paths print a warning); otherwise auto-discovers. |
| `--no-verification`        | `false`                         | Ignore verification reports; use only diff/exactness fields in raw metadata.                                                      |
| `--media-url-prefix <url>` | `/retrace-media`                | URL prefix for WebP in Markdown (generates `<prefix>/<op>.webp`).                                                                 |
| `--help`, `-h`             | —                               | Print usage.                                                                                                                      |

Default auto-discovery verification report files:

```text
.tmp/retrace-reports/map-exactness.json
.tmp/retrace-reports/scenario-exactness.json
.tmp/retrace-reports/scenarios-exactness.json
.tmp/retrace-reports/maps-exactness.json
.tmp/retrace-reports/exactness.json
.tmp/retrace-reports/verification.json
```

It also scans `.tmp/retrace-reports/*.json` whose filenames match `/exact|verif|diff/i`; duplicate paths are deduplicated.

### 3.2 Input Parsing and Matching Rules

- **Raw metadata**: collects each operation's JSON from `<videos-dir>` (`<op>/<op>.json`, first JSON in the directory, or root `manifest.json` entries), used for name/kind/map/scenario/raw duration/export info and metadata-embedded diff fields.
- **Media**: collects `<op>.json` sidecars and `<op>.webp` presence, dimensions, bytes, fps, thumbnail/raw durations, time-lapse flag, etc. from `<media-dir>`.
- **Verification reports**: `loadVerification` parses report JSON (supports `maps` / `scenarios` / `operations` / `entries` / `results` arrays or objects with alias fields; recognizes pass/fail strings and `exact` / `passed` / `nonGeometryDiffs` / `entitySetDiffs` / `geometryMissing` / `geometryMaxDeltaMeters` / `semanticDiffs` / `rawExtraDiffs` / `jsonDiffs` fields).
  - Builds a case-insensitive alias index by `name`, `map`, `scenario`, and scenario-name segments split on `__`;
  - Lookup tries operation name, map name, scenario name, and split segments in order, preferring same-`kind` records;
  - When an entry has both metadata diff and a report record, any fail means fail; otherwise any pass means pass; otherwise shows unverified.
- **Exactness display**: each entry shows `pass` / `fail` / `unverified`, with `nonGeometryDiffs` / `entitySetDiffs` / `geometryMissing` / `geometryMaxDeltaMeters` / `semanticDiffs` details from the report or raw metadata `diff` fields.
- **Grouping**: grouped by map (`map-*`) and scenario (`scenario-*`); scenarios are further grouped by recipe `scenarioSet`. Entries include operation name, map/scenario id, raw and thumbnail durations, export filename/bytes/status, exactness status, embedded `![...](/retrace-media/<op>.webp)` animated image, and local raw path text `.tmp/retrace-videos-raw/<op>/…` (raw WebM is not embedded).

### 3.3 Output Page Contents

The generated page includes: title and description, overview (operation count, WebP generated count, total thumbnail bytes, total duration, exactness stats, report paths, raw/thumbnail directories), an exactness verification section, map list, and scenario list. When data is empty it still writes a page with explanatory text (no dead links). The script does not fail on missing `videos-dir`/`media-dir`/some WebPs; it only prints `[warnings]` in the summary log; argument parse errors exit `2`.

### 3.4 Examples

```bash
pnpm gallery:retrace

node scripts/build-retrace-gallery.mjs \
  --verification .tmp/retrace-reports/map-exactness.json \
  --out docs/guide/retrace-gallery.md

node scripts/build-retrace-gallery.mjs \
  --videos-dir .tmp/retrace-videos-raw \
  --media-dir docs/public/retrace-media \
  --media-url-prefix /retrace-media \
  --no-verification
```

## 4. Related Documents

- [Exact retrace pipeline](../architecture/exact-retrace-pipeline.md)
- [exact-map-cli reference](./exact-map-cli.md)
- [Operation videos](../guide/operation-videos.md)
- [Operation video gallery](/guide/retrace-gallery)
- [Development setup](../contributing/development-setup.md) (ffmpeg notes)
