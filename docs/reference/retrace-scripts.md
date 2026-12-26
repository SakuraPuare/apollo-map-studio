---
title: retrace 脚本参考
description: 'record-exact-videos.mjs、convert-retrace-media.mjs、build-retrace-gallery.mjs 的参数、环境变量、选择与续跑、录制布局、ffmpeg/libwebp_anim 要求、输出布局与示例。'
---

# retrace 脚本参考

本页汇总精确复刻录屏与画廊流水线的三个 Node 脚本。它们串联为：

```text
scripts/record-exact-videos.mjs   →  .tmp/retrace-videos-raw/<op>/<op>.webm + <op>.json + manifest.json
scripts/convert-retrace-media.mjs →  docs/public/retrace-media/<op>.webp + <op>.json
scripts/build-retrace-gallery.mjs →  docs/guide/retrace-gallery.md
```

`package.json` 中对应别名：

| pnpm 脚本              | 实际命令                                   |
| ---------------------- | ------------------------------------------ |
| `pnpm media:retrace`   | `node scripts/convert-retrace-media.mjs`   |
| `pnpm gallery:retrace` | `node scripts/build-retrace-gallery.mjs`   |
| （无别名）             | `node scripts/record-exact-videos.mjs ...` |

> `pnpm record:videos` 指向旧版代表性录制脚本 `scripts/record-retrace-videos.mjs`（输出
> `.tmp/retrace-videos/`），与全量精确复刻的 `record-exact-videos.mjs`（输出
> `.tmp/retrace-videos-raw/`）不是同一条流水线。旧版说明见
> [操作录屏（每个操作一段视频）](../guide/operation-videos.md)。

## 1. `scripts/record-exact-videos.mjs`

录制每个精确复刻操作的 Playwright WebM 视频：

- **地图**：空白工作区真实鼠标绘制几何（含退化 lane 兜底与拒绝重试）→ Toolbox 批量实体属性
  → Metadata 表单 header/projection/bounds（关闭 `Include editor metadata`）→
  `File → Export Apollo Map (.txt)`。
- **场景**：空白工作区 `File → New Scenario` → 画布工具 + Inspector 编写 ego/障碍物/信号灯
  → `ScenarioPropertiesEditor` 表单树补齐元数据、扩展区块与逐字段 JSON → `File → Export Scenario`
  → 语义 / raw extras / 完整 JSON 比对。

实际 Playwright 测例在 `tests/e2e/record-exact.spec.ts`，本脚本负责选择操作、准备/复用预览
服务器、注入环境变量、汇总 `manifest.json`。

### 1.1 参数与默认值

| 参数                             | 默认值                     | 说明                                                                                                                                                                                                                                                               |
| -------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `--maps <all\|names\|none>`      | 两个选择参数都未传时 `all` | 地图名（逗号或空白分隔，可带 `map-` 前缀）；`all` = 地图 recipe manifest（`tests/e2e/fixtures/draw-recipes/maps/manifest.json`）中列出的地图（解析为 `ALL_MAP_NAMES`）；显式名称额外接受目标目录同时存在 `draw.json`、`attributes.json` 与 `base_map.txt` 的地图。 |
| `--scenarios <all\|names\|none>` | 两个选择参数都未传时 `all` | 场景 recipe 名（逗号或空白分隔，可带 `scenario-` 前缀）；`all` = manifest 中全部场景。                                                                                                                                                                             |
| `--out <dir>`                    | `.tmp/retrace-videos-raw`  | 输出根目录，相对仓库根解析（也接受绝对路径）。                                                                                                                                                                                                                     |
| `--port <n>`                     | `4173`                     | 未指定 base URL 时的预览端口，整数 1–65535。                                                                                                                                                                                                                       |
| `--base-url <url>`               | 无                         | 复用已运行服务器；未传时读取环境变量 `PLAYWRIGHT_BASE_URL`，否则使用 `http://127.0.0.1:<port>`。                                                                                                                                                                   |
| `--workers <n>`                  | `1`                        | Playwright 并行 worker 数，整数 1–64（操作彼此独立，可并行）。                                                                                                                                                                                                     |
| `--resume`                       | `false`                    | 跳过 WebM 已存在的操作（写入 `RECORD_EXACT_RESUME=1`）。                                                                                                                                                                                                           |
| `--build`                        | `false`                    | 自动启动预览前先执行 `pnpm build:web`。                                                                                                                                                                                                                            |
| `--reporter <name>`              | `line`                     | 传给 Playwright 的 reporter。                                                                                                                                                                                                                                      |
| `--list`                         | `false`                    | 打印可用地图（标注 `[target missing]`）与场景清单后直接退出。                                                                                                                                                                                                      |
| `--help`, `-h`                   | `false`                    | 打印用法。                                                                                                                                                                                                                                                         |

选择规则：

- 只传 `--maps ...` 时，场景自动为 `none`；只传 `--scenarios ...` 时，地图自动为 `none`；两者都
  不传才是双 `all`。
- 列表值按 `[,\s]+` 切分并去空；`none` 表示不执行该类；未知地图/场景名在启动 Playwright 前
  直接报错。
- 地图 token 去重后，若显式传入的名称属于地图 manifest 之一，或目标目录同时存在 `draw.json`、
  `attributes.json` 与 `base_map.txt`，则接受；`all` 展开为 manifest 中列出的全部地图。
- 场景名来自 manifest：优先 `tests/e2e/fixtures/draw-recipes/scenarios/manifest.json`，否则
  `.tmp/draw-recipes/scenarios/manifest.json`；两者都没有时扫描 fixture 目录的 `*.json` 文件名。
- `--list` 中的 `[target missing]` 表示该地图尚未同时具备 `draw.json`、`attributes.json` 与
  `base_map.txt`（录制时会被跳过）。

### 1.2 服务器与运行环境

1. 若传了 `--base-url` 或环境变量 `PLAYWRIGHT_BASE_URL`：先 `fetch` 探活（`status < 500`），
   不可达则报错。
2. 否则探测 `http://127.0.0.1:<port>`：已响应则复用并打印 `reusing preview server`。
3. 未响应时：若 `--build` 先跑 `pnpm build:web`；要求 `dist/index.html` 存在；随后启动
   `vite preview --host 127.0.0.1 --port <port> --strictPort --bypass-lock`（优先
   `node_modules/.bin/vite`，否则 `pnpm exec vite`），最多等待 30 s 探活，脚本退出时发送
   `SIGTERM`。

传给 Playwright 的环境变量：

| 变量                     | 值                                                              |
| ------------------------ | --------------------------------------------------------------- |
| `RECORD_EXACT`           | 固定 `1`（spec 未设置时全部 test 被 skip）。                    |
| `RECORD_EXACT_OUT`       | `--out` 解析后的绝对路径。                                      |
| `RECORD_EXACT_MAPS`      | `all`（选择含 `all`）、`none`（未选地图）或逗号分隔的地图列表。 |
| `RECORD_EXACT_SCENARIOS` | `all`、`none` 或逗号分隔的场景列表。                            |
| `RECORD_EXACT_RESUME`    | `--resume` 时为 `1`，否则删除。                                 |
| `PLAYWRIGHT_BASE_URL`    | 实际使用的服务器 URL。                                          |

Playwright 调用形态：

```bash
<playwright> test tests/e2e/record-exact.spec.ts \
  --project=chromium --workers=<N> --retries=0 \
  --output=.tmp/playwright-exact-results/<runId> \
  --reporter=<name>
```

`runId` = UTC 时间戳前 14 位（`YYYYMMDDHHmmss`）+ `-<pid>`，保证并发运行不互相清空输出。
成功时删除该 `.tmp/playwright-exact-results/<runId>`；失败时保留并返回 Playwright 退出码
（缺省 1）。

### 1.3 选择与续跑语义

- `--resume` 下，spec 在测试定义阶段对 `<out>/<op>/<op>.webm` 已存在的操作注册 skip；
  脚本最后重新统计已存在 WebM。若 Playwright 通过但该次运行没有新视频：`--resume` 且已有视频时打印
  `resume: N/M video(s) already exist.` 并返回 `0`；否则打印 `no videos were produced` 并返回 `1`。
- `--resume` 之外不会跳过已有视频，重新录制会覆盖同名操作目录。
- 选中地图缺少目标（`draw.json` / `base_map.txt` / `attributes.json`）时 spec 跳过该操作；脚本
  成功退出后会提示没有视频的操作数量。`--list` 会在名字后标 `[target missing]`。
- 若 Playwright 退出非 0，脚本仍会扫描并写 `manifest.json`（`lastRun.exitCode` 记录失败），
  并返回原退出码。

### 1.4 录制布局与相机

- **避免重复导航**：录制 spec 不重复调用导航/初始化；地图分支直接调用
  `runExactMapRetrace`（内部执行 `installBlankDrawInit` → `openBlankWorkspace` →
  `prepareRecordingView`），场景分支只执行 `installScenarioInit` 后调用
  `authorScenarioFromRecipe`（`openBlankScenarioWorkspace` 内部打开空白工作区并创建场景）。
- **左侧栏折叠与汇总断言**：`openBlankWorkspace` 在 `RECORD_EXACT=1` 时调用
  `prepareRecordingView`（通过 View 菜单关闭 `workspace-panel-sidebar`，幂等）；
  `openBlankScenarioWorkspace` 对依赖侧栏的标题/汇总断言做可见性门控，
  `assertSummaryContains` 在侧栏隐藏时跳过；导出前再次折叠侧栏，保证视频画面以地图为主。
  侧栏隐藏时最终的障碍物/信号灯数量通过 live raw bridge 复核。
- **相机跟随当前实体**：`drawGeometryFast` 在 `recordingView` 模式下对每个实体执行
  `fitBounds(bbox + 15% padding, { padding: 120, animate: false, maxZoom: 20 })`，始终把当前
  实体置于视野中心并保留周边上下文；非录制测试只在实体离屏或跨度过大/过小时取景。
- **视频规格**：Playwright `video: { mode: 'on', size: { width: 960, height: 600 } }`；spec 启用
  `mode: 'parallel'`；地图操作超时 24 h，场景操作超时 1 h。持久化在 fixture teardown 进行：
  除非测试被 skip，即使失败也会保存已录 WebM 与 `status: "failed"`、`error` 消息。
- **操作步骤**：`ExactRecordingSession.step()` 记录关键阶段（准备录制视图、绘制/属性/header/导出
  进度、场景创建/ego/障碍物/信号灯/表单树/导出/diff 验证）。

### 1.5 输出布局与 manifest

```text
<out>/
  manifest.json
  map-<mapName>/
    map-<mapName>.webm        # 960×600 Playwright WebM（VP9）
    map-<mapName>.json        # 该操作元数据
  scenario-<recipeName>/
    scenario-<recipeName>.webm
    scenario-<recipeName>.json
```

每个操作元数据 JSON 字段：

| 字段                      | 说明                                                                                                                                                                                                                                                                                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `name` / `kind` / `title` | 操作名（`map-...` / `scenario-...`）、类型（`map` / `scenario`）、标题。                                                                                                                                                                                                                                                             |
| `map` / `scenario`        | 地图名或场景 recipe 名，另一侧为 `null`。                                                                                                                                                                                                                                                                                            |
| `status`                  | `completed`（测试 passed 且无 errorMessage）或 `failed` / 其他 Playwright 状态。                                                                                                                                                                                                                                                     |
| `durationMs`              | 从 `beginRecording` 到 teardown 的墙钟耗时。                                                                                                                                                                                                                                                                                         |
| `steps`                   | 操作进度行（地图：准备录制视图、绘制进度、派生 Overlap 清理、属性批次、header、导出；场景：安装 init、准备录制视图、创建/ego/障碍物/信号灯/表单树、导出、diff 验证）。                                                                                                                                                               |
| `recipe`                  | 地图：`lanes / drawableLanes / degenerateLanes / roads / polygons / lines / projection / counts`；场景：`format / map / projection / obstacles / trafficLights / events / trajectoryVertices / waypoints / counts`。                                                                                                                 |
| `export`                  | 地图：`{ path, filename, bytes }`（draw-only 时为 `null`）；场景：`{ filename, bytes }`。                                                                                                                                                                                                                                            |
| `diff`                    | 地图为 `null`；场景为 `{ counts: { semanticDiffs, rawExtraDiffs, jsonDiffs, authoredModelDiffs }, details: {...} }`。                                                                                                                                                                                                                |
| `result`                  | 地图：`passed / drawn / drawable / targetCounts / degenerateLanes / skippedDegenerate / fallbacks / retried / skippedUnsupported / skippedRejected / timings / entityCount / statusText / statusFilename / screenshot / exportPath / exportBytes`；场景：`counts / timings / placementErrors / maxPlacementErrorMeters / exported`。 |
| `error`                   | 失败消息或 `null`。                                                                                                                                                                                                                                                                                                                  |
| `video`                   | `{ file, bytes, width: 960, height: 600, contentType: 'video/webm' }`。                                                                                                                                                                                                                                                              |
| `recordedAt` / `baseURL`  | ISO 开始时间与服务器 URL。                                                                                                                                                                                                                                                                                                           |

根 `manifest.json` 由扫描输出根下所有含 `<name>.webm` 的子目录生成：

```json
{
  "generatedAt": "…",
  "root": "<out 绝对路径>",
  "lastRun": {
    "runId": "…",
    "baseURL": "http://127.0.0.1:4173",
    "startedAt": "…",
    "finishedAt": "…",
    "exitCode": 0,
    "selection": {
      "maps": "all",
      "scenarios": "none",
      "mapsResolved": ["demo", "…"],
      "scenariosResolvedCount": 0,
      "expectedOperations": 16
    },
    "workers": 8,
    "resume": false
  },
  "count": 1,
  "operations": [
    {
      "…操作元数据": "…",
      "name": "map-demo",
      "video": { "file": "map-demo/map-demo.webm", "bytes": 947049 },
      "files": { "video": "…", "metadata": "map-demo/map-demo.json" }
    }
  ]
}
```

### 1.6 `EXACT_MAP_DRAW_ONLY`（绘制专用环境变量）

`EXACT_MAP_DRAW_ONLY` 不被 `record-exact-videos.mjs` 解析为参数，而是由
`tests/e2e/helpers/exactMapRetrace.ts` 在运行时读取：逗号分隔的地图名，匹配的操作只执行真实 UI
绘制，跳过批量属性、Metadata 表单、截图与导出：

```bash
EXACT_MAP_DRAW_ONLY=sunnyvale_loop,sunnyvale_big_loop \
  node scripts/record-exact-videos.mjs \
    --maps sunnyvale_loop,sunnyvale_big_loop --scenarios none --workers 2
```

draw-only 操作仍要求该地图目标目录有 `draw.json`、`attributes.json` 与 `base_map.txt`；报告里
`attributesApplied` 为空、`entityCount.afterAttributes=null`、`export.bytes=0`。draw-only 目标
不产生可验证的完整导出，`verify` 会将其判为 `missing export file`；验证完整地图请使用完整目标
与完整导出。

### 1.7 示例

```bash
# 查看可录的地图与场景（及目标就绪状态）
node scripts/record-exact-videos.mjs --list

# 冒烟：单地图 + 单场景，自动起/复用 4401 预览
node scripts/record-exact-videos.mjs \
  --maps demo --scenarios 665f4cd8d151dbe34bb51fc9__643e932deebb29325678d3ca --port 4401

# 全部地图全录 / 全部场景全录（并行、断点续跑）
node scripts/record-exact-videos.mjs --maps all --scenarios none --workers 8
node scripts/record-exact-videos.mjs --maps none --scenarios all --workers 10 --resume

# 复用已跑好的预览服务（需 dist 已构建或服务直接提供 dist）
node scripts/record-exact-videos.mjs --maps demo --base-url http://127.0.0.1:4460

# 先构建再自动启动预览
node scripts/record-exact-videos.mjs --scenarios all --workers 3 --build --port 4402
```

并发注意：并行录制不同集合时给每次运行不同的 `--out`；预览端口不要与其他运行冲突。

## 2. `scripts/convert-retrace-media.mjs`（`pnpm media:retrace`）

把原始 WebM 转成适合文档站引用的紧凑动画 WebP，并写出 sidecar JSON。

### 2.1 输入 / 输出

- 输入根默认 `.tmp/retrace-videos-raw`：递归扫描一层，接受 `<op>/<op>.webm`（缺失时取目录内
  字典序首个 `.webm`）与同名 `<op>.json`（缺失时取目录内首个 JSON），也接受根目录平铺
  `<op>.webm`；根 `manifest.json` 中的条目按名称与单操作元数据合并。
- 输出目录默认 `docs/public/retrace-media`，写出 `<op>.webp` 与 `<op>.json`，先写
  `.tmp-<op>-<pid>-<n>.webp/.json` 再原子 rename。提交到仓库供文档站引用
  `/retrace-media/<op>.webp`。
- 断点续跑：若 `<out>/<op>.webp` 与 `<out>/<op>.json` 都存在、WebP 大小 > 0 且 mtime ≥ 源
  WebM mtime，则跳过；`--force` 强制重转。

### 2.2 参数与默认值

| 参数                 | 默认值 / 环境                                                  | 说明 / 约束                                                                                                                                             |
| -------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--videos-dir <dir>` | `.tmp/retrace-videos-raw`                                      | 原始录屏根目录，相对仓库根解析。                                                                                                                        |
| `--out <dir>`        | `docs/public/retrace-media`                                    | WebP/sidecar 输出目录。                                                                                                                                 |
| `--only <a,b>`       | 空（全部）                                                     | 可重复、逗号/空白分隔；按别名匹配：`name`、目录名、`map` / `map-<map>`、`scenario` / `scenario-<scenario>` 及场景名按 `__` 拆分后的各段，大小写不敏感。 |
| `--force`            | `false`                                                        | 忽略 mtime 也重转。                                                                                                                                     |
| `--jobs <n>`         | `8`                                                            | 并行转换进程数，整数 1–64。                                                                                                                             |
| `--ffmpeg <path>`    | 环境 `FFMPEG_PATH` 或 `ffmpeg`                                 | ffmpeg 二进制；含路径分隔符时会在同目录找 `ffprobe`。                                                                                                   |
| `--ffprobe <path>`   | 环境 `FFPROBE_PATH`；否则 ffmpeg 同目录 `ffprobe` 或 `ffprobe` | ffprobe 二进制。                                                                                                                                        |
| `--max-seconds <n>`  | `12`                                                           | 延时动画目标时长，范围 0.1–600。                                                                                                                        |
| `--width <px>`       | `480`                                                          | 最大输出宽度（保持纵横比，不放大），整数 16–4096。                                                                                                      |
| `--fps-max <n>`      | `10`                                                           | 最大采样/播放帧率，范围 0.1–60。                                                                                                                        |
| `--quality <0-100>`  | `45`                                                           | WebP 质量。                                                                                                                                             |
| `--allow-failures`   | `false`                                                        | 有失败时仍以 0 退出（默认 1）。                                                                                                                         |
| `--help`, `-h`       | —                                                              | 打印用法。                                                                                                                                              |

参数解析/未知选项错误：打印错误与用法，退出码 `2`。源目录不存在或无 WebM、`--only` 没匹配到
任何操作、或全部已是最新（无需转换）：提示后以 `0` 退出（此时不会检测编码器）。

### 2.3 编码器要求与回退

- 优先 `ffmpeg -hide_banner -encoders` 输出包含 `libwebp_anim` → 使用
  `ffmpeg -y -v error -i <raw> -vf <filter> -an -c:v libwebp_anim -quality <q> -loop 0 <tmpOut>`。
- 若 ffmpeg 无 WebP 编码器：按顺序尝试 `--ffmpeg` 同目录的 `img2webp`、`PATH` 中的 `img2webp`
  （`img2webp -version` 探测成功）→ 用 ffmpeg 抽帧（`-fps_mode passthrough`，PNG 到临时目录），
  再 `img2webp -loop 0 -lossy -q <q> -m 4 -d <delayMs> <frames...> -o <tmpOut>`；延时为
  `max(10, round(1000 / playFps))`。
- 两者都不可用：报错并说明用 `--ffmpeg` 或安装 WebP tools，退出码 `1`。自检：
  `ffmpeg -hide_banner -encoders | grep -i webp`。

### 2.4 时长、采样与 time-lapse 规则

先用 `ffprobe` 取 `width/height/avg_frame_rate|r_frame_rate/duration`；失败时回退元数据
`durationMs` / `video.durationMs` / `recording.durationMs` / `rawDurationMs`（或
`durationSeconds`），尺寸回退 `meta.video.width/height` 或 1280×800，帧率回退 25。

- 输出尺寸：`targetWidth = evenFloor(min(width, inWidth))`，
  `targetHeight = evenFloor(round(inHeight * targetWidth / inWidth))`，`evenFloor(v) = max(2, floor(v/2)*2)`。
- **短片**（`rawDuration <= maxSeconds + 0.05`）：不变速，`fps = fpsMax`，滤镜
  `fps=<fpsMax>,scale=<w>:<h>:flags=lanczos`。
- **长片**（大于阈值）：变为约 `maxSeconds` 的延时动画：
  - `playFps = min(fpsMax, 8)`；
  - `targetFrames = max(1, round(maxSeconds * playFps))`；
  - `totalFrames = max(1, round(rawDuration * inputFps))`；
  - `step = max(1, ceil(totalFrames / targetFrames))`（等间隔抽帧，最多 `maxSeconds × 8` 帧）；
  - `selectedFrames = floor((totalFrames - 1) / step) + 1`；
  - `sampleFps = min(fpsMax, selectedFrames / rawDuration)`；
  - 滤镜：`select=not(mod(n\,<step>)),scale=<w>:<h>:flags=lanczos,setpts=N/(<playFps>*TB),fps=<playFps>`。

### 2.5 输出 sidecar

输出 WebP 会按 RIFF/WEBP 容器解析校验（`VP8X` 宽高/动画位、`ANMF` 帧数与时长、`ANIM` 块），
然后写 sidecar：

| 字段                                                 | 说明                                          |
| ---------------------------------------------------- | --------------------------------------------- |
| `name / kind / map / scenario / media`               | 操作名、类型、地图/场景名、`<op>.webp`。      |
| `width / height / bytes / animated`                  | 解析实际 WebP 容器得到。                      |
| `fps / sampleFps / playFps / effectiveFps / frames`  | 采样与播放帧率、实际帧数、实际有效帧率。      |
| `duration / rawDuration / timeLapse`                 | 输出时长（秒）、原始时长、是否延时压缩。      |
| `rawPath / rawBytes / rawWidth / rawHeight / rawFps` | 源 WebM 仓库相对路径、字节数、原始尺寸/帧率。 |
| `encoder`                                            | `ffmpeg-libwebp_anim` 或 `img2webp`。         |
| `options`                                            | `{ maxSeconds, width, fpsMax, quality }`。    |
| `convertedAt / source`                               | ISO 时间与合并后的原始操作元数据。            |

### 2.6 退出码与失败处理

- 单条转换失败（ffprobe 无时长、编码器报错、输出非 WebP 或 0 字节）会记录错误并继续其他条目；
  结束时 `failed > 0` 且未传 `--allow-failures` → 退出码 `1`。
- 参数错误 → `2`；无输入/无匹配/全部最新 → `0`；正常完成 → `0`。
- 汇总日志：`done: converted=N skipped=M failed=K total=T (new media X)`。

### 2.7 示例

```bash
pnpm media:retrace

node scripts/convert-retrace-media.mjs --only map-demo,scenario-66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221
node scripts/convert-retrace-media.mjs --force --jobs 4
node scripts/convert-retrace-media.mjs --max-seconds 10 --width 480 --fps-max 8 --quality 50
node scripts/convert-retrace-media.mjs --ffmpeg /opt/homebrew/bin/ffmpeg --allow-failures
```

## 3. `scripts/build-retrace-gallery.mjs`（`pnpm gallery:retrace`）

从原始元数据、WebP sidecar 与精确性验证报告生成中文画廊页 `docs/guide/retrace-gallery.md`。

### 3.1 参数与默认值

| 参数                       | 默认值                          | 说明                                                                                   |
| -------------------------- | ------------------------------- | -------------------------------------------------------------------------------------- |
| `--videos-dir <dir>`       | `.tmp/retrace-videos-raw`       | 原始录屏根（读 `<op>/<op>.json` 与可选 `manifest.json`；用于展示原始路径与回退信息）。 |
| `--media-dir <dir>`        | `docs/public/retrace-media`     | 转换后 WebP 与 sidecar 目录。                                                          |
| `--out <file>`             | `docs/guide/retrace-gallery.md` | 生成的 Markdown 页面（脚本维护，不要手改）。                                           |
| `--verification <path>`    | 自动发现                        | 可重复；文件或目录。传入时只加载指定项（不存在的路径打印 warning）；未传入时自动发现。 |
| `--no-verification`        | `false`                         | 忽略验证报告，仅用原始元数据里的 diff/exactness 字段。                                 |
| `--media-url-prefix <url>` | `/retrace-media`                | Markdown 中 WebP 的 URL 前缀（实际生成 `<prefix>/<op>.webp`）。                        |
| `--help`, `-h`             | —                               | 打印用法。                                                                             |

自动发现验证报告的默认文件列表：

```text
.tmp/retrace-reports/map-exactness.json
.tmp/retrace-reports/scenario-exactness.json
.tmp/retrace-reports/scenarios-exactness.json
.tmp/retrace-reports/maps-exactness.json
.tmp/retrace-reports/exactness.json
.tmp/retrace-reports/verification.json
```

并扫描 `.tmp/retrace-reports/*.json` 中文件名匹配 `/exact|verif|diff/i` 的文件；重复路径去重。

### 3.2 输入解析与匹配规则

- **原始元数据**：从 `<videos-dir>` 收集每个操作的 JSON（`<op>/<op>.json`、目录内首个 JSON 或
  根 `manifest.json` 条目），用于名称/类型/地图/场景/原始时长/导出信息以及元数据内嵌的 diff 字段。
- **媒体**：从 `<media-dir>` 收集 `<op>.json` sidecar 与 `<op>.webp` 是否存在、尺寸、字节、帧率、
  缩略/原始时长、time-lapse 标记等。
- **验证报告**：`loadVerification` 解析报告 JSON（支持 `maps` / `scenarios` / `operations` /
  `entries` / `results` 等数组或带别名字段的对象；识别 pass/fail 字符串与 `exact` / `passed` /
  `nonGeometryDiffs` / `entitySetDiffs` / `geometryMissing` / `geometryMaxDeltaMeters` /
  `semanticDiffs` / `rawExtraDiffs` / `jsonDiffs` 等字段）。
  - 记录按 `name`、`map`、`scenario` 及场景名按 `__` 拆分的段建立不区分大小写的别名索引；
  - 查找时依次匹配操作名、地图名、场景名及拆分段，优先同 `kind` 记录；
  - 同一条目同时有元数据 diff 与报告记录时，任一 fail 即 fail；否则只要有 pass 即 pass；
    否则显示未验证。
- **精确性展示**：每个条目显示 `pass` / `fail` / `未验证`，并附 `nonGeometryDiffs` /
  `entitySetDiffs` / `geometryMissing` / `geometryMaxDeltaMeters` / `semanticDiffs` 等细节（来自
  报告或原始元数据 `diff` 字段）。
- **分组**：按地图（`map-*`）与场景（`scenario-*`）分组列出；场景再按 recipe 的 `scenarioSet`
  分组。条目包含操作名、地图/场景 id、原始与缩略时长、导出文件名/字节/状态、精确性状态、内嵌
  `![...](/retrace-media/<op>.webp)` 动画图、本机原始路径文本
  `.tmp/retrace-videos-raw/<op>/…`（不嵌入原始 WebM）。

### 3.3 输出页面内容

生成的页面包含：标题与说明、概览（操作总数、WebP 已生成数、缩略图总字节、总时长、精确性统计、
报告路径、原始/缩略目录）、精确性验证小节、地图列表、场景列表。数据为空时仍会写出带说明的页面
（不会产生死链）。脚本不因缺失 `videos-dir`/`media-dir`/部分 WebP 而失败，只在汇总日志打印
`[warnings]`；参数解析错误退出码 `2`。

### 3.4 示例

```bash
pnpm gallery:retrace

node scripts/build-retrace-gallery.mjs \
  --verification .tmp/retrace-reports/map-exactness.json \
  --out docs/guide/retrace-gallery.md

node scripts/build-retrace-gallery.mjs \
  --videos-dir .tmp/retrace-videos-raw \
  --media-dir docs/public/retrace-media \
  --media-url-prefix /retrace-media \
  --no-verification
```

## 4. 相关文档

- [精确复刻流水线](../architecture/exact-retrace-pipeline.md)
- [exact-map-cli 参考](./exact-map-cli.md)
- [操作录屏（每个操作一段视频）](../guide/operation-videos.md)
- [操作录屏画廊（全部脚本）](../guide/retrace-gallery.md)
- [开发环境搭建](../contributing/development-setup.md)（ffmpeg 说明）
