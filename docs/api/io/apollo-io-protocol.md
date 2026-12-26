---
title: io / apollo-io-protocol
description: src/io/apolloIOProtocol.ts — apolloIO worker IPC 消息契约（导入、投影解析、导出变体、取消与缓存确认）
---

# io / apollo-io-protocol

`src/io/apolloIOProtocol.ts` 是 apolloIO worker 的 IPC 契约。它定义 `ApolloIORequest`（主线程 → worker）与 `ApolloIOResponse`（worker → 主线程）两组 discriminated union，使 bridge 与 worker 双方都能被 TypeScript 穷尽检查。

## 基础类型

```ts
export interface ApolloIOProgress extends ProgressDetails {
  label: string;
  detail?: string;
  progress: number | null; // 0..1，null 表示 indeterminate
}

export interface ApolloImportStats {
  decodeMs: number;
  projectMs: number;
  bridgeMs: number;
  topologyMs: number; // 导入阶段不重算拓扑，固定 0
  overlapMs: number; // 导入阶段不重算 overlap，固定 0
  totalMs: number;
}

export type ApolloExportFormat = 'bin' | 'txt';
export type ApolloExportBaseMapSource = 'cached' | 'blank';
export type ApolloExportVariant = 'base' | 'sim' | 'routing';

export type ApolloProjectionSuggestionReason = 'local-coordinates' | 'utm-default';

export interface ApolloProjectionSuggestion {
  projString: string;
  reason: ApolloProjectionSuggestionReason;
}
```

`ProgressDetails` 来自 `@/types/progress`，可带 `stage` / `processed` / `total` / `unit` 等可选进度明细字段。

## Request 集合（main → worker）

```ts
export type ApolloIORequest =
  | { type: 'IMPORT_BIN'; requestId: string; filename: string; bytes: Uint8Array }
  | { type: 'IMPORT_TEXT'; requestId: string; filename: string; bytes: Uint8Array }
  | { type: 'ACK_IMPORT'; requestId: string }
  | { type: 'CANCEL_IMPORT'; requestId: string }
  | { type: 'RESOLVE_PROJECTION'; requestId: string; projString: string }
  | { type: 'CANCEL_PROJECTION'; requestId: string }
  | {
      type: 'BEGIN_EXPORT';
      requestId: string;
      format: ApolloExportFormat;
      projString: string;
      total: number;
      baseMapSource?: ApolloExportBaseMapSource;
      variant?: ApolloExportVariant;
      header?: ApolloMapHeader | null;
      includeEditorMeta?: boolean;
    }
  | {
      type: 'EXPORT_ENTITIES_CHUNK';
      requestId: string;
      entities: MapEntity[];
      offset: number;
      total: number;
    }
  | { type: 'FINISH_EXPORT'; requestId: string }
  | { type: 'CANCEL_EXPORT'; requestId: string }
  | { type: 'CLEAR'; requestId: string };
```

`BEGIN_EXPORT` 的选项语义：

| 字段                | 默认值     | 说明                                                                                                                       |
| ------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------- |
| `baseMapSource`     | `'cached'` | `cached` 使用导入缓存 raw map；`blank` 使用空白 Apollo Map                                                                 |
| `variant`           | `'base'`   | `base` / `sim` / `routing`                                                                                                 |
| `header`            | —          | `pickEditableHeaderPatch` 生成的 Header 补丁；缓存导入图补丁仅含文本字段，空白/created 补丁可携带 projection 与有限 bounds |
| `includeEditorMeta` | `true`     | `false` 时删除导出 map 的 `editor_meta` 且不写实体来源                                                                     |

## Response 集合（worker → main）

```ts
export type ApolloIOResponse =
  | { type: 'PROGRESS'; requestId: string; progress: ApolloIOProgress }
  | {
      type: 'NEEDS_PROJECTION';
      requestId: string;
      suggestion?: ApolloProjectionSuggestion;
    }
  | {
      type: 'IMPORT_ENTITIES_CHUNK';
      requestId: string;
      entities: MapEntity[];
      offset: number;
      total: number;
    }
  | {
      type: 'IMPORT_RESULT';
      requestId: string;
      info: ApolloMapImportInfo;
      header: ApolloMapHeader | null;
      bounds: ApolloMapBounds | null;
      stats: ApolloImportStats;
    }
  | { type: 'EXPORT_BIN_RESULT'; requestId: string; bytes: Uint8Array }
  | { type: 'EXPORT_TEXT_RESULT'; requestId: string; bytes: Uint8Array }
  | { type: 'CLEARED'; requestId: string }
  | { type: 'ERROR'; requestId: string; message: string; stack?: string };
```

## 消息状态机

```mermaid
stateDiagram-v2
  [*] --> Import: IMPORT_BIN / IMPORT_TEXT
  Import --> NeedsProj: NEEDS_PROJECTION (header 缺投影)
  NeedsProj --> Import: RESOLVE_PROJECTION
  NeedsProj --> Import: CANCEL_PROJECTION / CANCEL_IMPORT
  Import --> Stream: IMPORT_ENTITIES_CHUNK × N
  Stream --> Done: IMPORT_RESULT
  Done --> Cached: ACK_IMPORT (bridge 自动发送)
  Cached --> [*]

  [*] --> Begin: BEGIN_EXPORT
  Begin --> Streaming: EXPORT_ENTITIES_CHUNK × N
  Streaming --> Finish: FINISH_EXPORT
  Finish --> Result: EXPORT_BIN_RESULT / EXPORT_TEXT_RESULT
  Result --> [*]
  Begin --> Cancelled: CANCEL_EXPORT / CLEAR

  [*] --> ClearStart: CLEAR
  ClearStart --> ClearDone: CLEARED
  ClearDone --> [*]
```

任何请求处理异常都会发送 `ERROR`（带 `message` 与可选 `stack`）。

## 关键语义

- `requestId` 由主线程 bridge 生成并保证唯一；worker 所有响应必须回显同一 id。
- `IMPORT_BIN / IMPORT_TEXT` 的 `bytes.buffer` 以 transferable 移交；worker 持有后主线程不可读。
- `EXPORT_BIN_RESULT / EXPORT_TEXT_RESULT` 的 `bytes` 以 transferable 返回。
- `IMPORT_ENTITIES_CHUNK` 的实体经 structuredClone 跨边界，worker 后续修改不会反映到主线程。
- `ACK_IMPORT` 仅在收到 `IMPORT_RESULT` 后发送，worker 将 lon/lat raw map 缓存为 `cached` 底图并保存导入投影状态；`CLEAR` 清空缓存并取消所有活动导入/导出/投影请求。
- `CANCEL_IMPORT` / `CANCEL_PROJECTION` / `CANCEL_EXPORT` 使对应请求以取消错误结束；`CANCEL_IMPORT` 在等待投影时也会取消投影等待。
- `NEEDS_PROJECTION` 可携带 worker 的默认投影建议（local ENU 或 UTM 默认）；bridge 在提示取消时使用该建议或 `UTM_PRESETS.beijing` 兜底。
- `variant` 为 `sim` / `routing` 时，`format` 决定派生输出编码为 bin 还是 txt（routing 支持两者；sim 导出入口只走 bin）。

## 相关页面

- [io/apollo-io-bridge](./apollo-io-bridge.md)
- [io/map-io](./map-io.md)
- [Import / Apollo Base Map](../import-parse-base-map.md)
- [Export / Base Map](../export-base-map.md)
- [Export / Sim Map](../export-sim-map.md)
- [Export / Routing Map](../export-routing-map.md)
- [io/header-patch](./header-patch.md)
