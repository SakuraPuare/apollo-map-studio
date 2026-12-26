---
title: 用 ams-* token 做主题
description: 新增 ams-* token、语义命名、迁移策略、Tailwind 4 @theme 集成。
---

# 用 `ams-*` token 做主题

设计系统以 `ams-*` 命名的 CSS 自定义属性作为颜色 / 间距 / 字号的唯一来源。
Tailwind 4 通过 `@theme` 将它们映射为 utility class。**不要**在组件中直接
写 hex / rgb 数值。

::: tip 命名空间
`ams` = Apollo Map Studio。`--ams-*` 与 `--bg-*`、`--fg-*` 等通用变量隔离，
避免与第三方主题冲突（dockview、shadcn registry 都有自己的 token）。
:::

## 目标 (Goal)

新增 `--ams-warning-fg` / `--ams-warning-bg` 一对 token，用于编辑器
里 "几何自相交警告" 提示条。

## 前置条件 (Prerequisites)

- 已阅读 [Design System](../design/)。
- 了解 Tailwind 4 的 `@theme` 语法。
- 项目使用 `@tailwindcss/vite` 插件加载 `src/index.css`。

## Token 流程

```mermaid
flowchart LR
    Theme["src/index.css<br/>--ams-warning-fg: #ff8800"]
    --> AtTheme["@theme inline<br/>--color-ams-warning-fg"]
    --> Tailwind["text-ams-warning-fg<br/>bg-ams-warning-bg"]
    --> Component["<div className='text-ams-warning-fg' />"]
```

## 步骤 (Step-by-step)

### 1. 在 `src/index.css` 中添加 token

```css
/* src/index.css */
:root {
  /* ... 现有 */
  --ams-warning-fg: #b16500;
  --ams-warning-bg: #fff4e0;
}

@media (prefers-color-scheme: dark) {
  :root {
    --ams-warning-fg: #ffae5e;
    --ams-warning-bg: #3a2a10;
  }
}
```

::: warning 同时提供亮 / 暗两套值
任何新 token 必须提供亮 / 暗两套值。深色模式漏配会导致对比度不足。
需手动执行两次视觉回归验证。
:::

### 2. 在 `@theme` 注册

```css
/* src/index.css */
@theme inline {
  --color-ams-warning-fg: var(--ams-warning-fg);
  --color-ams-warning-bg: var(--ams-warning-bg);
}
```

`inline` 让 Tailwind 在 build 时直接展开变量引用，runtime CSS 文件
不会有重复声明。

### 3. 在组件中使用

```tsx
// src/components/notifications/SelfIntersectWarning.tsx
export function SelfIntersectWarning({ message }: { message: string }) {
  return (
    <div className="text-ams-warning-fg bg-ams-warning-bg px-4 py-2 rounded-md">{message}</div>
  );
}
```

::: tip 仅使用 utility，避免内联 style
内联 `color: var(--ams-warning-fg)` 可行，但会破坏 Tailwind 的可发现性。
组件应使用 className，仅深度自定义场景使用 `style`。
:::

### 4. 编写 Storybook 或视觉示例（如已启用）

```tsx
// src/components/notifications/__stories__/Warning.stories.tsx
export const Default = () => <SelfIntersectWarning message="车道边界自相交" />;
```

::: tip 没有 Storybook 时使用文档站
项目当前不使用 Storybook。可以在 VitePress `examples/` 中使用 `<ClientOnly>`
嵌入组件预览。
:::

### 5. 执行视觉测试

- 切到亮 / 暗主题，文字与背景对比可读。
- 选中状态、hover 状态、disabled 状态各看一次。
- 与相邻组件（toast、status bar）对比，色调不冲突。

## 现有 token 类目

| 前缀               | 用途        | 示例                   |
| ------------------ | ----------- | ---------------------- |
| `--ams-bg-*`       | 背景层级    | `--ams-bg-canvas`      |
| `--ams-fg-*`       | 前景文字    | `--ams-fg-default`     |
| `--ams-border-*`   | 边框        | `--ams-border-subtle`  |
| `--ams-accent-*`   | 主品牌色    | `--ams-accent-primary` |
| `--ams-warning-*`  | 警告色      | `--ams-warning-fg`     |
| `--ams-error-*`    | 错误色      | `--ams-error-fg`       |
| `--ams-success-*`  | 成功色      | `--ams-success-fg`     |
| `--ams-grid-*`     | 网格 / 标尺 | `--ams-grid-major`     |
| `--ams-lane-*`     | 车道渲染    | `--ams-lane-fill`      |
| `--ams-junction-*` | 路口渲染    | `--ams-junction-fill`  |

## 命名规范

::: tip 语义优先
推荐：`--ams-warning-fg`；避免：`--ams-orange-600`（颜色具体值可能变化，
语义名保持稳定）。

推荐：`--ams-bg-canvas`；避免：`--ams-bg-1`（数字层级语义不清，无法区分
层级顺序）。
:::

## 迁移策略

发现现有代码中存在硬编码颜色时：

```tsx
<div className="text-[#b16500] bg-[#fff4e0]">...</div>
```

替换流程：

1. 识别该颜色的 **语义**（此处为 warning）。
2. 在 `tokens.css` 中添加或复用对应 token。
3. 替换 className。
4. 执行亮 / 暗双主题视觉对比。
5. 单独 PR 提交，标题 `refactor(theme): replace hex colors with ams-warning tokens`。

::: warning 不要批量替换
不同位置的相同色值可能语义不同，例如一处是 warning，一处是 highlight。
盲目使用 sed 会扩大后续主题调整的影响范围，应逐处确认。
:::

## 修改的文件 (Files modified)

| 文件                              | 改动                     |
| --------------------------------- | ------------------------ |
| `src/index.css`                   | 新 token + `@theme` 注册 |
| 组件文件                          | 使用新 utility class     |
| `docs/reference/color-palette.md` | 文档表格补一行           |

## 测试清单 (Testing checklist)

- [ ] 亮 / 暗主题对比度都 >= WCAG AA（4.5:1 文字 / 3:1 图形）。
- [ ] 没有任何组件再写 `#xxx` / `rgb(...)`（`grep -r '#[0-9a-f]\{6\}' src/components`）。
- [ ] Tailwind 自动生成 utility（`grep '\.text-ams-warning-fg' dist/`）。
- [ ] DevTools Computed 面板显示 `color: rgb(...)` 来自 `var(--ams-warning-fg)`。
- [ ] 改 token 颜色，所有用到的地方同步变化（一致性证明）。

## 常见坑 (Common pitfalls)

### `bg-ams-foo` 未生成 utility

`@theme` 里必须用 `--color-ams-foo` 前缀（颜色） / `--spacing-ams-foo`
（间距） / `--font-ams-foo`（字体）。Tailwind 4 按前缀决定生成哪类
utility。详见 [Tailwind 4 theme 文档](https://tailwindcss.com/docs/theme)。

### 暗色下 `prefers-color-scheme` 不生效

检查是否在 `<html>` 上设置了 `data-theme="..."` 而不依赖系统主题。
`prefers-color-scheme` 媒体查询仅在未设置 `data-theme` 时生效。应确认逻辑
或改用 `[data-theme='dark']` 选择器。

### shadcn token 与 ams token 混用

shadcn 自带 `--background` / `--foreground` 等变量。**不要**让两组 token
互相 alias。组件库内部使用 shadcn token，业务 UI 使用 ams token，通过组件
wrapper 桥接：

```tsx
// shadcn Button wrapper
<Button className="bg-ams-accent-primary text-white" />
```

### Tailwind class 冲突

`text-red-500` 与 `text-ams-warning-fg` 同时使用时，由 CSS 顺序决定生效结果。
推荐统一使用 ams token，避免 token 与原始颜色混用。

## 相关源码 (Source links)

- [`src/index.css`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/src/index.css)
- [`vite.config.ts`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/vite.config.ts) — `@tailwindcss/vite` 插件
- [Design System: Colors](../reference/color-palette)
- [Tailwind v4 theme docs](https://tailwindcss.com/docs/theme)

## 进阶 (Advanced)

### 多 brand 支持

```css
:root[data-brand='partner-x'] {
  --ams-accent-primary: #6633cc;
}
```

主题切换时改 `<html data-brand='partner-x'>`，所有 token 一键切换。

### 设计同步

把 tokens.css 同步到 Figma：

1. 用 [Variables Bridge](https://www.figma.com/community/plugin/...) 一类
   插件导入 CSS Variables。
2. 设计师在 Figma 改值后导出 → 工程师 review token diff → merge。
3. 文档站 `docs/reference/color-palette.md` 里嵌入 token 预览表（手动）。

### Brand 守卫脚本

可通过 CI 检查：

```bash
pnpm exec lint:no-raw-colors src/components
```

自定义脚本扫描 `#xxxxxx` / `rgb(` / `hsl(` 并在发现时失败。本项目尚未启用
该检查。

## 设计审查清单

新增组件前自检：

- [ ] 未写任何 `#xxx` / `rgb()` / `hsl()`。
- [ ] 颜色全部使用 ams token（语义命名）。
- [ ] 间距使用 Tailwind 内置 spacing 或 `--spacing-ams-*`。
- [ ] 字号使用 `--font-ams-*`，不使用 px / rem 字面量。
- [ ] 亮 / 暗主题对比度均 ≥ AA。
- [ ] 高对比度系统（`prefers-contrast: high`）下仍可读。
- [ ] 焦点状态可见（`focus-visible:ring-ams-accent-primary`）。

## 与 maplibre 渲染配合

map 上的图层颜色不能用 Tailwind utility（maplibre 走自己的样式系统）。
但 maplibre 支持 `'paint': { 'fill-color': ['get', 'color'] }`，可以让
`spatial.worker.ts` 编译 feature 时把 token 解出 hex 再注入 properties：

```ts
// src/core/workers/spatialFeatures.ts
import { getCssVariable } from './styleVars';

const laneFill = getCssVariable('--ams-lane-fill');
feature.properties.color = laneFill;
```

`getCssVariable` 在主线程把 `getComputedStyle(document.documentElement)`
的值传给 worker（worker 自己拿不到 CSS context）。主题切换时 main
重新调用一次即可。

::: tip 约定
**所有** 颜色 / 间距 / 字号使用 ams token；**所有** 组件使用 utility class。
遵循这两条约定后，主题切换只需修改配置，无需改动代码。
:::
