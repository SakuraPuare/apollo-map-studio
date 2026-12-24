---
title: 场景选择与编辑手柄 (Scene Selection & Handles)
description: Scene-mode SelectionAdapter + installSelectionRouter contract, hit priority, highlight overlays, and shared screen-space handle geometry.
---

# Scene Selection & Handles

Scene mode (`appMode === 'scene'`) edits worldsim scenarios on the same MapLibre
canvas as the map editor, but with its own selection and editing interactions.
This page describes the selection routing contract, how the scenario adapter
implements it, and the shared handle geometry used by the rotate handle, drag
preview, and map-editor hot handles.

## 1. Problem

The first scene implementation attached a separate `click` listener per
selectable layer (`scenario-obstacle-fill`, `scenario-traffic-light`,
`scenario-ego-points`) and stopped propagation inside each listener. That left
three gaps:

- **No way to clear a selection.** Clicking empty canvas did nothing, and Escape
  was only wired to cancel in-progress drafts/drags. The Inspector kept showing
  the last selected entity and obstacle handles stayed on screen.
- **No shared gesture guards.** Each listener had to decide for itself whether a
  click was actually a pan/drag, whether a place tool was active, or whether a
  newer click had superseded an async hit-test.
- **Handles were world-space only.** The rotate handle sat at
  `width / 2 + max(length, width) * 0.18` world meters while its circle radius
  was a fixed 5 screen pixels. For a small obstacle (e.g. a 0.5 m pedestrian) at
  typical scene zoom, the handle offset collapsed to a fraction of a pixel: the
  5 px dot covered the box center, the dashed connector was invisible, and
  clicking the box center could hit the rotate handle instead of the body. A
  separate forward "tip" point also duplicated the heading line.

## 2. Selection contract

`src/core/selection/selectionRouter.ts` owns the mode-agnostic click/Escape
contract:

```ts
export interface SelectionAdapter {
  canInteract(): boolean;
  hitTest(e: maplibregl.MapMouseEvent): string | null | Promise<string | null>;
  select(id: string, e: maplibregl.MapMouseEvent): void;
  clear(): void;
  hasSelection(): boolean;
  isBusy?(): boolean;
  ignoreLayers?: readonly string[];
}

export function installSelectionRouter(
  map: maplibregl.Map,
  adapter: SelectionAdapter,
): () => void;
```

`installSelectionRouter` owns every guard so adapters cannot drift:

- **Tool-active guard.** `canInteract()` gates both click and Escape. The scene
  adapter returns true only when `appMode === 'scene'`, the active scene tool is
  `select`, and no blocking task is running (`!isTaskEditingBlocked()`).
- **Click-after-drag guard.** `mousedown` records the pointer position; a
  `click` whose pointer moved farther than `settingsStore.clickThreshold` is
  ignored, so panning the map never clears or changes selection.
- **Placement-click guard.** `mousedown` also records whether the adapter was
  interactive at that moment. Place/set-ego tools create an entity, select it,
  and reset the tool to `select` during the same click; the router discards that
  click because the gesture began while `canInteract()` was false. The newly
  placed entity therefore stays selected.
- **Handle-layer guard.** Before hit-testing, the router queries
  `adapter.ignoreLayers` (existing layers only). A click on the rotate handle dot
  or its connector neither selects a different entity nor clears the current
  one.
- **Stale async hit-tests.** Each click increments a generation counter. If a
  promise hit-test resolves after a newer click (or after cleanup), the result is
  dropped.
- **Escape.** Clears only when the target is not a text-editing element
  (`isTextEditingTarget`), `canInteract()` is true, `hasSelection()` is true, and
  `isBusy()` is false. Scene's `isBusy` is `isScenarioHandleDragActive()`, so an
  in-flight obstacle rotate/move drag cancels itself on Escape instead of the
  router clearing the selection underneath it.
- **Cleanup.** Uninstalling bumps the generation, clears pending mousedown state,
  and removes the map `mousedown`/`click` and window `keydown` listeners.

### 2.1 Scenario adapter

`src/hooks/useScenarioSelection.ts` installs the router only while
`appMode === 'scene'`; the map editor keeps its FSM router (see
[Mouse Event Router](./map-event-router.md)). It maps hits to store actions:

| Priority | Layer (`SCENARIO_SELECTABLE_LAYERS`) | Hit id   | Store action                  |
| -------- | ------------------------------------ | -------- | ----------------------------- |
| 1        | `scenario-traffic-light`             | `tl:uid` | `selectTrafficLight(uid)`     |
| 2        | `scenario-ego-points`                | `ego`    | `selectEgo()`                 |
| 3        | `scenario-obstacle-fill`             | `ob:uid` | `selectObstacle(uid)`         |

`hitTest` calls `map.queryRenderedFeatures(hitBbox(e.point), { layers })` and
walks the layers in priority order so a traffic light on top of an obstacle wins.
`clear()` calls `useScenarioStore.getState().clearSelection()`, which nulls
`selectedObstacleUid`, `selectedTrafficLightUid`, and `selectedKind` in one store
update. The Inspector and the Scenarios list (`aria-current`) both derive from
that selection state.

### 2.2 Highlight rendering

- **Obstacles** keep using MapLibre feature-state (`selected`) on the
  `scenario-obstacle-boxes` source (`src/hooks/useScenarioLayer.ts`). Selection
  changes repaint only the affected feature; no reprojection or source `setData`.
- **Traffic lights and ego** have no feature-state-backed layer, so
  `buildScenarioSelectionFeatures` (`src/io/scenario/scenarioSelectionFeatures.ts`)
  emits a cyan (`#22d3ee`) ring at the signal, or a cyan route line plus rings at
  ego start/waypoints/end. `useScenarioSelection` feeds these features into the
  `scenario-selection-highlight` source (`src/components/map/scenarioSelectionLayerConfig.ts`).

## 3. Handle geometry

`src/components/map/handleStyle.ts` is the single source of visual tokens:

- `HANDLE_STYLE`: radius 5, vertex radius 7, white fill, `#ff4444` vertex fill,
  white stroke width 2, dashed connector `[3, 2]`.
- `HANDLE_MIN_GAP_PX = 12`: minimum screen-space gap between an obstacle box edge
  and its rotate handle.

These tokens are consumed by the scene handle layers, the drag-preview layers
(`src/components/map/scenarioLayerConfig.ts`), and the map editor's `hot` layers
(`src/hooks/mapLibreInit/layers.ts`).

Rotate handle placement (`src/core/geometry/scenarioObstacleHandles.ts`):

```
offset        = width / 2 + max(max(length, width) * 0.18, minGapMeters)
minGapMeters  = HANDLE_MIN_GAP_PX * metersPerPixel(latitude, zoom)
```

`metersPerPixel` (`src/core/geometry/mapScale.ts`) is the Web Mercator scale
`156543.03392 * cos(lat) / 2^zoom` (latitude clamped to the Mercator range,
non-finite inputs return 0). `useScenarioObstacleHandles` converts the 12 px gap
to world meters for the obstacle's latitude and recomputes handle features on
`zoomend`, so the handle keeps a 12 px screen gap from the box edge at every zoom
and never overlaps the body-drag target.

- The handle sits on local `+y` (left of the box), mirroring the map editor's
  rect rotate handle; center→handle direction is `h + π/2`.
  `obstacleHeadingFromRotatePointer` subtracts `π/2`, so dragging the handle
  points the heading arrow at the pointer.
- The heading arrow is a line shaft plus a filled triangle polygon at the tip
  (`headingArrowFeature` in `src/io/scenario/scenarioFeatures.ts`); the old
  separate tip dot was removed. Shaft length is
  `max(length / 2 + 1, 1.5)` meters.
- Dragging the body or rotate handle renders a live preview
  (`buildScenarioObstaclePreviewFeatures`) into `scenario-obstacle-preview` with
  the same box, heading arrow, handle, and connector. The static handle source is
  hidden while dragging, and the store is committed once on `mouseup`; Escape
  cancels the drag without writing. A short click suppressor drops the click that
  follows a committed drag.

## 4. Map editor parity

Map-editor selection still runs through the XState FSM and
`useMapEventRouter`; scene mode does not mount that router. The two modes share:

- `HANDLE_STYLE` / `HANDLE_MIN_GAP_PX` tokens (map `hot` layers and scenario
  handle/preview layers).
- The screen-space minimum-gap idea for edit handles.

New modes that need click-to-select with blank-click/Escape clearing should
implement `SelectionAdapter` and call `installSelectionRouter` instead of adding
per-layer listeners. Scene mode's `selectedKind` + per-kind uid store shape
remains the source of truth for the Inspector and the Scenarios list.
