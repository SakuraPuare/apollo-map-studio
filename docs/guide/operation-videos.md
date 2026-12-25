---
title: 操作录屏（每个操作一段视频）
description: 用 Playwright 视频录制把「从空白重绘地图 / 复刻场景 / 短操作」的真实 UI 操作录成 WebM，输出到 .tmp/retrace-videos/<name>/<name>.webm 并生成 manifest.json。
---

# 操作录屏（每个操作一段视频）

> 本文回答：**能不能把每个重绘操作（每张地图、每个场景、每个短操作）都录成一段真实 UI 操作视频，方便直观回看和验收？**
>
> 可以。`tests/e2e/record-operations.spec.ts` 用 Playwright 自带的视频录制
> （`video: { mode: 'on', size: { width: 1280, height: 800 } }`）把**真实鼠标点击 / 表单输入 / 对话框 / 导出回读**
> 的操作过程录下来；`scripts/record-retrace-videos.mjs` 负责选操作、设端口、启动或复用预览服务、
> 跑 Playwright、并把每段的元数据汇总成 `manifest.json`。
>
> 录屏是**真实 UI 操作的回放**（由既有的 `tests/e2e/helpers/blankMapDraw.ts` 与
> `tests/e2e/helpers/scenarioReplay.ts` 驱动），不是脚本合成的动画；录屏内容与常规重绘 E2E 走的是同一套操作。

## 1. 产出在哪里

默认输出根目录 `.tmp/retrace-videos/`（已在 `.gitignore` 的 `.tmp` 下，不进 git）：

```text
.tmp/retrace-videos/
  manifest.json                      全量汇总（所有已生成视频的元数据）
  map-demo/
    map-demo.webm                    视频（1280×800，WebM；本机实测编码 VP9）
    map-demo.json                    该操作的元数据（步骤、配方计数、结果、耗时）
  scenario-66c44a85.../
    scenario-66c44a85....webm
    scenario-66c44a85....json
  clip-draw-lane/
    clip-draw-lane.webm
    clip-draw-lane.json
  ...
```

每个操作一个目录：`<输出根>/<name>/<name>.webm`，同目录的 `<name>.json` 是该操作的元数据；
根目录 `manifest.json` 汇总当前输出根下**所有**视频（`operations` 数组），字段如下：

```json
{
  "generatedAt": "2026-12-25T...",
  "root": "/repo/.tmp/retrace-videos",
  "lastRun": {
    "runId": "20261225T...-12345",
    "baseURL": "http://127.0.0.1:4401",
    "startedAt": "...",
    "finishedAt": "...",
    "exitCode": 0,
    "selection": ["map-demo"],
    "clips": true
  },
  "count": 2,
  "operations": [
    {
      "name": "map-demo",
      "kind": "map",
      "title": "demo retrace from blank",
      "map": "demo",
      "scenario": null,
      "format": null,
      "status": "completed",
      "durationMs": 8406,
      "steps": [
        "install blank-workspace init (snap/grid off)",
        "open blank Drawing workspace",
        "fit recipe bounds (demo)",
        "draw lane 1/1",
        "draw line 1/1",
        "verify status entity count (3 ≥ 2)",
        "export Apollo map text (apollo-map-20261225114023.txt, 176233 bytes)",
        "reimport exported map text (demo-retraced.txtlane=1 road=0UTM 10N)"
      ],
      "recipe": {
        "lanes": 1,
        "drawableLanes": 1,
        "roads": 0,
        "polygons": 0,
        "lines": 1,
        "projection": "+proj=utm +zone=10 ...",
        "counts": { "lane": 1, "stopSign": 1, "overlap": 1 }
      },
      "result": {
        "drawMs": 3758,
        "entityCount": 3,
        "exported": { "filename": "apollo-map-20261225114023.txt", "bytes": 176233 },
        "reimportStatus": "demo-retraced.txtlane=1 road=0UTM 10N"
      },
      "error": null,
      "video": {
        "file": "map-demo/map-demo.webm",
        "bytes": 947049,
        "width": 1280,
        "height": 800,
        "contentType": "video/webm"
      },
      "files": {
        "video": "map-demo/map-demo.webm",
        "metadata": "map-demo/map-demo.json"
      },
      "recordedAt": "2026-12-25T...",
      "baseURL": "http://127.0.0.1:4401"
    }
  ]
}
```

要点：

- `durationMs` 是**录制该操作的墙钟耗时**（从页面初始化到操作结束；视频时长与它同量级，略多出浏览器启动/关闭的几秒）。
- `files` 是相对输出根的路径（与 `video.file` 相同，另附该目录的 `<name>.json`）；`video.bytes` 每次录制重新取实际文件大小。
- `steps` 是该操作实际执行的步骤清单（地图逐实体的里程碑、场景的 ego/障碍物/事件/信号灯/JSON 编辑器/导出、短操作的每一步）。
- `recipe` 是绘制配方计数（地图的 lane/road/polygon/line 与 `counts`；场景的 obstacles/trafficLights/events/trajectoryVertices/waypoints/format/map）；裁剪过的短操作会带 `trimmedFrom`。
- `status` 为 `completed`、`failed`、`timedOut` 或 `skipped`；失败的测试仍会尽量保存已录画面与部分 `steps`（`error` 字段带错误信息）。
- 同一输出根重复录制同一操作会覆盖该目录；`manifest.json` 会按目录重新扫描合并，保留根下所有现有视频的条目。

## 2. 快速开始

在仓库根目录（或 `develop` 上的隔离副本 `~/ams-video-dev`）执行：

```bash
# 查看所有可录操作名
node scripts/record-retrace-videos.mjs --list

# 快速冒烟：demo 地图 + 一条简单 OpenSCENARIO 场景
node scripts/record-retrace-videos.mjs \
  --names map-demo,scenario-66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221 \
  --port 4401

# 代表性集合（默认：demo + Straight/Parking/Curve/Junction + 3 个代表场景 + 5 个短操作）
node scripts/record-retrace-videos.mjs --port 4401

# 只录地图 / 只录短操作
node scripts/record-retrace-videos.mjs --names maps --port 4401
node scripts/record-retrace-videos.mjs --names clips --port 4401
```

脚本的行为：

1. 解析 `--names` / `--all` / `--port` / `--base-url` / `--out` 等参数并校验操作名；
2. 确定 `PLAYWRIGHT_BASE_URL`：
   - 显式传了 `--base-url`（或环境里有 `PLAYWRIGHT_BASE_URL`）→ 直接复用并先探活；
   - 否则用 `http://127.0.0.1:<port>`；端口上已有服务就复用；没有服务且存在 `dist/index.html` 时自动启动
     `vite preview --host 127.0.0.1 --port <port> --strictPort`（`--build` 会先跑 `pnpm build:web`）；
3. 以独立输出目录 `.tmp/playwright-video-results/<runId>/` 运行
   `playwright test tests/e2e/record-operations.spec.ts --project=chromium`，并把
   `RECORD_VIDEOS=1`、`RECORD_VIDEO_OUT`、`RECORD_VIDEO_NAMES` / `RECORD_VIDEO_ALL` 传给测试；
4. 扫描输出根并写入 `manifest.json`，打印本次录到的视频清单；成功时清掉临时的 Playwright 输出目录。

> ⚠️ 不要用别人正在用的预览端口（例如共享的 4400）。在隔离副本里自己起一个端口（如 4401），
> 并用 `--port 4401` 或 `--base-url http://127.0.0.1:4401` 指定；并行录制不同集合时给每个运行传不同的 `--out`：
>
> ```bash
> node scripts/record-retrace-videos.mjs --names map-demo --port 4401 --out .tmp/retrace-videos/run-a
> ```
>
> 每次 Playwright 运行本身使用唯一的 `--output` 目录（`.tmp/playwright-video-results/<时间戳>-<pid>`），
> 不会和常规重绘测试或其他录制互相清空 `test-results`。

### 2.1 隔离副本 + 私有预览端口（开发/验收推荐）

```bash
# 在 develop 构建机上创建隔离副本
ssh -i ~/.ssh/id_ed25519 sakurapuare@192.168.100.162 \
  'rm -rf ~/ams-video-dev && cp -al ~/ams-retrace-base ~/ams-video-dev'

# 把本机改好的三个文件同步过去
rsync -aq tests/e2e/record-operations.spec.ts \
  sakurapuare@192.168.100.162:~/ams-video-dev/tests/e2e/
rsync -aq scripts/record-retrace-videos.mjs \
  sakurapuare@192.168.100.162:~/ams-video-dev/scripts/
rsync -aq docs/guide/operation-videos.md \
  sakurapuare@192.168.100.162:~/ams-video-dev/docs/guide/

# 在副本里启动私有预览（dist 已存在时无需重新构建）
ssh -i ~/.ssh/id_ed25519 sakurapuare@192.168.100.162 \
  'cd ~/ams-video-dev && nohup pnpm exec vite preview --host 127.0.0.1 --port 4401 --strictPort > .tmp/video-preview.log 2>&1 &'

# 录制（脚本检测到 4401 已有服务会直接复用）
ssh -i ~/.ssh/id_ed25519 sakurapuare@192.168.100.162 \
  'bash -lc "cd ~/ams-video-dev && node scripts/record-retrace-videos.mjs \
    --names map-demo,scenario-66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221 --port 4401"'
```

如果使用脚本自动启动预览，必须满足其一：`dist/index.html` 已存在（之前跑过 `pnpm build:web`），
或给脚本加 `--build`。

## 3. 选择要录的操作

操作名有三种写法：

| 写法           | 示例                                                         | 说明                                            |
| -------------- | ------------------------------------------------------------ | ----------------------------------------------- |
| 操作名         | `map-demo`、`scenario-66c44a85...`、`clip-draw-lane`         | `--list` 打印的精确名字                         |
| 配方名（别名） | `demo`、`66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221` | 自动映射到 `map-<地图>` / `scenario-<场景配方>` |
| 分组           | `maps`、`scenarios`、`clips`、`all`                          | 选中整组                                        |

- 默认（不传 `--names` 也不传 `--all`）是**代表性集合**：`map-demo`、`map-Straight_Road_V1.0`、
  `map-ParkingLot_V1.0`、`map-Curve_Road_V1.0`、`map-Junction_V1.0`、3 个代表场景（classic 16 障碍物 / simple OSC /
  complex OSC 含轨迹+事件+信号灯）以及 5 个短操作。
- `--no-clips` 从默认集合或 `--all` 中去掉短操作（显式 `--names clips` 或点名某个 `clip-*` 时仍会运行）。
- `--all` 是**可选的全量模式**：16 张地图配方 + 380 个场景配方 + 短操作。全量会有大量长视频
  （例如 `sunnyvale` 有 2 万+ lane，单段就可能数小时且 WebM 很大），请先确认磁盘空间和时间，
  也可以分地图单独录：`--names map-san_mateo --out .tmp/retrace-videos/large`。

`--names` 也支持空格分隔（`--names map-demo clip-draw-lane`）和重复传参；未知名字会在启动 Playwright 前直接报错。

### 3.1 代表性集合包含什么

| 操作名                   | 类型   | 实际 UI 操作                                                                                                            |
| ------------------------ | ------ | ----------------------------------------------------------------------------------------------------------------------- |
| `map-demo`               | 地图   | demo 配方：1 条 lane + 1 个 stop sign，导出 Apollo map text 并重新导入                                                  |
| `map-Straight_Road_V1.0` | 地图   | 26 lane / 22 road 几何逐条绘制 + 导出回读                                                                               |
| `map-ParkingLot_V1.0`    | 地图   | 41 lane + 56 polygon 逐条绘制 + 导出回读                                                                                |
| `map-Curve_Road_V1.0`    | 地图   | 81 lane 逐条绘制 + 导出回读                                                                                             |
| `map-Junction_V1.0`      | 地图   | 251 lane + 28 polygon + 21 line 逐条绘制 + 导出回读（代表性集合里耗时最长的一段）                                       |
| `scenario-665f4cd8...`   | 场景   | classic Apollo JSON：16 障碍物（含轨迹/静态行人）+ 1 信号灯，真实画布置点 + Inspector 精修 + JSON 编辑器补元数据 + 导出 |
| `scenario-66c44a85...`   | 场景   | simple OpenSCENARIO：ego 起终点/waypoint/停车点 + 3 障碍物（ParkingLot 地图）                                           |
| `scenario-66c44a17...`   | 场景   | complex OpenSCENARIO：1 障碍物多顶点轨迹 + 1 动态事件 + 4 个信号灯（含相位组）                                          |
| `clip-draw-lane`         | 短操作 | 空白工作区 → fit demo → 选 Lane 工具 → Bezier 画 1 条车道                                                               |
| `clip-draw-polygon`      | 短操作 | 空白工作区 → fit ParkingLot → 选 polygon 工具 → 画 1 个 parkingSpace                                                    |
| `clip-place-obstacle`    | 短操作 | 裁剪的 simple OSC（ego + 1 个 vehicle 障碍物）走完整置点 + Inspector                                                    |
| `clip-edit-event`        | 短操作 | 裁剪的 complex OSC（轨迹 + 1 个动态事件 + 1 个信号灯）走轨迹/事件编辑 + JSON 编辑器                                     |
| `clip-export-reimport`   | 短操作 | 空白工作区画 demo 的 1 条 lane → File → Export → File → Import 回读                                                     |

`clip-draw-lane`、`clip-draw-polygon`、`clip-export-reimport` 在阶段之间插入了少量停顿（默认
`RECORD_VIDEO_PACE_MS=400` 毫秒），让鼠标移动、工具切换和对话框在视频里看得清；场景类短操作
（`clip-place-obstacle`、`clip-edit-event`）复用 `scenarioReplay` 的逐步等待，不额外加停顿。
可用 `RECORD_VIDEO_PACE_MS=0` 关掉停顿或用更大值放慢。

### 3.2 实测参考耗时（develop，Chromium headless，1280×800）

2026-12-25 在 `develop` 隔离副本 + 私有预览端口上实测（视频编码 VP9，25 fps）：

| 操作                                          | 录制耗时 | 视频大小 |
| --------------------------------------------- | -------: | -------: |
| `map-demo`                                    |     8.4s |   0.9 MB |
| `map-Straight_Road_V1.0`                      |    35.3s |   4.4 MB |
| `scenario-66c44a85...`（simple OpenSCENARIO） |    41.0s |   4.9 MB |
| `clip-draw-lane`                              |     5.2s |   0.4 MB |
| `clip-draw-polygon`                           |     5.0s |   0.4 MB |
| `clip-export-reimport`                        |     7.8s |   0.8 MB |
| `clip-place-obstacle`                         |    23.4s |   3.0 MB |
| `clip-edit-event`                             |    40.4s |   5.0 MB |

耗时随后续操作里的实体数量线性增长：Straight/Parking/Curve/Junction 分别约 26/97/81/300 个实体，
Junction 与较大地图建议用 `--names map-XX` 单独录；全量模式（`--all`，含 380 个场景和 Sunnyvale 大图）
属于长任务，建议单独准备磁盘和 `--out`。

## 4. 查看视频

WebM（本机实测为 VP9，具体编码由 Chromium 决定）可直接用以下任意方式打开：

```bash
# macOS
open .tmp/retrace-videos/map-demo/map-demo.webm
# 或用 ffplay / mpv / VLC
ffplay .tmp/retrace-videos/map-demo/map-demo.webm

# 浏览器（支持 <video> 的 Chrome/Edge/Safari）
open -a "Google Chrome" "file://$PWD/.tmp/retrace-videos/map-demo/map-demo.webm"
```

在 `develop` 等远程机器上录的，用 `rsync`/`scp` 拉回本地再看：

```bash
rsync -av sakurapuare@192.168.100.162:~/ams-video-dev/.tmp/retrace-videos/ ./videos/
```

快速核对本次录了什么：

```bash
# 列出 manifest 里的操作名、耗时、大小、路径
jq -r '.operations[] | "\(.name)\t\(.durationMs)ms\t\(.video.bytes)B\t\(.video.file)"' \
  .tmp/retrace-videos/manifest.json

# 看某个操作的步骤清单
jq '.operations[] | select(.name=="map-demo") | .steps' .tmp/retrace-videos/manifest.json
```

> 录屏文件在 `.tmp/` 下，默认不进 git；需要归档时自行复制到外部存储或制品库，不要把大视频提交到仓库。

## 5. 直接调用 Playwright（不经脚本）

脚本只是封装；测试本身可用环境变量直接跑：

```bash
RECORD_VIDEOS=1 \
RECORD_VIDEO_NAMES=map-demo,clip-draw-lane \
RECORD_VIDEO_OUT=.tmp/retrace-videos \
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4401 \
pnpm exec playwright test tests/e2e/record-operations.spec.ts --project=chromium
```

可用环境变量：

| 变量                    | 默认                              | 作用                                                                           |
| ----------------------- | --------------------------------- | ------------------------------------------------------------------------------ |
| `RECORD_VIDEOS`         | 未设置                            | 必须为 `1` 才启用录制；否则整份 spec 被跳过（常规 `pnpm test:e2e` 不会录视频） |
| `RECORD_VIDEO_NAMES`    | 代表性集合                        | 逗号分隔的操作名/别名/分组（`maps`、`scenarios`、`clips`、`all`）              |
| `RECORD_VIDEO_ALL`      | 未设置                            | `1` = 全量（16 张地图 + 380 个场景 + 短操作）                                  |
| `RECORD_VIDEO_NO_CLIPS` | 未设置                            | `1` = 默认/全量选择不含短操作                                                  |
| `RECORD_VIDEO_OUT`      | `.tmp/retrace-videos`             | 输出根目录（相对仓库根解析，或绝对路径）                                       |
| `RECORD_VIDEO_PACE_MS`  | `400`                             | 短操作阶段间停顿毫秒数（仅 draw/export 类短操作）                              |
| `PLAYWRIGHT_BASE_URL`   | `playwright.config.ts` 的端口规则 | 复用已经启动的预览服务                                                         |

直接这样跑时，每段操作仍会写 `<RECORD_VIDEO_OUT>/<name>/<name>.webm` 与 `<name>.json`，但**不会**重写根目录
`manifest.json`（汇总由脚本在跑完后统一生成）；需要完整 manifest 时请用 `scripts/record-retrace-videos.mjs`。

## 6. 实现说明与注意事项

- **视频开关**：spec 内 `recordedTest.use({ video: { mode: 'on', size: { width: 1280, height: 800 } } })`，
  不依赖 `playwright.config.ts` 的 `E2E_RECORD` 分支，因此**无需修改 playwright.config.ts**。
  视频在测试的浏览器上下文建立时开始，在上下文关闭时由 Playwright 封装为 WebM。
- **保存路径**：spec 内自定义 auto fixture 在测试结束（含失败/超时）时先关闭上下文让视频落盘，再
  `video.saveAs(<输出根>/<name>/<name>.webm)`，然后写 `<name>.json`；因此不依赖 Playwright 默认的
  `test-results` 目录结构，也不怕不同运行的输出目录名变化。
- **测试超时**：按操作类型单独设置（`testInfo.setTimeout`）：demo 180s、Straight 300s、Parking 420s、
  Curve 600s、Junction 2400s；其它地图（全量模式）12 小时；代表场景 240–300s、其余场景 600s；短操作 120–300s。
- **控制台守卫**：沿用 `fixtures/app.ts` 的 `consoleGuard`，录制期间若有页面报错仍会让测试失败。
- **不触碰已有产物**：场景视频调用 `authorScenarioFromRecipe(page, recipe, { saveExported: false, saveScreenshot: false })`，
  不写 `.tmp/draw-recipes/exported` / `screenshots` 下的公共产物，避免和并发重绘测试互相覆盖。
- **依赖**：需要已安装 Playwright Chromium（`pnpm exec playwright install chromium`，容器/CI 可用
  `--with-deps`），以及可用的 `dist/`（`pnpm build:web`）或正在运行的预览服务。
- **无头渲染**：视频由 Chromium 页面截屏合成，MapLibre WebGL 画布走 `playwright.config.ts` 已有的
  `--use-gl=swiftshader` 参数，录制结果包含地图画布本身。

## 7. 常见问题

| 现象                                   | 原因 / 处理                                                                                                                                            |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 运行后 `No tests found` 或全部 skipped | 没有设置 `RECORD_VIDEOS=1`；请用 `scripts/record-retrace-videos.mjs`，或手动设置该环境变量                                                             |
| `Server at ... is not reachable`       | `--base-url` / `PLAYWRIGHT_BASE_URL` 指向的服务没起；先启动 `vite preview` 或去掉该参数让脚本按 `--port` 探测/启动                                     |
| `dist/index.html is missing`           | 未构建前端；先 `pnpm build:web` 或给脚本加 `--build`                                                                                                   |
| `Unknown operation name(s)`            | 名字不在 `--list` 中；`--list` 查看所有操作名与分组                                                                                                    |
| 端口冲突 / `strictPort` 退出           | 换一个空闲端口（`--port 4402`）或复用已运行的预览（`--base-url`）                                                                                      |
| 视频只有几 KB / 没有 `<name>.webm`     | 检查是否设置了 `RECORD_VIDEOS=1`、Playwright Chromium 是否可用、该操作是否在测试开始前就失败（查看 `<name>.json` 的 `error` 或 Playwright 控制台输出） |
| 全量模式太慢 / 占满磁盘                | 全量包含超大 Sunnyvale 地图（数万 lane）；按地图分组单独录制并自定义 `--out`，或只录代表性集合                                                         |
| 并行录制互相影响                       | 每次运行已使用唯一 Playwright `--output`；视频根目录请用 `--out` 分开（例如 `.tmp/retrace-videos/run-a`）                                              |
| 想放慢短操作便于讲解                   | 设 `RECORD_VIDEO_PACE_MS=1000`（或更大）                                                                                                               |

## 8. 与常规重绘 E2E 的关系

- 常规重绘测试（`draw-map-small-from-blank.spec.ts`、`draw-map-all-from-blank.spec.ts`、`reproduce-scenarios-from-blank.spec.ts`）
  仍是功能验收的权威；本目录只增加**录屏**这一层，复用它们导出的 helper（`drawRecipeGeometry`、`drawLaneFromRecipe`、
  `drawPolygonFromRecipe`、`exportMapText`、`reimportApolloText`、`authorScenarioFromRecipe` 等），不修改 helper。
- 录屏测试**不做**额外功能断言之外的新行为：地图仍断言实体数量、导出文件名与回读状态；场景仍断言语义/raw-extra
  diff 为空；短操作断言各自的最小可观察结果（实体数增加、导出成功、回读 `lane=1`）。
- 因此录屏失败通常意味着对应的重绘流程本身失败，或者预览服务/端口/环境问题，而不是录屏脚本自身。
