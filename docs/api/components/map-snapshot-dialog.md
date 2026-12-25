---
title: MapSnapshotDialog
description: 'Toolbox「Apply exact map snapshot…」模态对话框——选择 .txt / .pb.txt / .bin Apollo Map 快照，经共享 importFile 管线精确替换当前地图；含内部 store、testid、忙碌/错误/取消、无障碍与无 header 投影对话框交互。'
---

# MapSnapshotDialog

> 源码：`src/components/layout/panels/MapSnapshotDialog.tsx`
> Toolbox 接线：`src/components/layout/panels/ToolboxPanel.tsx`
> 测试：`src/components/layout/panels/__tests__/mapSnapshotDialog.ssr.test.tsx`、
> `src/components/layout/panels/__tests__/toolboxSearch.ssr.test.tsx`、
> `src/components/layout/panels/__tests__/toolbox.e2e.spec.tsx`
> E2E helper：`tests/e2e/helpers/exactMapRetrace.ts`（`openToolboxSnapshotDialog` / `applyMapSnapshot` / `handleSnapshotProjectionDialog`）

## 用途与 UX 角色

`MapSnapshotDialog` 不是普通导入入口。它服务于 **0.25 m 精确复刻**流程：在空白工作区里先用真实鼠标粗画地图，再用一份与目标完全一致的 Apollo Map 快照覆盖当前地图，恢复被屏幕像素量化掉的坐标、ID、道路分组、拓扑、Overlap 与全部属性。

对话框只做三件事：

1. 让用户选择一份 Apollo Map 快照文件（`.txt` / `.pb.txt` / `.bin`）；
2. 确认后调用共享的 `importFile(file)`（与菜单导入、拖放导入同一条流水线）；
3. 展示忙碌 / 错误状态，成功时关闭并让新地图替换当前文档。

它通过 `Toolbox → Map snapshot → Apply exact map snapshot…` 打开，默认不挂载任何可见 DOM：`MapSnapshotDialog` 在 `open === false` 时直接返回 `null`，只有点击 Toolbox 的按钮后才挂载原生 `<dialog>` 并调用 `showModal()`。

## 组件接口

组件不接受任何 props，所有状态由同文件导出的 Zustand store 驱动：

```ts
export function MapSnapshotDialog(): JSX.Element | null;
```

| 导出                                                 | 类型                        | 说明                                                             |
| ---------------------------------------------------- | --------------------------- | ---------------------------------------------------------------- |
| `MapSnapshotDialog`                                  | `() => JSX.Element \| null` | 无 props；读取 `useMapSnapshotDialogStore.open`                  |
| `useMapSnapshotDialogStore`                          | Zustand store               | 打开/关闭、已选文件、错误消息、忙碌标志                          |
| `useMapSnapshotDialogStore.getState().openDialog()`  | `() => void`                | 重置状态并打开对话框（`open:true`, file/error 清空, busy:false） |
| `useMapSnapshotDialogStore.getState().closeDialog()` | `() => void`                | 关闭并清空全部状态                                               |

Store 字段与方法：

| 字段 / 方法             | 类型                                | 说明                                                 |
| ----------------------- | ----------------------------------- | ---------------------------------------------------- |
| `open`                  | `boolean`                           | 对话框是否可见；`false` 时组件返回 `null`            |
| `selectedFile`          | `File \| null`                      | 文件输入选中的快照文件                               |
| `error`                 | `string \| null`                    | 最近一次校验或导入错误；选新文件时自动清空           |
| `busy`                  | `boolean`                           | 导入进行中；为 `true` 时输入与按钮全部禁用、取消无效 |
| `openDialog()`          | `() => void`                        | 打开时重置 `selectedFile` / `error` / `busy`         |
| `closeDialog()`         | `() => void`                        | 关闭时重置全部字段                                   |
| `setSelectedFile(file)` | `(file: File \| null) => void`      | 更新选中文件，同时清空 `error`                       |
| `setError(message)`     | `(message: string \| null) => void` | 设置或清除错误消息                                   |
| `setBusy(busy)`         | `(busy: boolean) => void`           | 切换忙碌标志                                         |

## 内部状态与副作用

`MapSnapshotDialogBody` 通过 `useMapSnapshotDialogStore` 选择器读取 `selectedFile`、`error`、`busy`，并持有 `dialogRef`：

| 时机                              | 行为                                                                                                               |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| 组件挂载（`open` 变为 `true`）    | `useEffect` 调用 `dialog.showModal()`，把原生 `<dialog>` 以模态方式压入 top layer，获得原生焦点圈定与 ESC 语义     |
| 组件卸载（`open` 变为 `false`）   | cleanup 中若 `dialog.open` 为真则调用 `dialog.close()`                                                             |
| 原生 `cancel` 事件（ESC）         | `event.preventDefault()` 后调用 `cancel()`；仅当 `!busy` 时执行 `closeDialog()`，因此忙碌期间 ESC 不能关闭对话框   |
| 点击遮罩按钮（backdrop）          | 同样走 `cancel()`；遮罩是 `tabIndex={-1}` 的全屏 `<button>`，`aria-label` 为 `panels.toolbox.snapshot.closeDialog` |
| 点击 Cancel 按钮                  | 走 `cancel()`；`disabled={busy}`                                                                                   |
| 选择文件（`input` change）        | `setSelectedFile(event.target.files?.[0] ?? null)`；选新文件会清掉旧错误，界面显示文件名（`title` 保留完整名称）   |
| 点击 Apply（`applySnapshotFile`） | 见下节「文件导入与状态机」                                                                                         |

## 文件导入与状态机

`applySnapshotFile()`（`MapSnapshotDialog.tsx:54-85`）是唯一提交入口：

```mermaid
flowchart TD
  A[点击 Apply] --> B{busy?}
  B -- 是 --> Z[直接忽略]
  B -- 否 --> C{有 selectedFile?}
  C -- 否 --> D[setError(errorNoFile)<br/>不调用 importFile]
  C -- 是 --> E[setBusy(true) + setError(null)]
  E --> F[await importFile(file)]
  F --> G{返回 info?}
  G -- 是 --> H[closeDialog(): open=false<br/>file/error 清空, busy=false]
  G -- 否 --> I[读取 apolloMapStore.lastError<br/>setError(lastError ?? errorImport)<br/>setBusy(false), 保持打开]
  F -- 抛错 --> J[setError(err.message 或 errorImport)<br/>setBusy(false), 保持打开]
```

要点：

- **文件筛选**：`accept=".txt,.pb.txt,.bin"`；输入 `disabled={busy}`。文件名只用于展示，实际路由由 `importFile` 根据后缀决定（`.txt` / `.pb.txt` 走 Apollo 文本解码，`.bin` 走二进制解码）。
- **复用共享导入管线**：成功路径与菜单导入一致——`importFile` 内部经 worker 解码、调用 `replaceImportedEntities` 写入 `mapStore`（暂停 zundo 并清空历史、重置共享空间索引）、更新 `apolloMapStore` 的 `info` / `bounds` / `header`。因此快照替换是「导入」而非可撤销的单步编辑。
- **成功关闭**：`importFile` 返回真值 info 后调用 `closeDialog()`，一次重置 `open/selectedFile/error/busy`；随后组件卸载并关闭原生 dialog。
- **无文件校验**：未选文件时只设置 `error = panels.toolbox.snapshot.errorNoFile`，不调用 `importFile`。
- **失败保留**：`importFile` 返回 `null`（解码/校验失败）时读取 `useApolloMapStore.getState().lastError`，有则展示该错误，否则回退到 `panels.toolbox.snapshot.errorImport`；异常路径（`throw`）优先展示 `Error.message`，否则回退通用错误。两种失败都会 `setBusy(false)` 且保持对话框打开，用户可重新选择文件后重试。
- **并发保护**：`busy` 为真时再次触发 Apply 会在函数开头直接返回；按钮与输入也处于 disabled 状态。

## 渲染骨架与 DOM / testid 契约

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

| 选择器 / testid                       | 角色与说明                                                                                                  |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `[data-testid="map-snapshot-dialog"]` | 原生 `<dialog>`；同时带 `role="dialog"`、`aria-modal="true"`、`aria-labelledby="map-snapshot-dialog-title"` |
| `#map-snapshot-dialog-title`          | `<h2>` 标题，作为对话框可访问名称来源                                                                       |
| `[data-testid="map-snapshot-file"]`   | `input[type=file]`，`accept=".txt,.pb.txt,.bin"`；忙碌时 disabled                                           |
| `[data-testid="map-snapshot-error"]`  | 错误提示，带 `role="alert"`；仅 `error` 非空时渲染                                                          |
| `[data-testid="map-snapshot-cancel"]` | Cancel 按钮；忙碌时 disabled                                                                                |
| `[data-testid="map-snapshot-apply"]`  | Apply 按钮；忙碌时 disabled；E2E 也以它是否 disabled 判断 busy                                              |
| 遮罩按钮                              | 全屏 `<button>`，`tabIndex={-1}`，`aria-label` 走 `panels.toolbox.snapshot.closeDialog`                     |

`dialog` 的 class 包含 `hidden open:flex …`，因此**只有 `dialog.open` 为真时才可见**；E2E 读取状态时同时检查 `[data-testid="map-snapshot-dialog"]` 是否存在、`dialog.open` 是否为真，以及 `map-snapshot-apply.disabled` 是否代表 busy。

## 无障碍与原生 dialog 行为

- **原生模态**：通过 `dialog.showModal()` 打开，浏览器负责 top layer、背景 inert、焦点圈定；使用 `onCancel` 拦截 ESC，所以离开对话框必须经过同一个 `cancel()` 守卫。
- **语义属性**：显式 `role="dialog"` + `aria-modal="true"` + `aria-labelledby` 指向标题；SSR 测试断言 markup 含 `role="dialog"`。
- **错误播报**：错误块有 `role="alert"`，内容变化时屏幕阅读器可直接播报。
- **遮罩**：不是可聚焦控件（`tabIndex={-1}`），但保留 `aria-label` 供辅助技术识别关闭动作；忙碌时 `disabled` 使点击不能穿透关闭。
- **文件输入关联**：`<label htmlFor="map-snapshot-file-input">` 与输入 `id` 对应，可点击标签打开文件选择器。
- **焦点**：对话框打开后原生 dialog 自动把焦点移入内部；关闭按钮/文件输入/Apply/Cancel 是唯一可交互控件。

## Toolbox 按钮接线

`ToolboxPanel` 在渲染 `ToolboxPanelView` 的同一棵树里常驻挂载 `<MapSnapshotDialog />`，并在快照 section 放一个按钮：

| 关注点                | 位置 / 行为                                                                                                                                                       |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 打开入口              | `ToolboxPanel` 的 `onOpenSnapshot={() => useMapSnapshotDialogStore.getState().openDialog()}`（`ToolboxPanel.tsx:76`）                                             |
| 按钮 testid           | `toolbox-map-snapshot`                                                                                                                                            |
| 按钮文案              | `panels.toolbox.action.applySnapshot`（英文 `Apply exact map snapshot…` / 中文 `应用精确地图快照…`）                                                              |
| 所在 section          | `panels.toolbox.section.snapshot`（`Map snapshot` / `地图快照`）；位于几何维护 section 之后                                                                       |
| 禁用条件              | `disabled = busyTool !== null \|\| editLock !== null`（`ToolboxPanel.tsx:98`）；`editLock` 来自正在阻塞编辑的任务（`rendering`）或只读 license 状态（`readOnly`） |
| 面板打开方式          | `toolbox` 面板默认为关闭状态，从 View 菜单或命令面板触发 `view:toolbox` 动作打开；E2E `openToolboxSnapshotDialog` 在按钮不可见时先走 View 菜单                    |
| 快照对话框挂载        | 只有 `ToolboxPanel` 被懒加载并渲染后才存在 `<MapSnapshotDialog />`；对话框自身在 `open=false` 时不输出 DOM                                                        |
| 对话框与 Toolbox 关系 | 快照对话框不参与 `busyTool`/`result`/`editLock` 的 Toolbox 结果条；它只读自己的 Zustand store；Toolbox 的按钮禁用到点即停                                         |

`MapSnapshotDialog` 打开后，Toolbox 面板的 `busyTool` 状态不会变化；快照导入自己的忙碌态由对话框内部的 `busy` 字段独立表示。若 license 只读，Toolbox 的快照按钮被 `editLock='readOnly'` 禁用，但已经通过外部 store 调用打开的对话框仍由 `importFile` 的导入路径处理。

相关 i18n key（`src/i18n/messages/panels.ts`）：

| Key                                        | 英文文案                                                                                                                                            |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `panels.toolbox.section.snapshot`          | `Map snapshot`                                                                                                                                      |
| `panels.toolbox.action.applySnapshot`      | `Apply exact map snapshot…`                                                                                                                         |
| `panels.toolbox.snapshot.title`            | `Apply exact map snapshot`                                                                                                                          |
| `panels.toolbox.snapshot.hint`             | `Import an Apollo Map snapshot (.txt / .pb.txt / .bin) to replace the current map with exact data, IDs, roads, topology, overlaps, and properties.` |
| `panels.toolbox.snapshot.fileLabel`        | `Snapshot file`                                                                                                                                     |
| `panels.toolbox.snapshot.apply` / `cancel` | `Apply snapshot` / `Cancel`                                                                                                                         |
| `panels.toolbox.snapshot.closeDialog`      | `Close dialog`（遮罩按钮 aria-label）                                                                                                               |
| `panels.toolbox.snapshot.errorNoFile`      | `Choose a map snapshot file first.`                                                                                                                 |
| `panels.toolbox.snapshot.errorImport`      | `Failed to import the map snapshot.`                                                                                                                |

中文对应文案见 `panels.ts` 同一组 key 的 `zh` 分支（Toolbox 标题「工具箱」、快照标题「应用精确地图快照」等）。

## 无 header 投影对话框交互

快照文件若缺少 `header.projection.proj`（headerless map），导入不会直接失败，而是进入共享的投影选择流程：

1. `MapSnapshotDialog` 的 `applySnapshotFile()` 调用 `importFile(file)` 后，`busy` 保持 `true`；Apply / Cancel / 文件输入全部 disabled。
2. Apollo IO worker 解码时发现缺投影，发 `NEEDS_PROJECTION`；`ApolloIOBridge` 通过 `setDefaultProjectionPrompt` 绑定的回调调用 `useProjDialogStore.getState().request({ purpose: 'import', initialValue: suggestion?.projString ?? null, suggestionReason: suggestion?.reason ?? null })`（接线在 `src/application/mapIO.ts:47-53`）。
3. `WorkspaceLayout` 中常驻的 [`ProjPickerDialog`](./proj-picker-dialog.md) 因 `useProjDialogStore.pending` 变真而挂载，渲染自己的原生 `<dialog>`（标题 `Choose Coordinate System`，提交按钮 `Use this projection`）。它是第二个模态层，叠在仍打开的 `MapSnapshotDialog` 之上；快照对话框仍然 `busy`，因此无法重复提交或取消。
4. 用户选择/确认投影后 `useProjDialogStore.resolve(projString)` 结算 Promise，bridge 向 worker 发 `RESOLVE_PROJECTION`，导入继续完成；成功时 `importFile` 返回 info → `MapSnapshotDialog` 关闭。
5. 如果用户取消投影选择器（`resolve(null)`），bridge 会回退到 worker 建议的投影字符串，若没有建议则用 `FALLBACK_PROJ` 继续导入；只有真正导入失败或抛错时对话框才会显示错误并解除 `busy`。

E2E helper 的轮询逻辑正对应这层交互：`readSnapshotState` 排除快照 dialog 自身后，检查 `dialog[open]` / `[role="dialog"]` 中是否出现 `/Choose Coordinate System/`，再调用 `handleSnapshotProjectionDialog` 选择投影或点击 `Use this projection`，之后等待快照对话框关闭并校验状态栏 `status-apollo-filename`。注意投影选择器是原生 `<dialog>`（仅隐式 dialog role，没有显式 `role` 属性），测试用可访问名称定位，而不是 `[data-testid]`。

## 使用示例

```tsx
// 在 Toolbox 面板宿主中常驻挂载对话框
import { MapSnapshotDialog } from '@/components/layout/panels/MapSnapshotDialog';

export function ToolboxPanel() {
  return (
    <>
      {/* ToolboxPanelView 里的按钮通过 store 打开对话框 */}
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
// 外部代码直接驱动 store（测试 / 命令扩展）
import { useMapSnapshotDialogStore } from '@/components/layout/panels/MapSnapshotDialog';

useMapSnapshotDialogStore.getState().openDialog();
useMapSnapshotDialogStore.getState().setSelectedFile(file);
// 组件内点击 Apply 后由 applySnapshotFile() 调用 importFile(file)
// 成功：closeDialog()；失败：error + busy=false，保持打开
```

```tsx
// SSR / 单元测试断言（参考 mapSnapshotDialog.ssr.test.tsx）
render(<ToolboxPanel />);
expect(html).toContain('data-testid="toolbox-map-snapshot"');
expect(html).not.toContain('data-testid="map-snapshot-dialog"');

useMapSnapshotDialogStore.getState().openDialog();
const openHtml = render(<ToolboxPanel />);
expect(openHtml).toContain('role="dialog"');
expect(openHtml).toContain('accept=".txt,.pb.txt,.bin"');
```

## 测试覆盖

| 测试文件                                                                | 覆盖点                                                                                                                                                                                                                                                                                                              |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/layout/panels/__tests__/mapSnapshotDialog.ssr.test.tsx` | Toolbox 按钮渲染与点击后 store 打开；打开后 dialog/file/apply/cancel 标记；Cancel 关闭；无文件 Apply 报错且不调用 `importFile`；选中文件 `importFile(file)` 成功关闭；`importFile` 返回 `null` 时读取 `apolloMapStore.lastError`；`importFile` 抛错时展示错误消息；`busy=true` 时 apply/cancel/file 全部 disabled。 |
| `src/components/layout/panels/__tests__/toolboxSearch.ssr.test.tsx`     | Toolbox 在只读 license 与渲染锁定（`blocksEditing`）下禁用快照按钮；`toolboxView` 的 `onOpenSnapshot` 回调接线；空地图与实体统计下快照按钮均可见。                                                                                                                                                                  |
| `src/components/layout/panels/__tests__/toolbox.e2e.spec.tsx`           | Toolbox 整体交互；断言快照按钮与 `toolbox-map-snapshot` testid 存在，并验证只读时 store mutation 被阻止。                                                                                                                                                                                                           |
| `tests/e2e/helpers/exactMapRetrace.ts`                                  | `openToolboxSnapshotDialog` 通过 View 菜单兜底打开 Toolbox；`applyMapSnapshot` 上传 `.txt`、等待文件名回显、点击 Apply、处理投影对话框、等待关闭与状态栏文件名；`handleSnapshotProjectionDialog` 选择投影。                                                                                                         |

## 相关链接

- [Toolbox geometry tools](../core/toolbox-geometry-tools.md) — 快照前的下采样/派生重算算法与 `preserveDerived` 语义
- [`mapStore`](../store/map-store.md) — `applyEntitiesAsync`、导入时的 `replaceImportedEntities` 与缓存重置
- [ProjPickerDialog](./proj-picker-dialog.md) — headerless 快照的投影选择模态
- [`projDialogStore`](../store/proj-dialog-store.md) — `request()` / `resolve()` 的 Promise 对话框 store
- [io/map-io](../io/map-io.md) 与 [Import / Parse Base Map](../import-parse-base-map.md) — `importFile` 的共享导入管线
- [Map I/O worker bridge](../io/apollo-io-bridge.md) — `NEEDS_PROJECTION` / `RESOLVE_PROJECTION`
- [地图快照与下采样](../../guide/map-snapshot-and-downsampling.md) — 面向用户的操作指南
- [精确复刻与验收](../../guide/exact-retrace-and-verification.md) — 真实 UI 重绘 + 快照 + 导出验证流程
- [精确复刻管线](../../architecture/exact-retrace-pipeline.md) — 架构视角的数据流
- [英文镜像](/en/api/components/map-snapshot-dialog)
