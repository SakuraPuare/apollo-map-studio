---
title: SettingsPanel
description: '设置弹窗——基于 settingsRegistry 的标签页/分组条目模型（number / boolean / select / action），覆盖语言、撤销历史、视口、底图、绘制与渲染设置，写入直接落 settingsStore。'
---

# SettingsPanel

> 源码：
>
> - `src/features/editor/components/panels/SettingsPanel.tsx`
> - `src/features/editor/components/panels/settingsRegistry.ts`
> - `src/features/editor/components/panels/builtinSettingsTabs.ts`
> - `src/features/editor/components/panels/MapMetadataForm.tsx`（在 [MapOutline](./map-outline.md) 中嵌入，本页不涉及）

## 用途

`SettingsPanel` 是设置 modal，承载所有用户偏好设置。面板通过 `settingsRegistry` 的声明式条目渲染，不硬编码字段；内置标签页（`registerBuiltinSettingsTabs()`）包括：

| 标签页    | 分组与条目                                                                                                                                                                                       |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| General   | Interface：语言选择（`SUPPORTED_LOCALES`）；Undo：`historyLimit`；Layout：`resetWorkspaceLayout` action                                                                                          |
| Map       | Viewport：`mapCenterLng` / `mapCenterLat` / `mapZoom`；Map Tools：`basemap` 选择、`basemapOpacity`、`gridEnabled`、`snapEnabled`                                                                 |
| Editing   | Interaction：`snapRadius` / `clickThreshold` / `hitBboxPadding` / `hitTestRadius`；Drawing：`drawKeepTool`；Lane：`laneHalfWidth`、`laneSpeedLimit`（以 km/h 展示/提交 mps）、`laneBoundaryType` |
| Rendering | Lane Symbols：`laneArrowSize` / `laneArrowSpacing` / `laneArrowOpacity`；Lane Geometry：线宽、透明度等渲染项                                                                                     |

`resetWorkspaceLayout` 调用 `clearAllSavedLayouts()` 后 reload 页面。Map Viewport 的写入在应用重启后生效（MapLibre 实例已挂载）；其余字段实时写 store。

## 组件接口

```ts
interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsPanel(props: SettingsPanelProps): JSX.Element | null;
```

未打开时返回 `null`，整棵 modal 不渲染。打开时按 Esc 或点击遮罩调用 `onClose()`。

## 设置注册表（`settingsRegistry.ts`）

```ts
export interface SettingsTabDef {
  id: string;
  labelKey: TranslationKey;
  icon: LucideIcon;
  sections: readonly SettingsSectionDef[];
}
export interface SettingsSectionDef {
  id: string;
  titleKey: TranslationKey;
  noteKey?: TranslationKey;
  entries: readonly SettingsEntryDef[];
}

export type SettingsEntryDef =
  NumberSettingEntryDef | BooleanSettingEntryDef | SelectSettingEntryDef | ActionSettingEntryDef;

export function registerSettingsTab(def: SettingsTabDef): void;
export function getSettingsTabs(): readonly SettingsTabDef[];
```

- `NumberSettingEntryDef`：`min` / `max` / `step` / `value(settings)` / `commit(settings, value)` / 可选 `format` / `rangeLabelKey` / `slider`；输入用本地 draft，blur/Enter 时 clamp 并 commit；`slider: true` 时拖动即时 commit。
- `BooleanSettingEntryDef`：`value(settings)` / `commit(settings, value)`。
- `SelectSettingEntryDef`：`options`（`SelectOptionDef[]`）/ 可选 `enumCategory` / `hint(settings)`。
- `ActionSettingEntryDef`：`run()` 按钮，可选 `tone: 'danger'`。

`registerSettingsTab` 按 `id` 去重（同 id 替换），`getSettingsTabs()` 返回注册表数组。`builtinSettingsTabs.ts` 在面板初始化时调用 `registerBuiltinSettingsTabs()`（带 `registered` 守卫，只注册一次）。

## 渲染与 testid

每个 number / select 条目的值控件带 `data-testid="setting-<entry.id>-value"`；带 `hint` 的选择项渲染 `data-testid="setting-<entry.id>-hint"`。`NumInput` 子组件的 props：

```ts
interface NumInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  min: number;
  max: number;
  step?: number;
  onCommit: (value: number) => void;
  onReset: () => void;
  ariaLabel?: string;
}
```

行为：输入只更新 draft（字符串），不写 store；`onBlur` 对有限数 clamp 到 `[min,max]` 后 `onCommit`，否则 `onReset`；Enter 触发 blur。

## 内部状态

- `activeTabId`：当前标签页；
- `drafts: Record<string, string>`：所有 number 条目的本地草稿，打开时由 `buildInitialDrafts` 生成，按条目 id 寻址；
- 订阅 `useSettingsStore` 快照作为条目 `value` / `commit` 的来源。

## 副作用

| 时机                          | 行为                                               |
| ----------------------------- | -------------------------------------------------- |
| `Esc` keydown                 | `onClose()`                                        |
| Backdrop click                | `onClose()`                                        |
| 字段 blur / Enter             | clamp + 写 settingsStore（或 `onReset` 恢复）      |
| `resetWorkspaceLayout` action | `clearAllSavedLayouts(); window.location.reload()` |

## 性能注释

- **Draft + commit 模式**：避免每次 keystroke 都触发 `settingsStore` 持久化；blur 才落库。
- **懒加载**：通过 `WorkspaceLayout/lazyPanels.tsx` 的 `LazySettingsPanel` 加载，不进入初始 bundle。
- **可滚动内容区**：面板内容区独立滚动，小屏可访问全部设置项。

## 源码索引

| 关注点               | 文件位置                                                                                                 |
| -------------------- | -------------------------------------------------------------------------------------------------------- |
| 面板主体             | `SettingsPanel.tsx`                                                                                      |
| `NumInput`           | `SettingsPanel.tsx`                                                                                      |
| 设置条目类型与注册表 | `settingsRegistry.ts`                                                                                    |
| 内置标签页定义       | `builtinSettingsTabs.ts`                                                                                 |
| 测试                 | `src/features/editor/components/panels/__tests__/settingsPanel.ssr.test.tsx`、`settingsRegistry.test.ts` |

## 相关页面

- [MapOutline](./map-outline.md) — 内嵌 `MapMetadataForm`
- [`settingsStore`](../store/settings-store.md) — 设置字段与持久化
- [`uiStore`](../store/ui-store.md) — grid / snap 等运行时开关
- [WorkspaceLayout](./workspace-layout.md) — modal 的挂载方
