---
title: MapSnapshotDialog
description: 'Toolbox "Apply exact map snapshot…" modal dialog — choose a .txt / .pb.txt / .bin Apollo Map snapshot and replace the current map exactly through the shared importFile pipeline; covers the internal store, testids, busy/error/cancel states, accessibility, and headerless projection-dialog interaction.'
---

# MapSnapshotDialog

> Source: `src/components/layout/panels/MapSnapshotDialog.tsx`
> Toolbox wiring: `src/components/layout/panels/ToolboxPanel.tsx`
> Tests: `src/components/layout/panels/__tests__/mapSnapshotDialog.ssr.test.tsx`,
> `src/components/layout/panels/__tests__/toolboxSearch.ssr.test.tsx`,
> `src/components/layout/panels/__tests__/toolbox.e2e.spec.tsx`
> E2E helpers: `tests/e2e/helpers/exactMapRetrace.ts` (`openToolboxSnapshotDialog` / `applyMapSnapshot` / `handleSnapshotProjectionDialog`)

## Purpose and UX Role

`MapSnapshotDialog` is not a general import entry. It serves the **0.25 m exact retrace** flow: after drawing a map coarsely with a real mouse in a blank workspace, overwrite the current map with an Apollo Map snapshot identical to the target, restoring coordinates, IDs, road grouping, topology, overlaps, and all properties that screen pixel quantization destroyed.

The dialog does exactly three things:

1. Let the user choose an Apollo Map snapshot file (`.txt` / `.pb.txt` / `.bin`);
2. On confirm, call the shared `importFile(file)` (the same pipeline as menu import and drag-and-drop import);
3. Show busy / error state, closing on success so the new map replaces the current document.

It opens through `Toolbox → Map snapshot → Apply exact map snapshot…`. Nothing visible is mounted by default: `MapSnapshotDialog` returns `null` when `open === false`; only after clicking the Toolbox button does it mount the native `<dialog>` and call `showModal()`.

## Component Interface

The component takes no props; all state is driven by the Zustand store exported from the same file:

```ts
export function MapSnapshotDialog(): JSX.Element | null;
```

| Export                                               | Type                        | Description                                                                   |
| ---------------------------------------------------- | --------------------------- | ----------------------------------------------------------------------------- |
| `MapSnapshotDialog`                                  | `() => JSX.Element \| null` | No props; reads `useMapSnapshotDialogStore.open`                              |
| `useMapSnapshotDialogStore`                          | Zustand store               | Open/close, selected file, error message, busy flag                           |
| `useMapSnapshotDialogStore.getState().openDialog()`  | `() => void`                | Reset state and open the dialog (`open:true`, file/error cleared, busy:false) |
| `useMapSnapshotDialogStore.getState().closeDialog()` | `() => void`                | Close and clear all state                                                     |

Store fields and methods:

| Field / method          | Type                                | Description                                                                           |
| ----------------------- | ----------------------------------- | ------------------------------------------------------------------------------------- |
| `open`                  | `boolean`                           | Whether the dialog is visible; component returns `null` when `false`                  |
| `selectedFile`          | `File \| null`                      | Snapshot file chosen in the file input                                                |
| `error`                 | `string \| null`                    | Latest validation or import error; cleared when a new file is chosen                  |
| `busy`                  | `boolean`                           | Import in progress; when `true`, input and buttons are disabled and cancel is ignored |
| `openDialog()`          | `() => void`                        | Resets `selectedFile` / `error` / `busy` when opening                                 |
| `closeDialog()`         | `() => void`                        | Resets all fields when closing                                                        |
| `setSelectedFile(file)` | `(file: File \| null) => void`      | Updates selected file and clears `error`                                              |
| `setError(message)`     | `(message: string \| null) => void` | Sets or clears the error message                                                      |
| `setBusy(busy)`         | `(busy: boolean) => void`           | Toggles the busy flag                                                                 |

## Internal State and Side Effects

`MapSnapshotDialogBody` reads `selectedFile`, `error`, and `busy` through `useMapSnapshotDialogStore` selectors and holds `dialogRef`:

| Timing                                      | Behavior                                                                                                                                                  |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component mounts (`open` becomes `true`)    | `useEffect` calls `dialog.showModal()`, pushing the native `<dialog>` into the top layer modally with native focus trapping and ESC semantics             |
| Component unmounts (`open` becomes `false`) | Cleanup calls `dialog.close()` if `dialog.open` is true                                                                                                   |
| Native `cancel` event (ESC)                 | `event.preventDefault()` then `cancel()`; `closeDialog()` runs only when `!busy`, so ESC cannot close the dialog while busy                               |
| Backdrop button click                       | Also goes through `cancel()`; the backdrop is a full-screen `<button>` with `tabIndex={-1}` and `aria-label` from `panels.toolbox.snapshot.closeDialog`   |
| Cancel button click                         | Goes through `cancel()`; `disabled={busy}`                                                                                                                |
| File selection (`input` change)             | `setSelectedFile(event.target.files?.[0] ?? null)`; choosing a new file clears the old error; the UI shows the filename (`title` preserves the full name) |
| Apply click (`applySnapshotFile`)           | See "File import and state machine" below                                                                                                                 |

## File Import and State Machine

`applySnapshotFile()` (`MapSnapshotDialog.tsx:54-85`) is the only submit entry:

```mermaid
flowchart TD
  A[Click Apply] --> B{busy?}
  B -- yes --> Z[Ignore]
  B -- no --> C{selectedFile?}
  C -- no --> D[setError(errorNoFile)<br/>do not call importFile]
  C -- yes --> E[setBusy(true) + setError(null)]
  E --> F[await importFile(file)]
  F --> G{returns info?}
  G -- yes --> H[closeDialog(): open=false<br/>clear file/error, busy=false]
  G -- no --> I[Read apolloMapStore.lastError<br/>setError(lastError ?? errorImport)<br/>setBusy(false), stay open]
  F -- throws --> J[setError(err.message or errorImport)<br/>setBusy(false), stay open]
```

Key points:

- **File filter**: `accept=".txt,.pb.txt,.bin"`; input `disabled={busy}`. The filename is display-only; routing is decided by `importFile` based on suffix (`.txt` / `.pb.txt` use Apollo text decoding, `.bin` uses binary decoding).
- **Shared import pipeline**: the success path matches menu import — inside `importFile`, a worker decodes, then `replaceImportedEntities` writes to `mapStore` (pausing zundo and clearing history, resetting the shared spatial index), and `apolloMapStore` updates `info` / `bounds` / `header`. Therefore a snapshot replacement is an "import", not an undoable single edit.
- **Close on success**: once `importFile` returns truthy info, `closeDialog()` resets `open/selectedFile/error/busy` in one step; the component then unmounts and closes the native dialog.
- **No-file validation**: with no file selected, only sets `error = panels.toolbox.snapshot.errorNoFile`; does not call `importFile`.
- **Preserve on failure**: when `importFile` returns `null` (decode/validation failure), reads `useApolloMapStore.getState().lastError`; shows it if present, otherwise falls back to `panels.toolbox.snapshot.errorImport`; the exception path (`throw`) prefers `Error.message`, otherwise the generic error. Both failures `setBusy(false)` and keep the dialog open so the user can choose another file and retry.
- **Concurrency guard**: if Apply is triggered while `busy` is true, the function returns at the top; buttons and input are also disabled.

## Render Skeleton and DOM / Testid Contract

```jsx
<dialog
  role="dialog"
  aria-modal="true"
  aria-labelledby="map-snapshot-dialog-title"
  data-testid="map-snapshot-dialog"
  onCancel={(event) => {
    event.preventDefault();
    cancel();
  }}
>
  <button
    type="button"
    tabIndex={-1}
    disabled={busy}
    onClick={cancel}
    aria-label={t('…closeDialog')}
  />
  <div className="relative max-w-md …">
    <div className="header">
      <h2 id="map-snapshot-dialog-title">{t('panels.toolbox.snapshot.title')}</h2>
      <p>{t('panels.toolbox.snapshot.hint')}</p>
    </div>
    <div className="body">
      <label htmlFor="map-snapshot-file-input">{t('panels.toolbox.snapshot.fileLabel')}</label>
      <input
        id="map-snapshot-file-input"
        type="file"
        data-testid="map-snapshot-file"
        accept=".txt,.pb.txt,.bin"
        disabled={busy}
        onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
      />
      {selectedFile && <div title={selectedFile.name}>{selectedFile.name}</div>}
      {error && (
        <div role="alert" data-testid="map-snapshot-error">
          {error}
        </div>
      )}
    </div>
    <div className="footer">
      <button type="button" data-testid="map-snapshot-cancel" disabled={busy} onClick={cancel}>
        {t('panels.toolbox.snapshot.cancel')}
      </button>
      <button
        type="button"
        data-testid="map-snapshot-apply"
        disabled={busy}
        onClick={applySnapshotFile}
      >
        {t('panels.toolbox.snapshot.apply')}
      </button>
    </div>
  </div>
</dialog>
```

| Selector / testid                     | Role and description                                                                                            |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `[data-testid="map-snapshot-dialog"]` | Native `<dialog>`; also has `role="dialog"`, `aria-modal="true"`, `aria-labelledby="map-snapshot-dialog-title"` |
| `#map-snapshot-dialog-title`          | `<h2>` title, source of the dialog's accessible name                                                            |
| `[data-testid="map-snapshot-file"]`   | `input[type=file]`, `accept=".txt,.pb.txt,.bin"`; disabled while busy                                           |
| `[data-testid="map-snapshot-error"]`  | Error alert with `role="alert"`; rendered only when `error` is non-empty                                        |
| `[data-testid="map-snapshot-cancel"]` | Cancel button; disabled while busy                                                                              |
| `[data-testid="map-snapshot-apply"]`  | Apply button; disabled while busy; E2E also uses its disabled state to detect busy                              |
| Backdrop button                       | Full-screen `<button>`, `tabIndex={-1}`, `aria-label` from `panels.toolbox.snapshot.closeDialog`                |

The `dialog` class includes `hidden open:flex …`, so it is visible **only when `dialog.open` is true**; E2E state reads check whether `[data-testid="map-snapshot-dialog"]` exists, whether `dialog.open` is true, and whether `map-snapshot-apply.disabled` indicates busy.

## Accessibility and Native Dialog Behavior

- **Native modal**: opened via `dialog.showModal()`; the browser handles top layer, inert background, and focus trapping; `onCancel` intercepts ESC, so leaving the dialog must pass through the same `cancel()` guard.
- **Semantic attributes**: explicit `role="dialog"` + `aria-modal="true"` + `aria-labelledby` pointing at the title; SSR tests assert markup contains `role="dialog"`.
- **Error announcement**: error block has `role="alert"` so screen readers announce content changes.
- **Backdrop**: not a focusable control (`tabIndex={-1}`) but keeps `aria-label` for assistive tech to identify the close action; while busy, `disabled` prevents click-through closing.
- **File input association**: `<label htmlFor="map-snapshot-file-input">` matches the input `id`, so clicking the label opens the file picker.
- **Focus**: once opened, the native dialog automatically moves focus inside; close button / file input / Apply / Cancel are the only interactive controls.

## Toolbox Button Wiring

`ToolboxPanel` mounts `<MapSnapshotDialog />` persistently in the same tree as `ToolboxPanelView` and places a button in the snapshot section:

| Concern                    | Location / behavior                                                                                                                                                                              |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Open entry                 | `ToolboxPanel`'s `onOpenSnapshot={() => useMapSnapshotDialogStore.getState().openDialog()}` (`ToolboxPanel.tsx:76`)                                                                              |
| Button testid              | `toolbox-map-snapshot`                                                                                                                                                                           |
| Button label               | `panels.toolbox.action.applySnapshot` (English `Apply exact map snapshot…` / Chinese `应用精确地图快照…`)                                                                                        |
| Section                    | `panels.toolbox.section.snapshot` (`Map snapshot` / `地图快照`); after the geometric maintenance section                                                                                         |
| Disabled condition         | `disabled = busyTool !== null \|\| editLock !== null` (`ToolboxPanel.tsx:98`); `editLock` comes from a blocking task (`rendering`) or read-only license (`readOnly`)                             |
| How the panel opens        | `toolbox` panel is closed by default; open it from View menu or command palette action `view:toolbox`; E2E `openToolboxSnapshotDialog` goes through the View menu when the button is not visible |
| Snapshot dialog mounting   | `<MapSnapshotDialog />` exists only after `ToolboxPanel` is lazily loaded and rendered; the dialog itself emits no DOM when `open=false`                                                         |
| Dialog vs Toolbox relation | The snapshot dialog does not participate in Toolbox's `busyTool`/`result`/`editLock` result strip; it only reads its own Zustand store; Toolbox button disabling stops at the trigger            |

When `MapSnapshotDialog` is open, Toolbox panel's `busyTool` state does not change; snapshot import has its own busy state represented by the dialog's internal `busy` field. If the license is read-only, Toolbox's snapshot button is disabled by `editLock='readOnly'`, but a dialog opened through the external store is still handled by `importFile`'s import path.

Related i18n keys (`src/i18n/messages/panels.ts`):

| Key                                        | English text                                                                                                                                        |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `panels.toolbox.section.snapshot`          | `Map snapshot`                                                                                                                                      |
| `panels.toolbox.action.applySnapshot`      | `Apply exact map snapshot…`                                                                                                                         |
| `panels.toolbox.snapshot.title`            | `Apply exact map snapshot`                                                                                                                          |
| `panels.toolbox.snapshot.hint`             | `Import an Apollo Map snapshot (.txt / .pb.txt / .bin) to replace the current map with exact data, IDs, roads, topology, overlaps, and properties.` |
| `panels.toolbox.snapshot.fileLabel`        | `Snapshot file`                                                                                                                                     |
| `panels.toolbox.snapshot.apply` / `cancel` | `Apply snapshot` / `Cancel`                                                                                                                         |
| `panels.toolbox.snapshot.closeDialog`      | `Close dialog` (backdrop button aria-label)                                                                                                         |
| `panels.toolbox.snapshot.errorNoFile`      | `Choose a map snapshot file first.`                                                                                                                 |
| `panels.toolbox.snapshot.errorImport`      | `Failed to import the map snapshot.`                                                                                                                |

Chinese counterparts live under the same key group in `panels.ts`.

## Headerless Projection Dialog Interaction

If the snapshot file lacks `header.projection.proj` (a headerless map), import does not fail directly; it enters the shared projection picker flow:

1. After `applySnapshotFile()` calls `importFile(file)`, `busy` stays `true`; Apply / Cancel / file input are all disabled.
2. When the Apollo IO worker detects a missing projection during decoding, it emits `NEEDS_PROJECTION`; `ApolloIOBridge` calls `useProjDialogStore.getState().request({ purpose: 'import', initialValue: suggestion?.projString ?? null, suggestionReason: suggestion?.reason ?? null })` via the callback bound by `setDefaultProjectionPrompt` (wired in `src/application/mapIO.ts:47-53`).
3. The [`ProjPickerDialog`](./proj-picker-dialog.md) mounted persistently in `WorkspaceLayout` mounts because `useProjDialogStore.pending` becomes true, rendering its own native `<dialog>` (title `Choose Coordinate System`, submit button `Use this projection`). It is a second modal layer on top of the still-open `MapSnapshotDialog`; the snapshot dialog is still `busy`, so it cannot resubmit or cancel.
4. After the user selects/confirms a projection, `useProjDialogStore.resolve(projString)` settles the Promise; the bridge sends `RESOLVE_PROJECTION` to the worker and import completes; on success `importFile` returns info → `MapSnapshotDialog` closes.
5. If the user cancels the projection picker (`resolve(null)`), the bridge falls back to the worker-suggested projection string, or `FALLBACK_PROJ` if there is no suggestion, and continues importing; only a real import failure or exception makes the dialog show an error and clear `busy`.

The E2E helper's polling logic mirrors this interaction: `readSnapshotState` excludes the snapshot dialog itself, checks whether `/Choose Coordinate System/` appears in `dialog[open]` / `[role="dialog"]`, then calls `handleSnapshotProjectionDialog` to choose a projection or click `Use this projection`, and waits for the snapshot dialog to close and verifies the status bar `status-apollo-filename`. Note the projection picker is a native `<dialog>` (implicit dialog role only, no explicit `role` attribute), so tests locate it by accessible name rather than `[data-testid]`.

## Usage Examples

```tsx
// Mount the dialog persistently in the Toolbox panel host
import { MapSnapshotDialog } from '@/components/layout/panels/MapSnapshotDialog';

export function ToolboxPanel() {
  return (
    <>
      {/* The button in ToolboxPanelView opens the dialog through the store */}
      <button
        data-testid="toolbox-map-snapshot"
        onClick={() => useMapSnapshotDialogStore.getState().openDialog()}
      >
        Apply exact map snapshot…
      </button>
      <MapSnapshotDialog />
    </>
  );
}
```

```ts
// Drive the store directly from external code (tests / command extensions)
import { useMapSnapshotDialogStore } from '@/components/layout/panels/MapSnapshotDialog';

useMapSnapshotDialogStore.getState().openDialog();
useMapSnapshotDialogStore.getState().setSelectedFile(file);
// Clicking Apply inside the component runs applySnapshotFile(), which calls importFile(file)
// Success: closeDialog(); failure: error + busy=false, stay open
```

```tsx
// SSR / unit test assertions (see mapSnapshotDialog.ssr.test.tsx)
render(<ToolboxPanel />);
expect(html).toContain('data-testid="toolbox-map-snapshot"');
expect(html).not.toContain('data-testid="map-snapshot-dialog"');

useMapSnapshotDialogStore.getState().openDialog();
const openHtml = render(<ToolboxPanel />);
expect(openHtml).toContain('role="dialog"');
expect(openHtml).toContain('accept=".txt,.pb.txt,.bin"');
```

## Test Coverage

| Test file                                                               | Coverage                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/layout/panels/__tests__/mapSnapshotDialog.ssr.test.tsx` | Toolbox button renders and clicking opens the store; dialog/file/apply/cancel markers after opening; Cancel closes; Apply without a file errors and does not call `importFile`; selected file `importFile(file)` succeeds and closes; `importFile` returning `null` reads `apolloMapStore.lastError`; `importFile` throwing shows the error message; `busy=true` disables apply/cancel/file. |
| `src/components/layout/panels/__tests__/toolboxSearch.ssr.test.tsx`     | Toolbox disables the snapshot button under read-only license and render lock (`blocksEditing`); `toolboxView`'s `onOpenSnapshot` callback wiring; snapshot button visible on empty maps and with entity stats.                                                                                                                                                                               |
| `src/components/layout/panels/__tests__/toolbox.e2e.spec.tsx`           | Overall Toolbox interaction; asserts snapshot button and `toolbox-map-snapshot` testid exist, and verifies store mutation is blocked when read-only.                                                                                                                                                                                                                                         |
| `tests/e2e/helpers/exactMapRetrace.ts`                                  | `openToolboxSnapshotDialog` opens Toolbox via View menu fallback; `applyMapSnapshot` uploads `.txt`, waits for filename echo, clicks Apply, handles the projection dialog, waits for close and status-bar filename; `handleSnapshotProjectionDialog` chooses a projection.                                                                                                                   |

## Related Links

- [Toolbox geometry tools](../core/toolbox-geometry-tools.md) — downsampling/rederive algorithms and `preserveDerived` semantics before snapshotting
- [`mapStore`](../store/map-store.md) — `applyEntitiesAsync`, `replaceImportedEntities` on import, and cache resets
- [ProjPickerDialog](./proj-picker-dialog.md) — projection picker modal for headerless snapshots
- [`projDialogStore`](../store/proj-dialog-store.md) — `request()` / `resolve()` Promise dialog store
- [io/map-io](../io/map-io.md) and [Import / Parse Base Map](../import-parse-base-map.md) — the shared `importFile` import pipeline
- [Map I/O worker bridge](../io/apollo-io-bridge.md) — `NEEDS_PROJECTION` / `RESOLVE_PROJECTION`
- [Map snapshot and downsampling](../../guide/map-snapshot-and-downsampling.md) — user-facing guide
- [Exact retrace and verification](../../guide/exact-retrace-and-verification.md) — real-UI redraw + snapshot + export verification flow
- [Exact retrace pipeline](../../architecture/exact-retrace-pipeline.md) — data flow from an architecture perspective
