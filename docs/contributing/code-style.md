---
title: 代码风格
description: eslint.config.js 规则、Oxlint/Stylelint 共享预设、Prettier 配置、Tailwind class 排序、命名规范、TS 类型纪律。
---

# 代码风格

代码风格规则就一句话：**ESLint 9 + Oxlint + Stylelint + Prettier 3 自动跑，
CI 红了改完再 push**。本章列出规则背后的"为什么"以及好 / 坏示例。

::: tip 三层防线

1. **本地** — `.husky/pre-commit` 跑 lint-staged（TS/TSX 走 `eslint --fix` +
   `prettier --write`，CSS 额外走 `stylelint --fix`）。
2. **CI** — ESLint、Oxlint、type-aware Oxlint（tsrs）、Stylelint、Prettier、
   固定版本 React Doctor 0.9.23（`--blocking error`）、Knip、dependency-cruiser、
   jscpd 都跑，红就 block；`pnpm lint:all` 一次跑完全部静态门禁。
3. **Code Review** — 看人能看的（架构、命名、可读性），不要重复 linter 工作。
   :::

## ESLint flat config

`eslint.config.js` 已开 React Hooks rules、TypeScript ESLint，
**type-aware** 规则在 ESLint 里故意关闭（在几何代码里太慢，且 `tsc --noEmit`
在 CI 里独立跑）。类型感知检查改由 Oxlint 承担：`pnpm lint:oxlint:types`
（基于 tsrs，读取 `.oxlintrc.json` 的共享预设与仓库测试/脚本 override）。

### 必遵守的规则

| 规则                                    | 等级  | 原因                             |
| --------------------------------------- | ----- | -------------------------------- |
| `react-hooks/rules-of-hooks`            | error | 调用顺序错乱直接 runtime 崩      |
| `react-hooks/exhaustive-deps`           | warn  | 闭包陷阱常见出 bug               |
| `react-you-might-not-need-an-effect/*`  | error | 多余的 effect 是 render 抖动源   |
| `eqeqeq`                                | error | `==` 几乎总是 bug                |
| `no-restricted-syntax: as unknown as X` | error | 见下文 "类型纪律"                |
| `max-lines: 400`                        | warn  | 控制单文件规模；超出请拆兄弟模块 |
| `max-lines-per-function: 80`            | warn  | 同上                             |
| `complexity: 15`                        | warn  | 圈复杂度高 = 难测难读            |

### React effect 反模式

ESLint 额外启用 `eslint-plugin-react-you-might-not-need-an-effect`，拦截把本不需要
的推导或同步写进 `useEffect` 的反模式：能在渲染期计算的状态就不要 effect 里
`setState`，响应事件的逻辑放 event handler，只有真正的外部同步才保留 effect
（并 return cleanup）。`pnpm lint` 因此不只查语法/风格，也查 effect 用法。

### 尺寸约束的动机

`eslint.config.js` 注释解释了为什么：

> 小文件 / 小函数让单个单元可以被完整阅读、独立推理与测试。超出阈值通常意味着
> 模块责任不单一——拆成兄弟子目录（参考 `WorkspaceLayout/`、`mapEventRouter/`、
> `mapLibreInit/` 三处既有模式）。

::: warning 不是建议是硬性预算
当一个文件超过 400 行 / 一个函数超过 80 行 / 圈复杂度 > 15，**先拆再加
功能**。挤进现有文件的 PR 不会被合并。
:::

### TypeScript 纪律

```ts
// ❌ 禁止
const x = something as unknown as MyType;

// ✅ 用类型守卫 / typed accessor / `in` 收敛
function isMyType(v: unknown): v is MyType {
  /* ... */
}
if (isMyType(something)) use(something);
```

参考 `src/types/apollo.ts` 的 `getSource` / `getSourceRect` 模式。

### Import 路径

```ts
// ❌
import { x } from '../../../core/foo';

// ✅
import { x } from '@/core/foo';
```

`@/` alias 在 `tsconfig.json` 与 `vite.config.ts` 同步配置。深相对路径
被 ESLint warn。

## Prettier 配置

`.prettierrc.json`：

```json
{
  "singleQuote": true,
  "trailingComma": "all",
  "printWidth": 100,
  "semi": true,
  "arrowParens": "always",
  "endOfLine": "lf",
  "tabWidth": 2,
  "useTabs": false
}
```

### 命中要点

- 单引号字符串。
- 永远尾随逗号。
- 100 列折行（不是 80，也不是 120 —— 100 兼顾可读性与现代显示）。
- 永远 `;`。
- arrow `(x) => x`，不省括号。
- LF 换行。

::: tip 不要争论格式
所有格式问题让 Prettier 决定。`pnpm format` 一键修。Code Review 不要
评论 "缩进 / 引号"。
:::

## Tailwind 类排序

::: warning 关闭 prettier-plugin-tailwindcss
当前没启用 prettier-plugin-tailwindcss。Class 排序由人维护：

推荐顺序：**布局 → 盒模型 → 颜色 → 字体 → 状态变体**

```tsx
// ✅
<div className="flex items-center gap-2 px-4 py-2 bg-ams-bg-canvas text-ams-fg-default hover:bg-ams-bg-canvas-hover" />

// ❌（颜色穿插在布局里）
<div className="flex bg-blue-500 items-center text-red-700 px-4" />
```

:::

未来可能启用插件，启用后会自动排，PR 会一次性 reflow 整库。

## 命名规范

### 文件

| 类型       | 命名                            | 示例                 |
| ---------- | ------------------------------- | -------------------- |
| React 组件 | PascalCase + `.tsx`             | `LaneInspector.tsx`  |
| Hook       | `use*` + `.ts`                  | `useDrawCommit.ts`   |
| Worker     | `*.worker.ts`                   | `spatial.worker.ts`  |
| 单测       | `*.test.ts(x)`                  | `lane.test.ts`       |
| 类型定义   | camelCase                       | `inspectorSchema.ts` |
| 常量配置   | camelCase                       | `mapConstants.ts`    |
| 目录       | kebab-case 或 camelCase（一致） | `core/actions/`      |

### 标识符

```ts
// ✅
const laneCount = 12; // camelCase 变量
function createLane() {} // camelCase 函数
class LaneRenderer {} // PascalCase 类
const DEFAULT_LANE_HALF_WIDTH = 1.75; // SCREAMING_SNAKE 常量
type LaneEntity = {/* ... */}; // PascalCase 类型

// ❌
const lane_count = 12;
function CreateLane() {}
const default_lane_half_width = 1.75;
```

### React 组件 props

```tsx
// ✅ 显式接口
interface LaneInspectorProps {
  laneId: string;
  readonly?: boolean;
  onSave?: (lane: LaneEntity) => void;
}

export function LaneInspector({ laneId, readonly, onSave }: LaneInspectorProps) {}

// ❌ 内联
export function LaneInspector(props: { laneId: string; readonly?: boolean }) {}
```

### Boolean 命名

```ts
// ✅ is/has/can/should 前缀
const isDirty = true;
const hasErrors = errors.length > 0;
const canEdit = !readonly && hasPermission;

// ❌
const dirty = true;
const errors = errors.length > 0;
```

## React 模式

### 组件大小

- 单文件 < 200 行。
- 单组件 < 80 行 JSX（含 hooks）。

超出则按职责拆：

```
LaneInspector/
  LaneInspector.tsx        # 主组件，< 60 行
  LaneInspectorHeader.tsx
  LaneInspectorFields.tsx
  LaneInspectorActions.tsx
  index.ts                 # re-export
```

### 表单与树组件拆分

UI 文件一旦同时承担"取 store / 数据投影 / mutation helper / JSX 渲染"四种职责，
阅读成本会快速失控。拆分时优先按职责切：

- 主组件只负责订阅 store、组装 props、提交最终 mutation。
- 纯数组/树转换放普通函数，例如 `LayerTree/treeBuilder.ts` 的 `createBuildContext`
  → `addEntityNode` → `orderedGroups` 三段。
- React 子区域拆成本文件内小组件；当单文件超过 200 行，再拆兄弟文件。
- 手写 inspector 表单按实体落在 `InspectorForms/<entity>.tsx`。
  `simpleForms.tsx` 只允许 re-export，不能继续承载实现。
- 重复的 form reset / same-id sync / latest entity ref 放共享 hook，当前入口是
  `InspectorForms/formSync.ts`。

### 副作用

- 一个 `useEffect` 一个职责。`useEffect` 里 5 个 if-else = 拆成 5 个 hook。
- 副作用清理永远 return cleanup（`return () => unsub();`）。
- 依赖列表用 `react-hooks/exhaustive-deps` 守，不要 `// eslint-disable`。
- 先问"这段逻辑真的需要 effect 吗"：`eslint-plugin-react-you-might-not-need-an-effect`
  会拦截多余的 effect 及派生状态反模式。

### 不要 prop drill 5 层

3 层及以上把 prop 改成 zustand store 或 React context。详见
[State Management](../architecture/state-management)。

## TypeScript 模式

### 严格联合 + discriminated union

```ts
// ✅
type DrawState =
  { kind: 'idle' } | { kind: 'drawing'; points: LngLat[] } | { kind: 'editing'; entityId: string };

function step(s: DrawState): DrawState {
  switch (s.kind) {
    case 'idle':
      return s;
    case 'drawing':
      return { ...s, points: [...s.points, [0, 0]] };
    case 'editing':
      return s;
  }
}
```

### 禁止裸 `any`

`any` 关闭 type 检查。用 `unknown` + 类型守卫，或写精确类型。

### `readonly` 默认

```ts
// 函数入参用 readonly
function sumWidths(samples: readonly LaneSample[]): number {
  /* ... */
}

// 永久不变的 array literal
const DRAW_STATES = ['drawPolyline', 'drawArc'] as const;
```

## 注释

- **为什么** 写在代码里（`// R1: cancel before undo because ...`）。
- **是什么** 让代码自己说（用变量名、函数名）。
- 永远不写 "this is the lane" 这种废话。

::: tip 引用 git history
重大设计决策注释末尾标 commit hash，方便后人追：

```ts
// R1: send CANCEL before temporal.undo() (commit 6a83d9d)
```

:::

## CSS

- 用 [`ams-*` token](../recipes/theming-with-ams-tokens)，不写 hex。
- 不要用空的 React `style` 对象做静态样式（用 Tailwind utility）。
- 动态值（如 `transform: rotate(${a}deg)`）才用 `style`。

## 文件 / 模块组织

- `core/` 不能 import `lib/`、`store/`、`hooks/`、`components/`。
- `lib/` 不能 import `store/`、`hooks/`、`components/`。
- `store/` 不能 import `hooks/`、`components/`。
- `hooks/` 不能 import `components/`。

详见 [Architecture: Layering](../architecture/layering)。

## 好 vs 坏对比

```ts
// ❌
function f(x: any) {
  if (x.entityType == 'lane') {
    if (x.leftBoundary) {
      if (x.leftBoundary.curve) {
        return x.leftBoundary.curve.segments[0].length;
      }
    }
  }
  return 0;
}

// ✅
import { isLane } from '@/core/elements/lane';

function getFirstSegmentLength(entity: MapEntity): number {
  if (!isLane(entity)) return 0;
  return entity.leftBoundary.curve.segments[0]?.length ?? 0;
}
```

## 工具命令

```bash
pnpm format         # 修
pnpm format:check   # 验
pnpm lint           # ESLint（含 React effect 反模式规则）+ React Doctor 0.9.23
pnpm lint:eslint    # 仅 ESLint
pnpm lint:oxlint    # Oxlint（共享 preset）
pnpm lint:oxlint:types # Oxlint type-aware（tsrs）
pnpm lint:css       # Stylelint（共享 preset）
pnpm lint:fix       # ESLint --fix
pnpm lint:knip      # Knip：死文件 / 导出 / 依赖
pnpm lint:deps      # dependency-cruiser：循环 / 未解析 / 孤立模块
pnpm lint:dupes     # jscpd：重复代码块
pnpm lint:all       # 全部静态门禁（CI quality matrix）
pnpm verify         # build + typecheck + lint:all + test + E2E
pnpm typecheck      # tsc --noEmit
```

CI quality matrix 全跑。本地 commit 前跑一遍。

### 质量门禁

| 命令                        | 工具                  | 查什么                                               |
| --------------------------- | --------------------- | ---------------------------------------------------- |
| `pnpm lint`                 | ESLint + React Doctor | 规则/风格 + React effect 反模式 + 组件质量（0.9.23） |
| `pnpm lint:eslint`          | ESLint                | flat config + React effect 反模式                    |
| `pnpm lint:oxlint:ci`       | Oxlint                | 共享 preset（`--quiet`）                             |
| `pnpm lint:oxlint:types:ci` | Oxlint（type-aware）  | 基于 tsrs 的类型感知规则                             |
| `pnpm lint:css`             | Stylelint             | 共享 preset，`src/**/*.css`、`packages/**/*.css`     |
| `pnpm format:check`         | Prettier              | 共享 preset 格式校验                                 |
| `pnpm lint:knip`            | Knip                  | 未使用的文件、导出、依赖                             |
| `pnpm lint:deps`            | dependency-cruiser    | 循环依赖、无法解析的 import、孤立模块图              |
| `pnpm lint:dupes`           | jscpd                 | 重复代码块                                           |
| `pnpm lint:all`             | 以上全部              | 本地一站式静态门禁                                   |
| `pnpm verify`               | 以上 + build/test     | build + typecheck + lint:all + test + Playwright E2E |

::: warning 修 findings，不要禁用

- Knip 报死文件 / 导出 / 依赖：删掉，或接到真实调用方；确属公共入口再进配置。
- dependency-cruiser 报循环或无法解析的依赖：按 [分层规则](#文件-模块组织)
  改 import 方向，不要靠 ignore 绕过。
- jscpd 报重复：抽共享模块或合并实现，不要复制一份再标 ignore。
- 确属有意为之的禁用，只接受缩到最窄范围的 ignore / disable，并在旁边注释原因。
  :::

## 相关源码 (Source links)

- [`eslint.config.js`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/eslint.config.js)
- [`.oxlintrc.json`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/.oxlintrc.json)
- [`.prettierrc.json`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/.prettierrc.json)
- [`tsconfig.json`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/tsconfig.json)
- [Architecture: Layering](../architecture/layering)

::: warning 不要为了通过 lint 写糟糕代码
ESLint 规则是底线，不是上限。"短" 不等于 "好"，"通过 max-lines" 不等
于 "可读"。规则 + 品味缺一不可。
:::
