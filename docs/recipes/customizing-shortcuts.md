---
title: 自定义快捷键
description: 修改 ActionDef.keybinding 字段、处理跨平台 ⌘ vs Ctrl、检测冲突。
---

# 自定义快捷键

快捷键 = `ActionDef.keybinding` 字段。修改一个 Action 的快捷键不需要碰
键盘事件代码，只改 registry。本章覆盖：基础 keybinding、跨平台映射、冲突
检测、用户级覆盖。

::: tip 前置阅读
如尚未了解 ActionDef 结构，请先阅读 [新增 Action](./adding-a-new-action)。
:::

## 目标 (Goal)

- 把 "撤销" 从 `Ctrl+Z` 改成 `Ctrl+Shift+Z`（用于演示）。
- 在 macOS 自动变成 `⌘⇧Z`。
- 检测 `Ctrl+S` 与浏览器原生快捷键的冲突。

## KeyBinding 数据结构

```ts
// src/core/actions/registry/types.ts
export interface KeyBinding {
  key: string; // 单字符或 Key code（如 'Escape'、'F1'）
  ctrlOrMeta?: boolean; // ⌘ on macOS, Ctrl elsewhere
  ctrlKey?: boolean; // 强制 Ctrl（罕用）
  metaKey?: boolean; // 强制 Cmd（罕用）
  shiftKey?: boolean;
  altKey?: boolean;
  allowInInput?: boolean; // 默认 false
}
```

::: warning 使用 `ctrlOrMeta`，避免 `ctrlKey` / `metaKey`
绝大多数快捷键表达的是 "主修饰键"。`ctrlOrMeta: true` 在 macOS 对应 ⌘，在
Linux/Windows 对应 Ctrl。直接使用 `ctrlKey` / `metaKey` 会导致平台行为异常：
macOS 用户按 Ctrl 时应用没有响应。
:::

## 步骤 (Step-by-step)

### 1. 改 ActionDef

```ts
// src/core/actions/registry/definitions.ts
{
  id: 'edit.undo',
  label: '撤销',
  keybinding: { key: 'z', ctrlOrMeta: true, shiftKey: true },
  // ...
}
```

### 2. `pnpm test` 验证 registry 不报冲突

```ts
// src/core/actions/__tests__/registry.test.ts
it('keybindings are unique', () => {
  const seen = new Set<string>();
  for (const a of ACTION_DEFS) {
    if (!a.keybinding) continue;
    const key = JSON.stringify(a.keybinding);
    expect(seen.has(key)).toBe(false);
    seen.add(key);
  }
});
```

跑这条测试如果挂了 = 冲突。换组合键。

### 3. 平台感知文案

```ts
import { formatShortcut } from '@/core/actions/registry';

// 在菜单项展示：
formatShortcut({ key: 'z', ctrlOrMeta: true, shiftKey: true });
// macOS:  '⌘⇧Z'
// Linux:  'Ctrl+Shift+Z'
```

`formatShortcut` 会自动通过 `isMacPlatform()` 判断平台。不要手动拼接快捷键字符串。

### 4. 处理浏览器原生冲突

下表中的快捷键不应占用：浏览器会在 React 之前拦截事件，handler 无法收到。

| 快捷键   | 浏览器行为   | 替代           |
| -------- | ------------ | -------------- |
| `Ctrl+W` | 关 tab       | `Ctrl+Shift+W` |
| `Ctrl+T` | 新 tab       | `Ctrl+Shift+T` |
| `Ctrl+N` | 新窗口       | `Alt+N`        |
| `Ctrl+P` | 打印         | `Ctrl+Shift+P` |
| `Ctrl+/` | （部分系统） | `Ctrl+Shift+/` |
| `F11`    | 全屏         | 用菜单项       |

::: warning Electron ≠ 浏览器
`pnpm electron:dev` 下 `Ctrl+W` / `Ctrl+T` 等可以被自定义。但为了保持 Web
版本和 Electron 版本体验一致，仍建议避开这些组合。
:::

### 5. 输入框中允许触发

默认全局快捷键在 `<input>`、`<textarea>`、`contenteditable` 元素聚焦时
被忽略。对于 "保存所有" 这类全局动作，添加 `allowInInput: true`：

```ts
{
  id: 'file.save',
  keybinding: { key: 's', ctrlOrMeta: true, allowInInput: true },
}
```

::: danger 不要给删除类动作开启 `allowInInput`
用户在搜索框按 `Backspace` 是删除字符，而不是删除实体。误开会造成意外数据丢失。
:::

## 跨平台映射对照表

| keybinding                                       | macOS 显示 | Linux/Win 显示 |
| ------------------------------------------------ | ---------- | -------------- |
| `{ key: 'z', ctrlOrMeta: true }`                 | `⌘Z`       | `Ctrl+Z`       |
| `{ key: 's', ctrlOrMeta: true }`                 | `⌘S`       | `Ctrl+S`       |
| `{ key: 'F1' }`                                  | `F1`       | `F1`           |
| `{ key: 'd', altKey: true }`                     | `⌥D`       | `Alt+D`        |
| `{ key: '/', shiftKey: true, ctrlOrMeta: true }` | `⌘?`       | `Ctrl+?`       |

## 冲突检测流程

```mermaid
flowchart TD
    A[开发: 改 keybinding] --> B[pnpm test:registry]
    B -->|冲突| C[CI 红]
    B -->|通过| D[手动测试三个平台]
    D --> E{原生快捷键?}
    E -->|是| F[换组合]
    E -->|否| G[Merge]
    F --> A
```

## 用户级覆盖（未来计划）

::: tip Roadmap
当前不支持用户自定义 keybinding。**计划**通过 `settingsStore.userKeyMap`
覆盖默认值，优先级为 `userKeyMap > ActionDef.keybinding`。该功能落地后将
同步更新本文档。
:::

## 修改的文件 (Files modified)

| 文件                                          | 改动                  |
| --------------------------------------------- | --------------------- |
| `src/core/actions/registry/definitions.ts`    | 改 `keybinding` 字段  |
| `src/core/actions/__tests__/registry.test.ts` | 唯一性 / 显示格式断言 |

## 测试清单 (Testing checklist)

- [ ] `pnpm test src/core/actions` 通过。
- [ ] macOS / Linux / Windows 各按一次新组合，命令触发。
- [ ] 菜单项与 tooltip 文案随平台变化（看 `formatShortcut` 输出）。
- [ ] 输入框聚焦时该快捷键 **不应** 触发（除非 `allowInInput`）。
- [ ] 可通过断点或临时日志确认 `useActionDispatcher` 收到该快捷键事件。

## 常见坑 (Common pitfalls)

### `key` 大小写

Web 标准 `KeyboardEvent.key` 在按住 Shift 时返回大写字母（`'Z'`），不按
时返回小写（`'z'`）。**KeyBinding 使用小写** —— `matchesKeybinding` 会做
大小写不敏感比较。

### 物理键 vs 字符

法语键盘的 `M` 位于 QWERTY 的 `;` 位置。如需绑定物理键位，使用
`KeyboardEvent.code`（如 `'KeyM'`）而不是 `key`。本项目当前默认使用 `key`，
如确有需要可在 ActionDef 中添加 `useCode: true` 字段（待实现）。

### 与 maplibre 默认手势冲突

maplibre 的 `Shift+鼠标拖拽` 是矩形缩放，`Ctrl+鼠标拖拽` 是 pitch。
不要在 ActionDef 中复用这些组合做 click action。

### F-键被 OS 占用

`F11` 全屏（Win/Linux），`F12` DevTools（Chrome），`F4` Alt+F4 关闭。
建议 F-key 仅用于 F1（帮助）/ F2（重命名）。

## 相关源码 (Source links)

- [`src/core/actions/registry/types.ts`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/src/core/actions/registry/types.ts) — `KeyBinding` 接口
- [`src/core/actions/registry/helpers.ts`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/src/core/actions/registry/helpers.ts) — `matchesKeybinding`、`formatShortcut`、`isMacPlatform`
- [`src/hooks/useActionDispatcher.ts`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/src/hooks/useActionDispatcher.ts) — action 执行 + keybinding listener

## 进阶 (Advanced)

### 多键序列（chord）

VS Code 风格 `Ctrl+K Ctrl+S`。当前项目 **不支持**；如需支持，参考
`useActionDispatcher` 增加 chord buffer + timeout（300ms）。注意 chord
模式下 ESC 必须能取消整个 chord。

### 仅在特定 FSM 状态生效

```ts
{
  id: 'tool.confirmDraw',
  keybinding: { key: 'Enter' },
  enabledStates: ['drawPolyline', 'drawPolygon'], // FSM gate
}
```

`useActionDispatcher` 在 dispatch 前检查当前 FSM state value。

## 可用性测试建议

正式发版前，建议将核心快捷键整理成 cheatsheet，邀请 5-10 名用户完成
30 分钟任务测试，记录：

| 项目                               | 通过率目标 |
| ---------------------------------- | ---------- |
| 用户能否记住 5 个核心快捷键        | ≥ 80%      |
| 与本地编辑器（VS Code / QGIS）冲突 | ≤ 1 个     |
| 触发频率最高的功能是否有快捷键     | 100%       |

根据测试结果调整 `keybinding`。常见观察：

- 删除、复制、撤销是最高频操作，应优先绑定快捷键。
- 工具切换（V/L/P 等单字符）能明显提升绘制效率。
- 视图操作（fit-to-content、reset zoom）容易被遗忘，可在状态栏显示提示。

::: tip 要点
统一使用 `ctrlOrMeta`、通过 `formatShortcut` 生成显示文案、保持唯一性测试
通过，即可保证跨平台快捷键行为一致。
:::

## 默认快捷键参考

| 操作            | 快捷键              |
| --------------- | ------------------- |
| 命令面板        | `Ctrl+K`            |
| 撤销 / 重做     | `Ctrl+Z` / `Ctrl+Y` |
| 保存            | `Ctrl+S`            |
| 选择 / 移动工具 | `V`                 |
| 绘制 polyline   | `L`                 |
| 绘制多边形      | `P`                 |
| 删除选中        | `Delete`            |
| 取消当前操作    | `Escape`            |
| 适应内容        | `Ctrl+0`            |
| 切换网格        | `Ctrl+'`            |

完整列表见 `src/core/actions/registry/definitions.ts`。修改任何一项都
应按本章流程执行。

## 总结

新增或修改快捷键的最小步骤：

1. 在 `definitions.ts` 中修改或添加 `keybinding`。
2. 运行唯一性单元测试。
3. 在三个平台手动测试（包括输入框聚焦场景）。
4. 在 PR 中附截图或录屏。

不要绕过 ActionDef 直接写 `addEventListener('keydown', ...)`。
任何全局键盘 listener 必须经过 `useActionDispatcher`。
