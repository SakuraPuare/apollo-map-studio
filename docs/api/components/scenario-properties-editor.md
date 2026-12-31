---
title: ScenarioPropertiesEditor
description: '场景文档属性编辑器——基于 Apollo 场景 schema 的表单树、独立扩展/评分配置区块、未知字段逐项 JSON 编辑、校验列表与显式 Raw JSON 模式；含 store 接线、testid 与模型函数。'
---

# ScenarioPropertiesEditor

> 源码：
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
> - `src/features/scenario/components/scenarioDocumentEditor/ScenarioUnknownFieldForm.tsx`
> - `src/features/scenario/components/scenarioDocumentEditor/model.ts`

## 用途

`ScenarioPropertiesEditor` 是场景模式右侧属性面板的文档级编辑器，直接绑定 `useScenarioStore` 当前文档的 `raw` 对象。默认的表单模式（`mode: 'form'`）按 Apollo 场景 schema 递归渲染可编辑表单树；未知字段以逐字段 JSON 文本框编辑；扩展配置与评分配置使用独立区块；底部显示 schema 校验诊断。显式 Raw JSON 模式（`mode: 'raw'`）提供整份文档的代码编辑器，适用于需要直接编辑整份 JSON 的场景。

表单模式是场景语义编辑的主要界面：

- 字段编辑通过 `useScenarioStore.setDocumentValue(path, value)` 写回 `doc.raw`；
- 字段删除通过 `deleteDocumentValue(path)`；
- 时长输入通过 `scenarioDurationPath(raw)` 写入 stopTrigger 条件路径并同步 `meta.simulatorTime`；
- 所有字段值保持原样，不认识的键不会被丢弃或重排（未知字段可删除/编辑，但不能被 schema 默认值覆盖）。

## 组件 API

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

`ScenarioPropertiesEditor` 不接受 props，无当前文档或 `doc.raw` 缺失时返回 `null`。内部状态：

| 状态           | 类型                           | 初值        | 说明                                      |
| -------------- | ------------------------------ | ----------- | ----------------------------------------- |
| `mode`         | `'form' \| 'raw'`              | `'form'`    | 表单树 / Raw JSON 切换                    |
| `searchQuery`  | `string`                       | `''`        | 表单树与独立区块的搜索词                  |
| `expandMode`   | `ScenarioPropertiesExpandMode` | `'default'` | `default` / `expanded` / `collapsed`      |
| `treeRevision` | `number`                       | `0`         | 展开/收起全部时强制重建树以应用新展开深度 |

`ScenarioPropertiesEditorView` 组装 schema 注册表：

```ts
const scenarioNode = scenarioSchemaForFormat(format);
const registry = { ...APOLLO_SCENARIO_REGISTRY, Scenario: scenarioNode };
```

通用树根节点是 `APOLLO_SCENARIO_FILE_SCHEMA`。扩展区块与评分配置从通用树中隐藏（`hiddenPaths`），由独立区块负责：

- 始终隐藏：`scenario.dynamicTrafficFlowConfig`、`scenario.intelligentObstacleConfig`、`scenario.realisticPerceptionConfig`；
- `format === 'openscenario'` 时额外隐藏 `scenario.gradingConfigInfo`。

### 独立区块

`ScenarioExtensionSections` 渲染三个可折叠区块（`ScenarioBlockSection`）：

| 区块                        | 内容                                                                     |
| --------------------------- | ------------------------------------------------------------------------ |
| `intelligentObstacleConfig` | schema 字段列表；缺失时提供「Add intelligentObstacleConfig」默认骨架按钮 |
| `realisticPerceptionConfig` | schema 字段列表；缺失时提供默认骨架按钮                                  |
| `dynamicTrafficFlowConfig`  | schema 字段列表 + `spawnPoints` 专用编辑器（增删 spawn point 行）        |

`ScenarioGradingSection` 仅在 `format === 'openscenario'` 时渲染：

- `baseGradeConfigFile`：带 metric preset 候选列表的文本输入；
- `deselectDefaultMetric`：逐项列表（增删、快速添加 `GRADING_QUICK_DESELECT_METRIC`）；
- `gradingConfigInfo` 的其余 schema 字段继续由 `ScenarioFieldList` 渲染；
- 缺失时提供 `defaultGradingConfigInfo()` 默认骨架。

`ScenarioValidationSection` 调用 `validateApolloScenarioFile(raw)` 渲染诊断列表（`ScenarioDiagnosticsList`）。

### 搜索与展开

- 工具栏搜索框过滤字段 key、格式化路径、叶子值与 schema 字段名；命中子树的字段整体显示（`showAll`）。
- 扩展/评分配置区块也参与搜索：key、路径、值或 schema 字段名命中时区块整块展开。
- `expandMode` 通过 `resolveScenarioExpandDepth` 映射为默认展开深度：`default` = `DEFAULT_SCENARIO_EXPAND_DEPTH`（3），`expanded` = `Number.MAX_SAFE_INTEGER`，`collapsed` = `-1`。
- 点击 Expand All / Collapse All 会更新 `expandMode` 并递增 `treeRevision`，以 `key={treeRevision}` 重建树。

### 字段控件

`ScenarioNodeEditor` 按解析后的 schema 节点种类分发：

| `kind`    | 组件                    | 说明                                                                |
| --------- | ----------------------- | ------------------------------------------------------------------- |
| `object`  | `ScenarioObjectEditor`  | `ScenarioFieldList`；支持折叠、必填字段初始化按钮与可选字段添加下拉 |
| `oneOf`   | `ScenarioOneOfEditor`   | 变体选择器 + 公共字段列表 + 当前变体节点；切换变体保留公共字段      |
| `array`   | `ScenarioArrayEditor`   | 逐项编辑 + 删除 + 添加（使用 `initialValueFor(node.items)`）        |
| `string`  | `ScenarioStringEditor`  | 文本输入                                                            |
| `number`  | `ScenarioNumberEditor`  | 本地草稿输入；合法值立即写回，失焦/Enter 提交或回退                 |
| `boolean` | `ScenarioBooleanEditor` | 复选框                                                              |
| `enum`    | `ScenarioEnumEditor`    | 下拉选择                                                            |
| `any`     | `ScenarioAnyEditor`     | 多行 JSON 文本框；合法 JSON 立即写回，非法时保留草稿并显示错误      |
| `ref`     | —                       | 返回 `null`，由引用解析处理                                         |
| 无法解析  | —                       | 渲染 `scenario-unresolved-<path>` 错误提示                          |

`ScenarioFieldRow` 显示字段标签、必填 `*`、proto 字段名提示与可选删除按钮。必填但缺失的复合字段（object / oneOf / array）渲染初始化按钮 `scenario-init-<path>`；可选缺失字段汇总到 `scenario-add-field-<path>` 下拉。

### 未知字段

`unknownKeysFor(fields, record)` 以自有属性检查（`Object.hasOwn(fields, key)`）收集 schema 未声明的现有键，并在字段列表末尾以「Unrecognized Fields」区块显示（原始对象中与原型成员同名的自有键也会作为未知字段列出）：

- 每个未知字段一行，使用 `ScenarioAnyEditor` 逐项 JSON 编辑（`testid="scenario-any-<path>"`，错误 `testid="scenario-any-error-<path>"`）；删除按钮沿用 `scenario-remove-<path>`。
- 字段列表末尾渲染受控组件 `ScenarioUnknownFieldForm`（`data-testid="scenario-unknown-form-<path>"`）：本地受控输入 `data-testid="scenario-unknown-key-<path>"` + 提交按钮 `data-testid="scenario-unknown-add-<path>"`（`type="submit"`）。
- 提交调用父组件传入的 `onAdd(rawKey): boolean`；父组件经 `normalizeUnknownFieldKey(fields, record, rawKey)` 校验并 trim：
  - 空/纯空白、保留键与任何 `Object.prototype` 属性名（`__proto__`、`constructor`、`prototype`、`toString`、`hasOwnProperty`、`valueOf` 等，见 `isReservedFieldKey`）、已是 schema 字段或已存在于当前对象 → 返回 `null`，`onAdd` 返回 `false`，写入被跳过；
  - 合法 key → `onSetValue([...path, key], null)` 写入 `null` 占位，`onAdd` 返回 `true`，受控表单清空输入，随后在逐项 JSON 框里填值。
- 未知字段只在无搜索词时显示新增表单；搜索词命中未知字段时同样被过滤展示。

## Raw JSON 模式

`ScenarioRawJsonEditor` 持有本地草稿，避免每次按键写回整份文档：

- 草稿通过 `parseRawScenarioDraft` 校验：必须是合法 JSON、顶层是对象、可被 `detectScenarioFormat` 识别为场景格式；
- Apply 调用 `onApply(raw, format)` → `useScenarioStore.replaceDocumentRaw`；
- 提供 Format（仅格式化草稿）、Reset（恢复当前文档）、Expand（全屏编辑 `ScenarioRawJsonFullscreen`）与 Apply；`Ctrl/Cmd+Enter` 在编辑器中触发 Apply；
- 草稿未保存时显示 dirty 标记；错误以 `role="alert"` 渲染。

`ScenarioDocumentEditor` 是同一套 `ScenarioNodeEditor` + `ScenarioValidationSection` 的独立导出包装（`data-testid="scenario-document-editor"`），供不需要扩展区块/模式切换的嵌入场景使用。

## 模型函数

`model.ts` 导出供编辑器与测试复用：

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
export function isReservedFieldKey(key: string): boolean;
export function normalizeUnknownFieldKey(
  fields: Readonly<Record<string, SchemaNode>>,
  record: Record<string, unknown>,
  rawKey: string,
): string | null;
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

`formatPath` 将路径数组格式化为点/方括号形式：`[]` → `$`，`['scenario','autoCarInfo','start','x']` → `scenario.autoCarInfo.start.x`，`['scenario','tags',0]` → `scenario.tags[0]`。所有以路径为后缀的 testid 均使用该格式。

`ScenarioBlockSection` 还导出 `SCENARIO_BLOCK_DEPTH = 2` 与 `ScenarioBlockSection` 组件，供扩展区块/评分配置复用；`ScenarioFieldList` 的 `includeUnknown` 默认为 `true`，`ScenarioOneOfEditor` 对公共字段列表传入 `false` 以避免重复未知字段区。`RESERVED_FIELD_KEYS` 为内部查找表；`isReservedFieldKey(key)` 判定保留键或原型成员名，`normalizeUnknownFieldKey` 返回 trim 后的合法 key 或 `null`。`ScenarioUnknownFieldForm` 的 props 为 `{ pathKey: string; onAdd: (key: string) => boolean }`。

## testid 一览

| testid                                                                                                                                                            | 元素/用途                                 |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `scenario-properties`                                                                                                                                             | 编辑器根 `<section>`                      |
| `scenario-properties-form`                                                                                                                                        | 表单模式容器                              |
| `scenario-properties-tree`                                                                                                                                        | 表单树容器（随 `treeRevision` 重建）      |
| `scenario-properties-toolbar`                                                                                                                                     | 搜索/展开/收起工具栏                      |
| `scenario-properties-search`                                                                                                                                      | 搜索输入框                                |
| `scenario-properties-expand-all`                                                                                                                                  | 展开全部按钮                              |
| `scenario-properties-collapse-all`                                                                                                                                | 收起全部按钮                              |
| `scenario-field-<path>`                                                                                                                                           | 字段行                                    |
| `scenario-remove-<path>`                                                                                                                                          | 字段/区块删除按钮                         |
| `scenario-init-<path>`                                                                                                                                            | 必填复合字段初始化按钮                    |
| `scenario-add-field-<path>`                                                                                                                                       | 可选缺失字段添加下拉                      |
| `scenario-object-<path>` / `scenario-array-<path>`                                                                                                                | 对象/数组容器                             |
| `scenario-array-item-<path>-<index>`                                                                                                                              | 数组项                                    |
| `scenario-array-remove-<path>-<index>`                                                                                                                            | 数组项删除                                |
| `scenario-array-add-<path>`                                                                                                                                       | 数组项添加                                |
| `scenario-oneof-<path>` / `scenario-oneof-select-<path>`                                                                                                          | oneOf 容器与变体选择器                    |
| `scenario-input-<path>`                                                                                                                                           | string / number / 评分配置输入            |
| `scenario-checkbox-<path>`                                                                                                                                        | boolean 复选框                            |
| `scenario-select-<path>`                                                                                                                                          | enum 下拉                                 |
| `scenario-any-<path>` / `scenario-any-error-<path>`                                                                                                               | 未知字段 JSON 输入与错误                  |
| `scenario-unknown-form-<path>`                                                                                                                                    | 新增未知字段表单                          |
| `scenario-unknown-key-<path>`                                                                                                                                     | 新增未知字段 key 输入                     |
| `scenario-unknown-add-<path>`                                                                                                                                     | 新增未知字段提交按钮                      |
| `scenario-section-<path>`                                                                                                                                         | 独立区块容器                              |
| `scenario-block-add-<path>`                                                                                                                                       | 独立区块添加按钮                          |
| `scenario-spawn-points`                                                                                                                                           | dynamicTrafficFlowConfig spawnPoints 容器 |
| `scenario-spawn-point-<index>`                                                                                                                                    | spawn point 行                            |
| `scenario-grading-deselect-list`                                                                                                                                  | deselectDefaultMetric 列表                |
| `scenario-grading-deselect-add`                                                                                                                                   | deselectDefaultMetric 添加按钮            |
| `scenario-grading-add-checkpoint`                                                                                                                                 | 评分配置快速添加 metric 按钮              |
| `scenario-validation` / `scenario-diagnostics` / `scenario-diagnostic-<index>`                                                                                    | 校验区块与诊断项                          |
| `scenario-raw-editor` / `scenario-raw-input` / `scenario-raw-apply` / `scenario-raw-error` / `scenario-raw-expand`                                                | Raw JSON 模式控件                         |
| `scenario-raw-fullscreen` / `scenario-raw-fullscreen-reset` / `scenario-raw-fullscreen-close` / `scenario-raw-fullscreen-apply` / `scenario-raw-fullscreen-error` | 全屏 Raw JSON 控件                        |
| `scenario-unresolved-<path>`                                                                                                                                      | schema 节点无法解析提示                   |

## E2E 只读桥

模块加载时若 `typeof window !== 'undefined' && '__amsE2E' in window`，`ScenarioPropertiesEditor.tsx` 模块通过 `window.__amsE2E.getScenarioRaw` 挂载只读读取函数（返回 `useScenarioStore.getState().current?.doc.raw ?? null`）。该桥在模块加载时只挂载一次且**不随组件卸载而移除**，使 E2E 录制/复刻在左侧面板折叠时仍可读取实时文档；它只读，不提供写入通道。

## E2E 复刻辅助（`tests/e2e/helpers/scenarioReplay.ts`）

场景复刻通过真实表单控件完成剩余字段对齐，而不是粘贴整份 Raw JSON 模板（`ScenarioRawJsonEditor` 模式不参与该流程）：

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

- `patchScenarioViaForm(page, recipe)` 读取当前 raw（经 `getScenarioRaw` 桥），校验 `normalizeUiDocAgainstSource` 后的 modeled 值与源文档一致、格式一致，再调用 `reconcileScenarioViaForm(page, expectedRaw)` 通过表单控件完成剩余字段；返回 `Promise<void>`。该入口取代旧的 `patchScenarioViaRawEditor`。
- `reconcileScenarioViaForm` 反复 `planNextScenarioFormOp` → `applyScenarioFormOp`，直到实时 raw 与 `expectedRaw` 深度相等（或达到 `maxOps` 抛错）；字段定位使用 `scenarioPathKey` 格式（如 `scenario.agent[0].x`）的 testid（`scenario-input-*` / `scenario-checkbox-*` / `scenario-select-*` / `scenario-any-*`，未知 key 通过 `scenario-unknown-key-*` + `scenario-unknown-add-*` 添加）。
- 表单复刻路径不合并 source 模板，也不提供 `mergeDiffs` 或 `ScenarioRawPatchReport` 报告字段。
- `scenarioJsonEqual` 使用与 JSON 深比较一致的容差语义（数值 `abs 1e-6 / rel 1e-12`、key 顺序忽略、数组顺序严格）；`planNextScenarioFormOp` 与 `scenarioPathKey` 有独立单测 `tests/e2e/helpers/__tests__/scenarioReplayFormPlan.test.ts`。

## 调用方与协作

- [`useScenarioStore`](/api/store/) 持有 `current` 文档，提供 `setDocumentValue` / `deleteDocumentValue` / `replaceDocumentRaw`。
- schema 定义与注册表来自 `src/io/scenario/schema`（`APOLLO_SCENARIO_FILE_SCHEMA`、`APOLLO_SCENARIO_REGISTRY`、`scenarioSchemaForFormat`）。
- 场景实体的 Inspector 表单（ego / obstacle / traffic light）见 [InspectorForms](./inspector-forms.md)。
- 场景文件导入导出与 `ScenarioPropertiesEditor` 的 `raw` 来源见 `src/io/scenario/parse.ts`、`src/io/scenario/serialize.ts`。
- 用户指南：[从空白复现场景](../../guide/reproduce-scenarios-from-blank.md)。

## 测试

| 文件                                                                                                      | 覆盖                                                                             |
| --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `src/features/scenario/components/__tests__/scenarioPropertiesEditor.ssr.test.tsx`                        | 包装字段/场景字段渲染、时长写入路径、扩展与评分配置区块、搜索过滤、展开/收起模式 |
| `src/features/scenario/components/__tests__/scenarioDocumentEditor.ssr.test.tsx`                          | 通用 schema 树节点控件、oneOf/数组/对象编辑                                      |
| `src/features/scenario/components/__tests__/scenarioDocumentEditorGrading.ssr.test.tsx`                   | OpenSCENARIO gradingConfigInfo 独立区块                                          |
| `src/features/scenario/components/scenarioDocumentEditor/__tests__/scenarioFieldListUnknown.ssr.test.tsx` | 未知字段 key 校验（保留键/已有键拒绝）、受控新增表单、逐字段 JSON 编辑与删除     |
| `tests/e2e/helpers/__tests__/scenarioReplayFormPlan.test.ts`                                              | `scenarioPathKey`、`scenarioJsonEqual`、`planNextScenarioFormOp` 表单规划逻辑    |
