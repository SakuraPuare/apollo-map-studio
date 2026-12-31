---
title: ScenarioPropertiesEditor
description: 'Scenario document properties editor — schema-driven form tree, dedicated extension and grading sections, per-field JSON editing for unknown fields, validation list, and explicit Raw JSON mode; covers store wiring, testids, and model helpers.'
---

# ScenarioPropertiesEditor

> Source:
>
> - `src/features/scenario/components/scenarioDocumentEditor/ScenarioPropertiesEditor.tsx`
> - `src/features/scenario/components/scenarioDocumentEditor/ScenarioPropertiesEditorView.tsx`
> - `src/features/scenario/components/scenarioDocumentEditor/ScenarioNodeEditor.tsx`
> - `src/features/scenario/components/scenarioDocumentEditor/ScenarioFieldList.tsx`
> - `src/features/scenario/components/scenarioDocumentEditor/ScenarioFieldRow.tsx`
> - `src/features/scenario/components/scenarioDocumentEditor/ScenarioAnyEditor.tsx`
> - `src/features/scenario/components/scenarioDocumentEditor/ScenarioObjectEditor.tsx`
> - `src/features/scenario/components/scenarioDocumentEditor/ScenarioArrayEditor.tsx`
> - `src/features/scenario/components/scenarioDocumentEditor/ScenarioOneOfEditor.tsx`
> - `src/features/scenario/components/scenarioDocumentEditor/ScenarioExtensionSections.tsx`
> - `src/features/scenario/components/scenarioDocumentEditor/ScenarioGradingSection.tsx`
> - `src/features/scenario/components/scenarioDocumentEditor/ScenarioValidationSection.tsx`
> - `src/features/scenario/components/scenarioDocumentEditor/ScenarioRawJsonEditor.tsx`
> - `src/features/scenario/components/scenarioDocumentEditor/model.ts`

## Purpose

`ScenarioPropertiesEditor` is the document-level editor in the right property panel of Scene mode. It binds directly to the current document's `raw` object in `useScenarioStore`. The default form mode (`mode: 'form'`) recursively renders an editable form tree from the Apollo scenario schema; unknown fields use per-field JSON text boxes; extension and grading configurations use dedicated sections; and schema validation diagnostics are shown at the bottom. The explicit Raw JSON mode (`mode: 'raw'`) provides a code editor for the entire document, for cases that need to edit the full JSON directly.

Form mode is the primary interface for scenario semantic authoring:

- Field edits write back to `doc.raw` through `useScenarioStore.setDocumentValue(path, value)`;
- Field deletion goes through `deleteDocumentValue(path)`;
- The duration input writes to the stopTrigger condition path through `scenarioDurationPath(raw)` and syncs `meta.simulatorTime`;
- All field values are preserved as-is; unrecognized keys are never dropped or reordered (unknown fields can be edited or deleted, but are not overwritten by schema defaults).

The exact scenario retrace workflow uses this form tree (plus dedicated sections and per-field JSON for schema-external fields) to author metadata, raw-only extras, extension blocks, and grading configuration; the full-document Raw JSON editor is not used as a template-paste mechanism in that flow.

## Component API

```ts
export function ScenarioPropertiesEditor(): JSX.Element | null;

export interface ScenarioPropertiesEditorViewProps {
  raw: Record<string, unknown>;
  format: ScenarioFormat;
  simulatorTime: number;
  searchQuery: string;
  expandMode: ScenarioPropertiesExpandMode;
  treeRevision: number;
  onSearchQueryChange: (query: string) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onSetDuration: (value: number) => void;
  onSetValue: (path: ScenarioPath, value: unknown) => void;
  onDeleteValue: (path: ScenarioPath) => void;
}
export function ScenarioPropertiesEditorView(props: ScenarioPropertiesEditorViewProps): JSX.Element;
```

`ScenarioPropertiesEditor` takes no props and returns `null` when there is no current document or `doc.raw` is missing. Internal state:

| State          | Type                           | Initial     | Description                                                           |
| -------------- | ------------------------------ | ----------- | --------------------------------------------------------------------- |
| `mode`         | `'form' \| 'raw'`              | `'form'`    | Form tree / Raw JSON toggle                                           |
| `searchQuery`  | `string`                       | `''`        | Search term for the form tree and dedicated sections                  |
| `expandMode`   | `ScenarioPropertiesExpandMode` | `'default'` | `default` / `expanded` / `collapsed`                                  |
| `treeRevision` | `number`                       | `0`         | Forces tree rebuild on expand-all/collapse-all to apply the new depth |

`ScenarioPropertiesEditorView` assembles the schema registry:

```ts
const scenarioNode = scenarioSchemaForFormat(format);
const registry = { ...APOLLO_SCENARIO_REGISTRY, Scenario: scenarioNode };
```

The generic tree root is `APOLLO_SCENARIO_FILE_SCHEMA`. Extension blocks and grading configuration are hidden from the generic tree (`hiddenPaths`) and owned by dedicated sections:

- Always hidden: `scenario.dynamicTrafficFlowConfig`, `scenario.intelligentObstacleConfig`, `scenario.realisticPerceptionConfig`;
- When `format === 'openscenario'`, also hidden: `scenario.gradingConfigInfo`.

### Dedicated sections

`ScenarioExtensionSections` renders three collapsible sections (`ScenarioBlockSection`):

| Section                     | Contents                                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------- |
| `intelligentObstacleConfig` | Schema field list; when missing, an "Add intelligentObstacleConfig" default-skeleton button |
| `realisticPerceptionConfig` | Schema field list; when missing, a default-skeleton button                                  |
| `dynamicTrafficFlowConfig`  | Schema field list plus a dedicated `spawnPoints` editor (add/remove rows)                   |

`ScenarioGradingSection` renders only when `format === 'openscenario'`:

- `baseGradeConfigFile`: text input with metric-preset candidates;
- `deselectDefaultMetric`: itemized list (add/remove; quick-add `GRADING_QUICK_DESELECT_METRIC`);
- Remaining schema fields of `gradingConfigInfo` continue to render through `ScenarioFieldList`;
- When missing, provides the `defaultGradingConfigInfo()` default skeleton.

`ScenarioValidationSection` calls `validateApolloScenarioFile(raw)` and renders the diagnostics list (`ScenarioDiagnosticsList`).

### Search and expansion

- The toolbar search box filters by field key, formatted path, leaf value, and schema field name; a matching subtree is shown in full (`showAll`).
- Extension/grading sections participate in search: when a key, path, value, or schema field name matches, the whole section expands.
- `expandMode` maps to a default expansion depth through `resolveScenarioExpandDepth`: `default` = `DEFAULT_SCENARIO_EXPAND_DEPTH` (3), `expanded` = `Number.MAX_SAFE_INTEGER`, `collapsed` = `-1`.
- Clicking Expand All / Collapse All updates `expandMode` and increments `treeRevision`, rebuilding the tree with `key={treeRevision}`.

### Field controls

`ScenarioNodeEditor` dispatches on the resolved schema node kind:

| `kind`     | Component               | Description                                                                                                    |
| ---------- | ----------------------- | -------------------------------------------------------------------------------------------------------------- |
| `object`   | `ScenarioObjectEditor`  | `ScenarioFieldList`; supports collapse, required-field initialization buttons, and optional-field add dropdown |
| `oneOf`    | `ScenarioOneOfEditor`   | Variant selector + common field list + current variant node; switching variant keeps common fields             |
| `array`    | `ScenarioArrayEditor`   | Per-item editing + remove + add (using `initialValueFor(node.items)`)                                          |
| `string`   | `ScenarioStringEditor`  | Text input                                                                                                     |
| `number`   | `ScenarioNumberEditor`  | Local draft input; valid values write back immediately, blur/Enter commits or reverts                          |
| `boolean`  | `ScenarioBooleanEditor` | Checkbox                                                                                                       |
| `enum`     | `ScenarioEnumEditor`    | Select                                                                                                         |
| `any`      | `ScenarioAnyEditor`     | Multi-line JSON text box; valid JSON writes back immediately, invalid input keeps the draft and shows an error |
| `ref`      | —                       | Returns `null`; reference resolution handles it                                                                |
| Unresolved | —                       | Renders a `scenario-unresolved-<path>` error hint                                                              |

`ScenarioFieldRow` displays the field label, required `*`, proto field-name tooltip, and optional remove button. Required-but-missing composite fields (object / oneOf / array) render an initialization button `scenario-init-<path>`; optional missing fields are collected in a `scenario-add-field-<path>` dropdown.

### Unknown fields

Existing keys not declared by the schema are collected by `unknownKeysFor(fields, record)` and shown at the end of the field list in an "Unrecognized Fields" section:

- Each unknown field renders one row using `ScenarioAnyEditor` for per-field JSON editing (`testid="scenario-any-<path>"`, error `scenario-any-error-<path>`); the delete button uses `scenario-remove-<path>`.
- The field list ends with the controlled component `ScenarioUnknownFieldForm` (`data-testid="scenario-unknown-form-<path>"`): a local controlled input `data-testid="scenario-unknown-key-<path>"` and submit button `data-testid="scenario-unknown-add-<path>"` (`type="submit"`). Submitting calls `onSetValue([...path, key], null)` to write a `null` placeholder, then the value is filled in the per-field JSON box. Empty keys, existing schema fields, and keys already present on the current object are ignored.
- The add form is shown only when there is no search query; unknown fields matching the search query are still displayed filtered.

## Raw JSON mode

`ScenarioRawJsonEditor` holds a local draft to avoid writing the whole document on every keystroke:

- The draft is validated through `parseRawScenarioDraft`: valid JSON, top-level object, and a scenario format recognizable by `detectScenarioFormat`;
- Apply calls `onApply(raw, format)` → `useScenarioStore.replaceDocumentRaw`;
- Provides Format (formats the draft only), Reset (restores the current document), Expand (fullscreen editing via `ScenarioRawJsonFullscreen`), and Apply; `Ctrl/Cmd+Enter` in the editor triggers Apply;
- An unsaved draft shows a dirty marker; errors render with `role="alert"`.

`ScenarioDocumentEditor` is a standalone export wrapper around the same `ScenarioNodeEditor` + `ScenarioValidationSection` (`data-testid="scenario-document-editor"`), for embedded scenarios that do not need extension sections or mode switching.

## Model helpers

`model.ts` exports these helpers for the editor and tests:

```ts
export const INPUT_CLASS: string;
export const SELECT_CLASS: string;
export const ANY_SCHEMA: SchemaAnyNode;
export const DEFAULT_SCENARIO_EXPAND_DEPTH = 3;
export type ScenarioPropertiesExpandMode = 'default' | 'expanded' | 'collapsed';

export function resolveScenarioExpandDepth(mode: ScenarioPropertiesExpandMode): number;
export function formatPath(path: readonly (string | number)[]): string;
export function fieldIsRequired(node: SchemaNode, registry: SchemaRegistry): boolean;
export function fieldProtoName(node: SchemaNode, registry: SchemaRegistry): string | undefined;
export function fieldTooltip(node: SchemaNode, registry: SchemaRegistry): string | undefined;
export function nodeNeedsInitialization(node: SchemaNode, registry: SchemaRegistry): boolean;
export function initialValueFor(node: SchemaNode, registry: SchemaRegistry): unknown;
export function parseNumberInput(text: string, integer: boolean): number | null;
export function parseJsonInput(
  text: string,
): { ok: true; value: unknown } | { ok: false; error: string };
export function parseRawScenarioDraft(text: string): RawScenarioDraftResult;
export function stringifyJsonValue(value: unknown): string;
export function findVariantKey(node: SchemaOneOfNode, value: unknown): string | null;
export function oneOfValueForVariant(
  node: SchemaOneOfNode,
  variant: string,
  registry: SchemaRegistry,
  currentValue?: unknown,
): Record<string, unknown>;
export function unknownKeysFor(
  fields: Readonly<Record<string, SchemaNode>>,
  record: Record<string, unknown>,
): string[];
export function subtreeContainsQuery(value: unknown, pathKey: string, query: string): boolean;
export function matchesFieldQuery(value: unknown, pathKey: string, query: string): boolean;
export function schemaContainsQuery(
  node: SchemaNode,
  query: string,
  registry: SchemaRegistry,
): boolean;
export function resolveObjectNode(
  node: SchemaNode | undefined,
  registry: SchemaRegistry,
): SchemaObjectNode | null;
```

`formatPath` formats path arrays in dot/bracket form: `[]` → `$`, `['scenario','autoCarInfo','start','x']` → `scenario.autoCarInfo.start.x`, `['scenario','tags',0]` → `scenario.tags[0]`. Every testid that ends with a path uses this format.

`ScenarioBlockSection` also exports `SCENARIO_BLOCK_DEPTH = 2` and the `ScenarioBlockSection` component for reuse by extension/grading sections. `ScenarioFieldList` defaults `includeUnknown` to `true`; `ScenarioOneOfEditor` passes `false` to the common field list to avoid duplicating the unknown-fields section.

## Testids

| Testid                                                                                                                                                            | Element / purpose                                 |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `scenario-properties`                                                                                                                                             | Editor root `<section>`                           |
| `scenario-properties-form`                                                                                                                                        | Form-mode container                               |
| `scenario-properties-tree`                                                                                                                                        | Form-tree container (rebuilt with `treeRevision`) |
| `scenario-properties-toolbar`                                                                                                                                     | Search / expand / collapse toolbar                |
| `scenario-properties-search`                                                                                                                                      | Search input                                      |
| `scenario-properties-expand-all`                                                                                                                                  | Expand-all button                                 |
| `scenario-properties-collapse-all`                                                                                                                                | Collapse-all button                               |
| `scenario-field-<path>`                                                                                                                                           | Field row                                         |
| `scenario-remove-<path>`                                                                                                                                          | Field / section remove button                     |
| `scenario-init-<path>`                                                                                                                                            | Required composite-field initialization button    |
| `scenario-add-field-<path>`                                                                                                                                       | Optional missing-field add dropdown               |
| `scenario-object-<path>` / `scenario-array-<path>`                                                                                                                | Object / array container                          |
| `scenario-array-item-<path>-<index>`                                                                                                                              | Array item                                        |
| `scenario-array-remove-<path>-<index>`                                                                                                                            | Array item remove                                 |
| `scenario-array-add-<path>`                                                                                                                                       | Array item add                                    |
| `scenario-oneof-<path>` / `scenario-oneof-select-<path>`                                                                                                          | oneOf container and variant selector              |
| `scenario-input-<path>`                                                                                                                                           | String / number / grading-config input            |
| `scenario-checkbox-<path>`                                                                                                                                        | Boolean checkbox                                  |
| `scenario-select-<path>`                                                                                                                                          | Enum select                                       |
| `scenario-any-<path>` / `scenario-any-error-<path>`                                                                                                               | Unknown/any-field JSON input and error            |
| `scenario-unknown-form-<path>`                                                                                                                                    | Add-unknown-field form                            |
| `scenario-unknown-key-<path>`                                                                                                                                     | Add-unknown-field key input                       |
| `scenario-unknown-add-<path>`                                                                                                                                     | Add-unknown-field submit button                   |
| `scenario-section-<path>`                                                                                                                                         | Dedicated section container                       |
| `scenario-block-add-<path>`                                                                                                                                       | Dedicated section add button                      |
| `scenario-spawn-points`                                                                                                                                           | dynamicTrafficFlowConfig spawnPoints container    |
| `scenario-spawn-point-<index>`                                                                                                                                    | Spawn point row                                   |
| `scenario-grading-deselect-list`                                                                                                                                  | deselectDefaultMetric list                        |
| `scenario-grading-deselect-add`                                                                                                                                   | deselectDefaultMetric add button                  |
| `scenario-grading-add-checkpoint`                                                                                                                                 | Grading quick-add metric button                   |
| `scenario-validation` / `scenario-diagnostics` / `scenario-diagnostic-<index>`                                                                                    | Validation section and diagnostics                |
| `scenario-raw-editor` / `scenario-raw-input` / `scenario-raw-apply` / `scenario-raw-error` / `scenario-raw-expand`                                                | Raw JSON mode controls                            |
| `scenario-raw-fullscreen` / `scenario-raw-fullscreen-reset` / `scenario-raw-fullscreen-close` / `scenario-raw-fullscreen-apply` / `scenario-raw-fullscreen-error` | Fullscreen Raw JSON controls                      |
| `scenario-unresolved-<path>`                                                                                                                                      | Unresolved schema node hint                       |

## E2E read-only bridge

When `typeof window !== 'undefined' && '__amsE2E' in window` at module load, `ScenarioPropertiesEditor.tsx` attaches a read-only `window.__amsE2E.getScenarioRaw` reader (returning `useScenarioStore.getState().current?.doc.raw ?? null`). The bridge is mounted once at module load and is **not removed on component unmount**, so E2E recording/retrace can read the live document while the left sidebar is collapsed. It is read-only and provides no write path.

## E2E replay helpers (`tests/e2e/helpers/scenarioReplay.ts`)

Scenario replay aligns remaining fields through real form controls rather than pasting a full Raw JSON template (`ScenarioRawJsonEditor` mode is not involved in this flow):

```ts
export async function patchScenarioViaForm(page: Page, recipe: ScenarioDrawRecipe): Promise<void>;

export async function reconcileScenarioViaForm(
  page: Page,
  expectedRaw: Record<string, unknown>,
  options?: ScenarioFormReconcileOptions,
): Promise<number>;

export interface ScenarioFormReconcileOptions {
  /** Subtree (from the document root) to reconcile; defaults to the whole document. */
  rootPath?: ScenarioPathSegment[];
  /** Safety cap on the number of UI operations. */
  maxOps?: number;
}

export type ScenarioFormOp =
  | { kind: 'setLeaf'; path: ScenarioPathSegment[]; value: unknown }
  | { kind: 'setOneOfVariant'; path: ScenarioPathSegment[]; variant: string }
  | { kind: 'addField'; path: ScenarioPathSegment[] }
  | { kind: 'deleteField'; path: ScenarioPathSegment[] }
  | { kind: 'addArrayItem'; path: ScenarioPathSegment[]; value: unknown }
  | { kind: 'removeArrayItem'; path: ScenarioPathSegment[]; index: number };

export interface ScenarioFormProbe {
  hasAnyEditor(pathKey: string): Promise<boolean>;
  hasLeafControl(pathKey: string): Promise<boolean>;
  missingOneOfVariant(
    pathKey: string,
    expected: Record<string, unknown>,
    current: unknown,
  ): Promise<string | null>;
}

export async function planNextScenarioFormOp(
  expected: unknown,
  current: unknown,
  probe: ScenarioFormProbe,
  path?: ScenarioPathSegment[],
): Promise<ScenarioFormOp | null>;

export function scenarioPathKey(path: readonly ScenarioPathSegment[]): string;
export function scenarioJsonEqual(expected: unknown, actual: unknown): boolean;
```

- `patchScenarioViaForm(page, recipe)` reads the current raw through the `getScenarioRaw` bridge, validates that the `normalizeUiDocAgainstSource`-normalized modeled values and format match the source document, then calls `reconcileScenarioViaForm(page, expectedRaw)` to finish remaining fields through form controls; it returns `Promise<void>`.
- `reconcileScenarioViaForm` repeats `planNextScenarioFormOp` → `applyScenarioFormOp` until the live raw deep-equals `expectedRaw` (or throws at `maxOps`). Field targeting uses testids keyed by `scenarioPathKey` format (for example `scenario.agent[0].x`): `scenario-input-*` / `scenario-checkbox-*` / `scenario-select-*` / `scenario-any-*`; unknown keys are added through `scenario-unknown-key-*` + `scenario-unknown-add-*`.
- The form replay path does not merge a source template and exposes neither `mergeDiffs` nor a `ScenarioRawPatchReport` report field.
- `scenarioJsonEqual` uses the same tolerance semantics as deep JSON comparison (numbers `abs 1e-6 / rel 1e-12`, key order ignored, array order strict); `planNextScenarioFormOp` and `scenarioPathKey` have dedicated unit tests in `tests/e2e/helpers/__tests__/scenarioReplayFormPlan.test.ts`.

## Callers and collaboration

- [`useScenarioStore`](/en/api/store/) holds the `current` document and provides `setDocumentValue` / `deleteDocumentValue` / `replaceDocumentRaw`.
- Schema definitions and registries come from `src/io/scenario/schema` (`APOLLO_SCENARIO_FILE_SCHEMA`, `APOLLO_SCENARIO_REGISTRY`, `scenarioSchemaForFormat`).
- Inspector forms for scenario entities (ego / obstacle / traffic light) are documented in [InspectorForms](./inspector-forms.md).
- Scenario import/export and the `raw` source of `ScenarioPropertiesEditor` live in `src/io/scenario/parse.ts` and `src/io/scenario/serialize.ts`.
- Operations guide: [Exact Retrace and Verification](../../guide/exact-retrace-and-verification.md).

## Tests

| File                                                                                                      | Coverage                                                                                                                       |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `src/features/scenario/components/__tests__/scenarioPropertiesEditor.ssr.test.tsx`                        | Wrapper/scenario field rendering, duration write path, extension and grading sections, search filtering, expand/collapse modes |
| `src/features/scenario/components/__tests__/scenarioDocumentEditor.ssr.test.tsx`                          | Generic schema tree node controls, oneOf/array/object editing                                                                  |
| `src/features/scenario/components/__tests__/scenarioDocumentEditorGrading.ssr.test.tsx`                   | OpenSCENARIO gradingConfigInfo dedicated section                                                                               |
| `src/features/scenario/components/scenarioDocumentEditor/__tests__/scenarioFieldListUnknown.ssr.test.tsx` | Unknown field key validation (reserved/existing keys rejected), controlled add form, per-field JSON editing, and deletion      |
| `tests/e2e/helpers/__tests__/scenarioReplayFormPlan.test.ts`                                              | `scenarioPathKey`, `scenarioJsonEqual`, and `planNextScenarioFormOp` form planning logic                                       |
