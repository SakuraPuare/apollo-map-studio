---
title: io / apollo-io-bridge
description: src/io/apolloIOBridge.ts — 主线程到 apolloIO.worker 的 Promise 网关（导入/导出/投影提示/取消/超时）
---

# io / apollo-io-bridge

`src/io/apolloIOBridge.ts` 是主线程到 `apolloIO.worker` 的 Promise 网关。它把 `apolloIOProtocol` 的消息往返封装为 Promise 方法，处理超时、worker 错误重启、实体分块、`NEEDS_PROJECTION` 提示串行化与 `ACK_IMPORT` 缓存确认。

## 公开 API

```ts
export interface ApolloImportWorkerResult {
  info: ApolloMapImportInfo;
  header: ApolloMapHeader | null;
  bounds: ApolloMapBounds | null;
  entities: MapEntity[];
  stats: ApolloImportStats;
}

export interface ApolloExportOptions {
  baseMapSource?: ApolloExportBaseMapSource;
  variant?: ApolloExportVariant;
  header?: ApolloMapHeader | null;
  includeEditorMeta?: boolean;
}

export class ApolloIOBridge {
  constructor(createWorker?: () => ApolloIOWorkerPort, projectionPrompt?: ProjectionPrompt);

  importBin(
    filename: string,
    bytes: Uint8Array,
    onProgress?: (progress: ApolloIOProgress) => void,
  ): Promise<ApolloImportWorkerResult>;

  importText(
    filename: string,
    bytes: Uint8Array,
    onProgress?: (progress: ApolloIOProgress) => void,
  ): Promise<ApolloImportWorkerResult>;

  exportBin(
    entities: MapEntity[],
    projString: string,
    onProgress?: (progress: ApolloIOProgress) => void,
    options?: ApolloExportOptions,
  ): Promise<Uint8Array>;

  exportText(
    entities: MapEntity[],
    projString: string,
    onProgress?: (progress: ApolloIOProgress) => void,
    options?: ApolloExportOptions,
  ): Promise<Uint8Array>;

  clear(): Promise<void>;
}

export type ProjectionPrompt = (suggestion?: ApolloProjectionSuggestion) => Promise<string | null>;
export function setDefaultProjectionPrompt(prompt: ProjectionPrompt): void;

export const apolloIOBridge: ApolloIOBridge; // 模块单例
```

`onProgress` 回调收到 `ApolloIOProgress`，调用方可直接转给 `taskProgressStore.updateTask`。

## 依赖注入端口

- **`ApolloIOWorkerPort`**：`{ onmessage, onerror, postMessage(request, transfer?), terminate() }`。默认工厂通过 `new Worker(new URL('./apolloIO.worker.ts', import.meta.url), { type: 'module' })` 创建。
- **`ProjectionPrompt`**：`(suggestion?: ApolloProjectionSuggestion) => Promise<string | null>`。bridge 本身不依赖任何 store 或对话框；应用层在 `src/application/mapIO.ts` 中调用 `setDefaultProjectionPrompt` 把提示接到 `useProjDialogStore.request({ purpose: 'import', ... })`。测试可向构造函数注入自定义 prompt。

## 内部状态与请求生命周期

```ts
type PendingEntry =
  | { kind: 'import'; resolve; reject; timer; onProgress?; entities: MapEntity[] }
  | { kind: 'exportBin'; resolve; reject; timer; onProgress? }
  | { kind: 'exportText'; resolve; reject; timer; onProgress? }
  | { kind: 'clear'; resolve; reject; timer; onProgress? };
```

- `pending: Map<requestId, PendingEntry>` 管理 in-flight 请求；
- `counter` 生成 `${prefix}_${++counter}` 形式的 requestId（`import_` / `export_` / `clear_`）；
- `worker` 延迟创建（首次 `post` 时 `ensureWorker()`）；worker `onerror` 会释放 worker 并 reject 全部 pending；
- `projectionPromptQueue` 串行化投影提示；`projectionPromptCancelers` 允许取消正在等待的提示。

## 导入流程

```ts
importBin(filename, bytes, onProgress):
  requestId = nextRequestId('import')
  register(requestId, { kind: 'import', resolve, reject, onProgress, entities: [] })
  post({ type: 'IMPORT_BIN', requestId, filename, bytes }, [bytes.buffer])
```

- 第二个参数是 `Transferable[]`，把 `bytes.buffer` 移交给 worker，避免拷贝；
- worker 通过 `IMPORT_ENTITIES_CHUNK × N` 流式返回实体；bridge 累积到 `entry.entities` 并上报接收进度（0.9 → 0.95）；
- 收到 `IMPORT_RESULT` 时，bridge 先向 worker 发送 `ACK_IMPORT`（建立导出缓存），再 `takePending` 并 resolve `{ info, header, bounds, entities, stats }`；
- `NEEDS_PROJECTION` 由 `handleProjectionRequest` 串行处理：调用 `projectionPrompt(suggestion)`；结果 `null` 时使用 `suggestion?.projString ?? UTM_PRESETS.beijing`；随后发送 `RESOLVE_PROJECTION`。等待期间请求被取消或 pending 被移除时不再发送回复。

## 导出流程

```ts
exportBin(entities, projString, onProgress, options):
  requestId = nextRequestId('export')
  post({
    type: 'BEGIN_EXPORT',
    requestId,
    format: 'bin',
    projString,
    total: entities.length,
    baseMapSource: options.baseMapSource,
    variant: options.variant,
    header: options.header,
    includeEditorMeta: options.includeEditorMeta,
  })
  for chunk of entities (size 2000):
    post({ type: 'EXPORT_ENTITIES_CHUNK', requestId, entities: chunk, offset, total })
    onProgress(...) // 0.02..0.10
    await yieldToMain()
  post({ type: 'FINISH_EXPORT', requestId })
  ← EXPORT_BIN_RESULT / EXPORT_TEXT_RESULT { bytes }
```

- `EXPORT_ENTITY_CHUNK_SIZE = 2_000`；
- `yieldToMain` 使用 `setTimeout(0)` 让出事件循环，避免大图序列化阻塞主线程；
- 导出过程失败（`post` 抛错、`assertPending` 失败）时通过 `rejectPending` 结束请求；
- `options` 全部透传到 `BEGIN_EXPORT`；`header` 是由 `pickEditableHeaderPatch` 生成的编辑补丁（缓存导入图补丁不含 projection/bounds；空白/created 补丁可携带 projection 与有限 bounds）；`includeEditorMeta` 只在显式 `false` 时改变 worker 行为。

## 超时、取消与清理

- `register` 设置 `DEFAULT_TIMEOUT_MS = 10 * 60_000`（10 分钟）定时器，超时 reject `Apollo IO request timed out after 600000ms`；
- 任何终态（resolve / reject / 超时 / `ERROR`）都会清理定时器、删除 pending 并取消该请求的投影提示；
- `clear()` 发送 `CLEAR` 并等待 `CLEARED`；worker 清空缓存并取消所有活动请求，bridge 同时 reject 非 clear 的 pending 请求；
- 意外响应类型（如导出请求收到 `IMPORT_RESULT`）会以 `Unexpected Apollo IO response …` reject。

## 相关页面

- [io/apollo-io-protocol](./apollo-io-protocol.md)
- [io/map-io](./map-io.md)
- [Import / Apollo Base Map](../import-parse-base-map.md)
- [Export / Base Map](../export-base-map.md)
- [ProjPickerDialog](../components/proj-picker-dialog.md)
- [projDialogStore](../store/proj-dialog-store.md)
