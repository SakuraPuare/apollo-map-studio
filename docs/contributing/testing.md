---
title: 测试
description: Vitest 模式、fixture、回归测试（undoCancel、clickDedup）、如何加单元测试。
---

# 测试

测试使用 Vitest 5。原则是 **测确定的、不测随机的**：出现过的缺陷补回归测试；
覆盖率为 0 的导出要么删除，要么补充测试。

::: tip 现状

- 单测在 `__tests__/` 子目录，与被测代码同级。
- bench 在 `*.bench.ts`，与被测代码同级。
- Web E2E 在 `tests/e2e/`，使用 Playwright + Chromium 覆盖浏览器/renderer 交互。
- Electron E2E 在 `electron-e2e/`，使用 Playwright Electron 启动真实桌面壳。
- `pnpm test:electron` 不是 E2E；它用 `node --test` 跑 main/preload/license 单测。

常规 CI 跑 `pnpm test` 和 `pnpm test:electron`；Web/Electron E2E 属于专项或发布前检查，除非 workflow 显式加入。发布前可用 `pnpm verify` 一次跑完 build + typecheck + `pnpm lint:all`（ESLint、Oxlint 含 type-aware、Stylelint、Prettier、Knip、dependency-cruiser、jscpd、固定版本 React Doctor 0.9.23）+ `pnpm test` + Playwright Chromium E2E（`pnpm test:e2e`）。
:::

## 命令速查

```bash
pnpm test                                    # 全跑
pnpm test src/core/elements                  # 子目录
pnpm test --watch                            # watch 模式
pnpm test --reporter=verbose                 # 看每个 it
pnpm test --coverage                         # v8 覆盖率
pnpm test --update                           # 更新 snapshot（慎用）
pnpm test:e2e                                # Web E2E：Chromium + Vite test server
pnpm test:e2e:ci                             # 安装 Chromium/deps 后跑 Web E2E
pnpm test:electron                           # Electron main/preload/license 单测
pnpm test:electron:e2e                       # Electron 桌面 E2E
pnpm verify                                  # build + typecheck + lint:all + test + Playwright E2E
```

Linux 无 `DISPLAY` 时，Electron E2E 需要 `xvfb-run`。脚本会自动使用它；
缺失时按提示安装 xvfb，或手动运行 `xvfb-run -a pnpm test:electron:e2e`。

## 目录约定

```
src/
├── core/
│   ├── elements/
│   │   ├── lane.ts
│   │   ├── lane.bench.ts
│   │   └── __tests__/
│   │       └── lane.test.ts
│   └── fsm/
│       ├── editorMachine.ts
│       └── __tests__/
│           └── editorMachine.test.ts
└── hooks/
    ├── useDrawCommit.ts
    └── __tests__/
        ├── useDrawCommit.test.ts
        ├── undoCancel.test.ts        # R1 回归
        └── clickDedup.test.ts        # double-click 回归
```

## 精确复刻（exact retrace）测试与校验

精确复刻覆盖两套契约：

- **地图**：实体按 `entityType + id` 匹配（顺序无关）；所有非几何字段（`header`、
  `editor_meta` 存在性、属性、拓扑、道路分组、Overlap 成员等）严格相等；几何以米为单位报告
  数值偏差，几何缺失计为失败。
- **场景**：导出 JSON 与原始 source JSON 完整深比较（`abs 1e-6 / rel 1e-12`，数组顺序敏感），
  并校验语义字段与 raw-only 扩展字段。

架构与不变量见 [精确复刻流水线](../architecture/exact-retrace-pipeline.md)，工具参数见
[exact-map-cli 参考](../reference/exact-map-cli.md) 与
[retrace 脚本参考](../reference/retrace-scripts.md)。

::: tip 运行环境

- 需要 Node 22.22.1+、pnpm 11.5.2 与 Playwright Chromium
  （`pnpm test:e2e:ci` 或 `pnpm exec playwright install chromium`）。
- 长耗时 E2E 与录屏应在独立工作目录中运行，并分配私有预览端口；并发运行不要共用同一预览
  实例。`record-exact-videos.mjs` 每次运行会生成独立 Playwright `--output` 目录，但 `--out`
  仍需由调用方隔离。
- 大规模全量复刻建议在专用构建机或 CI runner 上执行，命令保持一致。
  :::

### 命令速查

```bash
# 1) 预览服务（长跑 E2E 推荐显式启动，然后传 PLAYWRIGHT_BASE_URL）
pnpm build:web
pnpm exec vite preview --host 127.0.0.1 --port 4460 --strictPort

# 2) 真实 UI 生成 0.25 m 下采样目标（全部 fixture；或 BUILD_RETRACE_TARGET_MAP=demo,borregas_ave）
BUILD_RETRACE_TARGET_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/build-retrace-targets.spec.ts --project=chromium

# 3) 目标 → 绘制配方、属性表与元数据（draw.json / attributes.json / target-meta.json）
node scripts/exact-map-cli.mjs build-recipes

# 4) 地图纯 UI 精确复刻（单图 / 全量）
EXACT_RETRACE_MAP=demo,borregas_ave PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium
EXACT_RETRACE_ALL=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/exact-retrace-maps.spec.ts --project=chromium

# 5) 离线严格校验（严格非几何 + 几何偏差；写 .tmp/retrace-reports/map-exactness.json）
node scripts/exact-map-cli.mjs verify

# 6) 场景：代表 3 个 / 全量真实 UI 编写
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts --project=chromium
DRAW_ALL_SCENARIOS=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts --project=chromium

# 7) 场景离线复核（导出 JSON vs 原始 source JSON）
RETRACE_EXPORT_DIR=.tmp/draw-recipes/exported/scenarios \
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/verify-retrace-exports.spec.ts --project=chromium

# 8) 相关单元测试
pnpm test scripts/__tests__/exact-map-compare.test.ts
pnpm exec vitest run --config tests/e2e/helpers/__tests__/vitest.config.ts
pnpm test src/features/editor/components/panels/__tests__/mapAttributesDialog.ssr.test.tsx
pnpm test src/features/editor/components/panels/__tests__/mapAttributesDialog.model.test.tsx
pnpm test src/features/editor/components/panels/__tests__/inspectorEditing.ssr.test.tsx
pnpm test src/core/elements/__tests__/renameEntityIds.test.ts
```

### 地图精确复刻

- **目标生成前置**：`tests/e2e/build-retrace-targets.spec.ts` 默认跳过（未设置
  `BUILD_RETRACE_TARGET_*` 时 skip）；每张地图单测超时 2 小时。产物：
  `.tmp/retrace-targets/<map>/{base_map.txt, target-report.json}`。重新生成目标会删除旧
  `draw.json`、`attributes.json` 与 `target-meta.json`，必须重跑 `build-recipes`。
- **复刻测例**：`tests/e2e/exact-retrace-maps.spec.ts` 使用 `EXACT_RETRACE_MAP=a,b` 或
  `EXACT_RETRACE_ALL=1` 选择（后者包含标准地图与发现到的额外目标目录）；目标目录缺少
  `draw.json`、`attributes.json` 或 `base_map.txt` 时该地图被 skip；每张地图单测超时 24 小时。
  流程为纯 UI：真实鼠标绘制几何（退化 lane 与拒绝提交有哑元兜底）→ Toolbox「Entity
  attributes…」批量 TSV 写入非几何属性（解析/应用在 `src/core/elements/attributes/`）→
  Metadata 表单写入 header/projection/bounds（空白/created 地图可编辑；imported/OpenDRIVE 地图
  投影与 bounds 只读，由导入/投影管线维护）并关闭 `Include editor metadata` →
  `File → Export Apollo Map (.txt)`。产物：
  `.tmp/retrace-exports/maps/<map>.txt`、
  `.tmp/retrace-exports/screenshots/<map>.png`、
  `.tmp/retrace-reports/exact-maps/<map>.json`。
- **绘制专用开关**：`EXACT_MAP_DRAW_ONLY=map1,map2` 只执行真实 UI 绘制，跳过属性、header、
  截图与导出；该模式不产生完整导出，不能通过 `verify`。
- **严格校验**：`node scripts/exact-map-cli.mjs verify` 对
  `<targetDir>/<map>/base_map.txt` 与 `<exportDir>/<map>.txt` 执行 `compareExactMapTrees`：
  实体按 `entityType + id` 匹配（顺序无关），非几何字段严格相等（CLI 默认
  `abs 1e-6 / rel 1e-12`，含 header 与 `editor_meta` 存在性），几何以米为单位报告最大/平均
  偏差，几何缺失使地图失败。也可走 Playwright 包装器：

  ```bash
  RETRACE_TARGET_DIR=.tmp/retrace-targets \
  RETRACE_MAP_EXPORT_DIR=.tmp/retrace-exports/maps \
    pnpm exec playwright test tests/e2e/verify-retrace-map-exports.spec.ts --project=chromium
  ```

- **预期结果**：所有被校验地图 `exact=true`、`nonGeometryDiffs=0`、`entitySetDiffs=0`、
  `geometryMissing=0`；`maxDelta` 为浮点误差量级，`geometryMaxDeltaMeters` /
  `geometryMeanDeltaMeters` 为有限的米制数值。若目标目录包含只有绘制配方、没有导出的分区
  目录，直接全量 `verify` 会将其判为 `missing export file`；请使用 `--map` 指定完整地图或为
  每个目标目录准备对应导出。

### 场景精确复刻与离线验证

- `tests/e2e/reproduce-scenarios-from-blank.spec.ts` 默认运行 3 个代表场景（classic / simple
  OpenSCENARIO / complex OpenSCENARIO）；全量 sweep 需 `DRAW_ALL_SCENARIOS=1`（单测超时 6 小时）。
  可选环境变量：`DRAW_SCENARIO_ONLY=<子串列表>`、`DRAW_SCENARIO_SHARD=<i>/<total>`（按
  `index % total === i - 1` 分片）、`DRAW_SCENARIO_RESUME=1`（已存在导出 JSON 则跳过）、
  `DRAW_SCENARIO_SCREENSHOTS=1`。导出 JSON 落在
  `.tmp/draw-recipes/exported/scenarios/<recipeName>.json`。
- 每个场景从空白工作区通过 `File → New Scenario` 创建，使用画布工具与 Inspector 编写
  ego/障碍物/信号灯，再通过 `ScenarioPropertiesEditor` 表单树（含扩展区块、grading 区块与
  schema 外部字段的逐字段 JSON 控件）补齐其余字段；不使用整份 Raw JSON 模板粘贴。导出后断言
  `authoredModelDiffs / jsonDiffs / semanticDiffs / rawExtraDiffs` 全为空。
  `patchScenarioViaForm` 是错误恢复测试共用的表单补齐入口；表单规划器使用
  `scenarioJsonEqual` 早退比较与 leaf 控件缓存。source JSON 路径来自 recipe，
  `assets/scenario_sets/**` 源文件必须存在。
- 离线复核 `verify-retrace-exports.spec.ts` 读取 `RETRACE_EXPORT_DIR`（默认
  `.tmp/draw-recipes/exported/scenarios`），对每个 manifest 场景比较导出与 source JSON
  （`diffScenarioJson` 容差 `abs 1e-6 / rel 1e-12`），并断言通过数量等于 manifest 总数。
- **预期结果**：代表 3/3 通过；全量复核日志 `[verify-exports] ... verified=N/N failures=0`。

### 录屏、WebP 与画廊

```bash
# 录制全部操作（地图 / 场景分开并行；或按 --maps/--scenarios 选子集）
node scripts/record-exact-videos.mjs --maps all --scenarios none --workers 8
node scripts/record-exact-videos.mjs --maps none --scenarios all --workers 10 --resume

# 仅绘制分片（跳过属性/header/导出）
EXACT_MAP_DRAW_ONLY=sunnyvale_loop,sunnyvale_big_loop \
  node scripts/record-exact-videos.mjs --maps sunnyvale_loop,sunnyvale_big_loop --scenarios none --workers 2

# WebM → 动画 WebP → 画廊页
pnpm media:retrace
pnpm gallery:retrace
```

- 录制时 `prepareRecordingView` 折叠左侧栏，`recordingView` 相机跟随当前实体；录制 spec 将
  导航初始化交给 retrace helpers，避免重复导航；`RECORD_EXACT=1` 下场景标题/汇总断言通过
  `assertSummaryContains` 做侧栏可见性门控，必要时从 live raw bridge 复核数量。原始 WebM 与
  元数据保留在本机 `.tmp/retrace-videos-raw/`（不入 git），提交
  `docs/public/retrace-media/*.webp`、同名 sidecar 与生成的 `docs/guide/retrace-gallery.md`。
- `record-exact-videos.mjs` 从地图 recipe manifest 读取地图列表，目标就绪要求
  `draw.json`、`attributes.json` 与 `base_map.txt` 三者齐全。完整矩阵由 manifest 中列出的地图
  （或发现到的额外目标）与场景 manifest 中全部场景组成；画廊从原始元数据、WebP sidecar 与
  验证报告（自动发现或 `--verification`）解析精确性状态。
- 转码需要 `ffmpeg`（带 `libwebp_anim` 编码器）与 `ffprobe`，或 ffmpeg + WebP tools
  `img2webp`；可用 `ffmpeg -hide_banner -encoders | grep -i webp` 自检，详细参数与回退见
  [retrace 脚本参考](../reference/retrace-scripts.md)。
- 预览 E2E 需要 Chromium：`pnpm test:e2e:ci`（或 `pnpm exec playwright install chromium`）；
  `record-exact-videos.mjs` 自动启动预览前要求 `dist/index.html` 存在或传 `--build`。

## 测试三件套 (Arrange-Act-Assert)

```ts
import { describe, it, expect } from 'vitest';
import { createLane } from '@/core/elements/lane';

describe('createLane', () => {
  it('produces a lane with default speed limit 60', () => {
    // Arrange
    const points = [
      [0, 0],
      [1, 0],
      [2, 0],
    ] as const;

    // Act
    const lane = createLane(points);

    // Assert
    expect(lane.entityType).toBe('lane');
    expect(lane.speedLimit).toBe(60);
    expect(lane.centralCurve.segments).toHaveLength(2);
  });
});
```

::: warning 一个 it = 一个断言主题
不要在一个 it 里 expect 七八件事。失败时分不清谁挂了。
:::

## Fixtures

放共享 fixture 在 `src/__fixtures__/`：

```ts
// src/__fixtures__/sampleLanes.ts
import { createLane } from '@/core/elements/lane';

export const horizontalLane = createLane([
  [0, 0],
  [1, 0],
]);
export const verticalLane = createLane([
  [0, 0],
  [0, 1],
]);
export const sampleMap = new Map([
  [horizontalLane.id, horizontalLane],
  [verticalLane.id, verticalLane],
]);
```

::: tip 不用 setup/teardown
Vitest 默认 ESM + 函数式，不需要 jest 的 beforeEach 全局污染。每个 it
自己造数据，独立又显式。
:::

## 回归测试 (Regression tests)

每修一个 bug，**必加一条测试**：测试名引用 issue/commit。

### 案例 1：`undoCancel.test.ts`（R1）

```ts
// src/hooks/__tests__/undoCancel.test.ts
it('cancels FSM before zundo undo to avoid stale drawPoints', () => {
  // 模拟 mid-draw 用户按 Ctrl+Z 的场景
  startDrawing();
  addPoint([0, 0]);
  addPoint([1, 0]);
  expect(actor.getSnapshot().context.drawPoints).toHaveLength(2);

  dispatch('edit.undo');

  // FSM 必须先收 CANCEL
  expect(actor.getSnapshot().value).toBe('idle');
  expect(actor.getSnapshot().context.drawPoints).toEqual([]);
});
```

### 案例 2：`clickDedup.test.ts`

```ts
it('does not commit twice when MOUSE_DOWN coincides with DOUBLE_CLICK', () => {
  startDrawing();
  addPoint([0, 0]);

  // 模拟双击：MOUSE_DOWN + DOUBLE_CLICK 同时到达
  fireMouseDown([1, 0]);
  fireDoubleClick([1, 0]);

  // 只应当 commit 一次
  expect(mapStore.getState().entities.size).toBe(1);
});
```

::: warning 每个 bug 都要回归
"我修了但没加测试" = 这个 bug 一定会再来。这是 P0 review 拦截点。
:::

## 测 React 组件

少用，能在 `lib/` 测的就别在 `components/` 测。React 组件测试聚焦
**用户可见行为**：

```ts
import { render, screen, fireEvent } from '@testing-library/react';
import { CommandPalette } from '@/components/CommandPalette';

it('filters actions by query', () => {
  render(<CommandPalette open onClose={() => {}} />);
  fireEvent.change(screen.getByPlaceholderText(/search/i), { target: { value: '复制' } });
  expect(screen.getByText(/复制选中实体/i)).toBeVisible();
});
```

::: tip 不用快照
快照测试遮蔽真实期望。要么 `getByText` / `getByRole`，要么不测渲染。
:::

## 测 FSM

```ts
import { createActor } from 'xstate';
import { editorMachine } from '@/core/fsm/editorMachine';

it('drawPolyline appends points on MOUSE_DOWN', () => {
  const actor = createActor(editorMachine).start();
  actor.send({ type: 'SELECT_TOOL', tool: 'drawPolyline' });
  actor.send({ type: 'MOUSE_DOWN', point: [0, 0] });
  actor.send({ type: 'MOUSE_DOWN', point: [1, 0] });

  expect(actor.getSnapshot().context.drawPoints).toEqual([
    [0, 0],
    [1, 0],
  ]);
});
```

## 测 Worker（间接）

worker 真身在 jsdom 跑不起来。把算法抽成纯函数测：

```ts
// src/core/workers/computeBins.ts
export function computeBins(samples: number[], n: number): number[] {
  /* ... */
}

// src/core/workers/__tests__/computeBins.test.ts
it('groups samples into n bins', () => {
  expect(computeBins([1, 2, 3, 4], 4)).toEqual([1, 1, 1, 1]);
});
```

worker 文件本身只做 message routing，逻辑都在纯函数里。

## 测 import / export round-trip

```ts
// src/io/__tests__/roundTrip.test.ts
it('Lane survives an import/export round trip', () => {
  const original = createLane([
    [0, 0],
    [1, 0],
  ]);
  const encoded = encodeLane(original);
  const decoded = decodeLane(encoded);
  expect(decoded.id).toBe(original.id);
  expect(decoded.centralCurve).toEqual(original.centralCurve);
});
```

跑一遍 proto2 optional / required / repeated 各类字段都覆盖。

## 测假定 (assumptions)

```ts
it.fails('this assumption holds', () => {
  // 期望失败，记录已知 limitation
});
```

`it.fails` 用于记录当前明确不支持、但需要留档的行为；应谨慎使用。

## Mocking

最少 mocking。能用真实实现就用：

```ts
// ✅ 真实 zustand store
import { mapStore } from '@/store/mapStore';
mapStore.setState({ entities: new Map() });

// ❌ mock zustand
vi.mock('@/store/mapStore', () => ({ mapStore: { getState: () => ({}) } }));
```

非 mock 不可时（如 worker、网络）：

```ts
import { vi } from 'vitest';
vi.mock('@/core/workers/spatialBridge', () => ({
  requestSync: vi.fn().mockResolvedValue({ groups: [] }),
}));
```

## 异步测试

```ts
it('worker SYNC resolves within 1 frame', async () => {
  const result = await requestSyncDebounced(entities);
  expect(result.groups).toHaveLength(entities.length);
});
```

不要 `setTimeout(done, 100)`。要等 RAF 用 `vi.useFakeTimers()`：

```ts
it('coalesces multiple sync requests into one', () => {
  vi.useFakeTimers();
  for (let i = 0; i < 100; i++) requestSync(entities);
  vi.advanceTimersToNextFrame();
  expect(workerPostMessage).toHaveBeenCalledTimes(1);
  vi.useRealTimers();
});
```

## 覆盖率

```bash
pnpm test --coverage
```

目标：

- core/、lib/：≥ 80%
- store/、hooks/：≥ 60%
- components/：≥ 40%（视觉行为多）

::: warning 别为覆盖率而测
80% 高质量测试胜过 100% 凑数测试。`expect(true).toBe(true)` 一行 100%
覆盖但 0 价值。
:::

## 加一条单测的最小步骤

1. 在 `src/.../foo.ts` 旁边的 `__tests__/foo.test.ts` 新建文件。
2. `import { ... } from '../foo'`。
3. 用 `describe` 包一下被测函数名。
4. 写 1 个 `it` happy path。
5. 写 1 个 `it` edge case（空、null、超大输入、负数等）。
6. `pnpm test src/.../foo` 通过。
7. 提交：`test(<scope>): cover ...` conventional commit。

## 常见问题

### 本地通过但 CI 失败

跑 `pnpm test` 全量。某些测试相互污染（共享 store 没重置），全量才暴露。

### Snapshot 大爆炸

不要在 component test 写大段 `toMatchSnapshot()`。一旦截图变，diff 看
不出哪里改。改用语义断言。

### `vi.useFakeTimers()` 忘记还原

`afterEach(() => vi.useRealTimers())` 否则下个测试也假的。

### 跨测试共享 store

```ts
beforeEach(() => mapStore.setState({ entities: new Map() }));
```

每个测试自己造数据，独立。

### 测 implementation 而非 behavior

测 "我调用了 internalFunction" 是脆性测试。重构 implementation 时坏。
测 "输入 X 输出 Y" 才稳定。

## 相关源码 (Source links)

- [`src/hooks/__tests__/undoCancel.test.ts`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/src/hooks/__tests__/undoCancel.test.ts)
- [`src/hooks/__tests__/clickDedup.test.ts`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/src/hooks/__tests__/clickDedup.test.ts)
- [Vitest 文档](https://vitest.dev/)
- [`vite.config.ts`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/vite.config.ts) — vitest 配置

## 进阶 (Advanced)

### Fuzzing

部分几何函数用 [fast-check](https://fast-check.dev/)：

```ts
import fc from 'fast-check';
it('polyline length is non-negative', () => {
  fc.assert(
    fc.property(fc.array(fc.tuple(fc.float(), fc.float()), { minLength: 2 }), (pts) => {
      expect(polylineLength(pts)).toBeGreaterThanOrEqual(0);
    }),
  );
});
```

未启用，建议作为 P3 引入。

### Benchmark 与单测分离

`*.bench.ts` 用 `bench()`，`*.test.ts` 用 `it()`。`pnpm test` 不跑 bench。
详见 [基准测试](./benchmarking)。

::: tip 一句话
**测确定的、测过 bug 的、测公共契约的**。私有实现细节让重构去拆。
:::
