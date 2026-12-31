---
title: 调试地图管线
description: DevTools、source maps、worker 调试、maplibre debug=true、FSM inspector、log channels。
---

# 调试地图管线

地图管线 = mapStore → entityOps → spatial.worker → maplibre cold layer →
渲染。任何一环异常都会出现 "实体在数据里但没显示"、"FPS 跳水" 等症状。
本章提供一套系统化排查方法。

::: tip 调试金字塔

1. **数据**（mapStore） —— 实体是否存在？
2. **Worker** —— SYNC 是否成功？hit-test 是否执行？
3. **MapLibre** —— source 是否更新？feature 是否进入 layer？
4. **FSM** —— 当前 state 是否符合预期？
5. **React** —— 组件 render 次数是否异常？

按顺序逐层排查，避免跳步。
:::

## 调试链路全景

```mermaid
sequenceDiagram
    participant UI
    participant Store as mapStore
    participant Bridge as spatialBridge
    participant Worker as spatial.worker
    participant Map as MapLibre

    UI->>Store: addEntity()
    Store-->>UI: subscribe 触发
    UI->>Bridge: requestSync(entities)
    Bridge->>Worker: postMessage SYNC
    Worker-->>Bridge: COLD_READY
    Bridge->>Map: source.setData(fc)
    Map-->>UI: 渲染
```

## 1. 浏览器 DevTools 基础配置

### Source Maps

`vite.config.ts` 默认开启 dev sourcemaps。验证方式：

```bash
pnpm dev
# 打开 DevTools → Sources → 应能看到 .ts/.tsx 文件而不是 .js
```

production build 默认 **不** 生成 sourcemap，避免源码泄漏。如需排查
production 构建，可临时开启：

```ts
// vite.config.ts
build: {
  sourcemap: true;
}
```

### React DevTools

安装 React DevTools 浏览器扩展。重点看：

- **Components 面板**：选中组件，看 props 和 hooks state。
- **Profiler 面板**：录一段交互，看哪个组件 re-render 多了。

::: warning re-render 不一定是性能问题
React 重渲染开销通常很小，真正的瓶颈多在 maplibre 重绘。应先使用
maplibre debug 模式确认 GPU 路径，再检查 React。
:::

### MapLibre debug=true

```ts
// src/features/map/components/MapCanvas.tsx
const map = new maplibregl.Map({
  // ...
  debug: import.meta.env.DEV,
});
```

或运行时切换：

```js
// DevTools console
window.__map.showTileBoundaries = true;
window.__map.showCollisionBoxes = true;
window.__map.showOverdrawInspector = true;
```

`showOverdrawInspector` 中亮红区域表示重绘集中，通常对应性能瓶颈。

## 2. 看 mapStore

```js
// DevTools console
const s = window.__mapStore.getState();
console.log('entity count:', s.entities.size);
console.log(
  'first lane:',
  [...s.entities.values()].find((e) => e.entityType === 'lane'),
);
```

::: tip 暴露 store 给 console
`src/store/mapStore.ts` 在 `import.meta.env.DEV` 下挂到 `window.__mapStore`，
production 自动剥离。
:::

### 验证 zundo 历史

```js
const tmp = window.__mapStore.temporal.getState();
console.log('past:', tmp.pastStates.length, 'future:', tmp.futureStates.length);
```

`pastStates.length` 不增长表示 mutation 未被记录（可能使用了 `setState`
而非 `produce`）。

## 3. Worker 调试

### Chrome DevTools

DevTools → Sources → Threads 面板会列出 worker 线程。点进去能下断点、看
console。

### console 跨线程

worker 中的 `console.log` 出现在 worker 自己的 console group 中，可通过
顶部下拉框切换线程。

### postMessage 监控

```js
const original = window.__spatialWorker.postMessage.bind(window.__spatialWorker);
window.__spatialWorker.postMessage = (msg) => {
  console.log('TX', msg.type, msg);
  original(msg);
};
window.__spatialWorker.addEventListener('message', (ev) =>
  console.log('RX', ev.data.type, ev.data),
);
```

::: warning 不要用 `JSON.stringify(msg)` 输出长消息
1k entity 的 SYNC 字符串化后可达数 MB，会导致 DevTools 卡顿。只输出
`msg.type` 即可。
:::

### Worker 不响应

按顺序排查：

1. **Worker 加载失败？** 在 Network 面板查看 `*.worker.js` 状态。
2. **Worker 抛异常？** `worker.onerror` 应在 bridge 中记录日志。
3. **消息名拼错？** 在 worker `onmessage` switch 的 default 分支中输出 warn。
4. **死循环？** 使用 Performance 面板录制，worker thread 100% CPU 表示死循环。

## 4. MapLibre 内部状态

```js
// 当前所有 source
window.__map.getStyle().sources;

// cold source 的 GeoJSON
window.__map.getSource('cold').serialize();

// 当前所有 layer
window.__map.getStyle().layers.map((l) => l.id);

// 某个 lane 的 feature
window.__map.querySourceFeatures('cold', { filter: ['==', 'id', 'lane_xxx'] });
```

### "feature 在 source 里但没渲染"

通常是 layer filter 不匹配。检查 `properties.kind` 拼写、layer 顺序
（被遮挡）、`paint.fill-opacity` 是否为 0。

### "缩放级别看不见"

受 layer `minzoom` / `maxzoom` 限制。通过 `window.__map.getZoom()` 查看当前级别。

## 5. FSM Inspector

XState 5 提供了 `@statelyai/inspect`：

```ts
// src/core/fsm/editorMachine.ts
import { createBrowserInspector } from '@statelyai/inspect';
const { inspect } = createBrowserInspector({ autoStart: import.meta.env.DEV });

export const editorActor = createActor(editorMachine, { inspect }).start();
```

打开 https://stately.ai/registry/inspect 可查看实时 FSM transitions。

### 命令行查看当前状态

```js
window.__editorActor.getSnapshot().value;
window.__editorActor.getSnapshot().context;
```

## 6. 日志与断点

开发环境通过以下方式定位问题：

- 在关键路径使用 `console.warn` / `console.error`（ESLint 允许 warn 与 error）。
- 在 Chrome DevTools 中使用条件断点、logpoint 或 `debugger` 语句，无需修改源码。
- 通过 Sources 面板直接对 `.ts` / `.tsx` 源文件下断点。

| 关注点              | 建议位置                            |
| ------------------- | ----------------------------------- |
| FSM transitions     | `src/core/fsm/editorMachine.ts`     |
| spatial worker SYNC | `src/core/workers/spatialBridge.ts` |
| 键盘事件匹配        | `src/hooks/useActionDispatcher.ts`  |
| cold source setData | `src/hooks/useColdLayer.ts`         |
| overlap 推导        | `src/core/workers/overlapBridge.ts` |
| apollo 导入导出     | `src/io/proto/`                     |

::: tip 保持生产环境安静
`console.log` 仅用于本地调试，不要提交到生产代码。
:::

## 7. Electron 调试

```bash
pnpm electron:dev
```

主进程：在终端查看 `console.log`。
渲染进程：与 Web 版本一致，使用 DevTools（macOS `Cmd+Opt+I`，Windows/Linux
`Ctrl+Shift+I`）。

主进程加断点：

```bash
# 启动时
electron --inspect=5858 .
# Chrome 打开 chrome://inspect → Configure → 加 localhost:5858
```

## 8. 性能 profiling

### 录帧

在 DevTools → Performance 中录制 5 秒，执行复现路径。

关注：

- **Main thread 长任务**（红条）—— 大于 16ms 必须修。
- **Layout shift / forced reflow** —— 通常是 React + maplibre style 变更
  顺序不对。
- **Worker 线程**（最下方 swimlane）—— SYNC 时间不应阻塞主线程。

### Vitest bench

无法复现卡顿但需要检测回归时：

```bash
pnpm bench
node scripts/check-bench-budget.mjs bench-results.json
```

详见 [基准测试](../contributing/benchmarking)。

## 修改的文件 (Files modified)

调试本身不修改文件，常见临时改动如下：

| 文件                                        | 改动               |
| ------------------------------------------- | ------------------ |
| `vite.config.ts`                            | 临时打开 sourcemap |
| `src/features/map/components/MapCanvas.tsx` | `debug: true`      |
| `src/core/workers/spatialBridge.ts`         | 临时加日志         |

## 常见症状速查

| 症状                 | 第一步排查                             |
| -------------------- | -------------------------------------- |
| 实体没出现           | mapStore 数据 → cold source feature    |
| 撤销后崩溃           | FSM 是否收到 CANCEL                    |
| Pan 卡顿             | maplibre debug overdraw inspector      |
| Worker 不响应        | Network 面板 + worker.onerror          |
| 快捷键无效           | 检查 `useActionDispatcher` 匹配逻辑    |
| 导出 proto 字段空    | proto2 optional 是否显式 set           |
| 导入后文本框为空     | inspector schema read adapter          |
| FPS 在 1k 实体后骤降 | RAF 合并是否生效（看 worker 调用频率） |

## 相关源码 (Source links)

- [`src/store/mapStore.ts`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/src/store/mapStore.ts)
- [`src/hooks/useActionDispatcher.ts`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/src/hooks/useActionDispatcher.ts)
- [`src/features/map/components/MapCanvas.tsx`](https://github.com/SakuraPuare/apollo-map-studio/blob/main/src/features/map/components/MapCanvas.tsx)
- [Architecture: Cold Layer Pipeline](../architecture/cold-layer)

::: danger 不要在 production 保留 console.log
ESLint 已配置 `no-console: warn (allow: warn,error)`。生产环境需要记录线索时，
使用 `console.warn` / `console.error`，避免使用 `console.log`。
:::
