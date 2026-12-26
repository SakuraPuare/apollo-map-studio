---
title: 操作录屏（每个操作一段视频）
description: '用 Playwright 为每个精确复刻操作录制真实 UI 视频：原始 WebM 保存在本机，转成动画 WebP 缩略图并自动生成操作录屏画廊；含录制布局、命令选项与当前统计。'
---

# 操作录屏（每个操作一段视频）

每个精确复刻操作（每张地图、每个场景配方、`sunnyvale` 的每个分片以及最终 UI 合并）都可以录成一段真实 UI 操作视频，用于回看、验收与演示。录屏由现有 E2E helper 驱动真实鼠标、键盘、表单与导出路径，不是合成动画。

流水线分三段：

1. **录制**：`scripts/record-exact-videos.mjs` → `tests/e2e/record-exact.spec.ts`，输出原始 WebM 与元数据到 `.tmp/retrace-videos-raw/`（本机保留，不入 git）；
2. **转换**：`pnpm media:retrace`（`scripts/convert-retrace-media.mjs`），把 WebM 压缩为动画 WebP 与 sidecar 到 `docs/public/retrace-media/`（提交到仓库）；
3. **画廊**：`pnpm gallery:retrace`（`scripts/build-retrace-gallery.mjs`），生成 [操作录屏画廊](./retrace-gallery.md)。

完整复刻流程与验证命令见 [精确复刻与验证](./exact-retrace-and-verification.md)。

## 1. 当前规模

| 项               | 数值                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------ |
| 原始 WebM 数量   | **412**（380 个场景 + 15 张常规地图 + 16 个 `sunnyvale` 分片 + 1 条最终合并）        |
| 原始分辨率/编码  | 960×600，VP9 WebM                                                                    |
| 原始大小/总时长  | 约 4.96 GB / 约 29h10m                                                               |
| 原始位置         | `.tmp/retrace-videos-raw/<op>/<op>.webm` + `<op>.json` + `manifest.json`（不入 git） |
| WebP 数量/成功率 | 412/412，`libwebp_anim`                                                              |
| WebP 分辨率/大小 | 480×300，合计约 36.87 MB（sidecar JSON 另约 1.63 MB）                                |
| WebP 位置        | `docs/public/retrace-media/<op>.webp` + `<op>.json`                                  |
| 画廊             | [操作录屏画廊](./retrace-gallery.md)（412 条目；地图 32/32、场景 380/380）           |

## 2. 录制布局与流程

录制前与录制中的界面约定：

- **折叠左侧栏**：`prepareRecordingView` 通过 View 菜单关闭侧栏（`workspace-panel-sidebar`），让画布占据主要视野；场景表单阶段按需打开 Scenarios 侧栏，导出前再次折叠。
- **相机跟随当前实体**：地图绘制与场景放置时，`recordingView` 始终 `fitBounds` 到当前实体（padding 120、maxZoom 20），使视频显示实体所在位置及周边上下文；普通测试只在该实体不可点击时才调整视野。
- **真实交互**：鼠标点击锚点/顶点、`Enter` 提交、`Esc` 取消、Inspector 表单输入、Toolbox 对话框、Map Metadata 表单、场景工具与表单树操作、文件导出全部走真实 UI；无 store 直写。
- **绘制节奏**：地图绘制启用 keep-tool（`draw-keep-tool-toggle`），提交后自动重新武装同一工具；相邻锚点距离过近时等待双击窗口。
- **地图录制流程**：`runExactMapRetrace` —— 空白工作区 → 真实鼠标绘制几何 → Toolbox Entity attributes 批量属性 → Map Metadata Header/投影/bounds（空白/新建地图可编辑；导入/OpenDRIVE 地图投影/bounds 只读，CRS 用 Source Info 的 **Edit**）并取消 editor metadata → `File → Export Apollo Map (.txt)`。
- **场景录制流程**：`authorScenarioFromRecipe` —— 新建空白场景 → 场景工具 + Inspector 放置/精修 → `ScenarioPropertiesEditor` 表单树补全元信息与未建模字段（未知字段经受控表单添加）→ `File → Export Scenario`。
- **不重复导航**：录制 spec 不自行导航/打开空白工作区；地图分支直接把 `installBlankDrawInit` / `openBlankWorkspace` / `prepareRecordingView` 交给 `runExactMapRetrace`，场景分支只安装初始化脚本并委托 `authorScenarioFromRecipe` 打开工作区、创建场景与折叠侧栏。
- **视频规格**：`video: { mode: 'on', size: { width: 960, height: 600 } }`，测试结束时先关闭页面上下文让视频落盘，再保存到 `<out>/<op>/<op>.webm` 并写 `<op>.json`；失败或超时同样尽量保存已录画面与元数据。
- **并行**：`record-exact.spec.ts` 以 `mode: 'parallel'` 运行，每个操作输出独立文件；`--workers N` 可并行录制多个地图/场景。

## 3. 原始录屏布局

```text
.tmp/retrace-videos-raw/
  manifest.json                         汇总清单（由 record-exact-videos.mjs 生成）
  map-<mapName>/
    map-<mapName>.webm                  960×600 VP9 WebM
    map-<mapName>.json                  元数据（status/durationMs/steps/recipe/export/diff/result/error/video 等）
  map-sunnyvale-s0/
    map-sunnyvale-s0.webm               sunnyvale 分片 0（几何/属性/header/导出）
    map-sunnyvale-s0.json
  map-sunnyvale/
    map-sunnyvale.webm                  sunnyvale 最终合并（16 分片导出 → 道路/Overlap/Header → 导出）
    map-sunnyvale.json
  scenario-<setId>__<scenarioId>/
    scenario-<setId>__<scenarioId>.webm 场景配方录屏
    scenario-<setId>__<scenarioId>.json 场景元数据（含语义/JSON diff 结果）
```

- 地图操作名为 `map-<mapName>`；`sunnyvale` 的 16 个分片为 `map-sunnyvale-s0` … `map-sunnyvale-s15`，最终 UI 合并为 `map-sunnyvale`，因此地图录屏共 32 条（15 张常规地图 + 16 个分片 + 1 条最终合并）。
- 场景操作名为 `scenario-<recipeName>`，`recipeName` 形如 `<setId>__<scenarioId>`。
- `<op>.json` 的主要字段：`name`、`kind`、`title`、`map` / `scenario`、`status`、`durationMs`、`steps`、`recipe`、`export`、`diff`、`result`、`error`、`video`（file/bytes/width/height/contentType）、`recordedAt`、`baseURL`。
- `steps` 记录该操作实际执行的关键步骤（绘制里程碑、属性批次、Header 应用、导出路径、严格 diff 结果等）。
- `manifest.json` 汇总输出根下所有现有视频条目；重复录制同一操作会覆盖该目录，manifest 按目录重新扫描生成。
- `.tmp/` 已 gitignore；原始 WebM 与原始元数据不要提交。需要归档时复制到外部存储或制品库。

## 4. 录制命令

### 4.1 包装脚本（推荐）

```bash
# 查看可录地图/场景与目标就绪状态（目标需同时具备 draw.json / attributes.json / base_map.txt）
node scripts/record-exact-videos.mjs --list

# 单地图 / 单场景
node scripts/record-exact-videos.mjs --maps demo --scenarios none --port 4401
node scripts/record-exact-videos.mjs \
  --maps none --scenarios 665f4cd8d151dbe34bb51fc9__643e932deebb29325678d3ca

# 全量（地图与场景分开跑，控制并发与磁盘）
node scripts/record-exact-videos.mjs \
  --maps demo,Straight_Road_V1.0,ParkingLot_V1.0,Curve_Road_V1.0,Junction_V1.0,borregas_ave,xh_2025_gs_contest,apollo_virtual_map,xh_2024_contest,xh_2025_contest,Xh_2026_contest,san_mateo,sunnyvale_loop,sunnyvale_big_loop,sunnyvale_with_two_offices \
  --scenarios none --workers 8
# sunnyvale 分片 + 最终合并录制：见 §4.3
node scripts/record-exact-videos.mjs --maps none --scenarios all --workers 10

# 断点续跑 / 指定输出根
node scripts/record-exact-videos.mjs --maps all --scenarios all --workers 3 \
  --resume --out .tmp/retrace-videos-raw
```

选项（`--help` 为准）：

| 选项                            | 默认                                                    | 说明                                                             |
| ------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------- |
| `--maps <all\|list\|none>`      | 未给 `--scenarios` 时为 `all`，否则 `none`              | 地图名（可带 `map-` 前缀），逗号/空格分隔                        |
| `--scenarios <all\|list\|none>` | 未给 `--maps` 时为 `all`，否则 `none`                   | 场景 recipe id（`<setId>__<scenarioId>`），可带 `scenario-` 前缀 |
| `--out <dir>`                   | `.tmp/retrace-videos-raw`                               | 输出根（相对仓库根或绝对路径）                                   |
| `--port <n>`                    | `4173`                                                  | 未给 base URL 时用于探测/自动启动 `vite preview` 的端口          |
| `--base-url <url>`              | 环境 `PLAYWRIGHT_BASE_URL` 或 `http://127.0.0.1:<port>` | 复用已运行服务；不可达直接报错                                   |
| `--workers <n>`                 | `1`（1–64）                                             | Playwright workers；每个操作独立文件，可并行                     |
| `--resume`                      | 关                                                      | 跳过已存在 `<op>/<op>.webm` 的操作                               |
| `--build`                       | 关                                                      | 自动启动预览前先 `pnpm build:web`                                |
| `--reporter <name>`             | `line`                                                  | Playwright reporter                                              |
| `--list`                        | —                                                       | 打印地图/场景及目标就绪状态后退出                                |

脚本会检查/启动预览服务、设置 `RECORD_EXACT*` 环境变量、为本次 Playwright 运行使用独立 `--output` 目录（`.tmp/playwright-exact-results/<runId>/`，成功时清理），并在结束后扫描输出根写 `manifest.json`。

### 4.2 直接调用 spec

```bash
RECORD_EXACT=1 \
RECORD_EXACT_MAPS=demo \
RECORD_EXACT_SCENARIOS=none \
RECORD_EXACT_OUT=.tmp/retrace-videos-raw \
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/record-exact.spec.ts --project=chromium
```

| 环境变量                 | 默认                      | 作用                                                   |
| ------------------------ | ------------------------- | ------------------------------------------------------ |
| `RECORD_EXACT`           | 未设置                    | 必须为 `1` 才启用录制；否则整份 spec skip              |
| `RECORD_EXACT_MAPS`      | 两者都未设时 `all`        | `all` / `none` / 逗号地图名；只设场景时此值视为 `none` |
| `RECORD_EXACT_SCENARIOS` | 两者都未设时 `all`        | `all` / `none` / 逗号 recipe 名                        |
| `RECORD_EXACT_OUT`       | `.tmp/retrace-videos-raw` | 输出根                                                 |
| `RECORD_EXACT_RESUME`    | 未设置                    | `1` 跳过已有 WebM                                      |

直接调用 spec 不会自动重写根目录 `manifest.json`；需要汇总清单时使用包装脚本。

### 4.3 sunnyvale 16 分片 + 最终合并录制

`sunnyvale` 的最终复刻链路是「16 个分片并行绘制 + 1 次 UI 合并」，录制也按这个链路执行：

```bash
# 分片录制（每个分片输出 map-sunnyvale-s<N> WebM + JSON 元数据）
SUNNYVALE_SHARDS=1 SUNNYVALE_PHASE=shards SUNNYVALE_SHARD_VIDEO=1 \
SUNNYVALE_VIDEO_OUT=.tmp/retrace-videos-raw PLAYWRIGHT_BASE_URL=http://127.0.0.1:4500 \
  pnpm exec playwright test tests/e2e/sunnyvale-sharded.spec.ts --project=chromium --workers=16

# 最终合并录制（输出 map-sunnyvale，含 16 分片导出 → 道路/Overlap → Header → 导出）
SUNNYVALE_SHARDS=1 SUNNYVALE_PHASE=final SUNNYVALE_SHARD_VIDEO=1 \
SUNNYVALE_VIDEO_OUT=.tmp/retrace-videos-raw PLAYWRIGHT_BASE_URL=http://127.0.0.1:4500 \
  pnpm exec playwright test tests/e2e/sunnyvale-sharded.spec.ts --project=chromium --workers=1
```

分片和最终合并都会写 `<op>/<op>.webm` 与 `<op>.json` 到 `SUNNYVALE_VIDEO_OUT`（默认 `.tmp/retrace-videos-raw`）；先清空各分片旧的 `export.txt` / `report.json`，确保 `final` 阶段等待的是本次录制生成的分片。

## 5. 转换为动画 WebP

```bash
# 全量转换（默认 .tmp/retrace-videos-raw -> docs/public/retrace-media）
pnpm media:retrace

# 只转指定操作 / 强制重转 / 调整并行度
node scripts/convert-retrace-media.mjs --only map-demo,scenario-66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221
node scripts/convert-retrace-media.mjs --force --jobs 4
```

转换规则（`scripts/convert-retrace-media.mjs`）：

- 输入 `.tmp/retrace-videos-raw/<op>/<op>.webm` + `<op>.json`（也支持根目录 `manifest.json`）；用 `ffprobe` 取真实时长/分辨率/帧率，失败时回退元数据 `durationMs`。
- **短片**（原始时长 ≤ `--max-seconds`，默认 12s）：保留原始时长，最高 `--fps-max`（默认 10）fps。
- **长片**：压缩为约 `--max-seconds` 的延时动画；最多采样 `maxSeconds × 8` 帧，按不超过 8 fps 播放。
- 宽度缩到 `--width`（默认 480，保持纵横比，不放大）、`--quality`（默认 45）、`-loop 0` 无限循环。
- 主编码器：`ffmpeg -c:v libwebp_anim`；若当前 ffmpeg 没有 WebP 编码器，回退为「ffmpeg 抽帧 + `img2webp`」；两者都不可用时报错。可用 `--ffmpeg` 指定二进制。
- 输出 `<out>/<op>.webp` 与 sidecar `<out>/<op>.json`（宽高、字节、fps、缩略/原始时长、`timeLapse`、原始路径、源元数据）。
- 断点续跑：已有 `webp` + `json` 且输出比源 WebM 新时跳过；`--force` 强制重转；`--only` 只转指定操作；`--jobs` 并行进程数（默认 8）；`--allow-failures` 允许部分失败退出 0。

选项（`--help` 为准）：

| 选项                 | 默认                        | 说明                        |
| -------------------- | --------------------------- | --------------------------- |
| `--videos-dir <dir>` | `.tmp/retrace-videos-raw`   | 原始录屏根目录              |
| `--out <dir>`        | `docs/public/retrace-media` | WebP 输出目录               |
| `--only <a,b>`       | 全部                        | 只转换匹配操作              |
| `--force`            | 关                          | 即使输出比源新也重转        |
| `--jobs <n>`         | `8`                         | 并行 ffmpeg/img2webp 进程数 |
| `--max-seconds <n>`  | `12`                        | 延时动画目标时长            |
| `--width <px>`       | `480`                       | 最大输出宽度                |
| `--fps-max <n>`      | `10`                        | 最大采样/播放帧率           |
| `--quality <0-100>`  | `45`                        | WebP 质量                   |
| `--allow-failures`   | 关                          | 部分失败仍退出 0            |

主路径命令形态（长片会追加 `select`/`setpts` 控制采样与约 12s 播放时长）：

```bash
ffmpeg -y -i <raw.webm> -vf "fps=10,scale=480:300:flags=lanczos" -an \
  -c:v libwebp_anim -quality 45 -loop 0 <op>.webp
```

## 6. 生成画廊

```bash
pnpm gallery:retrace

# 显式指定验证报告（默认自动发现 .tmp/retrace-reports/ 下的 *exactness*.json / verification.json）
node scripts/build-retrace-gallery.mjs --verification .tmp/retrace-reports/map-exactness.json
```

`scripts/build-retrace-gallery.mjs` 读取：

- `.tmp/retrace-videos-raw/<op>/<op>.json` 原始元数据；
- `docs/public/retrace-media/<op>.json` sidecar 与 `<op>.webp`；
- 可选的精确性验证报告（`--verification <file|dir>`，`--no-verification` 关闭）。

输出 `docs/guide/retrace-gallery.md`：

- 页面包含操作/缩略图总数、原始与缩略时长合计、地图与场景精确性统计（pass / fail / 未验证）；
- 按地图名与场景集分组列出全部条目，每条显示操作名、地图/场景 ID、原始与缩略时长、导出文件/字节/状态、diff/精确性状态，并内嵌 `![…](/retrace-media/<op>.webp)` 动画缩略图；
- 只嵌入动画 WebP，不嵌入原始 WebM；原始视频以本机路径文本注明；
- 数据为空时也会生成带说明的页面；页面由脚本维护，不要手改。

## 7. 查看与检查原始录屏

```bash
# macOS
open .tmp/retrace-videos-raw/map-demo/map-demo.webm
# ffplay / mpv / VLC
ffplay .tmp/retrace-videos-raw/map-demo/map-demo.webm

# 列出 manifest 中的操作名、耗时、大小、路径
jq -r '.operations[] | "\(.name)\t\(.durationMs)ms\t\(.video.bytes)B\t\(.video.file)"' \
  .tmp/retrace-videos-raw/manifest.json

# 查看某个操作的步骤与结果
jq '.operations[] | select(.name=="map-demo") | {steps, result, error}' \
  .tmp/retrace-videos-raw/manifest.json
```

## 8. 常见问题

| 现象                                   | 原因 / 处理                                                                                                                                       |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 运行后 `No tests found` 或全部 skipped | 未设置 `RECORD_EXACT=1`；使用 `scripts/record-exact-videos.mjs`，或手动设置该环境变量                                                             |
| `dist/index.html is missing`           | 未构建前端；先 `pnpm build:web` 或给脚本加 `--build`                                                                                              |
| 目标地图被 skip                        | `.tmp/retrace-targets/<map>/` 缺少 `draw.json` / `attributes.json` / `base_map.txt`；先执行目标生成与 `build-recipes`                             |
| 端口冲突 / `strictPort` 退出           | 换空闲端口（`--port 4402`）或复用已运行预览（`--base-url`）；并行运行时为每个运行分配独立端口与 `--out`                                           |
| 视频只有几 KB / 没有 `<op>.webm`       | 检查是否设置了 `RECORD_EXACT=1`、Playwright Chromium 是否可用、该操作是否在测试开始前就失败（查看 `<op>.json` 的 `error` 与 Playwright 控制台）   |
| 全量录制太慢 / 占满磁盘                | 地图与场景分开录制；超大 `sunnyvale` 按分片或单独运行；使用 `--resume` 跳过已完成操作；原始 WebM 不提交到仓库                                     |
| WebP 转换失败                          | 检查 `ffmpeg -hide_banner -encoders \| grep -i webp` 是否包含 `libwebp_anim`，或安装 `webp` 工具（`img2webp`）；可用 `--ffmpeg <path>` 指定二进制 |
| 画廊缺少验证状态                       | 先运行 `exact-map-cli.mjs verify` 与场景离线复检，再执行 `pnpm gallery:retrace`；或通过 `--verification` 指定报告                                 |
| 想保留旧输出                           | 给每次运行指定不同的 `--out`；每次 Playwright 运行已使用独立 `--output` 目录                                                                      |

## 9. 相关文档

- [精确复刻与验证](./exact-retrace-and-verification.md)
- [操作录屏画廊（全部脚本）](./retrace-gallery.md)
- [Toolbox 下采样与实体属性](./map-downsampling-and-attributes.md)
- [从空白手绘官方地图（0.25 m 下采样）](./draw-map-from-blank.md)
- [从空白复刻场景](./reproduce-scenarios-from-blank.md)
- [快捷键参考](./shortcuts.md)
